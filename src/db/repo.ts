/**
 * Utilidades comunes de la base: ids, validación, ajustes y borrado total.
 */
import { getDb } from './db';
import { firstIssue, settingsSchema } from './schemas';
import { DEFAULT_SETTINGS, type Settings } from '@/domain/types';
import type { z } from 'zod';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function validate<T>(schema: z.ZodType<T>, value: unknown): T {
  const r = schema.safeParse(value);
  if (!r.success) throw new ValidationError(firstIssue(r.error));
  return r.data;
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Texto limpio u `undefined` si queda vacío. */
export const clean = (v?: string) => (v && v.trim() ? v.trim() : undefined);

export async function getSettings(): Promise<Settings> {
  const row = await getDb().settings.get('settings');
  const v = { ...DEFAULT_SETTINGS, ...(row?.value ?? {}) };
  return { theme: v.theme, welcomed: v.welcomed };
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const db = getDb();
  return db.transaction('rw', db.settings, async () => {
    const prev = await getSettings();
    const next = validate(settingsSchema, { ...prev, ...patch }) as Settings;
    await db.settings.put({ key: 'settings', value: next });
    return next;
  });
}

/** Borra todo lo guardado en el teléfono. */
export async function wipeAll() {
  const db = getDb();
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });
}
