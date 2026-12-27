/* What Ringa Pro, the joke product page (/pro), claims. The jokes only work if the Ringa in them
   is right, so tools/test_pro.js runs every program through the translator and checks the counts. */

/** The programs in the editor. ringa -> says is checked against the translator. */
export const PROGRAMS = [
  { file: 'hello', ringa: 'Hayo weruto.', says: 'Hello world!',
    note: 'Two words. No semicolon, no build step, no folder called node_modules.',
    legacy: 'Hello world.', error: 'OK. Compiled in 1,500 years.' },
  { file: 'named-arguments', ringa: 'Mi su eda apo obu.', says: 'I eat an apple.',
    note: 'su marks who does it and obu marks what it happens to, so you can pass them in any order.',
    legacy: 'An apple eats me.', error: 'Error: wrong argument order. You have been eaten.' },
  { file: 'time-travel', ringa: 'Apo obu mi su zoeda.', says: 'I ate an apple.',
    note: 'Put zo- on the verb and it is in the past. That is the whole feature.',
    legacy: 'I eated an apple.', error: 'Error: “eated” is not a function. Did you mean “ate”?' },
  { file: 'not', ringa: 'Apo obu mi su nyuzoeda.', says: 'I did not eat an apple.',
    note: 'nyu- is the ! operator. It also holds up in court.',
    legacy: 'I not ate an apple.', error: 'Error: missing dependency “did”.' },
  { file: 'sudo', ringa: 'Kafe obu mi na gibu po.', says: 'Please give me coffee.',
    note: 'po means please. It is sudo, but for people.',
    legacy: 'Coffee.', error: 'Error 403: Rude.' },
  { file: 'minified', ringa: 'Apo mi eda.', says: 'I eat an apple.',
    note: 'Among friends you can drop su and obu. Your production build is 38% smaller.',
    legacy: 'Me apple eat.', error: 'Warning: people are staring.' },
  { file: 'known-issue', ringa: 'Mi apo eda.', says: 'The apple eats me.',
    note: 'Minify it in the wrong order and the apple eats you. This is documented, so it is a feature.',
    legacy: '', error: '' },
];

/** The benchmarks. We picked the direction of each one after seeing the results. */
export const benchmarks = (words) => [
  { name: 'Irregular verbs', better: 'Lower is better', ringa: 0, english: 200, about: true,
    small: 'Ringa verbs never change. English verbs go, went and are gone.' },
  { name: 'Forms of “to be”', better: 'Lower is better', ringa: 0, english: 8,
    small: 'Be, am, is, are, was, were, been, being. In Ringa “this is a cat” is Dito su kato, and nobody misses the verb.' },
  { name: 'Ways to say “ough”', better: 'Lower is better', ringa: 0, english: 8,
    small: 'Though, through, rough, cough, bough, bought, borough, hiccough.' },
  { name: 'Words to install', better: 'Lower is better', ringa: words, english: 171476,
    small: `${(100 - (words / 171476) * 100).toFixed(1)}% smaller than the words in current use in the Oxford English Dictionary. Fits on one brain.` },
  { name: 'Syllables per apple', better: 'Higher is better', ringa: 8, english: 5,
    small: 'Apo obu mi su eda, against “I eat an apple”. More syllables per second of apple. We call this throughput.' },
  { name: 'Native speakers', better: 'Lower is better this time', ringa: 0, english: 390000000, about: true,
    small: 'Zero legacy users. Nobody can tell you that you are saying it wrong.' },
];

export const TABLE = [
  ['Words are said the way they are spelled', 'Yes', 'Colonel', 'You read it aloud?'],
  ['Named arguments', 'Yes: su, obu', 'No', 'Only in the nice ones'],
  ['A cat in the documentation', 'Constantly', 'Sometimes', 'Only as a command'],
  ['Works without electricity', 'Yes', 'Yes', 'No'],
  ['Undefined is not a function', 'Correct', 'Correct', 'Every Friday at 16:55'],
  ['*insert buzzword*', 'Yes', 'No', 'In beta'],
];

/** The statement from the founder: plain text and blanks. */
export const STATEMENT = ['At Ringa Pro we ', 'verb', ' the ', 'buzzword', ' of ', 'thing', ', so that ', 'customer', ' can ', 'outcome', ' at scale.'];
export const BLANKS = {
  verb: ['disrupt', 'reimagine', 'democratise', 'tokenise', 'unlock', '10x', 'sunset', 'vibe-code', 'pivot'],
  buzzword: ['agentic synergy', 'AI-native paradigm', 'zero-trust flywheel', 'serverless mindshare', 'quantum-ready roadmap', 'post-verbal stack', 'cloud-first holism', 'blockchain (sorry)'],
  thing: ['talking', 'nouns', 'the letter u', 'asking for coffee', 'verbs at the end', 'small talk', 'the humble apple'],
  customer: ['stakeholders', 'cats', 'thought leaders', 'people with mouths', 'early adopters', 'your mother', 'the entire C-suite'],
  outcome: ['circle back', 'move the needle', 'eat an apple', 'say “cat”', 'leverage their tongues', 'shift left', 'touch base'],
};

/** A mouth's day in half hours: [from, to, what, up?]. */
export const DAY = [
  [0, 7, 'Scheduled maintenance (asleep)', false],
  [7, 7.5, 'Up, but mumbling', true],
  [7.5, 8, 'Down: breakfast', false],
  [8, 12, 'Up', true],
  [12, 12.5, 'Down: lunch', false],
  [12.5, 15, 'Up', true],
  [15, 15.5, 'Down: toffee incident', false],
  [15.5, 18, 'Up', true],
  [18, 19, 'Down: dinner', false],
  [19, 23, 'Up', true],
  [23, 23.5, 'Down: toothbrush', false],
  [23.5, 24, 'Up, talking in sleep', true],
];
export const uptime = () => (DAY.reduce((n, [a, b, , up]) => n + (up ? b - a : 0), 0) / 24) * 100;

export const QUOTES = [
  ['Since you switched to Ringa I have been eaten in every single example.', 'apo', 'an apple'],
  ['I am in all of the documentation. I have not been paid.', 'kato', 'a cat'],
  ['I was told this would be about sports.', 'baru', 'a ball'],
];

export const PLANS = [
  ['Free', 'The whole language. Every word, the script, the voice and the lessons.', 'Start now', 'learn'],
  ['Pro', 'Everything in Free, and you may tell people that you are on Pro.', 'Join the waitlist', 'list'],
  ['Enterprise', 'Everything in Pro, but first there is a 45-minute call about whether to have a call.', 'Join the waitlist', 'list'],
];
