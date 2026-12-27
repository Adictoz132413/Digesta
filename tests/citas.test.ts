import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { openDbForTests } from '@/db/db';
import { addAppointment, appointmentWhen, daysUntil, deleteAppointment, FIRST_APPOINTMENT, groupAppointments, listAppointments, seedAppointmentsOnce, toggleAppointment, updateAppointment, whenWords } from '@/db/appointments';
import { exportBackupJson, importBackup } from '@/db/backup';
import { addGoals } from '@/db/goals';
import { updateSettings, wipeAll } from '@/db/repo';

let n = 0;
beforeEach(() => {
  openDbForTests(`test-citas-${n++}`);
  localStorage.clear();
});

const TODAY = '2026-12-27';

describe('citas guardadas', () => {
  it('se agrega con fecha, hora, médico, lugar y notas', async () => {
    const a = await addAppointment({ specialty: '  Neumólogo ', doctor: ' Dra. Ruiz ', date: '2027-01-08', time: '14:30', place: 'Clínica del Norte', notes: 'Llevar la radiografía' });
    expect(a).toMatchObject({ specialty: 'Neumólogo', doctor: 'Dra. Ruiz', date: '2027-01-08', time: '14:30', place: 'Clínica del Norte', notes: 'Llevar la radiografía', done: false });
    expect(await listAppointments()).toHaveLength(1);
  });

  it('sin fecha queda por agendar y no guarda la hora', async () => {
    const a = await addAppointment({ specialty: 'Neumólogo', time: '09:00', doctor: '  ' });
    expect(a.date).toBeUndefined();
    expect(a.time).toBeUndefined();
    expect(a.doctor).toBeUndefined();
  });

  it('no acepta citas sin nombre ni fechas u horas que no existen', async () => {
    await expect(addAppointment({ specialty: '   ' })).rejects.toThrow('Escribe con quién');
    await expect(addAppointment({ specialty: 'Odontólogo', date: '2027-02-31' })).rejects.toThrow('Esa fecha no existe');
    await expect(addAppointment({ specialty: 'Odontólogo', date: '8 de enero' })).rejects.toThrow();
    await expect(addAppointment({ specialty: 'Odontólogo', date: '2027-01-08', time: '25:00' })).rejects.toThrow();
    expect(await listAppointments()).toHaveLength(0);
  });

  it('se le pone la fecha después, y al quitarla se va también la hora', async () => {
    const a = await addAppointment({ specialty: 'Neumólogo' });
    const dated = await updateAppointment(a.id, { date: '2027-01-08', time: '08:15', place: 'Consultorio 302' });
    expect(dated).toMatchObject({ specialty: 'Neumólogo', date: '2027-01-08', time: '08:15', place: 'Consultorio 302' });
    const back = await updateAppointment(a.id, { date: undefined });
    expect(back.date).toBeUndefined();
    expect(back.time).toBeUndefined();
    expect(back.place).toBe('Consultorio 302');
  });

  it('se marca como asistida, se desmarca y se borra', async () => {
    const a = await addAppointment({ specialty: 'Neumólogo', date: '2027-01-08' });
    const done = await toggleAppointment(a);
    expect(done.done).toBe(true);
    expect(done.doneAt).toBeGreaterThan(0);
    const undone = await toggleAppointment(done);
    expect(undone.done).toBe(false);
    expect(undone.doneAt).toBeUndefined();
    await deleteAppointment(a.id);
    expect(await listAppointments()).toHaveLength(0);
    await expect(updateAppointment(a.id, { done: true })).rejects.toThrow('ya no existe');
  });
});

describe('cuáles vienen, cuáles faltan y cuáles pasaron', () => {
  it('ordena las próximas por fecha y hora, y separa las demás', async () => {
    const later = await addAppointment({ specialty: 'Odontólogo', date: '2027-02-01', time: '10:00' });
    const todayNoTime = await addAppointment({ specialty: 'Exámenes', date: TODAY });
    const todayEarly = await addAppointment({ specialty: 'Neumólogo', date: TODAY, time: '07:30' });
    const pending = await addAppointment({ specialty: 'Cardiólogo' });
    const missed = await addAppointment({ specialty: 'Optómetra', date: '2026-12-01' });
    const went = await toggleAppointment(await addAppointment({ specialty: 'Médico general', date: '2026-12-20' }));
    const wentEarly = await toggleAppointment(await addAppointment({ specialty: 'Vacuna', date: '2027-03-01' }));

    const g = groupAppointments(await listAppointments(), TODAY);
    expect(g.upcoming.map((a) => a.id)).toEqual([todayEarly.id, todayNoTime.id, later.id]);
    expect(g.unscheduled.map((a) => a.id)).toEqual([pending.id]);
    // La más reciente primero; una asistida deja de estar entre las próximas
    expect(g.past.map((a) => a.id)).toEqual([wentEarly.id, went.id, missed.id]);
  });

  it('dice cuánto falta', () => {
    expect(whenWords(TODAY, TODAY)).toBe('Hoy');
    expect(whenWords('2026-12-28', TODAY)).toBe('Mañana');
    expect(whenWords('2027-01-08', TODAY)).toBe('En 12 días');
    expect(whenWords('2026-12-26', TODAY)).toBe('Ayer');
    expect(whenWords('2026-12-01', TODAY)).toBe('Hace 26 días');
    expect(daysUntil('2027-12-27', TODAY)).toBe(365);
  });

  it('dice el día y la hora, con la fecha completa si es de otro año', () => {
    const plain = (s: string) => s.replace(/\s/g, ' ');
    expect(plain(appointmentWhen({ date: '2026-12-30', time: '14:30' }, TODAY))).toBe('Miércoles · 2:30 p. m.');
    expect(appointmentWhen({ date: '2026-12-30' }, TODAY)).toBe('Miércoles');
    expect(plain(appointmentWhen({ date: '2027-02-15', time: '08:05' }, TODAY))).toBe('Lunes, 15 de febrero de 2027 · 8:05 a. m.');
    expect(appointmentWhen({}, TODAY)).toBe('Aún sin fecha');
  });
});

describe('la primera cita', () => {
  it('se agrega una sola vez, por agendar, en un teléfono que ya usaba Vitalia', async () => {
    await updateSettings({ welcomed: true });
    await seedAppointmentsOnce();
    await seedAppointmentsOnce();
    const list = await listAppointments();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ specialty: FIRST_APPOINTMENT, done: false });
    expect(list[0].date).toBeUndefined();
    expect(groupAppointments(list, TODAY).unscheduled).toHaveLength(1);
  });

  it('si se borra, no vuelve sola', async () => {
    await addGoals([{ source: 'Mis metas', text: 'Caminar' }]);
    await seedAppointmentsOnce();
    const [a] = await listAppointments();
    await deleteAppointment(a.id);
    await seedAppointmentsOnce();
    expect(await listAppointments()).toHaveLength(0);
  });

  it('en un teléfono nuevo el apartado empieza vacío, aunque se use después', async () => {
    await seedAppointmentsOnce();
    await updateSettings({ welcomed: true });
    await seedAppointmentsOnce();
    expect(await listAppointments()).toHaveLength(0);
  });

  it('no se agrega si ya hay citas', async () => {
    await updateSettings({ welcomed: true });
    await addAppointment({ specialty: 'Odontólogo' });
    await seedAppointmentsOnce();
    expect((await listAppointments()).map((a) => a.specialty)).toEqual(['Odontólogo']);
  });
});

describe('copia de seguridad y actualización', () => {
  it('las citas van en la copia y se restauran', async () => {
    await addAppointment({ specialty: 'Neumólogo', date: '2027-01-08', time: '14:30' });
    const json = await exportBackupJson();
    await wipeAll();
    expect(await listAppointments()).toHaveLength(0);
    const summary = await importBackup(json, 'replace');
    expect(summary.appointments).toBe(1);
    expect((await listAppointments())[0]).toMatchObject({ specialty: 'Neumólogo', date: '2027-01-08', time: '14:30' });
  });

  it('al combinar gana la versión más reciente de cada cita', async () => {
    const a = await addAppointment({ specialty: 'Neumólogo' });
    const old = await exportBackupJson();
    await new Promise((r) => setTimeout(r, 2));
    await updateAppointment(a.id, { date: '2027-01-08' });
    const fresh = await exportBackupJson();
    await importBackup(old, 'merge');
    expect((await listAppointments())[0].date).toBe('2027-01-08');
    await updateAppointment(a.id, { date: undefined });
    await importBackup(fresh, 'merge');
    expect((await listAppointments())[0].date).toBeUndefined();
  });

  it('las copias de antes (sin citas) se siguen importando', async () => {
    await addAppointment({ specialty: 'Neumólogo' });
    const old = JSON.parse(await exportBackupJson());
    delete old.data.appointments;
    const summary = await importBackup(JSON.stringify(old), 'merge');
    expect(summary.appointments).toBe(0);
    expect(await listAppointments()).toHaveLength(1);
    await importBackup(JSON.stringify(old), 'replace');
    expect(await listAppointments()).toHaveLength(0);
  });

  it('una copia con una cita mal armada no se importa', async () => {
    const bad = JSON.parse(await exportBackupJson());
    bad.data.appointments = [{ id: 'x', specialty: 'Neumólogo', time: '10:00', done: false, createdAt: 1, updatedAt: 1 }];
    await expect(importBackup(JSON.stringify(bad), 'merge')).rejects.toThrow('primero pon la fecha');
  });

  it('al actualizar desde la versión anterior no se pierde lo guardado', async () => {
    const name = `test-citas-v5-${n}`;
    // La base como la dejó la versión 5 (antes de las citas)
    const v5 = new Dexie(name);
    v5.version(5).stores({ videos: 'id, createdAt, topic, youtubeId', goals: 'id, source, order', shopping: 'id, createdAt, done', settings: 'key', routines: 'id' });
    await v5.table('goals').put({ id: 'g1', source: 'Mis metas', text: 'Caminar', done: false, order: 1, createdAt: 1, updatedAt: 1 });
    v5.close();

    const db = openDbForTests(name);
    expect(await db.goals.count()).toBe(1);
    await seedAppointmentsOnce();
    expect((await listAppointments()).map((a) => a.specialty)).toEqual([FIRST_APPOINTMENT]);
  });
});
