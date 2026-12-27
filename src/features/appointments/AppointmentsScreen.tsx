/**
 * CITAS MÉDICAS
 * Las citas que vienen (la más cercana arriba), las que faltan por agendar y
 * las que ya pasaron. La fecha y la hora se eligen con listas: los selectores
 * nativos de Android pueden no responder dentro de una hoja.
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarPlus, Check, Plus, Stethoscope, Trash2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { addAppointment, appointmentWhen, deleteAppointment, groupAppointments, listAppointments, toggleAppointment, updateAppointment, whenWords } from '@/db/appointments';
import { addDays, formatHHmm, formatShortDate, todayKey, weekdayLong } from '@/domain/dates';
import type { Appointment } from '@/domain/types';
import { Button, EmptyState, Field, IconButton, Segmented, Sheet, Switch, TextArea, cx, errorMessage, inputClass, useConfirm, useToast } from '@/components/ui';

/** Sugerencias al escribir con quién es la cita. */
const SPECIALTIES = [
  'Médico general',
  'Neumólogo',
  'Cardiólogo',
  'Dermatólogo',
  'Endocrinólogo',
  'Gastroenterólogo',
  'Ginecólogo',
  'Internista',
  'Neurólogo',
  'Nutricionista',
  'Odontólogo',
  'Oftalmólogo',
  'Optómetra',
  'Ortopedista',
  'Otorrino',
  'Psicólogo',
  'Psiquiatra',
  'Urólogo',
  'Fisioterapia',
  'Exámenes de laboratorio',
  'Radiografía o ecografía',
  'Vacuna',
];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pad = (n: number) => String(n).padStart(2, '0');

/** A quién se abre el editor: una cita, una nueva, o una cita para ponerle fecha. */
type Editing = { appointment?: Appointment; withDate?: boolean };

export function AppointmentsScreen() {
  const list = useLiveQuery(() => listAppointments(), [], undefined);
  const toast = useToast();
  const [editing, setEditing] = useState<Editing>();

  if (!list) return null;
  const today = todayKey();
  const { upcoming, unscheduled, past } = groupAppointments(list, today);

  const toggle = async (a: Appointment) => {
    try {
      const r = await toggleAppointment(a);
      if (r.done) toast('Listo, quedó como asistida', { action: { label: 'Deshacer', onClick: () => void updateAppointment(a.id, { done: false }).catch(() => undefined) } });
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    }
  };

  return (
    <div className="pt-1">
      <h1 className="text-2xl font-extrabold tracking-tight">Citas médicas</h1>
      <p className="text-sm text-muted">Las que vienen y las que te falta pedir, para que no se te pasen.</p>

      {list.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<Stethoscope size={28} />}
            title="Aún no tienes citas"
            action={
              <Button onClick={() => setEditing({})}>
                <Plus size={17} /> Agregar cita
              </Button>
            }
          >
            Anota con quién es, cuándo y dónde. Si todavía no te han dado la fecha, déjala por agendar.
          </EmptyState>
        </div>
      ) : (
        <Button block variant="soft" className="mt-4" onClick={() => setEditing({})}>
          <Plus size={17} /> Agregar cita
        </Button>
      )}

      {upcoming.length > 0 && (
        <Group title="Próximas" count={upcoming.length}>
          {upcoming.map((a, i) => (
            <Row key={a.id} appointment={a} today={today} next={i === 0} onEdit={() => setEditing({ appointment: a })} onToggle={() => void toggle(a)} />
          ))}
        </Group>
      )}

      {unscheduled.length > 0 && (
        <Group title="Por agendar" count={unscheduled.length}>
          {unscheduled.map((a) => (
            <Row key={a.id} appointment={a} today={today} onEdit={() => setEditing({ appointment: a })} onSetDate={() => setEditing({ appointment: a, withDate: true })} onToggle={() => void toggle(a)} />
          ))}
        </Group>
      )}

      {past.length > 0 && (
        <Group title="Ya pasaron" count={past.length}>
          {past.map((a) => (
            <Row key={a.id} appointment={a} today={today} onEdit={() => setEditing({ appointment: a })} onToggle={() => void toggle(a)} />
          ))}
        </Group>
      )}

      {list.length > 0 && <p className="mt-6 text-center text-xs text-muted">Tus citas se guardan sólo en este teléfono. La más cercana también aparece en Inicio; Vitalia no envía notificaciones.</p>}

      <AppointmentEditor editing={editing} onClose={() => setEditing(undefined)} />
    </div>
  );
}

function Group({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-baseline justify-between px-1">
        <h2 className="text-base font-extrabold">{title}</h2>
        <span className="text-xs font-semibold text-muted">{count}</span>
      </div>
      <ul className="overflow-hidden rounded-3xl border border-border bg-surface shadow-card">{children}</ul>
    </section>
  );
}

function Row({ appointment: a, today, next, onEdit, onSetDate, onToggle }: { appointment: Appointment; today: string; next?: boolean; onEdit: () => void; onSetDate?: () => void; onToggle: () => void }) {
  const past = a.done || (!!a.date && a.date < today);
  const missed = past && !a.done;
  const details = [a.doctor, a.place].filter(Boolean).join(' · ');
  return (
    <li className={cx('flex items-start gap-3 border-b border-border px-3 py-3 last:border-b-0', next && 'bg-primary-soft/60')}>
      <span className={cx('mt-0.5 flex w-12 shrink-0 flex-col items-center leading-none', past && 'text-muted')} aria-hidden>
        {a.date ? (
          <>
            <span className={cx('text-2xl font-extrabold', !past && 'text-primary')}>{Number(a.date.slice(8))}</span>
            <span className="mt-1 text-[11px] font-semibold uppercase">{formatShortDate(a.date).split(' ').pop()}</span>
          </>
        ) : (
          <span className="flex size-11 items-center justify-center rounded-2xl bg-mid-soft text-mid">
            <CalendarPlus size={22} />
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={onEdit} className="block w-full text-left" aria-label={`Ver o editar la cita: ${a.specialty}, ${appointmentWhen(a, today)}`}>
          {a.date && !a.done && <span className={cx('mb-0.5 block text-[11px] font-bold uppercase tracking-wider', missed ? 'text-mid' : 'text-primary')}>{whenWords(a.date, today)}</span>}
          <span className={cx('block font-bold leading-snug', a.done && 'text-muted line-through')}>{a.specialty}</span>
          <span className="mt-0.5 block text-sm text-muted">{appointmentWhen(a, today)}</span>
          {details && <span className="block text-sm text-muted">{details}</span>}
          {a.notes && <span className="mt-1 line-clamp-2 block whitespace-pre-line text-sm text-muted">{a.notes}</span>}
          {a.done && <span className="mt-0.5 block text-xs font-semibold text-good">Ya fui</span>}
          {missed && <span className="mt-0.5 block text-xs text-muted">¿Ya fuiste? Márcala, o cámbiale la fecha si la movieron.</span>}
        </button>
        {onSetDate && (
          <Button variant="soft" size="sm" className="mt-2" onClick={onSetDate}>
            <CalendarPlus size={16} /> Poner fecha
          </Button>
        )}
      </div>
      <button
        type="button"
        role="checkbox"
        aria-checked={a.done}
        aria-label={`${a.done ? 'Desmarcar' : 'Marcar que ya fui'}: ${a.specialty}`}
        title={a.done ? 'Desmarcar' : 'Marcar que ya fui'}
        onClick={onToggle}
        className={cx('mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border-2 transition active:scale-90', a.done ? 'border-good bg-good text-white' : 'border-border bg-surface')}
      >
        {a.done && <Check size={20} strokeWidth={3} />}
      </button>
    </li>
  );
}

// ───────── Agregar o editar ─────────

interface Form {
  specialty: string;
  doctor: string;
  place: string;
  notes: string;
  hasDate: boolean;
  date: string;
  time?: string;
  done: boolean;
}

function AppointmentEditor({ editing, onClose }: { editing?: Editing; onClose: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const a = editing?.appointment;
  const [form, setForm] = useState<Form>({ specialty: '', doctor: '', place: '', notes: '', hasDate: true, date: todayKey(), done: false });
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!editing) return;
    setError(undefined);
    const tomorrow = addDays(todayKey(), 1);
    setForm({
      specialty: a?.specialty ?? '',
      doctor: a?.doctor ?? '',
      place: a?.place ?? '',
      notes: a?.notes ?? '',
      hasDate: a ? !!a.date || !!editing.withDate : true,
      date: a?.date ?? tomorrow,
      time: a?.time,
      done: a?.done ?? false,
    });
  }, [editing]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    const input = { specialty: form.specialty, doctor: form.doctor, place: form.place, notes: form.notes, date: form.hasDate ? form.date : undefined, time: form.hasDate ? form.time : undefined };
    try {
      if (a) await updateAppointment(a.id, { ...input, done: form.done });
      else await addAppointment(input);
      toast(a ? 'Cita guardada' : 'Cita agregada');
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <Sheet
      open={!!editing}
      onOpenChange={(o) => !o && onClose()}
      title={a ? 'Editar cita' : 'Agregar cita'}
      footer={
        <div className="flex gap-2">
          {a && (
            <IconButton
              label="Borrar cita"
              className="size-12 text-bad"
              onClick={async () => {
                if (!(await confirm({ title: '¿Borrar esta cita?', message: a.specialty, confirmLabel: 'Borrar', danger: true }))) return;
                await deleteAppointment(a.id);
                toast('Cita borrada');
                onClose();
              }}
            >
              <Trash2 size={20} />
            </IconButton>
          )}
          <Button block onClick={() => void save()} disabled={!form.specialty.trim()}>
            Guardar
          </Button>
        </div>
      }
    >
      <Field label="¿Con quién o para qué es?" htmlFor="cita-especialidad" error={error}>
        <input id="cita-especialidad" list="cita-especialidades" className={inputClass} value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} placeholder="p. ej. Neumólogo, odontólogo, exámenes" autoComplete="off" />
        <datalist id="cita-especialidades">
          {SPECIALTIES.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Field>

      <div className="mb-4">
        <p className="mb-1.5 text-sm font-semibold">¿Ya te dieron la fecha?</p>
        <Segmented<'si' | 'no'>
          label="¿Ya te dieron la fecha?"
          value={form.hasDate ? 'si' : 'no'}
          onChange={(v) => setForm({ ...form, hasDate: v === 'si' })}
          options={[
            { value: 'si', label: 'Sí, ya tengo fecha' },
            { value: 'no', label: 'Aún no' },
          ]}
        />
        {!form.hasDate && <p className="mt-1.5 text-xs text-muted">Queda en «Por agendar» hasta que le pongas la fecha.</p>}
      </div>

      {form.hasDate && (
        <>
          <DateField value={form.date} onChange={(date) => setForm({ ...form, date })} />
          <TimeField value={form.time} onChange={(time) => setForm({ ...form, time })} />
        </>
      )}

      <Field label="Médico (opcional)" htmlFor="cita-medico">
        <input id="cita-medico" className={inputClass} value={form.doctor} onChange={(e) => setForm({ ...form, doctor: e.target.value })} placeholder="Nombre del médico" autoComplete="off" />
      </Field>
      <Field label="Lugar (opcional)" htmlFor="cita-lugar">
        <input id="cita-lugar" className={inputClass} value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} placeholder="Clínica, consultorio o dirección" autoComplete="off" />
      </Field>
      <Field label="Notas (opcional)" htmlFor="cita-notas" hint="Qué llevar, qué preguntar, número de autorización…">
        <TextArea id="cita-notas" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
      </Field>

      {a && <Switch checked={form.done} onChange={(done) => setForm({ ...form, done })} label="Ya fui a esta cita" />}
    </Sheet>
  );
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const selectClass = cx(inputClass, 'px-3 font-semibold');
const legendClass = 'mb-1.5 flex w-full items-baseline justify-between gap-2 text-sm font-semibold';

/** Fecha con tres listas: día, mes y año. */
function DateField({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  const [y, m, d] = value.split('-').map(Number);
  const thisYear = Number(todayKey().slice(0, 4));
  const years = [...new Set([y, thisYear, thisYear + 1, thisYear + 2])].sort((p, q) => p - q);
  const daysIn = (yy: number, mm: number) => new Date(yy, mm, 0).getDate();
  // Al cambiar de mes, el día se ajusta al último que tenga (31 → 28 en febrero)
  const set = (yy: number, mm: number, dd: number) => onChange(`${yy}-${pad(mm)}-${pad(Math.min(dd, daysIn(yy, mm)))}`);
  return (
    <fieldset className="mb-4">
      <legend className={legendClass}>
        <span>Fecha</span>
        <span className="text-primary">
          {cap(weekdayLong(value))} · {whenWords(value).toLowerCase()}
        </span>
      </legend>
      <div className="grid grid-cols-[0.8fr_1.5fr_1fr] gap-1.5">
        <select aria-label="Día" className={selectClass} value={d} onChange={(e) => set(y, m, Number(e.target.value))}>
          {Array.from({ length: daysIn(y, m) }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <select aria-label="Mes" className={selectClass} value={m} onChange={(e) => set(y, Number(e.target.value), d)}>
          {MONTHS.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
        <select aria-label="Año" className={selectClass} value={y} onChange={(e) => set(Number(e.target.value), m, d)}>
          {years.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  );
}

/** Hora con tres listas: hora, minutos y a. m. o p. m. Se puede dejar sin hora. */
function TimeField({ value, onChange }: { value?: string; onChange: (time?: string) => void }) {
  const parts = value?.split(':').map(Number);
  const h24 = parts?.[0];
  const minute = parts?.[1] ?? 0;
  const pm = h24 !== undefined && h24 >= 12;
  const h12 = h24 === undefined ? undefined : h24 % 12 === 0 ? 12 : h24 % 12;
  const compose = (h: number, min: number, p: boolean) => `${pad((h % 12) + (p ? 12 : 0))}:${pad(min)}`;
  const minutes = [...new Set([...Array.from({ length: 12 }, (_, i) => i * 5), minute])].sort((p, q) => p - q);
  const pickHour = (v: string) => {
    if (!v) return onChange(undefined);
    const h = Number(v);
    // La primera vez: de 7 a 11 se toma como mañana; 12 y de 1 a 6, como tarde
    onChange(compose(h, minute, h12 === undefined ? h === 12 || h < 7 : pm));
  };
  return (
    <fieldset className="mb-4">
      <legend className={legendClass}>
        <span>Hora</span>
        <span className={value ? 'text-primary' : 'text-muted'}>{value ? formatHHmm(value) : 'Sin hora'}</span>
      </legend>
      <div className="grid grid-cols-[1.3fr_1fr_1fr] gap-1.5">
        <select aria-label="Hora" className={selectClass} value={h12 ?? ''} onChange={(e) => pickHour(e.target.value)}>
          <option value="">Sin hora</option>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <select aria-label="Minutos" className={selectClass} value={minute} disabled={h12 === undefined} onChange={(e) => onChange(compose(h12!, Number(e.target.value), pm))}>
          {minutes.map((n) => (
            <option key={n} value={n}>
              :{pad(n)}
            </option>
          ))}
        </select>
        <select aria-label="a. m. o p. m." className={selectClass} value={pm ? 'pm' : 'am'} disabled={h12 === undefined} onChange={(e) => onChange(compose(h12!, minute, e.target.value === 'pm'))}>
          <option value="am">a. m.</option>
          <option value="pm">p. m.</option>
        </select>
      </div>
    </fieldset>
  );
}
