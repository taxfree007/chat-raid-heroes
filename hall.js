// The Hall of Fame: the top heroes of past seasons, and the best hero a viewer had in each. Every season keeps its heroes
// in a file of its own in the hero repo, which stops changing when the next season starts, so this page only reads the
// files of the seasons listed in config.js (pastSeasons).
(() => {
'use strict';
const A = window.ChatRaidArt;
const CFG = Object.assign({ repo: '', branch: 'chat-raid-data', twitchClientId: '', theme: 'tavern', font: 'classic', pastSeasons: [{ name: 'Beta season', file: 'characters.json' }] }, window.CHAT_RAID_PANEL || {});
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fmt = n => Math.round(n).toLocaleString('en-US');
const Q = new URLSearchParams(location.search);
const ME_KEY = 'chatRaidPanel.me', TW_KEY = 'chatRaidPanel.tw';   // as the hero page keeps them: the name searched for last, the Twitch login
const stored = key => { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } };
document.documentElement.dataset.theme = Q.get('theme') || stored('chatRaidPanel.theme') || CFG.theme;
document.documentElement.dataset.font = Q.get('font') || stored('chatRaidPanel.font') || CFG.font;
if (Q.get('theme') || Q.get('font')) { for (const id of ['hback', 'hbest']) $(id).href += location.search; $('hrealm').href = 'index.html' + location.search + '#realm'; $('hshop').href = 'index.html' + location.search + '#shop'; $('haltar').href = 'index.html' + location.search + '#altar'; $('hench').href = 'index.html' + location.search + '#ench'; $('hstable').href = 'index.html' + location.search + '#stable'; }

// ───────────────────────── the seasons ─────────────────────────
const SEASONS = (Array.isArray(CFG.pastSeasons) ? CFG.pastSeasons : []).filter(S => S && S.name && S.file);   // the newest first
let at = Math.max(0, SEASONS.findIndex(S => S.name.toLowerCase() === (Q.get('season') || '').toLowerCase()));
const data = new Map();   // file → { chars, updated }, once read
const now = () => data.get((SEASONS[at] || {}).file);
function repoName() {
  if (CFG.repo || !/\.github\.io$/.test(location.hostname)) return CFG.repo;
  const seg = location.pathname.split('/').filter(Boolean)[0];
  return location.hostname.split('.')[0] + '/' + (seg && !/\.html?$/i.test(seg) ? seg : location.hostname);
}
const valid = c => !!(c && A.RACES[c.race] && A.CLASSES[c.cls] && c.gear && typeof c.gear === 'object');
async function load() {
  const S = SEASONS[at]; if (!S || data.has(S.file)) return;
  const r = await fetch(`https://raw.githubusercontent.com/${repoName()}/${CFG.branch}/${S.file}`, { cache: 'no-cache' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(), chars = {};
  for (const k of Object.keys(j.chars || {})) if (valid(j.chars[k]) && typeof j.chars[k].name === 'string') chars[k.toLowerCase()] = j.chars[k];
  data.set(S.file, { chars, updated: +j.updated || 0 });
}

// ───────────────────────── the ranking ─────────────────────────
// Players, each once. Item level and level are those of their best hero; the rest is all of their heroes together.
// The hero shown is the one with the highest item level (for Level: the highest level).
const BY = [['ilvl', 'Item level', 'item level'], ['kills', 'Boss kills', 'boss kills'], ['level', 'Level', 'level'], ['duels', 'Duels', 'duels won'], ['raids', 'Raids', 'raid clears']];
const ONE = { kills: 'boss kill', duels: 'duel won', raids: 'raid clear' };
const unitOf = (by, v) => (v === 1 && ONE[by]) || BY.find(b => b[0] === by)[2];
let by = 'ilvl', all = false;
const ilvl = d => A.heroItemLevel(d), sum = (list, k) => list.reduce((p, d) => p + (+d[k] || 0), 0);
function heroesOf(k) {   // every hero of a player that season: the one in play, then the others
  const c = now().chars[k]; if (!c) return [];
  return [c, ...(Array.isArray(c.alts) ? c.alts : []).filter(valid).map(d => Object.assign({ level: 1 }, d, { name: c.name }))];
}
const bestOf = (list, score) => list.slice().sort((p, q) => score(q) - score(p) || (q.level || 1) - (p.level || 1))[0];
function ranking(key) {
  const out = [];
  for (const k of Object.keys(now().chars)) {
    const list = heroesOf(k), d = bestOf(list, key === 'level' ? h => (h.level || 1) * 1e6 + ilvl(h) : ilvl);
    const v = key === 'ilvl' ? ilvl(d) : key === 'level' ? d.level || 1 : sum(list, key);
    if (v > 0) out.push({ k, v, d, name: now().chars[k].name });
  }
  return out.sort((p, q) => q.v - p.v || ilvl(q.d) - ilvl(p.d) || p.name.localeCompare(q.name));
}
const titleOf = d => `Level ${d.level || 1} ${A.RACES[d.race].name} ${A.CLASSES[d.cls].name}`;

// ───────────────────────── who is looking ─────────────────────────
// The viewer logged in on the hero page, else the name in the address (?hero=name), else the one searched for last.
let me = '', asked = '';   // me: logged in; asked: typed into the box here
const who = () => asked || me || Q.get('hero') || stored(ME_KEY);
function find(text) {
  const q = String(text || '').trim().replace(/^@/, '').toLowerCase(), chars = now() ? now().chars : {};
  return !q ? '' : chars[q] ? q : Object.keys(chars).find(k => chars[k].name.toLowerCase() === q) || '';
}
async function signIn() {   // the login itself stays on the hero page: here it only says who is looking
  const token = CFG.twitchClientId && stored(TW_KEY); if (!token) return;
  try {
    const r = await fetch('https://id.twitch.tv/oauth2/validate', { headers: { Authorization: 'OAuth ' + token } }), v = r.ok ? await r.json() : {};
    if (v.client_id === CFG.twitchClientId && v.login) { me = String(v.login).toLowerCase(); draw(); }
  } catch (e) { /* Twitch could not be reached: the name box still works */ }
}

// ───────────────────────── the pictures ─────────────────────────
const shows = [];   // { cv, d, M }: the portraits on the page
const still = matchMedia('(prefers-reduced-motion: reduce)');
function portrait(d, c, cls) {   // c: the player's record, which holds the mount they rode with the hero they played
  const cv = el('canvas', cls); cv.width = 300; cv.height = 380; cv.setAttribute('aria-hidden', 'true');
  shows.push({ cv, d, M: c && Array.isArray(c.mounts) && c.mounts.includes(c.mount) ? A.MOUNTS[c.mount] : null, done: false });
  return cv;
}
function paint(ts) {
  for (let i = shows.length - 1; i >= 0; i--) {
    const s = shows[i]; if (!s.cv.isConnected) { shows.splice(i, 1); continue; }
    if (still.matches && s.done) continue;
    const r = s.cv.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
    A.paintHero(s.cv, s.d, ts, s.M); s.done = true;
  }
  if (hov) { const c = hovArt.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 176, 176); A.drawItemIcon(c, hov.it, hov.cls, 176, 176, ts / 1000, A.tipAura(hovFx, hovTip, hov.it, ts)); }
  requestAnimationFrame(paint);
}

// ───────────────────────── a hero's card ─────────────────────────
// What an item was, as it was saved. What its pet, special item or set did is left out: those numbers are not saved with
// the item, and the game's present ones are another season's. (What a Unique does has been the same in every season.)
const itemFacts = (it, d) => A.itemLines(it, d.cls).filter(L => /^name/.test(L.k) || !/^(Special|Active|Passive|Teaches|Requires|\(\d\) Set)\b/.test(L.text));
let hov = null;   // { it, cls, box } while the box beside a slot is up
const hovBox = el('div', 'hovtip hidden'), hovArt = el('canvas'), hovWrap = el('div', 'tipwrap'), hovTip = el('div', 'tip'), hovFx = el('canvas');
hovArt.width = 176; hovArt.height = 176; hovBox.setAttribute('aria-hidden', 'true');
hovWrap.append(hovTip, hovFx); hovBox.append(hovArt, hovWrap);
function hover(box, it, d) {
  hov = { it, cls: d.cls, box }; A.fillTip(hovTip, itemFacts(it, d));
  (box.closest('dialog') || document.body).appendChild(hovBox);   // an open sheet covers everything that is not inside it
  hovBox.classList.remove('hidden'); hovFx.classList.toggle('hidden', !A.hasAura(it));
  const r = box.getBoundingClientRect(), w = hovBox.offsetWidth, h = hovBox.offsetHeight, gap = 8;
  let x = r.right + gap, y = r.top + r.height / 2 - h / 2;
  if (x + w > innerWidth - 4) x = r.left - gap - w;
  if (x < 4) { x = Math.max(4, Math.min(innerWidth - w - 4, r.left + r.width / 2 - w / 2)); y = r.top - gap - h >= 4 ? r.top - gap - h : r.bottom + gap; }
  hovBox.style.left = Math.round(x) + 'px'; hovBox.style.top = Math.round(Math.max(4, Math.min(innerHeight - h - 4, y))) + 'px';
}
function unhover() { hov = null; hovBox.classList.add('hidden'); }
addEventListener('scroll', unhover, true); addEventListener('resize', unhover);
addEventListener('pointerdown', e => { if (hov && !hov.box.contains(e.target)) unhover(); });
function slotBox(d, slot) {
  const it = d.gear[slot], rar = it && A.RARITY[it.rarity], box = el(it ? 'button' : 'div', 'slot' + (it ? '' : ' empty'));
  box.appendChild(el('div', 'ic', (it && it.icon) || A.ICONS[slot]));
  box.appendChild(el('div', 'lb', slot === 'shoulders' ? 'Shoulder' : A.SLOT_NAMES[slot]));
  if (!it) { box.title = A.SLOT_NAMES[slot] + ': empty'; return box; }
  box.type = 'button'; box.appendChild(el('div', 'pw', String(A.itemLevel(it))));
  if (rar) { box.style.borderColor = rar.color; box.style.boxShadow = `inset 0 0 14px ${rar.color}55`; }
  box.setAttribute('aria-label', itemFacts(it, d).map(L => L.text + (L.right ? ', ' + L.right : '')).join('. '));
  box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover(box, it, d); });
  box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') unhover(); });
  box.addEventListener('click', () => hover(box, it, d));   // a tap
  box.addEventListener('focus', () => { if (box.matches(':focus-visible')) hover(box, it, d); });
  box.addEventListener('blur', unhover);
  return box;
}
function fillCard(body, k, d) {   // one hero of player k, with the player's totals under it
  const c = now().chars[k], list = heroesOf(k), K = A.CLASSES[d.cls], ranks = ranking('ilvl'), n = ranks.findIndex(r => r.k === k), top = ranks[n];
  body.textContent = '';
  if (list.length > 1) {   // every hero the player had that season: a tap shows that one
    const seg = el('div', 'seg hheroes'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', `${c.name}'s heroes that season`);
    for (const h of list.slice().sort((p, q) => ilvl(q) - ilvl(p) || (q.level || 1) - (p.level || 1))) {
      const b = el('button', h === d ? 'on' : ''), C = A.CLASSES[h.cls], nb = el('b', '', C.name); b.type = 'button'; nb.style.color = C.color;
      b.setAttribute('aria-pressed', h === d ? 'true' : 'false'); b.append(nb, ` ${h.level || 1}`);
      b.addEventListener('click', () => { if (h !== d) { unhover(); fillCard(body, k, h); body.querySelector('.hheroes .on').focus(); } });
      seg.appendChild(b);
    }
    body.appendChild(seg);
  }
  const nm = el('div', 'hname', c.name); nm.style.color = K.color; body.appendChild(nm);
  const T = A.TITLES[c.title]; if (T) { const t = el('div', 'httl'); t.appendChild(el('span', 'tf tf' + T.tier, T.name)); body.appendChild(t); }
  const seals = A.legacyOf(k); if (seals.length) { const w = el('div', 'hseal'); for (const L of seals) w.appendChild(A.sealTag(L)); body.appendChild(w); }   // a seal of every past season played (legacy.js)
  body.appendChild(el('div', 'hsub', titleOf(d)));
  const lv = el('div', 'hilvl', fmt(ilvl(d))); lv.appendChild(el('small', '', 'item level')); body.appendChild(lv);
  if (top) { const p = el('p', 'hrank'); p.append('Place ', el('b', '', String(n + 1)), ` of ${ranks.length} by ${ilvl(top.d) === ilvl(d) ? '' : 'best '}item level`); body.appendChild(p); }
  const doll = el('div', 'doll'), L = el('div', 'col'), M = el('div', 'dollm'), R = el('div', 'col');
  for (const s of ['head', 'shoulders', 'back', 'chest', 'gloves', 'pet']) L.appendChild(slotBox(d, s));
  for (const s of ['weapon', 'belt', 'legs', 'ring1', 'ring2', 'trinket']) R.appendChild(slotBox(d, s));
  M.append(portrait(d, d === c ? c : null, 'hport'), slotBox(d, 'special')); doll.append(L, M, R); body.appendChild(doll);
  const stats = el('div', 'stats');
  for (const [text, v] of [['Boss kills', d.kills], ['Duels won', d.duels], ['Brawls won', d.brawls], ['Raid clears', d.raids]]) { const row = el('div'); row.append(el('span', '', text), el('b', '', fmt(+v || 0))); stats.appendChild(row); }
  body.appendChild(stats);
  if (list.length > 1) body.appendChild(el('p', 'dim', `${list.length} heroes that season. All together: ${fmt(sum(list, 'kills'))} boss kills, ${fmt(sum(list, 'duels'))} duels won and ${fmt(sum(list, 'raids'))} raid clears.`));
}
function openSheet(k, d) {
  unhover(); $('hstitle').textContent = SEASONS[at].name; fillCard($('hsbody'), k, d);
  $('hsheet').showModal(); $('hsheet').scrollTop = 0;
}

// ───────────────────────── the page ─────────────────────────
function drawSeasons() {
  const box = $('hseasons'); box.textContent = ''; box.classList.toggle('hidden', SEASONS.length < 2);
  SEASONS.forEach((S, i) => {
    const b = el('button', i === at ? 'on' : '', S.name); b.type = 'button'; b.setAttribute('aria-pressed', i === at ? 'true' : 'false');
    b.addEventListener('click', () => { if (at !== i) { at = i; all = false; open(); box.children[i].focus(); } });
    box.appendChild(b);
  });
}
function drawTop(focus) {
  const box = $('htop'); box.textContent = '';
  box.appendChild(el('h2', '', `${SEASONS[at].name} · Top heroes`));
  const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Rank by');
  for (const [key, text] of BY) {
    const b = el('button', key === by ? 'on' : '', text); b.type = 'button'; b.setAttribute('aria-pressed', key === by ? 'true' : 'false');
    b.addEventListener('click', () => { by = key; all = false; drawTop(key); });
    seg.appendChild(b); if (focus === key) setTimeout(() => b.focus(), 0);
  }
  box.appendChild(seg);
  const list = ranking(by), mine = find(who());
  if (!list.length) return box.appendChild(el('div', 'emptymsg', { ilvl: 'Nobody won an item that season.', kills: 'Nobody killed a boss that season.', duels: 'Nobody won a duel that season.', raids: 'Nobody cleared a raid that season.' }[by] || 'Nobody played that season.'));
  const pods = el('div', 'podium');
  for (const i of [1, 0, 2]) {   // second, first, third: the winner stands in the middle
    const r = list[i]; if (!r) { pods.appendChild(el('span')); continue; }
    const b = el('button', `pod p${i + 1}` + (r.k === mine ? ' me' : '')), step = el('span', 'step'), nm = el('span', 'pn', r.name), v = el('span', 'pv', fmt(r.v) + ' ');
    b.type = 'button'; nm.style.color = A.CLASSES[r.d.cls].color; v.appendChild(el('small', '', unitOf(by, r.v)));
    b.setAttribute('aria-label', `Place ${i + 1}: ${r.name}, ${titleOf(r.d)}, ${fmt(r.v)} ${unitOf(by, r.v)}`);
    step.append(el('span', 'place', String(i + 1)), nm, el('span', 'ps', `Level ${r.d.level || 1}`), el('span', 'ps', `${A.RACES[r.d.race].name} ${A.CLASSES[r.d.cls].name}`), v);
    b.append(portrait(r.d, r.d === now().chars[r.k] ? r.d : null), step); b.addEventListener('click', () => openSheet(r.k, r.d));
    pods.appendChild(b);
  }
  box.appendChild(pods);
  const row = i => {
    const r = list[i], b = el('button', 'row' + (r.k === mine ? ' me' : '')), nm = el('span', 'rn', r.name), v = el('span', 'rp', fmt(r.v)); b.type = 'button';
    nm.style.color = A.CLASSES[r.d.cls].color; nm.appendChild(el('span', 'rs', titleOf(r.d))); v.appendChild(el('small', '', unitOf(by, r.v)));
    b.append(el('span', 'rk', String(i + 1)), nm, v); b.addEventListener('click', () => openSheet(r.k, r.d));
    box.appendChild(b); return b;
  };
  const end = all ? list.length : Math.min(10, list.length), my = list.findIndex(r => r.k === mine);
  for (let i = 3; i < end; i++) row(i);
  if (my >= end) { box.appendChild(el('div', 'gap', '⋯')); row(my); }
  if (list.length > 10) {
    const b = el('button', 'wide', all ? 'Show the top 10' : `Show all ${list.length}`); b.id = 'hmore'; b.type = 'button';
    b.addEventListener('click', () => { all = !all; drawTop(); $('hmore').focus(); }); box.appendChild(b);
  }
}
function drawMine() {
  const k = find(who()), body = $('hbody'), own = !!me && k === me, text = String(who()).trim();
  const many = k && heroesOf(k).length > 1;
  $('hmtitle').textContent = own || !k ? (many ? 'Your heroes' : 'Your best hero') : `${now().chars[k].name}'s ${many ? 'heroes' : 'best hero'}`;
  if (k) return fillCard(body, k, bestOf(heroesOf(k), ilvl));
  body.textContent = '';
  body.appendChild(el('p', 'dim', text ? `"${text}" had no hero that season.` : 'Type your Twitch name to see the best hero you had that season.'));
}
function draw() {
  if (!now()) return;
  const t = now().updated;
  $('hwhen').textContent = `The heroes as they stood at the end of the season${t ? ', ' + new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}. Click one to see its gear.`;
  drawTop(); drawMine();
}
async function open() {
  unhover(); drawSeasons(); $('hnote').classList.add('hidden');
  const S = SEASONS[at], say = text => { for (const id of ['htop', 'hmine']) $(id).classList.add('hidden'); $('hwhen').textContent = ''; $('hnote').textContent = text; $('hnote').classList.remove('hidden'); };
  if (!S) return say('No season has ended yet. The best heroes show here when the next one starts.');
  try { await load(); } catch (e) { if (S === SEASONS[at]) say(`${S.name}: the heroes could not be loaded right now. Try again in a minute.`); return; }
  if (S !== SEASONS[at]) return;   // another season was picked meanwhile
  for (const id of ['htop', 'hmine']) $(id).classList.remove('hidden');
  draw();
}
$('hfind').addEventListener('submit', e => {
  e.preventDefault(); asked = $('hwho').value.trim(); const k = find(asked);
  if (k) try { localStorage.setItem(ME_KEY, k); } catch (err) { /* no storage */ }
  draw();
});
$('hsclose').addEventListener('click', () => $('hsheet').close());
$('hsheet').addEventListener('click', e => { if (e.target === $('hsheet')) $('hsheet').close(); });   // a tap outside the sheet
$('hsheet').addEventListener('close', () => { if (!$('hsheet').open) { unhover(); $('hsbody').textContent = ''; } });   // the news can come after the next one opened
requestAnimationFrame(paint);
open(); signIn();
})();
