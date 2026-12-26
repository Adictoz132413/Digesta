/**
 * Mi rutina: el horario del día, las opciones de merienda, notas cortas y un
 * plan con fechas y una lista para marcar. Hay una sola rutina; al cargar otra
 * se reemplaza. Se guarda sólo en el teléfono.
 */
import { getDb } from './db';
import { newId, validate, ValidationError } from './repo';
import { routineSchema } from './schemas';
import { addIngredients } from './shopping';
import { todayKey } from '@/domain/dates';
import type { Routine, RoutineStep } from '@/domain/types';
import type { RoutineDraft } from '@/ai/ai';

export const ROUTINE_ID = 'mi-rutina';

export async function getRoutine(): Promise<Routine | null> {
  return (await getDb().routines.get(ROUTINE_ID)) ?? null;
}

const s = (v?: string) => (v && v.trim() ? v.trim() : undefined);

/** Convierte lo que leyó la IA en la rutina guardada (reemplaza la anterior). */
export function routineFromDraft(d: RoutineDraft, now = Date.now()): Routine {
  const meals = d.meals.map((m) => ({ id: newId(), name: m.name, kcal: m.kcal, protein: m.protein, ingredients: m.ingredients }));
  const note = d.planNote && (d.planNote.title || d.planNote.text) ? { id: newId(), title: d.planNote.title, text: d.planNote.text } : undefined;
  return validate(routineSchema, {
    id: ROUTINE_ID,
    title: s(d.title) ?? 'Mi rutina',
    intro: s(d.intro),
    scheduleTitle: s(d.scheduleTitle),
    steps: d.steps.map((x) => ({ id: newId(), start: x.start, end: x.end, label: x.label, text: x.text })),
    mealsTitle: s(d.mealsTitle),
    mealsIntro: s(d.mealsIntro),
    meals,
    chosenMealId: d.chosenMeal !== undefined ? meals[d.chosenMeal]?.id : undefined,
    mealsFootnote: s(d.mealsFootnote),
    notes: d.notes.map((n) => ({ id: newId(), title: n.title, text: n.text })),
    planTitle: s(d.planTitle),
    planIntro: s(d.planIntro),
    dates: d.dates.map((x) => ({ id: newId(), date: x.date, text: x.text })),
    planNote: note,
    checklistTitle: s(d.checklistTitle),
    checklist: d.checklist.map((text) => ({ id: newId(), text, done: false })),
    doneSteps: [],
    createdAt: now,
    updatedAt: now,
  }) as Routine;
}

export async function saveRoutineDraft(d: RoutineDraft): Promise<Routine> {
  const r = routineFromDraft(d);
  await getDb().routines.put(r);
  return r;
}

async function change(fn: (r: Routine) => Routine) {
  const db = getDb();
  await db.transaction('rw', db.routines, async () => {
    const r = await db.routines.get(ROUTINE_ID);
    if (!r) throw new ValidationError('Ya no tienes una rutina guardada');
    await db.routines.put({ ...fn(r), updatedAt: Date.now() });
  });
}

/** Pasos marcados hoy (los de otro día ya no cuentan). */
export function doneToday(r: Routine, today = todayKey()): Set<string> {
  return new Set(r.doneDay === today ? r.doneSteps : []);
}

export function toggleStep(stepId: string, today = todayKey()) {
  return change((r) => {
    const done = doneToday(r, today);
    if (done.has(stepId)) done.delete(stepId);
    else done.add(stepId);
    return { ...r, doneDay: today, doneSteps: [...done] };
  });
}

export function chooseMeal(mealId: string) {
  return change((r) => ({ ...r, chosenMealId: mealId }));
}

export function toggleCheck(checkId: string) {
  return change((r) => ({ ...r, checklist: r.checklist.map((c) => (c.id === checkId ? { ...c, done: !c.done } : c)) }));
}

export function clearChecks() {
  return change((r) => ({ ...r, checklist: r.checklist.map((c) => ({ ...c, done: false })) }));
}

export async function deleteRoutine() {
  await getDb().routines.delete(ROUTINE_ID);
}

/** Manda los ingredientes de una merienda a la lista de compras. Devuelve cuántos agregó. */
export async function mealToShopping(r: Routine, mealId: string): Promise<number> {
  const m = r.meals.find((x) => x.id === mealId);
  if (!m) throw new ValidationError('Esa opción ya no está');
  return addIngredients(m.ingredients, { recipeName: `Merienda: ${m.name}` });
}

// ───────── Qué toca ahora ─────────

/** "14:30" → 870 (minutos desde la medianoche). */
export function toMinutes(hhmm?: string): number | undefined {
  if (!hhmm) return undefined;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : undefined;
}

export interface NowStatus {
  /** El paso que está en curso. */
  now?: RoutineStep;
  /** El siguiente paso con hora. */
  next?: RoutineStep;
  /** Minutos que faltan para el siguiente. */
  inMinutes?: number;
}

/**
 * Paso en curso y siguiente, según la hora. Un paso dura hasta su hora de fin,
 * o hasta que empieza el siguiente (máximo 1 hora si es el último).
 */
export function nowStatus(steps: RoutineStep[], minutes: number): NowStatus {
  const timed = steps.map((st) => ({ st, a: toMinutes(st.start) })).filter((x): x is { st: RoutineStep; a: number } => x.a !== undefined).sort((x, y) => x.a - y.a);
  let now: RoutineStep | undefined;
  timed.forEach((x, i) => {
    const end = toMinutes(x.st.end) ?? timed[i + 1]?.a ?? x.a + 60;
    if (x.a <= minutes && minutes < Math.max(end, x.a + 1)) now = x.st;
  });
  const nx = timed.find((x) => x.a > minutes);
  return { now, next: nx?.st, inMinutes: nx ? nx.a - minutes : undefined };
}

/** "en 10 min", "en 1 h 20 min". */
export function inWords(min: number): string {
  if (min < 60) return `en ${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `en ${h} h ${m} min` : `en ${h} h`;
}

// ----- Meriendas a mano -----

const UNIT = String.raw`(?:g|gr|gramos?|kg|ml|l|litros?|tazas?|cucharadas?|cucharaditas?|cdas?|cditas?|rebanadas?|tajadas?|unidad(?:es)?|latas?|pizcas?)`;
const LINE = new RegExp(String.raw`^((?:\d+(?:[.,/]\d+)?|medi[oa]|un[oa]?)\s*${UNIT}?\.?)\s+(?:de\s+)?(.+)$`, 'i');

/** "200 g de yogur griego" -> { item: "Yogur griego", quantity: "200 g" }. */
export function parseIngredientLine(line: string): { item: string; quantity?: string } | undefined {
  const t = line.replace(/^\s*(?:[-*\u2022]|\d+[.)])\s+/, '').trim().replace(/\.$/, '');
  if (!t) return undefined;
  const m = LINE.exec(t);
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  if (!m) return { item: cap(t).slice(0, 200) };
  return { item: cap(m[2].trim()).slice(0, 200), quantity: m[1].trim().slice(0, 120) };
}

export interface MealInput {
  name?: string;
  kcal?: number;
  protein?: number;
  /** Un ingrediente por linea. */
  ingredientsText: string;
}

/** Agrega una merienda a la rutina. Sin nombre, se arma con los ingredientes. */
export async function addMeal(input: MealInput): Promise<void> {
  const ingredients = input.ingredientsText
    .split(/\r?\n/)
    .map(parseIngredientLine)
    .filter((x): x is { item: string; quantity?: string } => !!x)
    .slice(0, 40);
  const name = (input.name?.trim() || ingredients.map((i) => i.item.charAt(0).toLowerCase() + i.item.slice(1)).join(', ')).slice(0, 300);
  if (!name) throw new ValidationError('Escribe la merienda o sus ingredientes');
  const n = (v?: number) => (v === undefined || !Number.isFinite(v) || v < 0 ? undefined : Math.round(v));
  await change((r) => ({ ...r, meals: [...r.meals, { id: newId(), name: name.charAt(0).toUpperCase() + name.slice(1), kcal: n(input.kcal), protein: n(input.protein), ingredients }] }));
}

export function deleteMeal(mealId: string) {
  return change((r) => ({ ...r, meals: r.meals.filter((m) => m.id !== mealId), chosenMealId: r.chosenMealId === mealId ? undefined : r.chosenMealId }));
}
