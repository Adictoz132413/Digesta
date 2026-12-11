/** Biblioteca de videos guardados, con búsqueda y filtro por tema. */
import { useLiveQuery } from 'dexie-react-hooks';
import { PlaySquare, Plus, Search, Star } from 'lucide-react';
import { useState } from 'react';
import { getDb } from '@/db/db';
import { listVideos } from '@/db/videos';
import { VIDEO_TOPICS, type VideoTopic } from '@/domain/types';
import { navigate } from '@/lib/router';
import { Button, Chip, EmptyState, cx, inputClass } from '@/components/ui';
import { TOPIC_ICON, VideoCard, goalCountsByUrl } from './common';

const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

export function VideosScreen({ topic }: { topic?: string }) {
  const videos = useLiveQuery(() => listVideos(), [], undefined);
  const goals = useLiveQuery(() => getDb().goals.toArray(), [], []);
  const [q, setQ] = useState('');
  const [favs, setFavs] = useState(false);
  const active = VIDEO_TOPICS.includes(topic as VideoTopic) ? (topic as VideoTopic) : undefined;
  if (!videos) return null;

  const counts = goalCountsByUrl(goals);
  const term = norm(q.trim());
  const shown = videos.filter(
    (v) =>
      (!active || v.topic === active) &&
      (!favs || v.favorite) &&
      (!term || norm([v.title, v.channel, v.summary, v.notes, v.recipe?.name, ...v.keyPoints, ...(v.recipe?.ingredients.map((i) => i.item) ?? [])].filter(Boolean).join(' ')).includes(term)),
  );
  const used = new Set(videos.map((v) => v.topic));

  return (
    <div className="pt-1">
      <h1 className="text-2xl font-extrabold tracking-tight">Mis videos</h1>
      <p className="text-sm text-muted">Los videos que te llamaron la atención, con lo importante de cada uno.</p>

      {videos.length > 0 && (
        <>
          <div className="relative mt-4">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input className={cx(inputClass, 'pl-10')} placeholder="Buscar: título, ingrediente, consejo…" aria-label="Buscar videos" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            <Chip size="sm" selected={!active && !favs} onClick={() => (setFavs(false), navigate('/videos', { replace: true }))}>
              Todos
            </Chip>
            <Chip size="sm" selected={favs} onClick={() => setFavs(!favs)}>
              <Star size={13} /> Favoritos
            </Chip>
            {VIDEO_TOPICS.filter((t) => used.has(t)).map((t) => (
              <Chip key={t} size="sm" selected={active === t} onClick={() => navigate(active === t ? '/videos' : `/videos?tema=${encodeURIComponent(t)}`, { replace: true })}>
                {TOPIC_ICON[t]} {t}
              </Chip>
            ))}
          </div>
        </>
      )}

      {videos.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<PlaySquare size={28} />}
            title="Aún no tienes videos"
            action={
              <Button onClick={() => navigate('/agregar')}>
                <Plus size={18} /> Agregar mi primer video
              </Button>
            }
          >
            Pega el enlace de un video de YouTube (o compártelo desde la app de YouTube) y Vitalia saca lo importante.
          </EmptyState>
        </div>
      ) : shown.length === 0 ? (
        <p className="mt-8 text-center text-muted">No hay videos que coincidan.</p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {shown.map((v) => (
            <li key={v.id}>
              <VideoCard video={v} goals={counts.get(v.url)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
