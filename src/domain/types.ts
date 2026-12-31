/**
 * Modelo de datos de Vitalia: videos guardados (con su resumen y, si son de
 * cocina, su receta), metas para cumplir, lista de compras, mi rutina y
 * citas médicas. Todo se guarda sólo en el teléfono.
 */

export type ID = string;
export type ThemePref = 'sistema' | 'claro' | 'oscuro';

// ───────── Videos ─────────

export const VIDEO_TOPICS = ['Recetas', 'Alimentación', 'Intestino', 'Sueño', 'Ejercicio', 'Mente y estrés', 'Suplementos', 'Otros'] as const;
export type VideoTopic = (typeof VIDEO_TOPICS)[number];

export interface Ingredient {
  /** Qué es: "Pechuga de pollo", "Aceite de oliva". */
  item: string;
  /** Cuánto, tal como lo dice el video: "2 tazas", "al gusto". */
  quantity?: string;
}

/**
 * Etapa del plan a la que sirve una receta: «volumen» (subir masa muscular,
 * comer de más), «definicion» (bajar grasa, comer de menos) o las dos.
 */
export const RECIPE_STAGES = ['volumen', 'definicion', 'ambas'] as const;
export type RecipeStage = (typeof RECIPE_STAGES)[number];

/** Comida del día para la que sirve una receta (puede servir para varias). */
export const RECIPE_MEALS = ['desayuno', 'almuerzo', 'merienda', 'cena'] as const;
export type RecipeMeal = (typeof RECIPE_MEALS)[number];

export interface Recipe {
  name: string;
  /** "4 porciones" */
  servings?: string;
  /** "30 minutos" */
  time?: string;
  ingredients: Ingredient[];
  steps: string[];
  /** Consejos del video para la receta. */
  tips: string[];
  /** Para qué etapa es; sin dato, la receta aún no está clasificada. */
  stage?: RecipeStage;
  /** Para qué comidas del día sirve (merienda = snack o media tarde). */
  meals?: RecipeMeal[];
  /** Segundo del video en el que empieza esta receta (videos largos con varias recetas). */
  videoStart?: number;
}

export interface Video {
  id: ID;
  url: string;
  /** Id de YouTube (para la miniatura y el reproductor), si es de YouTube. */
  youtubeId?: string;
  /** Id del video en TikTok (los enlaces cortos no lo traen). */
  mediaId?: string;
  /** Portada guardada en el teléfono (data URL), si no es de YouTube. */
  cover?: string;
  title: string;
  channel?: string;
  topic: VideoTopic;
  /** Resumen corto de lo que dice el video. */
  summary?: string;
  /** Lo importante, en frases cortas. */
  keyPoints: string[];
  /** Receta, si el video es de cocina. */
  recipe?: Recipe;
  /** Notas propias. */
  notes?: string;
  /** Lo que dice el video (para analizarlo de nuevo sin volver a transcribir). */
  transcript?: string;
  /** Descripción que escribió el autor (suele traer las cantidades). */
  description?: string;
  favorite: boolean;
  /** Cuándo se analizó con la IA. */
  analyzedAt?: number;
  createdAt: number;
  updatedAt: number;
}

// ───────── Metas ─────────

export const GOAL_CATEGORIES = ['Péptidos', 'Alimentación', 'Suplementos', 'Sueño', 'Respiración y estrés', 'Ejercicio', 'Aparatos', 'Otros hábitos'] as const;
export type GoalCategory = (typeof GOAL_CATEGORIES)[number];

/** Meta o consejo para ir cumpliendo (lo que recomienda un video). */
export interface Goal {
  id: ID;
  /** De dónde sale: título del video o "Mis metas". */
  source: string;
  /** Enlace a la fuente (video), si hay. */
  sourceUrl?: string;
  /** Qué hay que hacer. */
  text: string;
  /** Detalle práctico según el video: cantidad, horario, cómo. */
  detail?: string;
  /** Advertencia de seguridad (no es del video). */
  caution?: string;
  /** Tema para agrupar. */
  category?: GoalCategory;
  done: boolean;
  doneAt?: number;
  order: number;
  createdAt: number;
  updatedAt: number;
}

// ───────── Lista de compras ─────────

export interface ShoppingItem {
  id: ID;
  text: string;
  quantity?: string;
  /** Receta de donde salió. */
  recipeName?: string;
  videoId?: ID;
  done: boolean;
  createdAt: number;
  updatedAt: number;
}

// ───────── Ajustes ─────────

export interface Settings {
  theme: ThemePref;
  /** La persona vio la bienvenida. */
  welcomed: boolean;
}

export interface SettingRow {
  key: 'settings';
  value: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'sistema',
  welcomed: false,
};

// ───────── Mi rutina ─────────

/** Un paso del horario del día. */
export interface RoutineStep {
  id: ID;
  /** Hora de inicio "14:30" (24 h), si la tiene. */
  start?: string;
  /** Hora de fin "15:00", si es un rango. */
  end?: string;
  /** La hora como la escribió la persona: "2:30 p. m.". */
  label: string;
  text: string;
}

/** Una opción de comida (merienda) con sus valores aproximados. */
export interface RoutineMeal {
  id: ID;
  name: string;
  kcal?: number;
  /** Gramos de proteína. */
  protein?: number;
  ingredients: Ingredient[];
}

export interface RoutineNote {
  id: ID;
  title: string;
  text: string;
}

/** Un día marcado en el plan (p. ej. los domingos del mes). */
export interface RoutineDate {
  id: ID;
  /** YYYY-MM-DD */
  date: string;
  text: string;
}

export interface RoutineCheck {
  id: ID;
  text: string;
  done: boolean;
}

/** La rutina personal (una sola, se reemplaza al cargar otra). */
export interface Routine {
  id: 'mi-rutina';
  title: string;
  intro?: string;
  scheduleTitle?: string;
  steps: RoutineStep[];
  mealsTitle?: string;
  mealsIntro?: string;
  meals: RoutineMeal[];
  chosenMealId?: ID;
  mealsFootnote?: string;
  notes: RoutineNote[];
  planTitle?: string;
  planIntro?: string;
  dates: RoutineDate[];
  planNote?: RoutineNote;
  checklistTitle?: string;
  checklist: RoutineCheck[];
  /** Día (YYYY-MM-DD) de los pasos marcados en doneSteps. */
  doneDay?: string;
  doneSteps: ID[];
  createdAt: number;
  updatedAt: number;
}

// ───────── Citas médicas ─────────

/** Una cita médica: con quién o para qué, cuándo y dónde. */
export interface Appointment {
  id: ID;
  /** Con quién o para qué es: "Neumólogo", "Odontología", "Exámenes de sangre". */
  specialty: string;
  /** Nombre del médico, si se sabe. */
  doctor?: string;
  /** Día de la cita (YYYY-MM-DD). Sin fecha: está por agendar. */
  date?: string;
  /** Hora "14:30" (24 h). Sólo si tiene fecha. */
  time?: string;
  /** Clínica, consultorio o dirección. */
  place?: string;
  /** Qué llevar, qué preguntar, número de autorización… */
  notes?: string;
  /** La persona ya fue. */
  done: boolean;
  doneAt?: number;
  createdAt: number;
  updatedAt: number;
}
