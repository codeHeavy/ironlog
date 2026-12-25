import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './db.js';
import exercisesRouter from './routes/exercises.js';
import routinesRouter from './routes/routines.js';
import workoutsRouter from './routes/workouts.js';
import syncRouter from './routes/sync.js';
import analyticsRouter from './routes/analytics.js';
import transferRouter from './routes/transfer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: Date.now() });
});

app.use('/api/exercises', exercisesRouter);
app.use('/api/routines', routinesRouter);
app.use('/api/workouts', workoutsRouter);
app.use('/api/sync', syncRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/transfer', transferRouter);

const IMAGE_CACHE_DIR = path.join(
  process.env.DATA_DIR || path.resolve(__dirname, '../../data'),
  'exercise-images'
);
const UPSTREAM_IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

app.get('/api/exercise-images/*', async (req, res) => {
  const relPath = req.params[0] || '';
  if (!relPath || relPath.includes('..') || !/^[\w\-/]+\.(jpg|jpeg|png|webp)$/i.test(relPath)) {
    return res.status(400).end();
  }

  const localPath = path.join(IMAGE_CACHE_DIR, relPath);
  if (fs.existsSync(localPath)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.sendFile(localPath);
  }

  try {
    const upstream = await fetch(`${UPSTREAM_IMG_BASE}/${relPath}`);
    if (!upstream.ok) return res.status(404).end();
    const buf = Buffer.from(await upstream.arrayBuffer());
    fs.mkdirSync(path.dirname(localPath), { recursive: true });
    fs.writeFileSync(localPath, buf);
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(buf);
  } catch {
    return res.status(404).end();
  }
});

const clientDist = process.env.CLIENT_DIST || path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`IronLog server listening on http://0.0.0.0:${PORT}`);
});
