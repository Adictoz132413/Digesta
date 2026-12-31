/**
 * Estructura principal: encabezado, contenido según la ruta y navegación inferior.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { CalendarClock, ChefHat, Home, ListChecks, PlaySquare, Plus, Settings as SettingsIcon, ShoppingCart, Stethoscope } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { seedAppointmentsOnce } from '@/db/appointments';
import { seedBejaranoRecipesOnce, seedBejaranoVolumenOnce } from '@/db/seed';
import { deleteLegacyDemoDb, getDb } from '@/db/db';
import { updateSettings } from '@/db/repo';
import { initEdition, usePro } from '@/lib/edition';
import { navigate, useRoute } from '@/lib/router';
import { useSettings } from '@/lib/hooks';
import { applyTheme } from '@/lib/theme';
import { sharedVideoFromLocation } from '@/lib/share';
import { Button, ConfirmProvider, ToastProvider, cx } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { HomeScreen } from '@/features/home/HomeScreen';
import { VideosScreen } from '@/features/videos/VideosScreen';
import { VideoDetailScreen } from '@/features/videos/VideoDetailScreen';
import { AddVideoScreen } from '@/features/videos/AddVideoScreen';
import { RecipesScreen } from '@/features/recipes/RecipesScreen';
import { RecipeDetailScreen } from '@/features/recipes/RecipeDetailScreen';
import { GoalsScreen } from '@/features/goals/GoalsScreen';
import { ShoppingScreen } from '@/features/shopping/ShoppingScreen';
import { RoutineScreen } from '@/features/routine/RoutineScreen';
import { AppointmentsScreen } from '@/features/appointments/AppointmentsScreen';
import { SettingsScreen } from '@/features/settings/SettingsScreen';
import { Welcome } from '@/features/home/Welcome';

export const APP_NAME = 'Vitalia';

/** `pro`: sólo en Vitalia Pro. */
const TABS = [
  { path: '/inicio', label: 'Inicio', icon: Home },
  { path: '/rutina', label: 'Rutina', icon: CalendarClock, pro: true },
  { path: '/citas', label: 'Citas', icon: Stethoscope, pro: true },
  { path: '/videos', label: 'Videos', icon: PlaySquare, pro: true },
  { path: '/recetas', label: 'Recetas', icon: ChefHat },
  { path: '/metas', label: 'Metas', icon: ListChecks, pro: true },
  { path: '/compras', label: 'Compras', icon: ShoppingCart },
];

export function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <Shell />
      </ConfirmProvider>
    </ToastProvider>
  );
}

function Shell() {
  const route = useRoute();
  const settings = useSettings();
  const pro = usePro();
  const [ready, setReady] = useState(false);

  useEffect(() => applyTheme(settings.theme), [settings.theme]);
  useEffect(() => {
    if (settings.theme !== 'sistema') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => applyTheme('sistema');
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [settings.theme]);

  // Arranque: abrir base, contenido inicial y video compartido desde otra app.
  useEffect(() => {
    (async () => {
      try {
        const shared = sharedVideoFromLocation();
        if (shared) navigate(`/agregar?url=${encodeURIComponent(shared)}`, { replace: true });
        await getDb().open();
        deleteLegacyDemoDb();
        await initEdition();
        // La primera cita (una sola vez); si falla, la app abre igual.
        await seedAppointmentsOnce().catch(() => undefined);
        // Las recetas de la semana (una sola vez); igual: si falla, la app abre.
        await seedBejaranoRecipesOnce().catch(() => undefined);
        // Las recetas de volumen que se pidieron después (también una sola vez).
        await seedBejaranoVolumenOnce().catch(() => undefined);
        // Pedir almacenamiento persistente para que el navegador no borre los datos por falta de espacio.
        if (navigator.storage?.persist && !(await navigator.storage.persisted?.())) void navigator.storage.persist();
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const root = route.segments[0] ?? 'inicio';
  const sub = route.segments[1];
  let screen: ReactNode;
  switch (root) {
    case 'videos':
      screen = sub ? <VideoDetailScreen id={sub} /> : pro ? <VideosScreen topic={route.query.get('tema') ?? undefined} /> : <RecipesScreen />;
      break;
    case 'agregar':
      screen = <AddVideoScreen url={route.query.get('url') ?? undefined} videoId={route.query.get('video') ?? undefined} />;
      break;
    case 'recetas':
      screen = sub ? <RecipeDetailScreen videoId={sub} /> : <RecipesScreen />;
      break;
    case 'metas':
      screen = pro ? <GoalsScreen /> : <HomeScreen />;
      break;
    case 'rutina':
      screen = pro ? <RoutineScreen /> : <HomeScreen />;
      break;
    case 'citas':
      screen = pro ? <AppointmentsScreen /> : <HomeScreen />;
      break;
    case 'compras':
      screen = <ShoppingScreen />;
      break;
    case 'ajustes':
      screen = <SettingsScreen />;
      break;
    default:
      screen = <HomeScreen />;
  }

  const tabs = TABS.filter((t) => pro || !t.pro);
  const here = root === 'agregar' || (root === 'videos' && !pro) ? (pro ? 'videos' : 'recetas') : root;
  const tabRoot = tabs.some((t) => t.path === `/${here}`) ? here : root === 'ajustes' ? '' : 'inicio';

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-bg/85 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md">
        <button type="button" onClick={() => navigate('/inicio')} className="flex items-center gap-2" aria-label={`${APP_NAME}, ir al inicio`}>
          <Logo className="size-8" />
          <span className="text-lg font-extrabold tracking-tight">{APP_NAME}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/ajustes')}
          aria-label="Ajustes, inteligencia artificial y copias de seguridad"
          className={cx('inline-flex size-11 items-center justify-center rounded-full transition hover:bg-surface-2', root === 'ajustes' ? 'bg-primary-soft text-primary' : 'text-muted')}
        >
          <SettingsIcon size={22} />
        </button>
      </header>
      <main className="flex-1 px-4 pb-36">{ready ? screen : <Loading />}</main>
      <BottomNav tabs={tabs} active={tabRoot} />
      {ready && root !== 'agregar' && root !== 'ajustes' && <AddFab />}
      {ready && !settings.welcomed && <Welcome onClose={() => updateSettings({ welcomed: true })} />}
      <UpdatePrompt />
    </div>
  );
}

/** Botón flotante para agregar un video desde cualquier pantalla. */
function AddFab() {
  return (
    <a
      href="#/agregar"
      aria-label="Agregar un video"
      title="Agregar video"
      className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-30 flex size-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-2xl transition active:scale-95"
    >
      <Plus size={28} />
    </a>
  );
}

function Loading() {
  return (
    <div className="flex h-64 items-center justify-center text-muted" role="status">
      Cargando…
    </div>
  );
}

function BottomNav({ tabs, active }: { tabs: typeof TABS; active: string }) {
  return (
    <nav aria-label="Navegación principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      <ul className="mx-auto flex max-w-2xl">
        {tabs.map((t) => {
          const sel = `/${active}` === t.path;
          const Icon = t.icon;
          return (
            <li key={t.path} className="min-w-0 flex-1">
              <a
                href={`#${t.path}`}
                aria-current={sel ? 'page' : undefined}
                className={cx('flex min-h-16 flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition min-[360px]:text-[11px]', sel ? 'text-primary' : 'text-muted hover:text-text')}
              >
                <span className={cx('flex h-8 w-full max-w-14 items-center justify-center rounded-full transition', sel && 'bg-primary-soft')}>
                  <Icon size={21} strokeWidth={sel ? 2.4 : 2} />
                </span>
                {t.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Aviso cuando hay una nueva versión de la app (service worker). */
function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Comprobar actualizaciones cada hora mientras la app esté abierta.
      if (reg) setInterval(() => void reg.update().catch(() => undefined), 3600_000);
    },
  });
  if (!needRefresh) return null;
  return (
    <div className="fixed inset-x-4 bottom-24 z-[65] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-text p-3 text-bg shadow-2xl" role="alert">
      <span className="flex-1 text-sm font-semibold">Hay una nueva versión de {APP_NAME}.</span>
      <Button size="sm" variant="soft" onClick={() => updateServiceWorker(true)}>
        Actualizar
      </Button>
      <Button size="sm" variant="ghost" className="text-bg" onClick={() => setNeedRefresh(false)}>
        Luego
      </Button>
    </div>
  );
}
