// Checks a "Sign in with Google / Apple" ID token: signature, issuer, audience, expiry.
import { b64urlDecode, now } from './core.js';

export const PROVIDERS = {
  google: {
    issuers: ['https://accounts.google.com', 'accounts.google.com'],
    jwksUrl: 'https://www.googleapis.com/oauth2/v3/certs',
    audience: (env) => env.GOOGLE_CLIENT_ID,
  },
  apple: {
    issuers: ['https://appleid.apple.com'],
    jwksUrl: 'https://appleid.apple.com/auth/keys',
    audience: (env) => env.APPLE_CLIENT_ID,
  },
};

const cache = new Map(); // jwksUrl -> { keys, at }

export async function fetchJwks(url) {
  const hit = cache.get(url);
  if (hit && now() - hit.at < 3600) return hit.keys;
  const res = await fetch(url);
  if (!res.ok) throw new Error('jwks_unavailable');
  const keys = (await res.json()).keys || [];
  cache.set(url, { keys, at: now() });
  return keys;
}

// Returns the token's claims, or throws Error(code).
export async function verifyIdToken(token, { issuers, jwksUrl, audience }, getJwks = fetchJwks) {
  if (!audience) throw new Error('provider_not_configured');
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('bad_token');
  let header, claims;
  try {
    header = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
  } catch { throw new Error('bad_token'); }
  if (header.alg !== 'RS256') throw new Error('bad_token');

  const jwk = (await getJwks(jwksUrl)).find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!jwk) throw new Error('unknown_key');
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlDecode(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  if (!ok) throw new Error('bad_signature');

  const t = now();
  if (!issuers.includes(claims.iss)) throw new Error('wrong_issuer');
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(audience)) throw new Error('wrong_audience');
  if (!claims.exp || claims.exp < t - 30) throw new Error('expired');
  if (claims.iat && claims.iat > t + 300) throw new Error('bad_token');
  if (!claims.sub) throw new Error('bad_token');
  return claims;
}
