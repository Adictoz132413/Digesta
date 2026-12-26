/**
 * MI RUTINA
 * El horario del día para ir marcando (arriba, lo que toca ahora), las
 * opciones de merienda, notas cortas y un plan con fechas y una lista.
 * Se carga pegando el texto o subiendo el PDF: la IA lo ordena.
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarClock, CalendarDays, Check, FileUp, Lightbulb, Plus, RefreshCw, ShoppingCart, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { aiReady, readRoutine } from '@/ai/ai';
import { addMeal, chooseMeal, clearChecks, deleteMeal, deleteRoutine, doneToday, getRoutine, inWords, mealToShopping, nowStatus, saveRoutineDraft, toggleCheck, toggleStep } from '@/db/routine';
import { formatShortDate, todayKey } from '@/domain/dates';
import type { Routine, RoutineMeal, RoutineStep } from '@/domain/types';
import { Button, Card, EmptyState, Field, IconButton, Sheet, TextArea, cx, errorMessage, inputClass, useConfirm, useToast } from '@/components/ui';

/** Hora actual (minutos desde la medianoche); se actualiza cada 30 s. */
function useMinutes(): number {
  const get = () => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  };
  const [m, setM] = useState(get);
  useEffect(() => {
    const t = setInterval(() => setM(get()), 30_000);
    return () => clearInterval(t);
  }, []);
  return m;
}

export function RoutineScreen() {
  const routine = useLiveQuery(() => getRoutine(), [], undefined);
  const [importing, setImporting] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();

  if (routine === undefined) return null;

  const run = (p: Promise<unknown>) => p.catch((e) => toast(errorMessage(e), { tone: 'error' }));

  return (
    <div className="pt-1">
      {!routine ? (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight">Mi rutina</h1>
          <p className="text-sm text-muted">Tu horario, tus meriendas y tus planes, fáciles de ver.</p>
          <div className="mt-6">
            <EmptyState
              icon={<CalendarClock size={28} />}
              title="Aún no tienes tu rutina aquí"
              action={
                <Button onClick={() => setImporting(true)}>
                  <Sparkles size={17} /> Agregar mi rutina
                </Button>
              }
            >
              Pega el texto o sube el PDF de tu rutina y Vitalia la ordena en tarjetas.
            </EmptyState>
          </div>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight">{routine.title}</h1>
          {routine.intro && <p className="text-sm text-muted">{routine.intro}</p>}
          <Today routine={routine} run={run} />
          <Meals routine={routine} run={run} />
          <Notes routine={routine} />
          <Plan routine={routine} run={run} />
          <div className="mt-8 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setImporting(true)}>
              <RefreshCw size={17} /> Cambiar rutina
            </Button>
            <Button
              variant="ghost"
              className="text-bad"
              onClick={async () => {
                if (await confirm({ title: 'Borrar tu rutina', message: 'Se borra de este teléfono. Puedes volver a cargarla cuando quieras.', confirmLabel: 'Borrar', danger: true })) await run(deleteRoutine());
              }}
            >
              <Trash2 size={17} /> Borrar
            </Button>
          </div>
          <p className="mt-3 text-center text-xs text-muted">Tu rutina se guarda sólo en este teléfono.</p>
        </>
      )}
      <ImportSheet open={importing} replacing={!!routine} onClose={() => setImporting(false)} />
    </div>
  );
}

type Run = (p: Promise<unknown>) => Promise<unknown>;

// ───────── Hoy ─────────

function Today({ routine: r, run }: { routine: Routine; run: Run }) {
  const minutes = useMinutes();
  if (!r.steps.length) return null;
  const done = doneToday(r);
  const st = nowStatus(r.steps, minutes);
  const count = r.steps.filter((s) => done.has(s.id)).length;
  const head =
    st.now && !done.has(st.now.id)
      ? { kicker: 'Ahora toca', step: st.now }
      : st.next
        ? { kicker: `Sigue ${inWords(st.inMinutes ?? 0)}`, step: st.next }
        : undefined;

  return (
    <section className="mt-4" aria-label="Horario de hoy">
      {head ? (
        <div className="rounded-3xl bg-good-soft p-4" aria-live="polite">
          <p className="text-xs font-bold uppercase tracking-wider text-good">{head.kicker}</p>
          <p className="mt-1 text-lg font-extrabold leading-snug">
            {head.step.label && <span className="text-good">{head.step.label} · </span>}
            {head.step.text}
          </p>
        </div>
      ) : (
        <div className="rounded-3xl bg-good-soft p-4">
          <p className="font-bold">{count === r.steps.length ? '¡Cumpliste todo el horario de hoy!' : 'Ya pasó el horario de hoy.'}</p>
        </div>
      )}

      <div className="mb-2 mt-5 flex items-baseline justify-between px-1">
        <h2 className="text-base font-extrabold">{r.scheduleTitle ?? 'Horario'}</h2>
        <span className="text-xs font-semibold text-muted">
          {count} de {r.steps.length} hoy
        </span>
      </div>
      <ul className="overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
        {r.steps.map((s) => (
          <StepRow key={s.id} step={s} done={done.has(s.id)} current={st.now?.id === s.id} onToggle={() => void run(toggleStep(s.id))} />
        ))}
      </ul>
    </section>
  );
}

function StepRow({ step: s, done, current, onToggle }: { step: RoutineStep; done: boolean; current: boolean; onToggle: () => void }) {
  return (
    <li className={cx('border-b border-border last:border-b-0', current && !done && 'bg-good-soft/60')}>
      <button type="button" role="checkbox" aria-checked={done} onClick={onToggle} className="flex w-full items-start gap-3 px-3 py-3 text-left">
        <span className={cx('mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border-2 transition', done ? 'border-good bg-good text-white' : 'border-border bg-surface')}>
          {done && <Check size={18} strokeWidth={3} />}
        </span>
        <span className="min-w-0 flex-1">
          {s.label && <span className={cx('block text-sm font-bold', done ? 'text-muted' : 'text-primary')}>{s.label}</span>}
          <span className={cx('block leading-snug', done && 'text-muted line-through')}>{s.text}</span>
        </span>
      </button>
    </li>
  );
}

// ───────── Meriendas ─────────

function Facts({ m }: { m: RoutineMeal }) {
  if (m.kcal === undefined && m.protein === undefined) return null;
  return (
    <span className="flex flex-wrap gap-1.5">
      {m.kcal !== undefined && <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-semibold">{m.kcal} kcal</span>}
      {m.protein !== undefined && <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">{m.protein} g proteína</span>}
    </span>
  );
}

function Meals({ routine: r, run }: { routine: Routine; run: Run }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [adding, setAdding] = useState(false);
  const remove = async (m: RoutineMeal) => {
    if (await confirm({ title: 'Quitar esta merienda', message: m.name, confirmLabel: 'Quitar', danger: true })) await run(deleteMeal(m.id));
  };
  const chosen = r.meals.find((m) => m.id === r.chosenMealId);
  const others = r.meals.filter((m) => m !== chosen);
  const toShopping = async (m: RoutineMeal) => {
    try {
      const n = await mealToShopping(r, m.id);
      toast(n ? `Agregué ${n} ${n === 1 ? 'cosa' : 'cosas'} a Compras` : 'Ya estaba todo en Compras');
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    }
  };

  return (
    <section className="mt-7">
      <h2 className="px-1 text-base font-extrabold">{r.mealsTitle ?? 'Meriendas'}</h2>
      {r.mealsIntro && <p className="px-1 text-sm text-muted">{r.mealsIntro}</p>}
      {chosen && (
        <Card className="mt-3 border-primary/40">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Mi opción</p>
          <p className="mt-1 text-lg font-extrabold leading-snug">{chosen.name}</p>
          <div className="mt-2">
            <Facts m={chosen} />
          </div>
          {chosen.ingredients.length > 0 && (
            <p className="mt-2 text-sm text-muted">{chosen.ingredients.map((i) => (i.quantity ? `${i.quantity} ${i.item.charAt(0).toLowerCase()}${i.item.slice(1)}` : i.item)).join(' · ')}</p>
          )}
          {chosen.ingredients.length > 0 && (
            <Button
 variant="soft" size="sm" className="mt-3" onClick={() => void toShopping(chosen)}>
              <ShoppingCart size={16} /> Agregar a Compras
            </Button>
          )}
        </Card>
      )}
      {others.length > 0 && (
        <>
          {chosen && <p className="mb-2 mt-4 px-1 text-xs font-bold uppercase tracking-wider text-muted">Otras opciones</p>}
          <ul className={cx('overflow-hidden rounded-3xl border border-border bg-surface shadow-card', !chosen && 'mt-3')}>
            {others.map((m) => (
              <li key={m.id} className="flex items-center gap-3 border-b border-border px-3 py-3 last:border-b-0">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">{m.name}</p>
                  <div className="mt-1">
                    <Facts m={m} />
                  </div>
                </div>
                <Button variant="secondary" size="sm" onClick={() => void run(chooseMeal(m.id))} aria-label={`Elegir: ${m.name}`}>
                  Elegir
                </Button>
                <IconButton label={`Quitar: ${m.name}`} className="-mr-2 size-9" onClick={() => void remove(m)}>
                  <Trash2 size={16} />
                </IconButton>
              </li>
            ))}
          </ul>
        </>
      )}
      {r.mealsFootnote && <p className="mt-2 px-1 text-xs text-muted">{r.mealsFootnote}</p>}
      <Button variant="ghost" size="sm" className="mt-2" onClick={() => setAdding(true)}>
        <Plus size={16} /> Agregar merienda
      </Button>
      <MealSheet open={adding} onClose={() => setAdding(false)} />
    </section>
  );
}

function MealSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setName('');
    setKcal('');
    setProtein('');
    setIngredients('');
    setError(undefined);
  }, [open]);

  const num = (v: string) => (v.trim() ? Number(v.replace(',', '.')) : undefined);
  const save = async () => {
    if (!name.trim() && !ingredients.trim()) {
      setError('Escribe la merienda o sus ingredientes.');
      return;
    }
    try {
      await addMeal({ name, kcal: num(kcal), protein: num(protein), ingredientsText: ingredients });
      toast('Merienda agregada');
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="Agregar merienda"
      size="auto"
      footer={
        <Button block onClick={() => void save()}>
          <Plus size={17} /> Agregar
        </Button>
      }
    >
      <div className="space-y-4">
        <Field label="Nombre (opcional)" htmlFor="merienda-nombre">
          <input id="merienda-nombre" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Yogur con banano y avena" />
        </Field>
        <Field label="Ingredientes, uno por línea" htmlFor="merienda-ingredientes" hint="Así: 30 g de avena">
          <TextArea id="merienda-ingredientes" rows={5} value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder={'200 g de yogur griego\n1 banano'} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Calorías (opcional)" htmlFor="merienda-kcal">
            <input id="merienda-kcal" inputMode="numeric" className={inputClass} value={kcal} onChange={(e) => setKcal(e.target.value)} placeholder="kcal" />
          </Field>
          <Field label="Proteína (opcional)" htmlFor="merienda-proteina">
            <input id="merienda-proteina" inputMode="numeric" className={inputClass} value={protein} onChange={(e) => setProtein(e.target.value)} placeholder="gramos" />
          </Field>
        </div>
        {error && (
          <p className="rounded-2xl bg-bad-soft p-3 text-sm font-semibold text-bad" role="alert">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}

// ───────── Notas ─────────

function Notes({ routine: r }: { routine: Routine }) {
  if (!r.notes.length) return null;
  return (
    <section className="mt-7">
      <h2 className="px-1 text-base font-extrabold">Para tener en cuenta</h2>
      <div className="mt-3 space-y-2">
        {r.notes.map((n) => (
          <div key={n.id} className="flex gap-3 rounded-3xl bg-mid-soft p-4">
            <Lightbulb size={18} className="mt-0.5 shrink-0 text-mid" aria-hidden />
            <div className="min-w-0">
              {n.title && <p className="font-bold leading-snug">{n.title}</p>}
              {n.text && <p className="mt-0.5 whitespace-pre-line text-sm leading-relaxed">{n.text}</p>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ───────── Plan con fechas y lista ─────────

function Plan({ routine: r, run }: { routine: Routine; run: Run }) {
  if (!r.dates.length && !r.checklist.length && !r.planNote) return null;
  const today = todayKey();
  const nextId = r.dates.filter((d) => d.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0]?.id;
  const checked = r.checklist.filter((c) => c.done).length;
  return (
    <section className="mt-7">
      {r.planTitle && <h2 className="px-1 text-base font-extrabold">{r.planTitle}</h2>}
      {r.planIntro && <p className="px-1 text-sm text-muted">{r.planIntro}</p>}
      {r.dates.length > 0 && (
        <ul className="mt-3 overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
          {r.dates.map((d) => {
            const past = d.date < today;
            const next = d.id === nextId;
            return (
              <li key={d.id} className={cx('flex items-center gap-3 border-b border-border px-3 py-3 last:border-b-0', next && 'bg-primary-soft/60', past && 'text-muted')}>
                <span className="flex w-12 shrink-0 flex-col items-center leading-none">
                  <span className={cx('text-2xl font-extrabold', !past && 'text-primary')}>{Number(d.date.slice(8))}</span>
                  <span className="mt-1 text-[11px] font-semibold uppercase">{formatShortDate(d.date).split(' ').pop()}</span>
                </span>
                <span className="min-w-0 flex-1 leading-snug">
                  {next && <span className="mb-0.5 block text-[11px] font-bold uppercase tracking-wider text-primary">{d.date === today ? 'Hoy' : 'El próximo'}</span>}
                  {d.text}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {r.planNote && (
        <div className="mt-3 flex gap-3 rounded-3xl bg-mid-soft p-4">
          <CalendarDays size={18} className="mt-0.5 shrink-0 text-mid" aria-hidden />
          <div className="min-w-0">
            {r.planNote.title && <p className="font-bold leading-snug">{r.planNote.title}</p>}
            {r.planNote.text && <p className="mt-0.5 whitespace-pre-line text-sm leading-relaxed">{r.planNote.text}</p>}
          </div>
        </div>
      )}
      {r.checklist.length > 0 && (
        <>
          <div className="mb-2 mt-5 flex items-baseline justify-between px-1">
            <h3 className="text-base font-extrabold">{r.checklistTitle ?? 'Lista'}</h3>
            {checked > 0 && (
              <button type="button" className="text-xs font-semibold text-muted underline" onClick={() => void run(clearChecks())}>
                Desmarcar todo
              </button>
            )}
          </div>
          <ul className="overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
            {r.checklist.map((c) => (
              <li key={c.id} className="border-b border-border last:border-b-0">
                <button type="button" role="checkbox" aria-checked={c.done} onClick={() => void run(toggleCheck(c.id))} className="flex w-full items-start gap-3 px-3 py-3 text-left">
                  <span className={cx('mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border-2 transition', c.done ? 'border-good bg-good text-white' : 'border-border bg-surface')}>
                    {c.done && <Check size={18} strokeWidth={3} />}
                  </span>
                  <span className={cx('min-w-0 flex-1 leading-snug', c.done && 'text-muted line-through')}>{c.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

// ───────── Cargar la rutina ─────────

const MAX_PDF = 15 * 1024 * 1024;

function readFile(file: File, as: 'text' | 'base64'): Promise<string> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('No pude leer el archivo.'));
    fr.onload = () => {
      const v = String(fr.result ?? '');
      resolve(as === 'base64' ? v.slice(v.indexOf(',') + 1) : v);
    };
    if (as === 'base64') fr.readAsDataURL(file);
    else fr.readAsText(file);
  });
}

function ImportSheet({ open, replacing, onClose }: { open: boolean; replacing: boolean; onClose: () => void }) {
  const toast = useToast();
  const [text, setText] = useState('');
  const [pdf, setPdf] = useState<{ name: string; data: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);
  const ready = aiReady();

  useEffect(() => {
    if (!open) return;
    setText('');
    setPdf(undefined);
    setError(undefined);
  }, [open]);

  const pick = async (file?: File) => {
    if (!file) return;
    setError(undefined);
    try {
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        if (file.size > MAX_PDF) throw new Error('El PDF es muy grande (máximo 15 MB).');
        setPdf({ name: file.name, data: await readFile(file, 'base64') });
      } else {
        setText(await readFile(file, 'text'));
        setPdf(undefined);
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const submit = async () => {
    if (!pdf && text.trim().length < 20) {
      setError('Pega tu rutina o sube el PDF primero.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const draft = await readRoutine({ text: text.trim() || undefined, pdfBase64: pdf?.data });
      await saveRoutineDraft(draft);
      toast('Listo, tu rutina quedó ordenada');
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => !o && !busy && onClose()}
      title={replacing ? 'Cambiar mi rutina' : 'Agregar mi rutina'}
      description="La IA la ordena en horario, meriendas, notas y plan."
      footer={
        ready ? (
          <Button block onClick={() => void submit()} disabled={busy}>
            <Sparkles size={17} /> {busy ? 'Ordenando tu rutina… (hasta 1 minuto)' : 'Ordenar con la IA'}
          </Button>
        ) : undefined
      }
    >
      {!ready ? (
        <div className="rounded-2xl bg-mid-soft p-4 text-sm">
          Para ordenar tu rutina hace falta la IA. Actívala en{' '}
          <a href="#/ajustes" className="font-semibold text-primary underline" onClick={onClose}>
            Ajustes
          </a>{' '}
          con tu clave de Anthropic.
        </div>
      ) : (
        <div className="space-y-4">
          <input ref={fileRef} type="file" accept="application/pdf,.pdf,text/plain,.txt,.md" className="hidden" onChange={(e) => void pick(e.target.files?.[0] ?? undefined)} />
          <Button variant="soft" block onClick={() => fileRef.current?.click()} disabled={busy}>
            <FileUp size={17} /> {pdf ? `PDF: ${pdf.name}` : 'Subir el PDF'}
          </Button>
          {pdf && (
            <button type="button" className="text-xs font-semibold text-muted underline" onClick={() => setPdf(undefined)}>
              Quitar el PDF
            </button>
          )}
          <div>
            <label htmlFor="rutina-texto" className="mb-1 block text-sm font-semibold">
              {pdf ? 'Algo más que quieras agregar (opcional)' : 'O pega aquí el texto de tu rutina'}
            </label>
            <TextArea id="rutina-texto" rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder="12:00 Desayuno…" disabled={busy} />
          </div>
          {replacing && <p className="text-xs text-muted">Reemplaza la rutina que tienes ahora (lo que marcaste se desmarca).</p>}
          <p className="text-xs text-muted">Se envía a Claude sólo para ordenarla. Después queda guardada en este teléfono.</p>
          {error && (
            <p className="rounded-2xl bg-bad-soft p-3 text-sm font-semibold text-bad" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </Sheet>
  );
}
