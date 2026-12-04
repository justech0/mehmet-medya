import { isIP } from 'node:net';

// Astro's adapter address is used directly by default. Never trust client-supplied XFF.
// Keep Astro security.allowedDomains unset: it otherwise resolves the FIRST XFF entry.
export function clientIp(request: Request, adapterAddress: string, env: Record<string, string | undefined> = process.env) {
  const normalize = (ip: string) => ip.toLowerCase().replace(/^::ffff:(?=\d+\.)/, '');
  const connecting = normalize(adapterAddress);
  if (!isIP(connecting)) return 'unknown';
  const trusted = (env.TRUSTED_PROXY_IPS || '').split(',').map(ip => normalize(ip.trim())).filter(ip => isIP(ip));
  if (trusted.includes(connecting)) {
    // Hostinger appends the connecting visitor; user-supplied earlier entries are ignored.
    const last = request.headers.get('X-Forwarded-For')?.split(',').at(-1)?.trim();
    if (last && isIP(last)) return normalize(last);
  }
  return connecting;
}
