import { enforceMethod, getQueryParam, sendJson } from '../_lib/http.ts';
import type { ServerlessRequest, ServerlessResponse } from '../_lib/http.ts';
import { lookupDestinationPhoto } from '../_lib/photos.ts';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (!enforceMethod(req, res, 'GET')) return;

  const query = getQueryParam(req, 'q');
  const result = await lookupDestinationPhoto(query);
  if (!result.ok) {
    sendJson(res, result.status, { error: result.error }, { 'Cache-Control': 'no-store' });
    return;
  }

  const cacheHeader = result.found
    ? 'public, s-maxage=86400, stale-while-revalidate=604800'
    : 'no-store';

  sendJson(res, 200, { photo: result.photo }, { 'Cache-Control': cacheHeader });
}
