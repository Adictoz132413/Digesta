import { beforeEach, describe, expect, it } from 'vitest';
import Dexie from 'dexie';
import { getDb, openDbForTests } from '@/db/db';
import { addVideo, deleteVideo, extractUrl, findVideoByUrl, normalizeVideoUrl, parseYouTubeId, syncGoalSource, updateVideo } from '@/db/videos';
import { addGoals, listGoals } from '@/db/goals';
import { addIngredients, clearBought, listShopping, toggleShopping } from '@/db/shopping';
import { exportBackupJson, importBackup, parseBackup } from '@/db/backup';
import { seedStarterContent } from '@/db/seed';
import { ValidationError, wipeAll } from '@/db/repo';
import { sharedVideoFromLocation } from '@/lib/share';

let n = 0;
beforeEach(() => {
  openDbForTests(`test-vitalia-${n++}`);
  localStorage.clear();
});

describe('enlaces de YouTube', () => {
  it('reconoce todos los formatos', () => {
    for (const u of [
      'https://www.youtube.com/watch?v=cgnfJtLc_pY',
      'https://m.youtube.com/watch?feature=share&v=cgnfJtLc_pY',
      'https://youtu.be/cgnfJtLc_pY?si=abc',
      'https://www.youtube.com/shorts/cgnfJtLc_pY',
      'https://www.youtube.com/embed/cgnfJtLc_pY',
      'https://www.youtube.com/live/cgnfJtLc_pY?feature=shared',
    ])
      expect(parseYouTubeId(u)).toBe('cgnfJtLc_pY');
    expect(parseYouTubeId('https://vimeo.com/123')).toBeUndefined();
  });

  it('saca el enlace del texto compartido por YouTube y lo normaliza', () => {
    const shared = 'Miren este video: How Much Sleep Do You Really Need? https://youtu.be/cgnfJtLc_pY?si=x1';
    expect(extractUrl(shared)).toBe('https://youtu.be/cgnfJtLc_pY?si=x1');
    expect(normalizeVideoUrl(shared)).toEqual({ url: 'https://www.youtube.com/watch?v=cgnfJtLc_pY', youtubeId: 'cgnfJtLc_pY' });
    expect(() => normalizeVideoUrl('hola')).toThrow(ValidationError);
  });

  it('lee el video compartido desde otra app y limpia la dirección', () => {
    const loc = { search: '?title=Video&text=' + encodeURIComponent('Mira https://youtu.be/cgnfJtLc_pY'), pathname: '/Digesta/', hash: '' } as Location;
    expect(sharedVideoFromLocation(loc)).toBe('https://youtu.be/cgnfJtLc_pY');
    expect(sharedVideoFromLocation({ search: '', pathname: '/', hash: '' } as Location)).toBeUndefined();
  });
});

describe('videos', () => {
  it('guarda, encuentra repetidos, edita y borra con sus metas', async () => {
    const v = await addVideo({
      url: 'https://youtu.be/abcdefghijk',
      title: 'Arepas de quinua',
      topic: 'Recetas',
      summary: 'Arepas sin harina refinada.',
      keyPoints: ['Remojar la quinua', ' '],
      recipe: { name: 'Arepas de quinua', ingredients: [{ item: 'Quinua', quantity: '1 taza' }, { item: ' ' }], steps: ['Remojar', 'Moler', ''], tips: [] },
      analyzed: true,
    });
    expect(v).toMatchObject({ youtubeId: 'abcdefghijk', url: 'https://www.youtube.com/watch?v=abcdefghijk', keyPoints: ['Remojar la quinua'] });
    expect(v.recipe?.ingredients).toEqual([{ item: 'Quinua', quantity: '1 taza' }]);
    expect(v.recipe?.steps).toEqual(['Remojar', 'Moler']);
    expect((await findVideoByUrl('https://www.youtube.com/shorts/abcdefghijk'))?.id).toBe(v.id);

    await addGoals([{ source: v.title, sourceUrl: v.url, text: 'Comer más quinua' }]);
    const renamed = await updateVideo(v.id, { title: 'Arepas fáciles', favorite: true, notes: 'Me quedaron ricas' });
    await syncGoalSource(renamed);
    expect((await listGoals())[0].source).toBe('Arepas fáciles');
    expect(renamed).toMatchObject({ favorite: true, notes: 'Me quedaron ricas', keyPoints: ['Remojar la quinua'] });

    const noRecipe = await updateVideo(v.id, { recipe: null });
    expect(noRecipe.recipe).toBeUndefined();

    await deleteVideo(v.id, true);
    expect(await getDb().videos.count()).toBe(0);
    expect(await listGoals()).toHaveLength(0);
  });

  it('valida el título', async () => {
    await expect(addVideo({ url: 'https://youtu.be/abcdefghijk', title: ' ', topic: 'Otros' })).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('lista de compras', () => {
  it('agrega ingredientes sin repetir los pendientes, tacha y limpia', async () => {
    expect(await addIngredients([{ item: 'Quinua', quantity: '1 taza' }, { item: 'Sal' }], { recipeName: 'Arepas' })).toBe(2);
    expect(await addIngredients([{ item: 'quinúa' }, { item: 'Aguacate' }])).toBe(1);
    expect(await addIngredients([{ item: 'Quinua' }])).toBe(0);
    let list = await listShopping();
    await toggleShopping(list.find((s) => s.text === 'Sal')!.id);
    list = await listShopping();
    expect(list[list.length - 1]).toMatchObject({ text: 'Sal', done: true });
    expect(await clearBought()).toBe(1);
    expect((await listShopping()).map((s) => s.text)).toEqual(['Quinua', 'Aguacate']);
  });
});

describe('copia de seguridad', () => {
  it('ida y vuelta con videos, metas y compras', async () => {
    const v = await addVideo({ url: 'https://youtu.be/abcdefghijk', title: 'Video', topic: 'Sueño' });
    await addGoals([{ source: v.title, sourceUrl: v.url, text: 'Dormir de lado' }]);
    await addIngredients([{ item: 'Kéfir' }]);
    const json = await exportBackupJson();
    await wipeAll();
    const s = await importBackup(json, 'replace');
    expect(s).toEqual({ videos: 1, goals: 1, shopping: 1, appointments: 0 });
    expect((await getDb().videos.get(v.id))?.title).toBe('Video');
  });

  it('de una copia de DIGESTA recupera las metas', async () => {
    const goal = { id: 'g1', source: 'Video', text: 'Tomar sol', done: true, order: 1, createdAt: 1, updatedAt: 1 };
    const old = JSON.stringify({ format: 'digesta-backup', version: 1, exportedAt: new Date().toISOString(), data: { meals: [{ id: 'm1' }], goals: [goal, { roto: true }] } });
    expect(parseBackup(old).data.goals).toHaveLength(1);
    await importBackup(old, 'merge');
    expect((await listGoals())[0]).toMatchObject({ text: 'Tomar sol', done: true });
  });

  it('rechaza archivos que no son copias', () => {
    expect(() => parseBackup('{"hola":1}')).toThrow(/no es una copia/);
    expect(() => parseBackup('no json')).toThrow(/JSON/);
  });
});

describe('contenido inicial', () => {
  it('agrega las metas y los 3 videos del Dr. Norwitz una sola vez, unidos por el enlace', async () => {
    await seedStarterContent();
    await seedStarterContent();
    const videos = await getDb().videos.toArray();
    expect(videos).toHaveLength(3);
    const goals = await listGoals();
    expect(goals).toHaveLength(28);
    for (const v of videos) {
      const mine = goals.filter((g) => g.sourceUrl === v.url);
      expect(mine.length).toBeGreaterThan(0);
      expect(mine.every((g) => g.source === v.title)).toBe(true);
      expect(v.summary).toBeTruthy();
    }
  });

  it('si la persona borró las metas de un video, ese video no aparece solo', async () => {
    const { GOAL_PRESETS } = await import('@/domain/goalPresets');
    for (const p of GOAL_PRESETS) localStorage.setItem(`digesta:lista:${p.sourceUrl}`, '1');
    localStorage.setItem('digesta:metas-iniciadas', '1');
    const sleep = GOAL_PRESETS.find((p) => p.video.topic === 'Sueño')!;
    await addGoals(sleep.items.map((i) => ({ ...i, source: sleep.source, sourceUrl: sleep.sourceUrl })));
    await seedStarterContent();
    const videos = await getDb().videos.toArray();
    expect(videos.map((v) => v.url)).toEqual([sleep.sourceUrl]);
  });
});

describe('actualización desde DIGESTA', () => {
  it('borra las tablas del diario y conserva las metas', async () => {
    const name = `test-migracion-${n++}`;
    const old = new Dexie(name);
    old.version(1).stores({ meals: 'id, at', stools: 'id, at', settings: 'key' });
    old.version(2).stores({ fasts: 'id, startAt, endAt' });
    old.version(3).stores({ goals: 'id, source, order' });
    await old.open();
    await old.table('meals').put({ id: 'm1', at: 1 });
    await old.table('goals').put({ id: 'g1', source: 'Video', text: 'Tomar sol', done: true, order: 1, createdAt: 1, updatedAt: 1 });
    await old.table('settings').put({ key: 'settings', value: { theme: 'oscuro', disclaimerAccepted: true, waterGoal: 8 } });
    old.close();

    const db = openDbForTests(name);
    await db.open();
    expect(db.tables.map((t) => t.name).sort()).toEqual(['appointments', 'goals', 'routines', 'settings', 'shopping', 'videos']);
    expect((await db.goals.get('g1'))?.done).toBe(true);
    const { getSettings } = await import('@/db/repo');
    expect(await getSettings()).toEqual({ theme: 'oscuro', welcomed: false });
  });
});
