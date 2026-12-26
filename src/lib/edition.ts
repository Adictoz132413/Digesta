/**
 * Versión de la app: «recetas» (la normal: sólo videos de cocina) o «pro»
 * (además: resúmenes de videos de salud, metas y biblioteca por temas).
 *
 * Quien ya usaba Vitalia antes de separar las versiones se queda en Pro sin
 * hacer nada. En un teléfono nuevo se activa con un código en Ajustes.
 * Cambiar de versión nunca borra datos: sólo muestra u oculta secciones.
 *
 * Es un interruptor, no una protección: la app no tiene servidor. Si algún día
 * Pro se vende, el código debe comprobarse fuera del teléfono.
 */
import { useSyncExternalStore } from 'react';
import { getDb } from '@/db/db';

export type Edition = 'recetas' | 'pro';

/**
 * false: por ahora todos ven todo (la persona ensaya la app para ella).
 * Cambiar a true para volver a separar la version de recetas y la Pro.
 */
export const EDITIONS_ON = false;
let editionsOn = EDITIONS_ON;
/** Solo para pruebas. */
export function setEditionsOnForTests(v: boolean) {
  editionsOn = v;
}

const KEY = 'vitalia:version';
const CHANGED = 'vitalia:version-cambio';
/** SHA-256 del código de activación (sin guiones ni espacios, en mayúsculas). */
const PRO_CODE_HASH = '91d2393730a566891c79fb838e79b0124873c2004d25167988e93740c1df2a8b';

const stored = (): Edition | undefined => {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'pro' || v === 'recetas' ? v : undefined;
  } catch {
    return undefined;
  }
};

export const getEdition = (): Edition => (editionsOn ? (stored() ?? 'recetas') : 'pro');
export const isPro = () => getEdition() === 'pro';

export function setEdition(e: Edition) {
  try {
    localStorage.setItem(KEY, e);
  } catch {
    /* sin almacenamiento */
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Al abrir por primera vez esta versión: Pro si el teléfono ya tenía Vitalia (o DIGESTA). */
export async function initEdition(): Promise<Edition> {
  if (!editionsOn) return 'pro';
  const now = stored();
  if (now) return now;
  let used = false;
  try {
    used = localStorage.getItem('digesta:metas-iniciadas') !== null;
  } catch {
    /* sin almacenamiento */
  }
  if (!used) {
    const db = getDb();
    used = (await db.goals.count()) > 0 || (await db.videos.count()) > 0;
  }
  const e: Edition = used ? 'pro' : 'recetas';
  setEdition(e);
  return e;
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Activa Pro si el código es correcto. */
export async function activatePro(code: string, hash = PRO_CODE_HASH): Promise<boolean> {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!c || (await sha256(c)) !== hash) return false;
  setEdition('pro');
  return true;
}

function subscribe(cb: () => void) {
  window.addEventListener(CHANGED, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(CHANGED, cb);
    window.removeEventListener('storage', cb);
  };
}

export function usePro(): boolean {
  return useSyncExternalStore(subscribe, isPro);
}
