/** Tarjeta de Inicio: la próxima cita médica, o las que faltan por agendar. */
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, Stethoscope } from 'lucide-react';
import { appointmentWhen, groupAppointments, listAppointments, whenWords } from '@/db/appointments';
import { todayKey } from '@/domain/dates';
import { cx } from '@/components/ui';

export function AppointmentsCard() {
  const list = useLiveQuery(() => listAppointments(), [], []);
  const today = todayKey();
  const { upcoming, unscheduled } = groupAppointments(list, today);
  const next = upcoming[0];
  const shown = next ?? unscheduled[0];
  if (!shown) return null;
  const more = upcoming.length + unscheduled.length - 1;
  const soon = !!next?.date && next.date <= today;
  return (
    <a href="#/citas" className="mt-4 flex items-center gap-3 rounded-3xl border border-border bg-surface p-4 shadow-card">
      <span className={cx('flex size-11 shrink-0 items-center justify-center rounded-2xl', soon ? 'bg-good text-white' : 'bg-primary-soft text-primary')}>
        <Stethoscope size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[13px] font-semibold text-muted">{next ? `Próxima cita · ${whenWords(next.date!, today).toLowerCase()}` : 'Cita por agendar'}</span>
        <span className="block truncate font-bold">{shown.specialty}</span>
        <span className="block truncate text-sm text-muted">
          {next ? appointmentWhen(next, today) : 'Aún sin fecha'}
          {more > 0 && ` · y ${more} más`}
        </span>
      </span>
      <ChevronRight size={20} className="shrink-0 text-muted" />
    </a>
  );
}
