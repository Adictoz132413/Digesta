# Vitalia — Videos para vivir sano

Aplicación web personal, instalable en Android (PWA), para guardar los videos de salud y cocina que te llaman la atención y convertirlos en algo que puedas usar:

- **Resumen y lo importante** de cada video.
- **Metas para tachar** con lo que el video recomienda hacer, organizadas por tema (alimentación, sueño, suplementos, péptidos…) o por video.
- **Recetas paso a paso** de los videos de cocina: ingredientes con cantidades, pasos, consejos, modo cocina (la pantalla no se apaga) y **lista de compras**.
- **Notas propias** y favoritos.

(Antes se llamaba DIGESTA y era un diario digestivo. Al actualizar se borran las tablas del diario y se conservan las metas.)

## Cómo se usa

1. **Agregar un video**: pega el enlace de YouTube o, con la app instalada, usa **Compartir → Vitalia** desde la app de YouTube. La app trae el título y la miniatura.
2. **Pega la transcripción** (en YouTube: «…más» → «Mostrar transcripción») o un resumen del video.
3. **Sacar lo importante**: la IA (Claude, de Anthropic, con tu propia clave) arma el resumen, las metas y la receta. Revisas y guardas.

Sin IA también puedes guardar videos, escribir notas, metas y recetas a mano.

## Privacidad

- Todo se guarda en el teléfono (IndexedDB). Sin cuentas, publicidad ni rastreadores.
- La app sólo se conecta a: YouTube (título por oEmbed, miniaturas y reproductor sin cookies) y Anthropic (sólo si usas la IA: se envía el texto que pegas y el título).
- La clave de la IA se guarda sólo en el teléfono y no va en las copias de seguridad.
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
