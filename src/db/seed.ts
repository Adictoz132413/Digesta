/**
 * Contenido inicial: las metas y los videos del Dr. Norwitz que la persona
 * pidió seguir. Se agrega una sola vez; si después lo borra, no vuelve solo.
 */
import { getDb } from './db';
import { seedPresetsOnce } from './goals';
import { getSettings } from './repo';
import { addVideo, findVideoByUrl } from './videos';

export async function seedStarterContent() {
  await seedPresetsOnce();
  const { GOAL_PRESETS } = await import('@/domain/goalPresets');
  const goals = await getDb().goals.toArray();
  for (const p of GOAL_PRESETS) {
    const key = `vitalia:video:${p.sourceUrl}`;
    try {
      if (localStorage.getItem(key)) continue;
      localStorage.setItem(key, '1');
    } catch {
      return;
    }
    // Sólo si la persona conserva las metas de ese video
    if (!goals.some((g) => g.sourceUrl === p.sourceUrl)) continue;
    if (await findVideoByUrl(p.sourceUrl)) continue;
    await addVideo({ url: p.sourceUrl, title: p.source, channel: p.video.channel, topic: p.video.topic, summary: p.video.summary, keyPoints: p.video.keyPoints, analyzed: true });
  }
}

const RECIPES_KEY = 'vitalia:recetas-bejarano';

/**
 * Las recetas de la semana que la persona pidió guardar (shorts de
 * BejaranoFit: meriendas de volumen, almuerzos y cenas, ya marcadas con su
 * etapa y su comida, cada una con su video). Se agregan una sola vez y sólo
 * en un teléfono donde ya se usaba Vitalia: en uno nuevo las recetas empiezan
 * vacías. La que se borre no vuelve sola, y un video que ya estaba guardado
 * no se toca.
 */
export async function seedBejaranoRecipesOnce() {
  try {
    if (localStorage.getItem(RECIPES_KEY)) return;
    localStorage.setItem(RECIPES_KEY, '1');
  } catch {
    return;
  }
  const db = getDb();
  const used =
    (await getSettings()).welcomed ||
    (await db.videos.count()) > 0 ||
    (await db.goals.count()) > 0 ||
    (await db.routines.count()) > 0 ||
    (await db.shopping.count()) > 0 ||
    (await db.appointments.count()) > 0;
  if (!used) return;
  const { BEJARANO_RECIPES } = await import('@/domain/bejaranoRecipes');
  const now = Date.now();
  for (const [i, s] of BEJARANO_RECIPES.entries()) {
    if (await findVideoByUrl(s.url)) continue;
    const v = await addVideo({ url: s.url, title: s.title, channel: s.channel, topic: 'Recetas', summary: s.summary, recipe: s.recipe, analyzed: true });
    // En la lista va primero lo más nuevo: así quedan en el orden en que están escritas
    await db.videos.update(v.id, { createdAt: now - i, updatedAt: now - i });
  }
}
