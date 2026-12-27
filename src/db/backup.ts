/**
 * Copia de seguridad en JSON: videos (con recetas y notas), metas, lista de
 * compras, mi rutina, citas médicas y ajustes. La clave de la IA no se incluye.
 */
import { getDb } from './db';
import { getSettings } from './repo';
import { BACKUP_FORMAT, BACKUP_VERSION, backupSchema, firstIssue, goalSchema, legacyBackupSchema, type BackupFile } from './schemas';
import { DEFAULT_SETTINGS, type Appointment, type Goal, type Routine, type Settings } from '@/domain/types';

export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImportError';
  }
}

export async function buildBackup(): Promise<BackupFile> {
  const db = getDb();
  const [videos, goals, shopping, routines, appointments, settings] = await Promise.all([db.videos.toArray(), db.goals.toArray(), db.shopping.toArray(), db.routines.toArray(), db.appointments.toArray(), getSettings()]);
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data: { videos, goals, shopping, routines, appointments, settings } };
}

export async function exportBackupJson(): Promise<string> {
  return JSON.stringify(await buildBackup());
}

/** Lee y valida un archivo de respaldo. Acepta también los de DIGESTA (sólo sus metas). */
export function parseBackup(text: string): BackupFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ImportError('El archivo no es un JSON válido.');
  }
  const legacy = legacyBackupSchema.safeParse(raw);
  if (legacy.success) {
    const goals = (legacy.data.data.goals ?? []).map((g) => goalSchema.safeParse(g)).flatMap((r) => (r.success ? [r.data as Goal] : []));
    return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data: { videos: [], goals, shopping: [] } };
  }
  const r = backupSchema.safeParse(raw);
  if (!r.success) {
    if ((raw as { format?: string })?.format !== BACKUP_FORMAT) throw new ImportError('Este archivo no es una copia de seguridad de Vitalia.');
    throw new ImportError(`La copia tiene datos no válidos: ${firstIssue(r.error)}`);
  }
  return r.data as BackupFile;
}

export interface ImportSummary {
  videos: number;
  goals: number;
  shopping: number;
  appointments: number;
}

export async function importBackup(text: string, mode: 'replace' | 'merge'): Promise<ImportSummary> {
  const b = parseBackup(text);
  const db = getDb();
  await db.transaction('rw', db.tables, async () => {
    if (mode === 'replace') {
      await Promise.all(db.tables.map((t) => t.clear()));
      await db.videos.bulkPut(b.data.videos);
      await db.goals.bulkPut(b.data.goals);
      await db.shopping.bulkPut(b.data.shopping);
      await db.routines.bulkPut((b.data.routines ?? []) as Routine[]);
      await db.appointments.bulkPut((b.data.appointments ?? []) as Appointment[]);
      await db.settings.put({ key: 'settings', value: { ...DEFAULT_SETTINGS, ...(b.data.settings ?? {}) } as Settings });
    } else {
      const mergeNewer = async <T extends { id: string; updatedAt: number }>(table: { get(k: string): Promise<T | undefined>; put(v: T): Promise<unknown> }, rows: T[]) => {
        for (const r of rows) {
          const prev = await table.get(r.id);
          if (!prev || r.updatedAt > prev.updatedAt) await table.put(r);
        }
      };
      await mergeNewer(db.videos, b.data.videos);
      await mergeNewer(db.goals, b.data.goals);
      await mergeNewer(db.shopping, b.data.shopping);
      await mergeNewer(db.routines, (b.data.routines ?? []) as Routine[]);
      await mergeNewer(db.appointments, (b.data.appointments ?? []) as Appointment[]);
    }
  });
  return { videos: b.data.videos.length, goals: b.data.goals.length, shopping: b.data.shopping.length, appointments: b.data.appointments?.length ?? 0 };
}
