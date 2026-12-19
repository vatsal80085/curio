import type { IncomingMessage, ServerResponse } from 'node:http';
import { isAuthenticated, isCloudConfigured } from '../_lib/auth.js';

export default function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      cloudEnabled: isCloudConfigured(),
      authenticated: isAuthenticated(req),
    })
  );
}
