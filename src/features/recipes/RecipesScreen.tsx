/**
 * Recetas guardadas (las que salieron de los videos o se escribieron a mano),
 * separadas por etapa: volumen (subir masa muscular) o definición (bajar grasa),
 * y por comida del día: desayuno, almuerzo, merienda o cena.
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { ChefHat, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { MEAL_ICON, MEAL_LABEL, STAGE_ICON, STAGE_LABEL, inStage, listVideos } from '@/db/videos';
import { RECIPE_MEALS, type Recipe, type RecipeMeal } from '@/domain/types';
import { usePro } from '@/lib/edition';
import { navigate } from '@/lib/router';
import { Button, Chip, EmptyState, SectionTitle, cx, inputClass } from '@/components/ui';
import { VideoCard, VideoThumb } from '@/features/videos/common';

const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Qué recetas se ven: todas, las de una etapa o las que aún no tienen etapa. */
type StageFilter = 'todas' | 'volumen' | 'definicion' | 'sin';
const FILTER_KEY = 'vitalia:recetas-etapa';

const matches = (r: Recipe, f: StageFilter) => f === 'todas' || (f === 'sin' ? !r.stage : inStage(r, f));

/** La etapa elegida se recuerda: quien está en volumen abre Recetas y ve las de volumen. */
function readFilter(): StageFilter {
  try {
    const f = localStorage.getItem(FILTER_KEY);
    return f === 'volumen' || f === 'definicion' ? f : 'todas';
  } catch {
    return 'todas';
  }
}

export function RecipesScreen() {
  const videos = useLiveQuery(() => listVideos(), [], undefined);
  const [q, setQ] = useState('');
  const [stage, setStage] = useState<StageFilter>(readFilter);
  const [meal, setMeal] = useState<RecipeMeal>();
  const pro = usePro();
  if (!videos) return null;
  const withRecipe = videos.filter((v) => v.recipe);
  const without = pro ? [] : videos.filter((v) => !v.recipe && v.topic === 'Recetas');
  const term = norm(q.trim());
  const count = (f: StageFilter) => withRecipe.filter((v) => matches(v.recipe!, f)).length;
  // Sin recetas por clasificar, ese filtro desaparece: se vuelve a «Todas»
  const active: StageFilter = stage === 'sin' && count('sin') === 0 ? 'todas' : stage;
  const pick = (f: StageFilter) => {
    setStage(f);
    try {
      localStorage.setItem(FILTER_KEY, f);
    } catch {
      /* sin almacenamiento: sólo no se recuerda */
    }
  };
  const inActive = withRecipe.filter((v) => matches(v.recipe!, active));
  const mealCount = (m: RecipeMeal) => inActive.filter((v) => v.recipe!.meals?.includes(m)).length;
  // Una comida sin recetas en esta etapa no filtra: su botón no está a la vista
  const activeMeal = meal && mealCount(meal) > 0 ? meal : undefined;
  const shown = inActive.filter(
    (v) => (!activeMeal || v.recipe!.meals?.includes(activeMeal)) && (!term || norm([v.recipe!.name, v.title, ...v.recipe!.ingredients.map((i) => i.item)].join(' ')).includes(term)),
  );

  return (
    <div className="pt-1">
      <h1 className="text-2xl font-extrabold tracking-tight">Recetas</h1>
      <p className="text-sm text-muted">Las recetas de tus videos, separadas por etapa: volumen o definición.</p>

      {withRecipe.length > 0 && (
        <div className="relative mt-4">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className={cx(inputClass, 'pl-10')} placeholder="Buscar receta o ingrediente…" aria-label="Buscar recetas" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}

      {withRecipe.length > 0 && (
        <div role="group" aria-label="Etapa" className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip size="sm" selected={active === 'todas'} onClick={() => pick('todas')}>
            Todas · {withRecipe.length}
          </Chip>
          <Chip size="sm" selected={active === 'volumen'} onClick={() => pick('volumen')}>
            {STAGE_ICON.volumen} Volumen · {count('volumen')}
          </Chip>
          <Chip size="sm" selected={active === 'definicion'} onClick={() => pick('definicion')}>
            {STAGE_ICON.definicion} Definición · {count('definicion')}
          </Chip>
          {count('sin') > 0 && (
            <Chip size="sm" selected={active === 'sin'} onClick={() => pick('sin')}>
              Sin etapa · {count('sin')}
            </Chip>
          )}
        </div>
      )}

      {RECIPE_MEALS.some((m) => mealCount(m) > 0) && (
        <div role="group" aria-label="Comida del día" className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
          {RECIPE_MEALS.filter((m) => mealCount(m) > 0).map((m) => (
            <Chip key={m} size="sm" selected={activeMeal === m} onClick={() => setMeal(activeMeal === m ? undefined : m)}>
              {MEAL_ICON[m]} {MEAL_LABEL[m]} · {mealCount(m)}
            </Chip>
          ))}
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
        term || activeMeal || active === 'todas' || active === 'sin' ? (
          <p className="mt-8 text-center text-muted">No hay recetas que coincidan.</p>
        ) : (
          <div className="mt-6">
            <EmptyState icon={<ChefHat size={28} />} title={`Aún no tienes recetas de ${active === 'volumen' ? 'volumen' : 'definición'}`}>
              Abre una receta y marca su etapa. Las de videos nuevos se marcan solas cuando el video lo dice.
            </EmptyState>
          </div>
        )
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
                {v.recipe!.stage && (
                  <span className="block px-1 pb-1 text-xs font-semibold text-primary">
                    {STAGE_ICON[v.recipe!.stage]} {STAGE_LABEL[v.recipe!.stage]}
                  </span>
                )}
                {v.recipe!.meals && <span className="block px-1 pb-1 text-xs text-muted">{v.recipe!.meals.map((m) => MEAL_LABEL[m]).join(' · ')}</span>}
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
