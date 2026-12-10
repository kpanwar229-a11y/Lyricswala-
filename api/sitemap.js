import {
  buildSitemapXml,
  getPublicSongsForVercel,
  resolveBaseUrl,
} from './_seoCore.js';

export default async function handler(req, res) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.status(405).send('Method Not Allowed');
    return;
  }

  const baseUrl = resolveBaseUrl(req);
  const publishedSongs = await getPublicSongsForVercel();
  const xml = buildSitemapXml(baseUrl, publishedSongs);

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(xml);
}
