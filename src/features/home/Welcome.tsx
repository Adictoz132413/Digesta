/** Bienvenida (una vez): qué es Vitalia y cómo se usa. */
import { ChefHat, ListChecks, PlaySquare, Share2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, Sheet } from '@/components/ui';

export function Welcome({ onClose }: { onClose: () => void }) {
  return (
    <Sheet
      open
      size="auto"
      onOpenChange={(o) => !o && onClose()}
      title="Bienvenido a Vitalia"
      description="DIGESTA ahora es Vitalia: tu app para vivir más sano con los videos que te llaman la atención."
      footer={
        <Button block onClick={onClose}>
          Empezar
        </Button>
      }
    >
      <ul className="space-y-4 py-2">
        <Item icon={<PlaySquare size={22} />} title="Guarda videos">
          Pega el enlace de un video de YouTube, o compártelo desde la app de YouTube con «Compartir → Vitalia».
        </Item>
        <Item icon={<ListChecks size={22} />} title="Convierte consejos en metas">
          Pega la transcripción y la IA saca lo importante y lo vuelve metas para ir tachando.
        </Item>
        <Item icon={<ChefHat size={22} />} title="Guarda recetas">
          De los videos de cocina saco los ingredientes, las cantidades y los pasos, con lista de compras.
        </Item>
        <Item icon={<Share2 size={22} />} title="Todo queda en tu teléfono">
          Tus metas de los videos del Dr. Norwitz siguen aquí. Haz copias de seguridad desde Ajustes.
        </Item>
      </ul>
      <p className="pb-2 text-xs leading-relaxed text-muted">Vitalia organiza lo que dicen los videos; no reemplaza el consejo de un profesional de la salud. Ante suplementos, péptidos o cambios fuertes de alimentación, consulta con tu médico.</p>
    </Sheet>
  );
}

function Item({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">{icon}</span>
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block text-sm text-muted">{children}</span>
      </span>
    </li>
  );
}
