import { handleApiRequest } from '../server/api.mjs';

export default async function handler(req, res) {
  try {
    // Reconstruct original /api/... path when rewritten via vercel.json
    const urlObj = new URL(req.url, 'http://localhost');
    const rewrittenPath = urlObj.searchParams.get('__path');
    if (rewrittenPath) {
      urlObj.searchParams.delete('__path');
      const restQuery = urlObj.searchParams.toString();
      req.url = restQuery ? `${rewrittenPath}?${restQuery}` : rewrittenPath;
    }

    const handled = await handleApiRequest(req, res);
    if (!handled) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Endpoint tidak ditemukan.' }));
    }
  } catch (err) {
    console.error('[SITRANSISI Vercel API Error]', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Internal Server Error' }));
  }
}
