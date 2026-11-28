import type { IncomingMessage, ServerResponse } from 'http';
import { createApiApp, ensureInitialized } from './app';

const app = createApiApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await ensureInitialized();
    return app(
      req as unknown as Parameters<typeof app>[0],
      res as unknown as Parameters<typeof app>[1]
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server initialization error';
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: message }));
  }
}
