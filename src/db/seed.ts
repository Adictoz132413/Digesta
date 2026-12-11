/**
 * Contenido inicial: las metas y los videos del Dr. Norwitz que la persona
 * pidió seguir. Se agrega una sola vez; si después lo borra, no vuelve solo.
 */
import { getDb } from './db';
import { seedPresetsOnce } from './goals';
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
