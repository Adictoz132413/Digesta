import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchTranscript, testTranscript, TranscriptError, transcriptReady } from '@/lib/transcript';
import { authorFromUrl, normalizeVideoUrl, platformOf } from '@/db/videos';
import { shoppingText, whatsappUrl } from '@/db/shopping';
import type { ShoppingItem } from '@/domain/types';

const prefs = { apiKey: 'sd_1234567890abcdef' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('transcripción automática (Supadata)', () => {
  it('sin clave no está lista', () => {
    expect(transcriptReady({ apiKey: '' })).toBe(false);
    expect(transcriptReady(prefs)).toBe(true);
  });

  it('respuesta inmediata: devuelve el texto y manda la clave y el enlace', async () => {
    const f = vi.fn().mockResolvedValue(json(200, { content: 'Hoy hacemos arepas de quinua', lang: 'es', availableLangs: ['es'] }));
    vi.stubGlobal('fetch', f);
    const r = await fetchTranscript('https://www.tiktok.com/@cocina/video/123', { prefs });
    expect(r).toEqual({ text: 'Hoy hacemos arepas de quinua', lang: 'es' });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('https://api.supadata.ai/v1/transcript?url=https%3A%2F%2Fwww.tiktok.com%2F%40cocina%2Fvideo%2F123&text=true&mode=auto');
    expect(init.headers['x-api-key']).toBe(prefs.apiKey);
  });

  it('video sin subtítulos: espera el trabajo hasta que termina', async () => {
    const f = vi
      .fn()
      .mockResolvedValueOnce(json(202, { jobId: 'job-1' }))
      .mockResolvedValueOnce(json(200, { status: 'active' }))
      .mockResolvedValueOnce(json(200, { status: 'completed', content: [{ text: 'Hola' }, { text: 'mundo' }], lang: 'es' }));
    vi.stubGlobal('fetch', f);
    const statuses: string[] = [];
    const r = await fetchTranscript('https://www.instagram.com/reel/abc/', { prefs, pollMs: 1, onStatus: (s) => statuses.push(s) });
    expect(r.text).toBe('Hola mundo');
    expect(statuses).toEqual(['buscando', 'generando']);
    expect(f.mock.calls[1][0]).toBe('https://api.supadata.ai/v1/transcript/job-1');
  });

  it('errores con mensajes claros', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(401, { error: 'unauthorized' })));
    await expect(fetchTranscript('https://youtu.be/abcdefghijk', { prefs })).rejects.toMatchObject({ code: 'clave' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(206, { error: 'transcript-unavailable' })));
    await expect(fetchTranscript('https://youtu.be/abcdefghijk', { prefs })).rejects.toMatchObject({ code: 'sin_transcripcion' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(429, { error: 'limit-exceeded' })));
    await expect(fetchTranscript('https://youtu.be/abcdefghijk', { prefs })).rejects.toMatchObject({ code: 'limite' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(404, { error: 'not-found' })));
    await expect(fetchTranscript('https://youtu.be/abcdefghijk', { prefs })).rejects.toMatchObject({ code: 'privado' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(json(202, { jobId: 'j' })).mockResolvedValueOnce(json(200, { status: 'failed', error: { error: 'transcript-unavailable' } })));
    await expect(fetchTranscript('https://youtu.be/abcdefghijk', { prefs, pollMs: 1 })).rejects.toMatchObject({ code: 'sin_transcripcion' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(fetchTranscript('https://youtu.be/abcdefghijk', { prefs })).rejects.toBeInstanceOf(TranscriptError);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(200, { content: [] })));
    await expect(fetchTranscript('https://youtu.be/abcdefghijk', { prefs })).rejects.toMatchObject({ code: 'sin_transcripcion' });
  });

  it('probar la clave muestra los créditos', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(200, { organizationId: 'o', plan: 'Free', maxCredits: 100, usedCredits: 7 })));
    expect(await testTranscript(prefs)).toEqual({ plan: 'Free', used: 7, max: 100 });
  });
});

describe('enlaces de otras plataformas', () => {
  it('reconoce la plataforma', () => {
    expect(platformOf('https://youtube.com/shorts/abcdefghijk')).toBe('YouTube');
    expect(platformOf('https://vm.tiktok.com/ZMabc/')).toBe('TikTok');
    expect(platformOf('https://www.instagram.com/reel/C1abc/')).toBe('Instagram');
    expect(platformOf('https://x.com/a/status/1')).toBe('X');
    expect(platformOf('https://fb.watch/abc')).toBe('Facebook');
    expect(platformOf('https://ejemplo.com/v.mp4')).toBe('Video');
  });

  it('limpia los parámetros de rastreo y saca el autor de TikTok', () => {
    expect(normalizeVideoUrl('https://www.instagram.com/reel/C1abc/?igsh=MTIz&utm_source=ig').url).toBe('https://www.instagram.com/reel/C1abc/');
    expect(normalizeVideoUrl('Mira https://www.tiktok.com/@cocina.sana/video/123?is_from_webapp=1&sender_device=pc').url).toBe('https://www.tiktok.com/@cocina.sana/video/123');
    expect(authorFromUrl('https://www.tiktok.com/@cocina.sana/video/123')).toBe('@cocina.sana');
  });
});

describe('compartir la lista por WhatsApp', () => {
  const item = (text: string, extra: Partial<ShoppingItem> = {}): ShoppingItem => ({ id: text, text, done: false, createdAt: 1, updatedAt: 1, ...extra });
  it('arma el texto con lo pendiente, agrupado por receta', () => {
    const t = shoppingText([item('Leche'), item('Quinua', { quantity: '1 taza', recipeName: 'Arepas de quinua' }), item('Sal', { recipeName: 'Arepas de quinua', done: true })]);
    expect(t).toBe('🛒 *Lista de compras*\n\n*Arepas de quinua*\n• Quinua — 1 taza\n\n*Otros*\n• Leche');
    expect(whatsappUrl('a b')).toBe('https://wa.me/?text=a%20b');
  });
});
