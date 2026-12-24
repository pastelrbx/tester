/* How names are spelled in different languages, as letter-to-sound rules.
   Used by adapt.js, which then squeezes the sounds into Ringa's syllable grid.

   One rule per item: before<letters>after=sounds
     letters   matched literally (lowercase, accents kept)
     before/after   optional regular expressions; V = a vowel letter, C = a consonant letter,
                    ^ and $ = the start and end of the word
     sounds    Ringa's own letters, plus l, th, dh, kh, ng, W (= oe/ö) and nothing at all for
               a silent letter. "." separates sounds that would read as one digraph (s.h).
   Longer letter groups win over shorter ones; within one length the first match wins.
   What no rule covers falls back to COMMON, then to the letter without its accent. */

const list = (s) => s.trim().split(/\s+/);

/* Letters that mean the same in most Latin alphabets. */
export const COMMON = list(`
  <ph>=f <sh>=sh <ch>=ch <th>=th <ck>=k <qu>=k <q>=k <x>=ks <c>[eiyéèêëíî]=s <c>=k <y>[aeiouáéíóúâêôàèäöüåøæ]=y V<y>=i <y>=i
  <á>=a <à>=a <â>=a <ā>=a <ă>=a <ã>=an <ą>=on <å>=o <ä>=e <æ>=e <ae>=ae
  <é>=e <è>=e <ê>=e <ë>=e <ē>=e <ė>=e <ę>=en <ě>=ye <ə>=e
  <í>=i <ì>=i <î>=i <ï>=i <ī>=i <į>=i <ı>=i <ý>=i
  <ó>=o <ò>=o <ô>=o <ō>=o <õ>=on <ő>=W <ö>=W <ø>=W <œ>=W <ơ>=o
  <ú>=u <ù>=u <û>=u <ū>=u <ů>=u <ű>=u <ü>=u <ų>=u <ư>=u
  <ç>=s <ć>=ch <č>=ch <ċ>=ch <ď>=d <đ>=d <ð>=d <þ>=th <ğ>= <ģ>=g <ķ>=k <ļ>=l <ľ>=l <ł>=w <ń>=ny <ň>=ny <ñ>=ny <ņ>=ny
  <ř>=rj <ś>=sh <š>=sh <ş>=sh <ș>=sh <ß>=s <ť>=t <ț>=ts <ţ>=ts <ź>=j <ż>=j <ž>=j
`);

const EN = list(`
  ^<kn>=n ^<gn>=n ^<wr>=r ^<wh>o=h <wh>=w ^<x>=z ^<mc>=mak ^<mac>[^eiyk]=mak ^<ts>=ts ^<rh>=r ^<ps>=s ^<ch>[lr]=k
  <tch>=ch <dge>=j <dg>=j <sch>=sh <shaun>=shon <tion>=shon <sion>=shon <ssh>=sh <gh>$=  V<gh>= <gh>=g <ght>=t
  <leigh>$=li <leigh>=li <eigh>=ei <igh>=ai <augh>=o <ough>=o <wood>=wud <stone>$=ston <ville>$=vil
  <ee>=i <ea>r[ln]=a <ea>=i <ei>=ei <ey>$=i <ey>=ei <ie>$=i <ie>=i <ay>=ei <ai>=ei <au>=o <aw>=o <oa>=o <oo>=u <ou>=au <oy>=oi <oi>=oi <ow>$=o <ow>=au <ew>=yu <ue>$=u <oe>$=o <eu>=yu <ia>$=ia
  C<y>$=i <y>[aeiou]=y C<y>=i
  <a>C[eé]$=ei <i>C[e]$=ai <o>C[e]$=o <u>C[e]$=u <y>C[e]$=ai <e>Ce$=i <a>st?ey?$=ei
  V.*C<e>$= V.*C<e>s$=
  <er>$=a <or>$=a <ar>$=a <our>=o <ur>C=a <ir>C=a <er>s$=a <er>son=a <or>=or <ar>=ar <er>V=er <er>=ar
  C<le>$=l <mb>$=m <mn>$=m <ng>[aeiou]=ng <ng>=ng
  <wa>[ltr]=wo <al>[kdt]=ol <all>=ol
  <u>CC=a ^C+<u>C$=a <u>=u
  <c>k= <cc>=k <g>[eiy]=j <gg>=g <j>=j <w>=w <h>[^aeiouy]= <h>$=
`);

const NO = list(`
  ^<hj>=y ^<gj>=y ^<lj>=y ^<hv>=v <skj>=sh <sj>=sh <stj>=sh <sk>[iyeø]=sh <kj>=sh <tj>=ch <sch>=sh <ch>=k <ck>=k <rs>=rs
  <øy>=oi <öj>=oi <ei>=ei <eg>n=ei <au>=au <ai>=ai <oi>=oi <aa>=o <gh>=g
  ^<g>[iy]=y ^<k>[iy]=sh <gn>=ngn <nd>$=n <ld>$=l <ig>$=i <rd>$=r <vd>$=v
  <æ>=e <ä>=e <ø>=W <ö>=W <å>=o <y>=i <j>=y <w>=v <z>=s <th>=t <c>[eiy]=s <c>=k <q>=k <qv>=kv <x>=ks <é>=e <ü>=u
`);

const DE = list(`
  <tzsch>=ch <tsch>=ch <sch>=sh ^<st>=sht ^<sp>=shp <chs>=ks [aou]<ch>=kh ^<ch>[lr]=k <ch>=h <ck>=k <tz>=ts <ph>=f <th>=t <qu>=kv <dt>$=t
  <äu>=oi <eu>=oi <ei>=ai <ey>=ai <ai>=ai <ay>=ai <ie>=i <au>=au <ah>=a <eh>=e <ih>=i <oh>=o <uh>=u <öh>=W <üh>=u <äh>=e
  <ä>=e <ö>=W <ü>=u <ß>=s <y>=u ^<y>=y <j>=y <w>=v <v>=f <z>=ts ^<s>[aeiouäöü]=z V<s>[aeiouäöü]=z <c>=k
`);

const NL = list(`
  ^<ch>[lr]=k <sch>=skh <sj>=sh <tj>=ch <ch>=kh <ck>=k <ph>=f <th>=t <ij>=ei <ei>=ei <ey>=ei <ui>=au <ou>=au <auw>=au <ouw>=au <au>=au <oe>=u <ie>=i <eu>=W <uu>=u <aa>=a <ee>=e <oo>=o <ieu>=yu
  <g>=kh <j>=y <y>=i <w>=w <v>=v <c>[eiy]=s <c>=k <x>=ks <qu>=kw <ng>=ng
`);

const FR = list(`
  <eaux>=o <eau>=o <aux>$=o <au>=o <oeu>=W <œu>=W <eu>=W <ou>V=w <ou>=u <oî>=wa <oi>=wa <oy>V=way <oy>=wa <ai>=e <aî>=e <ei>=e <ay>$=e <ey>$=e <ille>$=iy <aill>=ay <eill>=ey <uill>=uiy
  <ch>[lr]=k <ch>=sh <ph>=f <th>=t <gn>=ny <gu>[eiéèêy]=g <ge>[aou]=j <qu>=k <ç>=s <c>[eiyéèê]=s <c>=k <g>[eiyéèê]=j <j>=j <h>=
  <ain>$=an <aim>$=an <ein>$=an <ien>$=ian <in>$=an <in>[^aeiouyéèên]=an <im>[pb]=an <yn>$=an <en>[^aeiouyéèên]=an <em>[pbm]=an <an>=an <un>$=an
  <er>$=e <ez>$=e <et>$=e <es>$= <ent>$=an <ie>$=i <ée>$=e <ée>=e <ue>$=u
  V.*C<e>$= <elle>$=el <ette>$=et <enne>$=en <anne>$=an <onne>$=on
  V<s>V=z <ss>=s <d>$= <t>$= <ts>$= <s>$= <x>$= <p>$= <z>$= <ld>$=l
  <é>=e <è>=e <ê>=e <ë>=e <ï>=i <î>=i <ô>=o <û>=u <â>=a <œ>=W <y>V=y <y>=i <u>i=u <w>=w <e>=e
`);

const ES = list(`
  ^<ch>[lr]=k <ch>=ch <ll>=y <rr>=r <qu>=k <gu>[eiéí]=g <gü>=gu ^<hu>V=w <h>= <j>=h <ñ>=ny <z>=s <c>[eiéí]=s <c>=k <g>[eiéí]=h <v>=b <y>$=i <y>V=y <y>=i ^<x>=h V<x>V=h <x>=ks <ph>=f <th>=t
`);

const PT = list(`
  <ção>=san <ões>=ons <ão>$=an <ão>=an <ãe>=an <nh>=ny <lh>=ry ^<ch>[lr]=k <ch>=sh <qu>[eiéí]=k <qu>=kw <gu>[eiéí]=g <rr>=h ^<r>=h <ss>=s V<s>V=z V<x>=sh ^<x>=sh <x>=sh <ç>=s <c>[eiéí]=s <c>=k <g>[eiéí]=j <j>=j <h>= <z>$=s V<l>$=u V<l>C=u <m>$=n <o>$=u <os>$=us <ou>=o <y>=i <ph>=f <th>=t
`);

const IT = list(`
  <sch>=sk <sci>[aou]=sh <sc>[ei]=sh <gli>[aeou]=ry <gli>=ryi <gn>=ny <cci>[aou]=Qch <cc>[ei]=Qch <cch>=Qk <ggi>[aou]=Qj <gg>[ei]=Qj <ch>=k <gh>=g <ci>[aou]=ch <c>[eièéì]=ch <c>=k <gi>[aouò]=j <g>[eièéì]=j <qu>=kw <zz>=Qts <z>=dz <h>= <j>=y <y>=i <x>=ks <ph>=f <th>=t V<s>V=z
`);

const PL = list(`
  ^<ch>[lr]=k <szcz>=shch <sz>=sh <cz>=ch <rz>=j <dź>=j <dż>=j <dzi>V=j <dz>=dz <ch>=h <si>V=sh <si>=shi <ci>V=ch <ci>=chi <zi>V=j <zi>=ji <ni>V=ny <ł>=w <w>=v <ą>[pb]=om <ą>=on <ę>$=e <ę>=en <ó>=u <ć>=ch <ś>=sh <ź>=j <ż>=j <ń>=ny <j>=y V<y>=i <y>=i <c>=ts <x>=ks <th>=t
`);

/* Czech, Slovak, Slovene, Croatian, Bosnian, Serbian in Latin letters */
const CS = list(`
  ^<ch>[lr]=k <ch>=h <dž>=j <lj>=ry <nj>=ny <ou>=ou <č>=ch <ć>=ch <š>=sh <ž>=j <ř>=rj <đ>=j <ň>=ny <ě>=ye <ů>=u <ý>=i <j>=y <y>=i <c>=ts <w>=v <x>=ks <th>=t
`);

const TR = list(`<ç>=ch <ş>=sh <ğ>= <ı>=i <c>=j <j>=j <ö>=W <ü>=u <y>=y <h>=h <â>=a`);

/* No language assumed: every letter keeps the value it has in Ringa. */
const PLAIN = list(`
  ^<x>[iu]=sh ^<q>[iu]=ch
  ^<ch>[lr]=k <sch>=sh <tch>=ch <tsch>=ch <ts>=ts <dz>=dz <ny>[aeiou]=ny <kh>=k <gh>=g <bh>=b <dh>=d <jh>=j <zh>=j <ck>=k <th>=t <ph>=f <qu>=kw <c>[eiy]=s <c>=k <y>[aeiou]=y <y>=i <h>$= <j>=j
  <aa>=a <ee>=i <ii>=i <oo>=u <uu>=u <ou>=u
`);

/* id -> name shown to the visitor, rules, and whether a doubled consonant is held (Anna = an-na) */
export const READINGS = {
  en: { name: 'English', rules: EN },
  no: { name: 'Norwegian, Swedish, Danish', rules: NO },
  de: { name: 'German', rules: DE },
  nl: { name: 'Dutch', rules: NL },
  fr: { name: 'French', rules: FR },
  es: { name: 'Spanish', rules: ES },
  pt: { name: 'Portuguese', rules: PT },
  it: { name: 'Italian', rules: IT, held: true },
  pl: { name: 'Polish', rules: PL },
  cs: { name: 'Czech, Croatian', rules: CS },
  tr: { name: 'Turkish', rules: TR },
  plain: { name: 'letter by letter', rules: PLAIN },
};

/* Spellings that give a language away, tried in order. */
export const CLUES = [
  ['no', /[ðþ]|dóttir|sson$/],
  ['tr', /[ğışİ]|^ç|ç[aeiou]*n$/],
  ['de', /sch|tz/],
  ['pl', /[łąęśźżńć]|sz|cz|rz|(ski|ska|wicz)$/],
  ['cs', /[čšžřěůďťňđ]|(vić|ović|ová)$/],
  ['pt', /[ãõ]|[nl]h[aeo]|ção|lves$/],
  ['es', /ñ|(ez|ndez|ito|illo|illa)$|^gui|[áíóú]/],
  ['no', /[åøæ]|(sson|sen|dóttir|dottir|stad|gaard|gård|vik|heim)$|^(bj|hj|kj|fj|gj|sj|skj)|kj/],
  ['de', /[äöüß]|(mann|berg|stein|burg|bauer|hardt|wald|bach)$/],
  ['fr', /[èêëàâîïôûçœ]|é|(eau|eaux|ette|elle|ier|oux|aud|ault|ois|oit|ieu)$/],
  ['nl', /ij|uij|^van$|^de$|oek|aa[^r]/],
  ['it', /(ini|ucci|elli|etti|acci|occhi|cchi|zzi|ello|etta|isco)$|gli|cch/],
  ['en', /^(mc|kn|wr|wh|w)|ck|ee|ea|oo|igh|augh|ough|(ay|ey|ley|ie|le|er|ow|ew|aw|ue|th|sh|ton|ham|field|ford|man|son|ll|ss)$|[^aeiou]y$|[aeiouy][^aeiouywxh]e$|x$/],
];
