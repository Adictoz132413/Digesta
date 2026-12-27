/**
 * Base de datos local (IndexedDB) mediante Dexie.
 *
 * Conserva el nombre «digesta» para no perder las metas guardadas cuando la
 * app era un diario digestivo. La versión 4 borra las tablas del diario.
 */
import Dexie, { type Table } from 'dexie';
import type { Appointment, Goal, Routine, SettingRow, ShoppingItem, Video } from '@/domain/types';

export const DB_NAME = 'digesta';

export class VitaliaDB extends Dexie {
  videos!: Table<Video, string>;
  goals!: Table<Goal, string>;
  shopping!: Table<ShoppingItem, string>;
  settings!: Table<SettingRow, string>;
  routines!: Table<Routine, string>;
  appointments!: Table<Appointment, string>;

  constructor(name: string) {
    super(name);
    // Versiones anteriores (diario digestivo): se declaran para poder actualizar desde ellas.
    this.version(1).stores({
      meals: 'id, at, mealType, *itemKeys',
      stools: 'id, at, bristol',
      symptoms: 'id, startedAt, type',
      dailyLogs: 'day',
      favorites: 'id, name, uses',
      customFoods: 'key, name',
      foodNotes: 'key',
      photos: 'id, createdAt',
      settings: 'key',
    });
    this.version(2).stores({ fasts: 'id, startAt, endAt' });
    this.version(3).stores({ goals: 'id, source, order' });
    // v4: Vitalia. Se borran las tablas del diario y se agregan videos y compras.
    this.version(4).stores({
      meals: null,
      stools: null,
      symptoms: null,
      dailyLogs: null,
      favorites: null,
      customFoods: null,
      foodNotes: null,
      photos: null,
      fasts: null,
      videos: 'id, createdAt, topic, youtubeId',
      shopping: 'id, createdAt, done',
    });
    // v5: mi rutina (horario, meriendas, notas y plan).
    this.version(5).stores({ routines: 'id' });
    // v6: citas médicas.
    this.version(6).stores({ appointments: 'id, date' });
  }
}

/** Tablas de Vitalia, en el orden usado por respaldos y borrado. */
export const TABLE_NAMES = ['videos', 'goals', 'shopping', 'routines', 'appointments', 'settings'] as const;

let current: VitaliaDB | null = null;

/** Base activa (singleton). */
export function getDb(): VitaliaDB {
  if (!current) current = new VitaliaDB(DB_NAME);
  return current;
}

/** Sólo para pruebas: abre una base concreta como activa. */
export function openDbForTests(name: string): VitaliaDB {
  current?.close();
  current = new VitaliaDB(name);
  return current;
}

/** La base de demostración del diario ya no se usa: se borra si existía. */
export function deleteLegacyDemoDb() {
  try {
    localStorage.removeItem('digesta:mode');
  } catch {
    /* sin almacenamiento */
  }
  void Dexie.delete('digesta-demo').catch(() => undefined);
}
