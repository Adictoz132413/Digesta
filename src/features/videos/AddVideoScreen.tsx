/**
 * AGREGAR VIDEO
 * 1) Pegar el enlace (YouTube, TikTok, Instagram, X, Facebook) o compartirlo.
 * 2) Con la transcripción automática activada, la app trae sola lo que dice el
 *    video y la IA saca lo importante. Si no, se pega la transcripción a mano.
 * 3) Revisar: resumen, lo importante, metas y receta → guardar.
 * También sirve para analizar de nuevo un video ya guardado (?video=id).
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, ChefHat, ClipboardPaste, ExternalLink, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AiError, aiReady, analyzeVideo, type VideoAnalysis } from '@/ai/ai';
import { getDb } from '@/db/db';
import { addGoals } from '@/db/goals';
import { MEAL_LABEL, STAGE_ICON, STAGE_LABEL, addVideo, authorFromUrl, fetchVideoInfo, findVideoByUrl, normalizeVideoUrl, platformOf, syncGoalSource, updateVideo } from '@/db/videos';
import { fetchTranscript, TranscriptError, transcriptReady } from '@/lib/transcript';
import { fetchCover, fetchDetails } from '@/lib/details';
import { usePro } from '@/lib/edition';
import { VIDEO_TOPICS, type Video, type VideoTopic } from '@/domain/types';
import { navigate } from '@/lib/router';
import { Button, Card, Field, IconButton, TextArea, cx, errorMessage, inputClass, useToast } from '@/components/ui';
import { TOPIC_ICON, VideoThumb } from './common';

type Step = 'link' | 'text' | 'review';

/** Con menos letras que esto no hay qué analizar. */
const MIN_TEXT = 40;

interface Draft {
  url: string;
  youtubeId?: string;
  title: string;
  channel?: string;
  topic: VideoTopic;
  /** Título tal como vino de YouTube (si la persona no lo cambia, se usa el de la IA, en español). */
  fetchedTitle?: string;
  /** undefined: aún no se ha consultado. */
  description?: string;
  mediaId?: string;
  cover?: string;
}

export function AddVideoScreen({ url: sharedUrl, videoId }: { url?: string; videoId?: string }) {
  const toast = useToast();
  const pro = usePro();
  const existing = useLiveQuery(() => (videoId ? getDb().videos.get(videoId) : undefined), [videoId]);
  const [step, setStep] = useState<Step>('link');
  const [link, setLink] = useState(sharedUrl ?? '');
  const [draft, setDraft] = useState<Draft>();
  const [dupe, setDupe] = useState<Video>();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState<false | 'info' | 'transcript' | 'ai' | 'save'>(false);
  const [tStatus, setTStatus] = useState<'buscando' | 'generando'>('buscando');
  const [manual, setManual] = useState(false);
  const ctrl = useRef<AbortController>(undefined);
  const autoTranscript = transcriptReady();
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<VideoAnalysis & { keepGoals: boolean[]; keepRecipe: boolean }>();
  const ready = aiReady();

  // Analizar de nuevo un video guardado: se salta el paso del enlace
  useEffect(() => {
    if (!existing) return;
    setDraft({ url: existing.url, youtubeId: existing.youtubeId, title: existing.title, channel: existing.channel, topic: existing.topic, description: existing.description, mediaId: existing.mediaId, cover: existing.cover });
    if (existing.transcript) setText(existing.transcript);
    setStep('text');
  }, [existing]);

  // Al salir de la pantalla se cancela lo que esté en curso
  useEffect(() => () => ctrl.current?.abort(), []);

  // Enlace compartido desde YouTube: se busca de una vez
  useEffect(() => {
    if (sharedUrl && !videoId) void lookUp(sharedUrl);
  }, [sharedUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  async function lookUp(raw: string) {
    setError(undefined);
    setDupe(undefined);
    let norm: { url: string; youtubeId?: string };
    try {
      norm = normalizeVideoUrl(raw);
    } catch (e) {
      setError(errorMessage(e));
      return;
    }
    setBusy('info');
    let d: Draft;
    try {
      const saved = await findVideoByUrl(norm.url);
      if (saved) {
        setDupe(saved);
        setBusy(false);
        return;
      }
      const info = norm.youtubeId ? await fetchVideoInfo(norm.url) : undefined;
      d = { ...norm, title: info?.title ?? '', fetchedTitle: info?.title, channel: info?.channel ?? authorFromUrl(norm.url), topic: pro ? 'Otros' : 'Recetas' };
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
      return;
    }
    setDraft(d);
    setStep('text');
    // Sólo con el enlace: la app trae lo que dice el video y lo analiza
    if (autoTranscript && ready) await autoAnalyze(d, '');
    else setBusy(false);
  }

  async function paste() {
    try {
      const t = await navigator.clipboard.readText();
      if (t) {
        setLink(t);
        void lookUp(t);
      }
    } catch {
      toast('No pude leer el portapapeles: mantén presionado el campo y elige «Pegar».', { tone: 'info' });
    }
  }

  /** Trae la transcripción, la descripción y la portada (lo que falte) y las analiza. */
  async function autoAnalyze(d: Draft | undefined = draft, current = text) {
    if (!d) return;
    setError(undefined);
    let t = current;
    let full = d;
    ctrl.current?.abort();
    const { signal } = (ctrl.current = new AbortController());
    const fail = (message: string) => {
      setError(message);
      setManual(true);
      setBusy(false);
    };
    setBusy('transcript');
    try {
      let noVoice: string | undefined;
      if (!t.trim()) {
        try {
          t = (await fetchTranscript(d.url, { onStatus: setTStatus, signal })).text;
          setText(t);
        } catch (e) {
          // Sin voz (sólo música): la receta puede estar en la descripción
          if (!(e instanceof TranscriptError && e.code === 'sin_transcripcion')) throw e;
          noVoice = e.message;
        }
      }
      if (d.description === undefined || (!d.cover && !d.youtubeId)) {
        setTStatus('buscando');
        const x = await fetchDetails(d.url, { signal });
        if (x) {
          const cover = !d.youtubeId && x.coverUrl ? await fetchCover(x.coverUrl) : undefined;
          full = { ...d, description: x.description, mediaId: x.mediaId ?? d.mediaId, channel: d.channel ?? x.author, cover: cover ?? d.cover };
          if (signal.aborted) return;
          setDraft(full);
        }
      }
      if (noVoice && (full.description ?? '').length < MIN_TEXT) return fail(noVoice);
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
      return fail(e instanceof TranscriptError ? e.message : errorMessage(e));
    }
    await analyze(full, t);
  }

  async function analyze(d: Draft | undefined = draft, t = text) {
    if (!d) return;
    setBusy('ai');
    setError(undefined);
    try {
      const a = await analyzeVideo({ title: d.title, channel: d.channel, text: t, description: d.description, recipeOnly: !pro });
      if (!pro && !a.recipe) {
        setDraft({ ...d, title: d.title.trim() || a.title });
        setError('Este video no parece tener una receta. Puedes guardarlo igual y escribirla a mano.');
        return;
      }
      const title = !d.title.trim() || d.title === d.fetchedTitle ? a.title : d.title;
      setResult({ ...a, title, keepGoals: a.goals.map(() => true), keepRecipe: !!a.recipe });
      setDraft({ ...d, title, topic: pro ? a.topic : 'Recetas' });
      setStep('review');
    } catch (e) {
      setError(e instanceof AiError ? e.message : errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function save(withAnalysis: boolean) {
    if (!draft) return;
    if (!draft.title.trim()) {
      setError('Escribe el título del video.');
      return;
    }
    setBusy('save');
    setError(undefined);
    try {
      const r = withAnalysis ? result : undefined;
      const recipe = r?.keepRecipe ? r.recipe : undefined;
      const fields = { title: draft.title, channel: draft.channel, topic: draft.topic, description: draft.description, mediaId: draft.mediaId, cover: draft.cover, summary: r?.summary, keyPoints: r?.keyPoints, analyzed: !!r, ...(text.trim() ? { transcript: text } : {}) };
      let video: Video;
      if (existing) {
        video = await updateVideo(existing.id, { ...fields, ...(r ? {} : { summary: existing.summary, keyPoints: existing.keyPoints }), ...(r ? { recipe: recipe ?? existing.recipe ?? null } : {}) });
        await syncGoalSource(video);
      } else {
        video = await addVideo({ ...fields, url: draft.url, recipe });
      }
      let added = 0;
      if (r) {
        const already = new Set((await getDb().goals.toArray()).filter((g) => g.sourceUrl === video.url).map((g) => g.text.trim().toLowerCase()));
        const goals = r.goals.filter((g, i) => r.keepGoals[i] && !already.has(g.text.trim().toLowerCase()));
        added = (await addGoals(goals.map((g) => ({ ...g, source: video.title, sourceUrl: video.url })))).length;
      }
      toast(
        [existing ? 'Video actualizado' : 'Video guardado', added ? `${added} ${added === 1 ? 'meta nueva' : 'metas nuevas'}` : '', recipe && !existing?.recipe ? 'receta guardada' : '']
          .filter(Boolean)
          .join(' · '),
      );
      navigate(!pro && video.recipe ? `/recetas/${video.id}` : `/videos/${video.id}`, { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  // ───────── Paso 1: enlace ─────────
  if (step === 'link') {
    return (
      <div className="pt-1">
        <h1 className="text-2xl font-extrabold tracking-tight">{pro ? 'Agregar video' : 'Agregar receta'}</h1>
        <p className="text-sm text-muted">Pega el enlace del video{pro ? '' : ' de cocina'}: YouTube (corto o largo), TikTok, Instagram, X o Facebook.</p>
        <Card className="mt-4">
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void lookUp(link);
            }}
          >
            <Field label="Enlace del video" htmlFor="v-link" error={error}>
              <input id="v-link" type="text" inputMode="url" autoComplete="off" className={inputClass} placeholder="https://youtu.be/… · tiktok.com/… · instagram.com/reel/…" value={link} onChange={(e) => setLink(e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="secondary" onClick={() => void paste()}>
                <ClipboardPaste size={18} /> Pegar
              </Button>
              <Button type="submit" disabled={!link.trim() || busy === 'info'}>
                {busy === 'info' ? 'Buscando…' : 'Continuar'}
              </Button>
            </div>
          </form>
          {dupe && (
            <div className="mt-4 rounded-2xl bg-surface-2 p-3 text-sm">
              <p className="font-semibold">Ya tienes este video guardado: «{dupe.title}».</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button size="sm" variant="secondary" onClick={() => navigate(`/videos/${dupe.id}`)}>
                  Abrirlo
                </Button>
                <Button size="sm" onClick={() => navigate(`/agregar?video=${dupe.id}`, { replace: true })}>
                  Analizar de nuevo
                </Button>
              </div>
            </div>
          )}
        </Card>
        <p className="mt-4 px-1 text-sm leading-relaxed text-muted">
          <strong className="text-text">Más rápido desde el celular:</strong> en YouTube, TikTok o Instagram toca <em>Compartir</em> en el video y elige <em>Vitalia</em> (con la app instalada en el teléfono).
        </p>
      </div>
    );
  }

  if (!draft) return null;

  // ───────── Paso 2: lo que dice el video ─────────
  if (step === 'text') {
    const working = busy === 'transcript' || busy === 'ai';
    const platform = platformOf(draft.url);
    return (
      <div className="pt-1">
        <BackTitle
          title={existing ? 'Analizar de nuevo' : 'Agregar video'}
          onBack={() => {
            ctrl.current?.abort();
            setBusy(false);
            if (existing) navigate(`/videos/${existing.id}`);
            else setStep('link');
          }}
        />
        <Card className="mt-3">
          <div className="flex gap-3">
            <div className="w-28 shrink-0">
              <VideoThumb video={draft} />
            </div>
            <div className="min-w-0 flex-1">
              <label className="text-xs font-semibold text-muted" htmlFor="v-title">
                Título
              </label>
              <input id="v-title" className={cx(inputClass, 'min-h-10 py-1 text-sm font-semibold')} value={draft.title} placeholder={autoTranscript && ready ? 'Lo pongo yo al analizar' : 'Título del video'} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              {draft.channel && <p className="mt-1 truncate text-xs text-muted">{draft.channel}</p>}
            </div>
          </div>
          <a href={draft.url} target="_blank" rel="noreferrer noopener" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Abrir en {platform === 'Video' ? 'el navegador' : platform} <ExternalLink size={13} />
          </a>
        </Card>

        {working && (
          <Card className="mt-3" aria-live="polite">
            <div className="flex items-center gap-3">
              <Sparkles size={22} className="shrink-0 animate-pulse text-primary" />
              <div className="flex-1">
                <p className="font-bold">
                  {busy === 'transcript' ? (tStatus === 'generando' ? 'Escuchando el video…' : 'Buscando lo que dice el video…') : pro ? 'Sacando lo importante…' : 'Sacando la receta…'}
                </p>
                <p className="text-sm text-muted">
                  {busy === 'transcript'
                    ? tStatus === 'generando'
                      ? 'Este video no tiene subtítulos: lo estoy transcribiendo con IA. En videos largos puede tardar unos minutos.'
                      : 'Un momento.'
                    : 'Armando ' + (pro ? 'el resumen, las metas y la receta' : 'la receta') + '. Puede tardar hasta un minuto.'}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="mt-2"
              onClick={() => {
                ctrl.current?.abort();
                setBusy(false);
                setManual(true);
              }}
            >
              Cancelar
            </Button>
          </Card>
        )}

        {!working && (
          <Card className="mt-3">
            {error && (
              <p role="alert" className="mb-3 rounded-2xl bg-bad-soft px-3 py-2 text-sm font-semibold text-bad">
                {error}
              </p>
            )}
            {!ready ? (
              <div className="rounded-2xl bg-mid-soft p-3 text-sm">
                Para sacar {pro ? 'lo importante' : 'la receta'} necesitas activar la IA.{' '}
                <button type="button" className="font-semibold underline" onClick={() => navigate('/ajustes')}>
                  Actívala en Ajustes
                </button>
                .
              </div>
            ) : autoTranscript && !manual ? (
              <>
                <p className="text-sm text-muted">{text.trim() ? 'Ya tengo lo que dice el video.' : `Traigo yo solo lo que dice el video y saco ${pro ? 'lo importante' : 'la receta'}.`}</p>
                <Button block className="mt-3" onClick={() => void autoAnalyze()}>
                  <Sparkles size={18} /> {pro ? 'Sacar lo importante' : 'Sacar la receta'}
                </Button>
                <button type="button" className="mt-3 text-sm font-semibold text-primary" onClick={() => setManual(true)}>
                  Prefiero pegar la transcripción o un resumen
                </button>
              </>
            ) : (
              <>
                {!autoTranscript && (
                  <div className="mb-3 rounded-2xl bg-primary-soft p-3 text-sm">
                    <strong>Sin copiar nada:</strong> activa la transcripción automática en{' '}
                    <button type="button" className="font-semibold underline" onClick={() => navigate('/ajustes')}>
                      Ajustes
                    </button>{' '}
                    y bastará con pegar el enlace.
                  </div>
                )}
                <Field label="Lo que dice el video" htmlFor="v-text" hint="Pega la transcripción completa, o un resumen si no la tienes.">
                  <TextArea id="v-text" rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder="Pega aquí la transcripción…" />
                </Field>
                <details className="rounded-2xl bg-surface-2 p-3 text-sm leading-relaxed">
                  <summary className="cursor-pointer font-semibold">¿Cómo copio la transcripción de YouTube?</summary>
                  <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
                    <li>Abre el video en YouTube (en el computador es más fácil).</li>
                    <li>
                      Debajo del video toca <em>«…más»</em> y luego <em>«Mostrar transcripción»</em>.
                    </li>
                    <li>Selecciona todo el texto, cópialo y pégalo aquí.</li>
                  </ol>
                </details>
                <Button block className="mt-3" disabled={text.trim().length < MIN_TEXT} onClick={() => void analyze()}>
                  <Sparkles size={18} /> {pro ? 'Sacar lo importante' : 'Sacar la receta'}
                </Button>
                {autoTranscript && (
                  <button
                    type="button"
                    className="mt-3 text-sm font-semibold text-primary"
                    onClick={() => {
                      setManual(false);
                      setError(undefined);
                    }}
                  >
                    Mejor que lo traiga solo
                  </button>
                )}
              </>
            )}
            {!existing && (
              <Button block variant="secondary" className="mt-3" onClick={() => void save(false)}>
                Guardar sólo el video
              </Button>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted">
              {autoTranscript ? 'El enlace se envía a Supadata para sacar la transcripción, la descripción y la portada, y el texto a Anthropic (Claude) para analizarlo, con tus claves.' : 'El texto y el título se envían a Anthropic (Claude) con tu clave.'} Nada más sale de tu teléfono.
            </p>
          </Card>
        )}
      </div>
    );
  }

  // ───────── Paso 3: revisar ─────────
  const r = result!;
  const setR = (p: Partial<typeof r>) => setResult({ ...r, ...p });
  return (
    <div className="pt-1">
      <BackTitle title="Revisa y guarda" onBack={() => setStep('text')} />
      <p className="text-sm text-muted">Corrige lo que quieras antes de guardar.</p>

      <Card className="mt-3">
        <Field label="Título" htmlFor="r-title">
          <input id="r-title" className={inputClass} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        </Field>
        {pro && (
          <>
        <Field label="Tema" htmlFor="r-topic">
          <select id="r-topic" className={inputClass} value={draft.topic} onChange={(e) => setDraft({ ...draft, topic: e.target.value as VideoTopic })}>
            {VIDEO_TOPICS.map((t) => (
              <option key={t} value={t}>
                {TOPIC_ICON[t]} {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Resumen" htmlFor="r-summary">
          <TextArea id="r-summary" rows={4} value={r.summary} onChange={(e) => setR({ summary: e.target.value })} />
        </Field>
        <p className="mb-1.5 text-sm font-semibold">Lo importante</p>
        <ul className="space-y-1.5">
          {r.keyPoints.map((k, i) => (
            <li key={i} className="flex items-start gap-2 rounded-xl bg-surface-2 p-2 text-sm">
              <span className="flex-1">{k}</span>
              <IconButton label="Quitar" className="size-8 shrink-0 text-muted" onClick={() => setR({ keyPoints: r.keyPoints.filter((_, j) => j !== i) })}>
                <Trash2 size={15} />
              </IconButton>
            </li>
          ))}
        </ul>
          </>
        )}
      </Card>

      {r.recipe && (
        <Card className="mt-3">
          <label className="flex items-start gap-3">
            {pro && <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--primary)]" checked={r.keepRecipe} onChange={(e) => setR({ keepRecipe: e.target.checked })} />}
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 font-bold">
                <ChefHat size={18} className="text-primary" /> {pro ? `Guardar la receta: ${r.recipe.name}` : r.recipe.name}
              </span>
              <span className="block text-sm text-muted">
                {r.recipe.ingredients.length} ingredientes · {r.recipe.steps.length} pasos
                {r.recipe.servings ? ` · ${r.recipe.servings}` : ''}
                {r.recipe.time ? ` · ${r.recipe.time}` : ''}
              </span>
              {(r.recipe.stage || r.recipe.meals) && (
                <span className="block text-sm font-semibold text-primary">
                  {[r.recipe.stage && `${STAGE_ICON[r.recipe.stage]} Etapa: ${STAGE_LABEL[r.recipe.stage].toLowerCase()}`, r.recipe.meals?.map((m) => MEAL_LABEL[m]).join(', ')].filter(Boolean).join(' · ')}
                </span>
              )}
              <span className="mt-1 block text-sm">{r.recipe.ingredients.map((i) => (i.quantity ? `${i.item} (${i.quantity})` : i.item)).join(', ')}</span>
            </span>
            {draft.cover && <img src={draft.cover} alt="" className="aspect-[3/4] w-20 shrink-0 rounded-xl object-cover" />}
          </label>
        </Card>
      )}

      {pro && r.goals.length > 0 && (
        <Card className="mt-3">
          <p className="font-bold">Metas para cumplir ({r.keepGoals.filter(Boolean).length})</p>
          <p className="mb-2 text-sm text-muted">Quita la marca de lo que no quieras agregar a tus metas.</p>
          <ul className="space-y-2">
            {r.goals.map((g, i) => (
              <li key={i}>
                <label className={cx('flex gap-3 rounded-2xl border border-border p-3', r.keepGoals[i] ? 'bg-surface' : 'bg-surface-2 opacity-60')}>
                  <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--primary)]" checked={r.keepGoals[i]} onChange={(e) => setR({ keepGoals: r.keepGoals.map((x, j) => (j === i ? e.target.checked : x)) })} />
                  <span className="min-w-0">
                    <span className="block font-semibold">{g.text}</span>
                    {g.detail && <span className="block text-sm text-muted">{g.detail}</span>}
                    {g.caution && <span className="mt-1 block text-xs text-text">⚠️ Nota de Vitalia (no es del video): {g.caution}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {error && <p className="mt-3 text-sm font-semibold text-bad">{error}</p>}
      <Button block className="mt-4" disabled={busy !== false} onClick={() => void save(true)}>
        {busy === 'save' ? 'Guardando…' : 'Guardar'}
      </Button>
    </div>
  );
}

function BackTitle({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-1">
      <IconButton label="Volver" onClick={onBack} className="-ml-2">
        <ArrowLeft size={22} />
      </IconButton>
      <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
    </div>
  );
}
