/* Names in other scripts -> the sound notation of rules.js. Scripts that spell their sounds
   out are read directly (Cyrillic, Greek, kana, Hangul); the rest have to be typed in Latin letters. */
const map = (s) => Object.fromEntries(s.trim().split(/\s+/).map((p) => p.split('=')));

const CYR = map(`а=a б=b в=v г=g ґ=g ѓ=g ғ=g д=d ђ=j е=e є=ye э=e ё=yo ж=j з=z и=i і=i ї=yi й=y ј=y к=k ќ=k қ=k л=l љ=ry м=m н=n њ=ny ң=ng о=o ө=W п=p р=r с=s т=t ћ=ch у=u ў=w ү=u ұ=u ф=f х=h һ=h ц=ts ч=ch џ=j ш=sh щ=sh ъ= ы=i ь= ю=yu я=ya ә=e`);
const GRK2 = map(`ου=u αι=e ει=i οι=i υι=i αυ=av ευ=ev μπ=b ντ=d γκ=g γγ=ng τσ=ts τζ=dz γι=y για=ya γιο=yo γιω=yo γιά=ya γιώ=yo γιό=yo`);
const GRK = map(`α=a β=v γ=g δ=dh ε=e ζ=z η=i θ=th ι=i κ=k λ=l μ=m ν=n ξ=ks ο=o π=p ρ=r σ=s ς=s τ=t υ=i φ=f χ=kh ψ=ps ω=o`);

const KANA = {};
const row = (kana, c) => [...kana].forEach((k, i) => { if (k !== '-') KANA[k] = c + 'aiueo'[i]; });
row('あいうえお', ''); row('かきくけこ', 'k'); row('がぎぐげご', 'g'); row('さ-すせそ', 's'); row('ざ-ずぜぞ', 'z');
row('た--てと', 't'); row('だ--でど', 'd'); row('なにぬねの', 'n'); row('はひ-へほ', 'h'); row('ばびぶべぼ', 'b');
row('ぱぴぷぺぽ', 'p'); row('まみむめも', 'm'); row('らりるれろ', 'r');
Object.assign(KANA, map(`し=shi じ=ji ち=chi ぢ=ji つ=tsu づ=zu ふ=fu や=ya ゆ=yu よ=yo わ=wa を=o ゔ=vu ん=N っ=Q`));
const SMALL = map(`ゃ=ya ゅ=yu ょ=yo ぁ=a ぃ=i ぅ=u ぇ=e ぉ=o`);

const H1 = 'g kk n d tt r m b pp s ss - j jj ch k t p h'.split(' ').map((x) => ({ '-': '', kk: 'k', tt: 't', pp: 'p', ss: 's', jj: 'j' })[x] ?? x);
const H2 = 'a e ya ye o e yo ye o wa we we yo u wo we wi yu u i i'.split(' ');
const H3 = ' k k k n n n t l k m p l l p l m p p t t ng t t k t p t'.split(' ');

/* a word in one of those scripts -> [{from, to}], or null if it is in none of them */
export function readScript(word) {
  const w = word.normalize('NFC').toLowerCase();
  const out = [];
  if (/^[\u0400-\u052f\u0300\u0301]+$/.test(w)) {
    for (const c of w.normalize('NFC')) if (CYR[c] !== undefined) out.push({ from: c, to: CYR[c] });
      else { const b = c.normalize('NFD')[0]; if (CYR[b]) out.push({ from: c, to: CYR[b] }); }
    // a soft vowel after a consonant: Таня = ta-nya, Женя; й at the end is a plain i
    out.forEach((t, i) => { if (t.to === 'y' && !/^[aeiou]/.test(out[i + 1]?.to || '')) t.to = 'i'; });
    return { name: 'Cyrillic', parts: out };
  }
  if (/^[\u0370-\u03ff\u1f00-\u1fff]+$/.test(w)) {
    const s = w.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (let i = 0; i < s.length;) {
      const n = [3, 2].find((k) => GRK2[s.slice(i, i + k)] !== undefined && s.length >= i + k);
      const k = n || 1, from = s.slice(i, i + k);
      out.push({ from, to: n ? GRK2[from] : GRK[from] ?? '' });
      i += k;
    }
    return { name: 'Greek', parts: out };
  }
  if (/^[\u3041-\u3096\u30a1-\u30fa\u30fc]+$/.test(w)) {
    const s = [...w].map((c) => (c >= 'ァ' && c <= 'ヶ' ? String.fromCharCode(c.charCodeAt(0) - 0x60) : c));
    for (const c of s) {
      const prev = out[out.length - 1];
      if (c === 'ー') { if (prev) prev.from += c; continue; }
      if (SMALL[c] && prev) {
        const base = prev.to.slice(0, -1);       // ki + ya = kya; shi + ya = sha; fu + a = fa
        prev.to = /(sh|ch|j)$/.test(base) || c < 'ゃ' ? base + SMALL[c].replace('y', '') : base + SMALL[c];
        prev.from += c;
      } else out.push({ from: c, to: KANA[c] ?? '' });
    }
    return { name: 'kana', parts: out };
  }
  if (/^[\uac00-\ud7a3]+$/.test(w)) {
    [...w].forEach((c, i) => {
      const n = c.charCodeAt(0) - 0xac00;
      let a = H1[Math.floor(n / 588)];
      if (!i) a = { g: 'k' }[a] || a;
      // a final consonant moves over to an empty next syllable
      const next = w.charCodeAt(i + 1) - 0xac00, open = next >= 0 && Math.floor(next / 588) === 11;
      let z = H3[n % 28];
      if (open) z = { k: 'g', p: 'b', t: 's' }[z] || z;
      out.push({ from: c, to: a + H2[Math.floor((n % 588) / 28)] + z });
    });
    return { name: 'Hangul', parts: out };
  }
  return null;
}
