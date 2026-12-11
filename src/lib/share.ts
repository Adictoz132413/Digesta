/**
 * Videos compartidos desde otra app (p. ej. «Compartir → Vitalia» en YouTube).
 * El manifiesto declara un «share target» que abre la app con ?url=…&text=…
 */
import { extractUrl } from '@/db/videos';

/** Lee el enlace compartido (si lo hay) y limpia la dirección. */
export function sharedVideoFromLocation(loc: Location = window.location): string | undefined {
  const q = new URLSearchParams(loc.search);
  if (!q.has('url') && !q.has('text') && !q.has('title')) return undefined;
  const found = [q.get('url'), q.get('text'), q.get('title')].map((v) => (v ? extractUrl(v) : undefined)).find(Boolean);
  try {
    history.replaceState(null, '', `${loc.pathname}${loc.hash || '#/inicio'}`);
  } catch {
    /* sin historial */
  }
  return found;
}
