/** Recetas guardadas (las que salieron de los videos o se escribieron a mano). */
import { useLiveQuery } from 'dexie-react-hooks';
import { ChefHat, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { listVideos } from '@/db/videos';
import { usePro } from '@/lib/edition';
import { navigate } from '@/lib/router';
import { Button, EmptyState, SectionTitle, cx, inputClass } from '@/components/ui';
import { VideoCard, VideoThumb } from '@/features/videos/common';

const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

export function RecipesScreen() {
  const videos = useLiveQuery(() => listVideos(), [], undefined);
  const [q, setQ] = useState('');
  const pro = usePro();
  if (!videos) return null;
  const withRecipe = videos.filter((v) => v.recipe);
  const without = pro ? [] : videos.filter((v) => !v.recipe && v.topic === 'Recetas');
  const term = norm(q.trim());
  const shown = withRecipe.filter((v) => !term || norm([v.recipe!.name, v.title, ...v.recipe!.ingredients.map((i) => i.item)].join(' ')).includes(term));

  return (
    <div className="pt-1">
      <h1 className="text-2xl font-extrabold tracking-tight">Recetas</h1>
      <p className="text-sm text-muted">Las recetas de tus videos, con ingredientes y pasos.</p>

      {withRecipe.length > 0 && (
        <div className="relative mt-4">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className={cx(inputClass, 'pl-10')} placeholder="Buscar receta o ingrediente…" aria-label="Buscar recetas" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}

      {withRecipe.length === 0 && without.length > 0 ? null : withRecipe.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<ChefHat size={28} />}
            title="Aún no tienes recetas"
            action={
              <Button onClick={() => navigate('/agregar')}>
                <Plus size={18} /> Agregar un video de cocina
              </Button>
            }
          >
            Agrega un video de cocina y Vitalia saca la receta: ingredientes, cantidades y pasos.
          </EmptyState>
        </div>
      ) : shown.length === 0 ? (
        <p className="mt-8 text-center text-muted">No hay recetas que coincidan.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3">
          {shown.map((v) => (
            <li key={v.id}>
              <a href={`#/recetas/${v.id}`} className="block rounded-2xl border border-border bg-surface p-2 shadow-card transition active:scale-[0.98]">
                <VideoThumb video={v} />
                <span className="mt-2 line-clamp-2 block px-1 font-semibold leading-snug">{v.recipe!.name}</span>
                <span className="block px-1 pb-1 text-xs text-muted">
                  {v.recipe!.ingredients.length} ingredientes{v.recipe!.time ? ` · ${v.recipe!.time}` : ''}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {without.length > 0 && !term && (
        <>
          <SectionTitle>Videos sin receta todavía</SectionTitle>
          <ul className="space-y-2.5">
            {without.map((v) => (
              <li key={v.id}>
                <VideoCard video={v} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
