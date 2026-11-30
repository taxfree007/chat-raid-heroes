// Hero page: character sheets for every Chat Raid hero, plus the hero designer.
(() => {
'use strict';
const A = window.ChatRaidArt;
const CFG = Object.assign({ title: 'Chat Raid', repo: '', branch: 'chat-raid-data', file: 'characters.json', dataUrl: '' }, window.CHAT_RAID_PANEL || {});
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fmt = n => Math.round(n).toLocaleString('en-US');
const cap = s => s[0].toUpperCase() + s.slice(1);
const ME_KEY = 'chatRaidPanel.me';
// As a Twitch panel extension the page is served from *.ext-twitch.tv. Adding ?ext to the address shows that layout anywhere.
const realTwitch = /(^|\.)ext-twitch\.tv$/.test(location.hostname);
const inTwitch = realTwitch || new URLSearchParams(location.search).has('ext');

let chars = {}, current = '', screen = 'roster';
// Inside Twitch: the viewer's own login and display name once they have shared their identity with the panel.
let tw = null, me = '', meName = '', twId = '', loaded = false, offered = false;

const SAMPLE = {
  thunk: { name: 'Thunk', race: 'orc', cls: 'warrior', level: 14, xp: 180, kills: 31, look: { hair: 3, hairColor: 7, mark: 2 }, gear: {
    weapon: { name: "Gorvax's Kingsblade", slot: 'weapon', type: 'sword', rarity: 'legendary', power: 44, icon: '⚔️', style: 0, tint: 0, fx: 'fire', stats: { sta: 33, str: 67, crit: 8 } },
    head: { name: 'Emberforged Dreadhorn Helm', slot: 'head', type: 'plate', rarity: 'epic', power: 29, icon: '🪖', style: 1, tint: 0 },
    chest: { name: 'Battle Tabard of the Empty Throne', slot: 'chest', type: 'plate', rarity: 'rare', power: 21, icon: '🥋', style: 1, tint: 0 },
    trinket: { name: 'Widowfang Star Charm', slot: 'trinket', type: 'trinket', rarity: 'epic', power: 27, icon: '💍', style: 0, tint: 3, stats: { sta: 34, str: 28, crit: 5 } } } },
  mirela: { name: 'Mirela', race: 'elf', cls: 'mage', level: 9, xp: 60, kills: 17, look: { body: 1, skin: 1, hair: 6, hairColor: 5, dye: 5 }, gear: {
    weapon: { name: 'Frostbound Moonstaff', slot: 'weapon', type: 'staff', rarity: 'epic', power: 26, icon: '🪄', style: 0, tint: 1 },
    chest: { name: 'Silkwoven Mantled Robe', slot: 'chest', type: 'cloth', rarity: 'uncommon', power: 11, icon: '🥋', style: 2, tint: 6 },
    legs: { name: 'Layered Skirt of the Lich-Lord', slot: 'legs', type: 'cloth', rarity: 'rare', power: 17, icon: '👖', style: 2, tint: 6 } } },
  bryn: { name: 'Bryn', race: 'dwarf', cls: 'paladin', level: 5, xp: 90, kills: 8, look: { body: 1, hairColor: 3 }, gear: {
    head: { name: 'Ogrehide Greathelm', slot: 'head', type: 'plate', rarity: 'uncommon', power: 9, icon: '🪖' },
    weapon: { name: 'Brutal Morningstar', slot: 'weapon', type: 'mace', rarity: 'rare', power: 15, icon: '🔨', style: 3, tint: 3 } } },
  pip: { name: 'Pip', race: 'gnome', cls: 'rogue', level: 1, xp: 40, kills: 1, gear: {} },
};

function dataUrl() {
  if (CFG.dataUrl) return CFG.dataUrl;
  let repo = CFG.repo;
  if (!repo && /\.github\.io$/.test(location.hostname)) {
    const seg = location.pathname.split('/').filter(Boolean)[0];
    repo = location.hostname.split('.')[0] + '/' + (seg && !/\.html?$/i.test(seg) ? seg : location.hostname);
  }
  return repo ? `https://raw.githubusercontent.com/${repo}/${CFG.branch}/${CFG.file}` : '';
}
const valid = c => !!(c && A.RACES[c.race] && A.CLASSES[c.cls] && typeof c.name === 'string' && c.gear && typeof c.gear === 'object');
function setChars(obj) {
  chars = {};
  for (const k of Object.keys(obj || {})) if (valid(obj[k])) chars[k.toLowerCase()] = obj[k];
}
function note(text) { $('note').textContent = text || ''; $('note').classList.toggle('hidden', !text); }

async function load() {
  const url = dataUrl();
  try {
    if (url) {
      const r = await fetch(url, { cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      setChars((await r.json()).chars);
      note('');
    } else if (realTwitch) {   // a panel with no repo set has nothing to show; samples would look like real heroes
      setChars({});
      note('Hero data is not connected yet. The streamer has to set "repo" in the panel\'s config.js.');
    } else {
      // local preview: use heroes saved by the overlay in this browser, otherwise a few samples
      let local = null;
      try { local = JSON.parse(localStorage.getItem('chatRaid.v1') || 'null'); } catch (e) { /* no storage */ }
      const has = local && local.chars && Object.keys(local.chars).length;
      setChars(has ? local.chars : SAMPLE);
      note(has ? 'Preview: showing heroes saved in this browser.' : 'Preview: sample heroes. Real heroes appear once the online backup is set up.');
    }
  } catch (e) {
    if (!Object.keys(chars).length) note('Hero data could not be loaded right now. It appears a few minutes after the first boss fight.');
  }
  loaded = true;
  if (screen !== 'builder') render();
}

function findHero(text) {
  const q = String(text || '').trim().replace(/^@/, '').toLowerCase();
  if (!q) return '';
  if (chars[q]) return q;
  return Object.keys(chars).find(k => chars[k].name.toLowerCase() === q) || '';
}
function remembered() {
  if (me) return findHero(me);   // Twitch told us who is looking
  let who = new URLSearchParams(location.search).get('hero') || '';
  if (!who) { try { who = localStorage.getItem(ME_KEY) || ''; } catch (e) { /* no storage */ } }
  return findHero(who);
}
function show(name) {
  screen = name;
  for (const id of ['roster', 'hero', 'builder']) $(id).classList.toggle('hidden', id !== name);
  const mine = !!me && name === 'hero' && current === findHero(me);   // looking at your own sheet
  $('design').classList.toggle('hidden', name === 'builder' || mine);
  $('mine').classList.toggle('hidden', !tw || name === 'builder' || mine);
  $('mine').textContent = me ? (findHero(me) ? 'My hero' : 'Create my hero') : 'Show my hero';
}

// ───────────────────────── inside Twitch ─────────────────────────
// A panel only learns who the viewer is after they agree to share their identity with it. Then it opens on their
// own hero, or on the designer when they have none yet. Without that it still works by typing a name.
function goMine() {
  const hit = findHero(me);
  if (hit) { $('who').value = chars[hit].name; note(''); return showHero(hit); }
  openBuilder('');
  note(`${meName || 'You'}: no hero yet. Design one here, then paste the command from the last step in stream chat to create it.`);
}
function hookTwitch(ext) {
  tw = ext;
  $('mine').addEventListener('click', () => { if (me) goMine(); else ext.actions.requestIdShare(); });
  ext.onAuthorized(async auth => {
    let id = (ext.viewer && ext.viewer.isLinked && ext.viewer.id) || '';
    if (!id) {   // the signed token also carries the ID of a viewer who has shared it
      try { id = JSON.parse(atob(auth.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).user_id || ''; } catch (e) { /* not readable */ }
    }
    if (!id) { show(screen); return; }
    if (id === twId) return;   // only the token was refreshed
    try {
      const r = await fetch('https://api.twitch.tv/helix/users?id=' + encodeURIComponent(id), { headers: { 'Client-Id': auth.clientId, Authorization: 'Extension ' + auth.helixToken } });
      const u = r.ok && ((await r.json()).data || [])[0];
      if (!u || !u.login) return;
      twId = id; me = String(u.login).toLowerCase(); meName = u.display_name || u.login;
      if (loaded && screen !== 'builder') { current = ''; render(); }
    } catch (e) { /* Twitch could not be reached: the name box still works */ }
  });
  show(screen);
}
const titleOf = d => `Level ${d.level} ${A.RACES[d.race].name} ${A.CLASSES[d.cls].name}`;

// ───────────────────────── character sheet ─────────────────────────
function slotBox(d, slot) {
  const it = d.gear[slot], box = el('div', 'slot' + (it ? '' : ' empty'));
  const rar = it && A.RARITY[it.rarity], starter = A.starterName(d, slot);
  box.appendChild(el('div', 'ic', it ? (it.icon || A.ICONS[slot]) : A.ICONS[slot]));
  box.appendChild(el('div', 'lb', A.SLOT_NAMES[slot]));
  if (it) {
    box.appendChild(el('div', 'pw', '+' + it.power));
    if (rar) { box.style.borderColor = rar.color; box.style.boxShadow = `inset 0 0 14px ${rar.color}55`; }
    box.title = `${it.name} — ${rar ? rar.name + ' ' : ''}${A.typeLabel(it)}, ${A.statLine(it, d.cls).replace(/ · /g, ', ')}`;
  } else box.title = A.SLOT_NAMES[slot] + ': ' + (starter ? starter + ' (starter)' : 'empty');
  return box;
}
function showHero(login) {
  const d = chars[login]; if (!d) return showRoster();
  current = login;
  const K = A.CLASSES[d.cls], st = A.statsOf(d);
  $('hname').textContent = d.name; $('hname').style.color = K.color;
  $('hsub').textContent = titleOf(d);
  $('colL').textContent = ''; $('colR').textContent = '';
  for (const s of ['head', 'chest', 'legs']) $('colL').appendChild(slotBox(d, s));
  for (const s of ['weapon', 'trinket']) $('colR').appendChild(slotBox(d, s));

  const max = d.level >= A.MAX_LEVEL, need = A.xpNeed(d.level);
  $('xpbar').style.width = max ? '100%' : Math.min(100, 100 * (d.xp || 0) / need) + '%';
  $('xptext').textContent = max ? 'Max level' : `${d.xp || 0} / ${need} XP to level ${d.level + 1}`;

  const stats = $('stats'); stats.textContent = '';
  for (const [k, v] of [['Health', fmt(st.hp)], ['Damage', fmt(st.dmg)], ['Stamina', fmt(st.sta)], [A.STATS[st.stat], fmt(st.main)], ['Crit chance', st.critPct + '%'], ['Gear power', fmt(A.gearPower(d))], ['Boss kills', fmt(d.kills || 0)], ['Duels won', fmt(d.duels || 0)]]) {
    const row = el('div'); row.appendChild(el('span', '', k)); row.appendChild(el('b', '', v)); stats.appendChild(row);
  }
  const list = $('items'); list.textContent = '';
  {   // the class skill, used with !skill when the meter under the health bar is full
    const C = A.CLASSES[d.cls], li = el('li'), body = el('div'), nm = el('div', 'nm', C.skill);
    nm.style.color = C.color; li.appendChild(el('div', 'sl', 'Skill')); body.appendChild(nm);
    body.appendChild(el('div', 'mt', C.skillText + ' Type !skill in a fight when your meter is full.'));
    li.appendChild(body); list.appendChild(li);
  }
  for (const s of ['head', 'chest', 'legs', 'weapon', 'trinket']) {
    const it = d.gear[s], li = el('li'), starter = A.starterName(d, s);
    li.appendChild(el('div', 'sl', A.SLOT_NAMES[s]));
    const body = el('div');
    if (it) {
      const rar = A.RARITY[it.rarity], nm = el('div', 'nm', it.name);
      if (rar) nm.style.color = rar.color;
      body.appendChild(nm);
      body.appendChild(el('div', 'mt', `${rar ? rar.name + ' · ' : ''}${A.typeLabel(it)}`));
      body.appendChild(el('div', 'st', A.statLine(it, d.cls)));
    } else if (starter) {
      body.appendChild(el('div', 'nm starter', starter));
      body.appendChild(el('div', 'mt', 'Starter · win a roll to upgrade'));
    } else body.appendChild(el('div', 'none', 'Empty — win a roll to fill it'));
    li.appendChild(body); list.appendChild(li);
  }
  show('hero');
  paintAll(performance.now());
}
function showRoster() {
  current = '';
  const box = $('roster'); box.textContent = '';
  const all = Object.keys(chars).map(k => ({ k, d: chars[k], p: A.gearPower(chars[k]) })).sort((a, b) => b.p - a.p || b.d.level - a.d.level || a.d.name.localeCompare(b.d.name));
  box.appendChild(el('h2', '', all.length ? `Heroes of the realm (${all.length})` : 'Heroes of the realm'));
  if (!all.length) box.appendChild(el('div', 'emptymsg', 'No heroes yet. Design one above, or type !join <race> <male/female> <class> in chat.'));
  all.slice(0, 100).forEach((h, i) => {
    const K = A.CLASSES[h.d.cls], row = el('button', 'row'); row.type = 'button';
    row.appendChild(el('span', 'rk', String(i + 1)));
    const nm = el('span', 'rn', h.d.name); nm.style.color = K.color;
    nm.appendChild(el('span', 'rs', titleOf(h.d)));
    row.appendChild(nm);
    const pw = el('span', 'rp', String(h.p)); pw.appendChild(el('small', '', 'power')); row.appendChild(pw);
    row.addEventListener('click', () => showHero(h.k));
    box.appendChild(row);
  });
  show('roster');
}
function render() {
  if (current && chars[current]) return showHero(current);
  const hit = remembered();
  if (hit) { $('who').value = chars[hit].name; showHero(hit); }
  else if (me && !offered) { offered = true; goMine(); }   // a viewer Twitch knows, with no hero: straight to the designer, once
  else showRoster();
}

// ───────────────────────── hero designer ─────────────────────────
// Four steps: race, body, class, then the look. B.base is the existing hero being restyled ('' when designing a new one).
const STEPS = ['Race', 'Body', 'Class', 'Look'];
const B = { race: 'human', cls: 'warrior', look: A.defaultLook('human', 0), base: '', gear: 'none', style: 0, step: 0 };
// A full set of one rarity, to preview what a class grows into.
// style picks which of an item kind's shapes is shown (every kind has several), and with it an accent and an element.
function gearSet(rarity, cls, style) {
  const g = {}, n = style || 0, fx = Object.keys(A.FX);
  if (A.RARITY[rarity]) for (const s of A.SLOTS) {
    g[s] = { slot: s, rarity, power: 0, type: s === 'weapon' ? A.CLASSES[cls].weapons[0] : s, style: n };
    if (style !== undefined) { g[s].tint = (n * 3 + 1) % A.TINTS.length; g[s].fx = fx[(n * 2) % fx.length]; }
  }
  return g;
}
function previewGear() {
  const mine = B.base && chars[B.base];
  if (B.gear === 'mine' && mine) return mine.cls === B.cls ? mine.gear : {};
  return gearSet(B.gear, B.cls, B.style);
}
const previewHero = () => ({ name: '', race: B.race, cls: B.cls, level: 1, gear: previewGear(), look: B.look });
function openBuilder(login) {
  const d = login && chars[login];
  B.base = d ? login : '';
  B.race = d ? d.race : 'human'; B.cls = d ? d.cls : 'warrior';
  B.look = d ? A.lookOf(d) : A.defaultLook(B.race, 0);
  B.gear = d ? 'mine' : 'none';
  B.step = d ? 3 : 0;
  note('');
  show('builder'); drawBuilder();
}
// The look a race and body would get: choices that carry over are kept, the rest take that body's defaults.
function lookFor(race, body) {
  return race === B.race && body === B.look.body ? B.look : A.relook(B.look, race, body, race === B.race);
}
function heroTile(d, big) {
  const cv = document.createElement('canvas'), w = big ? 240 : 160, h = big ? 272 : 156, s = big ? 2.5 : 1.3;
  cv.width = w; cv.height = h; cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d');
  ctx.translate(w / 2 - 4 * s, h - 8); ctx.scale(s, s);
  A.drawHero(ctx, d, { t: 0 });
  return cv;
}
function drawBuilder(focusKey) {
  const box = $('bopts'); box.textContent = '';
  const K = A.CLASSES[B.cls], R = A.RACES[B.race], L = B.look, step = B.step;
  const base = B.base && chars[B.base];
  const btn = (key, text, title, fn) => { const b = el('button', '', text); b.type = 'button'; b.dataset.k = key; if (title) { b.title = title; b.setAttribute('aria-label', title); } b.addEventListener('click', () => { fn(); drawBuilder(key); }); return b; };

  // step bar: any step can be opened at any time
  const bar = $('bsteps'); bar.textContent = '';
  STEPS.forEach((name, i) => {
    const b = btn('step' + i, `${i + 1} ${name}`, '', () => { B.step = i; });
    if (i === step) { b.classList.add('on'); b.setAttribute('aria-current', 'step'); } else if (i < step) b.classList.add('done');
    bar.appendChild(b);
  });
  $('btitle').textContent = ['Choose your race', 'Male or female?', 'Choose your class', base ? `Restyle ${base.name}` : 'Make it yours'][step];
  const who = $('bwho');
  who.textContent = step === 0 ? R.name : step === 1 ? `${A.BODIES[L.body]} ${R.name}` : `${A.BODIES[L.body]} ${R.name} ${K.name}`;
  who.style.color = step >= 2 ? K.color : '';

  const tile = (key, on, canvas, name, color, sub, fn) => {
    const b = btn(key, '', '', fn); b.className = 'tile' + (on ? ' on' : ''); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.appendChild(canvas);
    const nm = el('b', '', name); if (color) nm.style.color = color; b.appendChild(nm);
    if (sub) b.appendChild(el('small', '', sub));
    return b;
  };
  const row = (label, body) => { const r = el('div', 'opt'); r.appendChild(el('span', '', label)); r.appendChild(body); box.appendChild(r); };
  const stepper = (label, names, get, set) => {
    const w = el('div', 'step'), n = names.length;
    w.appendChild(btn(label + '<', '‹', 'Previous ' + label.toLowerCase(), () => set((get() + n - 1) % n)));
    w.appendChild(el('b', '', names[get()]));
    w.appendChild(btn(label + '>', '›', 'Next ' + label.toLowerCase(), () => set((get() + 1) % n)));
    row(label, w);
  };
  const swatches = (label, items, get, set) => {   // items: [name, colour]
    const w = el('div', 'sw');
    items.forEach(([name, color], i) => { const b = btn(label + i, '', name, () => set(i)); b.style.background = color; if (get() === i) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); } w.appendChild(b); });
    row(label, w);
  };
  const segmented = (label, items, get, set) => {   // items: [value, text]
    const w = el('div', 'seg');
    for (const [value, text] of items) { const b = btn(label + value, text, '', () => set(value)); if (get() === value) { b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); } w.appendChild(b); }
    row(label, w);
  };
  const field = k => [() => L[k], v => { L[k] = v; }];

  let tip = '';
  if (step === 0) {
    const grid = el('div', 'tiles');
    for (const k of A.RACE_KEYS) grid.appendChild(tile('race' + k, k === B.race, heroTile({ race: k, cls: B.cls, gear: {}, look: lookFor(k, L.body) }), A.RACES[k].name, '', '',
      () => { B.look = lookFor(k, L.body); B.race = k; B.step = 1; }));
    box.appendChild(grid);
    tip = 'Pick a race to go on. Nothing is final until you paste the command in chat.';
  } else if (step === 1) {
    const grid = el('div', 'tiles two');
    A.BODIES.forEach((name, i) => grid.appendChild(tile('body' + i, i === L.body, heroTile({ race: B.race, cls: B.cls, gear: {}, look: lookFor(B.race, i) }, true), name, '', '',
      () => { B.look = lookFor(B.race, i); B.step = 2; })));
    box.appendChild(grid);
  } else if (step === 2) {
    const grid = el('div', 'tiles');
    for (const k of A.CLASS_KEYS) {
      const C = A.CLASSES[k], role = C.tank ? 'tank' : C.heal >= 0.3 ? 'healer' : 'damage';
      grid.appendChild(tile('cls' + k, k === B.cls, heroTile({ race: B.race, cls: k, gear: gearSet('rare', k), look: L }), C.name, C.color, `${cap(C.range)} ${role}\n${A.STATS[C.stat]} · ${cap(C.armor)}\n${C.skill}`,
        () => { B.cls = k; B.step = 3; }));
    }
    box.appendChild(grid);
    tip = 'Melee classes fight next to the boss and take its swings; ranged classes stand back. Loot fits a class when it has the class\'s stat and armour type. Every hero starts in rags: the tiles show each class in rare gear.';
  } else {
    const group = text => box.appendChild(el('h3', 'grp', text));
    const names = list => list.map(e => e[0]);
    const NONE = 'linear-gradient(135deg, #14100c 44%, #c8322a 44%, #c8322a 56%, #14100c 56%)';   // the "no colour" swatch
    group('Body');
    swatches('Skin', R.skins.map((c, i) => ['Skin tone ' + (i + 1), c]), ...field('skin'));
    stepper('Build', names(A.BUILDS), ...field('build'));
    stepper('Height', names(A.HEIGHTS), ...field('height'));
    stepper('Head size', names(A.HEAD_SIZES), ...field('head'));
    if (A.FEATURE[B.race]) stepper(A.FEATURE[B.race], names(A.FEATURE_SIZES), ...field('feature'));
    group('Hair');
    stepper('Hair', A.HAIR_STYLES, ...field('hair'));
    swatches('Hair colour', A.HAIR_COLORS, ...field('hairColor'));
    swatches('Streak', [['No streak', NONE]].concat(A.HAIR_COLORS), ...field('streak'));
    if (L.body === 0) stepper('Beard', A.BEARDS, ...field('beard'));
    group('Face');
    stepper('Jaw', A.JAWS, ...field('jaw'));
    swatches('Eyes', A.EYES, ...field('eyes'));
    stepper('Eye shape', A.EYE_SHAPES, ...field('eyeShape'));
    stepper('Brows', A.BROWS, ...field('brows'));
    if (B.race !== 'minotaur') stepper('Nose', A.NOSES, ...field('nose'));
    stepper('Mouth', A.FACES, ...field('face'));
    stepper('Mark', A.MARKS, ...field('mark'));
    group('Extras');
    stepper('Accessory', A.ACCESSORIES, ...field('acc'));
    stepper('Pet', A.PETS, ...field('pet'));
    swatches('Accent', A.ACCENTS, ...field('accent'));
    group('Starter clothes');
    stepper('Outfit', A.RAG_STYLES, ...field('ragStyle'));
    swatches('Cloth', A.RAGS.map(r => [r[0], r[1]]), ...field('rags'));
    stepper('Feet', A.FEET, ...field('feet'));
    group('Gear');
    swatches('Gear colour', A.DYES.map(([n, c]) => [n, c || K.color]), ...field('dye'));
    segmented('Headgear', [[1, 'Show'], [0, 'Hide']], ...field('helm'));
    const gearOpts = [['none', 'Starter']].concat(A.RARITY_KEYS.map(k => [k, A.RARITY[k].name]));
    if (base) gearOpts.unshift(['mine', 'Mine']);
    segmented('Preview gear', gearOpts, () => B.gear, v => { B.gear = v; });
    if (A.RARITY[B.gear]) segmented('Preview style', [[0, 'Style 1'], [1, 'Style 2'], [2, 'Style 3']], () => B.style, v => { B.style = v; });
    tip = 'Accent is the colour of face paint, tattoos, scarves, bows, headbands, pet collars, the slime and the dragonling. Starter clothes and feet show until you win a chest or leg piece. Preview gear only shows what loot can look like: every item kind has several shapes, and which one you get is up to the boss.';
  }
  $('btip').textContent = tip; $('btip').classList.toggle('hidden', !tip);
  $('bnext').classList.toggle('hidden', step === 3);
  $('bnext').textContent = step < 3 ? `Next: ${STEPS[step + 1]} →` : '';
  $('bfinal').classList.toggle('hidden', step !== 3);

  // the chat command that applies this design
  const code = A.encodeLook(B.race, B.cls, L);
  const changedBuild = base && (base.race !== B.race || base.cls !== B.cls);
  $('bcmd').value = (changedBuild ? '!reroll ' : '!look ') + code;
  $('bhelp').textContent = !base
    ? 'New here? This creates your hero in starter rags. Already have one? It only changes how the hero looks: race, class, level and gear stay as they are.'
    : changedBuild
      ? `You changed race or class. !reroll starts ${base.name} over as a new hero, so level and gear are lost. Pick ${A.RACES[base.race].name} ${A.CLASSES[base.cls].name} again to change the look only.`
      : `Paste it in chat as ${base.name}. Level and gear are kept. Each piece of gear you win changes that part of the hero.`;
  $('bcopy').textContent = 'Copy';
  const all = [...$('builder').querySelectorAll('button')];
  const f = focusKey && (all.find(b => b.dataset.k === focusKey && !b.closest('.hidden')) || box.querySelector('.tile.on') || all.find(b => b.dataset.k === 'step' + step));
  if (f) f.focus();
  paintAll(performance.now());
}
function randomise() {
  const pick = n => Math.floor(Math.random() * n);
  for (const [k, n] of A.LOOK_FIELDS) B.look[k] = pick(n);
  B.look.helm = 1;
  if (B.look.body === 1) B.look.beard = 0;
  for (const [k, keep] of [['mark', 0.5], ['acc', 0.5], ['pet', 0.4], ['build', 0.5], ['height', 0.5], ['feature', 0.5], ['head', 0.4], ['streak', 0.3], ['jaw', 0.6], ['nose', 0.7], ['brows', 0.7]]) if (Math.random() > keep) B.look[k] = 0;
  drawBuilder();
}
async function copyCommand() {
  const input = $('bcmd');
  let ok = false;
  try { await navigator.clipboard.writeText(input.value); ok = true; } catch (e) { /* blocked, e.g. inside an embedded panel */ }
  if (!ok) { input.focus(); input.select(); try { ok = document.execCommand('copy'); } catch (e) { ok = false; } }
  $('bcopy').textContent = ok ? 'Copied' : 'Press Ctrl+C';
}

// ───────────────────────── animated portraits ─────────────────────────
function paintHero(cv, d, ts) {
  const ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  if (!d) return;
  // tall heroes in big hats are drawn a little smaller so nothing is cut off
  const s = Math.min(3, (cv.height - 44) / (A.heroHeight(d) + 32));
  ctx.translate(cv.width / 2 - 8 + (A.lookOf(d).pet ? 8 * s : 0), cv.height - 34);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 4, 26 * A.RACES[d.race].w * s, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(s, s);
  A.drawHero(ctx, d, { t: ts / 1000 });
}
function paintAll(ts) {
  if (screen === 'hero') paintHero($('portrait'), chars[current], ts);
  else if (screen === 'builder') paintHero($('bportrait'), previewHero(), ts);
}
function paint(ts) { paintAll(ts); requestAnimationFrame(paint); }
requestAnimationFrame(paint);

// ───────────────────────── wiring ─────────────────────────
$('title').textContent = CFG.title;
$('find').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('who').value, hit = findHero(text);
  if (hit) { try { localStorage.setItem(ME_KEY, hit); } catch (err) { /* no storage */ } note(''); showHero(hit); }
  else note(text.trim() ? `No hero named "${text.trim()}" yet. Design one here or type !join <race> <male/female> <class> in chat, then give it a few minutes to show up.` : 'Type your Twitch name to find your hero.');
});
$('back').addEventListener('click', showRoster);
$('design').addEventListener('click', () => openBuilder(screen === 'hero' ? current : remembered()));
$('custom').addEventListener('click', () => openBuilder(current));
$('bback').addEventListener('click', () => {
  if (B.base && chars[B.base]) showHero(B.base);
  else if (B.step > 0) { B.step--; drawBuilder('step' + B.step); }
  else showRoster();
});
$('bnext').addEventListener('click', () => { if (B.step < 3) { B.step++; drawBuilder('step' + B.step); } });
$('brandom').addEventListener('click', randomise);
$('breset').addEventListener('click', () => { const d = B.base && chars[B.base]; if (d) { B.race = d.race; B.cls = d.cls; B.look = A.lookOf(d); } else B.look = A.defaultLook(B.race, B.look.body); drawBuilder(); });
$('bcopy').addEventListener('click', copyCommand);
$('bcmd').addEventListener('focus', e => e.target.select());
if (inTwitch) document.body.classList.add('ext');
if (realTwitch && window.Twitch && window.Twitch.ext) hookTwitch(window.Twitch.ext);
load();
setInterval(load, 120000);
window.chatRaidPanel = { B, openBuilder, drawBuilder, hookTwitch };
})();
