import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { openDbForTests } from '@/db/db';
import { addVideo, coverOf, findVideoByUrl, playerFor, updateVideo } from '@/db/videos';
import { exportBackupJson, importBackup } from '@/db/backup';
import { wipeAll } from '@/db/repo';
import { userMessage } from '@/ai/client';
import { DEFAULT_AI_PREFS, readAiPrefs } from '@/ai/ai';
import { fetchDetails } from '@/lib/details';
import { activatePro, getEdition, initEdition, setEdition, setEditionsOnForTests } from '@/lib/edition';

const prefs = { apiKey: 'sd_1234567890abcdef' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const TIKTOK = 'https://www.tiktok.com/@rubi.chef/video/7286128736045452550';

let n = 0;
beforeEach(() => {
  openDbForTests(`test-ediciones-${n++}`);
  localStorage.clear();
});
afterEach(() => vi.unstubAllGlobals());

describe('descripción y portada del video', () => {
  it('trae la descripción, el autor, el id y la portada', async () => {
    const f = vi.fn().mockResolvedValue(json(200, { id: '7286128736045452550', description: ' Leche 1 taza ', author: { displayName: 'Rubí' }, media: { type: 'video', thumbnailUrl: 'https://p19.tiktokcdn.com/a.jpg' } }));
    vi.stubGlobal('fetch', f);
    expect(await fetchDetails(TIKTOK, { prefs })).toEqual({ description: 'Leche 1 taza', author: 'Rubí', mediaId: '7286128736045452550', coverUrl: 'https://p19.tiktokcdn.com/a.jpg' });
    expect(f.mock.calls[0][0]).toBe(`https://api.supadata.ai/v1/metadata?url=${encodeURIComponent(TIKTOK)}`);
  });

  it('si va muy rápido (una solicitud por segundo), espera y reintenta una vez', async () => {
    const f = vi.fn().mockResolvedValueOnce(json(429, {})).mockResolvedValueOnce(json(200, { description: null, media: null }));
    vi.stubGlobal('fetch', f);
    expect(await fetchDetails(TIKTOK, { prefs, retryMs: 1 })).toMatchObject({ description: '' });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('si falla no estorba: el video se analiza con lo que haya', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(404, {})));
    expect(await fetchDetails(TIKTOK, { prefs })).toBeUndefined();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    expect(await fetchDetails(TIKTOK, { prefs })).toBeUndefined();
  });

  it('cancelar sí se respeta', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('Cancelado', 'AbortError')));
    await expect(fetchDetails(TIKTOK, { prefs })).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('la IA recibe la descripción aparte de la transcripción', () => {
    const m = userMessage({ title: 'Changua', text: 'Partes iguales de agua y leche', description: 'Agua 1 taza' });
    expect(m).toContain('Descripción que escribió el autor:\nAgua 1 taza');
    expect(m).toContain('Transcripción o resumen:\nPartes iguales');
    expect(userMessage({ text: '', description: 'Agua 1 taza' })).toContain('no tiene voz');
  });

  it('se guardan con el video y van en la copia de seguridad', async () => {
    const cover = 'data:image/jpeg;base64,AAAA';
    const v = await addVideo({ url: TIKTOK, title: 'Changua', topic: 'Recetas', description: 'Agua 1 taza', mediaId: '7286128736045452550', cover });
    expect(coverOf(v)).toBe(cover);
    expect(await updateVideo(v.id, { favorite: true })).toMatchObject({ cover, description: 'Agua 1 taza' });
    const copy = await exportBackupJson();
    await wipeAll();
    await importBackup(copy, 'replace');
    const { getDb } = await import('@/db/db');
    expect(await getDb().videos.get(v.id)).toMatchObject({ cover, description: 'Agua 1 taza' });
    await expect(addVideo({ url: TIKTOK, title: 'x', topic: 'Otros', cover: 'https://otro.sitio/a.jpg' })).rejects.toThrow();
  });
});

describe('ver el video dentro de la app', () => {
  it('arma el reproductor de cada plataforma', () => {
    expect(playerFor({ url: 'https://www.youtube.com/watch?v=abcdefghijk', youtubeId: 'abcdefghijk' })?.src).toContain('youtube-nocookie.com/embed/abcdefghijk');
    expect(playerFor({ url: TIKTOK })).toMatchObject({ src: expect.stringContaining('tiktok.com/player/v1/7286128736045452550'), vertical: true });
    expect(playerFor({ url: 'https://vm.tiktok.com/ZMabc/', mediaId: '7286128736045452550' })?.src).toContain('/7286128736045452550');
    expect(playerFor({ url: 'https://vm.tiktok.com/ZMabc/' })).toBeUndefined();
    expect(playerFor({ url: 'https://www.instagram.com/reels/C1abc_-9/' })?.src).toBe('https://www.instagram.com/reel/C1abc_-9/embed/');
    expect(playerFor({ url: 'https://www.instagram.com/cocina/p/C1abc_-9/' })?.src).toBe('https://www.instagram.com/p/C1abc_-9/embed/');
    expect(playerFor({ url: 'https://x.com/a/status/1' })).toBeUndefined();
  });
});

describe('mismo video con otro enlace', () => {
  it('no se repite aunque cambien los códigos de rastreo, ni con los guardados antes', async () => {
    const reel = 'https://www.instagram.com/reel/DgyELAlR0yo/';
    const v = await addVideo({ url: `${reel}?utm_source=ig_web_copy_link&hvrq=MzRl==&avpt=MzRl==`, title: 'Ñoquis', topic: 'Recetas' });
    expect(v.url).toBe(reel);
    const { getDb } = await import('@/db/db');
    await getDb().videos.put({ ...v, url: `${reel}?hvrq=MzRl%3D%3D` });
    expect((await findVideoByUrl(`${reel}?igsh=otro`))?.id).toBe(v.id);
  });
});

describe('versión de recetas y versión Pro', () => {
  beforeAll(() => setEditionsOnForTests(true));
  afterAll(() => setEditionsOnForTests(false));

  it('un teléfono nuevo empieza en recetas y se queda ahí aunque guarde videos', async () => {
    expect(await initEdition()).toBe('recetas');
    await addVideo({ url: TIKTOK, title: 'Changua', topic: 'Recetas' });
    expect(await initEdition()).toBe('recetas');
  });

  it('quien ya tenía Vitalia queda en Pro sin hacer nada', async () => {
    await addVideo({ url: TIKTOK, title: 'Changua', topic: 'Recetas' });
    expect(await initEdition()).toBe('pro');
  });

  it('también si borró todo, porque ya la había usado', async () => {
    localStorage.setItem('digesta:metas-iniciadas', '1');
    expect(await initEdition()).toBe('pro');
  });

  it('el código activa Pro; uno equivocado no', async () => {
    const hash = createHash('sha256').update('VITALIAABCD').digest('hex');
    setEdition('recetas');
    expect(await activatePro('otro', hash)).toBe(false);
    expect(await activatePro('', hash)).toBe(false);
    expect(getEdition()).toBe('recetas');
    expect(await activatePro(' vitalia-abcd ', hash)).toBe(true);
    expect(getEdition()).toBe('pro');
  });
});

describe('por ahora sin separar versiones', () => {
  it('un teléfono nuevo ve todo', async () => {
    expect(await initEdition()).toBe('pro');
    setEdition('recetas');
    expect(getEdition()).toBe('pro');
  });
});

describe('modelo de IA', () => {
  it('siempre Opus, aunque antes estuviera elegido otro', () => {
    localStorage.setItem('digesta:ia', JSON.stringify({ enabled: true, apiKey: 'x', model: 'claude-haiku-5-5' }));
    expect(readAiPrefs()).toMatchObject({ enabled: true, apiKey: 'x', model: 'claude-opus-5-5' });
    expect(DEFAULT_AI_PREFS.model).toBe('claude-opus-5-5');
  });
});
