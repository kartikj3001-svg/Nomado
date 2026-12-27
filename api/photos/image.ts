import { enforceMethod, getQueryParam, sendJson } from '../_lib/http.js';
import type { ServerlessRequest, ServerlessResponse } from '../_lib/http.js';
import { fetchProxiedWikimediaImage } from '../_lib/photos.js';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (!enforceMethod(req, res, 'GET')) return;

  const rawUrl = getQueryParam(req, 'url');
  const result = await fetchProxiedWikimediaImage(rawUrl);

  if (!result.ok) {
    sendJson(res, result.status, { error: result.error }, { 'Cache-Control': 'no-store' });
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', result.contentType);
  res.setHeader('Content-Length', String(result.data.byteLength));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // Cache verified Wikimedia thumbnails at Vercel Edge CDN for 30 days to prevent 429s
  res.setHeader(
    'Cache-Control',
    'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800'
  );
  res.end(result.data);
}
