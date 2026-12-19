import type { IncomingMessage, ServerResponse } from 'node:http';
import { isCloudConfigured, setSessionCookie, verifyPassphrase } from '../_lib/auth.js';

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? (JSON.parse(text) as Record<string, unknown>) : {};
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  if (!isCloudConfigured()) {
    res.statusCode = 503;
    res.end(JSON.stringify({ error: 'Cloud database is not configured.' }));
    return;
  }

  try {
    const body = await readJsonBody(req);
    const passphrase = typeof body.passphrase === 'string' ? body.passphrase : '';

    if (!verifyPassphrase(passphrase)) {
      res.statusCode = 401;
      res.end(JSON.stringify({ error: 'Incorrect passphrase.' }));
      return;
    }

    setSessionCookie(res);
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true }));
  } catch {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: 'Invalid request body.' }));
  }
}
