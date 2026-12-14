/** Transcripción automática (Supadata): pegar sólo el enlace del video. */
import { ExternalLink, Eye, EyeOff, Link2 } from 'lucide-react';
import { useState } from 'react';
import { readTranscriptPrefs, testTranscript, TranscriptError, transcriptReady, writeTranscriptPrefs, type TranscriptPrefs } from '@/lib/transcript';
import { Button, Card, SectionTitle, cx, inputClass } from '@/components/ui';

export function TranscriptSection() {
  const [prefs, setPrefs] = useState<TranscriptPrefs>(readTranscriptPrefs);
  const [show, setShow] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string }>();
  const update = (p: Partial<TranscriptPrefs>) => {
    const next = { ...prefs, ...p };
    setPrefs(next);
    writeTranscriptPrefs(next);
    setResult(undefined);
  };
  const ok = transcriptReady(prefs);

  return (
    <>
      <SectionTitle>Transcripción automática</SectionTitle>
      <Card>
        <div className="flex gap-3">
          <Link2 className="mt-0.5 shrink-0 text-primary" size={22} />
          <p className="text-sm leading-relaxed text-muted">
            Pega sólo el enlace y Vitalia trae lo que dice el video, su descripción (ahí suelen estar las cantidades) y la foto. Funciona con <strong className="text-text">YouTube</strong> (cortos y largos), <strong className="text-text">TikTok</strong>,{' '}
            <strong className="text-text">Instagram</strong>, X y Facebook. Si el video no tiene subtítulos, se transcribe el audio con IA.
          </p>
        </div>

        <ol className="mt-3 list-decimal space-y-1 rounded-2xl bg-surface-2 p-3 pl-8 text-sm leading-relaxed text-muted">
          <li>
            Crea una cuenta gratis en{' '}
            <a className="inline-flex items-center gap-0.5 font-semibold text-primary underline" href="https://dash.supadata.ai" target="_blank" rel="noreferrer noopener">
              supadata.ai <ExternalLink size={11} />
            </a>{' '}
            (no pide tarjeta).
          </li>
          <li>
            En el panel, copia tu <em>API key</em> y pégala aquí.
          </li>
        </ol>

        <label className="mt-3 block text-sm font-semibold" htmlFor="sd-key">
          Clave de Supadata
        </label>
        <div className="relative mt-1">
          <input
            id="sd-key"
            type={show ? 'text' : 'password'}
            className={cx(inputClass, 'pr-12 font-mono text-sm')}
            placeholder="sd_…"
            autoComplete="off"
            spellCheck={false}
            value={prefs.apiKey}
            onChange={(e) => update({ apiKey: e.target.value.trim() })}
          />
          <button type="button" aria-label={show ? 'Ocultar clave' : 'Mostrar clave'} onClick={() => setShow(!show)} className="absolute right-2 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-muted">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          El plan gratis trae 100 créditos al mes: un video con subtítulos gasta 2 (la transcripción y la descripción); uno sin subtítulos gasta 2 por minuto y 1 más. Sólo se envía el enlace del video. La clave se guarda sólo en este teléfono.
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={!ok || testing}
            onClick={async () => {
              setTesting(true);
              setResult(undefined);
              try {
                const r = await testTranscript(prefs);
                setResult({ ok: true, text: `Funciona. Llevas ${r.used} de ${r.max} créditos este mes${r.plan ? ` (plan ${r.plan})` : ''}.` });
              } catch (e) {
                setResult({ ok: false, text: e instanceof TranscriptError ? e.message : 'No se pudo conectar.' });
              } finally {
                setTesting(false);
              }
            }}
          >
            {testing ? 'Probando…' : 'Probar conexión'}
          </Button>
          {prefs.apiKey && (
            <Button size="sm" variant="ghost" onClick={() => update({ apiKey: '' })}>
              Borrar clave
            </Button>
          )}
        </div>
        {result && <p className={cx('mt-2 text-sm font-medium', result.ok ? 'text-good' : 'text-bad')}>{result.text}</p>}
      </Card>
    </>
  );
}
