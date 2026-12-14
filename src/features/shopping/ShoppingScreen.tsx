/** Lista de compras: ingredientes de las recetas y lo que agregues a mano. */
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Copy, MessageCircle, Plus, ShoppingCart, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { addIngredients, clearBought, deleteShopping, listShopping, shoppingText, toggleShopping, whatsappUrl } from '@/db/shopping';
import type { ShoppingItem } from '@/domain/types';
import { Button, EmptyState, IconButton, cx, errorMessage, inputClass, useToast } from '@/components/ui';

export function ShoppingScreen() {
  const toast = useToast();
  const items = useLiveQuery(() => listShopping(), [], undefined);
  const [text, setText] = useState('');
  if (!items) return null;

  const run = async (p: Promise<unknown>) => {
    try {
      await p;
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    }
  };
  const pending = items.filter((i) => !i.done);
  const bought = items.filter((i) => i.done);
  // Agrupar lo pendiente por receta
  const groups = [...new Set(pending.map((i) => i.recipeName ?? ''))].map((name) => ({ name, items: pending.filter((i) => (i.recipeName ?? '') === name) }));

  return (
    <div className="pt-1">
      <h1 className="text-2xl font-extrabold tracking-tight">Lista de compras</h1>
      <p className="text-sm text-muted">Toca lo que ya compraste para tacharlo.</p>

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const t = text.trim();
          if (!t) return;
          void run(addIngredients([{ item: t }]).then((n) => !n && toast('Ya está en la lista', { tone: 'info' })));
          setText('');
        }}
      >
        <input className={inputClass} placeholder="Agregar algo a la lista" aria-label="Agregar a la lista de compras" value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" disabled={!text.trim()} aria-label="Agregar">
          <Plus size={20} />
        </Button>
      </form>

      {pending.length > 0 && (
        <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
          <a
            href={whatsappUrl(shoppingText(items))}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 text-[15px] font-semibold text-white shadow-card transition active:scale-[0.98]"
          >
            <MessageCircle size={19} /> Compartir por WhatsApp
          </a>
          <Button
            variant="secondary"
            aria-label="Copiar la lista"
            onClick={() =>
              void navigator.clipboard
                .writeText(shoppingText(items))
                .then(() => toast('Lista copiada'))
                .catch(() => toast('No pude copiar la lista', { tone: 'error' }))
            }
          >
            <Copy size={18} />
          </Button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={<ShoppingCart size={28} />} title="Tu lista está vacía">
            Abre una receta y toca «Agregar a la lista de compras», o escribe aquí lo que necesites.
          </EmptyState>
        </div>
      ) : (
        <>
          {groups.map((g) => (
            <section key={g.name || '_'} className="mt-5">
              <h2 className="mb-2 px-1 text-sm font-bold uppercase tracking-wider text-muted">{g.name || 'Otros'}</h2>
              <ul className="space-y-1.5">
                {g.items.map((i) => (
                  <Row key={i.id} item={i} onToggle={() => void run(toggleShopping(i.id))} onDelete={() => void run(deleteShopping(i.id))} />
                ))}
              </ul>
            </section>
          ))}
          {pending.length === 0 && <p className="mt-6 text-center font-semibold text-good">¡Compraste todo!</p>}

          {bought.length > 0 && (
            <section className="mt-6">
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted">Comprado ({bought.length})</h2>
                <button type="button" className="text-sm font-semibold text-primary" onClick={() => void run(clearBought().then((n) => toast(`Quité ${n} de la lista`)))}>
                  Limpiar
                </button>
              </div>
              <ul className="space-y-1.5">
                {bought.map((i) => (
                  <Row key={i.id} item={i} onToggle={() => void run(toggleShopping(i.id))} onDelete={() => void run(deleteShopping(i.id))} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Row({ item: i, onToggle, onDelete }: { item: ShoppingItem; onToggle: () => void; onDelete: () => void }) {
  return (
    <li className={cx('flex items-center gap-2 rounded-2xl border border-border bg-surface px-3 py-1.5', i.done && 'opacity-60')}>
      <button type="button" role="checkbox" aria-checked={i.done} onClick={onToggle} className="flex min-h-11 flex-1 items-center gap-3 text-left">
        <span className={cx('flex size-6 shrink-0 items-center justify-center rounded-md border-2', i.done ? 'border-good bg-good text-white' : 'border-border')}>{i.done && <Check size={15} strokeWidth={3} />}</span>
        <span className={cx('flex-1', i.done && 'line-through')}>
          <span className="font-semibold">{i.text}</span>
          {i.quantity && <span className="text-muted"> · {i.quantity}</span>}
        </span>
      </button>
      <IconButton label={`Quitar ${i.text}`} onClick={onDelete} className="size-9 text-muted">
        {i.done ? <Trash2 size={16} /> : <X size={18} />}
      </IconButton>
    </li>
  );
}
