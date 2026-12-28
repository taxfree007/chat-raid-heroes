// The achievements page: every achievement as a medal (its metal the step a player reached, a ring around it how far
// it is to the next one), every title in the frame it is worn in on stream, and the players with the most steps.
// It reads this season's hero data, as the hero page does, and the achievements and titles from heroart.js (ACH, TITLES).
(() => {
'use strict';
const A = window.ChatRaidArt;
const CFG = Object.assign({ repo: '', branch: 'chat-raid-data', file: 'characters-season1.json', dataUrl: '', twitchClientId: '', season: 'Season 1', theme: 'tavern', font: 'classic' }, window.CHAT_RAID_PANEL || {});
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fmt = n => Math.round(n).toLocaleString('en-US');
const achNum = n => (n >= 1e9 ? +(n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? +(n / 1e6).toFixed(1) + 'M' : n >= 1e5 ? Math.round(n / 1e3) + 'k' : fmt(n));
const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;
const Q = new URLSearchParams(location.search);
const ME_KEY = 'chatRaidPanel.me', TW_KEY = 'chatRaidPanel.tw';   // as the hero page keeps them: the name searched for last, the Twitch login
const stored = key => { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } };
document.documentElement.dataset.theme = Q.get('theme') || stored('chatRaidPanel.theme') || CFG.theme;
document.documentElement.dataset.font = Q.get('font') || stored('chatRaidPanel.font') || CFG.font;
if (location.search) {   // a theme or font in the address goes along to the other pages
  for (const id of ['aback', 'abest', 'ahall']) $(id).href += location.search;
  for (const [id, tab] of [['arealm', 'realm'], ['ashop', 'shop'], ['aaltar', 'altar'], ['aench', 'ench'], ['astable', 'stable']]) $(id).href = 'index.html' + location.search + '#' + tab;
}

// the picture in the middle of each medal
const ICON = { slay: '📖', boss: '💀', raid: '🛡️', farm: '🌾', manor: '🍽️', wyrm: '🐉', cath: '⛪', legends: '👑', delve: '🗝️', duel: '🤺', brawl: '👊', ambush: '🗡️', trial: '💪', moon: '🌕',
  quest: '📜', dmg: '💥', heal: '💚', fall: '🤕', days: '📅', myth: '🍀', lv60: '🎭', mounts: '🐴' };
// the four frames, hardest first, with the colour of their heading; the Founder (legacy.js) gets a group of its own
const FRAMES = [[4, 'Mythic', '#c77dff'], [3, 'Gold', '#ffcc4d'], [2, 'Silver', '#cfd6e2'], [1, 'Bronze', '#d08a4a']];

// ───────────────────────── the season's heroes ─────────────────────────
function repoName() {
  if (CFG.repo || !/\.github\.io$/.test(location.hostname)) return CFG.repo;
  const seg = location.pathname.split('/').filter(Boolean)[0];
  return location.hostname.split('.')[0] + '/' + (seg && !/\.html?$/i.test(seg) ? seg : location.hostname);
}
const dataUrl = () => CFG.dataUrl || (repoName() ? `https://raw.githubusercontent.com/${repoName()}/${CFG.branch}/${CFG.file}` : '');
const valid = c => !!(c && A.RACES[c.race] && A.CLASSES[c.cls] && typeof c.name === 'string' && c.gear && typeof c.gear === 'object');
let chars = {}, updated = 0;
// worked out once the data is in: each player's steps and titles, how many reached each step, who holds each title
let P = [], reach = {}, holders = {};
async function load() {
  const url = dataUrl(); if (!url) throw new Error('no data address');
  const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(); chars = {};
  for (const k of Object.keys(j.chars || {})) if (valid(j.chars[k])) { chars[k.toLowerCase()] = j.chars[k]; A.legacyMark(k, j.chars[k]); }   // the beta's founders have the Founder title
  updated = +j.updated || 0;
  P = Object.keys(chars).map(k => { const c = chars[k]; return { k, c, steps: A.ACH.reduce((p, X) => p + A.achStep(X, A.achValue(c, X), c), 0), titles: A.achTitles(c) }; });
  reach = {}; for (const X of A.ACH) reach[X.id] = X.steps.map((n, i) => P.filter(p => A.achStep(X, A.achValue(p.c, X), p.c) > i).length);
  holders = {}; for (const T of Object.values(A.TITLES)) holders[T.key] = P.filter(p => p.titles.some(t => t.key === T.key));
}
const ALL_STEPS = A.ACH.reduce((p, X) => p + X.steps.length, 0);
const ranked = () => P.filter(p => p.steps > 0).sort((a, b) => b.steps - a.steps || b.titles.length - a.titles.length || a.c.name.localeCompare(b.c.name));

// ───────────────────────── who is looking ─────────────────────────
// The viewer logged in on the hero page, else the name in the address (?hero=name), else the one searched for last.
let me = '', asked = '';
const who = () => asked || me || Q.get('hero') || stored(ME_KEY);
function find(text) {
  const q = String(text || '').trim().replace(/^@/, '').toLowerCase();
  return !q ? '' : chars[q] ? q : Object.keys(chars).find(k => chars[k].name.toLowerCase() === q) || '';
}
async function signIn() {   // the login itself stays on the hero page: here it only says who is looking
  const token = CFG.twitchClientId && stored(TW_KEY); if (!token) return;
  try {
    const r = await fetch('https://id.twitch.tv/oauth2/validate', { headers: { Authorization: 'OAuth ' + token } }), v = r.ok ? await r.json() : {};
    if (v.client_id === CFG.twitchClientId && v.login) { me = String(v.login).toLowerCase(); if (P.length) draw(); }
  } catch (e) { /* Twitch could not be reached: the name box still works */ }
}

// ───────────────────────── pictures ─────────────────────────
// A title drawn as on stream (heroart.js drawTitle), S times the size. The Mythic ones shine, so they are drawn again every frame.
const plates = [], still = matchMedia('(prefers-reduced-motion: reduce)');
const measure = document.createElement('canvas').getContext('2d');
function plate(T, S = 1.7) {
  measure.font = 'italic 600 11px "Segoe UI", sans-serif';
  const w = Math.ceil(measure.measureText(T.name).width) + 40, h = 24, k = devicePixelRatio || 1, cv = el('canvas');
  cv.width = Math.round(w * S * k); cv.height = Math.round(h * S * k); cv.style.width = w * S + 'px'; cv.style.height = h * S + 'px';
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${T.name}, in a ${A.TITLE_FRAMES[T.tier].name} frame`);
  const pl = { cv, T, w, h, m: S * k }; paintPlate(pl, 0); if (T.tier === 4) plates.push(pl);
  return cv;
}
function paintPlate(pl, t) { const g = pl.cv.getContext("2d"); g.setTransform(pl.m, 0, 0, pl.m, 0, 0); g.clearRect(0, 0, pl.w, pl.h); A.drawTitle(g, pl.T.name, pl.w / 2, pl.h / 2, pl.T.tier, t); }
function shine(ts) {
  for (let i = plates.length - 1; i >= 0; i--) { const pl = plates[i]; if (!pl.cv.isConnected) { plates.splice(i, 1); continue; } if (!still.matches) paintPlate(pl, ts / 1000); }
  requestAnimationFrame(shine);
}
// A medal: tier 0 not started, 1 to 3 the step reached, 4 every step; p: how far to the next step, in %
function medal(X, v, c) {
  const s = A.achStep(X, v, c), len = X.steps.length, top = s >= len, next = X.steps[s], prev = s ? X.steps[s - 1] : 0;
  const m = el('div', 'medal m' + (top ? 4 : s)); m.setAttribute('aria-hidden', 'true');
  m.style.setProperty('--p', top ? 100 : Math.round(Math.max(0, Math.min(1, (v - prev) / (next - prev))) * 100));
  m.append(el('span', '', ICON[X.id] || '🏅'), el('i', '', A.ROMAN[s] || ''));
  return m;
}
const tag = T => el('span', 'tf tf' + T.tier, T.name);   // a title in its frame, as text (panel.css)
const needOf = T => (T.legacy ? T.need : `${T.A.name} ${A.ROMAN[T.step]}: ${achNum(T.A.steps[T.step - 1])} ${T.A.text}`);

// ───────────────────────── the viewer's medals ─────────────────────────
function drawMe() {
  const k = find(who()), c = k && chars[k], text = String(who()).trim(), head = $('ahead'), box = $('amedals');
  const own = !!me && k === me;
  $('amtitle').textContent = !c || own ? 'Your achievements' : `${c.name}'s achievements`;
  if (c && $('awho').value.trim().toLowerCase() !== c.name.toLowerCase() && !asked) $('awho').value = c.name;
  head.textContent = '';
  if (c) {
    const p = P.find(x => x.k === k), list = ranked(), at = list.indexOf(p), K = A.CLASSES[c.cls];
    const row = el('div', 'ame'), w = el('div', 'awho'), nm = el('div', 'hname', c.name); nm.style.color = K.color; w.appendChild(nm);
    const T = c.title && A.TITLES[c.title]; if (T && p.titles.some(t => t.key === T.key)) w.appendChild(plate(T, 1.5));
    const seals = A.legacyOf(k); if (seals.length) { const s = el('div', 'hseal'); for (const L of seals) s.appendChild(A.sealTag(L)); w.appendChild(s); }
    const nums = el('div', 'anums');
    const num = (big, of, label) => { const n = el('div', 'anum'), b = el('b', '', big); if (of) b.appendChild(el('small', '', ' / ' + of)); n.append(b, el('span', '', label)); nums.appendChild(n); };
    num(fmt(p.steps), fmt(ALL_STEPS), 'steps'); num(fmt(p.titles.length), fmt(Object.keys(A.TITLES).length), 'titles');
    if (at >= 0) num(fmt(at + 1), fmt(list.length), 'place');
    row.append(w, nums); head.appendChild(row);
  } else head.appendChild(el('p', 'dim', text ? `No player named "${text}" this season yet. Every achievement is shown below with what it takes.` : 'Type your Twitch name to see how far you are. Every achievement is shown below with what it takes.'));
  box.textContent = '';
  for (const X of A.ACH) {
    const v = c ? A.achValue(c, X) : 0, s = A.achStep(X, v, c), len = X.steps.length, next = X.steps[s];
    const b = el('button', 'mtile' + (s >= len ? ' max' : '')); b.type = 'button';
    b.append(medal(X, v, c), el('b', '', X.name));
    const pips = el('span', 'pips'); for (let i = 1; i <= len; i++) pips.appendChild(el('i', i <= s ? 'on' : '', A.ROMAN[i])); b.appendChild(pips);
    b.appendChild(el('small', '', !c ? `${achNum(X.steps[0])} ${X.text} for step I` : next ? `${achNum(v)} / ${achNum(next)} ${X.text}` : `${achNum(v)} ${X.text}`));
    const nt = Object.keys(X.titles).map(Number).find(i => i > s);   // the next title it gives
    if (nt) b.appendChild(el('small', 't', `Title at ${A.ROMAN[nt]}: ${X.titles[nt]}`)); else if (Object.keys(X.titles).length) b.appendChild(el('small', 't', 'Every title earned'));
    for (const st of Object.keys(X.mounts || {})) { const M = A.MOUNTS[X.mounts[st]]; if (M) b.appendChild(el('small', 'mt', s >= +st ? `🐎 ${M.name} earned` : `🐎 Mount at ${A.ROMAN[st]}: ${M.name}`)); }
    b.setAttribute('aria-label', `${X.name}: ` + (c ? `step ${s} of ${len}, ${achNum(v)} ${X.text}` + (next ? `, next step at ${achNum(next)}` : '') : `first step at ${achNum(X.steps[0])} ${X.text}`));
    b.addEventListener('click', () => openAch(X, k));
    box.appendChild(b);
  }
}

// ───────────────────────── the titles ─────────────────────────
let tShow = 'all';
function drawTitles() {
  const k = find(who()), c = k && chars[k], mine = new Set(c ? P.find(p => p.k === k).titles.map(t => t.key) : []), all = Object.values(A.TITLES);
  const f = $('atfilt'); f.textContent = ''; f.classList.toggle('hidden', !c);
  if (!c) tShow = 'all';
  for (const [key, text] of [['all', 'All'], ['got', `Earned (${mine.size})`], ['not', 'Still to earn']]) {
    const b = el('button', tShow === key ? 'on' : '', text); b.type = 'button'; b.setAttribute('aria-pressed', tShow === key ? 'true' : 'false');
    b.addEventListener('click', () => { tShow = key; drawTitles(); $('atfilt').children[['all', 'got', 'not'].indexOf(key)].focus(); }); f.appendChild(b);
  }
  $('attitle').firstChild.textContent = 'Titles';
  const box = $('atlist'); box.textContent = '';
  const groups = FRAMES.map(([tier, name, col]) => [name, col, all.filter(T => !T.legacy && T.tier === tier), `${name} frame`]);
  groups.push(['Legacy', '#e0b25c', all.filter(T => T.legacy), 'from a past season, no longer to be earned']);
  let shown = 0;
  for (const [name, col, list, sub] of groups) {
    const keep = list.filter(T => tShow === 'all' || (tShow === 'got') === mine.has(T.key)); if (!keep.length) continue;
    const h = el('h3', 'tgrp', name); h.style.setProperty('--c', col); h.appendChild(el('small', '', sub)); box.appendChild(h);
    const grid = el('div', 'tgrid');
    for (const T of keep) {
      const has = mine.has(T.key), worn = has && c.title === T.key, n = holders[T.key].length, b = el('button', 'ttile' + (c && !has ? ' no' : '')); b.type = 'button';
      b.appendChild(plate(T));
      b.appendChild(el('span', 'tneed', T.legacy ? 'Played the Chat Raid beta' : `${T.A.name} ${A.ROMAN[T.step]} · ${achNum(T.A.steps[T.step - 1])} ${T.A.text}`));
      b.appendChild(el('span', 'thave', n ? `Held by ${plural(n, 'player', 'players')}` : 'No one has it yet'));
      if (has) b.appendChild(el('span', 'tmine', worn ? 'WORN' : 'YOURS'));
      b.setAttribute('aria-label', `${T.name}, ${A.TITLE_FRAMES[T.tier].name} frame. ${needOf(T)}. ${n ? 'Held by ' + plural(n, 'player', 'players') : 'No one has it yet'}.` + (worn ? ' You wear it.' : has ? ' You have it.' : ''));
      b.addEventListener('click', () => openTitle(T, k));
      grid.appendChild(b); shown++;
    }
    box.appendChild(grid);
  }
  if (!shown) box.appendChild(el('div', 'emptymsg', tShow === 'got' ? 'No titles yet. Every one below "Still to earn" says what it takes.' : 'Every title earned!'));
}

// ───────────────────────── the most decorated ─────────────────────────
let topAll = false;
function drawTop() {
  const box = $('aplist'), list = ranked(), mine = find(who()); box.textContent = '';
  if (!list.length) return box.appendChild(el('div', 'emptymsg', 'Nobody has reached a step yet this season.'));
  const row = i => {
    const p = list[i], b = el('button', 'row' + (p.k === mine ? ' me' : '')), nm = el('span', 'rn', p.c.name), sub = el('span', 'rs'), v = el('span', 'rp', fmt(p.steps)); b.type = 'button';
    nm.style.color = A.CLASSES[p.c.cls].color;
    const T = p.c.title && A.TITLES[p.c.title]; if (T && p.titles.some(t => t.key === T.key)) sub.append(tag(T), ' ');
    sub.append(plural(p.titles.length, 'title', 'titles')); nm.appendChild(sub);
    v.appendChild(el('small', '', p.steps === 1 ? 'step' : 'steps'));
    b.append(el('span', 'rk', String(i + 1)), nm, v);
    b.addEventListener('click', () => { asked = p.c.name; $('awho').value = p.c.name; draw(); $('ame').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); });
    box.appendChild(b);
  };
  const end = topAll ? list.length : Math.min(10, list.length), my = list.findIndex(p => p.k === mine);
  for (let i = 0; i < end; i++) row(i);
  if (my >= end) { box.appendChild(el('div', 'gap', '⋯')); row(my); }
  if (list.length > 10) { const b = el('button', 'wide', topAll ? 'Show the top 10' : `Show all ${list.length}`); b.id = 'amore'; b.type = 'button'; b.addEventListener('click', () => { topAll = !topAll; drawTop(); $('amore').focus(); }); box.appendChild(b); }
}

// ───────────────────────── the sheets ─────────────────────────
function sheet(title) { $('astitle').textContent = title; const b = $('asbody'); b.textContent = ''; return b; }
function show() { const d = $('asheet'); if (!d.open) d.showModal(); d.scrollTop = 0; }
function openAch(X, k) {
  const c = k && chars[k], v = c ? A.achValue(c, X) : 0, s = A.achStep(X, v, c), body = sheet(X.name), n = P.length;
  const top = el('div', 'stop'), info = el('div');
  info.appendChild(el('div', 'sname', X.name));
  info.appendChild(el('p', 'dim', c ? `${c.name}: ${achNum(v)} ${X.text} · step ${s} of ${X.steps.length}` : `Counts ${X.text}, all of a player's heroes together.`));
  if (X.level) info.appendChild(el('p', 'dim', `A hero counts once it reaches level ${X.level}.`));
  top.append(medal(X, v, c), info); body.appendChild(top);
  body.appendChild(el('h3', 'sh', 'The steps'));
  const lad = el('div', 'ladder');
  X.steps.forEach((need, i) => {
    const r = el('div', 'rung' + (s > i ? ' on' : '')), w = el('div', 'rw', `${achNum(need)} ${X.text}`);
    if (X.titles[i + 1]) { const T = A.TITLES[A.titleKey(X.titles[i + 1])]; if (T) { w.appendChild(el('br')); w.appendChild(tag(T)); } }
    const MM = X.mounts && A.MOUNTS[X.mounts[i + 1]]; if (MM) { w.appendChild(el('br')); w.appendChild(el('span', 'amount', `🐎 ${MM.name}, a mount`)); }
    r.append(el('span', 'rn', A.ROMAN[i + 1]), w, el('span', 'rh', reach[X.id][i] ? `${fmt(reach[X.id][i])} of ${fmt(n)} players` : 'No one yet'));
    if (c) { const bar = el('div', 'rbar'), f = el('i'); f.style.width = (s > i ? 100 : Math.min(100, v / need * 100)) + '%'; bar.appendChild(f); r.appendChild(bar); }
    lad.appendChild(r);
  });
  body.appendChild(lad);
  if (X.id === 'slay') {   // Monster Hunter: the bosses beaten and the ones still to beat
    const got = new Set(c && c.slain ? A.SLAY_IDS.filter(id => c.slain[id]) : []);
    body.appendChild(el('h3', 'sh', c ? `The bosses (${got.size} of ${A.SLAY_IDS.length})` : 'The bosses'));
    body.appendChild(el('p', 'dim', 'Every boss counts once: the dungeons\', the random ones\' and the raids\'. Not the Christmas boss or the Hungering Moon. Only fights since this achievement came in count.'));
    const ul = el('div', 'slay'); for (const id of A.SLAY_IDS) ul.appendChild(el('span', got.has(id) ? 'on' : '', (got.has(id) ? '✓ ' : '') + A.SLAY_BOSSES[id])); body.appendChild(ul);
  }
  const best = P.map(p => ({ p, v: A.achValue(p.c, X) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v || a.p.c.name.localeCompare(b.p.c.name));
  body.appendChild(el('h3', 'sh', 'Furthest along'));
  if (!best.length) body.appendChild(el('p', 'dim', 'Nobody has started on this one yet.'));
  best.slice(0, 5).forEach((x, i) => {
    const r = el('div', 'row' + (x.p.k === k ? ' me' : '')), nm = el('span', 'rn', x.p.c.name), val = el('span', 'rp', achNum(x.v));
    nm.style.color = A.CLASSES[x.p.c.cls].color; nm.appendChild(el('span', 'rs', `Step ${A.achStep(X, x.v, x.p.c)} of ${X.steps.length}`));
    r.append(el('span', 'rk', String(i + 1)), nm, val); body.appendChild(r);
  });
  show();
}
function openTitle(T, k) {
  const c = k && chars[k], has = !!c && P.find(p => p.k === k).titles.some(t => t.key === T.key), worn = has && c.title === T.key, body = sheet(T.name), list = holders[T.key];
  const top = el('div', 'stop'); top.style.justifyContent = 'center'; top.appendChild(plate(T, 2.6)); body.appendChild(top);
  body.appendChild(el('p', 'dim', `${A.TITLE_FRAMES[T.tier].name} frame. Comes with ${needOf(T)}.`));
  if (c) {
    const who = c.name;
    let cmd = '', text = '';
    if (worn) { cmd = '!title off'; text = `${who} wears it over the name on stream. This command takes it off.`; }
    else if (has) { cmd = '!title ' + T.key; text = `${who} has earned it. Send this in stream chat as ${who} to wear it over the name on stream.`; }
    else text = T.legacy ? `${who} did not play the beta, so this one is out of reach.` : `${who} is at ${achNum(A.achValue(c, T.A))} ${T.A.text} of ${achNum(T.A.steps[T.step - 1])}.`;
    body.appendChild(el('p', 'dim', text));
    if (cmd) {
      const row = el('div', 'cmd'), inp = el('input'), cp = el('button', '', 'Copy'); inp.readOnly = true; inp.value = cmd; inp.spellcheck = false; inp.setAttribute('aria-label', 'Chat command'); cp.type = 'button';
      cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(cmd); } catch (e) { inp.select(); document.execCommand('copy'); } cp.textContent = 'Copied'; });
      row.append(inp, cp); body.appendChild(row);
    }
  }
  body.appendChild(el('h3', 'sh', list.length ? `Held by ${plural(list.length, 'player', 'players')}` : 'Held by'));
  if (!list.length) body.appendChild(el('p', 'dim', T.legacy ? 'Nobody this season.' : 'No one yet. The first to get there wears it alone.'));
  list.slice().sort((a, b) => (b.c.title === T.key) - (a.c.title === T.key) || a.c.name.localeCompare(b.c.name)).forEach(p => {
    const r = el('div', 'row' + (p.k === k ? ' me' : '')), nm = el('span', 'rn', p.c.name); nm.style.color = A.CLASSES[p.c.cls].color;
    const rp = el('span', 'rp'); if (p.c.title === T.key) rp.appendChild(el('small', '', 'wears it'));
    r.append(el('span', 'rk', p.c.title === T.key ? '★' : '·'), nm, rp);
    if (p.c.title === T.key) r.title = 'Wears it on stream';
    body.appendChild(r);
  });
  if (T.A) { const b = el('button', 'wide', `See ${T.A.name}`); b.type = 'button'; b.style.marginTop = '10px'; b.addEventListener('click', () => openAch(T.A, k)); body.appendChild(b); }
  show();
}

// ───────────────────────── the page ─────────────────────────
function draw() {
  $('awhen').textContent = `${CFG.season} · ${plural(P.length, 'player', 'players')}` + (updated ? ` · as of ${new Date(updated).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}` : '') +
    '. All of a player\'s heroes count together. Every achievement has four steps, and some steps give a title to wear over your name on stream.';
  drawMe(); drawTitles(); drawTop();
}
$('afind').addEventListener('submit', e => {
  e.preventDefault(); asked = $('awho').value.trim(); const k = find(asked);
  if (k) try { localStorage.setItem(ME_KEY, k); } catch (err) { /* no storage */ }
  draw();
});
$('asclose').addEventListener('click', () => $('asheet').close());
$('asheet').addEventListener('click', e => { if (e.target === $('asheet')) $('asheet').close(); });   // a tap outside the sheet
requestAnimationFrame(shine);
(async () => {
  try { await load(); } catch (e) {
    $('anote').textContent = 'The heroes could not be loaded right now, so this shows what every achievement takes. Try again in a minute.'; $('anote').classList.remove('hidden');
  }
  draw(); signIn();
})();
})();
