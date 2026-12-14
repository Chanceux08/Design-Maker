// node design-maker/test-core.mjs  — tests the Design Maker core (kit, matcher, lookup, formats)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const DM = require('./core.js');
let fails = 0, n = 0;
function ok(cond, msg) { n++; if (!cond) { fails++; console.log('FAIL', msg); } }
const T = DM.TEMPLATES;
const SHAPES = new Set(['box', 'cyl', 'sphere', 'cone', 'card']);

function m(text) { return DM.matchText(text).recipe; }

// --- matcher
let r = m('The Tikbalang (/ˈtikbaˌlaŋ/) is a creature of Philippine folklore said to lurk in the mountains. It is a tall, bony humanoid creature with the head and hooves of a horse and disproportionately long limbs, to the point that its knees reach above its head when it squats down.');
ok(r.head === 'horse', 'tikbalang head horse: ' + r.head);
ok(r.legs === 'horse', 'tikbalang legs horse: ' + r.legs);
ok(r.build === 'thin', 'tikbalang thin: ' + r.build);
ok(r.arms === 'long', 'tikbalang long arms: ' + r.arms);
ok(r.height > 2.2, 'tikbalang tall: ' + r.height);
ok(r.body === 'human', 'tikbalang body human: ' + r.body);

r = m('A kapre is a mythical creature with a human-like appearance that is often described as a tree giant, being a tall, dark-coloured, hairy, and muscular creature. In Philippine folklore, kapres are giants that often dwell atop fruitless tree branches and smoke large cigars.');
ok(r.build === 'muscular', 'kapre muscular');
ok(r.height >= 3, 'kapre giant ' + r.height);
ok(r.extras.includes('cigar'), 'kapre cigar');
ok(r.extras.includes('hair') || r.extras.includes('longhair'), 'kapre hair');
ok(r.colors.skin !== DM.DEFAULT_RECIPE.colors.skin, 'kapre dark skin');
ok(r.body === 'human' && r.head === 'human', 'kapre human');

r = m('The manananggal is a mythical creature from the folklore of the Philippines. The creature is said to have the ability to detach and separate its upper torso from the lower part of its body. Its fangs and wings give it a vampire-like appearance.');
ok(r.half === true, 'manananggal half');
ok(r.wings === 'bat', 'manananggal bat wings: ' + r.wings);
ok(r.extras.includes('fangs'), 'manananggal fangs');

r = m(T.manananggal);
ok(r.body === 'human' && r.half && r.wings === 'bat', 'manananggal template stays a person with bat wings: ' + r.body);
r = m('babaeng may buntot ng isda');
ok(r.legs === 'fishtail', 'sirena TL fishtail: ' + r.legs);
ok(r.extras.includes('longhair'), 'sirena long hair');
r = m(T.sirena);
ok(r.legs === 'fishtail' && r.extras.includes('longhair') && r.body === 'human', 'sirena template');

r = m('Ang tikbalang o tigbalang ay isang nilalang na may mala-kabayong hitsura. Mayroon itong katawan ng isang tao subalit may mga paa ng isang kabayo.');
ok(r.head === 'horse' && r.legs === 'horse' && r.body === 'human', 'tikbalang TL: ' + JSON.stringify([r.head, r.legs, r.body]));

r = m('lalaking may ulo ng kabayo');
ok(r.head === 'horse' && r.body === 'human', 'lalaking may ulo ng kabayo');

r = m('a giant red dog');
ok(r.body === 'quad' && r.head === 'dog' && r.colors.fur === '#b02a2a' && r.height === 3.4, 'giant red dog ' + JSON.stringify([r.body, r.head, r.colors.fur]));

r = m('Ang kapre ay isang higanteng nasa puno, na may kataasan, maitim, mabalahibo, at maskulado, nakaupo sa puno upang manabako.');
ok(r.height >= 3 && r.build === 'muscular' && r.extras.includes('cigar'), 'kapre TL');

ok(!m(T.kapre).extras.includes('clothes'), 'kapre (a creature) has no clothes');
ok(m('a young woman wearing a dress').extras.includes('clothes'), 'dressed person has clothes');
ok(m('an old man').extras.includes('clothes'), 'plain person has clothes');
let res = DM.matchText('a friendly robot made of metal');
ok(res.hits.length === 0, 'unknown words → no hits: ' + JSON.stringify(res.hits));
ok(DM.matchText('').hits.length === 0, 'empty text');

// --- kit: every recipe combination builds valid parts
const C = DM.CHOICES;
let combos = 0;
for (const body of C.body) for (const head of C.head) for (const legs of C.legs) for (const wings of C.wings) {
  if (body !== 'human' && legs !== 'human') continue;
  const d = DM.buildDesign({ body, head, legs, wings, extras: C.extras, build: 'muscular', half: legs === 'none' });
  combos++;
  for (const p of d.parts) {
    if (!SHAPES.has(p.shape) || p.pos.length !== 3 || p.size.length !== 3 || [...p.pos, ...p.size].some(v => typeof v !== 'number' || !isFinite(v))) {
      ok(false, `bad part ${body}/${head}/${legs}/${wings}: ${JSON.stringify(p)}`); break;
    }
    if (p.group && !d.groups[p.group]) { ok(false, 'missing group ' + p.group); break; }
  }
}
ok(combos > 100, 'combos built ' + combos);
const tk = DM.buildDesign(m(T.tikbalang));
const top = Math.max(...tk.parts.map(p => p.pos[2] + p.size[2] / 2));
ok(Math.abs(top - 2.9) < 0.02, 'height honoured: ' + top);
const low = Math.min(...tk.parts.map(p => p.pos[2] - p.size[2] / 2));
ok(low > -0.02 && low < 0.05, 'stands on the floor: ' + low);
ok(tk.parts.every(p => p.id), 'parts have ids');
const front = tk.parts.find(p => p.id === 'head.snout');
ok(front && front.pos[1] < 0, 'snout points to the front (-y)');

// --- edits
const ed = DM.applyEdits(tk, { parts: { 'head.snout': { color: '#ff0000', size: [2, 1, 1] }, torso: { deleted: true } }, added: [{ id: 'add.1', shape: 'sphere', pos: [0, 0, 3], size: [0.2, 0.2, 0.2], color: '#fff' }] });
ok(ed.parts.find(p => p.id === 'head.snout').color === '#ff0000', 'edit colour');
ok(!ed.parts.find(p => p.id === 'torso'), 'edit delete');
ok(ed.parts.find(p => p.id === 'add.1'), 'edit add');
ok(tk.parts.find(p => p.id === 'torso'), 'edits do not change the original');
const raw = DM.applyEdits({ parts: [{ shape: 'box', pos: [0, 0, 1], size: [1, 1, 1], color: '#888' }] }, { parts: { p0: { move: [0, 0, 1] } } });
ok(raw.parts[0].pos[2] === 2, 'raw parts get ids and edits');

// --- formats
const blk = DM.skillBlock('Tikbalang!', tk);
const j = JSON.parse(blk.slice(blk.indexOf('{'), blk.lastIndexOf('}') + 1));
ok(j.designs.tikbalang && j.designs.tikbalang.parts.length === tk.parts.length, 'skill block');
ok(DM.readPasted(blk).name === 'tikbalang', 'read pasted block');
ok(DM.readPasted('hello').error, 'pasted junk → error');
const h = DM.shareHash('Tikbalang', tk);
const back = DM.readHash(h);
ok(back.name === 'tikbalang' && back.design.parts.length === tk.parts.length, 'share hash round trip');
ok(DM.readHash('#d=%7Bbroken').error, 'bad hash → error');
ok(DM.readHash('#q=kapre').query === 'kapre', 'query hash');
ok(DM.readHash('#d=' + encodeURIComponent(JSON.stringify({ designs: { x: { parts: [] } } }))).name === 'x', 'hash with designs');
ok(DM.claudePrompt('kapre', { text: 'a giant', url: 'u' }, tk).includes('a giant'), 'claude prompt');

// --- lookup with a fake network
function fake(map) {
  return async (url) => {
    for (const k in map) if (url.includes(k)) { const v = map[k]; if (v === 'throw') throw new Error('net'); return { ok: v !== 404, json: async () => v }; }
    return { ok: false, json: async () => ({}) };
  };
}
const ext = (t) => ({ type: 'standard', title: t, extract: 'x'.repeat(50) + ' ' + t, content_urls: { mobile: { page: 'https://w/' + t } } });
let L = await DM.lookup('sirena', fake({ 'en.wikipedia.org/api/rest_v1/page/summary/Sirena': 404, 'tl.wikipedia.org/api/rest_v1/page/summary/Sirena': ext('Sirena') }));
ok(L && L.lang === 'tl' && L.title === 'Sirena', 'EN 404 → TL');
L = await DM.lookup('kapre', fake({ 'en.wikipedia.org/api/rest_v1/page/summary/Kapre': ext('Kapre') }));
ok(L && L.lang === 'en', 'EN found');
L = await DM.lookup('bakunawa', fake({
  'summary/Bakunawa_(disambiguation)': { type: 'disambiguation', title: 'B', extract: 'may refer to'.repeat(10) },
  'summary/Bakunawa_dragon': ext('Bakunawa dragon'),
  'page/summary/Bakunawa': 404, 'en.wikipedia.org/w/api.php': { query: { search: [{ title: 'Bakunawa (disambiguation)' }, { title: 'Bakunawa dragon' }] } }
}));
ok(L && L.title === 'Bakunawa dragon', 'search, skipping disambiguation: ' + (L && L.title));
L = await DM.lookup('zzz', fake({}));
ok(L === null, 'nothing found → null');
L = await DM.lookup('kapre', async () => { throw new Error('offline'); });
ok(L && L.error === 'offline', 'offline → error');
L = await DM.lookup('a tall man with the head of a horse', fake({}));
ok(L && L.lang === 'typed', 'sentences are used directly');

console.log(`${n - fails}/${n} passed`);
process.exit(fails ? 1 : 0);
