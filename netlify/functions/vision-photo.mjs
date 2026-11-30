// Retailer packshots only. Redirects are revalidated before each request.
const imageHosts = new Set([
  'www.incenza.com', 'incenza.com', 'www.dior.com', 'www.sephora.fr', 'sephora.fr', 'static.sephora.com',
  'www.sephora.com', 'sephora.com', 'static.sephora.fr', 'media.sephora.eu',
  'm.media-amazon.com', 'images-na.ssl-images-amazon.com',
  'cdn.shopify.com', 'medicube.us', 'byoma.com', 'www.byoma.com'
]);
const types = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']);
const maxBytes = 5 * 1024 * 1024;

function imageUrl(raw, base) {
  const url = new URL(raw, base);
  if (url.protocol !== 'https:' || url.port || url.username || url.password || !imageHosts.has(url.hostname)) throw Error('Photo non prise en charge.');
  if (url.hostname.endsWith('incenza.com') && !/^\/\d{1,8}-product_[a-z0-9_]+\/[a-z0-9-]+\.(?:jpe?g|png|webp)$/i.test(url.pathname)) {
    throw Error('Photo non prise en charge.');
  }
  url.hash = '';
  return url;
}

export default async function handler(request) {
  const origin = request.headers.get('origin') || '';
  const cors = /^https:\/\/((deploy-preview-\d+--)?emmacaulinech\.netlify\.app|emmacaulinech-lab\.github\.io)$/.test(origin)
    ? {'access-control-allow-origin': origin, vary: 'Origin'} : {};
  if (request.method !== 'GET') return new Response(null, {status: 405, headers: cors});
  try {
    const raw = new URL(request.url).searchParams.get('url');
    if (!raw || raw.length > 2500) throw Error('Photo invalide.');
    let url = imageUrl(raw);
    const signal = AbortSignal.timeout(5000);
    for (let redirects = 0; redirects <= 3; redirects++) {
      const upstream = await fetch(url, {redirect: 'manual', signal, headers: {accept: 'image/*'}});
      if ([301, 302, 303, 307, 308].includes(upstream.status)) {
        await upstream.body?.cancel();
        const location = upstream.headers.get('location');
        if (!location) break;
        url = imageUrl(location, url);
        continue;
      }
      const type = upstream.headers.get('content-type')?.split(';')[0].toLowerCase();
      if (!upstream.ok || !types.has(type) || !upstream.body || Number(upstream.headers.get('content-length')) > maxBytes) {
        await upstream.body?.cancel();
        break;
      }
      const reader = upstream.body.getReader();
      const parts = [];
      let bytes = 0;
      try {
        for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
          bytes += chunk.value.byteLength;
          if (bytes > maxBytes) throw Error('Photo trop volumineuse.');
          parts.push(chunk.value);
        }
      } finally { await reader.cancel(); }
      return new Response(new Blob(parts, {type}), {headers: {...cors, 'content-type': type,
        'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=3600'}});
    }
  } catch { /* The app can fall back to an uploaded photo. */ }
  return new Response(null, {status: 422, headers: {...cors, 'cache-control': 'no-store'}});
}
