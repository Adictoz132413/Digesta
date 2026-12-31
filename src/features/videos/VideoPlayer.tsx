/**
 * Reproductor dentro de la app (YouTube, TikTok e Instagram). La portada se ve
 * primero y el reproductor de la plataforma sólo se carga al tocar.
 */
import { Play } from 'lucide-react';
import { useState } from 'react';
import type { Video } from '@/domain/types';
import { playerFor } from '@/db/videos';
import { VideoThumb } from './common';

type Playable = Pick<Video, 'url' | 'title' | 'youtubeId' | 'mediaId' | 'cover'>;

/** El reproductor solo, ya cargado. Los videos verticales no ocupan más que la pantalla. */
export function PlayerFrame({ video, start }: { video: Playable; start?: number }) {
  const player = playerFor(video, start);
  if (!player) return null;
  return (
    <div className="flex justify-center overflow-hidden rounded-2xl bg-black">
      <iframe
        src={player.src}
        title={video.title}
        className={player.vertical ? 'aspect-[9/16] h-[64dvh] max-h-[720px] max-w-full' : 'aspect-video w-full'}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}

export function VideoPlayer({ video }: { video: Playable }) {
  const [playing, setPlaying] = useState(false);
  const canPlay = !!playerFor(video);
  if (playing && canPlay) return <PlayerFrame video={video} />;
  return (
    <div className="overflow-hidden rounded-2xl bg-black">
      <button type="button" className="relative block w-full" onClick={() => (canPlay ? setPlaying(true) : window.open(video.url, '_blank', 'noopener'))} aria-label="Reproducir el video">
        <VideoThumb video={video} className="rounded-none" />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-black/60 text-white">
            <Play size={30} className="ml-1" fill="currentColor" />
          </span>
        </span>
      </button>
    </div>
  );
}
