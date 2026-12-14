/**
 * Lista de compras: lo que hace falta para las recetas (o lo que agregues a mano).
 */
import { getDb } from './db';
import { clean, newId, validate, ValidationError } from './repo';
import { shoppingSchema } from './schemas';
import type { Ingredient, ShoppingItem } from '@/domain/types';

export async function listShopping(): Promise<ShoppingItem[]> {
  const all = await getDb().shopping.toArray();
  return all.sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt - b.createdAt);
}

const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Agrega ingredientes; no repite los que ya están pendientes en la lista. Devuelve cuántos agregó. */
export async function addIngredients(items: Ingredient[], from?: { recipeName?: string; videoId?: string }): Promise<number> {
  const db = getDb();
  const pending = new Set((await db.shopping.toArray()).filter((s) => !s.done).map((s) => norm(s.text)));
  const now = Date.now();
  const out: ShoppingItem[] = [];
  items.forEach((i, n) => {
    const text = i.item.trim();
    if (!text || pending.has(norm(text))) return;
    pending.add(norm(text));
    out.push(
      validate(shoppingSchema, {
        id: newId(),
        text,
        quantity: clean(i.quantity),
        recipeName: clean(from?.recipeName),
        videoId: from?.videoId,
        done: false,
        createdAt: now + n,
        updatedAt: now + n,
      }) as ShoppingItem,
    );
  });
  await db.shopping.bulkPut(out);
  return out.length;
}

export async function toggleShopping(id: string) {
  const db = getDb();
  const s = await db.shopping.get(id);
  if (!s) throw new ValidationError('Ya no está en la lista');
  await db.shopping.put({ ...s, done: !s.done, updatedAt: Date.now() });
}

export async function deleteShopping(id: string) {
  await getDb().shopping.delete(id);
}

export async function clearBought() {
  const db = getDb();
  const done = (await db.shopping.toArray()).filter((s) => s.done).map((s) => s.id);
  await db.shopping.bulkDelete(done);
  return done.length;
}

/** Texto de la lista para compartir (WhatsApp): lo pendiente, agrupado por receta. */
export function shoppingText(items: ShoppingItem[]): string {
  const pending = items.filter((i) => !i.done);
  const groups = [...new Set(pending.map((i) => i.recipeName ?? ''))].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : 0));
  const lines = ['🛒 *Lista de compras*'];
  for (const g of groups) {
    lines.push('', `*${g || 'Otros'}*`);
    for (const i of pending.filter((x) => (x.recipeName ?? '') === g)) lines.push(`• ${i.text}${i.quantity ? ` — ${i.quantity}` : ''}`);
  }
  return lines.join('\n');
}

export const whatsappUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
