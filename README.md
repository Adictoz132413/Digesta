# Vitalia — Videos para vivir sano

Aplicación web personal, instalable en Android (PWA), para guardar los videos de salud y cocina que te llaman la atención y convertirlos en algo que puedas usar:

- **Resumen y lo importante** de cada video.
- **Metas para tachar** con lo que el video recomienda hacer, organizadas por tema (alimentación, sueño, suplementos, péptidos…) o por video.
- **Recetas paso a paso** de los videos de cocina: ingredientes con cantidades, pasos, consejos, modo cocina (la pantalla no se apaga) y **lista de compras**, separadas por etapa (volumen o definición) y por comida del día.
- **Notas propias** y favoritos.
- **Citas médicas**: las que vienen y las que faltan por agendar.

(Antes se llamaba DIGESTA y era un diario digestivo. Al actualizar se borran las tablas del diario y se conservan las metas.)

## Versiones

- **Vitalia** (la normal): sólo recetas. Inicio, Recetas y Compras.
- **Vitalia Pro**: además, mi rutina, citas médicas, resumen de videos de salud, metas y biblioteca por temas. Quien ya usaba la app queda en Pro solo; en un teléfono nuevo se activa con un código en **Ajustes**. Es un interruptor local (`src/lib/edition.ts`), no una protección.

Por ahora la separación está apagada (`EDITIONS_ON = false`): todos ven todo mientras se ensaya la app.

## Mi rutina

Pestaña **Rutina**: se sube el PDF o se pega el texto de una rutina personal y Claude la ordena en horario del día (para marcar, con lo que toca ahora arriba), meriendas con calorías y proteína (la elegida se manda a Compras), notas cortas y un plan con fechas y una lista para marcar. Se guarda sólo en el teléfono y va en la copia de seguridad.

## Citas médicas

Pestaña **Citas**: se anota con quién o para qué es la cita, la fecha y la hora, el médico, el lugar y notas (qué llevar, qué preguntar). Una cita sin fecha queda en **Por agendar** hasta que se la pongan; la más cercana aparece también en Inicio, y al ir se marca como asistida. La fecha y la hora se eligen con listas, sin los selectores nativos de Android. Se guardan sólo en el teléfono y van en la copia de seguridad. Vitalia no envía notificaciones.

## Recetas por etapa y por comida

En **Recetas** cada receta se puede marcar con su etapa —**volumen** (subir masa muscular), **definición** (bajar grasa) o las dos— y con la comida del día para la que sirve (desayuno, almuerzo, merienda o cena). Arriba de la lista hay dos filas de botones para ver sólo una etapa o una comida; la etapa elegida se recuerda. Se marcan con un toque dentro de la receta, y en un video nuevo la IA las llena sola cuando el video lo dice.

La app trae 22 recetas de shorts del canal BejaranoFit para armar la semana: 7 meriendas para volumen, 8 almuerzos y 7 cenas, cada una con su video (`src/domain/bejaranoRecipes.ts`). Dicen sólo lo que dice el video: las cantidades que el autor no menciona quedan sin dato. Se agregan una sola vez en un teléfono donde ya se usaba Vitalia; la que se borre no vuelve.

Después se sumó una segunda tanda de 36 recetas para la etapa de volumen (`src/domain/bejaranoVolumen.ts`), pensada para ir probándolas y borrar las que no sienten bien: desayunos, meriendas, almuerzos y cenas, sacados sobre todo de los videos largos del mismo canal (dietas y desayunos para ganar masa muscular). Un video largo trae varias recetas: cada una queda como receta aparte y **Ver el video** arranca en el minuto donde empieza. Llegan igual que las primeras: una sola vez, arriba de las que ya había.

## Cómo se usa

1. **Agregar un video**: pega el enlace (YouTube corto o largo, TikTok, Instagram, X o Facebook) o, con la app instalada, usa **Compartir → Vitalia**.
2. **Transcripción automática** (opcional, con tu clave gratis de [Supadata](https://supadata.ai)): la app trae sola lo que dice el video, su descripción (ahí suelen estar las cantidades) y la portada; si no tiene subtítulos, lo transcribe con IA. Sin ella, pegas la transcripción o un resumen.
3. **Sacar lo importante**: la IA (Claude, de Anthropic, con tu propia clave) arma el resumen, las metas y la receta. Revisas y guardas.
4. **Lista de compras** con los ingredientes que faltan, para compartir por WhatsApp.

Sin IA también puedes guardar videos, escribir notas, metas y recetas a mano.

## Privacidad

- Todo se guarda en el teléfono (IndexedDB). Sin cuentas, publicidad ni rastreadores.
- La app sólo se conecta a: YouTube (título por oEmbed, miniaturas y reproductor sin cookies), Supadata (sólo si activas la transcripción automática: se envía el enlace), los servidores de imágenes de TikTok, Instagram, Facebook y X (para guardar la portada), los reproductores de TikTok e Instagram (sólo al tocar el video) y Anthropic (sólo si usas la IA: se envía el texto del video, su descripción y el título).
- Las claves de la IA y de Supadata se guardan sólo en el teléfono y no van en las copias de seguridad.
- Copias de seguridad en JSON desde **Ajustes** (también importa las metas de una copia de DIGESTA).

## Desarrollo

Requisitos: Node.js 20 o superior.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # pruebas
npm run build        # versión de producción en dist/
npm run preview      # sirve dist/ en http://localhost:4173
```

Se publica sola en GitHub Pages con cada push a `main` (`.github/workflows/pages.yml`): <https://adictoz132413.github.io/Digesta/>. La dirección se conserva para que la app instalada siga funcionando.

## Instalar en Android

1. Abre la dirección de GitHub Pages en **Chrome**.
2. Menú **⋮ → Instalar aplicación**.
3. Para actualizar: **Ajustes → Buscar actualización**.
