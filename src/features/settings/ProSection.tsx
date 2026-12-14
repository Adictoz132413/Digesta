/** Vitalia Pro: qué trae y activación con código. */
import { Crown } from 'lucide-react';
import { useState } from 'react';
import { seedStarterContent } from '@/db/seed';
import { activatePro, usePro } from '@/lib/edition';
import { Button, Card, SectionTitle, errorMessage, inputClass, useToast } from '@/components/ui';

export function ProSection() {
  const pro = usePro();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const activate = async () => {
    setBusy(true);
    setError(undefined);
    try {
      if (!(await activatePro(code))) {
        setError('Ese código no es válido. Revísalo.');
        return;
      }
      await seedStarterContent().catch(() => undefined);
      setCode('');
      toast('Vitalia Pro activada');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SectionTitle>Vitalia Pro</SectionTitle>
      <Card>
        <div className="flex gap-3">
          <Crown className="mt-0.5 shrink-0 text-primary" size={22} />
          <div className="text-sm leading-relaxed text-muted">
            {pro ? (
              <p>
                <strong className="text-text">Tienes Vitalia Pro.</strong> Además de las recetas: resumen de cualquier video de salud, metas para cumplir y tu biblioteca por temas.
              </p>
            ) : (
              <p>Además de las recetas, Pro resume cualquier video de salud (sueño, ejercicio, intestino…), convierte los consejos en metas para tachar y ordena tu biblioteca por temas.</p>
            )}
          </div>
        </div>
        {!pro && (
          <form
            className="mt-3"
            onSubmit={(e) => {
              e.preventDefault();
              void activate();
            }}
          >
            <label className="block text-sm font-semibold" htmlFor="pro-code">
              Código de activación
            </label>
            <div className="mt-1 flex gap-2">
              <input id="pro-code" className={inputClass} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} />
              <Button type="submit" disabled={!code.trim() || busy}>
                Activar
              </Button>
            </div>
            {error && (
              <p role="alert" className="mt-2 text-sm font-semibold text-bad">
                {error}
              </p>
            )}
          </form>
        )}
      </Card>
    </>
  );
}
