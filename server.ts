import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response } from 'express';
import { generateItineraryData, regenerateDayData } from './api/_lib/itinerary.ts';
import { fetchProxiedWikimediaImage, lookupDestinationPhoto } from './api/_lib/photos.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '256kb' }));

app.post('/api/itinerary/generate', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const result = await generateItineraryData(req.body);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json(result.data);
});

app.post('/api/itinerary/regenerate-day', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const result = await regenerateDayData(req.body);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json(result.data);
});

app.get('/api/photos/destination', async (req: Request, res: Response) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q : '';
  const result = await lookupDestinationPhoto(rawQuery);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.setHeader(
    'Cache-Control',
    result.found
      ? 'public, s-maxage=86400, stale-while-revalidate=604800'
      : 'no-store'
  );
  res.json({ photo: result.photo });
});

app.get('/api/photos/image', async (req: Request, res: Response) => {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
  const result = await fetchProxiedWikimediaImage(rawUrl);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!result.ok) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.setHeader('Content-Type', result.contentType);
  res.setHeader('Content-Length', String(result.data.byteLength));
  res.setHeader(
    'Cache-Control',
    'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800'
  );
  res.send(result.data);
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nomado server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
