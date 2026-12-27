/**
 * Citas médicas: con quién o para qué, cuándo y dónde. Las que aún no tienen
 * fecha quedan «por agendar». Todo se guarda en el teléfono y entra en las
 * copias de seguridad.
 */
import { getDb } from './db';
import { clean, getSettings, newId, validate, ValidationError } from './repo';
import { appointmentSchema } from './schemas';
import { DAY, dayKey, dayStart, formatHHmm, formatLongDate, todayKey, weekdayLong } from '@/domain/dates';
import type { Appointment } from '@/domain/types';

export interface AppointmentInput {
  specialty: string;
  doctor?: string;
  /** YYYY-MM-DD. Vacía: por agendar. */
  date?: string;
  /** "14:30". Sin fecha no se guarda. */
  time?: string;
  place?: string;
  notes?: string;
}

export async function listAppointments(): Promise<Appointment[]> {
  return getDb().appointments.toArray();
}

export async function addAppointment(input: AppointmentInput): Promise<Appointment> {
  const now = Date.now();
  const date = clean(input.date);
  const a = validate(appointmentSchema, {
    id: newId(),
    specialty: input.specialty,
    doctor: clean(input.doctor),
    date,
    time: date ? clean(input.time) : undefined,
    place: clean(input.place),
    notes: clean(input.notes),
    done: false,
    createdAt: now,
    updatedAt: now,
  }) as Appointment;
  await getDb().appointments.put(a);
  return a;
}

export async function updateAppointment(id: string, patch: Partial<AppointmentInput> & { done?: boolean }): Promise<Appointment> {
  const db = getDb();
  return db.transaction('rw', db.appointments, async () => {
    const prev = await db.appointments.get(id);
    if (!prev) throw new ValidationError('Esa cita ya no existe');
    const now = Date.now();
    const next: Appointment = {
      ...prev,
      ...(patch.specialty !== undefined && { specialty: patch.specialty }),
      ...('doctor' in patch && { doctor: clean(patch.doctor) }),
      ...('date' in patch && { date: clean(patch.date) }),
      ...('time' in patch && { time: clean(patch.time) }),
      ...('place' in patch && { place: clean(patch.place) }),
      ...('notes' in patch && { notes: clean(patch.notes) }),
      updatedAt: now,
    };
    if (!next.date) next.time = undefined;
    if (patch.done !== undefined && patch.done !== prev.done) {
      next.done = patch.done;
      next.doneAt = patch.done ? now : undefined;
    }
    const v = validate(appointmentSchema, next) as Appointment;
    await db.appointments.put(v);
    return v;
  });
}

/** Marca que la persona ya fue (o lo desmarca). */
export const toggleAppointment = (a: Appointment) => updateAppointment(a.id, { done: !a.done });

export async function deleteAppointment(id: string) {
  await getDb().appointments.delete(id);
}

// ───────── Cuáles vienen, cuáles faltan por agendar y cuáles ya pasaron ─────────

export interface AppointmentGroups {
  /** Con fecha de hoy en adelante, la más cercana primero. */
  upcoming: Appointment[];
  /** Sin fecha todavía. */
  unscheduled: Appointment[];
  /** Ya fue o ya pasó la fecha, la más reciente primero. */
  past: Appointment[];
}

export function groupAppointments(list: Appointment[], today = todayKey()): AppointmentGroups {
  // Sin hora va después de las que sí tienen, el mismo día
  const byWhen = (a: Appointment, b: Appointment) => (a.date ?? '').localeCompare(b.date ?? '') || (a.time ?? '99').localeCompare(b.time ?? '99') || a.createdAt - b.createdAt;
  const pastDay = (a: Appointment) => a.date ?? dayKey(a.doneAt ?? a.updatedAt);
  return {
    upcoming: list.filter((a) => !a.done && !!a.date && a.date >= today).sort(byWhen),
    unscheduled: list.filter((a) => !a.done && !a.date).sort((a, b) => a.createdAt - b.createdAt),
    past: list.filter((a) => a.done || (!!a.date && a.date < today)).sort((a, b) => pastDay(b).localeCompare(pastDay(a)) || (b.time ?? '').localeCompare(a.time ?? '') || b.createdAt - a.createdAt),
  };
}

/** Días que faltan para una fecha (negativo si ya pasó). */
export function daysUntil(date: string, today = todayKey()): number {
  return Math.round((dayStart(date) - dayStart(today)) / DAY);
}

/** "Hoy", "Mañana", "En 12 días", "Ayer", "Hace 3 días". */
export function whenWords(date: string, today = todayKey()): string {
  const n = daysUntil(date, today);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n === -1) return 'Ayer';
  return n > 0 ? `En ${n} días` : `Hace ${-n} días`;
}

/** "Viernes · 2:30 p. m."; con la fecha completa si es de otro año, y "Aún sin fecha" si no la tiene. */
export function appointmentWhen(a: Pick<Appointment, 'date' | 'time'>, today = todayKey()): string {
  if (!a.date) return 'Aún sin fecha';
  const day = a.date.slice(0, 4) === today.slice(0, 4) ? weekdayLong(a.date) : formatLongDate(a.date, true);
  const text = a.time ? `${day} · ${formatHHmm(a.time)}` : day;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ───────── Primera cita ─────────

/** Primera cita pedida al crear el apartado. Queda por agendar: la fecha se pone en la app. */
export const FIRST_APPOINTMENT = 'Neumólogo';
const SEEDED_KEY = 'vitalia:citas-iniciadas';

/**
 * Agrega la primera cita una sola vez, y sólo en un teléfono que ya usaba
 * Vitalia (en uno nuevo el apartado empieza vacío). Si después se borra, no
 * vuelve sola.
 */
export async function seedAppointmentsOnce() {
  try {
    if (localStorage.getItem(SEEDED_KEY)) return;
    localStorage.setItem(SEEDED_KEY, '1');
  } catch {
    return;
  }
  const db = getDb();
  if ((await db.appointments.count()) > 0) return;
  const used = (await getSettings()).welcomed || (await db.videos.count()) > 0 || (await db.goals.count()) > 0 || (await db.routines.count()) > 0 || (await db.shopping.count()) > 0;
  if (!used) return;
  await addAppointment({ specialty: FIRST_APPOINTMENT });
}
