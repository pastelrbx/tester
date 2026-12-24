/* What the shared layout, header and footer know about each other. */

/** the quick search; `turn` goes up when a result is on the page already open, which then starts over with the new #hash */
export const palette = $state({ open: false, turn: 0 });

/** installing the site as an app: `prompt` is the browser's own install question, when it offers one */
export const install = $state({ prompt: null, installed: false });

export function watchInstall() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  install.installed = standalone;
  install.prompt = window.ringaInstall ?? null;              // it can come before this script (see app.html)
  const offer = () => { install.prompt = window.ringaInstall; };
  const done = () => { install.prompt = null; install.installed = true; };
  addEventListener('beforeinstallprompt', offer);
  addEventListener('appinstalled', done);
  return () => { removeEventListener('beforeinstallprompt', offer); removeEventListener('appinstalled', done); };
}

export async function askInstall() {
  const p = install.prompt;
  if (!p) return;
  install.prompt = window.ringaInstall = null;               // a question can be asked once
  await p.prompt();
}

/** the colour of the browser's own bar, after the theme switch */
export function paintBar(theme) {
  for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = theme === 'dark' ? '#15152a' : '#ecede7';
}
