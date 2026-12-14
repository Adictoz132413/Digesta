import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

/**
 * BASE_PATH permite publicar la app en una subcarpeta (p. ej. GitHub Pages:
 * BASE_PATH=/agenda_1/). Por defecto se sirve desde la raíz.
 */
const base = process.env.BASE_PATH ?? '/';

/**
 * Política de seguridad de contenido (sólo en producción). Sólo se permite:
 * miniaturas y título de YouTube, los reproductores de YouTube (sin cookies),
 * TikTok e Instagram, la IA de Anthropic, la transcripción de Supadata y los
 * servidores de imágenes de cada plataforma (para guardar la portada).
 */
const COVERS = 'https://*.tiktokcdn.com https://*.tiktokcdn-us.com https://*.tiktokcdn-eu.com https://*.cdninstagram.com https://*.fbcdn.net https://pbs.twimg.com';
const CSP =
  "default-src 'self'; img-src 'self' blob: data: https://i.ytimg.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; script-src 'self'; " +
  "connect-src 'self' https://api.anthropic.com https://www.youtube.com https://api.supadata.ai " +
  COVERS +
  "; frame-src https://www.youtube-nocookie.com https://www.tiktok.com https://www.instagram.com; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";

function cspPlugin(): Plugin {
  return {
    name: 'vitalia-csp',
    apply: 'build',
    transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
  };
}

export default defineConfig({
  base,
  define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString()) },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(),
    cspPlugin(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'theme-init.js'],
      manifest: {
        id: base,
        name: 'Vitalia — Recetas de tus videos',
        short_name: 'Vitalia',
        description: 'Pega el enlace de un video de cocina y Vitalia saca la receta: ingredientes, cantidades, pasos y lista de compras.',
        lang: 'es-CO',
        dir: 'ltr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f6f4ef',
        theme_color: '#2f5d50',
        categories: ['health', 'lifestyle', 'food'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Agregar video', short_name: 'Video', url: `${base}#/agregar` },
          { name: 'Recetas', short_name: 'Recetas', url: `${base}#/recetas` },
          { name: 'Lista de compras', short_name: 'Compras', url: `${base}#/compras` },
        ],
        // «Compartir → Vitalia» desde la app de YouTube (con la app instalada)
        share_target: { action: base, method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: { port: 5173 },
});
