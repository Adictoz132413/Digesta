/**
 * Transcripción automática de videos con Supadata (https://supadata.ai), con
 * la clave de la persona. Sirve para YouTube (cortos y largos), TikTok,
 * Instagram, X y Facebook: trae los subtítulos que existan o, si no hay,
 * los genera con IA a partir del audio.
 *
 * Sólo se envía el enlace del video. La clave se guarda sólo en el teléfono.
 */

const KEY = 'vitalia:supadata';
const API = 'https://api.supadata.ai/v1';

export interface TranscriptPrefs {
  apiKey: string;
}

export function readTranscriptPrefs(): TranscriptPrefs {
  try {
    return { apiKey: '', ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { apiKey: '' };
  }
}

export function writeTranscriptPrefs(p: TranscriptPrefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* sin almacenamiento */
  }
}

export function transcriptReady(p: TranscriptPrefs = readTranscriptPrefs()): boolean {
  return p.apiKey.trim().length >= 10;
}

export class TranscriptError extends Error {
  constructor(
    message: string,
    readonly code: 'clave' | 'sin_transcripcion' | 'privado' | 'limite' | 'red' | 'tiempo' | 'otro',
  ) {
    super(message);
  }
}

interface ApiError {
  error?: string;
  message?: string;
  details?: string;
}

async function errorFrom(res: Response): Promise<TranscriptError> {
  let body: ApiError = {};
  try {
    body = (await res.json()) as ApiError;
  } catch {
    /* sin cuerpo */
  }
  const code = body.error ?? '';
  if (res.status === 401 || code === 'unauthorized') return new TranscriptError('La clave de Supadata no es válida. Revísala en Ajustes.', 'clave');
  if (res.status === 206 || code === 'transcript-unavailable') return new TranscriptError('Este video no tiene transcripción disponible. Pega un resumen o la transcripción a mano.', 'sin_transcripcion');
  if (res.status === 403 || res.status === 404 || code === 'forbidden' || code === 'not-found')
    return new TranscriptError('No pude abrir ese video: puede ser privado, tener restricción de edad o no existir. Prueba con un video público.', 'privado');
  if (res.status === 429 || code === 'limit-exceeded') return new TranscriptError('Se acabaron los créditos de Supadata de este mes (o hiciste muchas solicitudes seguidas).', 'limite');
  if (res.status === 402 || code === 'upgrade-required' || code === 'payment-failed') return new TranscriptError('Tu plan de Supadata no permite esto. Revisa tu cuenta en supadata.ai.', 'limite');
  const detail = (body.details || body.message || '').slice(0, 160);
  return new TranscriptError(`Supadata devolvió un error (${res.status})${detail ? `: ${detail}` : ''}.`, 'otro');
}

export async function callSupadata(path: string, apiKey: string, signal?: AbortSignal): Promise<Response> {
  try {
    return await fetch(`${API}${path}`, { headers: { 'x-api-key': apiKey.trim() }, signal });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new TranscriptError('Sin conexión con el servicio de transcripción.', 'red');
  }
}

export const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Cancelado', 'AbortError'));
    });
  });

/** Texto plano de lo que dice el video. Espera si el servicio tiene que generarlo con IA. */
export async function fetchTranscript(
  url: string,
  opts: { prefs?: TranscriptPrefs; onStatus?: (s: 'buscando' | 'generando') => void; signal?: AbortSignal; pollMs?: number; maxWaitMs?: number } = {},
): Promise<{ text: string; lang?: string }> {
  const prefs = opts.prefs ?? readTranscriptPrefs();
  if (!transcriptReady(prefs)) throw new TranscriptError('Configura la transcripción automática en Ajustes.', 'clave');
  opts.onStatus?.('buscando');
  const res = await callSupadata(`/transcript?url=${encodeURIComponent(url)}&text=true&mode=auto`, prefs.apiKey, opts.signal);
  if (res.status === 202) {
    const { jobId } = (await res.json()) as { jobId?: string };
    if (!jobId) throw new TranscriptError('El servicio de transcripción respondió sin trabajo.', 'otro');
    opts.onStatus?.('generando');
    const start = Date.now();
    const maxWait = opts.maxWaitMs ?? 15 * 60_000;
    for (;;) {
      if (Date.now() - start > maxWait) throw new TranscriptError('La transcripción está tardando demasiado. Intenta de nuevo en unos minutos.', 'tiempo');
      await wait(opts.pollMs ?? 1500, opts.signal);
      const r = await callSupadata(`/transcript/${encodeURIComponent(jobId)}`, prefs.apiKey, opts.signal);
      if (!r.ok) throw await errorFrom(r);
      const job = (await r.json()) as { status: string; content?: unknown; lang?: string; error?: ApiError | null };
      if (job.status === 'completed') return toText(job.content, job.lang);
      if (job.status === 'failed') {
        const code = job.error?.error;
        if (code === 'transcript-unavailable') throw new TranscriptError('Este video no tiene transcripción disponible. Pega un resumen o la transcripción a mano.', 'sin_transcripcion');
        throw new TranscriptError(`No se pudo transcribir el video${job.error?.message ? `: ${job.error.message}` : ''}.`, 'otro');
      }
    }
  }
  if (res.status !== 200) throw await errorFrom(res);
  const body = (await res.json()) as { content?: unknown; lang?: string };
  return toText(body.content, body.lang);
}

function toText(content: unknown, lang?: string): { text: string; lang?: string } {
  const text = typeof content === 'string' ? content : Array.isArray(content) ? content.map((c) => (c as { text?: string }).text ?? '').join(' ') : '';
  if (!text.trim()) throw new TranscriptError('No se detectó voz en el video. Pega un resumen o la transcripción a mano.', 'sin_transcripcion');
  return { text: text.trim(), lang };
}

/** Comprueba la clave y devuelve los créditos usados del mes. */
export async function testTranscript(prefs: TranscriptPrefs): Promise<{ plan: string; used: number; max: number }> {
  const res = await callSupadata('/me', prefs.apiKey);
  if (!res.ok) throw await errorFrom(res);
  const me = (await res.json()) as { plan?: string; usedCredits?: number; maxCredits?: number };
  return { plan: me.plan ?? '', used: me.usedCredits ?? 0, max: me.maxCredits ?? 0 };
}
