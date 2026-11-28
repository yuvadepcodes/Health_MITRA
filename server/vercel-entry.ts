import type { IncomingMessage, ServerResponse } from 'http';
import { createApiApp, ensureInitialized } from './app';

const app = createApiApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    if (req.url) {
      const parsed = new URL(req.url, 'http://localhost');
      const apiPath = parsed.searchParams.get('__apiPath');
      if (apiPath !== null) {
        parsed.searchParams.delete('__apiPath');
        const qs = parsed.searchParams.toString();
        const cleanPath = apiPath.replace(/^\/+/, '');
        req.url = `/api/${cleanPath}${qs ? `?${qs}` : ''}`;
      }
    }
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
