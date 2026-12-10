import {
  findSongBySlug,
  getPublicSongsForVercel,
  getSongCanonicalSlug,
} from '../_seoCore.js';

export default async function handler(req, res) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const songs = await getPublicSongsForVercel();
  const slugParam = req.query?.slug;
  const rawSlug = Array.isArray(slugParam) ? slugParam[0] : slugParam;

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');

  if (typeof rawSlug === 'string' && rawSlug.trim().length > 0) {
    const song = findSongBySlug(songs, rawSlug);
    if (!song) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'Song not found.' }));
      return;
    }
    const canonicalSlug = getSongCanonicalSlug(song, songs);
    const relatedSongs = songs
      .filter((other) => other.id !== song.id && other.category === song.category)
      .slice(0, 8);
    res.statusCode = 200;
    res.end(JSON.stringify({ song, canonicalSlug, relatedSongs }));
    return;
  }

  res.statusCode = 200;
  res.end(JSON.stringify({ songs }));
}
