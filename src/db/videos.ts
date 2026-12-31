/**
 * Videos guardados: enlace, título, tema, resumen, lo importante y receta.
 */
import { getDb } from './db';
import { clean, newId, validate, ValidationError } from './repo';
import { videoSchema } from './schemas';
import { RECIPE_MEALS, RECIPE_STAGES, type Recipe, type RecipeMeal, type RecipeStage, type Video, type VideoTopic } from '@/domain/types';

// ───────── Enlaces de YouTube ─────────

/** Id de 11 caracteres de un enlace de YouTube (watch, youtu.be, shorts, embed, live). */
export function parseYouTubeId(input: string): string | undefined {
  const s = input.trim();
  const patterns = [
    /(?:youtube\.com|youtube-nocookie\.com)\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/|v\/)([\w-]{11})/i,
    /youtu\.be\/([\w-]{11})/i,
  ];
  for (const p of patterns) {
    const m = s.match(p);
    if (m) return m[1];
  }
  return undefined;
}

/** Primer enlace dentro de un texto (lo que comparte la app de YouTube trae texto + enlace). */
export function extractUrl(text: string): string | undefined {
  const m = text.match(/https?:\/\/[^\s<>"']+/i);
  return m ? m[0].replace(/[).,;]+$/, '') : undefined;
}

export type Platform = 'YouTube' | 'TikTok' | 'Instagram' | 'X' | 'Facebook' | 'Video';

/** Plataforma del enlace (para el ícono y para saber de dónde viene). */
export function platformOf(url: string): Platform {
  const h = (() => {
    try {
      return new URL(url).hostname.replace(/^www\.|^m\.|^vm\.|^vt\./, '');
    } catch {
      return '';
    }
  })();
  if (/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(h)) return 'YouTube';
  if (/(^|\.)tiktok\.com$/.test(h)) return 'TikTok';
  if (/(^|\.)(instagram\.com|instagr\.am)$/.test(h)) return 'Instagram';
  if (/(^|\.)(x\.com|twitter\.com)$/.test(h)) return 'X';
  if (/(^|\.)(facebook\.com|fb\.watch)$/.test(h)) return 'Facebook';
  return 'Video';
}

/** Autor que viene en el enlace (TikTok: /@usuario/video/…). */
export function authorFromUrl(url: string): string | undefined {
  const m = url.match(/tiktok\.com\/(@[\w.-]+)/i);
  return m ? m[1] : undefined;
}

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const thumbnailUrl = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const embedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0`;

/** Imagen del video: la portada guardada o la miniatura de YouTube. */
export const coverOf = (v: Pick<Video, 'youtubeId' | 'cover'>): string | undefined => v.cover ?? (v.youtubeId ? thumbnailUrl(v.youtubeId) : undefined);

/**
 * Reproductor para ver el video dentro de la app; undefined si hay que abrirlo
 * afuera. Con `start`, el de YouTube arranca en ese segundo.
 */
export function playerFor(v: Pick<Video, 'url' | 'youtubeId' | 'mediaId'>, start?: number): { src: string; vertical: boolean } | undefined {
  if (v.youtubeId) return { src: `${embedUrl(v.youtubeId)}&autoplay=1${start && start > 0 ? `&start=${Math.floor(start)}` : ''}`, vertical: false };
  const p = platformOf(v.url);
  if (p === 'TikTok') {
    const id = v.url.match(/\/video\/(\d{10,})/)?.[1] ?? v.mediaId?.match(/^\d{10,}$/)?.[0];
    return id ? { src: `https://www.tiktok.com/player/v1/${id}?autoplay=1&rel=0`, vertical: true } : undefined;
  }
  if (p === 'Instagram') {
    const m = v.url.match(/\/(reels?|p|tv)\/([\w-]{5,})/);
    return m ? { src: `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed/`, vertical: true } : undefined;
  }
  return undefined;
}

/** Enlace normalizado: los de YouTube quedan como watch?v=…; los demás, tal cual. */
export function normalizeVideoUrl(input: string): { url: string; youtubeId?: string } {
  const raw = extractUrl(input) ?? input.trim();
  const youtubeId = parseYouTubeId(raw);
  if (youtubeId) return { url: watchUrl(youtubeId), youtubeId };
  try {
    const u = new URL(raw);
    // En TikTok e Instagram el video va en la ruta: todo lo que sigue al «?» es rastreo
    if (['TikTok', 'Instagram'].includes(platformOf(raw))) u.search = '';
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|igshid|igsh|si$|_r$|_t$|is_from_webapp|sender_device|share_)/i.test(k)) u.searchParams.delete(k);
    return { url: u.toString() };
  } catch {
    throw new ValidationError('Pega el enlace completo del video (empieza por https://).');
  }
}

/** Título y canal desde YouTube (oEmbed). Sin conexión o si falla, devuelve undefined. */
export async function fetchVideoInfo(url: string, timeoutMs = 8000): Promise<{ title: string; channel?: string } | undefined> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`, { signal: ctrl.signal });
    if (!res.ok) return undefined;
    const j = (await res.json()) as { title?: string; author_name?: string };
    return j.title ? { title: j.title, channel: j.author_name } : undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(t);
  }
}

// ───────── Guardar ─────────

export interface VideoInput {
  url: string;
  title: string;
  channel?: string;
  topic: VideoTopic;
  summary?: string;
  keyPoints?: string[];
  recipe?: Recipe;
  notes?: string;
  transcript?: string;
  description?: string;
  mediaId?: string;
  cover?: string;
  analyzed?: boolean;
}

function cleanRecipe(r?: Recipe): Recipe | undefined {
  if (!r || !r.name.trim()) return undefined;
  return {
    name: r.name.trim(),
    servings: clean(r.servings),
    time: clean(r.time),
    ingredients: r.ingredients.filter((i) => i.item.trim()).map((i) => ({ item: i.item.trim(), quantity: clean(i.quantity) })),
    steps: r.steps.map((s) => s.trim()).filter(Boolean),
    tips: r.tips.map((s) => s.trim()).filter(Boolean),
    stage: RECIPE_STAGES.includes(r.stage as RecipeStage) ? r.stage : undefined,
    meals: cleanMeals(r.meals),
    videoStart: typeof r.videoStart === 'number' && Number.isInteger(r.videoStart) && r.videoStart > 0 && r.videoStart <= 86_400 ? r.videoStart : undefined,
  };
}

/** Segundos como minuto:segundo (82 → «1:22»), para decir dónde empieza una receta en su video. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Comidas válidas, sin repetir y en el orden del día; sin ninguna, undefined. */
export function cleanMeals(meals?: readonly string[]): RecipeMeal[] | undefined {
  const out = RECIPE_MEALS.filter((m) => meals?.includes(m));
  return out.length ? out : undefined;
}

// ───────── Etapa de las recetas: volumen o definición ─────────

export const STAGE_LABEL: Record<RecipeStage, string> = { volumen: 'Volumen', definicion: 'Definición', ambas: 'Volumen y definición' };
export const STAGE_ICON: Record<RecipeStage, string> = { volumen: '💪', definicion: '🔥', ambas: '💪🔥' };

/** ¿La receta sirve para esa etapa? Las marcadas «ambas» salen en las dos. */
export const inStage = (r: Pick<Recipe, 'stage'> | undefined, stage: 'volumen' | 'definicion') => r?.stage === stage || r?.stage === 'ambas';

// ───────── Comida del día de las recetas ─────────

export const MEAL_LABEL: Record<RecipeMeal, string> = { desayuno: 'Desayuno', almuerzo: 'Almuerzo', merienda: 'Merienda', cena: 'Cena' };
export const MEAL_ICON: Record<RecipeMeal, string> = { desayuno: '🍳', almuerzo: '🍽️', merienda: '🥪', cena: '🌙' };

/** Marca o desmarca una comida del día en la receta de un video (puede tener varias). */
export async function toggleRecipeMeal(videoId: string, meal: RecipeMeal): Promise<Video> {
  const prev = await getDb().videos.get(videoId);
  if (!prev?.recipe) throw new ValidationError('Esa receta ya no existe');
  const now = prev.recipe.meals ?? [];
  return updateVideo(videoId, { recipe: { ...prev.recipe, meals: now.includes(meal) ? now.filter((m) => m !== meal) : [...now, meal] } });
}

/** Marca (o desmarca, con undefined) la etapa de la receta de un video. */
export async function setRecipeStage(videoId: string, stage: RecipeStage | undefined): Promise<Video> {
  const prev = await getDb().videos.get(videoId);
  if (!prev?.recipe) throw new ValidationError('Esa receta ya no existe');
  return updateVideo(videoId, { recipe: { ...prev.recipe, stage } });
}

export async function listVideos(): Promise<Video[]> {
  return (await getDb().videos.toArray()).sort((a, b) => b.createdAt - a.createdAt);
}

export async function findVideoByUrl(url: string): Promise<Video | undefined> {
  const { url: u, youtubeId } = normalizeVideoUrl(url);
  const db = getDb();
  if (youtubeId) {
    const hit = await db.videos.where('youtubeId').equals(youtubeId).first();
    if (hit) return hit;
  }
  // Los guardados antes pueden tener el enlace con rastreo
  return (await db.videos.toArray()).find((v) => v.url === u || normalizeVideoUrl(v.url).url === u);
}

export async function addVideo(input: VideoInput): Promise<Video> {
  const { url, youtubeId } = normalizeVideoUrl(input.url);
  const now = Date.now();
  const v = validate(videoSchema, {
    id: newId(),
    url,
    youtubeId,
    title: input.title.trim(),
    channel: clean(input.channel),
    topic: input.topic,
    summary: clean(input.summary),
    keyPoints: (input.keyPoints ?? []).map((k) => k.trim()).filter(Boolean),
    recipe: cleanRecipe(input.recipe),
    notes: clean(input.notes),
    transcript: clean(input.transcript),
    description: clean(input.description),
    mediaId: clean(input.mediaId),
    cover: input.cover,
    favorite: false,
    analyzedAt: input.analyzed ? now : undefined,
    createdAt: now,
    updatedAt: now,
  }) as Video;
  await getDb().videos.put(v);
  return v;
}

export async function updateVideo(id: string, patch: Partial<Omit<VideoInput, 'url' | 'recipe'>> & { favorite?: boolean; recipe?: Recipe | null }): Promise<Video> {
  const db = getDb();
  const prev = await db.videos.get(id);
  if (!prev) throw new ValidationError('Ese video ya no existe');
  const next: Video = { ...prev, updatedAt: Date.now() };
  if (patch.title !== undefined) next.title = patch.title.trim();
  if ('channel' in patch) next.channel = clean(patch.channel);
  if (patch.topic) next.topic = patch.topic;
  if ('summary' in patch) next.summary = clean(patch.summary);
  if (patch.keyPoints) next.keyPoints = patch.keyPoints.map((k) => k.trim()).filter(Boolean);
  if ('notes' in patch) next.notes = clean(patch.notes);
  if ('transcript' in patch) next.transcript = clean(patch.transcript);
  if ('description' in patch) next.description = clean(patch.description);
  if ('mediaId' in patch) next.mediaId = clean(patch.mediaId);
  if ('cover' in patch) next.cover = patch.cover;
  if (patch.favorite !== undefined) next.favorite = patch.favorite;
  if (patch.recipe !== undefined) next.recipe = patch.recipe === null ? undefined : cleanRecipe(patch.recipe);
  if (patch.analyzed) next.analyzedAt = Date.now();
  const v = validate(videoSchema, next) as Video;
  await db.videos.put(v);
  return v;
}

/** Borra el video; si se pide, también sus metas. */
export async function deleteVideo(id: string, withGoals: boolean) {
  const db = getDb();
  const v = await db.videos.get(id);
  if (!v) return;
  await db.transaction('rw', db.videos, db.goals, async () => {
    if (withGoals) {
      const goals = await db.goals.toArray();
      await db.goals.bulkDelete(goals.filter((g) => g.sourceUrl === v.url).map((g) => g.id));
    }
    await db.videos.delete(id);
  });
}

/** Al cambiar el título de un video, sus metas se agrupan con el título nuevo. */
export async function syncGoalSource(video: Video) {
  const db = getDb();
  const goals = (await db.goals.toArray()).filter((g) => g.sourceUrl === video.url && g.source !== video.title);
  if (goals.length) await db.goals.bulkPut(goals.map((g) => ({ ...g, source: video.title, updatedAt: Date.now() })));
}
