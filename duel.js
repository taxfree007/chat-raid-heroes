// Chat Raid — duels, fought off screen. The overlay (game.js) runs fight() when a viewer duels another hero from the hero
// page (or types !duel <name>); it keeps the winner and the fight's log, and the hero page plays that log back.
// The rules are the duel rules the overlay used on stream: automatic attacks, the two skills a hero uses (every skill is
// a hit, heals and defensive ones also patch their owner up), crits, Haste, Attack and Cast Speed, pets, special items,
// a Druid's forms, armour; class damage evened out, and hits growing after 30 seconds so a duel always ends.
// Hits land at once (no flying shots). Uniques and raid-set procs do not work in duels, as on stream.
(() => {
'use strict';
const A = window.ChatRaidArt;
const { CLASSES } = A;

const ATK_INT = 1.8, DUEL_DMG = 0.9, HOLD_MAX = 3, CAT_SKILLS = ['shred', 'bite'], CAT_SWINGS = 5, CASTER_SECS = 3.6;
const PVP_ARMOR = 0.6, PVP_MEND = 0.5, PVP_SPEC = 0.55, PVP_SMEND = 0.25, RUSH_AT = 30, MAX_SECS = 120, STEP = 1 / 30;
const PRACTICE = { level: 30, cast: [[1.2, 3], [0.2, 0.5]] };

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (p, q, k) => p + (q - p) * k;
const mastery = d => clamp(((d.level || 1) - 1) / (PRACTICE.level - 1), 0, 1);
const setFor = (o, name, v, secs) => { if (!(o[name + 'T'] > 0) || v >= o[name + 'K']) o[name + 'K'] = v; o[name + 'T'] = Math.max(o[name + 'T'] || 0, secs); };
const during = (o, name) => (o[name + 'T'] > 0 ? o[name + 'K'] : 0);
const specUp = (a, type) => (a.spec && a.spec.type === type ? a.spec.v / 100 : 0);
const petUp = (a, kind) => (a.pet && a.pet.kind === kind ? a.pet.v / 100 : 0);
const shadowOf = a => a.d.cls === 'priest' && a.skl.some(S => S && S.id === 'shadowform');
const healOf = a => (shadowOf(a) ? 0 : CLASSES[a.d.cls].heal || 0);
const meleeNow = a => (a.d.cls === 'druid' ? a.form === 'cat' : CLASSES[a.d.cls].range === 'melee');
const formSpeed = a => (a.form === 'cat' ? 1 + specUp(a, 'raptor') : 1) * (1 + (a.swift || 0));
const howled = a => (1 + Math.max(a.howl > 0 ? a.howlK : 0, during(a, 'shout'))) * (1 + during(a, 'fury') * 0.7) * (1 + during(a, 'valor') * 0.7 + (a.form === 'cat' ? specUp(a, 'boarform') : 0));
// The overlay's evening out of class damage, and on top of it a little more or less for each class, measured on fights
// between heroes of the same level and gear (so that every class wins about half its duels).
const TUNE = { warrior: 1.02, paladin: 1.02, hunter: 1.024, rogue: 1.04, priest: 0.945, shaman: 1.044, mage: 0.977, warlock: 0.927, druid: 1.03 };
const even = a => { const K = CLASSES[a.d.cls]; return Math.sqrt(135000 / (K.dmg * K.hp)) * (TUNE[a.d.cls] || 1); };

// ── the log ──
// F.ev: [t in tenths of a second, side (0 or 1: whose event), kind, amount, crit (0/1), text, hp of side 0, hp of side 1]
// kinds: h a hit on the other side, m a heal on this side, b blocked or absorbed, s words (a shout, Windfury), r reborn, w won
function log(F, a, kind, amt, crit, text) {
  F.ev.push([Math.round(F.t * 10), a.side, kind, Math.round(amt || 0), crit ? 1 : 0, text || '', Math.max(0, Math.round(F.f[0].hp)), Math.max(0, Math.round(F.f[1].hp))]);
}

// ── a fighter ──
function fighter(d, side) {
  const st = A.statsOf(d), skl = A.activeSkills(d).slice(0, 2);
  return { d, st, side, hp: st.hp, maxHp: st.hp, dead: false, atkT: rand(0.5, 1.2), skl, cd: [3, 6], readyT: [0, 0], auto: null,
    haste: st.haste, swift: st.speed, armor: st.armor || 0,
    pet: st.pet, petT: st.pet && st.pet.every ? rand(1.5, 0.6 * st.pet.every) : 0, reborn: false,
    spec: st.spec, specT: st.spec ? (st.spec.every ? rand(1, 0.45 * st.spec.every) : st.spec.v * 0.5) : 0, orbs: 3, orbT: 0, runIn: 0.8, burn: null,
    absorb: 0, absorbT: 0, form: '', formHold: 0, swings: 0, howl: 0, howlK: 0 };
}
const foe = (F, a) => F.f[1 - a.side];

function heal(F, a, amt, text) {
  amt = Math.min(a.maxHp - a.hp, Math.max(0, amt)); if (amt <= 0 || a.dead) return false;
  a.hp += amt; log(F, a, 'm', amt, 0, text); return true;
}
function shield(F, a, amt, secs) {
  if (a.absorb >= amt) return false;
  a.absorb = amt; a.absorbT = secs; log(F, a, 's', amt, 0, 'Shield'); return true;
}

// ── the Druid's forms ──
function shift(a, form, hold = 0) { if (a.d.cls !== 'druid') return; form = form === 'cat' ? 'cat' : ''; if (a.form !== form) { a.form = form; a.swings = 0; } a.formHold = Math.max(a.formHold || 0, hold); }
function druidSwing(a) {
  if (!a.form && a.formHold > 0) return;
  if (a.form === 'cat' && ++a.swings >= CAT_SWINGS + (specUp(a, 'raptor') ? 2 : 0)) { shift(a, '', CASTER_SECS); return; }
  shift(a, 'cat');
}
const catWaits = (a, S) => a.d.cls === 'druid' && CAT_SKILLS.includes(S.id) && !a.form && a.formHold > 0;
const skillForm = (a, S) => shift(a, CAT_SKILLS.includes(S.id) ? 'cat' : '', CAT_SKILLS.includes(S.id) ? 0 : CASTER_SECS * 0.7);

// ── what gets through (pvpTake) and what lands (duelLand) ──
function specGuard(o, by) { return (1 - (specUp(o, 'voidwalker') + (o.form === 'cat' ? specUp(o, 'bear') + (specUp(o, 'boarform') ? 0.1 : 0) : 0)) * PVP_SPEC) * (1 - during(o, 'skin')) * (1 - during(o, 'stone')) * (1 - (by ? during(by, 'cow') : 0)); }
function take(F, o, dmg, by) {
  dmg *= (1 - petUp(o, 'guard')) * (1 - o.armor * PVP_ARMOR) * specGuard(o, by);
  if (o.orbs > 0 && o.spec && o.spec.type === 'aegis' && dmg >= o.maxHp * 0.025) { o.orbs--; if (!(o.orbT > 0)) o.orbT = o.spec.v; dmg *= 0.5; log(F, o, 'b', 0, 0, 'Blocked!'); }
  if (o.absorb > 0) { const soak = Math.min(o.absorb, dmg); o.absorb -= soak; dmg -= soak; if (dmg <= 0) log(F, o, 'b', 0, 0, 'Absorbed'); }
  return dmg;
}
function land(F, a, o, dmg, crit, text) {
  if (F.over || o.dead || (dmg = take(F, o, dmg, a)) <= 0) return;
  dmg += specLanded(F, a, o, dmg, crit);
  o.hp -= dmg; log(F, a, 'h', dmg, crit, text);
  if (o.hp <= 0) {
    if (o.pet && o.pet.kind === 'rebirth' && !o.reborn) { o.reborn = true; o.hp = o.maxHp * o.pet.pvp / 100; log(F, o, 'r', o.hp, 0, '🔥 Reborn!'); return; }
    o.hp = 0; o.dead = true; F.over = true; F.w = a.side; log(F, a, 'w', 0, 0, '');
  }
}
function duelHit(F, a, o, mult, text, again) {
  const K = CLASSES[a.d.cls], st = a.st;
  if (!text && healOf(a) && a.hp < a.maxHp * 0.75 && Math.random() < healOf(a) * 0.4) {   // healers patch themselves up now and then
    shift(a, '', CASTER_SECS); heal(F, a, st.dmg * 0.8 * mult); return;
  }
  const rush = 1 + Math.max(0, F.t - RUSH_AT) / 10;
  let dmg = st.dmg * rand(0.8, 1.2) * mult * DUEL_DMG * even(a) * rush * howled(a);
  const crit = !text && Math.random() < st.crit; if (crit) dmg *= st.critMult;
  if (K.hybrid && !text) druidSwing(a);
  if (!text && !again && Math.random() < during(a, 'wind')) { log(F, a, 's', 0, 0, 'Windfury!'); duelHit(F, a, o, mult, '', true); if (o.dead) return; }
  land(F, a, o, dmg, crit, text);
  if (during(a, 'voidE') > 0 && !o.dead) land(F, a, o, dmg * during(a, 'voidE'), crit, '🌀');   // a Void Elemental's rift
  if (meleeNow(a) && !o.dead) specForm(F, a);
}
function duelSkill(F, a, i) {   // every skill is a hit; healing and defensive ones also patch their owner up
  const S = a.skl[i]; if (!S || a.cd[i] > 0) return;
  a.cd[i] = S.cd * 0.7; skillForm(a, S);
  const mend = S.kind === 'heal' ? 0.22 : S.kind === 'dmg' ? 0 : 0.1;
  if (mend) heal(F, a, a.maxHp * mend, S.name);
  duelHit(F, a, foe(F, a), (S.kind === 'dmg' ? clamp(S.cd * 0.22, 1.4, 3.6) : S.kind === 'heal' ? 1.2 : 1.6) * (a.st.spell || 1), S.name);   // Spell Power: skills only
}
function autoCast(F, a, dt) {   // a moment after a skill is ready the hero uses it; a practised hero is quicker
  const w = a.readyT;
  for (let i = 0; i < a.skl.length; i++) w[i] = a.cd[i] > 0 ? 0 : w[i] + dt;
  for (let i = 0; i < a.skl.length; i++) {
    if (a.cd[i] > 0 || !a.skl[i] || (catWaits(a, a.skl[i]) && w[i] < HOLD_MAX)) continue;
    if (a.auto == null) { const m = mastery(a.d), C = PRACTICE.cast; a.auto = rand(lerp(C[0][0], C[1][0], m), lerp(C[0][1], C[1][1], m)); }
    if ((a.auto -= dt) <= 0) { a.auto = null; duelSkill(F, a, i); }
    return;
  }
}

// ── pets ──
function petHit(F, a, suck) {
  const o = foe(F, a), st = a.st, crit = Math.random() < st.crit; if (o.dead) return false;
  const dmg = st.dmg * a.pet.v / 100 * rand(0.9, 1.1) * (crit ? st.critMult : 1) * even(a) * DUEL_DMG;
  land(F, a, o, dmg, crit, A.PET_DATA[a.pet.type].icon);
  if (suck) heal(F, a, dmg * suck);
  return true;
}
const PET_ACT = {
  regen: (F, a) => heal(F, a, a.maxHp * a.pet.v / 100, A.PET_DATA[a.pet.type].icon),
  shield: (F, a) => shield(F, a, a.maxHp * a.pet.v / 100, 12),
  bite: (F, a) => petHit(F, a, 0.5),
  breath: (F, a) => petHit(F, a, 0),
  // the Unique pets
  moonbeam: (F, a) => petHit(F, a, 0) && (PET_ACT.mend(F, a), true),
  whalesong(F, a) { if (!petHit(F, a, 0)) return false; if (!(a.howl > 0) || a.howlK <= 0.12) a.howlK = 0.12; a.howl = Math.max(a.howl || 0, 4); return true; },
  tea: (F, a) => petHit(F, a, 0) && (heal(F, a, a.st.dmg * 0.15 * PVP_MEND, A.PET_DATA[a.pet.type].icon), true),
  meteor: (F, a) => petHit(F, a, 0),
  mend: (F, a) => heal(F, a, a.st.dmg * a.pet.v / 100 * PVP_MEND, A.PET_DATA[a.pet.type].icon),
  howl(F, a) { const k = a.pet.v / 100; if (!(a.howl > 0) || k >= a.howlK) a.howlK = k; a.howl = 8; log(F, a, 's', 0, 0, '🐺 Awoooo!'); return true; },
};

// ── special items ──
function specHit(F, a, mult, o = {}) {
  const S = a.spec, st = a.st, crit = Math.random() < clamp(st.crit + (o.plus || 0), 0, 1), f = foe(F, a); if (f.dead) return false;
  const dmg = st.dmg * mult * rand(0.9, 1.1) * (crit ? st.critMult : 1) * even(a) * DUEL_DMG * PVP_SPEC;
  land(F, a, f, dmg, crit, S.icon);
  if (o.then) o.then(dmg);
  return true;
}
const specMend = (F, a, amt) => heal(F, a, amt * PVP_SMEND, a.spec.icon);
const specShield = (F, a, amt, secs) => shield(F, a, amt * PVP_SPEC, secs);
const hurt = a => a.hp < a.maxHp * 0.92;
const word = (F, a, w) => { log(F, a, 's', 0, 0, a.spec.icon + ' ' + w + '!'); };
const SPEC_ACT = {
  battle(F, a, v) { setFor(a, 'shout', v, 8); word(F, a, 'Battle Shout'); },
  command(F, a, v) { specShield(F, a, a.maxHp * v, 8); word(F, a, 'Commanding Shout'); },
  dread(F, a, v) { setFor(foe(F, a), 'cow', v, 8); word(F, a, 'Demoralizing Shout'); },
  fury(F, a, v) { setFor(a, 'fury', v, 7); word(F, a, 'Berserker Shout'); },
  wardorb: (F, a, v) => hurt(a) && specShield(F, a, a.maxHp * v, 8),
  wrathorb: (F, a, v) => specHit(F, a, v),
  lightorb: (F, a, v) => hurt(a) && specMend(F, a, a.st.dmg * v),
  stream: (F, a, v) => hurt(a) && specMend(F, a, a.st.dmg * v),
  magma: (F, a, v) => specHit(F, a, v),
  stoneskin(F, a, v) { setFor(a, 'skin', v, 1.6); },
  windfury(F, a, v) { setFor(a, 'wind', v, 1.6); },
  imp: (F, a, v) => specHit(F, a, v),
  voidwalker: (F, a) => specHit(F, a, 0.3),
  felhound: (F, a, v) => specHit(F, a, v, { then() { const s = Math.min(0.5, v * 1.3); for (let i = 0; i < a.cd.length; i++) if (a.cd[i] > s) a.cd[i] -= s; } }),
  doomguard: (F, a, v) => specHit(F, a, v),
  saber: (F, a, v) => specHit(F, a, v, { plus: 0.15 }),
  boar: (F, a, v) => specHit(F, a, v, { then() { setFor(foe(F, a), 'cow', 0.1, 4); } }),
  scorpion(F, a, v) { if (foe(F, a).dead) return false; a.burn = { t: 6, tick: 1, mult: v }; },
  eagle: (F, a, v) => specHit(F, a, v),
  deadly: (F, a, v) => specHit(F, a, v),
  mercy: (F, a, v) => hurt(a) && specMend(F, a, a.st.dmg * v),
  guardian: (F, a, v) => hurt(a) && specShield(F, a, a.st.dmg * v, 8),
  vengeance: (F, a, v) => specHit(F, a, v),
  fallen: (F, a, v) => specHit(F, a, v, { then(dmg) { if (hurt(a)) specMend(F, a, dmg * 2); } }),
  fireel: (F, a, v) => specHit(F, a, v, { then() { a.burn = { t: 3, tick: 1, mult: v / 9 }; } }),
  frostel: (F, a, v) => specHit(F, a, v, { then() { specShield(F, a, a.st.dmg * v, 8); } }),
  stormel: (F, a, v) => specHit(F, a, v),
  arcaneel(F, a) {
    const i = a.cd[0] >= a.cd[1] ? 0 : 1; if (a.cd[i] < 1.5) return false;
    a.cd[i] = 0; log(F, a, 's', 0, 0, '🔮 Ready!');
  },
  rally(F, a, v) { specMend(F, a, a.maxHp * v); word(F, a, 'Rallying Cry'); },
  sunder(F, a, v) { setFor(foe(F, a), 'cow', v, 6); word(F, a, 'Sundering Shout'); },
  valororb(F, a, v) { setFor(a, 'valor', v, 6); word(F, a, 'Valor'); },
  purgeorb: (F, a, v) => hurt(a) && specMend(F, a, a.st.dmg * v),
  tide(F, a, v) { setFor(a, 'tide', v, 1.6); },
  bats(F, a, v) { const n = Math.min(3, Math.ceil(((a.batN || 0) + 1) / 2)); if (!specHit(F, a, v * n)) return false; a.batN = (a.batN || 0) + 1; },
  eye(F, a, v) { const o = foe(F, a); return specHit(F, a, v * (1 + clamp(1 - o.hp / o.maxHp, 0, 1))); },
  panther(F, a, v) { const o = foe(F, a); return specHit(F, a, v, { plus: o.hp > o.maxHp * 0.7 ? 1 : 0 }); },
  spider: (F, a, v) => specHit(F, a, v, { then() { setFor(foe(F, a), 'cow', 0.25, 3); } }),
  hope: (F, a, v) => hurt(a) && specMend(F, a, a.st.dmg * v),
  grace: (F, a, v) => a.hp < a.maxHp * 0.3 && specShield(F, a, a.maxHp * v, 6),
  earthel(F, a, v) { if (!hurt(a)) return false; setFor(a, 'stone', v * PVP_SPEC, 4); word(F, a, 'Stone Wall'); },
  voidel(F, a, v) { setFor(a, 'voidE', v, 3); word(F, a, 'Rift'); },
};
function specTick(F, a, dt) {
  const S = a.spec; if (!S || a.dead) return;
  if (a.burn) { const B = a.burn; B.t -= dt; B.tick -= dt; if (B.tick <= 0) { B.tick += 1; specHit(F, a, B.mult); } if (B.t <= 0) a.burn = null; }
  if (S.type === 'aegis') { if (a.orbs < 3 && (a.orbT -= dt) <= 0) { a.orbs++; a.orbT = S.v; } return; }
  if (!SPEC_ACT[S.type] || (a.specT -= dt) > 0) return;
  if (S.run && a.runIn > 0) { a.runIn -= dt; a.specT = 0; return; }   // a beast runs to the enemy first
  if (SPEC_ACT[S.type](F, a, S.v / 100) === false) { a.specT = 0.5; return; }
  a.specT = S.every || S.v;
}
function specLanded(F, a, o, dmg, crit) {   // a rogue's poison on every hit that lands
  const S = a.spec; if (!S || S.cls !== 'rogue') return 0;
  if (S.type === 'crippling') setFor(o, 'cow', S.v / 100, 4);
  else if (S.type === 'leeching') { const amt = Math.min(a.maxHp - a.hp, dmg * S.v / 100 * 2); if (amt > 0 && !a.dead) a.hp += amt; }
  else if (S.type === 'volatile' && crit) return dmg * S.v / 100;
  else if (S.type === 'quicksilver') { for (let i = 0; i < a.cd.length; i++) if (a.cd[i] > 0) a.cd[i] = Math.max(0.01, a.cd[i] - S.v / 100); }
  else if (S.type === 'corrosive') { const n = a.corrT > 0 ? a.corrN || 0 : 0; a.corrN = Math.min(5, n + 1); a.corrT = 5; return dmg * n * S.v / 100; }
  return 0;
}
function specForm(F, a) {   // what a Druid's animal adds to each attack in cat form
  const S = a.spec; if (!S || S.cls !== 'druid' || a.form !== 'cat') return;
  if (S.type === 'bear') specMend(F, a, a.maxHp * 0.02);
  else if (S.type === 'owlbear') specHit(F, a, S.v / 100);
  else if (S.type === 'stag') { if (hurt(a)) specMend(F, a, a.st.dmg * S.v / 100); }
  else if (S.type === 'wolfform' && Math.random() < S.v / 100) { specHit(F, a, 0.5); specHit(F, a, 0.5); }
}

// ── the fight ──
// fight(d0, d1): the two heroes' data. Returns { w: the winner's side, secs, hp: [max hp of each], ev: the log }.
function fight(d0, d1) {
  const F = { t: 0, f: [], ev: [], over: false, w: -1 };
  F.f = [fighter(d0, 0), fighter(d1, 1)];
  for (let n = 0; !F.over && F.t < MAX_SECS; n++) {
    const dt = STEP; F.t += dt;
    for (const a of F.f) {
      for (const k of ['howl', 'shoutT', 'furyT', 'windT', 'skinT', 'cowT', 'formHold', 'valorT', 'tideT', 'stoneT', 'voidET', 'corrT']) if (a[k] > 0) a[k] = Math.max(0, a[k] - dt);
      if (a.absorbT > 0 && (a.absorbT -= dt) <= 0) a.absorb = 0;
    }
    for (const a of F.f) {
      const o = foe(F, a); if (F.over) break;
      a.atkT -= dt * formSpeed(a);
      for (let i = 0; i < 2; i++) if (a.cd[i] > 0 && (a.cd[i] -= dt * (1 + (a.haste || 0) + during(a, 'tide'))) <= 0) a.cd[i] = 0;
      if (a.atkT <= 0) { a.atkT = ATK_INT * 0.8 * rand(0.85, 1.15); duelHit(F, a, o, a.st.attack || 1, ''); }   // Attack Power: automatic attacks only
      if (!F.over) autoCast(F, a, dt);
      if (!F.over) petTick(F, a, dt);
    }
  }
  if (!F.over) {   // two minutes and nobody down: the one with more health left wins
    const a = F.f[0].hp / F.f[0].maxHp >= F.f[1].hp / F.f[1].maxHp ? F.f[0] : F.f[1];
    F.w = a.side; F.over = true; log(F, a, 'w', 0, 0, '');
  }
  return { w: F.w, secs: Math.round(F.t * 10) / 10, hp: [Math.round(F.f[0].maxHp), Math.round(F.f[1].maxHp)], ev: F.ev };
}
function petTick(F, a, dt) {
  specTick(F, a, dt);
  const P = a.pet; if (!P || !P.every || a.dead || (a.petT -= dt) > 0) return;
  if (PET_ACT[P.kind] && PET_ACT[P.kind](F, a)) a.petT = P.every; else a.petT = 1;
}

window.ChatRaidDuel = { fight, MAX_SECS, TUNE };
})();
