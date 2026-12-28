// Chat Raid — the target dummy on the hero page. One hero hits a dummy that never fights back, by the same rules as a
// boss fight in the overlay (game.js): automatic attacks, the skills it uses (autoCast), crits, Haste, Attack and Cast
// Speed, Hit against the boss kind's miss chance, pets, special items, Unique items, the raid set bonuses and the Druid's
// forms. Only what changes the hero's own damage is here; heals and shields run but have nobody to save.
// KEEP IN STEP WITH game.js: act, strike, hitBoss, CAST, autoCast, petHit/PET_ACT, SPEC_ACT/specTick/specLanded/specForm,
// uniquePre/uniqueStrike, setProc, druidSwing and the numbers below. Damage numbers land at once here (no flying shots).
(() => {
'use strict';
const A = window.ChatRaidArt;
const { CLASSES, MISS, SET_PROC, UNIQUES } = A;

// ── the overlay's numbers (game.js) ──
const ATK_INT = 1.8, HOLD_MAX = 3, CAT_SKILLS = ['shred', 'bite'], CAT_SWINGS = 5, CASTER_SECS = 3.6;
const SHADOW_DMG = 1.5, STAGGER = 1.5, SATED = 25;
const PRACTICE = { level: 30, cast: [[1.2, 3], [0.2, 0.5]] };
const CYCLE = 60;   // the dummy's health runs down over this many seconds and fills again, so "under 30% health" comes as often as in a real fight

// The dummies: each misses like that kind of boss (MISS in heroart.js)
const LEVELS = [
  { id: 'easy', name: 'Easy boss', miss: MISS.easy },
  { id: 'medium', name: 'Medium boss', miss: MISS.medium },
  { id: 'hard', name: 'Hard boss', miss: MISS.hard },
  { id: 'mythic', name: 'Mythic boss', miss: MISS.mythic },
  { id: 'raid', name: 'Raid boss', miss: MISS.raid },
];

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (p, q, k) => p + (q - p) * k;
const mastery = d => clamp(((d.level || 1) - 1) / (PRACTICE.level - 1), 0, 1);

// ── a fight ──
// F: { a (the hero), b (the dummy), t, total, src: { name: { dmg, hits, crits } }, hits, crits, misses, fx: [] }
function start(d, levelId) {
  const L = LEVELS.find(x => x.id === levelId) || LEVELS[1], st = A.statsOf(d);
  const a = { d, st, hp: st.hp, maxHp: st.hp, atkT: rand(0.4, ATK_INT), skl: A.activeSkills(d), cd: [rand(2, 4), rand(5, 8), rand(8, 11)], readyT: [0, 0, 0], auto: null,
    haste: st.haste, swift: st.speed, aim: st.hitPct,
    ampT: 0, ampK: 1, critT: 0, critK: 0, rush: 0, nightT: 0, howl: 0, howlK: 0, shoutT: 0, shoutK: 0, furyT: 0, furyK: 0, windT: 0, windK: 0, skinT: 0, skinK: 0,
    pet: st.pet, petT: st.pet && st.pet.every ? rand(1.5, 0.6 * st.pet.every) : 0, petAct: 0,
    spec: st.spec, specT: st.spec ? (st.spec.every ? rand(1, 0.45 * st.spec.every) : st.spec.v * 0.5) : 0, specAct: 0, runIn: 0.8,
    form: '', formHold: 0, swings: 0, uqTree: null, lunge: 0, glow: 0, said: [] };
  const b = { hp: 1, maxHp: 1, t: 0, stagger: 0, markT: 0, markK: 0, lust: 0, sated: 0, cowT: 0, cowK: 0, dots: [], timers: [], hurt: 0 };
  return { a, b, level: L, t: 0, total: 0, src: {}, hits: 0, crits: 0, misses: 0, fx: [] };
}

// what the panel draws: floating numbers and words
function fx(F, text, col, size, kind) { F.fx.push({ text, col, size, kind, age: 0, x: Math.random(), y: Math.random() }); if (F.fx.length > 60) F.fx.shift(); }
function say(F, text, col) { fx(F, text, col || '#ffe9a8', 15, 'say'); }
function tally(F, name, dmg, crit) {
  const S = F.src[name] || (F.src[name] = { dmg: 0, hits: 0, crits: 0 });
  S.dmg += dmg; S.hits++; if (crit) S.crits++;
  F.total += dmg; F.hits++; if (crit) F.crits++;
}

// a buff or a weakness with an end (setFor/during in game.js)
const setFor = (o, name, v, secs) => { if (!(o[name + 'T'] > 0) || v >= o[name + 'K']) o[name + 'K'] = v; o[name + 'T'] = Math.max(o[name + 'T'] || 0, secs); };
const during = (o, name) => (o[name + 'T'] > 0 ? o[name + 'K'] : 0);
const howled = a => (1 + Math.max(a.howl > 0 ? a.howlK : 0, during(a, 'shout'))) * (1 + during(a, 'fury')) * (1 + during(a, 'valor') + (a.form === 'cat' ? specUp(a, 'boarform') : 0));
const ampOf = a => (a.ampT > 0 ? a.ampK : 1);
const critOf = (a, st, plus = 0) => clamp(st.crit + (a.critT > 0 ? a.critK : 0) + plus, 0, 1);
const rollHit = (a, st, mult, plus) => { const crit = Math.random() < critOf(a, st, plus); return [st.dmg * mult * (crit ? st.critMult : 1), crit]; };
const more = (st, k) => Math.round(k * (1 + st.haste));
const longer = (st, secs) => secs * (1 + st.haste);
const setMark = (b, k, secs) => { if (!(b.markT > 0) || k >= b.markK) b.markK = k; b.markT = Math.max(b.markT, secs); };
const specUp = (a, type) => (a.spec && a.spec.type === type ? a.spec.v / 100 : 0);
const shadowOf = a => a.d.cls === 'priest' && a.skl.some(S => S && S.id === 'shadowform');
const healOf = a => (shadowOf(a) ? 0 : CLASSES[a.d.cls].heal || 0);
const meleeNow = a => (a.d.cls === 'druid' ? a.form === 'cat' : CLASSES[a.d.cls].range === 'melee');
const formSpeed = a => (a.form === 'cat' ? 1 + specUp(a, 'raptor') : 1) * (1 + (a.swift || 0)) * (a.nightT > 0 ? 1 + SET_PROC.nightglass.speed : 1);
const hurtOnes = (F, n) => (F.a.hp < F.a.maxHp * 0.9 ? [F.a] : []).slice(0, n);   // mostHurt: the hero is the whole raid
const later = (F, t, fn) => F.b.timers.push({ t, fn });
const uniquesOf = a => ['weapon', 'back', 'ring1', 'ring2'].map(s => a.d.gear[s]).filter(it => it && it.rarity === 'unique' && UNIQUES[it.unique]).map(it => UNIQUES[it.unique]);
const rolled = U => Math.random() * 100 < U.chance;

function heal(F, amt) { const a = F.a; a.hp = Math.min(a.maxHp, a.hp + Math.max(0, amt)); }

// Every hit on the dummy goes through here (hitBoss): it can miss; howls, shouts, a stagger and marks make it bigger;
// a rogue's Volatile Poison adds to a crit. src: the line in the table it counts for.
function hitBoss(F, dmg, crit, src, small) {
  const a = F.a, b = F.b;
  if (Math.random() * 100 < Math.max(0, F.level.miss - a.aim)) { F.misses++; fx(F, 'Miss', '#aab2c0', 15, 'miss'); return; }
  dmg *= howled(a);
  if (b.stagger > 0) dmg *= STAGGER;
  if (b.markT > 0) dmg *= 1 + b.markK;
  const boom = specLanded(F, dmg, crit);
  tally(F, src, dmg, crit); b.hurt = 0.12;
  if (boom) { tally(F, a.spec.name, boom, false); fx(F, a.spec.icon + ' ' + fmt(boom), a.spec.col, 16, 'spec'); }
  fx(F, fmt(dmg) + (crit ? '!' : ''), crit ? '#ff9a2e' : small ? '#cfd6de' : src === 'Attacks' ? '#ffffff' : '#ffe14a', crit ? 24 : small ? 14 : 17, crit ? 'crit' : 'hit');
}
function strike(F, dmg, crit, src) {   // melee or ranged: here both land at once
  const a = F.a; dmg *= ampOf(a);
  hitBoss(F, dmg, crit, src);
  const k = during(a, 'voidE'); if (k > 0) later(F, 0.22, () => hitBoss(F, dmg * k, crit, a.spec.name, true));   // a Void Elemental's rift
  if (meleeNow(a)) specForm(F);
}
const hit = (F, st, mult, src, plus) => strike(F, ...rollHit(F.a, st, mult, plus), src);
function flurry(F, st, count, span, mult, src) { for (let i = 0; i < count; i++) later(F, i * span / count, () => { F.a.lunge = 1; hit(F, st, mult * rand(0.9, 1.1), src); }); }
function dot(F, st, secs, mult, src, healK = 0) { F.b.dots.push({ st, t: secs, tick: 1, mult, heal: healK, src }); }
function overTime(F, secs, fn) { for (let i = 1; i <= secs; i++) later(F, i, fn); }
function minion(F, st, secs, every, mult, src) {   // a totem, an imp or treants
  for (let t = every; t <= secs + 0.01; t += every) later(F, t, () => { const [dmg, crit] = rollHit(F.a, st, mult); hitBoss(F, dmg, crit, src); });
}

// ── the automatic attack (act) ──
function act(F) {
  const a = F.a, K = CLASSES[a.d.cls], st = a.st, b = F.b;
  a.lunge = 1;
  if (K.hybrid) { const tg = hurtOnes(F, 1)[0], low = !!tg && tg.hp < tg.maxHp * 0.6; if (druidSwing(F, low) || (tg && !a.form && Math.random() < 0.45)) { if (tg) return healCast(F, st); } }
  else if (healOf(a) && Math.random() < healOf(a)) { if (hurtOnes(F, 1).length) return healCast(F, st); }
  let dmg = st.dmg * rand(0.8, 1.2) * (shadowOf(a) ? SHADOW_DMG : 1);
  let crit = Math.random() < critOf(a, st); if (crit) dmg *= st.critMult;
  let src = 'Attacks';
  for (const U of uniquesOf(a)) {   // uniquePre: Unique weapons that change the attack itself
    if (U.proc === 'execute' && b.hp < b.maxHp * U.chance / 100) { dmg *= 2; src = U.name; }
    else if (U.proc === 'ambush' && rolled(U)) { if (!crit) dmg *= st.critMult; crit = true; dmg *= 1.5; src = U.name; say(F, U.word, A.RARITY.unique.color); }
  }
  strike(F, dmg, crit, src);
  for (const U of uniquesOf(a)) switch (U.proc) {   // uniqueStrike: what Unique items add after it
    case 'double': case 'twice': if (rolled(U)) { const [d2, c2] = rollHit(a, st, rand(0.8, 1.2)); strike(F, d2, c2, U.name); say(F, U.word, A.RARITY.unique.color); } break;
    case 'chain': { let n = 0, c = crit; while (c && n < 5 && rolled(U)) { const r = rollHit(a, st, rand(0.8, 1.2)); strike(F, r[0], r[1], U.name); c = r[1]; n++; } if (n) say(F, `${U.word} ×${n}!`, A.RARITY.unique.color); break; }
    case 'volley': if (rolled(U)) { for (let i = 0; i < 2; i++) { const [d2, c2] = rollHit(a, st, rand(0.8, 1.2)); strike(F, d2, c2, U.name); } say(F, U.word, A.RARITY.unique.color); } break;
    case 'lightning': if (rolled(U)) { for (let i = 0; i < 3; i++) later(F, 0.15 * (i + 1), () => hit(F, st, 0.5, U.name)); say(F, U.word, A.RARITY.unique.color); } break;
    case 'ignite': if (crit) { const old = b.dots.find(x => x.ignite); if (old) old.t = 4; else { dot(F, st, 4, 0.4, U.name); b.dots[b.dots.length - 1].ignite = true; say(F, U.word, A.RARITY.unique.color); } } break;
    case 'doom': if (rolled(U)) { setMark(b, 0.15, 5); say(F, U.word, A.RARITY.unique.color); } break;
    case 'grove': if (rolled(U)) grove(F, st, U); break;
    case 'bulwark': if (rolled(U)) { heal(F, a.maxHp * 0.08); say(F, U.word, A.RARITY.unique.color); } break;   // the Ironheart Signet
    case 'rend': if (rolled(U)) { const old = b.dots.find(x => x.rend); if (old) old.t = 4; else { dot(F, st, 4, 0.3, U.name); b.dots[b.dots.length - 1].rend = true; } say(F, U.word, A.RARITY.unique.color); } break;   // the Bloodfang Loop
    case 'spark': if (rolled(U)) starSpark(F, U); break;   // the Seal of the Waking Star
  }
  if (Math.random() < during(a, 'wind')) { const [d2, c2] = rollHit(a, st, rand(0.8, 1.2)); strike(F, d2, c2, a.spec ? a.spec.name : 'Windfury'); say(F, 'Windfury!', '#8fffe0'); }
  lsetStep(F, false);
}
function healCast(F, st) {   // an automatic heal (nobody to heal on the dummy, but Unique items still roll)
  heal(F, st.dmg * 1.2);
  for (const U of uniquesOf(F.a)) { if (U.proc === 'grove' && rolled(U)) grove(F, st, U); else if (U.proc === 'spark' && rolled(U)) starSpark(F, U); }
  lsetStep(F, false);
}
function starSpark(F, U) {   // the Seal of the Waking Star: every skill 1.5 seconds closer to ready
  const a = F.a; for (let i = 0; a.cd && i < a.cd.length; i++) if (a.cd[i] > 0) a.cd[i] = Math.max(0.01, a.cd[i] - 1.5);
  say(F, U.word, A.RARITY.unique.color);
}
function grove(F, st, U) {   // Rootsong: one treant at a time
  const a = F.a, b = F.b; if (a.uqTree != null && a.uqTree > b.t) return;
  a.uqTree = b.t + 8; minion(F, st, 8, 1, 0.6, U.name); say(F, U.word, A.RARITY.unique.color);
}

// ── the Druid's forms ──
function shift(a, form, hold = 0) { if (a.d.cls !== 'druid') return; form = form === 'cat' ? 'cat' : ''; if (a.form !== form) { a.form = form; a.swings = 0; a.glow = Math.max(a.glow, 0.5); } a.formHold = Math.max(a.formHold || 0, hold); }
function druidSwing(F, needHeal) {
  const a = F.a;
  if (needHeal) { shift(a, '', CASTER_SECS); return true; }
  if (!a.form && a.formHold > 0) return false;
  if (a.form === 'cat' && ++a.swings >= CAT_SWINGS + (specUp(a, 'raptor') ? 2 : 0)) { shift(a, '', CASTER_SECS); return false; }
  shift(a, 'cat'); return false;
}
const catWaits = (a, S) => a.d.cls === 'druid' && CAT_SKILLS.includes(S.id) && !a.form && a.formHold > 0;
const skillForm = (a, S) => shift(a, CAT_SKILLS.includes(S.id) ? 'cat' : '', CAT_SKILLS.includes(S.id) ? 0 : CASTER_SECS * 0.7);

// ── skills (CAST): the damage they do; heals and shields have nobody to work on ──
const CAST = {
  wall(F, st, S) { strike(F, st.hp * 0.12, false, S.name); },
  mortal(F, st, S) { hit(F, st, 3.2, S.name); },
  clap(F, st, S) { hit(F, st, 1.8, S.name); },
  rally() {},
  execute(F, st, S) { const b = F.b, low = b.hp < b.maxHp * 0.3; strike(F, st.dmg * 2.2 * (1 + st.crit * 2) * (low ? 2 : 1), low, S.name); },
  bladestorm(F, st, S) { flurry(F, st, more(st, 8), 2, 1.1, S.name); },
  avatar(F) { const a = F.a; a.ampT = 10; a.ampK = 2; a.glow = 10; },
  hands(F, st) { heal(F, st.hp * 0.45); },
  crusader(F, st, S) { hit(F, st, 2.8, S.name); heal(F, F.a.maxHp * 0.08); },
  consecrate(F, st, S) { dot(F, st, 8, 0.5, S.name); },
  aura() {},
  hammer(F, st, S) { F.b.stagger = Math.max(F.b.stagger, 4); hit(F, st, 1.5, S.name); },
  wrath(F) { const a = F.a; a.ampT = 10; a.ampK = 1.7; a.critT = 10; a.critK = 0.3; a.glow = 10; },
  kings(F, st) { heal(F, st.hp * 0.2); },
  rapid(F, st, S) { flurry(F, st, more(st, 6), 1, 0.65, S.name); },
  aimed(F, st, S) { hit(F, st, 2.6, S.name, 0.3); },
  sting(F, st, S) { dot(F, st, 10, 0.4, S.name); },
  mark(F, st) { setMark(F.b, 0.12, longer(st, 8)); },
  killshot(F, st, S) { hit(F, st, F.b.hp < F.b.maxHp * 0.3 ? 4.8 : 2.4, S.name); },
  volley(F, st, S) { flurry(F, st, more(st, 12), 2.4, 0.7, S.name); },
  wyrm(F, st, S) { F.b.stagger = Math.max(F.b.stagger, 3); hit(F, st, 9, S.name); },
  ambush(F, st, S) { hit(F, st, 4.5, S.name); },
  sinister(F, st, S) { hit(F, st, 2.2, S.name); },
  poison(F, st, S) { dot(F, st, 10, 0.45, S.name); },
  smoke() {},
  coldblood(F, st, S) { strike(F, st.dmg * 1.8 * st.critMult * (1 + st.crit), true, S.name); },
  dance(F, st) { F.a.rush = longer(st, 8); F.a.glow = 8; },
  deathmark(F, st, S) { setMark(F.b, 0.25, 6); hit(F, st, 5, S.name); },
  prayer(F, st) { if (hurtOnes(F, 5).length) heal(F, st.dmg * 2.6); },
  smite(F, st, S) { hit(F, st, 2.8, S.name); },
  pws() {},
  purify(F, st) { heal(F, st.dmg * 1.2); },
  spirit(F, st) { heal(F, st.dmg * 3); },
  hymn(F, st) { overTime(F, more(st, 5), () => heal(F, st.dmg)); },
  shadowform(F, st, S) { hit(F, st, 3.5, S.name); dot(F, st, 6, 0.4, S.name); },   // Mind Blast and its curse
  lust(F, st, S) {
    const b = F.b;
    if (b.sated > 0) { say(F, 'Still worn out: Stormstrike', '#cfd6de'); return hit(F, st, 2, S.name); }
    b.lust = longer(st, 7); b.sated = b.lust + SATED; say(F, 'Attacks faster!', '#ff7a3a');
  },
  bolt(F, st, S) { hit(F, st, 3, S.name); },
  chainheal(F, st) { if (hurtOnes(F, 3).length) heal(F, st.dmg * 3); },
  totem(F, st, S) { minion(F, st, 10, 1 / (1 + st.haste), 0.45, S.name); },
  chainbolt(F, st, S) { [2.2, 1.3, 0.8].forEach((m, i) => later(F, i * 0.25, () => hit(F, st, m, S.name, 0.2))); },
  stormcaller(F) { F.a.ampT = 8; F.a.ampK = 2; F.a.glow = 8; },
  link(F, st) { heal(F, st.hp * 0.15); },
  pyro(F, st, S) { hit(F, st, 4.5, S.name); },
  frost(F, st, S) { hit(F, st, 2.4, S.name); },
  missiles(F, st, S) { flurry(F, st, more(st, 5), 1.2, 0.75, S.name); },
  barrier() {},
  combust(F) { F.a.critT = 10; F.a.critK = 0.5; F.a.glow = 10; },
  meteor(F, st, S) { later(F, 2, () => { const [dmg, crit] = rollHit(F.a, st, 9); hitBoss(F, dmg, crit, S.name); }); },   // no amp: it is not a strike
  warp(F) { F.b.lust = Math.max(F.b.lust, 5); },
  doom(F, st, S) { dot(F, st, 8, 0.6, S.name, 0.02); },
  sbolt(F, st, S) { hit(F, st, 3, S.name); },
  drain(F, st, S) { hit(F, st, 2.6, S.name); heal(F, st.dmg * 2.6); },
  tap(F, st, S) { const a = F.a; a.hp = Math.max(1, a.hp - a.maxHp * 0.12); const crit = Math.random() < critOf(a, st); strike(F, st.hp * 0.6 * (crit ? st.critMult : 1), crit, S.name); },
  imp(F, st, S) { minion(F, st, 12, 0.8 / (1 + st.haste), 0.35, S.name); },
  chaos(F, st, S) { strike(F, st.dmg * 3 * st.critMult * (1 + st.crit), true, S.name); },
  cataclysm(F, st, S) { setMark(F.b, 0.15, 10); dot(F, st, 10, 1, S.name); },
  rebirth(F, st) { if (hurtOnes(F, 3).length) heal(F, st.dmg * 3); },
  shred(F, st, S) { hit(F, st, 2.6, S.name); },
  moonfire(F, st, S) { hit(F, st, 1.8, S.name); dot(F, st, 6, 0.25, S.name); },
  rejuv(F, st) { overTime(F, 6, () => heal(F, st.dmg * 0.8)); },
  bite(F, st, S) { hit(F, st, 2.2 * (1 + st.crit * 2), S.name, 0.3); },
  tranq(F, st) { overTime(F, 4, () => heal(F, st.dmg * 1.3)); },
  treants(F, st, S) { minion(F, st, 12, 1, 1, S.name); },
};
function useSkill(F, i) {
  const a = F.a, S = a.skl[i]; if (!S || a.cd[i] > 0 || !CAST[S.id]) return;
  a.cd[i] = S.cd; a.lunge = 1; a.glow = Math.max(a.glow, 1.2); a.used = { name: S.name, t: 1.4, col: CLASSES[a.d.cls].color };
  skillForm(a, S);
  CAST[S.id](F, a.st, S);
  setProc(F, i);
  lsetStep(F, true);
}
function lsetStep(F, skill) {   // a hero set's 4-piece bonus (lsetStoke and lsetComet in game.js)
  const a = F.a, L = a.st.lset; if (!L || L.n < 4) return;
  const LS = A.LSETS[L.id]; if ((L.id === 'cometcaller') !== skill || (L.id === 'packcaller' && a.wolfT > F.b.t)) return;
  a.lsN = (a.lsN || 0) + 1; if (a.lsN < LS.at) return;
  a.lsN = 0; say(F, LS.icon + ' ' + LS.proc + '!', LS.col);
  if (L.id === 'packcaller') { a.wolfT = F.b.t + LS.secs; minion(F, a.st, LS.secs, 1, LS.mult, LS.proc); }
  else if (skill) for (let i = 0; i < 3; i++) later(F, 0.25 + 0.22 * i, () => { const [dmg, crit] = rollHit(a, a.st, LS.mult); hitBoss(F, dmg, crit, LS.proc); });
  else later(F, 0.05, () => hit(F, a.st, LS.mult, LS.proc));
}
function setProc(F, i) {   // a raid set's 4-piece bonus
  const a = F.a, set = a.st.set; if (!set || set.n < 4) return;
  const word = A.RAID_SETS[set.id].proc;
  if (set.id === 'nightglass') { a.nightT = SET_PROC.nightglass.secs; say(F, word, '#c98bff'); }
  else if (set.id === 'starbound' && Math.random() * 100 < SET_PROC.starbound.chance) { a.cd[i] = 0.05; say(F, word + '!', '#8ff0ff'); }
  else if (set.id === 'oathsworn') say(F, word, A.SET_COLOR);
}
// Skills cast themselves a moment after they are ready (autoCast). A heal waits up to HOLD_MAX seconds for somebody
// to be hurt; a Druid's cat skill waits while it is in its own shape, for as long.
function autoCast(F, dt) {
  const a = F.a, skl = a.skl, w = a.readyT, hurt = a.hp < a.maxHp * 0.8;
  for (let i = 0; i < skl.length; i++) w[i] = a.cd[i] > 0 ? 0 : w[i] + dt;
  for (let i = 0; i < skl.length; i++) {
    const S = skl[i];
    if (a.cd[i] > 0 || !S || (S.kind === 'heal' && !hurt && w[i] < HOLD_MAX) || (catWaits(a, S) && w[i] < HOLD_MAX)) continue;
    if (a.auto == null) { const m = mastery(a.d), C = PRACTICE.cast; a.auto = rand(lerp(C[0][0], C[1][0], m), lerp(C[0][1], C[1][1], m)); }
    if ((a.auto -= dt) <= 0) { a.auto = null; useSkill(F, i); }
    return;
  }
}

// ── pets (petHit, PET_ACT) ──
function petHit(F) {
  const a = F.a, st = a.st, crit = Math.random() < st.crit;
  hitBoss(F, st.dmg * a.pet.v / 100 * rand(0.9, 1.1) * (crit ? st.critMult : 1), crit, 'Pet: ' + A.PET_DATA[a.pet.type].name, true);
  return true;
}
const PET_ACT = {
  regen: F => { if (F.a.hp >= F.a.maxHp) return false; heal(F, F.a.maxHp * F.a.pet.v / 100); return true; },
  shield: () => false,
  bite: F => { const r = petHit(F); heal(F, 0); return r; },
  breath: F => petHit(F),
  // the Unique pets
  moonbeam: F => { petHit(F); PET_ACT.mend(F); return true; },
  whalesong: F => { const a = F.a; petHit(F); if (!(a.howl > 0) || a.howlK <= 0.12) a.howlK = 0.12; a.howl = Math.max(a.howl || 0, 4); say(F, '🐋 Whale song!', a.pet.col); return true; },
  tea: F => { petHit(F); heal(F, F.a.st.dmg * 0.15); say(F, '🫖 Tea time!', F.a.pet.col); return true; },
  meteor: F => { petHit(F); say(F, '☄️ Meteor!', F.a.pet.col); return true; },
  mend: F => { if (!hurtOnes(F, 1).length) return false; heal(F, F.a.st.dmg * F.a.pet.v / 100); return true; },
  howl: F => { const a = F.a, k = a.pet.v / 100; if (!(a.howl > 0) || k >= a.howlK) a.howlK = k; a.howl = 8; say(F, '🐺 Awoooo!', a.pet.col); return true; },
};
function petTick(F, dt) {
  specTick(F, dt);
  const a = F.a, P = a.pet; if (!P || !P.every || (a.petT -= dt) > 0) return;
  if (PET_ACT[P.kind] && PET_ACT[P.kind](F)) { a.petT = P.every; a.petAct = 1; } else a.petT = 1;
}

// ── special items (specHit, SPEC_ACT, specTick, specLanded, specForm) ──
function specHit(F, mult, o = {}) {
  const a = F.a, st = a.st, crit = Math.random() < clamp(st.crit + (o.plus || 0), 0, 1);
  const dmg = st.dmg * mult * rand(0.9, 1.1) * (crit ? st.critMult : 1);
  hitBoss(F, dmg, crit, a.spec.name, true); a.specAct = 1;
  if (o.then) o.then(dmg);
  return true;
}
const specBurn = (F, secs, mult) => F.b.dots.push({ st: F.a.st, t: secs, tick: 1, mult, heal: 0, src: F.a.spec.name });
const SPEC_ACT = {
  battle(F, v) { setFor(F.a, 'shout', v, 8); say(F, '📯 Battle Shout!', F.a.spec.col); },
  command() {},
  dread(F, v) { setFor(F.b, 'cow', v, 8); },
  fury(F, v) { setFor(F.a, 'fury', v, 7); say(F, '📯 Berserker Shout!', F.a.spec.col); },
  wardorb: () => false,
  wrathorb: (F, v) => specHit(F, v),
  lightorb: F => { if (!hurtOnes(F, 1).length) return false; heal(F, F.a.st.dmg * F.a.spec.v / 100); },
  stream: F => { if (!hurtOnes(F, 3).length) return false; heal(F, F.a.st.dmg * F.a.spec.v / 100); },
  magma: (F, v) => specHit(F, v),
  stoneskin(F, v) { setFor(F.a, 'skin', v, 1.6); },
  windfury(F, v) { setFor(F.a, 'wind', v, 1.6); },
  imp: (F, v) => specHit(F, v),
  voidwalker: F => specHit(F, 0.3),
  felhound: (F, v) => specHit(F, v, { then() { const a = F.a, s = Math.min(0.5, v * 1.3); for (let i = 0; i < a.cd.length; i++) if (a.cd[i] > s) a.cd[i] -= s; } }),
  doomguard: (F, v) => specHit(F, v),
  saber: (F, v) => specHit(F, v, { plus: 0.15 }),
  boar: (F, v) => specHit(F, v, { then() { setFor(F.b, 'cow', 0.1, 4); } }),
  scorpion(F, v) { specBurn(F, 6, v); },
  eagle: (F, v) => specHit(F, v, { then() { const b = F.b; if (!(b.markT > 0 && b.markK > 0.04)) setMark(b, 0.04, 3); } }),
  deadly: (F, v) => specHit(F, v),
  mercy: F => { if (!hurtOnes(F, 1).length) return false; heal(F, F.a.st.dmg * F.a.spec.v / 100); },
  guardian: () => false,
  vengeance: (F, v) => specHit(F, v),
  fallen: (F, v) => specHit(F, v, { then(dmg) { if (hurtOnes(F, 1).length) heal(F, dmg); } }),
  fireel: (F, v) => specHit(F, v, { then: () => specBurn(F, 3, v / 9) }),
  frostel: (F, v) => specHit(F, v),
  stormel: (F, v) => specHit(F, v),
  arcaneel(F) {
    const a = F.a, i = a.cd[0] >= a.cd[1] ? 0 : 1; if (a.cd[i] < 1.5) return false;
    a.cd[i] = 0; a.specAct = 1; say(F, '🔮 Ready!', a.spec.col);
  },
  rally() {},
  sunder(F, v) { setMark(F.b, v, 6); say(F, '🔨 Sundering Shout!', F.a.spec.col); },
  valororb(F, v) { setFor(F.a, 'valor', v, 6); say(F, '⚔️ Valor!', F.a.spec.col); },
  purgeorb: F => { if (!hurtOnes(F, 1).length) return false; heal(F, F.a.st.dmg * F.a.spec.v / 100); },
  tide(F, v) { setFor(F.a, 'tide', v, 1.6); },
  bats(F, v) { const a = F.a, n = Math.min(3, Math.ceil(((a.batN || 0) + 1) / 2)); a.batN = (a.batN || 0) + 1; specHit(F, v * n); },
  eye: (F, v) => specHit(F, v * (1 + clamp(1 - F.b.hp / F.b.maxHp, 0, 1))),
  panther: (F, v) => specHit(F, v, { plus: F.b.hp > F.b.maxHp * 0.7 ? 1 : 0 }),
  spider: (F, v) => specHit(F, v),
  hope: F => { if (!hurtOnes(F, 1).length) return false; heal(F, F.a.st.dmg * F.a.spec.v / 100); },
  grace: () => false,
  earthel: () => false,
  voidel(F, v) { setFor(F.a, 'voidE', v, 3); say(F, '🌀 Rift!', F.a.spec.col); },
};
function specTick(F, dt) {
  const a = F.a, S = a.spec; if (!S) return;
  if (S.run && a.runIn > 0) { a.runIn -= dt; return; }   // a beast runs to the enemy first
  if (!SPEC_ACT[S.type] || (a.specT -= dt) > 0) return;
  if (SPEC_ACT[S.type](F, S.v / 100) === false) { a.specT = 0.5; return; }
  a.specT = S.every || S.v; if (S.every !== 1) a.specAct = 1;
}
function specLanded(F, dmg, crit) {   // a rogue's poison on every hit that lands: extra damage on a crit (Volatile)
  const a = F.a, S = a.spec; if (!S || S.cls !== 'rogue') return 0;
  if (S.type === 'crippling') setFor(F.b, 'cow', S.v / 100, 4);
  else if (S.type === 'leeching') heal(F, dmg * S.v / 100);
  else if (S.type === 'volatile' && crit) return dmg * S.v / 100;
  else if (S.type === 'quicksilver') { for (let i = 0; i < a.cd.length; i++) if (a.cd[i] > 0) a.cd[i] = Math.max(0.01, a.cd[i] - S.v / 100); }
  else if (S.type === 'corrosive') { const n = a.corrT > 0 ? a.corrN || 0 : 0; a.corrN = Math.min(5, n + 1); a.corrT = 5; return dmg * n * S.v / 100; }
  return 0;
}
function specForm(F) {   // what a Druid's animal adds to each claw
  const a = F.a, S = a.spec; if (!S || S.cls !== 'druid' || a.form !== 'cat') return;
  if (S.type === 'owlbear') specHit(F, S.v / 100);
  else if (S.type === 'wolfform' && Math.random() < S.v / 100) { specHit(F, 0.5); specHit(F, 0.5); }
}

// ── one step of the fight ──
function step(F, dt) {
  const a = F.a, b = F.b;
  F.t += dt; b.t += dt;
  b.hp = 1 - (F.t % CYCLE) / CYCLE; b.maxHp = 1;   // its health runs down and fills again
  for (let i = b.timers.length - 1; i >= 0; i--) { const T = b.timers[i]; T.t -= dt; if (T.t <= 0) { b.timers.splice(i, 1); T.fn(); } }
  b.lust = Math.max(0, b.lust - dt); b.sated = Math.max(0, b.sated - dt); b.markT = Math.max(0, b.markT - dt); b.cowT = Math.max(0, b.cowT - dt);
  b.stagger = Math.max(0, b.stagger - dt); b.hurt = Math.max(0, b.hurt - dt);
  for (const k of ['ampT', 'critT', 'rush', 'nightT', 'howl', 'shoutT', 'furyT', 'windT', 'skinT', 'formHold', 'valorT', 'tideT', 'voidET', 'corrT']) if (a[k] > 0) a[k] = Math.max(0, a[k] - dt);
  a.lunge = Math.max(0, a.lunge - dt * 5); a.glow = Math.max(0, a.glow - dt); a.petAct = Math.max(0, a.petAct - dt * 1.6); a.specAct = Math.max(0, a.specAct - dt * 1.6);
  if (a.used && (a.used.t -= dt) <= 0) a.used = null;
  for (let i = 0; i < a.cd.length; i++) if (a.cd[i] > 0 && (a.cd[i] -= dt * (1 + (a.haste || 0) + during(a, 'tide'))) <= 0) a.cd[i] = 0;
  petTick(F, dt);
  a.atkT -= dt * (b.lust > 0 ? 1.5 : 1) * (a.rush > 0 ? 3 : 1) * formSpeed(a);
  if (a.atkT <= 0) { a.atkT = ATK_INT * rand(0.85, 1.15); act(F); }
  autoCast(F, dt);
  for (let i = b.dots.length - 1; i >= 0; i--) {   // curses and fires tick once a second, and each tick can miss or crit
    const D = b.dots[i]; D.t -= dt; D.tick -= dt;
    if (D.tick <= 0) { D.tick += 1; const [dmg, crit] = rollHit(a, D.st, D.mult); hitBoss(F, dmg, crit, D.src, true); if (D.heal) heal(F, a.maxHp * D.heal); }
    if (D.t <= 0) b.dots.splice(i, 1);
  }
  for (const f of F.fx) f.age += dt;
  F.fx = F.fx.filter(f => f.age < 1.3);
}
// run(F, secs): many steps at once (tests, and catching up after the tab was hidden)
function run(F, secs, dt = 1 / 60) { for (let t = 0; t < secs; t += dt) step(F, dt); return F; }

function fmt(n) { n = Math.round(n); return n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : String(n); }

window.ChatRaidDummy = { LEVELS, CYCLE, start, step, run, fmt };
})();
