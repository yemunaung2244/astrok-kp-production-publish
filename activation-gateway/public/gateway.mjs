const UPSTREAM = 'https://fcpthokvadwbgwtrdkvi.supabase.co';
const WEB_ORIGIN = 'https://yemunaung2244.github.io';
const PREFIXES = ['/auth/', '/rest/', '/functions/', '/storage/', '/realtime/', '/graphql/'];
const PUBLIC_KEY = 'sb_publishable_IWZuEAcaNVpHzJ6cr7A0HA_g-xWUeEl';
const noCache = { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
export function isGatewayPath(path) {
  return path === '/gateway-health' || path === '/gateway-check' || PREFIXES.some(p => path.startsWith(p));
}
export async function gateway(request, fetchUpstream = fetch) {
  const incoming = new URL(request.url);
  if (incoming.pathname === '/gateway-health') return new Response(JSON.stringify({ service: 'AstroK API Gateway', ready: true }), { headers: noCache });
  if (incoming.pathname === '/gateway-check') {
    if (request.method !== 'GET') return new Response(null, { status: 405 });
    const started = Date.now();
    try {
      const result = await fetchUpstream(`${UPSTREAM}/auth/v1/health`, {
        headers: { apikey: PUBLIC_KEY }, signal: AbortSignal.timeout(10000), redirect: 'manual',
      });
      await result.body?.cancel();
      return new Response(JSON.stringify({ upstreamReachable: result.ok, status: result.status,
        elapsedMs: Date.now() - started }), { status: result.ok ? 200 : 502, headers: noCache });
    } catch {
      return new Response(JSON.stringify({ upstreamReachable: false, elapsedMs: Date.now() - started }), { status: 504, headers: noCache });
    }
  }
  if (!PREFIXES.some(p => incoming.pathname.startsWith(p))) return new Response(null, { status: 404 });
  const upstream = new URL(incoming.pathname + incoming.search, UPSTREAM);
  // Construct a fresh upstream request. Copying Cloudflare/browser fingerprint
  // headers made Supabase's edge reject payment calls with error 1010.
  const headers = new Headers();
  const allowed = ['authorization','apikey','content-type','accept','accept-profile',
    'content-profile','prefer','range','range-unit','x-client-info',
    'x-supabase-api-version','x-upsert','x-mmpay-nonce','x-mmpay-signature'];
  if (request.method === 'OPTIONS') {
    allowed.push('origin', 'access-control-request-method', 'access-control-request-headers');
  } else if (request.headers.get('origin') === WEB_ORIGIN) {
    allowed.push('origin');
  }
  for (const name of allowed) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (incoming.pathname === '/auth/v1/health' && request.method === 'GET' && !headers.has('apikey')) {
    headers.set('apikey', PUBLIC_KEY);
  }
  if (request.headers.get('upgrade')?.toLowerCase() === 'websocket') {
    for (const name of ['upgrade','connection','sec-websocket-key','sec-websocket-version','sec-websocket-protocol']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);
  try {
    const result = await fetchUpstream(upstream, {
      method: request.method, headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
      redirect: 'manual', signal: controller.signal, duplex: 'half',
    });
    if (result.status === 101) return result;
    const responseHeaders = new Headers(result.headers);
    responseHeaders.set('Cache-Control', 'no-store');
    responseHeaders.delete('set-cookie');
    const location = responseHeaders.get('location');
    if (location) {
      const destination = new URL(location, upstream);
      if (destination.origin === UPSTREAM && PREFIXES.some(p => destination.pathname.startsWith(p))) {
        responseHeaders.set('location', incoming.origin + destination.pathname + destination.search + destination.hash);
      }
    }
    return new Response(result.body, { status: result.status, statusText: result.statusText, headers: responseHeaders });
  } catch {
    return new Response(JSON.stringify({ error: controller.signal.aborted ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE' }),
      { status: controller.signal.aborted ? 504 : 502, headers: noCache });
  } finally { clearTimeout(timer); }
}
