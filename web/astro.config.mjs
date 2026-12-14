// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { readFile, writeFile } from 'node:fs/promises';
import { SITE, INDEXABLE } from './site.config.mjs';

/** Mientras la web no sea indexable (site.config.mjs), _headers añade X-Robots-Tag a todos los archivos. */
const robotsHeader = {
  name: 'robots-header',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (INDEXABLE) return;
      const file = new URL('_headers', dir);
      const headers = await readFile(file, 'utf8');
      await writeFile(file, headers.replace('/*\n', '/*\n  X-Robots-Tag: noindex, nofollow, noarchive, noimageindex\n'));
    },
  },
};

/**
 * Redirecciones a páginas que no existen. Si una boda o una entrada del blog se despublica en el panel, su página
 * desaparece y la redirección de su dirección antigua (public/_redirects) acabaría en un 404. Al construir la web, cada
 * destino que no está en dist/ se cambia por la sección que lo contiene (/blog/…/ → /blog/, /bodas/…/ → /bodas/…).
 * Si se vuelve a publicar, la redirección recupera su destino original en la siguiente publicación.
 */
const redirectsFallback = {
  name: 'redirects-fallback',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const file = new URL('_redirects', dir);
      const exists = async (path) => {
        const rel = path.replace(/^\//, '');
        const candidates = path.endsWith('/') ? [`${rel}index.html`] : [rel, `${rel}.html`, `${rel}/index.html`];
        for (const c of candidates) {
          try {
            await readFile(new URL(c, dir));
            return true;
          } catch {}
        }
        return path === '/';
      };
      const lines = (await readFile(file, 'utf8')).split('\n');
      for (const [i, line] of lines.entries()) {
        const [from, to, code] = line.trim().split(/\s+/);
        if (!to || from.startsWith('#') || !to.startsWith('/')) continue;
        const path = to.split(/[#?]/)[0];
        if (await exists(path)) continue;
        // Sube de carpeta en carpeta hasta una que exista (como mínimo, la portada).
        let parent = path.replace(/\/$/, '');
        for (;;) {
          parent = parent.slice(0, parent.lastIndexOf('/') + 1);
          if (await exists(parent)) break;
          parent = parent.slice(0, -1);
        }
        lines[i] = [from, parent, code].filter(Boolean).join(' ');
        logger.info(`${from}: ${to} no existe (¿despublicada?), redirige a ${parent}`);
      }
      await writeFile(file, lines.join('\n'));
    },
  },
};

export default defineConfig({
  site: SITE,
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [robotsHeader, redirectsFallback],
  // La barra de desarrollo tapa contenido en las revisiones del prototipo.
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
  },
});
