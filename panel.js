// Hero page: character sheets for every Chat Raid hero, plus the hero designer.
(() => {
'use strict';
const A = window.ChatRaidArt;
const CFG = Object.assign({ raid0Ilvl: 150, raid0Min: 4, raid0Max: 12, raid1Ilvl: 300, raid1Min: 4, raid1Max: 14, raidIlvl: 400, raidMin: 4, raidHeroes: 10, raid2Ilvl: 450, raid2Min: 4, raid2Max: 15, raid3Ilvl: 1000, raid3Min: 10, raid3Max: 15, title: 'Chat Raid', repo: '', branch: 'chat-raid-data', file: 'characters-season1.json', dataUrl: '', channel: '', twitchClientId: '', season: 'Season 1', theme: 'tavern', font: 'classic', themePicker: true, layout: null }, window.CHAT_RAID_PANEL || {});
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const fmt = n => Math.round(n).toLocaleString('en-US');
const cap = s => s[0].toUpperCase() + s.slice(1);
const ME_KEY = 'chatRaidPanel.me';
// Themes: the colours are in panel.css, one block per theme. The picker under the header switches between them and
// remembers the choice in this browser. CFG.theme is what a visitor starts with, ?theme=name shows one without
// saving it, and CFG.themePicker: false hides the picker.
const THEME_KEY = 'chatRaidPanel.theme', FONT_KEY = 'chatRaidPanel.font';
// Fonts are a second choice beside the colours, set up the same way: CFG.font, ?font=name, and their own row of buttons.
const FONTS = [
  { id: 'classic', name: 'Classic', f: 'Georgia, "Palatino Linotype", serif' },
  { id: 'modern', name: 'Modern', f: '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", sans-serif' },
  { id: 'storybook', name: 'Storybook', f: '"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif' },
  { id: 'friendly', name: 'Friendly', f: '"Trebuchet MS", "Lucida Grande", Verdana, sans-serif' },
  { id: 'bold', name: 'Bold', f: '"Arial Black", "Segoe UI Black", "Helvetica Neue", Impact, sans-serif' },
  { id: 'terminal', name: 'Terminal', f: 'Consolas, "Cascadia Mono", Menlo, "Courier New", monospace' }];
function setFont(id, keep) {
  const F = FONTS.find(f => f.id === id) || FONTS[0];
  document.documentElement.dataset.font = F.id;
  if (keep) { try { localStorage.setItem(FONT_KEY, F.id); } catch (e) { /* no storage */ } }
  const box = $('fonts'); if (!box) return;
  for (const b of box.querySelectorAll('button')) { const on = b.dataset.id === F.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  $('fontname').textContent = F.name;
}
const THEMES = [
  { id: 'tavern', name: 'Tavern', a: '#2b2118', b: '#f0cf7a' },
  { id: 'midnight', name: 'Midnight', a: '#172038', b: '#a9cbff' },
  { id: 'forest', name: 'Forest', a: '#1b2a1c', b: '#cfe88f' },
  { id: 'crimson', name: 'Crimson', a: '#2e1513', b: '#ffb877' },
  { id: 'arcane', name: 'Arcane', a: '#251a38', b: '#dcbcff' },
  { id: 'slate', name: 'Slate', a: '#1c2024', b: '#5fd9cb' }];
function setTheme(id, keep) {
  const T = THEMES.find(t => t.id === id) || THEMES[0];
  document.documentElement.dataset.theme = T.id;
  if (keep) { try { localStorage.setItem(THEME_KEY, T.id); } catch (e) { /* no storage */ } }
  const box = $('themes'); if (!box) return;
  for (const b of box.querySelectorAll('button')) { const on = b.dataset.id === T.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  $('themename').textContent = T.name;
}
{
  let saved = ''; try { saved = localStorage.getItem(THEME_KEY) || ''; } catch (e) { /* no storage */ }
  const box = $('themes');
  for (const T of THEMES) {
    const b = el('button'); b.type = 'button'; b.dataset.id = T.id; b.title = T.name + ' theme'; b.setAttribute('aria-label', T.name + ' theme');
    b.style.background = `linear-gradient(135deg, ${T.a} 50%, ${T.b} 50%)`;
    b.addEventListener('click', () => setTheme(T.id, true));
    box.insertBefore(b, $('themename'));
  }
  box.classList.toggle('hidden', CFG.themePicker === false);
  setTheme(new URLSearchParams(location.search).get('theme') || saved || CFG.theme);
  let font = ''; try { font = localStorage.getItem(FONT_KEY) || ''; } catch (e) { /* no storage */ }
  const fbox = $('fonts');
  for (const F of FONTS) {
    const b = el('button', '', 'Aa'); b.type = 'button'; b.dataset.id = F.id; b.title = F.name + ' font'; b.setAttribute('aria-label', F.name + ' font');
    b.style.fontFamily = F.f;
    b.addEventListener('click', () => setFont(F.id, true));
    fbox.insertBefore(b, $('fontname'));
  }
  fbox.classList.toggle('hidden', CFG.themePicker === false);
  setFont(new URLSearchParams(location.search).get('font') || font || CFG.font);
}
// Arranging the boxes beside the hero sheet: every viewer can lay them out their own way, kept in this browser only,
// like the theme. Two ways to do it: Columns (the boxes stay in the two side columns; move them between the sides,
// change their order) and Free (drag each box anywhere on the page). Hide works in both. Free needs a wide screen:
// on a phone or in the Twitch panel the page falls back to the columns and keeps the free places for later.
// Each box is wrapped in a holder that carries its title bar, so the bar stays when the box is redrawn with new data.
// The middle column is three boxes too, never hidden or folded. The hero list and the hero sheet stay in the middle in
// Columns; Search and settings ('move') can go up and down the middle or into a side column there (on a wide screen:
// on a phone or in the Twitch panel the sides sit under the page, so it stays on top). In Free all three move like the
// others. Every other box folds down to its title: tap the title or the − button (kept per browser).
const LAYOUT_KEY = 'chatRaidPanel.layout';
const BOXES = [['topbar', 'Search and settings', 'move'], ['heroes', 'Heroes', true], ['mainbox', 'Hero sheet', true],
  ['skillbox', 'Skills'], ['top', 'Top players'], ['trialrec', 'Strength trial records'], ['drops', 'Latest drops'], ['places', 'Last places'], ['battlelog', 'Battle log'],
  ['quests', 'Daily quests'], ['stmade', 'Heroes created'], ['stnow', 'This session']];
const arrange = (() => {
  const cols = { L: $('tops'), R: $('side'), M: document.querySelector('.wrap') }, holders = {}, home = {}, page = document.querySelector('.page');
  const layer = el('div', 'freelayer'); page.appendChild(layer);
  const wide = matchMedia('(min-width: 1080px)');
  const narrowOnly = /(^|\.)ext-twitch\.tv$/.test(location.hostname) || new URLSearchParams(location.search).has('ext');
  const SNAP = 10, FREE_W = 296, MID_W = 420, MIN_W = 220, MAX_W = 760, MIN_H = 90;
  const defW = id => (home[id] === 'M' ? MID_W : FREE_W);
  // autoMid: middle boxes placed by the page, not by hand. They stay one under the other as they grow and shrink
  // (the Heroes box is empty until a hero is open), until the viewer drags or sizes one.
  const autoMid = new Set();
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => settle()) : null;
  function settle() {
    if (!autoMid.size || !freeOn() || !state || !state.pos) return;
    const ids = BOXES.map(B => B[0]).filter(id => autoMid.has(id) && state.pos[id]); if (!ids.length) return;
    let y = state.pos[ids[0]].y, moved = false;
    for (const id of ids) {
      const p = state.pos[id], hh = holders[id].offsetHeight;
      if (p.y !== y) { p.y = y; holders[id].style.top = y + 'px'; moved = true; }
      y += hh ? hh + 8 : 0;
    }
    if (moved) { save(); fitFree(); }
  }
  const nameOf = id => BOXES.find(b => b[0] === id)[1];
  const sideOK = () => wide.matches && !narrowOnly;   // side columns stand beside the page (not under it)
  for (const [id, name, kind] of BOXES) {
    const card = $(id); if (!card) continue;
    const fixed = kind === true, keep = !!kind;   // fixed: stays in the middle in Columns; keep: never hidden or folded
    const h = el('div', 'box' + (fixed ? ' fixed' : '') + (keep ? ' keep' : '')); h.dataset.box = id; h.fixed = fixed; h.keep = keep;
    const bar = el('div', 'boxbar');
    const grip = el('span', 'boxgrip', '⠿'); grip.setAttribute('aria-hidden', 'true');
    bar.append(grip, el('b', '', name));
    const btn = (text, label, fn, cls) => { const b = el('button', cls || '', text); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label + ': ' + name); b.addEventListener('click', fn); bar.appendChild(b); return b; };
    if (!fixed) {
      btn('▲', 'Move up', () => step(h, -1), 'mv');
      btn('▼', 'Move down', () => step(h, 1), 'mv');
      if (keep) btn('⇄', 'Move to the middle, the left or the right', () => swap(h), 'mv');
      else btn('⇄', 'Move to the other side', () => { const to = h.parentNode === cols.L ? cols.R : cols.L; to.appendChild(h); save(); }, 'mv');
      if (!keep) h.eye = btn('', '', () => { h.classList.toggle('off'); eye(h); save(); });
    }
    card.before(h); h.append(bar, card);
    if (!keep) {   // fold: the − button, or a tap on the box's own title
      h.mini = el('button', 'boxmin'); h.mini.type = 'button'; h.appendChild(h.mini);
      h.mini.addEventListener('click', () => setMin(h, !h.classList.contains('min')));
      h.addEventListener('click', e => {
        if (document.body.classList.contains('arranging')) return;
        const hd = card.querySelector('h2'); if (!hd || !hd.contains(e.target) || e.target.closest('button, a, input, select')) return;
        setMin(h, !h.classList.contains('min'));
      });
    }
    const grow = el('div', 'boxsize'); grow.title = 'Drag to change the size. Double-click: back to the usual size'; grow.setAttribute('aria-hidden', 'true');
    grow.addEventListener('pointerdown', e => resize(h, e));
    grow.addEventListener('dblclick', () => { const p = state && state.pos && state.pos[id]; if (p) { delete p.w; delete p.h; save(); } if (freeOn()) placeFree(); });
    h.appendChild(grow);
    home[id] = card.closest('aside') === cols.R ? 'R' : card.closest('aside') ? 'L' : 'M';
    holders[id] = h; eye(h); miniLabel(h);
    bar.addEventListener('pointerdown', e => { if (!e.target.closest('button')) drag(h, e); });
  }
  function miniLabel(h) {
    if (!h.mini) return;
    const min = h.classList.contains('min'), name = nameOf(h.dataset.box);
    h.mini.textContent = min ? '+' : '−'; h.mini.title = min ? 'Open this box' : 'Fold this box down to its title';
    h.mini.setAttribute('aria-label', (min ? 'Open: ' : 'Fold: ') + name); h.mini.setAttribute('aria-expanded', min ? 'false' : 'true');
  }
  function setMin(h, on) { h.classList.toggle('min', on); miniLabel(h); save(); }
  function eye(h) {
    if (!h.eye) return;
    const off = h.classList.contains('off');
    h.eye.textContent = off ? 'Show' : 'Hide'; h.eye.title = off ? 'Show this box' : 'Hide this box';
    h.eye.setAttribute('aria-label', h.eye.title + ': ' + nameOf(h.dataset.box)); h.eye.setAttribute('aria-pressed', off ? 'true' : 'false');
  }
  let state = read();
  if (state && Array.isArray(state.auto)) for (const id of state.auto) autoMid.add(id);
  // A visitor who has not arranged the boxes gets the streamer's layout (config.js: layout), where all of it fits across
  // the screen; elsewhere the boxes start in their columns as before. It is not stored (def) until the visitor changes
  // something, so until then it follows the streamer's later changes. Returns true when it was put in or taken out.
  function useDefault() {
    if (state && !state.def) return false;
    const D = CFG.layout, ids = D && D.pos ? Object.keys(D.pos).filter(id => holders[id]) : [];
    const need = 2 * Math.max(0, ...ids.map(id => Math.max(-D.pos[id].x, D.pos[id].x + (D.pos[id].w || defW(id)))));
    const want = ids.length > 0 && wide.matches && !narrowOnly && page.clientWidth >= need;
    if (want === !!state) return false;
    state = want ? Object.assign(blank(), JSON.parse(JSON.stringify(D)), { def: 1 }) : null;
    return true;
  }
  function read() {
    try { const L = JSON.parse(localStorage.getItem(LAYOUT_KEY) || 'null'); if (L && L.v === 1) { const ids = BOXES.map(B => B[0]), keep = a => (Array.isArray(a) ? a.filter(id => ids.includes(id)) : a); for (const k of ['L', 'R', 'M', 'F', 'off', 'min', 'auto']) if (L[k]) L[k] = keep(L[k]); if (L.pos) for (const id of Object.keys(L.pos)) if (!ids.includes(id)) delete L.pos[id]; return L; } } catch (e) { /* no storage */ }
    return null;
  }
  const blank = () => ({ v: 1, mode: 'cols', L: [], R: [], M: [], off: [], pos: {}, F: [], topLeft: 1 });
  const sideAt = id => (home[id] === 'M' && holders[id] && !holders[id].fixed);   // a middle box that may stand in a side column
  // ⇄ on Search and settings: middle → left → right → middle (only the middle where the sides sit under the page)
  function swap(h) {
    const at = h.parentNode, to = !sideOK() ? cols.M : at === cols.M ? cols.L : at === cols.L ? cols.R : cols.M;
    if (to === at) return;
    to.prepend(h); save(); h.scrollIntoView({ block: 'nearest' });
  }
  const freeOn = () => !!state && state.mode === 'free' && wide.matches && !narrowOnly;
  function save() {
    if (!state) state = blank();
    delete state.def;   // the visitor's own layout from now on
    if (!freeOn()) {
      const was = { L: state.L || [], R: state.R || [] };
      for (const k of ['L', 'R']) {
        state[k] = [...cols[k].children].filter(h => h.dataset.box).map(h => h.dataset.box);
        // where the sides sit under the page a middle box is kept in the middle, but its side place is remembered
        if (!sideOK()) was[k].forEach((id, i) => { if (sideAt(id) && !state[k].includes(id)) state[k].splice(Math.min(i, state[k].length), 0, id); });
      }
      state.M = [...cols.M.children].filter(h => h.dataset.box).map(h => h.dataset.box);
    } else state.F = [...layer.children].map(h => h.dataset.box);
    state.off = Object.keys(holders).filter(id => holders[id].classList.contains('off'));
    state.min = Object.keys(holders).filter(id => holders[id].classList.contains('min'));
    state.auto = [...autoMid]; state.topLeft = 1;
    try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(state)); } catch (e) { /* no storage */ }
    $('layreset').classList.remove('hidden');
  }
  // up and down skip boxes that have nothing to show yet, so a press always moves past something you can see
  function step(h, dir) {
    const f = document.activeElement;
    const list = [...h.parentNode.children].filter(x => x === h || x.offsetParent !== null);
    const i = list.indexOf(h), j = i + dir;
    if (j < 0 || j >= list.length) {
      if (h.parentNode === cols.M) { if (!sideOK()) return; if (dir < 0) cols.L.appendChild(h); else cols.R.prepend(h); }
      else { const to = h.parentNode === cols.L ? cols.R : cols.L; if (dir < 0) to.appendChild(h); else to.prepend(h); }
    }
    else if (dir < 0) list[j].before(h); else list[j].after(h);
    save(); if (f && h.contains(f)) f.focus({ preventScroll: true }); h.scrollIntoView({ block: 'nearest' });
  }
  // the columns: a saved order first; boxes it does not know (added to the page later) go to the end of their usual side
  function placeCols() {
    // Search and settings starts at the top of the left column on a wide screen, so the hero sheet stands at the top
    // of the middle. A layout saved before that (no topLeft) gets it moved there once; after that it stays where put.
    const topLeft = sideOK() && holders.topbar && !(state && state.topLeft);
    if (topLeft && state && Array.isArray(state.L)) { state.M = (state.M || []).filter(id => id !== 'topbar'); state.L = ['topbar'].concat(state.L.filter(id => id !== 'topbar')); state.R = (state.R || []).filter(id => id !== 'topbar'); state.topLeft = 1; try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(state)); } catch (e) { /* no storage */ } }
    if (topLeft && !state) { cols.L.prepend(holders.topbar); }
    const ok = state && Array.isArray(state.L) && Array.isArray(state.R), placed = new Set(topLeft && !state ? ['topbar'] : []);
    for (const k of ['L', 'R']) for (const id of ok ? state[k] : []) if (holders[id] && (home[id] !== 'M' || (sideAt(id) && sideOK())) && !placed.has(id)) { cols[k].appendChild(holders[id]); placed.add(id); }
    // the middle: its saved order; a middle box not in it (one kept in a side column on a wider screen) goes back to its usual place
    const ids = BOXES.map(B => B[0]), mid = (state && Array.isArray(state.M) ? state.M : []).filter(id => holders[id] && home[id] === 'M' && !placed.has(id));
    for (const id of ids) if (holders[id] && home[id] === 'M' && !placed.has(id) && !mid.includes(id)) { const i = mid.findIndex(m => ids.indexOf(m) > ids.indexOf(id)); mid.splice(i < 0 ? mid.length : i, 0, id); }
    for (const id of mid) { cols.M.appendChild(holders[id]); placed.add(id); }
    for (const [id] of BOXES) if (holders[id] && !placed.has(id)) { cols[home[id]].appendChild(holders[id]); placed.add(id); }
    for (const id in holders) { holders[id].removeAttribute('style'); holders[id].classList.remove('sized'); }
    if (holders.topbar && holders.topbar.parentNode === cols.L) cols.L.classList.remove('hidden');   // the left column shows at once when the search is in it
  }
  // free places are kept from the middle of the page (where the hero sheet is), so they hold on a wider or narrower
  // screen; a box that would end up off the side is pulled back in
  function placeFree() {
    const W = page.clientWidth, order = (state.F || []).filter(id => holders[id]);
    for (const [id] of BOXES) if (holders[id] && !order.includes(id)) order.push(id);
    state.pos = state.pos || {};
    // the middle boxes with no place yet start where they stand in the middle column, one under the other (the
    // Heroes box keeps room for itself while no hero is open), so a layout made before they could move stays as it was
    const mid = BOXES.map(B => B[0]).filter(id => holders[id] && home[id] === 'M' && !state.pos[id]);
    if (mid.length) {
      const pr = page.getBoundingClientRect(), wr = cols.M.getBoundingClientRect(), first = holders[mid[0]].getBoundingClientRect();
      const x = Math.round(wr.left - pr.left + (wr.width - MID_W) / 2 - W / 2);
      let y = first.height ? Math.max(0, Math.round(first.top - pr.top)) : 10;
      for (const id of mid) { state.pos[id] = { x, y }; y += holders[id].offsetHeight + 8; autoMid.add(id); }
    }
    for (const id of autoMid) if (ro) ro.observe(holders[id]);
    const put = (id, p) => {
      const h = holders[id], w = Math.min(W, p.w || defW(id));   // a size set by hand, or the usual width with the height the box needs
      layer.appendChild(h);
      h.style.left = Math.max(0, Math.min(W - w, Math.round(W / 2 + p.x))) + 'px';
      h.style.top = Math.max(0, Math.round(p.y)) + 'px';
      h.style.width = w + 'px'; h.style.height = p.h ? p.h + 'px' : ''; h.classList.toggle('sized', !!p.h);
    };
    const known = order.filter(id => state.pos[id]);
    for (const id of known) put(id, state.pos[id]);
    // a box with no place yet (one added to the page later): under the lowest box of the leftmost column
    for (const id of order) {
      if (state.pos[id]) continue;
      const x = known.length ? Math.min(...known.map(k => state.pos[k].x)) : 230;
      const y = Math.max(0, ...Object.keys(state.pos).filter(k => state.pos[k].x === x).map(k => state.pos[k].y + (state.pos[k].h || holders[k].offsetHeight || 300)));   // 300: a box still waiting for its data
      state.pos[id] = { x, y: Math.ceil((y + 10) / SNAP) * SNAP }; put(id, state.pos[id]); known.push(id);
    }
    for (const id of order) layer.appendChild(holders[id]);   // the saved stacking order: the last one moved is on top
    settle(); fitFree();
  }
  // The free boxes float over the page, so the page itself has no height of its own: it is made as tall as the lowest
  // box reaches, so the whole of every box can be scrolled into view above the play bar (body.playing pads under it).
  const fitRo = typeof ResizeObserver === 'function' ? new ResizeObserver(() => fitFree()) : null;
  function fitFree() {
    if (!freeOn()) { page.style.minHeight = ''; return; }
    let low = 0;
    for (const h of layer.children) if (h.offsetParent !== null) low = Math.max(low, h.offsetTop + h.offsetHeight);
    const want = low ? low + layer.offsetTop + 16 + 'px' : '';
    if (page.style.minHeight !== want) page.style.minHeight = want;
  }
  if (fitRo) for (const id in holders) fitRo.observe(holders[id]);
  function render() {
    const free = freeOn();
    document.body.classList.toggle('free', free);
    if (free) placeFree(); else { placeCols(); fitFree(); }
    const off = new Set(state && Array.isArray(state.off) ? state.off : []), min = new Set(state && Array.isArray(state.min) ? state.min : []);
    for (const id in holders) { holders[id].classList.toggle('off', off.has(id)); eye(holders[id]); holders[id].classList.toggle('min', !!holders[id].mini && min.has(id)); miniLabel(holders[id]); }
    $('layreset').classList.toggle('hidden', !state || !!state.def);
    modeButtons();
  }
  // the first switch to Free starts every box where it is now, at its full size, so nothing jumps; later switches
  // bring back the free places from before (Reset forgets them)
  function setMode(mode) {
    if (!state) state = blank();
    if (mode === 'free' && state.mode !== 'free') {
      for (const id in holders) if (home[id] === 'M' && !(state.pos && state.pos[id])) autoMid.add(id);
      const was = document.body.classList.contains('arranging');
      document.body.classList.remove('arranging');
      const pr = page.getBoundingClientRect(), W = page.clientWidth;
      state.pos = state.pos || {};
      const bottom = {};   // how far down each column's boxes reach
      for (const id in holders) {
        if (state.pos[id]) continue;
        const r = holders[id].getBoundingClientRect(); if (!r.height) continue;
        const x = Math.round(r.left - pr.left - W / 2), y = Math.round(r.top - pr.top);
        state.pos[id] = { x, y }; bottom[x] = Math.max(bottom[x] || 0, y + Math.round(r.height));
      }
      if (was) document.body.classList.add('arranging');
      // a box with nothing to show just now (the mounts without a hero open) goes under the others in its column
      for (const id in holders) {
        if (state.pos[id]) continue;
        const r = holders[id].getBoundingClientRect(), x = r.width ? Math.round(r.left - pr.left - W / 2) : 230;
        state.pos[id] = { x, y: Math.ceil(((bottom[x] || 0) + 10) / SNAP) * SNAP }; bottom[x] = state.pos[id].y + 200;
      }
    }
    state.mode = mode; render(); save();   // placed first, so the save reads the columns as they are (not the free layer)
  }
  function modeButtons() {
    const free = freeOn(), can = wide.matches && !narrowOnly;   // shows what is in use here: a phone always has columns
    $('modecols').setAttribute('aria-pressed', free ? 'false' : 'true');
    $('modefree').setAttribute('aria-pressed', free ? 'true' : 'false');
    $('modefree').disabled = !can;
    $('modefree').title = can ? 'Drag each box anywhere on the page' : 'Free places need a wider screen; here the boxes stay in columns';
  }
  // dragging. Columns: the box follows the pointer and a gap shows where it will land, in either side.
  // Free: the box goes where it is dropped, on a 10 px grid, and comes to the front.
  function drag(h, e) {
    if (!document.body.classList.contains('arranging') || e.button > 0) return;
    if (h.fixed && !freeOn()) return;   // the middle boxes move only in Free
    e.preventDefault();
    const r = h.getBoundingClientRect(), dy = e.clientY - r.top, dx = e.clientX - r.left;
    const free = freeOn();
    let gap = null;
    if (free) layer.appendChild(h);
    else {
      gap = el('div', 'boxgap'); gap.style.height = r.height + 'px'; h.before(gap);
      Object.assign(h.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', zIndex: 50 });
    }
    h.classList.add('lift');
    const move = ev => {
      if (free) {
        const pr = page.getBoundingClientRect(), W = page.clientWidth;
        const x = Math.max(0, Math.min(W - h.offsetWidth, Math.round((ev.clientX - pr.left - dx) / SNAP) * SNAP));
        const y = Math.max(0, Math.round((ev.clientY - pr.top - dy) / SNAP) * SNAP);
        h.style.left = x + 'px'; h.style.top = y + 'px';
      } else {
        h.style.left = ev.clientX - dx + 'px'; h.style.top = ev.clientY - dy + 'px';
        let best = null, bd = Infinity;
        const where = !h.keep ? [cols.L, cols.R] : sideOK() ? [cols.M, cols.L, cols.R] : [cols.M];   // Search and settings may also go up and down the middle
        for (const c of where) {
          if (c.offsetParent === null) continue;
          const cr = c.getBoundingClientRect();
          const d = Math.hypot(Math.max(cr.left - ev.clientX, 0, ev.clientX - cr.right), Math.max(cr.top - ev.clientY, 0, ev.clientY - cr.bottom));
          if (d < bd) { bd = d; best = c; }
        }
        if (best) {
          const after = [...best.children].find(x => x !== h && x !== gap && x.dataset.box && x.offsetParent !== null && ev.clientY < x.getBoundingClientRect().top + x.offsetHeight / 2);
          if (after) after.before(gap); else best.appendChild(gap);
        }
      }
      if (ev.clientY < 40) scrollBy(0, -12); else if (ev.clientY > innerHeight - 40) scrollBy(0, 12);
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      h.classList.remove('lift');
      if (free) {
        if (!state) state = blank();
        state.pos = state.pos || {};
        state.pos[h.dataset.box] = Object.assign(state.pos[h.dataset.box] || {}, { x: parseFloat(h.style.left) - page.clientWidth / 2, y: parseFloat(h.style.top) });
        autoMid.delete(h.dataset.box);   // placed by hand now
      } else { gap.replaceWith(h); h.removeAttribute('style'); }
      save(); if (free) fitFree();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  // resizing, in Free only: the corner handle sets the width, and the height once it is pulled up or down;
  // a box with a height of its own scrolls inside
  function resize(h, e) {
    if (!document.body.classList.contains('arranging') || !freeOn() || e.button > 0) return;
    e.preventDefault(); e.stopPropagation();
    const r = h.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, left = parseFloat(h.style.left) || 0, id = h.dataset.box;
    const p = state.pos[id] || (state.pos[id] = { x: left - page.clientWidth / 2, y: parseFloat(h.style.top) || 0 });
    let tall = !!p.h;
    layer.appendChild(h); h.classList.add('lift');
    const move = ev => {
      const w = Math.max(MIN_W, Math.min(page.clientWidth - left, MAX_W, Math.round((r.width + ev.clientX - sx) / SNAP) * SNAP));
      h.style.width = w + 'px';
      if (Math.abs(ev.clientY - sy) > SNAP) tall = true;
      if (tall) { h.style.height = Math.max(MIN_H, Math.round((r.height + ev.clientY - sy) / SNAP) * SNAP) + 'px'; h.classList.add('sized'); }
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      h.classList.remove('lift');
      p.w = parseFloat(h.style.width); if (tall) p.h = parseFloat(h.style.height); autoMid.delete(id);
      save();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  function setOn(on) {
    document.body.classList.toggle('arranging', on);
    $('arrange').textContent = on ? 'Done' : 'Arrange';
    $('arrange').setAttribute('aria-pressed', on ? 'true' : 'false');
    $('arrangehint').classList.toggle('hidden', !on);
    document.body.style.setProperty('--hinth', on ? $('arrangehint').offsetHeight + 'px' : '0px');
  }
  $('arrange').addEventListener('click', () => setOn(!document.body.classList.contains('arranging')));
  $('arrangedone').addEventListener('click', () => setOn(false));
  $('modecols').addEventListener('click', () => setMode('cols'));
  $('modefree').addEventListener('click', () => setMode('free'));
  $('layreset').addEventListener('click', () => { try { localStorage.removeItem(LAYOUT_KEY); } catch (e) { /* no storage */ } state = null; autoMid.clear(); useDefault(); render(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('arranging') && !document.querySelector('dialog[open]')) setOn(false); });
  wide.addEventListener('change', () => { useDefault(); render(); });
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (useDefault()) render(); else if (freeOn() !== document.body.classList.contains('free')) render(); else if (freeOn()) placeFree(); if (document.body.classList.contains('arranging')) setOn(true); }, 150); });
  $('layout').classList.toggle('hidden', CFG.themePicker === false);
  useDefault(); render();
  return { render, setOn, setMode };
})();
// The tabs at the top. Hero: the hero sheet, the boxes of the open hero and the quests. Shop: the shop and the Mystery Box. Realm: the top list,
// the trial records, the battle log and the stream's numbers, side by side. Wiki (the bestiary) and Hall of Fame are
// pages of their own. The boxes keep their places from Arrange; a tab only shows some of them (CSS: body.tab-realm).
// The Realm tab is kept in the address (#realm), so a link can open it.
let tab = 'hero', altSaid = 0;   // altSaid: when the altar last sent a command (its own messages show under it)
const PAGE_TABS = ['hero', 'realm', 'shop', 'altar', 'ench', 'stable'];
function setTab(t) {
  tab = PAGE_TABS.includes(t) ? t : 'hero';
  for (const k of PAGE_TABS) document.body.classList.toggle('tab-' + k, tab === k);
  for (const b of document.querySelectorAll('#navtabs [data-tab]')) { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  if (tab !== 'hero') arrange.setOn(false);   // Arrange is for the hero tab's columns
  const want = tab === 'hero' ? '' : '#' + tab;
  // not while Twitch's login is in the address: takeToken reads it first, then takes it out itself
  if (location.hash !== want && !/(^#|&)(access_token|error)=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + want);
  if (tab === 'shop') setTimeout(() => { hideHover(); drawShop(); });
  if (tab === 'altar') setTimeout(() => { hideHover(); drawAltar(); });   // (after the page's code has all been read)
  if (tab === 'ench') setTimeout(() => { hideHover(); drawEnch(); });
  if (tab === 'stable') setTimeout(() => { hideHover(); drawStable(); });
}
for (const b of document.querySelectorAll('#navtabs [data-tab]')) b.addEventListener('click', () => setTab(b.dataset.tab));   // the page stays where it was (tabs.js does the same between pages)
addEventListener('hashchange', () => setTab(location.hash.slice(1)));
setTab(location.hash.slice(1));
for (const a of document.querySelectorAll('#navtabs a')) if (location.search) a.href += location.search;   // keeps ?theme, ?font and the like
// As a Twitch panel extension the page is served from *.ext-twitch.tv. Adding ?ext to the address shows that layout anywhere.
const realTwitch = /(^|\.)ext-twitch\.tv$/.test(location.hostname);
const inTwitch = realTwitch || new URLSearchParams(location.search).has('ext');

const forceLocal = new URLSearchParams(location.search).has('preview');   // ?preview: heroes saved in this browser, or samples

// current: the viewer whose heroes are open; curSlot: which of their heroes is shown; shown: that hero's record
let chars = {}, current = '', curSlot = -1, shown = null, shownRide = null, screen = 'roster', maxHeroes = 5;
let mountCost = 100;   // the game's mountCost setting: every mount's price, in % of its list price
// who has played in the current stream session, as the game recorded it: { started, last, who: { login: 1 } }
let session = null;
// the brawl, as the game last reported it: { at: when the last one ended, minutes: rest between two, players: heroes needed }
let brawl = null;
// the raid under way, as the game last saved it: { id, name, roster: [logins], room, rooms, boss: a boss id or 'trash', at }, or null
let raidNow = null;
// the strength trial, as the game last reported it: { at: when it was last called, minutes: rest between two, records: [the best tries] }
let trial = null;
// the battle log: the game's messages as the overlay last saved them, [{ t: when, p: [text, or [text, colour]] }], oldest first
let blog = [];
let drops = [];   // the last items won, newest first (store.drops in game.js)
let places = [];   // the last dungeons, raids and world bosses, newest first (store.places in game.js)
let duels = [];   // the last duels fought, from the data (see the duels section)
// the shop, as the game last reported it: { at: when it was filled, minutes: how long that lasts, bag: spare items a
// hero can hold for one slot, items: [an item, or { id, sold: who bought it, login }] }
let shop = null;
// the daily quests, as the game last reported them: { at, until: when new ones come, items: how many rewards in 100 are
// items, list: [{ id, n, text }] }. How far a viewer is stands in their record: quest: { at, n: [...] }
let quests = null;
// the skills ticked on the open hero's sheet (ids: two, or three with a full raid set), and which hero they belong to
let skPick = [], skKey = '';
// Inside Twitch: the viewer's own login and display name once they have shared their identity with the panel.
let tw = null, me = '', meName = '', twId = '', loaded = false, offered = false;
// The channel the heroes belong to: from config.js, otherwise the one the hero data names.
let channel = String(CFG.channel || '').toLowerCase().replace(/^#/, '');

const SAMPLE = {
  // Thunk's stable shows every kind of stall in ?preview: four mounts in, one shut for gold, one for a raid, four mounts free
  thunk: { name: 'Thunk', gold: 23, mounts: ['pony', 'wolf', 'ram', 'raptor', 'warhorse', 'sabercat', 'gryphon', 'drake', 'deathcharger', 'cinderwing'], mount: 'gryphon',
    stable: ['cinderwing', 'gryphon', 'sabercat', '', 'deathcharger', ''], mountDrops: { deathcharger: { at: 0, boss: 'malgrim', season: 1 }, cinderwing: { at: 0, boss: 'ignaroth', season: 1 } }, stalls: [1], ach: { quest: 12, boss: 140 }, race: 'orc', cls: 'warrior', level: 14, xp: 180, kills: 31, raids: 3, look: { hair: 3, hairColor: 7, mark: 2 }, gear: {
    weapon: { name: "Gorvax's Kingsblade", slot: 'weapon', type: 'sword', rarity: 'legendary', power: 44, icon: '⚔️', style: 0, tint: 0, fx: 'fire', stats: { sta: 33, str: 67, crit: 8, cdmg: 3.6, speed: 9 } },
    head: { name: 'Emberforged Dreadhorn Helm', slot: 'head', type: 'plate', rarity: 'epic', power: 29, icon: '🪖', style: 1, tint: 0, stats: { sta: 37, str: 30, armor: 4 } },
    chest: { name: 'Battle Tabard of the Empty Throne', slot: 'chest', type: 'plate', rarity: 'rare', power: 21, icon: '🥋', style: 1, tint: 0, stats: { sta: 27, str: 21, armor: 3 } },
    trinket: { name: 'Widowfang Star Charm', slot: 'trinket', type: 'trinket', rarity: 'epic', power: 27, icon: '💍', style: 0, tint: 3, stats: { sta: 34, str: 28, crit: 5 } },
    pet: Object.assign(A.makePet('wolf', 'epic'), { id: 'p3wf' }), special: Object.assign(A.makeSpecial('battle', 'legendary'), { id: 's2bt' }) },
    bag: [
      Object.assign(A.makeSpecial('fury', 'epic'), { id: 's5fu' }), Object.assign(A.makeSpecial('dread', 'epic'), { id: 's8dr' }),
      Object.assign(A.makePet('owl', 'uncommon'), { id: 'p7ow' }), Object.assign(A.makePet('dragon', 'legendary'), { id: 'p9dr' }),
      { id: 'k3f9', name: 'Molten Greatsword', slot: 'weapon', type: 'sword', rarity: 'epic', power: 27, icon: '⚔️', style: 0, tint: 2, stats: { sta: 20, str: 31 } },
      { id: 'w7pa', name: 'Ashen Cleaver', slot: 'weapon', type: 'axe', rarity: 'rare', power: 15, icon: '🪓', style: 0, tint: 1, stats: { sta: 12, str: 17 } },
      { id: 'm2xr', name: 'Scorched Warhelm', slot: 'head', type: 'plate', rarity: 'rare', power: 14, icon: '🪖', style: 0, tint: 4 }],
    alts: [null,
      { race: 'troll', cls: 'shaman', level: 6, xp: 40, kills: 9, look: { hair: 5, hairColor: 9, acc: 2 }, gear: {
        weapon: { name: 'Stormcaller Warhammer', slot: 'weapon', type: 'mace', rarity: 'rare', power: 16, icon: '🔨', style: 1, tint: 2 } } },
      { race: 'gnome', cls: 'mage', level: 2, xp: 10, kills: 1, look: { body: 1, hair: 9, hairColor: 8 }, gear: {} }] },
  mirela: { name: 'Mirela', race: 'elf', cls: 'mage', level: 9, xp: 60, kills: 17, raids: 1, look: { body: 1, skin: 1, hair: 6, hairColor: 5, dye: 5 }, gear: {
    weapon: { name: 'Frostbound Moonstaff', slot: 'weapon', type: 'staff', rarity: 'epic', power: 26, icon: '🪄', style: 0, tint: 1 },
    chest: { name: 'Silkwoven Mantled Robe', slot: 'chest', type: 'cloth', rarity: 'uncommon', power: 11, icon: '🥋', style: 2, tint: 6 },
    legs: { name: 'Layered Skirt of the Lich-Lord', slot: 'legs', type: 'cloth', rarity: 'rare', power: 17, icon: '👖', style: 2, tint: 6 },
    special: Object.assign(A.makeSpecial('frostel', 'epic'), { id: 's4fr' }) } },
  bryn: { name: 'Bryn', race: 'dwarf', cls: 'paladin', level: 5, xp: 90, kills: 8, look: { body: 1, hairColor: 3 }, gear: {
    head: { name: 'Ogrehide Greathelm', slot: 'head', type: 'plate', rarity: 'uncommon', power: 9, icon: '🪖' },
    weapon: { name: 'Brutal Morningstar', slot: 'weapon', type: 'mace', rarity: 'rare', power: 15, icon: '🔨', style: 3, tint: 3 } } },
  pip: { name: 'Pip', race: 'gnome', cls: 'rogue', level: 1, xp: 40, kills: 1, gear: {} },
};
const SAMPLE_SHOP = [
  { id: 'q4mz', name: 'Gilded Greataxe', slot: 'weapon', type: 'axe', rarity: 'epic', power: 30, ilvl: 30, icon: '🪓', style: 0, tint: 3, stats: { sta: 21, str: 36, crit: 6, cdmg: 2.4 }, classes: ['warrior', 'shaman'] },
  { id: 'h8vt', name: 'Pawned Hood', slot: 'head', type: 'cloth', rarity: 'uncommon', power: 11, ilvl: 11, icon: '🪖', style: 0, tint: 2, stats: { sta: 10, int: 9 }, classes: ['priest', 'mage', 'warlock'] },
  { id: 'c2np', sold: 'Pip', login: 'pip' },
  { id: 'y7ks', name: 'Caravan Band', slot: 'ring', type: 'ring', rarity: 'rare', power: 8, ilvl: 16, icon: '💍', style: 0, tint: 1, stats: { sta: 6, str: 8 }, classes: ['warrior', 'paladin', 'shaman'] },
  { id: 'b3wd', name: 'Smuggled Longbow', slot: 'weapon', type: 'bow', rarity: 'epic', power: 28, ilvl: 28, icon: '🏹', style: 0, tint: 4, stats: { sta: 18, agi: 30, crit: 4 }, classes: ['hunter'] },
  { id: 'k9rf', sold: 'Thunk', login: 'thunk' },
];
const SAMPLE_BOX_WINS = [   // the last winners, newest first: box 5 is SAMPLE_BOX_WIN, filled in below
  null,
  { n: 4, at: Date.now() - 5 * 3600e3, bids: 2, name: 'Mirela', login: 'mirela', gold: 18, cls: 'mage', item: { id: 'm2nd', name: 'Wrapped Silk Gloves of Fortune', slot: 'gloves', type: 'cloth', rarity: 'rare', power: 30, ilvl: 30, style: 0, tint: 4, stats: { sta: 14, int: 18 }, classes: ['mage', 'priest', 'warlock'] } },
  { n: 3, at: Date.now() - 8 * 3600e3, bids: 4, name: 'Pip', login: 'pip', gold: 33, cls: 'rogue', item: { id: 'm3rd', name: 'Lucky Dagger of Fortune', slot: 'weapon', type: 'dagger', rarity: 'epic', power: 34, ilvl: 34, style: 1, tint: 0, stats: { sta: 16, agi: 24 }, classes: ['rogue'] } },
  { n: 2, at: Date.now() - 11 * 3600e3, bids: 3, name: 'Bosco', login: 'bosco', gold: 24, cls: 'hunter', item: { id: 'm4th', name: 'Sealed Longbow of Fortune', slot: 'weapon', type: 'bow', rarity: 'uncommon', power: 22, ilvl: 22, style: 0, tint: 2, stats: { sta: 10, agi: 14 }, classes: ['hunter'] } },
  { n: 1, at: Date.now() - 14 * 3600e3, bids: 6, name: 'Hilda', login: 'hilda', gold: 97, cls: 'priest', item: { id: 'm5th', name: 'Fortunate Staff of Fortune', slot: 'weapon', type: 'staff', rarity: 'mythic', power: 48, ilvl: 48, style: 2, tint: 6, stats: { sta: 30, int: 40, haste: 4 }, classes: ['priest', 'mage'] } },
];
const SAMPLE_BOX_WIN = { id: 'm1st', name: 'Lucky Warhelm of Fortune', slot: 'head', type: 'plate', rarity: 'legendary', power: 40, ilvl: 40, icon: '🪖', style: 1, tint: 2, stats: { sta: 30, str: 34, crit: 6 }, classes: ['warrior', 'paladin'] };
SAMPLE_BOX_WINS[0] = { n: 5, at: Date.now() - 2 * 3600e3, bids: 5, name: 'Thunk', login: 'thunk', gold: 61, cls: 'warrior', item: SAMPLE_BOX_WIN };

function repoName() {
  let repo = CFG.repo;
  if (!repo && /\.github\.io$/.test(location.hostname)) {
    const seg = location.pathname.split('/').filter(Boolean)[0];
    repo = location.hostname.split('.')[0] + '/' + (seg && !/\.html?$/i.test(seg) ? seg : location.hostname);
  }
  return repo;
}
function dataUrl() {
  if (CFG.dataUrl) return CFG.dataUrl;
  const repo = repoName();
  return repo ? `https://raw.githubusercontent.com/${repo}/${CFG.branch}/${CFG.file}` : '';
}
const valid = c => !!(c && A.RACES[c.race] && A.CLASSES[c.cls] && typeof c.name === 'string' && c.gear && typeof c.gear === 'object');
let rawChars = {};   // the heroes exactly as the game last saved them; chars has this page's changes on their way on top
function setChars(obj) {
  rawChars = {};
  for (const k of Object.keys(obj || {})) if (valid(obj[k])) { rawChars[k.toLowerCase()] = obj[k]; A.legacyMark(k, obj[k]); }   // a beta founder's rewards on each of their heroes
  chars = Object.assign({}, rawChars);
}
// ───────────────────────── on its way ─────────────────────────
// A command sent from this page shows its result at once instead of after the game's next save. wishOf() works out what
// the game will do with it (the same rules as game.js) and the change waits in wishes: applyWishes() lays it over the
// saved heroes, marked as on its way, until a newer save has it (done), somebody was faster (lost) or its time is up.
// { login, text, at: when sent, base: dataAt then, apply(record), done(saved record), and what it touches, for the
// marks: gold, mount, stall, sell, buy, slot + n, skills. held: the game may keep it until a fight is over }
const wishes = [], WISH_WAIT = 110000, HELD_WAIT = 300000;
const onWay = f => wishes.some(f);
const heroIn = (c, n) => (n === slotOf(c) ? c : (Array.isArray(c.alts) && c.alts[n]) || null);   // the record of hero number n
const hasId = (c, id) => [c].concat(Array.isArray(c.alts) ? c.alts : []).some(h => h && h.gear && A.allItems(h).some(x => x.id === id));
const mountBy = key => Object.keys(A.MOUNTS).find(id => A.MOUNTS[id].keys[0] === key);
function wishOf(cmd) {
  const login = me, c = login && chars[login]; if (!c) return null;
  const w = cmd.trim().toLowerCase().split(/\s+/), rest = w.slice(1), own = mountsOf(login), W = o => Object.assign({ login, at: Date.now(), base: dataAt }, o);
  const pay = (d, n) => { d.gold = A.goldOf(d) - n; };
  if (w[0] === '!mount') {
    if (rest[0] === 'off') return c.mount ? W({ text: 'getting off the mount', mount: c.mount, apply: d => { d.mount = ''; }, done: d => !d.mount }) : null;
    const buy = rest[0] === 'buy', id = mountBy((buy ? rest.slice(1) : rest).join(' ')), M = A.MOUNTS[id]; if (!M || buy === own.includes(id)) return null;
    if (!buy) return W({ text: 'riding the ' + M.name, mount: id, apply: d => { d.mount = id; }, done: d => d.mount === id });
    const price = mountPrice(M); if (M.drop || M.ach || A.goldOf(c) < price) return null;
    return W({ text: `${M.name} bought for ${fmt(price)} gold`, gold: 1, mount: id, done: d => (d.mounts || []).includes(id), apply: d => {   // bought, ridden, and into the first free stall
      pay(d, price); d.mounts = (d.mounts || []).concat(id); d.mount = id;
      const st = A.stableOf(d), i = st.findIndex((x, k) => !x && A.stallOpen(d, k)); if (i >= 0) { st[i] = id; d.stable = st; }
    } });
  }
  if (w[0] === '!stable') {
    if (rest[0] === 'buy') {
      const i = A.stallNextBuy(c), S = A.STALLS[i]; if (!S || A.goldOf(c) < S.gold) return null;
      return W({ text: `stall ${i + 1} opened for ${fmt(S.gold)} gold`, gold: 1, stall: i, apply: d => { pay(d, S.gold); d.stalls = A.stallsBought(d).concat(i).sort((p, q) => p - q); }, done: d => A.stallsBought(d).includes(i) });
    }
    const out = rest[0] === 'out', num = !out && /^[1-9]$/.test(rest[rest.length - 1]) ? +rest.pop() - 1 : -1, id = mountBy((out ? rest.slice(1) : rest).join(' ')), M = A.MOUNTS[id];
    if (!M || !own.includes(id)) return null;
    const st = A.stableOf(c), was = st.indexOf(id);
    if (out) return was < 0 ? null : W({ text: `${M.name} out of stall ${was + 1}`, stall: was, mount: id, apply: d => { d.stable = A.stableOf(d).map(x => (x === id ? '' : x)); }, done: d => !A.stableOf(d).includes(id) });
    const i = num >= 0 ? num : st.findIndex((x, k) => !x && A.stallOpen(c, k)); if (i < 0 || i === was || !A.stallOpen(c, i)) return null;
    return W({ text: `${M.name} into stall ${i + 1}`, stall: i, mount: id, apply: d => { const L = A.stableOf(d).map(x => (x === id ? '' : x)); L[i] = id; d.stable = L; }, done: d => A.stableOf(d)[i] === id });
  }
  if (w[0] === '!sell' || w[0] === '!wear') {
    const id = w[1], h = heroesOf(login).find(x => A.allItems(x.d).some(y => y.id === id)); if (!h) return null;
    const n = h.n, it = A.allItems(h.d).find(x => x.id === id), G = h.d.gear, at = A.SLOTS.find(s => G[s] === it);
    if (w[0] === '!sell') return at ? null : W({ text: `${it.name} sold for ${fmt(A.sellPrice(it))} gold`, gold: 1, sell: id, apply: d => pay(d, -A.sellPrice(it)), done: d => !hasId(d, id) });   // the item stays in the bag, dimmed, until the game has taken it
    if (!at && (h.d.level || 1) < A.itemReq(it)) return null;
    const all = A.slotsFor(it), to = all.length > 1 && /^[12]$/.test(w[2] || '') ? 'ring' + w[2] : at ? all.find(s => s !== at) : all.find(s => !G[s]) || all.slice().sort((p, q) => G[p].power - G[q].power)[0];
    if (!to || to === at) return null;
    return W({ text: it.name + ' put on', held: true, n, slot: to, done: d => { const H = heroIn(d, n), g = H && H.gear && H.gear[to]; return !!g && g.id === id; }, apply: d => {
      const H = heroIn(d, n); if (!H || !H.gear) return;
      const bag = Array.isArray(H.bag) ? H.bag : [], i = bag.findIndex(x => x && x.id === id), from = A.SLOTS.find(s => H.gear[s] && H.gear[s].id === id), old = H.gear[to];
      if (i >= 0) { H.gear[to] = bag[i]; bag.splice(i, 1); if (old) bag.push(old); } else if (from && from !== to) { H.gear[to] = H.gear[from]; if (old) H.gear[from] = old; else delete H.gear[from]; }
    } });
  }
  if (w[0] === '!buy') {
    const id = w[1], it = shop && shop.items.find(x => x.id === id && !x.sold); if (!it) return null;
    const taken = () => { const x = shop && shop.items.find(y => y.id === id); return !!x && !!x.sold && x.login !== login; };
    return W({ text: `${it.name} bought for ${fmt(A.buyPrice(it))} gold`, gold: 1, buy: id, apply: d => pay(d, A.buyPrice(it)), done: d => hasId(d, id), lost: taken });
  }
  if (w[0] === '!skills') {
    const hw = rest.find(x => /^hero\d$/.test(x)), n = hw ? +hw.slice(4) - 1 : slotOf(c), h = heroesOf(login).find(x => x.n === n); if (!h) return null;
    const L = A.skillList(h.d), ids = rest.filter(x => /^[1-9]$/.test(x)).map(x => L[x - 1]).filter(Boolean).map(S => S.id); if (ids.length < 2) return null;
    return W({ text: 'new skills', held: true, n, skills: true, apply: d => { const H = heroIn(d, n); if (H) H.skills = ids; }, done: d => { const H = heroIn(d, n); return !!H && Array.isArray(H.skills) && H.skills.join() === ids.join(); } });
  }
  return null;
}
function applyWishes() {
  chars = Object.assign({}, rawChars);
  for (const login of new Set(wishes.map(w => w.login))) if (rawChars[login]) {
    const c = JSON.parse(JSON.stringify(rawChars[login]));
    for (const w of wishes) if (w.login === login) w.apply(c);
    A.legacyMark(login, c); chars[login] = c;
  }
}
const goldWay = login => (onWay(w => w.gold && w.login === login) ? ' ⏳' : '');   // some of it is on its way
const wayList = L => L.slice(-2).map(w => w.text).join(' · ') + (L.length > 2 ? ` · and ${L.length - 2} more` : '');   // the last two by name
const wayText = () => '⏳ On its way: ' + wayList(wishes);
function addWish(w) {
  if (w.held) { const i = wishes.findIndex(x => x.held && x.login === w.login && x.n === w.n && x.slot === w.slot && x.skills === w.skills); if (i >= 0) wishes.splice(i, 1); }   // another pick for the same place
  wishes.push(w); applyWishes(); redraw(); playMsg((auth.mock ? 'Preview, not sent. ' : '') + wayText(), false, true);
}
// Which changes has the game answered? Only a save newer than the one the command was sent from can. The game takes a
// viewer's commands in order, so one that shows in the save means every earlier one has been dealt with too (but not
// one it holds until a fight is over).
function settleWishes() {
  if (!wishes.length) return;
  const now = Date.now(), ok = [], bad = [], over = new Set();
  for (const login of new Set(wishes.map(w => w.login))) {
    const L = wishes.filter(w => w.login === login), d = rawChars[login], shows = L.map(w => !!d && dataAt !== w.base && w.done(d)), last = L.map((w, i) => shows[i] && !w.held).lastIndexOf(true);
    L.forEach((w, i) => {
      if (shows[i]) ok.push(w); else if (i < last && !w.held) over.add(w);
      else if (dataAt !== w.base && w.lost && w.lost()) bad.push(`Too late: somebody else bought it first (${w.text}).`);
      else if (now - w.at > (w.held ? HELD_WAIT : apiSpare(0) ? WISH_WAIT : 400000)) bad.push(auth && auth.mock ? 'Preview: nothing was sent, so it is back as it was.'   // out of fresh answers: the usual copy can be five minutes old
        : dataAt === w.base ? `No answer from the game: ${w.text}. Is the stream on?` : w.held ? `Not yet: ${w.text}. It goes on when the hero's fight is over.` : `The game did not do it: ${w.text}. The stream's chat messages say why.`);
      else return;
      over.add(w);
    });
  }
  if (!over.size) return;
  for (const w of over) wishes.splice(wishes.indexOf(w), 1);
  if (bad.length) playMsg(bad.join(' '), true, true);
  else if (ok.length) playMsg('✓ Done: ' + wayList(ok) + (wishes.length ? '. ' + wayText() : ''), false, true);
  return true;
}
setInterval(() => { if (settleWishes()) { applyWishes(); redraw(); } }, 5000);   // the ones whose time is up
// A viewer's record is the hero they play; their other heroes wait in its "alts" list at their own number, and
// "slot" is the number of the one in play (see game.js).
const slotOf = c => (Number.isInteger(c.slot) && c.slot >= 0 ? c.slot : 0);
const validAlt = c => !!(c && A.RACES[c.race] && A.CLASSES[c.cls] && c.gear && typeof c.gear === 'object');
function heroesOf(login) {   // [{ n, d, on }] in number order; on marks the hero in play
  const c = chars[login]; if (!c) return [];
  const on = slotOf(c), alts = Array.isArray(c.alts) ? c.alts : [], out = [];
  for (let n = 0; n < Math.max(alts.length, on + 1); n++) {
    if (n === on) out.push({ n, d: c, on: true });
    else if (validAlt(alts[n])) out.push({ n, d: Object.assign({ level: 1, xp: 0 }, alts[n], { name: c.name }), on: false });
  }
  return out;
}
function note(text) { $('note').textContent = text || ''; $('note').classList.toggle('hidden', !text); }

// fresh: ask GitHub's API first, which answers with the newest data at once but only about 60 times an hour for each
// visitor; when it says no, the usual address is used, a copy that can be up to five minutes old. A copy older than
// the data already on the page is ignored, so the page never steps back in time.
let dataAt = 0;   // when the game saved the data the page shows
// GitHub gives a visitor 60 fresh answers an hour and says how many are left. The checks after a command come first:
// everything else asks only while more than n are left, and takes the usual copy (up to five minutes old) after that.
let apiLeft = 60, apiReset = 0;
const apiSpare = n => apiLeft > n || Date.now() > apiReset;
async function load(fresh) {
  const url = dataUrl(), api = fresh === true && !CFG.dataUrl && apiSpare(0) && repoName();
  try {
    if (url && !forceLocal) {
      let j = null;
      if (api) {
        try {
          const r = await fetch(`https://api.github.com/repos/${api}/contents/${CFG.file}?ref=${encodeURIComponent(CFG.branch)}`, { cache: 'no-store', headers: { Accept: 'application/vnd.github.raw+json' } });
          const left = r.headers.get('X-RateLimit-Remaining'); if (left !== null) { apiLeft = +left; apiReset = +r.headers.get('X-RateLimit-Reset') * 1000 || 0; }
          if (r.ok) j = await r.json();
        } catch (e) { /* the API is out of answers or unreachable: the usual copy below */ }
      }
      if (!j) {
        const r = await fetch(url, { cache: 'no-cache' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        j = await r.json();
      }
      if (+j.updated && +j.updated < dataAt) return;   // an older copy than the one on the page
      dataAt = +j.updated || dataAt;
      setChars(j.chars);
      if (!CFG.channel && j.channel && String(j.channel).toLowerCase() !== channel) { channel = String(j.channel).toLowerCase().replace(/^#/, ''); roomId = ''; }
      if (j.maxHeroes >= 1) maxHeroes = Math.min(9, Math.floor(j.maxHeroes));
      mountCost = +j.mountCost > 0 ? +j.mountCost : 100;
      session = j.session || null;
      brawl = j.brawl && typeof j.brawl === 'object' ? j.brawl : null;
      raidNow = j.raid && typeof j.raid === 'object' && Array.isArray(j.raid.roster) ? j.raid : null;
      trial = j.trial && typeof j.trial === 'object' ? j.trial : null;
      blog = Array.isArray(j.log) ? j.log : [];
      drops = Array.isArray(j.drops) ? j.drops : [];
      places = Array.isArray(j.places) ? j.places : [];
      duels = Array.isArray(j.duels) ? j.duels.filter(R => R && Array.isArray(R.p) && Array.isArray(R.ev)) : [];
      setShop(j.shop); setQuests(j.quests); setSeason(j.season); setBox(j.box);
      ench = j.ench && typeof j.ench === 'object' ? j.ench : null;
      note('');
    } else if (realTwitch) {   // a panel with no repo set has nothing to show; samples would look like real heroes
      setChars({});
      note('Hero data is not connected yet. The streamer has to set "repo" in the panel\'s config.js.');
    } else {
      // local preview: use heroes saved by the overlay in this browser, otherwise a few samples
      let local = null;
      try { local = JSON.parse(localStorage.getItem('chatRaidS1.v1') || 'null'); } catch (e) { /* no storage */ }
      const has = local && local.chars && Object.keys(local.chars).length;
      setChars(has ? local.chars : SAMPLE);
      brawl = has && local.brawlAt ? { at: local.brawlAt, minutes: 30, players: 10 } : null;
      raidNow = has && local.raidNow && Array.isArray(local.raidNow.roster) ? local.raidNow : null;
      trial = has ? { at: local.trialAt || 0, minutes: 120, records: local.trials || [] } : { at: 0, minutes: 120, records: [
        { might: 12, secs: 176.4, dmg: 418000, heroes: 14, mvp: 'Thunk', winner: 'Mirela', at: Date.now() - 86400e3 },
        { might: 9, secs: 131, dmg: 205000, heroes: 9, mvp: 'Mirela', winner: 'Pip', at: Date.now() - 3 * 86400e3 },
        { might: 5, secs: 68.2, dmg: 41000, heroes: 4, mvp: 'Bryn', winner: 'Bryn', at: Date.now() - 6 * 86400e3 }] };
      blog = has ? (Array.isArray(local.log) ? local.log : []) : SAMPLE_LOG();
      drops = has ? (Array.isArray(local.drops) ? local.drops : []) : SAMPLE_DROPS();
      places = has ? (Array.isArray(local.places) ? local.places : []) : SAMPLE_PLACES();
      duels = has ? (Array.isArray(local.duels) ? local.duels : []) : sampleDuels();
      ench = has && local.ench && typeof local.ench === 'object' ? local.ench : null;
      setShop(has ? local.shop && Object.assign({ minutes: 30 }, local.shop) : { at: Date.now() - 11 * 60000, minutes: 30, items: SAMPLE_SHOP });
      setSeason(has ? local.seasonAt > 0 && { at: local.seasonAt, days: local.streamDays } : { at: Date.now() - 4.4 * A.DAY_MS });   // the samples: day 5, the box is up
      setBox(has ? local.seasonAt > 0 && { opens: local.seasonAt + (A.MBOX.day - 1) * A.DAY_MS, hours: A.MBOX.hours, min: A.MBOX.min, extend: A.MBOX.extend, at: Date.now(),
        day: local.box && local.box.day > 0 ? local.box.day : seasonNowDay(), next: !local.box && local.seasonAt > 0 && A.boxDay(local.seasonAt, local.boxLast) >= seasonNowDay(),
        n: local.box ? local.box.n : 0, left: local.box ? local.box.left : 0, bids: local.box && local.box.bids ? local.box.bids.length : 0,
        top: local.box && local.box.bids && local.box.bids.length ? local.box.bids.slice().sort((p, q) => q.gold - p.gold || p.t - q.t)[0] : null, last: local.boxLast || null, wins: local.boxWins || [] }
        : { opens: Date.now() - 4.4 * A.DAY_MS, hours: 3, min: 10, extend: 2, at: Date.now(), day: 5, next: 0, n: 6, left: 84 * 60000, bids: 3, top: { name: 'Mirela', login: 'mirela', gold: 42 },
          last: SAMPLE_BOX_WINS[0], wins: SAMPLE_BOX_WINS });
      setQuests(has ? local.quests && Object.assign({ items: 35 }, local.quests) : { at: 1, until: Date.now() + 5.4 * 3600e3, items: 35, list: [{ id: 'chat', n: 10, text: 'Chat 10 times' }, { id: 'boss', n: 3, text: 'Beat 3 bosses' }, { id: 'ambush', n: 2, text: 'Beat 2 ambushes' }] });
      if (!has && chars.thunk) chars.thunk.quest = { at: 1, n: [10, 1, 0] };
      session = has ? local.session || null : { started: Date.now() - 2400000, last: Date.now() - 60000, who: { thunk: 1, mirela: 1, pip: 1 } };
      note(has ? 'Preview: showing heroes saved in this browser.' : 'Preview: sample heroes. Real heroes appear once the online backup is set up.');
    }
  } catch (e) {
    if (!Object.keys(chars).length) note('Hero data could not be loaded right now. It appears a few minutes after the first boss fight.');
  }
  loaded = true;
  settleWishes(); applyWishes(); redraw();
}
function redraw() {
  drawStats(); drawTrials(); drawDrops(); drawPlaces(); drawLog(); drawShop(); drawQuests();
  if (screen !== 'builder') render();
  freshItemMenu(); freshShopMenu(); duelLoaded(); altarLoaded(); enchLoaded(); if (tab === 'stable') drawStable();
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
  for (const b of document.querySelectorAll('.herobox')) b.classList.toggle('hidden', name !== 'hero');   // skills and mounts of the hero that is open, in boxes of their own
  const mine = !!me && name === 'hero' && current === findHero(me);   // looking at your own sheet
  $('design').classList.toggle('hidden', name === 'builder' || mine);
  $('mine').classList.toggle('hidden', !(tw || auth) || name === 'builder' || mine);
  $('mine').textContent = me ? (findHero(me) ? 'My hero' : 'Create my hero') : 'Show my hero';
  drawPlay(); drawTops(); drawShop(); drawQuests();
}

// ───────────────────────── inside Twitch ─────────────────────────
// A panel only learns who the viewer is after they agree to share their identity with it. Then it opens on their
// own hero, or on the designer when they have none yet. Without that it still works by typing a name.
function goMine() {
  const hit = findHero(me);
  if (hit) { $('who').value = chars[hit].name; note(''); return showHero(hit); }
  openBuilder('');
  note(`${meName || 'You'}: no hero yet. Design one here, then ${auth ? 'send' : 'paste'} the command from the last step in stream chat to create it.`);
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
// Hovering a gear slot with the mouse, or reaching it with the keyboard, shows the item in it: its picture and the
// same lines as the loot card. On a touch screen a tap opens the item menu, which shows the same.
let hov = null;   // { it, cls } while the box is up
// A Unique or an elemental Mythic wears its aura on the tooltip box (hovFx, over the text), not behind the little picture.
const hovBox = el('div', 'hovtip hidden'), hovArt = document.createElement('canvas'), hovTip = el('div', 'tip'), hovWrap = el('div', 'tipwrap'), hovFx = document.createElement('canvas');
hovArt.width = 176; hovArt.height = 176; hovBox.setAttribute('aria-hidden', 'true');   // the slot's own label already says it all
hovWrap.appendChild(hovTip); hovWrap.appendChild(hovFx); hovBox.appendChild(hovArt); hovBox.appendChild(hovWrap); document.body.appendChild(hovBox);
function showHover(box, it, d, spare) {
  hov = { it, cls: d.cls };
  A.fillTip(hovTip, A.itemLines(it, d.cls, d.level || 1, d));
  if (spare) hovTip.appendChild(el('div', 'tl more', `+${spare} more in the bag: click to choose`));
  hovBox.classList.remove('hidden');
  hovFx.classList.toggle('hidden', !A.hasAura(it));
  const r = box.getBoundingClientRect(), w = hovBox.offsetWidth, h = hovBox.offsetHeight, gap = 8;
  let x = r.right + gap;                                   // beside the slot: to its right, else to its left
  if (x + w > innerWidth - 4) x = r.left - gap - w;
  if (x < 4) x = Math.max(4, Math.min(innerWidth - w - 4, r.left + r.width / 2 - w / 2));   // no room on either side: above or below it
  let y = r.top + r.height / 2 - h / 2;
  if (x < r.right && x + w > r.left) y = r.top - gap - h >= 4 ? r.top - gap - h : r.bottom + gap;
  hovBox.style.left = Math.round(x) + 'px';
  hovBox.style.top = Math.round(Math.max(4, Math.min(innerHeight - h - 4, y))) + 'px';
}
function hideHover() { hov = null; hovBox.classList.add('hidden'); }
addEventListener('scroll', hideHover, true); addEventListener('resize', hideHover);
const wayMark = (b, f) => { if (onWay(f)) { b.classList.add('onway'); b.setAttribute('aria-label', (b.getAttribute('aria-label') || b.textContent) + '. On its way'); } return b; };   // a change the game has not confirmed yet
function slotBox(d, slot, open) {
  const it = d.gear[slot], box = el('button', 'slot' + (it ? '' : ' empty')), spare = A.itemsFor(d, slot).filter(x => !Object.values(d.gear).includes(x)).length;
  box.type = 'button'; box.setAttribute('aria-haspopup', 'dialog'); box.addEventListener('click', () => { hideHover(); open(); });
  const rar = it && A.RARITY[it.rarity], starter = A.starterName(d, slot);
  if (it) slotIcon(box, it, d.cls);
  else { box.appendChild(el('div', 'ic', A.ICONS[slot])); box.appendChild(el('div', 'lb', slot === 'shoulders' ? 'Shoulder' : A.SLOT_NAMES[slot])); }
  if (it) {
    box.appendChild(el('div', 'pw', String(A.itemLevel(it))));
    if (rar) box.style.boxShadow = `0 0 8px ${rar.color}66`;
    const E = A.enchOf(it); if (E) { box.classList.add('enchd'); box.style.setProperty('--ec', A.enchColor(E)); box.appendChild(el('div', 'ebadge', '✦')); }
  }
  let label = it ? `${it.name} — ${rar ? rar.name + ' ' : ''}${A.typeLabel(it)}, item level ${A.itemLevel(it)}, ${A.statLine(it, d.cls).replace(/ · /g, ', ')}`
    : A.SLOT_NAMES[slot] + ': ' + (starter ? starter + ' (starter)' : 'empty');
  if (spare) { box.appendChild(el('div', 'more', '+' + spare)); label += ` · ${spare} more in the bag`; }
  box.setAttribute('aria-label', label + '. Show the items for this slot');
  if (it) {   // the hover box takes the place of the browser's own tooltip
    box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showHover(box, it, d, spare); });
    box.addEventListener('pointerleave', hideHover);
    box.addEventListener('focus', () => { if (box.matches(':focus-visible')) showHover(box, it, d, spare); });
    box.addEventListener('blur', hideHover);
  } else box.title = label;
  return box;
}
function showHero(login, slot, focus) {
  hideHover();   // the slots are drawn again
  const list = heroesOf(login); if (!list.length) return showRoster();
  const h = list.find(x => x.n === slot) || list.find(x => x.on), d = h.d, inPlay = list.find(x => x.on);
  current = login; curSlot = h.n; shown = d; shownRide = rideOf(login);
  const K = A.CLASSES[d.cls], st = A.statsOf(d, false, chars[login]);   // the stable is the viewer's: it counts for every hero of theirs

  // every hero this viewer has; the one in play is marked Selected, and only one can be
  $('hcount').textContent = `${d.name}'s heroes · ${list.length} of ${Math.max(maxHeroes, list.length)}`;
  const strip = $('hlist'); strip.textContent = '';
  for (const x of list) {
    const C = A.CLASSES[x.d.cls], b = el('button', 'tile htile' + (x.n === h.n ? ' on' : '')); b.type = 'button';
    b.setAttribute('aria-pressed', x.n === h.n ? 'true' : 'false');
    b.setAttribute('aria-label', `Hero ${x.n + 1}: ${titleOf(x.d)}${x.on ? ', selected' : ''}`);
    b.appendChild(heroTile(x.d));
    const nm = el('b', '', C.name); nm.style.color = C.color; b.appendChild(nm);
    b.appendChild(el('small', '', `Lv ${x.d.level} ${A.RACES[x.d.race].name}`));
    b.appendChild(el('span', 'num', String(x.n + 1)));
    if (x.on && list.length > 1) b.appendChild(el('span', 'tag', 'Selected'));
    b.addEventListener('click', () => showHero(login, x.n, true));
    strip.appendChild(b);
    if (focus && x.n === h.n) setTimeout(() => b.focus(), 0);
  }
  if (list.length < maxHeroes) {
    const b = el('button', 'tile htile add'); b.type = 'button';
    b.appendChild(el('span', 'plus', '+')); b.appendChild(el('b', '', 'New hero'));
    b.appendChild(el('small', '', `${maxHeroes - list.length} free`));
    b.addEventListener('click', () => openBuilder(login, -1));
    strip.appendChild(b);
  }
  $('hstate').textContent = h.on ? 'Selected: this is the hero you play on stream.' : 'Not selected: this hero is resting.';
  $('hstate').classList.toggle('rest', !h.on);
  $('hstate').classList.toggle('hidden', list.length < 2);
  $('pick').classList.toggle('hidden', h.on);
  if (!h.on) {
    $('pcmd').value = '!hero ' + (h.n + 1);
    $('pcopy').textContent = 'Copy';
    $('phelp').textContent = `Paste it in chat as ${d.name}. Your ${A.RACES[inPlay.d.race].name} ${A.CLASSES[inPlay.d.cls].name} steps out and keeps its level and gear.`;
  }

  $('hname').textContent = d.name; $('hname').style.color = K.color;
  const tt = A.TITLES[chars[login].title]; $('httl').textContent = ''; if (tt) $('httl').appendChild(titleTag(tt)); $('httl').classList.toggle('hidden', !tt);   // a viewer's title, on every one of their heroes
  const seals = A.legacyOf(login); $('hseal').textContent = ''; for (const L of seals) $('hseal').appendChild(A.sealTag(L)); $('hseal').classList.toggle('hidden', !seals.length);
  $('hsub').textContent = (list.length > 1 ? `Hero ${h.n + 1} · ` : '') + titleOf(d);
  $('hgold').textContent = `🪙 ${fmt(A.goldOf(chars[login]))} gold${goldWay(login)}`;
  $('colL').textContent = ''; $('colR').textContent = ''; $('colM').textContent = '';
  for (const s of ['head', 'shoulders', 'back', 'chest', 'gloves', 'pet']) $('colL').appendChild(wayMark(slotBox(d, s, () => openItemMenu(login, h.n, s)), w => w.login === login && w.n === h.n && w.slot === s));
  for (const s of ['weapon', 'belt', 'legs', 'ring1', 'ring2', 'trinket']) $('colR').appendChild(wayMark(slotBox(d, s, () => openItemMenu(login, h.n, s)), w => w.login === login && w.n === h.n && w.slot === s));
  $('colM').appendChild(wayMark(slotBox(d, 'special', () => openItemMenu(login, h.n, 'special')), w => w.login === login && w.n === h.n && w.slot === 'special'));   // the class's own slot, under the hero

  const max = d.level >= A.MAX_LEVEL, need = A.xpNeed(d.level);
  $('xpbar').style.width = max ? '100%' : Math.min(100, 100 * (d.xp || 0) / need) + '%';
  $('xptext').textContent = max ? 'Max level' : `${d.xp || 0} / ${need} XP to level ${d.level + 1}`;

  const stats = $('stats'); stats.textContent = '';
  for (const [k, v] of [['Health', fmt(st.hp)], ['Damage', fmt(st.dmg)], ['Stamina', fmt(st.sta)], [A.STATS[st.stat], fmt(st.main)], ...(st.powerName ? [[st.powerName, (st.powerPct || 0) + '%']] : []), ['Crit chance', st.critPct + '%'], ['Crit damage', st.critDmgPct + '%'], ...(st.speedName ? [[st.speedName[0] + st.speedName.slice(1).toLowerCase(), st.speedPct + '%']] : []), ['Haste', st.hastePct + '%'], ['Hit', st.hitPct + '%'], ['Armour', st.armorPct + '%'], ...(st.set ? [['Raid set', `${A.RAID_SETS[st.set.id].word} ${st.set.n}/6`]] : []), ...(st.lset ? [['Hero set', `${A.LSETS[st.lset.id].word.replace(/'s$/, '')} ${st.lset.n}/4`]] : []), ['Item level', fmt(A.heroItemLevel(d))], ['Boss kills', fmt(d.kills || 0)], ['Duels won', fmt(d.duels || 0)], ['Brawls won', fmt(d.brawls || 0)], ['Raid clears', fmt(d.raids || 0)]]) {
    const row = el('div'); row.appendChild(el('span', '', k)); row.appendChild(el('b', '', v)); stats.appendChild(row);
  }
  drawSkills(login, h, list.length);
  const own = !!auth && login === me, foe = !!auth && !!chars[me] && login !== me;   // logged in: your own commands can be sent from here
  $('psend').classList.toggle('hidden', !own); $('sksend').classList.toggle('hidden', !own);
  $('psend').textContent = 'Send';
  $('joinbtn').classList.toggle('hidden', !(own && h.on));   // the hero in play can walk onto the stream from here
  $('duel').textContent = foe ? `Duel ${d.name}` : 'Duels';
  $('delhero').classList.toggle('hidden', !own);
  $('delhero').textContent = list.length > 1 ? `Delete hero ${h.n + 1}…` : 'Delete this hero…';
  show('hero');
  paintAll(performance.now());
}
// Deleting a hero: a big warning that says what goes with it, and nothing happens until DELETE is typed. Then the page
// sends !delhero <number> confirm, as typing it in chat would. The hero in play can go too (the next one takes over),
// and so can the only one, with the viewer's gold and mounts.
let delFor = null;   // { login, n }
function openDelete(login, n) {
  const list = heroesOf(login), h = list.find(x => x.n === n); if (!h) return;
  const d = h.d, c = chars[login], last = list.length === 1, next = list.find(x => !x.on && x.n !== n);
  delFor = { login, n };
  $('delmtitle').textContent = last ? 'Delete your hero?' : `Delete hero ${n + 1}?`;
  $('delmwhat').textContent = `${d.name}'s ${titleOf(d)}`; $('delmwhat').style.color = A.CLASSES[d.cls].color;
  const worn = Object.values(d.gear || {}).filter(Boolean).length, bag = (d.bag || []).length, gold = A.goldOf(c), mounts = (Array.isArray(c.mounts) ? c.mounts : []).length;
  const lines = [`Level ${d.level} and all its experience`, `Every item it has: ${worn} worn and ${bag} in the bag`, 'Its skills and its look'];
  if (last) lines.push(`Your gold (${fmt(gold)}) and your ${mounts} ${mounts === 1 ? 'mount' : 'mounts'}: this is your only hero`);
  else if (h.on && next) lines.push(`Hero ${next.n + 1}, your ${titleOf(next.d)}, becomes the hero you play`);
  const ul = $('delmlist'); ul.textContent = ''; for (const t of lines) ul.appendChild(el('li', '', t));
  $('delmtype').value = ''; $('delmgo').disabled = true; $('delmnote').textContent = '';
  $('delmenu').showModal(); setTimeout(() => $('delmtype').focus(), 0);
}
$('delhero').addEventListener('click', () => { if (current && curSlot != null) openDelete(current, curSlot); });
$('delmtype').addEventListener('input', () => { $('delmgo').disabled = $('delmtype').value.trim().toUpperCase() !== 'DELETE'; });
$('delmtype').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('delmgo').disabled) $('delmgo').click(); });
$('delmgo').addEventListener('click', () => {
  if (!delFor || !auth || delFor.login !== me) return;
  const n = delFor.n + 1;
  say([`!delhero ${n} confirm`, `!deletehero ${n} confirm`], () => { $('delmenu').close(); refreshSoon(); });
});
$('delmclose').addEventListener('click', () => $('delmenu').close());
$('delmenu').addEventListener('click', e => { if (e.target === $('delmenu')) $('delmenu').close(); });

// The item menu: every item the hero has for the slot that was tapped. The best is worn unless the viewer chose
// another; tapping one shows it, and gives the chat command that puts it on, because only chat proves who is asking.
let itOpen = null;   // { login, n, slot, item }
// Items whose !sell went out from this page. The game confirms a sale with its next save; one that is still here when
// the wait is over (see wishes) was not sold and can be sold again.
const isSelling = it => !!it.id && onWay(w => w.sell === it.id);
let sellSure = '';   // the id of the Epic or better item whose Sell was pressed once
// An item's icon fills its slot, frame and all; heroCls: the class whose colours the armour is shown in.
function slotIcon(box, it, heroCls) { box.classList.add('icon'); box.appendChild(A.iconEl(it, heroCls, 50, 'ic icon')); }
function itemTile(it, cls, heroCls) {
  const rar = A.RARITY[it.rarity], b = el('button', 'slot ' + cls); b.type = 'button';
  const C = Array.isArray(it.classes) ? it.classes : [];   // the preview's sample items have none
  slotIcon(b, it, heroCls && (C.includes(heroCls) || !C.length) ? heroCls : C[0]);
  b.appendChild(el('div', 'pw', String(A.itemLevel(it))));
  if (rar) b.style.boxShadow = `0 0 8px ${rar.color}66`;
  return b;
}
function openItemMenu(login, n, slot) {
  const h = heroesOf(login).find(x => x.n === n); if (!h) return;
  itOpen = { login, n, slot, item: h.d.gear[slot] || A.itemsFor(h.d, slot)[0] || null }; sellSure = '';
  drawItemMenu(true);
  const dlg = $('itmenu');
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  dlg.scrollTop = 0;
  const on = dlg.querySelector('.slot.on') || $('itmclose'); on.focus();
}
// New data arrived while the menu is open: show it, with the same item picked if the hero still has it.
function freshItemMenu() {
  if (!itOpen || !$('itmenu').open) return;
  const h = heroesOf(itOpen.login).find(x => x.n === itOpen.n); if (!h) return $('itmenu').close();
  const all = A.itemsFor(h.d, itOpen.slot), was = itOpen.item, inGrid = $('itmgrid').contains(document.activeElement);
  itOpen.item = (was && all.find(x => (was.id ? x.id === was.id : A.itemKey(x) === A.itemKey(was)))) || h.d.gear[itOpen.slot] || all[0] || null;
  drawItemMenu();
  if (inGrid) ($('itmgrid').querySelector('.slot.on') || $('itmclose')).focus();
}
function drawItemMenu() {
  const { login, n, slot } = itOpen, list = heroesOf(login), h = list.find(x => x.n === n); if (!h) return;
  const d = h.d, kind = slot.replace(/\d$/, ''), ring = kind === 'ring', all = A.itemsFor(d, slot), worn = d.gear[slot];
  const other = ring ? d.gear[slot === 'ring1' ? 'ring2' : 'ring1'] : null, own = !!auth && login === me;
  $('itmtitle').textContent = A.SLOT_NAMES[slot] + (ring ? ' ' + slot.slice(-1) : '') + ' · ' + all.length + (all.length === 1 ? ' item' : ' items');
  $('itmhelp').textContent = !all.length && slot === 'pet' ? 'No pet yet. Pets are the rarest loot.'
    : !all.length && slot === 'special' ? `No special item yet. The ${A.CLASSES[d.cls].name} uses ${A.SPECIAL_CLASS[d.cls].many}.`
    : !all.length ? 'Nothing for this slot yet.'
    : all.length === 1 ? 'The only item for this slot.'
    : own ? 'Tap one to see it, wear it or sell it.' : 'Tap one to see it.';
  const grid = $('itmgrid'); grid.textContent = '';
  for (const it of all) {
    const gone = it !== worn && it !== other && isSelling(it), b = itemTile(it, (it === itOpen.item ? 'on' : '') + (it === worn ? ' worn' : '') + (gone ? ' selling' : ''), d.cls);
    b.setAttribute('aria-pressed', it === itOpen.item ? 'true' : 'false');
    b.setAttribute('aria-label', `${it.name}, item level ${A.itemLevel(it)}${it === worn ? ', worn' : it === other ? ', worn as the other ring' : gone ? ', being sold' : ''}`);
    if (it === worn) b.appendChild(el('div', 'lb', 'Worn')); else if (it === other) b.appendChild(el('div', 'lb', 'Ring ' + (slot === 'ring1' ? 2 : 1)));
    else if (gone) b.appendChild(el('div', 'lb', 'Selling'));
    else if ((d.level || 1) < A.itemReq(it)) b.appendChild(el('div', 'lb wait', 'Lv ' + A.itemReq(it)));
    b.addEventListener('click', () => { itOpen.item = it; sellSure = ''; drawItemMenu(); const again = $('itmgrid').querySelector('.slot.on'); if (again) again.focus(); });
    grid.appendChild(b);
  }
  const it = itOpen.item;
  $('itmone').classList.toggle('hidden', !it);
  $('itmpick').classList.add('hidden'); $('itmsell').classList.add('hidden');
  if (!it) return;
  if (it !== worn && it !== other) drawSell(it, d, own);
  const lv = A.itemLevel(it), req = A.itemReq(it), low = (d.level || 1) < req && it !== worn && it !== other;
  A.fillTip($('itmtip'), A.itemLines(it, d.cls, d.level || 1, d));
  const diff = worn && it !== worn ? lv - A.itemLevel(worn) : 0;
  $('itmdiff').textContent = it === worn ? 'This is what the hero wears here.' : it === other ? 'Worn as the other ring. Putting it here swaps the two rings.'
    : !worn ? 'This slot is empty.' : slot === 'pet' || slot === 'special' ? `Worn now: ${worn.name} (${A.statLine(worn, d.cls)}).` : diff ? `Item level ${diff > 0 ? '+' + diff : '−' + -diff} against the worn ${worn.name}.` : `The same item level as the worn ${worn.name}.`;
  $('itmdiff').className = 'df' + (diff > 0 ? ' up' : diff < 0 ? ' down' : '');
  if (low) { $('itmdiff').className = 'df down'; $('itmdiff').textContent = `This hero is level ${d.level || 1}. The item waits in the bag until level ${req}, and is then put on if it is the best.`; }
  if (it === worn || low || (it !== other && isSelling(it))) return;
  $('itmpick').classList.remove('hidden');
  $('itmlabel').textContent = own ? 'To wear it, send this to stream chat' : `To wear it, paste this in stream chat as ${d.name}`;
  const ready = !!it.id;
  $('itmcmd').value = ready ? '!wear ' + it.id + (ring ? ' ' + slot.slice(-1) : '') : '';
  $('itmcmd').placeholder = ready ? '' : 'Ready after the game\'s next save';
  $('itmcopy').textContent = 'Copy'; $('itmcopy').disabled = !ready;
  $('itmsend').textContent = 'Send'; $('itmsend').disabled = !ready; $('itmsend').classList.toggle('hidden', !own);
  $('itmwhen').textContent = 'During a fight it goes on when the fight is over.';
}
// Selling a spare item: one button for a logged-in owner, the command to paste for everyone else.
function drawSell(it, d, own) {
  const price = A.sellPrice(it), wait = isSelling(it), ready = !!it.id, go = $('itmsgo'), sure = sellSure === it.id && ready && !wait;
  $('itmsell').classList.remove('hidden');
  $('itmsbox').classList.toggle('hidden', own); go.classList.toggle('hidden', !own); $('itmslabel').classList.toggle('hidden', own);
  $('itmslabel').textContent = `To sell it for ${price} gold, paste this in stream chat as ${d.name}`;
  $('itmscmd').value = ready ? '!sell ' + it.id : ''; $('itmscmd').placeholder = ready ? '' : 'Ready after the game\'s next save';
  $('itmscopy').textContent = 'Copy'; $('itmscopy').disabled = !ready;
  go.disabled = !ready || wait; go.classList.toggle('sure', sure);
  go.textContent = wait ? `Selling for ${price} gold…` : sure ? `Really sell it for ${price} gold?` : `Sell for ${price} gold`;
  $('itmsnote').textContent = wait ? 'Sent. The gold is counted here already; the item goes when the game has taken it.' : sure ? 'Press again to sell. A sold item is gone for good.' : 'A sold item is gone for good.';
}
// A skill's picture on a canvas of its own, px wide on the page.
function skillIcon(id, px) {
  const c = document.createElement('canvas'), k = Math.max(2, Math.ceil(window.devicePixelRatio || 1));
  c.width = c.height = px * k; c.style.width = c.style.height = px + 'px'; c.setAttribute('aria-hidden', 'true');
  A.drawSkillIcon(c.getContext('2d'), id, px * k);
  return c;
}
// The hero's two skill slots. Tapping one opens the skill menu for that slot. A changed pick gives a command under
// the slots that sets it in chat, because only chat proves who is asking.
let skOpen = null;   // what the slots show: { login, h, count }
let skAct = '';      // the ones in use when they were last drawn
function drawSkills(login, h, count) {
  const d = h.d, key = login + ':' + h.n, all = A.skillList(d), act = A.activeSkills(d).map(S => S.id), K = A.CLASSES[d.cls], n = A.skillSlots(d), nw = n === 3 ? 'three' : 'two';
  if (skKey !== key || skPick.join() === skAct) { skKey = key; skPick = act.slice(); }   // another hero, or nothing was changed here: show what is in use now
  skAct = act.join();
  skPick = skPick.filter(id => all.some(S => S.id === id && S.open));
  skPick = skPick.slice(0, n);
  for (const id of act) if (skPick.length < n && !skPick.includes(id)) skPick.push(id);
  skOpen = { login, h, count };
  const box = $('skills'); box.textContent = '';
  $('sktitle').textContent = `${chars[login].name}'s skills`;
  skPick.forEach((id, i) => {
    const S = all.find(x => x.id === id), b = el('button', 'skslot'); b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-label', `Skill slot ${i + 1}: ${S.name}. Change it`); b.title = S.text;
    const ic = el('span', 'ic'); ic.appendChild(skillIcon(S.id, 64)); b.appendChild(ic);
    const nm = el('b', '', S.name); nm.style.color = K.color; b.appendChild(nm);
    b.appendChild(el('small', '', `Ready every ${S.cd} s`));
    b.addEventListener('click', () => openSkillMenu(i));
    box.appendChild(b);
  });
  if (n < 3) {   // the third slot comes with all six pieces of a raid set
    const b = el('div', 'skslot locked'), s = A.setOf(d); b.title = 'A third skill slot: wear all six pieces of a raid set. The last boss of a raid drops them.';
    b.appendChild(el('span', 'ic', '🔒')); b.appendChild(el('b', '', 'Third slot'));
    b.appendChild(el('small', '', s ? `Raid set ${s.n}/6` : '6-piece raid set')); box.appendChild(b);
  }
  const same = skPick.join() === act.join(), nums = skPick.map(id => all.find(S => S.id === id).n);
  $('skhint').textContent = same && onWay(w => w.login === login && w.n === h.n && w.skills) ? '⏳ On its way. During a fight it works from the next one.' : same ? (A.autoSkills(d) ? 'Picked by the game. ' : '') + 'Tap a slot to change it.'
    : `Paste this in chat as ${d.name}. During a fight it works from the next one.`;
  $('skpick').classList.toggle('hidden', same);
  if (!same) { $('skcmd').value = '!skills ' + nums.join(' ') + (h.on || count < 2 ? '' : ' hero' + (h.n + 1)); $('skcopy').textContent = 'Copy'; $('sksend').textContent = 'Send'; }
}
// Mounts belong to the viewer, like the gold: the record of the hero in play holds them, and every hero of theirs
// rides the one picked (d.mount) between fights. Tapping a mount gives the chat command for it.
const mountsOf = login => { const c = chars[login]; return Array.isArray(c && c.mounts) ? c.mounts.filter(k => A.MOUNTS[k]) : []; };
const rideOf = login => { const c = chars[login], id = c && c.mount; return id && A.MOUNTS[id] && mountsOf(login).includes(id) ? A.MOUNTS[id] : null; };
const mountPrice = M => Math.max(1, Math.round(M.cost * mountCost / 100));
const mountDropPct = 1;   // the game's CFG.mountDrop: the chance in % a boss mount drops
function mountArt(M, trim) {
  const cv = document.createElement('canvas'), w = 140, h = 96; cv.width = w; cv.height = h; cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d'), s = Math.min(0.8, 0.88 / (M.z || 1)); ctx.translate(w / 2 - 2, h - 6); ctx.scale(s, s);   // the big ones a little smaller, to fit
  A.drawMount(ctx, M, 'back', 0, false, 1, trim); A.drawMount(ctx, M, 'front', 0, false, 1, trim);
  return cv;
}
const titleTag = T => el('span', 'tf tf' + T.tier, T.name);   // a viewer's title in its frame (the same four as on stream)
// The skill menu: all seven skills of the class, to read and to put in the slot that was tapped.
function openSkillMenu(slot) {
  const { login, h, count } = skOpen, d = h.d, all = A.skillList(d), K = A.CLASSES[d.cls], dlg = $('skmenu');
  $('skmtitle').textContent = `Skill slot ${slot + 1}`;
  $('skmhelp').textContent = 'Tap a skill to put it in this slot.';
  const box = $('skmlist'); box.textContent = '';
  let first = null;
  for (const S of all) {
    const here = skPick[slot] === S.id, other = skPick.indexOf(S.id), there = other >= 0 && !here;
    const b = el('button', 'sk' + (here ? ' on' : '') + (S.open ? '' : ' locked')); b.type = 'button';
    b.setAttribute('aria-pressed', here ? 'true' : 'false'); if (!S.open) b.setAttribute('aria-disabled', 'true');
    b.appendChild(skillIcon(S.id, 44));
    const mid = el('span'), nm = el('b', '', S.name); nm.style.color = K.color; mid.appendChild(nm);
    mid.appendChild(el('small', '', `Ready every ${S.cd} s · grows with ${A.skillStat(S, d.cls)}`));
    mid.appendChild(el('span', 'tx', S.text));
    if (!S.open) mid.appendChild(el('span', 'lock', '🔒 ' + S.need));
    else if (here) mid.appendChild(el('span', 'now', 'In this slot'));
    else if (there) mid.appendChild(el('span', 'now', `In slot ${other + 1} · tapping swaps the two`));
    b.appendChild(mid);
    b.addEventListener('click', () => {
      if (!S.open) return;
      if (there) skPick[other] = skPick[slot];   // the two skills change places
      skPick[slot] = S.id;
      dlg.close();
      drawSkills(login, h, count);
      const again = $('skills').children[slot]; if (again) again.focus();
    });
    box.appendChild(b);
    if (here) first = b;
  }
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  dlg.scrollTop = 0;
  if (first) first.focus();
}
function showRoster() {
  current = '';
  const box = $('roster'); box.textContent = '';
  const all = Object.keys(chars).map(k => ({ k, d: chars[k], p: A.heroItemLevel(chars[k]) })).sort((a, b) => b.p - a.p || b.d.level - a.d.level || a.d.name.localeCompare(b.d.name));
  box.appendChild(el('h2', '', all.length ? `Heroes of the realm (${all.length})` : 'Heroes of the realm'));
  if (!all.length) {
    const m = box.appendChild(el('div', 'emptymsg', 'No heroes yet. Design one above, or type !join <race> <male/female> <class> in chat. ')), a = el('a', '', 'Last season\'s heroes are in the Hall of Fame.');
    a.href = $('hall').href; m.appendChild(a);   // a new season starts empty: the old heroes stay there
  }
  all.slice(0, 100).forEach((h, i) => {
    const K = A.CLASSES[h.d.cls], row = el('button', 'row'); row.type = 'button';
    row.appendChild(el('span', 'rk', String(i + 1)));
    const nm = el('span', 'rn', h.d.name); nm.style.color = K.color;
    const count = heroesOf(h.k).length;
    nm.appendChild(el('span', 'rs', titleOf(h.d) + (count > 1 ? ` · ${count} heroes` : '')));
    row.appendChild(nm);
    const pw = el('span', 'rp', String(h.p)); pw.appendChild(el('small', '', 'item level')); row.appendChild(pw);
    row.addEventListener('click', () => showHero(h.k));
    box.appendChild(row);
  });
  show('roster');
}
let newSince = 0, newFor = '';   // a new hero was just sent to chat: how many heroes that viewer (newFor) had then
function render() {
  if (current && chars[current]) {
    // the hero made a moment ago has arrived: it is the selected one now, so show it
    if (newSince && current === newFor && heroesOf(current).length > newSince) { newSince = 0; return showHero(current); }
    return showHero(current, curSlot);
  }
  const hit = remembered();
  if (hit) { $('who').value = chars[hit].name; showHero(hit); }
  else if (me && !offered) { offered = true; goMine(); }   // a viewer Twitch knows, with no hero: straight to the designer, once
  else showRoster();
}

// ───────────────────────── statistics ─────────────────────────
// Two panels beside the hero sheet (under it on a narrow screen): every hero ever made, by class, and the classes
// viewers play in the current stream session. The game lists who has been on screen since the session began; a
// session ends when nobody has been seen for three hours.
const SESSION_GAP = 3 * 3600e3;
function classBars(box, counts) {
  const n = k => counts[k] || 0, max = Math.max(1, ...A.CLASS_KEYS.map(n)), list = el('div', 'bars');
  for (const k of A.CLASS_KEYS.slice().sort((p, q) => n(q) - n(p))) {
    const C = A.CLASSES[k], row = el('div', 'bar' + (n(k) ? '' : ' zero'));
    const nm = el('span', 'bn', C.name); nm.style.color = C.color; row.appendChild(nm);
    const track = el('span', 'bt'), fill = el('i'); fill.style.width = 100 * n(k) / max + '%'; fill.style.background = C.color; track.appendChild(fill); row.appendChild(track);
    row.appendChild(el('b', '', String(n(k))));
    list.appendChild(row);
  }
  box.appendChild(list);
}
function drawStats() {
  const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
  const made = {}, logins = Object.keys(chars); let total = 0;
  for (const k of logins) for (const h of heroesOf(k)) { made[h.d.cls] = (made[h.d.cls] || 0) + 1; total++; }
  const a = $('stmade'); a.textContent = '';
  a.appendChild(el('h2', '', 'Heroes created'));
  a.appendChild(el('p', 'dim', total ? `${count(total, 'hero', 'heroes')} by ${count(logins.length, 'viewer', 'viewers')}.` : 'No heroes yet.'));
  if (total) classBars(a, made);

  const b = $('stnow'); b.textContent = '';
  const who = session && session.who && typeof session.who === 'object' ? Object.keys(session.who).filter(k => chars[k]) : [];
  const live = who.length > 0 && Date.now() - (session.last || 0) < SESSION_GAP;
  b.appendChild(el('h2', '', live || !who.length ? 'This session' : 'Last session'));
  if (!who.length) b.appendChild(el('p', 'dim', 'Nobody has played yet.'));
  else {
    const now = {}, at = new Date(session.started || session.last);
    for (const k of who) now[chars[k].cls] = (now[chars[k].cls] || 0) + 1;
    b.appendChild(el('p', 'dim', live
      ? `${count(who.length, 'hero', 'heroes')} since ${at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
      : `${count(who.length, 'hero', 'heroes')} on ${at.toLocaleDateString([], { day: 'numeric', month: 'long' })}.`));
    classBars(b, now);
  }
  $('side').classList.remove('hidden');
}
// ───────────────────────── daily quests ─────────────────────────
// The same for every viewer. The bars show how far the viewer looking at the page is: the one logged in, else the one
// whose name was searched for last.
function setQuests(q) { quests = q && q.until > 0 && Array.isArray(q.list) ? Object.assign({}, q, { list: q.list.filter(x => x && typeof x.text === 'string' && x.n > 0) }) : null; }
function drawQuests() {
  const on = !!quests && quests.list.length > 0, box = $('qlist'); $('quests').classList.toggle('hidden', !on); if (!on) return;
  const d = chars[shopper()], left = quests.until - Date.now(), p = d && d.quest && d.quest.at === quests.at && Array.isArray(d.quest.n) ? d.quest.n : [], m = Math.ceil(left / 60000);
  const item = Math.max(0, Math.min(100, +quests.items || 0)), what = item >= 100 ? 'an item' : item > 0 ? 'gold or an item' : 'gold';
  box.textContent = ''; box.classList.toggle('hidden', left <= 0);
  $('qwhen').textContent = left <= 0 ? 'New quests come when the game runs next.' : `Reward: ${what}. New quests in ${m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`}.`;
  let done = 0;
  quests.list.forEach((q, i) => {
    const n = Math.max(0, Math.min(q.n, Math.floor(+p[i]) || 0)), full = d && n >= q.n, row = el('div', 'quest' + (full ? ' done' : '')), top = el('div'); if (full) done++;
    top.appendChild(el('span', '', q.text)); if (d) top.appendChild(el('b', '', full ? '✔ Done' : `${n} / ${q.n}`)); row.appendChild(top);
    if (d) { const bar = el('span', 'qb'), f = el('i'); f.style.width = 100 * n / q.n + '%'; bar.appendChild(f); row.appendChild(bar); }
    box.appendChild(row);
  });
  const name = me ? 'You are' : d ? d.name + ' is' : '', note = left <= 0 ? '' : !d ? 'Open your hero to see your progress.' : done === quests.list.length ? `${name} done for today.` : '';
  $('qnote').textContent = note; $('qnote').classList.toggle('hidden', !note);
}
setInterval(drawQuests, 30000);
// ───────────────────────── the shop ─────────────────────────
// The Shop tab. The same items for every viewer: the counter's A.SHOP_FREE for everyone, then the back room's, one place
// for each of A.SHOP_KEYS, open to a viewer who has that key. What it sells grows with the season (A.SHOP_SEASON), and
// from day A.MBOX.day of the season the Mystery Box is up too. The game fills the shop, sells each item once and says
// who bought it; the page shows it and sends !buy <code> and !box <gold>. Like everything here it is judged by the
// viewer's hero in play, because that is the hero a bought item goes to: the logged-in viewer's, else the one whose
// name was searched for last.
const isBuying = it => onWay(w => w.buy === it.id);   // its !buy went out from this page
let shOpen = null;   // the item in the open shop window
let season = null;   // the season, as the game last reported it: { at: when it started, day: its days with a stream so far }
let mbox = null;     // the Mystery Box, as the game last reported it (boxData in game.js): { opens, hours, min, extend, at, n, left, bids, top, last }
function setShop(s) { shop = s && s.at > 0 && s.minutes > 0 && Array.isArray(s.items) ? Object.assign({}, s, { items: s.items.filter(x => x && typeof x === 'object' && x.id && (x.sold || (A.RARITY[x.rarity] && Array.isArray(x.classes) && x.name)) ) }) : null; }
function setSeason(s) { season = s && s.at > 0 ? s : null; }
function setBox(b) { mbox = b && b.opens > 0 && b.at > 0 ? b : null; }
// Only days with a stream count (A.streamDay): the game says which day it is. A save from before that counted the calendar.
const seasonNowDay = () => (season && Array.isArray(season.days) ? A.streamDay(season.at, season.days) : A.seasonDay(season ? season.at : 0, Date.now()));
const streamsTo = day => { const n = day - seasonNowDay(); return n <= 1 ? 'next stream' : `in ${n} streams`; };   // how far off a day of the season is
// the odds bar over the sign: the running box's odds (it keeps those of the day it opened), else the next box's
function drawOdds(day, label) {
  const box = $('mboxodds'); box.textContent = '';
  const odds = A.boxOdds(day), keys = Object.keys(odds).filter(k => odds[k] > 0 && A.RARITY[k]);
  const head = el('div', 'ohead'); head.appendChild(el('b', '', label));
  head.appendChild(el('span', '', day >= A.MBOX.full ? 'The best odds of the season' : `Day ${day} of the season · better every stream`)); box.appendChild(head);
  const bar = el('div', 'obar'); bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', keys.map(k => `${A.RARITY[k].name} ${odds[k]}%`).join(', '));
  for (const k of keys) {
    const s = el('div', 'oseg', odds[k] >= 8 ? odds[k] + '%' : ''); s.style.flex = `0 0 ${odds[k]}%`; s.style.backgroundColor = A.RARITY[k].color;
    s.title = `${A.RARITY[k].name}: ${odds[k]}%`; bar.appendChild(s);
  }
  box.appendChild(bar);
  const keyRow = el('div', 'okeys'); keyRow.setAttribute('aria-hidden', 'true');
  for (const k of keys) {
    const e = el('span', 'okey'), dot = el('i'); dot.style.background = A.RARITY[k].color; e.style.setProperty('--c', A.RARITY[k].color);
    e.appendChild(dot); e.appendChild(document.createTextNode(A.RARITY[k].name + ' ')); e.appendChild(el('b', '', odds[k] + '%')); keyRow.appendChild(e);
  }
  box.appendChild(keyRow);
}
const shopLeft = () => shop.at + shop.minutes * 60000 - Date.now();   // ms until the next items
const shopShut = () => shopLeft() < -300000;   // the game fills it on time while it runs; well past that, it is not running
const shopper = () => (me ? findHero(me) : remembered());
const worn = (d, it) => A.slotsFor(it).map(s => d.gear[s]).filter(Boolean);
const shopFree = () => (shop && shop.free > 0 ? shop.free : A.SHOP_FREE);
const shopKeyFor = it => { const i = shop ? shop.items.findIndex(x => x.id === it.id) : -1; return i >= shopFree() ? A.SHOP_KEYS[i - shopFree()] || null : null; };   // the key its place needs
const hm = ms => { const m = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return d ? `${d} ${d === 1 ? 'day' : 'days'}${h ? ` ${h} h` : ''}` : m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
// Why this viewer cannot buy the item, or ''.
const coinEl = () => { const c = el('i', 'coin'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'gold'); return c; };
const goldEl = (n, cls) => { const b = el('b', cls || 'gold', fmt(n) + ' '); b.appendChild(coinEl()); return b; };   // "42 (coin)"
function shopNo(it, k) {
  const d = chars[k], K = shopKeyFor(it);
  if (!d) return K ? `${K.icon} ${K.name} needs its key: ${K.text.toLowerCase()}.` : '';
  const price = A.buyPrice(it), gold = A.goldOf(d);
  if (K && !A.shopKeyHas(d, K)) return `${K.icon} ${K.name} needs its key: ${K.text.toLowerCase()}. ${me ? 'You are' : d.name + ' is'} at ${fmt(A.shopKeyCount(d, K))} of ${fmt(K.n)}.`;
  if (!it.classes.includes(d.cls)) {
    const h = heroesOf(k).find(x => !x.on && it.classes.includes(x.d.cls));
    return `A ${A.CLASSES[d.cls].name} can't use this.` + (h ? ` Hero ${h.n + 1}, the ${A.CLASSES[h.d.cls].name}, can: select that hero first.` : '');
  }
  const own = A.ownedCopy(d, it); if (own && A.baseLevel(own) >= A.baseLevel(it)) return 'This hero already has this item.';
  if (gold < price) return `It costs ${price} gold and ${me ? 'you have' : d.name + ' has'} ${gold}.`;
  if (shop.bag && (d.bag || []).filter(x => x && x.slot === it.slot).length >= shop.bag) return 'The bag is full for this slot. Sell a spare item first.';
  return '';
}
function shopTime() {
  const shut = shopShut(), m = Math.ceil(shopLeft() / 60000);
  const lab = shut ? 'Closed until' : 'New wares in', val = shut ? 'the next stream' : m > 1 ? `${m} min` : m === 1 ? '1 min' : 'any moment';
  if ($('shopwhenl').textContent !== lab) $('shopwhenl').textContent = lab;
  if ($('shopwhen').textContent !== val) $('shopwhen').textContent = val;
  const say = shopTalk(); if ($('shopsay').textContent !== say) $('shopsay').textContent = say;
}
function drawShop() {
  drawSeason(); drawBox();
  $('shopoff').classList.toggle('hidden', !!shop);
  for (const id of ['shopfront', 'shopback']) $(id).parentNode.classList.toggle('hidden', !shop);
  if (!shop) { $('shopwhenl').textContent = 'Closed until'; $('shopwhen').textContent = 'the next stream'; $('shopsay').textContent = shopTalk(); $('shopgold').classList.add('hidden'); return; }
  shopTime();
  const page = $('shoptab'), had = page.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement.dataset.id : '', k = shopper(), d = chars[k], free = shopFree();
  const rows = [['shopfront', shop.items.slice(0, free), Array(free).fill(null)], ['shopback', shop.items.slice(free, free + A.SHOP_KEYS.length), A.SHOP_KEYS]];
  for (const [id, list, keys] of rows) {
    const row = $(id); row.classList.toggle('shut', shopShut());
    keys.forEach((K, i) => {
      const card = shopCard(list[i], K, d, k), old = row.children[i], sig = card.outerHTML;
      if (old && old.dataset.sig === sig) return;
      card.dataset.sig = sig;
      for (const x of card.querySelectorAll('.slot.ware, .glow')) x.style.animationDelay = -((performance.now() + i * 1100) % 3200) + 'ms';
      if (old) row.replaceChild(card, old); else row.appendChild(card);
    });
    while (row.children.length > keys.length) row.lastChild.remove();
  }
  if (had) { const b = [...page.querySelectorAll('button')].find(x => x.dataset.id === had); if (b) b.focus(); }
  const g = $('shopgold'); g.textContent = ''; g.classList.toggle('hidden', !d);
  if (d) { g.appendChild(el('span', 'ic', '👛')); g.appendChild(el('small', '', me ? 'Your purse' : `${d.name}'s purse`)); g.appendChild(goldEl(A.goldOf(d), '')); if (goldWay(shopper())) { const w = el('small', '', '⏳'); w.title = 'On its way'; g.appendChild(w); } }
}
// One place in the shop: an alcove with its item on a stand, the price on a tag and the name on a plate. In the back
// room it is a cabinet: barred and padlocked without its key, with a note pinned over it saying how to get the key.
function shopCard(it, K, d, k) {
  const has = !K || A.shopKeyHas(d, K), R = it && !it.sold ? A.RARITY[it.rarity] : null;
  const card = el('div', 'niche' + (K ? ' cabinet' : '') + (has ? '' : ' locked') + (it && it.sold ? ' gone' : '') + (!it ? ' empty' : ''));
  if (R) card.style.setProperty('--rc', R.color);
  if (K) {
    const kb = el('div', 'keynote' + (has ? ' got' : '')), n = d ? A.shopKeyCount(d, K) : 0;
    kb.appendChild(el('b', '', `${has ? K.icon : '🔒'} ${K.name}`));
    kb.appendChild(el('span', '', has ? `${me ? 'Your' : d.name + '\'s'} key fits.` : d ? `${K.text}: ${fmt(Math.min(n, K.n))} / ${fmt(K.n)}` : `${K.text} to open it.`));
    if (!has && d) { const bar = el('i', 'keybar'); bar.appendChild(el('i')).style.width = Math.min(100, n / K.n * 100) + '%'; kb.appendChild(bar); }
    card.appendChild(kb);
  }
  const box = el('div', 'alcove'); card.appendChild(box);
  box.appendChild(el('div', 'glow')); box.appendChild(el('div', 'stand'));
  const plate = el(it && !it.sold ? 'button' : 'div', 'plate');
  if (!it) { box.appendChild(el('div', 'nothing', '…')); plate.appendChild(el('b', '', 'Nothing yet')); plate.appendChild(el('span', '', 'New wares soon')); }
  else if (it.sold) {
    const stamp = el('div', 'stamp', 'SOLD'); box.appendChild(stamp);
    plate.appendChild(el('b', '', 'Sold')); plate.appendChild(el('span', '', 'to ' + it.sold));
  } else {
    const no = shopNo(it, k), price = A.buyPrice(it), b = itemTile(it, 'ware' + (no ? ' no' : '') + (isBuying(it) ? ' selling' : ''), d && d.cls);
    b.dataset.id = it.id; b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('aria-label', `${it.name}, ${R.name} ${A.typeLabel(it)}, item level ${A.itemLevel(it)}, ${price} gold${isBuying(it) ? ', being bought' : ''}${has ? '' : ', locked'}`);
    const cls = d && it.classes.includes(d.cls) ? d : { cls: it.classes[0], level: d ? d.level : 99 };
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showHover(b, it, cls); });
    b.addEventListener('pointerleave', hideHover);
    b.addEventListener('click', () => openShopMenu(it));
    box.appendChild(b);
    const tag = el('div', 'tag' + (d && A.goldOf(d) < price ? ' short' : '')); tag.appendChild(isBuying(it) ? el('b', '', '…') : goldEl(price, ''));
    box.appendChild(tag);
    plate.type = 'button'; plate.tabIndex = -1; plate.addEventListener('click', () => openShopMenu(it));
    plate.appendChild(el('b', '', it.name)).style.color = R.color;
  }
  if (!has) { box.appendChild(el('div', 'bars')); box.appendChild(el('div', 'padlock', '🔒')); }
  card.appendChild(plate);
  return card;
}
// The season's road: what the shop sells from which day, and the day the Mystery Box opens.
function drawSeason() {
  const box = $('shopseason'); box.textContent = ''; box.parentNode.classList.toggle('hidden', !season); if (!season) return;
  const day = seasonNowDay(), steps = A.SHOP_SEASON.map((S, i) => {
    const top = A.tierTop(S), first = !i;
    return { day: S.day, text: first ? Object.keys(S.odds).map(r => A.RARITY[r].name).join(' & ') : `+ ${A.RARITY[top].name}`, color: A.RARITY[top].color };
  });
  if (mbox) steps.push({ day: A.MBOX.day, text: '🎁 Mystery Box', color: '#d9a6ff' });
  steps.sort((p, q) => p.day - q.day);
  const now = el('div', 'sday'); now.appendChild(el('small', '', 'Season')); now.appendChild(el('b', '', `Day ${day}`)); now.title = 'Only days with a stream on count'; box.appendChild(now);
  for (const s of steps) {
    const c = el('div', 'sstep' + (day >= s.day ? ' on' : '')); c.setAttribute('role', 'listitem');
    c.appendChild(el('small', '', day >= s.day ? `Day ${s.day}` : `Day ${s.day} · ${streamsTo(s.day)}`));
    c.appendChild(el('b', '', s.text)).style.color = s.color;
    box.appendChild(c);
  }
}
// ───────────────────────── the Mystery Box ─────────────────────────
// Its clock runs only while the game does: the data says how much was left when it was saved (left, at), so the page
// counts down from there while the shop shows the game running, and says the clock stands still while it is not.
let boxSaid = 0;   // the offer box was filled in by the page (not by the viewer) for this lowest offer
const boxMinNow = () => (mbox.top ? mbox.top.gold + 1 : mbox.min);
function drawBox() {
  $('mbox').classList.toggle('hidden', !mbox); if (!mbox) return;
  const now = Date.now(), st = $('mboxstate'), k = shopper(), d = chars[k], open = now >= mbox.opens, live = open && mbox.n > 0;
  const running = !!shop && !shopShut(), left = Math.max(0, mbox.left - (running ? now - mbox.at : 0)), min = boxMinNow(), mine = !!mbox.top && mbox.top.login === k;
  $('mbox').classList.toggle('locked', !open);
  st.textContent = '';
  const line = (text, cls) => st.appendChild(el('p', cls || '', text));
  const today = seasonNowDay(), next = !live && (mbox.next === true || mbox.next > now);   // true: the next box comes with the next stream (a number: an old save's time)
  if (!open) drawOdds(A.MBOX.day, 'First box odds');
  else if (live) drawOdds(mbox.day > 0 ? mbox.day : today, mbox.day > 0 && mbox.day < today ? `Box ${mbox.n} odds` : "Today's odds");
  else drawOdds(next ? today + 1 : today, next ? 'Next stream\'s odds' : "Today's odds");
  if (!open) line(`Opens on day ${A.MBOX.day} of the season, in ${hm(mbox.opens - now)}.`, 'big');
  else if (next) line("Today's box is opened. The next one comes with the next stream.", 'big');
  else if (!live) line(mbox.n > 0 || mbox.last ? "Today's box comes as soon as the stream is on." : 'The first box comes as soon as the stream is on.', 'big');
  else {
    const p = el('p', 'big');
    p.appendChild(el('span', 'num', `Box ${mbox.n}`));
    p.appendChild(document.createTextNode(running ? (left > 60000 ? ` · ${hm(left)} left` : ' · the last minute!') : ` · ${hm(left)} left, the clock waits for the stream`));
    p.title = `A new highest offer in the last ${mbox.extend} minutes puts the clock back to ${mbox.extend} minutes.`;
    st.appendChild(p);
    const q = el('p', 'top' + (mine ? ' mine' : ''));
    if (mbox.top) {
      q.title = `The highest offer${mbox.bids > 1 ? `, out of ${mbox.bids} bidders` : ''}`;
      q.appendChild(goldEl(mbox.top.gold)); q.appendChild(el('span', 'bidder' + (mine ? ' mine' : ''), mine && me ? 'You' : mbox.top.name));
    } else { q.appendChild(document.createTextNode('No offers yet · ')); q.appendChild(goldEl(mbox.min)); q.appendChild(document.createTextNode(' takes it')); }
    st.appendChild(q);
  }
  const can = live && running, own = !!auth || canLogin;
  $('mboxform').classList.toggle('hidden', !can || !own); $('mboxpick').classList.toggle('hidden', !can || own);
  const go = auth ? 'Send' : 'Log in to send'; if ($('mboxgo').textContent !== go) $('mboxgo').textContent = go;
  if (can) {
    const inp = $('mboxamt'); inp.min = String(min);
    if (!inp.value || +inp.value === boxSaid || +inp.value < min) { inp.value = String(min); boxSaid = min; }
    $('mboxcmd').value = `!box ${min}`;
    $('mboxgo').disabled = !!auth && (!d || mine && !(+inp.value > mbox.top.gold));
  }
  const L = mbox.last, lb = $('mboxlast'); lb.textContent = '';
  const when = W => `Box ${W.n}${W.at ? ', ' + agoText(W.at) : ''}`;
  if (L && L.n && !L.item) lb.appendChild(el('p', 'dim', when(L) + ': ' + (L.bids ? 'Nobody who offered could still pay, so it stayed sealed.' : 'Nobody made an offer, so it stayed sealed.')));
  const wins = (Array.isArray(mbox.wins) && mbox.wins.length ? mbox.wins : L && L.item ? [L] : []).filter(W => W && W.item && A.RARITY[W.item.rarity]).slice(0, 5);
  if (wins.length) lb.appendChild(el('small', 'winshead', 'Last winners'));
  for (const W of wins) {   // the last winners, newest first, like the highest offer: the item, then "61 (coin) [name]"
    const R = A.RARITY[W.item.rarity], t = itemTile(W.item, 'small', W.cls); t.tabIndex = -1;
    t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showHover(t, W.item, { cls: W.cls || (W.item.classes || [])[0], level: 99 }); });
    t.addEventListener('pointerleave', hideHover);
    const w = el('div', 'lastwin'); w.title = `${when(W)}: ${W.name} won ${W.item.name} (${R.name}) for ${fmt(W.gold)} gold`;
    w.appendChild(t); w.appendChild(goldEl(W.gold)); w.appendChild(el('span', 'bidder', W.name)); lb.appendChild(w);
  }
}
function boxOffer(e) {
  e.preventDefault(); if (!mbox) return;
  if (!auth) return logIn();   // the page sends chat only as a logged-in viewer
  const d = chars[shopper()], amt = Math.floor(+$('mboxamt').value || 0), min = boxMinNow();
  altSaid = Date.now();
  if (!d) return playMsg('Make a hero first.', true);
  if (!(amt >= min)) return playMsg(mbox.top ? `The highest offer is ${fmt(mbox.top.gold)} gold. Offer at least ${fmt(min)}.` : `An offer is at least ${fmt(min)} gold.`, true);
  if (amt > A.goldOf(d)) return playMsg(`${me ? 'You have' : d.name + ' has'} only ${fmt(A.goldOf(d))} gold.`, true);
  say([`!box ${amt}`, `!mysterybox ${amt}`, `!mystery ${amt}`], () => { refreshSoon(); playMsg(auth && auth.mock ? 'Preview, not sent.' : `Offer of ${fmt(amt)} gold sent. The stream shows it at once; here in a minute or two.`); });
}
// The box: a chest that glows through the five rarities in turn, its lid lifting on the light inside. Grey and
// chained until the day it opens.
const hexMix = (a, b, f) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',')})`; };
function boxArt(ts) {
  const cv = $('mboxcv'); if (!cv || !mbox || !cv.offsetParent) return;
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, t = ts / 1000, open = Date.now() >= mbox.opens;
  const cols = ['uncommon', 'rare', 'epic', 'legendary', 'mythic'].map(r => A.RARITY[r].color);
  const f = (t * 0.45) % cols.length, i = Math.floor(f), glow = open ? hexMix(cols[i], cols[(i + 1) % cols.length], f - i) : 'rgb(110,110,120)';
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  const cx = W / 2, by = H * 0.8, bw = W * 0.5, bh = H * 0.3, lift = open ? 6 + Math.sin(t * 2.2) * 4 : 0;
  // the light around it, and turning rays when it is open
  let g = c.createRadialGradient(cx, by - bh, 4, cx, by - bh, W * 0.5); g.addColorStop(0, glow.replace('rgb', 'rgba').replace(')', open ? ',.55)' : ',.2)')); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (open) {
    c.save(); c.translate(cx, by - bh); c.rotate(t * 0.25); c.globalAlpha = 0.18; c.fillStyle = glow;
    for (let k = 0; k < 10; k++) { c.rotate(Math.PI / 5); c.beginPath(); c.moveTo(0, 0); c.lineTo(-10, -W * 0.48); c.lineTo(10, -W * 0.48); c.closePath(); c.fill(); }
    c.restore();
  }
  // shadow, body, ribbon
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(cx, by + 4, bw * 0.62, 9, 0, 0, Math.PI * 2); c.fill();
  g = c.createLinearGradient(0, by - bh, 0, by); g.addColorStop(0, open ? '#4a2a6a' : '#3a3a40'); g.addColorStop(1, open ? '#24123a' : '#1c1c20');
  c.fillStyle = g; c.fillRect(cx - bw / 2, by - bh, bw, bh);
  c.strokeStyle = open ? '#e6c66a' : '#77777f'; c.lineWidth = 2; c.strokeRect(cx - bw / 2, by - bh, bw, bh);
  c.fillStyle = open ? '#e6c66a' : '#6a6a72'; c.fillRect(cx - 7, by - bh, 14, bh);
  // the gap under the lid, full of light
  if (open) { g = c.createLinearGradient(0, by - bh - lift, 0, by - bh); g.addColorStop(0, '#fff'); g.addColorStop(1, glow); c.fillStyle = g; c.fillRect(cx - bw / 2 + 3, by - bh - lift, bw - 6, lift); }
  // the lid
  const ly = by - bh - lift, lh = bh * 0.34;
  g = c.createLinearGradient(0, ly - lh, 0, ly); g.addColorStop(0, open ? '#5e3888' : '#46464e'); g.addColorStop(1, open ? '#2e1848' : '#26262c');
  c.fillStyle = g; c.beginPath(); c.moveTo(cx - bw / 2 - 6, ly); c.lineTo(cx - bw / 2 + 2, ly - lh); c.lineTo(cx + bw / 2 - 2, ly - lh); c.lineTo(cx + bw / 2 + 6, ly); c.closePath(); c.fill();
  c.strokeStyle = open ? '#e6c66a' : '#77777f'; c.stroke();
  c.fillStyle = open ? '#e6c66a' : '#6a6a72'; c.fillRect(cx - 7, ly - lh, 14, lh);
  // the bow on top
  c.beginPath(); c.ellipse(cx - 13, ly - lh - 6, 13, 7, -0.4, 0, Math.PI * 2); c.ellipse(cx + 13, ly - lh - 6, 13, 7, 0.4, 0, Math.PI * 2); c.fill();
  // the question mark, or the lock
  c.font = `bold ${Math.round(bh * 0.62)}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (open) { c.shadowColor = glow; c.shadowBlur = 14; c.fillStyle = '#fff'; c.fillText('?', cx - bw / 4, by - bh / 2 + 2); c.fillText('?', cx + bw / 4, by - bh / 2 + 2); c.shadowBlur = 0; }
  else { c.font = `${Math.round(bh * 0.55)}px serif`; c.fillText('🔒', cx, by - bh / 2 + 2); }
  // motes rising out of it
  if (open) for (let k = 0; k < 14; k++) {
    const s = (t * 0.35 + k / 14) % 1, x = cx + Math.sin(k * 7.3 + t) * bw * 0.4, y = ly - s * H * 0.5;
    c.globalAlpha = (1 - s) * 0.9; c.fillStyle = hexMix(cols[k % 5], '#ffffff', 0.3); c.beginPath(); c.arc(x, y, 1.5 + (k % 3), 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}
function openShopMenu(it) {
  hideHover(); shOpen = it; drawShopMenu(); $('shmcopy').textContent = 'Copy';
  const dlg = $('shmenu');
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  dlg.scrollTop = 0;
}
function freshShopMenu() { if (shOpen && $('shmenu').open) drawShopMenu(); }
function drawShopMenu() {
  const it = shOpen, now = shop && shop.items.find(x => x.id === it.id), k = shopper(), d = chars[k], own = !!auth, price = A.buyPrice(it), go = $('shmgo');
  const fits = d && it.classes.includes(d.cls), mine = !!now && !!now.sold && now.login === k;
  const gone = !now ? 'The shop has new items. This one is gone.' : mine ? `${me ? 'You' : now.sold} bought it. It is in the gear now.` : now.sold ? `Too late: ${now.sold} bought it.` : shopShut() ? 'The shop is closed while the game is not running.' : '';
  const no = gone || shopNo(it, k), wait = !gone && isBuying(it);
  $('shmtitle').textContent = `Shop · ${price} gold`;
  A.fillTip($('shmtip'), A.itemLines(it, fits ? d.cls : it.classes[0], d ? d.level || 1 : 99));
  const df = $('shmdiff'); df.className = 'df'; df.textContent = it.classes.length === A.CLASS_KEYS.length ? 'For every class.' : 'For: ' + it.classes.map(c => A.CLASSES[c].name).join(', ') + '.';
  if (fits && !mine) {
    const low = (d.level || 1) < A.itemReq(it), w = worn(d, it), slots = A.slotsFor(it).length, weak = w.slice().sort((p, q) => A.itemLevel(p) - A.itemLevel(q))[0];
    const diff = weak && w.length === slots ? A.itemLevel(it) - A.itemLevel(weak) : 0;
    df.textContent = low ? `${me ? 'Your' : d.name + '\'s'} hero is level ${d.level || 1}. It would wait in the bag until level ${A.itemReq(it)}.`
      : w.length < slots ? 'This hero has nothing in that slot yet.' : diff ? `Item level ${diff > 0 ? '+' + diff : '−' + -diff} against the worn ${weak.name}.` : `The same item level as the worn ${weak.name}.`;
    if (low || diff < 0) df.classList.add('down'); else if (diff > 0 || w.length < slots) df.classList.add('up');
  }
  $('shmbox').classList.toggle('hidden', own || !!gone); $('shmlabel').classList.toggle('hidden', own || !!gone); go.classList.toggle('hidden', !own || !!gone);
  $('shmlabel').textContent = `To buy it for ${price} gold, paste this in stream chat`;
  $('shmcmd').value = '!buy ' + it.id;
  go.disabled = !!no || wait || !d;
  go.textContent = wait ? `Buying for ${price} gold…` : `Buy for ${price} gold`;
  $('shmnote').textContent = no || (own && !d ? 'Make a hero first.'
    : wait ? 'Sent. If you were first, it shows here in a few seconds.' : 'It goes to the hero you play.');
}
// the minutes tick down, and when the time is up the page asks for the new items
let shopAsk = 0;
setInterval(() => {
  if (!shop) return;
  const shut = $('shopfront').classList.contains('shut');
  if (shut !== shopShut() || tab === 'shop') drawShop(); else shopTime();   // the Shop tab's clocks tick too
  if (shopLeft() < -8000 && !shopShut() && !document.hidden && Date.now() - shopAsk > 60000) { shopAsk = Date.now(); load(true); }
}, 5000);
// ───────────────────────── top list ─────────────────────────
// The ten best players by what the buttons choose, and the rank of the viewer looking: the one logged in, else the
// name they searched for last, else the hero that is open. A viewer with several heroes counts once: by their best
// hero for item level and level, and by all their heroes together for boss kills, duels and raid clears.
const TOP_BY = [['ilvl', 'Item level', 'item level'], ['kills', 'Boss kills', 'boss kills'], ['level', 'Level', 'level'], ['duels', 'Duels', 'duels won'], ['raids', 'Raids', 'raid clears']];
let topBy = 'ilvl';
function ranking(by) {
  const out = [];
  for (const k of Object.keys(chars)) {
    const list = heroesOf(k); if (!list.length) continue;
    let best = list.find(h => h.on) || list[0], v = 0;
    if (by === 'kills' || by === 'duels' || by === 'raids') v = list.reduce((p, h) => p + (h.d[by] || 0), 0);
    else for (const h of list) { const x = by === 'ilvl' ? A.heroItemLevel(h.d) : h.d.level || 1; if (x > v) { v = x; best = h; } }
    if (v > 0) out.push({ k, v, h: best, name: chars[k].name });
  }
  return out.sort((a, b) => b.v - a.v || a.name.localeCompare(b.name));
}
function drawTops(focus) {
  const box = $('top'); if (!loaded) return;
  box.textContent = '';
  box.appendChild(el('h2', '', (CFG.season ? CFG.season + ' · ' : '') + 'Top players'));
  const seg = el('div', 'seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Rank by');
  for (const [key, text] of TOP_BY) {
    const b = el('button', key === topBy ? 'on' : '', text); b.type = 'button'; b.setAttribute('aria-pressed', key === topBy ? 'true' : 'false');
    b.addEventListener('click', () => { topBy = key; drawTops(true); });
    seg.appendChild(b); if (focus && key === topBy) setTimeout(() => b.focus(), 0);
  }
  box.appendChild(seg);
  const all = ranking(topBy), unit = TOP_BY.find(t => t[0] === topBy)[2];
  const known = me && chars[me] ? me : remembered(), who = known || (screen === 'hero' ? current : '');
  const row = (r, i) => {
    const K = A.CLASSES[r.h.d.cls], b = el('button', 'row' + (r.k === who ? ' me' : '')); b.type = 'button';
    b.appendChild(el('span', 'rk', String(i + 1)));
    const nm = el('span', 'rn', r.name); nm.style.color = K.color; nm.appendChild(el('span', 'rs', titleOf(r.h.d))); b.appendChild(nm);
    const val = el('span', 'rp', fmt(r.v)); val.appendChild(el('small', '', unit)); b.appendChild(val);
    b.addEventListener('click', () => { $('who').value = r.name; showHero(r.k, r.h.n); setTab('hero'); });
    return b;
  };
  if (!all.length) box.appendChild(el('div', 'emptymsg', topBy === 'ilvl' ? 'Nobody has won an item yet.' : topBy === 'duels' ? 'Nobody has won a duel yet.' : topBy === 'raids' ? 'Nobody has cleared the raid yet.' : 'Nobody has killed a boss yet.'));
  all.slice(0, 10).forEach((r, i) => box.appendChild(row(r, i)));
  if (who && chars[who]) {
    const at = all.findIndex(r => r.k === who), name = chars[who].name;
    if (at >= 10) { box.appendChild(el('div', 'gap', '⋯')); box.appendChild(row(all[at], at)); }
    box.appendChild(el('p', 'dim', at < 0 ? `${known ? 'You are' : name + ' is'} not on this list yet: ${topBy === 'ilvl' ? 'no items won' : topBy === 'duels' ? 'no duels won' : topBy === 'raids' ? 'no raid clears' : 'no boss kills'} so far.`
      : `${known ? 'Your rank' : name + '\'s rank'}: ${at + 1} of ${all.length}.`));
  }
  $('tops').classList.remove('hidden');
}
// ───────────────────────── strength trial records ─────────────────────────
// The best tries against the Colossus, as the game keeps them: the longest a raid held (its Might), then damage.
const TRIAL_FIRE = ['#ff7a1a', '#ff3b2e', '#c05cff'];   // the colour his cracks glow at that Might (as in game.js)
const mightColor = m => TRIAL_FIRE[m >= 14 ? 2 : m >= 8 ? 1 : 0];
const clockOf = secs => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`;
const shortNum = n => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n)));
function drawTrials() {
  const box = $('trialrec'); box.textContent = '';
  const recs = trial && Array.isArray(trial.records) ? trial.records.filter(r => r && r.might >= 1 && r.secs >= 0).slice(0, 10) : [];
  if (!trial) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  box.appendChild(el('h2', '', 'Strength trial records'));
  const left = trial.at > 0 && trial.minutes > 0 ? Math.ceil((trial.at + trial.minutes * 60000 - Date.now()) / 60000) : 0;
  const wait = left >= 60 ? `${Math.floor(left / 60)} h${left % 60 ? ' ' + (left % 60) + ' min' : ''}` : `${left} min`;
  box.appendChild(el('p', 'dim', left > 0 ? `Next trial in about ${wait}.` : 'Ready: call it with channel points.'));
  if (!recs.length) { box.appendChild(el('div', 'emptymsg', 'No tries yet.')); return; }
  const known = me && chars[me] ? me : remembered();
  recs.forEach((r, i) => {
    const win = String(r.winner || ''), wk = win.toLowerCase(), row = el(chars[wk] ? 'button' : 'div', 'row' + (known && wk === known ? ' me' : ''));
    row.appendChild(el('span', 'rk', String(i + 1)));
    const nm = el('span', 'rn', `Might ${r.might}`); nm.style.color = mightColor(r.might);
    const date = r.at ? new Date(r.at).toLocaleDateString([], { day: 'numeric', month: 'short' }) : '';
    nm.appendChild(el('span', 'rs', [`${r.heroes || 0} ${r.heroes === 1 ? 'hero' : 'heroes'}`, `${shortNum(r.dmg || 0)} damage`, date].filter(Boolean).join(' · ')));
    if (win) nm.appendChild(el('span', 'rs', `Prize: ${win}`));
    row.appendChild(nm);
    const tm = el('span', 'rp', clockOf(r.secs)); tm.appendChild(el('small', '', 'held')); row.appendChild(tm);
    if (chars[wk]) { row.type = 'button'; row.title = `Show ${win}'s hero`; row.addEventListener('click', () => { $('who').value = chars[wk].name; showHero(wk); setTab('hero'); }); }
    box.appendChild(row);
  });
  $('tops').classList.remove('hidden');
}

// ───────────────────────── battle log ─────────────────────────
// The game's messages (who joined, loot, quests, who fell, raid calls), newest first. They are not on the stream any
// more, so this is where viewers read them: a minute or two behind, as the overlay saves and this page refreshes.
const LOG_SHOW = 80;
const safeColor = c => (/^#[0-9a-f]{3,8}$/i.test(c) ? c : '');   // only plain colours from the data
const SAMPLE_LOG = () => { const n = Date.now(), m = 60000; return [
  { t: n - 9 * m, p: [['Mirela', '#3fc7eb'], ' joined the realm as an Elf Mage!'] },
  { t: n - 7 * m, p: ['🐸 ', ['Gulpo', '#ffd36a'], ' is weak to ', ['Fire', '#ff7a2a'], ' and resists ', ['Venom', '#7dff8a'], '.'] },
  { t: n - 5 * m, p: [['Pip', '#fff468'], ' has fallen!'] },
  { t: n - 4 * m, p: ['📜 ', ['Thunk', '#c69b6d'], ' finishes a quest (Beat 3 bosses) and gets ', ['42 gold', '#ffd95a'], '!'] },
  { t: n - 2 * m, p: ['🏆 ', ['Thunk', '#c69b6d'], ' won ', ["Gorvax's Kingsblade", '#ff8000'], '!'] }]; };
// The last items won (game.js keeps ten): the item (hover for its card), the winner (a tap opens their hero), the
// boss or event it came from, the winning roll and when.
const SAMPLE_DROPS = () => { const n = Date.now(), m = 60000; return [
  { t: n - 3 * m, login: 'thunk', name: 'Thunk', cls: 'warrior', from: 'Gorvax', roll: 97, item: Object.assign({}, SAMPLE_BOX_WIN, { name: "Gorvax's Kingsblade", slot: 'weapon', icon: '⚔️' }) },
  { t: n - 9 * m, login: 'mirela', name: 'Mirela', cls: 'mage', from: 'Treasure chest', roll: 64, item: Object.assign({}, SAMPLE_BOX_WIN, { rarity: 'epic', name: 'Gleaming Spellband', slot: 'ring', icon: '💍' }) }]; };
function drawDrops() {
  const box = $('drops'); box.textContent = '';
  const list = (Array.isArray(drops) ? drops : []).filter(D => D && D.item && A.RARITY[D.item.rarity]).slice(0, 10);
  box.classList.remove('hidden');
  box.appendChild(el('h2', '', 'Latest drops'));
  if (!list.length) { box.appendChild(el('div', 'emptymsg', 'No items have dropped yet.')); return; }
  for (const D of list) {
    const R = A.RARITY[D.item.rarity], K = A.CLASSES[D.cls], row = el('div', 'drow');
    const t = itemTile(D.item, 'small', D.cls); t.tabIndex = -1;
    t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showHover(t, D.item, { cls: D.cls || (D.item.classes || [])[0], level: 99 }); });
    t.addEventListener('pointerleave', hideHover);
    row.appendChild(t);
    const txt = el('div');
    const nm = el('span', 'dname', D.item.name); nm.style.color = R.color; nm.title = `${R.name} · from ${D.from || 'a fight'}`; txt.appendChild(nm);
    const who = el('span', 'dwho');
    const b = el('button', '', String(D.name || D.login)); b.type = 'button'; if (K) b.style.color = K.color;
    b.title = 'Open this hero'; b.addEventListener('click', () => { if (chars[D.login]) showHero(D.login); });
    who.appendChild(b);
    who.appendChild(document.createTextNode((D.roll ? ` · 🎲 ${D.roll}` : '') + (D.from ? ` · ${D.from}` : '')));
    txt.appendChild(who);
    txt.appendChild(el('span', 'dwhen', D.t ? agoText(+D.t) : ''));
    row.appendChild(txt); box.appendChild(row);
  }
  $('tops').classList.remove('hidden');
}
// The last places the chat went to (game.js keeps five): the last boss of the place, how it went and when.
const PLACE_KIND = { dungeon: ['Dungeon', '🚪'], raid: ['Raid', '🏰'], world: ['World boss', '🌍'] };
const SAMPLE_PLACES = () => { const n = Date.now(), m = 60000; return [
  { t: n - 6 * m, kind: 'raid', name: 'Harrowfield Farm', color: '#e8a83a', boss: 'harrowjack', won: true, at: 4, of: 4 },
  { t: n - 52 * m, kind: 'world', name: 'Morrowmaw', color: '#c9a0ff', boss: 'morrowmaw', won: false, left: 0.37, tries: 3 },
  { t: n - 95 * m, kind: 'dungeon', name: 'The Cinder Nest', color: '#ff8a4a', boss: 'ignaroth', won: true, at: 3, of: 3 },
  { t: n - 170 * m, kind: 'raid', name: 'Cathedral of Vaelmont', color: '#e8c56a', boss: 'vaelsorrow', won: false, at: 4, of: 6 },
  { t: n - 1500 * m, kind: 'world', name: 'Vasthrak', color: '#7fc8ff', boss: 'vasthrak', won: true, left: 0, tries: 5 }]; };
function drawPlaces() {
  const box = $('places'); box.textContent = '';
  const list = (Array.isArray(places) ? places : []).filter(P => P && P.name && PLACE_KIND[P.kind]).slice(0, 5);
  box.classList.remove('hidden');
  box.appendChild(el('h2', '', 'Last places'));
  if (!list.length) { box.appendChild(el('div', 'emptymsg', 'Nowhere yet.')); return; }
  for (const P of list) {
    const [kind, icon] = PLACE_KIND[P.kind], world = P.kind === 'world', row = el('div', 'prow'), pic = el('div', 'ppic');
    if (/^[a-z0-9]+$/.test(P.boss || '')) {
      const im = el('img'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      im.addEventListener('error', () => { pic.textContent = icon; });   // no picture of it
      im.src = `bestiary/${world ? 'world' : 'boss'}_${P.boss}.webp`; pic.appendChild(im);
    } else pic.textContent = icon;
    row.appendChild(pic);
    const txt = el('div'), nm = el('span', 'pname', String(P.name)), c = safeColor(String(P.color || '')); if (c) nm.style.color = c; txt.appendChild(nm);
    const how = el('span', 'phow', kind + ' · ');
    how.appendChild(el('b', P.won ? 'won' : 'lost', P.won ? (world ? 'Slain' : 'Cleared') : world ? `${Math.max(1, Math.round((+P.left || 0) * 100))}% left` : `Wiped in room ${+P.at || 1} of ${+P.of || 1}`));
    if (world && +P.tries > 0) how.appendChild(document.createTextNode(` · try ${+P.tries}`));
    txt.appendChild(how);
    txt.appendChild(el('span', 'pwhen', P.t ? agoText(+P.t) : ''));
    row.appendChild(txt); box.appendChild(row);
  }
  $('tops').classList.remove('hidden');
}
function drawLog() {
  const box = $('battlelog'); box.textContent = '';
  const list = (Array.isArray(blog) ? blog : []).filter(e => e && Array.isArray(e.p)).slice(-LOG_SHOW).reverse();
  box.classList.remove('hidden');
  box.appendChild(el('h2', '', 'Battle log'));
  if (!list.length) { box.appendChild(el('div', 'emptymsg', 'Nothing has happened yet.')); return; }
  const wrap = el('div', 'logs'); let day = '';
  for (const e of list) {
    const at = new Date(+e.t || 0), dk = at.toDateString();
    if (dk !== day) { day = dk; wrap.appendChild(el('div', 'logday', at.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }))); }
    const row = el('div', 'logrow');
    row.appendChild(el('time', '', at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })));
    for (const p of e.p) {
      if (Array.isArray(p)) { const s = el('b', '', String(p[0])), c = safeColor(String(p[1] || '')); if (c) s.style.color = c; row.appendChild(s); }
      else row.appendChild(document.createTextNode(String(p)));
    }
    wrap.appendChild(row);
  }
  box.appendChild(wrap);
  $('tops').classList.remove('hidden');
}

// ───────────────────────── hero designer ─────────────────────────
// Four steps: race, body, class, then the look. B.base is the viewer the design is for ('' when unknown) and B.slot
// the number of their hero being restyled, or -1 for a new hero. Race and class are chosen once: a hero that exists
// keeps them, and only its body and look can still change.
const STEPS = ['Race', 'Body', 'Class', 'Look'];
const TABS = ['Body', 'Hair', 'Face', 'Extras', 'Clothes', 'Gear'];   // the Look step, one group at a time
const B = { race: 'human', cls: 'warrior', look: A.defaultLook('human', 0), base: '', slot: -1, gear: 'none', style: 0, step: 0, tab: 0 };
function baseHero() {
  if (!B.base || B.slot < 0) return null;
  const h = heroesOf(B.base).find(x => x.n === B.slot);
  return h ? h.d : null;
}
// A full set of one rarity, to preview what a class grows into.
// style picks which of an item kind's shapes is shown (every kind has several), and with it an accent and an element.
function gearSet(rarity, cls, style) {
  const g = {}, n = style || 0, fx = Object.keys(A.FX);
  if (A.RARITY[rarity]) for (const s of A.SLOTS) {
    if (s === 'pet') { const kinds = A.petsOf(rarity); g.pet = A.makePet(kinds[((style || 0) * 4 + A.CLASS_KEYS.indexOf(cls)) % kinds.length], rarity); continue; }
    if (s === 'special') { const kinds = A.specialsOf(cls); if (A.SPECIAL_RAR.includes(rarity)) g.special = A.makeSpecial(kinds[(style || 0) % kinds.length], rarity); continue; }
    g[s] = { slot: s.replace(/\d$/, ''), rarity, power: 0, type: s === 'weapon' ? A.CLASSES[cls].weapons[0] : s, style: n };
    if (style !== undefined) { g[s].tint = (n * 3 + 1) % A.TINTS.length; g[s].fx = fx[(n * 2) % fx.length]; }
  }
  return g;
}
function previewGear() {
  const mine = baseHero();
  if (B.gear === 'mine' && mine) return mine.cls === B.cls ? mine.gear : {};
  return gearSet(B.gear, B.cls, B.style);
}
const founderNow = () => A.legacyT(B.base || me);   // the beta rewards of the viewer the editor is for
const previewHero = () => ({ name: '', race: B.race, cls: B.cls, level: 1, gear: previewGear(), look: B.look, founder: founderNow() });
function openBuilder(login, slot) {
  B.base = login && chars[login] ? login : '';
  B.slot = B.base && slot >= 0 ? slot : -1;
  const d = baseHero(); if (!d) B.slot = -1;
  B.race = d ? d.race : 'human'; B.cls = d ? d.cls : 'warrior';
  B.look = d ? A.lookOf(d) : A.defaultLook(B.race, 0);
  B.gear = d ? 'mine' : 'none';
  B.step = d ? 3 : 0; B.tab = 0;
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
  const base = baseHero();
  const btn = (key, text, title, fn) => { const b = el('button', '', text); b.type = 'button'; b.dataset.k = key; if (title) { b.title = title; b.setAttribute('aria-label', title); } b.addEventListener('click', () => { fn(); drawBuilder(key); }); return b; };

  // step bar: any step can be opened at any time
  const bar = $('bsteps'); bar.textContent = '';
  STEPS.forEach((name, i) => {
    const locked = !!base && (i === 0 || i === 2);
    const b = btn('step' + i, locked ? name + ' 🔒' : `${i + 1} ${name}`, locked ? name + ' cannot be changed once a hero exists' : '', () => { B.step = i; });
    b.disabled = locked;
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
      () => { B.look = lookFor(B.race, i); B.step = base ? 3 : 2; })));
    box.appendChild(grid);
  } else if (step === 2) {
    const grid = el('div', 'tiles');
    for (const k of A.CLASS_KEYS) {
      const C = A.CLASSES[k], role = C.tank ? 'tank' : C.heal >= 0.3 ? 'healer' : 'damage';
      grid.appendChild(tile('cls' + k, k === B.cls, heroTile({ race: B.race, cls: k, gear: gearSet('rare', k), look: L }), C.name, C.color, `${C.hybrid ? 'Hybrid' : cap(C.range)} ${role}\n${A.STATS[C.stat]} · ${cap(C.armor)}\n${C.skill}`,
        () => { B.cls = k; B.step = 3; }));
    }
    box.appendChild(grid);
    tip = 'Melee classes fight next to the boss and take its swings; ranged classes stand back. Loot fits a class when it has the class\'s stat and armour type. Every hero starts in rags: the tiles show each class in rare gear.';
  } else {
    const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Look');
    TABS.forEach((name, i) => {
      const b = btn('tab' + i, name, '', () => { B.tab = i; });
      b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === B.tab ? 'true' : 'false');
      if (i === B.tab) b.classList.add('on');
      tabs.appendChild(b);
    });
    box.appendChild(tabs);
    const names = list => list.map(e => e[0]);
    const NONE = 'linear-gradient(135deg, #14100c 44%, #c8322a 44%, #c8322a 56%, #14100c 56%)';   // the "no colour" swatch
    if (B.tab === 0) {
    swatches('Skin', R.skins.map((c, i) => ['Skin tone ' + (i + 1), c]), ...field('skin'));
    stepper('Build', names(A.BUILDS), ...field('build'));
    stepper('Height', names(A.HEIGHTS), ...field('height'));
    stepper('Head size', names(A.HEAD_SIZES), ...field('head'));
    if (A.FEATURE[B.race]) stepper(A.FEATURE[B.race], names(A.FEATURE_SIZES), ...field('feature'));
    } else if (B.tab === 1) {
    stepper('Hair', A.HAIR_STYLES, ...field('hair'));
    swatches('Hair colour', A.HAIR_COLORS, ...field('hairColor'));
    swatches('Streak', [['No streak', NONE]].concat(A.HAIR_COLORS), ...field('streak'));
    if (L.body === 0) stepper('Beard', A.BEARDS, ...field('beard'));
    } else if (B.tab === 2) {
    stepper('Jaw', A.JAWS, ...field('jaw'));
    swatches('Eyes', A.EYES, ...field('eyes'));
    stepper('Eye shape', A.EYE_SHAPES, ...field('eyeShape'));
    stepper('Brows', A.BROWS, ...field('brows'));
    if (B.race !== 'minotaur') stepper('Nose', A.NOSES, ...field('nose'));
    stepper('Mouth', A.FACES, ...field('face'));
    stepper('Mark', A.MARKS, ...field('mark'));
    } else if (B.tab === 3) {
    stepper('Accessory', A.ACCESSORIES, ...field('acc'));
    swatches('Accent', A.ACCENTS, ...field('accent'));
    const ft = founderNow();
    if (ft & 2) segmented("Founder's Fox", A.FOUNDER_LOOKS.fpet.map((t, i) => [i, t]), ...field('fpet'));
    if (ft & 4) segmented('Old-gold shimmer', A.FOUNDER_LOOKS.gild.map((t, i) => [i, t]), ...field('gild'));
    tip = 'Accent is the colour of face paint, tattoos, scarves, bows and headbands. Pets are loot now: they drop from bosses and have their own gear slot.'
      + (ft & 6 ? " Beta founders keep these for good: the fox stands in for the pet worn (that pet's buff stays) and the shimmer is old gold." : '');
    } else if (B.tab === 4) {
    stepper('Outfit', A.RAG_STYLES, ...field('ragStyle'));
    swatches('Cloth', A.RAGS.map(r => [r[0], r[1]]), ...field('rags'));
    stepper('Feet', A.FEET, ...field('feet'));
    tip = 'Starter clothes and feet show until you win a chest or leg piece.';
    } else {
    swatches('Gear colour', A.DYES.map(([n, c]) => [n, c || K.color]), ...field('dye'));
    segmented('Headgear', [[1, 'Show'], [0, 'Hide']], ...field('helm'));
    const gearOpts = [['none', 'Starter']].concat(A.RARITY_KEYS.map(k => [k, A.RARITY[k].name]));
    if (base) gearOpts.unshift(['mine', 'Mine']);
    segmented('Preview gear', gearOpts, () => B.gear, v => { B.gear = v; });
    if (A.RARITY[B.gear]) segmented('Preview style', [[0, 'Style 1'], [1, 'Style 2'], [2, 'Style 3']], () => B.style, v => { B.style = v; });
    tip = 'Only a preview of what loot can look like.';
    }
  }
  $('btip').textContent = tip; $('btip').classList.toggle('hidden', !tip);
  $('bnext').classList.toggle('hidden', step === 3);
  $('bnext').textContent = step < 3 ? `Next: ${STEPS[base ? 3 : step + 1]} →` : '';
  $('bfinal').classList.toggle('hidden', step !== 3);

  // the chat command that applies this design
  const code = A.encodeLook(B.race, B.cls, L);
  const have = B.base ? heroesOf(B.base).length : 0;
  $('bcmd').value = base ? `!look ${have > 1 ? B.slot + 1 + ' ' : ''}${code}` : '!newhero ' + code;
  $('bhelp').textContent = base
    ? `Paste it in chat as ${base.name}. Level and gear are kept.`
    : have >= maxHeroes
      ? `${chars[B.base].name} already has ${have} heroes, the most allowed. Delete one first with !delhero and its number.`
      : `Creates a new hero in starter rags. Race and class can't be changed later. You can keep up to ${maxHeroes} heroes.`;
  $('bcopy').textContent = 'Copy';
  $('bsend').classList.toggle('hidden', !(auth && (!B.base || B.base === me))); $('bsend').textContent = 'Send';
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
  for (const [k, keep] of [['mark', 0.5], ['acc', 0.5], ['pet', 0], ['build', 0.5], ['height', 0.5], ['feature', 0.5], ['head', 0.4], ['streak', 0.3], ['jaw', 0.6], ['nose', 0.7], ['brows', 0.7], ['fpet', 0], ['gild', 0]]) if (Math.random() > keep) B.look[k] = 0;
  drawBuilder();
}
async function copyCommand(inputId, buttonId) {
  const input = $(inputId);
  let ok = false;
  try { await navigator.clipboard.writeText(input.value); ok = true; } catch (e) { /* blocked, e.g. inside an embedded panel */ }
  if (!ok) { input.focus(); input.select(); try { ok = document.execCommand('copy'); } catch (e) { ok = false; } }
  $(buttonId).textContent = ok ? 'Copied' : 'Press Ctrl+C';
}

// ───────────────────────── playing from the page ─────────────────────────
// A viewer who logs in with Twitch lets this page send chat messages as them. The game only reads chat, so a button
// here does exactly what typing its command would do, and the page still cannot see the fight. It needs
// twitchClientId in config.js: the Client ID of a Twitch application whose OAuth Redirect URL is this page's
// address. It is not offered inside a Twitch panel, where a login like this is not allowed.
// ?preview&as=name tries it out without Twitch: nothing is sent.
const TW_KEY = 'chatRaidPanel.tw', TW_STATE = 'chatRaidPanel.twState', SCOPE = 'user:write:chat';
const mockAs = forceLocal ? (new URLSearchParams(location.search).get('as') || '').toLowerCase() : '';
const canLogin = !inTwitch && (!!CFG.twitchClientId || !!mockAs);
let auth = null, roomId = '', sending = false;   // auth: { token, login, id, mock }
const sent = [];                                 // { text, at }: what this page sent in the last 30 seconds
const pageUrl = () => location.origin + location.pathname.replace(/index\.html?$/i, '');
const EXPIRED = 'Your Twitch login has run out. Log in again to keep playing from this page.';

// Twitch sends the viewer back with the token after the # of the address. It is taken out of the address at once
// and kept in this browser only.
function takeToken() {
  const hash = new URLSearchParams(location.hash.replace(/^#/, '')), query = new URLSearchParams(location.search);
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(TW_STATE) || 'null'); sessionStorage.removeItem(TW_STATE); } catch (e) { /* no storage */ }
  const token = hash.get('access_token');
  if (token) {
    history.replaceState(null, '', location.pathname + location.search);
    if (!saved || saved.state !== hash.get('state')) { note('That login did not start on this page, so it was ignored. Press the login button to try again.'); return ''; }
    try { localStorage.setItem(TW_KEY, token); } catch (e) { /* it then lasts until the page is closed */ }
    return token;
  }
  if (query.get('error') && query.has('state')) { history.replaceState(null, '', location.pathname); note('Login cancelled. Nothing was changed.'); }
  return '';
}
// Twitch asks a page to check its token when it starts and every hour after that.
async function checkToken(token) {
  try {
    const r = await fetch('https://id.twitch.tv/oauth2/validate', { headers: { Authorization: 'OAuth ' + token } });
    if (r.status === 401) return signedOut(auth ? EXPIRED : '');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const v = await r.json();
    if (v.client_id !== CFG.twitchClientId || !(v.scopes || []).includes(SCOPE) || !v.login) return signedOut('');
    auth = { token, login: String(v.login).toLowerCase(), id: String(v.user_id) };
    me = auth.login; if (!meName) meName = v.login;
  } catch (e) { /* Twitch could not be reached: the next check tries again */ }
}
async function signIn() {
  if (!canLogin) return;
  if (mockAs) { auth = { mock: true, login: mockAs, id: '0', token: '' }; me = mockAs; meName = mockAs; return; }
  let token = takeToken();
  if (!token) { try { token = localStorage.getItem(TW_KEY) || ''; } catch (e) { /* no storage */ } }
  if (token) await checkToken(token);
}
function signedOut(text) {
  const was = !!auth;
  auth = null; me = ''; meName = ''; roomId = ''; sent.length = 0;
  try { localStorage.removeItem(TW_KEY); } catch (e) { /* no storage */ }
  if (text) note(text);
  if (!was || !loaded) drawPlay();
  else if (screen === 'builder') { show('builder'); drawBuilder(); }   // Send buttons go away with the login
  else render();
}
function logIn() {
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { sessionStorage.setItem(TW_STATE, JSON.stringify({ state })); } catch (e) { /* without it the login cannot be checked on the way back */ }
  location.assign('https://id.twitch.tv/oauth2/authorize?' + new URLSearchParams({ client_id: CFG.twitchClientId, redirect_uri: pageUrl(), response_type: 'token', scope: SCOPE, state }));
}
async function logOut() {
  const token = auth && !auth.mock && auth.token;
  signedOut('Logged out. This page can no longer send chat messages as you.');
  if (token) try { await fetch('https://id.twitch.tv/oauth2/revoke', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: CFG.twitchClientId, token }) }); } catch (e) { /* the token still runs out on its own */ }
}
const twitch = (method, path, body) => fetch('https://api.twitch.tv/helix/' + path, { method,
  headers: Object.assign({ Authorization: 'Bearer ' + auth.token, 'Client-Id': CFG.twitchClientId }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
async function findRoom() {   // the channel's Twitch number, and the viewer's name as they write it
  const r = await twitch('GET', 'users?login=' + encodeURIComponent(channel) + '&id=' + encodeURIComponent(auth.id));
  if (!r.ok) return r.status;
  for (const u of (await r.json()).data || []) {
    if (String(u.login).toLowerCase() === channel) roomId = String(u.id);
    if (auth && String(u.id) === auth.id && u.display_name) { meName = u.display_name; $('twname').textContent = 'Logged in as ' + meName; }
  }
  return 200;
}
const DROPPED = { msg_duplicate: 'you sent the same message less than 30 seconds ago', user_banned: 'this account is banned from the channel', user_timed_out: 'this account is timed out in the channel',
  slow_mode: 'the chat is in slow mode', automod_held: 'the channel\'s AutoMod is holding the message', channel_suspended: 'the channel is not available' };
async function post(text) {
  if (auth.mock) { (window.chatRaidPanel.sent = window.chatRaidPanel.sent || []).push(text); return { ok: true }; }
  if (!channel) return { msg: 'The page does not know which channel to write to yet. Try again in a moment.' };
  let r = roomId ? null : await findRoom();
  if (!roomId && r !== 401) return { msg: `The channel "${channel}" was not found on Twitch. Nothing was sent.` };
  if (roomId) r = (r = await twitch('POST', 'chat/messages', { broadcaster_id: roomId, sender_id: auth.id, message: text })).ok ? r : r.status;
  if (r === 401) { signedOut(EXPIRED); return { msg: 'Not sent: log in again.' }; }
  if (r === 429) return { msg: 'Twitch says that was too many messages. Wait a few seconds.' };
  if (r === 403) return { msg: 'Twitch does not let this account write in the channel\'s chat.' };
  if (typeof r === 'number') return { msg: `Twitch refused the message (error ${r}). Nothing was sent.` };
  const m = ((await r.json()).data || [])[0] || {}, why = m.drop_reason || {};
  if (m.is_sent) return { ok: true };
  return { dup: why.code === 'msg_duplicate', msg: 'Twitch did not post it: ' + (DROPPED[why.code] || why.message || 'no reason given') + '.' };
}
function playMsg(text, bad, here) {   // here: under the open tab's own buttons too, whatever set it off
  if (duo && $('duelmenu').open && bad) duelSay(text, bad);
  for (const id of ['playmsg', 'shopmsg', 'altarmsg', 'enchmsg', 'stablemsg']) {   // the shop, the altar and the table repeat only what their own buttons set off
    if (id !== 'playmsg' && !(tab === id.slice(0, -3) && (here || Date.now() - altSaid < 8000))) continue;
    const p = $(id); p.textContent = text; p.className = 'playmsg' + (bad ? ' bad' : '');
  }
}
// Sends one chat command as the logged-in viewer. forms are spellings the game treats alike: Twitch drops a
// message that repeats one of the sender's within 30 seconds, so a repeat goes out in the next spelling, in order.
async function say(forms, done) {
  forms = [].concat(forms);
  if (!auth) return playMsg('Log in with Twitch first.', true);
  const now = Date.now();
  while (sent.length && now - sent[0].at > 30000) sent.shift();
  const last = sent[sent.length - 1];
  if (sending || (last && now - last.at < 1100)) return playMsg('Twitch allows one message a second. Press again.', true);
  if (sent.length >= 18) return playMsg('Twitch allows 20 messages in 30 seconds. Wait a few seconds.', true);
  const used = sent.map(m => m.text), from = forms.indexOf(used.filter(t => forms.includes(t)).pop()) + 1;
  const turn = forms.slice(from).concat(forms.slice(0, from)), next = turn.filter(f => !used.includes(f)).concat(turn.filter(f => used.includes(f) && f !== last.text));
  let text = next[0];
  if (!text) return playMsg('You sent exactly this a moment ago. Twitch does not post the same message twice within 30 seconds.', true);
  sending = true;
  try {
    let res = await post(text);
    for (const other of next.slice(1, 3)) if (res.dup) { text = other; res = await post(text); }   // that one was typed in chat by hand
    if (res.ok) { sent.push({ text, at: Date.now() }); playMsg((auth && auth.mock ? 'Preview, not sent: ' : 'Sent ') + text); const w = wishOf(forms[0]); if (w) addWish(w); if (done) done(); }
    else playMsg(res.msg, true);
  } catch (e) { playMsg('Twitch could not be reached. Nothing was sent.', true); }
  sending = false;
}
// After a command that changes a hero, the page asks GitHub for the newest data instead of waiting for its cache. The
// game saves within about eight seconds, so the first or second look usually has it, and then the rest are skipped. The
// late ones are only for a change still on its way (the game holds an item or skills until a fight is over).
const CHECKS = [7, 15, 30, 60, 100, 180, 280];
let freshT = [], sentAt = 0;
function refreshSoon() {
  for (const t of freshT) clearTimeout(t); sentAt = Date.now();
  freshT = CHECKS.map(s => setTimeout(() => { if (wishes.length || (s <= 60 && dataAt < sentAt)) load(true); }, s * 1000));
}
function sendBox(inputId, buttonId) { say($(inputId).value, () => { $(buttonId).textContent = 'Sent ✓'; refreshSoon(); }); }

// The play bar at the bottom of the page. Heroes fight on their own, so it only has what a viewer still decides:
// joining, rolling for loot, leaving, the spotlight, duels, the brawl, the raid, and !jump / !left / !right for jump rooms,
// the two doors and Dravaxis's heads. A key press does the same as its button.
const ACTS = {
  roll: ['!roll', '!roll1', '!roll2', '!roll3', '!roll4', '!roll5'],   // the game takes any number
  me: ['!me', '!stats', '!gear'], brawl: ['!brawl', '!teamfight'], leave: ['!leave'], join: ['!join', '!play'],
  raid: ['!raid', '!raid me', '!raid in'],   // any word after !raid still signs up
  candle: ['!candle', '!candle now', '!candle go', '!candle up'], sing: ['!sing', '!sing now', '!sing loud', '!sing along'], rift: ['!rift', '!rift in', '!rift go', '!rift now'],   // the Cathedral
  serve: ['!serve', '!serve it', '!serve now', '!serve back'], bow: ['!bow', '!bow now', '!bow low', '!bow deep'], cheers: ['!cheers', '!cheers now', '!cheers all', '!cheers sir'], sit: ['!sit', '!sit now', '!sit down', '!sit still'],   // Vintermoor Manor
  red: ['!red', '!red dish', '!red one', '!red please'], green: ['!green', '!green dish', '!green one', '!green please'], gold: ['!gold', '!gold dish', '!gold one', '!gold please'],
  cut: ['!cut', '!cut now', '!cut it', '!cut free'], stack: ['!stack', '!stack now', '!stack up', '!stack in'], grab: ['!grab', '!grab it', '!grab now', '!grab gold'],   // the Hall of Legends
  jump: ['!jump', '!dodge', '!jump now', '!d'], left: ['!left', '!move left', '!walk left', '!step left'], right: ['!right', '!move right', '!walk right', '!step right'],
};
const KEYS = { r: 'roll', j: 'join', ' ': 'jump', arrowleft: 'left', arrowright: 'right', c: 'candle', s: 'sing', v: 'rift' };
const RAID_KEYS = ['candle', 'sing', 'rift'];   // these keys only send while the viewer's hero is in the Cathedral
// The play bar's buttons can be arranged too, with the boxes: while Arrange is on, drag a button to move it and tap it
// to hide or show it. Kept in this browser only (PLAY_KEY), apart from the boxes; "Reset buttons" forgets it.
// Join fills a whole column, as tall as the rows next to it: the column it is dropped in. A button added to the page later shows at the end.
const PLAY_KEY = 'chatRaidPanel.play';
const arranging = () => document.body.classList.contains('arranging');
const playLayout = (() => {
  let st = null;
  try { const L = JSON.parse(localStorage.getItem(PLAY_KEY) || 'null'); if (L && L.v === 1 && Array.isArray(L.order) && Array.isArray(L.off)) st = L; } catch (e) { /* no storage */ }
  const grid = () => $('playbtns').querySelector('.pgrid');
  function save(g) {
    st = { v: 1, order: [...g.children].map(b => b.dataset.id), off: [...g.children].filter(b => b.classList.contains('poff')).map(b => b.dataset.id) };
    try { localStorage.setItem(PLAY_KEY, JSON.stringify(st)); } catch (e) { /* no storage */ }
    bar();
  }
  function fit(g) {   // Join as tall as the rows the others fill; without Join the grid has three columns
    if (!g) return;
    const all = [...g.children], seen = all.filter(b => arranging() || !b.classList.contains('poff')), join = all.find(b => b.dataset.id === 'join');
    const joinOn = !!join && seen.includes(join);
    g.classList.toggle('nojoin', !joinOn);
    g.style.setProperty('--jr', Math.max(1, Math.ceil((seen.length - (joinOn ? 1 : 0)) / 3)));
    if (joinOn) g.style.setProperty('--jc', all.indexOf(join) % 4 + 1);   // the same column with or without the hidden ones; the others flow around it
  }
  function apply(g) {
    if (st) {
      const known = st.order.map(id => g.querySelector(`[data-id="${id}"]`)).filter(Boolean);
      const rest = [...g.children].filter(b => !known.includes(b));
      for (const b of known.concat(rest)) g.appendChild(b);
      for (const b of g.children) b.classList.toggle('poff', st.off.includes(b.dataset.id));
    }
    for (const b of g.children) b.setAttribute('aria-hidden', b.classList.contains('poff') && !arranging() ? 'true' : 'false');
    fit(g); bar();
  }
  // the strip over the buttons while arranging: what to do, and the reset
  const strip = el('div', 'parr');
  strip.append(el('span', '', 'Play buttons: drag one to move it, tap it to hide or show it.'));
  const reset = el('button', '', 'Reset buttons'); reset.type = 'button';
  reset.addEventListener('click', () => { st = null; try { localStorage.removeItem(PLAY_KEY); } catch (e) { /* no storage */ } $('play').dataset.k = ''; drawPlay(); });
  strip.appendChild(reset); $('playbtns').before(strip);
  function bar() { reset.disabled = !st; }
  // a press that does not move is a tap (hide or show); one that moves drags the button over the others
  $('playbtns').addEventListener('pointerdown', e => {
    const b = e.target.closest('.pgrid > button'); if (!b || !arranging() || e.button > 0) return;
    e.preventDefault();
    const g = b.parentNode, sx = e.clientX, sy = e.clientY; let moved = false;
    const move = ev => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
      if (!moved) { moved = true; b.classList.add('plift'); }
      const o = document.elementFromPoint(ev.clientX, ev.clientY), t = o && o.closest('.pgrid > button');
      if (!t || t === b || t.parentNode !== g) return;
      const kids = [...g.children]; if (kids.indexOf(t) > kids.indexOf(b)) t.after(b); else t.before(b);
      fit(g);
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      b.classList.remove('plift');
      if (!moved) b.classList.toggle('poff');
      save(g); apply(g);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  // Arrange on or off: hidden buttons show (dimmed) only while arranging, so Join's height changes with them
  new MutationObserver(() => { const g = grid(); if (g) apply(g); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  bar();
  return { apply };
})();
const raidNeed = () => Math.max(0, Math.min(...['raid0Ilvl', 'raid1Ilvl', 'raidIlvl', 'raid2Ilvl', 'raid3Ilvl'].map(k => Number(CFG[k]) || 0)));   // the item level of the easiest raid (CFG, as in the game's config.js)
// minutes until the next brawl can start, as far as the page knows (0 = ready)
const brawlRest = () => (brawl && brawl.at > 0 && brawl.minutes > 0 ? Math.max(0, Math.ceil((brawl.at + brawl.minutes * 60000 - Date.now()) / 60000)) : 0);
// The raid buttons: only for a viewer whose hero is in the raid now. A save older than RAID_OLD is from an overlay that
// was closed in the middle of a raid, so it shows nothing. While the viewer is in one, the page asks for new data more often.
const RAID_OLD = 30 * 60000;
const myRaid = () => (raidNow && me && raidNow.roster.includes(me) && Date.now() - (+raidNow.at || 0) < RAID_OLD ? raidNow : null);
const RAID_BOSS = { gristlesnout: 'Gristlesnout', harrowjack: 'Harrowjack', mahobbs: 'Ma Hobbs', thistlewick: 'Mr. Thistlewick', vintermoor: 'Lord Vintermoor', vorgrim: 'Vorgrim', ruukar: 'Ruukar', dravaxis: 'Dravaxis', candelaine: 'Mother Candelaine', dirgemont: 'Maestro Dirgemont', vaelsorrow: "Vael'Sorrow", legend3: 'MysteryRat', legend2: 'iqipi', legend1: 'nepijau' };
const RAID_BTN = [   // the Cathedral's commands: the boss each one is for, and what the button says it does
  ['candle', 'candelaine', 'Candle', 'Sends !candle: against Mother Candelaine your hero kneels 5 seconds at the nearest dark candle to light it. About one hero per dark candle is enough. Key: C'],
  ['sing', 'dirgemont', 'Sing', 'Sends !sing: during Maestro Dirgemont\'s Requiem your hero joins the choir (fallen heroes too). Not too few, not too many. Key: S'],
  ['rift', 'vaelsorrow', 'Rift', 'Sends !rift: when Vael\'Sorrow\'s Rift opens, the first heroes in fight the Echo of Sorrow. A third of the raid has to go in. Key: V'],
];
const MANOR_BTN = [   // the manor's commands, in the same way
  ['serve', 'mahobbs', 'Serve', 'Sends !serve: when Ma Hobbs hands your hero a hot plate, send it back before it bursts. Only for the heroes who hold one'],
  ['bow', 'thistlewick', 'Bow', 'Sends !bow: for Mr. Thistlewick, when he asks for it with a "please". Without "please" it is a trap: press nothing'],
  ['cheers', 'thistlewick', 'Cheers', 'Sends !cheers: for Mr. Thistlewick, when he asks for it with a "please". Without "please" it is a trap: press nothing'],
  ['sit', 'thistlewick', 'Sit', 'Sends !sit: for Mr. Thistlewick, when he asks for it with a "please". Without "please" it is a trap: press nothing'],
  ['red', 'vintermoor', 'Red', 'Sends !red: votes for the red dish when Lord Vintermoor serves the Poisoned Course. A wrong vote hurts your hero'],
  ['green', 'vintermoor', 'Green', 'Sends !green: votes for the green dish when Lord Vintermoor serves the Poisoned Course. A wrong vote hurts your hero'],
  ['gold', 'vintermoor', 'Gold', 'Sends !gold: votes for the golden dish when Lord Vintermoor serves the Poisoned Course. A wrong vote hurts your hero'],
];
const LEGEND_BTN = [   // the Hall of Legends' (iqipi's fight needs no typing). The champion's last phase brings the roots back
  ['cut', 'legend3', 'Cut', 'Sends !cut: when Rootsong ties up part of the raid, free the hero held longest. Heroes in the roots cannot free themselves'],
  ['stack', 'legend1', 'Stack', 'Sends !stack: run under the meteor to share the blow. The more heroes, the better'],
  ['grab', 'legend1', 'Grab', 'Sends !grab: take gold from the Dragonhoard Mimic for more damage. Only the first three get it, everyone later is swallowed'],
  ['cut', 'legend1', 'Cut', 'Sends !cut: when Rootsong ties up part of the raid, free the hero held longest. Heroes in the roots cannot free themselves'],
];
function raidStrip(R, btn) {
  const box = el('div', 'praid'), boss = R.boss === 'trash' ? 'a trash room' : RAID_BOSS[R.boss] || R.boss;
  const t = box.appendChild(el('div', 'praidt', `⚔ In the raid · ${boss} · room ${R.room} of ${R.rooms}`)); t.title = `Your hero is in ${R.name}.`;
  if (R.id === 'cathedral') {
    const row = el('div', 'pextra two');
    for (const [id, bossId, text, title] of RAID_BTN) row.appendChild(btn(R.boss === bossId ? 'send' : '', text, title, ACTS[id]));
    box.appendChild(row);
  }
  const mine = (R.id === 'manor' ? MANOR_BTN : R.id === 'legends' ? LEGEND_BTN : []).filter(M => M[1] === R.boss);   // only this boss's: seven at once would not fit
  if (mine.length) { const row = el('div', 'pextra two'); for (const [id, , text, title] of mine) row.appendChild(btn('send', text, title, ACTS[id])); box.appendChild(row); }
  return box;
}
setInterval(() => { if (myRaid() && !document.hidden) load(apiSpare(20)); }, 45000);
function drawPlay() {
  if (!canLogin) return;
  const on = !!auth;
  $('twbar').classList.remove('hidden');
  $('twlogin').classList.toggle('hidden', on); $('twwhy').classList.toggle('hidden', on); $('twme').classList.toggle('hidden', !on);
  if (on) $('twname').textContent = 'Logged in as ' + (meName || auth.login) + (auth.mock ? ' (preview: nothing is sent)' : '');
  const live = on && loaded;
  $('play').classList.toggle('hidden', !live); document.body.classList.toggle('playing', live);
  if (!live) { $('play').dataset.k = ''; document.body.classList.remove('playraid'); return; }
  const d = chars[me], rest = brawlRest(), il = d ? Math.round(A.heroItemLevel(d)) : 0, R = d && myRaid(), key = d ? [d.cls, rest, il >= raidNeed(), R ? [R.id, R.boss, R.room].join('/') : ''].join() : 'none';
  if ($('play').dataset.k === key) return;   // only rebuilt when the hero in play changes
  $('play').dataset.k = key;
  const box = $('playbtns'); box.textContent = '';
  document.body.classList.toggle('playraid', !!R);
  const btn = (cls, text, title, forms, done) => { const b = el('button', cls, text); b.type = 'button'; if (title) b.title = title; b.addEventListener('click', () => { if (!arranging()) say(forms, done); }); return b; };
  if (!d) {
    playMsg('You have no hero yet.');
    const row = el('div', 'pextra two');
    const mk = el('button', '', 'Design my hero'); mk.type = 'button'; mk.addEventListener('click', () => openBuilder('', -1)); row.appendChild(mk);
    row.appendChild(btn('', 'Random hero now', 'Sends !join: a hero with a random race and class', ACTS.join, refreshSoon));
    box.appendChild(row);
    return;
  }
  playMsg(R && R.id === 'cathedral' ? 'In the Cathedral. Keys: C candle · S sing · V rift · R roll · Space jump.' : 'Heroes fight on their own. Keys: R roll · J join · Space jump · ← → left / right.');
  const row = el('div', 'playrow');
  const grid = el('div', 'pgrid');
  const add = (id, b) => { b.dataset.id = id; grid.appendChild(b); };
  add('join', btn('send pjoin', 'Join', 'Sends !join: your hero walks onto the screen and takes part in the next fight', ACTS.join));
  add('roll', btn('', 'Roll', 'Sends !roll (then !roll1, !roll2 and so on, so Twitch posts every one): roll for the item on screen', ACTS.roll));
  add('leave', btn('', 'Leave', 'Sends !leave: your hero walks off screen. Join brings it back', ACTS.leave));
  add('me', btn('', 'Spot my hero', 'Sends !me: a spotlight on your hero on stream, with your level, gear and skills', ACTS.me));
  { const b = el('button', '', 'Duel'); b.type = 'button'; b.title = 'Opens the duels: challenge any hero, and watch the fights'; b.addEventListener('click', () => { if (!arranging()) openDuel(''); }); add('duel', b); }
  const need = (brawl && brawl.players) || 10;
  add('brawl', btn('', rest ? `Brawl (${rest} min)` : 'Brawl', `Sends !brawl: sign up for the team fight. It starts when ${need} heroes are in, and the winning team spins for an item.`
    + (rest ? ` The brawlers are resting for about ${rest} more ${rest === 1 ? 'minute' : 'minutes'}.` : ''), ACTS.brawl));
  const rNeed = raidNeed(), ready = il >= rNeed;
  const r1Need = Math.max(0, Number(CFG.raidIlvl) || 0), r2Need = Math.max(0, Number(CFG.raid2Ilvl) || 0);
  add('raid', btn(ready ? '' : 'short', 'Raid', `Sends !raid: sign up for a raid while its sign-up is open. Harrowfield Farm takes ${CFG.raid0Min} to ${CFG.raid0Max} heroes of item level ${Number(CFG.raid0Ilvl) || 0} or more, Vintermoor Manor ${CFG.raid1Min} to ${CFG.raid1Max} of ${Number(CFG.raid1Ilvl) || 0} or more, Wyrmhollow Keep ${CFG.raidMin} to ${CFG.raidHeroes} of ${r1Need} or more, `
    + `the Cathedral of Vaelmont ${CFG.raid2Min} to ${CFG.raid2Max} of ${r2Need} or more; yours is ${il}` + (ready ? '.' : ', so it cannot join yet.'), ACTS.raid));
  add('jump', btn('', 'Jump', 'Sends !jump: leap when a jump room in a dungeon calls for it, or when the ground breaks in the raid', ACTS.jump));
  add('left', btn('', '◀ Left', 'Sends !left: at the two doors it votes for the left door, against Dravaxis it fights the left head, against Harrowjack it runs to the left half, anywhere else your hero steps left', ACTS.left));
  add('right', btn('', 'Right ▶', 'Sends !right: at the two doors it votes for the right door, against Dravaxis it fights the right head, against Harrowjack it runs to the right half, anywhere else your hero steps right', ACTS.right));
  if (R) {   // the commands of the room the raid is in stand out
    box.appendChild(raidStrip(R, btn));
    const now = { ruukar: ['jump'], dravaxis: ['left', 'right'], harrowjack: ['left', 'right'] }[R.boss] || [];
    for (const b of grid.children) b.classList.toggle('pnow', now.includes(b.dataset.id));
  }
  row.appendChild(grid); box.appendChild(row);
  playLayout.apply(grid);
  document.body.classList.remove('playmore');
}
document.addEventListener('keydown', e => {
  if (!auth || !chars[me] || e.repeat || e.ctrlKey || e.altKey || e.metaKey || $('skmenu').open || $('itmenu').open || $('shmenu').open || $('delmenu').open) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
  if (e.key === ' ' && /^(BUTTON|A|SUMMARY)$/.test(e.target.tagName)) return;   // Space on a focused button presses that button
  const act = KEYS[e.key.toLowerCase()];
  if (RAID_KEYS.includes(act) && !(myRaid() && myRaid().id === 'cathedral')) return;
  if (act) { e.preventDefault(); say(ACTS[act]); }
});

// ───────────────────────── the target dummy ─────────────────────────
// The hero on this sheet hits a straw dummy (dummy.js: the overlay's fight rules for one hero and a target that never
// fights back). The fight runs until Stop, or until the window closes. Nothing is saved and nothing is sent to chat.
const DM = window.ChatRaidDummy;
let dum = null;   // { d, level, F, on, last, ui }
function openDummy() {
  if (!shown || !DM) return;
  const d = JSON.parse(JSON.stringify(shown)), level = dum ? dum.level : 'medium';
  dum = { d, level, F: DM.start(d, level), on: false, last: 0, ui: 0 };
  $('dumtitle').textContent = `Target dummy · ${d.name}`; $('dumtitle').style.color = A.CLASSES[d.cls].color;
  dumLevels(); dumUI();
  const dlg = $('dumenu'); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}
function dumLevels() {
  const box = $('dumlvl'); box.textContent = '';
  for (const L of DM.LEVELS) {
    const b = el('button', L.id === dum.level ? 'on' : ''); b.type = 'button'; b.setAttribute('aria-pressed', L.id === dum.level ? 'true' : 'false');
    b.appendChild(document.createTextNode(L.name)); b.appendChild(el('small', '', `misses ${L.miss}%`));
    b.addEventListener('click', () => { dum.level = L.id; dumReset(); dumLevels(); });
    box.appendChild(b);
  }
  const L = DM.LEVELS.find(x => x.id === dum.level), hit = A.statsOf(dum.d).hitPct || 0, left = Math.max(0, L.miss - hit);
  $('dummiss').textContent = `A ${L.name.toLowerCase()} dodges ${L.miss}% of hits. ${hit ? `${dum.d.name}'s ${hit}% Hit takes that to ${left}%.` : `${dum.d.name} has no Hit, which would take that down.`}`;
}
function dumReset() { const on = dum.on; dum.F = DM.start(dum.d, dum.level); dum.on = on; dum.last = 0; dumUI(); }
function dumGo(on) { dum.on = on; dum.last = 0; $('dumgo').textContent = on ? 'Stop' : dum.F.t > 0 ? 'Go on' : 'Start'; }
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function dumUI() {
  const F = dum.F, t = F.t, tries = F.hits + F.misses;
  $('dumgo').textContent = dum.on ? 'Stop' : t > 0 ? 'Go on' : 'Start';
  $('dumdps').textContent = t >= 1 ? fmt(F.total / t) : '–';
  const sum = $('dumsum'); sum.textContent = '';
  for (const [k, v] of [['Time', mmss(t)], ['Damage', fmt(F.total)], ['Hits', fmt(F.hits)], ['Crit rate', F.hits ? Math.round(100 * F.crits / F.hits) + '%' : '–'], ['Missed', tries ? `${F.misses} · ${(100 * F.misses / tries).toFixed(1)}%` : '–']]) {
    const c = el('div'); c.appendChild(el('span', '', k)); c.appendChild(el('b', '', v)); sum.appendChild(c);
  }
  const tab = $('dumtab'); tab.textContent = '';
  const rows = Object.entries(F.src).sort((p, q) => q[1].dmg - p[1].dmg); if (!rows.length) return;
  const head = el('div', 'dumrow head'); head.setAttribute('role', 'row');
  for (const h of ['Source', 'Damage', 'Share', 'Hits', 'Crit']) head.appendChild(el(h === 'Source' ? 'b' : 'span', '', h));
  tab.appendChild(head);
  for (const [name, S] of rows) {
    const r = el('div', 'dumrow'); r.setAttribute('role', 'row');
    const bar = el('i'); bar.style.width = (100 * S.dmg / rows[0][1].dmg) + '%'; r.appendChild(bar);
    r.appendChild(el('b', '', name)); r.appendChild(el('span', '', fmt(S.dmg))); r.appendChild(el('span', '', Math.round(100 * S.dmg / F.total) + '%'));
    r.appendChild(el('span', '', fmt(S.hits))); r.appendChild(el('span', '', Math.round(100 * S.crits / S.hits) + '%'));
    tab.appendChild(r);
  }
}
function dumTick(ts) {   // runs the fight in real time and draws it
  const now = ts / 1000;
  if (dum.on) { let dt = Math.min(0.25, dum.last ? now - dum.last : 0); while (dt > 1e-4) { const s = Math.min(1 / 60, dt); DM.step(dum.F, s); dt -= s; } }
  dum.last = now;
  drawDummy(now);
  if (now - dum.ui > 0.3) { dum.ui = now; dumUI(); }
}
function drawDummy(t) {
  const cv = $('dumart'), c = cv.getContext('2d'), W = cv.width, H = cv.height, F = dum.F, a = F.a, b = F.b, d = dum.d, gy = H - 42;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  const hx = 170, dx = 430;
  // the hero, facing the dummy
  const s = Math.min(1.9, (gy - 70) / (A.heroHeight(d) + 30));
  c.save(); c.translate(hx, gy); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(0, 3, 24 * s, 8, 0, 0, Math.PI * 2); c.fill();
  c.scale(s, s);
  const pose = { t, lunge: a.lunge, petAct: a.petAct, specAct: a.specAct, seed: 1 };
  if (a.form === 'cat') A.drawCat(c, d, pose); else A.drawHero(c, d, pose);
  c.restore();
  // its skill bars: each fills as the skill recharges and turns gold when it is ready
  const n = Math.max(2, a.skl.length), bw = 72 / n;
  c.fillStyle = 'rgba(0,0,0,.75)'; c.fillRect(hx - 37, gy + 14, 74, 7);
  a.skl.forEach((S, i) => { if (!S) return; const f = 1 - Math.min(1, a.cd[i] / S.cd); c.fillStyle = f >= 1 ? (Math.sin(t * 10 + i * 2) > 0 ? '#ffe14a' : '#fff6c2') : ['#4aa3ff', '#c08cff', '#ffd76a'][i]; c.fillRect(hx - 36 + i * bw, gy + 15, (bw - 1) * f, 5); });
  c.font = '600 11px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.fillStyle = '#d8c9a8';
  c.fillText(a.skl.map(S => S && S.name).filter(Boolean).join(' · '), hx, gy + 34);
  if (a.used) { c.globalAlpha = Math.min(1, a.used.t * 1.5); c.font = '700 16px "Segoe UI", sans-serif'; outlinedText(c, a.used.name + '!', hx, gy - (A.heroHeight(d) + 34) * s, a.used.col); c.globalAlpha = 1; }
  // the dummy: a post, a straw sack with a target on it, and a sack for a head; it rocks when it is hit
  c.save(); c.translate(dx, gy); c.rotate(Math.sin(t * 30) * b.hurt * 0.35 + Math.sin(t * 1.3) * 0.01);
  c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(0, 3, 40, 9, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6b4a2a'; c.fillRect(-6, -150, 12, 152); c.fillRect(-56, -118, 112, 10);
  c.fillStyle = '#4a3019'; c.fillRect(-30, -4, 60, 8);
  c.fillStyle = '#c9a25a'; rrect(c, -36, -126, 72, 96, 22); c.fill();
  c.strokeStyle = '#8f6c32'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-30 + i * 15, -122); c.lineTo(-26 + i * 13, -34); c.stroke(); }
  for (const [r, col] of [[26, '#f3ead6'], [20, '#c0392b'], [13, '#f3ead6'], [6, '#c0392b']]) { c.fillStyle = col; c.beginPath(); c.arc(0, -80, r, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#c9a25a'; c.beginPath(); c.arc(0, -150, 20, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#8f6c32'; c.stroke();
  c.strokeStyle = '#3a2a14'; c.lineWidth = 2.5; for (const x of [-7, 7]) { c.beginPath(); c.moveTo(x - 3, -155); c.lineTo(x + 3, -149); c.moveTo(x + 3, -155); c.lineTo(x - 3, -149); c.stroke(); }
  c.fillStyle = '#a3763a'; c.fillRect(-14, -132, 28, 6);
  if (b.markT > 0) { c.font = '18px "Segoe UI Emoji", sans-serif'; c.fillText('🎯', 34, -150); }
  if (b.stagger > 0) { c.font = '16px "Segoe UI Emoji", sans-serif'; c.fillText('💫', -34, -165); }
  c.restore();
  // its health: runs down every minute and fills again
  const L = DM.LEVELS.find(x => x.id === dum.level), bx = dx - 60, by = gy - 205;
  c.fillStyle = 'rgba(0,0,0,.75)'; c.fillRect(bx, by, 120, 10); c.fillStyle = b.hp < 0.3 ? '#e04a3a' : '#58d05a'; c.fillRect(bx + 1, by + 1, 118 * b.hp, 8);
  c.font = '600 11px "Segoe UI", sans-serif'; c.fillStyle = '#d8c9a8'; c.textAlign = 'center'; c.fillText(`Training dummy · ${L.name}`, dx, by - 5);
  // the numbers
  for (const f of F.fx) {
    const k = f.age / 1.3, al = Math.max(0, 1 - k * k);
    c.globalAlpha = al; c.font = `700 ${f.size}px "Segoe UI", sans-serif`;
    if (f.kind === 'say') outlinedText(c, f.text, hx + (f.x - 0.5) * 70, gy - (A.heroHeight(d) + 60) * s - f.age * 28 - f.y * 10, f.col);
    else outlinedText(c, f.text, dx + (f.x - 0.5) * 130, gy - 85 - f.y * 50 - f.age * 35, f.col);
  }
  c.globalAlpha = 1;
  if (!dum.on && F.t === 0) { c.font = '600 15px "Segoe UI", sans-serif'; outlinedText(c, 'Press Start', W / 2, 26, '#f0cf7a'); }
  else if (!dum.on) { c.font = '600 15px "Segoe UI", sans-serif'; outlinedText(c, 'Paused', W / 2, 26, '#f0cf7a'); }
}
function outlinedText(c, text, x, y, col) { c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineJoin = 'round'; c.strokeText(text, x, y); c.fillStyle = col; c.fillText(text, x, y); }
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// ───────────────────────── duels ─────────────────────────
// A duel is fought by the stream's game (duel.js, run by the overlay): the page sends !duel <name> as the logged-in
// viewer, waits for the fight to come back in the data (duels: the last ones fought, with what happened in them), and
// plays it back here. Any duel in the list can be watched again.
// A fight: { at, p: [login, login], n: [names], c: [classes], l: [levels], w: the winner's side, secs, hp: [max health],
// k: 1 when the win counted, ev: [[tenths of a second, side, kind, amount, crit, text, health 0, health 1], ...] }
const DUEL_WAIT = [6, 12, 20, 30, 45, 65, 90];   // seconds after a challenge at which the page asks GitHub for the newest data
const DUEL_COOL = 30;   // the game takes one challenge every 30 seconds from each viewer
let duo = null;   // the duel window: { R, t, i, speed, last, fx, hp, lunge, hurt, done, win, wait }
const duelKey = R => R.at + ':' + R.p.join('>');
function openDuel(to) {
  if (!duo) duo = { R: null, t: 0, i: 0, speed: 1, last: 0, fx: [], hp: [1, 1], lunge: [0, 0], hurt: [0, 0], done: false, win: -1, wait: null, sentAt: 0 };
  $('duelwho').value = to && to !== me && chars[to] ? chars[to].name : '';
  duelForm();
  if (!duo.R || to) { const R = duels.slice().reverse().find(x => !to || x.p.includes(to)) || duels[duels.length - 1]; if (R) duelPlay(R); }
  duelList();
  const dlg = $('duelmenu'); if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
}
function duelSay(text, bad) { const p = $('duelmsg'); p.textContent = text || ''; p.className = 'dim duelmsg' + (bad ? ' bad' : ''); }
function duelForm() {
  const ok = !!auth && !!chars[me];
  $('duelwho').disabled = !ok; $('duelgo').disabled = !ok;
  if (duo.wait) return;
  duelSay(ok ? 'Type the name of any hero, yours against theirs.' : auth ? 'You need a hero to duel. Design one, or type !join in chat.' : canLogin ? 'Log in with Twitch to challenge a hero. Anybody can watch the duels below.' : 'Anybody can watch the duels below.');
}
function duelSend(e) {
  e.preventDefault();
  if (!auth) return duelSay('Log in with Twitch first.', true);
  if (!chars[me]) return duelSay('You need a hero to duel.', true);
  const text = $('duelwho').value.trim(), to = findHero(text);
  if (!to) return duelSay(text ? `No hero called "${text}".` : 'Type the name of the hero to duel.', true);
  if (to === me) return duelSay('That is your own hero. Pick somebody else.', true);
  const left = Math.ceil(DUEL_COOL - (Date.now() - duo.sentAt) / 1000);
  if (left > 0) return duelSay(`One duel every ${DUEL_COOL} seconds: wait ${left} more.`, true);
  say(['!duel ' + to, '!challenge ' + to, '!duel @' + to], () => {
    duo.sentAt = Date.now();
    duo.wait = { from: me, to, known: new Set(duels.map(duelKey)), timers: DUEL_WAIT.map(s => setTimeout(() => load(true), s * 1000)), until: Date.now() + (DUEL_WAIT[DUEL_WAIT.length - 1] + 5) * 1000 };
    duelSay(`Challenge sent: ${chars[me].name} against ${chars[to].name}. The stream fights it out now; the fight shows here when it comes back (up to a minute).`);
    if (auth.mock && window.ChatRaidDuel) setTimeout(() => duelMock(me, to), 1500);   // the preview has no stream: it fights here
  });
}
function sampleDuels() {   // the preview's samples: two fights between sample heroes
  const L = Object.keys(chars); if (L.length < 2 || !window.ChatRaidDuel) return [];
  return [[L[0], L[1], 40], [L[2] || L[1], L[0], 7]].map(([p, q, min]) => { const F = window.ChatRaidDuel.fight(chars[p], chars[q]); return { at: Date.now() - min * 60000, p: [p, q], n: [chars[p].name, chars[q].name], c: [chars[p].cls, chars[q].cls], l: [chars[p].level, chars[q].level], w: F.w, secs: F.secs, hp: F.hp, k: 1, ev: F.ev }; });
}
function duelMock(p, q) {   // preview only: what the overlay would do
  const F = window.ChatRaidDuel.fight(chars[p], chars[q]);
  duels = duels.concat({ at: Date.now(), p: [p, q], n: [chars[p].name, chars[q].name], c: [chars[p].cls, chars[q].cls], l: [chars[p].level, chars[q].level], w: F.w, secs: F.secs, hp: F.hp, k: 1, ev: F.ev }).slice(-15);
  duelLoaded();
}
function duelLoaded() {   // new data came in
  if (!duo) return;
  const W = duo.wait;
  if (W) {
    const R = duels.slice().reverse().find(x => x.p[0] === W.from && x.p[1] === W.to && !W.known.has(duelKey(x)));
    if (R) { for (const t of W.timers) clearTimeout(t); duo.wait = null; duelSay(''); duelPlay(R); }
    else if (Date.now() > W.until) { duo.wait = null; duelSay('No answer from the stream. Is it on? If the fight comes later, it shows in the list below.', true); }
  }
  if ($('duelmenu').open) duelList();
}
function duelHero(R, i) {   // the hero as it is now; the one of that class if the viewer plays another one now
  const list = heroesOf(R.p[i]), h = list.find(x => x.on && x.d.cls === R.c[i]) || list.find(x => x.d.cls === R.c[i]);
  return h ? h.d : { name: R.n[i], race: 'human', cls: R.c[i], level: R.l[i], gear: {} };
}
function duelPlay(R) {
  Object.assign(duo, { R, t: -1.4, i: 0, last: 0, fx: [], hp: [1, 1], lunge: [0, 0], hurt: [0, 0], done: false, win: -1 });
  $('dueltitle').textContent = `${R.n[0]} vs ${R.n[1]}`;
  duelList();
}
function duelEvent(R, e) {
  const [, s, k, amt, crit, text, h0, h1] = e, o = 1 - s;
  duo.hp = [h0 / R.hp[0], h1 / R.hp[1]];
  const fx = (i, txt, col, size) => { duo.fx.push({ i, txt, col, size, age: 0, x: Math.random(), y: Math.random() }); if (duo.fx.length > 40) duo.fx.shift(); };
  if (k === 'h') { duo.lunge[s] = 1; duo.hurt[o] = 1; fx(o, (text ? text + ' ' : '') + fmt(amt) + (crit ? '!' : ''), crit ? '#ff9a2e' : text ? '#ffe14a' : '#ffffff', crit ? 23 : text ? 19 : 16); }
  else if (k === 'm') fx(s, '+' + fmt(amt) + (text ? ' ' + text : ''), '#7dff8a', 16);
  else if (k === 'b') fx(s, text, '#bfe6ff', 16);
  else if (k === 's') fx(s, text === 'Shield' ? 'Shield ' + fmt(amt) : text, text === 'Shield' ? '#bfe6ff' : '#ffd76a', 16);
  else if (k === 'r') fx(s, text, '#ff9a2e', 22);
  else if (k === 'w') { duo.done = true; duo.win = s; }
}
function duelSkip() {
  const R = duo.R; if (!R) return;
  while (duo.i < R.ev.length) duelEvent(R, R.ev[duo.i++]);
  duo.t = R.secs; duo.fx = [];
}
function duoTick(ts) {
  const now = ts / 1000, dt = Math.min(0.1, duo.last ? now - duo.last : 0), R = duo.R; duo.last = now;
  if (R && !duo.done) { duo.t += dt * duo.speed; while (duo.i < R.ev.length && R.ev[duo.i][0] / 10 <= duo.t) duelEvent(R, R.ev[duo.i++]); }
  for (const k of [0, 1]) { duo.lunge[k] = Math.max(0, duo.lunge[k] - dt * 5); duo.hurt[k] = Math.max(0, duo.hurt[k] - dt * 4); }
  for (const f of duo.fx) f.age += dt * Math.max(1, duo.speed * 0.7);
  duo.fx = duo.fx.filter(f => f.age < 1.3);
  $('dueltime').textContent = R ? Math.max(0, Math.min(duo.t, R.secs)).toFixed(1) : '–';
  $('duelsub').textContent = R ? `of ${R.secs.toFixed(1)} seconds` : 'seconds';
  drawDuel(now);
}
function drawDuel(t) {
  const cv = $('duelart'), c = cv.getContext('2d'), W = cv.width, H = cv.height, gy = H - 30, R = duo.R;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  c.font = '600 15px "Segoe UI", sans-serif';
  if (!R) { outlinedText(c, duo.wait ? 'Waiting for the stream…' : 'No duels yet. Challenge somebody!', W / 2, H / 2, '#f0cf7a'); return; }
  for (const i of [0, 1]) {
    const d = duelHero(R, i), x = i ? W - 160 : 160, dir = i ? -1 : 1, s = Math.min(1.75, (gy - 95) / (A.heroHeight(d) + 30));
    const dead = duo.done && duo.win !== i, won = duo.done && duo.win === i;
    c.save(); c.translate(x + dir * duo.lunge[i] * 16, gy);
    if (won) { const g = c.createRadialGradient(0, -60, 5, 0, -60, 110); g.addColorStop(0, 'rgba(255,225,74,.35)'); g.addColorStop(1, 'rgba(255,225,74,0)'); c.fillStyle = g; c.fillRect(-120, -180, 240, 200); }
    c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(0, 3, 26 * s, 8, 0, 0, Math.PI * 2); c.fill();
    c.scale(s * dir, s);
    if (duo.hurt[i] > 0) c.globalAlpha = 1 - 0.4 * duo.hurt[i] * (Math.sin(t * 60) > 0 ? 1 : 0.3);
    A.drawHero(c, d, { t: t + i * 0.7, lunge: duo.lunge[i], dead, seed: i + 1 });
    c.restore();
    // name, level and health
    const bx = i ? W - 250 : 30, by = 32, f = Math.max(0, Math.min(1, duo.hp[i]));
    c.font = '700 14px "Segoe UI", sans-serif'; c.textAlign = i ? 'right' : 'left';
    c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineJoin = 'round';
    const label = `${R.n[i]} · level ${R.l[i]} ${A.CLASSES[R.c[i]].name}`, lx = i ? bx + 220 : bx;
    c.strokeText(label, lx, by - 7); c.fillStyle = A.CLASSES[R.c[i]].color; c.fillText(label, lx, by - 7);
    c.fillStyle = 'rgba(0,0,0,.75)'; c.fillRect(bx, by, 220, 13);
    c.fillStyle = f < 0.3 ? '#e04a3a' : '#58d05a'; c.fillRect(i ? bx + 1 + 218 * (1 - f) : bx + 1, by + 1, 218 * f, 11);
    c.font = '600 10.5px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(`${fmt(f * R.hp[i])} / ${fmt(R.hp[i])}`, bx + 110, by + 10.5);
  }
  for (const f of duo.fx) {
    const k = f.age / 1.3, x = (f.i ? W - 160 : 160) + (f.x - 0.5) * 90, y = gy - 150 - f.y * 40 - f.age * 38;
    c.globalAlpha = Math.max(0, 1 - k * k); c.font = `700 ${f.size}px "Segoe UI", sans-serif`; outlinedText(c, f.txt, x, y, f.col);
  }
  c.globalAlpha = 1;
  if (duo.t < 0) { c.font = '700 30px "Segoe UI", sans-serif'; outlinedText(c, duo.t < -0.6 ? 'Duel!' : 'Fight!', W / 2, H / 2 - 20, '#ffe14a'); }
  if (duo.done) {
    c.font = '700 26px "Segoe UI", sans-serif'; outlinedText(c, `${R.n[duo.win]} wins!`, W / 2, H / 2 - 30, '#ffe14a');
    c.font = '600 13px "Segoe UI", sans-serif'; outlinedText(c, `${R.n[1 - duo.win]} bites the dust` + (R.k ? '' : ' · not counted: they met three times today'), W / 2, H / 2 - 8, '#d8c9a8');
  }
}
const agoText = at => { const m = Math.max(0, Math.round((Date.now() - at) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
function duelList() {
  const box = $('duellist'); box.textContent = '';
  if (!duels.length) { box.appendChild(el('p', 'dim', 'Nobody has fought a duel here yet.')); return; }
  for (const R of duels.slice().reverse()) {
    const row = el('div', 'duelrow' + (duo && duo.R && duelKey(duo.R) === duelKey(R) ? ' on' : '')), w = R.w, b = el('b');
    const nm = (i) => { const s = el('span', '', R.n[i]); s.style.color = A.CLASSES[R.c[i]] ? A.CLASSES[R.c[i]].color : ''; s.style.fontSize = '13px'; s.style.fontWeight = '700'; return s; };
    b.appendChild(nm(w)); b.appendChild(document.createTextNode(' beat ')); b.appendChild(nm(1 - w));
    row.appendChild(b); row.appendChild(el('span', '', `${Math.round(R.secs)} s · ${agoText(R.at)}`));
    const go = el('button', '', 'Watch'); go.type = 'button'; go.addEventListener('click', () => duelPlay(R)); row.appendChild(go);
    box.appendChild(row);
  }
}
// ───────────────────────── the altar (Sacrifice tab) ─────────────────────────
// Season 1. Three spare items of one rarity from one hero's bag go on the altar, and !sacrifice burns them in the
// game, which gives that hero one random item for its class, of that rarity or one higher, now and then corrupted (game.js sacrificeCmd; what may go on the
// altar: A.altarOK). The page plays the ritual: the offerings catch fire and spiral into an ember, which glows until
// the new item (marked with rite) turns up in the data; then it bursts and the item rises in a beam of its rarity's
// colour. A viewer who is not logged in copies the command instead, and the page plays it all once the item turns up.
// Phases: idle (choosing), watch (copied, waiting for chat), burn, wait (burnt, waiting for the game), reveal, done.
const ALT = { W: 960, H: 420, vw: 640, cx: 480, cy: 300, burn: 2.6, reveal: 3.4, orb: 205 };
const alt = { login: '', n: -1, picks: [], phase: 'idle', t0: 0, known: null, items: [], found: null, polls: [], parts: [], shake: 0, flash: 0, flashAt: 0, last: 0, heat: 0 };
const altFlash = (k, ms) => { alt.flash = k; alt.flashMs = ms; alt.flashAt = performance.now(); };   // a white flash, fading by the clock
const ALT_SLOTS = [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6].map(q => {   // back, right, left: over points of the rune circle
  const gx = ALT.cx + Math.cos(q) * 160, gy = ALT.cy + Math.sin(q) * 42; return { q, gx, gy, x: gx, y: gy - (q < 0 ? 120 : 92) };
});
const ALT_RUNES = Array.from({ length: 16 }, (_, i) => {   // little carved signs, 2 to 4 strokes each, the same every visit
  const r = n => { const x = Math.sin((i * 7 + n) * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  return Array.from({ length: 2 + Math.floor(r(0) * 3) }, (_, j) => [r(j + 1) * 8 - 4, r(j + 11) * 12 - 6, r(j + 21) * 8 - 4, r(j + 31) * 12 - 6]);
});
// An item for the altar, painted large on a canvas of its own and then drawn small: its glow keeps the size it has on
// the hero sheet. Painted straight onto the altar, the glow (canvas shadows ignore the scale) would cover a small item.
const altPics = [];
function altItem(c, k, it, cls, w, h, t, bare, x, y, dw, dh) {
  const q = 2.5, m = 0.4, W = Math.ceil(w * (1 + 2 * m) * q), H = Math.ceil(h * (1 + 2 * m) * q);
  const o = altPics[k] || (altPics[k] = document.createElement('canvas'));
  if (o.width !== W || o.height !== H) { o.width = W; o.height = H; }
  const g2 = o.getContext('2d'); g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, W, H);
  g2.setTransform(q, 0, 0, q, w * m * q, h * m * q); A.drawItem(g2, it, cls, w, h, t, bare);
  c.drawImage(o, x - dw * (0.5 + m), y - dh * (0.5 + m), dw * (1 + 2 * m), dh * (1 + 2 * m));
}
const hexA = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const altWho = () => (me ? findHero(me) : current || remembered());
const altBusy = () => ['watch', 'burn', 'wait', 'reveal'].includes(alt.phase);
const altHero = () => heroesOf(alt.login).find(x => x.n === alt.n) || null;
const altSpare = h => (h && Array.isArray(h.d.bag) ? h.d.bag.filter(A.altarOK) : []);
const altAll = h => (h ? [...(h.d.bag || []), ...Object.values(h.d.gear || {})].filter(x => x && x.id) : []);
const altPicked = h => alt.picks.map(id => altSpare(h).find(x => x.id === id)).filter(Boolean);
const altColor = it => (it.corrupt ? A.CORRUPT_COLOR : A.RARITY[it.rarity].color);   // a corrupted item comes out in its own light
const altUp = it => alt.items.length > 0 && A.RARITY_KEYS.indexOf(it.rarity) > A.RARITY_KEYS.indexOf(alt.items[0].it.rarity);   // it went up a rarity
function altPhase(p) {
  alt.phase = p; alt.t0 = performance.now();
  if (p === 'reveal') { altFlash(1, 700); alt.shake = 12; altBurst(ALT.cx, ALT.orb, altColor(alt.found.it), 90, 420); altBurst(ALT.cx, ALT.orb, '#ffffff', 40, 300); }
  altCaption(); altCtl();
}
$('altarodds').textContent = `${A.ALTAR_UP}% chance to go up a rarity, as far as Mythic. ${A.ALTAR_CORRUPT}% chance to come out corrupted: a higher item level and a random dark effect. With luck, both.`;
function drawAltar() {
  const k = altWho();
  if (k !== alt.login && !altBusy()) { alt.login = k; alt.n = -1; alt.picks = []; }
  const list = heroesOf(alt.login), box = $('altarheroes'), bag = $('altarbag');
  box.textContent = ''; bag.textContent = '';
  $('altarnone').classList.toggle('hidden', !!list.length);
  if (!list.length) { altCaption(); altCtl(); return; }
  if (!list.some(x => x.n === alt.n)) alt.n = (list.find(x => x.on) || list[0]).n;
  if (list.length > 1) for (const x of list) {   // whose bag: one of the viewer's heroes
    const C = A.CLASSES[x.d.cls], b = el('button', 'altchip'); b.type = 'button';
    b.setAttribute('aria-pressed', x.n === alt.n ? 'true' : 'false');
    const nm = el('b', '', C.name); nm.style.color = C.color;
    b.append(`Hero ${x.n + 1} · `, nm, ` ${x.d.level || 1}`);
    b.addEventListener('click', () => { if (altBusy() || x.n === alt.n) return; alt.n = x.n; alt.picks = []; if (alt.phase === 'done') altPhase('idle'); drawAltar(); });
    box.appendChild(b);
  }
  const h = altHero(), spare = altSpare(h);
  if (!altBusy()) alt.picks = alt.picks.filter(id => spare.some(x => x.id === id));
  const first = spare.find(x => x.id === alt.picks[0]), rar = first ? first.rarity : '';
  for (const r of A.ALTAR_RARITIES.slice().reverse()) {
    const items = spare.filter(x => x.rarity === r).sort((p, q) => A.itemLevel(q) - A.itemLevel(p)); if (!items.length) continue;
    const R = A.RARITY[r], grp = el('div', 'altgrp'), hd = el('h3', '', R.name + (items.length > 3 ? ` · ${items.length}` : '')); hd.style.color = R.color;
    const pips = el('span', 'altneed'); pips.title = items.length < 3 ? `${items.length} of the 3 needed` : 'Enough to burn';
    for (let i = 0; i < 3; i++) pips.appendChild(el('i', i < items.length ? 'lit' : ''));   // an ember for each spare item, three needed
    grp.append(hd, pips);
    const grid = el('div', 'itgrid');
    for (const it of items) {
      const b = itemTile(it, 'alttile', h && h.d.cls), on = alt.picks.includes(it.id);
      b.classList.toggle('on', on); b.classList.toggle('no', altBusy() || (!!rar && r !== rar));
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', `${it.name}, ${R.name} ${A.typeLabel(it)}, item level ${A.itemLevel(it)}`);
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showHover(b, it, h.d, 0); });
      b.addEventListener('pointerleave', hideHover);
      b.addEventListener('click', () => altToggle(it));
      grid.appendChild(b);
    }
    grp.appendChild(grid); bag.appendChild(grp);
  }
  if (!spare.length) bag.appendChild(el('p', 'dim', 'This hero has no spare items that can go on the altar.'));
  altCaption(); altCtl();
}
function altToggle(it) {
  if (altBusy()) return;
  if (alt.phase === 'done') { alt.phase = 'idle'; alt.found = null; }
  $('altarmsg').textContent = '';
  const h = altHero(), first = altPicked(h)[0], i = alt.picks.indexOf(it.id);
  if (i >= 0) alt.picks.splice(i, 1);
  else if (first && first.rarity !== it.rarity) alt.picks = [it.id];   // another rarity starts over
  else if (alt.picks.length < 3) { alt.picks.push(it.id); const s = ALT_SLOTS[alt.picks.length - 1]; altBurst(s.x, s.y, A.RARITY[it.rarity].color, 16, 120); }
  hideHover(); drawAltar();
}
function altCtl() {
  const own = !!auth ? !!alt.login && alt.login === me : canLogin, ready = alt.picks.length === 3 && !altBusy();
  const go = auth ? '🔥 Sacrifice' : '🔥 Log in to sacrifice'; if ($('altargo').textContent !== go) $('altargo').textContent = go;
  $('altargo').classList.toggle('hidden', !own); $('altargo').disabled = !ready;
  $('altarpick').classList.toggle('hidden', own || !ready);
  $('altarcmd').value = '!sacrifice ' + alt.picks.join(' '); $('altarcopy').textContent = 'Copy';
  $('altarctl').classList.toggle('ready', ready);
}
function altCaption() {
  altSay();
  const cap = $('altarcap'), h = altHero(), picked = altPicked(h), n = picked.length, P = alt.phase; cap.textContent = '';
  const line = (text, big, color) => { const e = el(big ? 'b' : 'span', '', text); if (color) e.style.color = color; cap.appendChild(e); };
  if (!h) return;
  if ((P === 'reveal' || P === 'done') && alt.found) {
    const it = alt.found.it, R = A.RARITY[it.rarity];
    line(`${it.icon || A.ICONS[it.slot]} ${it.name}`, true, R.color);
    const CO = A.corruptOf(it);
    if (altUp(it)) line(`Up a rarity: ${R.name}!`, false, R.color);
    if (CO) line(`${CO.C.icon} Corrupted, ${CO.C.name}: ${CO.C.text(CO.v)}`, false, A.CORRUPT_COLOR);
    return;
  }
  if (P === 'watch') return line('Waiting for your !sacrifice in chat…');
  if (P === 'burn') return line('The offering burns…', true, '#ffb347');
  if (P === 'wait') return line('The fire is forging. The game answers in a moment…', true, '#ffb347');
  if (!n) return line('Choose three of one rarity.');
  const R = A.RARITY[picked[0].rarity];
  if (n < 3) return line(`${R.name} · ${n} / 3`, false, R.color);
  line(`${R.name} · ready to burn`, true, R.color);
}
function altStart(burnNow) {
  const h = altHero(); if (!h || alt.picks.length !== 3) return;
  alt.items = altPicked(h).map(it => ({ it, cls: h.d.cls })); alt.known = new Set(altAll(h).map(x => x.id)); alt.found = null;
  for (const t of alt.polls) clearTimeout(t);
  alt.polls = [6, 12, 20, 30, 45, 65, 90, 120].map(s => setTimeout(() => load(true), s * 1000));   // the game saves within seconds
  hideHover(); altPhase(burnNow ? 'burn' : 'watch'); drawAltar();
}
// After new data: has the new item come? (It has an id the hero did not have, and the altar's mark.)
function altarLoaded() {
  if (alt.known && !alt.found && ['watch', 'burn', 'wait'].includes(alt.phase)) {
    const h = altHero(), it = altAll(h).find(x => x.rite && !alt.known.has(x.id));
    if (it) {
      alt.found = { it, cls: h.d.cls }; for (const t of alt.polls) clearTimeout(t); alt.polls = [];
      if (alt.phase === 'wait') altPhase('reveal'); else if (alt.phase === 'watch') altPhase('burn');
    }
  }
  if (tab === 'altar' && !altBusy()) drawAltar();
}
$('altargo').addEventListener('click', () => {
  if (alt.picks.length !== 3 || altBusy()) return;
  if (!auth) return logIn();   // the page sends chat only as a logged-in viewer
  const ids = alt.picks.join(' '); altSaid = Date.now();
  say(['!sacrifice ' + ids, '!altar ' + ids, '!offer ' + ids], () => altStart(true));
});
$('altarcopy').addEventListener('click', () => { copyCommand('altarcmd', 'altarcopy'); if (alt.picks.length === 3 && !altBusy()) altStart(false); });

// particles: fire (a flame's blobs), ember (a slow spark rising), spark (a burst), pull (drawn in to the ember)
function altPart(o) { if (alt.parts.length < 700) alt.parts.push(o); }
function altBurst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const q = Math.random() * Math.PI * 2, v = speed * (0.25 + Math.random() * 0.75);
    altPart({ k: 'spark', x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v * 0.7 - 30, g: 90, life: 0.6 + Math.random() * 0.8, max: 1.4, s: 1.5 + Math.random() * 2.5, col: color });
  }
}
function altFire(x, y, rate, dt, big) {
  for (let i = 0, n = Math.floor(rate * dt + Math.random()); i < n; i++) {
    const life = 0.45 + Math.random() * 0.45;
    altPart({ k: 'fire', x: x + (Math.random() - 0.5) * 24 * big, y, vx: (Math.random() - 0.5) * 30, vy: -(60 + Math.random() * 80) * (0.7 + big * 0.4), g: -20, life, max: life, s: (9 + Math.random() * 9) * big });
  }
}
const FIRE_COL = f => (f > 0.8 ? '#ffe7a0' : f > 0.58 ? '#ffb03a' : f > 0.34 ? '#ff5a14' : '#a8180e');
const altGlow = {};   // a soft round blob of light per colour, drawn for every bit of fire
function glowOf(col) {
  if (altGlow[col]) return altGlow[col];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, hexA(col, 1)); g.addColorStop(0.4, hexA(col, 0.55)); g.addColorStop(1, hexA(col, 0));
  c.fillStyle = g; c.fillRect(0, 0, 64, 64); return (altGlow[col] = cv);
}
function altTick(ts) {
  const cv = $('altarcv'), V = sceneView(cv, ALT); if (!V) return;
  const t = ts / 1000, dt = Math.min(0.05, alt.last ? Math.max(0, t - alt.last) : 0.016); alt.last = t;
  let e = (ts - alt.t0) / 1000;
  if (alt.phase === 'burn' && e >= ALT.burn) {
    alt.shake = 9; altFlash(0.35, 400); altBurst(ALT.cx, ALT.orb, '#ff8a2a', 60, 320);
    altPhase(alt.found ? 'reveal' : 'wait');
  } else if (alt.phase === 'reveal' && e >= ALT.reveal) { alt.picks = []; altPhase('done'); drawAltar(); }
  else if (alt.phase === 'wait' && e > 130) { altPhase('idle'); altSaid = Date.now(); playMsg('The new item has not shown up yet. If the game is not running, nothing burns until it reads the command.', true); drawAltar(); }
  else if (alt.phase === 'watch' && e > 180) { altPhase('idle'); drawAltar(); }
  e = (ts - alt.t0) / 1000;
  const P = alt.phase, h = altHero();
  const offer = ['watch', 'burn'].includes(P) ? alt.items : P === 'idle' && h ? altPicked(h).map(it => ({ it, cls: h.d.cls })) : [];
  const rc = alt.found ? altColor(alt.found.it) : offer[0] ? A.RARITY[offer[0].it.rarity].color : '#ff7a2a';
  const bp = P === 'burn' ? Math.min(1, e / ALT.burn) : 0;   // how far the burning is
  const want = P === 'burn' ? 0.6 + bp : P === 'wait' ? 1.1 : P === 'reveal' ? 0.9 : P === 'done' ? 0.5 : offer.length === 3 ? 0.45 : 0.15 + offer.length * 0.08;
  alt.heat += (want - alt.heat) * Math.min(1, dt * 3);
  const heat = alt.heat;

  // the flames and the embers move first, so they are in place when drawn
  altFire(ALT.cx, ALT.cy - 4, 55 + heat * 90, dt, 0.95 + heat * 0.6);
  if (!V.narrow) for (const bx of SHR.braziers) altFire(bx, SHR.bowl - 6, 32, dt, 0.5);   // the shrine's braziers
  if (Math.random() < dt * (6 + heat * 14)) altPart({ k: 'ember', x: ALT.cx - 220 + Math.random() * 440, y: ALT.cy + 10 + Math.random() * 30, vx: 0, vy: -(18 + Math.random() * 40), g: 0, life: 3 + Math.random() * 2, max: 5, s: 1.2 + Math.random() * 1.6, ph: Math.random() * 9 });
  if (P === 'wait' && Math.random() < dt * 40) { const q = Math.random() * Math.PI * 2, r = 150 + Math.random() * 60; altPart({ k: 'pull', x: ALT.cx + Math.cos(q) * r, y: ALT.orb + Math.sin(q) * r * 0.6, vx: 0, vy: 0, g: 0, life: 1.2, max: 1.2, s: 2 + Math.random() * 2, col: Math.random() < 0.5 ? rc : '#ffb347' }); }
  for (let i = alt.parts.length - 1; i >= 0; i--) {
    const p = alt.parts[i]; p.life -= dt; if (p.life <= 0) { alt.parts.splice(i, 1); continue; }
    if (p.k === 'pull') { const dx = ALT.cx - p.x, dy = ALT.orb - p.y, d = Math.hypot(dx, dy) || 1, v = 90 + (1.2 - p.life) * 260; p.vx = dx / d * v; p.vy = dy / d * v; if (d < 14) p.life = 0; }
    if (p.k === 'ember') p.vx = Math.sin(t * 2 + p.ph) * 14;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
  }
  alt.shake = Math.max(P === 'burn' ? bp * bp * 5 : 0, alt.shake - dt * 14);
  const flash = alt.flash * Math.max(0, 1 - (ts - alt.flashAt) / (alt.flashMs || 1));

  const c = cv.getContext('2d'), W = ALT.W, H = ALT.H, cx = ALT.cx, cy = ALT.cy, TAU = Math.PI * 2;
  c.setTransform(V.sx, 0, 0, V.sy, -V.ox * V.sx, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0;
  shrineScene(c, t, heat, V);   // the shrine around the altar, its braziers and Brother Cinder
  let g;
  c.save();
  const sk = alt.shake; if (sk > 0.2) c.translate((Math.random() - 0.5) * sk, (Math.random() - 0.5) * sk);
  g = c.createRadialGradient(cx, cy + 60, 20, cx, cy + 60, 300); g.addColorStop(0, hexA('#ff5a1f', 0.18 + heat * 0.14)); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, cy - 40, W, H);   // light on the floor
  // the altar: a round slab of dark stone with glowing cracks
  g = c.createLinearGradient(0, cy, 0, cy + 108); g.addColorStop(0, '#2c2220'); g.addColorStop(1, '#100b0b');
  c.fillStyle = g; c.beginPath(); c.moveTo(cx - 240, cy); c.lineTo(cx - 240, cy + 44); c.ellipse(cx, cy + 44, 240, 64, 0, Math.PI, 0, true); c.lineTo(cx + 240, cy); c.closePath(); c.fill();
  g = c.createRadialGradient(cx, cy, 10, cx, cy, 240); g.addColorStop(0, '#4a3a34'); g.addColorStop(1, '#231a18');
  c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, 240, 64, 0, 0, TAU); c.fill();
  c.strokeStyle = '#5a4840'; c.lineWidth = 2; c.stroke();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = hexA('#ff5a1f', 0.25 + heat * 0.5); c.lineWidth = 1.6; c.shadowColor = '#ff4a10'; c.shadowBlur = 6 + heat * 10;
  for (const [x0, y0, x1, y1, x2, y2] of [[120, cy + 40, 150, cy + 62, 140, cy + 88], [470, cy + 44, 500, cy + 66, 520, cy + 90], [300, cy + 66, 318, cy + 88, 308, cy + 106], [210, cy + 60, 236, cy + 80, 226, cy + 102]]) {
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  // the rune circle carved in the slab, red-hot as the fire grows
  const hot = P === 'burn' || P === 'wait' ? '#ffcf70' : '#ff5a1f', spin = t * (0.15 + heat * 0.9) + (P === 'burn' ? bp * bp * 6 : 0);
  c.strokeStyle = hexA(hot, Math.min(1, 0.45 + heat * 0.45)); c.shadowColor = hot; c.shadowBlur = 10 + heat * 16; c.lineWidth = 2.2;
  c.beginPath(); c.ellipse(cx, cy, 200, 52, 0, 0, TAU); c.stroke();
  c.lineWidth = 1.4; c.beginPath(); c.ellipse(cx, cy, 160, 42, 0, 0, TAU); c.stroke();
  c.strokeStyle = hexA(offer.length === 3 ? rc : hot, 0.25 + 0.6 * offer.length / 3 * (0.75 + 0.25 * Math.sin(t * 4)));   // the triangle between the three offerings
  c.lineWidth = 2; c.beginPath(); ALT_SLOTS.forEach((s, i) => (i ? c.lineTo(s.gx, s.gy) : c.moveTo(s.gx, s.gy))); c.closePath(); c.stroke();
  c.lineWidth = 1.3;
  for (let i = 0; i < 24; i++) {   // runes between the two rings, turning
    const q = spin + i * TAU / 24, x = cx + Math.cos(q) * 180, y = cy + Math.sin(q) * 47, R = ALT_RUNES[i % 16];
    c.strokeStyle = hexA(hot, Math.min(1, (0.35 + 0.65 * Math.abs(Math.sin(t * 2.4 + i * 1.7))) * (0.5 + heat * 0.5)));
    c.beginPath(); for (const [a, b, d, f] of R) { c.moveTo(x + a * 0.8, y + b * 0.5); c.lineTo(x + d * 0.8, y + f * 0.5); } c.stroke();
  }
  ALT_SLOTS.forEach((s, i) => {   // the three sockets; a lit one sends light up to its offering
    const full = !!offer[i] && P !== 'burn', col = offer[i] ? A.RARITY[offer[i].it.rarity].color : '#ff7a2a';
    c.fillStyle = hexA(col, full ? 0.55 : 0.18 + 0.1 * Math.sin(t * 3 + i)); c.shadowColor = col; c.shadowBlur = full ? 20 : 6;
    c.beginPath(); c.ellipse(s.gx, s.gy, 22, 7, 0, 0, TAU); c.fill();
    if (full) { g = c.createLinearGradient(0, s.gy, 0, s.y); g.addColorStop(0, hexA(col, 0.4)); g.addColorStop(1, hexA(col, 0.05)); c.fillStyle = g; c.shadowBlur = 0; c.fillRect(s.gx - 10, s.y, 20, s.gy - s.y); }   // it ends behind the offering's middle
  });
  c.shadowBlur = 0;
  // the reveal: a pillar of light, rays turning behind the item, rings running over the slab
  if ((P === 'reveal' || P === 'done') && alt.found) {
    const k = P === 'reveal' ? Math.min(1, e / 0.5) : 1, fade = P === 'done' ? 0.55 : 1, bw = Math.max(1, 70 * k * (1 + 0.06 * Math.sin(t * 20)));
    g = c.createLinearGradient(cx - bw, 0, cx + bw, 0); g.addColorStop(0, hexA(rc, 0)); g.addColorStop(0.35, hexA(rc, 0.35 * fade)); g.addColorStop(0.5, `rgba(255,255,255,${0.7 * fade})`); g.addColorStop(0.65, hexA(rc, 0.35 * fade)); g.addColorStop(1, hexA(rc, 0));
    c.fillStyle = g; c.fillRect(cx - bw, 0, bw * 2, cy);
    c.fillStyle = hexA(rc, 0.13 * fade);
    for (let i = 0; i < 14; i++) {
      const q = t * 0.4 + i * TAU / 14, l = (i % 2 ? 190 : 260) * k;
      c.beginPath(); c.moveTo(cx, ALT.orb); c.lineTo(cx + Math.cos(q - 0.07) * l, ALT.orb + Math.sin(q - 0.07) * l); c.lineTo(cx + Math.cos(q + 0.07) * l, ALT.orb + Math.sin(q + 0.07) * l); c.fill();
    }
    if (P === 'reveal') {
      c.strokeStyle = rc; c.shadowColor = rc; c.shadowBlur = 16;
      for (let i = 0; i < 3; i++) { const p = e * 0.9 - i * 0.22; if (p <= 0 || p >= 1) continue; c.globalAlpha = 1 - p; c.lineWidth = 5 * (1 - p) + 1; c.beginPath(); c.ellipse(cx, cy, 40 + p * 300, (40 + p * 300) * 0.27, 0, 0, TAU); c.stroke(); }
      c.globalAlpha = 1; c.shadowBlur = 0;
    }
  }
  // the fire and everything that glows
  for (const p of alt.parts) {
    const f = p.life / p.max;
    if (p.k === 'fire') { const r = p.s * (0.5 + 0.9 * f); c.globalAlpha = Math.min(1, f * 1.6) * 0.5; c.drawImage(glowOf(FIRE_COL(f)), p.x - r, p.y - r * 1.25, r * 2, r * 2.5); }
    else if (p.k === 'ember') { c.globalAlpha = Math.max(0, Math.min(1, f * 2) * (0.5 + 0.5 * Math.sin(t * 9 + p.ph))); c.fillStyle = '#ffb347'; c.fillRect(p.x, p.y, p.s, p.s); }
    else { c.globalAlpha = Math.min(1, f * 1.6); c.fillStyle = p.col; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
  }
  c.globalAlpha = 1;
  // the offerings: floating over their sockets; burning, they circle faster and faster into the ember
  offer.forEach((o, i) => {
    const s = ALT_SLOTS[i], col = A.RARITY[o.it.rarity].color;
    let x = s.x, y = s.y + Math.sin(t * 1.8 + i * 2.1) * 5, sc = 1, burnt = 0;
    if (P === 'burn') {
      const lift = Math.min(1, bp / 0.3), pull = Math.max(0, Math.min(1, (bp - 0.25) / 0.6)), q = Math.atan2((s.y - ALT.orb) / 0.5, s.x - cx) + pull * pull * 14;
      const r0 = Math.hypot(s.x - cx, (s.y - ALT.orb) / 0.5), r = r0 * (1 - pull * pull), jit = (1 - pull) * lift * 3;
      x = cx + Math.cos(q) * r + (Math.random() - 0.5) * jit; y = ALT.orb + Math.sin(q) * r * 0.5 - lift * 30 * (1 - pull) + (Math.random() - 0.5) * jit;
      sc = 1 - pull * 0.85; burnt = Math.min(1, bp / 0.6);
      if (pull >= 1) return;
      altFire(x, y + 20 * sc, 40 + 80 * bp, dt, 0.5 + sc * 0.5);
    }
    g = c.createRadialGradient(x, y, 4, x, y, 70 * sc); g.addColorStop(0, hexA(col, 0.5)); g.addColorStop(1, hexA(col, 0));
    c.fillStyle = g; c.fillRect(x - 70, y - 70, 140, 140);
    c.globalCompositeOperation = 'source-over';
    g = c.createRadialGradient(x, y, 0, x, y, 34 * sc); g.addColorStop(0, `rgba(20,8,4,${0.55 * (1 - burnt)})`); g.addColorStop(1, 'rgba(20,8,4,0)'); c.fillStyle = g; c.fillRect(x - 34 * sc, y - 34 * sc, 68 * sc, 68 * sc);   // a shade behind it: the item stands in front of the light
    if (sc > 0.02) altItem(c, i, o.it, o.cls, 112, 144, t, true, x, y, 112 * sc, 144 * sc);
    c.globalCompositeOperation = 'lighter';
    if (burnt) { g = c.createRadialGradient(x, y, 2, x, y, 50 * sc); g.addColorStop(0, hexA('#ffcf70', 0.8 * burnt)); g.addColorStop(1, hexA('#ff3a10', 0)); c.fillStyle = g; c.fillRect(x - 60, y - 60, 120, 120); }
  });
  // the ember: born in the burning, it holds the forge until the item comes
  const orb = P === 'burn' ? Math.max(0, (bp - 0.3) / 0.7) : P === 'wait' ? 1 : P === 'reveal' ? Math.max(0, 1 - e / 0.3) : 0;
  if (orb > 0) {
    const r = (8 + 26 * orb) * (1 + 0.12 * Math.sin(t * (P === 'wait' ? 6 : 22))), oc = P === 'wait' || alt.found ? rc : '#ff8a2a';
    g = c.createRadialGradient(cx, ALT.orb, 0, cx, ALT.orb, r * 3.2); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.25, hexA(oc, 0.8)); g.addColorStop(0.6, hexA('#ff4a10', 0.25)); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, ALT.orb, r * 3.2, 0, TAU); c.fill();
    c.strokeStyle = hexA(oc, 0.6 * orb); c.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {   // flames winding into it
      const q0 = t * 3 + i * TAU / 3; c.beginPath();
      for (let j = 0; j <= 24; j++) { const u = j / 24, q = q0 + u * 4, rr = r * (1 + (1 - u) * 3.2), px = cx + Math.cos(q) * rr, py = ALT.orb + Math.sin(q) * rr * 0.6; if (j) c.lineTo(px, py); else c.moveTo(px, py); }
      c.stroke();
    }
  }
  // the new item rises out of the light
  if ((P === 'reveal' || P === 'done') && alt.found) {
    const k = P === 'reveal' ? Math.min(1, e / 1.1) : 1, back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);   // overshoots a little
    const iw = 150 * back, ih = 192 * back, y = ALT.orb + 30 * (1 - k) + Math.sin(t * 1.6) * 4 * k;
    g = c.createRadialGradient(cx, y, 6, cx, y, 120); g.addColorStop(0, hexA(rc, 0.55)); g.addColorStop(1, hexA(rc, 0)); c.fillStyle = g; c.fillRect(cx - 130, y - 130, 260, 260);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.min(1, k * 1.5);
    if (iw > 1) altItem(c, 3, alt.found.it, alt.found.cls, 150, 192, t, false, cx, y, iw, ih);
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ffffff';
    for (let i = 0; i < 10; i++) {   // twinkles around it
      const a = Math.sin(t * 3 + i * 2.3); if (a < 0.4) continue;
      const q = i * 2.4 + t * 0.2, rr = 80 + (i % 3) * 22, px = cx + Math.cos(q) * rr, py = y + Math.sin(q) * rr * 0.8, z = (a - 0.4) * 9;
      c.globalAlpha = a; c.beginPath(); c.moveTo(px, py - z); c.lineTo(px + z * 0.25, py); c.lineTo(px, py + z); c.lineTo(px - z * 0.25, py); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(px - z, py); c.lineTo(px, py + z * 0.25); c.lineTo(px + z, py); c.lineTo(px, py - z * 0.25); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  }
  // empty sockets: a faint ring where an offering goes
  c.globalCompositeOperation = 'lighter';
  if (P === 'idle') ALT_SLOTS.forEach((s, i) => {
    if (offer[i]) return;
    c.strokeStyle = hexA('#ff9a3c', 0.25 + 0.15 * Math.sin(t * 2 + i)); c.lineWidth = 1.5; c.setLineDash([5, 6]); c.lineDashOffset = -t * 12;
    c.beginPath(); c.ellipse(s.x, s.y + Math.sin(t * 1.8 + i * 2.1) * 5, 36, 46, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  });
  c.restore();
  c.globalCompositeOperation = 'source-over';
  if (flash > 0) { c.fillStyle = `rgba(255,248,235,${Math.min(1, flash)})`; c.fillRect(0, 0, W, H); }
  g = c.createRadialGradient(cx, H / 2, H * 0.45, cx, H / 2, V.vw * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.75)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
// ───────────────────────── the enchanting table (Enchant tab) ─────────────────────────
// Season 1. The viewer's elementals in a row of shining drops, the enchants around the table (Minor on the left,
// Greater on the right, Legendary under it; the ones no boss has taught yet as dim cards), and the open hero's items
// below. Choose an item and a known enchant, and !enchant <item> <enchant> binds it (game.js enchantCmd). The table plays
// the binding: the cost's drops spiral into the item, which glows until the data shows the enchant on it, then flares.
// Phases as at the altar: idle, watch (copied), infuse, wait, reveal, done.
const ENC = { W: 960, H: 400, vw: 480, cx: 480, cy: 318, iy: 168, infuse: 2.6, reveal: 2.8 };
const enc = { login: '', n: -1, item: '', rec: '', phase: 'idle', t0: 0, prev: null, job: null, done: null, polls: [], parts: [], flash: 0, flashAt: 0, last: 0, heat: 0, drops: [] };
let ench = null;   // the enchants the realm knows, as the game last saved them: { known: { id: { at, by } } }
const encKnown = id => A.ENCH_START.includes(id) || !!(ench && ench.known && ench.known[id]);
const encBusy = () => ['watch', 'infuse', 'wait', 'reveal'].includes(enc.phase);
const encHero = () => heroesOf(enc.login).find(x => x.n === enc.n) || null;
const encMats = () => { const c = chars[enc.login]; return c && c.elem && typeof c.elem === 'object' ? c.elem : {}; };
const encOK = it => !!it && Object.values(A.ENCH_ON).some(o => o.slots.includes(it.slot));
const encItems = h => (h ? [...A.SLOTS.filter(s => h.d.gear[s]).map(s => ({ it: h.d.gear[s], worn: true })), ...(Array.isArray(h.d.bag) ? h.d.bag : []).map(it => ({ it, worn: false }))].filter(x => x.it && x.it.id && encOK(x.it)) : []);
const encItem = h => { const x = encItems(h).find(y => y.it.id === enc.item); return x ? x.it : null; };
const encShort = E => { const M = encMats(); return Object.keys(E.cost).filter(k => (M[k] || 0) < E.cost[k]); };
function encPhase(p) {
  enc.phase = p; enc.t0 = performance.now();
  if (p === 'reveal' && enc.done) { const col = A.enchColor(A.ENCHANTS[enc.job.rec]); enc.flash = 0.9; enc.flashAt = enc.t0; encBurst(ENC.cx, ENC.iy, col, 80, 360); encBurst(ENC.cx, ENC.iy, '#ffffff', 36, 260); }
  encCaption(); encCtl();
}

// a drop with its point up (r: the radius of its round end), shining in its element's colour, something stirring inside
function dropPath(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y - r * 2.2);
  c.bezierCurveTo(x + r * 0.5, y - r * 1.4, x + r, y - r * 0.7, x + r, y); c.arc(x, y, r, 0, Math.PI);
  c.bezierCurveTo(x - r, y - r * 0.7, x - r * 0.5, y - r * 1.4, x, y - r * 2.2); c.closePath();
}
function paintDrop(c, x, y, r, key, t, seed) {
  const col = A.ELEMENTALS[key].color, star = key === 'starheart', vo = key === 'voidheart';
  c.save();
  c.shadowColor = col; c.shadowBlur = r * 1.1; dropPath(c, x, y, r); c.fillStyle = '#0a0612'; c.fill(); c.shadowBlur = 0;
  c.save(); dropPath(c, x, y, r); c.clip();
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.55, r * 0.1, x, y - r * 0.4, r * 2.3);
  if (vo) { g.addColorStop(0, '#e2c8ff'); g.addColorStop(0.3, '#6a28d0'); g.addColorStop(1, '#06020d'); }
  else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, hexA(col, 0.2)); }
  c.fillStyle = g; c.fillRect(x - r * 2, y - r * 3, r * 4, r * 4.5);
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {   // currents turning inside
    const q = t * (1.1 + i * 0.45) * (i % 2 ? -1 : 1) + seed * 1.7 + i * 2.1;
    c.strokeStyle = star ? `hsla(${Math.round((t * 70 + i * 120 + seed * 40) % 360)},100%,72%,0.6)` : hexA(i === 1 ? '#ffffff' : col, i === 1 ? 0.3 : 0.55);
    c.lineWidth = r * (0.16 - i * 0.03);
    c.beginPath(); c.arc(x + Math.cos(q) * r * 0.15, y - r * 0.45 + Math.sin(q) * r * 0.2, r * (0.42 + 0.16 * i), q, q + 2.1); c.stroke();
  }
  if (star || vo) for (let i = 0; i < 6; i++) {   // stars inside the rare ones
    const u = Math.sin(seed * 9 + i * 12.9898) * 43758.5453, fx = u - Math.floor(u), v = Math.sin(seed * 3 + i * 78.233) * 12543.123, fy = v - Math.floor(v);
    const a = 0.5 + 0.5 * Math.sin(t * 4 + i * 2); c.fillStyle = `rgba(255,255,255,${a})`;
    c.beginPath(); c.arc(x + (fx - 0.5) * r * 1.2, y - r * 0.2 - fy * r * 1.3, r * 0.07 * (1 + a), 0, Math.PI * 2); c.fill();
  }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = Math.max(1, r * 0.07); dropPath(c, x, y, r); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(x - r * 0.38, y - r * 0.6, r * 0.15, r * 0.4, -0.35, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(x + r * 0.35, y + r * 0.35, r * 0.09, 0, Math.PI * 2); c.fill();
  const ph = (t * 0.45 + seed * 0.37) % 2.4;   // now and then a glint runs over it
  if (ph < 0.5) {
    const z = r * 0.9 * Math.sin(ph / 0.5 * Math.PI), px = x + r * 0.45, py = y - r * 1.15;
    c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(px, py - z); c.lineTo(px + z * 0.2, py); c.lineTo(px, py + z); c.lineTo(px - z * 0.2, py); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(px - z, py); c.lineTo(px, py + z * 0.2); c.lineTo(px + z, py); c.lineTo(px, py - z * 0.2); c.closePath(); c.fill();
  }
  c.restore();
}
const dropIcons = {};
function dropIcon(key) {   // a still drop as a small picture, for the costs on the cards
  if (dropIcons[key]) return dropIcons[key];
  const cv = document.createElement('canvas'); cv.width = 30; cv.height = 38;
  paintDrop(cv.getContext('2d'), 15, 27, 9, key, 0.3, 1);
  return (dropIcons[key] = cv.toDataURL());
}

function drawEnch() {
  const k = altWho();
  if (k !== enc.login && !encBusy()) { enc.login = k; enc.n = -1; enc.item = ''; enc.rec = ''; }
  const list = heroesOf(enc.login), M = encMats();
  $('enchnone').classList.toggle('hidden', !!list.length);
  const row = $('enchelems'); row.textContent = ''; enc.drops = [];
  row.classList.toggle('hidden', !list.length);
  if (list.length) Object.keys(A.ELEMENTALS).forEach((key, i, all) => {
    const E = A.ELEMENTALS[key], n = M[key] || 0, box = el('div', 'edrop' + (n ? '' : ' none') + (E.rare && !A.ELEMENTALS[all[i - 1]].rare ? ' gap' : ''));
    box.setAttribute('role', 'listitem'); box.setAttribute('aria-label', `${E.name}: ${n}`); box.title = E.rare ? `${E.name}: only the raids' last bosses drop it` : `${E.name}: from last bosses of this element`;
    const cv = document.createElement('canvas'); cv.width = 112; cv.height = 136; cv.setAttribute('aria-hidden', 'true');
    const nm = el('span', '', E.name); nm.style.color = E.color;
    box.append(cv, el('b', '', String(n)), nm); row.appendChild(box); enc.drops.push({ cv, key, i });
  });
  if (!list.some(x => x.n === enc.n)) enc.n = list.length ? (list.find(x => x.on) || list[0]).n : -1;
  const chips = $('enchheroes'); chips.textContent = '';
  if (list.length > 1) for (const x of list) {
    const C = A.CLASSES[x.d.cls], b = el('button', 'altchip'); b.type = 'button';
    b.setAttribute('aria-pressed', x.n === enc.n ? 'true' : 'false');
    const nm = el('b', '', C.name); nm.style.color = C.color;
    b.append(`Hero ${x.n + 1} · `, nm, ` ${x.d.level || 1}`);
    b.addEventListener('click', () => { if (encBusy() || x.n === enc.n) return; enc.n = x.n; enc.item = ''; if (enc.phase === 'done') encPhase('idle'); drawEnch(); });
    chips.appendChild(b);
  }
  const h = encHero();
  if (!encBusy() && enc.item && !encItem(h)) enc.item = '';
  for (const [id, tier] of [['enchminor', 'minor'], ['enchgreater', 'greater'], ['enchlegend', 'legendary']]) {
    const box = $(id); box.textContent = '';
    for (const r of Object.keys(A.ENCHANTS).filter(r => A.ENCHANTS[r].tier === tier).sort((p, q) => encKnown(q) - encKnown(p))) box.appendChild(encCard(r, h));
  }
  const grid = $('enchitems'), R = enc.rec && A.ENCHANTS[enc.rec]; grid.textContent = '';
  const items = encItems(h);
  for (const x of items) {
    const it = x.it, E = A.enchOf(it), b = itemTile(it, 'enctile', h && h.d.cls), Rr = A.RARITY[it.rarity];
    if (x.worn) b.appendChild(el('div', 'lb', 'Worn'));
    if (E) { b.classList.add('enchd'); b.style.setProperty('--ec', A.enchColor(E)); b.appendChild(el('div', 'ebadge', '✦')); }
    b.classList.toggle('on', enc.item === it.id); b.classList.toggle('no', encBusy() || (!!R && !A.enchFits(R, it)));
    b.setAttribute('aria-pressed', enc.item === it.id ? 'true' : 'false');
    b.setAttribute('aria-label', `${it.name}, ${Rr ? Rr.name + ' ' : ''}${A.typeLabel(it)}${x.worn ? ', worn' : ''}${E ? ', enchanted with ' + E.name : ''}`);
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showHover(b, it, h.d, 0); });
    b.addEventListener('pointerleave', hideHover);
    b.addEventListener('click', () => {
      if (encBusy()) return;
      if (enc.phase === 'done') { enc.phase = 'idle'; enc.done = null; }
      enc.item = enc.item === it.id ? '' : it.id;
      if (enc.item && R && !A.enchFits(R, it)) enc.rec = '';
      $('enchmsg').textContent = ''; hideHover(); drawEnch();
    });
    grid.appendChild(b);
  }
  if (h && !items.length) grid.appendChild(el('p', 'dim', 'This hero has no items to enchant yet.'));
  encCaption(); encCtl();
}
function encCard(id, h) {
  const E = A.ENCHANTS[id], T = A.ENCH_TIERS[E.tier], b = el('button', 'rcard ' + E.tier); b.type = 'button';
  const top = el('div', 'rtop');
  if (!encKnown(id)) {
    b.classList.add('locked'); b.setAttribute('aria-disabled', 'true');
    b.title = E.tier === 'legendary' ? 'Only the last boss of a raid can teach it.' : 'The last boss of a dungeon or raid may teach it.';
    b.setAttribute('aria-label', `Undiscovered ${T.name} enchant. ${b.title}`);
    top.append(el('span', 'rseal', '?'), el('b', '', 'Undiscovered')); b.appendChild(top);
    return b;
  }
  const it = encItem(h), fits = !it || A.enchFits(E, it), M = encMats();
  b.classList.toggle('sel', enc.rec === id); b.classList.toggle('nofit', !fits); b.classList.toggle('poor', encShort(E).length > 0);
  const nm = el('b', '', E.name); nm.style.color = A.enchColor(E);
  top.append(nm, el('span', 'rslot', A.ENCH_ON[E.on].name)); b.appendChild(top);
  b.appendChild(el('div', 'rfx', A.enchParts(E, h ? h.d.cls : '').join(' · ') + (E.tier === 'legendary' ? ' · past the caps' : '')));
  const cost = el('div', 'rcost');
  for (const k in E.cost) {
    const have = M[k] || 0, s = el('span', 'rc' + (have < E.cost[k] ? ' no' : '')), im = document.createElement('img');
    im.src = dropIcon(k); im.alt = ''; s.title = A.ELEMENTALS[k].name; s.append(im, `${have}/${E.cost[k]}`); cost.appendChild(s);
  }
  b.appendChild(cost);
  const by = ench && ench.known && ench.known[id] && ench.known[id].by; if (by) b.appendChild(el('div', 'rby', 'Taught by ' + by));
  b.setAttribute('aria-pressed', enc.rec === id ? 'true' : 'false');
  b.setAttribute('aria-label', `${E.name}, ${T.name} ${A.ENCH_ON[E.on].name} enchant: ${A.enchParts(E, h ? h.d.cls : '').join(', ')}. Costs ${Object.keys(E.cost).map(k => E.cost[k] + ' ' + A.ELEMENTALS[k].name).join(', ')}.`);
  b.addEventListener('click', () => {
    if (encBusy()) return;
    if (enc.phase === 'done') { enc.phase = 'idle'; enc.done = null; }
    enc.rec = enc.rec === id ? '' : id;
    const cur = encItem(encHero()); if (enc.rec && cur && !A.enchFits(E, cur)) enc.item = '';
    if (enc.rec) encBurst(ENC.cx, ENC.cy - 10, A.enchColor(E), 24, 160);
    $('enchmsg').textContent = ''; drawEnch();
  });
  return b;
}
function encReady() {
  const it = encItem(encHero()), E = enc.rec && A.ENCHANTS[enc.rec];
  return !!(it && E && encKnown(enc.rec) && A.enchFits(E, it) && it.ench !== enc.rec && !encShort(E).length);
}
function encCtl() {
  const own = !!auth ? !!enc.login && enc.login === me : canLogin, ready = encReady() && !encBusy();
  const go = auth ? '✨ Enchant' : '✨ Log in to enchant'; if ($('enchgo').textContent !== go) $('enchgo').textContent = go;
  $('enchgo').classList.toggle('hidden', !own); $('enchgo').disabled = !ready;
  $('enchpick').classList.toggle('hidden', own || !ready);
  $('enchcmd').value = `!enchant ${enc.item} ${enc.rec}`; $('enchcopy').textContent = 'Copy';
  $('enchctl').classList.toggle('ready', ready);
}
function encCaption() {
  encSay();
  const cap = $('enchcap'), h = encHero(), P = enc.phase; cap.textContent = '';
  const line = (text, big, color) => { const e = el(big ? 'b' : 'span', '', text); if (color) e.style.color = color; cap.appendChild(e); };
  if (!h) return;
  if ((P === 'reveal' || P === 'done') && enc.done) {
    const E = A.ENCHANTS[enc.job.rec];
    line('✦ ' + E.name, true, A.enchColor(E)); line(`bound to ${enc.done.it.name}: ${A.enchParts(E, enc.done.cls).join(', ')}`); return;
  }
  if (P === 'watch') return line('Waiting for your !enchant in chat…');
  if (P === 'infuse') return line('The elementals pour in…', true, '#c9a8ff');
  if (P === 'wait') return line('The enchant is binding. The game answers in a moment…', true, '#c9a8ff');
  const it = encItem(h), E = enc.rec && A.ENCHANTS[enc.rec], old = it && A.enchOf(it);
  if (!it && !E) return line('Choose an item and an enchant.');
  if (!E) return line(`${it.name}${old ? ' · ' + old.name : ''}`, false, old ? A.enchColor(old) : (A.RARITY[it.rarity] || {}).color);
  if (!it) return line(`${E.name} · choose a ${A.ENCH_ON[E.on].name.toLowerCase()}`, false, A.enchColor(E));
  if (!A.enchFits(E, it)) return line(`${E.name} does not go on ${it.name}.`);
  if (it.ench === enc.rec) return line(`${it.name} already has ${E.name}.`);
  const short = encShort(E), M = encMats();
  if (short.length) return line('Needs ' + short.map(k => `${E.cost[k] - (M[k] || 0)} ${A.ELEMENTALS[k].name}`).join(', ') + ' more', false, '#ff8a7a');
  line(`${E.name} on ${it.name}`, true, A.enchColor(E));
  line(A.enchParts(E, h.d.cls).join(', ') + (old ? ` · replaces ${old.name}` : ''));
}
function encStart(now) {
  const h = encHero(), it = encItem(h); if (!it || !enc.rec) return;
  enc.prev = { id: it.id, at: it.enchAt || 0 };
  enc.job = { it: JSON.parse(JSON.stringify(it)), cls: h.d.cls, rec: enc.rec, cost: Object.keys(A.ENCHANTS[enc.rec].cost) }; enc.done = null;
  for (const t of enc.polls) clearTimeout(t);
  enc.polls = [6, 12, 20, 30, 45, 65, 90, 120].map(s => setTimeout(() => load(true), s * 1000));
  hideHover(); encPhase(now ? 'infuse' : 'watch'); drawEnch();
}
// After new data: is the enchant on the item now? (A new enchAt on it, with that enchant.)
function enchLoaded() {
  if (enc.prev && enc.job && !enc.done && ['watch', 'infuse', 'wait'].includes(enc.phase)) {
    const h = encHero(), x = encItems(h).find(y => y.it.id === enc.prev.id);
    if (x && x.it.ench === enc.job.rec && (x.it.enchAt || 0) !== enc.prev.at) {
      enc.done = { it: x.it, cls: h.d.cls }; for (const t of enc.polls) clearTimeout(t); enc.polls = [];
      if (enc.phase === 'wait') encPhase('reveal'); else if (enc.phase === 'watch') encPhase('infuse');
    }
  }
  if (tab === 'ench' && !encBusy()) drawEnch();
}
$('enchgo').addEventListener('click', () => {
  if (!encReady() || encBusy()) return;
  if (!auth) return logIn();   // the page sends chat only as a logged-in viewer
  altSaid = Date.now();
  say([`!enchant ${enc.item} ${enc.rec}`, `!ench ${enc.item} ${enc.rec}`], () => encStart(true));
});
$('enchcopy').addEventListener('click', () => { copyCommand('enchcmd', 'enchcopy'); if (encReady() && !encBusy()) encStart(false); });

function encPart(o) { if (enc.parts.length < 600) enc.parts.push(o); }
function encBurst(x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const q = Math.random() * Math.PI * 2, v = speed * (0.25 + Math.random() * 0.75);
    encPart({ k: 'spark', x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v * 0.7 - 20, g: 60, life: 0.6 + Math.random() * 0.8, max: 1.4, s: 1.5 + Math.random() * 2.5, col: color });
  }
}
function encTick(ts) {
  const t = ts / 1000;
  for (const D of enc.drops) {   // the row of elementals
    const c = D.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 112, 136);
    paintDrop(c, 56, 96 + Math.sin(t * 1.8 + D.i * 0.9) * 4, 26, D.key, t, D.i + 1);
  }
  const cv = $('enchcv'), V = sceneView(cv, ENC); if (!V) return;
  const dt = Math.min(0.05, enc.last ? Math.max(0, t - enc.last) : 0.016); enc.last = t;
  let e = (ts - enc.t0) / 1000;
  if (enc.phase === 'infuse' && e >= ENC.infuse) { enc.flash = 0.35; enc.flashAt = ts; encPhase(enc.done ? 'reveal' : 'wait'); }
  else if (enc.phase === 'reveal' && e >= ENC.reveal) { enc.rec = ''; encPhase('done'); drawEnch(); }
  else if (enc.phase === 'wait' && e > 130) { encPhase('idle'); altSaid = Date.now(); playMsg('The enchant has not shown up yet. If the game is not running, nothing happens until it reads the command.', true); drawEnch(); }
  else if (enc.phase === 'watch' && e > 180) { encPhase('idle'); drawEnch(); }
  e = (ts - enc.t0) / 1000;
  const P = enc.phase, h = encHero(), TAU = Math.PI * 2, cx = ENC.cx, cy = ENC.cy, W = ENC.W, H = ENC.H;
  const show = ['watch', 'infuse', 'wait'].includes(P) ? enc.job : (P === 'reveal' || P === 'done') && enc.done ? enc.done : (h && encItem(h) ? { it: encItem(h), cls: h.d.cls } : null);
  const E = P === 'idle' ? (enc.rec && A.ENCHANTS[enc.rec]) || null : enc.job ? A.ENCHANTS[enc.job.rec] : null;
  const has = show && A.enchOf(show.it), col = E ? A.enchColor(E) : has ? A.enchColor(has) : '#7fa8ff';
  const bp = P === 'infuse' ? Math.min(1, e / ENC.infuse) : 0;
  const want = P === 'infuse' ? 0.6 + bp : P === 'wait' ? 1.1 : P === 'reveal' ? 0.9 : P === 'done' ? 0.55 : (show ? 0.3 : 0.15) + (E ? 0.25 : 0);
  enc.heat += (want - enc.heat) * Math.min(1, dt * 3); const heat = enc.heat;
  if (Math.random() < dt * (8 + heat * 30)) { const q = Math.random() * TAU, r = Math.random(); encPart({ k: 'mote', x: cx + Math.cos(q) * 130 * r, y: cy + Math.sin(q) * 34 * r, vx: 0, vy: -(20 + Math.random() * 50) * (1 + heat), g: 0, life: 2 + Math.random() * 1.5, max: 3.5, s: 1.2 + Math.random() * 1.8, col: Math.random() < 0.6 ? col : '#ffffff', ph: Math.random() * 9 }); }
  if (P === 'wait' && Math.random() < dt * 40) { const q = Math.random() * TAU, r = 120 + Math.random() * 50; encPart({ k: 'pull', x: cx + Math.cos(q) * r, y: ENC.iy + Math.sin(q) * r * 0.7, vx: 0, vy: 0, g: 0, life: 1.2, max: 1.2, s: 2 + Math.random() * 2, col: Math.random() < 0.6 ? col : '#ffffff' }); }
  for (let i = enc.parts.length - 1; i >= 0; i--) {
    const p = enc.parts[i]; p.life -= dt; if (p.life <= 0) { enc.parts.splice(i, 1); continue; }
    if (p.k === 'pull') { const dx = cx - p.x, dy = ENC.iy - p.y, d = Math.hypot(dx, dy) || 1, v = 80 + (1.2 - p.life) * 240; p.vx = dx / d * v; p.vy = dy / d * v; if (d < 12) p.life = 0; }
    if (p.k === 'mote') p.vx = Math.sin(t * 2 + p.ph) * 10;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
  }

  const c = cv.getContext('2d');
  c.setTransform(V.sx, 0, 0, V.sy, -V.ox * V.sx, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0;
  studyScene(c, t, heat, V);   // Elowen's Arcanum around the table
  let g;
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 40; i++) {   // dust in the air, twinkling
    const u = Math.sin(i * 91.7) * 43758.5, fx = u - Math.floor(u), v = Math.sin(i * 47.3) * 24634.6, fy = v - Math.floor(v);
    c.fillStyle = `rgba(200,180,255,${0.08 + 0.12 * Math.abs(Math.sin(t * 0.8 + i))})`; c.fillRect(fx * W, fy * (H - 120), 1.5, 1.5);
  }
  g = c.createRadialGradient(cx, cy, 10, cx, cy, 220); g.addColorStop(0, hexA(col, 0.12 + heat * 0.18)); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'source-over';
  // the table: a pedestal, and a round top of dark stone with a gold rim
  g = c.createLinearGradient(cx - 40, 0, cx + 40, 0); g.addColorStop(0, '#120c18'); g.addColorStop(0.5, '#2e2238'); g.addColorStop(1, '#120c18');
  c.fillStyle = g; c.beginPath(); c.moveTo(cx - 34, cy + 30); c.lineTo(cx + 34, cy + 30); c.lineTo(cx + 56, H); c.lineTo(cx - 56, H); c.closePath(); c.fill();
  g = c.createLinearGradient(0, cy, 0, cy + 60); g.addColorStop(0, '#3a2c44'); g.addColorStop(1, '#140e1a');
  c.fillStyle = g; c.beginPath(); c.moveTo(cx - 165, cy); c.lineTo(cx - 165, cy + 16); c.ellipse(cx, cy + 16, 165, 44, 0, Math.PI, 0, true); c.lineTo(cx + 165, cy); c.closePath(); c.fill();
  g = c.createRadialGradient(cx, cy, 10, cx, cy, 170); g.addColorStop(0, '#3c2e4c'); g.addColorStop(1, '#1c1424');
  c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, 165, 44, 0, 0, TAU); c.fill();
  c.strokeStyle = '#a8864a'; c.lineWidth = 3; c.stroke(); c.strokeStyle = 'rgba(255,230,160,0.25)'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, cy - 1, 160, 42, 0, Math.PI, TAU); c.stroke();
  // the circle on it, in the enchant's colour, turning faster as it works
  c.globalCompositeOperation = 'lighter';
  const spin = t * (0.2 + heat * 0.8) + (P === 'infuse' ? bp * bp * 5 : 0);
  c.strokeStyle = hexA(col, Math.min(1, 0.35 + heat * 0.5)); c.shadowColor = col; c.shadowBlur = 8 + heat * 14; c.lineWidth = 2;
  c.beginPath(); c.ellipse(cx, cy, 138, 36, 0, 0, TAU); c.stroke();
  c.lineWidth = 1.3; c.beginPath(); c.ellipse(cx, cy, 108, 28, 0, 0, TAU); c.stroke();
  c.beginPath();   // two triangles, turning the other way
  for (let k = 0; k < 2; k++) for (let i = 0; i <= 3; i++) { const q = -spin * 0.6 + k * Math.PI / 3 + i * TAU / 3, px = cx + Math.cos(q) * 108, py = cy + Math.sin(q) * 28; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
  c.stroke();
  for (let i = 0; i < 20; i++) {
    const q = spin + i * TAU / 20, x = cx + Math.cos(q) * 123, y = cy + Math.sin(q) * 32, R = ALT_RUNES[i % 16];
    c.strokeStyle = hexA(i % 2 ? col : '#ffffff', Math.min(1, (0.3 + 0.7 * Math.abs(Math.sin(t * 2.2 + i * 1.3))) * (0.4 + heat * 0.6)));
    c.beginPath(); for (const [a, b, d, f] of R) { c.moveTo(x + a * 0.7, y + b * 0.45); c.lineTo(x + d * 0.7, y + f * 0.45); } c.stroke();
  }
  c.shadowBlur = 0;
  const bob = Math.sin(t * 1.6) * 5, iy = ENC.iy + bob;
  if (show) {   // light rising from the circle to the item
    g = c.createLinearGradient(0, cy, 0, iy - 40); g.addColorStop(0, hexA(col, 0.25 + heat * 0.25)); g.addColorStop(1, hexA(col, 0));
    c.fillStyle = g; c.beginPath(); c.moveTo(cx - 60, cy); c.lineTo(cx + 60, cy); c.lineTo(cx + 26, iy - 40); c.lineTo(cx - 26, iy - 40); c.closePath(); c.fill();
  }
  if (P === 'infuse' || P === 'wait') {   // three beams from the circle into the item
    c.lineWidth = 2 + heat * 2; c.shadowColor = col; c.shadowBlur = 14;
    for (let i = 0; i < 3; i++) {
      const q = spin + i * TAU / 3, x = cx + Math.cos(q) * 138, y = cy + Math.sin(q) * 36;
      g = c.createLinearGradient(x, y, cx, iy); g.addColorStop(0, hexA(col, 0.1)); g.addColorStop(1, hexA('#ffffff', 0.7 * Math.min(1, heat)));
      c.strokeStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(cx, iy); c.stroke();
    }
    c.shadowBlur = 0;
  }
  if ((P === 'reveal' || P === 'done') && enc.done) {   // rays behind the item, rings over the table
    const k = P === 'reveal' ? Math.min(1, e / 0.5) : 1, fade = P === 'done' ? 0.5 : 1;
    c.fillStyle = hexA(col, 0.14 * fade);
    for (let i = 0; i < 12; i++) { const q = t * 0.5 + i * TAU / 12, l = (i % 2 ? 150 : 210) * k; c.beginPath(); c.moveTo(cx, iy); c.lineTo(cx + Math.cos(q - 0.08) * l, iy + Math.sin(q - 0.08) * l); c.lineTo(cx + Math.cos(q + 0.08) * l, iy + Math.sin(q + 0.08) * l); c.fill(); }
    if (P === 'reveal') {
      c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 14;
      for (let i = 0; i < 3; i++) { const p = e * 0.9 - i * 0.22; if (p <= 0 || p >= 1) continue; c.globalAlpha = 1 - p; c.lineWidth = 4 * (1 - p) + 1; c.beginPath(); c.ellipse(cx, cy, 30 + p * 220, (30 + p * 220) * 0.27, 0, 0, TAU); c.stroke(); }
      c.globalAlpha = 1; c.shadowBlur = 0;
    }
  }
  // the drops of the enchant's cost, circling the item; while it works they spiral into it
  const orbit = E && (P === 'idle' || P === 'watch' || P === 'infuse') ? Object.keys(E.cost) : [];
  const ring = []; while (orbit.length && ring.length < Math.max(3, orbit.length * 2)) ring.push(orbit[ring.length % orbit.length]);
  const pull = P === 'infuse' ? Math.max(0, Math.min(1, (bp - 0.1) / 0.75)) : 0;
  const dropAt = i => { const q = t * (0.8 + pull * pull * 8) + i * TAU / ring.length + pull * pull * 6, r = 1 - pull * pull; return { x: cx + Math.cos(q) * 125 * r, y: iy + 34 + Math.sin(q) * 30 * r - pull * 30, z: Math.sin(q), sc: 1 - pull * 0.6 }; };
  const drawRing = front => ring.forEach((key, i) => {
    const p = dropAt(i); if ((p.z > 0) !== front || pull >= 1) return;
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.75 + 0.25 * (p.z + 1) / 2; paintDrop(c, p.x, p.y, 9 * p.sc * (0.85 + 0.15 * (p.z + 1) / 2), key, t, i + 3); c.globalAlpha = 1;
    if (P === 'infuse' && Math.random() < dt * 30) encPart({ k: 'spark', x: p.x, y: p.y - 10, vx: (Math.random() - 0.5) * 30, vy: -20, g: 0, life: 0.5, max: 0.5, s: 2, col: A.ELEMENTALS[key].color });
  });
  drawRing(false);
  if (show) {   // the item, floating
    const pulse = P === 'wait' ? 1 + 0.04 * Math.sin(t * 6) : P === 'infuse' ? 1 + 0.05 * bp * Math.sin(t * 30) : P === 'reveal' ? 1 + 0.25 * Math.max(0, 1 - e / 0.6) : 1;
    c.globalCompositeOperation = 'lighter';
    g = c.createRadialGradient(cx, iy, 6, cx, iy, 110); g.addColorStop(0, hexA(col, 0.25 + heat * 0.35)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.fillRect(cx - 120, iy - 120, 240, 240);
    c.globalCompositeOperation = 'source-over';
    const iw = 132 * pulse, ih = 168 * pulse; c.save(); c.translate(cx, iy); c.rotate(Math.sin(t * 0.9) * 0.05); c.translate(-iw / 2, -ih / 2); A.drawItem(c, show.it, show.cls, iw, ih, t); c.restore();
    const lit = (P === 'reveal' || P === 'done') ? A.enchOf(enc.done.it) : P === 'idle' || P === 'watch' ? has : null;
    if (lit || P === 'infuse' || P === 'wait') {   // an enchanted item shimmers in its enchant's colour
      const lc = lit ? A.enchColor(lit) : col; c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        const q = t * 1.3 + i * TAU / 8, a = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7), px = cx + Math.cos(q) * 56, py = iy + Math.sin(q) * 70, z = 2 + a * 4;
        c.fillStyle = hexA(i % 2 ? '#ffffff' : lc, a); c.beginPath(); c.moveTo(px, py - z); c.lineTo(px + z * 0.25, py); c.lineTo(px, py + z); c.lineTo(px - z * 0.25, py); c.closePath(); c.fill();
      }
      if (P === 'infuse' || P === 'wait') { g = c.createRadialGradient(cx, iy, 4, cx, iy, 70); g.addColorStop(0, hexA('#ffffff', 0.25 * heat)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.fillRect(cx - 80, iy - 80, 160, 160); }
    }
  } else {   // nothing chosen: an empty ring where the item goes
    c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA('#b8a0ff', 0.3 + 0.12 * Math.sin(t * 2)); c.lineWidth = 1.5; c.setLineDash([5, 6]); c.lineDashOffset = -t * 12;
    c.beginPath(); c.ellipse(cx, iy, 48, 62, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  }
  drawRing(true);
  c.globalCompositeOperation = 'lighter';
  for (const p of enc.parts) {
    const f = p.life / p.max;
    if (p.k === 'mote') { c.globalAlpha = Math.max(0, Math.min(1, f * 2) * (0.5 + 0.5 * Math.sin(t * 7 + p.ph))); c.fillStyle = p.col; c.fillRect(p.x, p.y, p.s, p.s); }
    else { c.globalAlpha = Math.min(1, f * 1.6); c.fillStyle = p.col; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  const flash = enc.flash * Math.max(0, 1 - (ts - enc.flashAt) / 600);
  if (flash > 0) { c.fillStyle = `rgba(250,245,255,${flash})`; c.fillRect(0, 0, W, H); }
  g = c.createRadialGradient(cx, H / 2, H * 0.4, cx, H / 2, V.vw * 0.8); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.7)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
// ───────────────────────── the shop scene ─────────────────────────
// The top of the Shop tab: Copperpot's shop. A plank wall with shelves of potions, books and jars, two lanterns, the
// sign, a shield and the price list, and Copperpot himself behind the counter, drawn like any hero (drawHero). The
// still parts are drawn once into two layers, the wall behind him and the counter in front; each frame adds him, the
// lantern and candle light and the dust in the air. The counter's front, with the wares, is the page under it.
const SHOP_ITEM = (slot, type, rarity, style, tint) => ({ slot, type, rarity, style, tint, name: '', classes: [], stats: {}, power: 1, ilvl: 1, icon: '' });
const SHOPKEEP = { name: 'Copperpot', race: 'dwarf', cls: 'priest', level: 60, look: { hair: 2, hairColor: 3, beard: 6, acc: 7, build: 2, dye: 4 },
  gear: { chest: SHOP_ITEM('chest', 'cloth', 'epic', 1, 4), weapon: SHOP_ITEM('weapon', 'wand', 'rare', 0, 1) } };
const SCN = { W: 960, H: 290, top: 256, lamps: [150, 810] };   // top: the counter's top edge
let scnBack = null, scnFront = null;
const seeded = n => { let s = n >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const POTIONS = ['#e0443c', '#3c8ae0', '#4ac25a', '#b85ce0', '#e0b23c', '#3cd6c8', '#ff7ab8'];
const LEATHER = ['#6a2a1e', '#2a4a6a', '#3a5a2a', '#5a3a6a', '#7a5a2a', '#2a2a2a', '#8a3a2a'];
function scnFlask(c, x, y, r, col) {   // a round potion standing at y
  const g = c.createRadialGradient(x, y - r, 1, x, y - r, r * 2.4); g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00');
  c.fillStyle = g; c.fillRect(x - r * 2.5, y - r * 3.5, r * 5, r * 4);
  c.fillStyle = 'rgba(220,235,255,.25)'; c.beginPath(); c.arc(x, y - r, r, 0, Math.PI * 2); c.fill();
  c.fillRect(x - r * 0.3, y - r * 2.6, r * 0.6, r * 0.8);
  c.fillStyle = col; c.beginPath(); c.arc(x, y - r, r * 0.86, -0.2, Math.PI + 0.2); c.closePath(); c.fill();
  c.fillStyle = '#8a6a44'; c.fillRect(x - r * 0.36, y - r * 3, r * 0.72, r * 0.5);
  c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - r * 0.38, y - r * 1.35, r * 0.2, 0, Math.PI * 2); c.fill();
}
function scnBottle(c, x, y, w, h, col) {   // a tall bottle
  c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2, y - h, w, h, 3); c.fill();
  c.fillRect(x - w * 0.18, y - h - 8, w * 0.36, 9); c.fillStyle = '#8a6a44'; c.fillRect(x - w * 0.2, y - h - 11, w * 0.4, 4);
  c.fillStyle = '#e8d8b0'; c.fillRect(x - w / 2 + 2, y - h * 0.62, w - 4, h * 0.3);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - w / 2 + 2, y - h + 3, 2, h - 6);
}
function scnShelf(c, x0, x1, y, R) {   // a plank on two brackets, and what stands on it
  let x = x0 + 8;
  while (x < x1 - 26) {
    const k = R();
    if (k < 0.32) { const r = 8 + R() * 5; scnFlask(c, x + r, y, r, POTIONS[Math.floor(R() * POTIONS.length)]); x += r * 2 + 6; }
    else if (k < 0.58) { const n = 3 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const w = 7 + R() * 4, h = 22 + R() * 12, col = LEATHER[Math.floor(R() * LEATHER.length)];
        c.fillStyle = col; c.fillRect(x, y - h, w, h); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + w - 2, y - h, 2, h);
        c.fillStyle = '#d9b45a'; c.fillRect(x, y - h + 4, w, 2); c.fillRect(x, y - 7, w, 2); x += w + 1; } x += 8; }
    else if (k < 0.72) { const w = 10 + R() * 4; scnBottle(c, x + w / 2, y, w, 26 + R() * 10, POTIONS[Math.floor(R() * POTIONS.length)]); x += w + 8; }
    else if (k < 0.86) {   // a jar with a label
      const w = 24; c.fillStyle = 'rgba(200,220,210,.3)'; c.beginPath(); c.roundRect(x, y - 24, w, 24, 5); c.fill();
      c.fillStyle = ['#7a4a2a', '#5a7a3a', '#c9a24a'][Math.floor(R() * 3)]; c.beginPath(); c.roundRect(x + 2, y - 16, w - 4, 14, 3); c.fill();
      c.fillStyle = '#6a4a2a'; c.fillRect(x - 1, y - 28, w + 2, 5); c.fillStyle = '#e8d8b0'; c.fillRect(x + 5, y - 13, w - 10, 6); x += w + 8;
    } else {   // rolled scrolls
      for (let i = 0; i < 3; i++) { const sy = y - 6 - (i === 2 ? 10 : 0), sx = x + (i === 2 ? 9 : i * 18);
        c.fillStyle = '#e2cf9e'; c.fillRect(sx, sy - 5, 18, 10); c.fillStyle = '#b89a5a'; c.beginPath(); c.ellipse(sx + 18, sy, 3, 5, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#9a2a2a'; c.fillRect(sx + 7, sy - 5, 3, 10); }
      x += 44;
    }
  }
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x0 + 4, y + 10, x1 - x0 - 8, 8);
  const g = c.createLinearGradient(0, y, 0, y + 11); g.addColorStop(0, '#9a6a3a'); g.addColorStop(0.3, '#7a4f28'); g.addColorStop(1, '#4a2c14');
  c.fillStyle = g; c.fillRect(x0, y, x1 - x0, 11);
  c.fillStyle = '#3a220e'; for (const bx of [x0 + 16, x1 - 26]) { c.beginPath(); c.moveTo(bx, y + 11); c.lineTo(bx + 10, y + 11); c.lineTo(bx + 10, y + 34); c.closePath(); c.fill(); }
}
function scnBuild() {
  const { W, H, top } = SCN, mk = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; }, R = seeded(11);
  scnBack = mk(); let c = scnBack.getContext('2d');
  // the wall: planks, each a little lighter or darker, with a knot here and there
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#24140a'); g.addColorStop(1, '#4a2c16'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 48) {
    c.fillStyle = R() < 0.5 ? `rgba(0,0,0,${R() * 0.22})` : `rgba(255,200,140,${R() * 0.05})`; c.fillRect(x, 0, 48, H);
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x, 0, 2, H);
    c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1; for (let i = 0; i < 3; i++) { const gx = x + 8 + R() * 32; c.beginPath(); c.moveTo(gx, 0); c.bezierCurveTo(gx + 4, H * 0.3, gx - 4, H * 0.6, gx + 2, H); c.stroke(); }
    if (R() < 0.4) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x + 10 + R() * 28, 40 + R() * 180, 3, 6, 0, 0, Math.PI * 2); c.fill(); }
  }
  // the beam along the top, with nails
  g = c.createLinearGradient(0, 0, 0, 24); g.addColorStop(0, '#2a1608'); g.addColorStop(1, '#5a3418'); c.fillStyle = g; c.fillRect(0, 0, W, 24);
  c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 24, W, 4); c.fillStyle = '#8a7a6a'; for (let x = 30; x < W; x += 120) { c.beginPath(); c.arc(x, 12, 2.5, 0, Math.PI * 2); c.fill(); }
  // shelves, left and right
  for (const [x0, x1] of [[18, 276], [690, 942]]) for (const y of [104, 182]) scnShelf(c, x0, x1, y, R);
  // the shield and crossed swords, right of Copperpot
  c.save(); c.translate(640, 176);
  for (const a of [-0.7, 0.7]) { c.save(); c.rotate(a); c.fillStyle = '#c9ccd4'; c.fillRect(-3, -66, 6, 96); c.fillStyle = '#8a8d96'; c.fillRect(-1, -66, 2, 96);
    c.beginPath(); c.moveTo(-3, -66); c.lineTo(0, -76); c.lineTo(3, -66); c.fill(); c.fillStyle = '#7a5a2a'; c.fillRect(-12, 30, 24, 5); c.fillStyle = '#4a2a12'; c.fillRect(-3, 35, 6, 16); c.restore(); }
  g = c.createRadialGradient(-8, -8, 4, 0, 0, 36); g.addColorStop(0, '#5a2a8a'); g.addColorStop(1, '#2a1048'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 33, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#d9a521'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#d9a521'; c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fill();
  c.lineWidth = 3; c.beginPath(); c.moveTo(0, -28); c.lineTo(0, 28); c.moveTo(-28, 0); c.lineTo(28, 0); c.stroke();
  c.restore();
  // the price list, pinned left of Copperpot
  c.save(); c.translate(292, 100); c.rotate(-0.03);
  g = c.createLinearGradient(0, 0, 0, 132); g.addColorStop(0, '#efe0b8'); g.addColorStop(1, '#d4bd88'); c.fillStyle = g; c.fillRect(0, 0, 96, 132);
  c.strokeStyle = 'rgba(90,60,20,.5)'; c.lineWidth = 1; c.strokeRect(3, 3, 90, 126);
  c.fillStyle = '#3a2410'; c.font = 'bold 12px Georgia, serif'; c.textAlign = 'center'; c.fillText('PRICES', 48, 19);
  c.fillRect(18, 24, 60, 1); c.font = '11px Georgia, serif';
  ['uncommon', 'rare', 'epic', 'legendary', 'mythic'].forEach((r, i) => {
    const y = 42 + i * 19; c.fillStyle = A.RARITY[r].color; c.beginPath(); c.arc(12, y - 4, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3a2410'; c.textAlign = 'left'; c.fillText({ uncommon: 'Uncom', legendary: 'Lege' }[r] || A.RARITY[r].name, 20, y); c.textAlign = 'right'; c.fillText(A.buyPrice({ rarity: r, slot: 'ring' }), 78, y);
    const cg = c.createRadialGradient(83, y - 6, 0.5, 84, y - 4, 5); cg.addColorStop(0, '#fff3b0'); cg.addColorStop(0.45, '#ffd24a'); cg.addColorStop(1, '#b87a12');   // a gold coin
    c.fillStyle = cg; c.beginPath(); c.arc(84, y - 4, 4.6, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#8a5a0a'; c.lineWidth = 0.8; c.stroke();
    c.strokeStyle = 'rgba(138,90,10,.7)'; c.beginPath(); c.arc(84, y - 4, 2.6, 0, Math.PI * 2); c.stroke();
  });
  c.fillStyle = '#9a2a2a'; c.beginPath(); c.arc(48, 3, 4, 0, Math.PI * 2); c.fill();
  c.restore();
  // the sign, on two chains from the beam
  c.strokeStyle = '#6a6a72'; c.lineWidth = 2; for (const x of [370, 590]) { c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x, 20); c.lineTo(x, 36); c.stroke(); } c.setLineDash([]);
  g = c.createLinearGradient(0, 34, 0, 84); g.addColorStop(0, '#6a3e1c'); g.addColorStop(1, '#3a1e0a'); c.fillStyle = g;
  c.beginPath(); c.roundRect(330, 34, 300, 52, 8); c.fill(); c.strokeStyle = '#d9a521'; c.lineWidth = 3; c.stroke();
  c.strokeStyle = 'rgba(217,165,33,.4)'; c.lineWidth = 1; c.beginPath(); c.roundRect(337, 40, 286, 40, 5); c.stroke();
  c.textAlign = 'center'; c.font = 'bold 25px Georgia, "Palatino Linotype", serif';
  g = c.createLinearGradient(0, 44, 0, 72); g.addColorStop(0, '#fff1b0'); g.addColorStop(1, '#d9a521');
  c.lineWidth = 4; c.strokeStyle = '#2a1404'; c.strokeText("COPPERPOT'S WARES", 480, 69); c.fillStyle = g; c.fillText("COPPERPOT'S WARES", 480, 69);
  // the lanterns' brackets and chains
  for (const x of SCN.lamps) { c.strokeStyle = '#4a4a52'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 24); c.lineTo(x, 44); c.stroke(); }
  // the counter in front of him: its top, and the things on it
  scnFront = mk(); c = scnFront.getContext('2d');
  c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, top - 8, W, 8);
  g = c.createLinearGradient(0, top, 0, top + 14); g.addColorStop(0, '#b07a44'); g.addColorStop(1, '#7a4e26'); c.fillStyle = g; c.fillRect(0, top, W, 14);
  c.fillStyle = 'rgba(255,230,180,.35)'; c.fillRect(0, top, W, 2);
  g = c.createLinearGradient(0, top + 14, 0, H); g.addColorStop(0, '#4a2a12'); g.addColorStop(1, '#5a3418'); c.fillStyle = g; c.fillRect(0, top + 14, W, H - top - 14);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, top + 14, W, 3);
  // the scales
  c.save(); c.translate(250, top + 2);
  c.fillStyle = '#b8862a'; c.fillRect(-16, -5, 32, 5); c.fillRect(-2, -56, 4, 52); c.fillRect(-36, -56, 72, 3);
  for (const s of [-1, 1]) { c.strokeStyle = '#b8862a'; c.lineWidth = 1; c.beginPath(); c.moveTo(s * 34, -54); c.lineTo(s * 34 - 10, -26); c.moveTo(s * 34, -54); c.lineTo(s * 34 + 10, -26); c.stroke();
    c.fillStyle = '#d9a521'; c.beginPath(); c.ellipse(s * 34, -25, 13, 4, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#ffd95a'; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(-34, -29 - i * 2.5, 6, 2, 0, 0, Math.PI * 2); c.fill(); }
  c.restore();
  // coin stacks
  for (const [x, n] of [[640, 6], [660, 9], [652, 3], [678, 5]]) for (let i = 0; i < n; i++) {
    const y = top + 4 - i * 3 - (x === 652 ? 2 : 0); c.fillStyle = '#a8761a'; c.beginPath(); c.ellipse(x, y + 1, 9, 3.4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = i === n - 1 ? '#ffe27a' : '#e0b030'; c.beginPath(); c.ellipse(x, y, 9, 3.2, 0, 0, Math.PI * 2); c.fill();
  }
  // the open ledger and a quill
  c.save(); c.translate(780, top + 2);
  c.fillStyle = '#3a1a0a'; c.beginPath(); c.moveTo(-46, 0); c.lineTo(46, 0); c.lineTo(40, -14); c.lineTo(-40, -14); c.closePath(); c.fill();
  c.fillStyle = '#efe2c0'; c.beginPath(); c.moveTo(-42, -3); c.lineTo(0, -1); c.lineTo(0, -16); c.lineTo(-37, -17); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(42, -3); c.lineTo(0, -1); c.lineTo(0, -16); c.lineTo(37, -17); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,40,20,.5)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-34, -13 + i * 3.5); c.lineTo(-6, -12 + i * 3.5); c.moveTo(6, -12 + i * 3.5); c.lineTo(34, -13 + i * 3.5); c.stroke(); }
  c.strokeStyle = '#f4f4f4'; c.lineWidth = 3; c.beginPath(); c.moveTo(18, -8); c.quadraticCurveTo(34, -34, 52, -50); c.stroke();
  c.restore();
  // the candle's stick (its flame is drawn every frame)
  c.fillStyle = '#b8862a'; c.beginPath(); c.ellipse(190, top + 2, 14, 4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f2ead2'; c.fillRect(184, top - 34, 12, 34); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(192, top - 34, 4, 34);
}
function shopScene(ts) {
  const cv = $('shopcv'); if (!cv || !cv.offsetParent) return;
  if (!scnBack) scnBuild();
  const c = cv.getContext('2d'), t = ts / 1000, { W, H, top } = SCN;
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(scnBack, 0, 0);
  // the lanterns: a cage and a flame, and their light on the wall
  for (const [i, x] of SCN.lamps.entries()) {
    const fl = 0.85 + Math.sin(t * 9 + i * 2) * 0.06 + Math.sin(t * 23 + i) * 0.05;
    c.save(); c.globalCompositeOperation = 'lighter';
    let g = c.createRadialGradient(x, 64, 4, x, 64, 170 * fl); g.addColorStop(0, 'rgba(255,170,70,.34)'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.fillRect(x - 180, 0, 360, H);
    c.restore();
    c.fillStyle = '#2a2a30'; c.fillRect(x - 13, 44, 26, 6); c.fillRect(x - 10, 80, 20, 5);
    c.fillStyle = 'rgba(255,200,110,.85)'; c.fillRect(x - 10, 50, 20, 30);
    c.fillStyle = '#fff3c0'; c.beginPath(); c.ellipse(x, 68 - fl * 2, 4 * fl, 9 * fl, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2a2a30'; c.lineWidth = 2; for (const dx of [-10, 0, 10]) { c.beginPath(); c.moveTo(x + dx, 50); c.lineTo(x + dx, 80); c.stroke(); }
  }
  // Copperpot: behind the counter, from the belt up
  const h = A.heroHeight(SHOPKEEP), s = 250 / h;   // 250 px tall: the counter hides him from the belt down
  c.save(); c.translate(480, 96 + 250); c.scale(s, s); A.drawHero(c, SHOPKEEP, { t }); c.restore();
  c.drawImage(scnFront, 0, 0);
  // the candle's flame
  const cf = 1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 29) * 0.05;
  c.save(); c.globalCompositeOperation = 'lighter';
  let g = c.createRadialGradient(190, top - 44, 2, 190, top - 44, 70 * cf); g.addColorStop(0, 'rgba(255,190,90,.4)'); g.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = g; c.fillRect(110, top - 120, 160, 150);
  c.restore();
  c.fillStyle = '#ffcf6a'; c.beginPath(); c.ellipse(190 + Math.sin(t * 7) * 0.8, top - 42, 4 * cf, 9 * cf, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff6d8'; c.beginPath(); c.ellipse(190, top - 40, 2, 4.5, 0, 0, Math.PI * 2); c.fill();
  // dust in the lantern light
  for (let k = 0; k < 26; k++) {
    const R = seeded(k + 1), bx = R() * W, sp = 6 + R() * 10, y = (R() * H - t * sp) % H, yy = y < 0 ? y + H : y, x = bx + Math.sin(t * 0.6 + k) * 12;
    c.globalAlpha = 0.12 + 0.2 * Math.abs(Math.sin(t * 0.8 + k)); c.fillStyle = '#ffe0a0'; c.beginPath(); c.arc(x, yy, 1.1 + (k % 3) * 0.4, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  // a dark edge all around
  g = c.createRadialGradient(W / 2, H * 0.55, H * 0.4, W / 2, H * 0.55, W * 0.62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
// What Copperpot says: the shop's news first, else a line of his own that changes now and then.
const SHOP_TALK = ['Welcome, welcome! Everything here is genuine. Mostly.', 'Gold talks, and I am a very good listener.', 'First come, first served. No haggling!',
  'Psst… the good stuff is in the back room. If you have the key.', 'That Mystery Box? Even I don\'t know what\'s in it.', 'Mind the potions. The pink ones bite.',
  'Fresh wares every half hour, straight off the caravan.', 'Adventurers always need a new pair of boots. Always.'];
function shopTalk() {
  const d = chars[shopper()], day = seasonNowDay(), next = season ? A.shopNextTier(day) : null;
  if (!shop) return 'Closed! Come back when the stream is on.';
  if (shopShut()) return 'Shop\'s shut until the next stream, friend.';
  if (!shop.items.some(x => !x.sold)) return 'Cleaned me out! New wares are on the way.';
  const lines = SHOP_TALK.slice();
  if (!d) lines.push('Find your hero first, or log in with Twitch, and let\'s talk gold.', 'Find your hero first, or log in with Twitch, and let\'s talk gold.');
  if (next) { const R = A.RARITY[A.tierTop(next)]; lines.push(`${R.name} wares arrive ${next.day - day <= 1 ? 'with the next stream' : `in ${next.day - day} streams`}. Patience!`); }
  if (d && A.goldOf(d) < 5) lines.push('Empty purse? Sell me your spare gear on the Hero tab.');
  return lines[Math.floor(Date.now() / 14000) % lines.length];
}
// ───────────────────────── the shrine and the study (Sacrifice and Enchant tabs) ─────────────────────────
// Rooms like Copperpot's shop around the altar and the enchanting table, each with its keeper. The still parts are drawn
// once into an offscreen layer; every frame adds the fire and candle light and the keeper, drawn like any hero. Both
// canvases are 960 wide; on a narrow screen they show only the middle (S.vw) and the keeper's words go under it.
const NARROW = matchMedia('(max-width: 640px)');
function sceneView(cv, S) {
  const w = cv.clientWidth; if (!w) return null;
  const narrow = NARROW.matches, vw = narrow ? S.vw : S.W, dpr = Math.min(2, devicePixelRatio || 1), cw = Math.round(w * dpr), ch = Math.round(w * S.H / vw * dpr);
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  return { cw, ch, vw, narrow, ox: (S.W - vw) / 2, sx: cw / vw, sy: ch / S.H };
}
const CINDER = { name: 'Brother Cinder', race: 'human', cls: 'warlock', level: 60, look: { eyes: 9, dye: 1, build: 3, height: 2, beard: 3, hairColor: 5 },
  gear: { head: SHOP_ITEM('head', 'cloth', 'epic', 2, 0), chest: SHOP_ITEM('chest', 'cloth', 'epic', 2, 0), weapon: SHOP_ITEM('weapon', 'staff', 'uncommon', 0, 0) } };
const ELOWEN = { name: 'Elowen', race: 'elf', cls: 'mage', level: 60, look: { body: 1, hair: 2, hairColor: 5, eyes: 14, dye: 5, acc: 5 },
  gear: { chest: SHOP_ITEM('chest', 'cloth', 'legendary', 1, 4), legs: SHOP_ITEM('legs', 'cloth', 'epic', 0, 4), weapon: SHOP_ITEM('weapon', 'staff', 'legendary', 2, 4) } };
function flame(c, x, y, k, t, seed) {   // a candle flame with its glow
  const f = 1 + Math.sin(t * 11 + seed) * 0.08 + Math.sin(t * 27 + seed * 2) * 0.05;
  c.save(); c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 1, x, y, 42 * k * f); g.addColorStop(0, 'rgba(255,190,90,.38)'); g.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = g; c.fillRect(x - 46 * k, y - 46 * k, 92 * k, 92 * k);
  c.restore();
  c.fillStyle = '#ffcf6a'; c.beginPath(); c.ellipse(x + Math.sin(t * 7 + seed) * 0.6, y, 3 * k * f, 7 * k * f, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff6d8'; c.beginPath(); c.ellipse(x, y + 2 * k, 1.5 * k, 3.4 * k, 0, 0, Math.PI * 2); c.fill();
}
function skull(c, x, y, k) {   // a small skull resting at y
  c.fillStyle = '#d8ccb0'; c.beginPath(); c.arc(x, y - 15 * k, 11 * k, 0, Math.PI * 2); c.fill(); c.fillRect(x - 6 * k, y - 8 * k, 12 * k, 8 * k);
  c.fillStyle = '#1a0e0c'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 4.5 * k, y - 14 * k, 3.2 * k, 3.8 * k, 0, 0, Math.PI * 2); c.fill(); }
  c.beginPath(); c.moveTo(x, y - 10 * k); c.lineTo(x - 1.6 * k, y - 7 * k); c.lineTo(x + 1.6 * k, y - 7 * k); c.closePath(); c.fill();
  for (let i = -2; i <= 2; i++) c.fillRect(x + i * 2.4 * k - 0.5, y - 4 * k, 1, 4 * k);
}
function stoneWall(c, W, top, bottom, R, light, dark) {   // rough blocks in rows
  for (let row = 0, y = top; y < bottom; row++, y += 36) for (let x = -(row % 2) * 46; x < W; x += 92) {
    const k = R(); c.fillStyle = k < 0.5 ? `rgba(0,0,0,${0.1 + R() * 0.25})` : `rgba(${light},${R() * 0.06})`; c.fillRect(x + 2, y + 2, 88, 32);
    c.fillStyle = `rgba(${light},.05)`; c.fillRect(x + 2, y + 2, 88, 2); c.fillStyle = dark; c.fillRect(x, y, 92, 2); c.fillRect(x, y, 2, 36);
    if (R() < 0.15) { const x0 = x + 10 + R() * 60; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y + 4); c.lineTo(x0 + 6, y + 14); c.lineTo(x0 + 2, y + 26); c.stroke(); }
  }
}
function signText(c, text, x, y, size, top, bot, edge) {
  c.textAlign = 'center'; c.font = `bold ${size}px Georgia, "Palatino Linotype", serif`;
  const g = c.createLinearGradient(0, y - size, 0, y); g.addColorStop(0, top); g.addColorStop(1, bot);
  c.lineWidth = 4; c.strokeStyle = edge; c.strokeText(text, x, y); c.fillStyle = g; c.fillText(text, x, y);
}

// ── the Ember Shrine ──
const SHR = { W: 960, H: 420, floor: 336, braziers: [70, 890], bowl: 268, keep: 176, win: [480, 124, 62], stubs: [760, 792, 830, 846] };
let shrBack = null;
function shrBuild() {
  const { W, H, floor } = SHR, R = seeded(31), TAU = Math.PI * 2; shrBack = document.createElement('canvas'); shrBack.width = W; shrBack.height = H;
  const c = shrBack.getContext('2d');
  let g = c.createLinearGradient(0, 0, 0, floor); g.addColorStop(0, '#140b0c'); g.addColorStop(1, '#2e1d1a'); c.fillStyle = g; c.fillRect(0, 0, W, floor);
  stoneWall(c, W, 0, floor, R, '255,200,170', 'rgba(0,0,0,.45)');
  // the floor: flagstones running off toward the back
  g = c.createLinearGradient(0, floor, 0, H); g.addColorStop(0, '#22161a'); g.addColorStop(1, '#0e090b'); c.fillStyle = g; c.fillRect(0, floor, W, H - floor);
  c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2;
  for (const y of [350, 370, 398]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let i = -10; i <= 10; i++) { c.beginPath(); c.moveTo(480 + i * 64, floor); c.lineTo(480 + i * 150, H); c.stroke(); }
  c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, floor - 3, W, 6);
  // the arch behind the altar, and the round window of fire glass in it
  c.fillStyle = '#3e2c28'; c.beginPath(); c.moveTo(330, floor); c.lineTo(330, 168); c.arc(480, 168, 150, Math.PI, 0); c.lineTo(630, floor); c.closePath(); c.fill();
  g = c.createLinearGradient(0, 20, 0, floor); g.addColorStop(0, '#090405'); g.addColorStop(1, '#1c0e0c'); c.fillStyle = g;
  c.beginPath(); c.moveTo(352, floor); c.lineTo(352, 168); c.arc(480, 168, 128, Math.PI, 0); c.lineTo(608, floor); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2;
  for (let i = 0; i <= 10; i++) { const q = Math.PI + i * Math.PI / 10; c.beginPath(); c.moveTo(480 + Math.cos(q) * 128, 168 + Math.sin(q) * 128); c.lineTo(480 + Math.cos(q) * 150, 168 + Math.sin(q) * 150); c.stroke(); }
  const [wx, wy, wr] = SHR.win;
  for (let i = 0; i < 12; i++) { const q0 = i * Math.PI / 6; c.fillStyle = i % 2 ? '#6a160c' : '#9a3a0e'; c.beginPath(); c.moveTo(wx, wy); c.arc(wx, wy, wr, q0, q0 + Math.PI / 6); c.closePath(); c.fill(); }
  c.fillStyle = '#b8581a'; c.beginPath(); c.arc(wx, wy, wr * 0.42, 0, TAU); c.fill();
  c.fillStyle = '#ffcf6a'; c.beginPath(); c.moveTo(wx, wy - 20); c.quadraticCurveTo(wx + 16, wy - 2, wx + 8, wy + 14); c.quadraticCurveTo(wx, wy + 20, wx - 8, wy + 14); c.quadraticCurveTo(wx - 16, wy - 2, wx, wy - 20); c.fill();
  c.strokeStyle = '#140808'; c.lineWidth = 3; c.beginPath(); c.arc(wx, wy, wr, 0, TAU); c.stroke(); c.beginPath(); c.arc(wx, wy, wr * 0.42, 0, TAU); c.stroke();
  for (let i = 0; i < 12; i++) { const q = i * Math.PI / 6; c.beginPath(); c.moveTo(wx + Math.cos(q) * wr * 0.42, wy + Math.sin(q) * wr * 0.42); c.lineTo(wx + Math.cos(q) * wr, wy + Math.sin(q) * wr); c.stroke(); }
  c.strokeStyle = '#4e3a32'; c.lineWidth = 8; c.beginPath(); c.arc(wx, wy, wr + 5, 0, TAU); c.stroke();
  // banners either side of the arch: crimson, a flame stitched in gold
  for (const bx of [282, 678]) {
    c.fillStyle = '#2a2a30'; c.fillRect(bx - 36, 44, 72, 6);
    g = c.createLinearGradient(bx - 28, 0, bx + 28, 0); g.addColorStop(0, '#4a0c0c'); g.addColorStop(0.5, '#8a1a14'); g.addColorStop(1, '#4a0c0c'); c.fillStyle = g;
    c.beginPath(); c.moveTo(bx - 28, 50); c.lineTo(bx + 28, 50); c.lineTo(bx + 28, 224); c.lineTo(bx, 204); c.lineTo(bx - 28, 224); c.closePath(); c.fill();
    c.strokeStyle = '#c9962a'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx - 23, 54); c.lineTo(bx - 23, 213); c.lineTo(bx, 196); c.lineTo(bx + 23, 213); c.lineTo(bx + 23, 54); c.stroke();
    const fy = 122; c.fillStyle = '#e0a83a';
    c.beginPath(); c.moveTo(bx, fy - 26); c.quadraticCurveTo(bx + 18, fy, bx + 9, fy + 18); c.quadraticCurveTo(bx, fy + 24, bx - 9, fy + 18); c.quadraticCurveTo(bx - 18, fy, bx, fy - 26); c.fill();
    c.fillStyle = '#8a1a14'; c.beginPath(); c.moveTo(bx, fy - 6); c.quadraticCurveTo(bx + 8, fy + 6, bx + 4, fy + 14); c.quadraticCurveTo(bx, fy + 17, bx - 4, fy + 14); c.quadraticCurveTo(bx - 8, fy + 6, bx, fy - 6); c.fill();
  }
  // a niche on the right with skulls and candle stubs (their flames come every frame)
  c.fillStyle = '#0a0607'; c.beginPath(); c.moveTo(748, 238); c.lineTo(748, 178); c.arc(800, 178, 52, Math.PI, 0); c.lineTo(852, 238); c.closePath(); c.fill();
  c.fillStyle = '#3e2c28'; c.fillRect(740, 238, 120, 10);
  skull(c, 784, 238, 1); skull(c, 814, 238, 0.8);
  for (const [i, x] of SHR.stubs.entries()) { const hh = 10 + i * 4 % 9; c.fillStyle = '#e8dcc0'; c.fillRect(x - 3, 238 - hh, 6, hh); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x + 1, 238 - hh, 2, hh); }
  // chains hanging from the dark above Brother Cinder
  for (const [x, l] of [[118, 92], [232, 130]]) {
    c.strokeStyle = '#3a3a42'; c.lineWidth = 3; c.setLineDash([7, 4]); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, l); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(x, l + 8, 8, 0, TAU); c.stroke();
  }
  // the lintel over the arch: the shrine's name is cut in it (and glows every frame)
  g = c.createLinearGradient(0, 4, 0, 40); g.addColorStop(0, '#4a3832'); g.addColorStop(1, '#241a18'); c.fillStyle = g;
  c.beginPath(); c.roundRect(334, 4, 292, 36, 4); c.fill(); c.strokeStyle = '#6a544a'; c.lineWidth = 2; c.stroke();
  // the braziers: iron tripods holding a bowl of coals
  for (const x of SHR.braziers) {
    c.strokeStyle = '#201a1c'; c.lineWidth = 5;
    for (const dx of [-26, 0, 26]) { c.beginPath(); c.moveTo(x + dx * 0.3, SHR.bowl + 10); c.lineTo(x + dx, 406); c.stroke(); }
    g = c.createLinearGradient(0, SHR.bowl - 6, 0, SHR.bowl + 20); g.addColorStop(0, '#5a5258'); g.addColorStop(1, '#141014'); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - 36, SHR.bowl - 4); c.quadraticCurveTo(x, SHR.bowl + 36, x + 36, SHR.bowl - 4); c.closePath(); c.fill();
    c.fillStyle = '#3a0c06'; c.beginPath(); c.ellipse(x, SHR.bowl - 4, 36, 7, 0, 0, TAU); c.fill();
  }
}
function shrineScene(c, t, heat, V) {
  if (!shrBack) shrBuild();
  c.drawImage(shrBack, 0, 0);
  const [wx, wy, wr] = SHR.win;
  c.save(); c.globalCompositeOperation = 'lighter';
  let g = c.createRadialGradient(wx, wy, wr * 0.3, wx, wy, wr * (2.2 + heat));   // the window glows with the fire
  g.addColorStop(0, `rgba(255,140,50,${0.22 + heat * 0.3})`); g.addColorStop(1, 'rgba(255,60,10,0)'); c.fillStyle = g; c.fillRect(wx - 320, 0, 640, SHR.floor);
  g = c.createRadialGradient(480, 300, 20, 480, 300, 380); g.addColorStop(0, `rgba(255,90,30,${0.08 + heat * 0.12})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, SHR.W, SHR.H);
  for (const [i, x] of SHR.braziers.entries()) {
    const f = 0.85 + Math.sin(t * 8 + i * 3) * 0.08 + Math.sin(t * 19 + i) * 0.06;
    g = c.createRadialGradient(x, SHR.bowl - 30, 6, x, SHR.bowl - 30, 240 * f); g.addColorStop(0, 'rgba(255,140,50,.34)'); g.addColorStop(1, 'rgba(255,80,20,0)'); c.fillStyle = g; c.fillRect(x - 250, 0, 500, SHR.H);
  }
  c.restore();
  SHR.stubs.forEach((x, i) => flame(c, x, 238 - (10 + i * 4 % 9) - 6, 0.8, t, i * 1.9));
  c.save(); c.shadowColor = '#ff6a1a'; c.shadowBlur = 6 + heat * 10;
  signText(c, 'THE EMBER SHRINE', 480, 30, 22, `rgb(255,${Math.round(200 + heat * 40)},140)`, `rgb(${Math.round(200 + heat * 55)},${Math.round(80 + heat * 50)},30)`, '#1a0c08');
  c.restore();
  if (!V.narrow) { const s = 236 / A.heroHeight(CINDER); c.save(); c.translate(SHR.keep, 398); c.scale(s, s); A.drawHero(c, CINDER, { t }); c.restore(); }
}
// What Brother Cinder says: what is going on at the altar, else a line of his own now and then.
const ALT_TALK = ['The flame takes three, and gives back one.', 'Old gear, new fate. Feed the fire.', 'Ash to ash, loot to loot.',
  'Mind the robes. They were white once.', 'Three of one kind. The fire is very particular.', 'Every hero leaves something behind. Usually boots.'];
function altSay() {
  const el2 = $('altarsay'); if (!el2) return;
  const h = altHero(), P = alt.phase, picked = altPicked(h), R = picked[0] && A.RARITY[picked[0].rarity];
  let s = ALT_TALK[Math.floor(Date.now() / 12000) % ALT_TALK.length];
  if (!h) s = 'Who goes there? Find your hero first, or log in with Twitch.';
  else if ((P === 'reveal' || P === 'done') && alt.found) s = alt.found.it.corrupt && altUp(alt.found.it) ? `${A.RARITY[alt.found.it.rarity].name}! And something came back with it…` : alt.found.it.corrupt ? 'That… was not me. Something else is in the fire.' : altUp(alt.found.it) ? `${A.RARITY[alt.found.it.rarity].name}! The fire has raised it up!` : 'From ash, a new blade. Or boots. Usually boots.';
  else if (P === 'watch') s = 'Say the word in chat, and the fire will hear you.';
  else if (P === 'burn') s = 'Burn… burn…';
  else if (P === 'wait') s = 'The flames are forging something. Patience.';
  else if (!altSpare(h).length) s = 'You bring me nothing to burn. Come back with spare items in your bag.';
  else if (picked.length === 3) s = 'Three offerings. Speak the word, and they burn.';
  else if (picked.length) s = `${3 - picked.length} more ${R.name}, and the fire will listen.`;
  if (el2.textContent !== s) el2.textContent = s;
}

// ── Elowen's Arcanum ──
const STD = { W: 960, H: 400, floor: 336, keep: 800, wins: [250, 690], ball: [210, 262],
  candles: [[180, 74], [300, 46], [372, 112], [600, 108], [652, 50], [880, 92], [120, 130], [770, 140]] };
let stdBack = null;
function stdBuild() {
  const { W, H, floor } = STD, R = seeded(47), TAU = Math.PI * 2; stdBack = document.createElement('canvas'); stdBack.width = W; stdBack.height = H;
  const c = stdBack.getContext('2d');
  let g = c.createLinearGradient(0, 0, 0, floor); g.addColorStop(0, '#0e0a1c'); g.addColorStop(1, '#241a3c'); c.fillStyle = g; c.fillRect(0, 0, W, floor);
  stoneWall(c, W, 0, floor, R, '200,190,255', 'rgba(0,0,0,.5)');
  // two tall windows full of night sky, the moon in one
  for (const [n, wx] of STD.wins.entries()) {
    c.fillStyle = '#3a3052'; c.beginPath(); c.moveTo(wx - 66, 262); c.lineTo(wx - 66, 112); c.arc(wx, 112, 66, Math.PI, 0); c.lineTo(wx + 66, 262); c.closePath(); c.fill();
    g = c.createLinearGradient(0, 50, 0, 256); g.addColorStop(0, '#050a22'); g.addColorStop(1, '#1c2a5a'); c.fillStyle = g;
    c.beginPath(); c.moveTo(wx - 54, 256); c.lineTo(wx - 54, 112); c.arc(wx, 112, 54, Math.PI, 0); c.lineTo(wx + 54, 256); c.closePath(); c.fill();
    c.save(); c.clip();
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.6})`; const s = R() < 0.15 ? 2 : 1; c.fillRect(wx - 54 + R() * 108, 58 + R() * 196, s, s); }
    if (n === 0) { c.fillStyle = '#f6f0d6'; c.beginPath(); c.arc(wx - 14, 102, 20, 0, TAU); c.fill(); c.fillStyle = '#0a1230'; c.beginPath(); c.arc(wx - 4, 96, 18, 0, TAU); c.fill(); }
    else { g = c.createLinearGradient(wx - 54, 0, wx + 54, 0); g.addColorStop(0, 'rgba(120,80,220,0)'); g.addColorStop(0.5, 'rgba(120,200,255,.18)'); g.addColorStop(1, 'rgba(120,80,220,0)'); c.fillStyle = g; c.fillRect(wx - 54, 120, 108, 40); }   // a faint aurora
    c.restore();
    c.fillStyle = '#3a3052'; c.fillRect(wx - 3, 58, 6, 198); c.fillRect(wx - 54, 172, 108, 5);   // the mullions
    c.fillStyle = '#4a4064'; c.fillRect(wx - 74, 258, 148, 10); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(wx - 74, 268, 148, 4);   // the sill
  }
  // bookcases at both ends
  for (const [x0, x1] of [[0, 158], [872, 960]]) {
    c.fillStyle = '#2a1a12'; c.fillRect(x0, 20, x1 - x0, floor - 20); c.fillStyle = '#140c08'; c.fillRect(x0 + 6, 28, x1 - x0 - 12, floor - 36);
    for (const y of [96, 168, 240, 312]) scnShelf(c, x0 + 6, x1 - 6, y, R);
    c.fillStyle = '#3a2618'; c.fillRect(x0, 20, x1 - x0, 10);
  }
  // the floor: dark planks and a round rug under the table
  g = c.createLinearGradient(0, floor, 0, H); g.addColorStop(0, '#1e1426'); g.addColorStop(1, '#0c0812'); c.fillStyle = g; c.fillRect(0, floor, W, H - floor);
  c.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < W; x += 70) c.fillRect(x, floor, 2, H - floor);
  c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, floor - 3, W, 6);
  c.fillStyle = '#3a1450'; c.beginPath(); c.ellipse(480, 372, 290, 34, 0, 0, TAU); c.fill();
  c.strokeStyle = '#c9a24a'; c.lineWidth = 3; c.stroke(); c.strokeStyle = 'rgba(201,162,74,.45)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(480, 372, 266, 28, 0, 0, TAU); c.stroke();
  // the crystal ball's stand, and a pile of big books by the right window
  const [bx, by] = STD.ball;
  c.fillStyle = '#2a1a12'; c.fillRect(bx - 4, by + 20, 8, floor - by - 20); c.beginPath(); c.ellipse(bx, floor, 26, 6, 0, 0, TAU); c.fill();
  c.fillStyle = '#c9a24a'; c.beginPath(); c.moveTo(bx - 20, by + 22); c.lineTo(bx + 20, by + 22); c.lineTo(bx + 12, by + 12); c.lineTo(bx - 12, by + 12); c.closePath(); c.fill();
  for (const [i, col] of ['#4a1a2a', '#1a2a4a', '#2a4a2a'].entries()) { const w = 74 - i * 8, y = floor - 14 - i * 14; c.fillStyle = col; c.fillRect(700 - w / 2 + i * 3, y, w, 14); c.fillStyle = '#e8dcc0'; c.fillRect(700 + w / 2 - 4 + i * 3, y + 2, 3, 10); c.fillStyle = '#c9a24a'; c.fillRect(700 - w / 2 + i * 3, y + 3, w - 4, 2); }
  // the sign on two chains: the Arcanum's name in silver
  c.strokeStyle = '#6a6a7a'; c.lineWidth = 2; c.setLineDash([4, 3]); for (const x of [380, 580]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 12); c.stroke(); } c.setLineDash([]);
  g = c.createLinearGradient(0, 10, 0, 48); g.addColorStop(0, '#3a2460'); g.addColorStop(1, '#1c1034'); c.fillStyle = g;
  c.beginPath(); c.roundRect(340, 10, 280, 40, 8); c.fill(); c.strokeStyle = '#c8d0ec'; c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = 'rgba(200,208,236,.35)'; c.lineWidth = 1; c.beginPath(); c.roundRect(346, 15, 268, 30, 5); c.stroke();
  signText(c, "ELOWEN'S ARCANUM", 480, 38, 21, '#ffffff', '#a8b4e0', '#0c0618');
}
function studyScene(c, t, heat, V) {
  if (!stdBack) stdBuild();
  c.drawImage(stdBack, 0, 0);
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const wx of STD.wins) {   // moonlight falling to the floor
    const g = c.createLinearGradient(0, 80, 0, STD.H); g.addColorStop(0, 'rgba(140,170,255,.10)'); g.addColorStop(1, 'rgba(140,170,255,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(wx - 50, 110); c.lineTo(wx + 50, 110); c.lineTo(wx + 140, STD.H); c.lineTo(wx + 10, STD.H); c.closePath(); c.fill();
  }
  const [bx, by] = STD.ball;   // the crystal ball, something stirring in it
  let g = c.createRadialGradient(bx, by, 2, bx, by, 60); g.addColorStop(0, 'rgba(190,140,255,.35)'); g.addColorStop(1, 'rgba(120,60,255,0)'); c.fillStyle = g; c.fillRect(bx - 60, by - 60, 120, 120);
  c.restore();
  g = c.createRadialGradient(bx - 6, by - 6, 2, bx, by, 20); g.addColorStop(0, '#f0e0ff'); g.addColorStop(0.4, '#8a5ad8'); g.addColorStop(1, '#2a1250'); c.fillStyle = g; c.beginPath(); c.arc(bx, by, 18, 0, Math.PI * 2); c.fill();
  c.save(); c.beginPath(); c.arc(bx, by, 18, 0, Math.PI * 2); c.clip(); c.globalCompositeOperation = 'lighter'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) { const q = t * (1.2 + i * 0.5) + i * 2; c.strokeStyle = `rgba(${i === 1 ? '120,220,255' : '220,160,255'},.55)`; c.beginPath(); c.arc(bx + Math.cos(q) * 4, by + Math.sin(q) * 3, 6 + i * 3, q, q + 2.2); c.stroke(); }
  c.restore();
  STD.candles.forEach(([x, y], i) => {   // candles floating in the air
    const yy = y + Math.sin(t * 1.1 + i * 1.7) * 5, hh = 22 + (i % 3) * 6;
    c.fillStyle = '#efe6d0'; c.fillRect(x - 4, yy, 8, hh); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + 1, yy, 3, hh);
    c.fillStyle = '#efe6d0'; c.beginPath(); c.ellipse(x - 2, yy + 3, 2, 4, 0, 0, Math.PI * 2); c.fill();   // a drip
    flame(c, x, yy - 7, 0.85, t, i * 2.3);
  });
  if (!V.narrow) { const s = 244 / A.heroHeight(ELOWEN); c.save(); c.translate(STD.keep, 392); c.scale(-s, s); A.drawHero(c, ELOWEN, { t }); c.restore(); }
}
// What Elowen says: what is happening at the table, else a line of her own now and then.
const ENC_TALK = ['Elementals hum when they want to be used. Listen.', 'One enchant to an item. Magic is jealous.', 'Mind the candles. They float because I asked nicely.',
  'Every last boss leaves a little magic behind. I collect it.', 'The stars say you need more Crit. The stars are often right.', 'Choose an item, then an enchant from my grimoire.'];
function encSay() {
  const el2 = $('enchsay'); if (!el2) return;
  const h = encHero(), P = enc.phase, it = encItem(h), E = enc.rec && A.ENCHANTS[enc.rec];
  let s = ENC_TALK[Math.floor(Date.now() / 12000) % ENC_TALK.length];
  if (!h) s = 'Welcome, traveller. Find your hero first, or log in with Twitch.';
  else if ((P === 'reveal' || P === 'done') && enc.done) s = `${A.ENCHANTS[enc.job.rec].name}, bound. Wear it well.`;
  else if (P === 'watch') s = 'Speak the words in chat, and I will begin.';
  else if (P === 'infuse' || P === 'wait') s = 'Hold still… the magic is settling in.';
  else if (it && E && !A.enchFits(E, it)) s = `${E.name} will not take on that. Choose a ${A.ENCH_ON[E.on].name.toLowerCase()}.`;
  else if (E && encShort(E).length) s = 'You lack the elementals for that one. Beat more last bosses.';
  else if (it && E && it.ench === enc.rec) s = 'It already carries that enchant, dear.';
  else if (it && E) s = 'Everything is ready. Bind it!';
  else if (it) s = 'A fine piece. Now choose an enchant from the grimoire.';
  else if (E) s = `${E.name}? Then show me a ${A.ENCH_ON[E.on].name.toLowerCase()}.`;
  if (el2.textContent !== s) el2.textContent = s;
}
setInterval(() => { if (tab === 'altar') altSay(); else if (tab === 'ench') encSay(); }, 6000);
// ───────────────────────── the Stable tab ─────────────────────────
// Six stalls (A.STALLS): a mount the viewer owns, put in a stall with !stable, gives the hero in play its buff
// (A.STABLE_BUFF). Stall 1 is open; two open for gold (!stable buy, the cheaper first) and three with achievements.
// The page only writes the command: tap a stall, a mount, or both.
// The stable is a long barn seen down its middle: a road runs away from the viewer to the open doors at the far end,
// and the stalls stand on both sides of it, odd ones on the left and even ones on the right, 1 and 2 nearest. Every
// point is given in the near plane (the front of stalls 1 and 2) and moved towards the vanishing point by its depth
// s: x' = VX + (x - VX) s, y' = HZ + (y - HZ) s. Each row stands just behind the roofs of the row in front of it. A
// stall has no roof, only low walls; its mount walks from one end of it to the other and stands still between.
const STB = { W: 960, H: 640, VX: 480, HZ: 30, floor: 612, top: 472, road: 150, outer: 470, wall: 490, deep: 0.93, far: 0.32 };
STB.rows = [1]; for (let r = 1; r < 3; r++) STB.rows.push(STB.rows[r - 1] * STB.deep * (STB.top - STB.HZ) / (STB.floor - STB.HZ));
const stbP = (x, y, s) => [STB.VX + (x - STB.VX) * s, STB.HZ + (y - STB.HZ) * s];
const stbBox = i => { const side = i % 2 ? 1 : -1; return { side, s: STB.rows[Math.floor(i / 2)], xo: STB.VX + side * STB.outer, xi: STB.VX + side * STB.road }; };   // xo: its outer end, xi: the end by the road
const stb = { login: '', stall: -1, mount: '' };
let stbBack = null, stbSaid = 0;
const stbBuffText = id => A.STABLE_BUFF[id].text;
// How big to draw a mount: each one is measured once (the drake's wings make it twice as wide as the ram), then fitted
// to a stall. { s0: its scale in the near plane, cx: the middle of its outline, w: its width }
const stbSizes = {};
function stbSize(M) {
  if (stbSizes[M.id]) return stbSizes[M.id];
  const cv = document.createElement('canvas'); cv.width = 600; cv.height = 500; const c = cv.getContext('2d'); c.translate(300, 400);
  const B = Object.assign({}, M, { aura: '' });   // measured without a boss mount's glow
  A.drawMount(c, B, 'back', 0, false, 1, '#888'); A.drawMount(c, B, 'front', 0, false, 1, '#888');
  const px = c.getImageData(0, 0, 600, 500).data; let x0 = 600, x1 = 0, y0 = 500;
  for (let y = 0; y < 500; y += 2) for (let x = 0; x < 600; x += 2) if (px[(y * 600 + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; }
  const w = Math.max(40, x1 - x0), h = Math.max(30, 400 - y0);
  return (stbSizes[M.id] = { s0: Math.min(1.95, 250 / w, 160 / h), cx: (x0 + x1) / 2 - 300, w });
}
// where a mount is in its stall: x from -1 (one end) to 1 (the other); it walks half the time and stands the rest
function stbWander(i, t) {
  const h = n => { const v = Math.sin(n * 127.1 + i * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  const u = t * 0.11 + i * 0.37, n = Math.floor(u), f = u - n, a = h(n), b = h(n + 1), go = Math.min(1, f / 0.5), e = go * go * (3 - 2 * go);
  return { x: a + (b - a) * e, mv: f < 0.5 && Math.abs(b - a) > 0.15, dir: b >= a ? 1 : -1 };   // it faces the way it went last
}
const stbQuad = (c, pts, fill) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) c.lineTo(pts[k][0], pts[k][1]); c.closePath(); c.fillStyle = fill; c.fill(); };
// ── the stable's things: tack and tools on the side walls, hay, sacks and barrels between the rows of stalls ──
// A side wall runs away from us, so a thing hung on it is drawn flat and squeezed by its depth s. Its local x runs
// along the wall (into the barn on the left wall, out of it on the right, so nothing comes out mirrored) and its local
// y is height, both in near-plane units, with 0,0 at the point (wall, y, s). STB_K is how deep a near-plane unit is.
const STB_K = 700;
function stbOnWall(c, side, s, y, fn) {
  const [px, py] = stbP(STB.VX + side * STB.wall, y, s), k = s * s / STB_K;
  c.save(); c.setTransform(STB.wall * k, side * (y - STB.HZ) * k, 0, s, px, py); fn(c); c.restore();
}
// a thing standing on the floor, facing us: 0,0 is where it stands, y up is negative
function stbOnFloor(c, x, s, fn) { const [px, py] = stbP(x, STB.floor, s); c.save(); c.translate(px, py); c.scale(s, s); fn(c); c.restore(); }
// a box on the floor from x0 to x1, its bottom y0 above the floor, h high, from depth s0 (its front) back to s1
function stbBlock(c, x0, x1, y0, h, s0, s1, front, top, side) {
  const P = stbP, B = STB.floor - y0, T = B - h;
  if (x1 < STB.VX) stbQuad(c, [P(x1, T, s0), P(x1, T, s1), P(x1, B, s1), P(x1, B, s0)], side);
  else if (x0 > STB.VX) stbQuad(c, [P(x0, T, s0), P(x0, T, s1), P(x0, B, s1), P(x0, B, s0)], side);
  stbQuad(c, [P(x0, T, s0), P(x1, T, s0), P(x1, T, s1), P(x0, T, s1)], top);
  stbQuad(c, [P(x0, T, s0), P(x1, T, s0), P(x1, B, s0), P(x0, B, s0)], front);
}
function stbBale(c, x0, x1, y0, h, s0, s1, R) {
  const P = stbP, B = STB.floor - y0, T = B - h;
  stbBlock(c, x0, x1, y0, h, s0, s1, '#c09838', '#dcba5c', '#94702a');
  const [fx0, fy0] = P(x0, T, s0), [fx1, fy1] = P(x1, B, s0);
  c.save(); c.beginPath(); c.rect(fx0, fy0, fx1 - fx0, fy1 - fy0); c.clip(); c.lineWidth = Math.max(0.6, s0);
  for (let k = 0, n = (fx1 - fx0) * (fy1 - fy0) / 22; k < n; k++) { const px = fx0 + R() * (fx1 - fx0), py = fy0 + R() * (fy1 - fy0), an = (R() - 0.5) * 0.9; c.strokeStyle = ['#ecce70', '#a07a28', '#d6b24c'][k % 3]; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(an) * 8 * s0, py + Math.sin(an) * 8 * s0); c.stroke(); }
  c.fillStyle = 'rgba(60,30,0,.18)'; c.fillRect(fx0, fy1 - 5 * s0, fx1 - fx0, 5 * s0); c.restore();
  c.strokeStyle = '#6a4812'; c.lineWidth = Math.max(1, 2.2 * s0);
  for (const f of [0.27, 0.73]) { const x = x0 + (x1 - x0) * f; c.beginPath(); c.moveTo(...P(x, B, s0)); c.lineTo(...P(x, T, s0)); c.lineTo(...P(x, T, s1)); c.stroke(); }
  c.strokeStyle = '#ecce70'; c.lineWidth = Math.max(0.6, s0);
  for (let k = 0; k < 12; k++) { const [px, py] = P(x0 + (x1 - x0) * R(), T, s0 + (s1 - s0) * R() * 0.6); c.beginPath(); c.moveTo(px, py); c.lineTo(px + (R() - 0.5) * 12 * s0, py - (2 + R() * 7) * s0); c.stroke(); }
}
function stbSack(c, x, s, label, tint) {
  stbOnFloor(c, x, s, c => {
    const g = c.createLinearGradient(-32, 0, 32, 0); g.addColorStop(0, tint ? '#6a5a3a' : '#76603c'); g.addColorStop(0.5, tint ? '#a89870' : '#b89a66'); g.addColorStop(1, '#5a4a2e');
    c.fillStyle = g; c.beginPath(); c.moveTo(-30, 0); c.quadraticCurveTo(-38, -38, -15, -60); c.lineTo(15, -60); c.quadraticCurveTo(38, -38, 30, 0); c.closePath(); c.fill();
    c.fillStyle = '#8a7048'; c.beginPath(); c.moveTo(-13, -58); c.lineTo(-19, -76); c.lineTo(-4, -69); c.lineTo(2, -78); c.lineTo(8, -69); c.lineTo(19, -76); c.lineTo(13, -58); c.closePath(); c.fill();
    c.strokeStyle = '#4a3418'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-15, -60); c.lineTo(15, -60); c.stroke();
    c.strokeStyle = 'rgba(40,24,8,.25)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-20, -8); c.quadraticCurveTo(-8, -30, -12, -52); c.moveTo(18, -6); c.quadraticCurveTo(10, -24, 14, -50); c.stroke();
    if (label) { c.fillStyle = 'rgba(70,30,10,.8)'; c.font = 'bold 14px Georgia, serif'; c.textAlign = 'center'; c.fillText(label, 0, -25); }
  });
}
function stbBarrel(c, x, s, top) {
  stbOnFloor(c, x, s, c => {
    const w = 30, h = 68, TAU = Math.PI * 2, g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#34200e'); g.addColorStop(0.42, '#94602e'); g.addColorStop(1, '#2e1a0a');
    c.fillStyle = g; c.beginPath(); c.moveTo(-w + 4, 0); c.quadraticCurveTo(-w - 5, -h / 2, -w + 4, -h); c.lineTo(w - 4, -h); c.quadraticCurveTo(w + 5, -h / 2, w - 4, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.2; for (const dx of [-17, -6, 5, 16]) { c.beginPath(); c.moveTo(dx, -2); c.quadraticCurveTo(dx * 1.12, -h / 2, dx, -h + 2); c.stroke(); }
    c.strokeStyle = '#2c2c32'; c.lineWidth = 4.5; for (const [y, ww] of [[-12, w + 1], [-h + 12, w + 1]]) { c.beginPath(); c.moveTo(-ww, y); c.lineTo(ww, y); c.stroke(); }
    c.fillStyle = '#4e3016'; c.beginPath(); c.ellipse(0, -h, w - 4, 7, 0, 0, TAU); c.fill();
    const pile = top === 'apples' ? [[-13, -71, '#c8322a'], [0, -73, '#d84a2a'], [13, -71, '#a82a22'], [-6, -79, '#8cc040'], [7, -80, '#c8322a']]
      : top === 'carrots' ? null : [];
    if (pile) for (const [ax, ay, col] of pile) { c.fillStyle = col; c.beginPath(); c.arc(ax, ay, 6.5, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(ax - 2, ay - 2.5, 2, 0, TAU); c.fill(); }
    else for (const [ax, an] of [[-12, -0.5], [-3, -0.15], [6, 0.2], [14, 0.55]]) {   // carrots, tips up
      c.save(); c.translate(ax, -h + 2); c.rotate(an); c.fillStyle = '#e8742a'; c.beginPath(); c.moveTo(-4, 0); c.lineTo(0, -26); c.lineTo(4, 0); c.closePath(); c.fill();
      c.fillStyle = '#5aa03a'; c.beginPath(); c.ellipse(0, 3, 5, 3, 0, 0, TAU); c.fill(); c.restore();
    }
  });
}
function stbBucket(c, x, s) {
  stbOnFloor(c, x, s, c => {
    const g = c.createLinearGradient(-18, 0, 18, 0); g.addColorStop(0, '#3a2410'); g.addColorStop(0.45, '#8a5a2a'); g.addColorStop(1, '#2e1a0a');
    c.fillStyle = g; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-18, -34); c.lineTo(18, -34); c.lineTo(14, 0); c.closePath(); c.fill();
    c.strokeStyle = '#2c2c32'; c.lineWidth = 3; for (const y of [-8, -27]) { c.beginPath(); c.moveTo(-17 + (y < -20 ? 0 : 2), y); c.lineTo(17 - (y < -20 ? 0 : 2), y); c.stroke(); }
    c.fillStyle = '#3a6a8a'; c.beginPath(); c.ellipse(0, -34, 17, 4.5, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(200,230,255,.45)'; c.fillRect(-8, -35, 7, 1.5);
    c.strokeStyle = '#8a8a92'; c.lineWidth = 2; c.beginPath(); c.arc(0, -34, 18, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  });
}
// a barn cat asleep, curled up, its tail over its nose
function stbCat(c, x, y0, s) {
  const [px, py] = stbP(x, STB.floor - y0, s); c.save(); c.translate(px, py); c.scale(s, s);
  const TAU = Math.PI * 2; c.fillStyle = '#d8843a'; c.beginPath(); c.ellipse(0, -12, 26, 13, 0, 0, TAU); c.fill();
  c.fillStyle = '#b8682a'; for (const dx of [-12, -3, 6]) { c.beginPath(); c.ellipse(dx, -21, 3, 6, 0.3, 0, TAU); c.fill(); }
  c.fillStyle = '#e0904a'; c.beginPath(); c.arc(-20, -14, 10, 0, TAU); c.fill();
  for (const ex of [-27, -16]) { c.beginPath(); c.moveTo(ex - 4, -20); c.lineTo(ex, -30); c.lineTo(ex + 5, -21); c.closePath(); c.fill(); }
  c.strokeStyle = '#4a2a10'; c.lineWidth = 1.4; for (const ex of [-24, -17]) { c.beginPath(); c.arc(ex, -15, 2.5, 0.2, Math.PI - 0.2); c.stroke(); }
  c.strokeStyle = '#d8843a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(22, -6); c.quadraticCurveTo(10, 4, -14, -4); c.stroke(); c.lineCap = 'butt';
  c.restore();
}
// The walls' things, each drawn at 0,0 in wall units
const STB_WALL_ART = {
  horseshoe(c) {   // hung points up, for luck
    c.strokeStyle = '#4a4a52'; c.lineWidth = 11; c.beginPath(); c.arc(0, 0, 17, -0.3, Math.PI + 0.3); c.stroke();
    c.strokeStyle = '#9a9aa4'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 17, -0.3, Math.PI + 0.3); c.stroke();
    c.fillStyle = '#3a3a40'; for (let k = 0; k < 6; k++) { const an = -0.05 + k * (Math.PI + 0.1) / 5; c.beginPath(); c.arc(Math.cos(an) * 17, Math.sin(an) * 17, 1.6, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#2a2a2e'; c.fillRect(-2, -22, 4, 4);
  },
  saddle(c) {   // on a rack: a board with two arms, a stirrup hanging
    c.fillStyle = '#3a200c'; c.fillRect(-46, -8, 92, 12); c.fillStyle = '#2a1608'; c.fillRect(-34, 4, 8, 24); c.fillRect(26, 4, 8, 24);
    let g = c.createLinearGradient(0, -44, 0, 8); g.addColorStop(0, '#9a5426'); g.addColorStop(1, '#5a2a10');
    c.fillStyle = g; c.beginPath(); c.moveTo(-50, 2); c.quadraticCurveTo(-50, -34, -30, -40); c.quadraticCurveTo(-4, -22, 22, -34); c.quadraticCurveTo(38, -46, 46, -40); c.quadraticCurveTo(54, -16, 50, 2); c.quadraticCurveTo(0, 14, -50, 2); c.fill();
    c.fillStyle = '#c08048'; c.beginPath(); c.ellipse(-30, -39, 7, 4, -0.3, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,210,150,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-26, -30); c.quadraticCurveTo(-2, -16, 22, -26); c.stroke();
    c.fillStyle = '#4a220c'; c.beginPath(); c.moveTo(-22, 2); c.lineTo(-26, 40); c.quadraticCurveTo(-6, 48, 14, 40); c.lineTo(12, 4); c.closePath(); c.fill();
    c.strokeStyle = '#2a1206'; c.lineWidth = 4; c.beginPath(); c.moveTo(18, 6); c.lineTo(20, 56); c.stroke();
    c.strokeStyle = '#a8a8b0'; c.lineWidth = 4; c.beginPath(); c.moveTo(12, 58); c.lineTo(28, 58); c.lineTo(32, 74); c.lineTo(8, 74); c.closePath(); c.stroke();
    c.fillStyle = '#d8b040'; for (const x of [-40, 40]) { c.beginPath(); c.arc(x, -4, 3, 0, Math.PI * 2); c.fill(); }
  },
  tools(c) {   // a rail with pegs: a pitchfork, a shovel and a rake hung by their handles
    c.fillStyle = '#2e1808'; c.fillRect(-58, -112, 116, 10);
    const wood = '#8a6a3e', iron = '#8a8a94';
    c.fillStyle = wood; c.fillRect(-40, -110, 6, 210);
    c.strokeStyle = iron; c.lineWidth = 4; c.beginPath(); c.moveTo(-50, 104); c.lineTo(-50, 132); c.moveTo(-37, 100); c.lineTo(-37, 136); c.moveTo(-24, 104); c.lineTo(-24, 132); c.moveTo(-50, 104); c.quadraticCurveTo(-37, 96, -24, 104); c.stroke();
    c.fillStyle = wood; c.fillRect(-4, -110, 6, 190);
    const g = c.createLinearGradient(-18, 0, 18, 0); g.addColorStop(0, '#6a6a74'); g.addColorStop(0.5, '#b4b4bc'); g.addColorStop(1, '#5a5a64');   // the shovel's blade
    c.fillStyle = g; c.beginPath(); c.moveTo(-15, 80); c.lineTo(17, 80); c.lineTo(15, 118); c.quadraticCurveTo(1, 132, -13, 118); c.closePath(); c.fill();
    c.fillStyle = wood; c.fillRect(32, -110, 6, 200);
    c.fillStyle = iron; c.fillRect(18, 88, 34, 6); c.strokeStyle = iron; c.lineWidth = 3; c.beginPath(); for (let x = 20; x <= 50; x += 6) { c.moveTo(x, 94); c.lineTo(x, 106); } c.stroke();
    c.fillStyle = '#1a0e04'; for (const x of [-37, -1, 35]) { c.beginPath(); c.arc(x, -107, 3.5, 0, Math.PI * 2); c.fill(); }
  },
  rope(c) {   // a coil of rope on a peg
    c.fillStyle = '#1a0e04'; c.fillRect(-3, -40, 6, 8);
    for (let k = 0; k < 5; k++) { c.strokeStyle = k % 2 ? '#a88a52' : '#c8a868'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 26 - k * 1.2, 34 - k, 0, 0, Math.PI * 2); c.stroke(); }
    c.strokeStyle = '#c8a868'; c.lineWidth = 5; c.beginPath(); c.moveTo(-8, 32); c.quadraticCurveTo(-12, 54, -4, 66); c.stroke();
    c.strokeStyle = 'rgba(60,40,10,.4)'; c.lineWidth = 1; for (let an = 0; an < 6.2; an += 0.5) { c.beginPath(); c.moveTo(Math.cos(an) * 22, Math.sin(an) * 30); c.lineTo(Math.cos(an) * 28, Math.sin(an) * 36); c.stroke(); }
  },
  bridle(c) {   // a bridle on a peg: the headstall loop, the brow band, the bit and the reins hanging in a loop
    c.fillStyle = '#1a0e04'; c.fillRect(-3, -52, 6, 8);
    c.strokeStyle = '#5a2c10'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -46); c.quadraticCurveTo(-26, -40, -20, 20); c.moveTo(0, -46); c.quadraticCurveTo(26, -40, 20, 20); c.stroke();
    c.strokeStyle = '#7a3c18'; c.lineWidth = 5; c.beginPath(); c.moveTo(-22, -24); c.lineTo(22, -24); c.moveTo(-20, 6); c.lineTo(20, 6); c.stroke();
    c.fillStyle = '#d8b040'; for (const x of [-22, 22]) { c.beginPath(); c.arc(x, -24, 3, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = '#b4b4bc'; c.lineWidth = 3; for (const x of [-20, 20]) { c.beginPath(); c.arc(x, 24, 6, 0, Math.PI * 2); c.stroke(); } c.beginPath(); c.moveTo(-14, 24); c.lineTo(14, 24); c.stroke();
    c.strokeStyle = '#5a2c10'; c.lineWidth = 4; c.beginPath(); c.moveTo(-20, 30); c.quadraticCurveTo(-24, 80, 0, 86); c.quadraticCurveTo(24, 80, 20, 30); c.stroke();
  },
  board(c) {   // the notice board: rules, a wanted mount, a sketch of a drake
    c.fillStyle = '#3a200c'; c.fillRect(-62, -48, 124, 96); c.fillStyle = '#8a6438'; c.fillRect(-56, -42, 112, 84);
    c.fillStyle = 'rgba(60,30,10,.25)'; for (let k = 0; k < 40; k++) c.fillRect(-54 + (k * 37) % 108, -40 + (k * 23) % 80, 2, 2);
    const note = (x, y, w, h, an, fn) => { c.save(); c.translate(x, y); c.rotate(an); c.fillStyle = '#e8dcbc'; c.fillRect(-w / 2, -h / 2, w, h); c.fillStyle = 'rgba(120,90,50,.25)'; c.fillRect(-w / 2, h / 2 - 3, w, 3); fn(c, w, h); c.fillStyle = '#c03a2a'; c.beginPath(); c.arc(0, -h / 2 + 4, 3, 0, Math.PI * 2); c.fill(); c.restore(); };
    note(-28, -10, 44, 54, -0.06, (c, w, h) => { c.fillStyle = '#3a2410'; c.font = 'bold 9px Georgia, serif'; c.textAlign = 'center'; c.fillText('RULES', 0, -h / 2 + 16); c.fillStyle = 'rgba(58,36,16,.6)'; for (let k = 0; k < 5; k++) c.fillRect(-w / 2 + 6, -h / 2 + 22 + k * 6, w - 12 - (k % 2) * 8, 2); });
    note(26, -14, 40, 46, 0.08, (c) => { c.strokeStyle = '#5a3418'; c.lineWidth = 2; c.beginPath(); c.moveTo(-12, 8); c.quadraticCurveTo(0, -12, 12, 6); c.moveTo(-4, -2); c.lineTo(-14, -12); c.lineTo(-2, -6); c.moveTo(4, -2); c.lineTo(14, -12); c.lineTo(2, -6); c.stroke(); c.fillStyle = '#3a2410'; c.font = 'bold 7px Georgia, serif'; c.textAlign = 'center'; c.fillText('SEEN?', 0, 18); });
    note(20, 28, 38, 22, -0.04, (c, w) => { c.fillStyle = 'rgba(58,36,16,.6)'; for (let k = 0; k < 2; k++) c.fillRect(-w / 2 + 5, -3 + k * 6, w - 10, 2); });
  },
  shield(c) {   // a shield on crossed lances, a gold horseshoe on it
    for (const sd of [-1, 1]) { c.save(); c.rotate(sd * 0.62); c.fillStyle = '#6a4a2a'; c.fillRect(-3, -84, 6, 168); c.fillStyle = '#b4b4bc'; c.beginPath(); c.moveTo(-6, -84); c.lineTo(0, -104); c.lineTo(6, -84); c.closePath(); c.fill(); c.fillStyle = sd < 0 ? '#b8322a' : '#2a6a8a'; c.beginPath(); c.moveTo(3, -82); c.lineTo(26, -74); c.lineTo(3, -66); c.closePath(); c.fill(); c.restore(); }
    const g = c.createLinearGradient(-36, -40, 36, 40); g.addColorStop(0, '#a8322a'); g.addColorStop(1, '#5a1410');
    c.fillStyle = '#c8a040'; c.beginPath(); c.moveTo(-38, -42); c.lineTo(38, -42); c.lineTo(38, 2); c.quadraticCurveTo(34, 34, 0, 50); c.quadraticCurveTo(-34, 34, -38, 2); c.closePath(); c.fill();
    c.fillStyle = g; c.beginPath(); c.moveTo(-32, -36); c.lineTo(32, -36); c.lineTo(32, 2); c.quadraticCurveTo(28, 28, 0, 43); c.quadraticCurveTo(-28, 28, -32, 2); c.closePath(); c.fill();
    c.strokeStyle = '#f0c860'; c.lineWidth = 7; c.beginPath(); c.arc(0, -2, 14, -0.3, Math.PI + 0.3); c.stroke();
  },
  collar(c) {   // a horse collar: a padded ring and its brass hames
    c.fillStyle = '#1a0e04'; c.fillRect(-3, -62, 6, 8);
    c.strokeStyle = '#3a1a08'; c.lineWidth = 18; c.beginPath(); c.ellipse(0, 0, 30, 46, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#7a3c18'; c.lineWidth = 12; c.beginPath(); c.ellipse(0, 0, 30, 46, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#c89048'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 22, 38, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#d8b040'; c.lineWidth = 4; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 30, -50); c.quadraticCurveTo(sd * 44, 0, sd * 28, 44); c.stroke(); c.fillStyle = '#f0d070'; c.beginPath(); c.arc(sd * 30, -52, 4, 0, Math.PI * 2); c.fill(); }
  },
  shelf(c) {   // a shelf: two brushes, a hoof pick, a green bottle of oil
    c.fillStyle = '#3a200c'; c.fillRect(-50, 0, 100, 8); c.fillStyle = '#2a1608'; c.beginPath(); c.moveTo(-40, 8); c.lineTo(-40, 26); c.lineTo(-30, 8); c.fill(); c.beginPath(); c.moveTo(40, 8); c.lineTo(40, 26); c.lineTo(30, 8); c.fill();
    for (const [x, col] of [[-36, '#8a5a2a'], [-12, '#6a3a1a']]) { c.fillStyle = col; c.fillRect(x, -12, 20, 9); c.fillStyle = '#d8c8a0'; c.fillRect(x + 1, -3, 18, 3); }
    c.fillStyle = '#3a7a3a'; c.fillRect(16, -26, 14, 26); c.fillRect(20, -34, 6, 8); c.fillStyle = 'rgba(200,255,200,.35)'; c.fillRect(18, -22, 3, 16); c.fillStyle = '#7a4a24'; c.fillRect(20, -38, 6, 4);
    c.strokeStyle = '#8a8a94'; c.lineWidth = 3; c.beginPath(); c.moveTo(34, -2); c.lineTo(44, -14); c.quadraticCurveTo(48, -20, 42, -22); c.stroke();
  },
  blanket(c) {   // a striped saddle blanket thrown over a rail
    c.fillStyle = '#2e1808'; c.fillRect(-50, -34, 100, 8);
    const cols = ['#2a5a8a', '#e8dcbc', '#b8322a', '#e8dcbc'];
    for (let k = 0; k < 8; k++) { c.fillStyle = cols[k % 4]; c.beginPath(); c.moveTo(-44, -30 + k * 9); c.lineTo(44, -30 + k * 9); c.lineTo(44, -30 + (k + 1) * 9); c.lineTo(-44, -30 + (k + 1) * 9); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-44, -30, 88, 6);
    c.strokeStyle = '#d8b040'; c.lineWidth = 2; c.beginPath(); for (let x = -42; x <= 42; x += 6) { c.moveTo(x, 42); c.lineTo(x, 49); } c.stroke();
  },
  carrots(c) {   // a bunch of carrots hung to dry: the mounts' treats
    c.strokeStyle = '#8a7048'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -40); c.lineTo(0, -20); c.stroke(); c.fillStyle = '#1a0e04'; c.fillRect(-3, -44, 6, 6);
    for (const [an, l] of [[-0.35, 46], [-0.12, 52], [0.1, 50], [0.32, 44]]) {
      c.save(); c.translate(0, -18); c.rotate(an); c.fillStyle = '#5aa03a'; c.beginPath(); c.ellipse(0, -4, 4, 9, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e8742a'; c.beginPath(); c.moveTo(-5, 2); c.lineTo(0, l); c.lineTo(5, 2); c.closePath(); c.fill(); c.strokeStyle = 'rgba(120,40,0,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-3, 14); c.lineTo(1, 15); c.moveTo(-2, 26); c.lineTo(2, 27); c.stroke(); c.restore();
    }
  },
};
// where they hang: [side, depth, height, what]. Each sits between two wall posts, clear of the lanterns.
const STB_WALL_THINGS = [
  [-1, 0.885, 140, 'horseshoe'], [-1, 0.88, 330, 'saddle'], [-1, 0.69, 260, 'tools'], [-1, 0.565, 150, 'rope'], [-1, 0.56, 360, 'carrots'], [-1, 0.44, 200, 'horseshoe'],
  [1, 0.88, 200, 'board'], [1, 0.9, 300, 'horseshoe'], [1, 0.875, 400, 'blanket'], [1, 0.69, 210, 'shield'], [1, 0.69, 390, 'shelf'], [1, 0.565, 160, 'bridle'], [1, 0.56, 370, 'collar'], [1, 0.44, 200, 'carrots'],
];
// The floor between the rows of stalls, behind the low back walls: hay, sacks, barrels. Each row of things is drawn
// after the row of stalls behind it and before the one in front, so the nearer stalls cover what is behind them.
// Mirror: the right-hand side, x for x
const stbMx = x => 2 * STB.VX - x;
function stbBetween(c, g, R) {
  const M = stbMx;
  if (g === 0) {   // between the near stalls and the middle ones
    stbBale(c, 20, 140, 0, 44, 0.9, 0.86, R); stbBale(c, 140, 260, 0, 44, 0.9, 0.86, R); stbBale(c, 70, 190, 44, 40, 0.895, 0.877, R);
    stbCat(c, 42, 44, 0.885);
    const [a0, b0] = stbP(110, STB.floor - 84, 0.886), [a1, b1] = stbP(25, STB.floor - 160, 0.886);   // a pitchfork stuck in the hay
    c.strokeStyle = '#8a6a3e'; c.lineWidth = 3; c.beginPath(); c.moveTo(a0, b0); c.lineTo(a1, b1); c.stroke();
    c.save(); c.translate(a1, b1); c.rotate(Math.atan2(b1 - b0, a1 - a0) + Math.PI / 2); c.strokeStyle = '#9a9aa4'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(0, 3, 6, 0); for (const dx of [-6, 0, 6]) { c.moveTo(dx, 0); c.lineTo(dx, -14); } c.stroke(); c.restore();
    stbSack(c, 300, 0.885, 'OATS');
    stbBarrel(c, M(310), 0.885, 'carrots');
    stbBale(c, M(250), M(140), 0, 44, 0.9, 0.86, R); stbBale(c, M(140), M(30), 0, 44, 0.9, 0.86, R); stbBale(c, M(200), M(90), 44, 36, 0.895, 0.878, R);
  } else {   // between the middle stalls and the far ones
    stbBale(c, 40, 160, 0, 42, 0.63, 0.6, R); stbBale(c, 160, 280, 0, 42, 0.63, 0.6, R); stbBale(c, 95, 215, 42, 36, 0.627, 0.612, R);
    stbSack(c, 305, 0.62, 'OATS');
    stbBarrel(c, M(310), 0.615, 'apples'); stbSack(c, M(250), 0.625, '', true); stbSack(c, M(195), 0.615, 'OATS');
    stbBlock(c, M(150), M(40), 0, 58, 0.63, 0.6, '#7a5430', '#9a7040', '#5a3a1c');   // a crate of carrots
    { const [x0, y0] = stbP(M(150), STB.floor - 58, 0.63), [x1, y1] = stbP(M(40), STB.floor, 0.63); c.strokeStyle = '#4a2c14'; c.lineWidth = 2; c.strokeRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.fillStyle = '#e8742a'; for (let k = 0; k < 6; k++) { const px = x0 + 5 + k * (x1 - x0 - 10) / 5, py = y0 - (k % 2) * 2; c.beginPath(); c.moveTo(px - 3, py + 1); c.lineTo(px, py - 9); c.lineTo(px + 3, py + 1); c.fill(); } }
  }
}
// the back of the barn, behind the far stalls: stacks of hay, a wheelbarrow, barrels and sacks
function stbFarThings(c, R) {
  const M = stbMx;
  stbBale(c, -10, 120, 0, 50, 0.4, 0.35, R); stbBale(c, 120, 250, 0, 50, 0.4, 0.35, R); stbBale(c, -10, 120, 50, 50, 0.39, 0.35, R); stbBale(c, 40, 170, 100, 46, 0.37, 0.35, R);
  stbBale(c, M(130), M(-10), 0, 50, 0.38, 0.34, R); stbBale(c, M(130), M(-10), 50, 46, 0.37, 0.34, R);
  stbBarrel(c, M(170), 0.4, 'apples'); stbBarrel(c, M(230), 0.385, 'carrots'); stbSack(c, 280, 0.41, 'OATS');
  stbOnFloor(c, M(310), 0.41, c => {   // a wheelbarrow full of hay
    c.strokeStyle = '#5a3a1c'; c.lineWidth = 5; c.beginPath(); c.moveTo(-40, -34); c.lineTo(46, -60); c.moveTo(-40, -24); c.lineTo(46, -50); c.stroke();
    c.fillStyle = '#7a5030'; c.beginPath(); c.moveTo(-44, -58); c.lineTo(30, -58); c.lineTo(20, -22); c.lineTo(-36, -22); c.closePath(); c.fill();
    c.fillStyle = '#d8b450'; c.beginPath(); c.moveTo(-46, -56); c.quadraticCurveTo(-20, -86, 6, -72); c.quadraticCurveTo(24, -84, 32, -56); c.closePath(); c.fill();
    c.strokeStyle = '#ecce70'; c.lineWidth = 1.5; for (let k = 0; k < 14; k++) { const x = -40 + k * 5; c.beginPath(); c.moveTo(x, -58); c.lineTo(x + (k % 3 - 1) * 5, -70 - (k * 7) % 12); c.stroke(); }
    c.fillStyle = '#2a1a0a'; c.beginPath(); c.arc(-30, -12, 12, 0, Math.PI * 2); c.fill(); c.fillStyle = '#6a6a72'; c.beginPath(); c.arc(-30, -12, 4, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#5a3a1c'; c.lineWidth = 4; c.beginPath(); c.moveTo(10, -22); c.lineTo(14, 0); c.stroke();
  });
}
function stbBuild() {
  const { W, H, VX, HZ, floor, road, wall, far } = STB, R = seeded(57), TAU = Math.PI * 2, P = stbP, L = VX - wall, Rt = VX + wall, ceil = -260, near = 1.06;
  stbBack = document.createElement('canvas'); stbBack.width = W; stbBack.height = H;
  const c = stbBack.getContext('2d');
  c.fillStyle = '#120904'; c.fillRect(0, 0, W, H);
  // the side walls: planks running away from us, and posts
  for (const x of [L, Rt]) {
    let g = c.createLinearGradient(P(x, 0, near)[0], 0, P(x, 0, far)[0], 0); g.addColorStop(0, '#5a3a1e'); g.addColorStop(1, '#24150a');
    stbQuad(c, [P(x, ceil, near), P(x, ceil, far), P(x, floor, far), P(x, floor, near)], g);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5;
    for (let y = ceil; y < floor; y += 26) { c.beginPath(); c.moveTo(...P(x, y, near)); c.lineTo(...P(x, y, far)); c.stroke(); }
    for (let s = 0.96; s > far; s *= 0.8) { const [px, py] = P(x, ceil, s), fy = P(x, floor, s)[1], w = 16 * s; g = c.createLinearGradient(px - w, 0, px + w, 0); g.addColorStop(0, '#2a1608'); g.addColorStop(0.5, '#6a4020'); g.addColorStop(1, '#2a1608'); c.fillStyle = g; c.fillRect(px - w / 2, py, w, fy - py); }
  }
  // tack and tools hung on them, with soft shadows on the planks
  for (const [side, s, y, what] of STB_WALL_THINGS) stbOnWall(c, side, s, y, c => { c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 5 * s; c.shadowOffsetX = -side * 2 * s; c.shadowOffsetY = 3 * s; STB_WALL_ART[what](c); });
  // the far end: a wall with the big doors open on a dusk sky
  stbQuad(c, [P(L, ceil, far), P(Rt, ceil, far), P(Rt, floor, far), P(L, floor, far)], '#2e1c0e');
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1; for (let x = L; x < Rt; x += 30) { c.beginPath(); c.moveTo(...P(x, ceil, far)); c.lineTo(...P(x, floor, far)); c.stroke(); }
  const [d0x, d0y] = P(VX - 120, floor - 340, far), [d1x, d1y] = P(VX + 120, floor, far);
  let g = c.createLinearGradient(0, d0y, 0, d1y); g.addColorStop(0, '#3a3a6a'); g.addColorStop(0.55, '#d8785a'); g.addColorStop(1, '#ffc070'); c.fillStyle = g; c.fillRect(d0x, d0y, d1x - d0x, d1y - d0y);
  c.fillStyle = '#ffe8a8'; c.beginPath(); c.arc(VX + 14, d1y - 18, 9, 0, TAU); c.fill();
  c.fillStyle = '#1a2a1a'; for (let x = d0x; x < d1x; x += 5) { const hh = 6 + R() * 10; c.fillRect(x, d1y - hh, 5, hh); }
  for (const sd of [-1, 1]) { const x = sd < 0 ? d0x : d1x; stbQuad(c, [[x, d0y], [x + sd * 30, d0y - 6], [x + sd * 30, d1y + 6], [x, d1y]], '#5a3418'); }
  // the ladder up to the hay loft, against the far wall
  { const [bx, by] = P(VX + 250, floor, far), [tx, ty] = P(VX + 220, -200, far), w = 34 * far;
    c.strokeStyle = '#6a4a26'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - w, by); c.lineTo(tx - w, ty); c.moveTo(bx + w, by); c.lineTo(tx + w, ty); c.stroke();
    c.lineWidth = 2; for (let k = 1; k < 14; k++) { const f = k / 14, x = bx + (tx - bx) * f, y = by + (ty - by) * f; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.stroke(); } }
  // a beam across the barn at two depths, with loose hay lying on it and straw hanging off it
  for (const s of [0.82, 0.55]) {
    const [x0, y0] = P(L, 90, s), x1 = P(Rt, 90, s)[0]; c.fillStyle = '#3a2010'; c.fillRect(x0, y0, x1 - x0, 22 * s); c.fillStyle = 'rgba(255,210,150,.12)'; c.fillRect(x0, y0, x1 - x0, 3 * s);
    c.fillStyle = '#b8943e'; for (let x = x0 + 20 * s; x < x1 - 20 * s; x += 12 * s) if (R() < 0.5) { c.beginPath(); c.ellipse(x, y0 + 1, (8 + R() * 12) * s, (2 + R() * 5) * s, 0, Math.PI, 0); c.fill(); }
    c.strokeStyle = '#d8b450'; c.lineWidth = Math.max(0.6, s); for (let k = 0; k < 50; k++) { const x = x0 + R() * (x1 - x0), y = y0 + 22 * s; c.beginPath(); c.moveTo(x, y - 2 * s); c.lineTo(x + (R() - 0.5) * 6 * s, y + (3 + R() * 13) * s); c.stroke(); }
  }
  // cobwebs in the corners
  const web = (cx, cy, r, a0) => {
    c.strokeStyle = 'rgba(235,230,220,.2)'; c.lineWidth = 0.8;
    for (let k = 0; k <= 4; k++) { const an = a0 + k * Math.PI / 8; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); c.stroke(); }
    for (let q = 1; q <= 4; q++) { const rr = r * q / 4.6; c.beginPath(); for (let k = 0; k <= 4; k++) { const an = a0 + k * Math.PI / 8; c[k ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * rr * (k % 4 ? 0.92 : 1), cy + Math.sin(an) * rr * (k % 4 ? 0.92 : 1)); } c.stroke(); }
  };
  { const [lx, ly] = P(L, 112, 0.82), rx = P(Rt, 112, 0.82)[0]; web(lx + 6, ly, 46, 0); web(rx - 6, ly, 46, Math.PI / 2); web(12, 0, 70, 0); web(W - 12, 0, 70, Math.PI / 2); }
  // bunting under the near beam, and the stable's sign nailed to it
  { const s = 0.82, [lx, by] = P(L + 14, 112, s), rx = P(Rt - 14, 112, s)[0], cols = ['#b8322a', '#d8a838', '#2a7a7a', '#e8dcbc'];
    let n = 0;
    for (const [ax, bx] of [[lx, VX - 70 * s], [VX + 70 * s, rx]]) {
      const sag = 34 * s, at = f => [ax + (bx - ax) * f, by + 4 * f * (1 - f) * sag];
      c.strokeStyle = '#2a1a0a'; c.lineWidth = 1.2; c.beginPath(); for (let k = 0; k <= 20; k++) { const [x, y] = at(k / 20); c[k ? 'lineTo' : 'moveTo'](x, y); } c.stroke();
      for (let k = 1; k < 12; k++) { const [x, y] = at(k / 12), fw = 7 * s; c.fillStyle = cols[n++ % 4]; c.beginPath(); c.moveTo(x - fw, y); c.lineTo(x + fw, y); c.lineTo(x, y + 17 * s); c.closePath(); c.fill(); }
    }
    const [sx, sy] = P(VX, 101, s), sw = 150 * s, sh = 30 * s;
    c.fillStyle = '#2a1406'; c.fillRect(sx - sw / 2 - 2, sy - sh / 2 - 2, sw + 4, sh + 4);
    g = c.createLinearGradient(0, sy - sh / 2, 0, sy + sh / 2); g.addColorStop(0, '#9a6a36'); g.addColorStop(1, '#5a3618'); c.fillStyle = g; c.fillRect(sx - sw / 2, sy - sh / 2, sw, sh);
    c.font = 'bold ' + Math.round(19 * s) + 'px Georgia, "Palatino Linotype", serif'; c.textAlign = 'center'; c.lineJoin = 'round';
    c.lineWidth = 3; c.strokeStyle = 'rgba(30,14,4,.85)'; c.strokeText('STABLES', sx, sy + 6 * s); c.fillStyle = '#f0c860'; c.fillText('STABLES', sx, sy + 6 * s);
    c.fillStyle = '#b4b4bc'; for (const dx of [-1, 1]) { c.beginPath(); c.arc(sx + dx * (sw / 2 - 7 * s), sy, 2 * s, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = '#c0c0c8'; c.lineWidth = 4 * s; for (const dx of [-1, 1]) { c.beginPath(); c.arc(sx + dx * (sw / 2 + 16 * s), sy, 8 * s, -0.3, Math.PI + 0.3); c.stroke(); }   // a horseshoe at each end
  }
  // the floor: straw, and the road down the middle
  g = c.createLinearGradient(0, P(0, floor, far)[1], 0, H); g.addColorStop(0, '#4a3418'); g.addColorStop(1, '#8a6a2e');
  stbQuad(c, [P(L, floor, near), P(Rt, floor, near), P(Rt, floor, far), P(L, floor, far)], g);
  g = c.createLinearGradient(0, P(0, floor, far)[1], 0, H); g.addColorStop(0, '#5a3a20'); g.addColorStop(1, '#7a5432');
  stbQuad(c, [P(VX - road, floor, near), P(VX + road, floor, near), P(VX + road, floor, far), P(VX - road, floor, far)], g);
  c.strokeStyle = 'rgba(40,24,10,.5)'; c.lineWidth = 3; for (const k of [-0.5, 0.5]) { c.beginPath(); c.moveTo(...P(VX + k * road, floor, near)); c.lineTo(...P(VX + k * road, floor, far)); c.stroke(); }
  for (let k = 0; k < 700; k++) {
    const s = far + (near - far) * Math.sqrt(R()), onRoad = R() < 0.45, x = onRoad ? VX + (R() * 2 - 1) * road : (R() < 0.5 ? L + R() * (wall - road) : VX + road + R() * (wall - road)), [px, py] = P(x, floor, s);
    if (onRoad) { c.fillStyle = R() < 0.5 ? 'rgba(30,18,8,.5)' : 'rgba(150,110,70,.4)'; c.fillRect(px, py, 3 * s, 2 * s); }
    else { c.strokeStyle = ['#d8b45a', '#b8923e', '#8a6a2a'][k % 3]; c.lineWidth = Math.max(0.6, s); const an = R() * Math.PI; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(an) * 9 * s, py + Math.sin(an) * 2 * s); c.stroke(); }
  }
  stbFarThings(c, R);
  // the things between the rows of stalls, each on a layer of its own (see stbBetween)
  STB.between = [0, 1].map(gi => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; stbBetween(cv.getContext('2d'), gi, seeded(91 + gi)); return cv; });
  // the evening light from the doors, along the road
  c.save(); c.globalCompositeOperation = 'lighter';
  g = c.createLinearGradient(0, d1y, 0, H); g.addColorStop(0, 'rgba(255,170,90,.32)'); g.addColorStop(1, 'rgba(255,140,60,0)');
  stbQuad(c, [[d0x, d1y], [d1x, d1y], P(VX + road * 1.1, floor, near), P(VX - road * 1.1, floor, near)], g); c.restore();
  STB.lamps = []; for (const x of [L, Rt]) for (const s of [0.8, 0.52]) STB.lamps.push(P(x + (x < VX ? 24 : -24), 250, s).concat(s));
}
// a shut stall: boarded across, a padlock, and a note with what opens it. x, y, w, h: its open front
function stbShut(c, x, y, w, h, s, S, t) {
  const cx = x + w / 2, cy = y + h / 2, an = Math.atan2(h - 50 * s, w);
  for (const r of [an, -an]) {
    c.save(); c.translate(cx, cy); c.rotate(r); const bw = Math.hypot(w, h) - 30 * s, bh = 20 * s;
    c.fillStyle = '#6a4222'; c.fillRect(-bw / 2, -bh / 2, bw, bh); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-bw / 2, bh / 2 - 3 * s, bw, 3 * s);
    c.fillStyle = '#b4b4bc'; c.beginPath(); c.arc(-bw / 2 + 10 * s, 0, 2.2 * s, 0, Math.PI * 2); c.arc(bw / 2 - 10 * s, 0, 2.2 * s, 0, Math.PI * 2); c.fill(); c.restore();
  }
  c.save(); c.translate(cx, y + h * 0.3 - 18 * s); c.rotate(Math.sin(t * 1.6 + x) * 0.06); c.scale(s, s);
  c.strokeStyle = '#a8a8b0'; c.lineWidth = 4; c.beginPath(); c.arc(0, 8, 9, Math.PI, 0); c.stroke();
  const g = c.createLinearGradient(0, 8, 0, 30); g.addColorStop(0, '#e8c050'); g.addColorStop(1, '#8a5a12'); c.fillStyle = g; c.fillRect(-13, 8, 26, 22);
  c.fillStyle = '#2a1a06'; c.beginPath(); c.arc(0, 17, 3, 0, Math.PI * 2); c.fill(); c.fillRect(-1.5, 17, 3, 7); c.restore();
  const note = S.gold ? '🪙 ' + fmt(S.gold) : S.text, two = !S.gold && note.length >= 15, fs = Math.max(9, 13 * s), nw = Math.min(w - 20 * s, 170 * s), nh = Math.max(36 * s, (two ? 2.25 : 1.3) * fs + 6);
  c.save(); c.translate(cx, y + h - nh - 4 * s); c.rotate(-0.04); c.fillStyle = '#e8dcbc'; c.fillRect(-nw / 2, 0, nw, nh);
  c.fillStyle = '#c03a2a'; c.beginPath(); c.arc(0, 4 * s, 3 * s, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3a2410'; c.textAlign = 'center'; c.font = 'bold ' + fs + 'px Georgia, serif';
  const words = note.split(' '), half = Math.ceil(words.length / 2);
  if (!two) c.fillText(note, 0, nh / 2 + fs * 0.4, nw - 8); else { c.fillText(words.slice(0, half).join(' '), 0, nh / 2 - fs * 0.15, nw - 8); c.fillText(words.slice(half).join(' '), 0, nh / 2 + fs * 0.95, nw - 8); }
  c.restore();
}
// one stall, seen from the road: no roof, only low walls at its back and its two ends, and a board along its front
// with its number and a slate with the buff of the mount in it. A shut one is boarded up.
const STB_WALL = 62;   // how high the low walls are, in the near plane
function stbStallArt(c, i, d, M, open, t, trim) {
  const { side, s, xo, xi } = stbBox(i), sb = s * STB.deep, F = STB.floor, Tw = F - STB_WALL, P = stbP, TAU = Math.PI * 2;
  const plankWall = (pts, col) => stbQuad(c, pts, col);
  // the back wall, the floor and the inside of the outer end
  plankWall([P(xo, Tw, sb), P(xi, Tw, sb), P(xi, F, sb), P(xo, F, sb)], '#4a2c14');
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = Math.max(1, 1.2 * s); for (let k = 1; k < 12; k++) { const x = xo + (xi - xo) * k / 12; c.beginPath(); c.moveTo(...P(x, Tw, sb)); c.lineTo(...P(x, F, sb)); c.stroke(); }
  c.fillStyle = '#7a4a24'; { const [x0, y0] = P(Math.min(xo, xi), Tw, sb); c.fillRect(x0, y0 - 3 * sb, Math.abs(xi - xo) * sb, 5 * sb); }   // its top rail
  stbQuad(c, [P(xo, F, s), P(xi, F, s), P(xi, F, sb), P(xo, F, sb)], '#8a6a2e');
  c.strokeStyle = 'rgba(216,180,90,.6)'; c.lineWidth = Math.max(0.6, s); for (let k = 0; k < 18; k++) { const [px, py] = P(xo + (xi - xo) * ((k * 0.618) % 1), F, sb + (s - sb) * ((k * 0.37) % 1)); c.beginPath(); c.moveTo(px, py); c.lineTo(px + 8 * s, py + (k % 2 ? 1 : -1) * s); c.stroke(); }
  plankWall([P(xo, Tw, s), P(xo, Tw, sb), P(xo, F, sb), P(xo, F, s)], '#5a3418');
  c.strokeStyle = '#d8b450'; c.lineWidth = Math.max(0.6, s);   // straw hanging over its back wall from the hay behind
  for (let k = 0; k < 16; k++) { const u = ((k * 0.618 + i * 0.29) % 1), [px, py] = P(xo + (xi - xo) * u, Tw, sb); c.beginPath(); c.moveTo(px, py - 2 * s); c.lineTo(px + ((k * 0.37) % 1 - 0.5) * 8 * s, py + (4 + ((k * 0.71) % 1) * 12) * s); c.stroke(); }
  if (open) {   // a feed box in the back corner, piled with hay, and a bucket of water at the other end
    const u = f => xo + (xi - xo) * f, x0 = Math.min(u(0.05), u(0.3)), x1 = Math.max(u(0.05), u(0.3)), s0 = sb + (s - sb) * 0.45;
    stbBlock(c, x0, x1, 0, 30, s0, sb, '#6a4222', '#3a2410', '#4a2c14');
    const [hx0, hy] = P(x0, F - 30, s0), [hx1] = P(x1, F - 30, s0), hw = hx1 - hx0;
    c.fillStyle = '#cfa948'; c.beginPath(); c.moveTo(hx0, hy); c.quadraticCurveTo(hx0 + hw * 0.2, hy - 16 * s, hx0 + hw * 0.5, hy - 12 * s); c.quadraticCurveTo(hx0 + hw * 0.8, hy - 20 * s, hx1, hy); c.closePath(); c.fill();
    c.strokeStyle = '#ecce70'; for (let k = 0; k < 10; k++) { const x = hx0 + hw * (k + 0.5) / 10; c.beginPath(); c.moveTo(x, hy - 2 * s); c.lineTo(x + (k % 3 - 1) * 4 * s, hy - (8 + (k * 5) % 9) * s); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.25)'; const [fx0, fy0] = P(x0, F - 30, s0); c.fillRect(fx0, fy0 + 6 * s, hw, 2 * s);
    stbBucket(c, u(0.86), sb + (s - sb) * 0.25);
  }
  const [ax] = P(xo, F, s), [bx, by] = P(xi, F, s), fx = Math.min(ax, bx), fw = Math.abs(bx - ax);   // its front edge
  const [, hy] = P(xo, F - 150, s), fh = by - hy;   // the space a mount stands in
  if (stb.stall === i) {   // a warm light on the chosen one: the whole circle is filled, so it fades out evenly
    const gx = fx + fw / 2, gy = by - fh / 3, R = fw * 0.6; c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(gx, by, 4, gx, gy, R); g.addColorStop(0, 'rgba(255,200,90,.38)'); g.addColorStop(0.6, 'rgba(255,180,60,.12)'); g.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = g; c.fillRect(gx - R, gy - R, 2 * R, 2 * R); c.restore();
  }
  if (open && M) {
    const Z = stbSize(M), sm = (s + sb) / 2, inner = Math.abs(xi - xo) - 30, range = Math.max(0, (inner - Z.w * Z.s0) / 2), w = stbWander(i, t);
    const [X, Y] = P((xo + xi) / 2 + w.x * range, F - 4, sm), sc = Z.s0 * sm;
    c.save(); c.globalCompositeOperation = 'lighter';   // its buff, rising off it as little green lights
    for (let k = 0; k < 5; k++) { const p = (t * 0.35 + k / 5 + i * 0.13) % 1, px = X + Math.sin(k * 2.3 + i + t) * 50 * sm, py = Y - (30 + p * 120) * sm; c.fillStyle = 'rgba(125,255,138,' + (0.55 * Math.sin(p * Math.PI)).toFixed(3) + ')'; c.beginPath(); c.arc(px, py, 2.4 * sm, 0, TAU); c.fill(); }
    c.restore();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(X, Y, Z.w * sc * 0.45, 5 * sm, 0, 0, TAU); c.fill();
    c.save(); c.translate(X - w.dir * Z.cx * sc, Y); c.scale(w.dir * sc, sc);
    const tt = w.mv ? t * 0.55 : t; A.drawMount(c, M, 'back', tt, w.mv, i + 1, trim); A.drawMount(c, M, 'front', tt, w.mv, i + 1, trim); c.restore();
  } else if (open) {   // a bale of hay
    const [hx, hy2] = P(xo + (xi - xo) * 0.5, F - 6, (s + sb) / 2), hw = 70 * s, hh = 36 * s;
    c.fillStyle = '#b8902e'; c.fillRect(hx - hw / 2, hy2 - hh, hw, hh); c.fillStyle = 'rgba(255,230,150,.25)'; c.fillRect(hx - hw / 2, hy2 - hh, hw, 4 * s);
    c.strokeStyle = '#6a4a12'; c.lineWidth = 2 * s; for (const dx of [-0.25, 0.25]) { c.beginPath(); c.moveTo(hx + dx * hw, hy2 - hh); c.lineTo(hx + dx * hw, hy2); c.stroke(); }
  }
  // the low wall at the end by the road, and short posts at the front corners
  let g = c.createLinearGradient(...P(xi, 0, s), ...P(xi, 0, sb)); g.addColorStop(0, '#7a4a24'); g.addColorStop(1, '#4a2a12');
  plankWall([P(xi, Tw, s), P(xi, Tw, sb), P(xi, F, sb), P(xi, F, s)], g);
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = Math.max(1, s); for (let y = Tw + 20; y < F; y += 20) { c.beginPath(); c.moveTo(...P(xi, y, s)); c.lineTo(...P(xi, y, sb)); c.stroke(); }
  c.strokeStyle = '#9a6a3a'; c.lineWidth = Math.max(1.5, 4 * s); for (const x of [xo, xi]) { c.beginPath(); c.moveTo(...P(x, Tw, s)); c.lineTo(...P(x, Tw, sb)); c.stroke(); }
  for (const x of [xo, xi]) { const [px, py] = P(x, Tw - 10, s), w2 = 14 * s; g = c.createLinearGradient(px - w2, 0, px + w2, 0); g.addColorStop(0, '#2a1608'); g.addColorStop(0.5, '#7a4a22'); g.addColorStop(1, '#2a1608'); c.fillStyle = g; c.fillRect(px - w2 / 2, py, w2, by - py + 24 * s); c.fillStyle = '#8a5a2e'; c.fillRect(px - w2 / 2 - s, py - 3 * s, w2 + 2 * s, 4 * s); }
  if (!open) stbShut(c, fx, P(xo, F - 140, s)[1], fw, by - P(xo, F - 140, s)[1], s, A.STALLS[i], t);
  // the board along the front, with the brass number at the outer end and the slate in the middle
  const rx0 = fx - 8 * s, rw = fw + 16 * s, rh = 24 * s, ry0 = by - 2 * s;
  g = c.createLinearGradient(0, ry0, 0, ry0 + rh); g.addColorStop(0, '#7a4a24'); g.addColorStop(1, '#3a2010'); c.fillStyle = g; c.fillRect(rx0, ry0, rw, rh);
  c.fillStyle = 'rgba(255,220,170,.22)'; c.fillRect(rx0, ry0, rw, 2 * s);
  if (stb.stall === i) { c.strokeStyle = 'rgba(255,215,90,' + (0.65 + Math.sin(t * 4) * 0.25).toFixed(3) + ')'; c.lineWidth = Math.max(2, 3 * s); stbQuad(c, [P(xo, F, s), P(xi, F, s), P(xi, F, sb), P(xo, F, sb)], 'rgba(0,0,0,0)'); c.stroke(); c.strokeRect(rx0, ry0, rw, rh); }
  const fs = Math.max(9, 14 * s), nx = side < 0 ? rx0 + 22 * s : rx0 + rw - 22 * s, cy = ry0 + rh / 2;
  g = c.createLinearGradient(0, cy - 9 * s, 0, cy + 9 * s); g.addColorStop(0, '#f0c860'); g.addColorStop(1, '#9a6a1a'); c.fillStyle = g; c.fillRect(nx - 12 * s, cy - 9 * s, 24 * s, 18 * s);
  c.fillStyle = '#3a2208'; c.textAlign = 'center'; c.font = 'bold ' + fs + 'px Georgia, serif'; c.fillText(String(i + 1), nx, cy + fs * 0.36);
  if (open) {   // painted straight on the board
    const sw = rw - 70 * s, sx = side < 0 ? rx0 + 40 * s : rx0 + 30 * s, f2 = Math.max(9, 14 * s);
    const text = M ? A.STABLE_BUFF[M.id].text.replace(/:.*/, '').replace(/ from (fights|bosses)/, '') : 'Empty';
    c.font = 'bold ' + f2 + 'px Georgia, "Palatino Linotype", serif'; c.lineJoin = 'round';
    c.lineWidth = Math.max(2, 3 * s); c.strokeStyle = 'rgba(30,14,4,.85)'; c.strokeText(text, sx + sw / 2, cy + f2 * 0.36, sw - 8);
    c.fillStyle = M ? '#b8f5a8' : '#e6cf9a'; c.fillText(text, sx + sw / 2, cy + f2 * 0.36, sw - 8);
  }
}
function stbTick(ts) {
  const cv = $('stablecv'); if (!cv || !cv.offsetParent) return;
  if (!stbBack) stbBuild();
  const c = cv.getContext('2d'), t = ts / 1000, TAU = Math.PI * 2;
  const d = stb.login && chars[stb.login], st = d ? A.stableOf(d) : [], trim = d ? A.CLASSES[d.cls].color : '#c9a27a';
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(stbBack, 0, 0);
  for (const [k, [x, y, s]] of STB.lamps.entries()) {   // lanterns on the walls
    const fl = 0.86 + Math.sin(t * 8 + k * 2) * 0.06 + Math.sin(t * 21 + k) * 0.05;
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 4, x, y, 200 * s * fl); g.addColorStop(0, 'rgba(255,170,70,.32)'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.fillRect(x - 210 * s, y - 210 * s, 420 * s, 420 * s); c.restore();
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#2a2a30'; c.fillRect(-10, -14, 20, 5); c.fillRect(-8, 14, 16, 4);
    c.fillStyle = 'rgba(255,200,110,.85)'; c.fillRect(-8, -9, 16, 23); c.fillStyle = '#fff3c0'; c.beginPath(); c.ellipse(0, 4 - fl * 2, 3.5 * fl, 7 * fl, 0, 0, TAU); c.fill(); c.restore();
  }
  for (let r = 2; r >= 0; r--) {   // the far ones first, and the hay and sacks between the rows in their places
    for (const i of [r * 2, r * 2 + 1]) { const open = d ? A.stallOpen(d, i) : i === 0; stbStallArt(c, i, d, st[i] && A.MOUNTS[st[i]], open, t, trim); }
    if (r) c.drawImage(STB.between[r - 1], 0, 0);
  }
  // dust drifting in the evening light from the doors
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 28; k++) {
    const p = (t * (0.012 + (k % 5) * 0.003) + k * 0.137) % 1, y = 600 - p * 470, x = STB.VX + Math.sin(k * 7.1) * (40 + (1 - p) * 110) + Math.sin(t * 0.4 + k) * 14;
    c.fillStyle = 'rgba(255,220,160,' + (0.35 * Math.sin(p * Math.PI)).toFixed(3) + ')'; c.beginPath(); c.arc(x, y, 1 + (k % 3) * 0.5, 0, TAU); c.fill();
  }
  c.restore();
}
// which stall a tap on the picture hit: the nearest whose space (up to a mount's height) is under it
function stbHit(x, y) {
  for (let i = 0; i < 6; i++) {
    const { s, xo, xi } = stbBox(i), [ax, ay] = stbP(xo, STB.floor - 150, s), [bx, by] = stbP(xi, STB.floor, s);
    if (x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && y >= ay && y <= by + 24 * s) return i;
  }
  return -1;
}
const STB_SAY = ['"Fresh straw every stream. Your mounts want for nothing."', '"A rested mount makes a stronger hero. Each one here lends you something."', '"Room for six. The far stalls open for heroes who have earned them."', '"Ride it and keep it here both? Of course. It comes home every night."'];
function drawStable() {
  const login = altWho(), c = login && chars[login];
  $('stablenone').classList.toggle('hidden', !!c); $('stablebody').classList.toggle('hidden', !c);
  if (!c) { stb.login = ''; $('stablesay').textContent = ''; return; }
  if (stb.login !== login) Object.assign(stb, { login, stall: -1, mount: '' });
  if (!$('stablesay').textContent || Date.now() - stbSaid > 9000) { $('stablesay').textContent = STB_SAY[Math.floor(Date.now() / 9000) % STB_SAY.length]; stbSaid = Date.now(); }
  const own = mountsOf(login), st = A.stableOf(c), gold = A.goldOf(c), nb = A.stallNextBuy(c), trim = A.CLASSES[c.cls].color;
  const who = $('stablewho'); who.textContent = '';
  who.append(el('b', '', c.name), `'s stable · 🪙 ${fmt(gold)} gold${goldWay(login)}`);
  const bf = $('stablebuffs'); bf.textContent = '';
  const on = st.filter(Boolean);
  if (on.length) for (const id of on) bf.appendChild(el('span', '', stbBuffText(id)));
  else bf.appendChild(el('span', 'none', 'No buffs yet: put a mount in a stall'));
  const box = $('stalls'); box.textContent = '';
  A.STALLS.forEach((S, i) => {
    const open = A.stallOpen(c, i), id = st[i], M = id && A.MOUNTS[id];
    const b = el('button', 'stall' + (open ? (M ? '' : ' empty') : ' shut') + (stb.stall === i ? ' sel' : '')); b.type = 'button';
    b.setAttribute('aria-pressed', stb.stall === i ? 'true' : 'false');
    b.appendChild(el('span', 'no', 'Stall ' + (i + 1)));
    if (!open) {
      b.appendChild(el('b', '', '🔒 Shut'));
      if (S.gold) b.appendChild(el('small', 'cost', `🪙 ${fmt(S.gold)}` + (i !== nb && nb >= 0 ? ` · after stall ${nb + 1}` : '')));
      else b.appendChild(el('small', 'prog', `${S.text} (${fmt(Math.min(S.n, A.shopKeyCount(c, S)))}/${fmt(S.n)})`));
    } else if (M) { b.appendChild(el('b', '', M.name)); b.appendChild(el('small', 'buff', stbBuffText(id))); }
    else { b.appendChild(el('b', '', 'Empty')); b.appendChild(el('small', '', own.length ? 'Tap a mount below' : 'No mount to put here yet')); }
    b.addEventListener('click', () => stbStall(i));
    if (onWay(w => w.login === login && w.stall === i)) b.appendChild(el('small', 'way', '⏳ On its way'));
    box.appendChild(wayMark(b, w => w.login === login && w.stall === i));
  });
  const mb = $('stmounts'); mb.textContent = '';
  const ride = rideOf(login);
  for (const id of A.MOUNT_IDS) {   // every mount: yours to stable and ride, the others to buy with gold or win from a boss
    const M = A.MOUNTS[id], has = own.includes(id), at = st.indexOf(id), b = el('button', 'tile' + (stb.mount === id ? ' sel' : '') + (at >= 0 ? ' on' : '') + (has ? '' : ' off')); b.type = 'button';
    b.setAttribute('aria-pressed', stb.mount === id ? 'true' : 'false');
    b.setAttribute('aria-label', `${M.name}${M.fly ? ', flies' : ''}: ${stbBuffText(id)}. ${has ? (at >= 0 ? `In stall ${at + 1}` : 'Yours') + (ride === M ? ', riding it' : '') : M.drop ? 'Drops from ' + M.from : M.ach ? `Comes with ${M.ach.A.name} ${A.ROMAN[M.ach.step]}` : fmt(mountPrice(M)) + ' gold'}`);
    b.title = M.name + (M.fly ? ' (flies)' : '') + (M.drop ? ` · boss mount: drops from ${M.from}` : M.ach ? ` · achievement mount: ${M.ach.A.name} ${A.ROMAN[M.ach.step]}` : '');
    b.appendChild(mountArt(M, trim)); b.appendChild(el('b', '', M.name)); b.appendChild(el('small', 'buff', stbBuffText(id)));
    b.appendChild(has ? el('small', 'where', [at >= 0 ? `In stall ${at + 1}` : '', ride === M ? 'Riding' : ''].filter(Boolean).join(' · ') || 'Yours')
      : M.drop ? el('small', 'drop', '🏆 ' + M.from.split(' ')[0]) : M.ach ? el('small', 'achm', `🎖️ ${M.ach.A.name} ${A.ROMAN[M.ach.step]}`) : el('small', 'cost', `🪙 ${fmt(mountPrice(M))}`));
    b.addEventListener('click', () => { stb.mount = stb.mount === id ? '' : id; $('stablemsg').textContent = ''; drawStable(); });
    if (onWay(w => w.login === login && w.mount === id)) b.appendChild(el('small', 'way', '⏳ On its way'));
    mb.appendChild(wayMark(b, w => w.login === login && w.mount === id));
  }
  // what the chosen stall and mount make
  const i = stb.stall, S = i >= 0 ? A.STALLS[i] : null, n = i + 1, M = stb.mount && A.MOUNTS[stb.mount], inIt = S ? st[i] : '';
  let cmd = '', text = '';
  if (M && !own.includes(M.id)) {   // a mount not yours yet: buy it, or where it drops
    const price = mountPrice(M), buff = stbBuffText(M.id);
    if (M.drop) text = `The ${M.name} can't be bought: ${M.from} drops it, ${mountDropPct}% of the times it falls, and everyone in the fight who doesn't have it yet can !roll for it. In a stall it gives ${buff}.`;
    else if (M.ach) { const G = M.ach, need = G.A.steps[G.step - 1], v = A.achValue(c, G.A); text = `The ${M.name} can't be bought: it comes with ${G.A.name} ${A.ROMAN[G.step]}, ${fmt(need)} ${G.A.text}. ${c.name} has ${fmt(Math.min(v, need))} of ${fmt(need)}. In a stall it gives ${buff}.`; }
    else if (gold >= price) { cmd = '!mount buy ' + M.keys[0]; text = `Buy the ${M.name} for ${fmt(price)} gold (${c.name} has ${fmt(gold)}). Your heroes ride it, and in a stall it gives ${buff}.`; }
    else text = `The ${M.name} costs ${fmt(price)} gold. ${c.name} has ${fmt(gold)}. In a stall it gives ${buff}.`;
  } else if (S && !A.stallOpen(c, i)) {
    if (!S.gold) text = `Stall ${n} opens by itself when you ${S.text.toLowerCase()}: ${fmt(Math.min(S.n, A.shopKeyCount(c, S)))} of ${fmt(S.n)} so far.`;
    else if (i !== nb) text = `Stall ${n} opens for ${fmt(S.gold)} gold, once stall ${nb + 1} is bought.`;
    else if (gold >= S.gold) { cmd = '!stable buy'; text = `Open stall ${n} for ${fmt(S.gold)} gold. ${c.name} has ${fmt(gold)}.`; }
    else text = `Stall ${n} opens for ${fmt(S.gold)} gold. ${c.name} has ${fmt(gold)}.`;
  } else if (M) {
    const at = st.indexOf(M.id), key = M.keys[0], buff = stbBuffText(M.id);
    if (S && at === i) { cmd = '!stable out ' + key; text = `The ${M.name} is in stall ${n}. Take it out?`; }
    else if (S) { cmd = `!stable ${key} ${n}`; text = `Put the ${M.name} in stall ${n}${inIt ? ` (the ${A.MOUNTS[inIt].name} comes out)` : ''}: ${buff}.`; }
    else if (at >= 0) { cmd = '!stable out ' + key; text = `The ${M.name} is in stall ${at + 1}: ${buff}. Take it out?`; }
    else { const free = st.findIndex((x, k) => !x && A.stallOpen(c, k)); if (free < 0) text = `Every open stall is taken. Tap a stall to put the ${M.name} in it instead.`; else { cmd = '!stable ' + key; text = `Put the ${M.name} in stall ${free + 1}: ${buff}.`; } }
  } else if (S && inIt) { const I = A.MOUNTS[inIt]; cmd = '!stable out ' + I.keys[0]; text = `The ${I.name} gives ${stbBuffText(inIt)}. Take it out, or tap another mount to swap.`; }
  else if (S) text = own.length ? `Stall ${n} is empty. Tap one of your mounts to put it here.` : `Stall ${n} is empty. Buy a mount first: tap one below.`;
  else text = own.length ? 'Each mount in a stall gives its buff to your hero in play, even while you ride it. Tap a stall or a mount: the ones you don\'t have yet are for sale here.' : 'No mounts yet: tap one below to buy it. Each mount in a stall gives its buff to your hero in play.';
  $('stablehint').textContent = text;
  $('stablepick').classList.toggle('hidden', !cmd);
  $('stablesend').classList.toggle('hidden', !(auth && login === me));
  if (cmd && $('stablecmd').value !== cmd) { $('stablecmd').value = cmd; $('stablecopy').textContent = 'Copy'; $('stablesend').textContent = 'Send'; }
  // riding: a mount of yours, chosen, can be ridden (or got off) too
  const RM = M && own.includes(M.id) ? M : null, rcmd = RM ? (ride === RM ? '!mount off' : '!mount ' + RM.keys[0]) : '';
  $('stableride').classList.toggle('hidden', !rcmd); $('ridesend').classList.toggle('hidden', !(auth && login === me));
  if (RM) $('ridelabel').textContent = ride === RM ? `${c.name} rides the ${RM.name}. To get off:` : `To ride the ${RM.name}:`;
  if (rcmd && $('ridecmd').value !== rcmd) { $('ridecmd').value = rcmd; $('ridecopy').textContent = 'Copy'; $('ridesend').textContent = 'Send'; }
}
function stbStall(i) { stb.stall = stb.stall === i ? -1 : i; $('stablemsg').textContent = ''; drawStable(); const b = $('stalls').children[i]; if (b && document.activeElement && document.activeElement.closest && document.activeElement.closest('#stalls')) b.focus(); }
$('stablecv').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(), i = stbHit((e.clientX - r.left) * STB.W / r.width, (e.clientY - r.top) * STB.H / r.height); if (i >= 0) stbStall(i); });
$('stablecopy').addEventListener('click', () => copyCommand('stablecmd', 'stablecopy'));
// a sent command shows in the stable at once, so the choice it came from is put away
function stbSend(id) { altSaid = Date.now(); say($(id).value, () => { stb.mount = ''; stb.stall = -1; drawStable(); refreshSoon(); }); }
$('stablesend').addEventListener('click', () => stbSend('stablecmd'));
setInterval(() => { if (tab === 'stable' && Date.now() - stbSaid > 9000) { stbSaid = 0; $('stablesay').textContent = STB_SAY[Math.floor(Date.now() / 9000) % STB_SAY.length]; stbSaid = Date.now(); } }, 3000);
// ───────────────────────── animated portraits ─────────────────────────
function paintAll(ts) {
  if (tab === 'shop') { shopScene(ts); boxArt(ts); }
  if (tab === 'altar') altTick(ts);
  if (tab === 'ench') encTick(ts);
  if (tab === 'stable') stbTick(ts);
  if (hov) { const c = hovArt.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 176, 176); A.drawItemIcon(c, hov.it, hov.cls, 176, 176, ts / 1000, A.tipAura(hovFx, hovTip, hov.it, ts)); }
  if (itOpen && itOpen.item && $('itmenu').open) {
    const c = $('itmart').getContext('2d'), h = heroesOf(itOpen.login).find(x => x.n === itOpen.n);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 176, 176);
    if (h) A.drawItemIcon(c, itOpen.item, h.d.cls, 176, 176, ts / 1000, A.tipAura($('itmfx'), $('itmtip'), itOpen.item, ts));
  }
  if (shOpen && $('shmenu').open) {
    const c = $('shmart').getContext('2d'), k = shopper(), d = chars[k];
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 176, 176);
    A.drawItemIcon(c, shOpen, d && shOpen.classes.includes(d.cls) ? d.cls : shOpen.classes[0], 176, 176, ts / 1000, A.tipAura($('shmfx'), $('shmtip'), shOpen, ts));
  }
  if (dum && $('dumenu').open) dumTick(ts);
  if (duo && $('duelmenu').open) duoTick(ts);
  if (screen === 'hero') A.paintHero($('portrait'), shown, ts, shownRide);
  else if (screen === 'builder') A.paintHero($('bportrait'), previewHero(), ts);
}
function paint(ts) { paintAll(ts); requestAnimationFrame(paint); }
requestAnimationFrame(paint);

// ───────────────────────── wiring ─────────────────────────
$('title').textContent = CFG.title;
$('find').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('who').value, hit = findHero(text);
  if (hit) { try { localStorage.setItem(ME_KEY, hit); } catch (err) { /* no storage */ } note(''); showHero(hit); }
  else note(text.trim() ? `No hero named "${text.trim()}" yet. Design one here or type !join <race> <male/female> <class> in chat, then give it a few minutes to show up. Heroes from last season are in the Hall of Fame.` : 'Type your Twitch name to find your hero.');
});
$('back').addEventListener('click', showRoster);
$('design').addEventListener('click', () => openBuilder(screen === 'hero' ? current : remembered(), -1));   // always a new hero
$('custom').addEventListener('click', () => openBuilder(current, curSlot));
$('dummy').addEventListener('click', openDummy);
$('dumclose').addEventListener('click', () => $('dumenu').close());
$('dumenu').addEventListener('close', () => { if (dum) dumGo(false); });
$('dumgo').addEventListener('click', () => dumGo(!dum.on));
$('dumreset').addEventListener('click', () => { dumReset(); dumGo(false); });
$('bback').addEventListener('click', () => {
  if (baseHero()) showHero(B.base, B.slot);
  else if (B.step > 0) { B.step--; drawBuilder('step' + B.step); }
  else if (B.base && chars[B.base]) showHero(B.base);
  else showRoster();
});
$('bnext').addEventListener('click', () => { if (B.step < 3) { B.step = baseHero() ? 3 : B.step + 1; drawBuilder('step' + B.step); } });
$('brandom').addEventListener('click', randomise);
$('breset').addEventListener('click', () => { const d = baseHero(); if (d) { B.race = d.race; B.cls = d.cls; B.look = A.lookOf(d); } else B.look = A.defaultLook(B.race, B.look.body); drawBuilder(); });
$('bcopy').addEventListener('click', () => copyCommand('bcmd', 'bcopy'));
$('pcopy').addEventListener('click', () => copyCommand('pcmd', 'pcopy'));
$('skcopy').addEventListener('click', () => copyCommand('skcmd', 'skcopy'));
$('ridecopy').addEventListener('click', () => copyCommand('ridecmd', 'ridecopy'));
$('skmclose').addEventListener('click', () => $('skmenu').close());
$('itmclose').addEventListener('click', () => $('itmenu').close());
$('itmenu').addEventListener('click', e => { if (e.target === $('itmenu')) $('itmenu').close(); });   // a tap outside the sheet
$('itmcopy').addEventListener('click', () => copyCommand('itmcmd', 'itmcopy'));
$('itmsend').addEventListener('click', () => { const v = $('itmcmd').value; if (v) say([v, v.replace('!wear', '!equip')], () => {
  $('itmenu').close(); refreshSoon();
}); });
$('itmscopy').addEventListener('click', () => copyCommand('itmscmd', 'itmscopy'));
$('itmsgo').addEventListener('click', () => {   // Epic and better ask once more; the menu stays open, so several can be sold in a row
  const it = itOpen && itOpen.item; if (!it || !it.id) return;
  if ((A.RARITY[it.rarity] || {}).tier >= 3 && sellSure !== it.id) { sellSure = it.id; return drawItemMenu(); }
  say(['!sell ' + it.id, '!vendor ' + it.id], () => { sellSure = ''; refreshSoon(); if (itOpen) drawItemMenu(); })
    .then(() => { if (!isSelling(it)) $('itmsnote').textContent = $('playmsg').textContent; });   // why it was not sent: the play bar is behind the menu
});
$('shmclose').addEventListener('click', () => $('shmenu').close());
$('shmenu').addEventListener('click', e => { if (e.target === $('shmenu')) $('shmenu').close(); });
$('shmcopy').addEventListener('click', () => copyCommand('shmcmd', 'shmcopy'));
$('mboxform').addEventListener('submit', boxOffer);
$('mboxamt').addEventListener('input', () => { const t = mbox && mbox.top, mine = t && t.login === shopper(); $('mboxgo').disabled = !chars[shopper()] || (mine && !(+$('mboxamt').value > t.gold)); });
$('mboxcopy').addEventListener('click', () => copyCommand('mboxcmd', 'mboxcopy'));
$('shmgo').addEventListener('click', () => {
  const it = shOpen; if (!it) return;
  say(['!buy ' + it.id, '!purchase ' + it.id], () => refreshSoon())
    .then(() => { if (!isBuying(it)) $('shmnote').textContent = $('playmsg').textContent; });
});
$('skmenu').addEventListener('click', e => { if (e.target === $('skmenu')) $('skmenu').close(); });   // a tap outside the sheet
for (const id of ['bcmd', 'pcmd', 'skcmd', 'itmcmd', 'itmscmd', 'shmcmd', 'mboxcmd']) $(id).addEventListener('focus', e => e.target.select());
// The designer's Send goes back to the hero sheet once Twitch has taken the command. The sheet shows the change when
// the game has uploaded it; a new hero is opened as soon as it arrives.
$('bsend').addEventListener('click', () => say($('bcmd').value, () => {
  const look = !!baseHero(), who = B.base && chars[B.base] ? B.base : findHero(me);
  refreshSoon(); newSince = 0;
  if (look) showHero(B.base, B.slot);
  else if (who) { newSince = heroesOf(who).length; newFor = who; showHero(who); }
  else { offered = true; showRoster(); }   // a first hero: there is no sheet to show until the game has made it
  playMsg(auth && auth.mock ? 'Preview, not sent.' : look ? 'Sent. The new look shows here in a few seconds.' : 'Sent. Your new hero shows here in a few seconds.');
}));
$('psend').addEventListener('click', () => sendBox('pcmd', 'psend'));
$('sksend').addEventListener('click', () => sendBox('skcmd', 'sksend'));
$('ridesend').addEventListener('click', () => stbSend('ridecmd'));
$('joinbtn').addEventListener('click', () => say(ACTS.join));
$('duel').addEventListener('click', () => openDuel(current));
$('duelclose').addEventListener('click', () => $('duelmenu').close());
$('duelform').addEventListener('submit', duelSend);
$('duelagain').addEventListener('click', () => { if (duo.R) duelPlay(duo.R); });
$('duelskip').addEventListener('click', duelSkip);
$('duelspeed').addEventListener('click', () => { duo.speed = duo.speed === 1 ? 2 : duo.speed === 2 ? 0.5 : 1; $('duelspeed').textContent = `Speed ${duo.speed === 0.5 ? '½' : duo.speed}×`; });
$('twlogin').addEventListener('click', logIn);
$('twout').addEventListener('click', logOut);
if (canLogin) $('mine').addEventListener('click', () => { if (me) goMine(); });
if (inTwitch) document.body.classList.add('ext');
if (realTwitch && window.Twitch && window.Twitch.ext) hookTwitch(window.Twitch.ext);
window.chatRaidPanel = { B, openBuilder, drawBuilder, hookTwitch, showHero, heroesOf, load };
load(true);   // the newest data at once when the page opens
setInterval(() => load(!document.hidden && apiSpare(40)), 120000);   // every two minutes; the newest only while the page is in view and answers are plenty
signIn().then(() => { drawPlay(); if (auth && loaded && screen !== 'builder') { current = ''; render(); } });
setInterval(() => { if (auth && !auth.mock) checkToken(auth.token); }, 3600000);
})();
