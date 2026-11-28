import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createApiApp, ensureInitialized, startRealtimeSync } from './server/app';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const supaBoot = await ensureInitialized();
  console.log('Supabase sync:', supaBoot);

  const app = createApiApp();

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  startRealtimeSync();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Health Mithra server running on http://localhost:${PORT}`);
  });
}

startServer();
