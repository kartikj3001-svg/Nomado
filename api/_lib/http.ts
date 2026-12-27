import type { IncomingMessage, ServerResponse } from 'node:http';

export interface ServerlessRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => ServerlessResponse;
  json?: (payload: unknown) => void;
}

const MAX_BODY_BYTES = 256 * 1024;

export function sendJson(
  res: ServerlessResponse,
  statusCode: number,
  payload: unknown,
  headers: Record<string, string> = {}
): void {
  const baseHeaders: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  };

  for (const [key, value] of Object.entries(baseHeaders)) {
    res.setHeader(key, value);
  }

  const statusFn = res.status;
  const jsonFn = res.json;
  if (typeof statusFn === 'function' && typeof jsonFn === 'function') {
    statusFn.call(res, statusCode);
    jsonFn.call(res, payload);
    return;
  }

  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

export function enforceMethod(
  req: ServerlessRequest,
  res: ServerlessResponse,
  allowedMethod: 'GET' | 'POST'
): boolean {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', allowedMethod);
    res.statusCode = 204;
    res.end();
    return false;
  }

  if (req.method !== allowedMethod) {
    res.setHeader('Allow', allowedMethod);
    sendJson(
      res,
      405,
      { error: `Method not allowed. Use ${allowedMethod}.` },
      { 'Cache-Control': 'no-store' }
    );
    return false;
  }

  return true;
}

export async function readJsonBody(
  req: ServerlessRequest
): Promise<{ ok: true; data: unknown } | { ok: false; status: number; error: string }> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return { ok: true, data: req.body };
    }
    if (Buffer.isBuffer(req.body)) {
      if (req.body.byteLength > MAX_BODY_BYTES) {
        return { ok: false, status: 413, error: 'Request payload is too large.' };
      }
      try {
        return { ok: true, data: JSON.parse(req.body.toString('utf8')) };
      } catch {
        return { ok: false, status: 400, error: 'Invalid JSON request body.' };
      }
    }
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        return { ok: false, status: 413, error: 'Request payload is too large.' };
      }
      try {
        return { ok: true, data: JSON.parse(req.body) };
      } catch {
        return { ok: false, status: 400, error: 'Invalid JSON request body.' };
      }
    }
  }

  // Fallback stream reader for runtimes that do not pre-parse JSON bodies
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const finish = (result: { ok: true; data: unknown } | { ok: false; status: number; error: string }) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        finish({ ok: false, status: 413, error: 'Request payload is too large.' });
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        finish({ ok: true, data: {} });
        return;
      }
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        finish({ ok: true, data: JSON.parse(text) });
      } catch {
        finish({ ok: false, status: 400, error: 'Invalid JSON request body.' });
      }
    });

    req.on('error', () => {
      finish({ ok: false, status: 400, error: 'Could not read request body.' });
    });
  });
}

export function getQueryParam(req: ServerlessRequest, key: string): string {
  const queryVal = req.query?.[key];
  if (typeof queryVal === 'string') return queryVal;
  if (Array.isArray(queryVal) && typeof queryVal[0] === 'string') return queryVal[0];

  if (req.url) {
    try {
      const url = new URL(req.url, 'http://localhost');
      return url.searchParams.get(key) ?? '';
    } catch {
      return '';
    }
  }

  return '';
}
