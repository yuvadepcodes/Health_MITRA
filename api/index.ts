import type { IncomingMessage, ServerResponse } from 'http';
import { createApiApp, ensureInitialized } from '../server/app';

const app = createApiApp();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await ensureInitialized();
  return app(req as unknown as Parameters<typeof app>[0], res as unknown as Parameters<typeof app>[1]);
}
