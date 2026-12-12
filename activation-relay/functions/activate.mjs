const upstream = 'https://astrok-telegram-sales-bot.astrok-pro-mobile.workers.dev/activate';
const origins = new Set(['https://yemunaung2244.github.io', 'https://appassets.androidplatform.net']);
const maximumBodyBytes = 4096;

export async function relayActivation(request, fetchUpstream = fetch) {
  const origin = request.headers.get('Origin');
  if (!origins.has(origin)) return new Response(null, { status: 403 });

  const headers = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  const error = (code, status) => Response.json({ error: code }, { status, headers });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return error('METHOD_NOT_ALLOWED', 405);
  if (!/^(?:application\/json|text\/plain)(?:\s*;|$)/i.test(request.headers.get('Content-Type') ?? '')) {
    return error('INVALID_REQUEST', 415);
  }

  try {
    const contentLength = Number(request.headers.get('Content-Length'));
    if (contentLength > maximumBodyBytes) return error('INVALID_REQUEST', 413);
    const body = await request.arrayBuffer();
    if (!body.byteLength || body.byteLength > maximumBodyBytes) return error('INVALID_REQUEST', 400);

    const response = await fetchUpstream(upstream, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin, 'Cache-Control': 'no-store' },
      body,
      redirect: 'error',
      signal: AbortSignal.timeout(6500),
    });
    if (!/^application\/json\b/i.test(response.headers.get('Content-Type') ?? '')) {
      return error('NETWORK_REQUIRED', 502);
    }
    const result = await response.json();
    return Response.json(result, { status: response.status, headers });
  } catch {
    return error('NETWORK_REQUIRED', 503);
  }
}

export default function activate(request) {
  return relayActivation(request);
}
