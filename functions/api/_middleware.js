// CORS for the public game APIs, so portal builds of the games (CrazyGames, itch.io,
// OpenGame...) hosted on other origins can use the shared leaderboards and Postcard
// Planet places. No cookies/credentials are used, so a wildcard origin is safe.
// The admin endpoints stay same-origin only.
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '86400',
};

export async function onRequest({ request, next }) {
  const path = new URL(request.url).pathname;
  if (path.startsWith('/api/pp/admin')) return next();
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const res = await next();
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(CORS)) out.headers.set(k, v);
  return out;
}
