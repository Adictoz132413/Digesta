/** Piezas compartidas de los videos: íconos de tema, miniatura y tarjeta. */
import { ChefHat, ListChecks, PlaySquare, Star } from 'lucide-react';
import type { Video, VideoTopic } from '@/domain/types';
import { coverOf, platformOf } from '@/db/videos';
import { cx } from '@/components/ui';

export const TOPIC_ICON: Record<VideoTopic, string> = {
  Recetas: '🍳',
  Alimentación: '🥗',
  Intestino: '🦠',
  Sueño: '😴',
  Ejercicio: '🏃',
  'Mente y estrés': '🧘',
  Suplementos: '💊',
  Otros: '✨',
};

export function VideoThumb({ video, className }: { video: Pick<Video, 'youtubeId' | 'cover' | 'title'> & { url?: string }; className?: string }) {
  const src = coverOf(video);
  return src ? (
    <img src={src} alt="" loading="lazy" className={cx('aspect-video w-full rounded-xl bg-surface-3 object-cover', className)} />
  ) : (
    <div className={cx('flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-xl bg-surface-3 text-muted', className)}>
      <PlaySquare size={26} />
      {video.url && <span className="text-[11px] font-bold uppercase tracking-wide">{platformOf(video.url)}</span>}
    </div>
  );
}

export function VideoCard({ video, goals }: { video: Video; goals?: { done: number; total: number } }) {
  return (
    <a href={`#/videos/${video.id}`} className="flex gap-3 rounded-2xl border border-border bg-surface p-2.5 shadow-card transition active:scale-[0.99]">
      <span className="w-32 shrink-0">
        <VideoThumb video={video} />
      </span>
      <span className="min-w-0 flex-1 py-0.5">
        <span className="line-clamp-2 font-semibold leading-snug">{video.title}</span>
        {video.channel && <span className="mt-0.5 block truncate text-xs text-muted">{video.channel}</span>}
        {/* Varias recetas pueden salir del mismo video largo: el nombre las distingue */}
        {video.recipe?.videoStart ? <span className="mt-0.5 block truncate text-xs font-semibold text-primary">{video.recipe.name}</span> : null}
        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-muted">
          <span>
            {TOPIC_ICON[video.topic]} {video.topic}
          </span>
          {video.recipe && (
            <span className="inline-flex items-center gap-0.5 text-primary">
              <ChefHat size={12} /> Receta
            </span>
          )}
          {goals && goals.total > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <ListChecks size={12} /> {goals.done}/{goals.total}
            </span>
          )}
          {video.favorite && <Star size={12} className="fill-mid text-mid" aria-label="Favorito" />}
        </span>
      </span>
    </a>
  );
}

/** Cuántas metas de cada video están cumplidas (por enlace). */
export function goalCountsByUrl(goals: { sourceUrl?: string; done: boolean }[]): Map<string, { done: number; total: number }> {
  const m = new Map<string, { done: number; total: number }>();
  for (const g of goals) {
    if (!g.sourceUrl) continue;
    const c = m.get(g.sourceUrl) ?? { done: 0, total: 0 };
    c.total++;
    if (g.done) c.done++;
    m.set(g.sourceUrl, c);
  }
  return m;
}
