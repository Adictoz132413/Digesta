/**
 * Una receta: ingredientes (para marcar), pasos, consejos, modo cocina
 * (pantalla siempre encendida) y envío de ingredientes a la lista de compras.
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Check, ChefHat, Clock, Pencil, Play, ShoppingCart, Trash2, Users, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getDb } from '@/db/db';
import { addIngredients } from '@/db/shopping';
import { MEAL_ICON, MEAL_LABEL, STAGE_ICON, clock, coverOf, deleteVideo, playerFor, setRecipeStage, toggleRecipeMeal, updateVideo } from '@/db/videos';
import { PlayerFrame } from '@/features/videos/VideoPlayer';
import { RECIPE_MEALS, type Recipe, type RecipeMeal, type RecipeStage } from '@/domain/types';
import { usePro } from '@/lib/edition';
import { navigate, useRoute } from '@/lib/router';
import { Button, Card, Chip, EmptyState, Field, IconButton, SectionTitle, Sheet, Switch, TextArea, cx, errorMessage, inputClass, useConfirm, useToast } from '@/components/ui';

export function RecipeDetailScreen({ videoId }: { videoId: string }) {
  const toast = useToast();
  const confirm = useConfirm();
  const route = useRoute();
  const pro = usePro();
  const [watching, setWatching] = useState(false);
  const video = useLiveQuery(() => getDb().videos.get(videoId), [videoId], null);
  const [have, setHave] = useState<Set<number>>(new Set());
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());
  const [editing, setEditing] = useState(route.query.get('editar') === '1');
  const cooking = useWakeLock();

  if (video === null) return null;
  if (!video) return <EmptyState title="Esta receta ya no existe" action={<Button onClick={() => navigate('/recetas')}>Ir a recetas</Button>} />;
  const r = video.recipe;
  const cover = coverOf(video);
  const canPlay = !!playerFor(video);
  const watch = () => (canPlay ? setWatching(true) : window.open(video.url, '_blank', 'noopener'));
  const toggle = (set: Set<number>, i: number) => {
    const n = new Set(set);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    return n;
  };

  const toShopping = async () => {
    if (!r) return;
    try {
      const missing = r.ingredients.filter((_, i) => !have.has(i));
      const n = await addIngredients(missing, { recipeName: r.name, videoId: video.id });
      toast(n ? `Agregué ${n} ${n === 1 ? 'ingrediente' : 'ingredientes'} a la lista de compras` : 'Esos ingredientes ya estaban en la lista', {
        action: { label: 'Ver lista', onClick: () => navigate('/compras') },
      });
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    }
  };

  /** Marca la etapa; tocar la que ya está marcada la quita. */
  const pickStage = async (s: RecipeStage) => {
    try {
      await setRecipeStage(video.id, r?.stage === s ? undefined : s);
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    }
  };

  /** Marca o desmarca una comida del día (la receta puede servir para varias). */
  const pickMeal = async (m: RecipeMeal) => {
    try {
      await toggleRecipeMeal(video.id, m);
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    }
  };

  /** Video de cocina: se borra entero. Video de otro tema: sólo se le quita la receta. */
  const removeRecipe = async () => {
    if (!r) return;
    const whole = video.topic === 'Recetas';
    const ok = await confirm({
      title: '¿Borrar esta receta?',
      message: whole ? `Se borra «${r.name}» y su video de este teléfono. No se puede deshacer.` : `Se quita la receta «${r.name}»; el video y su resumen se quedan.`,
      confirmLabel: 'Borrar receta',
      danger: true,
    });
    if (!ok) return;
    try {
      if (whole) await deleteVideo(video.id, true);
      else await updateVideo(video.id, { recipe: null });
      toast('Receta borrada');
      navigate('/recetas', { replace: true });
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    }
  };

  return (
    <div className="pt-1">
      <div className="flex items-center justify-between">
        <IconButton label="Volver" onClick={() => navigate(pro ? `/videos/${video.id}` : '/recetas')} className="-ml-2">
          <ArrowLeft size={22} />
        </IconButton>
        {r && (
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
            <Pencil size={16} /> Editar
          </Button>
        )}
      </div>

      {!r ? (
        <div className="mt-2">
          <EmptyState icon={<ChefHat size={28} />} title="Este video aún no tiene receta" action={<Button onClick={() => setEditing(true)}>Escribirla a mano</Button>}>
            También puedes analizar el video con la IA para sacarla sola.
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight">{r.name}</h1>
          <a href={`#/videos/${video.id}`} className="mt-1 block text-sm font-semibold text-primary">
            Del video: {video.title}
          </a>
          {(r.servings || r.time) && (
            <div className="mt-2 flex flex-wrap gap-3 text-sm text-muted">
              {r.servings && (
                <span className="inline-flex items-center gap-1">
                  <Users size={15} /> {r.servings}
                </span>
              )}
              {r.time && (
                <span className="inline-flex items-center gap-1">
                  <Clock size={15} /> {r.time}
                </span>
              )}
            </div>
          )}
              {!watching && (
                <Button size="sm" variant="soft" className="mt-3" onClick={watch}>
                  <Play size={16} fill="currentColor" /> Ver el video
                </Button>
              )}
              {!watching && canPlay && r.videoStart ? <p className="mt-1 text-xs text-muted">En el video, esta receta empieza en el minuto {clock(r.videoStart)}.</p> : null}
            </div>
            {!cover && !watching && (
              <div aria-hidden="true" className="flex aspect-square w-28 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-soft to-surface-3 text-5xl sm:w-36">
                {dishFor(r.name)}
              </div>
            )}
            {cover && !watching && (
              <button type="button" onClick={watch} aria-label={`Ver el video de ${r.name}`} className="relative w-32 shrink-0 overflow-hidden rounded-2xl shadow-card sm:w-44">
                <img src={cover} alt={`Así se ve: ${r.name}`} className={cx('w-full object-cover', video.youtubeId ? 'aspect-square' : 'aspect-[3/4]')} />
                <span className="absolute bottom-2 right-2 flex size-9 items-center justify-center rounded-full bg-black/60 text-white">
                  <Play size={16} className="ml-0.5" fill="currentColor" />
                </span>
              </button>
            )}
          </div>
          {watching && (
            <div className="mt-3">
              <PlayerFrame video={video} start={r.videoStart} />
              <Button size="sm" variant="ghost" className="mt-1" onClick={() => setWatching(false)}>
                <X size={16} /> Cerrar el video
              </Button>
            </div>
          )}

          <div className="mt-4">
            <p id="rc-etapa" className="text-sm font-semibold">
              ¿Para qué etapa es?
            </p>
            <div role="group" aria-labelledby="rc-etapa" className="mt-2 flex flex-wrap gap-2">
              {STAGE_OPTIONS.map((o) => (
                <Chip key={o.value} size="sm" selected={r.stage === o.value} onClick={() => void pickStage(o.value)}>
                  {STAGE_ICON[o.value]} {o.label}
                </Chip>
              ))}
            </div>
            <p id="rc-comida" className="mt-3 text-sm font-semibold">
              ¿Para qué comida?
            </p>
            <div role="group" aria-labelledby="rc-comida" className="mt-2 flex flex-wrap gap-2">
              {RECIPE_MEALS.map((m) => (
                <Chip key={m} size="sm" selected={!!r.meals?.includes(m)} onClick={() => void pickMeal(m)}>
                  {MEAL_ICON[m]} {MEAL_LABEL[m]}
                </Chip>
              ))}
            </div>
          </div>

          <Card className="mt-4">
            <Switch checked={cooking.on} onChange={cooking.set} label="Modo cocina" description={cooking.supported ? 'La pantalla no se apaga mientras cocinas.' : 'Este navegador no permite mantener la pantalla encendida.'} />
          </Card>

          <SectionTitle>Ingredientes</SectionTitle>
          <Card>
            <p className="mb-2 text-xs text-muted">Marca los que ya tienes; los demás se pueden pasar a la lista de compras.</p>
            <ul className="divide-y divide-border">
              {r.ingredients.map((ing, i) => (
                <li key={i}>
                  <button type="button" className="flex w-full items-center gap-3 py-2.5 text-left" onClick={() => setHave(toggle(have, i))} role="checkbox" aria-checked={have.has(i)}>
                    <span className={cx('flex size-6 shrink-0 items-center justify-center rounded-md border-2', have.has(i) ? 'border-good bg-good text-white' : 'border-border')}>
                      {have.has(i) && <Check size={15} strokeWidth={3} />}
                    </span>
                    <span className={cx('flex-1', have.has(i) && 'text-muted line-through')}>
                      <span className="font-semibold">{ing.item}</span>
                      {ing.quantity && <span className="text-muted"> · {ing.quantity}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Button block className="mt-3" variant="soft" onClick={() => void toShopping()} disabled={have.size === r.ingredients.length}>
              <ShoppingCart size={18} /> {have.size ? `Agregar los ${r.ingredients.length - have.size} que faltan a compras` : 'Agregar todo a la lista de compras'}
            </Button>
          </Card>

          <SectionTitle>Preparación</SectionTitle>
          <ol className="space-y-2">
            {r.steps.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => setDoneSteps(toggle(doneSteps, i))}
                  className={cx('flex w-full gap-3 rounded-2xl border border-border bg-surface p-3 text-left shadow-card', doneSteps.has(i) && 'opacity-60')}
                  aria-pressed={doneSteps.has(i)}
                >
                  <span className={cx('flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold', doneSteps.has(i) ? 'bg-good text-white' : 'bg-primary-soft text-primary')}>
                    {doneSteps.has(i) ? <Check size={16} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={cx('flex-1 leading-relaxed', doneSteps.has(i) && 'line-through')}>{s}</span>
                </button>
              </li>
            ))}
          </ol>

          {r.tips.length > 0 && (
            <>
              <SectionTitle>Consejos del video</SectionTitle>
              <Card>
                <ul className="space-y-2">
                  {r.tips.map((t, i) => (
                    <li key={i} className="flex gap-2 leading-snug">
                      <span className="font-bold text-primary">💡</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </>
          )}

          <Button variant="ghost" block className="mt-8 text-bad" onClick={() => void removeRecipe()}>
            <Trash2 size={17} /> Borrar receta
          </Button>
        </>
      )}

      <RecipeEditor
        open={editing}
        recipe={r}
        fallbackName={video.title}
        onClose={() => setEditing(false)}
        onSave={async (next) => {
          await updateVideo(video.id, { recipe: next, ...(video.topic === 'Otros' ? { topic: 'Recetas' as const } : {}) });
          setEditing(false);
          toast('Receta guardada');
        }}
      />
    </div>
  );
}

const STAGE_OPTIONS: { value: RecipeStage; label: string }[] = [
  { value: 'volumen', label: 'Volumen' },
  { value: 'definicion', label: 'Definición' },
  { value: 'ambas', label: 'Las dos' },
];

/** Ilustración para las recetas sin foto: variada, pero siempre la misma para cada receta. */
const DISHES = ['🍲', '🥘', '🍛', '🥗', '🍽️', '🍳'];
const dishFor = (name: string) => DISHES[[...name].reduce((n, c) => n + c.codePointAt(0)!, 0) % DISHES.length];

/** Mantener la pantalla encendida (Wake Lock API). */
function useWakeLock() {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [on, setOn] = useState(false);
  const lock = useRef<WakeLockSentinel | null>(null);
  useEffect(() => {
    if (!on || !supported) return;
    let cancelled = false;
    const acquire = async () => {
      try {
        lock.current = await navigator.wakeLock.request('screen');
      } catch {
        if (!cancelled) setOn(false);
      }
    };
    void acquire();
    const onVis = () => document.visibilityState === 'visible' && void acquire();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      void lock.current?.release().catch(() => undefined);
      lock.current = null;
    };
  }, [on, supported]);
  return { on, set: (v: boolean) => setOn(v && supported), supported };
}

/** Editor sencillo: un ingrediente por línea («cantidad | ingrediente» o sólo el ingrediente) y un paso por línea. */
function RecipeEditor({ open, recipe, fallbackName, onClose, onSave }: { open: boolean; recipe?: Recipe; fallbackName: string; onClose: () => void; onSave: (r: Recipe) => Promise<void> }) {
  const [name, setName] = useState('');
  const [servings, setServings] = useState('');
  const [time, setTime] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [steps, setSteps] = useState('');
  const [tips, setTips] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setError(undefined);
    setName(recipe?.name ?? fallbackName);
    setServings(recipe?.servings ?? '');
    setTime(recipe?.time ?? '');
    setIngredients((recipe?.ingredients ?? []).map((i) => (i.quantity ? `${i.item} | ${i.quantity}` : i.item)).join('\n'));
    setSteps((recipe?.steps ?? []).join('\n'));
    setTips((recipe?.tips ?? []).join('\n'));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const lines = (t: string) =>
    t
      .split('\n')
      .map((l) => l.replace(/^\s*(?:\d+[.)-]|[-•*])\s*/, '').trim())
      .filter(Boolean);

  const save = async () => {
    try {
      await onSave({
        name,
        servings,
        time,
        ingredients: lines(ingredients).map((l) => {
          const [item, quantity] = l.split('|').map((x) => x.trim());
          return { item, quantity };
        }),
        steps: lines(steps),
        tips: lines(tips),
        // La etapa y la comida se marcan en la pantalla de la receta; editar el texto no las borra
        stage: recipe?.stage,
        meals: recipe?.meals,
        videoStart: recipe?.videoStart,
      });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={recipe ? 'Editar receta' : 'Escribir receta'}
      footer={
        <Button block onClick={() => void save()} disabled={!name.trim()}>
          Guardar receta
        </Button>
      }
    >
      <Field label="Nombre" htmlFor="rc-name" error={error}>
        <input id="rc-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Porciones" htmlFor="rc-serv">
          <input id="rc-serv" className={inputClass} value={servings} placeholder="4 porciones" onChange={(e) => setServings(e.target.value)} />
        </Field>
        <Field label="Tiempo" htmlFor="rc-time">
          <input id="rc-time" className={inputClass} value={time} placeholder="30 minutos" onChange={(e) => setTime(e.target.value)} />
        </Field>
      </div>
      <Field label="Ingredientes" htmlFor="rc-ing" hint="Uno por línea. Para la cantidad usa una barra: «Arroz | 2 tazas».">
        <TextArea id="rc-ing" rows={7} value={ingredients} onChange={(e) => setIngredients(e.target.value)} />
      </Field>
      <Field label="Pasos" htmlFor="rc-steps" hint="Un paso por línea.">
        <TextArea id="rc-steps" rows={7} value={steps} onChange={(e) => setSteps(e.target.value)} />
      </Field>
      <Field label="Consejos (opcional)" htmlFor="rc-tips" hint="Uno por línea.">
        <TextArea id="rc-tips" rows={3} value={tips} onChange={(e) => setTips(e.target.value)} />
      </Field>
    </Sheet>
  );
}
