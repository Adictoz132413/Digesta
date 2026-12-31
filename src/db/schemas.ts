/**
 * Esquemas de validación (zod). Se usan al guardar y al importar copias de seguridad.
 */
import { z } from 'zod';
import { GOAL_CATEGORIES, RECIPE_MEALS, RECIPE_STAGES, VIDEO_TOPICS } from '@/domain/types';

const id = z.string().min(1).max(64);
const ms = z.number().int().nonnegative();
const optText = (max: number) => z.string().trim().max(max).optional();

export const ingredientSchema = z.object({
  item: z.string().trim().min(1, 'Escribe el ingrediente').max(200),
  quantity: optText(120),
});

export const recipeSchema = z.object({
  name: z.string().trim().min(1, 'Escribe el nombre de la receta').max(200),
  servings: optText(80),
  time: optText(80),
  ingredients: z.array(ingredientSchema).max(100),
  steps: z.array(z.string().trim().min(1).max(2000)).max(100),
  tips: z.array(z.string().trim().min(1).max(1000)).max(50),
  // Una etapa desconocida (copia de otra versión) no tumba la receta: queda sin clasificar
  stage: z.enum(RECIPE_STAGES).optional().catch(undefined),
  meals: z.array(z.enum(RECIPE_MEALS)).max(RECIPE_MEALS.length).optional().catch(undefined),
  videoStart: z.number().int().min(1).max(86_400).optional().catch(undefined),
});

export const videoSchema = z.object({
  id,
  url: z.string().trim().url('El enlace no es válido').max(500),
  youtubeId: z
    .string()
    .regex(/^[\w-]{11}$/)
    .optional(),
  mediaId: optText(64),
  cover: z
    .string()
    .regex(/^data:image\/jpeg;base64,/)
    .max(1_500_000)
    .optional(),
  title: z.string().trim().min(1, 'Escribe el título').max(300),
  channel: optText(200),
  topic: z.enum(VIDEO_TOPICS),
  summary: optText(5000),
  keyPoints: z.array(z.string().trim().min(1).max(1000)).max(60),
  recipe: recipeSchema.optional(),
  notes: optText(20000),
  transcript: optText(1_000_000),
  description: optText(20_000),
  favorite: z.boolean(),
  analyzedAt: ms.optional(),
  createdAt: ms,
  updatedAt: ms,
});

export const goalSchema = z.object({
  id,
  source: z.string().trim().min(1, 'Escribe de dónde sale').max(300),
  sourceUrl: z.string().trim().url('El enlace no es válido').max(500).optional(),
  text: z.string().trim().min(1, 'Escribe la meta').max(300),
  detail: z.string().trim().max(2000).optional(),
  caution: z.string().trim().max(1000).optional(),
  category: z.enum(GOAL_CATEGORIES).optional(),
  done: z.boolean(),
  doneAt: ms.optional(),
  order: z.number(),
  createdAt: ms,
  updatedAt: ms,
});

export const shoppingSchema = z.object({
  id,
  text: z.string().trim().min(1, 'Escribe qué comprar').max(200),
  quantity: optText(120),
  recipeName: optText(200),
  videoId: id.optional(),
  done: z.boolean(),
  createdAt: ms,
  updatedAt: ms,
});

const hhmm = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
  .optional();
const noteSchema = z.object({ id, title: z.string().trim().max(300), text: z.string().trim().max(5000) });

export const routineSchema = z.object({
  id: z.literal('mi-rutina'),
  title: z.string().trim().min(1).max(300),
  intro: optText(2000),
  scheduleTitle: optText(200),
  steps: z.array(z.object({ id, start: hhmm, end: hhmm, label: z.string().trim().max(80), text: z.string().trim().min(1).max(2000) })).max(60),
  mealsTitle: optText(200),
  mealsIntro: optText(2000),
  meals: z
    .array(z.object({ id, name: z.string().trim().min(1).max(300), kcal: z.number().nonnegative().max(10000).optional(), protein: z.number().nonnegative().max(1000).optional(), ingredients: z.array(ingredientSchema).max(40) }))
    .max(40),
  chosenMealId: id.optional(),
  mealsFootnote: optText(1000),
  notes: z.array(noteSchema).max(30),
  planTitle: optText(200),
  planIntro: optText(2000),
  dates: z.array(z.object({ id, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), text: z.string().trim().min(1).max(1000) })).max(100),
  planNote: noteSchema.optional(),
  checklistTitle: optText(200),
  checklist: z.array(z.object({ id, text: z.string().trim().min(1).max(1000), done: z.boolean() })).max(60),
  doneDay: z.string().max(10).optional(),
  doneSteps: z.array(id).max(60),
  createdAt: ms,
  updatedAt: ms,
});

/** La fecha existe en el calendario (no vale el 31 de febrero). */
function realDay(v: string): boolean {
  const [y, m, d] = v.split('-').map(Number);
  const t = new Date(y, m - 1, d);
  return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
}

export const appointmentSchema = z
  .object({
    id,
    specialty: z.string().trim().min(1, 'Escribe con quién o para qué es la cita').max(200),
    doctor: optText(200),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha no es válida')
      .refine(realDay, 'Esa fecha no existe')
      .optional(),
    time: hhmm,
    place: optText(300),
    notes: optText(5000),
    done: z.boolean(),
    doneAt: ms.optional(),
    createdAt: ms,
    updatedAt: ms,
  })
  .refine((a) => !a.time || !!a.date, { message: 'Para poner la hora, primero pon la fecha', path: ['time'] });

export const settingsSchema = z.object({
  theme: z.enum(['sistema', 'claro', 'oscuro']),
  welcomed: z.boolean(),
});

export const BACKUP_FORMAT = 'vitalia-backup';
export const BACKUP_VERSION = 2;

export const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.number().int().min(1).max(BACKUP_VERSION),
  exportedAt: z.string(),
  data: z.object({
    videos: z.array(videoSchema),
    goals: z.array(goalSchema),
    shopping: z.array(shoppingSchema),
    routines: z.array(routineSchema).optional(),
    appointments: z.array(appointmentSchema).optional(),
    settings: settingsSchema.partial().optional(),
  }),
});

/** Copias de la versión anterior (DIGESTA): de ellas sólo se recuperan las metas. */
export const legacyBackupSchema = z.object({
  format: z.literal('digesta-backup'),
  data: z.object({ goals: z.array(z.unknown()).optional() }).passthrough(),
});

export type BackupFile = z.infer<typeof backupSchema>;

/** Convierte un error de zod en un mensaje legible en español. */
export function firstIssue(err: z.ZodError): string {
  const i = err.issues[0];
  if (!i) return 'Datos no válidos';
  const path = i.path.join('.');
  return path ? `${i.message} (${path})` : i.message;
}
