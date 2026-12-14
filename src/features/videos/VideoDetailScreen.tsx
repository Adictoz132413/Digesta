/** Un video guardado: reproductor, resumen, lo importante, receta, metas y notas. */
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ChefHat, ExternalLink, Sparkles, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getDb } from '@/db/db';
import { sortGoals, toggleGoal } from '@/db/goals';
import { deleteVideo, platformOf, syncGoalSource, updateVideo } from '@/db/videos';
import { formatShortDate, dayKey } from '@/domain/dates';
import { VIDEO_TOPICS, type VideoTopic } from '@/domain/types';
import { navigate } from '@/lib/router';
import { Button, Card, EmptyState, IconButton, SectionTitle, TextArea, cx, errorMessage, inputClass, useConfirm, useToast } from '@/components/ui';
import { GoalRow } from '@/features/goals/GoalsScreen';
import { usePro } from '@/lib/edition';
import { TOPIC_ICON } from './common';
import { VideoPlayer } from './VideoPlayer';

export function VideoDetailScreen({ id }: { id: string }) {
  const toast = useToast();
  const pro = usePro();
  const list = pro ? '/videos' : '/recetas';
  const confirm = useConfirm();
  const video = useLiveQuery(() => getDb().videos.get(id), [id], null);
  const goals = useLiveQuery(async () => (video ? sortGoals((await getDb().goals.toArray()).filter((g) => g.sourceUrl === video.url)) : []), [video?.url], []);
  const [notes, setNotes] = useState('');
  const [title, setTitle] = useState('');

  useEffect(() => {
    if (!video) return;
    setNotes(video.notes ?? '');
    setTitle(video.title);
  }, [video?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (video === null) return null;
  if (!video) {
    return (
      <div className="pt-6">
        <EmptyState title="Este video ya no existe" action={<Button onClick={() => navigate(list)}>{pro ? 'Ir a mis videos' : 'Ir a mis recetas'}</Button>} />
      </div>
    );
  }

  const run = async (p: Promise<unknown>) => {
    try {
      await p;
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    }
  };
  const done = goals.filter((g) => g.done).length;

  const remove = async () => {
    const ok = await confirm({
      title: '¿Borrar este video?',
      message: pro && goals.length ? `También se borrarán sus ${goals.length} metas${video.recipe ? ' y su receta' : ''}.` : video.recipe ? 'También se borrará su receta.' : video.title,
      confirmLabel: 'Borrar',
      danger: true,
    });
    if (!ok) return;
    await run(deleteVideo(video.id, true));
    toast('Video borrado');
    navigate(list, { replace: true });
  };

  return (
    <div className="pt-1">
      <IconButton label={pro ? 'Volver a mis videos' : 'Volver a mis recetas'} onClick={() => navigate(list)} className="-ml-2">
        <ArrowLeft size={22} />
      </IconButton>

      <div className="mt-1">
        <VideoPlayer video={video} />
      </div>

      <div className="mt-3 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <input
            aria-label="Título del video"
            className="w-full bg-transparent text-xl font-extrabold leading-tight tracking-tight focus:outline-none"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => title.trim() && title.trim() !== video.title && void run(updateVideo(video.id, { title }).then(syncGoalSource))}
          />
          {video.channel && <p className="text-sm text-muted">{video.channel}</p>}
        </div>
        <IconButton label={video.favorite ? 'Quitar de favoritos' : 'Marcar como favorito'} onClick={() => void run(updateVideo(video.id, { favorite: !video.favorite }))}>
          <Star size={22} className={video.favorite ? 'fill-mid text-mid' : 'text-muted'} />
        </IconButton>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {pro && <select aria-label="Tema del video" className={cx(inputClass, 'min-h-10 w-auto py-1 text-sm')} value={video.topic} onChange={(e) => void run(updateVideo(video.id, { topic: e.target.value as VideoTopic }))}>
          {VIDEO_TOPICS.map((t) => (
            <option key={t} value={t}>
              {TOPIC_ICON[t]} {t}
            </option>
          ))}
        </select>}
        <a href={video.url} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-10 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-primary">
          Abrir en {platformOf(video.url) === 'Video' ? 'el navegador' : platformOf(video.url)} <ExternalLink size={14} />
        </a>
      </div>

      {!video.analyzedAt && !video.summary && (
        <Card className="mt-4 border-primary/40">
          <p className="font-bold">{pro ? 'Saca lo importante de este video' : 'Saca la receta de este video'}</p>
          <p className="mt-1 text-sm text-muted">{pro ? 'Vitalia arma el resumen, las metas y la receta si es de cocina.' : 'Vitalia arma los ingredientes, las cantidades y los pasos.'}</p>
          <Button className="mt-3" block onClick={() => navigate(`/agregar?video=${video.id}`)}>
            <Sparkles size={18} /> {pro ? 'Sacar lo importante' : 'Sacar la receta'}
          </Button>
        </Card>
      )}

      {pro && video.summary && (
        <>
          <SectionTitle>Resumen</SectionTitle>
          <Card>
            <p className="leading-relaxed">{video.summary}</p>
          </Card>
        </>
      )}

      {pro && video.keyPoints.length > 0 && (
        <>
          <SectionTitle>Lo importante</SectionTitle>
          <Card>
            <ul className="space-y-2">
              {video.keyPoints.map((k, i) => (
                <li key={i} className="flex gap-2 leading-snug">
                  <span className="mt-0.5 font-bold text-primary">•</span>
                  <span>{k}</span>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}

      {video.recipe ? (
        <>
          <SectionTitle>Receta</SectionTitle>
          <a href={`#/recetas/${video.id}`} className="flex items-center gap-3 rounded-3xl border border-border bg-surface p-4 shadow-card">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <ChefHat size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{video.recipe.name}</span>
              <span className="block text-sm text-muted">
                {video.recipe.ingredients.length} ingredientes · {video.recipe.steps.length} pasos{video.recipe.time ? ` · ${video.recipe.time}` : ''}
              </span>
            </span>
          </a>
        </>
      ) : (
        video.topic === 'Recetas' && (
          <Button variant="secondary" block className="mt-4" onClick={() => navigate(`/recetas/${video.id}?editar=1`)}>
            <ChefHat size={18} /> Escribir la receta a mano
          </Button>
        )
      )}

      {pro && goals.length > 0 && (
        <>
          <SectionTitle action={<a href="#/metas" className="text-sm font-semibold text-primary">Todas mis metas</a>}>
            Metas de este video · {done}/{goals.length}
          </SectionTitle>
          <ul className="space-y-2">
            {goals.map((g) => (
              <GoalRow key={g.id} goal={g} onToggle={() => void run(toggleGoal(g))} onEdit={() => navigate('/metas')} />
            ))}
          </ul>
        </>
      )}

      <SectionTitle>Mis notas</SectionTitle>
      <TextArea
        aria-label="Mis notas sobre este video"
        rows={4}
        value={notes}
        placeholder="Qué te funcionó, dudas, cosas para probar…"
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => notes !== (video.notes ?? '') && void run(updateVideo(video.id, { notes }))}
      />

      <div className="mt-6 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => navigate(`/agregar?video=${video.id}`)}>
          <Sparkles size={17} /> {video.analyzedAt ? 'Analizar de nuevo' : 'Analizar'}
        </Button>
        <Button variant="secondary" className="text-bad" onClick={() => void remove()}>
          <Trash2 size={17} /> Borrar video
        </Button>
      </div>
      <p className="mt-3 text-center text-xs text-muted">Guardado el {formatShortDate(dayKey(video.createdAt), true)}</p>
    </div>
  );
}
