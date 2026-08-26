import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { config } from './config';
import { initDb } from './db';
import authRouter from './routes/auth';
import restaurantsRouter from './routes/restaurants';
import trackRouter from './routes/track';
import spinsRouter from './routes/spins';
import configRouter from './routes/config';
import adminRouter from './routes/admin';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/restaurants', restaurantsRouter);
app.use('/api/track', trackRouter);
app.use('/api/spins', spinsRouter);
app.use('/api/config', configRouter);
app.use('/api/admin', adminRouter);

// 404 for anything else
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'not_found' });
});

// Central error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[http] unhandled error:', err);
  res.status(500).json({ error: 'internal_error' });
});

async function main(): Promise<void> {
  await initDb();
  app.listen(config.PORT, () => {
    console.log(`[server] Food Spin API listening on http://localhost:${config.PORT}`);
  });
}

main().catch((err) => {
  console.error('[server] startup failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
