/** Inicio: agregar un video, metas pendientes, últimos videos, recetas y compras. */
import { useLiveQuery } from 'dexie-react-hooks';
import { ChefHat, ChevronRight, ListChecks, PlaySquare, ShoppingCart } from 'lucide-react';
import { getDb } from '@/db/db';
import { listGoals, toggleGoal } from '@/db/goals';
import { listVideos } from '@/db/videos';
import { usePro } from '@/lib/edition';
import { navigate } from '@/lib/router';
import { Button, Card, SectionTitle, cx, errorMessage, useToast } from '@/components/ui';
import { GoalRow } from '@/features/goals/GoalsScreen';
import { VideoCard, VideoThumb, goalCountsByUrl } from '@/features/videos/common';

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export function HomeScreen() {
  const toast = useToast();
  const pro = usePro();
  const goals = useLiveQuery(() => listGoals(), [], []);
  const videos = useLiveQuery(() => listVideos(), [], []);
  const pendingShopping = useLiveQuery(() => getDb().shopping.filter((s) => !s.done).count(), [], 0);

  const done = goals.filter((g) => g.done).length;
  const next = goals.filter((g) => !g.done).slice(0, 3);
  const recipes = videos.filter((v) => v.recipe).slice(0, pro ? 4 : 8);
  const counts = goalCountsByUrl(goals);

  return (
    <div className="pt-1">
      <h1 className="text-2xl font-extrabold tracking-tight">{greeting()}</h1>
      <p className="text-sm text-muted">{pro ? 'Tus videos para vivir más sano, convertidos en metas y recetas.' : 'Tus videos de cocina, convertidos en recetas.'}</p>

      <button type="button" onClick={() => navigate('/agregar')} className="mt-4 flex w-full items-center gap-3 rounded-3xl bg-primary p-4 text-left text-on-primary shadow-card transition active:scale-[0.99]">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/20">
          <PlaySquare size={26} />
        </span>
        <span className="flex-1">
          <span className="block text-lg font-extrabold">{pro ? 'Agregar un video' : 'Agregar una receta'}</span>
          <span className="block text-sm opacity-90">{pro ? 'Pega el enlace y saco lo importante' : 'Pega el enlace del video y saco la receta'}</span>
        </span>
        <ChevronRight size={22} />
      </button>

      {pro && goals.length > 0 && (
        <>
          <SectionTitle action={<a href="#/metas" className="text-sm font-semibold text-primary">Ver todas</a>}>Mis metas</SectionTitle>
          <Card>
            <div className="flex items-baseline justify-between">
              <p className="font-bold">
                {done} de {goals.length} cumplidas
              </p>
              <span className="text-sm font-semibold text-primary">{Math.round((done / goals.length) * 100)}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-3">
              <div className={cx('h-full rounded-full', done === goals.length ? 'bg-good' : 'bg-primary')} style={{ width: `${(done / goals.length) * 100}%` }} />
            </div>
          </Card>
          {next.length > 0 ? (
            <>
              <p className="mb-2 mt-3 px-1 text-xs font-bold uppercase tracking-wider text-muted">Siguen</p>
              <ul className="space-y-2">
                {next.map((g) => (
                  <GoalRow key={g.id} goal={g} onToggle={() => void toggleGoal(g).catch((e) => toast(errorMessage(e), { tone: 'error' }))} onEdit={() => navigate('/metas')} />
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-3 text-center font-semibold text-good">¡Cumpliste todas tus metas!</p>
          )}
        </>
      )}

      {pendingShopping > 0 && (
        <a href="#/compras" className="mt-4 flex items-center gap-3 rounded-3xl border border-border bg-surface p-4 shadow-card">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <ShoppingCart size={22} />
          </span>
          <span className="flex-1 font-bold">
            {pendingShopping} {pendingShopping === 1 ? 'cosa' : 'cosas'} por comprar
          </span>
          <ChevronRight size={20} className="text-muted" />
        </a>
      )}

      {recipes.length > 0 && (
        <>
          <SectionTitle action={<a href="#/recetas" className="text-sm font-semibold text-primary">Ver todas</a>}>Recetas</SectionTitle>
          <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {recipes.map((v) => (
              <li key={v.id} className="w-40 shrink-0">
                <a href={`#/recetas/${v.id}`} className="block">
                  <VideoThumb video={v} />
                  <span className="mt-1.5 line-clamp-2 block text-sm font-semibold leading-snug">{v.recipe!.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}

      {pro && videos.length > 0 ? (
        <>
          <SectionTitle action={<a href="#/videos" className="text-sm font-semibold text-primary">Ver todos</a>}>Últimos videos</SectionTitle>
          <ul className="space-y-2.5">
            {videos.slice(0, 3).map((v) => (
              <li key={v.id}>
                <VideoCard video={v} goals={counts.get(v.url)} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        (pro ? goals.length === 0 : recipes.length === 0) && (
          <Card className="mt-6 text-center">
            {pro ? <ListChecks size={28} className="mx-auto text-muted" /> : <ChefHat size={28} className="mx-auto text-muted" />}
            <p className="mt-2 font-semibold">{pro ? 'Empieza con tu primer video' : 'Empieza con tu primera receta'}</p>
            <p className="mt-1 text-sm text-muted">{pro ? 'De cada video saco un resumen, metas para tachar y, si es de cocina, la receta.' : 'De cada video de cocina saco los ingredientes, las cantidades y los pasos.'}</p>
            <Button className="mt-3" onClick={() => navigate('/agregar')}>
              Agregar video
            </Button>
          </Card>
        )
      )}
    </div>
  );
}
