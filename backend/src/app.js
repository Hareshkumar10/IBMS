import express from 'express';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', service: 'ibms-api' }),
);
export default app;
