/**
 * Listas de metas listas para agregar con un toque (consejos de videos que la
 * persona pidió seguir). Cada acción respeta lo que dice la fuente; las
 * advertencias informan, no prohíben.
 */
import { PINEALON_CAUTION, type GoalInput } from '@/db/goals';
import type { VideoTopic } from '@/domain/types';

export interface GoalPreset {
  source: string;
  sourceUrl: string;
  /** De dónde salió el contenido de la lista. */
  basis: string;
  /** Datos del video para la biblioteca (sólo lo que dice el video). */
  video: { channel: string; topic: VideoTopic; summary: string; keyPoints: string[] };
  items: Omit<GoalInput, 'source' | 'sourceUrl'>[];
}

const NOT_APPROVED = 'No está aprobado como medicamento: se vende como «producto de investigación», sin dosis establecida en personas y con pureza variable según el vendedor.';

export const GOAL_PRESETS: GoalPreset[] = [
  {
    source: 'Dr. Norwitz · Sanar el intestino en 30 días',
    sourceUrl: 'https://www.youtube.com/watch?v=ndEfyeoq95w',
    basis: 'Resumen del video «How To Heal 20 Years of Gut Damage in 30 Days».',
    video: {
      channel: 'Nick Norwitz MD PhD',
      topic: 'Intestino',
      summary:
        'El Dr. Norwitz, que tuvo enfermedad inflamatoria intestinal, cuenta su enfoque para recuperar la salud del intestino: herramientas gratis (respiración y horario para comer), principios de alimentación (fermentados antes que fibra) y un grupo de péptidos.',
      keyPoints: [
        'El «suspiro fisiológico» activa el nervio vago y ayuda a producir mucina que nutre las bacterias del intestino.',
        'Dejar 12 horas sin comer y no comer 3 horas antes de dormir le da tiempo al intestino para repararse.',
        'Los fermentados (chucrut, kimchi y kéfir, mejor de oveja o cabra) bajan la inflamación de forma más constante que la fibra.',
        'En enfermedad inflamatoria intestinal grave, las dietas sin fibra han dado buenos resultados en muchos pacientes.',
        'Algunos probióticos podrían ayudar a atrapar microplásticos en el intestino.',
        'Péptidos: BPC-157 (en ayunas) para reparar el revestimiento, larazotida (15 min antes de comer) contra la permeabilidad y KPV contra la inflamación.',
      ],
    },
    items: [
      {
        text: 'Hacer el «suspiro fisiológico»',
        category: 'Respiración y estrés',
        detail: 'Una inhalación profunda, luego otra inhalación corta y una exhalación lenta. Según el video activa el nervio vago y ayuda a producir mucina que nutre las bacterias intestinales (min. 3:05).',
      },
      { text: 'Dejar 12 horas seguidas sin comer cada día', category: 'Alimentación', detail: 'Alimentación con tiempo restringido para que el intestino se repare (min. 6:43).' },
      { text: 'No comer en las 3 horas antes de dormir', category: 'Alimentación', detail: 'Min. 6:43.' },
      {
        text: 'Priorizar alimentos fermentados: chucrut, kimchi y kéfir',
        category: 'Alimentación',
        detail:
          'Chucrut, kimchi y kéfir; el kéfir, especialmente de oveja o de cabra. Según el video conviene priorizarlos sobre la fibra porque bajan la inflamación de forma más constante (min. 7:32).',
      },
      {
        text: 'Considerar una dieta sin fibra (sólo en enfermedad inflamatoria intestinal grave)',
        category: 'Alimentación',
        detail: 'El video lo menciona para casos graves de EII (min. 9:32).',
        caution: 'Quitar la fibra sin indicación puede empeorar el estreñimiento y la microbiota. Hazlo sólo con tu médico o nutricionista.',
      },
      {
        text: 'Tomar los probióticos específicos que recomienda',
        category: 'Suplementos',
        detail:
          'Según el video, ciertos probióticos podrían ayudar a atrapar microplásticos en el intestino (min. 10:52). El resumen no dice cuáles.',
      },
      {
        text: 'Comprar BPC-157',
        category: 'Péptidos',
        detail: 'Péptido para reparar tejidos y el revestimiento intestinal (min. 13:32).',
        caution: `${NOT_APPROVED} En EE. UU. la FDA lo puso en la lista de sustancias con posibles riesgos de seguridad y la Agencia Mundial Antidopaje lo prohíbe. Consúltalo con un médico.`,
      },
      { text: 'Tomar BPC-157 con el estómago vacío', category: 'Péptidos', detail: 'El resumen no indica dosis ni por cuánto tiempo.' },
      {
        text: 'Comprar larazotida',
        category: 'Péptidos',
        detail: 'Según el video, bloquea la señal de la zonulina y protege contra la permeabilidad intestinal (min. 14:03).',
        caution: 'Es un fármaco experimental, no aprobado en ningún país; su estudio grande en celiaquía se suspendió por falta de eficacia. Lo que se vende en internet es «producto de investigación». Consúltalo con un médico.',
      },
      { text: 'Tomar larazotida 15 minutos antes de cada comida', category: 'Péptidos', detail: 'El resumen no indica dosis.' },
      {
        text: 'Comprar KPV',
        category: 'Péptidos',
        detail: 'Péptido que, según el video, entra a las células intestinales inflamadas y reduce la inflamación (min. 15:35).',
        caution: `${NOT_APPROVED} La evidencia es de laboratorio y animales. Consúltalo con un médico.`,
      },
      { text: 'Tomar KPV', category: 'Péptidos', detail: 'El resumen no indica dosis ni horario.' },
    ],
  },
  {
    source: 'Dr. Norwitz · Dormir mejor (calidad antes que horas)',
    sourceUrl: 'https://www.youtube.com/watch?v=cgnfJtLc_pY',
    basis: 'Transcripción del video «How Much Sleep Do You Really Need?».',
    video: {
      channel: 'Nick Norwitz MD PhD',
      topic: 'Sueño',
      summary:
        'Importa más la calidad del sueño que las horas: se puede sacar más de 6 horas que de 8. El sueño profundo «lava» el cerebro (sistema glinfático) y el REM consolida la memoria y procesa las emociones. Da herramientas para mejorar los dos.',
      keyPoints: [
        'Base: horario de sueño constante, sol en la mañana y poca luz brillante en la noche.',
        'Magnesio L-treonato: 1 a 2 g, de 30 a 60 minutos antes de dormir, para el sueño profundo.',
        'Dormir de lado: en roedores mejora la limpieza del cerebro; en personas no está probado.',
        'Luz y sonido a 40 Hz (ritmo gamma): en ratones ayudó a limpiar el cerebro; en personas sólo hay estudios de seguridad.',
        'Pinealon: péptido de tres aminoácidos que, según él, mejora el sueño REM; lo toma por boca.',
        'No obsesionarse con medir el sueño: controla lo que puedes controlar.',
      ],
    },
    items: [
      { text: 'Mantener un horario de sueño constante', category: 'Sueño', detail: 'Min. 8:40.' },
      { text: 'Tomar sol en la mañana', category: 'Sueño', detail: 'Min. 8:40.' },
      { text: 'Reducir la luz brillante en la noche', category: 'Sueño', detail: 'Min. 8:40.' },
      { text: 'Comprar magnesio L-treonato', category: 'Suplementos', detail: 'La forma de magnesio que, según el video, entra mejor al cerebro (min. 9:02).' },
      {
        text: 'Tomar 1 a 2 g de magnesio L-treonato 30 a 60 minutos antes de dormir',
        category: 'Suplementos',
        detail: 'Dosis del video: 1 a 2 g, de 30 a 60 minutos antes de dormir (min. 10:45).',
        caution: 'Si tienes enfermedad de los riñones, consúltalo antes. Sepáralo unas 2 horas de antibióticos como tetraciclinas o quinolonas y de medicamentos para la tiroides o la osteoporosis.',
      },
      { text: 'Dormir de lado', category: 'Sueño', detail: 'En roedores, de lado el cerebro se «limpia» mejor durante el sueño; en personas no está probado (min. 11:49).' },
      {
        text: 'Comprar un dispositivo de luz y sonido a 40 Hz',
        category: 'Aparatos',
        detail: 'Estimulación «gamma» que en ratones ayudó al cerebro a limpiarse. Él deja ejemplos de aparatos en la descripción y en su boletín (min. 15:14).',
        caution: 'Las luces que parpadean pueden provocar convulsiones en personas con epilepsia o fotosensibilidad. En humanos sólo hay estudios de seguridad; el beneficio está demostrado en animales.',
      },
      { text: 'Usar la luz y el sonido a 40 Hz', category: 'Aparatos', detail: 'El video no da horario ni duración.' },
      {
        text: 'Comprar el péptido pinealon',
        category: 'Péptidos',
        detail: 'Para mejorar el sueño REM. Marca que usa él: Your Protocols (dice tener código de descuento) (min. 16:02 y 17:12).',
        caution: PINEALON_CAUTION,
      },
      { text: 'Tomar pinealon por vía oral', category: 'Péptidos', detail: 'El video no da dosis ni horario.' },
      {
        text: 'No obsesionarte con medir el sueño',
        category: 'Sueño',
        detail: 'Si el anillo o la app de sueño te estresa, úsala menos: controla lo que puedes controlar (min. 11:10 y 18:16).',
      },
    ],
  },
  {
    source: 'Dr. Norwitz · El nervio vago contra la inflamación',
    sourceUrl: 'https://www.youtube.com/watch?v=uSJxTYX8YBA',
    basis: 'Transcripción del video «The Gut Health Trick I Wish I Knew 10 Years Ago».',
    video: {
      channel: 'Nick Norwitz MD PhD',
      topic: 'Mente y estrés',
      summary:
        'El nervio vago conecta el cerebro con el intestino y funciona como un regulador de la inflamación. El estrés baja su actividad y empeora la inflamación intestinal; activarlo la calma. Da tres herramientas para usarlo a tu favor.',
      keyPoints: [
        'En ratones con colitis, el estrés volvió mortal la inflamación; estimular el nervio vago la revirtió.',
        'Un estimulador del nervio vago fue aprobado por la FDA en 2025 para artritis reumatoide (implante).',
        'Respirar con exhalación larga («suspiro cíclico») activa el nervio vago y calma el cuerpo.',
        'Reducir el estrés es una terapia seria para el intestino, no un cliché.',
        'Hay estimuladores externos para la oreja o el cuello; él probó el Pulsetto.',
      ],
    },
    items: [
      {
        text: 'Hacer unos minutos de «suspiro cíclico»',
        category: 'Respiración y estrés',
        detail: 'Doble inhalación por la nariz y una exhalación larga y lenta por la boca. Alargar la exhalación activa el nervio vago y calma el sistema nervioso (min. 13:13).',
      },
      {
        text: 'Tratar la reducción del estrés como terapia para el intestino',
        category: 'Respiración y estrés',
        detail: 'Date permiso de hacer actividades que te relajen y que disfrutes. Según el video, el estrés baja el tono vagal y empeora la inflamación intestinal (min. 15:07).',
      },
      {
        text: 'Comprar un estimulador no invasivo del nervio vago',
        category: 'Aparatos',
        detail: 'Aparatos que se ponen en la oreja o el cuello y dan pulsos eléctricos suaves. Él probó el Pulsetto, que va alrededor del cuello (min. 16:02).',
        caution:
          'Si tienes marcapasos u otro implante eléctrico, problemas del ritmo del corazón o epilepsia, o estás en embarazo, consúltalo antes. La aprobación de la FDA que menciona el video es para un implante en artritis reumatoide, no para estos aparatos externos.',
      },
      { text: 'Usar el estimulador del nervio vago', category: 'Aparatos', detail: 'Él dice sentirse más tranquilo y con menos hinchazón unos 7 minutos después de encenderlo. El video no da horario ni duración.' },
      {
        text: 'Observar cómo responde tu cuerpo a cada cambio',
        category: 'Otros hábitos',
        detail: '«La salud es un experimento N=1»: mantente curioso sobre tu propio cuerpo (min. 16:02).',
      },
    ],
  },
];

/** Textos anteriores de las listas: si una meta guardada todavía los tiene, se actualiza al abrir la app. */
export const PREVIOUS_DETAILS: Record<string, string[]> = {
  'Dejar 12 horas seguidas sin comer cada día': ['Alimentación con tiempo restringido para que el intestino se repare (min. 6:43). Puedes llevarlo en la sección de ayuno.'],
  'Priorizar alimentos fermentados: chucrut, kimchi y kéfir': ['Mejor kéfir de oveja o de cabra. Según el video reducen la inflamación de forma más constante que la fibra (min. 7:32).', 'Chucrut (repollo fermentado) y kimchi: sin pasteurizar, de la nevera del supermercado, que diga «fermentado naturalmente» o «cultivos vivos»; no sirven los de lata ni los encurtidos en vinagre. Porción: ¼ de taza. Kéfir: mejor de leche de oveja o de cabra; porción: 1 taza (250 ml). Según el video bajan la inflamación de forma más constante que la fibra (min. 7:32). El estudio de Stanford de 2021 que muestra esto llegó a unas 6 porciones de fermentados al día (también yogur con cultivos vivos y kombucha), subiendo poco a poco durante varias semanas.'],
  'Tomar los probióticos específicos que recomienda': ['Según el video podrían ayudar a atrapar microplásticos en el intestino. El resumen no dice cuáles: revisa el nombre de la cepa en el min. 10:52.', 'Según el video ayudarían a atrapar microplásticos en el intestino (min. 10:52). El resumen no nombra la cepa; lo más probable es que hable de Lacticaseibacillus paracasei DT66 y Lactiplantibacillus plantarum DT88, las del estudio de 2025 (empresa Bluepha) que en ratones atraparon microplásticos y aumentaron su salida en las heces. Confírmalo en el video antes de comprar: busca en la etiqueta la cepa exacta (DT66 o DT88), no sólo la especie.'],
  'Mantener un horario de sueño constante': ['Acostarte y levantarte a la misma hora todos los días (min. 8:40).'],
  'Tomar 1 a 2 g de magnesio L-treonato 30 a 60 minutos antes de dormir': ['Es el peso del compuesto, no del magnesio puro (min. 10:45).'],
  'Observar cómo responde tu cuerpo a cada cambio': ['«La salud es un experimento N=1»: mantente curioso sobre tu propio cuerpo. Puedes anotar en DIGESTA cómo te sientes al empezar cada hábito (min. 16:02).'],
};

/** Advertencias anteriores que se reemplazan al abrir la app. */
export const PREVIOUS_CAUTIONS: Record<string, string[]> = {
  'Considerar una dieta sin fibra (sólo en enfermedad inflamatoria intestinal grave)': ['Quitar la fibra sin indicación puede empeorar el estreñimiento y la microbiota. Hazlo sólo con tu médico o nutricionista, y anota cómo te va en el diario.'],
};
