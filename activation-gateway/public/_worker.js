import { gateway } from './gateway.mjs';

export default {
    async fetch(request, env) {
        const path = new URL(request.url).pathname;
        const activation = path === '/activate' && ['POST', 'OPTIONS'].includes(request.method);
        const health = path === '/activation-health' && request.method === 'GET';
        if (!activation && !health) return gateway(request);
        try {
            if (health) {
                const url = new URL('/health', request.url);
                return await env.ACTIVATION.fetch(new Request(url));
            }
            return await env.ACTIVATION.fetch(request);
        } catch {
            return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });
        }
    },
};
