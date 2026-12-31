/**
 * IA (Claude, de Anthropic) con la clave de la persona — opcional.
 *
 * Sólo se envía el texto del video (transcripción, título y descripción). Nada más sale del teléfono. La clave se guarda sólo en
 * este dispositivo y no va en las copias de seguridad.
 */
import type { GoalCategory, RecipeMeal, RecipeStage, VideoTopic } from '@/domain/types';

export type AiModel = 'claude-opus-5-5';

export interface AiPrefs {
  enabled: boolean;
  apiKey: string;
  model: AiModel;
}

export const AI_MODELS: { value: AiModel; label: string; description: string }[] = [
  { value: 'claude-opus-5-5', label: 'Claude Opus 5.5', description: 'La más precisa. Un video de 15 minutos cuesta aprox. 5 a 15 centavos de dólar.' },
];

// Se conserva la clave de cuando la app se llamaba DIGESTA, para no pedirla de nuevo.
const AI_KEY = 'digesta:ia';
export const DEFAULT_AI_PREFS: AiPrefs = { enabled: false, apiKey: '', model: 'claude-opus-5-5' };

export function readAiPrefs(): AiPrefs {
  try {
    const p = { ...DEFAULT_AI_PREFS, ...JSON.parse(localStorage.getItem(AI_KEY) ?? '{}') } as AiPrefs;
    if (!AI_MODELS.some((m) => m.value === p.model)) p.model = DEFAULT_AI_PREFS.model;
    return p;
  } catch {
    return DEFAULT_AI_PREFS;
  }
}

export function writeAiPrefs(p: AiPrefs) {
  try {
    localStorage.setItem(AI_KEY, JSON.stringify(p));
  } catch {
    /* sin almacenamiento */
  }
}

export function aiReady(p: AiPrefs = readAiPrefs()): boolean {
  return p.enabled && p.apiKey.trim().length > 20;
}

export class AiError extends Error {
  constructor(
    message: string,
    readonly code: 'clave' | 'saldo' | 'limite' | 'red' | 'rechazo' | 'formato' | 'otro',
  ) {
    super(message);
  }
}

/** Lo que la IA saca de un video. */
export interface VideoAnalysis {
  /** Título corto en español. */
  title: string;
  topic: VideoTopic;
  summary: string;
  keyPoints: string[];
  goals: { text: string; detail?: string; caution?: string; category: GoalCategory }[];
  recipe?: {
    name: string;
    servings?: string;
    time?: string;
    ingredients: { item: string; quantity?: string }[];
    steps: string[];
    tips: string[];
    /** Etapa para la que el video presenta la receta, si lo dice. */
    stage?: RecipeStage;
    /** Comidas del día para las que el video presenta la receta, si lo dice. */
    meals?: RecipeMeal[];
  };
}

/** Lo que se sabe del video y se manda a analizar. */
export interface AnalyzeInput {
  title?: string;
  channel?: string;
  /** Transcripción o resumen; puede faltar si el video no tiene voz. */
  text: string;
  /** Descripción que escribió el autor. */
  description?: string;
  /** Versión de recetas: sólo interesa la receta. */
  recipeOnly?: boolean;
}

async function client() {
  try {
    return await import('./client');
  } catch {
    throw new AiError('Sin conexión con la IA.', 'red');
  }
}

/** Analiza la transcripción (o resumen) de un video. Lanza AiError si no se pudo. */
export async function analyzeVideo(input: AnalyzeInput, prefs: AiPrefs = readAiPrefs()): Promise<VideoAnalysis> {
  return (await client()).callAnalyze(input, prefs);
}

/** Prueba la clave con un texto corto. */
export async function testAi(prefs: AiPrefs): Promise<string> {
  const a = await analyzeVideo({ title: 'Prueba', text: 'Hoy les enseño a hacer arepas: 2 tazas de harina de maíz, 2 tazas de agua tibia y una pizca de sal. Amasen 3 minutos, formen las arepas y ásenlas 5 minutos por lado.' }, prefs);
  return a.recipe ? `Funciona. Entendí la receta: ${a.recipe.name.toLowerCase()} (${a.recipe.ingredients.length} ingredientes).` : 'Funciona.';
}

/** Lo que la IA saca de la rutina que escribio la persona. */
export interface RoutineDraft {
  title: string;
  intro?: string;
  scheduleTitle?: string;
  steps: { start?: string; end?: string; label: string; text: string }[];
  mealsTitle?: string;
  mealsIntro?: string;
  meals: { name: string; kcal?: number; protein?: number; ingredients: { item: string; quantity?: string }[] }[];
  /** Posicion de la opcion elegida, si la rutina dice cual. */
  chosenMeal?: number;
  mealsFootnote?: string;
  notes: { title: string; text: string }[];
  planTitle?: string;
  planIntro?: string;
  dates: { date: string; text: string }[];
  planNote?: { title: string; text: string };
  checklistTitle?: string;
  checklist: string[];
}

/** La rutina en texto pegado o en un PDF (base64, sin el prefijo data:). */
export interface RoutineInput {
  text?: string;
  pdfBase64?: string;
}

/** Ordena la rutina con la IA. Lanza AiError si no se pudo. */
export async function readRoutine(input: RoutineInput, prefs: AiPrefs = readAiPrefs(), today = new Date()): Promise<RoutineDraft> {
  return (await client()).callRoutine(input, prefs, today);
}
