import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import { defineConfig } from 'vite';

// The site is published under a sub-path on GitHub Pages (https://<user>.github.io/<repo>/).
// CI passes it in BASE_PATH (from actions/configure-pages); locally it is served at the root.
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');

// The public address, for links that have to be absolute (the preview pictures of the word pages).
const site = (process.env.SITE_URL || 'https://pastelrbx.github.io/tester').replace(/\/$/, '');

export default defineConfig({
  define: { __SITE_URL__: JSON.stringify(site) },
  plugins: [
    sveltekit({
      adapter: adapter({ pages: 'build', assets: 'build', strict: true }),
      paths: { base, relative: true },
      // an open page asks for a newer deploy this often, and when its tab gets focus (see Notices.svelte)
      version: { pollInterval: 5 * 60 * 1000 },
      prerender: {
        // the Markdown files and chart images under /ringa/ are static files, not pages
        handleHttpError: ({ path, message }) => {
          if (/\.(md|png|svg)$/.test(path)) return;
          throw new Error(message);
        },
        // #ri=kato is a query for the translator, not a place on its page
        handleMissingId: ({ id, message }) => {
          if (id.includes('=')) return;
          throw new Error(message);
        },
      },
    }),
  ],
});
