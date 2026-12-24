<script>
  /* The cover drawing of a reading text (data/texts/<id>.json), printed in the site's spot
     inks on its own coloured sheet, so it looks the same in the light and the dark theme.
     `live` sets the one moving thing in each picture going: the steam, the tail, the moon. */
  let { id, live = false } = $props();
  const uid = $props.id();
  const dots = `url(#${uid}-dots)`, lines = `url(#${uid}-lines)`;
</script>

{#snippet star(x, y, s = 1)}
  <path class="tw" style="--d:{(x * 7 + y) % 9 / 4}s" transform="translate({x} {y}) scale({s})" d="M0-11 3-3l8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffd23f" />
{/snippet}
{#snippet sleepingCat(x, y, fill, eye)}
  <g transform="translate({x} {y})">
    <path d="M-70 26c-6-40 24-60 66-58 40 2 70 22 68 58z" {fill} />
    <path d="M-78 26c-8-18-4-34 6-40l-2-18 16 10c8-2 16-2 24 0l16-10-1 19c9 9 11 25 3 39z" {fill} />
    <path d="M62 24c22 6 34-6 28-20" fill="none" stroke={fill} stroke-width="13" stroke-linecap="round" />
    <path d="M-60 8q6 6 12 0M-34 8q6 6 12 0" fill="none" stroke={eye} stroke-width="4" stroke-linecap="round" />
    <path d="M-45 14h8l-4 5z" fill="#ff5aac" />
  </g>
{/snippet}

<svg viewBox="0 0 320 320" class:live aria-hidden="true" focusable="false">
  <defs>
    <pattern id="{uid}-dots" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="4.5" cy="4.5" r="2.3" fill="#1d1a3a" /></pattern>
    <pattern id="{uid}-lines" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><rect width="3" height="8" fill="#1d1a3a" /></pattern>
  </defs>

  {#if id === 'hello'}
    <rect width="320" height="320" fill="#ffd23f" />
    <circle cx="160" cy="330" r="120" fill="#ff5aac" />
    <circle cx="160" cy="330" r="120" fill={dots} opacity=".18" />
    <g class="bob">
      <path d="M38 62c0-18 14-30 32-30h94c18 0 30 13 30 30v44c0 18-13 30-30 30h-62l-32 30 4-31c-22-2-36-12-36-29z" fill="#2a55c0" />
      <path d="M72 76h84M72 100h52" stroke="#f4f1e4" stroke-width="11" stroke-linecap="round" />
    </g>
    <g class="bob late">
      <path d="M282 172c0-17-13-28-30-28h-84c-17 0-29 12-29 28v36c0 17 12 28 29 28h56l30 28-3-29c20-1 31-11 31-27z" fill="#1d1a3a" />
      <circle cx="180" cy="190" r="8" fill="#f4f1e4" /><circle cx="210" cy="190" r="8" fill="#f4f1e4" /><circle cx="240" cy="190" r="8" fill="#f4f1e4" />
    </g>
  {:else if id === 'my-dog'}
    <rect width="320" height="320" fill="#ff5aac" />
    <rect y="248" width="320" height="72" fill="#2a55c0" />
    <path class="wag" style="transform-origin:78px 190px" d="M82 194c-34-6-46-36-34-62" fill="none" stroke="#1d1a3a" stroke-width="20" stroke-linecap="round" />
    <path d="M66 270v-60c0-34 24-52 58-52h54l60 10v102h-34v-46h-72v46z" fill="#1d1a3a" />
    <path d="M168 176c-8-54 14-92 58-92 26 0 38 14 42 30l24 8c10 4 10 30-6 34-16 5-28 6-38 6l-10 34z" fill="#1d1a3a" />
    <path d="M186 96c-26 4-34 36-22 66 16-4 34-26 36-52z" fill="#4a4580" />
    <circle cx="236" cy="116" r="6" fill="#f4f1e4" /><circle cx="292" cy="126" r="8" fill="#ffd23f" />
    <g class="wag" style="transform-origin:264px 152px">
      <path d="M250 150h28v44c0 8 4 12 14 16 12 6 10 24-6 24h-20c-12 0-18-8-18-20z" fill="#f4f1e4" />
      <path d="M250 164h28M250 178h28" stroke="#0b7d48" stroke-width="6" />
    </g>
    <path d="M196 172l38 14" stroke="#ffd23f" stroke-width="9" stroke-linecap="round" />
  {:else if id === 'cafe'}
    <rect width="320" height="320" fill="#2a55c0" />
    <circle cx="160" cy="170" r="118" fill="#ffd23f" />
    <ellipse cx="156" cy="252" rx="112" ry="20" fill="#1d1a3a" />
    <ellipse cx="156" cy="246" rx="112" ry="20" fill="#f4f1e4" />
    <path d="M224 160c40-8 52 50-14 56" fill="none" stroke="#ff5aac" stroke-width="15" />
    <path d="M78 142h156c0 62-22 102-78 102s-78-40-78-102z" fill="#ff5aac" />
    <path d="M190 142h44c0 62-22 102-78 102 28-14 36-50 34-102z" fill={dots} opacity=".3" />
    <ellipse cx="156" cy="142" rx="78" ry="17" fill="#1d1a3a" />
    <g fill="none" stroke="#1d1a3a" stroke-width="9" stroke-linecap="round">
      <path class="steam" d="M124 112c-14-16 14-26 0-46" /><path class="steam late" d="M158 106c-14-18 14-30 0-54" /><path class="steam" d="M192 112c-14-16 14-26 0-46" />
    </g>
  {:else if id === 'counting'}
    <rect width="320" height="320" fill="#19a866" />
    <circle cx="256" cy="64" r="34" fill="#ffd23f" />
    <g class="breathe" style="transform-origin:160px 290px">
      {@render sleepingCat(164, 252, '#1d1a3a', '#f4f1e4')}
      {@render sleepingCat(152, 194, '#f4f1e4', '#1d1a3a')}
      {@render sleepingCat(166, 136, '#ffd23f', '#1d1a3a')}
    </g>
    <rect y="277" width="320" height="43" fill="#ff5aac" />
  {:else if id === 'market'}
    <rect width="320" height="320" fill="#ffd23f" />
    <g>
      {#each [0, 1, 2, 3, 4, 5, 6, 7] as i}<path d="M{i * 40} 0h40v62a20 20 0 0 1-40 0z" fill={i % 2 ? '#f4f1e4' : '#ff5aac'} />{/each}
    </g>
    {#each [[78, 186], [130, 176], [184, 184], [238, 176], [104, 214], [160, 208], [214, 214]] as [x, y], i}
      <g class={i === 3 ? 'hop' : ''}>
        <path d="M{x} {y - 22}c26-14 34 8 28 26-6 20-20 24-28 18-8 6-22 2-28-18-6-18 2-40 28-26z" fill={i % 3 === 1 ? '#19a866' : '#e2386f'} />
        <path d="M{x} {y - 22}q0-12 9-16" fill="none" stroke="#1d1a3a" stroke-width="5" stroke-linecap="round" />
      </g>
    {/each}
    <path d="M36 214h248l-16 84H52z" fill="#2a55c0" />
    <path d="M41 240h238M47 270h226" stroke="#1d1a3a" stroke-width="6" />
    <path d="M36 214h248l-16 84H52z" fill={dots} opacity=".16" />
  {:else if id === 'my-day'}
    <rect width="320" height="320" fill="#2a55c0" />
    <path d="M70 0h180l54 250H16z" fill="#ffd23f" />
    <path d="M116 0h88l22 44H94z" fill="#ff5aac" />
    <path d="M160 268c-40-26-86-26-128-14v36c42-12 88-12 128 12 40-24 86-24 128-12v-36c-42-12-88-12-128 14z" fill="#f4f1e4" />
    <path d="M160 268v34" stroke="#1d1a3a" stroke-width="5" />
    <path class="wag" style="transform-origin:210px 244px" d="M206 246c40 8 60-14 46-44" fill="none" stroke="#1d1a3a" stroke-width="15" stroke-linecap="round" />
    <path d="M104 256c-6-50 4-86 24-100l-4-42 26 20h24l26-20-4 42c22 16 32 54 26 100-40 12-80 12-118 0z" fill="#1d1a3a" />
    <circle cx="146" cy="164" r="8" fill="#ffd23f" class="blink" /><circle cx="180" cy="164" r="8" fill="#ffd23f" class="blink" />
    <path d="M157 178h12l-6 7z" fill="#ff5aac" />
  {:else if id === 'cat'}
    <rect width="320" height="320" fill="#ff5aac" />
    <circle cx="224" cy="96" r="66" fill="#ffd23f" />
    <g class="hop">
      <path d="M186 118c-6-30 18-52 46-44 14-16 36-12 40 6l18 6-16 10c0 30-22 48-50 46-20-2-34-10-38-24z" fill="#2a55c0" />
      <path d="M204 112c14-12 34-8 40 8-12 14-32 12-40-8z" fill="#f4f1e4" /><circle cx="258" cy="84" r="5" fill="#1d1a3a" />
      <path d="M222 140v18M238 138v18" stroke="#1d1a3a" stroke-width="5" stroke-linecap="round" />
    </g>
    <rect x="150" y="156" width="170" height="16" fill="#1d1a3a" /><rect x="282" y="170" width="14" height="150" fill="#1d1a3a" />
    <path class="wag" style="transform-origin:52px 296px" d="M54 296c-34-8-38-44-20-60" fill="none" stroke="#1d1a3a" stroke-width="15" stroke-linecap="round" />
    <path d="M48 320c-4-54 4-92 24-108l-6-44 28 22h26l28-22-6 46c22 20 30 58 26 106z" fill="#1d1a3a" />
    <circle cx="94" cy="222" r="9" fill="#ffd23f" /><circle cx="128" cy="222" r="9" fill="#ffd23f" /><circle cx="97" cy="219" r="4" fill="#1d1a3a" /><circle cx="131" cy="219" r="4" fill="#1d1a3a" />
    <path d="M105 238h12l-6 7z" fill="#ff5aac" />
  {:else if id === 'pancakes'}
    <rect width="320" height="320" fill="#19a866" />
    <circle cx="176" cy="60" r="150" fill={dots} opacity=".14" />
    <g class="flip">
      <ellipse cx="146" cy="98" rx="76" ry="22" fill="#b9670f" /><ellipse cx="146" cy="91" rx="76" ry="22" fill="#ffd23f" />
      <rect x="130" y="76" width="34" height="18" rx="4" fill="#f4f1e4" transform="rotate(-8 147 85)" />
    </g>
    <path d="M232 214l76-34" stroke="#ff5aac" stroke-width="22" stroke-linecap="round" />
    <path d="M36 200h212c-4 38-28 56-60 56H96c-32 0-56-18-60-56z" fill="#1d1a3a" />
    <ellipse cx="142" cy="200" rx="106" ry="20" fill="#4a4580" />
    <path class="steam" d="M96 282q10 14 0 26M142 278q12 16 0 32M188 282q10 14 0 26" fill="none" stroke="#ffd23f" stroke-width="10" stroke-linecap="round" />
  {:else if id === 'weather'}
    <rect width="320" height="320" fill="#2a55c0" />
    <circle cx="238" cy="78" r="46" fill="#ffd23f" />
    <path class="drift" d="M54 112c-34-2-36-44-4-48 4-34 52-42 68-14 26-14 54 6 50 32 26 2 26 32 0 32z" fill="#f4f1e4" />
    <g class="rain" stroke="#ff5aac" stroke-width="8" stroke-linecap="round">
      {#each [[40, 142], [84, 156], [128, 140], [254, 150], [292, 168], [24, 206], [300, 226]] as [x, y]}<path d="M{x} {y}l-8 24" />{/each}
    </g>
    <path d="M168 150v134c0 28-40 28-40 2" fill="none" stroke="#1d1a3a" stroke-width="10" stroke-linecap="round" />
    <path d="M60 222c4-56 50-90 108-90s104 34 108 90c-14-16-40-16-54 0-14-16-40-16-54 0-14-16-40-16-54 0-14-16-40-16-54 0z" fill="#ff5aac" />
    <path d="M114 222c2-50 22-82 54-90 32 8 52 40 54 90-14-16-40-16-54 0-14-16-40-16-54 0z" fill="#ffd23f" />
  {:else if id === 'wrong-number'}
    <rect width="320" height="320" fill="#ffd23f" />
    <path d="M0 236c60-24 110 24 170 0s90-10 150 6v78H0z" fill="#19a866" />
    <g class="ring" style="transform-origin:120px 130px">
      <path d="M34 116c-14-60 34-92 86-92s100 32 86 92l-44 8c-6-30-10-36-42-36s-36 6-42 36z" fill="#1d1a3a" />
      <path d="M34 116l44 8-2 16-44-4zM206 116l-44 8 2 16 44-4z" fill="#ff5aac" />
    </g>
    <path d="M56 142c0 40 40 14 40 44s-42 10-30 44 60 6 74 28 40 26 72 6" fill="none" stroke="#1d1a3a" stroke-width="7" stroke-linecap="round" />
    <g transform="rotate(24 236 220)"><path d="M230 176h14v104a7 7 0 0 1-14 0z" fill="#2a55c0" /><ellipse cx="237" cy="154" rx="27" ry="37" fill="#2a55c0" /><ellipse cx="237" cy="150" rx="16" ry="24" fill="#f4f1e4" /></g>
  {:else if id === 'lullaby'}
    <rect width="320" height="320" fill="#1d1a3a" />
    {@render star(56, 62, 1.3)}{@render star(118, 30)}{@render star(272, 176, 1.1)}{@render star(36, 156, .8)}{@render star(284, 40, .9)}
    <path d="M236 60a62 62 0 1 0 8 100 78 78 0 0 1-8-100z" fill="#ffd23f" />
    <path d="M160 112q8 8 17 1" fill="none" stroke="#1d1a3a" stroke-width="5" stroke-linecap="round" />
    <g class="rock" style="transform-origin:160px 300px">
      <path d="M62 204h196c0 44-26 74-98 74s-98-30-98-74z" fill="#ff5aac" />
      <path d="M62 204h196c0 44-26 74-98 74 40-14 56-40 54-74z" fill={dots} opacity=".25" />
      <path d="M96 204c4-30 24-40 44-40 18 0 32 12 36 40z" fill="#f4f1e4" /><path d="M124 190q6 6 12 0M146 190q6 6 12 0" stroke="#1d1a3a" stroke-width="4" fill="none" stroke-linecap="round" />
      <path d="M166 204c10-22 50-24 78 0z" fill="#2a55c0" />
      <path d="M58 284q102 34 204 0" fill="none" stroke="#f4f1e4" stroke-width="12" stroke-linecap="round" />
    </g>
  {:else if id === 'moon'}
    <rect width="320" height="320" fill="#2a55c0" />
    <path d="M0 0h320v200c-60 24-250 24-320 0z" fill="#1d1a3a" />
    {@render star(48, 60)}{@render star(262, 46, 1.2)}{@render star(284, 132, .8)}{@render star(88, 118, .7)}
    <path d="M78 156c0-104 164-104 164 0" fill="none" stroke="#f4f1e4" stroke-width="7" />
    <path d="M64 156h192l-24 136H88z" fill="#ff5aac" />
    <path d="M200 156h56l-24 136h-44z" fill={dots} opacity=".3" />
    <ellipse cx="160" cy="156" rx="96" ry="30" fill="#8eaaff" />
    <g class="bob"><ellipse cx="160" cy="156" rx="46" ry="20" fill="#ffd23f" /><ellipse cx="146" cy="152" rx="8" ry="3.5" fill="#e0a800" /><ellipse cx="174" cy="160" rx="10" ry="4" fill="#e0a800" /></g>
    <path d="M100 168q14 8 28 5M198 170q14 0 24-6" fill="none" stroke="#f4f1e4" stroke-width="4" stroke-linecap="round" />
  {:else if id === 'graduation'}
    <rect width="320" height="320" fill="#ffd23f" />
    <rect y="262" width="320" height="58" fill="#ff5aac" />
    <path d="M92 28h16v262H92zM212 158h16v132h-16z" fill="#2a55c0" /><path d="M92 44h20v76H92z" fill="#2a55c0" /><rect x="84" y="150" width="152" height="18" rx="5" fill="#2a55c0" />
    <path d="M108 44h10v90h-10z" fill="#1d1a3a" opacity=".3" />
    <path d="M136 148l58 2-20-58z" fill="#f4f1e4" /><path d="M136 148l58 2-3-9-52-3z" fill="#b9670f" /><circle cx="172" cy="122" r="6" fill="#e2386f" /><circle cx="160" cy="135" r="5" fill="#e2386f" />
    <g class="breathe" style="transform-origin:164px 288px"><g transform="translate(46 80) scale(.74)">{@render sleepingCat(162, 254, '#1d1a3a', '#f4f1e4')}</g></g>
    <g transform="rotate(12 270 80)"><rect x="246" y="52" width="48" height="62" rx="4" fill="#19a866" /><path d="M256 70h28M256 82h20" stroke="#f4f1e4" stroke-width="5" stroke-linecap="round" /></g>
  {:else if id === 'island'}
    <rect width="320" height="320" fill="#ffd23f" />
    <circle cx="74" cy="70" r="32" fill="#ff5aac" />
    <path d="M92 158c20-34 116-34 138 0z" fill="#19a866" />
    <path d="M170 140c4-36-4-60-14-78" fill="none" stroke="#1d1a3a" stroke-width="10" stroke-linecap="round" />
    <g class="sway" style="transform-origin:156px 62px" fill="#0b7d48"><path d="M156 62c-20-26-52-18-60 6 20-10 40-8 60-6zM156 62c4-32 40-40 58-20-22 0-40 8-58 20zM156 62c26-8 50 10 48 34-12-18-28-28-48-34zM156 62c-26 0-44 20-36 42 8-20 18-32 36-42z" /></g>
    <path d="M0 156h320v164H0z" fill="#2a55c0" />
    <g class="breathe" style="transform-origin:160px 320px">
      <path d="M58 320c-6-88 40-132 102-132s108 44 102 132z" fill="#8eaaff" /><path d="M200 196c40 18 66 60 62 124h-40c10-50 4-94-22-124z" fill={dots} opacity=".22" />
      <path d="M100 252q14 12 28 0M192 252q14 12 28 0" fill="none" stroke="#1d1a3a" stroke-width="7" stroke-linecap="round" /><path d="M148 254c-8 26-10 32 12 32s20-6 12-32z" fill="#ff5aac" /><path d="M136 302q24 10 48 0" fill="none" stroke="#1d1a3a" stroke-width="7" stroke-linecap="round" />
    </g>
    <path class="drift" d="M-20 164q20-16 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#f4f1e4" stroke-width="8" stroke-linecap="round" />
  {:else if id === 'seasons'}
    <rect width="160" height="160" fill="#ff5aac" /><rect x="160" width="160" height="160" fill="#ffd23f" /><rect y="160" width="160" height="160" fill="#19a866" /><rect x="160" y="160" width="160" height="160" fill="#2a55c0" />
    <g class="sway" style="transform-origin:80px 150px"><path d="M80 150V84" stroke="#1d1a3a" stroke-width="8" /><path d="M80 126c-8-18-26-20-36-14 6 16 22 20 36 14z" fill="#0b7d48" />{#each [0, 72, 144, 216, 288] as a}<ellipse cx="80" cy="46" rx="14" ry="20" fill="#f4f1e4" transform="rotate({a} 80 66)" />{/each}<circle cx="80" cy="66" r="11" fill="#ffd23f" /></g>
    <g class="turn" style="transform-origin:240px 80px">{#each [0, 45, 90, 135, 180, 225, 270, 315] as a}<path d="M240 18v20" stroke="#ff5aac" stroke-width="10" stroke-linecap="round" transform="rotate({a} 240 80)" />{/each}<circle cx="240" cy="80" r="30" fill="#e2386f" /></g>
    <g class="sway" style="transform-origin:80px 190px"><path d="M80 186c50 24 48 78 0 108-48-30-50-84 0-108z" fill="#e2386f" /><path d="M80 200v106M80 236l22-16M80 236l-22-16M80 264l24-18M80 264l-24-18" stroke="#1d1a3a" stroke-width="5" stroke-linecap="round" /></g>
    <g class="turn" style="transform-origin:240px 240px" stroke="#f4f1e4" stroke-width="7" stroke-linecap="round">{#each [0, 60, 120, 180, 240, 300] as a}<path d="M240 240v-50M240 208l-14-12M240 208l14-12" fill="none" transform="rotate({a} 240 240)" />{/each}</g>
  {:else if id === 'cake'}
    <rect width="320" height="320" fill="#ff5aac" />
    <path d="M58 320c-14-60-20-150 4-222l-12-58 56 28c34-14 74-14 108 0l56-28-12 58c24 72 18 162 4 222z" fill="#1d1a3a" />
    <path d="M118 230c12 50 72 50 84 0 10 40 10 66 6 90h-96c-4-24-4-50 6-90z" fill="#4a4580" />
    <circle cx="112" cy="136" r="46" fill="#f4f1e4" /><circle cx="208" cy="136" r="46" fill="#f4f1e4" />
    <g class="look"><circle cx="112" cy="140" r="21" fill="#2a55c0" /><circle cx="208" cy="140" r="21" fill="#2a55c0" /><circle cx="112" cy="140" r="10" fill="#1d1a3a" /><circle cx="208" cy="140" r="10" fill="#1d1a3a" /></g>
    <circle cx="112" cy="136" r="48" fill="none" stroke="#ffd23f" stroke-width="9" /><circle cx="208" cy="136" r="48" fill="none" stroke="#ffd23f" stroke-width="9" /><path d="M156 130q4-6 8 0" fill="none" stroke="#ffd23f" stroke-width="9" />
    <path d="M148 168h24l-12 24z" fill="#ffd23f" />
    <ellipse cx="160" cy="284" rx="86" ry="18" fill="#f4f1e4" /><ellipse cx="160" cy="280" rx="56" ry="9" fill="#d9d4c0" />
    <circle cx="160" cy="266" r="15" fill="#e2386f" /><path d="M160 252q4-22 24-26" fill="none" stroke="#19a866" stroke-width="5" stroke-linecap="round" />
  {:else if id === 'dragon'}
    <rect width="320" height="320" fill="#ffd23f" />
    <path d="M0 320V120C20 30 90 0 160 0s140 30 160 120v200z" fill="#1d1a3a" /><path d="M0 0h320v120C300 30 230 0 160 0S20 30 0 120z" fill="#ff5aac" />
    <path d="M52 320c-10-84 26-118 78-118 34 0 52 24 52 60v58z" fill="#19a866" /><path d="M130 202c34 0 52 24 52 60v58h-34c10-50 8-90-18-118z" fill={dots} opacity=".3" />
    <path d="M62 226l-28-8 14 30-24 6 22 24" fill="#ff5aac" />
    <path d="M92 216c-14-60 6-122 66-122l70 26c20 8 22 40-2 44l-62 6-16 48z" fill="#19a866" />
    <path d="M122 100l-6-42 32 34zM156 92l8-40 20 44z" fill="#ffd23f" />
    <path d="M150 124h30" stroke="#1d1a3a" stroke-width="6" stroke-linecap="round" /><circle cx="164" cy="132" r="12" fill="#f4f1e4" /><circle class="look" cx="166" cy="134" r="6" fill="#1d1a3a" /><circle cx="224" cy="134" r="4.5" fill="#1d1a3a" />
    <circle cx="164" cy="132" r="19" fill="none" stroke="#ff5aac" stroke-width="6" />
    <path class="steam" d="M246 128c16-10 10-24 24-30" fill="none" stroke="#ff5aac" stroke-width="9" stroke-linecap="round" />
    <path d="M218 224c-26-16-52-16-78-8v78c26-8 52-8 78 8 26-16 52-16 78-8v-78c-26-8-52-8-78 8z" fill="#2a55c0" /><path d="M218 232c-22-14-46-14-68-8v58c22-6 46-4 68 8 22-12 46-14 68-8v-58c-22-6-46-6-68 8z" fill="#f4f1e4" /><path d="M218 232v58" stroke="#1d1a3a" stroke-width="4" />
    <path d="M164 242q20-4 38 4M164 258q20-4 38 4M234 246q18-8 38-4M234 262q18-8 38-4" fill="none" stroke="#8eaaff" stroke-width="5" stroke-linecap="round" />
  {:else if id === 'bridge'}
    <rect width="320" height="320" fill="#8eaaff" /><circle cx="160" cy="84" r="44" fill="#ffd23f" />
    <path d="M0 190c30-14 62-10 84 6v124H0zM320 190c-30-14-62-10-84 6v124h84z" fill="#19a866" />
    <path d="M18 186v-50l28-24 28 24v54zM256 190v-54l22-22 24 22v52z" fill="#f4f1e4" /><path d="M10 140l36-34 36 34zM248 140l30-32 32 32z" fill="#e2386f" /><rect x="38" y="154" width="16" height="32" fill="#1d1a3a" /><rect x="272" y="156" width="14" height="32" fill="#1d1a3a" />
    <path d="M70 222h180v98H70z" fill="#2a55c0" /><path class="drift" d="M66 292q16-13 32 0t32 0 32 0 32 0 32 0" fill="none" stroke="#f4f1e4" stroke-width="7" stroke-linecap="round" />
    <path d="M58 246c30-60 174-60 204 0l-20 22c-36-42-128-42-164 0z" fill="#1d1a3a" /><path d="M98 226l10 18M134 208l6 20M186 208l-6 20M222 226l-10 18" stroke="#8eaaff" stroke-width="5" stroke-linecap="round" />
    <path d="M112 200v-24M208 200v-24" stroke="#1d1a3a" stroke-width="15" stroke-linecap="round" /><circle cx="112" cy="156" r="13" fill="#1d1a3a" /><circle cx="208" cy="156" r="13" fill="#1d1a3a" />
    <g class="hop"><circle cx="160" cy="176" r="17" fill="#ff5aac" /><path d="M145 170q15 10 30 0" fill="none" stroke="#f4f1e4" stroke-width="5" /></g>
  {:else if id === 'snail'}
    <rect width="320" height="320" fill="#8eaaff" />
    <g class="drift" fill="none" stroke="#f4f1e4" stroke-width="12" stroke-linecap="round"><path d="M20 70h150c34 0 34-44 6-44-20 0-24 22-10 28" /><path d="M96 106h150c36 0 36 44 6 42-18-2-20-20-8-24" /><path d="M8 134h70" /></g>
    <path d="M0 320c10-46 60-66 160-66s150 20 160 66z" fill="#1d1a3a" /><path d="M160 254c100 0 150 20 160 66H190c40-20 30-54-30-66z" fill={lines} opacity=".5" />
    <path d="M62 262c0-14 14-16 40-16h98c18 0 22-14 24-32l24-2c10 34-4 54-36 54H76c-8 0-14 0-14-4z" fill="#ffd23f" />
    <g class="sway" style="transform-origin:236px 214px"><path d="M228 216l-6-32M244 214l10-30" stroke="#ffd23f" stroke-width="7" stroke-linecap="round" /><circle cx="222" cy="180" r="7" fill="#1d1a3a" /><circle cx="255" cy="180" r="7" fill="#1d1a3a" /></g>
    <circle cx="146" cy="204" r="54" fill="#ff5aac" /><path d="M146 204c0-12 18-12 18 2 0 20-34 20-36-2-2-32 52-36 54 2 0 30-32 40-54 28" fill="none" stroke="#1d1a3a" stroke-width="8" stroke-linecap="round" />
  {:else if id === 'robot'}
    <rect width="320" height="320" fill="#1d1a3a" />
    {@render star(44, 54)}{@render star(278, 40, 1.2)}{@render star(290, 122, .8)}{@render star(28, 134, .7)}
    <path d="M160 64V38" stroke="#f4f1e4" stroke-width="7" /><circle cx="160" cy="32" r="11" fill="#ff5aac" class="blink" />
    <rect x="82" y="62" width="156" height="106" rx="24" fill="#2a55c0" /><rect x="102" y="86" width="116" height="56" rx="16" fill="#8eaaff" />
    <path d="M118 114q12 10 24 0M178 114q12 10 24 0" fill="none" stroke="#1d1a3a" stroke-width="7" stroke-linecap="round" />
    <rect x="64" y="180" width="192" height="140" rx="22" fill="#ff5aac" /><rect x="200" y="180" width="56" height="140" rx="22" fill={dots} opacity=".25" />
    <circle cx="160" cy="246" r="46" fill="#f4f1e4" /><circle cx="160" cy="246" r="46" fill="none" stroke="#1d1a3a" stroke-width="7" />
    <path d="M160 212v8M160 272v8M126 246h8M186 246h8" stroke="#1d1a3a" stroke-width="5" stroke-linecap="round" />
    <path d="M160 246l14 12" stroke="#1d1a3a" stroke-width="7" stroke-linecap="round" /><path class="turn" style="transform-origin:160px 246px" d="M160 246v-24" stroke="#e2386f" stroke-width="6" stroke-linecap="round" />
    <path class="note" d="M248 96v-34l26-8v32" fill="none" stroke="#ffd23f" stroke-width="7" stroke-linejoin="round" /><g class="note" fill="#ffd23f"><ellipse cx="241" cy="98" rx="10" ry="7" /><ellipse cx="267" cy="88" rx="10" ry="7" /></g>
  {:else}
    <rect width="320" height="320" fill="#2a55c0" />
    <path d="M160 100c-34-22-74-22-110-12v140c36-10 76-10 110 12 34-22 74-22 110-12V88c-36-10-76-10-110 12z" fill="#f4f1e4" /><path d="M160 100v140" stroke="#1d1a3a" stroke-width="6" />
  {/if}
</svg>

<style>
  svg { display: block; width: 100%; height: 100%; }
  .live :is(.bob, .hop, .wag, .steam, .breathe, .blink, .drift, .rain, .ring, .rock, .sway, .turn, .flip, .look, .note, .tw) { animation: 3s ease-in-out infinite; }
  .live .bob { animation-name: bob; }
  .live .late { animation-delay: -1.4s; }
  .live .hop { animation-name: hop; animation-duration: 2.4s; }
  .live .wag { animation-name: wag; animation-duration: .9s; }
  .live .steam { animation-name: steam; }
  .live .breathe { animation-name: breathe; animation-duration: 3.6s; }
  .live .blink { animation-name: blink; animation-duration: 4s; transform-box: fill-box; transform-origin: center; }
  .live .drift { animation-name: drift; animation-duration: 6s; }
  .live .rain { animation-name: rain; animation-duration: .9s; animation-timing-function: linear; }
  .live .ring { animation-name: ring; animation-duration: 2.2s; }
  .live .rock { animation-name: rock; animation-duration: 4s; }
  .live .sway { animation-name: sway; animation-duration: 4s; }
  .live .turn { animation-name: turn; animation-duration: 16s; animation-timing-function: linear; }
  .live .flip { animation-name: flip; animation-duration: 2.6s; transform-box: fill-box; transform-origin: center; }
  .live .look { animation-name: look; animation-duration: 5s; }
  .live .note { animation-name: bob; }
  .live .tw { animation-name: tw; animation-delay: var(--d); }
  @keyframes bob { 50% { translate: 0 -7px; } }
  @keyframes hop { 0%, 60%, 100% { translate: 0; } 75% { translate: 0 -14px; } 88% { translate: 0 2px; } }
  @keyframes wag { 50% { rotate: 9deg; } }
  @keyframes steam { 0% { opacity: .2; translate: 0 8px; } 50% { opacity: 1; } 100% { opacity: .2; translate: 0 -8px; } }
  @keyframes breathe { 50% { scale: 1.02 1.035; } }
  @keyframes blink { 0%, 92%, 100% { scale: 1; } 96% { scale: 1 .1; } }
  @keyframes drift { 50% { translate: 14px 0; } }
  @keyframes rain { from { translate: 6px -16px; opacity: 0; } 40% { opacity: 1; } to { translate: -4px 14px; opacity: 0; } }
  @keyframes ring { 0%, 40%, 100% { rotate: 0deg; } 5%, 15%, 25% { rotate: -5deg; } 10%, 20%, 30% { rotate: 5deg; } }
  @keyframes rock { 0%, 100% { rotate: -3deg; } 50% { rotate: 3deg; } }
  @keyframes sway { 0%, 100% { rotate: -4deg; } 50% { rotate: 5deg; } }
  @keyframes turn { to { rotate: 360deg; } }
  @keyframes flip { 0%, 100% { translate: 0 84px; rotate: 0deg; } 50% { translate: 0 -20px; rotate: 180deg; } }
  @keyframes look { 0%, 30%, 100% { translate: 0; } 40%, 55% { translate: -9px 4px; } 65%, 85% { translate: 9px 4px; } }
  @keyframes tw { 50% { opacity: .35; } }
</style>
