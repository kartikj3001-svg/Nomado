import { enforceMethod, readJsonBody, sendJson } from '../_lib/http.ts';
import type { ServerlessRequest, ServerlessResponse } from '../_lib/http.ts';
import { generateItineraryData } from '../_lib/itinerary.ts';

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (!enforceMethod(req, res, 'POST')) return;

  const bodyResult = await readJsonBody(req);
  if (!bodyResult.ok) {
    sendJson(res, bodyResult.status, { error: bodyResult.error }, { 'Cache-Control': 'no-store' });
    return;
  }

  const result = await generateItineraryData(bodyResult.data);
  if (!result.ok) {
    sendJson(res, result.status, { error: result.error }, { 'Cache-Control': 'no-store' });
    return;
  }

  sendJson(res, 200, result.data, { 'Cache-Control': 'no-store' });
}
