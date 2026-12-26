import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openDbForTests } from '@/db/db';
import { addMeal, chooseMeal, clearChecks, deleteMeal, deleteRoutine, parseIngredientLine, doneToday, getRoutine, inWords, mealToShopping, nowStatus, saveRoutineDraft, toggleCheck, toggleStep } from '@/db/routine';
import { listShopping } from '@/db/shopping';
import { exportBackupJson, importBackup } from '@/db/backup';
import { wipeAll } from '@/db/repo';
import { callRoutine, hhmm, routineFromWire, routinePrompt, RoutineWire } from '@/ai/client';
import { DEFAULT_AI_PREFS, type RoutineDraft } from '@/ai/ai';
import type { RoutineStep } from '@/domain/types';

let n = 0;
beforeEach(() => {
  openDbForTests(`test-rutina-${n++}`);
  localStorage.clear();
});
afterEach(() => vi.unstubAllGlobals());

/** Lo que respondería la IA con una rutina como la de enero. */
const WIRE = {
  title: 'Mi día de entrenamiento',
  intro: 'Quiero ganar masa muscular, disfrutar del baile y cuidar mi descanso.',
  schedule: {
    title: 'Horario propuesto',
    items: [
      { start: '12:00', end: '12:30', label: '12:00–12:30 p. m.', text: 'Desayunar con calma' },
      { start: '14:30', end: '', label: '2:30 p. m.', text: 'Dos huevos con dos rebanadas de pan integral' },
      { start: '15:30', end: '', label: '3:30 p. m.', text: 'Bailar antes de la ducha' },
      { start: '9:00 p. m.', end: '', label: '', text: '' },
    ],
  },
  meals: {
    title: 'Opciones para las 2:30 p. m.',
    intro: '',
    chosen: 0,
    footnote: 'Los valores son aproximados.',
    items: [
      { name: '2 huevos y 2 rebanadas de pan integral', kcal: 300, protein_g: 20, ingredients: [{ item: 'Huevos', quantity: '2' }, { item: 'Pan integral', quantity: '2 rebanadas' }] },
      { name: 'Sándwich integral con 80 g de pollo', kcal: 290.4, protein_g: 32, ingredients: [{ item: 'Pollo', quantity: '80 g' }] },
    ],
  },
  notes: [{ title: 'Cafeína al mediodía', text: 'Evitaré una segunda dosis con el desayuno.' }],
  plan: {
    title: 'Mis domingos en Cali',
    intro: '',
    dates: [
      { date: '2027-01-03', text: 'Salir a Cali' },
      { date: 'el 10', text: 'Descansar' },
    ],
    note: { title: '', text: '' },
    checklist_title: 'Antes de salir',
    checklist: ['Definir un presupuesto', ' '],
  },
};

const draft = (): RoutineDraft => routineFromWire(RoutineWire.parse(WIRE));
const step = (id: string, start?: string, end?: string): RoutineStep => ({ id, start, end, label: start ?? '', text: id });

describe('lo que responde la IA', () => {
  it('se ordena en horario, meriendas, notas y plan, y descarta lo que viene mal', () => {
    const d = draft();
    expect(d.steps).toHaveLength(3);
    expect(d.steps[0]).toEqual({ start: '12:00', end: '12:30', label: '12:00–12:30 p. m.', text: 'Desayunar con calma' });
    expect(d.steps[1].end).toBeUndefined();
    expect(d.meals[1].kcal).toBe(290);
    expect(d.chosenMeal).toBe(0);
    expect(d.dates).toEqual([{ date: '2027-01-03', text: 'Salir a Cali' }]);
    expect(d.checklist).toEqual(['Definir un presupuesto']);
    expect(d.planNote).toBeUndefined();
  });

  it('aguanta una respuesta incompleta', () => {
    const d = routineFromWire(RoutineWire.parse({ notes: [{ title: 'Solo una nota', text: '' }], meals: 'nada' }));
    expect(d).toMatchObject({ title: 'Mi rutina', steps: [], meals: [], notes: [{ title: 'Solo una nota', text: '' }] });
  });

  it('horas en 24 h', () => {
    expect(hhmm('9:05')).toBe('09:05');
    expect(hhmm('21:30')).toBe('21:30');
    expect(hhmm('25:00')).toBeUndefined();
    expect(hhmm('2:30 p. m.')).toBeUndefined();
  });

  it('el pedido lleva la fecha de hoy para ubicar los días sin año', () => {
    expect(routinePrompt(new Date(2026, 11, 25))).toContain('Hoy es 2026-12-25');
  });

  it('el PDF va a Claude como documento', async () => {
    const f = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(WIRE) }], usage: { input_tokens: 1, output_tokens: 1 } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', f);
    const d = await callRoutine({ pdfBase64: 'JVBERi0x' }, { ...DEFAULT_AI_PREFS, enabled: true, apiKey: 'sk-ant-1234567890abcdefghij' }, new Date(2026, 11, 25));
    expect(d.steps).toHaveLength(3);
    const body = JSON.parse(f.mock.calls[0][1].body as string);
    expect(body.model).toBe('claude-opus-5-5');
    expect(body.messages[0].content[0]).toEqual({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: 'JVBERi0x' } });
  });
});

describe('qué toca ahora', () => {
  const steps = [step('desayuno', '12:00', '12:30'), step('merienda', '14:30'), step('baile', '15:30'), step('sin hora')];

  it('dice lo que está en curso y lo que sigue', () => {
    expect(nowStatus(steps, 12 * 60 + 10)).toMatchObject({ now: { id: 'desayuno' }, next: { id: 'merienda' }, inMinutes: 140 });
    expect(nowStatus(steps, 13 * 60).now).toBeUndefined();
    expect(nowStatus(steps, 15 * 60 + 20)).toMatchObject({ now: { id: 'merienda' }, next: { id: 'baile' }, inMinutes: 10 });
  });

  it('el último paso dura una hora y luego no hay nada más', () => {
    expect(nowStatus(steps, 16 * 60).now?.id).toBe('baile');
    expect(nowStatus(steps, 17 * 60)).toEqual({ now: undefined, next: undefined, inMinutes: undefined });
  });

  it('en palabras', () => {
    expect(inWords(10)).toBe('en 10 min');
    expect(inWords(60)).toBe('en 1 h');
    expect(inWords(140)).toBe('en 2 h 20 min');
  });
});

describe('mi rutina guardada', () => {
  it('se guarda con la merienda elegida y se reemplaza al cargar otra', async () => {
    const r = await saveRoutineDraft(draft());
    expect(r.chosenMealId).toBe(r.meals[0].id);
    expect((await getRoutine())?.title).toBe('Mi día de entrenamiento');
    await saveRoutineDraft({ ...draft(), title: 'Febrero' });
    expect((await getRoutine())?.title).toBe('Febrero');
    await deleteRoutine();
    expect(await getRoutine()).toBeNull();
  });

  it('los pasos marcados valen sólo para ese día', async () => {
    const r = await saveRoutineDraft(draft());
    await toggleStep(r.steps[0].id, '2027-01-04');
    await toggleStep(r.steps[1].id, '2027-01-04');
    await toggleStep(r.steps[1].id, '2027-01-04');
    const saved = (await getRoutine())!;
    expect([...doneToday(saved, '2027-01-04')]).toEqual([r.steps[0].id]);
    expect(doneToday(saved, '2027-01-05').size).toBe(0);
    await toggleStep(r.steps[2].id, '2027-01-05');
    expect([...doneToday((await getRoutine())!, '2027-01-05')]).toEqual([r.steps[2].id]);
  });

  it('elegir otra merienda y mandarla a Compras sin repetir', async () => {
    const r = await saveRoutineDraft(draft());
    await chooseMeal(r.meals[1].id);
    expect((await getRoutine())?.chosenMealId).toBe(r.meals[1].id);
    expect(await mealToShopping(r, r.meals[0].id)).toBe(2);
    expect(await mealToShopping(r, r.meals[0].id)).toBe(0);
    expect((await listShopping()).map((s) => [s.text, s.quantity, s.recipeName])).toEqual([
      ['Huevos', '2', 'Merienda: 2 huevos y 2 rebanadas de pan integral'],
      ['Pan integral', '2 rebanadas', 'Merienda: 2 huevos y 2 rebanadas de pan integral'],
    ]);
  });

  it('la lista se marca y se desmarca', async () => {
    const r = await saveRoutineDraft(draft());
    await toggleCheck(r.checklist[0].id);
    expect((await getRoutine())?.checklist[0].done).toBe(true);
    await clearChecks();
    expect((await getRoutine())?.checklist[0].done).toBe(false);
  });

  it('va en la copia de seguridad', async () => {
    await saveRoutineDraft(draft());
    const json = await exportBackupJson();
    await wipeAll();
    expect(await getRoutine()).toBeNull();
    await importBackup(json, 'replace');
    expect((await getRoutine())?.steps).toHaveLength(3);
  });

  it('las copias de antes (sin rutina) se siguen importando', async () => {
    await saveRoutineDraft(draft());
    const old = JSON.parse(await exportBackupJson());
    delete old.data.routines;
    await importBackup(JSON.stringify(old), 'merge');
    expect(await getRoutine()).not.toBeNull();
  });
});

describe('meriendas a mano', () => {
  it('lee cada ingrediente con su cantidad', () => {
    expect(parseIngredientLine('* 200 g de yogur griego Pasco.')).toEqual({ item: 'Yogur griego Pasco', quantity: '200 g' });
    expect(parseIngredientLine('1 banano.')).toEqual({ item: 'Banano', quantity: '1' });
    expect(parseIngredientLine('- 30 g de avena')).toEqual({ item: 'Avena', quantity: '30 g' });
    expect(parseIngredientLine('15 g de mantequilla de maní')).toEqual({ item: 'Mantequilla de maní', quantity: '15 g' });
    expect(parseIngredientLine('2 cucharadas de miel')).toEqual({ item: 'Miel', quantity: '2 cucharadas' });
    expect(parseIngredientLine('canela al gusto')).toEqual({ item: 'Canela al gusto' });
    expect(parseIngredientLine('   ')).toBeUndefined();
  });

  it('se agrega a la rutina, va a Compras y se puede quitar', async () => {
    const r = await saveRoutineDraft(draft());
    await addMeal({ name: 'Yogur griego con banano', kcal: 455.6, protein: 27, ingredientsText: '* 200 g de yogur griego Pasco.\n* 1 banano.\n\n* 30 g de avena.' });
    const saved = (await getRoutine())!;
    const m = saved.meals.at(-1)!;
    expect(m).toMatchObject({ name: 'Yogur griego con banano', kcal: 456, protein: 27 });
    expect(m.ingredients).toHaveLength(3);
    expect(await mealToShopping(saved, m.id)).toBe(3);
    await chooseMeal(m.id);
    await deleteMeal(m.id);
    const after = (await getRoutine())!;
    expect(after.meals).toHaveLength(r.meals.length);
    expect(after.chosenMealId).toBeUndefined();
  });

  it('sin nombre, se arma con los ingredientes', async () => {
    await saveRoutineDraft(draft());
    await addMeal({ ingredientsText: '1 banano\n30 g de avena' });
    expect((await getRoutine())!.meals.at(-1)!.name).toBe('Banano, avena');
    await expect(addMeal({ ingredientsText: ' ' })).rejects.toThrow();
  });
});
