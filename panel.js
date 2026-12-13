// Hero page: character sheets for every Chat Raid hero, plus the hero designer.
(() => {
'use strict';
const A = window.ChatRaidArt;
const CFG = Object.assign({ raidIlvl: 400, raidHeroes: 10, raid2Ilvl: 450, raid2Max: 15, title: 'Chat Raid', repo: '', branch: 'chat-raid-data', file: 'characters.json', dataUrl: '', channel: '', twitchClientId: '', season: 'Season 1', theme: 'tavern', font: 'classic', themePicker: true }, window.CHAT_RAID_PANEL || {});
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
  ['skillbox', 'Skills'], ['mountbox', 'Mounts'], ['achbox', 'Achievements'], ['top', 'Top players'], ['trialrec', 'Strength trial records'], ['battlelog', 'Battle log'],
  ['quests', 'Daily quests'], ['stmade', 'Heroes created'], ['stnow', 'This session'], ['shop', 'Shop']];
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
    if (moved) save();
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
  function read() {
    try { const L = JSON.parse(localStorage.getItem(LAYOUT_KEY) || 'null'); if (L && L.v === 1) return L; } catch (e) { /* no storage */ }
    return null;
  }
  const blank = () => ({ v: 1, mode: 'cols', L: [], R: [], M: [], off: [], pos: {}, F: [] });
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
    state.auto = [...autoMid];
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
    const ok = state && Array.isArray(state.L) && Array.isArray(state.R), placed = new Set();
    for (const k of ['L', 'R']) for (const id of ok ? state[k] : []) if (holders[id] && (home[id] !== 'M' || (sideAt(id) && sideOK())) && !placed.has(id)) { cols[k].appendChild(holders[id]); placed.add(id); }
    // the middle: its saved order; a middle box not in it (one kept in a side column on a wider screen) goes back to its usual place
    const ids = BOXES.map(B => B[0]), mid = (state && Array.isArray(state.M) ? state.M : []).filter(id => holders[id] && home[id] === 'M' && !placed.has(id));
    for (const id of ids) if (holders[id] && home[id] === 'M' && !placed.has(id) && !mid.includes(id)) { const i = mid.findIndex(m => ids.indexOf(m) > ids.indexOf(id)); mid.splice(i < 0 ? mid.length : i, 0, id); }
    for (const id of mid) { cols.M.appendChild(holders[id]); placed.add(id); }
    for (const [id] of BOXES) if (holders[id] && !placed.has(id)) { cols[home[id]].appendChild(holders[id]); placed.add(id); }
    for (const id in holders) { holders[id].removeAttribute('style'); holders[id].classList.remove('sized'); }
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
    settle();
  }
  function render() {
    const free = freeOn();
    document.body.classList.toggle('free', free);
    if (free) placeFree(); else placeCols();
    const off = new Set(state && Array.isArray(state.off) ? state.off : []), min = new Set(state && Array.isArray(state.min) ? state.min : []);
    for (const id in holders) { holders[id].classList.toggle('off', off.has(id)); eye(holders[id]); holders[id].classList.toggle('min', !!holders[id].mini && min.has(id)); miniLabel(holders[id]); }
    $('layreset').classList.toggle('hidden', !state);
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
      save();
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
  $('layreset').addEventListener('click', () => { try { localStorage.removeItem(LAYOUT_KEY); } catch (e) { /* no storage */ } state = null; autoMid.clear(); render(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('arranging') && !document.querySelector('dialog[open]')) setOn(false); });
  wide.addEventListener('change', render);
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (freeOn() !== document.body.classList.contains('free')) render(); else if (freeOn()) placeFree(); if (document.body.classList.contains('arranging')) setOn(true); }, 150); });
  $('layout').classList.toggle('hidden', CFG.themePicker === false);
  render();
  return { render, setOn, setMode };
})();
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
  thunk: { name: 'Thunk', gold: 23, mounts: ['pony', 'gryphon'], mount: 'gryphon', race: 'orc', cls: 'warrior', level: 14, xp: 180, kills: 31, raids: 3, look: { hair: 3, hairColor: 7, mark: 2 }, gear: {
    weapon: { name: "Gorvax's Kingsblade", slot: 'weapon', type: 'sword', rarity: 'legendary', power: 44, icon: '⚔️', style: 0, tint: 0, fx: 'fire', stats: { sta: 33, str: 67, crit: 8, cdmg: 18, speed: 9 } },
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
  { id: 'q4mz', name: 'Gilded Greataxe', slot: 'weapon', type: 'axe', rarity: 'epic', power: 30, ilvl: 30, icon: '🪓', style: 0, tint: 3, stats: { sta: 21, str: 36, crit: 6, cdmg: 12 }, classes: ['warrior', 'shaman'] },
  { id: 'h8vt', name: 'Pawned Hood', slot: 'head', type: 'cloth', rarity: 'uncommon', power: 11, ilvl: 11, icon: '🪖', style: 0, tint: 2, stats: { sta: 10, int: 9 }, classes: ['priest', 'mage', 'warlock'] },
  { id: 'c2np', sold: 'Pip', login: 'pip' },
  { id: 'y7ks', name: 'Caravan Band', slot: 'ring', type: 'ring', rarity: 'rare', power: 8, ilvl: 16, icon: '💍', style: 0, tint: 1, stats: { sta: 6, str: 8 }, classes: ['warrior', 'paladin', 'shaman'] },
];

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
function setChars(obj) {
  chars = {};
  for (const k of Object.keys(obj || {})) if (valid(obj[k])) chars[k.toLowerCase()] = obj[k];
}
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
async function load(fresh) {
  const url = dataUrl(), api = fresh === true && !CFG.dataUrl && repoName();
  try {
    if (url && !forceLocal) {
      let j = null;
      if (api) {
        try {
          const r = await fetch(`https://api.github.com/repos/${api}/contents/${CFG.file}?ref=${encodeURIComponent(CFG.branch)}`, { cache: 'no-store', headers: { Accept: 'application/vnd.github.raw+json' } });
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
      duels = Array.isArray(j.duels) ? j.duels.filter(R => R && Array.isArray(R.p) && Array.isArray(R.ev)) : [];
      setShop(j.shop); setQuests(j.quests);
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
      brawl = has && local.brawlAt ? { at: local.brawlAt, minutes: 30, players: 10 } : null;
      raidNow = has && local.raidNow && Array.isArray(local.raidNow.roster) ? local.raidNow : null;
      trial = has ? { at: local.trialAt || 0, minutes: 120, records: local.trials || [] } : { at: 0, minutes: 120, records: [
        { might: 12, secs: 176.4, dmg: 418000, heroes: 14, mvp: 'Thunk', winner: 'Mirela', at: Date.now() - 86400e3 },
        { might: 9, secs: 131, dmg: 205000, heroes: 9, mvp: 'Mirela', winner: 'Pip', at: Date.now() - 3 * 86400e3 },
        { might: 5, secs: 68.2, dmg: 41000, heroes: 4, mvp: 'Bryn', winner: 'Bryn', at: Date.now() - 6 * 86400e3 }] };
      blog = has ? (Array.isArray(local.log) ? local.log : []) : SAMPLE_LOG();
      duels = has ? (Array.isArray(local.duels) ? local.duels : []) : sampleDuels();
      setShop(has ? local.shop && Object.assign({ minutes: 30 }, local.shop) : { at: Date.now() - 11 * 60000, minutes: 30, items: SAMPLE_SHOP });
      setQuests(has ? local.quests && Object.assign({ items: 35 }, local.quests) : { at: 1, until: Date.now() + 5.4 * 3600e3, items: 35, list: [{ id: 'chat', n: 10, text: 'Chat 10 times' }, { id: 'boss', n: 3, text: 'Beat 3 bosses' }, { id: 'ambush', n: 2, text: 'Beat 2 ambushes' }] });
      if (!has && chars.thunk) chars.thunk.quest = { at: 1, n: [10, 1, 0] };
      session = has ? local.session || null : { started: Date.now() - 2400000, last: Date.now() - 60000, who: { thunk: 1, mirela: 1, pip: 1 } };
      note(has ? 'Preview: showing heroes saved in this browser.' : 'Preview: sample heroes. Real heroes appear once the online backup is set up.');
    }
  } catch (e) {
    if (!Object.keys(chars).length) note('Hero data could not be loaded right now. It appears a few minutes after the first boss fight.');
  }
  loaded = true;
  drawStats(); drawTrials(); drawLog(); drawShop(); drawQuests();
  if (screen !== 'builder') render();
  freshItemMenu(); freshShopMenu(); duelLoaded();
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
hovArt.width = 176; hovArt.height = 224; hovBox.setAttribute('aria-hidden', 'true');   // the slot's own label already says it all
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
function slotBox(d, slot, open) {
  const it = d.gear[slot], box = el('button', 'slot' + (it ? '' : ' empty')), spare = A.itemsFor(d, slot).filter(x => !Object.values(d.gear).includes(x)).length;
  box.type = 'button'; box.setAttribute('aria-haspopup', 'dialog'); box.addEventListener('click', () => { hideHover(); open(); });
  const rar = it && A.RARITY[it.rarity], starter = A.starterName(d, slot);
  box.appendChild(el('div', 'ic', it ? (it.icon || A.ICONS[slot]) : A.ICONS[slot]));
  box.appendChild(el('div', 'lb', slot === 'shoulders' ? 'Shoulder' : A.SLOT_NAMES[slot]));
  if (it) {
    box.appendChild(el('div', 'pw', String(A.itemLevel(it))));
    if (rar) { box.style.borderColor = rar.color; box.style.boxShadow = `inset 0 0 14px ${rar.color}55`; }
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
  const K = A.CLASSES[d.cls], st = A.statsOf(d);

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
    $('phelp').textContent = `Paste it in chat as ${d.name}. Only one hero is in play at a time: your ${A.RACES[inPlay.d.race].name} ${A.CLASSES[inPlay.d.cls].name} steps out and keeps its level and gear. This page catches up a few minutes later.`;
  }

  $('hname').textContent = d.name; $('hname').style.color = K.color;
  const tt = A.TITLES[chars[login].title]; $('httl').textContent = ''; if (tt) $('httl').appendChild(titleTag(tt)); $('httl').classList.toggle('hidden', !tt);   // a viewer's title, on every one of their heroes
  $('hsub').textContent = (list.length > 1 ? `Hero ${h.n + 1} · ` : '') + titleOf(d);
  $('hgold').textContent = `🪙 ${fmt(A.goldOf(chars[login]))} gold`;
  $('colL').textContent = ''; $('colR').textContent = ''; $('colM').textContent = '';
  for (const s of ['head', 'shoulders', 'back', 'chest', 'gloves', 'pet']) $('colL').appendChild(slotBox(d, s, () => openItemMenu(login, h.n, s)));
  for (const s of ['weapon', 'belt', 'legs', 'ring1', 'ring2', 'trinket']) $('colR').appendChild(slotBox(d, s, () => openItemMenu(login, h.n, s)));
  $('colM').appendChild(slotBox(d, 'special', () => openItemMenu(login, h.n, 'special')));   // the class's own slot, under the hero
  const spare = (d.bag || []).length;
  $('gearhint').textContent = spare ? `Tap a gear slot to see what else this hero has: ${spare} more ${spare === 1 ? 'item' : 'items'} in the bag.` : 'Every item this hero wins is kept. Tap a gear slot to see what it has for it.';

  const max = d.level >= A.MAX_LEVEL, need = A.xpNeed(d.level);
  $('xpbar').style.width = max ? '100%' : Math.min(100, 100 * (d.xp || 0) / need) + '%';
  $('xptext').textContent = max ? 'Max level' : `${d.xp || 0} / ${need} XP to level ${d.level + 1}`;

  const stats = $('stats'); stats.textContent = '';
  for (const [k, v] of [['Health', fmt(st.hp)], ['Damage', fmt(st.dmg)], ['Stamina', fmt(st.sta)], [A.STATS[st.stat], fmt(st.main)], ['Crit chance', st.critPct + '%'], ['Crit damage', st.critDmgPct + '%'], ...(st.speedName ? [[st.speedName[0] + st.speedName.slice(1).toLowerCase(), st.speedPct + '%']] : []), ['Haste', st.hastePct + '%'], ['Hit', st.hitPct + '%'], ['Armour', st.armorPct + '%'], ...(st.set ? [['Raid set', `${A.RAID_SETS[st.set.id].word} ${st.set.n}/6`]] : []), ['Item level', fmt(A.heroItemLevel(d))], ['Boss kills', fmt(d.kills || 0)], ['Duels won', fmt(d.duels || 0)], ['Brawls won', fmt(d.brawls || 0)], ['Raid clears', fmt(d.raids || 0)]]) {
    const row = el('div'); row.appendChild(el('span', '', k)); row.appendChild(el('b', '', v)); stats.appendChild(row);
  }
  drawSkills(login, h, list.length);
  drawMounts(login, d);
  drawAch(login);
  const own = !!auth && login === me, foe = !!auth && !!chars[me] && login !== me;   // logged in: your own commands can be sent from here
  $('psend').classList.toggle('hidden', !own); $('sksend').classList.toggle('hidden', !own); $('msend').classList.toggle('hidden', !own); $('asend').classList.toggle('hidden', !own);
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
// Items whose !sell went out from this page (id → when). The game confirms a sale with its next save; an item that is
// still here after SELL_WAIT was not sold (the stream is offline, say) and can be sold again.
const selling = new Map(), SELL_WAIT = 100000;
const isSelling = it => !!it.id && Date.now() - (selling.get(it.id) || 0) < SELL_WAIT;
let sellSure = '';   // the id of the Epic or better item whose Sell was pressed once
function itemTile(it, cls) {
  const rar = A.RARITY[it.rarity], b = el('button', 'slot ' + cls); b.type = 'button';
  b.appendChild(el('div', 'ic', it.icon || A.ICONS[it.slot]));
  b.appendChild(el('div', 'pw', String(A.itemLevel(it))));
  if (rar) { b.style.borderColor = rar.color; b.style.boxShadow = `inset 0 0 14px ${rar.color}55`; }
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
  $('itmhelp').textContent = !all.length && slot === 'pet' ? 'No pet yet. Pets are the rarest loot: any class can roll for one when a boss drops it, and each kind has its own buff.'
    : !all.length && slot === 'special' ? `No special item yet. Each class has its own: the ${A.CLASSES[d.cls].name} uses ${A.SPECIAL_CLASS[d.cls].many}. Now and then a boss drops one on top of its other loot.`
    : !all.length ? 'Nothing for this slot yet. Every item this hero wins is kept here, and the best one is put on.'
    : all.length === 1 ? 'The only item this hero has for this slot. Every item it wins is kept here.'
    : 'Every item this hero has won for this slot. Tap one to see it' + (own ? ', wear it or sell it.' : '.');
  const grid = $('itmgrid'); grid.textContent = '';
  for (const it of all) {
    const gone = it !== worn && it !== other && isSelling(it), b = itemTile(it, (it === itOpen.item ? 'on' : '') + (it === worn ? ' worn' : '') + (gone ? ' selling' : ''));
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
  $('itmwhen').textContent = 'Sent in the middle of a fight or a loot roll, it is put on as soon as that is over (in a dungeon, before the next room). This page shows the change a few seconds later.';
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
  $('itmsnote').textContent = wait ? 'Sent. The gold shows here in a few seconds, if the game is running.' : sure ? 'Press again to sell. A sold item is gone for good.' : 'A sold item is gone for good.';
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
  $('skhint').textContent = same ? (A.autoSkills(d) ? `The game picked these ${nw}, and picks again when a better skill unlocks. ` : '') + `The hero uses ${n === 3 ? 'all three' : 'both'} on its own when they are ready, sooner at a higher level. Tap a slot to read the skills and change it.`
    : `Paste this in stream chat as ${d.name} to use these ${nw}. Sent in the middle of a fight, it takes effect as soon as the fight is over (in a dungeon, before the next room).`;
  $('skpick').classList.toggle('hidden', same);
  if (!same) { $('skcmd').value = '!skills ' + nums.join(' ') + (h.on || count < 2 ? '' : ' hero' + (h.n + 1)); $('skcopy').textContent = 'Copy'; $('sksend').textContent = 'Send'; }
}
// Mounts belong to the viewer, like the gold: the record of the hero in play holds them, and every hero of theirs
// rides the one picked (d.mount) between fights. Tapping a mount gives the chat command for it.
const mountsOf = login => { const c = chars[login]; return Array.isArray(c && c.mounts) ? c.mounts.filter(k => A.MOUNTS[k]) : []; };
const rideOf = login => { const c = chars[login], id = c && c.mount; return id && A.MOUNTS[id] && mountsOf(login).includes(id) ? A.MOUNTS[id] : null; };
const mountPrice = M => Math.max(1, Math.round(M.cost * mountCost / 100));
let mPick = '', mKey = '';   // the mount tapped here, and whose list it was
function mountArt(M, trim) {
  const cv = document.createElement('canvas'), w = 140, h = 96; cv.width = w; cv.height = h; cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d'), s = Math.min(0.8, 0.88 / (M.z || 1)); ctx.translate(w / 2 - 2, h - 6); ctx.scale(s, s);   // the big ones a little smaller, to fit
  A.drawMount(ctx, M, 'back', 0, false, 1, trim); A.drawMount(ctx, M, 'front', 0, false, 1, trim);
  return cv;
}
function drawMounts(login, d) {
  if (mKey !== login) { mKey = login; mPick = ''; }
  const own = mountsOf(login), ride = rideOf(login), c = chars[login], who = c.name, gold = A.goldOf(c), trim = A.CLASSES[d.cls].color;
  const box = $('mounts'); box.textContent = '';
  $('mtitle').textContent = `${who}'s mounts`;
  for (const id of A.MOUNT_IDS) {
    const M = A.MOUNTS[id], has = own.includes(id), on = ride === M;
    const b = el('button', 'tile mtile' + (on ? ' on' : '') + (has ? '' : ' off') + (mPick === id ? ' sel' : '')); b.type = 'button';
    b.setAttribute('aria-pressed', mPick === id ? 'true' : 'false');
    b.setAttribute('aria-label', `${M.name}${M.fly ? ', flies' : ''}: ${on ? 'riding it' : has ? 'owned' : fmt(mountPrice(M)) + ' gold'}`);
    b.title = M.name + (M.fly ? ' (flies)' : '');
    b.appendChild(mountArt(M, trim));
    b.appendChild(el('b', '', M.name));
    b.appendChild(on ? el('small', 'own', 'Riding') : has ? el('small', 'own', 'Owned') : el('small', 'cost', `🪙 ${fmt(mountPrice(M))}`));
    b.addEventListener('click', () => { mPick = mPick === id ? '' : id; drawMounts(login, d); const again = $('mounts').children[A.MOUNT_IDS.indexOf(id)]; if (again) again.focus(); });
    box.appendChild(b);
  }
  const M = mPick && A.MOUNTS[mPick], has = M && own.includes(mPick), price = M ? mountPrice(M) : 0;
  let cmd = '', text;
  if (!M) text = ride ? `${who} rides the ${ride.name} between fights, on every hero. Tap a mount for its chat command.`
    : own.length ? `${who} walks for now. Tap a mount to ride it between fights.` : 'Mounts are bought with gold and ridden between fights, by all of a viewer\'s heroes. Tap one to see how to get it.';
  else if (ride === M) { cmd = '!mount off'; text = `Paste this in stream chat as ${who} to walk instead of riding the ${M.name}.`; }
  else if (has) { cmd = '!mount ' + M.keys[0]; text = `Paste this in stream chat as ${who} to ride the ${M.name} between fights.`; }
  else if (gold >= price) { cmd = '!mount buy ' + M.keys[0]; text = `The ${M.name} costs ${fmt(price)} gold and ${who} has ${fmt(gold)}. Paste this in stream chat as ${who} to buy it and ride it straight away.`; }
  else text = `The ${M.name} costs ${fmt(price)} gold and ${who} has ${fmt(gold)}. Gold comes from selling items, ambushes and daily quests.`;
  $('mhint').textContent = text;
  $('mpick').classList.toggle('hidden', !cmd);
  if (cmd && $('mcmd').value !== cmd) { $('mcmd').value = cmd; $('mcopy').textContent = 'Copy'; $('msend').textContent = 'Send'; }
}
// ───────────────────────── achievements ─────────────────────────
// Long-term goals of the viewer, all their heroes together (ACH in heroart.js). Each has four steps; some steps give
// a title, worn over the name on stream with !title. Tap a title for what it takes, or for the command to wear it.
let aKey = '', aPick = '';
const titleTag = T => el('span', 'tf tf' + T.tier, T.name);   // a title in its frame (the same four as on stream)
const achNum = n => (n >= 1e9 ? +(n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? +(n / 1e6).toFixed(1) + 'M' : n >= 1e5 ? Math.round(n / 1e3) + 'k' : fmt(n));
function drawAch(login) {
  if (aKey !== login) { aKey = login; aPick = ''; }
  const c = chars[login], who = c.name, got = new Set(A.achTitles(c).map(t => t.key));
  const steps = A.ACH.reduce((p, X) => p + A.achStep(X, A.achValue(c, X)), 0);
  $('atitle').textContent = `${who}'s achievements`;
  $('aintro').textContent = `${steps} of ${A.ACH.length * 4} steps reached. Every hero ${who} plays counts, from December 2026 on. ${got.size} of ${Object.keys(A.TITLES).length} titles earned.`;
  const tl = $('atls'); tl.textContent = '';
  for (const T of Object.values(A.TITLES)) {
    const has = got.has(T.key), on = has && c.title === T.key;
    const b = el('button', 'atl' + (has ? ' got' : ' off') + (on ? ' on' : '') + (aPick === T.key ? ' sel' : '')); b.type = 'button'; b.appendChild(titleTag(T));
    b.setAttribute('aria-pressed', aPick === T.key ? 'true' : 'false');
    b.setAttribute('aria-label', `${T.name}: ${on ? 'worn' : has ? 'earned' : 'not earned yet'}`);
    b.addEventListener('click', () => { aPick = aPick === T.key ? '' : T.key; drawAch(login); const again = [...$('atls').children].find(x => x.textContent.endsWith(T.name)); if (again) again.focus(); });
    tl.appendChild(b);
  }
  const T = aPick && A.TITLES[aPick]; let cmd = '', text = '';
  if (T) {
    const need = `${T.A.name} ${A.ROMAN[T.step]}: ${achNum(T.A.steps[T.step - 1])} ${T.A.text}`, frame = `a ${A.TITLE_FRAMES[T.tier].name} frame`;
    if (!got.has(T.key)) text = `${T.name}, in ${frame}, comes with ${need}.`;
    else if (c.title === T.key) { cmd = '!title off'; text = `${who} wears ${T.name} over the name on stream (from ${need}). This command takes it off.`; }
    else { cmd = '!title ' + T.key; text = `${who} earned ${T.name} with ${need}. Send this in stream chat as ${who} to wear it over the name on stream, in ${frame}.`; }
  }
  $('apick').classList.toggle('hidden', !T); $('ahint').textContent = text; $('arow').classList.toggle('hidden', !cmd);
  if (cmd && $('acmd').value !== cmd) { $('acmd').value = cmd; $('acopy').textContent = 'Copy'; $('asend').textContent = 'Send'; }
  const box = $('achs'); box.textContent = '';
  for (const X of A.ACH) {
    const v = A.achValue(c, X), s = A.achStep(X, v), next = X.steps[s], prev = s ? X.steps[s - 1] : 0;
    const row = el('div', 'ach' + (s >= 4 ? ' max' : '')), head = el('div', 'ahead'), pips = el('span', 'pips');
    head.appendChild(el('b', '', X.name));
    for (let i = 1; i <= 4; i++) { const p = el('i', i <= s ? 'on' : '', A.ROMAN[i]); p.title = `${achNum(X.steps[i - 1])} ${X.text}` + (X.titles[i] ? ` · title: ${X.titles[i]}` : ''); pips.appendChild(p); }
    head.appendChild(pips); row.appendChild(head);
    const bar = el('div', 'abar'), fill = el('i'); fill.style.width = (next ? Math.max(0, Math.min(1, (v - prev) / (next - prev))) * 100 : 100) + '%'; bar.appendChild(fill); row.appendChild(bar);
    row.appendChild(el('small', '', next ? `${achNum(v)} / ${achNum(next)} ${X.text}` : `${achNum(v)} ${X.text} · all four steps`));
    row.setAttribute('aria-label', `${X.name}: step ${s} of 4, ${achNum(v)} ${X.text}` + (next ? `, next step at ${achNum(next)}` : ''));
    box.appendChild(row);
  }
}
// The skill menu: all seven skills of the class, to read and to put in the slot that was tapped.
function openSkillMenu(slot) {
  const { login, h, count } = skOpen, d = h.d, all = A.skillList(d), K = A.CLASSES[d.cls], dlg = $('skmenu');
  $('skmtitle').textContent = `Skill slot ${slot + 1}`;
  $('skmhelp').textContent = 'Tap a skill to put it in this slot. The hero uses it on its own whenever it is ready.';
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
  if (!all.length) box.appendChild(el('div', 'emptymsg', 'No heroes yet. Design one above, or type !join <race> <male/female> <class> in chat.'));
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
  a.appendChild(el('p', 'dim', total ? `${count(total, 'hero', 'heroes')} by ${count(logins.length, 'viewer', 'viewers')}, counting every hero a viewer keeps.` : 'No heroes yet.'));
  if (total) classBars(a, made);

  const b = $('stnow'); b.textContent = '';
  const who = session && session.who && typeof session.who === 'object' ? Object.keys(session.who).filter(k => chars[k]) : [];
  const live = who.length > 0 && Date.now() - (session.last || 0) < SESSION_GAP;
  b.appendChild(el('h2', '', live || !who.length ? 'This session' : 'Last session'));
  if (!who.length) b.appendChild(el('p', 'dim', 'Nobody has played yet. The classes viewers play on stream show up here.'));
  else {
    const now = {}, at = new Date(session.started || session.last);
    for (const k of who) now[chars[k].cls] = (now[chars[k].cls] || 0) + 1;
    b.appendChild(el('p', 'dim', live
      ? `${count(who.length, 'hero', 'heroes')} on stream since ${at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}, by the class each viewer plays.`
      : `${count(who.length, 'hero', 'heroes')} played on ${at.toLocaleDateString([], { day: 'numeric', month: 'long' })}. A new session starts when viewers play again.`));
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
  $('qwhen').textContent = left <= 0 ? 'New quests come when the game runs next.' : `Each one you finish gives a random reward: ${what}. New quests in ${m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`}.`;
  let done = 0;
  quests.list.forEach((q, i) => {
    const n = Math.max(0, Math.min(q.n, Math.floor(+p[i]) || 0)), full = d && n >= q.n, row = el('div', 'quest' + (full ? ' done' : '')), top = el('div'); if (full) done++;
    top.appendChild(el('span', '', q.text)); if (d) top.appendChild(el('b', '', full ? '✔ Done' : `${n} / ${q.n}`)); row.appendChild(top);
    if (d) { const bar = el('span', 'qb'), f = el('i'); f.style.width = 100 * n / q.n + '%'; bar.appendChild(f); row.appendChild(bar); }
    box.appendChild(row);
  });
  const name = me ? 'You are' : d ? d.name + ' is' : '', note = left <= 0 ? '' : !d ? 'Find your name at the top to see how far you are.' : done === quests.list.length ? `${name} done for today.` : 'Progress shows here a few minutes late. In chat, !quests shows it at once.';
  $('qnote').textContent = note; $('qnote').classList.toggle('hidden', !note);
}
setInterval(drawQuests, 30000);
// ───────────────────────── the shop ─────────────────────────
// The same few items for every viewer. The game fills the shop, sells each item once and says who bought it; the page
// shows it and sends !buy <code>. Like everything here it is judged by the viewer's hero in play, because that is the
// hero a bought item goes to: the logged-in viewer's, else the one whose name was searched for last.
const buying = new Map();   // items whose !buy went out from this page (id → when)
const isBuying = it => Date.now() - (buying.get(it.id) || 0) < SELL_WAIT;
let shOpen = null;   // the item in the open shop window
function setShop(s) { shop = s && s.at > 0 && s.minutes > 0 && Array.isArray(s.items) ? Object.assign({}, s, { items: s.items.filter(x => x && typeof x === 'object' && x.id && (x.sold || (A.RARITY[x.rarity] && Array.isArray(x.classes) && x.name)) ) }) : null; }
const shopLeft = () => shop.at + shop.minutes * 60000 - Date.now();   // ms until the next items
const shopShut = () => shopLeft() < -300000;   // the game fills it on time while it runs; well past that, it is not running
const shopper = () => (me ? findHero(me) : remembered());
const worn = (d, it) => A.slotsFor(it).map(s => d.gear[s]).filter(Boolean);
// Why this viewer cannot buy the item, or ''.
function shopNo(it, k) {
  const d = chars[k]; if (!d) return '';
  const price = A.buyPrice(it), gold = A.goldOf(d);
  if (!it.classes.includes(d.cls)) {
    const h = heroesOf(k).find(x => !x.on && it.classes.includes(x.d.cls));
    return `A ${A.CLASSES[d.cls].name} can't use this.` + (h ? ` Hero ${h.n + 1}, the ${A.CLASSES[h.d.cls].name}, can: select that hero first.` : '');
  }
  const own = A.ownedCopy(d, it); if (own && A.itemLevel(own) >= A.itemLevel(it)) return 'This hero already has this item.';
  if (gold < price) return `It costs ${price} gold and ${me ? 'you have' : d.name + ' has'} ${gold}.`;
  if (shop.bag && (d.bag || []).filter(x => x && x.slot === it.slot).length >= shop.bag) return 'The bag is full for this slot. Sell a spare item first.';
  return '';
}
function shopTime() {
  const p = $('shopwhen'), m = Math.ceil(shopLeft() / 60000), left = shop.items.filter(x => !x.sold).length;
  const text = shopShut() ? 'Closed while the game is not running. New items come with the next stream.'
    : `${left ? 'The same for everyone, and the first to buy an item gets it.' : 'Sold out.'} ${m > 1 ? `New items in ${m} min.` : m === 1 ? 'New items in a minute.' : 'New items any moment now.'}`;
  if (p.textContent !== text) p.textContent = text;
}
function drawShop() {
  $('shop').classList.toggle('hidden', !shop); if (!shop) return;
  shopTime();
  const grid = $('shopgrid'), had = grid.contains(document.activeElement) ? document.activeElement.dataset.id : '', k = shopper(), d = chars[k];
  grid.classList.toggle('hidden', shopShut()); grid.textContent = '';
  for (const it of shop.items) {
    const cell = el('div', 'shopitem' + (it.sold ? ' gone' : ''));
    if (it.sold) {
      const b = el('div', 'slot empty'); b.appendChild(el('div', 'ic', '🪙')); b.appendChild(el('div', 'lb', 'Sold')); b.title = 'Bought by ' + it.sold;
      cell.appendChild(b); cell.appendChild(el('small', '', it.sold)).title = 'Bought by ' + it.sold;
    } else {
      const no = shopNo(it, k), b = itemTile(it, (no ? 'no' : '') + (isBuying(it) ? ' selling' : '')), price = A.buyPrice(it);
      b.dataset.id = it.id; b.setAttribute('aria-haspopup', 'dialog');
      b.appendChild(el('div', 'lb', it.slot === 'shoulders' ? 'Shoulder' : A.SLOT_NAMES[it.slot] || 'Ring'));
      b.setAttribute('aria-label', `${it.name}, ${A.RARITY[it.rarity].name} ${A.typeLabel(it)}, item level ${A.itemLevel(it)}, ${price} gold${isBuying(it) ? ', being bought' : ''}`);
      b.addEventListener('click', () => openShopMenu(it));
      const cls = d && it.classes.includes(d.cls) ? d : { cls: it.classes[0], level: d ? d.level : 99 };
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showHover(b, it, cls); });
      b.addEventListener('pointerleave', hideHover);
      cell.appendChild(b); cell.appendChild(el('small', '', `${price} gold`));
    }
    grid.appendChild(cell);
  }
  if (had) { const b = [...grid.querySelectorAll('button')].find(x => x.dataset.id === had); if (b) b.focus(); }
  const g = $('shopgold'); g.textContent = ''; g.classList.toggle('hidden', !d || shopShut());
  if (d) { g.appendChild(document.createTextNode(me ? 'You have ' : d.name + ' has ')); g.appendChild(el('b', '', `${A.goldOf(d)} gold`)); g.appendChild(document.createTextNode('. Sell spare items from the gear slots for more.')); }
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
  if (gone) buying.delete(it.id);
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
  $('shmnote').textContent = no || (own && !d ? 'Make a hero first: the item goes to the hero you play.'
    : wait ? 'Sent. If you were first, it shows here in a few seconds.' : 'It goes to the hero you play. The first to buy it gets it.');
}
// the minutes tick down, and when the time is up the page asks for the new items
let shopAsk = 0;
setInterval(() => {
  if (!shop) return;
  const shut = $('shopgrid').classList.contains('hidden');
  if (shut !== shopShut()) drawShop(); else shopTime();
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
    b.addEventListener('click', () => { $('who').value = r.name; showHero(r.k, r.h.n); });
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
  box.appendChild(el('p', 'dim', (left > 0 ? `The Colossus sleeps: the next trial can be called in about ${wait}. ` : 'The Colossus is awake: the trial can be called with channel points now. ')
    + 'The longer the raid holds, the better the item one random hero wins.'));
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
    if (chars[wk]) { row.type = 'button'; row.title = `Show ${win}'s hero`; row.addEventListener('click', () => { $('who').value = chars[wk].name; showHero(wk); }); }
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
function drawLog() {
  const box = $('battlelog'); box.textContent = '';
  const list = (Array.isArray(blog) ? blog : []).filter(e => e && Array.isArray(e.p)).slice(-LOG_SHOW).reverse();
  box.classList.remove('hidden');
  box.appendChild(el('h2', '', 'Battle log'));
  box.appendChild(el('p', 'dim', 'What happens on stream, newest first: joins, loot, quests and fights. It catches up every couple of minutes.'));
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
const previewHero = () => ({ name: '', race: B.race, cls: B.cls, level: 1, gear: previewGear(), look: B.look });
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
    tip = 'Accent is the colour of face paint, tattoos, scarves, bows and headbands. Pets are loot now: they drop from bosses and have their own gear slot.';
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
    tip = 'Preview gear only shows what loot can look like: every item kind has several shapes, and which one you get is up to the boss.';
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
    ? `Paste it in chat as ${base.name}. Level and gear are kept, and each piece of gear you win changes that part of the hero. Race and class are set for good: for a different one, make a new hero.`
    : have >= maxHeroes
      ? `${chars[B.base].name} already has ${have} heroes, the most allowed, so this command will not work yet. Delete one first in chat with !delhero and its number.`
      : `This creates a new hero in starter rags and selects it. Race and class cannot be changed afterwards. Heroes you already have keep their level and gear, and you can keep up to ${maxHeroes}: pick the one you play on this page or with !hero and its number.`;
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
  for (const [k, keep] of [['mark', 0.5], ['acc', 0.5], ['pet', 0], ['build', 0.5], ['height', 0.5], ['feature', 0.5], ['head', 0.4], ['streak', 0.3], ['jaw', 0.6], ['nose', 0.7], ['brows', 0.7]]) if (Math.random() > keep) B.look[k] = 0;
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
function playMsg(text, bad) { if (duo && $('duelmenu').open && bad) duelSay(text, bad); const p = $('playmsg'); p.textContent = text; p.className = 'playmsg' + (bad ? ' bad' : ''); }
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
    if (res.ok) { sent.push({ text, at: Date.now() }); playMsg((auth && auth.mock ? 'Preview, not sent: ' : 'Sent ') + text); if (done) done(); }
    else playMsg(res.msg, true);
  } catch (e) { playMsg('Twitch could not be reached. Nothing was sent.', true); }
  sending = false;
}
// After a command that changes a hero, the page asks GitHub for the newest data instead of waiting for its cache.
let freshT = [];
function refreshSoon() { for (const t of freshT) clearTimeout(t); freshT = [9000, 70000].map(ms => setTimeout(() => load(true), ms)); }
function sendBox(inputId, buttonId) { say($(inputId).value, () => { $(buttonId).textContent = 'Sent ✓'; refreshSoon(); }); }

// The play bar at the bottom of the page. Heroes fight on their own, so it only has what a viewer still decides:
// joining, rolling for loot, leaving, the spotlight, duels, the brawl, the raid, and !jump / !left / !right for jump rooms,
// the two doors and Dravaxis's heads. A key press does the same as its button.
const ACTS = {
  roll: ['!roll', '!roll1', '!roll2', '!roll3', '!roll4', '!roll5'],   // the game takes any number
  me: ['!me', '!stats', '!gear'], brawl: ['!brawl', '!teamfight'], leave: ['!leave'], join: ['!join', '!play'],
  raid: ['!raid', '!raid me', '!raid in'],   // any word after !raid still signs up
  candle: ['!candle', '!candle now', '!candle go', '!candle up'], sing: ['!sing', '!sing now', '!sing loud', '!sing along'], rift: ['!rift', '!rift in', '!rift go', '!rift now'],   // the Cathedral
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
const raidNeed = () => Math.max(0, Number(CFG.raidIlvl) || 0);   // the raid's item level: CFG.raidIlvl, as in the game's config.js
// minutes until the next brawl can start, as far as the page knows (0 = ready)
const brawlRest = () => (brawl && brawl.at > 0 && brawl.minutes > 0 ? Math.max(0, Math.ceil((brawl.at + brawl.minutes * 60000 - Date.now()) / 60000)) : 0);
// The raid buttons: only for a viewer whose hero is in the raid now. A save older than RAID_OLD is from an overlay that
// was closed in the middle of a raid, so it shows nothing. While the viewer is in one, the page asks for new data more often.
const RAID_OLD = 30 * 60000;
const myRaid = () => (raidNow && me && raidNow.roster.includes(me) && Date.now() - (+raidNow.at || 0) < RAID_OLD ? raidNow : null);
const RAID_BOSS = { vorgrim: 'Vorgrim', ruukar: 'Ruukar', dravaxis: 'Dravaxis', candelaine: 'Mother Candelaine', dirgemont: 'Maestro Dirgemont', vaelsorrow: "Vael'Sorrow" };
const RAID_BTN = [   // the Cathedral's commands: the boss each one is for, and what the button says it does
  ['candle', 'candelaine', 'Candle', 'Sends !candle: against Mother Candelaine your hero kneels 5 seconds at the nearest dark candle to light it. About one hero per dark candle is enough. Key: C'],
  ['sing', 'dirgemont', 'Sing', 'Sends !sing: during Maestro Dirgemont\'s Requiem your hero joins the choir (fallen heroes too). Not too few, not too many. Key: S'],
  ['rift', 'vaelsorrow', 'Rift', 'Sends !rift: when Vael\'Sorrow\'s Rift opens, the first heroes in fight the Echo of Sorrow. A third of the raid has to go in. Key: V'],
];
function raidStrip(R, btn) {
  const box = el('div', 'praid'), boss = R.boss === 'trash' ? 'a trash room' : RAID_BOSS[R.boss] || R.boss;
  const t = box.appendChild(el('div', 'praidt', `⚔ In the raid · ${boss} · room ${R.room} of ${R.rooms}`)); t.title = `Your hero is in ${R.name}.`;
  if (R.id === 'cathedral') {
    const row = el('div', 'pextra two');
    for (const [id, bossId, text, title] of RAID_BTN) row.appendChild(btn(R.boss === bossId ? 'send' : '', text, title, ACTS[id]));
    box.appendChild(row);
  }
  return box;
}
setInterval(() => { if (myRaid() && !document.hidden) load(true); }, 45000);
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
  const r2Need = Math.max(0, Number(CFG.raid2Ilvl) || 0);
  add('raid', btn(ready ? '' : 'short', 'Raid', `Sends !raid: sign up for a raid while its sign-up is open. Wyrmhollow Keep takes ${CFG.raidHeroes} heroes of item level ${rNeed} or more, `
    + `the Cathedral of Vaelmont 10 to ${CFG.raid2Max} of ${r2Need} or more; yours is ${il}` + (ready ? '.' : ', so it cannot join yet.') + ' (For a mod it opens the sign-up.)', ACTS.raid));
  add('jump', btn('', 'Jump', 'Sends !jump: leap when a jump room in a dungeon calls for it, or when the ground breaks in the raid', ACTS.jump));
  add('left', btn('', '◀ Left', 'Sends !left: at the two doors it votes for the left door, against Dravaxis it fights the left head, anywhere else your hero steps left', ACTS.left));
  add('right', btn('', 'Right ▶', 'Sends !right: at the two doors it votes for the right door, against Dravaxis it fights the right head, anywhere else your hero steps right', ACTS.right));
  if (R) {   // the commands of the room the raid is in stand out
    box.appendChild(raidStrip(R, btn));
    const now = { ruukar: ['jump'], dravaxis: ['left', 'right'] }[R.boss] || [];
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
// ───────────────────────── animated portraits ─────────────────────────
function paintHero(cv, d, ts, M) {
  const ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  if (!d) return;
  if (M) {   // in the saddle: the mount sets the size
    const z = M.z || 1, tall = Math.max(A.mountRaise(M, d) + A.heroHeight(d), M.wing ? (M.legH + 2 * M.bh + 48) * z : 0) + (M.fly || 0) + 26, wide = (2 * M.bx + ({ drake: 100, raptor: 76 }[M.kind] || 56)) * z;   // tail to snout, wings up
    const s = Math.min(2.6, (cv.height - 40) / tall, (cv.width - 12) / wide);
    ctx.translate(cv.width / 2, cv.height - 30);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 4, (M.bx * z + 14) * s, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.scale(s, s);
    A.drawMounted(ctx, d, M, { t: ts / 1000, noPet: true });
    return;
  }
  // tall heroes in big hats are drawn a little smaller so nothing is cut off
  const pet = !!(d.gear && d.gear.pet), big = !!(d.gear && d.gear.special) && !['warrior', 'paladin', 'rogue'].includes(d.cls);   // room beside it for its pet, or for what its special item is
  const s = Math.min(big ? 2.3 : pet ? 2.55 : 3, (cv.height - 44) / (A.heroHeight(d) + (big && d.cls === 'priest' ? 44 : 32)));
  ctx.translate(cv.width / 2 - 8 + (big ? (d.cls === 'priest' ? 10 : 22) * s : pet ? 9 * s : 0), cv.height - 34);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 4, 26 * A.RACES[d.race].w * s, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(s, s);
  A.drawHero(ctx, d, { t: ts / 1000 });
}
function paintAll(ts) {
  if (hov) { const c = hovArt.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 176, 224); A.drawItem(c, hov.it, hov.cls, 176, 224, ts / 1000, tipAura(hovFx, hovTip, hov.it, ts)); }
  if (itOpen && itOpen.item && $('itmenu').open) {
    const c = $('itmart').getContext('2d'), h = heroesOf(itOpen.login).find(x => x.n === itOpen.n);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 176, 224);
    if (h) A.drawItem(c, itOpen.item, h.d.cls, 176, 224, ts / 1000, tipAura($('itmfx'), $('itmtip'), itOpen.item, ts));
  }
  if (shOpen && $('shmenu').open) {
    const c = $('shmart').getContext('2d'), k = shopper(), d = chars[k];
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 176, 224);
    A.drawItem(c, shOpen, d && shOpen.classes.includes(d.cls) ? d.cls : shOpen.classes[0], 176, 224, ts / 1000, tipAura($('shmfx'), $('shmtip'), shOpen, ts));
  }
  if (dum && $('dumenu').open) dumTick(ts);
  if (duo && $('duelmenu').open) duoTick(ts);
  if (screen === 'hero') paintHero($('portrait'), shown, ts, shownRide);
  else if (screen === 'builder') paintHero($('bportrait'), previewHero(), ts);
}
// A Unique's or an elemental Mythic's aura goes on its tooltip box (cv, over the text), not behind the picture: a faint glow
// under the text, the frame and sparks brighter. True when the item has one, so the picture is drawn without it.
function tipAura(cv, tip, it, ts) {
  const on = A.hasAura(it); cv.classList.toggle('hidden', !on); if (!on) return false;
  const k = devicePixelRatio || 1, w = tip.offsetWidth, h = tip.offsetHeight, pw = Math.round(w * k), ph = Math.round(h * k);
  if (!w || !h) return true;
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  const f = cv.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, pw, ph); f.setTransform(k, 0, 0, k, 0, 0);
  f.globalAlpha = 0.3; A.itemAura(f, it, w, h, ts / 1000, true); f.globalAlpha = 0.8; A.itemAura(f, it, w, h, ts / 1000, false); f.globalAlpha = 1;
  return true;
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
$('mcopy').addEventListener('click', () => copyCommand('mcmd', 'mcopy'));
$('acopy').addEventListener('click', () => copyCommand('acmd', 'acopy'));
$('skmclose').addEventListener('click', () => $('skmenu').close());
$('itmclose').addEventListener('click', () => $('itmenu').close());
$('itmenu').addEventListener('click', e => { if (e.target === $('itmenu')) $('itmenu').close(); });   // a tap outside the sheet
$('itmcopy').addEventListener('click', () => copyCommand('itmcmd', 'itmcopy'));
$('itmsend').addEventListener('click', () => { const v = $('itmcmd').value; if (v) say([v, v.replace('!wear', '!equip')], () => {
  $('itmenu').close(); refreshSoon();
  playMsg(auth && auth.mock ? 'Preview, not sent.' : 'Sent. The hero wears it here in a few seconds.');
}); });
$('itmscopy').addEventListener('click', () => copyCommand('itmscmd', 'itmscopy'));
$('itmsgo').addEventListener('click', () => {   // Epic and better ask once more; the menu stays open, so several can be sold in a row
  const it = itOpen && itOpen.item; if (!it || !it.id) return;
  if ((A.RARITY[it.rarity] || {}).tier >= 3 && sellSure !== it.id) { sellSure = it.id; return drawItemMenu(); }
  say(['!sell ' + it.id, '!vendor ' + it.id], () => { selling.set(it.id, Date.now()); sellSure = ''; refreshSoon(); if (itOpen) drawItemMenu(); })
    .then(() => { if (!isSelling(it)) $('itmsnote').textContent = $('playmsg').textContent; });   // why it was not sent: the play bar is behind the menu
});
$('shmclose').addEventListener('click', () => $('shmenu').close());
$('shmenu').addEventListener('click', e => { if (e.target === $('shmenu')) $('shmenu').close(); });
$('shmcopy').addEventListener('click', () => copyCommand('shmcmd', 'shmcopy'));
$('shmgo').addEventListener('click', () => {
  const it = shOpen; if (!it) return;
  say(['!buy ' + it.id, '!purchase ' + it.id], () => { buying.set(it.id, Date.now()); refreshSoon(); drawShop(); drawShopMenu(); })
    .then(() => { if (!isBuying(it)) $('shmnote').textContent = $('playmsg').textContent; });
});
$('skmenu').addEventListener('click', e => { if (e.target === $('skmenu')) $('skmenu').close(); });   // a tap outside the sheet
for (const id of ['bcmd', 'pcmd', 'skcmd', 'itmcmd', 'itmscmd', 'shmcmd']) $(id).addEventListener('focus', e => e.target.select());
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
$('msend').addEventListener('click', () => sendBox('mcmd', 'msend'));
$('asend').addEventListener('click', () => sendBox('acmd', 'asend'));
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
setInterval(() => load(!document.hidden), 120000);   // every two minutes; the newest only while the page is in view (about 30 asks an hour)
signIn().then(() => { drawPlay(); if (auth && loaded && screen !== 'builder') { current = ''; render(); } });
setInterval(() => { if (auth && !auth.mock) checkToken(auth.token); }, 3600000);
})();
