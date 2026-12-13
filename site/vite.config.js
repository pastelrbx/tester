import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import { defineConfig } from 'vite';

// The site is published under a sub-path on GitHub Pages (https://<user>.github.io/<repo>/).
// CI passes it in BASE_PATH (from actions/configure-pages); locally it is served at the root.
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');

export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter({ pages: 'build', assets: 'build', strict: true }),
      paths: { base, relative: true },
      prerender: {
        // the Markdown files and chart images under /ringa/ are static files, not pages
        handleHttpError: ({ path, message }) => {
          if (/\.(md|png|svg)$/.test(path)) return;
          throw new Error(message);
        },
      },
    }),
  ],
});
