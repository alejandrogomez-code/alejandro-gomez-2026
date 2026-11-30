import type { MetadataRoute } from 'next';

/**
 * Manifest de la app: permite instalar "Vida" como aplicación de escritorio
 * (Chrome/Edge → Instalar) con su propio ícono y ventana.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Vida · Panel personal',
    short_name: 'Vida',
    description: 'Objetivos, hábitos y salud en un solo lugar.',
    lang: 'es',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#faf8f4',
    theme_color: '#3f6b55',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
