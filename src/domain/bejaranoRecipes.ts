/**
 * Recetas de los shorts del canal BejaranoFit que la persona pidió guardar
 * para su semana: meriendas (medias tardes) para la etapa de volumen,
 * almuerzos y cenas. Cada receta dice sólo lo que dice su video: los
 * ingredientes, los pasos, y las calorías y la proteína que el autor
 * menciona. Las cantidades que el video no dice en voz alta quedan sin dato:
 * no se inventan.
 *
 * La etapa es la que dice el video («volumen», o «ambas» cuando lo presenta
 * para ganar músculo y para definir). Cuando el video no dice etapa, queda
 * como «ambas» para que salga en las dos listas; se cambia con un toque.
 *
 * La comida del día (desayuno, almuerzo, merienda, cena) es la que dice el
 * video; cuando no la dice, es una clasificación propia, que también se
 * cambia con un toque.
 */
import type { Recipe } from './types';

export interface StarterRecipe {
  url: string;
  /** Título del video, como está en YouTube. */
  title: string;
  channel: string;
  summary: string;
  recipe: Recipe;
}

const CHANNEL = 'BejaranoFit';
const NO_AMOUNTS = 'El autor no dice las cantidades en voz alta: mira el video por si las muestra en pantalla.';
const KEEPS = 'Se guarda en porciones y se puede llevar a cualquier lado.';
const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`;

// ───────── Meriendas (medias tardes) para volumen ─────────

const SNACKS: StarterRecipe[] = [
  {
    url: yt('qNJbfdRZw-4'),
    title: 'Si estás en VOLUMEN necesitas hacer esta receta',
    channel: CHANNEL,
    summary: 'Avena trasnochada: una base de avena, yogur griego, proteína y leche que se deja lista para toda la semana y cada día se termina con algo distinto.',
    recipe: {
      name: 'Avena trasnochada para toda la semana',
      servings: '1 porción (la base: unas 470 kcal y 44 g de proteína)',
      time: '5 minutos y una noche en la nevera',
      ingredients: [{ item: 'Avena' }, { item: 'Yogur griego' }, { item: 'Proteína en polvo' }, { item: 'Leche' }],
      steps: [
        'En un recipiente con tapa mezcla muy bien la avena, el yogur griego, la proteína en polvo y la leche.',
        'Tápalo y déjalo en el refrigerador de un día para otro.',
        'Al comerla, dale cada día el toque que quieras con lo que le pongas encima.',
      ],
      tips: [
        'Se prepara una sola vez para varios días: se puede llevar a cualquier parte y comer fría o caliente, de merienda, desayuno o cena.',
        'Según el autor, las cantidades dependen de lo que cada persona necesite comer.',
        'En otro short del canal le agrega semillas de chía y la termina con fruta, granola y mantequilla de maní.',
        NO_AMOUNTS,
      ],
      stage: 'volumen',
      meals: ['desayuno', 'merienda'],
    },
  },
  {
    url: yt('g5NQgbf1Y2U'),
    title: '¿Qué batido TOMAR para AUMENTAR masa muscular?',
    channel: CHANNEL,
    summary: 'Dos batidos, uno para definición y otro para volumen. El de volumen lleva banano, moras, avena, mantequilla de maní, leche y proteína, y sirve cuando cuesta comer suficiente.',
    recipe: {
      name: 'Batido para volumen con banano, avena y maní',
      servings: '1 batido (unas 700 kcal y 65 g de proteína)',
      ingredients: [{ item: 'Banano' }, { item: 'Moras' }, { item: 'Avena' }, { item: 'Mantequilla de maní' }, { item: 'Leche' }, { item: 'Proteína en polvo' }],
      steps: ['Pon en la licuadora el banano, las moras, la avena, la mantequilla de maní, la leche y la proteína en polvo.', 'Licúa hasta que quede cremoso y sírvelo.'],
      tips: [
        'Es para quien le cuesta comer todo lo que necesita: muchas calorías de buenas fuentes en un solo vaso.',
        'Versión de definición del mismo video (unas 300 kcal y 35 g de proteína): medio banano, moras, proteína, yogur griego, cacao y agua.',
        NO_AMOUNTS,
      ],
      stage: 'volumen',
      meals: ['merienda'],
    },
  },
  {
    url: yt('luvXB9i9-l8'),
    title: '¿Eres delgado y te cuesta ganar músculo? MIRA ESTO',
    channel: CHANNEL,
    summary: 'Un wrap con sabor a pizza, nutritivo y alto en proteína, para subir de peso sin hacer «volumen sucio».',
    recipe: {
      name: 'Wrap de pizza alto en proteína',
      servings: '1 wrap (unas 650 kcal y 70 g de proteína)',
      time: '5 minutos en la freidora de aire',
      ingredients: [
        { item: 'Tortilla', quantity: '1' },
        { item: 'Pasta o puré de tomate natural' },
        { item: 'Pollo (u otra proteína)' },
        { item: 'Jamón serrano' },
        { item: 'Queso descremado' },
        { item: 'Tomate' },
      ],
      steps: [
        'Unta la tortilla con la pasta o el puré de tomate.',
        'Pon encima el pollo, el jamón serrano, el queso y un poco de tomate.',
        'Cierra primero los lados y después enróllala.',
        'Llévala 5 minutos a la freidora de aire.',
      ],
      tips: [
        'El jamón serrano da el sabor a pizza sin ser tan procesado ni tan alto en grasa como el pepperoni.',
        'Para subir de peso el autor recomienda comer entre 200 y 500 calorías de más al día, con comida nutritiva y no a punta de comida chatarra.',
        NO_AMOUNTS,
      ],
      stage: 'volumen',
      meals: ['merienda', 'cena'],
    },
  },
  {
    url: yt('tyKoupZi858'),
    title: '¿Qué pancakes COMER para AUMENTAR masa muscular?',
    channel: CHANNEL,
    summary: 'Dos recetas de pancakes: una para definición y otra para volumen, con huevos, banano, harina de avena, leche, crema de almendras y miel.',
    recipe: {
      name: 'Pancakes de banano y avena para volumen',
      servings: '1 porción (unas 760 kcal y 30 g de proteína)',
      ingredients: [{ item: 'Huevos', quantity: '3' }, { item: 'Banano' }, { item: 'Harina de avena' }, { item: 'Leche' }, { item: 'Crema de almendras' }, { item: 'Miel', quantity: 'para endulzar' }],
      steps: [
        'Mezcla los huevos, el banano, la harina de avena y la leche hasta tener una masa pareja.',
        'Cocina los pancakes en una sartén caliente, por lado y lado.',
        'Acompáñalos con la crema de almendras y endulza con miel.',
      ],
      tips: [
        'Versión de definición del mismo video (unas 375 kcal y 35 g de proteína): 1 huevo, 3 claras, yogur descremado, leche descremada, harina de avena, polvo para hornear, endulzante y, después de mezclar, proteína en polvo.',
        'El video nombra los ingredientes pero no explica el paso a paso: míralo para ver cómo los arma.',
        NO_AMOUNTS,
      ],
      stage: 'volumen',
      meals: ['desayuno', 'merienda'],
    },
  },
  {
    url: yt('e692vLrjaoc'),
    title: '¿Qué AVENA es MEJOR para GANAR masa muscular?',
    channel: CHANNEL,
    summary: 'Dos avenas calientes: una para definición y otra para volumen, con yogur griego, banano y leche entera, decorada con granola.',
    recipe: {
      name: 'Avena caliente con banano para volumen',
      servings: '1 porción (unas 800 kcal y 30 g de proteína)',
      ingredients: [
        { item: 'Avena' },
        { item: 'Yogur griego' },
        { item: 'Banano' },
        { item: 'Leche entera' },
        { item: 'Granola', quantity: 'para decorar' },
        { item: 'Crema de maní o de otro fruto seco', quantity: 'para terminar' },
      ],
      steps: ['Revuelve la avena con el yogur griego, el banano y la leche entera.', 'Caliéntala.', 'Sírvela y decórala con algo de granola y un poco más de banano; termina con la crema de fruto seco.'],
      tips: [
        'Da muchas calorías rápido y con buen sabor: es para quien le cuesta comer durante el día.',
        'Versión de definición del mismo video (unas 400 kcal y 35 g de proteína): avena, yogur griego, proteína en polvo, zanahoria y leche descremada; se calienta y se decora con almendras fileteadas, fresas y sirope sin calorías.',
        NO_AMOUNTS,
      ],
      stage: 'volumen',
      meals: ['desayuno', 'merienda'],
    },
  },
  {
    url: yt('4Iidk-7sHdk'),
    title: '¿Comer WAFFLES estando a DIETA es posible?',
    channel: CHANNEL,
    summary: 'Dos versiones de waffles: una para definición y otra para volumen, con huevos, leche, banano, harina de avena y mantequilla de almendras.',
    recipe: {
      name: 'Waffles de banano y avena para volumen',
      servings: '1 porción (unas 740 kcal y 30 g de proteína)',
      ingredients: [
        { item: 'Huevos', quantity: '3' },
        { item: 'Leche' },
        { item: 'Banano' },
        { item: 'Harina de avena' },
        { item: 'Mantequilla de almendras' },
        { item: 'Endulzante' },
        { item: 'Polvo para hornear' },
      ],
      steps: ['Mezcla los huevos, la leche, el banano, la harina de avena, la mantequilla de almendras, el endulzante y el polvo para hornear hasta tener una masa pareja.', 'Cocínala en la waflera hasta que dore.'],
      tips: [
        'Es la receta para quien le cuesta mucho comer.',
        'Versión de definición del mismo video (unas 375 kcal y 35 g de proteína): 1 huevo, claras, yogur griego, leche descremada, avena molida, polvo para hornear, endulzante y proteína en polvo.',
        NO_AMOUNTS,
      ],
      stage: 'volumen',
      meals: ['desayuno', 'merienda'],
    },
  },
  {
    url: yt('fmRvTlu9rkU'),
    title: 'Este postre SALUDABLE con yogurt griego te hará CRECER',
    channel: CHANNEL,
    summary: 'Un postre de cuatro ingredientes (huevos duros, yogur griego, cacao y miel) con mucha proteína natural, para quien quiere ganar músculo y le cuesta comer lo necesario.',
    recipe: {
      name: 'Postre de yogur griego y cacao',
      ingredients: [{ item: 'Huevos duros' }, { item: 'Yogur griego' }, { item: 'Cacao en polvo' }, { item: 'Miel', quantity: 'un toque' }, { item: 'Canela y coco rallado', quantity: 'para decorar (opcional)' }],
      steps: [
        'Pon en la licuadora los huevos duros, un poco de yogur griego, el cacao en polvo y un toque de miel.',
        'Licúa hasta tener una mezcla suave y cremosa.',
        'Sírvelo y decora con lo que quieras; en el video lleva canela y un poco de coco rallado.',
      ],
      tips: ['Toda la proteína viene del huevo y del yogur: no lleva proteína en polvo.', NO_AMOUNTS],
      stage: 'volumen',
      meals: ['merienda'],
    },
  },
];

// ───────── Almuerzos para la semana ─────────

const LUNCHES: StarterRecipe[] = [
  {
    url: yt('_CAsQeGk5d8'),
    title: 'Pasta Cremosa con Pollo ALTA en Proteína (Ideal para Ganar Músculo o Definir)',
    channel: CHANNEL,
    summary: 'Pasta con pollo, maíz, tocineta y una salsa cremosa de yogur y chipotle: se cocina una vez y quedan los almuerzos o cenas de la semana.',
    recipe: {
      name: 'Pasta cremosa con pollo para toda la semana',
      servings: '6 porciones (unas 550 kcal y 65 g de proteína cada una)',
      time: '30 minutos',
      ingredients: [
        { item: 'Pasta' },
        { item: 'Contramuslos de pollo' },
        { item: 'Sal, pimienta, paprika, ajo, cebolla en polvo y sazonador', quantity: 'para el pollo y la salsa' },
        { item: 'Maíz tierno' },
        { item: 'Tajín' },
        { item: 'Tocineta', quantity: 'unas tajadas' },
        { item: 'Yogur griego descremado' },
        { item: 'Mayonesa ligera' },
        { item: 'Salsa chipotle' },
        { item: 'Limón', quantity: 'el jugo de medio' },
        { item: 'Pimentón', quantity: 'en cubos' },
        { item: 'Cebolla morada' },
        { item: 'Queso feta' },
        { item: 'Cilantro' },
      ],
      steps: [
        'Cocina la pasta en agua con sal, como diga el empaque.',
        'Sazona los contramuslos con sal, pimienta, paprika, ajo, cebolla en polvo y sazonador, con ganas, hasta que las especias queden bien integradas.',
        'Dóralos en una sartén bien caliente por lado y lado, hasta que queden crocantes por fuera y jugosos por dentro; después córtalos en porciones.',
        'En esa misma sartén cocina el maíz y sazónalo con sal y tajín; luego dora ahí las tajadas de tocineta.',
        'Para la salsa mezcla el yogur griego, la mayonesa ligera, la salsa chipotle, las mismas especias del pollo y el jugo de medio limón.',
        'Junta la pasta, el pollo, el maíz, la tocineta, el pimentón, la cebolla morada, el queso feta, el cilantro y la salsa; revuelve muy bien y reparte en porciones.',
      ],
      tips: ['El video la presenta como ideal para ganar músculo o para definir.', 'La descripción habla de 6 comidas; en el audio dice siete porciones.', KEEPS, NO_AMOUNTS],
      stage: 'ambas',
      meals: ['almuerzo', 'cena'],
    },
  },
  {
    url: yt('Br61rmkb6fo'),
    title: 'Así preparo mi COMIDA para una SEMANA...',
    channel: CHANNEL,
    summary: 'Arroz con pollo y verduras salteadas, con queso, yogur griego y una salsa chipotle: seis almuerzos listos en media hora.',
    recipe: {
      name: 'Arroz con pollo y verduras con salsa chipotle',
      servings: '6 porciones (unas 550 kcal y 52 g de proteína cada una)',
      time: '30 minutos',
      ingredients: [
        { item: 'Arroz blanco' },
        { item: 'Contramuslos de pollo' },
        { item: 'Aceite de aguacate' },
        { item: 'Sal, paprika, pimienta, sazonador, ajo en polvo y cebolla en polvo' },
        { item: 'Pimentón rojo', quantity: '1' },
        { item: 'Pimentón amarillo', quantity: '1' },
        { item: 'Cebolla morada', quantity: '1' },
        { item: 'Pasta de tomate', quantity: 'un poco' },
        { item: 'Queso descremado' },
        { item: 'Yogur griego' },
        { item: 'Cilantro', quantity: 'un poco' },
        { item: 'Salsa chipotle' },
        { item: 'Miel', quantity: 'un poquito' },
      ],
      steps: [
        'Prepara un arroz blanco como el de todos los días.',
        'Sazona los contramuslos en un bol con aceite de aguacate, sal, paprika, pimienta, sazonador, ajo en polvo y cebolla en polvo; revuelve bien y cocínalos en una sartén a fuego alto, por lado y lado.',
        'Corta en cubitos el pimentón rojo, el amarillo y la cebolla morada; cuando salga el pollo, cocínalos en la misma sartén con un poco de pasta de tomate y sazonador.',
        'Junta el arroz con las verduras, agrega queso descremado, yogur griego y un poco de cilantro, y termina con el pollo en cubitos.',
        'Revuelve bien y reparte en seis platos iguales.',
        'Corona cada plato con la salsa: yogur griego, salsa chipotle, un poquito de miel, cebolla en polvo y ajo en polvo.',
      ],
      tips: [KEEPS, NO_AMOUNTS],
      stage: 'ambas',
      meals: ['almuerzo'],
    },
  },
  {
    url: yt('IGGVCZivyQk'),
    title: 'BURRITOS para TODA la semana...',
    channel: CHANNEL,
    summary: 'Wraps de pollo dorado con una salsa cremosa de ajo y parmesano, hojas verdes y queso: los almuerzos de la semana en media hora.',
    recipe: {
      name: 'Burritos de pollo con salsa de ajo y parmesano',
      servings: 'Para toda la semana (unas 518 kcal y 50 g de proteína cada uno)',
      time: '30 minutos',
      ingredients: [
        { item: 'Pechuga de pollo', quantity: '1 kg' },
        { item: 'Paprika, cebolla en polvo, pimienta negra, ajo en polvo y sal' },
        { item: 'Mantequilla', quantity: 'algo' },
        { item: 'Yogur griego' },
        { item: 'Leche' },
        { item: 'Pasta de ajo' },
        { item: 'Queso parmesano' },
        { item: 'Perejil' },
        { item: 'Tortillas' },
        { item: 'Mezcla de hojas verdes' },
        { item: 'Queso descremado rallado' },
      ],
      steps: [
        'Porciona 1 kg de pechuga y sazónala con paprika, cebolla en polvo, pimienta negra, ajo en polvo y sal, con ganas.',
        'Dórala en una sartén bien caliente, por tandas para que no se sancoche, hasta que quede crocante por cada lado; resérvala.',
        'En esa misma sartén, con los jugos del pollo, pon algo de mantequilla, yogur griego, leche, pasta de ajo, sal, pimienta y ajo en polvo; revuelve hasta que coja cuerpo y termina con el parmesano y el perejil.',
        'Arma cada wrap con algo de salsa, hojas verdes, el pollo y queso descremado rallado.',
        'Ásalos por lado y lado.',
      ],
      tips: [KEEPS, NO_AMOUNTS],
      stage: 'ambas',
      meals: ['almuerzo'],
    },
  },
  {
    url: yt('QYBcxrf21O8'),
    title: 'Pollo a la naranja FIT...',
    channel: CHANNEL,
    summary: 'Pollo crocante con salsa de naranja, arroz blanco y una ensalada fresca de zanahoria, pepino y mango: los almuerzos de la semana en media hora.',
    recipe: {
      name: 'Pollo a la naranja con arroz y ensalada',
      servings: 'Para toda la semana (unas 550 kcal y 62 g de proteína cada uno)',
      time: '30 minutos',
      ingredients: [
        { item: 'Arroz blanco' },
        { item: 'Pechugas de pollo' },
        { item: 'Soya' },
        { item: 'Polvo para hornear' },
        { item: 'Maicena' },
        { item: 'Naranja', quantity: 'jugo y ralladura' },
        { item: 'Jengibre' },
        { item: 'Ajo', quantity: 'bastante' },
        { item: 'Pimienta cayena y pimienta negra' },
        { item: 'Azúcar morena', quantity: 'un poquito' },
        { item: 'Zanahoria' },
        { item: 'Pepino europeo' },
        { item: 'Mango' },
        { item: 'Cilantro' },
        { item: 'Miel, vinagre y mostaza', quantity: 'para el aderezo' },
        { item: 'Semillas de sésamo y cebollín', quantity: 'para terminar' },
      ],
      steps: [
        'Prepara un arroz blanco como el de todos los días.',
        'Pica las pechugas en cuadritos y mézclalas con un poquito de soya, polvo para hornear, maicena y el jugo de media naranja.',
        'Dóralas en una sartén bien caliente, por tandas para que no se sancochen, hasta que queden crocantes por lado y lado.',
        'Para la salsa mezcla jugo de naranja, soya, ralladura de naranja, jengibre y bastante ajo finamente picados, pimienta cayena, pimienta negra y un poquito de azúcar morena; redúcela en la misma sartén del pollo.',
        'Haz la ensalada con zanahoria y pepino en láminas, mango en julianas y algo de cilantro; el aderezo es jugo de naranja, miel, vinagre y mostaza.',
        'Sirve cada plato con arroz, pollo y ensalada, y termina el pollo con semillas de sésamo y cebollín.',
      ],
      tips: ['El polvo para hornear y la maicena son la clave para que el pollo quede crocante.', 'El mango, en su punto: ni muy firme ni muy dulce.', KEEPS, NO_AMOUNTS],
      stage: 'ambas',
      meals: ['almuerzo'],
    },
  },
  {
    url: yt('kqHHyxaGInQ'),
    title: 'Comida para TODA la semana en 1 momento...',
    channel: CHANNEL,
    summary: 'Pasta con carne molida, verduras, tocineta y una salsa de tres quesos: comida para toda la semana en una sola preparación.',
    recipe: {
      name: 'Pasta con carne molida y salsa de quesos',
      servings: 'Para toda la semana (unas 600 kcal y 50 g de proteína por comida)',
      ingredients: [
        { item: 'Carne molida', quantity: '1 libra' },
        { item: 'Cebolla', quantity: 'picada en cubos' },
        { item: 'Pimentón', quantity: 'en cubos' },
        { item: 'Tomate cherry', quantity: 'en cuadritos' },
        { item: 'Ajo en polvo y cebolla en polvo' },
        { item: 'Caldo de costilla en polvo (Ricostilla)' },
        { item: 'Pasta', quantity: '250 g' },
        { item: 'Queso cottage', quantity: '120 g' },
        { item: 'Queso crema light', quantity: '120 g' },
        { item: 'Queso parmesano', quantity: '30 g' },
        { item: 'Leche', quantity: 'un chorrito' },
        { item: 'Pimienta molida' },
        { item: 'Tocineta' },
        { item: 'Queso descremado', quantity: '4 tajadas' },
      ],
      steps: [
        'Cocina la carne molida con la cebolla, el pimentón y el tomate cherry; sazona con ajo en polvo, cebolla en polvo y el caldo de costilla, sin sal.',
        'Cocina los 250 g de pasta en agua hirviendo.',
        'Para la salsa mezcla el queso cottage, el queso crema light, el parmesano y un chorrito de leche; sazona sólo con pimienta molida.',
        'Dora la tocineta en una sartén.',
        'Junta todo con la carne: la pasta, la tocineta con su grasa y la salsa; revuelve y termina con las 4 tajadas de queso descremado para que se derritan.',
      ],
      tips: ['No lleva sal: según el autor, así se controla la cantidad de sodio.'],
      stage: 'ambas',
      meals: ['almuerzo'],
    },
  },
  {
    url: yt('mvRPaU731Kk'),
    title: 'Cocina UNA VEZ y Come 5 Sabores Distintos',
    channel: CHANNEL,
    summary: 'Una sola preparación de carne molida con arroz que cada día se termina con un sabor distinto: mexicano, asiático, griego, indio o italiano.',
    recipe: {
      name: 'Carne molida con arroz en 5 sabores',
      servings: '5 almuerzos',
      ingredients: [
        { item: 'Carne molida' },
        { item: 'Arroz (o papa, si no te gusta el arroz)' },
        { item: 'Sabor mexicano', quantity: 'yogur griego, pico de gallo y salsa chipotle o barbecue' },
        { item: 'Sabor asiático', quantity: 'salsa picante dulce, salsa teriyaki y un poquito de mantequilla de maní' },
        { item: 'Sabor griego', quantity: 'salsa de pepinillo, yogur griego y pasta de ajo' },
        { item: 'Sabor indio', quantity: 'curry, jengibre y crema de leche baja en grasa' },
        { item: 'Sabor italiano', quantity: 'salsa roja, finas hierbas y queso parmesano' },
      ],
      steps: [
        'Prepara de una vez la carne molida y el arroz (o la papa) para los cinco almuerzos.',
        'Repártelos en cinco porciones y guárdalas.',
        'Cada día termina una porción con un sabor distinto: mexicano, asiático, griego, indio o italiano, con lo que lleva cada uno.',
      ],
      tips: ['Cambiar el sabor cada día evita aburrirse de comer lo mismo toda la semana.', NO_AMOUNTS],
      stage: 'ambas',
      meals: ['almuerzo'],
    },
  },
  {
    url: yt('5H_w_k7dPeM'),
    title: 'La pasta fit más quesuda que existe 🧀',
    channel: CHANNEL,
    summary: 'Un «búfalo mac and cheese» con pollo y pasta de lentejas, con salsa de ricota y queso: rinde cuatro almuerzos.',
    recipe: {
      name: 'Pasta con pollo y salsa de queso estilo búfalo',
      servings: '4 almuerzos (unas 520 kcal y 66 g de proteína cada uno)',
      time: '15 minutos de freidora de aire',
      ingredients: [
        { item: 'Queso ricota' },
        { item: 'Queso descremado rallado' },
        { item: 'Salsa búfalo' },
        { item: 'Leche descremada' },
        { item: 'Saborizante de queso' },
        { item: 'Contramuslos de pollo' },
        { item: 'Ajo, cebolla, sal y paprika' },
        { item: 'Pasta de lentejas' },
        { item: 'Cebollín' },
        { item: 'Salsa tártara light', quantity: 'algo' },
      ],
      steps: [
        'Para la salsa licúa el queso ricota, el queso descremado rallado, la salsa búfalo, la leche descremada y el saborizante de queso.',
        'Sazona los contramuslos con ajo, cebolla, sal y paprika y llévalos 15 minutos a la freidora de aire.',
        'Mezcla todo en un bol con la pasta de lentejas ya cocinada.',
        'Corona con cebollín, más salsa búfalo y algo de salsa tártara light.',
      ],
      tips: ['Sirve de preparación para varios días.', NO_AMOUNTS],
      stage: 'ambas',
      meals: ['almuerzo'],
    },
  },
  {
    url: yt('DEhbRvfNZ90'),
    title: 'EL SANDWICH ANABOLICO PERFECTO',
    channel: CHANNEL,
    summary: 'Un sándwich de pollo desmechado con yogur griego, cilantro y aguacate, pensado para llevar de almuerzo.',
    recipe: {
      name: 'Sándwich de pollo y aguacate',
      servings: '1 sándwich (unas 540 kcal y 57 g de proteína)',
      ingredients: [
        { item: 'Pechuga de pollo desmechada' },
        { item: 'Yogur griego' },
        { item: 'Cilantro', quantity: 'algo' },
        { item: 'Aguacate' },
        { item: 'Sal, pimienta y paprika' },
        { item: 'Pan tostado' },
        { item: 'Limón', quantity: 'unas gotas' },
      ],
      steps: [
        'En un bol mezcla el pollo desmechado con yogur griego, algo de cilantro y aguacate; sazona con sal, pimienta y paprika.',
        'Cuando esté todo integrado, arma el sándwich con los panes tostados.',
        'Termina con algo más de aguacate y unas gotas de limón.',
      ],
      tips: ['Es para variar el almuerzo que se lleva de la casa.', NO_AMOUNTS],
      stage: 'ambas',
      meals: ['almuerzo'],
    },
  },
];

// ───────── Cenas para la semana ─────────

const DINNERS: StarterRecipe[] = [
  {
    url: yt('RttWR8gLpbk'),
    title: 'CENA para GANAR masa MUSCULAR',
    channel: CHANNEL,
    summary: 'Una barra de pan rellena de huevo, jamón de pavo y queso, al horno: lista en minutos y pensada para la etapa de volumen.',
    recipe: {
      name: 'Pan relleno de huevo, jamón de pavo y queso',
      servings: '1 pan (unas 575 kcal y 45 g de proteína)',
      time: '20 minutos de horno',
      ingredients: [{ item: 'Barra de pan', quantity: '1' }, { item: 'Huevos' }, { item: 'Perejil' }, { item: 'Jamón de pavo natural' }, { item: 'Queso descremado rallado' }],
      steps: [
        'Con un cuchillo de sierra corta una tapa en la barra de pan y retira el relleno.',
        'Pon los huevos dentro del pan y revuélvelos ahí mismo.',
        'Pica perejil por encima, agrega el jamón de pavo y termina con el queso rallado.',
        'Hornea 20 minutos o hasta que dore.',
      ],
      tips: ['El video la presenta como cena para la etapa de volumen.', 'El pan es una fuente de carbohidrato más: no hay que tenerle miedo.', NO_AMOUNTS],
      stage: 'volumen',
      meals: ['cena'],
    },
  },
  {
    url: yt('T7sGicPqPtA'),
    title: 'La mejor forma de preparar un OMELETTE...',
    channel: CHANNEL,
    summary: 'Una tortilla de huevo que parece pizza, con tortillas, salchicha de pollo, jamón de pavo y queso: el autor la presenta para la etapa de volumen.',
    recipe: {
      name: 'Omelette tipo pizza para volumen',
      servings: 'Varias porciones (unas 465 kcal y casi 40 g de proteína cada una)',
      ingredients: [
        { item: 'Tortillas', quantity: '4' },
        { item: 'Salchichas de pollo', quantity: '5' },
        { item: 'Jamón de pavo', quantity: '10 tajadas' },
        { item: 'Queso descremado', quantity: '8 tajadas' },
        { item: 'Huevos', quantity: '2' },
        { item: 'Leche' },
        { item: 'Especias' },
      ],
      steps: [
        'Corta las 4 tortillas, trocea las 5 salchichas, pica el jamón y ralla el queso; mézclalo todo muy bien.',
        'Bate los 2 huevos con leche y especias y remoja la mezcla con eso.',
        'Llévalo a la sartén por unos minutos.',
      ],
      tips: ['La descripción del video dice que es perfecta para una etapa de volumen.'],
      stage: 'volumen',
      meals: ['cena'],
    },
  },
  {
    url: yt('q9nyal-YyrA'),
    title: 'Esta CENA es tan DELICIOSA que la cocino casi todos los días',
    channel: CHANNEL,
    summary: 'Un guiso de pollo con verduras en olla exprés: con una sola olla queda la cena de toda la semana, para ganar músculo y perder grasa.',
    recipe: {
      name: 'Guiso de pollo con verduras en olla exprés',
      servings: 'Para toda la semana (unas 375 kcal y 50 g de proteína por porción)',
      time: '45 minutos',
      ingredients: [
        { item: 'Cebolla', quantity: '1' },
        { item: 'Zanahoria' },
        { item: 'Calabaza' },
        { item: 'Papa' },
        { item: 'Especias', quantity: 'las que muestra el video' },
        { item: 'Pechugas de pollo enteras', quantity: 'con hueso y piel' },
      ],
      steps: [
        'En la olla exprés saltea la cebolla con la zanahoria, la calabaza y la papa.',
        'Condimenta con las especias y pon encima las pechugas enteras, con hueso y piel, para que suelten todo su sabor.',
        'Tapa y cocina 45 minutos.',
        'Quítale la piel y el hueso al pollo, revuelve muy bien todo y sirve.',
      ],
      tips: ['Se puede acompañar con tortitas de maíz, arroz o pan, o comerse solo.', 'El autor la hace para ganar músculo y perder grasa.', NO_AMOUNTS],
      stage: 'ambas',
      meals: ['cena'],
    },
  },
  {
    url: yt('n9Y1HUl2WLw'),
    title: 'Este es el plato saludable más ECONÓMICO',
    channel: CHANNEL,
    summary: 'Arroz con huevo, el plato saludable más económico, adaptado a cada etapa: con huevos enteros, queso y salchicha de pavo para volumen, o con más claras y verduras para déficit.',
    recipe: {
      name: 'Arroz con huevo para volumen',
      ingredients: [{ item: 'Arroz' }, { item: 'Huevos', quantity: '4 enteros' }, { item: 'Queso' }, { item: 'Salchicha de pavo' }],
      steps: ['Ten listo el arroz.', 'Prepara los 4 huevos enteros con el queso y la salchicha de pavo.', 'Sírvelos con el arroz.'],
      tips: [
        'Versión de definición del mismo video: 3 claras y 2 huevos enteros con cebolla y tomate, para un plato más abundante y bajo en calorías.',
        'El huevo es la mejor fuente de proteína convencional y el arroz es uno de los carbohidratos más fáciles de digerir.',
        'El video sólo da los ingredientes de cada versión: el huevo se prepara como prefieras.',
      ],
      stage: 'volumen',
      meals: ['cena'],
    },
  },
  {
    url: yt('0USaVT-fnQw'),
    title: 'Con muy POCOS ingredientes puedes PREPARAR esta receta fit...',
    channel: CHANNEL,
    summary: 'Tortillas de maíz en sartén con queso, atún, tomate, hojas verdes y huevo: una cena rápida y alta en proteína con lo básico de la nevera.',
    recipe: {
      name: 'Tortillas de maíz con atún, queso y huevo',
      ingredients: [
        { item: 'Tortillas de maíz', quantity: '4' },
        { item: 'Queso' },
        { item: 'Rúgula u otra hoja verde' },
        { item: 'Atún' },
        { item: 'Tomate' },
        { item: 'Huevos', quantity: '2, batidos' },
      ],
      steps: [
        'Pon las cuatro tortillas de maíz en una sartén.',
        'Encima reparte queso, la hoja verde, el atún y el tomate.',
        'Agrega los dos huevos batidos y cocínalo un rato.',
        'Termina con un poco más de queso, hasta que se derrita y las tortillas se tuesten.',
      ],
      tips: ['Con rúgula queda mejor, pero sirve cualquier hoja verde.', NO_AMOUNTS],
      stage: 'ambas',
      meals: ['cena'],
    },
  },
  {
    url: yt('AEhTajqHs5o'),
    title: 'Esta receta de POLLO y ARROZ es DELICIOSA y NUTRITIVA',
    channel: CHANNEL,
    summary: 'El arroz con pollo de siempre convertido en pizza: una base de arroz licuado con huevo y queso, con pollo en salsa de tomate y mozzarella gratinada.',
    recipe: {
      name: 'Pizza de arroz con pollo',
      ingredients: [
        { item: 'Arroz cocido', quantity: '300 g' },
        { item: 'Huevos', quantity: '3' },
        { item: 'Agua', quantity: '50 ml' },
        { item: 'Pechuga de pollo', quantity: '1' },
        { item: 'Cebolla', quantity: '1/2' },
        { item: 'Puré de tomate natural' },
        { item: 'Queso mozzarella descremado', quantity: '100 g' },
      ],
      steps: [
        'Licúa el arroz con los huevos, queso y el agua hasta que integre muy bien.',
        'Lleva la masa a una pizzera y hornéala a 200 °C.',
        'Trocea la pechuga y cocínala en una sartén con algo de cebolla y puré de tomate natural.',
        'Monta el pollo sobre la base, corona con la mozzarella y gratina en el horno.',
      ],
      tips: ['Según el video: 275 calorías por porción y 85 g de proteína.', 'El autor la hace de comida para después de entrenar.', 'El subtítulo no deja oír cuántos minutos se hornea la base: míralo en el video.'],
      stage: 'ambas',
      meals: ['almuerzo', 'cena'],
    },
  },
  {
    url: yt('bfPWvv4ohIo'),
    title: 'PIZZA CASERA en menos de 5 MINUTOS',
    channel: CHANNEL,
    summary: 'Una pizza armada sobre una tortilla con salchichas de pollo, puré de tomate y queso, lista en cinco minutos de freidora de aire.',
    recipe: {
      name: 'Pizza de tortilla en 5 minutos',
      servings: '1 pizza (unas 380 kcal y 36 g de proteína)',
      time: '5 minutos en la freidora de aire',
      ingredients: [{ item: 'Tortilla mediana', quantity: '1' }, { item: 'Salchichas de pollo', quantity: '4' }, { item: 'Queso descremado', quantity: '30 g' }, { item: 'Puré de tomate natural' }],
      steps: [
        'Ubica las cuatro salchichas en la tortilla y séllala con palillos.',
        'En la mitad pon puré de tomate natural con el queso y unas rodajas de salchicha; sazona un poco.',
        'Llévala 5 minutos a la freidora de aire.',
      ],
      tips: ['Se puede adaptar poniendo en el centro lo que más te guste.'],
      stage: 'ambas',
      meals: ['cena'],
    },
  },
];

/** En el orden en que se muestran: meriendas, almuerzos y cenas. */
export const BEJARANO_RECIPES: StarterRecipe[] = [...SNACKS, ...LUNCHES, ...DINNERS];
