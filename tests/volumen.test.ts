import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { exportBackupJson, importBackup } from '@/db/backup';
import { getDb, openDbForTests } from '@/db/db';
import { updateSettings, wipeAll } from '@/db/repo';
import { recipeSchema } from '@/db/schemas';
import { seedBejaranoRecipesOnce, seedBejaranoVolumenOnce } from '@/db/seed';
import { addVideo, cleanMeals, clock, deleteVideo, listVideos, parseYouTubeId, playerFor, updateVideo } from '@/db/videos';
import { BEJARANO_RECIPES } from '@/domain/bejaranoRecipes';
import { BEJARANO_VOLUMEN } from '@/domain/bejaranoVolumen';
import type { Recipe } from '@/domain/types';

let n = 0;
beforeEach(() => {
  openDbForTests(`test-volumen-${n++}`);
  localStorage.clear();
});

const recipe = (name: string, extra: Partial<Recipe> = {}): Recipe => ({ name, ingredients: [{ item: 'Avena', quantity: '1 taza' }], steps: ['Mezclar'], tips: [], ...extra });
const LONG = 'https://www.youtube.com/watch?v=wvTD0gNOtOI';
const getVideo = (id: string) => getDb().videos.get(id);
const byVideo = (list = BEJARANO_VOLUMEN) => {
  const m = new Map<string, typeof BEJARANO_VOLUMEN>();
  for (const s of list) m.set(parseYouTubeId(s.url)!, [...(m.get(parseYouTubeId(s.url)!) ?? []), s]);
  return m;
};

describe('momento del video en el que empieza una receta', () => {
  it('se guarda con la receta; lo que no es un segundo válido se descarta', async () => {
    const ok = await addVideo({ url: LONG, title: 'Desayunos', topic: 'Recetas', recipe: recipe('Wrap', { videoStart: 82 }) });
    expect((await getVideo(ok.id))?.recipe?.videoStart).toBe(82);
    for (const [i, bad] of [0, -5, 12.5, 90_000, Number.NaN, '82' as unknown as number].entries()) {
      const v = await addVideo({ url: `https://www.youtube.com/watch?v=abcdefghij${i}`, title: 'x', topic: 'Recetas', recipe: recipe('x', { videoStart: bad }) });
      expect((await getVideo(v.id))?.recipe?.videoStart).toBeUndefined();
    }
  });

  it('el reproductor de YouTube arranca en ese segundo, y sin él desde el principio', () => {
    const v = { url: LONG, youtubeId: 'wvTD0gNOtOI' };
    expect(playerFor(v, 82)?.src).toBe('https://www.youtube-nocookie.com/embed/wvTD0gNOtOI?rel=0&autoplay=1&start=82');
    expect(playerFor(v)?.src).toBe('https://www.youtube-nocookie.com/embed/wvTD0gNOtOI?rel=0&autoplay=1');
    expect(playerFor(v, 0)?.src).not.toContain('start=');
  });

  it('se dice como minuto:segundo', () => {
    expect(clock(82)).toBe('1:22');
    expect(clock(41)).toBe('0:41');
    expect(clock(600)).toBe('10:00');
  });

  it('editar la receta lo conserva si se manda con ella', async () => {
    const v = await addVideo({ url: LONG, title: 'Desayunos', topic: 'Recetas', recipe: recipe('Wrap', { stage: 'volumen', meals: ['desayuno'], videoStart: 82 }) });
    await updateVideo(v.id, { recipe: { ...recipe('Wrap de huevo'), stage: 'volumen', meals: ['desayuno'], videoStart: 82 } });
    expect((await getVideo(v.id))?.recipe).toMatchObject({ name: 'Wrap de huevo', videoStart: 82 });
  });

  it('va y vuelve en la copia de seguridad; uno que no se entiende no tumba la receta', async () => {
    await addVideo({ url: LONG, title: 'Desayunos', topic: 'Recetas', recipe: recipe('Wrap', { videoStart: 82 }) });
    const copy = await exportBackupJson();
    await wipeAll();
    await importBackup(copy, 'replace');
    expect((await listVideos())[0].recipe?.videoStart).toBe(82);

    const broken = JSON.parse(copy);
    broken.data.videos[0].recipe.videoStart = 'al minuto dos';
    await wipeAll();
    await importBackup(JSON.stringify(broken), 'replace');
    const [back] = await listVideos();
    expect(back.recipe?.name).toBe('Wrap');
    expect(back.recipe?.videoStart).toBeUndefined();
  });
});

describe('recetas de volumen de BejaranoFit (segunda tanda)', () => {
  const of = (meal: string) => BEJARANO_VOLUMEN.filter((s) => s.recipe.meals?.includes(meal as never));

  it('son recetas nuevas: ni el nombre ni el video repiten los de la primera tanda', () => {
    const names = BEJARANO_VOLUMEN.map((s) => s.recipe.name);
    expect(new Set(names).size).toBe(names.length);
    const oldNames = new Set(BEJARANO_RECIPES.map((s) => s.recipe.name));
    const oldVideos = new Set(BEJARANO_RECIPES.map((s) => parseYouTubeId(s.url)));
    for (const s of BEJARANO_VOLUMEN) {
      expect(oldNames.has(s.recipe.name)).toBe(false);
      expect(oldVideos.has(parseYouTubeId(s.url))).toBe(false);
    }
  });

  it('cada una está completa, con su video, su etapa y su comida, y cabe en lo que la app guarda', () => {
    for (const s of BEJARANO_VOLUMEN) {
      expect(parseYouTubeId(s.url)).toHaveLength(11);
      expect(s.url).toBe(`https://www.youtube.com/watch?v=${parseYouTubeId(s.url)}`);
      expect(s.channel).toBe('BejaranoFit');
      expect(s.title.trim()).not.toBe('');
      expect(s.summary.trim()).not.toBe('');
      expect(['volumen', 'ambas']).toContain(s.recipe.stage);
      expect(s.recipe.meals?.length).toBeGreaterThan(0);
      expect(s.recipe.meals).toEqual(cleanMeals(s.recipe.meals));
      expect(s.recipe.ingredients.length).toBeGreaterThanOrEqual(3);
      expect(s.recipe.steps.length).toBeGreaterThanOrEqual(2);
      expect(recipeSchema.safeParse(s.recipe).success).toBe(true);
      expect(recipeSchema.parse(s.recipe)).toEqual(s.recipe);
    }
  });

  it('las que salen del mismo video dicen, cada una, en qué momento empieza', () => {
    const shared = [...byVideo().values()].filter((list) => list.length > 1);
    expect(shared.length).toBeGreaterThan(0);
    for (const list of shared) {
      const starts = list.map((s) => s.recipe.videoStart);
      expect(starts.every((t) => typeof t === 'number' && t > 0)).toBe(true);
      expect(new Set(starts).size).toBe(starts.length);
      expect(new Set(list.map((s) => s.title)).size).toBe(1);
      expect(new Set(list.map((s) => s.summary)).size).toBe(list.length);
    }
  });

  it('son de volumen, y hay bastantes de cada comida para ir probando', () => {
    expect(BEJARANO_VOLUMEN.length).toBeGreaterThanOrEqual(30);
    expect(BEJARANO_VOLUMEN.filter((s) => s.recipe.stage === 'volumen').length).toBeGreaterThanOrEqual(20);
    expect(of('desayuno').length).toBeGreaterThanOrEqual(10);
    expect(of('merienda').length).toBeGreaterThanOrEqual(10);
    expect(of('almuerzo').length).toBeGreaterThanOrEqual(10);
    expect(of('cena').length).toBeGreaterThanOrEqual(10);
  });

  it('en un teléfono nuevo no aparecen', async () => {
    await seedBejaranoVolumenOnce();
    expect(await listVideos()).toHaveLength(0);
    await updateSettings({ welcomed: true });
    await seedBejaranoVolumenOnce();
    expect(await listVideos()).toHaveLength(0);
  });

  it('en un teléfono que ya tenía la primera tanda se agregan una sola vez, arriba y en orden', async () => {
    await updateSettings({ welcomed: true });
    await seedBejaranoRecipesOnce();
    await seedBejaranoVolumenOnce();
    await seedBejaranoVolumenOnce();
    const videos = await listVideos();
    expect(videos.map((v) => v.recipe?.name)).toEqual([...BEJARANO_VOLUMEN, ...BEJARANO_RECIPES].map((s) => s.recipe.name));
    for (const [i, s] of BEJARANO_VOLUMEN.entries()) {
      expect(videos[i]).toMatchObject({ topic: 'Recetas', channel: 'BejaranoFit', favorite: false, title: s.title, url: s.url, summary: s.summary });
      expect(videos[i].youtubeId).toBe(parseYouTubeId(s.url));
      expect(videos[i].recipe).toEqual(s.recipe);
    }
    // Un video largo queda guardado una vez por cada receta suya
    for (const [id, list] of byVideo()) expect(videos.filter((v) => v.youtubeId === id)).toHaveLength(list.length);
  });

  it('si las dos tandas llegan en la misma actualización, quedan las dos completas y las nuevas arriba', async () => {
    await updateSettings({ welcomed: true });
    await Promise.resolve(seedBejaranoRecipesOnce()).then(() => seedBejaranoVolumenOnce());
    const videos = await listVideos();
    expect(videos).toHaveLength(BEJARANO_RECIPES.length + BEJARANO_VOLUMEN.length);
    expect(videos[0].recipe?.name).toBe(BEJARANO_VOLUMEN[0].recipe.name);
    expect(videos.at(-1)?.recipe?.name).toBe(BEJARANO_RECIPES.at(-1)?.recipe.name);
  });

  it('la que se borra no vuelve sola, y borrar una no se lleva las otras del mismo video', async () => {
    await updateSettings({ welcomed: true });
    await seedBejaranoVolumenOnce();
    const before = await listVideos();
    const gone = before.find((v) => v.youtubeId === 'wvTD0gNOtOI')!;
    await deleteVideo(gone.id, true);
    await seedBejaranoVolumenOnce();
    const after = await listVideos();
    expect(after).toHaveLength(BEJARANO_VOLUMEN.length - 1);
    expect(after.some((v) => v.recipe?.name === gone.recipe?.name)).toBe(false);
    expect(after.filter((v) => v.youtubeId === 'wvTD0gNOtOI')).toHaveLength(byVideo().get('wvTD0gNOtOI')!.length - 1);
  });

  it('una receta que ya estaba (mismo video y mismo nombre) no se repite, y las demás de ese video sí llegan', async () => {
    const first = byVideo().get('wvTD0gNOtOI')![0];
    const mine = await addVideo({ url: LONG, title: 'La mía', topic: 'Recetas', recipe: recipe(first.recipe.name, { stage: 'definicion' }) });
    await seedBejaranoVolumenOnce();
    const videos = await listVideos();
    expect(videos).toHaveLength(BEJARANO_VOLUMEN.length);
    expect(videos.filter((v) => v.recipe?.name === first.recipe.name)).toHaveLength(1);
    expect(videos.find((v) => v.id === mine.id)).toMatchObject({ title: 'La mía', recipe: { stage: 'definicion' } });
  });

  it('un video largo ya guardado con otra receta se respeta, y las de la tanda se agregan aparte', async () => {
    const mine = await addVideo({ url: LONG, title: 'Desayunos', topic: 'Recetas', recipe: recipe('Mi versión del wrap') });
    await seedBejaranoVolumenOnce();
    const videos = await listVideos();
    expect(videos).toHaveLength(BEJARANO_VOLUMEN.length + 1);
    expect(videos.find((v) => v.id === mine.id)?.recipe?.name).toBe('Mi versión del wrap');
  });

  it('un short ya guardado no se duplica ni se cambia', async () => {
    const mine = await addVideo({ url: 'https://youtube.com/shorts/c9FR4Vv9K-A?si=abc', title: 'Mis brownies', topic: 'Recetas', recipe: recipe('Mis brownies', { stage: 'definicion' }) });
    await seedBejaranoVolumenOnce();
    const videos = await listVideos();
    expect(videos).toHaveLength(BEJARANO_VOLUMEN.length);
    expect(videos.filter((v) => v.youtubeId === 'c9FR4Vv9K-A')).toHaveLength(1);
    expect(videos.find((v) => v.id === mine.id)?.recipe).toMatchObject({ name: 'Mis brownies', stage: 'definicion' });
  });

  it('van en la copia de seguridad, cada una con su momento del video', async () => {
    await updateSettings({ welcomed: true });
    await seedBejaranoVolumenOnce();
    const copy = await exportBackupJson();
    await wipeAll();
    await importBackup(copy, 'replace');
    const videos = await listVideos();
    expect(videos.map((v) => v.recipe?.name)).toEqual(BEJARANO_VOLUMEN.map((s) => s.recipe.name));
    expect(videos.map((v) => v.recipe?.videoStart)).toEqual(BEJARANO_VOLUMEN.map((s) => s.recipe.videoStart));
  });
});
