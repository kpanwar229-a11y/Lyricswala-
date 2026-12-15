import {
  buildSitemapXml,
  getPublicSongsForVercel,
  resolveBaseUrl,
} from './_seoCore.js';

export default async function handler(req, res) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    res.end('Method Not Allowed');
    return;
  }

  const baseUrl = resolveBaseUrl(req);
  const publishedSongs = await getPublicSongsForVercel();
  const xml = buildSitemapXml(baseUrl, publishedSongs);
  const byteLength = Buffer.byteLength(xml, 'utf8');

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Content-Length', String(byteLength));
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=600');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(xml);
}
