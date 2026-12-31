import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { ANALYZE_PROMPT, Wire, fromWire } from '@/ai/client';
import { exportBackupJson, importBackup } from '@/db/backup';
import { getDb, openDbForTests } from '@/db/db';
import { addGoals } from '@/db/goals';
import { updateSettings, wipeAll } from '@/db/repo';
import { seedBejaranoRecipesOnce } from '@/db/seed';
import { MEAL_LABEL, STAGE_LABEL, addVideo, cleanMeals, deleteVideo, inStage, listVideos, parseYouTubeId, setRecipeStage, toggleRecipeMeal, updateVideo } from '@/db/videos';
import { BEJARANO_RECIPES } from '@/domain/bejaranoRecipes';
import type { Recipe } from '@/domain/types';

let n = 0;
beforeEach(() => {
  openDbForTests(`test-etapas-${n++}`);
  localStorage.clear();
});

const recipe = (name: string, stage?: Recipe['stage'], meals?: Recipe['meals']): Recipe => ({ name, ingredients: [{ item: 'Avena', quantity: '1 taza' }], steps: ['Mezclar'], tips: [], stage, meals });
const url = (i: number) => `https://www.youtube.com/watch?v=abcdefghij${i}`;

describe('etapa de las recetas: volumen o definición', () => {
  it('se guarda con la receta y una receta sin etapa queda sin clasificar', async () => {
    const a = await addVideo({ url: url(1), title: 'Batido', topic: 'Recetas', recipe: recipe('Batido', 'volumen') });
    const b = await addVideo({ url: url(2), title: 'Ensalada', topic: 'Recetas', recipe: recipe('Ensalada') });
    expect(a.recipe?.stage).toBe('volumen');
    expect(b.recipe?.stage).toBeUndefined();
  });

  it('se marca, se cambia y se quita sin tocar el resto de la receta', async () => {
    const v = await addVideo({ url: url(1), title: 'Pasta', topic: 'Recetas', recipe: recipe('Pasta', undefined, ['almuerzo']) });
    expect((await setRecipeStage(v.id, 'definicion')).recipe).toMatchObject({ name: 'Pasta', stage: 'definicion', meals: ['almuerzo'], ingredients: [{ item: 'Avena', quantity: '1 taza' }], steps: ['Mezclar'] });
    expect((await setRecipeStage(v.id, 'ambas')).recipe?.stage).toBe('ambas');
    expect((await setRecipeStage(v.id, undefined)).recipe?.stage).toBeUndefined();
    expect((await getDb().videos.get(v.id))?.recipe).toMatchObject({ name: 'Pasta', meals: ['almuerzo'] });
  });

  it('no se puede marcar un video sin receta ni uno que ya no existe', async () => {
    const v = await addVideo({ url: url(1), title: 'Charla', topic: 'Sueño' });
    await expect(setRecipeStage(v.id, 'volumen')).rejects.toThrow('ya no existe');
    await expect(setRecipeStage('no-hay', 'volumen')).rejects.toThrow('ya no existe');
    await expect(toggleRecipeMeal(v.id, 'cena')).rejects.toThrow('ya no existe');
  });

  it('las de «las dos etapas» salen en volumen y en definición', () => {
    expect(inStage({ stage: 'volumen' }, 'volumen')).toBe(true);
    expect(inStage({ stage: 'volumen' }, 'definicion')).toBe(false);
    expect(inStage({ stage: 'ambas' }, 'volumen')).toBe(true);
    expect(inStage({ stage: 'ambas' }, 'definicion')).toBe(true);
    expect(inStage({}, 'volumen')).toBe(false);
    expect(inStage(undefined, 'definicion')).toBe(false);
    expect(STAGE_LABEL).toEqual({ volumen: 'Volumen', definicion: 'Definición', ambas: 'Volumen y definición' });
  });

  it('una etapa desconocida no tumba la receta: queda sin clasificar', async () => {
    const raro = { ...recipe('Arepas'), stage: 'mantenimiento' } as unknown as Recipe;
    const v = await addVideo({ url: url(1), title: 'Arepas', topic: 'Recetas', recipe: raro });
    expect(v.recipe).toMatchObject({ name: 'Arepas' });
    expect(v.recipe?.stage).toBeUndefined();
  });

  it('editar la receta no borra la etapa ni la comida si se mandan con ella', async () => {
    const v = await addVideo({ url: url(1), title: 'Wrap', topic: 'Recetas', recipe: recipe('Wrap', 'volumen', ['cena']) });
    const next = await updateVideo(v.id, { recipe: { ...v.recipe!, name: 'Wrap de pollo' } });
    expect(next.recipe).toMatchObject({ name: 'Wrap de pollo', stage: 'volumen', meals: ['cena'] });
  });
});

describe('comida del día de las recetas', () => {
  it('una receta puede servir para varias comidas; quedan sin repetir y en el orden del día', async () => {
    const v = await addVideo({ url: url(1), title: 'Avena', topic: 'Recetas', recipe: recipe('Avena', 'volumen', ['merienda', 'desayuno', 'merienda']) });
    expect(v.recipe?.meals).toEqual(['desayuno', 'merienda']);
    expect(cleanMeals(['cena', 'brunch', 'almuerzo'])).toEqual(['almuerzo', 'cena']);
    expect(cleanMeals([])).toBeUndefined();
    expect(cleanMeals(undefined)).toBeUndefined();
    expect(MEAL_LABEL).toEqual({ desayuno: 'Desayuno', almuerzo: 'Almuerzo', merienda: 'Merienda', cena: 'Cena' });
  });

  it('se marca y se desmarca con un toque, sin tocar la etapa', async () => {
    const v = await addVideo({ url: url(1), title: 'Pasta', topic: 'Recetas', recipe: recipe('Pasta', 'ambas') });
    expect((await toggleRecipeMeal(v.id, 'cena')).recipe).toMatchObject({ stage: 'ambas', meals: ['cena'] });
    expect((await toggleRecipeMeal(v.id, 'almuerzo')).recipe?.meals).toEqual(['almuerzo', 'cena']);
    expect((await toggleRecipeMeal(v.id, 'cena')).recipe?.meals).toEqual(['almuerzo']);
    const last = await toggleRecipeMeal(v.id, 'almuerzo');
    expect(last.recipe?.meals).toBeUndefined();
    expect(last.recipe?.stage).toBe('ambas');
  });

  it('una comida desconocida no tumba la receta: queda sin comida', async () => {
    const raro = { ...recipe('Arepas', 'volumen'), meals: ['onces'] } as unknown as Recipe;
    const v = await addVideo({ url: url(1), title: 'Arepas', topic: 'Recetas', recipe: raro });
    expect(v.recipe).toMatchObject({ name: 'Arepas', stage: 'volumen' });
    expect(v.recipe?.meals).toBeUndefined();
  });
});

describe('etapa y comida en la copia de seguridad', () => {
  it('van y vuelven con la receta', async () => {
    const v = await addVideo({ url: url(1), title: 'Batido', topic: 'Recetas', recipe: recipe('Batido', 'volumen', ['merienda']) });
    const copy = await exportBackupJson();
    await wipeAll();
    await importBackup(copy, 'replace');
    expect((await getDb().videos.get(v.id))?.recipe).toMatchObject({ stage: 'volumen', meals: ['merienda'] });
  });

  it('una copia vieja (sin etapas) se importa igual, y lo que no se entiende queda sin clasificar', async () => {
    await addVideo({ url: url(1), title: 'Batido', topic: 'Recetas', recipe: recipe('Batido', 'volumen', ['merienda']) });
    await addVideo({ url: url(2), title: 'Sopa', topic: 'Recetas', recipe: recipe('Sopa', 'definicion', ['cena']) });
    const data = JSON.parse(await exportBackupJson());
    for (const v of data.data.videos) {
      if (v.recipe.name === 'Batido') {
        delete v.recipe.stage;
        delete v.recipe.meals;
      } else {
        v.recipe.stage = 'otra-cosa';
        v.recipe.meals = 'cena';
      }
    }
    await wipeAll();
    await importBackup(JSON.stringify(data), 'replace');
    const videos = await listVideos();
    expect(videos).toHaveLength(2);
    expect(videos.every((v) => v.recipe && v.recipe.stage === undefined && v.recipe.meals === undefined)).toBe(true);
  });
});

describe('IA: etapa y comida de la receta', () => {
  const wire = (extra: Record<string, unknown>) => ({ title: 'Batido', topic: 'Recetas', recipe: { name: 'Batido', ingredients: [{ item: 'Leche', quantity: '' }], steps: ['Licuar'], tips: [], ...extra } });

  it('las pide sólo cuando el video las dice', () => {
    expect(ANALYZE_PROMPT).toContain('stage');
    expect(ANALYZE_PROMPT).toContain('«volumen»');
    expect(ANALYZE_PROMPT).toContain('«definicion»');
    expect(ANALYZE_PROMPT).toContain('no lo adivines');
    expect(ANALYZE_PROMPT).toContain('meals');
    expect(ANALYZE_PROMPT).toContain('[] si no lo dice');
  });

  it('guarda la etapa que dice la IA y descarta lo que no entiende', () => {
    expect(fromWire(Wire.parse(wire({ stage: 'volumen' }))).recipe?.stage).toBe('volumen');
    expect(fromWire(Wire.parse(wire({ stage: 'definicion' }))).recipe?.stage).toBe('definicion');
    expect(fromWire(Wire.parse(wire({ stage: 'ambas' }))).recipe?.stage).toBe('ambas');
    for (const raro of ['', 'Volumen alto', null, undefined, 3]) {
      const r = fromWire(Wire.parse(wire({ stage: raro }))).recipe!;
      expect(r.name).toBe('Batido');
      expect('stage' in r).toBe(false);
    }
  });

  it('guarda las comidas que dice la IA, en orden y sin las que no conoce', () => {
    expect(fromWire(Wire.parse(wire({ meals: ['cena', 'almuerzo', 'cena', 'brunch', 4] }))).recipe?.meals).toEqual(['almuerzo', 'cena']);
    for (const raro of [[], ['brunch'], 'cena', null, undefined]) {
      const r = fromWire(Wire.parse(wire({ meals: raro }))).recipe!;
      expect(r.name).toBe('Batido');
      expect('meals' in r).toBe(false);
    }
  });
});

describe('recetas de la semana (shorts de BejaranoFit)', () => {
  const of = (meal: string) => BEJARANO_RECIPES.filter((s) => s.recipe.meals?.includes(meal as never));

  it('son recetas completas, cada una con su video de YouTube, su etapa y su comida', () => {
    expect(new Set(BEJARANO_RECIPES.map((s) => parseYouTubeId(s.url))).size).toBe(BEJARANO_RECIPES.length);
    expect(new Set(BEJARANO_RECIPES.map((s) => s.recipe.name)).size).toBe(BEJARANO_RECIPES.length);
    for (const s of BEJARANO_RECIPES) {
      expect(parseYouTubeId(s.url)).toHaveLength(11);
      expect(s.channel).toBe('BejaranoFit');
      expect(s.title.trim()).not.toBe('');
      expect(s.summary.trim()).not.toBe('');
      expect(['volumen', 'ambas']).toContain(s.recipe.stage);
      expect(s.recipe.meals?.length).toBeGreaterThan(0);
      expect(s.recipe.meals).toEqual(cleanMeals(s.recipe.meals));
      expect(s.recipe.ingredients.length).toBeGreaterThanOrEqual(4);
      expect(s.recipe.steps.length).toBeGreaterThanOrEqual(2);
      expect(s.recipe.servings?.length ?? 0).toBeLessThanOrEqual(80);
    }
  });

  it('alcanzan para la semana: 7 meriendas de volumen, 7 almuerzos y 7 cenas', () => {
    expect(of('merienda').filter((s) => s.recipe.stage === 'volumen').length).toBeGreaterThanOrEqual(7);
    expect(of('almuerzo').length).toBeGreaterThanOrEqual(7);
    expect(of('cena').length).toBeGreaterThanOrEqual(7);
  });

  it('en un teléfono nuevo no aparecen', async () => {
    await seedBejaranoRecipesOnce();
    expect(await listVideos()).toHaveLength(0);
    // …ni después, cuando ya se use
    await updateSettings({ welcomed: true });
    await seedBejaranoRecipesOnce();
    expect(await listVideos()).toHaveLength(0);
  });

  it('en un teléfono donde ya se usaba Vitalia se agregan una sola vez, en orden, con su video, etapa y comida', async () => {
    await addGoals([{ text: 'Dormir 8 horas', source: 'Mis metas' }]);
    await seedBejaranoRecipesOnce();
    await seedBejaranoRecipesOnce();
    const videos = await listVideos();
    expect(videos.map((v) => v.recipe?.name)).toEqual(BEJARANO_RECIPES.map((s) => s.recipe.name));
    for (const [i, v] of videos.entries()) {
      const s = BEJARANO_RECIPES[i];
      expect(v).toMatchObject({ topic: 'Recetas', channel: 'BejaranoFit', favorite: false, title: s.title, url: s.url });
      expect(v.youtubeId).toBe(parseYouTubeId(s.url));
      expect(v.analyzedAt).toBeTruthy();
      expect(v.recipe).toMatchObject({ stage: s.recipe.stage, meals: s.recipe.meals });
    }
  });

  it('la que se borra no vuelve sola', async () => {
    await updateSettings({ welcomed: true });
    await seedBejaranoRecipesOnce();
    const [first] = await listVideos();
    await deleteVideo(first.id, true);
    await seedBejaranoRecipesOnce();
    expect(await listVideos()).toHaveLength(BEJARANO_RECIPES.length - 1);
  });

  it('un video que ya estaba guardado no se duplica ni se cambia', async () => {
    const mine = await addVideo({ url: 'https://youtube.com/shorts/g5NQgbf1Y2U?si=abc', title: 'Mi batido', topic: 'Recetas', recipe: recipe('Mi batido', 'definicion') });
    await seedBejaranoRecipesOnce();
    const videos = await listVideos();
    expect(videos).toHaveLength(BEJARANO_RECIPES.length);
    expect(videos.find((v) => v.id === mine.id)?.recipe).toMatchObject({ name: 'Mi batido', stage: 'definicion' });
    expect(videos.filter((v) => v.youtubeId === 'g5NQgbf1Y2U')).toHaveLength(1);
  });

  it('van en la copia de seguridad con su etapa y su comida', async () => {
    await updateSettings({ welcomed: true });
    await seedBejaranoRecipesOnce();
    const copy = await exportBackupJson();
    await wipeAll();
    await importBackup(copy, 'replace');
    const videos = await listVideos();
    expect(videos).toHaveLength(BEJARANO_RECIPES.length);
    expect(videos.every((v) => v.recipe?.stage && v.recipe.meals?.length)).toBe(true);
  });
});
