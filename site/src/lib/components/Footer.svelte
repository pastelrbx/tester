<script>
  import { PAGES, link, REPO } from '#lib/site.js';
  import { convert } from '#lib/shibo.js';
</script>

<footer class="foot">
  <div class="wrap">
    <p class="big" aria-hidden="true"><span class="sh">{convert('ringa')}</span></p>
    <div class="cols">
      <p class="about"><b>Ringa</b> is a small constructed language that sounds like Japanese and borrows its words from everywhere. <b>Shibo</b> is its script. Everything here is built from the data in the repository.</p>
      <nav aria-label="Footer">
        {#each PAGES as [href, label]}<a href={link(href)}>{label}</a>{/each}
        <a href="{REPO}/tree/main/data">Source on GitHub</a>
      </nav>
    </div>
  </div>
</footer>

<style>
  .foot { margin-top: clamp(40px, 6vw, 80px); padding: 0 0 40px; overflow: hidden; }
  .big { margin: 0; font-size: clamp(90px, 22vw, 260px); line-height: 1; color: var(--blue); opacity: .9; padding-bottom: .08em; pointer-events: none; white-space: nowrap; }
  .big .sh { display: inline-block; mix-blend-mode: var(--overprint); }
  .cols { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 24px 48px; padding-top: 22px; border-top: 3px solid var(--ink); }
  .about { color: var(--muted); font-size: 15px; max-width: 48ch; margin: 0; }
  .about b { color: var(--ink); }
  nav { display: flex; flex-wrap: wrap; gap: 6px 18px; align-content: flex-start; }
  nav a { color: var(--ink); font-weight: 700; font-size: 15px; text-decoration: none; }
  nav a:hover { color: var(--blue); text-decoration: underline; }
  @media (max-width: 720px) { .cols { grid-template-columns: minmax(0, 1fr); } }
</style>
