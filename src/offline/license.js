// Keep validating previously issued keys, including bundles containing the two free systems.
export const SYSTEMS = ['kp', 'trisakka', 'myanmar', 'numerology', 'muhurat', 'tarot', 'vargas', 'vault'];
export const TERMS = ['month', 'year', 'lifetime'];
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

export function encode(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(value) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
}

const algorithm = { name: 'ECDSA', namedCurve: 'P-256' };
const signatureAlgorithm = { name: 'ECDSA', hash: 'SHA-256' };

function claims(input) {
  const { id, system, plan, term, issued, device } = input;
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id ?? '') || !SYSTEMS.includes(system) ||
      !TERMS.includes(term) || !['standard', 'premium'].includes(plan) ||
      (plan === 'standard' && system !== 'kp') ||
      (system === 'vault' && term !== 'lifetime') ||
      (device !== undefined && !/^[A-Za-z0-9_-]{43}$/.test(device)) ||
      !Number.isSafeInteger(issued) || issued <= 0 || issued > 253402300799000) {
    throw new Error('INVALID_CODE');
  }
  return { id, system, plan, term, issued, ...(device ? { device } : {}) };
}

export async function issueLicense(privateJwk, input) {
  const bytes = encoder.encode(JSON.stringify(claims(input)));
  const key = await crypto.subtle.importKey('jwk', privateJwk, algorithm, false, ['sign']);
  return `AKO1.${encode(bytes)}.${encode(await crypto.subtle.sign(signatureAlgorithm, key, bytes))}`;
}

export async function readLicense(publicJwk, token, now = Date.now(), { allowExpired = false } = {}) {
  const parts = /^AKO1\.([A-Za-z0-9_-]{1,512})\.([A-Za-z0-9_-]{86})$/.exec(token.trim());
  if (!parts || !publicJwk?.x || !publicJwk?.y) throw new Error('INVALID_CODE');
  const key = await crypto.subtle.importKey('jwk', publicJwk, algorithm, false, ['verify']);
  const body = decode(parts[1]);
  if (!await crypto.subtle.verify(signatureAlgorithm, key, decode(parts[2]), body)) throw new Error('INVALID_CODE');
  const license = claims(JSON.parse(decoder.decode(body)));
  if (license.issued > now + 300000) throw new Error('INVALID_CODE');
  const expiry = new Date(license.issued);
  if (license.term !== 'lifetime') {
    const day = expiry.getUTCDate();
    expiry.setUTCDate(1);
    expiry.setUTCMonth(expiry.getUTCMonth() + (license.term === 'month' ? 1 : 12));
    const lastDay = new Date(Date.UTC(expiry.getUTCFullYear(), expiry.getUTCMonth() + 1, 0)).getUTCDate();
    expiry.setUTCDate(Math.min(day, lastDay));
    if (!allowExpired && expiry.getTime() <= now) throw new Error('EXPIRED');
  }
  return { ...license, lifetime: license.term === 'lifetime', expiresAt: license.term === 'lifetime' ? null : expiry.toISOString() };
}
