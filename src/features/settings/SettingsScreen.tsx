/** Ajustes: apariencia, IA, copia de seguridad, privacidad, actualización y borrado. */
import { Download, Lock, RefreshCw, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { exportBackupJson, importBackup, parseBackup } from '@/db/backup';
import type { BackupFile } from '@/db/schemas';
import { updateSettings, wipeAll } from '@/db/repo';
import { formatDateTime, todayKey } from '@/domain/dates';
import type { Settings, ThemePref } from '@/domain/types';
import { downloadText, readFileText } from '@/lib/download';
import { EDITIONS_ON, usePro } from '@/lib/edition';
import { useSettings } from '@/lib/hooks';
import { navigate } from '@/lib/router';
import { BUILD_TIME, checkForAppUpdate } from '@/lib/appUpdate';
import { Button, Card, SectionTitle, Segmented, errorMessage, useConfirm, useToast } from '@/components/ui';
import { AiSection } from './AiSection';
import { ProSection } from './ProSection';
import { TranscriptSection } from './TranscriptSection';

export function SettingsScreen() {
  const settings = useSettings();
  const pro = usePro();
  const toast = useToast();
  const save = async (patch: Partial<Settings>) => {
    try {
      await updateSettings(patch);
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    }
  };
  return (
    <div className="pt-1">
      <h1 className="text-2xl font-extrabold tracking-tight">Ajustes</h1>
      <p className="text-sm text-muted">Inteligencia artificial, copias de seguridad y preferencias.</p>

      <AiSection />
      <TranscriptSection />

      <SectionTitle>Apariencia</SectionTitle>
      <Card>
        <p className="mb-2 text-sm font-semibold">Tema</p>
        <Segmented<ThemePref>
          label="Tema"
          value={settings.theme}
          onChange={(theme) => save({ theme })}
          options={[
            { value: 'sistema', label: 'Sistema' },
            { value: 'claro', label: 'Claro' },
            { value: 'oscuro', label: 'Oscuro' },
          ]}
        />
      </Card>

      {EDITIONS_ON && <ProSection />}
      <BackupSection />
      <PrivacySection />
      <DangerSection />

      <SectionTitle>Acerca de</SectionTitle>
      <Card>
        <p className="font-bold">Vitalia</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          {pro ? 'Guarda los videos que te llaman la atención y conviértelos en metas y recetas.' : 'Convierte los videos de cocina que te gustan en recetas.'} Vitalia organiza lo que dicen los videos; no reemplaza el consejo de un profesional de la salud.
        </p>
        <UpdateButton />
      </Card>
    </div>
  );
}

function UpdateButton() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const built = BUILD_TIME ? formatDateTime(new Date(BUILD_TIME).getTime()) : '';
  const run = async () => {
    setBusy(true);
    try {
      const r = await checkForAppUpdate();
      if (r === 'actualizando') toast('Instalando la versión nueva… la app se recargará.');
      else if (r === 'al_dia') toast('Ya tienes la última versión.');
      else if (r === 'sin_conexion') toast('Sin conexión: conéctate a internet para buscar actualizaciones.', { tone: 'error' });
      else toast('Esta vista no tiene la app instalada; recarga la página para actualizar.', { tone: 'info' });
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-4 border-t border-border pt-4">
      <Button variant="soft" block onClick={run} disabled={busy}>
        <RefreshCw size={18} className={busy ? 'animate-spin' : ''} /> {busy ? 'Buscando…' : 'Buscar actualización'}
      </Button>
      <p className="mt-2 text-center text-xs text-muted">{built ? `Versión instalada: ${built} · ` : ''}Tus datos no se pierden al actualizar.</p>
    </div>
  );
}

function BackupSection() {
  const toast = useToast();
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<{ text: string; parsed: BackupFile; name: string }>();
  const [error, setError] = useState<string>();

  const exportJson = async () => {
    setBusy(true);
    try {
      const json = await exportBackupJson();
      downloadText(`vitalia-respaldo-${todayKey()}.json`, json, 'application/json');
      toast('Copia descargada');
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };
  const pick = async (f?: File) => {
    setError(undefined);
    setPending(undefined);
    if (!f) return;
    try {
      const text = await readFileText(f);
      setPending({ text, parsed: parseBackup(text), name: f.name });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };
  const run = async (mode: 'replace' | 'merge') => {
    if (!pending) return;
    if (mode === 'replace' && !(await confirm({ title: 'Reemplazar todo', message: 'Se borrará lo que tienes en este teléfono y se restaurará la copia seleccionada. No se puede deshacer.', confirmLabel: 'Reemplazar', danger: true }))) return;
    setBusy(true);
    try {
      const s = await importBackup(pending.text, mode);
      toast(`Importado: ${s.videos} videos, ${s.goals} metas, ${s.shopping} cosas por comprar${s.appointments ? `, ${s.appointments} ${s.appointments === 1 ? 'cita' : 'citas'}` : ''}`);
      setPending(undefined);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const d = pending?.parsed.data;

  return (
    <>
      <SectionTitle>Copia de seguridad</SectionTitle>
      <Card>
        <p className="mb-3 text-sm text-muted">Guarda tus videos, recetas, notas, metas, citas médicas y lista de compras en un archivo. Guárdalo en un lugar seguro. Las claves de la IA y de Supadata no se incluyen.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={exportJson} disabled={busy}>
            <Download size={18} /> Exportar
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Upload size={18} /> Importar
          </Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="Seleccionar copia de seguridad" onChange={(e) => pick(e.target.files?.[0])} />
        {error && (
          <p role="alert" className="mt-3 rounded-2xl bg-bad-soft px-4 py-3 text-sm font-semibold text-bad">
            {error}
          </p>
        )}
        {pending && d && (
          <div className="animate-fade mt-3 rounded-2xl border border-border bg-surface-2 p-3 text-sm">
            <p className="font-semibold">{pending.name}</p>
            <p className="text-muted">Creada el {formatDateTime(Date.parse(pending.parsed.exportedAt) || 0)}</p>
            <p className="mt-1">
              {d.videos.length} videos · {d.goals.length} metas · {d.shopping.length} cosas por comprar
              {d.appointments?.length ? ` · ${d.appointments.length} ${d.appointments.length === 1 ? 'cita' : 'citas'}` : ''}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button size="sm" variant="secondary" onClick={() => run('merge')} disabled={busy}>
                Combinar
              </Button>
              <Button size="sm" variant="danger" onClick={() => run('replace')} disabled={busy}>
                Reemplazar todo
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted">«Combinar» agrega lo nuevo y conserva la versión más reciente de lo repetido. «Reemplazar» borra lo actual.</p>
            <button type="button" className="mt-2 text-xs font-semibold text-primary" onClick={() => setPending(undefined)}>
              Cancelar
            </button>
          </div>
        )}
      </Card>
    </>
  );
}

function PrivacySection() {
  return (
    <>
      <SectionTitle>Privacidad</SectionTitle>
      <Card>
        <div className="flex gap-3">
          <Lock className="mt-0.5 shrink-0 text-good" size={22} />
          <ul className="list-disc space-y-1 pl-4 text-sm leading-relaxed text-muted">
            <li>Tus videos, metas, recetas, notas y citas médicas se guardan sólo en este teléfono. No hay cuentas, publicidad ni rastreadores.</li>
            <li>Para mostrar el título y la miniatura de un video, la app consulta a YouTube; el reproductor usa el modo de privacidad mejorada de YouTube.</li>
            <li>Los videos de TikTok e Instagram se ven dentro de la app con el reproductor de cada una: sólo se carga cuando lo tocas, y ahí aplican sus propias reglas de privacidad.</li>
            <li>Si usas la IA, el texto del video (lo que dice y su descripción) se envía a Anthropic (Claude) con tu clave.</li>
            <li>Si usas la transcripción automática, el enlace del video se envía a Supadata con tu clave; la portada se descarga de la plataforma y se guarda en tu teléfono.</li>
          </ul>
        </div>
        <div className="mt-4 flex gap-3 border-t border-border pt-4">
          <ShieldAlert className="mt-0.5 shrink-0 text-mid" size={22} />
          <p className="text-sm leading-relaxed text-muted">Si borras los datos del navegador o pierdes el teléfono, lo guardado se pierde si no tienes copia de seguridad. Quien tenga tu teléfono desbloqueado puede abrir la app.</p>
        </div>
      </Card>
    </>
  );
}

function DangerSection() {
  const toast = useToast();
  const confirm = useConfirm();
  const wipe = async () => {
    const ok = await confirm({
      title: 'Borrar todo',
      message: (
        <>
          Se eliminarán de forma permanente tus videos, recetas, notas, metas, citas médicas y lista de compras de este teléfono. <strong>No se puede deshacer.</strong> Considera exportar una copia de seguridad antes.
        </>
      ),
      confirmLabel: 'Borrar todo',
      danger: true,
      typeToConfirm: 'BORRAR',
    });
    if (!ok) return;
    try {
      await wipeAll();
      toast('Todo fue eliminado');
      navigate('/inicio');
    } catch (e) {
      toast(errorMessage(e), { tone: 'error' });
    }
  };
  return (
    <>
      <SectionTitle>Zona de peligro</SectionTitle>
      <Card className="border-bad/40">
        <p className="text-sm text-muted">Elimina todo lo guardado en este teléfono. Te pediremos escribir BORRAR para confirmar.</p>
        <Button variant="danger" block className="mt-3" onClick={wipe}>
          <Trash2 size={18} /> Borrar todo
        </Button>
      </Card>
    </>
  );
}
