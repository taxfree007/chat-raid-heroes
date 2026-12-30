// The bestiary: every boss, ambush gang and raid foe of Chat Raid, with where to meet it, its moves, what it is weak to
// and what it drops. The facts are in bestiary-data.js (built from game.js), the pictures in bestiary/.
(() => {
'use strict';
const B = window.CHAT_RAID_BESTIARY, A = window.ChatRaidArt || {};
const CFG = Object.assign({ raid0Ilvl: 150, raid0Min: 4, raid0Max: 12, raid1Ilvl: 300, raid1Min: 4, raid1Max: 14, raidIlvl: 400, raidMin: 4, raidHeroes: 10, raid2Ilvl: 450, raid2Min: 4, raid2Max: 15, raid3Ilvl: 1000, raid3Min: 10, raid3Max: 15, theme: 'tavern', font: 'classic' }, window.CHAT_RAID_PANEL || {});
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const R = B.rules, DIFF = R.DIFF;

// the hero page's colours and font, as this browser last chose them
{
  const q = new URLSearchParams(location.search); let t = '', f = '';
  try { t = localStorage.getItem('chatRaidPanel.theme') || ''; f = localStorage.getItem('chatRaidPanel.font') || ''; } catch (e) { /* no storage */ }
  document.documentElement.dataset.theme = q.get('theme') || t || CFG.theme;
  document.documentElement.dataset.font = q.get('font') || f || CFG.font;
  const back = $('bback'); if (back && location.search) back.href = 'index.html' + location.search;
  for (const [id, tab] of [['brealm', 'realm'], ['bshop', 'shop'], ['baltar', 'altar'], ['bench', 'ench'], ['bstable', 'stable']]) { const a = $(id); if (a && location.search) a.href = 'index.html' + location.search + '#' + tab; }
}

const EL = { fire: ['🔥', 'Fire'], frost: ['❄️', 'Frost'], thunder: ['⚡', 'Storm'], venom: ['🧪', 'Venom'], shadow: ['🌑', 'Shadow'], holy: ['✨', 'Holy'], arcane: ['🔮', 'Arcane'], blood: ['🩸', 'Blood'] };
const RAR = A.RARITY || { uncommon: { name: 'Uncommon', color: '#3fcf5a' }, rare: { name: 'Rare', color: '#3d9bff' }, epic: { name: 'Epic', color: '#b55cff' },
  legendary: { name: 'Legendary', color: '#ff9a2e' }, mythic: { name: 'Mythic', color: '#ff3b5c' }, unique: { name: 'Unique', color: '#2ff5c4' } };
const RAR_KEYS = ['uncommon', 'rare', 'epic', 'legendary', 'mythic'];
const GROUPS = [
  { id: 'easy', name: 'Easy bosses', color: DIFF.easy.color },
  { id: 'medium', name: 'Medium bosses', color: DIFF.medium.color },
  { id: 'hard', name: 'Hard bosses', color: DIFF.hard.color },
  { id: 'mythic', name: 'Mythic bosses', color: DIFF.mythic.color },
  { id: 'raid', name: 'Raid bosses', color: '#ff9a6a' },
  { id: 'world', name: 'World boss', color: '#b9a8ff' },
  { id: 'xmas', name: 'Christmas', color: '#ff5a4a' },
  { id: 'ambush', name: 'Ambushes', color: DIFF.ambush ? DIFF.ambush.color : '#a6d65a' },
  { id: 'trial', name: 'The Trial', color: '#ff7a1a' }];
const TAG = { easy: 'Easy', medium: 'Medium', hard: 'Hard', mythic: 'Mythic', raid: 'Raid', world: 'World boss', xmas: 'Christmas', ambush: 'Ambush', trash: 'Raid trash', trial: 'Trial' };
const RAIDS = {
  harrowfield: { name: 'Harrowfield Farm', trash: 'strawfolk', bosses: B.bosses.filter(b => b.starter).sort((p, q) => p.raid - q.raid), size: () => `${CFG.raid0Min}–${CFG.raid0Max} heroes`, ilvl: () => CFG.raid0Ilvl },
  manor: { name: 'Vintermoor Manor', trash: 'manorstaff', bosses: B.bosses.filter(b => b.r1).sort((p, q) => p.raid - q.raid), size: () => `${CFG.raid1Min}–${CFG.raid1Max} heroes`, ilvl: () => CFG.raid1Ilvl },
  wyrmhollow: { name: 'Wyrmhollow Keep', trash: 'scaleborn', bosses: B.bosses.filter(b => b.raid && !b.r3 && !b.r2 && !b.r1 && !b.starter).sort((p, q) => p.raid - q.raid), size: () => `${CFG.raidMin}–${CFG.raidHeroes} heroes`, ilvl: () => CFG.raidIlvl },
  cathedral: { name: 'The Cathedral of Vaelmont', trash: 'hollowchoir', bosses: B.bosses.filter(b => b.r2).sort((p, q) => p.raid - q.raid), size: () => `${CFG.raid2Min}–${CFG.raid2Max} heroes`, ilvl: () => CFG.raid2Ilvl },
  legends: { name: 'The Hall of Legends', trash: 'echoes', bosses: B.bosses.filter(b => b.r3).sort((p, q) => p.raid - q.raid), size: () => `${CFG.raid3Min}–${CFG.raid3Max} heroes`, ilvl: () => CFG.raid3Ilvl } };
const raidOf = b => (b.starter ? RAIDS.harrowfield : b.r1 ? RAIDS.manor : b.r2 ? RAIDS.cathedral : b.r3 ? RAIDS.legends : RAIDS.wyrmhollow);
const trashRaid = e => Object.keys(RAIDS).find(k => RAIDS[k].trash === e.id);   // the raid a trash gang belongs to
const dungeon = id => B.dungeons.find(D => D.id === id);
const place = id => B.places.find(P => P.id === id);
const kindName = k => (R.KINDS[k] && R.KINDS[k].name ? R.KINDS[k].name.toLowerCase() : k);
const SLOT_WORD = { weapon: 'a weapon', head: 'a helmet', shoulders: 'shoulders', chest: 'a chest piece', back: 'a cloak', gloves: 'gloves', belt: 'a belt', legs: 'legs', ring: 'a ring', trinket: 'a trinket' };
const list = words => (words.length < 2 ? words.join('') : words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1]);
const pct = v => (Math.round(v * 10) / 10) + '%';

// Bosses remember: how much stronger each boss has grown this season, read from the season's online save (game.js: GROW)
let GROW = null;
function repoName() {
  if (CFG.repo || !/\.github\.io$/.test(location.hostname)) return CFG.repo;
  const seg = location.pathname.split('/').filter(Boolean)[0];
  return location.hostname.split('.')[0] + '/' + (seg && !/\.html?$/i.test(seg) ? seg : location.hostname);
}
async function loadGrow() {
  if (new URLSearchParams(location.search).has('preview')) GROW = { step: 0.003, max: 0.2, kills: { gorvax: 41, urgokk: 12, sythria: 80 } };   // made-up numbers to look at
  else {
    const url = CFG.dataUrl || (repoName() && `https://raw.githubusercontent.com/${repoName()}/${CFG.branch || 'chat-raid-data'}/${CFG.file || 'characters-season1.json'}`);
    if (!url) return;
    try { const r = await fetch(url, { cache: 'no-cache' }); if (r.ok) { const j = await r.json(); if (j.grow && j.grow.kills) GROW = j.grow; } } catch (e) { return; }
  }
  const id = location.hash.slice(1); if (GROW && id && $('bsheet').open) open(id, false);   // the page opened on a boss before the numbers came
}
function growBoss(box, e) {
  if (e.r3) return;   // the legends do not grow
  const k = (GROW && GROW.kills[e.id]) || 0, pc = GROW ? Math.round(Math.min(GROW.max, k * GROW.step) * 100) : 0;
  const all = GROW ? Math.round(GROW.max / GROW.step) : 0;
  section(box, 'It remembers');
  if (!GROW) { para(box, 'Every time a raid beats a boss, it comes back a little stronger for the rest of the season.', 'btext dim'); return; }
  para(box, [k ? `Beaten ${k} time${k === 1 ? '' : 's'} this season, so it has ` : 'Not beaten yet this season. ', el('b', '', k ? `+${pc}% health and damage` : ''), k ? '.' : '']);
  para(box, `Every win makes it ${pct(GROW.step * 100)} stronger, too little to feel from one fight to the next, up to +${Math.round(GROW.max * 100)}% after ${all} wins. It keeps up with the raid's gear.`, 'btext dim');
}

// every entry in one list: bosses, the world boss (Season 1), ambush gangs, raid trash, the Trial's Colossus
const ENTRIES = [
  ...B.bosses.map(b => Object.assign({ kind: 'boss', tag: b.group }, b)),
  ...[B.world].concat(B.worlds || []).filter(Boolean).map(w => Object.assign({ kind: 'world', group: 'world', tag: 'world' }, w)),   // the world bosses take turns
  ...B.gangs.map(g => Object.assign({ kind: 'gang', group: 'ambush', tag: 'ambush' }, g)),
  ...B.trash.map(g => Object.assign({ kind: 'trash', group: 'raid', tag: 'trash' }, g)),
  Object.assign({ kind: 'trial', group: 'trial', tag: 'trial' }, B.trial)];
const tagColor = e => (e.tag === 'trash' ? '#9aa3ad' : (GROUPS.find(g => g.id === e.tag) || {}).color || '#e9e1cf');

// ── the words a search looks through ──
function words(e) {
  const w = [e.name, e.title, e.many, TAG[e.tag], e.element && EL[e.element][1]];
  for (const m of e.moves || []) w.push(m.name);
  for (const S of e.stages || []) for (const m of S.moves) w.push(m.name);
  if (e.kind === 'world') w.push(e.id === 'vasthrak' ? 'whale leviathan sky storm world boss harpoon' : 'moon world boss');
  for (const S of e.downStages || []) for (const m of S.moves) w.push(m.name);
  for (const id of e.lastOf || []) w.push(dungeon(id).name);
  for (const s of e.own || []) w.push(SLOT_NAME[s], 'loot');
  if (e.raid) w.push(raidOf(e).name);
  if (e.kind === 'trash') w.push(RAIDS[trashRaid(e)].name);
  return w.filter(Boolean).join(' ').toLowerCase();
}

// ── the list ──
let filter = 'all';
function drawFilters() {
  const box = $('bfilt'); box.textContent = '';
  for (const g of [{ id: 'all', name: 'All' }, { id: 'loot', name: 'Loot', color: RAR.legendary.color }].concat(GROUPS)) {
    const b = el('button', 'chip' + (filter === g.id ? ' on' : ''), g.id === 'all' ? 'All' : g.id === 'loot' ? '💰 Loot' : g.name.replace(' bosses', ''));
    b.type = 'button'; b.setAttribute('aria-pressed', filter === g.id ? 'true' : 'false');
    if (g.color) b.style.setProperty('--c', g.color);
    b.addEventListener('click', () => { filter = g.id; drawFilters(); drawList(); });
    box.appendChild(b);
  }
}
function card(e) {
  const b = el('button', 'bcard'); b.type = 'button'; b.dataset.id = e.id;
  const pic = el('div', 'bpic');
  if (e.img) { const im = el('img'); im.src = 'bestiary/' + e.img; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; pic.appendChild(im); }
  b.appendChild(pic);
  b.appendChild(el('div', 'bname', e.name));
  b.appendChild(el('div', 'btitle', e.title));
  const meta = el('div', 'bmeta');
  const t = el('span', 'btag', TAG[e.tag]); t.style.setProperty('--c', tagColor(e)); meta.appendChild(t);
  if (e.element) meta.appendChild(el('span', 'bel', EL[e.element][0] + ' ' + EL[e.element][1]));
  b.appendChild(meta);
  b.addEventListener('click', () => open(e.id));
  return b;
}
function drawList() {
  const box = $('blist'), q = $('bsearch').value.trim().toLowerCase(); box.textContent = '';
  if (filter === 'loot') return drawLoot(box, q);
  let shown = 0;
  for (const g of GROUPS) {
    if (filter !== 'all' && filter !== g.id) continue;
    const items = ENTRIES.filter(e => e.group === g.id && (!q || q.split(/\s+/).every(w => words(e).includes(w))));
    if (!items.length) continue;
    const h = el('h2', 'bgrp', g.name); h.style.setProperty('--c', g.color); box.appendChild(h);
    if (g.id === 'raid' && !q) {   // the raid bosses in the order they are met, each raid's trash first
      for (const [k, Rd] of Object.entries(RAIDS)) {
        box.appendChild(el('h3', 'bsub', Rd.name));
        const grid = el('div', 'bgrid'); box.appendChild(grid);
        for (const e of items.filter(e => (e.kind === 'trash' ? trashRaid(e) === k : raidOf(e) === Rd))) { grid.appendChild(card(e)); shown++; }
      }
      continue;
    }
    const grid = el('div', 'bgrid'); box.appendChild(grid);
    for (const e of items) { grid.appendChild(card(e)); shown++; }
  }
  if (!shown) box.appendChild(el('p', 'dim', 'Nothing by that name. Try a boss, an element, a move or a dungeon.'));
}

// ── one entry, in the sheet ──
function section(box, title) { box.appendChild(el('h3', 'bh', title)); }
function para(box, text, cls) { const p = el('p', cls || 'btext'); if (Array.isArray(text)) for (const x of text) p.append(x); else p.textContent = text; box.appendChild(p); return p; }
function elChip(k) { const s = el('span', 'belc', EL[k][0] + ' ' + EL[k][1]); s.dataset.el = k; return s; }
function chips(box, label, ks) {
  const row = el('div', 'belrow'); row.appendChild(el('span', 'bellab', label));
  if (!ks || !ks.length) row.appendChild(el('span', 'dim', 'nothing')); else for (const k of ks) row.appendChild(elChip(k));
  box.appendChild(row);
}
function lootBar(box, odds, label) {   // a bar of the rarity chances, and the numbers under it
  const wrap = el('div', 'bloot');
  if (label) wrap.appendChild(el('div', 'bloot-l', label));
  const bar = el('div', 'bbar'), keys = RAR_KEYS.filter(k => odds[k]);
  for (const k of keys) { const s = el('span'); s.style.flex = odds[k]; s.style.background = RAR[k].color; s.title = `${RAR[k].name}: ${pct(odds[k])}`; bar.appendChild(s); }
  wrap.appendChild(bar);
  const leg = el('div', 'bleg');
  for (const k of keys) { const s = el('span'); const n = el('b', '', RAR[k].name); n.style.color = RAR[k].color; s.append(n, ' ' + pct(odds[k])); leg.appendChild(s); }
  wrap.appendChild(leg); box.appendChild(wrap);
}
function names(box, e) {   // what its items are called
  if (!e.adj) return;
  const adj = e.adj.slice(0, 3).map(a => a + ' …');
  const p = para(box, '');
  p.append('Items it drops are named after it: ');
  const i = el('i', '', list(adj.concat(['… ' + e.suffix]))); p.append(i, '.');
  if (e.kind === 'boss' || e.kind === 'trial' || e.kind === 'world') { p.append(' Legendary and Mythic ones carry its own name: '); p.append(el('i', '', `${e.name}'s …`), '.'); }
}
// Season 1: the last boss of a run leaves every hero who fought it elementals, to enchant with (game.js elemDrops)
function elemBoss(box, e) {
  const X = R.ELEM; if (!X || !(e.group === 'raid' ? e.last : (e.lastOf || []).length)) return;
  const els = (e.lootEl && e.lootEl.length ? e.lootEl : [e.element]).filter(k => X.names[k]), gift = {};
  if (!els.length) return;
  const n = e.raid ? X.raid : X.drop[e.diff] || 1;
  for (let i = 0; i < n; i++) { const k = els[i % els.length]; gift[k] = (gift[k] || 0) + 1; }
  Object.assign(gift, X.rare[e.id] || {});
  const ks = Object.keys(gift), teach = (e.starter && !e.r2) || e.r1 ? X.teach.starter : e.raid ? X.teach.raid : X.teach[e.diff] || 6;
  const p = para(box, `As the last boss of ${e.raid ? 'the raid' : 'its dungeon'}, it leaves every hero who fought it `);
  ks.forEach((k, i) => { if (i) p.append(i === ks.length - 1 ? ' and ' : ', '); const b = el('b', '', `${gift[k]} ${X.names[k].name}`); b.style.color = X.names[k].color; p.append(b); });
  p.append(` elemental${ks.reduce((s, k) => s + gift[k], 0) > 1 ? 's' : ''}, to enchant items with on the hero page. It has a ${teach}% chance to teach the realm an enchant nobody knew yet.`);
}
function whereBoss(box, e) {
  const out = [];
  if (e.group === 'raid') {
    const Rd = raidOf(e), n = Rd.bosses.indexOf(Rd.bosses.find(b => b.id === e.id)) + 1;
    out.push(`Boss ${n} of ${Rd.bosses.length} in ${Rd.name}, a raid for ${Rd.size()} with an item level of ${Rd.ilvl()} or more. Never met in a dungeon.`);
  } else if (e.group === 'xmas') out.push('Only in the Christmas dungeon, which opens in the Christmas season, as its first Medium room.');
  else {
    for (const id of e.lastOf || []) {
      const D = dungeon(id);
      out.push(`The last boss of ${D.name}, a ${kindName(D.kind)} dungeon in ${place(D.place).name}: every run there ends with it.`);
    }
    if (e.group === 'mythic') out.push('The first Mythic of a deep dungeon is a random one, so it can turn up at the bottom of any deep dungeon too.');
    else {
      const homes = B.places.filter(P => P.element === e.element).map(P => {
        const ds = B.dungeons.filter(D => D.place === P.id).map(D => D.name); return P.name + (ds.length ? ` (${list(ds)})` : '');
      });
      out.push(`Any dungeon can send it into one of its ${DIFF[e.diff].name} rooms.` + (homes.length ? ` It turns up most in places of ${EL[e.element][1].toLowerCase()}: ${list(homes)}.` : ''));
    }
  }
  for (const t of out) para(box, t);
}
function lootBoss(box, e) {
  if (e.starter) {   // Season 1: the starter raid
    lootBar(box, Object.assign({ uncommon: 0 }, e.lootOdds));
    para(box, `It drops ${R.R0.items + (e.last ? 1 : 0)} items, one more with 11 heroes or more` + (e.last ? ', and at least one of them is Legendary or Mythic.' : '.') + ' No Unique items and no raid set pieces here: those are in the bigger raids.');
    if (e.own) para(box, `Every Legendary and Mythic item it drops is one of its own: ${list(e.own.map(k => SLOT_WORD[k]))}. Each is named after it, burns with ${EL[e.element][1].toLowerCase()} and has a look of its own. Its Epic and lower items are random.`, 'btext own');
    else para(box, `Its Legendary and Mythic items often burn with its element, ${EL[e.element][1].toLowerCase()}.`);
  } else if (e.r1) {   // Vintermoor Manor, the middle raid
    lootBar(box, Object.assign({ uncommon: 0 }, e.lootOdds));
    para(box, `It drops ${R.R0.items + (e.last ? 1 : 0)} items, one more with 11 heroes or more` + (e.last ? ', and at least one of them is Legendary or Mythic.' : '.') + ' No raid set pieces here: those are in the bigger raids.');
    para(box, `Its Legendary and Mythic items often burn with ${list((e.lootEl || [e.element]).map(k => EL[k][1].toLowerCase()))}. One Legendary in five is a storied item of the manor, found nowhere else:`);
    if (ART && A.NAMED) { const forms = el('div', 'bownforms'); for (const N of Object.values(A.NAMED).filter(N => N.from === 'manor')) forms.appendChild(namedTile(N)); box.appendChild(forms); }
    if (e.last && ART && A.PET_DATA && A.PET_DATA.teapot) {
      para(box, ['On top of that there is a ', el('b', '', pct(R.R1.pet) + ' chance'), ' of the Midnight Teapot, a Unique pet for any class:']);
      const T = A.makePet('teapot', 'unique'), forms = el('div', 'bownforms'); forms.appendChild(itemTile(T, Object.keys(A.CLASSES)[0], T.name, A.PET_DATA.teapot.text(A.PET_DATA.teapot.v[5]), RAR.unique && RAR.unique.color)); box.appendChild(forms);
    }
  } else if (e.r3) {   // the Hall of Legends, the end game raid
    lootBar(box, Object.assign({ uncommon: 0 }, e.lootOdds));
    para(box, `The best loot in the game: two items, three with 13 heroes or more` + (e.last ? ', and two on top as the last boss. At least one is Mythic. Pieces of the raid sets come as well.' : '.') + ` A Mythic item can be a Unique instead (${e.uniq}%).`);
    if (e.lootEl) para(box, `Its Legendary and Mythic items often burn with ${list(e.lootEl.map(k => EL[k][1].toLowerCase()))}.`);
    para(box, 'About a third of its Mythics are storied items found nowhere else:');
    if (ART && A.NAMED) { const forms = el('div', 'bownforms'); for (const N of Object.values(A.NAMED).filter(N => N.from === 'legends')) forms.appendChild(namedTile(N)); box.appendChild(forms); }
    if (e.last && ART && A.PET_DATA && A.PET_DATA.champion) {
      para(box, ['On top of that there is a ', el('b', '', pct(R.R3.pet) + ' chance'), ' of the Tiny Champion, a Unique pet for any class:']);
      const T = A.makePet('champion', 'unique'), forms = el('div', 'bownforms'); forms.appendChild(itemTile(T, Object.keys(A.CLASSES)[0], T.name, A.PET_DATA.champion.text(A.PET_DATA.champion.v[5]), RAR.unique && RAR.unique.color)); box.appendChild(forms);
    }
  } else if (e.group === 'raid') {
    lootBar(box, DIFF.mythic.loot);
    const uq = e.uniq || (e.last ? R.RAID.endUniq : R.RAID.uniq);
    if (e.r2) para(box, `It drops two items, three with 13 heroes or more, and always at least one of them Mythic. Each Mythic item has a ${uq}% chance to be a Unique item instead.`);
    else para(box, `It drops all its loot at once, even on the way through the raid. Each Mythic item has a ${uq}% chance to be a Unique item instead.`);
    if (e.last) para(box, `As the last boss it drops ${e.r2 ? 2 : R.RAID.endItems} more items` + (e.r2 ? '' : ', at least one of them Mythic,') + ' and pieces of the raid sets on top: one, two with 10 heroes or more, three with 15 or more.');
    if (e.lootEl) para(box, `Its Legendary and Mythic items burn with ${list(e.lootEl.map(k => EL[k][1].toLowerCase()))}.`);
  } else {
    lootBar(box, DIFF[e.diff].loot, e.lastOf && e.lastOf.some(id => dungeon(id).kind === 'medium') ? 'In a random room' : '');
    const end = (e.lastOf || []).map(dungeon).find(D => D.kind === 'medium');
    if (end && R.KINDS.medium.end) lootBar(box, R.KINDS.medium.end.loot, `As the last boss of ${end.name}`);
    if (e.group === 'mythic') para(box, `Each Mythic item it drops has a ${R.UNIQUE_DROP}% chance to be a Unique item instead: one of a kind, with an effect no other item has.`);
    if (e.own && e.lastOf && e.lastOf.length) {   // Season 1: its own pieces, as the last boss of its dungeon
      const D = dungeon(e.lastOf[0]);
      para(box, `As the last boss of ${D.name}, every Legendary and Mythic item it drops is one of its own: ${list(e.own.map(k => SLOT_WORD[k]))}. Each is named after it, burns with ${EL[e.element][1].toLowerCase()} and has a look of its own. Its Epic and lower items are random, and so is its loot when it turns up in a random room.`, 'btext own');
      para(box, 'In a random room its Legendary and Mythic items often burn with its element.');
    } else para(box, `Legendary and Mythic items often burn with its element, ${EL[e.element][1].toLowerCase()}.`);
  }
  if (e.group === 'raid' && !e.r3) para(box, 'A raid of fewer than 8 heroes gets fewer items, but every class can roll for each: only its rarity shows, and it is made for whoever wins.');
  if (e.own) ownLoot(box, e);
  if (e.group === 'raid' && e.last && !e.starter && !e.r1) raidSets(box);
  elemBoss(box, e);
  para(box, 'Now and then it also drops a special item for one of the classes that fought it' + (e.group === 'easy' ? '.' : ', more often the harder the boss.'), 'btext dim');
  mountBoss(box, e);
}
// Season 1: six bosses may drop a mount of their own (MOUNTS with drop in heroart.js; the game's CFG.mountDrop, 1%)
function mountBoss(box, e) {
  const M = Object.values(A.MOUNTS || {}).find(m => m.drop === e.id); if (!M) return;
  const B2 = A.STABLE_BUFF && A.STABLE_BUFF[M.id], p = para(box, '');
  p.append('🏆 It may drop a mount of its own: the ', el('b', '', M.name), ', 1% of the times it falls. Everyone in the fight who does not have it yet can !roll for it. It can never be bought' + (B2 ? `, and in the stable it gives ${B2.text.replace(/:.*/, '')}.` : '.'));
}
// ── Season 1: the loot pools, drawn with the hero page's item art (heroart.js) ──
// A last boss's own pieces look the same every time: game.js BOSS_LOOK picks the colour from its name and the shape
// from its name and the slot (lootSeed), and the name is "<boss>'s <the Legendary shape's name>".
const SLOT_NAME = { weapon: 'Weapon', head: 'Helmet', shoulders: 'Shoulders', chest: 'Chest', back: 'Cloak', gloves: 'Gloves', belt: 'Belt', legs: 'Legs', ring: 'Ring', trinket: 'Trinket' };
const SLOT_ORDER = Object.keys(SLOT_NAME);
const lootSeed = str => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; };
const ART = !!(A.iconEl && A.CLASSES && A.WEAPON_NAMES && A.ARMOR_NAMES && A.RINGS && A.CLOAKS && A.TRINKETS && A.TINTS);
const className = k => A.CLASSES[k].name;
function ownForms(e, slot) {   // every form one of its pieces can take: [{ name, it, cls, who: [class keys] }]
  if (!ART) return [];
  const style = lootSeed(e.id + ':' + slot) % (slot === 'weapon' ? 2 : 3), tint = lootSeed(e.id) % A.TINTS.length;
  const form = (type, names, who) => ({ name: `${e.name}'s ${names[2][style]}`, it: { slot, type, rarity: 'legendary', style, tint, fx: e.element }, cls: who[0], who });
  const all = Object.keys(A.CLASSES);
  if (slot === 'weapon') return Object.keys(A.WEAPON_NAMES).map(t => form(t, A.WEAPON_NAMES[t], all.filter(k => A.CLASSES[k].weapons.includes(t)))).filter(f => f.who.length);
  if (slot === 'ring') return [form('ring', A.RINGS, all)];
  if (slot === 'trinket') return [form('trinket', A.TRINKETS, all)];
  if (slot === 'back') return [form('cloak', A.CLOAKS, all)];
  return ['plate', 'leather', 'cloth'].map(t => form(t, A.ARMOR_NAMES[t][slot], all.filter(k => A.CLASSES[k].armor === t))).filter(f => f.who.length);
}
const whoText = who => (who.length === Object.keys(A.CLASSES).length ? 'Every class' : list(who.map(className)));
function itemTile(it, cls, name, who, color) {   // an icon with its name and who can use it
  const f = el('div', 'bitem');
  f.appendChild(A.iconEl(it, cls, 48, 'bitic'));
  const t = el('div', 'bittx'), n = el('div', 'bitn', name); n.style.color = color || RAR.legendary.color;
  t.appendChild(n); if (who) t.appendChild(el('div', 'bitw', who)); f.appendChild(t);
  return f;
}
function ownLoot(box, e) {   // its own pieces, slot by slot, in every form they drop in
  if (!ART) return;
  const wrap = el('div', 'bown');
  for (const slot of e.own) {
    const row = el('div', 'bownrow'); row.appendChild(el('div', 'bownslot', SLOT_NAME[slot]));
    const forms = el('div', 'bownforms');
    for (const f of ownForms(e, slot)) forms.appendChild(itemTile(f.it, f.cls, f.name, whoText(f.who)));
    row.appendChild(forms); wrap.appendChild(row);
  }
  box.appendChild(wrap);
  para(box, 'Legendary or Mythic, never lower. A Mythic one shines brighter and has more on it. Each hero gets the form their class can use.', 'btext dim');
}
function raidSets(box) {   // the raid sets: only a big raid's last boss drops their pieces
  if (!ART || !A.RAID_SETS) return;
  const all = Object.keys(A.CLASSES);
  for (const [id, S] of Object.entries(A.RAID_SETS)) {
    const who = all.filter(k => A.CLASSES[k].armor === S.armor);
    box.appendChild(el('h3', 'bsub', `${S.name} · ${whoText(who)}`));
    const forms = el('div', 'bownforms');
    for (const slot of A.SET_SLOTS) forms.appendChild(itemTile({ slot, type: S.armor, rarity: 'mythic', style: S.style, tint: S.tint, fx: S.fx, set: id }, who[0], A.setPieceName(id, slot), '', A.SET_COLOR));
    box.appendChild(forms);
    para(box, S.bonus.map((b, i) => `${A.SET_AT[i]} pieces: ${b}`).join(' '), 'btext dim');
  }
}
function heroSets(box) {   // the Legendary sets of four
  const all = Object.keys(A.CLASSES);
  for (const [id, S] of Object.entries(A.LSETS)) {
    const who = all.filter(k => A.CLASSES[k].armor === S.armor);
    box.appendChild(el('h3', 'bsub', `${S.name} · ${whoText(who)}`));
    const forms = el('div', 'bownforms');
    for (const slot of A.LSET_SLOTS) forms.appendChild(itemTile({ slot, type: S.armor, rarity: 'legendary', style: S.style, tint: S.tint, fx: S.fx, lset: id }, who[0], A.lsetPieceName(id, slot), '', A.LSET_COLOR));
    box.appendChild(forms);
    para(box, S.bonus.map((b, i) => `${A.LSET_AT[i]} pieces: ${b}`).join(' '), 'btext dim');
  }
}
function namedTile(N) {   // one storied item: its picture, who can use it, its effect and where it comes from
  const r = N.rarity, who = A.namedClasses(N), E = N.eff && A.effectOf({ eff: N.eff, rarity: r });
  const f = itemTile({ slot: N.slot, type: A.namedType(N), rarity: r, style: N.style, tint: N.tint, fx: N.fx }, who[0], N.name, whoText(who) + (E ? ' · ' + E.E.icon + ' ' + E.E.name : '') + (N.from ? ' · only from ' + A.NAMED_FROM[N.from] : ''), A.RARITY[r].color);
  f.title = '“' + N.text + '”' + (E ? '\n' + E.E.name + ': ' + E.E.text(E.v) : ''); return f;
}
function storied(box, q) {   // the storied items (NAMED), best rarity first; how many were shown
  let n = 0;
  for (const r of A.RARITY_KEYS.slice().reverse()) {
    const list = Object.values(A.NAMED).filter(N => N.rarity === r && (!lootSlot || (lootSlot === N.slot)) && (!q || q.split(/\s+/).every(w => [N.name, r, SLOT_NAME[N.slot], whoText(A.namedClasses(N)), 'storied', N.from ? A.NAMED_FROM[N.from] : ''].join(' ').toLowerCase().includes(w))));
    if (!list.length) continue;
    const h = el('h3', 'bsub', A.RARITY[r].name); h.style.color = A.RARITY[r].color; box.appendChild(h);
    const forms = el('div', 'bownforms');
    for (const N of list) {
      forms.appendChild(namedTile(N)); n++;
    }
    box.appendChild(forms);
  }
  return n;
}
function moonLoot(box, e) {   // a world boss's own treasures (MOON_GEAR: from tells whose they are; none is Morrowmaw)
  if (!ART || !A.MOON_GEAR) return;
  const forms = el('div', 'bownforms'), all = Object.keys(A.CLASSES);
  for (const [id, G] of Object.entries(A.MOON_GEAR)) {
    if (G.pet || (G.from || 'morrowmaw') !== e.id) continue;
    const who = all.filter(k => A.CLASSES[k].stat === G.stat && (G.slot === 'weapon' ? A.CLASSES[k].weapons.includes(G.type) : A.CLASSES[k].armor === G.type));
    forms.appendChild(itemTile({ slot: G.slot, type: G.type, rarity: 'mythic', style: G.style, tint: G.tint, fx: G.fx, moon: id }, who[0] || all[0], G.name, whoText(who), RAR.mythic.color));
  }
  box.appendChild(forms);
}
// The Loot view: every place with loot of its own, and what it drops, to find where a piece comes from
let lootSlot = '';
// The pictures of a row: [{ slot, it, cls, label, tip }]. A boss with pieces of its own shows one form of each slot, the manor
// its storied items and its pet, the two big raids one piece of the raid sets for each slot. The tip names every form.
function lootCells(b) {
  if (b.own) return SLOT_ORDER.filter(s => b.own.includes(s)).map(s => { const F = ownForms(b, s); return { slot: s, it: F[0].it, cls: F[0].cls, tip: F.map(x => `${x.name} (${whoText(x.who)})`).join('\n') }; });
  if (!b.raid || !b.last) return [];
  const all = Object.keys(A.CLASSES);
  if (b.r1 || b.r3) {
    const out = Object.values(A.NAMED || {}).filter(N => N.from === (b.r3 ? 'legends' : 'manor')).sort((p, q) => SLOT_ORDER.indexOf(p.slot) - SLOT_ORDER.indexOf(q.slot)).map(N => {
      const who = A.namedClasses(N); return { slot: N.slot, it: { slot: N.slot, type: A.namedType(N), rarity: N.rarity, style: N.style, tint: N.tint, fx: N.fx }, cls: who[0], tip: `${N.name} (${whoText(who)})` };
    });
    if (b.r3 && A.PET_DATA && A.PET_DATA.champion) out.push({ slot: 'pet', it: A.makePet('champion', 'unique'), cls: all[0], label: 'Pet', tip: `The Tiny Champion (Unique pet, every class): ${pct(R.R3.pet)} chance` });
    if (b.r1 && A.PET_DATA && A.PET_DATA.teapot) { const T = A.makePet('teapot', 'unique'); out.push({ slot: 'pet', it: T, cls: all[0], label: 'Pet', tip: `The Midnight Teapot (Unique pet, every class): ${pct(R.R1.pet)} chance` }); }
    return out;
  }
  const sets = Object.entries(A.RAID_SETS || {});
  return sets.length ? A.SET_SLOTS.map(slot => {
    const [id, S] = sets[0];
    return { slot, it: { slot, type: S.armor, rarity: 'mythic', style: S.style, tint: S.tint, fx: S.fx, set: id }, cls: all.find(k => A.CLASSES[k].armor === S.armor),
      tip: sets.map(([i, X]) => `${A.setPieceName(i, slot)} (${whoText(all.filter(k => A.CLASSES[k].armor === X.armor))})`).join('\n') };
  }) : [];
}
const RAID_NOTE = { harrowfield: 'the starter raid', manor: 'storied items of its own', wyrmhollow: 'raid sets', cathedral: 'raid sets', legends: 'storied items of its own' };
function drawLoot(box, q) {
  if (!ART) { box.appendChild(el('p', 'dim', 'The item pictures could not load. Open a boss to read what it drops.')); return; }
  const chipsRow = el('div', 'bfilt');
  for (const s of [''].concat(SLOT_ORDER, 'mount')) {
    const b = el('button', 'chip' + (lootSlot === s ? ' on' : ''), s === 'mount' ? '🏆 Mount' : s ? SLOT_NAME[s] : 'Every slot'); b.type = 'button';
    b.setAttribute('aria-pressed', lootSlot === s ? 'true' : 'false'); b.style.setProperty('--c', RAR.legendary.color);
    b.addEventListener('click', () => { lootSlot = s; drawList(); });
    chipsRow.appendChild(b);
  }
  box.appendChild(chipsRow);
  const runs = B.dungeons.map(D => ({ name: D.name, sub: `${R.KINDS[D.kind] ? R.KINDS[D.kind].name : D.kind} dungeon · ${place(D.place).name}`, kind: D.kind, boss: B.bosses.find(b => b.id === D.last) }))
    .concat(Object.keys(RAIDS).map(k => ({ name: RAIDS[k].name, sub: `${RAID_NOTE[k]} · ${RAIDS[k].size()}`, kind: 'raid', boss: RAIDS[k].bosses.find(b => b.last) })));
  for (const r of runs) r.cells = r.boss ? lootCells(r.boss) : [];
  const KIND_NAMES = { short: 'Short dungeons', medium: 'Medium dungeons', long: 'Long dungeons', deep: 'Deep dungeons', raid: 'Raids' };
  let shown = 0;
  for (const k of Object.keys(KIND_NAMES)) {
    const rows = runs.filter(r => r.kind === k && r.cells.length && (!lootSlot || (lootSlot === 'mount' ? !!bossMount(r.boss) : r.cells.some(c => c.slot === lootSlot)))
      && (!q || q.split(/\s+/).every(w => [r.name, r.sub, r.boss.name, ...r.cells.map(c => (c.label || SLOT_NAME[c.slot]) + (r.boss.own ? '' : ' ' + c.tip)), bossMount(r.boss) ? bossMount(r.boss).name + ' mount' : ''].join(' ').toLowerCase().includes(w))));
    if (!rows.length) continue;
    const h = el('h2', 'bgrp', KIND_NAMES[k]); h.style.setProperty('--c', k === 'raid' ? '#ff9a6a' : (DIFF[{ short: 'easy', medium: 'medium', long: 'hard', deep: 'mythic' }[k]] || {}).color); box.appendChild(h);
    for (const r of rows) {
      const row = el('button', 'blrow'); row.type = 'button'; row.addEventListener('click', () => open(r.boss.id));
      const head = el('div', 'blhead');
      if (r.boss.img) { const im = el('img', 'blpic'); im.src = 'bestiary/' + r.boss.img; im.alt = ''; im.loading = 'lazy'; head.appendChild(im); }
      const tx = el('div'); tx.appendChild(el('div', 'bname', r.name)); tx.appendChild(el('div', 'btitle', `${r.sub} · ${r.boss.name}`));
      const m = el('div', 'bmeta'); m.appendChild(elChip(r.boss.element)); tx.appendChild(m);
      head.appendChild(tx); row.appendChild(head);
      const items = el('div', 'blitems');
      for (const c of r.cells) {
        const cell = el('div', 'blit' + (lootSlot && lootSlot !== c.slot ? ' off' : ''));
        cell.appendChild(A.iconEl(c.it, c.cls, 46, 'bitic')); cell.appendChild(el('div', 'blslot', c.label || SLOT_NAME[c.slot]));
        cell.title = c.tip;
        items.appendChild(cell);
      }
      mountCell(items, r.boss);
      row.appendChild(items); box.appendChild(row); shown++;
    }
  }
  // the bosses with a mount but no loot of their own (a random Medium boss, the Christmas boss): rows of their own
  const extra = B.bosses.filter(b => bossMount(b) && !runs.some(r => r.boss === b && r.cells.length) && (!lootSlot || lootSlot === 'mount')
    && (!q || q.split(/\s+/).every(w => [b.name, b.title || '', bossMount(b).name, 'mount'].join(' ').toLowerCase().includes(w))));
  if (extra.length) {
    const h = el('h2', 'bgrp', 'Boss mounts'); h.style.setProperty('--c', '#ff9a6a'); box.appendChild(h);
    for (const b of extra) {
      const row = el('button', 'blrow'); row.type = 'button'; row.addEventListener('click', () => open(b.id));
      const head = el('div', 'blhead');
      if (b.img) { const im = el('img', 'blpic'); im.src = 'bestiary/' + b.img; im.alt = ''; im.loading = 'lazy'; head.appendChild(im); }
      const G = GROUPS.find(g => g.id === b.group), tx = el('div'); tx.appendChild(el('div', 'bname', b.name)); tx.appendChild(el('div', 'btitle', `${G ? G.name.replace(/ bosses$/, '') + ' boss' : 'Boss'} · random loot of its difficulty, and a mount`));
      const m = el('div', 'bmeta'); m.appendChild(elChip(b.element)); tx.appendChild(m);
      head.appendChild(tx); row.appendChild(head);
      const items = el('div', 'blitems'); mountCell(items, b); row.appendChild(items); box.appendChild(row); shown++;
    }
  }
  if (!q && (!lootSlot || A.LSET_SLOTS.includes(lootSlot))) {
    const h = el('h2', 'bgrp', 'Hero sets'); h.style.setProperty('--c', A.LSET_COLOR); box.appendChild(h); shown++;
    para(box, 'Three Legendary sets of four pieces. Hard and Mythic bosses drop one now and then, and the last boss of a medium, long or deep dungeon run half of the time.', 'btext dim');
    heroSets(box);
  }
  if (lootSlot !== 'mount') {
    const h = el('h2', 'bgrp', 'Storied items'), hold = el('div'); h.style.setProperty('--c', A.NAMED_COLOR);
    const n = storied(hold, q); if (n) { box.appendChild(h); para(box, 'Found anywhere, now and then, in place of an ordinary item. Every class can use three of each rarity, two more Legendaries that only Vintermoor Manor drops, and three more Mythics that only the Hall of Legends drops.', 'btext dim'); box.appendChild(hold); shown += n; }
  }
  if (!q && !lootSlot) {
    const h = el('h2', 'bgrp', 'Corrupted items'), r = v => (v[0] === v[4] ? v[0] : `${v[0]} to ${v[4]}`); h.style.setProperty('--c', A.CORRUPT_COLOR); box.appendChild(h);
    para(box, `Only the altar makes them. Three items burnt on it give one back: ${A.ALTAR_UP}% of the time a rarity higher, and ${A.ALTAR_CORRUPT}% of the time corrupted, with a higher item level and one of these at random. With luck it is both. The numbers grow with the rarity, Uncommon to Mythic.`, 'btext dim');
    for (const C of Object.values(A.CORRUPT)) para(box, `${C.icon} ${C.name}: ${C.text(r(C.v))}`, 'btext');
  }
  if (!shown) box.appendChild(el('p', 'dim', 'Nothing by that name. Try a dungeon, a boss or a slot.'));
  const more = el('p', 'btext dim'); more.append('🏆 marks a boss mount: it drops 1% of the times that boss falls, and everyone in the fight who does not have it yet can !roll for it. Every other boss drops random loot of its difficulty. The Hungering Moon drops treasures of its own: open ');
  for (const id of ['morrowmaw']) {
    const E = ENTRIES.find(x => x.id === id); if (!E) continue;
    const a = el('a', '', E.name); a.href = '#' + E.id; a.addEventListener('click', ev => { ev.preventDefault(); open(E.id); }); more.append(a);
  }
  more.append('.'); box.appendChild(more);
}
// Season 1: six bosses may drop a mount of their own, 1% of the times they fall (MOUNTS with drop in heroart.js)
const bossMount = b => Object.values(A.MOUNTS || {}).find(M => M.drop === b.id);
function mountCell(items, b) {
  const M = bossMount(b); if (!M || !A.mountIconEl) return;
  const cell = el('div', 'blit blmount' + (lootSlot && lootSlot !== 'mount' ? ' off' : ''));
  cell.appendChild(A.mountIconEl(M.id, 46, 'bitic')); cell.appendChild(el('div', 'blslot', '🏆 Mount'));
  const SB = A.STABLE_BUFF && A.STABLE_BUFF[M.id];
  cell.title = `${M.name} (mount): 1% of the times ${b.name} falls. Everyone in the fight who does not have it yet can !roll for it. Never sold.` + (SB ? ` In a stall: ${SB.text}.` : '');
  items.appendChild(cell);
}
// Season 1: the world bosses, Morrowmaw the Hungering Moon and Vasthrak the Sky Leviathan (game.js: WB, WB_LOOT, LEVI_DEF, MOON_GEAR in heroart.js)
function worldBoss(box, e) {
  if (e.id === 'vasthrak') return leviBoss(box, e);
  section(box, 'Where to meet it');
  para(box, `A world boss for the whole channel: a channel point reward that can be called once every ${e.minutes} minutes. Everyone on screen fights it at once. It takes turns with the other world bosses: when one is slain, the next is one that has not fallen yet this round.`);
  para(box, `It grows hungrier every ${e.step} seconds until the raid falls, so every try ends in a wipe. But what the raid deals stays off its health: a new moon takes about ${e.tries} tries of the channel's strongest heroes, chipped down try after try. It cracks and turns from silver to violet to red as it goes. Type !moon in chat to see how much is left.`);
  para(box, `When it is slain, a new whole moon rises ${e.newHours} hours later.`, 'btext dim');
  section(box, 'Moves');
  for (const S of e.stages) {
    box.appendChild(el('h3', 'bsub', S.name));
    const ml = el('ul', 'bmoves');
    for (const m of S.moves) { const li = el('li'); li.appendChild(el('b', '', m.name)); if (m.hint) li.append(' · ' + m.hint); ml.appendChild(li); }
    box.appendChild(ml);
  }
  const hv = el('ul', 'bmoves'), li = el('li', 'heavy'); li.appendChild(el('b', '', 'Heavy blows')); li.append(` · ${e.aoe} hits every hero and ${e.smash} hits the one hero it lands on`); hv.appendChild(li); box.appendChild(hv);
  section(box, 'Loot');
  para(box, `When it falls, everyone who ever fought it gets an item and ${e.gold[0] === e.gold[1] ? e.gold[0] : e.gold[0] + "–" + e.gold[1]} gold, also when they are not on screen then. Damage does not count: every try a viewer joined adds to their share, and a little more for the world boss commands they used (!crank, !pull, !climb, !jump off its back, !left and !right). The item is rolled at random, with better odds the bigger the share:`);
  for (const [k, odds] of e.loot) lootBar(box, odds, k ? `At least ${Math.round(k * 100)}% of the biggest share` : 'Everyone who fought');
  para(box, 'The biggest share (a tie: one of them at random) gets a Mythic item for sure.');
  const pieces = e.gear.filter(G => !G.pet), pet = e.gear.find(G => G.pet);
  const p = para(box, `The try that slays it also drops ${e.drops} of its own treasures, rolled for by the heroes of that try: Mythic pieces with an effect of the moon (`);
  p.append(el('i', '', list(pieces.map(G => G.name))), ')');
  if (pet) p.append(' and ', el('i', '', pet.name), ', the only Unique pet');
  p.append('. Only ones a hero of that try can use come up.');
  moonLoot(box, e);
  names(box, e);
}
function stageList(box, stages) {
  for (const S of stages) {
    box.appendChild(el('h3', 'bsub', S.name));
    const ml = el('ul', 'bmoves');
    for (const m of S.moves) { const li = el('li'); li.appendChild(el('b', '', m.name)); if (m.hint) li.append(' · ' + m.hint); ml.appendChild(li); }
    box.appendChild(ml);
  }
}
function leviBoss(box, e) {   // Vasthrak: brought down with harpoons, fought on the ground and on its back
  section(box, 'Where to meet it');
  para(box, `A world boss for the whole channel: a channel point reward that can be called once every ${e.minutes} minutes. Everyone on screen fights it at once. It takes turns with the other world bosses: when one is slain, the next is one that has not fallen yet this round.`);
  para(box, `A stone whale with a city on its back. The Storm grows every ${e.step} seconds until the raid falls, so every try ends in a wipe, but what the raid deals stays off its health: it takes about ${e.tries} tries of the channel's strongest heroes. Its towers fall and the temple dome breaks as it goes. Type !levi in chat to see how much is left.`);
  para(box, `When it is slain, the next world boss comes ${e.newHours} hours later.`, 'btext dim');
  section(box, 'Bring it down');
  const how = el('ol', 'bmoves');
  for (const [b, t] of [
    ['!crank', 'In the sky it is hard to hit: melee heroes barely reach it. Type !crank to load the three harpoon ballistas. A hero who cranks stops fighting for a few seconds, and the more crank, the faster they load. A loaded ballista fires a chain into it'],
    ['!pull', 'Two chains in it, and the tug-of-war starts: type !pull, everyone, before the time runs out. Win and it crashes to the ground. Lose and the chains snap'],
    ['Grounded', 'On the ground it takes much more damage, and everyone can reach it'],
    ['!climb', 'While it lies there, climb onto its back to strike the Storm Heart in the temple, for far more damage'],
    ['!jump', 'When it takes off, climbers type !jump to get down in time. Those still on its back are thrown off from high up'],
  ]) { const li = el('li'); li.appendChild(el('b', '', b)); li.append(' · ' + t); how.appendChild(li); }
  box.appendChild(how);
  section(box, 'Moves in the sky');
  stageList(box, e.stages);
  section(box, 'Moves on the ground');
  stageList(box, e.downStages || []);
  const hv = el('ul', 'bmoves'), li = el('li', 'heavy'); li.appendChild(el('b', '', 'Heavy blows')); li.append(` · ${e.aoe} hits every hero and ${e.smash} hits the one hero it lands on`); hv.appendChild(li); box.appendChild(hv);
  section(box, 'Loot');
  para(box, `When it falls, everyone who ever fought it gets an item and ${e.gold[0] === e.gold[1] ? e.gold[0] : e.gold[0] + "–" + e.gold[1]} gold, also when they are not on screen then. Damage does not count: every try a viewer joined adds to their share, and a little more for the world boss commands they used (!crank, !pull, !climb, !jump off its back, !left and !right). The item is rolled at random, with better odds the bigger the share:`);
  for (const [k, odds] of e.loot) lootBar(box, odds, k ? `At least ${Math.round(k * 100)}% of the biggest share` : 'Everyone who fought');
  para(box, `The biggest share (a tie: one of them at random) gets a Mythic item for sure. Everyone with at least ${Math.round(e.setMin * 100)}% of the biggest share has a ${e.setK}% chance of a raid set piece instead.`);
  const pieces = e.gear.filter(G => !G.pet), pet = e.gear.find(G => G.pet);
  const p = para(box, `The try that slays it also drops ${e.drops} of its own treasures, rolled for by the heroes of that try: Mythic pieces with an effect of the storm (`);
  p.append(el('i', '', list(pieces.map(G => G.name))), ')');
  if (pet) p.append(' and ', el('i', '', pet.name), ', a Unique pet');
  p.append(`. Only ones a hero of that try can use come up. ${e.setDrop}% of the time a raid set piece comes up with them.`);
  moonLoot(box, e);
  names(box, e);
}
const STILL = matchMedia('(prefers-reduced-motion: reduce)');   // no moving pictures for people who turned motion off
// see-through webm clips: Safari and every iPhone/iPad browser show them on black, so those keep the still pictures
const CLIPS = !!document.createElement('video').canPlayType('video/webm; codecs="vp9"') && !/iPhone|iPad|iPod/.test(navigator.userAgent) && !/^((?!chrome|chromium|crios|android|edg|fxios|firefox).)*safari/i.test(navigator.userAgent);
function open(id, push = true) {
  const e = ENTRIES.find(x => x.id === id); if (!e) return;
  const box = $('bbody'); box.textContent = ''; $('btitle').textContent = e.name;
  const top = el('div', 'btop');
  if (e.img) {
    const im = el('img', 'bbig'); im.src = 'bestiary/' + e.img; im.alt = ''; top.appendChild(im);
    if (e.anim && CLIPS && !STILL.matches) {   // the moving one takes the still picture's place once it plays
      const v = el('video', 'bbig'); v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.preload = 'auto'; v.setAttribute('aria-hidden', 'true');
      v.addEventListener('playing', () => { if (im.isConnected) im.replaceWith(v); }, { once: true });
      v.src = 'bestiary/' + e.anim; v.play().catch(() => {});
    }
  }
  const info = el('div', 'binfo');
  info.appendChild(el('div', 'bsubt', e.title));
  const meta = el('div', 'bmeta'); const t = el('span', 'btag', TAG[e.tag]); t.style.setProperty('--c', tagColor(e)); meta.appendChild(t);
  if (e.element) meta.appendChild(elChip(e.element));
  info.appendChild(meta);
  if (e.kind === 'boss' || e.kind === 'world') {
    if (e.phases) { const P = ['Magma', 'Ice', 'Storm']; e.phases.forEach((ph, i) => { chips(info, `${P[i]}: weak to`, ph[0]); chips(info, 'resists', ph[1]); }); }
    else { chips(info, 'Weak to', e.weak); chips(info, 'Resists', e.resist); }
  }
  top.appendChild(info); box.appendChild(top);
  if (e.kind === 'boss') {
    section(box, 'Where to meet it'); whereBoss(box, e);
    growBoss(box, e);
    section(box, 'Moves');
    const ml = el('ul', 'bmoves');
    for (const m of e.moves || []) { const li = el('li'); li.appendChild(el('b', '', m.name)); if (m.hint) li.append(' · ' + m.hint); ml.appendChild(li); }
    const tip = (B.tips || {})[e.id];
    if (tip) { const li = el('li', 'tip'); li.appendChild(el('b', '', 'Type in chat: ' + tip.cmd)); li.append(' · ' + tip.say + '. ' + tip.d); ml.appendChild(li); }
    if (e.group === 'raid' && !(e.moves || []).length) ml.appendChild(el('li', '', 'No special moves at all: only his swings and heavy blows, which hit harder than any Mythic boss.'));
    const heavy = [e.aoe && `${e.aoe} hits every hero`, e.smash && `${e.smash} hits the one hero it lands on`].filter(Boolean);
    if (heavy.length) { const li = el('li', 'heavy'); li.appendChild(el('b', '', 'Heavy blows')); li.append(' · ' + list(heavy)); ml.appendChild(li); }
    box.appendChild(ml);
    if (e.group === 'mythic') para(box, 'A Mythic boss fights in phases and changes its moves with each one.', 'btext dim');
    section(box, 'Loot'); lootBoss(box, e); names(box, e);
  } else if (e.kind === 'world') worldBoss(box, e);
  else if (e.kind === 'gang') {
    section(box, 'Where to meet it');
    para(box, `An ambush: when heroes hang about on stream, sooner or later ${e.many} jump them. ${e.name} leads the gang.`);
    if (e.boss) para(box, ['Its leader shouts ', el('i', '', '“' + e.boss + '”'), ' when it comes.']);
    section(box, 'Moves');
    para(box, `The gang swarms the heroes and throws things from the back. ${e.name}'s big move is ${e.slam}: heroes get out from under it.`);
    section(box, 'Loot'); lootBar(box, DIFF.ambush.loot);
    para(box, `One item when the gang is beaten, with a ${pct(R.AMB.pet)} chance that it is a pet instead.`); names(box, e);
  } else if (e.kind === 'trash') {
    const k = trashRaid(e), Rd = RAIDS[k];
    section(box, 'Where to meet it');
    para(box, `The rooms between the bosses of ${Rd.name}. ${e.name} leads the ${e.many}.`);
    section(box, 'Moves'); para(box, `They swarm the raid like an ambush. ${e.name}'s big move is ${e.slam}.`);
    section(box, 'Loot');
    para(box, `Every raider gets some gold. One time in ${Math.round(100 / R.trash[k])}, one of them drops an item made like a Hard boss's loot:`);
    lootBar(box, DIFF.hard.loot); names(box, e);
  } else {
    section(box, 'Where to meet it');
    para(box, 'The Trial of Strength: a channel point reward. Ulgrath climbs over the ledge and the whole raid fights him at once. He cannot be killed: he grows one level of Might every ' + e.step + ' seconds, until the raid falls. How long the raid holds is its result, and the best tries go on the record list.');
    section(box, 'Moves');
    para(box, `${e.aoe} hits every hero, ${e.smash} the one it lands on. Fists slam down, rocks fall, the Eye of the Deep sweeps a beam over the ground and his hand grabs heroes. Every few levels of Might he gets new moves.`);
    section(box, 'Loot');
    para(box, 'One random hero who fought wins an item, better the longer the raid held:');
    for (const [m, odds] of e.loot) lootBar(box, odds, `From Might ${m}`);
    names(box, e);
  }
  const dlg = $('bsheet'); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; $('bbody').scrollTop = 0;
  if (push && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
}
function close() { const dlg = $('bsheet'); if (dlg.open) dlg.close(); }
$('bclose').addEventListener('click', () => { close(); if (location.hash) history.pushState(null, '', location.pathname + location.search); });
$('bsheet').addEventListener('click', ev => { if (ev.target === $('bsheet')) $('bclose').click(); });   // a click on the dark around it
$('bsheet').addEventListener('cancel', () => { if (location.hash) history.pushState(null, '', location.pathname + location.search); });
window.addEventListener('popstate', () => { const id = location.hash.slice(1); if (id) open(id, false); else close(); });
$('bsearch').addEventListener('input', drawList);

drawFilters(); drawList();
if (location.hash.length > 1) open(location.hash.slice(1), false);
loadGrow();
})();
