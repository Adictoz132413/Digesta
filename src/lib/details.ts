/**
 * Datos del video que no se oyen: la descripción que escribió el autor (ahí
 * suelen estar las cantidades de una receta), quién lo hizo y la portada.
 * Los trae Supadata con la clave de la persona (1 crédito por video).
 *
 * Nada de esto es indispensable: si falla, se analiza sólo la transcripción.
 */
import { callSupadata, readTranscriptPrefs, transcriptReady, wait, type TranscriptPrefs } from './transcript';

export interface VideoDetails {
  /** Descripción del autor; "" si el video no tiene. */
  description: string;
  author?: string;
  /** Id del video en su plataforma (los enlaces cortos de TikTok no lo traen). */
  mediaId?: string;
  coverUrl?: string;
}

interface Metadata {
  id?: string | null;
  title?: string | null;
  description?: string | null;
  author?: { displayName?: string | null; username?: string | null } | null;
  media?: { thumbnailUrl?: string | null; url?: string | null; items?: { thumbnailUrl?: string | null; url?: string | null }[] } | null;
}

const MAX_DESCRIPTION = 10_000;

/** undefined si no se pudo consultar. Sólo lanza si la persona canceló. */
export async function fetchDetails(url: string, opts: { prefs?: TranscriptPrefs; signal?: AbortSignal; retryMs?: number } = {}): Promise<VideoDetails | undefined> {
  const prefs = opts.prefs ?? readTranscriptPrefs();
  if (!transcriptReady(prefs)) return undefined;
  try {
    const get = () => callSupadata(`/metadata?url=${encodeURIComponent(url)}`, prefs.apiKey, opts.signal);
    let res = await get();
    if (res.status === 429) {
      // El plan gratis permite una solicitud por segundo
      await wait(opts.retryMs ?? 1300, opts.signal);
      res = await get();
    }
    if (res.status !== 200) return undefined;
    const m = (await res.json()) as Metadata;
    const first = m.media?.items?.[0];
    return {
      description: (m.description ?? '').trim().slice(0, MAX_DESCRIPTION),
      author: m.author?.displayName?.trim() || m.author?.username?.trim() || undefined,
      mediaId: m.id?.trim() || undefined,
      coverUrl: m.media?.thumbnailUrl ?? m.media?.url ?? first?.thumbnailUrl ?? first?.url ?? undefined,
    };
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    return undefined;
  }
}

const COVER_SIDE = 900;

/**
 * Descarga la portada y la deja pequeña (data URL JPEG) para guardarla en el
 * teléfono: los enlaces de TikTok e Instagram vencen a los pocos días.
 */
export async function fetchCover(coverUrl: string, timeoutMs = 10_000): Promise<string | undefined> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(coverUrl, { signal: ctrl.signal, referrerPolicy: 'no-referrer', credentials: 'omit' });
    if (!res.ok) return undefined;
    const bmp = await createImageBitmap(await res.blob());
    const k = Math.min(1, COVER_SIDE / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * k);
    canvas.height = Math.round(bmp.height * k);
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const data = canvas.toDataURL('image/jpeg', 0.8);
    return data.startsWith('data:image/jpeg') ? data : undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(t);
  }
}
