// Shared by the stream overlay and the hero page: races, classes, item rules, looks and the hero drawing.
(() => {
'use strict';
const TAU = Math.PI * 2;
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16), t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  const f = c => Math.round(c + (t - c) * p);
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
}
// blend two #rrggbb colours; returns #rrggbb so the result can be shaded again
function mix(a, b, p) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const f = s => Math.round((x >> s & 255) * (1 - p) + (y >> s & 255) * p);
  return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1);
}

// skins: five tones per race, the first is the default. hair/fhair/beard/eyes: default look for the race.
const RACES = {
  human:    { name: 'Human',    h: 1.00, w: 1.00, head: 14, hair: 1, fhair: 2,  hairColor: 2, skins: ['#e8b796', '#f3d2b8', '#c98d63', '#9a6238', '#6b4226'] },
  dwarf:    { name: 'Dwarf',    h: 0.74, w: 1.25, head: 14, hair: 1, fhair: 9,  hairColor: 3, beard: 3, skins: ['#e0a585', '#f0c8ac', '#c68a62', '#9a6238', '#70482c'] },
  elf:      { name: 'Elf',      h: 1.10, w: 0.88, head: 13, hair: 2, fhair: 6,  hairColor: 4, skins: ['#f1d3b5', '#d9c2ee', '#c9a07a', '#a9c7e8', '#8a6a4a'] },
  gnome:    { name: 'Gnome',    h: 0.58, w: 0.90, head: 15, hair: 5, fhair: 10, hairColor: 8, skins: ['#f0c0a8', '#f8dcc8', '#d39a78', '#a86f4a', '#f2b8c8'] },
  orc:      { name: 'Orc',      h: 1.05, w: 1.25, head: 15, hair: 4, fhair: 6,  hairColor: 0, skins: ['#6f9a3e', '#8fb354', '#4f7a34', '#7a6a4a', '#9a4a3a'] },
  troll:    { name: 'Troll',    h: 1.18, w: 0.95, head: 14, hair: 3, fhair: 9,  hairColor: 7, skins: ['#4f9fb5', '#6fc0a0', '#3f7f9f', '#7a8fd0', '#5f9f5a'] },
  undead:   { name: 'Undead',   h: 0.98, w: 0.90, head: 14, hair: 1, fhair: 8,  hairColor: 6, eyes: 5, skins: ['#b9c4b0', '#d0d4c8', '#9aa8a0', '#a8b0c8', '#c4b8a0'] },
  goblin:   { name: 'Goblin',   h: 0.62, w: 0.95, head: 15, hair: 0, fhair: 6,  hairColor: 0, skins: ['#8fbf3f', '#b0d060', '#6f9f3a', '#c8c060', '#5f8f6a'] },
  minotaur: { name: 'Tauren', h: 1.20, w: 1.40, head: 16, hair: 0, fhair: 9,  hairColor: 1, skins: ['#8a5a3a', '#b08a62', '#5a3a26', '#d8d0c0', '#3a3030'] },
};
// three more skin tones per race, added later (a saved look stores the position in the list)
const MORE_SKINS = { human: ['#f7e3d4', '#b0764f', '#4a2d1b'], dwarf: ['#f3d9c4', '#b07a55', '#4f3320'], elf: ['#f7e6d6', '#b9e0c8', '#5a4636'],
  gnome: ['#e8d0f0', '#c8e8f0', '#6a4a36'], orc: ['#3f6a2a', '#a8c070', '#5a7a8a'], troll: ['#2f6f7f', '#9ad0c0', '#8a6fb0'],
  undead: ['#8f9a90', '#c8d8d0', '#7a8f7a'], goblin: ['#4f7f2a', '#d0e080', '#8f9f3a'], minotaur: ['#6a4a3a', '#c8a880', '#8a8a92'] };
for (const k of Object.keys(MORE_SKINS)) RACES[k].skins.push(...MORE_SKINS[k]);
const RACE_KEYS = Object.keys(RACES);
// stat = the class's main stat (damage and healing). hp/dmg are level-1 values: hp / 10 is the starting Stamina,
// dmg the starting main stat. heal = chance that an action is a heal instead of an attack.
// range 'melee' classes fight next to the boss and take its swings; 'ranged' classes stand back.
// hybrid (the Druid): stands with the melee and claws in cat form, then takes its own shape again to heal and cast.
// Each main stat has one armour type, shared by its three classes, so no class has armour drops to itself:
// Strength plate, Agility leather, Intellect cloth.
const CLASSES = {
  warrior: { stat: 'str', name: 'Warrior', color: '#d0453a', armor: 'plate',   range: 'melee',  tank: true, hp: 1700, dmg: 100, heal: 0,    weapons: ['sword', 'axe', 'mace'], ability: 'Cleave', skill: 'Shield Wall', skillText: 'Takes 60% less damage and holds the boss on you for 6 seconds.' },
  paladin: { stat: 'str', name: 'Paladin', color: '#f5c542', armor: 'plate',   range: 'melee',  tank: true, hp: 1600, dmg: 90,  heal: 0.25, weapons: ['mace', 'sword'],        ability: 'Holy Strike', skill: 'Lay on Hands', skillText: 'Heals the most hurt hero for 60% and makes them immune for 4 seconds.' },
  hunter:  { stat: 'agi', name: 'Hunter',  color: '#4caf50', armor: 'leather', range: 'ranged', hp: 1050, dmg: 130, heal: 0,    weapons: ['bow', 'axe'],           ability: 'Aimed Shot', skill: 'Rapid Fire', skillText: 'Looses six arrows in one second.' },
  rogue:   { stat: 'agi', name: 'Rogue',   color: '#8d7fa8', armor: 'leather', range: 'melee',  hp: 1000, dmg: 150, heal: 0,    weapons: ['dagger', 'sword'],      ability: 'Backstab', skill: 'Ambush', skillText: 'One huge stab, then dodges every swing for 5 seconds.' },
  priest:  { stat: 'int', name: 'Priest',  color: '#f2f2f2', armor: 'cloth',   range: 'ranged', hp: 900,  dmg: 90,  heal: 0.6,  weapons: ['staff', 'mace'],        ability: 'Smite', skill: 'Prayer of Healing', skillText: 'Heals every hero for 25% and cures poison.' },
  shaman:  { stat: 'str', name: 'Shaman',  color: '#2bb3a3', armor: 'plate',   range: 'melee',  hp: 1300, dmg: 110, heal: 0.35, weapons: ['mace', 'axe'],          ability: 'Stormstrike', skill: 'Bloodlust', skillText: 'The whole raid attacks 50% faster for 7 seconds.' },
  mage:    { stat: 'int', name: 'Mage',    color: '#4aa3ff', armor: 'cloth',   range: 'ranged', hp: 850,  dmg: 150, heal: 0,    weapons: ['staff', 'dagger'],      ability: 'Fireball', skill: 'Pyroblast', skillText: 'One enormous fireball.' },
  warlock: { stat: 'int', name: 'Warlock', color: '#a05cd6', armor: 'cloth',   range: 'ranged', hp: 900,  dmg: 140, heal: 0,    weapons: ['staff', 'dagger'],      ability: 'Shadow Bolt', skill: 'Curse of Doom', skillText: 'Burns the boss for 8 seconds and feeds you health.' },
  druid:   { stat: 'agi', name: 'Druid',   color: '#a3c644', armor: 'leather', range: 'melee',  hybrid: true, hp: 1200, dmg: 115, heal: 0.35, weapons: ['staff', 'mace'], ability: 'Shred', skill: 'Rebirth', skillText: 'Brings a fallen hero back to life. Nobody down: heals the three most hurt.' },
};
const CLASS_KEYS = Object.keys(CLASSES);
// Where gear is worn. An item's own slot (item.slot) is one of ITEM_SLOTS; a ring fits either ring slot.
const SLOTS = ['weapon', 'head', 'shoulders', 'chest', 'back', 'gloves', 'belt', 'legs', 'ring1', 'ring2', 'trinket', 'pet', 'special'];
const ITEM_SLOTS = ['weapon', 'head', 'shoulders', 'chest', 'back', 'gloves', 'belt', 'legs', 'ring', 'trinket', 'pet', 'special'];
const SLOT_NAMES = { weapon: 'Weapon', head: 'Head', shoulders: 'Shoulders', chest: 'Chest', back: 'Back', gloves: 'Gloves', belt: 'Belt', legs: 'Legs', ring: 'Ring', ring1: 'Ring', ring2: 'Ring', trinket: 'Trinket', pet: 'Pet', special: 'Special' };
const ICONS = { sword: '⚔️', axe: '🪓', mace: '🔨', dagger: '🗡️', staff: '🪄', bow: '🏹', head: '🪖', shoulders: '🛡️', chest: '🥋', back: '🧥', gloves: '🧤', belt: '🪢', legs: '👖',
  ring: '💍', ring1: '💍', ring2: '💍', trinket: '🔮', pet: '🐾', special: '🌟', weapon: '⚔️' };
const slotsFor = it => (it.slot === 'ring' ? ['ring1', 'ring2'] : [it.slot]);
// Small pieces carry less than the big ones: an item's power is scaled by its slot.
const SLOT_WEIGHT = { weapon: 1, head: 1, chest: 1, legs: 1, trinket: 1, pet: 1, special: 1, shoulders: 0.75, back: 0.65, gloves: 0.65, belt: 0.6, ring: 0.5 };
// tier decides how a worn piece is drawn: 0 is the starter rags every hero begins in
// gold = what a hero gets for selling one (!sell).
const RARITY = {
  uncommon:  { name: 'Uncommon',  color: '#3fcf5a', power: [5, 9],   tier: 1, gold: 1 },
  rare:      { name: 'Rare',      color: '#3d9bff', power: [10, 16], tier: 2, gold: 3 },
  epic:      { name: 'Epic',      color: '#b55cff', power: [18, 26], tier: 3, gold: 7 },
  // req = the hero level needed to wear it. A hero below it can still win the item: it waits in the bag.
  // Level 10 is about 12 Medium boss kills (1,800 XP), level 15 about 23 (3,675 XP).
  legendary: { name: 'Legendary', color: '#ff9a2e', power: [32, 40], tier: 4, req: 10, gold: 12 },
  // Mythic items only drop from the Mythic boss. They are drawn like legendaries (tier 4) and always teach a skill.
  mythic:    { name: 'Mythic',    color: '#ff3b5c', power: [46, 54], tier: 4, beam: 5, req: 15, gold: 20 },
  // Unique items are one of a kind and made by hand (UNIQUES below): only a Mythic boss drops them, now and then.
  unique:    { name: 'Unique',    color: '#2ff5c4', power: [56, 62], tier: 4, beam: 5, req: 15, gold: 40 },
};
const RARITY_KEYS = Object.keys(RARITY);
// Unique items: one of a kind, a level above Mythic, with an effect no other item has (proc, read in act() in game.js).
// Only a Mythic boss drops them (UNIQUE_DROP in game.js). Each has a fixed name, look (style, tint), element and the
// extra stats it always carries besides Crit. Three helmets, one for each armour type (slot 'head', the default), and
// one weapon for each class (slot 'weapon', cls: only that class can use it).
const UNIQUES = {
  echo:  { name: 'Warcrown of the Second Blow', armor: 'plate', icon: '👑', style: 0, tint: 3, fx: 'thunder', extra: ['cdmg', 'armor'], proc: 'double', chance: 25, word: 'Double Strike!',
    text: v => `${v}% chance that an attack strikes twice.` },
  chain: { name: 'Mask of the Endless Hunt', armor: 'leather', icon: '🎭', style: 0, tint: 0, fx: 'blood', extra: ['cdmg', 'speed'], proc: 'chain', chance: 40, word: 'Chain Strike',
    text: v => `Every critical hit has a ${v}% chance to strike again at once, and that strike can do the same (up to 5 in a row).` },
  twin:  { name: 'Crown of the Twin Moons', armor: 'cloth', icon: '🌙', style: 1, tint: 4, fx: 'arcane', extra: ['haste', 'speed'], proc: 'twice', chance: 25, word: 'Double Cast!',
    text: v => `${v}% chance that a spell or a heal is cast twice.` },
  // the weapons: one for each class, and only that class can wield it
  gravecleaver: { name: 'Gravecleaver', slot: 'weapon', cls: 'warrior', type: 'axe', style: 1, tint: 0, fx: 'blood', extra: ['cdmg', 'armor'], proc: 'execute', chance: 30, word: 'Execute!',
    text: v => `Hits on a boss under ${v}% health do double damage.` },
  dawnoath: { name: "Lightbearer's Oath", slot: 'weapon', cls: 'paladin', type: 'mace', style: 1, tint: 3, fx: 'holy', extra: ['cdmg', 'armor'], proc: 'mend', chance: 50, word: 'Holy Echo',
    text: v => `Every attack also heals the most hurt hero for ${v}% of its damage.` },
  stormstring: { name: 'Stormstring', slot: 'weapon', cls: 'hunter', type: 'bow', style: 0, tint: 1, fx: 'thunder', extra: ['cdmg', 'speed'], proc: 'volley', chance: 20, word: 'Volley!',
    text: v => `${v}% chance that an attack looses three arrows at once.` },
  whisperfang: { name: 'Whisperfang', slot: 'weapon', cls: 'rogue', type: 'dagger', style: 1, tint: 7, fx: 'shadow', extra: ['cdmg', 'speed'], proc: 'ambush', chance: 25, word: 'From the Shadows!',
    text: v => `${v}% chance that an attack is a critical hit that does half as much again.` },
  thousandprayers: { name: 'Staff of a Thousand Prayers', slot: 'weapon', cls: 'priest', type: 'staff', style: 1, tint: 6, fx: 'holy', extra: ['haste', 'speed'], proc: 'renew', chance: 20, word: 'Renewal!',
    text: v => `${v}% chance that a heal also heals every hero for half as much.` },
  thundermaw: { name: 'Thundermaw', slot: 'weapon', cls: 'shaman', type: 'axe', style: 0, tint: 5, fx: 'thunder', extra: ['cdmg', 'armor'], proc: 'lightning', chance: 20, word: 'Chain Lightning!',
    text: v => `${v}% chance that an attack calls down lightning that strikes the boss three more times at half strength.` },
  cinderstar: { name: 'Cinderstar', slot: 'weapon', cls: 'mage', type: 'staff', style: 0, tint: 0, fx: 'fire', extra: ['cdmg', 'speed'], proc: 'ignite', chance: 100, word: 'Ignite!',
    text: () => 'Every critical hit sets the boss on fire: it burns for 4 seconds, 40% of your damage each second.' },
  doomwhisper: { name: 'Doomwhisper', slot: 'weapon', cls: 'warlock', type: 'dagger', style: 0, tint: 4, fx: 'shadow', extra: ['haste', 'speed'], proc: 'doom', chance: 20, word: 'Doom Mark!',
    text: v => `${v}% chance that an attack marks the boss: it takes 15% more damage from everyone for 5 seconds.` },
  rootsong: { name: 'Rootsong', slot: 'weapon', cls: 'druid', type: 'staff', style: 1, tint: 2, fx: 'venom', extra: ['haste', 'cdmg'], proc: 'grove', chance: 12, word: 'Treant!',
    text: v => `${v}% chance with every attack or heal to call a treant that fights and heals beside you for 8 seconds (one at a time).` },
};
// Raid sets: three sets of six armour pieces, one for each armour type. Only the last boss of a raid drops them (Dravaxis
// and Vael'Sorrow, setDrops in game.js). Each piece is a Mythic with Crit and Hit (SET_HIT: 15 for the whole set).
// Worn together they give bonuses: two (stats, in statsOf), four (an effect each time a skill is used, setProc in
// game.js) and six pieces (a third skill slot, skillSlots). style and tint keep every piece of a set alike.
// two: the 2-piece stats in %: hp (more health), armor (and armorCap, how far it raises ARMOR_CAP), crit, speed, haste.
const SET_SLOTS = ['head', 'shoulders', 'chest', 'gloves', 'belt', 'legs'];
const SET_HIT = { head: 3, chest: 3, legs: 3, shoulders: 2, gloves: 2, belt: 2 };
const SET_COLOR = '#ffd76a';
const RAID_SETS = {
  oathsworn: { name: 'Oathsworn Battleplate', word: 'Oathsworn', armor: 'plate', style: 2, tint: 6, fx: 'holy', proc: 'Oath Ward',
    pieces: { head: 'Greathelm', shoulders: 'Pauldrons', chest: 'Breastplate', gloves: 'Gauntlets', belt: 'Girdle', legs: 'Legplates' },
    two: { hp: 10, armor: 5, armorCap: 5 },
    bonus: ['+10% health and +5% Armour, and your Armour can reach 35%.', 'Every skill you use also shields you for 12% of your health for 6 seconds.', 'A third skill slot.'] },
  nightglass: { name: 'Nightglass Harness', word: 'Nightglass', armor: 'leather', style: 0, tint: 4, fx: 'shadow', proc: 'Nightglass Frenzy',
    pieces: { head: 'Hood', shoulders: 'Mantle', chest: 'Jerkin', gloves: 'Grips', belt: 'Sash', legs: 'Leggings' },
    two: { crit: 5, speed: 10 },
    bonus: ['+5% Crit and +10% Attack Speed.', 'After every skill you use, your automatic attacks come 40% faster for 4 seconds.', 'A third skill slot.'] },
  starbound: { name: 'Starbound Vestments', word: 'Starbound', armor: 'cloth', style: 1, tint: 1, fx: 'frost', proc: 'Starbound Echo',
    pieces: { head: 'Cowl', shoulders: 'Mantle', chest: 'Robe', gloves: 'Handwraps', belt: 'Cord', legs: 'Leggings' },
    two: { haste: 10, crit: 5 },
    bonus: ['+10% Haste and +5% Crit.', 'Every skill you use has a 25% chance to be ready again at once.', 'A third skill slot.'] },
};
const SET_AT = [2, 4, 6];   // how many pieces each bonus needs
const SET_PROC = { oathsworn: { shield: 0.12, secs: 6 }, nightglass: { speed: 0.4, secs: 4 }, starbound: { chance: 25 } };   // the 4-piece effects, used in game.js
const raidSetFor = cls => Object.keys(RAID_SETS).find(k => RAID_SETS[k].armor === CLASSES[cls].armor);
const setPieceName = (id, slot) => RAID_SETS[id].word + ' ' + RAID_SETS[id].pieces[slot];
const setCount = (d, id) => SET_SLOTS.reduce((n, s) => n + (d && d.gear && d.gear[s] && d.gear[s].set === id ? 1 : 0), 0);
function setOf(d) {   // the raid set the hero wears most of: { id, n }, or null
  let best = null;
  for (const id in RAID_SETS) { const n = setCount(d, id); if (n && (!best || n > best.n)) best = { id, n }; }
  return best;
}
const skillSlots = d => { const s = setOf(d); return s && s.n >= 6 ? 3 : 2; };   // the 6-piece bonus: a third skill
// Should item it take old's place when the game puts gear on by itself? Raid set pieces build up: one goes on over
// anything but a stronger piece of the same set, and a worn set piece is never swapped for an ordinary item (a
// viewer can still change it with !equip).
const beats = (old, it) => !old || (it.set ? old.set !== it.set || old.power < it.power : !old.set && old.power < it.power);
const cap = s => s[0].toUpperCase() + s.slice(1);
const typeLabel = it => it.slot === 'weapon' ? cap(it.type) : it.slot === 'trinket' ? 'Trinket' : it.slot === 'pet' ? 'Pet' : it.slot === 'special' ? (SPECIAL_DATA[it.type] ? SPECIAL_CLASS[SPECIAL_DATA[it.type].cls].word : 'Special') : it.slot === 'ring' ? 'Ring' : it.slot === 'back' ? 'Cloak' : `${cap(it.type)} ${cap(it.slot)}`;
const MAX_LEVEL = 60;
const xpNeed = lvl => 100 + 25 * (lvl - 1);
const gearPower = d => SLOTS.reduce((p, s) => p + (d.gear[s] ? d.gear[s].power : 0), 0);
// An item's level is its strength before the slot's share is taken: a ring carries half of what a chest piece does,
// but both can be level 50. Items made before levels were stored get theirs worked back from their power.
// A hero's item level is the levels of everything it wears added up.
const itemLevel = it => (it ? it.ilvl || Math.max(1, Math.round((it.power || 0) / (SLOT_WEIGHT[it.slot] || 1))) : 0);
const heroItemLevel = d => SLOTS.reduce((p, s) => p + itemLevel(d.gear && d.gear[s]), 0);
// A hero keeps every item it wins: what it wears is in d.gear, the rest in d.bag. Two items are the same item when
// their name, kind, rarity and element all match, and a hero holds only one of each.
const itemKey = it => [it.slot, it.type, it.rarity, it.name, it.fx || ''].join('|');
const allItems = d => SLOTS.map(s => d.gear && d.gear[s]).filter(Boolean).concat(Array.isArray(d.bag) ? d.bag.filter(Boolean) : []);
const ownedCopy = (d, it) => { const k = itemKey(it); return allItems(d).find(x => itemKey(x) === k) || null; };
// everything the hero has for a gear slot, best first; 'ring1' and 'ring2' share the rings
const itemsFor = (d, slot) => { const kind = slot.replace(/\d$/, ''); return allItems(d).filter(x => x.slot === kind).sort((p, q) => itemLevel(q) - itemLevel(p)); };
// Item stats. Every item has Stamina plus one main stat; a class only gains from its own main stat.
// 1 Stamina = 10 health, 1 point of the main stat = 1 damage (and healing).
// Some items also have extra stats, all in %: 'crit' (chance of a critical hit), 'cdmg' (Crit Damage: what a critical hit
// adds on top of CRIT_MULT), 'haste' (skills recharge faster), 'speed' (automatic attacks come faster: Attack Speed on
// Strength and Agility items, Cast Speed on Intellect items), 'hit' (less chance to miss a boss) and, on Strength items
// only, 'armor' (less damage taken).
const STATS = { sta: 'Stamina', str: 'Strength', agi: 'Agility', int: 'Intellect' };
const STAT_SHORT = { sta: 'Sta', str: 'Str', agi: 'Agi', int: 'Int' };
const BASE_CRIT = 10, CRIT_CAP = 60, CRIT_MULT = 2.5;   // every hero starts at 10% crit; gear can raise it to 60%
const CDMG_CAP = 100;   // a critical hit does CRIT_MULT times the damage, and Crit Damage adds to that: 100% makes it 3.5 times
const ARMOR_CAP = 30;   // Armour: each point is 1% less damage taken. Strength items carry it, so it belongs to the tanks and the Shaman
const SPEED_CAP = 60;   // Attack Speed and Cast Speed: each point makes the automatic attacks (and a healer's automatic heals) come 1% faster
const speedName = stat => (stat === 'int' ? 'Cast Speed' : 'Attack Speed');
const HASTE_CAP = 50;   // Haste: each point makes skills recharge 1% faster, and some skills grow with it
// Hit: every hit on a boss can miss. MISS = the chance in % for each kind of boss; each point of Hit takes 1% off it, so
// 15 Hit never misses anything and more does nothing (HIT_CAP).
const MISS = { easy: 4, medium: 6, hard: 8, mythic: 10, raid: 15 };
const HIT_CAP = 15;
// share = the part of an item's power spent on Stamina; one power buys 3 Stamina or 2.4 of a main stat
const rollStats = (power, stat, share, extra) => Object.assign({ sta: Math.round(power * share * 3), [stat]: Math.round(power * (1 - share) * 2.4) }, extra);
// Items won before stats existed only have a power: they count as an even split in the wearer's main stat.
const itemStats = (it, cls) => it.stats || rollStats(it.power || 0, CLASSES[cls].stat, it.slot === 'weapon' ? 0.25 : 0.5);
const mainStat = (it, cls) => Object.keys(itemStats(it, cls)).find(k => k !== 'sta' && STATS[k]);
function statLine(it, cls, short) {
  if (it.slot === 'pet' || it.slot === 'special') { const B = petBuff(it) || specialBuff(it); return B ? B.short : ''; }
  const g = itemStats(it, cls), out = Object.keys(STATS).filter(k => g[k]).map(k => `+${g[k]} ${(short ? STAT_SHORT : STATS)[k]}`);
  if (g.crit) out.push(`+${g.crit}% Crit`);
  if (g.cdmg) out.push(`+${g.cdmg}% Crit ${short ? 'Dmg' : 'Damage'}`);
  if (g.speed) out.push(`+${g.speed}% ${short ? (g.int ? 'Cast' : 'Atk') + ' Spd' : speedName(g.int ? 'int' : '')}`);
  if (g.haste) out.push(`+${g.haste}% Haste`);
  if (g.hit) out.push(`+${g.hit}% Hit`);
  if (g.armor) out.push(`+${g.armor}% Armour`);
  return out.join(short ? ' ' : ' · ');
}
const sellPrice = it => ((it && RARITY[it.rarity] && RARITY[it.rarity].gold) || 1) * (it && it.slot === 'pet' ? 2 : it && it.slot === 'special' ? 3 : 1);   // pets are rarer, so worth twice as much, and special items three times
const SHOP_MARKUP = 5;   // an item in the shop costs this many times what selling it gives
const buyPrice = it => sellPrice(it) * SHOP_MARKUP;
const goldOf = c => Math.max(0, Math.floor(+(c && c.gold)) || 0);   // a viewer's gold: one purse for all their heroes
const itemReq = it => (it && RARITY[it.rarity] && RARITY[it.rarity].req) || 0;
// An item described line by line, as the loot card and the hero page's item menu show it: { k: kind of line, text,
// color, right, rcolor }. level (optional) is the hero looking at it; a level requirement it does not meet is marked.
// d (optional): that hero, so a raid set piece shows how much of the set it wears and which bonuses are on.
function itemLines(it, cls, level, d) {
  const R = RARITY[it.rarity], g = itemStats(it, cls), out = [];
  out.push({ k: it.rarity === 'unique' ? 'name uq' : 'name', text: it.name, color: R ? R.color : '' });   // a Unique's name runs in every colour (CSS .uq)
  out.push({ k: 'ilvl', text: 'Item Level ' + itemLevel(it), right: R ? R.name : '', rcolor: R ? R.color : '' });
  out.push({ k: 'kind', text: SLOT_NAMES[it.slot] || cap(it.slot), right: it.slot === 'back' ? 'Cloak' : it.slot === 'ring' || it.slot === 'trinket' ? '' : it.slot === 'pet' ? (PET_DATA[it.type] || { name: '' }).name : it.slot === 'special' ? typeLabel(it) : cap(it.type) });
  const B = it.slot === 'pet' ? petBuff(it) : it.slot === 'special' ? specialBuff(it) : null;
  if (B) out.push({ k: 'equip', text: (it.slot === 'special' ? 'Special: ' : B.every || B.kind === 'rebirth' ? 'Active: ' : 'Passive: ') + B.text });
  for (const s of Object.keys(STATS)) if (g[s]) out.push({ k: 'stat', text: `+${g[s]} ${STATS[s]}` });
  if (g.crit) out.push({ k: 'equip', text: `Equip: Increases your chance to crit by ${g.crit}%.` });
  if (g.cdmg) out.push({ k: 'equip', text: `Equip: Increases your critical damage by ${g.cdmg}%.` });
  if (g.speed) out.push({ k: 'equip', text: g.int ? `Equip: You cast ${g.speed}% faster (Cast Speed).` : `Equip: You attack ${g.speed}% faster (Attack Speed).` });
  if (g.haste) out.push({ k: 'equip', text: `Equip: Skills recharge ${g.haste}% faster (Haste).` });
  if (g.hit) out.push({ k: 'equip', text: `Equip: ${g.hit}% less chance to miss a boss (Hit).` });
  if (g.armor) out.push({ k: 'equip', text: `Equip: You take ${g.armor}% less damage (Armour).` });
  const U = it.rarity === 'unique' && UNIQUES[it.unique]; if (U) out.push({ k: 'unique', text: 'Unique: ' + U.text(U.chance), color: R.color });
  const RS = it.set && RAID_SETS[it.set];
  if (RS) {   // the set: its name, the bonuses (green when on) and, for a hero, the six pieces two to a row (the worn ones lit)
    const n = d ? setCount(d, it.set) : 0, lit = s => (d && d.gear && d.gear[s] && d.gear[s].set === it.set ? '#ffe9a8' : '#7d7668');
    out.push({ k: 'set', text: RS.name, color: SET_COLOR, right: d ? `${n}/6` : 'Raid Set', rcolor: SET_COLOR });
    if (d) for (let i = 0; i < 6; i += 2) { const p = SET_SLOTS[i], q = SET_SLOTS[i + 1]; out.push({ k: 'setp', text: RS.pieces[p], color: lit(p), right: RS.pieces[q], rcolor: lit(q) }); }
    RS.bonus.forEach((b, i) => out.push({ k: 'equip', text: `(${SET_AT[i]}) Set: ${b}`, color: n >= SET_AT[i] ? '#1eff00' : '#8d8578' }));
  }
  if (it.skill) out.push({ k: 'equip', text: `Teaches whoever wins it a ${it.rarity === 'unique' ? 'Mythic ' : R ? R.name + ' ' : ''}skill.` });
  if (it.fx && FX[it.fx]) out.push({ k: 'fx', text: 'Element: ' + cap(it.fx), color: FX[it.fx] });
  const req = itemReq(it);
  if (req) out.push({ k: 'req' + (level && level < req ? ' no' : ''), text: 'Requires Level ' + req });
  return out;
}
function fillTip(box, lines) {   // writes those lines into an element
  box.textContent = '';
  for (const L of lines) {
    const row = document.createElement('div'), a = document.createElement('span');
    row.className = 'tl ' + L.k; a.textContent = L.text; if (L.color) a.style.color = L.color; row.appendChild(a);
    if (L.right) { const b = document.createElement('span'); b.textContent = L.right; if (L.rcolor) b.style.color = L.rcolor; row.appendChild(b); }
    box.appendChild(row);
  }
}
// noPet = what the hero would have without its pet and its special item: a boss is sized by that, so both are a real advantage.
function statsOf(d, noPet) {
  const K = CLASSES[d.cls], L = 1 + 0.06 * (d.level - 1);
  let sta = Math.round(K.hp / 10 * L), main = Math.round(K.dmg * L), crit = BASE_CRIT, haste = 0, cdmg = 0, armor = 0, speed = 0, hit = 0;
  for (const s of SLOTS) if (d.gear[s]) { const g = itemStats(d.gear[s], d.cls); sta += g.sta || 0; main += g[K.stat] || 0; crit += g.crit > 0 ? g.crit : 0; haste += g.haste > 0 ? g.haste : 0; cdmg += g.cdmg > 0 ? g.cdmg : 0; armor += g.armor > 0 ? g.armor : 0; speed += g.speed > 0 ? g.speed : 0; hit += g.hit > 0 ? g.hit : 0; }
  const pet = noPet ? null : petBuff(d.gear.pet), sb = noPet ? null : specialBuff(d.gear.special), spec = sb && sb.cls === d.cls ? sb : null, up = kind => (pet && pet.kind === kind ? pet.v : 0);
  const set = noPet ? null : setOf(d), T = (set && set.n >= 2 && RAID_SETS[set.id].two) || {};   // a raid set's 2-piece bonus: not in the boss's sizing either
  crit += T.crit || 0; haste += T.haste || 0; speed += T.speed || 0; armor += T.armor || 0;
  crit = Math.min(CRIT_CAP, crit + up('crit')); haste = Math.min(HASTE_CAP, haste + up('haste') + (spec ? spec.haste : 0)); cdmg = Math.min(CDMG_CAP, cdmg); armor = Math.min(ARMOR_CAP + (T.armorCap || 0), armor); speed = Math.min(SPEED_CAP, speed); hit = Math.min(HIT_CAP, hit);
  return { sta, main, stat: K.stat, pet, spec, set, hp: Math.round(sta * 10 * (1 + up('hp') / 100) * (1 + (T.hp || 0) / 100)), dmg: main, critPct: crit, crit: crit / 100, hastePct: haste, haste: haste / 100, speedPct: speed, speed: speed / 100, speedName: speedName(K.stat),
    critMult: CRIT_MULT + cdmg / 100, critDmgPct: Math.round(CRIT_MULT * 100) + cdmg, armorPct: armor, armor: armor / 100, hitPct: hit };   // critMult: what a critical hit multiplies damage by
}
const heroHeight = d => { const L = lookOf(d); return 46 * RACES[d.race].h * HEIGHTS[L.height][1] + RACES[d.race].head * 2 * HEAD_SIZES[L.head][1]; };
// ───────────────────────── pets ─────────────────────────
// A pet is an item in a slot of its own. Any class can roll for it and it has no stats, only one buff, which grows with
// its rarity. v = the buff's strength for [uncommon, rare, epic, legendary, mythic]; null = this pet is not found that
// common. every = seconds between its turns (active pets). names and cols ([fur, second colour, glow]) go with v.
// What an active pet does in a fight is in PET_ACT in game.js; passive ones are read in statsOf, hurtHero and victory.
const PET_DATA = {
  cat: { name: 'Cat', icon: '🐱', kind: 'crit', v: [3, 5, 7, 10, 13], text: v => `Your chance to crit is ${v}% higher.`, short: v => `+${v}% Crit`,
    names: ['Alley Cat', 'Silver Lynx Kitten', 'Nightshade Kitten', 'Sunmane Cub', 'Astral Sabercub'],
    cols: [['#8f7c66', '#d8c5a6', '#ffe14a'], ['#a9bacb', '#eef4fa', '#7fd0ff'], ['#43346a', '#8b62d6', '#c98bff'], ['#eaa640', '#b8561c', '#ffd35a'], ['#33204e', '#ff5f8a', '#ff6ad5']] },
  rabbit: { name: 'Rabbit', icon: '🐰', kind: 'haste', v: [4, 6, 9, 12, 16], text: v => `Your skills recharge ${v}% faster (Haste).`, short: v => `+${v}% Haste`,
    names: ['Meadow Rabbit', 'Snow Hare', 'Moonleap Hare', 'Golden Hare', 'Timeskip Hare'],
    cols: [['#b39a78', '#e9d7bb', '#ffffff'], ['#eef1f6', '#f0b8c0', '#9fd8ff'], ['#6d5fb0', '#d0b8ff', '#b58cff'], ['#f0c04a', '#fff2c4', '#ffd95a'], ['#2f6f86', '#8ff6ff', '#5ff0ff']] },
  dog: { name: 'Dog', icon: '🐶', kind: 'guard', v: [3, 5, 7, 10, 13], text: v => `You take ${v}% less damage.`, short: v => `${v}% less damage taken`,
    names: ['Stray Pup', 'Shepherd Pup', 'Ironhide Hound', 'Lionheart Hound', 'Hellgate Hound'],
    cols: [['#a8703a', '#e9d9bd', '#c8322a'], ['#4f4a48', '#d8a05a', '#3f7fd6'], ['#6b6f86', '#b9c0d8', '#b55cff'], ['#d8912e', '#fff0cc', '#ffd35a'], ['#3a1a1c', '#8a2a22', '#ff5a2a']] },
  turtle: { name: 'Turtle', icon: '🐢', kind: 'hp', v: [4, 6, 9, 13, 17], text: v => `Your health is ${v}% higher.`, short: v => `+${v}% Health`,
    names: ['Pond Turtle', 'Mossback Turtle', 'Amethyst Tortoise', 'Mountainshell Tortoise', 'Worldshell Tortoise'],
    cols: [['#7a9a4a', '#6a4f2e', '#a3c644'], ['#5a8f7a', '#2f6f4a', '#58d0a0'], ['#8a86a8', '#5a3a8f', '#c58bff'], ['#c9a05a', '#8a6a2e', '#ffc84a'], ['#4a7f9a', '#1f3f6f', '#ff4a6a']] },
  frog: { name: 'Frog', icon: '🐸', kind: 'regen', every: 6, v: [1.2, 1.6, 2.2, 3, 4], text: v => `Every 6 seconds you regain ${v}% of your health.`, short: v => `${v}% health every 6 s`,
    names: ['Bog Frog', 'Azure Tree Frog', 'Nightglow Frog', 'Golden Toad', 'Crimson Elder Toad'],
    cols: [['#5fae3a', '#e9f0c8', '#a8e03a'], ['#3a8fd6', '#ffd9a0', '#ff9a3a'], ['#5a3f9a', '#c9b0ff', '#7dffd0'], ['#e8b83a', '#fff2c4', '#ffe14a'], ['#b8283a', '#ffc9a8', '#ff5a4a']] },
  slime: { name: 'Slime', icon: '🫧', kind: 'shield', every: 15, v: [4, 6, 9, 12, 16], text: v => `Every 15 seconds it wraps you in a shield worth ${v}% of your health.`, short: v => `${v}% shield every 15 s`,
    names: ['Green Slime', 'Blue Slime', 'Void Slime', 'Royal Slime', 'Primordial Slime'],
    cols: [['#63c94a', '#c8ffb0', '#8fe86a'], ['#3f9be8', '#bfe6ff', '#7fd0ff'], ['#6a35a8', '#d0a0ff', '#b55cff'], ['#f0b83a', '#fff2c4', '#ffd95a'], ['#e0305a', '#ffc0d0', '#ff5a8a']] },
  bat: { name: 'Bat', icon: '🦇', kind: 'bite', every: 5, v: [20, 30, 40, 55, 70], text: v => `Every 5 seconds it bites the enemy for ${v}% of your damage and heals you for half of it.`, short: v => `bites for ${v}% damage every 5 s`,
    names: ['Cave Bat', 'Frost Bat', 'Vampire Bat', 'Ember Bat', 'Bloodlord Bat'],
    cols: [['#6a5a50', '#4a3f3a', '#ffe14a'], ['#7fa8c9', '#4a7396', '#bff0ff'], ['#54406e', '#33264a', '#ff4a6a'], ['#8a3a1c', '#e8702a', '#ffb02e'], ['#3a0f1c', '#a01c30', '#ff3b5c']] },
  owl: { name: 'Owl', icon: '🦉', kind: 'xp', v: [5, 10, 15, 20, 30], text: v => `You get ${v}% more XP for beating a boss.`, short: v => `+${v}% XP`,
    names: ['Barn Owl', 'Snowy Owl', 'Arcane Owl', 'Sunfeather Owl', 'All-Knowing Owl'],
    cols: [['#8a6a4a', '#e9d9bd', '#e8a23a'], ['#e4e9ef', '#ffffff', '#8fd0ff'], ['#4a4aa8', '#b8c0ff', '#8f9bff'], ['#e0a02e', '#fff2c4', '#ffe58a'], ['#5a1f5f', '#ffb0e8', '#ff5fd0']] },
  wisp: { name: 'Wisp', icon: '✨', kind: 'mend', every: 8, v: [45, 60, 80, 110, 140], text: v => `Every 8 seconds it heals the most hurt hero for ${v}% of your damage.`, short: v => `heals for ${v}% damage every 8 s`,
    names: ['Flickering Wisp', 'River Wisp', 'Spirit Wisp', 'Radiant Wisp', 'Soulfire Wisp'],
    cols: [['#8fe0a0', '#eafff0', '#7dff8a'], ['#6fc0ff', '#e8f6ff', '#5fb8ff'], ['#b58cff', '#f3eaff', '#b55cff'], ['#ffd95a', '#fffbe0', '#ffd35a'], ['#ff6a8a', '#ffe8ee', '#ff3b6c']] },
  wolf: { name: 'Wolf', icon: '🐺', kind: 'howl', every: 16, v: [null, 3, 4, 6, 8], text: v => `Every 16 seconds it howls: the whole raid deals ${v}% more damage for 8 seconds.`, short: v => `raid deals +${v}% damage, half of the time`,
    names: ['', 'Grey Wolf Pup', 'Shadow Wolf', 'Stormfang Wolf', 'Bloodmoon Wolf'],
    cols: [null, ['#8a919c', '#e2e6ea', '#9fd0ff'], ['#3f3a5f', '#8f80c9', '#b58cff'], ['#c9d6e8', '#ffffff', '#ffd95a'], ['#4a1a24', '#b03a48', '#ff3b5c']] },
  mimic: { name: 'Mimic', icon: '🪙', kind: 'gold', v: [null, 1, 2, 3, 4], text: v => `It finds 0 to ${v} gold for you every time you beat a boss.`, short: v => `0–${v} gold per boss beaten`,
    names: ['', 'Coin Mimic', 'Gemtooth Mimic', 'Golden Mimic', 'Dragonhoard Mimic'],
    cols: [null, ['#8a5a2e', '#b4bdc7', '#ffd95a'], ['#5f3a7a', '#d8b0ff', '#b55cff'], ['#c98a1f', '#ffe58a', '#ffd35a'], ['#6a1420', '#ffb84a', '#ff5a3a']] },
  dragon: { name: 'Dragonling', icon: '🐲', kind: 'breath', every: 6, v: [null, null, 60, 80, 105], text: v => `Every 6 seconds it breathes fire for ${v}% of your damage.`, short: v => `breathes fire for ${v}% damage every 6 s`,
    names: ['', '', 'Amethyst Dragonling', 'Emberwing Dragonling', 'Doomwing Dragonling'],
    cols: [null, null, ['#8a52c9', '#e0c8ff', '#b55cff'], ['#e0641c', '#ffe0a0', '#ffb02e'], ['#3a1218', '#ff5a3a', '#ff3b3c']] },
  phoenix: { name: 'Phoenix', icon: '🔥', kind: 'rebirth', v: [null, null, null, 40, 60], pvp: 15, text: v => `Once per boss fight, when you fall, it brings you back with ${v}% health. In duels and brawls: 15%.`, short: v => `back to life once with ${v}% health`,
    names: ['', '', '', 'Phoenix Hatchling', 'Eternal Phoenix'],
    cols: [null, null, null, ['#ff8a2a', '#ffe58a', '#ffb02e'], ['#ff3b5c', '#ffd0f0', '#ff5fd0']] },
};
const PET_KINDS = Object.keys(PET_DATA), PET_ILVL = { uncommon: 10, rare: 20, epic: 30, legendary: 45, mythic: 60 };
const petsOf = rarity => PET_KINDS.filter(k => PET_DATA[k].v[RARITY_KEYS.indexOf(rarity)] != null);   // the kinds a rarity has
// What a pet item does: { type, kind, v, every, pvp, text, short, col }, or null for anything that is not a pet.
function petBuff(it) {
  const P = it && it.slot === 'pet' && PET_DATA[it.type], i = P ? RARITY_KEYS.indexOf(it.rarity) : -1, v = P ? P.v[i] : null;
  return v == null ? null : { type: it.type, kind: P.kind, v, every: P.every || 0, pvp: P.pvp || 0, text: P.text(v), short: P.short(v), col: P.cols[i][2] };
}
// The item itself. Its level depends on its rarity alone, as its buff does, so only a rarer pet replaces a worn one by
// itself; between two of the same rarity the viewer chooses.
function makePet(type, rarity) {
  const P = PET_DATA[type], i = RARITY_KEYS.indexOf(rarity), n = PET_ILVL[rarity];
  return { name: P.names[i], slot: 'pet', type, rarity, power: n, ilvl: n, stats: {}, classes: CLASS_KEYS.slice(), icon: P.icon, style: 0 };
}
// ───────────────────────── special items ─────────────────────────
// Every hero has one special slot, and every class its own kind of thing for it: war horns, orbs, totems, demons, beasts,
// poisons, angels, elementals and animal forms. A special item drops on top of a boss's loot (CFG.specialChance), only
// heroes of its class can roll for it, and like a pet it has no stats, only what it does. Each class has four kinds and
// each kind comes as Epic, Legendary and Mythic: v and names follow that order. every = seconds between its turns (none
// = it works all the time). run = it leaves its owner's side in a fight and goes for the enemy.
// col = [main colour, second colour, glow]. What each kind does in a fight is in SPEC_ACT and below it in game.js.
const SPECIAL_CLASS = {
  warrior: { word: 'War Horn', many: 'war horns' }, paladin: { word: 'Holy Orbs', many: 'orbs that circle it' }, shaman: { word: 'Totem', many: 'totems' },
  warlock: { word: 'Demon', many: 'demons' }, hunter: { word: 'Beast', many: 'fighting beasts' }, rogue: { word: 'Poison', many: 'poisons' },
  priest: { word: 'Angel', many: 'guardian angels' }, mage: { word: 'Elemental', many: 'elementals' }, druid: { word: 'Animal Form', many: 'animal forms' },
};
const SPECIAL_RAR = ['epic', 'legendary', 'mythic'], SPECIAL_ILVL = { epic: 30, legendary: 45, mythic: 60 };
const SPECIAL_DATA = {
  // warrior: shouts for everybody around
  battle: { cls: 'warrior', name: 'Battle Shout', icon: '📯', every: 16, v: [5, 7, 10], col: ['#8a5a2e', '#d9b48a', '#ff5a3a'], names: ['Horn of the Battle Cry', 'Warlord\'s Battle Horn', 'Horn of the Endless War'],
    short: v => `raid deals +${v}% damage, half of the time`, text: v => `Every 16 seconds you roar a Battle Shout: the whole raid deals ${v}% more damage for 8 seconds.` },
  command: { cls: 'warrior', name: 'Commanding Shout', icon: '📣', every: 18, v: [5, 7, 9], col: ['#e3d3ae', '#8a6a3a', '#6fb7ff'], names: ['Captain\'s Rally Horn', 'Lionheart Horn', 'Horn of a Thousand Shields'],
    short: v => `raid shield of ${v}% health every 18 s`, text: v => `Every 18 seconds you roar a Commanding Shout: every hero gets a shield worth ${v}% of your health.` },
  dread: { cls: 'warrior', name: 'Demoralizing Shout', icon: '💀', every: 14, v: [10, 14, 18], col: ['#4a4450', '#a89cb4', '#b565ff'], names: ['Horn of Dread', 'Skullsplitter Horn', 'Horn of the Last Day'],
    short: v => `enemy deals ${v}% less, half of the time`, text: v => `Every 14 seconds you roar a Demoralizing Shout: the enemy deals ${v}% less damage for 8 seconds.` },
  fury: { cls: 'warrior', name: 'Berserker Shout', icon: '😡', every: 14, v: [25, 35, 48], col: ['#5a1f1a', '#e8b89a', '#ff2f2f'], names: ['Berserker\'s Horn', 'Bloodfury Horn', 'Horn of Boundless Rage'],
    short: v => `+${v}% damage, half of the time`, text: v => `Every 14 seconds you roar a Berserker Shout and deal ${v}% more damage for 7 seconds.` },
  // paladin: orbs that circle the hero
  wardorb: { cls: 'paladin', name: 'Protection', icon: '🛡️', every: 9, v: [8, 11, 15], col: ['#5fa8ff', '#e6f2ff', '#7fc0ff'], names: ['Orbs of Protection', 'Orbs of the Guardian', 'Orbs of the Unbroken Oath'],
    short: v => `${v}% shield every 9 s`, text: v => `Every 9 seconds an orb shields the most hurt hero for ${v}% of your health.` },
  wrathorb: { cls: 'paladin', name: 'Retribution', icon: '☄️', every: 4, v: [50, 70, 95], col: ['#ffb02e', '#fff2c4', '#ff8a1a'], names: ['Orbs of Retribution', 'Orbs of the Crusade', 'Orbs of Final Judgement'],
    short: v => `strikes for ${v}% damage every 4 s`, text: v => `Every 4 seconds an orb flies at the enemy for ${v}% of your damage.` },
  lightorb: { cls: 'paladin', name: 'Light', icon: '☀️', every: 5, v: [130, 180, 240], col: ['#ffe27a', '#ffffff', '#ffe58a'], names: ['Orbs of Light', 'Orbs of the Dawn', 'Orbs of Eternal Grace'],
    short: v => `heals for ${v}% damage every 5 s`, text: v => `Every 5 seconds an orb heals the most hurt hero for ${v}% of your damage.` },
  aegis: { cls: 'paladin', name: 'Sanctuary', icon: '💠', v: [11, 9, 7], col: ['#e9edf5', '#c9a13f', '#ffffff'], names: ['Orbs of Sanctuary', 'Orbs of the Bulwark', 'Orbs of Divine Refusal'],
    short: v => `blocks a hit every ${v} s`, text: v => `Each orb bursts to block one hit on you completely. A new orb appears every ${v} seconds, up to three. In duels and brawls an orb blocks half of a hit.` },
  // shaman: totems planted beside the hero
  stream: { cls: 'shaman', name: 'Healing Stream', icon: '💧', every: 4, v: [45, 62, 85], col: ['#7a5a3c', '#3fa8d8', '#58d8ff'], names: ['Healing Stream Totem', 'Spring of Life Totem', 'Totem of the First Rain'],
    short: v => `heals three for ${v}% damage every 4 s`, text: v => `Every 4 seconds its water heals the three most hurt heroes for ${v}% of your damage.` },
  magma: { cls: 'shaman', name: 'Magma', icon: '🌋', every: 3, v: [38, 52, 70], col: ['#4a3430', '#ff7a1a', '#ff5a1f'], names: ['Magma Totem', 'Volcano Totem', 'Totem of the Molten Heart'],
    short: v => `burns for ${v}% damage every 3 s`, text: v => `Every 3 seconds it spits lava at the enemy for ${v}% of your damage.` },
  stoneskin: { cls: 'shaman', name: 'Stoneskin', icon: '🪨', every: 1, v: [4, 6, 8], col: ['#7d7f86', '#b9a06a', '#d8c48a'], names: ['Stoneskin Totem', 'Mountain King Totem', 'Totem of the World Pillar'],
    short: v => `raid takes ${v}% less damage`, text: v => `The whole raid takes ${v}% less damage.` },
  windfury: { cls: 'shaman', name: 'Windfury', icon: '🌪️', every: 1, v: [8, 11, 15], col: ['#6a7f78', '#d8f2ea', '#8fffe0'], names: ['Windfury Totem', 'Hurricane Totem', 'Totem of the Storm Mother'],
    short: v => `raid: ${v}% chance to strike twice`, text: v => `Every hero in the raid has a ${v}% chance to strike twice with each attack.` },
  // warlock: demons that stand by their master
  imp: { cls: 'warlock', name: 'Imp', icon: '👿', every: 2, v: [26, 36, 48], col: ['#c0451f', '#ffb84a', '#ff7a1a'], names: ['Cackling Imp', 'Emberhide Imp', 'Imp Overlord'],
    short: v => `firebolt for ${v}% damage every 2 s`, text: v => `It throws a firebolt every 2 seconds for ${v}% of your damage.` },
  voidwalker: { cls: 'warlock', name: 'Voidwalker', icon: '👤', every: 5, v: [12, 16, 21], col: ['#2f2f7a', '#7f8fff', '#6f7fff'], names: ['Voidwalker', 'Abyssal Voidwalker', 'Lord of the Void'],
    short: v => `takes ${v}% of your damage for you`, text: v => `It throws itself in the way: you take ${v}% less damage. Every 5 seconds it also strikes the enemy for 30% of your damage.` },
  felhound: { cls: 'warlock', name: 'Felhound', icon: '🐕', every: 4, run: true, v: [38, 52, 68], col: ['#7a2430', '#3fd04a', '#7dff5a'], names: ['Felhound', 'Spellbane Felhound', 'Felhound Alpha'],
    short: v => `bites for ${v}% damage every 4 s, skills sooner`, text: v => `It runs at the enemy and bites every 4 seconds for ${v}% of your damage. Each bite makes your skills ready half a second sooner.` },
  doomguard: { cls: 'warlock', name: 'Doomguard', icon: '👹', every: 8, v: [108, 150, 200], col: ['#6a2a22', '#2a1512', '#ff4a1a'], names: ['Doomguard', 'Doomguard Champion', 'Lord of the Burning Pit'],
    short: v => `hits for ${v}% damage every 8 s`, text: v => `Every 8 seconds it hurls a ball of doom for ${v}% of your damage.` },
  // hunter: beasts that run in and fight
  saber: { cls: 'hunter', name: 'Sabretooth', icon: '🐅', every: 2, run: true, v: [27, 37, 49], col: ['#c98a3a', '#f3e2c0', '#ffd35a'], names: ['Sabretooth', 'Frostfang Sabretooth', 'Ghost of the High Peaks'],
    short: v => `bites for ${v}% damage every 2 s`, text: v => `It runs at the enemy and bites every 2 seconds for ${v}% of your damage, with 15% more chance to crit.` },
  boar: { cls: 'hunter', name: 'Warboar', icon: '🐗', every: 7, run: true, v: [75, 105, 140], col: ['#5a4434', '#a88a6a', '#ff8a3a'], names: ['Ironhide Warboar', 'Earthbreaker Warboar', 'Tusk of the World'],
    short: v => `charges for ${v}% damage every 7 s`, text: v => `Every 7 seconds it charges the enemy for ${v}% of your damage, and the enemy deals 10% less damage for 4 seconds.` },
  scorpion: { cls: 'hunter', name: 'Scorpion', icon: '🦂', every: 6, run: true, v: [17, 23, 31], col: ['#8a6a2a', '#3a2c18', '#9fe03a'], names: ['Dune Scorpion', 'Deathstalker Scorpion', 'Scorpion Emperor'],
    short: v => `venom for ${v}% damage a second`, text: v => `It stings the enemy every 6 seconds. The venom does ${v}% of your damage every second.` },
  eagle: { cls: 'hunter', name: 'Great Eagle', icon: '🦅', every: 6, run: true, v: [60, 83, 110], col: ['#5f4026', '#f4f1e8', '#ffe58a'], names: ['Great Eagle', 'Stormwing Eagle', 'King of the Skies'],
    short: v => `swoops for ${v}% damage every 6 s, marks`, text: v => `Every 6 seconds it swoops at the enemy for ${v}% of your damage, and the enemy takes 4% more damage from everyone for 3 seconds.` },
  // rogue: what the blades are dipped in
  deadly: { cls: 'rogue', name: 'Deadly Poison', icon: '🧪', every: 2, v: [25, 35, 46], col: ['#4fae2a', '#c8ff8a', '#7fe03a'], names: ['Deadly Poison', 'Widowmaker Poison', 'Kiss of the Basilisk'],
    short: v => `${v}% damage every 2 s`, text: v => `The enemy is poisoned for the whole fight: ${v}% of your damage every 2 seconds.` },
  crippling: { cls: 'rogue', name: 'Crippling Poison', icon: '🕸️', v: [6, 9, 12], col: ['#3f8fb0', '#c4f2ff', '#6fd8ff'], names: ['Crippling Poison', 'Marrowchill Poison', 'Stillness of the Grave'],
    short: v => `enemy deals ${v}% less damage`, text: v => `Your hits weaken the enemy: it deals ${v}% less damage to everyone.` },
  leeching: { cls: 'rogue', name: 'Leeching Poison', icon: '🩸', v: [5, 7, 10], col: ['#a01c30', '#ff9aa8', '#ff3b5c'], names: ['Leeching Poison', 'Bloodlord\'s Poison', 'Crimson Thirst'],
    short: v => `heals you for ${v}% of your damage`, text: v => `You are healed for ${v}% of the damage you do.` },
  volatile: { cls: 'rogue', name: 'Volatile Poison', icon: '💥', v: [18, 25, 34], col: ['#e08a1a', '#fff2a8', '#ffb02e'], names: ['Volatile Poison', 'Dragonbile Poison', 'Bottled Cataclysm'],
    short: v => `crits explode for ${v}% more`, text: v => `Your critical hits explode for another ${v}% of their damage.` },
  // priest: angels behind the hero
  mercy: { cls: 'priest', name: 'Mercy', icon: '👼', every: 5, v: [110, 150, 200], col: ['#fff6dc', '#ffe27a', '#7dffa8'], names: ['Angel of Mercy', 'Seraph of Mercy', 'Archangel of Mercy'],
    short: v => `heals for ${v}% damage every 5 s`, text: v => `Every 5 seconds it heals the most hurt hero for ${v}% of your damage.` },
  guardian: { cls: 'priest', name: 'Protection', icon: '🕊️', every: 8, v: [210, 285, 380], col: ['#dfeaff', '#7fb0ff', '#8fc8ff'], names: ['Guardian Angel', 'Guardian Seraph', 'Guardian Archangel'],
    short: v => `shield of ${v}% damage every 8 s`, text: v => `Every 8 seconds it shields the most hurt hero for ${v}% of your damage.` },
  vengeance: { cls: 'priest', name: 'Vengeance', icon: '⚖️', every: 5, v: [66, 92, 122], col: ['#fff0c8', '#ff9a2e', '#ffc84a'], names: ['Angel of Vengeance', 'Seraph of Vengeance', 'Archangel of Vengeance'],
    short: v => `smites for ${v}% damage every 5 s`, text: v => `Every 5 seconds it smites the enemy for ${v}% of your damage.` },
  fallen: { cls: 'priest', name: 'Fallen', icon: '🌑', every: 6, v: [58, 80, 106], col: ['#3a2f4f', '#8a5ac9', '#c06aff'], names: ['Fallen Angel', 'Fallen Seraph', 'Fallen Archangel'],
    short: v => `drains ${v}% damage every 6 s`, text: v => `Every 6 seconds it drains the enemy for ${v}% of your damage and heals the most hurt hero for the same amount.` },
  // mage: elementals that cast along
  fireel: { cls: 'mage', name: 'Fire', icon: '🔥', every: 5, v: [45, 62, 82], col: ['#ff6a1a', '#ffd86a', '#ff7a1a'], names: ['Fire Elemental', 'Inferno Elemental', 'Heart of the Sun'],
    short: v => `fireball for ${v}% damage every 5 s, burns`, text: v => `Every 5 seconds it throws a fireball for ${v}% of your damage, which burns for a third of that again over 3 seconds.` },
  frostel: { cls: 'mage', name: 'Frost', icon: '❄️', every: 6, v: [58, 80, 106], col: ['#7fd0f0', '#ffffff', '#8ff0ff'], names: ['Frost Elemental', 'Blizzard Elemental', 'Soul of Winter'],
    short: v => `ice lance for ${v}% damage every 6 s, shields you`, text: v => `Every 6 seconds it throws an ice lance for ${v}% of your damage, and its cold shields you for as much.` },
  stormel: { cls: 'mage', name: 'Storm', icon: '⚡', every: 5, haste: [8, 11, 15], v: [36, 50, 66], col: ['#5a6a9a', '#dfe8ff', '#7fa8ff'], names: ['Storm Elemental', 'Tempest Elemental', 'Eye of the Storm'],
    short: (v, h) => `lightning for ${v}% damage every 5 s, +${h}% Haste`, text: (v, h) => `Every 5 seconds it strikes with lightning for ${v}% of your damage. Your skills also recharge ${h}% faster (Haste).` },
  arcaneel: { cls: 'mage', name: 'Arcane', icon: '🔮', v: [22, 17, 13], col: ['#a04ad8', '#ffc8ff', '#ff6ae0'], names: ['Arcane Elemental', 'Astral Elemental', 'Mind of the Cosmos'],
    short: v => `a skill ready at once every ${v} s`, text: v => `Every ${v} seconds it makes the skill you have to wait longest for ready at once.` },
  // druid: the animal it turns into instead of a cat
  bear: { cls: 'druid', name: 'Bear', icon: '🐻', v: [16, 22, 29], col: ['#6a4a30', '#b08a60', '#ffb45a'], names: ['Form of the Bear', 'Form of the Cave Bear', 'Form of the Great Bear'],
    short: v => `bear: ${v}% less damage taken, heals`, text: v => `You turn into a bear instead of a cat. As a bear you take ${v}% less damage, and every attack heals you for 2% of your health.` },
  owlbear: { cls: 'druid', name: 'Owlbear', icon: '🦉', v: [22, 30, 40], col: ['#5a5f8a', '#c8d4f2', '#9fb8ff'], names: ['Form of the Owlbear', 'Form of the Moonfeather', 'Form of the Eclipse'],
    short: v => `owlbear: attacks add ${v}% moonfire`, text: v => `You turn into an owlbear instead of a cat. Every attack as an owlbear also calls down moonfire for ${v}% of your damage.` },
  stag: { cls: 'druid', name: 'Stag', icon: '🦌', v: [55, 75, 100], col: ['#8a6a48', '#f0e2c8', '#8fff9a'], names: ['Form of the Stag', 'Form of the Silver Stag', 'Form of the Forest King'],
    short: v => `stag: attacks heal for ${v}% damage`, text: v => `You turn into a stag instead of a cat. Every attack as a stag heals the most hurt hero for ${v}% of your damage.` },
  raptor: { cls: 'druid', name: 'Raptor', icon: '🦖', v: [20, 28, 37], col: ['#3f7a4a', '#d8c45a', '#c8ff4a'], names: ['Form of the Raptor', 'Form of the Swiftclaw', 'Form of the Primal Terror'],
    short: v => `raptor: attacks ${v}% faster`, text: v => `You turn into a raptor instead of a cat. As a raptor you attack ${v}% faster.` },
};
const SPECIAL_KINDS = Object.keys(SPECIAL_DATA), specialsOf = cls => SPECIAL_KINDS.filter(k => SPECIAL_DATA[k].cls === cls);
// What a special item does: { type, cls, v, every, run, haste, text, short, col, icon, word, n }, or null for anything else.
function specialBuff(it) {
  const S = it && it.slot === 'special' && SPECIAL_DATA[it.type], i = S ? SPECIAL_RAR.indexOf(it.rarity) : -1; if (i < 0) return null;
  const v = S.v[i], haste = S.haste ? S.haste[i] : 0;
  return { type: it.type, cls: S.cls, v, every: S.every || 0, run: !!S.run, haste, text: S.text(v, haste), short: S.short(v, haste), col: S.col[2], icon: S.icon, word: SPECIAL_CLASS[S.cls].word, name: S.name, n: i + 1 };
}
function makeSpecial(type, rarity) {   // as with a pet, only a rarer one replaces a worn one by itself
  const S = SPECIAL_DATA[type], r = SPECIAL_RAR.includes(rarity) ? rarity : 'epic', n = SPECIAL_ILVL[r];
  return { name: S.names[SPECIAL_RAR.indexOf(r)], slot: 'special', type, rarity: r, power: n, ilvl: n, stats: {}, classes: [S.cls], icon: S.icon, style: 0 };
}

// What a hero has in a slot before winning anything ('' = nothing at all).
const STARTER = { sword: 'Wooden Sword', axe: 'Stone Hatchet', mace: 'Gnarled Club', dagger: 'Rusty Shiv', staff: 'Crooked Branch', bow: 'Twig Bow' };
function starterName(d, slot) {
  const K = CLASSES[d.cls];
  if (slot === 'weapon') return STARTER[K.weapons[0]];
  if (slot === 'chest') return 'Tattered Tunic';
  if (slot === 'legs') return K.armor === 'cloth' ? 'Frayed Wrap' : 'Ragged Shorts';
  return '';
}

// Item names. Every list is [uncommon and rare, epic, legendary]; an item's place in its list is also its look (item.style).
// For armour the three places are three lines of design: plain, then two that change the silhouette (see heroart.js).
const WEAPON_NAMES = {
  sword:  [['Shortsword', 'Scimitar', 'Broadsword', 'Rapier'], ['Runeblade', 'Flamberge'], ['Kingsblade', 'Soulreaver']],
  axe:    [['Hatchet', 'Battleaxe', 'Twinaxe', 'Cleaver'], ['Moonaxe', 'Reaver'], ['Worldsplitter', 'Doomaxe']],
  mace:   [['Cudgel', 'Warhammer', 'Flanged Mace', 'Morningstar'], ['Great Maul', 'Scepter'], ['Earthshaker', 'Sunmace']],
  dagger: [['Dirk', 'Kris', 'Sickle', 'Stiletto'], ['Serpent Fang', 'Splitblade'], ['Glass Shard', 'Moonblade']],
  staff:  [['Staff', 'Crook', 'Forked Staff', 'Totem'], ['Moonstaff', 'Lantern Staff'], ['Starcaller', 'Sunspire']],
  bow:    [['Shortbow', 'Longbow', 'Recurve Bow', 'Horn Bow'], ['Wingbow', 'Thornbow'], ['Starbow', 'Wyrmbow']],
};
const ARMOR_NAMES = {
  plate: {
    head:  [['Greathelm', 'Horned Helm', 'Crested Helm'], ['Warhelm', 'Dreadhorn Helm', 'Winged Helm'], ['Warcrown', 'Demonhorn Helm', 'Valkyrie Helm']],
    shoulders: [['Pauldrons', 'Spiked Pauldrons', 'Fur Pauldrons'], ['War Pauldrons', 'Dreadspike Pauldrons', 'Warlord Mantle'], ['Titan Pauldrons', 'Demonspike Pauldrons', 'Mantle of Kings']],
    gloves: [['Gauntlets', 'Studded Gauntlets', 'Banded Gauntlets'], ['War Gauntlets', 'Crusher Gauntlets', 'Oath Gauntlets'], ['Titan Grips', 'Worldbreaker Fists', 'Hands of Kings']],
    belt:  [['Girdle', 'Studded Girdle', 'Pouched Girdle'], ['War Girdle', 'Champion Girdle', 'Siege Belt'], ['Titan Girdle', 'Girdle of Might', 'Kingsguard Belt']],
    chest: [['Breastplate', 'Battle Tabard', 'Mantled Cuirass'], ['Warplate', 'Crusader Tabard', 'Warlord Mantle'], ['Dragonplate', 'Oathkeeper Tabard', 'Winged Warplate']],
    legs:  [['Legplates', 'Tassets', 'Greaves'], ['Warlegs', 'War Tassets', 'Spiked Greaves'], ['Titan Legplates', 'Kingsguard Tassets', 'Titanstride Greaves']] },
  mail: {   // no class wears mail since Dec 2026: the names are kept to turn old pieces into plate or leather (reshapeArmor in game.js)
    head:  [['Coif', 'Pointed Helm', 'Wolf Pelt'], ['War Coif', 'Plumed Helm', 'Dire Wolf Headdress'], ['Skycaller Coif', 'Spire Helm', 'Alpha Headdress']],
    shoulders: [['Spaulders', 'Fanged Spaulders', 'Pelt Spaulders'], ['Scale Spaulders', 'Tusked Spaulders', 'Beastlord Mantle'], ['Dragonscale Spaulders', 'Wyrmfang Spaulders', 'Mantle of the Pack']],
    gloves: [['Chain Gloves', 'Studded Grips', 'Banded Grips'], ['Scale Gloves', 'Stormgrips', 'Beast Grips'], ['Dragonscale Grips', 'Skyfury Grips', 'Grips of the Wilds']],
    belt:  [['Chain Belt', 'Studded Belt', 'Pouched Belt'], ['Scale Belt', 'Totem Belt', 'Quiver Belt'], ['Dragonscale Belt', 'Stormbinder Belt', 'Belt of the Wilds']],
    chest: [['Hauberk', 'Mail Tabard', 'Fur-Trimmed Mail'], ['Scale Hauberk', 'Champion Tabard', 'Beastlord Mantle'], ['Dragonscale Hauberk', 'Farstrider Tabard', 'Winged Hauberk']],
    legs:  [['Chain Leggings', 'Chain Kilt', 'Chain Greaves'], ['Scale Leggings', 'War Kilt', 'Scale Greaves'], ['Dragonscale Leggings', 'Kilt of the Wilds', 'Windrunner Greaves']] },
  leather: {
    head:  [['Headguard', 'Tricorn', 'Bandana'], ['Stalker Headguard', 'Plumed Tricorn', 'Assassin Bandana'], ['Mask of the Wilds', 'Corsair Tricorn', 'Windtail Bandana']],
    shoulders: [['Shoulderpads', 'Barbed Pads', 'Fur Shoulders'], ['Stalker Pads', 'Bladed Pads', 'Beastmantle'], ['Shadowskin Pads', 'Pads of Blades', 'Mantle of the Wilds']],
    gloves: [['Leather Gloves', 'Studded Gloves', 'Wrapped Gloves'], ['Stalker Gloves', 'Cutthroat Gloves', 'Clawed Gloves'], ['Shadowskin Gloves', 'Gloves of Blades', 'Wildclaw Gloves']],
    belt:  [['Leather Belt', 'Studded Belt', 'Pouched Belt'], ['Stalker Belt', 'Duelist Belt', 'Smuggler Belt'], ['Shadowstep Belt', 'Belt of Blades', 'Belt of the Hunt']],
    chest: [['Jerkin', 'Leather Tabard', 'Fur Vest'], ['Nightjerkin', 'Duelist Tabard', 'Beastmantle'], ['Shadowskin Jerkin', 'Tabard of Blades', 'Winged Jerkin']],
    legs:  [['Breeches', 'Leather Kilt', 'Riding Boots'], ['Stalker Breeches', 'Duelist Kilt', 'Strider Boots'], ['Shadowstep Breeches', 'Kilt of Blades', 'Swiftwind Boots']] },
  cloth: {
    head:  [['Cowl', 'Circlet', 'Deep Hood'], ['Mystic Cowl', 'Tiara', 'Runed Hood'], ['Cowl of Ages', 'Floating Crown', 'Hood of Whispers']],
    shoulders: [['Shoulder Wraps', 'Pointed Mantle', 'Feathered Mantle'], ['Mystic Mantle', 'Runed Spires', 'Archmantle'], ['Mantle of Ages', 'Spires of Stars', 'Mantle of Whispers']],
    gloves: [['Cloth Gloves', 'Runed Gloves', 'Wrapped Gloves'], ['Mystic Gloves', 'Spellgrips', 'Seer Wraps'], ['Gloves of Ages', 'Grips of Stars', 'Hands of Whispers']],
    belt:  [['Sash', 'Corded Sash', 'Pouched Sash'], ['Mystic Sash', 'Runed Cord', 'Reagent Belt'], ['Sash of Ages', 'Cord of Stars', 'Belt of Whispers']],
    chest: [['Robe', 'Stole Robe', 'Mantled Robe'], ['Mystic Robe', 'Runed Stole', 'Archmantle'], ['Robe of Ages', 'Stole of Stars', 'Winged Vestment']],
    legs:  [['Trousers', 'Split Skirt', 'Layered Skirt'], ['Mystic Trousers', 'Runed Skirt', 'Tiered Robes'], ['Trousers of Ages', 'Skirt of Stars', 'Cascade Robes']] },
};
const TRINKETS = [['Idol', 'Amulet', 'Fang', 'Coin'], ['Star Charm', 'Watching Eye', 'Crescent'], ['Ringed Orb', 'Sunstone', 'Soulstones']];
const RINGS = [['Band', 'Signet', 'Loop'], ['Seal', 'Gemmed Ring', 'Coil'], ['Kingsring', 'Eye Ring', 'Eternal Band']];
const CLOAKS = [['Cloak', 'Tattered Cape', 'Short Cape'], ['Drape', 'Battle Cape', 'Shroud'], ['Great Cloak', 'Cape of Tails', 'Mantle Cloak']];

// ───────────────────────── skills ─────────────────────────
// Every class has seven skills and uses two at a time (a hero's d.skills holds their ids). The first two are known
// from the start. The next three unlock at a level. The sixth is taught by winning a Legendary or Mythic item marked
// as a skill item (item.skill), and the seventh by winning a Mythic item; both are then known for good (d.learned).
// cd = seconds between uses. stat = what the skill grows with: 'main' is the class's damage stat, then 'sta'
// (Stamina), 'crit' and 'haste'. kind is what it mostly does, which is also how it behaves in a duel.
// What each one does in a fight is in game.js (CAST), under the same id.
const SKILL_UNLOCKS = [1, 1, 5, 12, 20, 'legendary', 'mythic'];
const SK = (id, name, cd, stat, kind, text) => ({ id, name, cd, stat, kind, text });
const SKILLS = {
  warrior: [
    SK('wall', 'Shield Wall', 14, 'sta', 'def', 'Takes 60% less damage and holds the boss on you for 6 seconds, then slams it for 12% of your health.'),
    SK('mortal', 'Mortal Strike', 9, 'main', 'dmg', 'One heavy blow for 3.2 times your damage.'),
    SK('clap', 'Thunder Clap', 12, 'main', 'dmg', 'Hits the boss and weakens it: its swings do 25% less for 6 seconds.'),
    SK('rally', 'Rallying Cry', 22, 'sta', 'def', 'Shields every hero for 12% of your health for 8 seconds.'),
    SK('execute', 'Execute', 10, 'crit', 'dmg', 'A finishing blow that grows with your Crit, and hits twice as hard once the boss is below 30% health.'),
    SK('bladestorm', 'Bladestorm', 18, 'haste', 'dmg', 'Eight fast hits in two seconds. Haste adds more.'),
    SK('avatar', 'Avatar of War', 30, 'main', 'buff', 'For 10 seconds you deal double damage and take 50% less.'),
  ],
  paladin: [
    SK('hands', 'Lay on Hands', 16, 'sta', 'heal', 'Heals the most hurt hero for 45% of your health and makes them immune for 4 seconds.'),
    SK('crusader', 'Crusader Strike', 8, 'main', 'dmg', 'Hits for 2.8 times your damage and heals you a little.'),
    SK('consecrate', 'Consecration', 12, 'main', 'dmg', 'Holy ground burns the boss for 8 seconds.'),
    SK('aura', 'Devotion Aura', 22, 'haste', 'def', 'The whole raid takes 35% less damage for 6 seconds. Haste makes it last longer.'),
    SK('hammer', 'Hammer of Justice', 24, 'main', 'dmg', 'Stuns the boss for 4 seconds: it takes 50% more damage from everyone.'),
    SK('wrath', 'Avenging Wrath', 26, 'crit', 'buff', 'For 10 seconds you deal 70% more damage and crit 30% more often.'),
    SK('kings', 'Guardian of Kings', 40, 'sta', 'heal', 'Every hero is immune for 3 seconds and healed for 20% of your health.'),
  ],
  hunter: [
    SK('rapid', 'Rapid Fire', 11, 'haste', 'dmg', 'Looses six arrows in one second. Haste adds more.'),
    SK('aimed', 'Aimed Shot', 9, 'crit', 'dmg', 'A careful shot for 2.6 times your damage with 30% more crit chance.'),
    SK('sting', 'Serpent Sting', 10, 'main', 'dmg', 'Poisons the boss for 10 seconds.'),
    SK('mark', "Hunter's Mark", 20, 'haste', 'buff', 'The boss takes 12% more damage from everyone for 8 seconds. Haste makes it last longer.'),
    SK('killshot', 'Kill Shot', 10, 'main', 'dmg', '2.4 times your damage, doubled once the boss is below 30% health.'),
    SK('volley', 'Arrow Storm', 18, 'haste', 'dmg', 'Twelve arrows rain on the boss. Haste adds more.'),
    SK('wyrm', 'Wyrm Arrow', 28, 'main', 'dmg', 'One arrow for 9 times your damage that stuns the boss for 3 seconds.'),
  ],
  rogue: [
    SK('ambush', 'Ambush', 12, 'main', 'dmg', 'One huge stab for 4.5 times your damage, then you dodge every swing for 5 seconds.'),
    SK('sinister', 'Sinister Strike', 6, 'main', 'dmg', 'A quick strike for 2.2 times your damage.'),
    SK('poison', 'Deadly Poison', 12, 'main', 'dmg', 'Poisons the boss for 10 seconds.'),
    SK('smoke', 'Smoke Bomb', 22, 'haste', 'def', 'Every melee hero dodges the boss\'s swings for 5 seconds. Haste makes it last longer.'),
    SK('coldblood', 'Cold Blood', 14, 'crit', 'dmg', 'A strike that always crits. Your Crit adds to its damage.'),
    SK('dance', 'Shadow Dance', 22, 'haste', 'buff', 'For 8 seconds you attack three times as fast. Haste makes it last longer.'),
    SK('deathmark', 'Marked for Death', 30, 'main', 'dmg', 'Hits for 5 times your damage, and the boss takes 25% more damage from everyone for 6 seconds.'),
  ],
  priest: [
    SK('prayer', 'Prayer of Healing', 12, 'main', 'heal', 'Heals the five most hurt heroes and cures their poison.'),
    SK('smite', 'Smite', 8, 'main', 'dmg', 'Holy fire for 2.8 times your damage.'),
    SK('pws', 'Power Word: Shield', 10, 'main', 'def', 'Shields the most hurt hero against damage for 8 seconds.'),
    SK('purify', 'Purify', 14, 'main', 'heal', 'Frees every hero from webs, roots, poison and charms, and heals them a little.'),
    SK('spirit', 'Guardian Spirit', 26, 'main', 'heal', 'The most hurt hero cannot die for 6 seconds and gets a big heal.'),
    SK('hymn', 'Divine Hymn', 24, 'haste', 'heal', 'Heals the whole raid every second for 5 seconds. Haste adds more.'),
    SK('shadowform', 'Shadow Form', 20, 'main', 'dmg', 'The damage spec: while you use it you stop healing and your attacks hit 50% harder. Casts Mind Blast: 3.5 times your damage, then it burns.'),
  ],
  shaman: [
    SK('lust', 'Bloodlust', 30, 'haste', 'buff', 'The whole raid attacks 50% faster for 7 seconds. Haste makes it last longer.'),
    SK('bolt', 'Stormstrike', 8, 'main', 'dmg', 'A lightning-charged strike for 3 times your damage.'),
    SK('chainheal', 'Chain Heal', 11, 'main', 'heal', 'Heals the three most hurt heroes.'),
    SK('totem', 'Searing Totem', 16, 'haste', 'dmg', 'A totem burns the boss for 10 seconds. Haste makes it shoot faster.'),
    SK('chainbolt', 'Chain Lightning', 12, 'crit', 'dmg', 'Three arcs in a row, each with 20% more crit chance.'),
    SK('stormcaller', 'Stormcaller', 24, 'main', 'buff', 'For 8 seconds you deal double damage.'),
    SK('link', 'Spirit Link', 32, 'sta', 'heal', 'Shares health across the raid: everyone is set to the raid\'s average, then healed for 15% of your health.'),
  ],
  mage: [
    SK('pyro', 'Pyroblast', 12, 'main', 'dmg', 'One enormous fireball for 4.5 times your damage.'),
    SK('frost', 'Frostbolt', 8, 'main', 'dmg', 'Hits for 2.4 times your damage and chills the boss: its swings do 25% less for 5 seconds.'),
    SK('missiles', 'Arcane Missiles', 10, 'haste', 'dmg', 'Five missiles in a row. Haste adds more.'),
    SK('barrier', 'Ice Barrier', 14, 'main', 'def', 'Shields you against damage for 10 seconds.'),
    SK('combust', 'Combustion', 20, 'crit', 'buff', '50% more crit chance for 10 seconds.'),
    SK('meteor', 'Meteor', 22, 'main', 'dmg', 'Two seconds later a meteor lands for 9 times your damage.'),
    SK('warp', 'Time Warp', 40, 'haste', 'buff', 'Every other hero\'s skills are ready at once, and the raid attacks 50% faster for 5 seconds.'),
  ],
  warlock: [
    SK('doom', 'Curse of Doom', 12, 'main', 'dmg', 'Burns the boss for 8 seconds and feeds you health.'),
    SK('sbolt', 'Shadow Bolt', 8, 'main', 'dmg', 'A bolt for 3 times your damage.'),
    SK('drain', 'Drain Life', 10, 'main', 'heal', 'Hits for 2.6 times your damage and heals you for as much.'),
    SK('tap', 'Life Tap', 15, 'sta', 'dmg', 'Spends 12% of your health to hit for 60% of your maximum health.'),
    SK('imp', 'Summon Imp', 18, 'haste', 'dmg', 'An imp throws firebolts for 12 seconds. Haste makes it throw faster.'),
    SK('chaos', 'Chaos Bolt', 16, 'crit', 'dmg', 'A bolt that always crits. Your Crit adds to its damage.'),
    SK('cataclysm', 'Cataclysm', 30, 'main', 'dmg', 'The boss burns for 10 seconds and takes 15% more damage from everyone.'),
  ],
  druid: [
    SK('rebirth', 'Rebirth', 30, 'main', 'heal', 'Brings a fallen hero back to life, once per dungeon or raid. Otherwise: heals the three most hurt.'),
    SK('shred', 'Shred', 7, 'main', 'dmg', 'In cat form: claws the boss for 2.6 times your damage.'),
    SK('rejuv', 'Rejuvenation', 9, 'main', 'heal', 'Heals the three most hurt heroes over 6 seconds.'),
    SK('moonfire', 'Moonfire', 8, 'main', 'dmg', 'A bolt from your staff for 1.8 times your damage that burns for 6 seconds.'),
    SK('bite', 'Ferocious Bite', 12, 'crit', 'dmg', 'In cat form: a bite that grows with your Crit, with 30% more crit chance.'),
    SK('tranq', 'Tranquility', 26, 'main', 'heal', 'Heals the whole raid every second for 4 seconds.'),
    SK('treants', 'Force of Nature', 30, 'main', 'dmg', 'Three treants fight for 12 seconds: they hit the boss and heal the most hurt hero.'),
  ],
};
for (const k in SKILLS) { CLASSES[k].skill = SKILLS[k][0].name; CLASSES[k].skillText = SKILLS[k][0].text; }
const skillStat = (S, cls) => (S.stat === 'main' ? STATS[CLASSES[cls].stat] : S.stat === 'sta' ? 'Stamina' : S.stat === 'crit' ? 'Crit' : 'Haste');
// A hero's seven skills with n (1–7), open (can it be used now) and need (what unlocks it).
function skillList(d) {
  const worn = SLOTS.map(s => d.gear && d.gear[s]).filter(it => it && it.skill);
  const L = d.learned || {}, leg = !!L.legendary || worn.length > 0, myth = !!L.mythic || worn.some(it => it.rarity === 'mythic' || it.rarity === 'unique');   // learned for good when the item was won
  return SKILLS[d.cls].map((S, i) => {
    const u = SKILL_UNLOCKS[i], open = typeof u === 'number' ? (d.level || 1) >= u : u === 'mythic' ? myth : leg;
    return Object.assign({ n: i + 1, open, need: typeof u === 'number' ? (u > 1 ? 'Level ' + u : '') : u === 'mythic' ? 'Win a Mythic item' : 'Win a Legendary skill item' }, S);
  });
}
// The skills in use: two, or three with a full raid set (skillSlots). A pick that is not unlocked any more (the item was replaced) falls back to the automatic ones.
// A hero whose viewer never chose uses the first two of AUTO_SKILLS that are unlocked, so new skills come into use by themselves.
const AUTO_SKILLS = {   // what helps a whole raid most, measured with chatRaid's simulations; healers keep something that heals or protects while that costs little
  warrior: ['bladestorm', 'mortal', 'wall'], paladin: ['hammer', 'hands', 'crusader'], hunter: ['wyrm', 'rapid', 'volley', 'aimed'],
  rogue: ['dance', 'deathmark', 'ambush', 'sinister'], priest: ['hymn', 'smite', 'prayer'], shaman: ['lust', 'stormcaller', 'bolt'],
  mage: ['warp', 'meteor', 'missiles', 'pyro', 'frost'], warlock: ['cataclysm', 'doom', 'chaos', 'sbolt'], druid: ['treants', 'bite', 'moonfire', 'rejuv', 'shred', 'rebirth'],
};
const autoSkills = d => !(Array.isArray(d.skills) && d.skills.length);   // true: nobody chose, the game does
function activeSkills(d) {
  const list = skillList(d), out = [], max = skillSlots(d);
  for (const id of Array.isArray(d.skills) ? d.skills : []) { const S = list.find(x => x.id === id && x.open); if (S && !out.includes(S) && out.length < max) out.push(S); }
  for (const S of AUTO_SKILLS[d.cls].map(id => list.find(x => x.id === id)).concat(list)) if (out.length < max && S.open && !out.includes(S)) out.push(S);
  return out;
}

// ───────────────────────── looks ─────────────────────────
const BODIES = ['Male', 'Female'];
// Every list below only ever grows at the end: saved looks store positions in these lists.
const HAIR_STYLES = ['Bald', 'Short', 'Long', 'Mohawk', 'Topknot', 'Puffy', 'Ponytail', 'Spiky', 'Bob', 'Braid', 'Bun', 'Pigtails', 'Afro', 'Dreadlocks', 'Quiff',
  'Side swept', 'Long curls', 'Twin buns', 'Fringe', 'Wild mane', 'High ponytail', 'Flat top', 'Curtains', 'Shaved sides'];
const HAIR_COLORS = [['Black', '#1d1d1d'], ['Dark brown', '#3b2416'], ['Brown', '#5a3a22'], ['Ginger', '#b5562a'], ['Blond', '#e9d27a'], ['White', '#e8e8e8'],
  ['Grey', '#6b6f7a'], ['Red', '#e2572b'], ['Pink', '#ff7ab8'], ['Blue', '#3f7fd6'], ['Green', '#4fae5a'], ['Purple', '#8b55c9'], ['Silver', '#b9c2cf'], ['Teal', '#2bb3a3'],
  ['Orange', '#f08a2a'], ['Lavender', '#b9a3e8'], ['Mint', '#8fe0b8'], ['Platinum', '#f4efd8']];
const BEARDS = ['None', 'Stubble', 'Short beard', 'Long beard', 'Moustache', 'Goatee', 'Braided beard', 'Mutton chops', 'Handlebar', 'Full beard', 'Soul patch', 'Forked beard'];
// [name, colour, glows]
const EYES = [['Dark', '#1b1b1b'], ['Blue', '#3f8fe0'], ['Green', '#3fae5a'], ['Amber', '#d9982a'], ['Red', '#d0342c'], ['Glowing gold', '#ffe14a', 1],
  ['Violet', '#9a5cd6'], ['Grey', '#8a94a3'], ['Glowing blue', '#5fe3ff', 1], ['Glowing red', '#ff4a3a', 1],
  ['Pink', '#ff7ab8'], ['Teal', '#2bb3a3'], ['Pale', '#dfe6ee'], ['Glowing green', '#7dff8a', 1], ['Glowing violet', '#c98bff', 1]];
const MARKS = ['None', 'Scar', 'War paint', 'Eyepatch', 'Rosy cheeks', 'Freckles', 'Tattoo', 'Bandage', 'Mole', 'Eye scar', 'Whisker stripes', 'Star', 'Mask paint', 'Chin stripe'];
const DYES = [['Class colour', ''], ['Crimson', '#b8322a'], ['Royal blue', '#2f5fc4'], ['Forest', '#2f7d3a'], ['Gold', '#d9a521'], ['Purple', '#7a3fb0'],
  ['Teal', '#1f9a8a'], ['White', '#e9e6de'], ['Black', '#34323a'], ['Pink', '#d65a9a'], ['Orange', '#d9772a'], ['Sky', '#5fb0e8'], ['Brown', '#7a5230']];
const BUILDS = [['Average', 1], ['Slim', 0.87], ['Stocky', 1.15], ['Thin', 0.78], ['Broad', 1.28]];          // [name, width]
const HEIGHTS = [['Average', 1], ['Short', 0.9], ['Tall', 1.1], ['Very short', 0.82], ['Very tall', 1.18]];             // [name, height]
const FACES = ['Calm', 'Smile', 'Grin', 'Frown', 'Angry', 'Surprised', 'Smirk', 'Open smile', 'Whistle'];
// the part of a race that can be small, normal or large (races not listed have none)
const FEATURE = { elf: 'Ears', goblin: 'Ears', orc: 'Tusks', troll: 'Tusks', minotaur: 'Horns' };
const FEATURE_SIZES = [['Normal', 1], ['Small', 0.6], ['Large', 1.45]];
const ACCESSORIES = ['None', 'Earring', 'Glasses', 'Flower', 'Scarf', 'Necklace', 'Feather', 'Monocle', 'Headband', 'Bow', 'Goggles', 'Bandana mask', 'Earmuffs'];
// accent: war paint, tattoo, scarf, flower, feather, pendant
const ACCENTS = [['Red', '#c8322a'], ['Orange', '#e8862a'], ['Yellow', '#f0cf3a'], ['Green', '#3fae5a'], ['Teal', '#2bb3a3'], ['Blue', '#3f7fd6'],
  ['Purple', '#8b55c9'], ['Pink', '#ff7ab8'], ['White', '#f0ece2'], ['Black', '#2a2830'], ['Gold', '#e2b84a'], ['Lime', '#a8e03a']];
// newer choices: the shape of the head and face, a streak in the hair, and what the starter clothes look like
const HEAD_SIZES = [['Normal', 1], ['Small', 0.88], ['Large', 1.14]];
const JAWS = ['Round', 'Square', 'Pointed', 'Chubby'];
const EYE_SHAPES = ['Round', 'Big', 'Narrow', 'Sleepy', 'Lashes', 'Tall'];
const BROWS = ['None', 'Thin', 'Thick', 'Bushy', 'Arched'];
const NOSES = ['None', 'Button', 'Round', 'Pointed', 'Wide'];
const RAGS = [['Sackcloth', '#8c7656', '#5f4e38'], ['Grey', '#8a8a86', '#5c5c5a'], ['Moss', '#6f8050', '#4a5636'], ['Rust', '#9a5a3a', '#6b3c26'], ['Navy', '#4a5a80', '#303c58'],
  ['Plum', '#7a5078', '#523452'], ['Charcoal', '#4a4640', '#2e2b27'], ['Bleached', '#d8cfb8', '#a89e86'], ['Mustard', '#b89a3a', '#7d6826'], ['Teal', '#4a8a80', '#305e56']];   // [name, cloth, shade]
const RAG_STYLES = ['Tunic', 'Open vest', 'Sash', 'Striped', 'Patched', 'One shoulder'];
const FEET = ['Bare', 'Sandals', 'Boots', 'Wraps'];
// [field, number of choices] in the order they are packed into a look code. 'pet' is not used any more (pets are items
// since Dec 2026, see PET_DATA); it keeps its place so that old look codes still mean the same. look.body (0 male, 1 female) is packed separately.
// New fields go at the end, and 0 must be their plain default.
const LOOK_FIELDS = [['skin', 8], ['hair', HAIR_STYLES.length], ['hairColor', HAIR_COLORS.length], ['beard', BEARDS.length],
  ['eyes', EYES.length], ['mark', MARKS.length], ['dye', DYES.length], ['helm', 2],
  ['build', BUILDS.length], ['height', HEIGHTS.length], ['face', FACES.length], ['feature', FEATURE_SIZES.length],
  ['acc', ACCESSORIES.length], ['accent', ACCENTS.length], ['pet', 9],
  ['head', HEAD_SIZES.length], ['jaw', JAWS.length], ['eyeShape', EYE_SHAPES.length], ['brows', BROWS.length], ['nose', NOSES.length],
  ['streak', HAIR_COLORS.length + 1], ['rags', RAGS.length], ['ragStyle', RAG_STYLES.length], ['feet', FEET.length]];
function defaultLook(race, body) {
  const R = RACES[race], fem = body === 1;
  return { body: fem ? 1 : 0, skin: 0, hair: fem ? R.fhair : R.hair, hairColor: R.hairColor, beard: fem ? 0 : R.beard || 0, eyes: R.eyes || 0, mark: 0, dye: 0, helm: 1,
    build: 0, height: 0, face: 0, feature: 0, acc: 0, accent: 0, pet: 0,
    head: 0, jaw: 0, eyeShape: 0, brows: 0, nose: 0, streak: 0, rags: 0, ragStyle: 0, feet: 0 };
}
// The look actually drawn: saved choices where valid, race defaults for the rest.
function lookOf(d) {
  const L = d.look || {}, out = defaultLook(d.race, L.body === 1 ? 1 : 0);
  for (const [k, n] of LOOK_FIELDS) if (Number.isInteger(L[k]) && L[k] >= 0 && L[k] < n) out[k] = L[k];
  out.pet = 0;
  return out;
}
// The look a hero gets when its race or body changes: every choice that still makes sense is kept.
function relook(look, race, body, sameRace) {
  const out = defaultLook(race, body), skip = sameRace ? ['hair', 'beard'] : ['skin', 'hair', 'hairColor', 'beard', 'eyes'];
  for (const [k, n] of LOOK_FIELDS) if (!skip.includes(k) && Number.isInteger(look[k]) && look[k] >= 0 && look[k] < n) out[k] = look[k];
  return out;
}
// Look codes: race + class + body + look packed into letters and digits a viewer can paste into chat, with one
// check character at the end. Codes made before the extra choices existed are 11 characters long and still work.
// A new code gives every field a fixed amount of room (CAPS), larger than its list, so that lists can keep growing
// without changing what an already copied code means.
const CHECK = '0123456789abcdefghijklmnopqrstu';
const checkOf = n => CHECK[(n % 31 * 7 + 13) % 31];
const V1_FIELDS = [['skin', 5], ['hair', 15], ['hairColor', 14], ['beard', 7], ['eyes', 10], ['mark', 8], ['dye', 10], ['helm', 2],
  ['build', 3], ['height', 3], ['face', 6], ['feature', 3], ['acc', 7], ['accent', 10], ['pet', 5]], V1_LEN = 10;
const CAPS = { skin: 12, hair: 40, hairColor: 28, beard: 20, eyes: 24, mark: 24, dye: 20, helm: 2, build: 8, height: 8, face: 14, feature: 6,
  acc: 24, accent: 20, pet: 16, head: 6, jaw: 8, eyeShape: 12, brows: 10, nose: 10, streak: 30, rags: 14, ragStyle: 12, feet: 8 };
const V2_MIN = 12, V2_MAX = 26;   // characters before the check character
function encodeLook(race, cls, look) {
  const L = lookOf({ race, look });
  let n = 0n;
  for (let i = LOOK_FIELDS.length - 1; i >= 0; i--) n = n * BigInt(CAPS[LOOK_FIELDS[i][0]]) + BigInt(L[LOOK_FIELDS[i][0]]);
  n = ((n * 2n + BigInt(L.body)) * 16n + BigInt(CLASS_KEYS.indexOf(cls))) * 16n + BigInt(RACE_KEYS.indexOf(race));
  return (n.toString(36).padStart(V2_MIN, '0') + checkOf(Number(n % 31n))).toUpperCase();
}
function decodeLook(code) {
  const s = String(code || '').trim().toLowerCase();
  if (!/^[0-9a-z]+$/.test(s)) return null;
  if (s.length === V1_LEN + 1) {   // a code from before the extra choices
    let n = parseInt(s.slice(0, V1_LEN), 36);
    if (checkOf(n) !== s[V1_LEN]) return null;
    const race = RACE_KEYS[n % 9]; n = Math.floor(n / 9);
    const cls = CLASS_KEYS[n % 9]; n = Math.floor(n / 9);
    const look = { body: n % 2 }; n = Math.floor(n / 2);
    for (const [k, size] of V1_FIELDS) { look[k] = n % size; n = Math.floor(n / size); }
    return n === 0 ? { race, cls, look } : null;
  }
  if (s.length < V2_MIN + 1 || s.length > V2_MAX + 1) return null;
  let n = 0n;
  for (const ch of s.slice(0, -1)) n = n * 36n + BigInt(parseInt(ch, 36));
  if (checkOf(Number(n % 31n)) !== s[s.length - 1]) return null;
  const take = cap => { const v = Number(n % BigInt(cap)); n /= BigInt(cap); return v; };
  const race = RACE_KEYS[take(16)], cls = CLASS_KEYS[take(16)];
  if (!race || !cls) return null;
  const look = { body: take(2) };
  for (const [k, size] of LOOK_FIELDS) { const v = take(CAPS[k]); if (v >= size) return null; look[k] = v; }
  return n === 0n ? { race, cls, look } : null;
}

// ───────────────────────── drawing ─────────────────────────
let ctx;
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
const circle = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const oval = (x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };
const poly = pts => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); };
const line = pts => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); };
// a ragged edge hanging down from y
const zig = (x, y, w, n, depth) => {
  ctx.beginPath(); ctx.moveTo(x, y);
  for (let i = 0; i < n; i++) { ctx.lineTo(x + (i + 0.5) * w / n, y + depth * (i % 2 ? 0.55 : 1)); ctx.lineTo(x + (i + 1) * w / n, y); }
  ctx.closePath(); ctx.fill();
};
const glowOn = (c, b) => { ctx.shadowColor = c; ctx.shadowBlur = b; };
const glowOff = () => { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; };

const SACK = '#8c7656', SACK_D = '#5f4e38', ROPE = '#cdb787', GOLD = '#e2b84a', WOOD = '#6b4423', PALE_WOOD = '#a9865a', LEATHER = '#5a3d26';
const METAL = ['#8d8a84', '#7d838a', '#b4bdc7', '#d3dae2', '#eef3f8'];   // by tier
const WEAPON_SIZE = [0.84, 0.92, 1, 1.07, 1.15];
// Legendary items carry an element (item.fx): it colours their glow and decides what drifts around them.
const FX = { fire: '#ff6a1a', thunder: '#4d8dff', venom: '#6fe04a', shadow: '#b45cff', holy: '#ffe58a', frost: '#8ff0ff', arcane: '#ff4fc8', blood: '#ff2f45' };
// item.tint picks an accent: trims, plumes, sashes and grips (TINTS), and the gems of rare and epic items (GEMS)
const TINTS = ['#b8322a', '#2f5fc4', '#2f7d3a', '#d9a521', '#7a3fb0', '#1f9a8a', '#e9e6de', '#34323a'];
const GEMS = ['#ff4a6a', '#3fd0ff', '#4ae08a', '#ffb02e', '#b55cff', '#3fe0c8', '#ffffff', '#ff6ad5'];
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// How an item is drawn: its tier, which shape of its kind (style), its glow colour, its accent and, for legendaries, its element.
function itemLook(it) {
  if (!it) return { tier: 0, style: 0, col: '#ffffff', acc: '', fx: '', n: -1 };
  const r = RARITY[it.rarity] || RARITY.uncommon, tint = Number.isInteger(it.tint) && it.tint >= 0 ? it.tint % TINTS.length : -1;
  const fx = r.tier === 4 ? (FX[it.fx] ? it.fx : 'holy') : '';
  return { tier: r.tier, style: Number.isInteger(it.style) && it.style > 0 ? it.style : 0, fx, n: tint,
    col: fx ? FX[fx] : tint >= 0 && r.tier >= 2 ? GEMS[tint] : r.color, acc: tint >= 0 ? TINTS[tint] : '' };
}

// The drifting bits of a legendary item, in a box w wide and h tall that stands on (x, y).
function sparkle(fx, x, y, w, h, n, t, seed) {
  const col = FX[fx], ga = ctx.globalAlpha;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  if (fx === 'thunder') {   // a new jagged arc a few times a second
    const k = Math.floor(t * 9 + seed * 3);
    for (let j = 0; j < 2; j++) if (hash(k + j * 17) < 0.6) {
      let px = x + (hash(k * 3 + j) - 0.5) * w, py = y - hash(k * 5 + j) * h * 0.6;
      ctx.strokeStyle = j ? col : '#ffffff'; ctx.lineWidth = j ? 1.6 : 1; ctx.globalAlpha = ga * 0.9;
      ctx.beginPath(); ctx.moveTo(px, py);
      for (let i = 1; i <= 4; i++) { px += (hash(k * 7 + i + j * 5) - 0.5) * w * 0.7; py -= (hash(k * 11 + i + j) - 0.25) * h * 0.25; ctx.lineTo(px, py); }
      ctx.stroke();
    }
  }
  for (let i = 0; i < n; i++) {
    const r1 = hash(seed + i * 7.3), r2 = hash(seed * 1.7 + i * 3.1 + 5), ph = (t * (0.45 + r2 * 0.5) + r1 * 9) % 1, fade = Math.sin(ph * Math.PI);
    const px = x + (r1 - 0.5) * w;
    ctx.globalAlpha = ga * fade; ctx.fillStyle = col;
    if (fx === 'fire') { ctx.fillStyle = ph < 0.35 ? '#fff0b0' : col; circle(px + Math.sin(t * 5 + i) * 1.5, y - ph * h, 0.7 + 2.2 * (1 - ph)); }
    else if (fx === 'shadow') { ctx.globalAlpha = ga * fade * 0.75; circle(px + Math.sin(t * 2 + i * 2) * 4, y - ph * h, 1.2 + 2.6 * ph); }
    else if (fx === 'venom') { const py = y - h + ph * ph * h; circle(px, py, 1.5); poly([px - 1.2, py - 0.6, px, py - 4, px + 1.2, py - 0.6]); }
    else if (fx === 'frost') {
      const py = y - h + ph * h, q = px + Math.sin(t * 2 + i) * 3; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.9;
      line([q - 2.2, py, q + 2.2, py]); line([q, py - 2.2, q, py + 2.2]); line([q - 1.5, py - 1.5, q + 1.5, py + 1.5]); line([q - 1.5, py + 1.5, q + 1.5, py - 1.5]);
    }
    else if (fx === 'thunder') circle(px, y - r2 * h, 0.4 + fade);
    else if (fx === 'arcane') {   // small diamonds that spiral upwards
      const q = px + Math.sin(t * 3 + i * 1.7) * w * 0.3, py = y - ph * h, k = 1.2 + fade * 1.6; ctx.fillStyle = i % 2 ? '#ffffff' : col;
      poly([q, py - k * 1.5, q + k, py, q, py + k * 1.5, q - k, py]);
    }
    else if (fx === 'blood') { const py = y - h * 0.9 + ph * ph * h * 0.9; ctx.globalAlpha = ga * fade * 0.9; circle(px, py, 1.3 + r2); ctx.fillRect(px - 0.5, py - 5 * fade, 1, 5 * fade); }   // heavy red drops
    else {   // holy: four-pointed stars that twinkle in place
      const py = y - r2 * h, s = 1 + fade * 3.2, k = s * 0.28; ctx.fillStyle = '#ffffff';
      poly([px, py - s, px + k, py - k, px + s, py, px + k, py + k, px, py + s, px - k, py + k, px - s, py, px - k, py - k]);
    }
  }
  ctx.restore();
}
// rays turning around (x, y), for suns and stars
function rays(x, y, r0, r1, n, spin, w) {
  for (let i = 0; i < n; i++) { const a = spin + i * TAU / n, c = Math.cos(a), s = Math.sin(a); poly([x + c * r0 - s * w, y + s * r0 + c * w, x + c * r1, y + s * r1, x + c * r0 + s * w, y + s * r0 - c * w]); }
}

// Draws a weapon held at (0,0) pointing up. tier 0 is the starter version.  o: { style, col, acc, fx, t, seed } (see itemLook)
// Every weapon type has eight shapes: four for uncommon and rare items, two that only epics have and two that only legendaries have.
function drawWeapon(type, tier, K, o) {
  const col = o.col, t = o.t || 0, seed = o.seed || 0, leg = tier === 4, sh = tier <= 2 ? o.style % 4 : (tier === 3 ? 4 : 6) + o.style % 2;
  const metal = leg ? mix(METAL[3], col, 0.5) : METAL[tier], dark = shade(metal, -0.25);
  const guard = tier >= 3 ? GOLD : tier === 2 ? '#a8894a' : '#4d4238', grip = o.acc ? shade(o.acc, -0.2) : WOOD, s = WEAPON_SIZE[tier];
  const aura = () => { if (leg) glowOn(col, 9 + Math.sin(t * 3 + seed) * 4); else if (tier === 3) glowOn(col, 5); };
  const gem = (x, y, r) => { if (tier < 2) return; if (tier >= 3) glowOn(col, leg ? 8 : 3); ctx.fillStyle = col; circle(x, y, tier === 2 ? r * 0.8 : r); glowOff(); ctx.fillStyle = '#fff'; circle(x - r * 0.3, y - r * 0.3, r * 0.32); };
  const lit = fn => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowOn(col, 8); fn(); ctx.restore(); glowOff(); };   // glowing inlays
  const wrap = (y, h) => { if (o.acc) { ctx.fillStyle = o.acc; ctx.fillRect(-2, y, 4, h); } };
  const curve = pts => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); };
  ctx.save(); ctx.scale(s, s); ctx.lineCap = 'round';
  if (type === 'sword') {
    if (tier === 0) {
      ctx.fillStyle = PALE_WOOD; poly([-2.2, 0, -2.2, -24, 0, -28, 2.2, -24, 2.2, 0]);
      ctx.fillStyle = WOOD; ctx.fillRect(-5.5, -2, 11, 2.6); ctx.fillRect(-1.5, 0.6, 3, 7); ctx.fillRect(-2.2, -15, 2, 1); ctx.fillRect(0.4, -9, 1.8, 1);
    } else {
      let len = 32, gw = 7;   // where the fuller ends, and half the width of the guard
      aura(); ctx.fillStyle = metal;
      if (sh === 0) poly([-2.5, 0, -2.5, -32, 0, -38, 2.5, -32, 2.5, 0]);                                                   // shortsword
      else if (sh === 1) { curve([-2.4, 0, -3.5, -22, 5.5, -39, 5.5, -18, 2.4, 0]); ctx.closePath(); ctx.fill(); len = 0; }   // scimitar
      else if (sh === 2) { poly([-4, 0, -4, -29, 0, -35, 4, -29, 4, 0]); len = 30; gw = 8.5; }                              // broadsword
      else if (sh === 3) { poly([-1.2, 0, -1.2, -38, 0, -43, 1.2, -38, 1.2, 0]); len = 0; gw = 5; }                         // rapier
      else if (sh === 4) { poly([-2.5, 0, -2.5, -14, -5, -30, 0, -44, 5, -30, 2.5, -14, 2.5, 0]); len = 38; gw = 9; }       // runeblade
      else if (sh === 5) { poly([-3, 0, -5, -7, -2.6, -13, -4.6, -20, -2.4, -26, -4, -33, 0, -44, 4, -33, 2.4, -26, 4.6, -20, 2.6, -13, 5, -7, 3, 0]); len = 38; gw = 9; }   // flamberge
      else if (sh === 6) { poly([-4, 0, -4.5, -30, -7.5, -36, -3, -38, 0, -51, 3, -38, 7.5, -36, 4.5, -30, 4, 0]); len = 45; gw = 10.5; }   // kingsblade
      else { poly([-3.6, 0, -4.2, -34, -6.5, -48, -1.6, -39, 0, -30, 1.6, -39, 6.5, -48, 4.2, -34, 3.6, 0]); len = 29; gw = 10.5; }        // soulreaver
      glowOff();
      if (tier >= 3) lit(() => { ctx.fillStyle = leg ? '#ffffff' : col; ctx.fillRect(-0.8, -len + 4, 1.6, len - 9); if (!leg) for (let i = 0; i < 3; i++) ctx.fillRect(-2, -12 - i * 8, 4, 1.2); });
      else if (tier === 2 && len) { ctx.fillStyle = dark; ctx.fillRect(-0.6, -len + 3, 1.2, len - 6); }
      ctx.fillStyle = guard;
      if (sh === 3) { ctx.fillRect(-gw, -2, gw * 2, 2.4); ctx.strokeStyle = guard; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0.5, 3.5, 5.5, -1.3, 1.5); ctx.stroke(); }
      else if (tier >= 3) poly([-gw, -6, -gw + 3.5, -2, gw - 3.5, -2, gw, -6, gw - 1.5, 1.4, -gw + 1.5, 1.4]);
      else ctx.fillRect(-gw, -2, gw * 2, 3);
      ctx.fillStyle = grip; ctx.fillRect(-1.5, 1, 3, 8);
      if (tier >= 2) { ctx.fillStyle = guard; circle(0, 10, 2.2); }
      if (tier >= 3) gem(0, -0.5, 2.1); else gem(0, 10, 1.5);
      if (sh === 6) lit(() => { ctx.fillStyle = col; for (const sx of [-1, 1]) { const y = -31 + Math.sin(t * 2.2 + seed + sx) * 2.5; poly([sx * 11, y - 5, sx * 13, y, sx * 11, y + 5, sx * 9, y]); } });
      if (leg) sparkle(o.fx, 0, -4, 14, 46, 7, t, seed);
    }
  } else if (type === 'axe') {
    ctx.fillStyle = WOOD; ctx.fillRect(-1.5, tier ? -32 : -26, 3, tier ? 42 : 36);
    if (tier === 0) {
      ctx.fillStyle = METAL[0]; poly([0, -27, 11, -24, 12, -15, 1, -17]);
      ctx.fillStyle = ROPE; ctx.fillRect(-2.5, -23, 5, 2); ctx.fillRect(-2.5, -19.5, 5, 2);
    } else {
      wrap(1, 2.2); wrap(5.5, 2.2);
      const head = (sx, w, lo) => { curve([sx, -33, sx * w, -30, sx * (w - 3), lo]); ctx.lineTo(sx, -19); ctx.closePath(); ctx.fill(); };
      aura(); ctx.fillStyle = metal;
      if (sh === 0) head(1, 13, -15);                                                                    // hatchet
      else if (sh === 1) head(1, 19, -10);                                                               // battleaxe
      else if (sh === 2) { head(1, 14, -14); head(-1, 14, -14); }                                        // twinaxe
      else if (sh === 3) poly([1, -35, 13, -35, 14.5, -16, 1, -18]);                                     // cleaver
      else if (sh === 4) {                                                                               // moonaxe
        for (const sx of [-1, 1]) { curve([sx * 1.5, -37, sx * 23, -40, sx * 17, -11, sx * 12, -24, sx * 1.5, -20]); ctx.closePath(); ctx.fill(); }
        poly([-2.2, -34, 0, -45, 2.2, -34]);
      } else if (sh === 5) { poly([1, -36, 10, -41, 17, -33, 13, -30, 18.5, -24, 13, -20, 16, -12, 1, -18]); poly([-1, -31, -10, -27, -1, -23]); }   // reaver
      else if (sh === 6) {                                                                               // worldsplitter
        for (const sx of [-1, 1]) poly([sx * 1.5, -38, sx * 12, -45, sx * 21, -34, sx * 19, -18, sx * 11, -9, sx * 13, -22, sx * 1.5, -20]);
        poly([-2.6, -36, 0, -51, 2.6, -36]);
      } else { poly([1, -40, 14, -45, 22.5, -30, 20, -14, 10, -7, 1, -16]); poly([-1, -37, -10, -41, -7, -30, -1, -28]); }   // doomaxe
      glowOff();
      if (sh === 3) { ctx.fillStyle = shade(metal, -0.5); circle(10, -31, 1.6); }
      if (sh === 7) lit(() => { ctx.fillStyle = col; circle(11, -28, 3); circle(15, -18, 1.8); });
      if (sh === 6) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 1.4; for (const sx of [-1, 1]) line([sx * 12, -45, sx * 21, -34, sx * 19, -18, sx * 11, -9]); });
      if (tier >= 2) { ctx.fillStyle = guard; ctx.fillRect(-2.5, -28, 5, 4.5); }
      gem(0, -25.8, 2.2);
      if (leg) sparkle(o.fx, sh === 7 ? 9 : 0, -8, sh === 7 ? 26 : 40, 38, 7, t, seed);
    }
  } else if (type === 'mace') {
    if (tier === 0) {
      ctx.fillStyle = WOOD; poly([-1.6, 10, -2.2, -14, -5.5, -27, -3, -33, 3.5, -33, 5.5, -26, 2.2, -14, 1.6, 10]);
      ctx.fillStyle = shade(WOOD, -0.35); circle(-1.5, -25, 1.4); circle(2, -19, 1.1);
    } else {
      ctx.fillStyle = WOOD; ctx.fillRect(-1.5, -28, 3, 38); wrap(1, 2.2); wrap(5.5, 2.2);
      let gy = -33.5;
      aura(); ctx.fillStyle = metal;
      if (sh === 0) circle(0, -33, 6.8);                                                                 // cudgel
      else if (sh === 1) { rr(-8.5, -40, 17, 13, 3); ctx.fill(); }                                       // warhammer
      else if (sh === 2) { ctx.fillRect(-2.6, -44, 5.2, 18); for (const sx of [-1, 1]) { poly([sx * 2, -43, sx * 9.5, -38, sx * 2, -35]); poly([sx * 2, -35.5, sx * 9.5, -30.5, sx * 2, -27]); } gy = -35; }   // flanged mace
      else if (sh === 3) { circle(0, -34, 5.6); rays(0, -34, 4.6, 11, 8, 0.39, 1.8); gy = -34; }           // morningstar
      else if (sh === 4) { rr(-11, -44, 22, 16, 2); ctx.fill(); for (const sx of [-1, 1]) poly([sx * 11, -44, sx * 16, -36, sx * 11, -28]); poly([-3, -44, 0, -51, 3, -44]); gy = -36; }   // great maul
      else if (sh === 5) {                                                                               // scepter
        ctx.strokeStyle = guard; ctx.lineWidth = 2; for (const sx of [-1, 1]) { curve([sx * 1.5, -27, sx * 10, -31, sx * 4.5, -43]); ctx.stroke(); }
        poly([-1.6, -42, 0, -50, 1.6, -42]); gy = -36;
      } else if (sh === 6) { rr(-13, -46, 11.5, 18, 2); ctx.fill(); rr(1.5, -46, 11.5, 18, 2); ctx.fill(); gy = 0; }   // earthshaker
      else { circle(0, -36, 6.5); gy = 0; }                                                              // sunmace
      glowOff();
      if (sh === 4) { ctx.fillStyle = guard; ctx.fillRect(-8, -44, 2.5, 16); ctx.fillRect(5.5, -44, 2.5, 16); }
      if (sh === 6) lit(() => { ctx.fillStyle = '#ffffff'; ctx.fillRect(-1.5, -46, 3, 18); ctx.fillStyle = col; for (let i = 0; i < 3; i++) { const a = t * 1.3 + seed + i * TAU / 3; ctx.fillRect(Math.cos(a) * 17 - 1.5, -37 + Math.sin(a) * 9 - 1.5, 3, 3); } });
      if (sh === 7) lit(() => { ctx.fillStyle = col; rays(0, -36, 7.5, 14.5, 8, t * 0.8 + seed, 1.7); ctx.fillStyle = '#ffffff'; circle(0, -36, 3.6); });
      if (tier >= 2) { ctx.fillStyle = guard; ctx.fillRect(-2.5, -27, 5, 2.6); if (sh <= 1) ctx.fillRect(sh ? -8.5 : -6.5, -35, sh ? 17 : 13, 2.6); }
      if (gy) gem(0, gy, sh === 5 ? 4 : 2.4);
      if (leg) sparkle(o.fx, 0, -22, 30, 32, 7, t, seed);
    }
  } else if (type === 'dagger') {
    if (tier === 0) { ctx.fillStyle = '#9a6b4a'; poly([-1.6, 0, -1.6, -10, 0.6, -13, 1.6, -9, 1.6, 0]); ctx.fillStyle = ROPE; ctx.fillRect(-2, 0, 4, 6); }
    else {
      aura(); ctx.fillStyle = metal;
      if (sh === 0) poly([-2, 0, -2, -14, 0, -19, 2, -14, 2, 0]);                                                            // dirk
      else if (sh === 1) poly([-2, 0, -3.2, -5, -1.2, -9, -3, -13, -1, -17, 0, -22, 1, -17, 3, -13, 1.2, -9, 3.2, -5, 2, 0]);   // kris
      else if (sh === 2) { curve([-2, 0, -3, -12, 5.5, -20, 3, -9, 2, 0]); ctx.closePath(); ctx.fill(); }                       // sickle
      else if (sh === 3) poly([-1.1, 0, -1.1, -20, 0, -25, 1.1, -20, 1.1, 0]);                                               // stiletto
      else if (sh === 4) { curve([-2.6, 0, -4, -14, 4.5, -26]); ctx.lineTo(3, -19.5); ctx.lineTo(4.8, -17.5); ctx.lineTo(2.8, -13); ctx.lineTo(4.2, -11); ctx.lineTo(2.6, 0); ctx.closePath(); ctx.fill(); }   // fang
      else if (sh === 5) poly([-3.2, 0, -3.2, -18, -1.2, -25, -0.7, -9, 0.7, -9, 1.2, -25, 3.2, -18, 3.2, 0]);               // splitblade
      else if (sh === 6) { ctx.save(); ctx.globalAlpha *= 0.85; poly([-2.6, 0, -4.5, -12, -1, -28, 4, -17, 2.6, 0]); ctx.restore(); }   // glass shard
      else { curve([-2.2, 0, -11, -16, 3.5, -29, -2.5, -15, 2.2, 0]); ctx.closePath(); ctx.fill(); }                           // moonblade
      glowOff();
      if (sh === 6) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; line([-1, -28, -0.4, -11, 2.6, 0]); line([-0.4, -11, -4.5, -12]); }
      if (tier === 3) lit(() => { ctx.fillStyle = col; ctx.fillRect(-0.6, -15, 1.2, 11); });
      ctx.fillStyle = guard; ctx.fillRect(sh === 3 ? -3.5 : -5, -1, sh === 3 ? 7 : 10, 3); ctx.fillStyle = grip; ctx.fillRect(-1.3, 2, 2.6, 5);
      gem(0, 0.5, 1.6);
      if (leg) sparkle(o.fx, 0, -2, 10, 28, 4, t, seed + 3);
    }
  } else if (type === 'staff') {
    if (tier === 0) {
      ctx.strokeStyle = WOOD; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, 18); ctx.quadraticCurveTo(2.5, -5, -0.5, -22); ctx.quadraticCurveTo(-1, -31, 3, -38); ctx.moveTo(-0.6, -25); ctx.lineTo(-6, -33); ctx.stroke();
      ctx.fillStyle = '#6a8f3a'; oval(-7, -34.5, 2.6, 1.5);
    } else {
      ctx.fillStyle = WOOD; ctx.fillRect(-1.5, -46, 3, 64); wrap(-4, 7);
      if (tier >= 2) { ctx.fillStyle = guard; ctx.fillRect(-2.2, -44, 4.4, 3); ctx.fillRect(-2.2, 8, 4.4, 2.5); }
      const orbCol = tier === 1 ? mix(K.color, '#77777a', 0.55) : col;
      const orb = (x, y, r) => { if (tier >= 2) glowOn(orbCol, leg ? 16 : 9); ctx.fillStyle = orbCol; circle(x, y, r); glowOff(); if (tier >= 2) { ctx.fillStyle = 'rgba(255,255,255,.75)'; circle(x - r * 0.3, y - r * 0.3, r * 0.3); } };
      ctx.strokeStyle = tier >= 3 ? guard : WOOD; ctx.lineWidth = tier >= 3 ? 1.9 : 2.6;
      if (sh === 0) { if (tier === 1) { ctx.fillStyle = orbCol; poly([0, -54, 3.4, -49.5, 0, -45, -3.4, -49.5]); } else orb(0, -50, 5); }   // staff
      else if (sh === 1) { curve([0, -44, -1, -60, 8, -58, 14, -55, 9, -49]); ctx.stroke(); orb(9, -45.5, tier === 1 ? 2.4 : 3.2); }           // crook
      else if (sh === 2) { for (const sx of [-1, 1]) { curve([0, -42, sx * 7, -46, sx * 6.5, -58]); ctx.stroke(); } orb(0, -52, tier === 1 ? 3.2 : 4.2); }   // forked staff
      else if (sh === 3) {                                                                                                                  // totem
        ctx.fillStyle = PALE_WOOD; rr(-4.6, -59, 9.2, 15, 2); ctx.fill();
        ctx.fillStyle = shade(WOOD, -0.3); circle(-1.9, -54, 1.2); circle(1.9, -54, 1.2); ctx.fillRect(-2.4, -49.5, 4.8, 1.4);
        ctx.fillStyle = o.acc || '#e2572b'; ctx.save(); ctx.translate(-4.5, -43); ctx.rotate(0.5); oval(0, 4.5, 1.9, 5.5); ctx.restore();
        ctx.fillStyle = '#f0f0f0'; ctx.save(); ctx.translate(4.5, -43); ctx.rotate(-0.5); oval(0, 4.5, 1.9, 5.5); ctx.restore();
        orb(0, -62, tier === 1 ? 2.4 : 3.2);
      } else if (sh === 4) { ctx.lineWidth = 2.2; for (const sx of [-1, 1]) { curve([sx * 1.5, -45, sx * 11, -48, sx * 7, -61]); ctx.stroke(); } orb(0, -52, 6); }   // moonstaff
      else if (sh === 5) { ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(0, -65); ctx.lineTo(8, -54); ctx.lineTo(0, -43); ctx.lineTo(-8, -54); ctx.closePath(); ctx.stroke(); orb(0, -54, 4.4); }   // lantern staff
      else if (sh === 6) {                                                                                                                  // starcaller
        for (const sx of [-1, 1]) { curve([sx * 1.5, -45, sx * 7, -46, sx * 5.5, -52]); ctx.stroke(); }
        const by = Math.sin(t * 2 + seed) * 2;
        glowOn(col, 16); ctx.fillStyle = mix('#ffffff', col, 0.45); poly([0, -73 + by, 5.5, -61 + by, 0, -52 + by, -5.5, -61 + by]); glowOff();
        ctx.fillStyle = '#ffffff'; poly([0, -73 + by, 1.6, -61 + by, 0, -52 + by, -1.2, -61 + by]);
        lit(() => { ctx.fillStyle = col; for (let i = 0; i < 3; i++) { const a = t * 1.6 + seed + i * TAU / 3, x = Math.cos(a) * 12, y = -61 + by + Math.sin(a) * 4.5; poly([x, y - 3, x + 1.5, y, x, y + 3, x - 1.5, y]); } });
      } else {                                                                                                                              // sunspire
        ctx.lineWidth = 2.2; for (const sx of [-1, 1]) { curve([sx * 1.5, -45, sx * 14, -48, sx * 10, -66]); ctx.stroke(); }
        lit(() => { ctx.fillStyle = col; rays(0, -56, 7.5, 14, 8, t * 0.7 + seed, 1.6); }); orb(0, -56, 6.5);
      }
      if (leg) sparkle(o.fx, 0, -44, 26, 34, 7, t, seed);
    }
  } else if (type === 'bow') {
    // the grip is at (10, -4); the string runs between the two tips
    const big = sh === 1 || sh >= 4, r = sh === 0 ? 20 : sh === 2 ? 24 : 26, a = sh === 2 ? 0.85 : 1.05, cx = 10 - r, cy = -4;
    let tx = cx + r * Math.cos(a), ty = r * Math.sin(a);
    const wood = tier === 0 ? PALE_WOOD : sh === 3 ? '#d8cbb2' : sh === 5 ? '#3b2e25' : WOOD;
    aura(); ctx.strokeStyle = sh === 6 ? col : wood; ctx.lineWidth = [2, 3, 3.5, 3.8, 4][tier] + (sh === 3 ? 1.2 : 0);
    if (sh === 4 || sh === 7) {   // wingbow and wyrmbow: the limbs are blades
      ctx.fillStyle = sh === 7 ? mix('#2a2630', col, 0.55) : metal; ty = sh === 7 ? 27 : 24; tx = sh === 7 ? -9 : -5;
      for (const sy of [-1, 1]) {
        if (sh === 4) poly([8.5, cy, 13, cy + sy * 8, 7, cy + sy * 19, tx, cy + sy * ty, 2, cy + sy * 16, 7.5, cy + sy * 7]);
        else poly([8.5, cy, 14, cy + sy * 9, 9, cy + sy * 14, 11, cy + sy * 20, 3, cy + sy * 21, 2, cy + sy * 26, tx, cy + sy * ty, 0, cy + sy * 15, 7, cy + sy * 6]);
      }
    } else {
      ctx.beginPath(); ctx.arc(cx, cy, r, -a, a); ctx.stroke();
      if (sh === 2) for (const sy of [-1, 1]) { curve([tx, cy + sy * ty, tx + 1, cy + sy * (ty + 5), tx + 7, cy + sy * (ty + 6)]); ctx.stroke(); }
    }
    glowOff();
    if (sh === 2) { tx += 7; ty += 6; }
    if (sh === 3) { ctx.strokeStyle = o.acc || LEATHER; ctx.lineWidth = 5.4; for (const q of [-0.7, -0.35, 0.35, 0.7]) { ctx.beginPath(); ctx.arc(cx, cy, r, q - 0.05, q + 0.05); ctx.stroke(); } }
    if (sh === 5) { ctx.fillStyle = GOLD; for (const q of [-0.85, -0.5, 0.5, 0.85]) { const c = Math.cos(q), s2 = Math.sin(q); poly([cx + c * r - s2 * 2, cy + s2 * r + c * 2, cx + c * (r + 7), cy + s2 * (r + 7), cx + c * r + s2 * 2, cy + s2 * r - c * 2]); } }
    if (sh === 7) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 1.2; for (const sy of [-1, 1]) line([8.5, cy, 9, cy + sy * 14, 3, cy + sy * 21, tx, cy + sy * ty]); });
    if (tier >= 2 && sh !== 4 && sh !== 7) { ctx.strokeStyle = o.acc && tier === 2 ? o.acc : guard; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.arc(cx, cy, r, -0.14, 0.14); ctx.stroke(); }
    if (tier >= 3 && sh !== 7) { ctx.strokeStyle = GOLD; ctx.lineWidth = 3; line([tx, cy - ty, tx + 4, cy - ty - 4]); line([tx, cy + ty, tx + 4, cy + ty + 4]); }
    if (leg) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 1.3; line([tx, cy - ty, tx, cy + ty]); if (sh === 6) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; line([tx, cy, 17, cy]); ctx.fillStyle = '#ffffff'; poly([15, cy - 3, 21, cy, 15, cy + 3]); } });
    else { ctx.strokeStyle = tier ? '#ddd' : '#a39a86'; ctx.lineWidth = 1; line([tx, cy - ty, tx, cy + ty]); }
    gem(10.5, cy, big ? 2 : 1.7);
    if (leg) sparkle(o.fx, 2, cy + ty, 20, ty * 2, 7, t, seed);
  }
  glowOff(); ctx.restore();
}

// A trinket circles its hero. Ten shapes: four for uncommon and rare, three for epics, three for legendaries.
function drawTrinket(x, y, o, t, seed) {
  const tier = o.tier, col = o.col, leg = tier === 4, r = [0, 2.3, 2.8, 3.6, 4.2][tier];
  const sh = tier <= 2 ? o.style % 4 : (tier === 3 ? 4 : 7) + o.style % 3;
  ctx.save(); ctx.translate(x, y);
  glowOn(col, 4 + tier * 2 + (leg ? Math.sin(t * 4 + seed) * 3 : 0)); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1.3;
  if (sh === 0) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.fillStyle = '#ffffff'; circle(0, -r, 1); }                 // signet
  else if (sh === 1) poly([0, -r * 1.3, r, 0, 0, r * 1.3, -r, 0]);                                                                       // amulet
  else if (sh === 2) { ctx.fillStyle = '#efe6cf'; poly([-r * 0.7, -r, r * 0.7, -r, r * 0.2, r * 1.5]); }                                   // fang
  else if (sh === 3) { ctx.fillStyle = GOLD; circle(0, 0, r); ctx.fillStyle = shade(GOLD, -0.3); circle(0, 0, r * 0.45); }                // coin
  else if (sh === 4) rays(0, 0, r * 0.45, r * 1.25, 5, t * 1.2 + seed, r * 0.5);                                                          // star charm
  else if (sh === 5) { oval(0, 0, r * 1.3, r * 0.8); ctx.fillStyle = '#1b1b1b'; circle(0, 0, r * 0.45); }                                 // watching eye
  else if (sh === 6) { ctx.beginPath(); ctx.arc(0, 0, r, 0.6, TAU - 0.6); ctx.quadraticCurveTo(-r * 0.2, 0, r * Math.cos(0.6), r * Math.sin(0.6)); ctx.fill(); }   // crescent
  else if (sh === 7) { circle(0, 0, r * 0.8); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.5, 0.4, 0, TAU); ctx.stroke(); }             // ringed orb
  else if (sh === 8) { rays(0, 0, r * 0.7, r * 1.5, 8, t + seed, r * 0.25); ctx.fillStyle = '#ffffff'; circle(0, 0, r * 0.6); }           // sunstone
  else for (let i = 0; i < 3; i++) circle(Math.cos(t * 3 + i * TAU / 3) * r, Math.sin(t * 3 + i * TAU / 3) * r, r * 0.42);                // soulstones
  glowOff(); ctx.restore();
}

// A pet beside its hero. it is the pet item, x where it stands (its near edge), shY the hero's shoulder height: the
// flying ones hover there. It grows with its rarity (n = 1 uncommon … 5 mythic): rare pets wear a collar, epic ones
// stand in a pool of light, legendary and mythic ones glow and shed sparks. p.petAct (1 → 0) is a leap as it acts.
const PET_SIZE = [0, 1.15, 1.25, 1.38, 1.55, 1.72], PET_FLY = { owl: 4, bat: 6, dragon: 8, wisp: 8, phoenix: 4 };
function drawPet(it, x, t, seed, p, shY) {
  const P = it && PET_DATA[it.type], n = P ? RARITY_KEYS.indexOf(it.rarity) + 1 : 0, C = n ? P.cols[n - 1] : null; if (!C) return;
  const [main, alt, glow] = C, kind = it.type, sc = PET_SIZE[n], fly = PET_FLY[kind], act = p.petAct || 0, ga = ctx.globalAlpha;
  const hop = p.moving && !fly ? Math.abs(Math.sin(t * 9 + seed + 1)) * 3 : 0, blink = Math.sin(t * 1.3 + seed) > 0.97;
  const dark = shade(main, -0.35), lite = shade(main, 0.35), eye = n >= 3 ? glow : '#1b1b1b';
  const collar = (cx, cy, w) => { if (n < 2) return; ctx.fillStyle = n >= 4 ? GOLD : glow; ctx.fillRect(cx, cy, w, 1.6); ctx.fillStyle = n >= 4 ? glow : GOLD; circle(cx + w * 0.6, cy + 2, 1.2); };
  ctx.save(); ctx.translate(x - 12.5 * sc, 0); ctx.scale(sc, sc);
  if (n >= 3) {   // light on the ground
    ctx.save(); ctx.globalAlpha = ga * (0.2 + 0.07 * Math.sin(t * 2.4 + seed)) * (n >= 4 ? 1.5 : 1); ctx.fillStyle = glow; oval(0, 0, 12 + n, 3); ctx.restore();
  }
  ctx.translate(Math.sin(act * Math.PI) * 4, -hop - Math.sin(act * Math.PI) * 9 + (fly ? shY / sc + fly + Math.sin(t * 2.4 + seed) * 2 : 0)); ctx.lineCap = 'round';
  if (n >= 4) glowOn(glow, 7 + Math.sin(t * 3 + seed) * 2 + act * 10);
  if (kind === 'cat') {
    const tail = Math.sin(t * 3 + seed) * 3;
    ctx.strokeStyle = main; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.quadraticCurveTo(-12, -8, -10 + tail, -15); ctx.stroke();
    if (n >= 4) { ctx.fillStyle = alt; circle(-10 + tail, -15, 2.2); circle(6, -9.5, 6.4); }   // a lion's tuft and mane
    ctx.fillStyle = main; oval(0, -4.5, 7, 4.5); ctx.fillRect(-5, -3, 2.4, 3); ctx.fillRect(3, -3, 2.4, 3); glowOff();
    ctx.fillStyle = alt; oval(1, -2.6, 4, 1.8); if (n < 4) for (const s of [-3.5, -0.5, 2.5]) ctx.fillRect(s, -8.6, 1, 3);
    ctx.fillStyle = main; circle(6.5, -9.5, 4.3); poly([3.2, -12, 4, -16.5, 6.6, -13]); poly([7, -13.2, 9.6, -16.5, 10, -11.8]);
    ctx.fillStyle = alt; oval(8.6, -8, 2, 1.4); ctx.fillStyle = '#e8788a'; circle(10, -8.8, 0.6);
    if (n === 5) { ctx.fillStyle = '#ffffff'; poly([7.6, -7.4, 8.1, -3.4, 8.7, -7.4]); poly([9.3, -7.4, 9.8, -3.8, 10.3, -7.6]); }
    collar(2.8, -6.4, 5.2);
    if (!blink) { ctx.fillStyle = glow; circle(5.6, -10.2, 1.1); circle(8.8, -10.2, 1.1); ctx.fillStyle = '#1b1b1b'; ctx.fillRect(5.5, -11, 0.5, 1.6); ctx.fillRect(8.7, -11, 0.5, 1.6); }
  } else if (kind === 'dog' || kind === 'wolf') {
    const wolf = kind === 'wolf', wag = Math.sin(t * (wolf ? 4 : 9) + seed) * 2.5, up = wolf && act > 0.15;   // the wolf throws its head back to howl
    ctx.strokeStyle = main; ctx.lineWidth = wolf ? 3.6 : 2.6; line([-7, -7, wolf ? -13 : -10 + wag, wolf ? -5 + wag * 0.5 : -13]);
    if (!wolf && n === 5) { ctx.fillStyle = glow; for (const [fx, fh] of [[-6, 4], [-3, 5.5], [0, 5], [3, 4]]) poly([fx - 1.6, -9.5, fx + Math.sin(t * 8 + fx) * 1.2, -9.5 - fh - Math.sin(t * 11 + fx) * 1.4, fx + 1.6, -9.5]); }
    ctx.fillStyle = main; rr(-8, -10, 15, 7, 3); ctx.fill(); ctx.fillRect(-6.5, -4, 2.7, 4); ctx.fillRect(3, -4, 2.7, 4); glowOff();
    ctx.fillStyle = alt; oval(0.5, -4.2, 5, 1.6); if (wolf) poly([3, -10.5, 8, -9, 5, -4]);
    ctx.save(); ctx.translate(8, -12); if (up) ctx.rotate(-0.75);
    ctx.fillStyle = main; circle(0, 0, 4.8);
    if (wolf) { poly([-4, -2.6, -3.4, -9, 0, -4.2]); poly([0.4, -4.2, 3, -9, 4.2, -2.2]); }
    ctx.fillStyle = alt; rr(1.5, -0.5, 6, 4, 1.8); ctx.fill();
    if (!wolf) { ctx.fillStyle = dark; oval(-3.2, 1, 2, 4); }
    ctx.fillStyle = '#1b1b1b'; circle(7, 0.1, 1.1); ctx.fillStyle = eye; if (!blink) circle(1.4, -1.5, 1);
    ctx.restore(); collar(4.4, -8.2, 5.6);
    if (!wolf && n >= 3) { ctx.fillStyle = METAL[4]; for (const s of [5, 7, 9]) poly([s - 0.8, -6.6, s, -4.4, s + 0.8, -6.6]); }   // spikes on its collar
    if (up) { ctx.strokeStyle = glow; ctx.lineWidth = 1.2; for (const r of [5, 9, 13]) { ctx.globalAlpha = ga * act * (1 - r / 18); ctx.beginPath(); ctx.arc(13, -20, r, -1.5, 0.2); ctx.stroke(); } ctx.globalAlpha = ga; }
  } else if (kind === 'rabbit') {
    const tw = Math.sin(t * 6 + seed) * 0.12;
    ctx.fillStyle = main; oval(0, -4.6, 6.5, 4.8); ctx.fillRect(-4.5, -2.5, 2.4, 2.6); ctx.fillRect(2.6, -2.5, 2.4, 2.6); circle(6, -10.5, 4.2); glowOff();
    ctx.fillStyle = alt; circle(-6.4, -4.6, 2.4); oval(1.5, -2.8, 3.4, 1.8);
    for (const [ex, rot] of [[4.6, -0.18 + tw - act * 0.5], [7.6, 0.12 + tw - act * 0.5]]) { ctx.save(); ctx.translate(ex, -13.5); ctx.rotate(rot); ctx.fillStyle = main; oval(0, -5, 1.8, 5.6); ctx.fillStyle = alt; oval(0, -5, 0.8, 3.8); if (n >= 4) { ctx.fillStyle = glow; circle(0, -10, 1.1); } ctx.restore(); }
    collar(3, -7.2, 5.6);
    if (n === 5) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(-0.5, -5, 3.2, 0, TAU); ctx.stroke(); line([-0.5, -5, -0.5 + Math.cos(t * 2) * 2.4, -5 + Math.sin(t * 2) * 2.4]); line([-0.5, -5, -0.5, -7]); }   // a clock on its side
    ctx.fillStyle = eye; if (!blink) circle(7.4, -11, 1); ctx.fillStyle = '#f08a9a'; circle(10, -10, 0.8);
  } else if (kind === 'turtle') {
    const peek = Math.sin(t * 1.6 + seed) * 0.8;
    ctx.fillStyle = main; oval(-5.5, -1.6, 2.2, 1.8); oval(5, -1.6, 2.2, 1.8); poly([-8, -3, -12, -1.4, -8, -1]); oval(10.4 + peek, -5.6, 3.6, 3); ctx.fillRect(6, -5.6, 4 + peek, 3);
    ctx.fillStyle = alt; ctx.beginPath(); ctx.ellipse(0, -2.4, 9, 9, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); glowOff();
    ctx.fillStyle = shade(alt, 0.3); poly([-3, -5, -1.6, -9, 1.6, -9, 3, -5, 0, -3.4]); poly([-7.4, -4, -5.8, -7.6, -3.8, -5, -5, -3]); poly([7.4, -4, 5.8, -7.6, 3.8, -5, 5, -3]);
    ctx.fillStyle = shade(alt, -0.3); rr(-9.4, -3.6, 18.8, 1.8, 0.9); ctx.fill();
    if (n === 2) { ctx.fillStyle = '#7fd43a'; for (const [mx, my] of [[-4, -10], [0, -11.4], [4, -10]]) circle(mx, my, 1.7); }   // moss
    if (n >= 3) {   // crystals
      ctx.fillStyle = glow; if (n >= 4) glowOn(glow, 6);
      for (const [gx, gh] of [[-4.4, 4.5], [0, 7], [4.4, 4.5]]) { const gy = -10.4 + Math.abs(gx) * 0.35; poly([gx - 1.8, gy + 1, gx, gy - gh, gx + 1.8, gy + 1]); }
      glowOff(); ctx.fillStyle = 'rgba(255,255,255,.6)'; poly([-0.8, -10.4, 0, -16.4, 0.1, -10.4]);
    }
    ctx.fillStyle = eye; if (!blink) circle(11.8 + peek, -6.4, 0.9);
  } else if (kind === 'frog') {
    const br = Math.sin(t * 3 + seed) * 0.6;
    ctx.fillStyle = dark; oval(-5.5, -1.6, 3.2, 1.9); oval(5.5, -1.6, 3.2, 1.9);
    ctx.fillStyle = main; oval(0, -4.4, 7.2, 4.6 + br * 0.4); circle(-3, -8.6, 2.7); circle(3.6, -8.6, 2.7); glowOff();
    ctx.fillStyle = alt; oval(0.5, -2.6, 4.6, 2.2 + br);
    ctx.fillStyle = '#fff'; circle(-3, -9, 1.8); circle(3.6, -9, 1.8); ctx.fillStyle = '#1b1b1b'; if (!blink) { circle(-2.6, -9, 0.9); circle(4, -9, 0.9); }
    ctx.fillStyle = n >= 2 ? glow : lite; circle(-4.8, -4.8, 0.9); circle(-1.6, -6.2, 0.8); circle(5.2, -5, 0.8);
    if (n >= 4) { ctx.fillStyle = GOLD; poly([-3.4, -10.8, -3.8, -15, -1.6, -12.8, 0.3, -16, 2.2, -12.8, 4.4, -15, 4, -10.8]); ctx.fillStyle = glow; circle(0.3, -12.2, 0.9); }   // a crown
  } else if (kind === 'slime') {
    const sq = Math.sin(t * 4 + seed) * 0.9 - act * 2;
    ctx.save(); ctx.globalAlpha *= 0.88; ctx.fillStyle = main; ctx.beginPath(); ctx.ellipse(0, 0, 8 + sq, 9 - sq, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); glowOff();
    if (n >= 3) { ctx.fillStyle = glow; for (let i = 0; i < 4; i++) circle(Math.sin(i * 2.4 + seed) * 4.6, -1.6 - ((t * 1.6 + i * 1.7) % 5), 0.8); }   // bubbles rising inside
    ctx.restore();
    ctx.fillStyle = alt; oval(-3.5, -5.5, 1.9, 1.3); ctx.fillStyle = '#1b1b1b'; if (!blink) { circle(1, -3.6, 1.1); circle(5, -3.6, 1.1); }
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(3, -2.6, 1.2, 0.2, 2.9); ctx.stroke();
    if (n >= 4) { const cy = -8.2 + sq; ctx.fillStyle = GOLD; poly([-4, cy, -4.6, cy - 5, -2, cy - 2.6, 0, cy - 6, 2, cy - 2.6, 4.6, cy - 5, 4, cy]); ctx.fillStyle = n === 5 ? '#ffffff' : '#e0305a'; circle(0, cy - 1.6, 1); }
  } else if (kind === 'owl') {
    const fl = Math.sin(t * 10 + seed) * 3;
    if (n >= 4) { ctx.strokeStyle = glow; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0.4, -12.5, 5, 1.7, 0, 0, TAU); ctx.stroke(); }   // a halo
    ctx.fillStyle = dark; poly([-4, -2, -13, -5 - fl, -5, 4]); poly([4, -2, 13, -5 - fl, 5, 4]);
    ctx.fillStyle = main; oval(0, 0, 5.5, 7); poly([-4.5, -5, -4.8, -9.5, -1.5, -6.2]); poly([4.5, -5, 4.8, -9.5, 1.5, -6.2]); glowOff();
    ctx.fillStyle = alt; oval(0.5, 2.5, 3.4, 3.6); ctx.fillStyle = main; for (const [vx, vy] of [[-1, 1.6], [1.8, 1.6], [0.4, 3.6]]) poly([vx - 0.9, vy, vx, vy + 1.3, vx + 0.9, vy]);
    ctx.fillStyle = n >= 3 ? glow : '#fff'; circle(-1.4, -2.4, 2.3); circle(3, -2.4, 2.3); ctx.fillStyle = '#1b1b1b'; if (!blink) { circle(-0.9, -2.4, 1); circle(3.5, -2.4, 1); }
    ctx.fillStyle = '#e8a23a'; poly([0, -0.8, 2, -0.8, 1.2, 1.4]);
    if (n === 5) { ctx.fillStyle = '#ffffff'; circle(0.8, -5.6, 1.5); ctx.fillStyle = glow; circle(0.8, -5.6, 0.8); }   // the third eye
  } else if (kind === 'bat') {
    const fl = Math.sin(t * 14 + seed) * 4;
    ctx.fillStyle = alt; poly([-3, -1, -14, -6 - fl, -11, 1, -7, -1 + fl * 0.3, -4, 3]); poly([3, -1, 14, -6 - fl, 11, 1, 7, -1 + fl * 0.3, 4, 3]);
    ctx.fillStyle = main; oval(0, 0, 4.4, 5.2); poly([-3.8, -3.5, -3.4, -9, -0.8, -4.6]); poly([3.8, -3.5, 3.4, -9, 0.8, -4.6]); glowOff();
    ctx.strokeStyle = shade(alt, 0.25); ctx.lineWidth = 0.7; line([-3, -1, -13, -5.6 - fl]); line([3, -1, 13, -5.6 - fl]);
    ctx.fillStyle = glow; if (!blink) { circle(-1.5, -1.2, 1.1); circle(1.9, -1.2, 1.1); }
    ctx.fillStyle = '#fff'; poly([-1, 1.6, -0.3, 3.8, 0.4, 1.6]); poly([0.6, 1.6, 1.2, 3.8, 1.9, 1.6]);
  } else if (kind === 'dragon') {
    const fl = Math.sin(t * 9 + seed) * 3.5;
    ctx.fillStyle = dark; poly([-2, -3, -12, -12 - fl, -10, -1, -5, -2 + fl * 0.3]); poly([2, -3, 10, -13 - fl, 8, -2]);
    ctx.strokeStyle = main; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-4, 2); ctx.quadraticCurveTo(-11, 5, -12, -1); ctx.stroke(); ctx.fillStyle = glow; poly([-14, -0.4, -12, -4.4, -10, -0.4]);
    ctx.fillStyle = main; oval(0, 0, 5.8, 4.8); circle(6, -4.6, 4); poly([8, -4.6, 13, -3.4, 8.4, -1.4]); glowOff();
    ctx.fillStyle = alt; oval(0.6, 1.6, 3.6, 2.4); ctx.fillStyle = GOLD; poly([4, -7.4, 4.4, -12, 6.4, -7.8]); poly([6.8, -7.8, 8.4, -11.6, 9, -7.2]);
    if (n === 5) { ctx.fillStyle = glow; for (const s of [-4, -1, 2]) poly([s - 1.2, -4, s, -7.4, s + 1.2, -4]); }
    ctx.fillStyle = n >= 4 ? '#fff6c2' : '#1b1b1b'; if (!blink) circle(7.2, -5.2, 1);
    if (act > 0.2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ga * act; ctx.fillStyle = glow; poly([13, -3.2, 25, -7, 23, -2.6, 26, 1.5]); ctx.fillStyle = '#fff6c2'; poly([13, -3.2, 20, -4.6, 19, -1]); ctx.restore(); }
  } else if (kind === 'wisp') {
    const fl = Math.sin(t * 7 + seed), r = 4.6 + fl * 0.4 + act * 1.5;
    ctx.save(); ctx.globalAlpha *= 0.35; ctx.fillStyle = main; circle(0, 0, r * 1.75); ctx.restore();
    ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(-r * 0.9, -6, -2 + fl * 1.6, -12.5); ctx.quadraticCurveTo(1.4, -9, 1.8, -7); ctx.quadraticCurveTo(r * 1.1, -4, r, 0); ctx.arc(0, 0, r, 0, Math.PI); ctx.fill(); glowOff();
    ctx.fillStyle = alt; oval(0.4, 0.4, r * 0.62, r * 0.7); ctx.fillStyle = '#2a2430'; if (!blink) { oval(-0.8, -0.2, 0.75, 1.15); oval(2.2, -0.2, 0.75, 1.15); }
    const m = n >= 4 ? 3 : n >= 2 ? 2 : 1; ctx.fillStyle = alt; for (let i = 0; i < m; i++) { const a = t * 2 + seed + i * TAU / m; circle(Math.cos(a) * 9, Math.sin(a) * 3.4, 1.1); }
  } else if (kind === 'mimic') {
    const jaw = Math.max(0, Math.sin(t * 2.2 + seed)) * 2.4 + act * 5 + 1.4;
    ctx.fillStyle = dark; rr(-8, -7.5, 16, 7.5, 1.5); ctx.fill(); ctx.fillStyle = main; rr(-7.4, -6.8, 14.8, 6, 1.2); ctx.fill(); glowOff();
    ctx.fillStyle = '#2a0d12'; ctx.fillRect(-7.4, -7.5 - jaw, 14.8, jaw + 0.5); ctx.fillStyle = '#ffd95a'; for (const [gx, gy] of [[-4, -7.6], [0, -8.2], [4, -7.6]]) oval(gx, gy, 2.2, 1.1);
    ctx.fillStyle = '#e8485a'; ctx.beginPath(); ctx.moveTo(1, -7.6); ctx.quadraticCurveTo(8, -9, 10 + Math.sin(t * 4), -4.6); ctx.quadraticCurveTo(8.4, -3, 7.6, -5.4); ctx.quadraticCurveTo(5, -7, 1, -6.6); ctx.fill();   // the tongue
    ctx.save(); ctx.translate(-8, -7.5 - jaw); ctx.rotate(-0.06 * jaw);
    ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -2.4); ctx.quadraticCurveTo(8, -8.6, 16, -2.4); ctx.lineTo(16, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(1, -0.8); ctx.lineTo(1, -2.4); ctx.quadraticCurveTo(8, -7.2, 15, -2.4); ctx.lineTo(15, -0.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fffbe8'; for (let i = 0; i < 5; i++) poly([1.4 + i * 2.8, 0, 2.8 + i * 2.8, 2.6, 4.2 + i * 2.8, 0]);
    ctx.fillStyle = n >= 3 ? glow : '#ffe14a'; if (!blink) { circle(5.4, -3.2, 1.3); circle(10.6, -3.2, 1.3); ctx.fillStyle = '#1b1b1b'; circle(5.8, -3.2, 0.6); circle(11, -3.2, 0.6); }
    ctx.restore();
    ctx.fillStyle = alt; ctx.fillRect(-5.8, -6.8, 1.6, 6); ctx.fillRect(4.2, -6.8, 1.6, 6); ctx.fillStyle = glow; rr(-1.6, -6, 3.2, 3, 0.8); ctx.fill();
  } else if (kind === 'phoenix') {
    const fl = Math.sin(t * 8 + seed) * 4;
    [shade(main, -0.25), main, alt].forEach((col, i) => { ctx.strokeStyle = col; ctx.lineWidth = 2.6 - i * 0.6; ctx.beginPath(); ctx.moveTo(-3, 2); ctx.quadraticCurveTo(-9, 4 + i, -13 + i * 2, 10 + Math.sin(t * 5 + i) * 2); ctx.stroke(); });   // the tail
    ctx.fillStyle = shade(main, -0.2); poly([-1, -3, -9, -13 - fl, -13, -9 - fl, -11, -5 - fl * 0.5, -8, -2, -3, 3]); poly([2, -3, 8, -14 - fl, 12, -10 - fl, 10, -5 - fl * 0.5, 5, 2]);
    ctx.fillStyle = alt; poly([-2, -2, -8.6, -9 - fl, -9.6, -5 - fl * 0.6, -4, 1.6]);
    ctx.fillStyle = main; oval(0.5, 0, 4.8, 5.6); circle(4.6, -6, 3.6); glowOff(); ctx.fillStyle = alt; oval(1.6, 1.2, 2.8, 3.6);
    ctx.fillStyle = glow; for (const [hx, hh] of [[2.6, 4], [4.4, 5.6], [6, 4]]) poly([hx - 1, -8.8, hx - 1.4 + Math.sin(t * 7 + hx), -8.8 - hh, hx + 1, -8.8]);   // the crest
    ctx.fillStyle = '#ffe9a8'; poly([7.6, -6.6, 11.4, -5.2, 7.4, -4.2]); ctx.fillStyle = '#1b1b1b'; if (!blink) circle(5.6, -6.6, 0.9);
  }
  glowOff();
  if (n >= 4) {   // sparks that circle a legendary and rise from a mythic
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow; const low = fly ? 4 : 0;
    for (let i = 0; i < 4; i++) { const a = t * 1.7 + seed + i * TAU / 4; ctx.globalAlpha = ga * (0.45 + 0.4 * Math.sin(a * 2)); circle(Math.cos(a) * 12, low - 7 + Math.sin(a) * 3.2, 1.1); }
    if (n === 5) for (let i = 0; i < 6; i++) { const k = (t * 0.7 + i / 6 + hash(i + 3)) % 1; ctx.globalAlpha = ga * Math.sin(k * Math.PI) * 0.9; circle((hash(i * 7 + 1) - 0.5) * 22 + Math.sin(t * 3 + i) * 1.4, low - k * 20, 1.3 - k * 0.6); }
    ctx.restore();
  }
  ctx.restore();
}

// ───────────────────────── special items, drawn ─────────────────────────
// Everything here faces right with its feet at (0,0). n = 1 Epic, 2 Legendary, 3 Mythic: each step is bigger, wears more
// gold and glows more. p.specAct (1 → 0) is the moment it acts; p.run = it is out fighting (drawn by game.js).
const SPEC_SIZE = [0, 1, 1.12, 1.25];
const specN = it => SPECIAL_RAR.indexOf(it.rarity) + 1;
const hexOf = c => c[0] === '#' ? c : '#' + c.match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('');   // shade and mix only take #rrggbb
function specCols(it) {   // [main, second, glow] for its rarity
  const [m, a, g] = SPECIAL_DATA[it.type].col, n = specN(it);
  if (n === 3 && SPECIAL_DATA[it.type].cls === 'priest' && it.type !== 'fallen') return [m, a, mix(g, '#ffffff', 0.12)].map(hexOf);   // an archangel stays white
  return (n === 3 ? [shade(m, -0.28), mix(a, '#ffffff', 0.2), mix(g, '#ffffff', 0.12)] : n === 2 ? [shade(m, 0.1), a, g] : [m, a, g]).map(hexOf);
}
function specLight(n, glow, w, t, seed) {   // the pool of light it stands in
  const ga = ctx.globalAlpha; ctx.save(); ctx.globalAlpha = ga * (0.2 + 0.06 * Math.sin(t * 2.2 + seed)) * (n >= 2 ? 1.5 : 1); ctx.fillStyle = glow; oval(0, 0, w, w * 0.22);
  if (n === 3) { ctx.globalAlpha = ga * 0.6; ctx.strokeStyle = glow; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, w * 1.08, w * 0.24, 0, 0, TAU); ctx.stroke(); }
  ctx.restore();
}
function specSparks(n, glow, w, h, t, seed) {
  if (n < 2) return;
  const ga = ctx.globalAlpha; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow;
  for (let i = 0, m = n === 3 ? 10 : 5; i < m; i++) { const k = (t * 0.5 + i / m + hash(i + 3)) % 1; ctx.globalAlpha = ga * Math.sin(k * Math.PI) * 0.85; circle((hash(i * 7 + 1) - 0.5) * w + Math.sin(t * 3 + i) * 2, -k * h, 1.7 - k * 0.8); }
  ctx.restore();
}
const eyeGlow = (glow, pts, r) => { glowOn(glow, 6); ctx.fillStyle = glow; for (const [x, y] of pts) circle(x, y, r); glowOff(); ctx.fillStyle = '#ffffff'; for (const [x, y] of pts) circle(x + r * 0.2, y - r * 0.2, r * 0.42); };

// ── beasts: the hunter's, the felhound and the animals a Druid turns into ──
function legsOf(o, p, t, seed) {   // returns leg(x, phase, colour): a walking leg from the body down
  const run = t * 13 + seed;
  return (x, ph, col) => {
    const sx = p.moving ? Math.sin(run + ph) * (o.step || 7) : 0, lift = p.moving ? Math.max(0, Math.cos(run + ph)) * 3 : 0, top = o.top;
    ctx.strokeStyle = col; ctx.lineWidth = o.w; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + sx * 0.6 - (o.bend || 0), top * 0.5 - lift); ctx.lineTo(x + sx, -2.5 - lift); ctx.stroke();
    if (o.hoof) { ctx.fillStyle = o.hoof; poly([x + sx - o.w * 0.6, -3.6 - lift, x + sx + o.w * 0.6, -3.6 - lift, x + sx + o.w * 0.9, 0 - lift, x + sx - o.w * 0.6, 0 - lift]); }
    else { ctx.fillStyle = col; oval(x + sx + 1.6, -2 - lift, o.w * 0.7, 2.5); if (o.claw) { ctx.fillStyle = o.claw; for (const c of [0, 2, 4]) poly([x + sx + c, -3 - lift, x + sx + c + 3.4, -0.2 - lift, x + sx + c - 0.4, -1 - lift]); } }
  };
}
function drawBeast(kind, C, n, p, t, seed) {
  const [main, alt, glow] = C, dark = shade(main, -0.38), lite = shade(main, 0.28), act = p.specAct || 0, ga = ctx.globalAlpha;
  const br = p.moving ? 0 : Math.sin(t * 2.4 + seed), gait = p.moving ? Math.sin(t * 13 + seed) : 0, sw = Math.sin(t * 3 + seed) * 4;
  const GLD = n >= 2 ? GOLD : shade(alt, -0.1);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind !== 'eagle') { ctx.translate(act * 14, -Math.abs(gait) * 3 - Math.sin(Math.min(1, act) * Math.PI) * 8); ctx.rotate(-act * 0.1); }
  const swipe = (x, y) => { if (act < 0.35) return; ctx.save(); ctx.globalAlpha = ga * Math.min(1, (act - 0.35) / 0.5); glowOn(glow, 8); ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 2.2; for (const i of [-1, 0, 1]) { ctx.beginPath(); ctx.arc(x, y + i * 6, 15, -0.95, 0.65); ctx.stroke(); } glowOff(); ctx.restore(); };
  if (kind === 'saber') {
    const leg = legsOf({ w: 7.4, top: -21, claw: '#f3efe2' }, p, t, seed);
    ctx.strokeStyle = main; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-25, -27); ctx.quadraticCurveTo(-34, -28 + sw, -36, -21 + sw); ctx.stroke();
    leg(-18, Math.PI, dark); leg(14, 0.4, dark);
    ctx.fillStyle = main; ctx.beginPath(); ctx.ellipse(-3, -25 + br * 0.4, 26, 13, 0.05, 0, TAU); ctx.fill(); oval(12, -29, 13, 13);
    ctx.fillStyle = alt; oval(0, -16.5, 18, 3.8);
    ctx.fillStyle = dark; for (const x of [-20, -12, -4, 4]) poly([x, -37 + Math.abs(x + 6) * 0.1, x + 4.4, -37.4, x + 1.5, -27]);
    leg(-12, 0, main); leg(19, Math.PI + 0.4, main);
    const hx = 28, hy = -37;
    ctx.fillStyle = main; poly([8, -36, 22, -47, 33, -30, 14, -18]); circle(hx, hy, 11);
    poly([hx - 8, hy - 6, hx - 6, hy - 15, hx, hy - 9]); poly([hx + 1, hy - 9, hx + 5, hy - 16, hx + 9, hy - 6]);
    ctx.fillStyle = alt; poly([hx - 9, hy + 3, hx - 3, hy + 16, hx + 4, hy + 8]); oval(hx + 8, hy + 3.6, 6.6, 5);
    ctx.fillStyle = dark; poly([hx - 4, hy - 10, hx - 2, hy - 4, hx, hy - 10]);
    ctx.fillStyle = '#22161a'; circle(hx + 13.5, hy + 1.2, 2);
    ctx.fillStyle = '#fffbe8'; poly([hx + 7, hy + 6, hx + 10, hy + 6, hx + 8 - act * 2, hy + 18]); poly([hx + 11, hy + 5.5, hx + 13.6, hy + 5, hx + 12 - act * 2, hy + 16]);
    eyeGlow(glow, [[hx + 4.6, hy - 2.6]], 2);
    if (n >= 2) { ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; line([14, -43, 20, -23]); ctx.fillStyle = glow; circle(18.4, -27, 2.4); }
    if (n === 3) { ctx.fillStyle = glow; glowOn(glow, 8); for (const x of [-16, -8, 0, 8]) poly([x - 2.4, -37, x - 4 + Math.sin(t * 7 + x), -46, x + 2.4, -37.5]); glowOff(); }
    swipe(hx + 6, hy + 10);
  } else if (kind === 'boar') {
    const leg = legsOf({ w: 7, top: -17, hoof: '#1e1612', step: 6 }, p, t, seed);
    ctx.strokeStyle = dark; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-27, -26); ctx.quadraticCurveTo(-35, -30, -32, -22 + sw * 0.6); ctx.stroke();
    leg(-17, Math.PI, dark); leg(11, 0.4, dark);
    ctx.fillStyle = main; ctx.beginPath(); ctx.ellipse(-3, -24 + br * 0.4, 27, 15, 0, 0, TAU); ctx.fill(); oval(11, -27, 15, 16);
    ctx.fillStyle = shade(main, -0.5); for (let x = -20; x <= 20; x += 5) poly([x - 3, -36 - (x + 20) * 0.12, x - 4 - act * 2, -46 - (x + 20) * 0.1 + Math.sin(t * 4 + x), x + 3.4, -36.4 - (x + 20) * 0.12]);   // bristles
    leg(-11, 0, main); leg(17, Math.PI + 0.4, main);
    const hx = 27, hy = -24;
    ctx.fillStyle = main; poly([12, -40, 28, -35, 42, -22, 40, -13, 24, -10, 12, -14]);
    ctx.fillStyle = dark; poly([20, -37, 17, -47, 27, -38]);
    ctx.fillStyle = alt; oval(41.5, -17.5, 3.6, 5.2); ctx.fillStyle = '#2a1a14'; oval(42.2, -19, 0.9, 1.3); oval(42.2, -16, 0.9, 1.3);
    ctx.strokeStyle = '#f7efd8'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(35, -13); ctx.quadraticCurveTo(44, -10, 45, -23); ctx.stroke(); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(29, -12); ctx.quadraticCurveTo(36, -8, 37, -18); ctx.stroke();
    eyeGlow(glow, [[hx + 4, hy - 4]], 1.9);
    if (n >= 2) {   // plated
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.ellipse(6, -30, 13, 12, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#5a5f6a'; ctx.beginPath(); ctx.ellipse(6, -30, 10.6, 9.6, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = glow; circle(6, -34, 2.6);
      ctx.fillStyle = GOLD; for (const x of [-3, 6, 15]) poly([x - 2.4, -40 + Math.abs(x - 6) * 0.3, x, -50 + Math.abs(x - 6) * 0.3, x + 2.4, -40 + Math.abs(x - 6) * 0.3]);
    }
    if (n === 3) { ctx.strokeStyle = glow; ctx.lineWidth = 1.6; glowOn(glow, 8); line([-22, -24, -16, -28, -13, -20, -7, -24]); line([-18, -16, -10, -14]); glowOff(); }
    if (act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act * 0.6; ctx.fillStyle = '#d8c4a0'; for (let i = 0; i < 4; i++) circle(-28 - i * 7, -3 - hash(i) * 6, 5 - i); ctx.restore(); }
  } else if (kind === 'bear' || kind === 'owlbear') {
    const owl = kind === 'owlbear', leg = legsOf({ w: 9.6, top: -20, claw: n >= 2 ? GOLD : '#efe6d2', step: 6 }, p, t, seed);
    ctx.fillStyle = dark; circle(-27, -28, 4);
    if (owl) { ctx.fillStyle = dark; poly([-24, -30, -38, -27 + sw * 0.5, -36, -20 + sw * 0.5, -22, -20]); }
    leg(-17, Math.PI, dark); leg(13, 0.4, dark);
    ctx.fillStyle = main; ctx.beginPath(); ctx.ellipse(-4, -28 + br * 0.5, 27, 17, 0, 0, TAU); ctx.fill(); oval(11, -33, 15, 16);
    ctx.fillStyle = owl ? alt : lite; ctx.save(); ctx.globalAlpha *= owl ? 0.75 : 0.5; oval(-2, -15.5, 17, 4); ctx.restore();
    if (owl) { ctx.fillStyle = shade(main, 0.18); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) poly([-24 + i * 9 + r * 3, -38 + r * 7, -15 + i * 9 + r * 3, -38 + r * 7, -19.5 + i * 9 + r * 3, -30 + r * 7]); }   // feathers
    else { ctx.fillStyle = dark; ctx.save(); ctx.globalAlpha *= 0.5; for (const x of [-18, -10, -2]) poly([x, -44, x + 3, -44, x + 1, -36]); ctx.restore(); }
    leg(-10, 0, main); leg(19, Math.PI + 0.4, main);
    const hx = 29, hy = -39;
    ctx.fillStyle = main; circle(hx, hy, 12.5); poly([10, -44, 24, -50, 30, -28, 12, -20]);
    if (owl) {
      ctx.fillStyle = dark; poly([hx - 10, hy - 6, hx - 9, hy - 20, hx - 1, hy - 10]); poly([hx + 2, hy - 10, hx + 9, hy - 20, hx + 11, hy - 5]);   // ear tufts
      ctx.fillStyle = alt; circle(hx - 1, hy - 1, 6.4); circle(hx + 8, hy - 1, 6);
      ctx.fillStyle = '#e8a23a'; poly([hx + 2, hy + 1, hx + 8, hy + 1, hx + 6, hy + 10 + act * 2]);
      eyeGlow(glow, [[hx - 0.4, hy - 1.4], [hx + 8, hy - 1.4]], 3); ctx.fillStyle = '#15121c'; circle(hx + 0.2, hy - 1.4, 1.3); circle(hx + 8.6, hy - 1.4, 1.3);
      ctx.save(); glowOn(glow, 10); ctx.fillStyle = glow; ctx.translate(2, -36); ctx.beginPath(); ctx.arc(0, 0, 6, 0.6, TAU - 0.6); ctx.quadraticCurveTo(-1.4, 0, 6 * Math.cos(0.6), 6 * Math.sin(0.6)); ctx.fill(); glowOff(); ctx.restore();   // a moon on its shoulder
    } else {
      ctx.fillStyle = main; circle(hx - 8, hy - 10, 4.6); circle(hx + 4, hy - 12, 4.6); ctx.fillStyle = dark; circle(hx - 8, hy - 9.6, 2.4); circle(hx + 4, hy - 11.6, 2.4);
      ctx.fillStyle = alt; oval(hx + 9, hy + 3.4, 8, 6); ctx.fillStyle = '#1c1412'; oval(hx + 15.6, hy, 2.7, 2.1);
      ctx.fillStyle = '#4a1a1a'; poly([hx + 5, hy + 6, hx + 16, hy + 5, hx + 12, hy + 8 + act * 8]); ctx.fillStyle = '#fff'; poly([hx + 12, hy + 5.4, hx + 14, hy + 5.2, hx + 13, hy + 9]); poly([hx + 7, hy + 6, hx + 9, hy + 6, hx + 8, hy + 9]);
      eyeGlow(glow, [[hx + 4, hy - 3.6]], 1.9);
    }
    if (n >= 2) { ctx.fillStyle = GOLD; poly([4, -49, 18, -49, 24, -36, 12, -30, 2, -38]); ctx.fillStyle = shade(main, -0.5); poly([6, -47, 16.6, -47, 21, -37, 12, -32.4, 5, -38.6]); ctx.fillStyle = glow; glowOn(glow, 8); if (!owl) poly([12, -45, 16, -40, 12, -34.6, 8, -40]); else { circle(12, -40, 3.6); } glowOff(); }
    if (n === 3) { ctx.fillStyle = glow; glowOn(glow, 9); for (const x of [-20, -12, -4]) poly([x - 2.6, -43, x - 3 + Math.sin(t * 6 + x) * 1.6, -54 - Math.sin(t * 9 + x) * 2, x + 2.6, -43.6]); glowOff(); }
    if (owl && act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act * 0.8; ctx.strokeStyle = glow; ctx.lineWidth = 2; glowOn(glow, 10); ctx.beginPath(); ctx.arc(hx + 4, hy, 18 + (1 - act) * 14, -0.9, 0.9); ctx.stroke(); ctx.restore(); } else swipe(hx + 8, hy + 12);
  } else if (kind === 'stag') {
    const leg = legsOf({ w: 4.6, top: -30, hoof: n >= 2 ? GOLD : '#3a2c20', step: 8, bend: 1 }, p, t, seed);
    ctx.fillStyle = alt; poly([-20, -40, -28, -44 + sw * 0.4, -25, -34]);
    leg(-14, Math.PI, dark); leg(12, 0.4, dark);
    ctx.fillStyle = main; ctx.beginPath(); ctx.ellipse(-2, -36 + br * 0.4, 21, 10.5, 0, 0, TAU); ctx.fill(); oval(11, -38, 10, 11);
    ctx.fillStyle = alt; oval(-2, -28, 14, 3); if (n < 3) for (const [x, y] of [[-14, -40], [-8, -43], [-3, -39], [-10, -36]]) circle(x, y, 1.3);
    leg(-9, 0, main); leg(17, Math.PI + 0.4, main);
    ctx.fillStyle = main; poly([8, -44, 19, -66, 28, -60, 19, -32]); ctx.fillStyle = alt; poly([14, -36, 22, -54, 25, -50, 19, -32]);   // neck and ruff
    const hx = 26, hy = -65;
    ctx.fillStyle = main; circle(hx, hy, 6.8); poly([hx, hy - 5, hx + 14, hy + 2, hx + 12, hy + 7, hx - 1, hy + 6]); ctx.fillStyle = alt; oval(hx + 11, hy + 5, 3.4, 2.4); ctx.fillStyle = '#1c1412'; circle(hx + 13.4, hy + 2.8, 1.5);
    ctx.fillStyle = dark; poly([hx - 5, hy - 2, hx - 14, hy - 6, hx - 4, hy - 6]);
    eyeGlow(glow, [[hx + 3, hy - 0.6]], 1.6);
    ctx.strokeStyle = n >= 2 ? GOLD : '#d8c4a0'; ctx.lineWidth = 2.6; if (n >= 2) glowOn(glow, 8);   // antlers
    const antler = (x, y, s) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 10 * s, y - 10, x - 5 * s, y - 24 - n * 2); ctx.stroke(); line([x - 6 * s, y - 9, x + 3 * s, y - 16]); line([x - 7.6 * s, y - 15, x - 15 * s, y - 22]); line([x - 6.6 * s, y - 20, x + 1 * s, y - 27]); };
    antler(hx - 2, hy - 6, 1); antler(hx + 3, hy - 6, -0.8); glowOff();
    if (n >= 2) { ctx.fillStyle = glow; for (let i = 0; i < 4 + n; i++) { const a = hash(i * 5) * TAU; circle(hx + Math.cos(a) * 14, hy - 22 + Math.sin(a) * 9, 1.4 + Math.sin(t * 3 + i) * 0.5); } }
    ctx.fillStyle = '#5cb04a'; for (const [x, y, r] of [[13, -42, 0.6], [17, -47, -0.4], [10, -37, 1.1]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); oval(0, 0, 2, 4.4); ctx.restore(); }
    if (act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act * 0.8; ctx.strokeStyle = glow; ctx.lineWidth = 2; glowOn(glow, 10); ctx.beginPath(); ctx.ellipse(0, -2, 20 + (1 - act) * 34, 5 + (1 - act) * 7, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  } else if (kind === 'raptor') {
    const run = t * 14 + seed, leg = (x, ph, col) => {
      const s = p.moving ? Math.sin(run + ph) * 9 : 0, lift = p.moving ? Math.max(0, Math.cos(run + ph)) * 5 : 0;
      ctx.strokeStyle = col; ctx.lineWidth = 8; line([x, -26, x + 6 + s * 0.3, -17]); ctx.lineWidth = 4.6; line([x + 6 + s * 0.3, -17, x - 2 + s * 0.7, -9 - lift, x + 1 + s, -2 - lift]);
      ctx.lineWidth = 3; line([x + 1 + s, -2 - lift, x + 9 + s, -1.4 - lift]); ctx.fillStyle = '#f3efe2'; poly([x + 4 + s, -3 - lift, x + 7 + s, -9 - lift, x + 8 + s, -2 - lift]);
    };
    ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(-8, -38); ctx.quadraticCurveTo(-28, -38, -48, -32 + sw * 1.4); ctx.quadraticCurveTo(-28, -26, -8, -22); ctx.fill();   // tail
    leg(-4, Math.PI, dark);
    ctx.fillStyle = main; ctx.save(); ctx.translate(0, -31 + br * 0.4); ctx.rotate(-0.22); oval(0, 0, 18, 10.5); ctx.restore();
    ctx.fillStyle = alt; ctx.save(); ctx.translate(3, -26); ctx.rotate(-0.25); oval(0, 0, 13, 4.4); ctx.restore();
    ctx.fillStyle = dark; for (const x of [-34, -26, -18, -10, -2, 6]) poly([x - 2.6, -33.6 - (x + 34) * 0.17, x + 1.6, -33.8 - (x + 34) * 0.17, x + 1, -26 - (x + 34) * 0.14]);
    leg(0, 0, main);
    ctx.strokeStyle = main; ctx.lineWidth = 3.4; line([13, -33, 19, -27 - act * 4, 25 + act * 4, -29]); ctx.strokeStyle = '#f3efe2'; ctx.lineWidth = 1.4; line([25 + act * 4, -29, 28 + act * 4, -26]); line([25 + act * 4, -29, 29 + act * 4, -29]);
    ctx.fillStyle = main; poly([10, -42, 20, -58, 29, -54, 19, -32]);
    const hx = 27, hy = -58, jaw = 2 + act * 7 + (Math.sin(t * 1.7 + seed) > 0.8 ? 2 : 0);
    ctx.fillStyle = main; circle(hx - 1, hy, 7.4); poly([hx - 2, hy - 7, hx + 19, hy - 1, hx + 19, hy + 2.6, hx, hy + 3]);
    ctx.fillStyle = shade(main, -0.15); poly([hx - 3, hy + 4, hx + 16, hy + 2.6 + jaw, hx + 14, hy + 5.4 + jaw, hx - 2, hy + 8]);
    ctx.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) poly([hx + 5 + i * 2.8, hy + 2.6, hx + 7.4 + i * 2.8, hy + 2.6, hx + 6.2 + i * 2.8, hy + 5.6]);
    eyeGlow(glow, [[hx + 2.4, hy - 2]], 1.9);
    ctx.fillStyle = n >= 2 ? glow : alt; if (n >= 2) glowOn(glow, 7); for (let i = 0; i < 4 + n; i++) poly([hx - 4 - i * 2.4, hy - 6 + i * 4.4, hx - 14 - i * 2 - Math.sin(t * 5 + i) * 1.5, hy - 10 + i * 4, hx - 7 - i * 2.2, hy - 1 + i * 4.6]); glowOff();   // crest
    if (n >= 2) { ctx.strokeStyle = GOLD; ctx.lineWidth = 3; line([15, -49, 24, -43]); ctx.fillStyle = glow; circle(20, -45, 2.2); }
    if (n === 3) { ctx.strokeStyle = glow; glowOn(glow, 8); ctx.lineWidth = 1.5; line([-12, -33, -5, -36, 2, -32, 9, -37]); line([-30, -32, -22, -31]); glowOff(); }
    swipe(hx + 12, hy + 12);
  } else if (kind === 'felhound') {
    const leg = legsOf({ w: 5.8, top: -20, claw: '#e8dcc0' }, p, t, seed);
    ctx.strokeStyle = main; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-22, -28); ctx.quadraticCurveTo(-34, -34 + sw, -40, -24 + sw); ctx.stroke(); ctx.fillStyle = alt; poly([-38, -27 + sw, -46, -20 + sw, -38, -20 + sw]);
    leg(-16, Math.PI, dark); leg(12, 0.4, dark);
    ctx.fillStyle = main; ctx.beginPath(); ctx.ellipse(-3, -27 + br * 0.4, 23, 10.5, -0.08, 0, TAU); ctx.fill(); oval(11, -30, 12, 13);
    ctx.fillStyle = '#e8dcc0'; for (let i = 0; i < 5; i++) { const x = -19 + i * 7.4; poly([x - 2.4, -35 - i * 1.4, x - 4, -46 - i * 1.8, x + 2.8, -36 - i * 1.4]); }   // spines
    leg(-11, 0, main); leg(17, Math.PI + 0.4, main);
    ctx.strokeStyle = n >= 2 ? GOLD : alt; ctx.lineWidth = 2; for (const x of [-12, -5, 2]) { ctx.beginPath(); ctx.arc(x, -28, 9, 0.9, 2); ctx.stroke(); }   // ribs
    for (const s of [0, 1]) { const w = Math.sin(t * 4 + seed + s * 2) * 5; ctx.strokeStyle = s ? main : dark; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(12 + s * 4, -40); ctx.quadraticCurveTo(8 + s * 10, -62 - w, 26 + s * 12 + act * 8, -60 + w); ctx.stroke(); glowOn(glow, 8); ctx.fillStyle = glow; circle(26 + s * 12 + act * 8, -60 + w, 3); glowOff(); }   // feelers that taste magic
    const hx = 27, hy = -34, jaw = 3 + act * 6;
    ctx.fillStyle = main; circle(hx, hy, 9); poly([hx - 2, hy - 8, hx + 17, hy - 2, hx + 17, hy + 2, hx, hy + 3]); ctx.fillStyle = dark; poly([hx - 4, hy + 4, hx + 14, hy + 2 + jaw, hx + 11, hy + 5.4 + jaw, hx - 3, hy + 9]);
    ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) poly([hx + 3 + i * 2.8, hy + 2, hx + 5.6 + i * 2.8, hy + 2, hx + 4.2 + i * 2.8, hy + 6]);
    ctx.fillStyle = '#e8dcc0'; poly([hx - 4, hy - 7, hx - 13, hy - 17, hx + 1, hy - 8.4]); poly([hx + 2, hy - 8, hx + 1, hy - 19, hx + 7, hy - 7]);
    eyeGlow(glow, [[hx + 3.6, hy - 3]], 1.9);
    if (n >= 2) { ctx.strokeStyle = GOLD; ctx.lineWidth = 3.4; line([15, -43, 19, -23]); ctx.fillStyle = GOLD; for (const y of [-40, -34, -28]) poly([14 + (y + 40) * 0.25, y - 2, 9, y, 15 + (y + 40) * 0.25, y + 2]); }
    if (n === 3) { ctx.fillStyle = glow; glowOn(glow, 9); for (const x of [-16, -6, 4]) poly([x - 2.4, -36, x + Math.sin(t * 8 + x) * 2, -47 - Math.sin(t * 10 + x) * 3, x + 2.4, -36]); glowOff(); }
  } else if (kind === 'scorpion') {
    const run = t * 15 + seed;
    ctx.strokeStyle = dark; ctx.lineWidth = 3.4; for (let i = 0; i < 4; i++) { const x = -13 + i * 8, k = p.moving ? Math.sin(run + i * 1.6) * 3 : 0; line([x, -11, x - 5 + k, -18, x - 8 + k, -1]); }
    ctx.strokeStyle = main; ctx.lineWidth = 3.8; for (let i = 0; i < 4; i++) { const x = -10 + i * 8, k = p.moving ? Math.sin(run + i * 1.6 + 2) * 3 : 0; line([x, -10, x + 3 + k, -16, x + 6 + k, 0]); }
    // the tail: segments that arch over and strike
    const seg = 8, tail = []; for (let i = 0; i <= seg; i++) { const k = i / seg, a = Math.PI * (0.86 + k * (0.86 + act * 0.2)) + Math.sin(t * 2 + seed) * 0.04; tail.push([-6 + Math.cos(a) * 21 + act * k * 18, -24 + Math.sin(a) * 23 + act * k * 8]); }
    tail.forEach(([x, y], i) => { ctx.fillStyle = i % 2 ? main : shade(main, 0.12); circle(x, y, 6.4 - i * 0.45); ctx.fillStyle = dark; circle(x - 1.6, y + 1.4, 1.2); });
    const [ex, ey] = tail[seg]; ctx.fillStyle = main; circle(ex + 2, ey + 1, 5.4); glowOn(glow, 10); ctx.fillStyle = glow; poly([ex + 3, ey - 3, ex + 16, ey + 6 + act * 6, ex + 4, ey + 5]); glowOff();
    ctx.fillStyle = main; ctx.beginPath(); ctx.ellipse(-1, -12 + br * 0.3, 21, 9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = shade(main, 0.14); for (const x of [-14, -7, 0, 7]) { ctx.beginPath(); ctx.ellipse(x, -14, 4.4, 6.6, 0, Math.PI, 0); ctx.fill(); }
    for (const s of [0, 1]) {   // claws
      const cx = 27 + s * 5 + act * 4, cy = -19 + s * 8, op = 0.28 + Math.max(0, Math.sin(t * 2.4 + s * 2 + seed)) * 0.3 + act * 0.3;
      ctx.strokeStyle = s ? main : dark; ctx.lineWidth = 5; line([14, -12 + s * 2, 21, -20 + s * 8, cx, cy]);
      ctx.fillStyle = s ? shade(main, 0.1) : dark; ctx.save(); ctx.translate(cx, cy); ctx.save(); ctx.rotate(-op); poly([-3, -5, 8, -9, 17, -2, 4, 0]); ctx.restore(); ctx.rotate(op); poly([-3, 4, 7, 7, 15, 2, 4, 0]); ctx.restore();
    }
    eyeGlow(glow, [[16, -16], [19.6, -14]], 1.5);
    if (n >= 2) { ctx.fillStyle = GOLD; poly([-6, -21, -8, -30, -2, -25, 2, -32, 6, -25, 12, -30, 10, -20]); ctx.fillStyle = glow; circle(2, -23, 2); }
    if (n === 3) { ctx.strokeStyle = glow; ctx.lineWidth = 1.4; glowOn(glow, 8); line([-16, -10, -9, -13, -2, -9, 5, -13, 12, -9]); glowOff(); }
  } else if (kind === 'eagle') {
    const fl = Math.sin(t * (p.moving || act ? 13 : 7) + seed) * 12, dive = act * 0.5;
    ctx.translate(act * 12, -56 + Math.sin(t * 2.2 + seed) * 3 + Math.sin(act * Math.PI) * 14); ctx.rotate(dive - 0.1);
    const wing = (s, col, tip) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-6 + s, -3); ctx.quadraticCurveTo(-14 + s, -22 - fl, -40 + s, -28 - fl * 1.5); ctx.lineTo(-38 + s, -18 - fl * 1.3); ctx.lineTo(-33 + s, -20 - fl * 1.1); ctx.lineTo(-31 + s, -10 - fl * 0.9); ctx.lineTo(-25 + s, -13 - fl * 0.7); ctx.lineTo(-22 + s, -4 - fl * 0.4); ctx.lineTo(-15 + s, -7 - fl * 0.2); ctx.lineTo(4 + s, 4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = tip; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-6 + s, -3); ctx.quadraticCurveTo(-14 + s, -20 - fl, -38 + s, -26 - fl * 1.5); ctx.stroke(); };
    wing(12, dark, shade(main, -0.1));
    ctx.fillStyle = alt; poly([-14, -2, -30, -3, -28, 2, -31, 6, -13, 6]);
    ctx.fillStyle = main; ctx.beginPath(); ctx.ellipse(-1, 1, 16, 8, -0.1, 0, TAU); ctx.fill(); ctx.fillStyle = shade(main, 0.22); for (const [x, y] of [[-6, 2], [0, 4], [5, 1], [-1, 0]]) poly([x - 2, y, x + 2, y, x, y + 3.4]);
    ctx.fillStyle = alt; poly([8, -6, 18, -12, 22, 0, 9, 6]); circle(18, -6, 6.6); ctx.fillStyle = '#f0b02e'; poly([22, -8.6, 31, -4.6, 29, -0.4, 26.6, -3, 22, -3]);
    ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1.2; line([17, -9.6, 22.6, -8.2]); eyeGlow(glow, [[19.6, -6.6]], 1.4);
    ctx.strokeStyle = '#e8a82e'; ctx.lineWidth = 2.4; for (const x of [-2, 4]) { line([x, 7, x + 2 + act * 5, 13]); line([x + 2 + act * 5, 13, x + 6 + act * 6, 16]); line([x + 2 + act * 5, 13, x - 1 + act * 5, 17]); }
    wing(0, main, n >= 2 ? GOLD : shade(main, 0.3));
    if (n >= 2) { ctx.fillStyle = GOLD; poly([12, -12, 13, -19, 16.4, -14.6, 19, -20, 21, -13.4]); ctx.fillStyle = glow; circle(16.6, -13.6, 1.6); }
    if (n === 3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = glow; ctx.lineWidth = 2; ctx.globalAlpha = ga * 0.7; for (let i = 0; i < 3; i++) line([-34 - i * 6, -4 + i * 5 + Math.sin(t * 9 + i) * 2, -18 - i * 4, -1 + i * 4]); ctx.restore(); }
  }
  ctx.restore();
}

// ── floating bodies: the mage's elementals and the voidwalker ──
function drawElemental(kind, C, n, p, t, seed) {
  const [main, alt, glow] = C, dark = shade(main, -0.35), act = p.specAct || 0, ga = ctx.globalAlpha, w = Math.sin(t * 3 + seed), isVoid = kind === 'voidwalker';
  ctx.save(); ctx.translate(act * 6, -6 + Math.sin(t * 2.2 + seed) * 2); ctx.lineCap = 'round';
  glowOn(glow, 6 + n * 3);
  if (kind === 'arcaneel') {   // a core with crystals and rings turning around it
    const cy = -30; ctx.fillStyle = dark; poly([0, cy + 25, 7, cy + 8, 0, cy + 2, -7, cy + 8]); ctx.fillStyle = main; poly([0, cy - 18, 13, cy - 3, 0, cy + 14, -13, cy - 3]); glowOff(); ctx.fillStyle = shade(main, 0.35); poly([0, cy - 18, 0, cy + 14, -13, cy - 3]); ctx.fillStyle = alt; poly([0, cy - 10, 5, cy - 2, 0, cy + 6, -5, cy - 2]);
    ctx.strokeStyle = glow; ctx.lineWidth = 1.8; for (const s of [0, 1].slice(0, n >= 2 ? 2 : 1)) { ctx.save(); ctx.translate(0, cy); ctx.rotate(s ? -0.5 : 0.45); ctx.beginPath(); ctx.ellipse(0, 0, 21 + act * 8, 6, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    for (let i = 0, m = 3 + n; i < m; i++) { const a = t * 1.6 + i * TAU / m + seed, x = Math.cos(a) * (20 + act * 8), y = cy + Math.sin(a * 1) * 9; ctx.fillStyle = i % 2 ? glow : main; poly([x, y - 6, x + 3, y, x, y + 6, x - 3, y]); }
    eyeGlow('#ffffff', [[-4, cy - 5], [4, cy - 5]], 1.8);
  } else {
    // the lower body trails off into its element
    ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(-13, -30); ctx.quadraticCurveTo(-12, -10, -2 + w * 3, 4); ctx.quadraticCurveTo(12, -10, 13, -30); ctx.fill();
    ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(-17, -42); ctx.quadraticCurveTo(-18, -22, -6 + w * 2, -9); ctx.quadraticCurveTo(0, -5, 6 + w * 2, -10); ctx.quadraticCurveTo(18, -22, 17, -42); ctx.quadraticCurveTo(0, -51, -17, -42); ctx.fill(); glowOff();
    const arm = (s, up) => { const ax = s * 23 + (s > 0 ? act * 12 : 0), ay = -30 + w * 1.6 * s - up; ctx.strokeStyle = s > 0 ? main : dark; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(s * 15, -39); ctx.quadraticCurveTo(s * 25, -40, ax, ay); ctx.stroke(); ctx.fillStyle = s > 0 ? main : dark; circle(ax, ay + 2, 6.4); return [ax, ay + 2]; };
    const [lx, ly] = arm(-1, 0), [rx, ry] = arm(1, act * 12);
    ctx.fillStyle = main; circle(0, -52, 9);
    if (kind === 'fireel') {
      ctx.fillStyle = main; for (let i = -2; i <= 2; i++) poly([i * 4 - 3.6, -56, i * 4.6 + Math.sin(t * 9 + i) * 2, -70 - (2 - Math.abs(i)) * 5 - Math.sin(t * 11 + i * 2) * 3, i * 4 + 3.6, -56]);
      ctx.fillStyle = alt; for (let i = -1; i <= 1; i++) poly([i * 4 - 2.4, -56, i * 4 + Math.sin(t * 10 + i) * 1.4, -66 - Math.sin(t * 12 + i) * 2, i * 4 + 2.4, -56]);
      ctx.beginPath(); ctx.moveTo(-9, -38); ctx.quadraticCurveTo(-8, -22, 0, -14); ctx.quadraticCurveTo(8, -22, 9, -38); ctx.quadraticCurveTo(0, -44, -9, -38); ctx.fill();
      for (const [x, y] of [[lx, ly], [rx, ry]]) { ctx.fillStyle = main; poly([x - 5, y - 3, x + Math.sin(t * 10 + x) * 2, y - 16, x + 5, y - 3]); ctx.fillStyle = alt; circle(x, y, 3.4); }
    } else if (kind === 'frostel') {
      ctx.fillStyle = alt; for (const [x, h, r] of [[-12, 15, -0.5], [-5, 20, -0.15], [4, 22, 0.1], [12, 15, 0.5]]) { ctx.save(); ctx.translate(x, -46); ctx.rotate(r); poly([-4, 0, 0, -h, 4, 0]); ctx.restore(); }
      ctx.fillStyle = shade(main, 0.35); poly([-12, -40, 0, -43, -3, -20]); poly([4, -41, 13, -38, 5, -18]); ctx.fillStyle = main; circle(0, -51, 8);
      ctx.fillStyle = alt; for (const [x, y] of [[lx, ly], [rx, ry]]) for (const a of [-0.8, 0, 0.8]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); poly([-2.4, -3, 0, -13, 2.4, -3]); ctx.restore(); }
    } else if (kind === 'stormel') {
      ctx.fillStyle = shade(main, 0.2); for (const [x, y, r] of [[-12, -42, 8], [-3, -46, 9], [8, -44, 9], [14, -38, 6], [-15, -35, 6]]) circle(x + w, y, r); ctx.fillStyle = main; for (const [x, y, r] of [[-7, -58, 5], [0, -61, 6], [7, -58, 5]]) circle(x, y, r);
      const k = Math.floor(t * 8 + seed); ctx.strokeStyle = alt; ctx.lineWidth = 2; glowOn(glow, 10); for (let j = 0; j < 1 + n; j++) if (hash(k + j * 9) < 0.7) { let px = (hash(k + j) - 0.5) * 24, py = -38; ctx.beginPath(); ctx.moveTo(px, py); for (let i = 1; i < 5; i++) { px += (hash(k * 3 + i + j * 7) - 0.5) * 11; py += 7; ctx.lineTo(px, py); } ctx.stroke(); } glowOff();
      ctx.fillStyle = glow; circle(lx, ly, 3); circle(rx, ry, 3 + act * 3);
    } else {   // the void: bound in bracers and a collar
      ctx.fillStyle = shade(main, 0.15); poly([-9, -59, -15, -72, -3, -60]); poly([9, -59, 15, -72, 3, -60]);
      ctx.fillStyle = n >= 2 ? GOLD : '#8f97a8'; rr(-14, -45, 28, 5, 2); ctx.fill(); for (const [x, y] of [[lx, ly], [rx, ry]]) { rr(x - 7, y - 9, 14, 6, 2); ctx.fill(); } ctx.fillStyle = glow; circle(0, -42.5, 2.6);
      ctx.save(); ctx.globalAlpha = ga * 0.5; ctx.strokeStyle = alt; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -28, 7, t * 2, t * 2 + 4.2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -28, 3.4, -t * 3, -t * 3 + 4); ctx.stroke(); ctx.restore();
    }
    eyeGlow(isVoid ? alt : kind === 'fireel' ? '#fff6c2' : glow, [[-3 + 1, -52], [5, -52]], 1.9);
    if (n >= 2 && !isVoid) { ctx.strokeStyle = GOLD; ctx.lineWidth = 3; for (const [x, y] of [[lx, ly], [rx, ry]]) { ctx.beginPath(); ctx.ellipse(x - Math.sign(x) * 2, y - 8, 6.4, 2.6, Math.sign(x) * 0.3, 0, TAU); ctx.stroke(); } }
    if (act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act; glowOn(glow, 14); ctx.fillStyle = isVoid ? glow : alt; circle(rx + 6, ry, 4 + act * 4); ctx.restore(); }
  }
  if (n === 3) { ctx.strokeStyle = glow; ctx.globalAlpha = ga * 0.7; ctx.lineWidth = 1.6; glowOn(glow, 8); ctx.beginPath(); ctx.ellipse(0, -24, 27, 6, Math.sin(t) * 0.12, t * 2, t * 2 + 4.6); ctx.stroke(); glowOff(); ctx.globalAlpha = ga; }
  ctx.restore();
}

// ── the warlock's imp and doomguard ──
function drawDemon(kind, C, n, p, t, seed) {
  const [main, alt, glow] = C, dark = shade(main, -0.35), lite = shade(main, 0.25), act = p.specAct || 0, ga = ctx.globalAlpha, step = p.moving ? Math.sin(t * 11 + seed) * 4 : 0;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'imp') {
    const hop = Math.abs(Math.sin(t * 3.2 + seed)) * 3; ctx.translate(0, -hop);
    ctx.strokeStyle = main; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-6, -12); ctx.quadraticCurveTo(-18, -10, -16, -22 + Math.sin(t * 4) * 2); ctx.stroke(); ctx.fillStyle = main; poly([-19, -21, -16, -28, -13, -21]);
    ctx.strokeStyle = dark; ctx.lineWidth = 4; line([-4, -10, -5 + step * 0.5, 0 + hop * 0.6]); line([4, -10, 5 - step * 0.5, 0 + hop * 0.6]);
    ctx.fillStyle = main; oval(0, -14, 7.4, 8); ctx.fillStyle = lite; oval(1.4, -12, 4.4, 5);
    ctx.strokeStyle = main; ctx.lineWidth = 3.2; line([-6, -18, -12, -13]); line([6, -18, 13 + act * 5, -21 - act * 7]);
    const fx = 14 + act * 5, fy = -23 - act * 7; glowOn(glow, 12); ctx.fillStyle = glow; poly([fx - 5, fy, fx + Math.sin(t * 12) * 2, fy - 13 - act * 6, fx + 5, fy]); circle(fx, fy, 4.6); ctx.fillStyle = '#fff2b0'; circle(fx, fy, 2.4); glowOff();   // a flame in its hand
    ctx.fillStyle = main; circle(1, -28, 9.4); poly([-6, -30, -20, -35, -7, -25]); poly([7, -32, 17, -40, 10, -26]);
    ctx.fillStyle = n >= 2 ? GOLD : '#e8dcc0'; poly([-5, -35, -8, -45 - n, -1, -37]); poly([4, -37, 8, -46 - n, 8, -34]);
    eyeGlow('#ffe14a', [[-1.4, -29], [6, -29]], 2.1); ctx.strokeStyle = '#2a0d08'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(2.6, -25, 4.4, 0.2, 2.7); ctx.stroke(); ctx.fillStyle = '#fff'; poly([0, -22, 1.6, -22, 0.8, -19.6]); poly([4, -22, 5.6, -22.4, 5, -20]);
    if (n >= 2) { ctx.fillStyle = GOLD; rr(-6, -19.6, 12, 3, 1.4); ctx.fill(); ctx.fillStyle = glow; circle(0.6, -18, 1.7); }
    if (n === 3) { ctx.fillStyle = GOLD; poly([-6, -36, -7, -46, -2.6, -41, 1.4, -49, 5, -41.4, 9.4, -46, 8.4, -35.6]); ctx.fillStyle = glow; circle(1.4, -39.4, 1.9); }
  } else {
    const fl = Math.sin(t * 2.4 + seed) * 3 + act * 8, br = Math.sin(t * 2 + seed);
    for (const s of [-1, 1]) { ctx.fillStyle = s < 0 ? alt : shade(alt, 0.12); ctx.beginPath(); ctx.moveTo(s * 5, -48); ctx.quadraticCurveTo(s * 18, -74 - fl, s * 40, -72 - fl); ctx.quadraticCurveTo(s * 34, -58, s * 36, -42 - fl * 0.5); ctx.quadraticCurveTo(s * 27, -48, s * 24, -32); ctx.quadraticCurveTo(s * 16, -40, s * 8, -28); ctx.closePath(); ctx.fill(); ctx.strokeStyle = main; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(s * 5, -48); ctx.quadraticCurveTo(s * 18, -74 - fl, s * 40, -72 - fl); ctx.stroke(); ctx.lineWidth = 1.2; line([s * 20, -66 - fl * 0.8, s * 24, -34]); }   // wings
    ctx.strokeStyle = dark; ctx.lineWidth = 8; line([-6, -24, -9 + step, -12, -6 + step, -2]); line([7, -24, 11 - step, -12, 8 - step, -2]); ctx.fillStyle = '#1a1210'; poly([-12 + step, -4, -2 + step, -4, 0 + step, 0, -12 + step, 0]); poly([3 - step, -4, 13 - step, -4, 15 - step, 0, 3 - step, 0]);
    ctx.fillStyle = main; poly([-14, -52, 14, -52, 9, -24, -9, -24]); ctx.fillStyle = lite; poly([-9, -48, -1, -48, -2, -39, -8, -40]); poly([1, -48, 9, -48, 8, -40, 2, -39]);
    ctx.fillStyle = n >= 2 ? GOLD : '#4a4048'; poly([-11, -28, 11, -28, 9, -20, 0, -14, -9, -20]); ctx.fillStyle = glow; circle(0, -23, 2.6);
    ctx.fillStyle = n >= 2 ? GOLD : '#4a4048'; poly([-12, -56, -24, -54, -21, -45, -10, -48]); poly([12, -56, 24, -54, 21, -45, 10, -48]); poly([-22, -54, -27, -63, -17, -55]); poly([22, -54, 27, -63, 17, -55]);
    ctx.strokeStyle = main; ctx.lineWidth = 7; line([-17, -47, -21, -36, -16, -27]); line([17, -47, 24 + act * 4, -40 - act * 14, 27 + act * 6, -33 - act * 24]);
    const hx = 27 + act * 6, hy = -33 - act * 24; ctx.save(); ctx.translate(hx, hy); ctx.rotate(0.35 + act * 0.6); glowOn(glow, 12); ctx.fillStyle = glow; poly([-4, -4, -5 + Math.sin(t * 9) * 1.5, -30, 0, -44 - n * 3, 5 + Math.sin(t * 11) * 1.5, -28, 4, -4]); ctx.fillStyle = '#ffe9a8'; poly([-1.6, -4, 0, -34, 1.6, -4]); glowOff(); ctx.fillStyle = '#2a1a18'; rr(-7, -5, 14, 4, 1.5); ctx.fill(); ctx.fillRect(-1.6, -2, 3.2, 10); ctx.restore();   // a sword of fire
    ctx.fillStyle = main; circle(0, -60 + br * 0.5, 8.6); poly([-6, -56, 6, -56, 3, -48, -3, -48]);
    ctx.strokeStyle = n === 3 ? GOLD : '#d8c9b0'; ctx.lineWidth = 4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 6, -65); ctx.quadraticCurveTo(s * 18, -68, s * 14, -80 - n * 2); ctx.stroke(); }
    eyeGlow(glow, [[-2, -61], [5, -61]], 1.9); ctx.fillStyle = '#fff'; poly([-1, -54.6, 1, -54.6, 0, -51.4]); poly([4, -55, 6, -55, 5, -52]);
    if (act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act; glowOn(glow, 16); ctx.fillStyle = glow; circle(30, -70, 8 * act); ctx.fillStyle = '#fff2b0'; circle(30, -70, 4 * act); ctx.restore(); }
  }
  ctx.restore();
}

// ── the shaman's totems ──
function drawTotem(kind, C, n, p, t, seed) {
  const [main, alt, glow] = C, dark = shade(main, -0.35), lite = shade(main, 0.25), act = p.specAct || 0, ga = ctx.globalAlpha, trim = n >= 2 ? GOLD : shade(alt, -0.1);
  const hop = p.moving ? Math.abs(Math.sin(t * 9 + seed + 2)) * 4 : 0;
  ctx.save(); ctx.translate(0, -hop); if (p.moving) ctx.rotate(Math.sin(t * 9 + seed) * 0.06); ctx.lineCap = 'round';
  ctx.fillStyle = dark; poly([-10, 0, -8, -5, 8, -5, 10, 0]);
  const face = (y, h, w, mood) => {   // one carved block
    ctx.fillStyle = main; rr(-w, y - h, w * 2, h, 2.4); ctx.fill(); ctx.fillStyle = dark; ctx.fillRect(w * 0.45, y - h + 1, w * 0.55 - 1, h - 2); ctx.fillStyle = trim; ctx.fillRect(-w, y - 2.2, w * 2, 2.2);
    ctx.fillStyle = '#1a1210'; oval(-w * 0.42, y - h * 0.62, 2.6, 2.1); oval(w * 0.42, y - h * 0.62, 2.6, 2.1); ctx.fillStyle = glow; glowOn(glow, 6 + act * 10); circle(-w * 0.36, y - h * 0.62, 1.4 + act * 0.6); circle(w * 0.48, y - h * 0.62, 1.4 + act * 0.6); glowOff();
    ctx.fillStyle = lite; poly([-1.6, y - h * 0.62, 1.6, y - h * 0.62, 2.6, y - h * 0.36, -2.6, y - h * 0.36]);
    ctx.fillStyle = '#1a1210'; rr(-w * 0.6, y - h * 0.32, w * 1.2, 3.4, 1.4); ctx.fill(); ctx.fillStyle = '#f3e9d0'; for (let i = 0; i < 4; i++) ctx.fillRect(-w * 0.5 + i * w * 0.28, y - h * 0.32, w * 0.16, mood ? 2.6 : 1.6);
  };
  face(-5, 17, 8.4, true); face(-22, 15, 7.4, false); if (n === 3) face(-37, 13, 6.6, true);
  const top = n === 3 ? -50 : -37;
  if (kind === 'windfury') {   // feathers that turn in the wind
    ctx.fillStyle = trim; ctx.fillRect(-1.4, top - 9, 2.8, 9);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(s * 6, top + 4 + i * 2); ctx.rotate(s * (0.9 + i * 0.35 + Math.sin(t * 6 + i + seed) * 0.12)); ctx.fillStyle = i % 2 ? alt : shade(glow, -0.15); oval(0, -11, 2.8, 11); ctx.restore(); }
    ctx.save(); ctx.translate(0, top - 11); ctx.strokeStyle = glow; ctx.lineWidth = 2.2; glowOn(glow, 8); for (let i = 0; i < 3; i++) { ctx.rotate(TAU / 3); ctx.save(); ctx.rotate(t * (3 + act * 4)); ctx.beginPath(); ctx.arc(4, 0, 5.4, Math.PI, 0.6); ctx.stroke(); ctx.restore(); } ctx.restore();
  } else if (kind === 'magma') {
    ctx.fillStyle = dark; poly([-9, top, -6.6, top - 8, 6.6, top - 8, 9, top]); glowOn(glow, 12); ctx.fillStyle = glow; oval(0, top - 8, 6.6, 2.4);
    for (let i = -1; i <= 1; i++) poly([i * 3.6 - 3, top - 8, i * 4 + Math.sin(t * 9 + i) * 2, top - 19 - (1 - Math.abs(i)) * 6 - act * 9 - Math.sin(t * 12 + i) * 2, i * 3.6 + 3, top - 8]); ctx.fillStyle = '#ffe98a'; poly([-2.4, top - 8, Math.sin(t * 10), top - 17 - act * 6, 2.4, top - 8]); glowOff();
    ctx.strokeStyle = alt; ctx.lineWidth = 1.6; glowOn(glow, 5); line([-5, top + 2, -3, top + 8, -6, top + 13, -4, top + 22]); line([5, top + 12, 3, top + 19, 5, top + 27]); glowOff();
  } else if (kind === 'stream') {
    ctx.fillStyle = trim; poly([-10, top - 8, 10, top - 8, 6, top, -6, top]); glowOn(glow, 9); ctx.fillStyle = alt; oval(0, top - 8, 9, 3 + Math.sin(t * 3) * 0.4); ctx.fillStyle = glow; poly([-4.4, top - 13, 0, top - 25 - act * 5, 4.4, top - 13]); circle(0, top - 13, 4.6); glowOff(); ctx.fillStyle = '#fff'; circle(-1.5, top - 14, 1.2);
    ctx.fillStyle = alt; for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i / 4) % 1; ctx.globalAlpha = ga * (1 - k); oval((i % 2 ? 1 : -1) * (9 + k * 3), top - 6 + k * k * 40, 1.4, 2.4); } ctx.globalAlpha = ga;
  } else {
    ctx.fillStyle = alt; poly([-11, top, -13, top - 6, -5, top - 12, 4, top - 14, 12, top - 7, 11, top]); ctx.fillStyle = shade(alt, 0.25); poly([-11, top - 6, -5, top - 12, 4, top - 14, 1, top - 7]); glowOn(glow, 8); ctx.fillStyle = glow; poly([-3, top - 12, 0, top - 24 - act * 2, 4, top - 13]); poly([3, top - 12, 9, top - 19, 9, top - 8]); glowOff();
    for (let i = 0, m = 2 + n; i < m; i++) { const a = t * 0.9 + i * TAU / m, z = Math.sin(a); ctx.fillStyle = z > 0 ? shade(main, 0.15) : dark; ctx.save(); ctx.translate(Math.cos(a) * 17, -26 + z * 4); ctx.rotate(a); poly([-4, -2, 0, -4, 4, -1, 2, 4, -3, 3]); ctx.restore(); }   // stones that circle it
  }
  if (act > 0.1) { ctx.globalAlpha = ga * act * 0.8; ctx.strokeStyle = glow; ctx.lineWidth = 2; glowOn(glow, 8); ctx.beginPath(); ctx.ellipse(0, hop, 14 + (1 - act) * 30, 4 + (1 - act) * 6, 0, 0, TAU); ctx.stroke(); glowOff(); ctx.globalAlpha = ga; }
  ctx.restore();
}

// ── the priest's angels: see-through, floating ──
function drawAngel(kind, C, n, p, t, seed) {
  const [main, alt, glow] = C, act = p.specAct || 0, ga = ctx.globalAlpha, fallen = kind === 'fallen', fl = Math.sin(t * 2 + seed) * 4 + act * 10, wc = fallen ? '#2a2238' : '#ffffff', skin = fallen ? '#b8a8c8' : '#ffe6cc';
  ctx.save(); ctx.translate(0, -12 + Math.sin(t * 1.7 + seed) * 2.4); ctx.globalAlpha = ga * (0.78 + act * 0.2); ctx.lineCap = 'round';
  glowOn(glow, 8 + n * 4 + act * 8);
  for (let pair = 0; pair < (n === 3 ? 2 : 1); pair++) for (const s of [-1, 1]) {   // wings: an archangel has four
    ctx.save(); ctx.translate(s * 4, -46 + pair * 9); ctx.rotate(s * (pair ? 0.55 : 0) + s * fl * 0.012); ctx.scale(s * (pair ? 0.8 : 1 + n * 0.06), pair ? 0.8 : 1 + n * 0.06);
    ctx.fillStyle = pair ? shade(wc, fallen ? 0.12 : -0.08) : wc; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -24 - fl * 0.5, 32, -26 - fl); ctx.quadraticCurveTo(38, -16, 32, -8 - fl * 0.5); ctx.lineTo(35, 2 - fl * 0.4); ctx.lineTo(27, 3); ctx.lineTo(28, 12); ctx.lineTo(19, 10); ctx.lineTo(17, 19); ctx.lineTo(9, 14); ctx.quadraticCurveTo(3, 14, 0, 8); ctx.closePath(); ctx.fill();
    glowOff(); ctx.strokeStyle = fallen ? '#7a5aa8' : mix(alt, '#ffffff', 0.4); ctx.lineWidth = 1.1; for (const [x, y, u, v] of [[8, -8, 31, -7], [8, -2, 26, 4], [7, 3, 18, 11]]) line([x, y, u, v - fl * 0.3]);
    ctx.restore();
  }
  ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(-9, -46); ctx.quadraticCurveTo(-8, -26, -15, 0 + Math.sin(t * 3) * 2); ctx.quadraticCurveTo(-6, -5, 0, 3 + Math.sin(t * 3 + 1) * 2); ctx.quadraticCurveTo(7, -5, 14, -1 + Math.sin(t * 3 + 2) * 2); ctx.quadraticCurveTo(8, -26, 9, -46); ctx.closePath(); ctx.fill(); glowOff();   // the robe
  ctx.fillStyle = shade(main, fallen ? 0.18 : -0.12); poly([1, -42, 6, -42, 9, -8, 3, -5]); ctx.fillStyle = n >= 2 ? GOLD : alt; rr(-7.4, -33, 14.8, 3.4, 1.4); ctx.fill(); poly([-2.4, -30, 2.4, -30, 3.4, -10, -3.4, -10]);
  ctx.fillStyle = n >= 2 ? GOLD : mix(main, alt, 0.6); poly([-9, -48, 9, -48, 6, -38, 0, -35, -6, -38]);
  const hand = (x, y) => { ctx.strokeStyle = main; ctx.lineWidth = 5; line([x > 0 ? 8 : -8, -44, x * 0.72, (y - 44) / 2 + 2, x, y]); ctx.fillStyle = skin; circle(x, y, 2.8); };
  ctx.fillStyle = skin; circle(0, -56, 7.4); ctx.fillStyle = fallen ? '#1c1628' : kind === 'vengeance' ? '#b8541e' : kind === 'guardian' ? '#e8e2d0' : '#e8b84a'; ctx.beginPath(); ctx.arc(-0.6, -57, 8, Math.PI * 0.82, Math.PI * 1.92); ctx.quadraticCurveTo(0, -59, -6, -50); ctx.fill(); poly([-8, -58, -10.6, -42, -4.4, -50]);
  ctx.fillStyle = fallen ? glow : '#4a5a7a'; circle(1.2, -55.6, 1.1); circle(5, -55.6, 1.1);
  if (kind === 'vengeance') { hand(-13, -34); hand(16 + act * 6, -44 - act * 10); ctx.save(); ctx.translate(16 + act * 6, -44 - act * 10); ctx.rotate(0.4 + act * 0.8); glowOn(glow, 12); ctx.fillStyle = glow; poly([-2.6, -4, -2.2, -30, 0, -36 - n * 2, 2.2, -30, 2.6, -4]); ctx.fillStyle = '#fff'; poly([-0.9, -4, 0, -31, 0.9, -4]); glowOff(); ctx.fillStyle = GOLD; rr(-6, -5, 12, 3, 1.2); ctx.fill(); ctx.fillRect(-1.2, -2, 2.4, 7); ctx.restore(); }
  else if (kind === 'guardian') { hand(-13, -34); hand(13 + act * 5, -38); ctx.save(); ctx.translate(16 + act * 6, -36); const k = 1 + act * 0.25; ctx.scale(k, k); glowOn(glow, 10); ctx.fillStyle = n >= 2 ? GOLD : '#c9d4e8'; ctx.beginPath(); ctx.moveTo(-10, -13); ctx.quadraticCurveTo(0, -17, 10, -13); ctx.quadraticCurveTo(11, 5, 0, 15); ctx.quadraticCurveTo(-11, 5, -10, -13); ctx.fill(); glowOff(); ctx.fillStyle = alt; ctx.beginPath(); ctx.moveTo(-7.4, -10.6); ctx.quadraticCurveTo(0, -13.6, 7.4, -10.6); ctx.quadraticCurveTo(8, 3.4, 0, 11); ctx.quadraticCurveTo(-8, 3.4, -7.4, -10.6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-1.3, -9, 2.6, 15); ctx.fillRect(-5, -4.6, 10, 2.6); ctx.restore(); }
  else if (fallen) { hand(-13, -34); hand(15 + act * 5, -38 - act * 6); ctx.save(); ctx.translate(15 + act * 5, -38 - act * 6); ctx.rotate(0.15 + act * 0.7); ctx.strokeStyle = '#4a3a30'; ctx.lineWidth = 2.6; line([0, 26, 0, -28]); glowOn(glow, 10); ctx.fillStyle = n >= 2 ? glow : '#c9c4d8'; ctx.beginPath(); ctx.moveTo(-1, -28); ctx.quadraticCurveTo(18, -34, 25, -14); ctx.quadraticCurveTo(14, -25, -1, -21); ctx.closePath(); ctx.fill(); ctx.restore(); }
  else { const y = -40 - act * 14; hand(-14, y); hand(14, y); ctx.save(); glowOn(glow, 12); ctx.fillStyle = glow; for (const x of [-14, 14]) { ctx.globalAlpha = ga * (0.55 + 0.35 * Math.sin(t * 3 + x)); circle(x, y - 5, 4 + act * 4); } ctx.globalAlpha = ga; ctx.fillStyle = '#fff'; for (const x of [-14, 14]) { ctx.fillRect(x - 0.9, y - 8.4, 1.8, 6.8); ctx.fillRect(x - 3.4, y - 5.9, 6.8, 1.8); } ctx.restore(); }
  ctx.strokeStyle = fallen ? glow : '#ffe58a'; ctx.lineWidth = 2.2; glowOn(fallen ? glow : '#ffd95a', 10); ctx.beginPath(); if (fallen) { ctx.ellipse(0, -68, 8, 2.6, -0.2, 0.5, 2.6); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -68, 8, 2.6, -0.2, 3.2, 5.6); } else ctx.ellipse(0, -68, 8, 2.6, 0, 0, TAU); ctx.stroke();   // the halo; a fallen angel's is broken
  if (n === 3 && !fallen) { ctx.fillStyle = '#ffe58a'; for (let i = -2; i <= 2; i++) poly([i * 4 - 1.3, -70, i * 5, -78 + Math.abs(i) * 2, i * 4 + 1.3, -70]); }
  glowOff(); ctx.restore();
}

// ── a war horn, a bottle of poison and an orb ──
function drawHorn(C, n, t, seed) {   // the mouth of the horn at the right, the mouthpiece at (-13, 6)
  const [main, alt, glow] = C, trim = n >= 2 ? GOLD : '#a8acb4';
  ctx.save(); ctx.lineCap = 'butt'; ctx.fillStyle = main; ctx.beginPath(); ctx.moveTo(-14, 5); ctx.quadraticCurveTo(2, 12, 11, -10); ctx.lineTo(1, -13); ctx.quadraticCurveTo(-3, 4, -14, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(main, 0.25); ctx.beginPath(); ctx.moveTo(-12, 3.6); ctx.quadraticCurveTo(-1, 5, 3, -12.4); ctx.lineTo(1, -13); ctx.quadraticCurveTo(-3, 4, -14, 3); ctx.fill();
  if (n >= 2) glowOn(glow, 6); ctx.fillStyle = trim; ctx.save(); ctx.translate(6.4, -12.4); ctx.rotate(0.25); oval(0, 0, 6.8, 2.9); ctx.fillStyle = '#1a1210'; oval(0, -0.3, 4.9, 1.8); ctx.fillStyle = glow; ctx.globalAlpha *= 0.55 + 0.3 * Math.sin(t * 3 + seed); oval(0, -0.3, 3.6, 1.1); ctx.restore(); glowOff();
  ctx.strokeStyle = trim; ctx.lineWidth = 2; line([0.4, -6, 9.6, -3]); line([-7, 3.2, -5, 7.6]); ctx.fillStyle = alt; circle(5, -4.6, 1.5); ctx.fillStyle = trim; circle(-14, 4, 1.9);
  if (n === 3) { ctx.fillStyle = glow; for (const [x, y] of [[-2, 6], [3, 1.4], [8, -7]]) poly([x - 1.5, y, x + 2.6, y + 5, x + 1.8, y - 1]); }
  ctx.restore();
}
function drawBottle(C, n, t, seed) {
  const [main, alt, glow] = C, trim = n >= 2 ? GOLD : '#b0a58a', ga = ctx.globalAlpha;
  ctx.save(); if (n >= 2) glowOn(glow, 7 + Math.sin(t * 3) * 2);
  ctx.globalAlpha = ga * 0.35; ctx.fillStyle = '#dfeaf2'; circle(0, -7, 8.4); ctx.fillRect(-3, -20, 6, 8); ctx.globalAlpha = ga;
  ctx.fillStyle = main; ctx.beginPath(); ctx.arc(0, -7, 7, 0.02 - 0.15, Math.PI + 0.15); ctx.quadraticCurveTo(-3, -10 + Math.sin(t * 3) * 1, 0, -8); ctx.quadraticCurveTo(3, -6.6 - Math.sin(t * 3), 7, -8); ctx.fill(); glowOff();
  ctx.fillStyle = alt; for (let i = 0; i < 4; i++) { const k = (t * 0.7 + i / 4) % 1; ctx.globalAlpha = ga * (1 - k); circle((hash(i) - 0.5) * 8, -2 - k * 6, 1 + hash(i + 2) * 0.7); } ctx.globalAlpha = ga;
  ctx.fillStyle = trim; rr(-4, -14.6, 8, 2.6, 1); ctx.fill(); ctx.fillStyle = '#7a5230'; rr(-2.8, -23, 5.6, 4.4, 1); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.75)'; oval(-3.6, -9.6, 1.2, 2.4);
  ctx.fillStyle = '#f3ecd8'; circle(0.6, -5.6, 2.6); ctx.fillRect(-0.6, -4, 2.6, 2.2); ctx.fillStyle = '#1a1210'; circle(-0.4, -5.8, 0.75); circle(1.7, -5.8, 0.75);   // a skull on the label
  if (n === 3) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -7, 8.6, 0.5, 2.6); ctx.stroke(); line([-8, -3, -10.6, 1]); line([8, -3, 10.6, 1]); }
  ctx.restore();
}
function drawOrb(kind, C, n, x, y, r, t, seed) {
  const [main, alt, glow] = C, ga = ctx.globalAlpha;
  ctx.save(); ctx.translate(x, y); glowOn(glow, 7 + n * 3 + Math.sin(t * 4 + seed) * 2); ctx.globalAlpha = ga * 0.75; ctx.fillStyle = main; circle(0, 0, r); glowOff(); ctx.globalAlpha = ga; ctx.fillStyle = kind === 'aegis' ? shade(alt, 0.1) : alt; const k = r / 6;
  if (kind === 'wardorb') poly([-3 * k, -3 * k, 0, -4 * k, 3 * k, -3 * k, 2.6 * k, 1.4 * k, 0, 4 * k, -2.6 * k, 1.4 * k]);
  else if (kind === 'wrathorb') { poly([-1 * k, 2 * k, 0, -4.6 * k, 1 * k, 2 * k]); ctx.fillRect(-2.6 * k, 1.4 * k, 5.2 * k, 1.1 * k); ctx.fillRect(-0.6 * k, 2 * k, 1.2 * k, 2.4 * k); }
  else if (kind === 'lightorb') rays(0, 0, 1.4 * k, 4.6 * k, 8, t * 1.5, 0.8 * k);
  else { ctx.strokeStyle = alt; ctx.lineWidth = 1.3 * k; ctx.beginPath(); ctx.arc(0, 0, 3.4 * k, 0, TAU); ctx.stroke(); circle(0, 0, 1.3 * k); }
  ctx.strokeStyle = n >= 2 ? GOLD : 'rgba(255,255,255,.75)'; ctx.lineWidth = n >= 2 ? 1.3 : 0.9; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.85)'; circle(-r * 0.4, -r * 0.45, r * 0.18); ctx.restore();
}

// Something that stands on its own feet, painted at the origin in its own size: a totem, a demon, a beast, an elemental,
// an angel. False for a horn, orbs and poison, which the hero carries.
function drawCompanion(it, t, seed, p) {
  const S = SPECIAL_DATA[it.type], n = specN(it), C = specCols(it), cls = S.cls, k = SPEC_SIZE[n]; if (!n) return false;
  if (cls === 'warrior' || cls === 'paladin' || cls === 'rogue') return false;
  const beast = cls === 'hunter' || cls === 'druid' || it.type === 'felhound', sc = k * (beast ? 0.82 : cls === 'shaman' ? 1 : it.type === 'imp' ? 1.05 : it.type === 'doomguard' ? 0.92 : cls === 'priest' ? 0.9 : 0.86);
  ctx.save(); ctx.scale(sc, sc);
  if (!p.noLight) specLight(n, C[2], beast ? 30 : 20, t, seed);
  if (beast) drawBeast(it.type, C, n, p, t, seed);
  else if (cls === 'shaman') drawTotem(it.type, C, n, p, t, seed);
  else if (cls === 'priest') drawAngel(it.type, C, n, p, t, seed);
  else if (it.type === 'imp' || it.type === 'doomguard') drawDemon(it.type, C, n, p, t, seed);
  else drawElemental(it.type, C, n, p, t, seed);
  if (!p.noLight) specSparks(n, C[2], beast ? 60 : 40, beast ? 46 : 60, t, seed);
  ctx.restore(); return true;
}
const orbSpot = (i, m, t, seed, bw, y) => { const a = t * 1.5 + seed + i * TAU / m; return { x: Math.cos(a) * (bw * 0.75 + 11), y: y + Math.sin(a) * 6.5, z: Math.sin(a) }; };
const orbCount = (it, p) => (p.orbs != null && it.type === 'aegis' ? p.orbs : 3);
// The part of a special item that is behind its hero. bw, shY: the hero's width and shoulder height.
function specialBehind(it, t, seed, p, bw, shY) {
  const S = SPECIAL_DATA[it.type], n = specN(it); if (!S || !n) return;
  if (S.cls === 'paladin') { if (p.dead) return; const C = specCols(it), m = orbCount(it, p); for (let i = 0; i < m; i++) { const q = orbSpot(i, m, t, seed, bw, shY * 0.62); if (q.z < 0) drawOrb(it.type, C, n, q.x, q.y, 4.6 + n * 0.7, t, i); } return; }
  if (p.run) return;   // it is out fighting
  ctx.save();
  if (S.cls === 'priest') { ctx.globalAlpha *= p.dead ? 0.35 : 1; ctx.translate(-bw * 0.42 - 5, -7); }
  else if (S.cls === 'druid') { ctx.globalAlpha *= 0.42; ctx.translate(-bw / 2 - 19, -5); ctx.scale(0.8, 0.8); }   // in its own shape the animal is only a spirit behind it
  else if (S.cls === 'shaman') ctx.translate(-bw / 2 - 15, -4);
  else ctx.translate(-bw / 2 - (S.cls === 'hunter' || it.type === 'felhound' ? 25 : it.type === 'doomguard' ? 24 : 18), -5);
  drawCompanion(it, t, seed, p); ctx.restore();
}
// The part in front: orbs, the horn at the hip (or at the lips, with the shout), poison dripping from the weapon.
// o: { bw, shY, waistY, hx, handY, hr, hy, lunge }
function specialFront(it, t, seed, p, o) {
  const S = SPECIAL_DATA[it.type], n = specN(it); if (!S || !n || p.dead) return;
  const C = specCols(it), glow = C[2], act = p.specAct || 0, ga = ctx.globalAlpha;
  if (S.cls === 'paladin') {
    const m = orbCount(it, p); for (let i = 0; i < m; i++) { const q = orbSpot(i, m, t, seed, o.bw, o.shY * 0.62); if (q.z >= 0) drawOrb(it.type, C, n, q.x, q.y, 5.2 + n * 0.7, t, i); }
    if (act > 0.1) { ctx.save(); ctx.globalAlpha = ga * act * 0.7; ctx.strokeStyle = glow; ctx.lineWidth = 2; glowOn(glow, 10); ctx.beginPath(); ctx.ellipse(0, o.shY * 0.62, o.bw * 0.75 + 11 + (1 - act) * 14, 8 + (1 - act) * 5, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  } else if (S.cls === 'warrior') {
    ctx.save();
    if (act > 0.05) {   // blown: rings of sound run out over the stage
      ctx.save(); ctx.translate(o.hr + 8, o.hy + 2); ctx.strokeStyle = glow; glowOn(glow, 12);
      for (let i = 0; i < 4; i++) { const k = (1 - act) * 1.5 - i * 0.16; if (k <= 0 || k >= 1) continue; ctx.globalAlpha = ga * (1 - k); ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.arc(0, 0, 12 + k * 85, -0.75, 0.75); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 12 + k * 85, Math.PI - 0.5, Math.PI + 0.5); ctx.stroke(); }
      ctx.restore(); ctx.translate(o.hr + 8, o.hy + 1); ctx.rotate(0.9); ctx.scale(1.05, 1.05);
    } else { ctx.translate(-o.bw / 2 - 2, o.waistY - 1); ctx.rotate(0.5 + Math.sin(t * 2 + seed) * 0.05); const k = 0.82 + n * 0.08; ctx.scale(k, k); ctx.strokeStyle = LEATHER; ctx.lineWidth = 1.4; line([-12, 3, 2, -14, 6, -10]); }
    drawHorn(C, n, t, seed); ctx.restore();
  } else if (S.cls === 'rogue') {
    ctx.save(); ctx.translate(o.hx, o.handY); ctx.rotate(0.35 + o.lunge * 1.1); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; glowOn(glow, 9 + n * 2);   // the wet blade
    ctx.strokeStyle = C[0]; ctx.globalAlpha = ga * 0.55; ctx.lineWidth = 4.4; line([0, -10, 0, -30]); ctx.strokeStyle = C[1]; ctx.globalAlpha = ga * 0.8; ctx.lineWidth = 1.2; line([0.6, -11, 0.6, -29 + Math.sin(t * 2) * 2]); ctx.restore();
    ctx.save(); ctx.fillStyle = C[0]; const tx = o.hx + Math.sin(0.35 + o.lunge * 1.1) * 20, ty = o.handY - Math.cos(0.35 + o.lunge * 1.1) * 20;
    for (let i = 0, m = 2 + n; i < m; i++) { const k = (t * 0.75 + i / m + seed) % 1; ctx.globalAlpha = ga * (1 - k * k); const x = tx + (hash(i + 1) - 0.5) * 9, y = ty + k * k * 34; circle(x, y, 1.7); poly([x - 1.4, y - 0.6, x, y - 4.6, x + 1.4, y - 0.6]); }
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow; for (let i = 0, m = 2 + n; i < m; i++) { const k = (t * 0.45 + i / m) % 1; ctx.globalAlpha = ga * 0.4 * Math.sin(k * Math.PI); circle(tx + Math.sin(t * 2 + i * 2) * 6, ty - k * 20, 2 + k * 3.4); }
    ctx.restore(); ctx.save(); ctx.translate(-o.bw / 2 + 1, o.waistY + 5); ctx.scale(0.62, 0.62); drawBottle(C, n, t, seed); ctx.restore();   // the bottle at its belt
  }
}
// The item on its own, for the loot window and the item menu.
function drawSpecialItem(it, t) {
  const S = SPECIAL_DATA[it.type], n = specN(it), C = specCols(it), seed = 1, p = {};
  if (S.cls === 'warrior') { ctx.save(); ctx.scale(1.6, 1.6); drawHorn(C, n, t, seed); ctx.restore(); }
  else if (S.cls === 'rogue') { ctx.save(); ctx.scale(1.6, 1.6); drawBottle(C, n, t, seed); ctx.restore(); }
  else if (S.cls === 'paladin') { const m = 3; for (let i = 0; i < m; i++) { const a = -Math.PI / 2 + i * TAU / m; drawOrb(it.type, C, n, Math.cos(a) * 12, Math.sin(a) * 12 + Math.sin(t * 2 + i * 2) * 1.5, 8.4 + n * 0.5, t, i); } }
  else drawCompanion(it, t, seed, p);
}
// The Druid's animal when it wears one of its special items; otherwise drawCat.
function drawForm(c, d, pose, it) {
  ctx = c; const p = pose || {}, t = p.t || 0, seed = p.seed || 0, n = specN(it), C = specCols(it), k = (0.86 + 0.3 * RACES[d.race].h) * (0.92 + n * 0.06);
  if (d.gear.pet && !p.noPet) drawPet(d.gear.pet, -46 * k, t, seed, p, -46 * k);
  ctx.save(); ctx.scale(k, k); if (!p.noPet) specLight(n, C[2], 32, t, seed);
  drawBeast(it.type, C, n, { moving: p.moving, specAct: Math.max(p.lunge || 0, p.specAct || 0) }, t, seed); if (!p.noPet) specSparks(n, C[2], 60, 50, t, seed); ctx.restore();
}

// Draws a hero standing at (0,0) facing right. The caller positions, scales and flips the canvas.
// pose: { t, moving, lunge, dead, seed, petAct, noPet (no pet and no special item), specAct, run, orbs }
function drawHero(c, d, pose) {
  ctx = c;
  const p = pose || {}, t = p.t || 0, seed = p.seed || 0, lunge = p.lunge || 0;
  const R = RACES[d.race], K = CLASSES[d.cls], L = lookOf(d), fem = L.body === 1, gear = d.gear || {};
  const skin = R.skins[L.skin], hairCol = HAIR_COLORS[L.hairColor][1];
  const tall = HEIGHTS[L.height][1], rw = R.w * BUILDS[L.build][1], accent = ACCENTS[L.accent][1], fs = FEATURE_SIZES[L.feature][1];
  const legH = 16 * R.h * tall, bodyH = 30 * R.h * tall, bw = 28 * rw * (fem ? 0.84 : 1), hr = R.head * HEAD_SIZES[L.head][1];
  const shY = -(legH + bodyH), hy = shY - hr + 4, top = hy - hr, waistY = -legH - 5;
  // every slot is drawn from the item worn there: its tier (0 starter rags, 1 uncommon … 4 legendary), its shape and its colours
  const IH = itemLook(L.helm === 1 ? gear.head : null), IC = itemLook(gear.chest), IL = itemLook(gear.legs), IW = itemLook(gear.weapon), IT = itemLook(gear.trinket);
  const IS = itemLook(gear.shoulders), IB = itemLook(gear.back), IG = itemLook(gear.gloves), IE = itemLook(gear.belt);   // rings are worn but never drawn
  const looks = { head: IH, chest: IC, legs: IL, weapon: IW, trinket: IT, shoulders: IS, back: IB, gloves: IG, belt: IE }, colOf = s => looks[s].col;
  const tH = IH.tier, tC = IC.tier, tL = IL.tier, tW = IW.tier, tT = IT.tier, tS = IS.tier, tB = IB.tier, tG = IG.tier, tE = IE.tier;
  const sS = tS ? IS.style % 3 : 0, sB = tB ? IB.style % 3 : 0, sE = tE ? IE.style % 3 : 0;
  // armour comes in three lines per slot: 0 is the plain one, 1 and 2 change the silhouette
  const sH = tH ? IH.style % 3 : 0, sC = tC ? IC.style % 3 : 0, sL = tL ? IL.style % 3 : 0;
  IW.t = t; IW.seed = seed;
  const armor = K.armor, robe = armor === 'cloth', plate = armor === 'plate';
  const base = DYES[L.dye][1] || K.color;
  const rag = RAGS[L.rags][1], ragD = RAGS[L.rags][2];   // the cloth of the starter rags
  const tone = tier => tier === 1 ? mix(base, '#7d7468', 0.5) : base;          // uncommon cloth is dull, better is full colour
  const metalOf = tier => d.cls === 'paladin' && tier >= 3 ? (tier === 4 ? '#f7dc85' : '#e6c35a') : METAL[tier];
  // trims: the item's accent on uncommon and rare pieces, gold on epics, the element's light on legendaries
  const trimOf = (I, col) => I.tier >= 4 ? mix('#ffffff', I.col, 0.4) : I.tier === 3 ? GOLD : I.acc ? (I.tier === 1 ? mix(I.acc, '#7d7468', 0.4) : I.acc) : shade(col, 0.35);
  const accOf = (I, col) => I.acc ? (I.tier === 1 ? mix(I.acc, '#7d7468', 0.45) : I.acc) : shade(col, -0.3);
  const sway = p.dead ? 0 : Math.sin(t * 2.6 + seed) * 2;
  const jewel = (col, tier, x, y, r) => { if (tier === 4) glowOn(col, 9); ctx.fillStyle = col; circle(x, y, r); glowOff(); ctx.fillStyle = '#fff'; circle(x - r * 0.3, y - r * 0.3, r * 0.35); };

  // pose.only names one slot: just that item is drawn and nothing of the hero inside it (the loot window)
  const only = p.only || '', ga0 = ctx.globalAlpha, gate = part => { if (only) ctx.globalAlpha = part === only ? ga0 : 0; };
  if (gear.special && !only && !p.noPet) specialBehind(gear.special, t, seed, p, bw, shY);
  if (gear.pet && !only && !p.noPet) drawPet(gear.pet, -bw / 2 - 5, t, seed, p, shY);   // its pet stands behind it
  ctx.save();
  if (p.dead) { ctx.translate(-14, -9); ctx.rotate(-Math.PI / 2); ctx.globalAlpha *= 0.6; }
  const bob = p.dead ? 0 : p.moving ? Math.abs(Math.sin(t * 9 + seed)) * 3 : Math.sin(t * 2 + seed);
  const sw = p.moving ? Math.sin(t * 9 + seed) * 4 : 0;
  ctx.translate(lunge * 12, -bob);
  ctx.lineCap = 'round';
  gate('body');

  const cm = tone(tC), cdark = shade(cm, -0.38), ctrim = trimOf(IC, cm), cmetal = metalOf(tC), ccol = colOf('chest');
  const hm = tone(tH), hdark = shade(hm, -0.38), htrim = trimOf(IH, hm), hcol = colOf('head');
  // which headgear covers the top of the head, and which is a hood (line 0 is the class's own headgear)
  const hood = tH > 0 && (sH === 0 ? d.cls === 'warlock' || ((d.cls === 'rogue' || d.cls === 'hunter') && tH >= 2) : robe && sH === 2);
  const crown = tH > 0 && (sH === 0 ? hood || d.cls === 'warrior' || d.cls === 'paladin' || d.cls === 'mage' || (d.cls === 'priest' && tH >= 3) : !(robe && sH === 1));
  const hoodCol = sH === 0 && d.cls === 'rogue' ? '#2a2630' : hdark;

  // ── behind the body: cape or wings, things carried on the back, long hair, hood, ears ──
  gate('chest');
  if (tC === 4 && !p.dead && !only) {   // a legendary chest lights the ground under its wearer
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.24 + Math.sin(t * 2.5 + seed) * 0.08; ctx.fillStyle = ccol; oval(0, 0, bw * 0.95, 5); ctx.restore();
  }
  if (tC === 4 && sC === 2) {   // wings of light
    const flap = p.dead ? 0 : Math.sin(t * 2.4 + seed) * 0.1;
    ctx.save(); ctx.globalAlpha *= 0.88; glowOn(ccol, 12);
    for (const sx of [1, -1]) for (let i = 0; i < 4; i++) {
      const a = -1.95 - i * 0.34 - flap * (i + 1) * 0.5, len = (sx < 0 ? 40 : 30) - i * 6, rx = sx < 0 ? -bw / 2 + 4 : bw / 2 - 8, ry = shY + 9;
      const ex = Math.cos(a) * len * (sx < 0 ? 1 : -0.8), ey = Math.sin(a) * len, nx = -ey / len * 4.5, ny = ex / len * 4.5;
      ctx.fillStyle = i % 2 ? mix('#ffffff', ccol, 0.55) : mix('#ffffff', ccol, 0.3);
      poly([rx, ry, rx + ex * 0.55 + nx, ry + ey * 0.55 + ny, rx + ex, ry + ey, rx + ex * 0.55 - nx, ry + ey * 0.55 - ny]);
    }
    glowOff(); ctx.restore();
  } else if (tC >= 3 && sC === 2) { ctx.fillStyle = cdark; poly([-bw / 2 + 2, shY + 5, -hr - 5, hy - 3, -hr * 0.1, shY + 2]); ctx.strokeStyle = ctrim; ctx.lineWidth = 1.3; line([-bw / 2 + 2, shY + 5, -hr - 5, hy - 3]); }   // a high collar
  gate('back');
  if (tB) {   // the back slot: a cloak that gets longer with every tier. Line 1 is cut into tails, line 2 is a short mantle cape.
    const bm = tone(tB), blow = sway * 0.8 + (p.moving ? 3 : 0), bcol = colOf('back');
    const capeCol = IB.acc ? shade(tB === 1 ? mix(IB.acc, '#7d7468', 0.45) : IB.acc, -0.22) : shade(bm, -0.5);
    const bot = sB === 2 ? shY + bodyH * [0, 0.55, 0.7, 0.85, 1][tB] : [0, shY + bodyH * 0.8, -legH * 0.95, -legH * 0.4, -3][tB], back = (sB === 2 ? 3 : [0, 4, 7, 9, 12][tB]) + blow;
    ctx.fillStyle = capeCol;
    if (sB === 1) poly([-bw / 2 + 3, shY + 2, bw / 2 - 5, shY + 2, bw / 2 - 8, bot, bw / 2 - 13, bot - 9, -bw * 0.12 - back * 0.4, bot + 1, -bw * 0.3 - back * 0.5, bot - 9, -bw / 2 - back, bot]);
    else poly([-bw / 2 + 3, shY + 2, bw / 2 - 5, shY + 2, bw / 2 - 8, bot, -bw / 2 - back, bot]);
    if (tB === 1) { ctx.fillStyle = shade(capeCol, -0.3); zig(-bw / 2 - back, bot - 0.3, bw / 2 - 8 + bw / 2 + back, 5, 3.5); }   // a frayed hem
    if (tB >= 3 && sB !== 1) { ctx.fillStyle = tB === 4 ? bcol : GOLD; if (tB === 4) glowOn(bcol, 6 + Math.sin(t * 3 + seed) * 3); poly([-bw / 2 - back, bot, bw / 2 - 8, bot, bw / 2 - 8, bot - 2.5, -bw / 2 - back + 1, bot - 2.5]); glowOff(); }
    if (tB >= 2) { ctx.fillStyle = tB >= 3 ? GOLD : METAL[2]; circle(-bw / 2 + 4, shY + 3.5, 2.2); if (tB === 4) jewel(bcol, 4, -bw / 2 + 4, shY + 3.5, 1.6); }   // the clasp
    if (tB === 4 && !p.dead) sparkle(IB.fx, -bw / 2 - back * 0.5, bot + 2, bw * 0.8, bodyH + legH, 5, t, seed + 17);
  }
  gate('weapon');
  if (d.cls === 'warrior' && tW >= 1) {   // shield on the back grows with the weapon
    const sx = -bw / 2 - 2, sy = shY + bodyH * 0.55, r = [0, 10, 12, 13, 14][tW];
    ctx.fillStyle = tW === 1 ? '#7a5a36' : metalOf(tW); circle(sx, sy, r);
    if (tW === 1) { ctx.strokeStyle = '#4f3920'; ctx.lineWidth = 1.2; line([sx - 3.5, sy - r + 1.5, sx - 3.5, sy + r - 1.5]); line([sx + 3.5, sy - r + 1.5, sx + 3.5, sy + r - 1.5]); ctx.fillStyle = METAL[1]; circle(sx, sy, 3); }
    else { if (tW >= 3) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, r - 1, 0, TAU); ctx.stroke(); } ctx.fillStyle = base; circle(sx, sy, 5); if (tW === 4) jewel(colOf('weapon'), 4, sx, sy, 2.6); }
  }
  if (d.cls === 'hunter' && tW >= 1) { ctx.fillStyle = WOOD; ctx.save(); ctx.translate(-bw / 2, shY + 6); ctx.rotate(-0.4); ctx.fillRect(-4, -8, 8, 24); ctx.fillStyle = '#ddd'; ctx.fillRect(-3, -13, 2, 6); ctx.fillRect(1, -14, 2, 7); if (tW >= 3) { ctx.fillStyle = GOLD; ctx.fillRect(-4, -8, 8, 2.5); } ctx.restore(); }
  if (d.cls === 'rogue' && tW >= 2) { ctx.save(); ctx.translate(-bw / 2 - 3, shY + bodyH * 0.6); ctx.rotate(-0.6); drawWeapon('dagger', tW, K, IW); ctx.restore(); }
  gate('head');
  if (d.cls === 'shaman' && tH >= 2 && sH === 0) {
    const n = tH === 2 ? 1 : tH === 3 ? 3 : 5, cols = ['#e2572b', '#f0f0f0', '#2bb3a3', '#f5c542', hcol];
    for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(-hr * 0.5, hy - hr * 0.6); ctx.rotate(-0.9 - (i - (n - 1) / 2) * 0.32 - (n > 1 ? 0.3 : 0)); ctx.fillStyle = cols[i]; oval(0, -11 - (tH === 4 ? 2 : 0), 3, 10 + (tH === 4 ? 2 : 0)); ctx.restore(); }
  }
  gate('body');
  ctx.fillStyle = hairCol;
  if (L.hair === 2) { rr(-hr - 2, hy - 6, hr + 3, hr + 15, 5); ctx.fill(); }
  else if (L.hair === 6) { ctx.beginPath(); ctx.moveTo(-hr + 3, hy - 9); ctx.quadraticCurveTo(-hr - 15, hy - 5, -hr - 7, hy + 17); ctx.quadraticCurveTo(-hr - 2, hy + 5, -hr + 4, hy + 1); ctx.closePath(); ctx.fill(); }
  else if (L.hair === 8) oval(-3, hy + 3, hr + 1.5, hr + 2);
  else if (L.hair === 9) { for (let i = 0; i < 5; i++) circle(-hr - 1 + (i % 2 ? 1 : -0.5), hy + 4 + i * 5, 3.5 - i * 0.25); ctx.fillStyle = '#c8322a'; circle(-hr - 0.5, hy + 28, 1.9); }
  else if (L.hair === 10) circle(-hr * 0.85, hy - hr * 0.55, 6.5);
  else if (L.hair === 11) { oval(-hr - 3, hy + 8, 4.6, 10); ctx.fillStyle = accent; circle(-hr - 1.5, hy - 1.5, 2.1); }
  else if (L.hair === 12) circle(-2, hy - 4, hr + 6);
  else if (L.hair === 13) { ctx.strokeStyle = hairCol; ctx.lineWidth = 3.4; for (let i = 0; i < 4; i++) line([-hr + 3 + i * 2.5, hy - 6, -hr - 4 + i * 3, hy + 15 + (i % 2) * 5]); }
  else if (L.hair === 16) for (let i = 0; i < 4; i++) circle(-hr - 1.5 + (i % 2 ? 2 : -1), hy + 1 + i * 6, 4.6 - i * 0.3);
  else if (L.hair === 17) { circle(-hr * 0.72, top + 1.5, 5.6); circle(hr * 0.6, top + 1.5, 5.2); }
  else if (L.hair === 19) poly([-hr + 5, top - 3, -hr - 8, top + 1, -hr - 2, hy - 6, -hr - 12, hy - 2, -hr - 3, hy + 3, -hr - 11, hy + 9, -hr - 1, hy + 10, -hr + 5, hy + 6]);
  else if (L.hair === 20) { ctx.beginPath(); ctx.moveTo(-1, top); ctx.quadraticCurveTo(-hr - 13, top - 13, -hr - 6, hy + 11); ctx.quadraticCurveTo(-hr, hy - 3, -hr + 5, top + 5); ctx.closePath(); ctx.fill(); ctx.fillStyle = accent; circle(-3.5, top + 0.5, 2.2); }
  else if (L.hair === 22) { rr(-hr - 1.5, hy - 6, hr + 3, hr + 10, 5); ctx.fill(); }
  if (L.acc === 6) { ctx.save(); ctx.translate(-hr * 0.55, hy - hr * 0.55); ctx.rotate(-1.05); ctx.fillStyle = accent; oval(0, -10, 2.8, 9.5); ctx.strokeStyle = shade(accent, -0.35); ctx.lineWidth = 0.9; line([0, -1, 0, -19]); ctx.restore(); }
  if (hood) {
    gate('head'); ctx.fillStyle = hoodCol; circle(-1.5, hy - 1, hr + 3);
    if (only === 'head') { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; circle(0, hy, hr); ctx.restore(); }   // with no head inside, the hood shows its opening
    gate('body');
  }
  ctx.fillStyle = skin;
  if (d.race === 'elf') poly([-hr * 0.5, hy - 3, -hr - 13 * fs, hy - 12 * fs, -hr * 0.7, hy + 4]);
  if (d.race === 'troll') poly([-hr * 0.5, hy - 3, -hr - 12, hy - 18, -hr * 0.7, hy + 4]);
  if (d.race === 'goblin') poly([-hr * 0.4, hy - 4, -hr - 17 * fs, hy - 7 * fs, -hr * 0.6, hy + 6]);
  if (d.race === 'orc') poly([-hr * 0.6, hy - 3, -hr - 5, hy - 6, -hr * 0.7, hy + 4]);
  if (d.race === 'minotaur') { ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = fem ? 4 : 5; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * hr * 0.7, hy - hr * 0.45); ctx.quadraticCurveTo(sx * (hr + 12 * fs), hy - hr * 0.6, sx * (hr + 9 * fs), hy - hr - 11 * fs); ctx.stroke(); } }

  // ── legs ──
  const lw = (fem ? 7 : 8) * rw, legTop = -legH - 2, legX = [-lw - rw + sw * 0.5, rw - sw * 0.5];
  const lm = tone(tL), ltrim = trimOf(IL, lm), lcol = colOf('legs'), lacc = accOf(IL, lm);
  const bareLeg = x => {
    ctx.fillStyle = skin; ctx.fillRect(x + 1, legTop, lw - 2, legH + 1); rr(x, -3.5, lw + 2.5, 3.5, 1.5); ctx.fill();
    if (L.feet === 1) { ctx.fillStyle = '#4a321f'; ctx.fillRect(x, -1.1, lw + 2.5, 1.1); ctx.fillRect(x + lw * 0.45, -3.6, 1.3, 2.6); ctx.fillRect(x + 1, -5.2, lw - 2, 1.1); }   // sandals
    else if (L.feet === 2) { ctx.fillStyle = '#4a321f'; ctx.fillRect(x, -legH * 0.4, lw, legH * 0.4); rr(x - 0.5, -4, lw + 3, 4, 1.5); ctx.fill(); ctx.fillStyle = '#6b4a2e'; ctx.fillRect(x, -legH * 0.4, lw, 1.4); }   // boots
    else if (L.feet === 3) { ctx.fillStyle = '#d8cbb2'; rr(x, -3.5, lw + 2.5, 3.5, 1.5); ctx.fill(); for (let i = 0; i < 3; i++) ctx.fillRect(x + 0.6, -legH * 0.5 + i * 2.8, lw - 1.2, 1.5); }   // wraps
  };
  gate('legs');
  if (robe) {
    // cloth wearers: the leg slot is the skirt of the robe
    if (tL === 0) legX.forEach(bareLeg);
    else if (tL === 1) for (const x of legX) { ctx.fillStyle = '#33271f'; rr(x - 0.5, -4, lw + 3, 4, 1.5); ctx.fill(); }
    const hem = tL === 0 ? -legH * 0.45 : tL === 1 ? -3 : 0, flare = [1, 3, 5, 6, 7][tL], hw = bw / 2 + flare;
    ctx.fillStyle = tL === 0 ? ragD : tL === 1 ? shade(lm, -0.18) : lm;
    poly([-bw / 2, waistY, bw / 2, waistY, hw, hem, -hw, hem]);
    if (tL === 0) zig(-hw, hem - 0.3, hw * 2, 6, legH * 0.22);
    if (tL >= 2) {
      if (tL >= 3) { ctx.fillStyle = ltrim; ctx.fillRect(-1.5, waistY + 3, 3, hem - waistY - 6); }
      if (tL === 4) glowOn(lcol, 8);
      ctx.fillStyle = tL === 4 ? lcol : tL === 3 ? ltrim : shade(lm, -0.38);
      poly([-hw, hem, hw, hem, hw - 0.6, hem - 4, -hw + 0.6, hem - 4]); glowOff();
      if (tL >= 3) { ctx.fillStyle = tL === 4 ? '#fff' : shade(lm, -0.38); for (let i = -2; i <= 2; i++) if (i) circle(i * hw * 0.36, hem - 7.5, 1.1); }
    }
    const at = f => [bw / 2 + (hw - bw / 2) * f, waistY + (hem - waistY) * f];   // half width and height of the skirt, f of the way down
    if (sL === 1) {          // split skirt: open at the front over a darker lining
      const [w1, y1] = at(0.2), slit = 4 + flare;
      ctx.fillStyle = shade(lm, -0.55); poly([2, y1, 2 + slit, hem, 2 - slit, hem]);
      ctx.strokeStyle = tL >= 3 ? ltrim : lacc; ctx.lineWidth = 1.3; line([2 - slit, hem, 2, y1, 2 + slit, hem]);
      if (w1 && tL >= 2 && !only) { ctx.fillStyle = skin; ctx.fillRect(0.5, hem - 5, 3, 5); ctx.fillStyle = '#33271f'; rr(0, hem - 2.5, 5, 2.5, 1); ctx.fill(); }
    } else if (sL === 2) {   // layered skirt: two bands across it
      for (const f of [0.38, 0.68]) { const [w1, y1] = at(f), [w2, y2] = at(f + 0.1); ctx.fillStyle = tL >= 3 ? ltrim : lacc; poly([-w1, y1, w1, y1, w2, y2, -w2, y2]); }
    }
  } else {
    if (only === 'legs') { ctx.fillStyle = tL === 1 ? '#5a4b3e' : shade(lm, -0.55); ctx.fillRect(legX[0], legTop - 3, legX[1] + lw - legX[0], 5); }   // shown on their own, the two legs get a waist
    for (const x of legX) {
      if (tL === 0) {
        bareLeg(x);
        ctx.fillStyle = ragD; ctx.fillRect(x, legTop, lw, legH * 0.42); zig(x, legTop + legH * 0.42 - 0.3, lw, 3, legH * 0.18);
      } else if (tL === 1) {
        ctx.fillStyle = '#5a4b3e'; ctx.fillRect(x, legTop, lw, legH + 2);
        ctx.fillStyle = '#75624f'; ctx.fillRect(x + 1, legTop + legH * 0.5, lw * 0.55, legH * 0.22);
        ctx.fillStyle = '#33271f'; rr(x - 0.5, -4, lw + 3, 4, 1.5); ctx.fill();
      } else {
        const bootH = legH * (tL >= 3 ? 0.62 : 0.45);
        ctx.fillStyle = shade(lm, -0.55); ctx.fillRect(x, legTop, lw, legH + 2);
        if (armor === 'mail') { ctx.fillStyle = shade(lm, -0.2); for (let i = 0; i < 3; i++) ctx.fillRect(x + 1 + i * lw * 0.3, legTop + legH * 0.28, lw * 0.16, 1.6); }
        ctx.fillStyle = plate ? metalOf(tL) : armor === 'mail' ? '#3a332f' : LEATHER;
        ctx.fillRect(x - 0.5, -bootH, lw + 1, bootH); rr(x - 0.5, -4.5, lw + 3.5, 4.5, 1.5); ctx.fill();
        if (plate || tL >= 3) { ctx.fillStyle = plate ? shade(metalOf(tL), 0.2) : shade(lm, -0.15); circle(x + lw / 2, -bootH - 0.5, lw * 0.44); }
        ctx.fillStyle = ltrim; ctx.fillRect(x - 0.5, -bootH, lw + 1, tL >= 3 ? 2 : 1.4);
        if (tL === 4) { poly([x, -bootH * 0.45, x - 5.5, -bootH * 0.45 - 6, x, -bootH * 0.45 - 4.5]); jewel(lcol, 4, x + lw / 2, -bootH - 0.5, 1.9); }
      }
      if (sL === 2) {        // greaves: a stripe down the thigh and a pointed knee
        const bootH = legH * (tL >= 3 ? 0.62 : 0.45);
        ctx.fillStyle = lacc; ctx.fillRect(x + lw * 0.36, legTop, lw * 0.28, legH - bootH + 2);
        if (tL >= 2) { ctx.fillStyle = plate ? metalOf(tL) : tL >= 3 ? ltrim : LEATHER; poly([x + lw / 2 - 3, -bootH + 1, x + lw / 2 + 1, -bootH - 5 - tL, x + lw / 2 + 3.5, -bootH + 1]); }
      }
    }
    if (sL === 1) {          // a kilt of three flaps over the legs
      const kb = -legH * 0.4;
      for (let i = -1; i <= 1; i++) { const x = i * bw * 0.3; ctx.fillStyle = i ? shade(lacc, -0.22) : lacc; poly([x - bw * 0.19, legTop - 1, x + bw * 0.19, legTop - 1, x + bw * 0.16, kb, x, kb + 3.5, x - bw * 0.16, kb]); }
      if (tL >= 3) { if (tL === 4) glowOn(lcol, 6); ctx.fillStyle = tL === 4 ? lcol : ltrim; for (let i = -1; i <= 1; i++) circle(i * bw * 0.3, kb - 2, 1.4); glowOff(); }
    }
  }
  if (tL === 4 && !p.dead) sparkle(IL.fx, 0, 1, bw + 14, legH + 4, 5, t, seed + 11);

  // ── chest ──
  const torso = () => {
    if (!fem) return rr(-bw / 2, shY, bw, bodyH + 2, 7);
    const b = shY + bodyH + 2, hw = bw / 2;
    ctx.beginPath(); ctx.moveTo(-hw + 4, shY); ctx.lineTo(hw - 4, shY); ctx.quadraticCurveTo(hw, shY, hw, shY + 5);
    ctx.quadraticCurveTo(hw * 0.58, shY + bodyH * 0.62, hw * 0.98, b); ctx.lineTo(-hw * 0.98, b);
    ctx.quadraticCurveTo(-hw * 0.58, shY + bodyH * 0.62, -hw, shY + 5); ctx.quadraticCurveTo(-hw, shY, -hw + 4, shY); ctx.closePath();
  };
  const emblemY = shY + bodyH * 0.46;
  gate('chest');
  ctx.fillStyle = tC === 0 ? rag : cm; torso(); ctx.fill();
  ctx.save(); torso(); ctx.clip();
  if (tC === 0) {   // starter rags, in the style and cloth the hero chose
    const RS = L.ragStyle, patch = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); ctx.strokeStyle = ragD; ctx.lineWidth = 0.9; ctx.setLineDash([1.6, 1.4]); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]); };
    if (RS === 1) { ctx.fillStyle = skin; ctx.fillRect(-3.4, shY, 6.8, bodyH * 0.66); ctx.fillStyle = ragD; ctx.fillRect(-4.4, shY, 1.2, bodyH * 0.66); ctx.fillRect(3.2, shY, 1.2, bodyH * 0.66); }   // open vest
    else if (RS === 5) { ctx.fillStyle = skin; poly([-1, shY, bw / 2, shY, bw / 2, shY + bodyH * 0.55]); ctx.strokeStyle = ragD; ctx.lineWidth = 1.4; line([-1, shY, bw / 2, shY + bodyH * 0.55]); }   // one shoulder bare
    else { ctx.fillStyle = skin; poly([-4.5, shY, 4.5, shY, 0, shY + 6.5]); }
    if (RS === 0 || RS === 4) { patch(-bw * 0.36, shY + bodyH * 0.42, 7 * R.w, 6.5 * R.h, mix(base, rag, 0.5)); ctx.fillStyle = ragD; ctx.fillRect(bw * 0.12, shY + bodyH * 0.2, 4.5 * R.w, 4 * R.h); }
    if (RS === 4) { patch(bw * 0.05, shY + bodyH * 0.56, 6 * R.w, 5 * R.h, mix(accent, rag, 0.45)); patch(-bw * 0.4, shY + bodyH * 0.12, 5 * R.w, 4.5 * R.h, mix('#e9e6de', rag, 0.5)); }
    if (RS === 2) { ctx.strokeStyle = shade(accent, -0.15); ctx.lineWidth = 3.6; line([-bw / 2, shY + 3, bw / 2, waistY - 1]); }   // a sash across the chest
    if (RS === 3) { ctx.fillStyle = ragD; for (let i = 1; i <= 3; i++) ctx.fillRect(-bw / 2, shY + 2 + i * bodyH / 4.8, bw, 2.2); }   // stripes
    ctx.fillStyle = ROPE; ctx.fillRect(-bw / 2, waistY, bw, 2.4); circle(3, waistY + 1.2, 2); ctx.fillRect(2.2, waistY + 1, 1.6, 5.5 * R.h);
  } else {
    if (plate) {
      if (tC === 1) { ctx.fillStyle = cmetal; rr(-bw * 0.3, shY + 3, bw * 0.6, bodyH * 0.42, 3); ctx.fill(); ctx.fillStyle = shade(cmetal, -0.4); circle(-bw * 0.22, shY + 6, 0.9); circle(bw * 0.22, shY + 6, 0.9); }
      else {
        ctx.fillStyle = cmetal; rr(-bw / 2 + 2.5, shY + 2.5, bw - 5, bodyH * 0.52, 5); ctx.fill();
        if (tC >= 3) { ctx.strokeStyle = ctrim; ctx.lineWidth = 1.5; rr(-bw / 2 + 2.5, shY + 2.5, bw - 5, bodyH * 0.52, 5); ctx.stroke(); ctx.fillStyle = shade(cmetal, -0.18); ctx.fillRect(-bw / 2, shY + bodyH * 0.6, bw, 2); ctx.fillRect(-bw / 2, shY + bodyH * 0.72, bw, 2); }
        else { ctx.fillStyle = shade(cmetal, -0.25); ctx.fillRect(-1, shY + 4, 2, bodyH * 0.5 - 3); }
      }
    } else if (armor === 'mail') {
      ctx.strokeStyle = cdark; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
      for (let i = 1; i <= (tC === 1 ? 2 : 3); i++) line([-bw / 2 + 3, shY + i * bodyH / 4.4 + 2, bw / 2 - 3, shY + i * bodyH / 4.4 + 2]);
      ctx.setLineDash([]);
    } else if (armor === 'leather') {
      ctx.strokeStyle = cdark; ctx.lineWidth = 2.2; line([-7, shY + 3, 0, shY + bodyH * 0.5, 7, shY + 3]);
      if (tC >= 2) { ctx.strokeStyle = '#4a321f'; ctx.lineWidth = 3.4; line([-bw / 2, shY + 4, bw / 2, waistY]); if (tC >= 3) { ctx.fillStyle = ctrim; for (let i = 1; i <= 3; i++) circle(-bw / 2 + bw * i / 4, shY + 4 + (waistY - shY - 4) * i / 4, 1.2); } }
    } else {
      if (tC === 1) { ctx.fillStyle = cdark; poly([-5, shY, 5, shY, 0, shY + 7]); }
      else { ctx.fillStyle = ctrim; ctx.fillRect(-1.5, shY + 3, 3, bodyH); ctx.fillStyle = cdark; poly([-bw / 2, shY, bw / 2, shY, bw / 2 - 3, shY + 8 + tC, 0, shY + 10 + tC * 1.5, -bw / 2 + 3, shY + 8 + tC]); }
    }
    if (tC >= 2 && !robe) { ctx.fillStyle = ctrim; ctx.fillRect(-bw / 2, shY, bw, 2.4); }
    if (robe && tC >= 3) { ctx.strokeStyle = ctrim; ctx.lineWidth = 1.4; line([-bw / 2 + 3, shY + 8 + tC, 0, shY + 10 + tC * 1.5, bw / 2 - 3, shY + 8 + tC]); }
    if (sC === 1) {          // a tabard hangs down the front
      const tc = accOf(IC, cm);
      ctx.fillStyle = tc; ctx.fillRect(-bw * 0.25, shY, bw * 0.5, bodyH + 3);
      ctx.fillStyle = tC >= 3 ? ctrim : shade(tc, 0.4); ctx.fillRect(-bw * 0.25, shY, 1.4, bodyH + 3); ctx.fillRect(bw * 0.25 - 1.4, shY, 1.4, bodyH + 3);
      if (tC === 2) { ctx.fillStyle = shade(tc, 0.4); circle(0, emblemY, 2.6); }
    } else if (sC === 2) {   // banded armour
      ctx.fillStyle = IC.acc && tC >= 2 ? shade(IC.acc, -0.1) : cdark; for (let i = 1; i <= 3; i++) ctx.fillRect(-bw / 2, shY + 1 + i * bodyH / 4.6, bw, 1.8);
    }
    if (!tE) { ctx.fillStyle = robe ? ROPE : '#3b2e25'; ctx.fillRect(-bw / 2, waistY, bw, 2.2); }   // no belt won yet: a plain cord
    if (tC === 3) { ctx.fillStyle = ctrim; if (sC === 1) { rays(0, emblemY, 2, 5.5, 8, 0.39, 1.1); circle(0, emblemY, 2.4); } else poly([0, emblemY - 4.5, 3.6, emblemY, 0, emblemY + 4.5, -3.6, emblemY]); }
  }
  if (tE) {   // the belt slot: wider with every tier, a buckle from rare upward. Line 1 is studded, line 2 carries a pouch.
    gate('belt');
    const em = tone(tE), ecol = colOf('belt'), eh = [0, 3, 3.8, 4.6, 5.2][tE], ey = waistY - (eh - 3) / 2;
    ctx.fillStyle = tE === 1 ? '#5a4632' : robe ? shade(em, -0.3) : plate ? shade(metalOf(tE), -0.3) : '#3b2e25'; ctx.fillRect(-bw / 2, ey, bw, eh);
    if (tE >= 3) { ctx.fillStyle = trimOf(IE, em); ctx.fillRect(-bw / 2, ey, bw, 0.9); ctx.fillRect(-bw / 2, ey + eh - 0.9, bw, 0.9); }
    if (sE === 1) { ctx.fillStyle = tE >= 3 ? GOLD : METAL[2]; for (let i = -2; i <= 2; i++) if (i) circle(i * bw * 0.19, ey + eh / 2, 0.95); }
    if (sE === 2) { ctx.fillStyle = LEATHER; rr(-bw * 0.42, ey + eh - 0.5, 5.5, 5, 1.2); ctx.fill(); ctx.fillStyle = tE >= 3 ? GOLD : '#2a1f16'; ctx.fillRect(-bw * 0.42 + 2, ey + eh + 0.6, 1.5, 1.5); }
    if (tE >= 2) { ctx.fillStyle = tE >= 3 ? GOLD : METAL[2]; ctx.fillRect(-3.6, ey - 1, 7.2, eh + 2); ctx.fillStyle = ecol; ctx.fillRect(-2, ey + 0.5, 4, eh - 1); }
    if (tE === 4) jewel(ecol, 4, 0, ey + eh / 2, 2);
    gate('chest');
  }
  ctx.restore();
  if (tC === 0) { ctx.fillStyle = rag; zig(-bw / 2 * 0.94, shY + bodyH + 1.4, bw * 0.94, 5, 4.5 * R.h); }
  if (tC === 4) {   // the emblem of a legendary chest burns with its element
    const k = 1 + Math.sin(t * 3 + seed) * 0.12;
    glowOn(ccol, 10 + Math.sin(t * 3 + seed) * 4); ctx.fillStyle = '#fff';
    if (sC === 1) { rays(0, emblemY, 2.2, 6.5 * k, 8, t * 0.6, 1.2); circle(0, emblemY, 2.6); } else poly([0, emblemY - 5 * k, 4 * k, emblemY, 0, emblemY + 5 * k, -4 * k, emblemY]);
    glowOff();
  }
  if (tC === 4 && !p.dead) sparkle(IC.fx, 0, shY + bodyH, bw + 18, bodyH + 16, 7, t, seed + 5);
  // the shoulder slot: nothing until a piece is won, then it grows with the tier. Line 1 is spiked, line 2 a fur or feather mantle.
  gate('shoulders');
  if (tS) {
    const sm = tone(tS), sdark = shade(sm, -0.38), strim = trimOf(IS, sm), smetal = metalOf(tS), scol = colOf('shoulders'), mail = armor === 'mail';
    for (const sx of [-1, 1]) {
      const x = sx * bw / 2, y = shY + 5;
      if (plate) {
        const r = [0, 4.5, 7, 8.5, 10][tS];
        if (tS === 4) { ctx.fillStyle = shade(smetal, -0.15); poly([x - 5, y - 6, x + sx * 3, y - 18, x + 5, y - 6]); }
        ctx.fillStyle = smetal; circle(x, y, r);
        if (tS >= 3) { ctx.strokeStyle = strim; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, r - 0.8, Math.PI, 0); ctx.stroke(); }
      } else if (!robe) {
        const r = (mail ? [0, 4.2, 5.5, 7, 8] : [0, 3.6, 4.5, 6, 7])[tS], col = mail ? sdark : tS === 1 ? '#6b4a2e' : LEATHER;
        if (tS === 4) { ctx.fillStyle = col; poly([x - 4, y - 4, x + sx * 5, y - 14, x + 4, y - 4]); }
        ctx.fillStyle = col; circle(x, y, r);
        if (tS >= 3) { ctx.fillStyle = strim; circle(x, y - 1, 1.8); }
      } else {
        const out = [0, 3, 5, 6, 9][tS], up = [0, 1, 0, 0, -6][tS];
        ctx.fillStyle = tS === 1 ? shade(sm, -0.2) : sdark; poly([x - sx * 3, shY - 1, x + sx * out, shY + up, x - sx * 1, shY + 9]);
        if (tS >= 2) { ctx.strokeStyle = strim; ctx.lineWidth = 1.3; line([x - sx * 3, shY - 1, x + sx * out, shY + up]); }
      }
      if (sS === 1 && !robe) {   // spiked
        ctx.fillStyle = plate ? shade(smetal, -0.12) : mail ? sdark : LEATHER;
        poly([x - 4, y - 3, x + sx * (2 + tS), y - 7 - tS * 2, x + 4, y - 3]); if (tS >= 3) poly([x - sx * 5 - 3, y - 4, x - sx * 4, y - 8 - tS, x - sx * 5 + 3, y - 4]);
      } else if (sS === 1) { ctx.fillStyle = strim; poly([x - 2, shY - 1, x + sx * 2, shY - 6 - tS * 1.5, x + 2, shY - 1]); }   // cloth: a small spire
      if (sS === 2) {            // a mantle of fur, or of feathers on cloth
        ctx.fillStyle = robe ? mix(IS.acc || sm, '#ffffff', 0.35) : ['#d8cbb2', '#8a7a68', '#efeae0', '#4a4a52'][(IS.n + 4) % 4];
        for (let i = 0; i < 3; i++) circle(x - sx * i * 3.6, shY + 2 - (i === 1 ? 1.2 : 0), 3 + tS * 0.4);
      }
      if (tS === 4) jewel(scol, 4, x + (robe ? sx * 5 : 0), robe ? shY - 2 : y, 2.1);
    }
    if (tS === 4 && !p.dead) sparkle(IS.fx, 0, shY + 10, bw + 24, 22, 4, t, seed + 9);
  }

  // ── head, hair and face ──
  gate('body');
  ctx.fillStyle = skin; circle(0, hy, hr);
  if (L.jaw === 1) { rr(-hr * 0.74, hy + 1, hr * 1.56, hr - 0.5, 4); ctx.fill(); }
  else if (L.jaw === 2) poly([-hr * 0.6, hy + hr * 0.66, hr * 0.78, hy + hr * 0.66, hr * 0.2, hy + hr + 4.5]);
  else if (L.jaw === 3) { circle(-hr * 0.52, hy + hr * 0.5, hr * 0.46); circle(hr * 0.58, hy + hr * 0.5, hr * 0.46); }
  if (!crown && L.hair > 0) {
    ctx.fillStyle = hairCol;
    // the minotaur's eyes sit higher, so its hair stops higher too
    const capHair = () => { ctx.beginPath(); if (d.race === 'minotaur') ctx.arc(0, hy, hr, Math.PI + 0.5, -0.5); else ctx.arc(0, hy - 3, hr, Math.PI, 0); ctx.closePath(); ctx.fill(); };
    if (L.hair === 3) poly([-8, top + 4, -5, top - 14, 0, top - 2, 4, top - 12, 8, top + 4]);
    else if (L.hair === 4) { circle(-2, top - 2, 5); ctx.fillRect(-hr, hy - hr * 0.3, 4, hr); }
    else if (L.hair === 5) { circle(-7, top + 2, 7); circle(2, top - 1, 8); circle(10, top + 3, 6); }
    else if (L.hair === 7) { capHair(); poly([-hr, hy - 3, -hr - 1, top - 3, -hr * 0.45, top + 1, -3, top - 9, hr * 0.3, top + 1, hr * 0.8, top - 6, hr, hy - 3]); }
    else if (L.hair === 12) { ctx.beginPath(); ctx.arc(0, hy - 3, hr + 3.5, Math.PI, 0); ctx.closePath(); ctx.fill(); }
    else if (L.hair === 14) { capHair(); circle(hr * 0.42, top + 2.5, 6.5); circle(hr * 0.02, top + 1, 5); }
    else if (L.hair === 15) { capHair(); poly([-hr * 0.3, top + 0.5, hr + 2.5, hy - 6, hr + 0.5, hy - 1.5, hr * 0.25, top + 6.5]); }
    else if (L.hair === 18) { capHair(); zig(-hr + 1.5, hy - 3.3, hr * 2 - 3, 5, 2.4); }
    else if (L.hair === 21) { capHair(); rr(-hr * 0.82, top - 5.5, hr * 1.64, 8, 2); ctx.fill(); }
    else if (L.hair === 22) { capHair(); poly([-hr - 1.5, hy - 4, -hr + 3, hy - 4, -hr + 2, hy + 10, -hr - 1.5, hy + 10]); poly([hr - 3, hy - 4, hr + 1.5, hy - 4, hr + 1.5, hy + 10, hr - 1.2, hy + 10]); }
    else if (L.hair === 23) poly([-hr * 0.92, hy - 5, -hr * 0.5, top - 3, hr * 0.55, top - 3, hr * 0.95, hy - 4.5, hr * 0.7, hy - 4, hr * 0.38, top + 2.5, -hr * 0.4, top + 2.5, -hr * 0.68, hy - 4.5]);
    else capHair();
    if (L.streak && ![3, 4, 5, 23].includes(L.hair)) { ctx.fillStyle = HAIR_COLORS[L.streak - 1][1]; poly([hr * 0.12, top + 0.6, hr * 0.6, top + 2.4, hr * 0.92, hy - 3.4, hr * 0.5, hy - 3.2]); }
  }
  if (L.beard > 0 && !fem) {
    ctx.fillStyle = hairCol;
    if (L.beard === 1) { ctx.save(); ctx.globalAlpha *= 0.4; ctx.beginPath(); ctx.arc(1, hy + 2, hr - 1, 0.12 * Math.PI, 0.8 * Math.PI); ctx.closePath(); ctx.fill(); ctx.restore(); }
    else if (L.beard === 2) oval(5, hy + hr * 0.72, hr * 0.55, hr * 0.4);
    else if (L.beard === 3) oval(4, hy + hr * 0.8, hr * 0.85, hr * 0.95);
    else if (L.beard === 4) { rr(2, hy + 5, 11, 3.2, 1.6); ctx.fill(); }
    else if (L.beard === 5) oval(8, hy + hr * 0.86, 3, 4.6);
    else if (L.beard === 7) { oval(-hr * 0.52, hy + hr * 0.42, 3.3, 5.8); oval(hr * 0.82, hy + hr * 0.46, 2.4, 5); }
    else if (L.beard === 8) { rr(1.5, hy + 5, 12, 2.8, 1.4); ctx.fill(); circle(1.2, hy + 4, 1.9); circle(13.8, hy + 4, 1.9); }
    else if (L.beard === 9) { ctx.beginPath(); ctx.arc(1, hy + 1.5, hr - 0.3, 0.04 * Math.PI, 0.96 * Math.PI); ctx.closePath(); ctx.fill(); oval(4, hy + hr * 0.86, hr * 0.78, hr * 0.56); }
    else if (L.beard === 10) oval(7.5, hy + hr * 0.84, 1.8, 2.7);
    else if (L.beard === 11) { oval(5.5, hy + hr * 0.68, hr * 0.55, hr * 0.34); poly([1, hy + hr * 0.7, 5.6, hy + hr * 0.7, 2.6, hy + hr + 9]); poly([5.8, hy + hr * 0.7, 10.8, hy + hr * 0.7, 8.6, hy + hr + 9]); }
    else { oval(5, hy + hr * 0.72, hr * 0.55, hr * 0.4); for (let i = 0; i < 3; i++) circle(5.5, hy + hr * 0.72 + 6 + i * 4.2, 2.7 - i * 0.4); ctx.fillStyle = GOLD; circle(5.5, hy + hr * 0.72 + 18, 1.6); }
  }
  if (d.race === 'minotaur') { ctx.fillStyle = shade(skin, 0.3); oval(hr * 0.5, hy + 6, 9, 6.5); ctx.fillStyle = '#2a170d'; circle(hr * 0.5 + 4, hy + 5, 1.5); ctx.strokeStyle = '#e6c35a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hr * 0.5 + 3, hy + 11, 3, 0, Math.PI); ctx.stroke(); }
  const ey = d.race === 'minotaur' ? hy - 3 : hy + 1, er = fem ? 2.3 : 2;
  if (L.mark === 2) { ctx.fillStyle = accent; ctx.fillRect(1, ey + 4, 7, 1.8); ctx.fillRect(1, ey + 7.2, 5.5, 1.8); }
  if (L.mark === 5) { ctx.fillStyle = shade(skin, -0.32); for (const [fx, fy] of [[2.5, 4.2], [5, 5.6], [7.5, 4.4], [10, 5.6], [12, 4.2]]) circle(fx, ey + fy, 0.75); }
  if (L.mark === 6) { ctx.strokeStyle = accent; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(8, ey, 7.2, Math.PI * 0.62, Math.PI * 1.42); ctx.stroke(); line([1.5, ey + 6.5, 4.5, ey + 9]); }
  if (L.mark === 4) { ctx.fillStyle = 'rgba(240,100,125,.6)'; circle(7, ey + 5.5, 3); }
  if (L.mark === 10) { ctx.strokeStyle = accent; ctx.lineWidth = 1.4; line([0.5, ey + 3.6, 5, ey + 4.6]); line([0.5, ey + 6.2, 5, ey + 6.6]); line([9.5, ey + 4.6, 13, ey + 3.6]); line([9.5, ey + 6.6, 13, ey + 6.2]); }
  if (L.mark === 11) { ctx.fillStyle = accent; rays(3.2, ey + 6, 1, 3.4, 5, -0.3, 0.9); circle(3.2, ey + 6, 1.2); }
  if (L.mark === 12) { ctx.save(); ctx.globalAlpha *= 0.85; ctx.fillStyle = accent; rr(-1.5, ey - 3.3, hr + 1, 6.6, 3); ctx.fill(); ctx.restore(); }
  if (L.mark === 13) { ctx.fillStyle = accent; ctx.fillRect(6.2, hy + 9.5, 2.8, hr - 9.5); }
  if (L.nose && d.race !== 'minotaur') {   // the minotaur has its snout
    ctx.fillStyle = shade(skin, -0.2);
    if (L.nose === 1) circle(8, ey + 4.2, 1.2);
    else if (L.nose === 2) { circle(8.6, ey + 4.2, 2.3); ctx.fillStyle = shade(skin, 0.25); circle(8, ey + 3.6, 0.8); }
    else if (L.nose === 3) poly([6.6, ey + 2, 12.4, ey + 5.2, 7.2, ey + 5.8]);
    else oval(8, ey + 4.6, 3.3, 1.7);
  }
  const eyeCol = EYES[L.eyes][1], eyeXs = L.mark === 3 ? [4] : [4, 10];
  for (const x of eyeXs) {
    if (L.eyeShape === 1) { ctx.fillStyle = '#ffffff'; circle(x, ey, er + 1.5); }   // big: white around the iris
    if (EYES[L.eyes][2]) glowOn(eyeCol, 8);
    ctx.fillStyle = eyeCol;
    if (L.eyeShape === 2) oval(x, ey, er * 1.3, er * 0.55);
    else if (L.eyeShape === 5) oval(x, ey, er * 0.75, er * 1.35);
    else circle(x, ey, er);
    glowOff();
    if (L.eyeShape === 1) { ctx.fillStyle = '#ffffff'; circle(x - 0.7, ey - 0.8, 0.7); }
    else if (L.eyeShape === 3) { ctx.fillStyle = shade(skin, -0.12); ctx.fillRect(x - er - 0.6, ey - er - 0.6, er * 2 + 1.2, er + 0.5); }   // sleepy lids
    else if (L.eyeShape === 4) { ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1; line([x + er * 0.5, ey - er * 0.8, x + er + 1.4, ey - er - 1.6]); line([x - er * 0.2, ey - er, x + 0.2, ey - er - 2.2]); }
  }
  if (L.brows && L.face !== 4 && L.face !== 5) {   // eyebrows; the Angry and Surprised faces bring their own
    ctx.strokeStyle = shade(skin, -0.62); ctx.lineWidth = [0, 1, 2, 3, 1.5][L.brows];   // dark, so they show against skin and fringe alike
    const by = ey - er - 1.3;
    for (const x of eyeXs) {
      if (L.brows === 4) { ctx.beginPath(); ctx.moveTo(x - 2.6, by + 0.9); ctx.quadraticCurveTo(x, by - 2.4, x + 2.6, by + 0.6); ctx.stroke(); }
      else line([x - 2.5, by + (x < 7 ? 0.2 : -0.2), x + 2.5, by + (x < 7 ? -0.2 : 0.2)]);
    }
  }
  const lips = fem && d.race !== 'orc' && d.race !== 'troll' && d.race !== 'minotaur' && d.race !== 'undead';
  if (fem) {
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1; line([5.2, ey - 1.8, 7, ey - 3.6]); if (L.mark !== 3) line([11.2, ey - 1.8, 13, ey - 3.6]);
    if (lips && L.face === 0) { ctx.fillStyle = '#c0566a'; oval(7.5, hy + 8, 2.3, 1.1); }
  }
  // expression: brows and a mouth (the minotaur's snout and the undead's stitches stand in for the mouth)
  ctx.strokeStyle = shade(skin, -0.6); ctx.lineWidth = 1.5;
  if (L.face === 4) { line([1.2, ey - 5.6, 5.8, ey - 3.6]); if (L.mark !== 3) line([13, ey - 5.6, 8.4, ey - 3.6]); }
  if (L.face === 5) { line([1.8, ey - 5.2, 6, ey - 6.2]); if (L.mark !== 3) line([8.4, ey - 6.2, 12.6, ey - 5.2]); }
  if (L.face && d.race !== 'minotaur' && d.race !== 'undead') {
    const my = hy + 8, mcol = lips ? '#b04a60' : shade(skin, -0.55);
    ctx.strokeStyle = mcol; ctx.fillStyle = mcol; ctx.lineWidth = 1.4;
    if (L.face === 1) { ctx.beginPath(); ctx.arc(7.5, my - 2.2, 3.4, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke(); }
    else if (L.face === 2) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(7.5, my - 1.2, 3.6, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else if (L.face === 3) { ctx.beginPath(); ctx.arc(7.5, my + 3, 3.4, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
    else if (L.face === 4) line([5, my + 0.6, 10.5, my + 0.6]);
    else if (L.face === 5) oval(7.5, my + 0.4, 1.7, 2.2);
    else if (L.face === 6) { ctx.beginPath(); ctx.moveTo(4.8, my - 0.2); ctx.quadraticCurveTo(8.5, my + 2.6, 11.2, my - 2); ctx.stroke(); }
    else if (L.face === 7) { ctx.fillStyle = '#5a1f1f'; ctx.beginPath(); ctx.arc(7.5, my - 1.4, 3.8, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e8707a'; oval(7.5, my + 1.1, 2, 1.1); }
    else { ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(8.2, my, 1.5, 0, TAU); ctx.stroke(); }
  }
  if (L.mark === 7) { ctx.fillStyle = '#efe9da'; ctx.save(); ctx.translate(8.5, ey + 4.2); ctx.rotate(-0.12); ctx.fillRect(-4.5, -1.4, 9, 2.8); ctx.restore(); }
  if (L.acc === 1) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(-hr * 0.38, hy + 7, 2.5, 0, TAU); ctx.stroke(); }
  if (L.acc === 2) {
    ctx.fillStyle = 'rgba(200,230,255,.22)'; circle(4, ey, 3.2); circle(10.3, ey, 3.2);
    ctx.strokeStyle = '#26262b'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(4, ey, 3.5, 0, TAU); ctx.moveTo(13.8, ey); ctx.arc(10.3, ey, 3.5, 0, TAU); ctx.moveTo(0.5, ey); ctx.lineTo(-hr + 2.5, ey - 1.5); ctx.stroke();
  }
  if (L.acc === 3 && !crown) { const fx = -hr * 0.5, fy = hy - hr * 0.72; ctx.fillStyle = accent; for (let i = 0; i < 5; i++) circle(fx + Math.cos(i * TAU / 5) * 3, fy + Math.sin(i * TAU / 5) * 3, 2.3); ctx.fillStyle = '#ffe14a'; circle(fx, fy, 1.7); }
  if (L.acc === 7) { ctx.fillStyle = 'rgba(200,230,255,.25)'; circle(10.3, ey, 3.4); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(10.3, ey, 3.6, 0, TAU); ctx.stroke(); ctx.lineWidth = 0.8; line([13.2, ey + 2.2, hr - 1, hy + hr - 3]); }
  if (L.acc === 8 && !crown) { ctx.fillStyle = accent; poly([-hr + 1, hy - hr * 0.66, -hr - 7, hy - hr * 0.3, -hr - 5, hy + 1.5, -hr + 1, hy - hr * 0.66 + 3.4]); ctx.fillRect(-hr + 0.6, hy - hr * 0.66, hr * 2 - 1.2, 3.4); }
  if (L.acc === 9 && !crown) { const bx = -hr * 0.4, by = top + 2.5; ctx.fillStyle = accent; poly([bx, by, bx - 6.5, by - 4.5, bx - 6.5, by + 4.5]); poly([bx, by, bx + 6.5, by - 4.5, bx + 6.5, by + 4.5]); ctx.fillStyle = shade(accent, -0.3); circle(bx, by, 1.9); }
  if (L.acc === 10 && !crown) { const gy2 = hy - hr * 0.52; ctx.fillStyle = '#3b2e25'; ctx.fillRect(-hr + 0.6, gy2 - 1, hr * 2 - 1.2, 2.2); for (const gx of [4, 10.6]) { ctx.fillStyle = 'rgba(120,200,255,.6)'; circle(gx, gy2, 3); ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(gx, gy2, 3.2, 0, TAU); ctx.stroke(); } }
  if (L.acc === 12) { if (!crown) { ctx.strokeStyle = '#3b2e25'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, hy - 1, hr + 1.2, Math.PI * 1.1, -Math.PI * 0.1); ctx.stroke(); } ctx.fillStyle = accent; circle(-hr * 0.78, hy + 2, 4.4); circle(hr * 0.92, hy + 2, 2.6); }
  if (L.mark === 1) { ctx.strokeStyle = shade(skin, -0.4); ctx.lineWidth = 1.6; line([7.5, ey - 6, 12, ey + 6]); }
  if (L.mark === 3) { ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 1.6; line([-hr + 1, ey - 5, hr - 1, ey - 1]); ctx.fillStyle = '#1b1b1b'; circle(10, ey, 3.6); }
  if (L.mark === 8) { ctx.fillStyle = shade(skin, -0.55); circle(11.6, ey + 5.6, 1); }
  if (L.mark === 9) { ctx.strokeStyle = shade(skin, -0.42); ctx.lineWidth = 1.5; line([2.6, ey - 6, 5.2, ey + 6.5]); line([2.6, ey - 1.5, 5, ey - 2.3]); }
  if (d.race === 'undead') { ctx.strokeStyle = '#4a4f48'; ctx.lineWidth = 1.5; line([2, hy + 8, 11, hy + 8]); }
  ctx.fillStyle = '#fff';
  const tusk = (fem ? 0.7 : 1) * fs;
  if (d.race === 'orc') { poly([3, hy + 10, 5, hy + 10 - 6 * tusk, 7, hy + 10]); poly([9, hy + 10, 11, hy + 10 - 5 * tusk, 13, hy + 10]); }
  if (d.race === 'troll') { poly([2, hy + 10, 6, hy + 10 - 11 * tusk, 7, hy + 10]); poly([9, hy + 10, 14, hy + 10 - 10 * tusk, 13, hy + 10]); }

  if (L.acc === 11) { ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, hy, hr + 0.4, Math.PI * 0.07, Math.PI * 0.93); ctx.closePath(); ctx.fill(); ctx.fillStyle = shade(accent, -0.3); circle(-hr + 0.5, hy + 4.5, 2.1); }   // bandana over the lower face
  if (L.acc === 4) { ctx.fillStyle = shade(accent, -0.25); poly([-hr * 0.5, shY + 3, -hr * 0.5 - 5, shY + 16, -hr * 0.5 + 1.5, shY + 15, -hr * 0.15, shY + 4]); ctx.fillStyle = accent; rr(-hr * 0.7, shY + 0.5, hr * 1.4, 6, 3); ctx.fill(); }
  if (L.acc === 5) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-5.5, shY + 3); ctx.quadraticCurveTo(0, shY + 15, 5.5, shY + 3); ctx.stroke(); ctx.fillStyle = accent; circle(0, shY + 9.6, 2.2); ctx.fillStyle = '#fff'; circle(-0.6, shY + 9, 0.7); }

  // ── headgear: nothing until a head piece is won, then it grows with the tier ──
  gate('head');
  if (tH > 0) {
    const band = (col, h) => { ctx.fillStyle = col; ctx.fillRect(-hr + 1, hy - hr * 0.55, hr * 2 - 2, h); };
    if (hood) {
      const r = hr + 1.8, a0 = Math.PI * 0.98, a1 = -Math.PI * 0.22;
      ctx.fillStyle = hoodCol; ctx.beginPath(); ctx.arc(0, hy - 1, r, a0, a1); ctx.closePath(); ctx.fill();
      if (tH >= 3) { ctx.strokeStyle = htrim; ctx.lineWidth = 1.5; line([r * Math.cos(a0), hy - 1 + r * Math.sin(a0), r * Math.cos(a1), hy - 1 + r * Math.sin(a1)]); }
    }
    const hacc = accOf(IH, hm), lit4 = () => { if (tH === 4) glowOn(hcol, 8); };
    if (sH && plate) {
      const m = metalOf(tH);
      if (sH === 2 && tH >= 3) {   // winged helm
        lit4(); ctx.fillStyle = tH === 4 ? mix('#ffffff', hcol, 0.35) : '#f0ece2';
        for (let i = 0; i < 3; i++) poly([-hr * 0.7, hy - 6 + i * 2, -hr - (15 - i * 3.5) * (tH === 4 ? 1.25 : 1), top - 13 + i * 7, -hr * 0.9, hy - 1 + i * 2]);
        glowOff();
      }
      ctx.fillStyle = m; ctx.beginPath(); ctx.arc(0, hy - 2, hr + 1.5, Math.PI, 0); ctx.closePath(); ctx.fill();
      if (tH >= 2) { ctx.fillRect(hr * 0.45, hy - 4, 3, 9); ctx.fillRect(-hr - 1.5, hy - 3, 5, hr * 0.75); }
      ctx.fillStyle = tH >= 3 ? htrim : shade(m, -0.3); ctx.fillRect(-hr - 1.5, hy - 4, hr * 2 + 3, 2);
      if (sH === 1) {              // horned helm
        const k = [0, 0.55, 0.8, 1.1, 1.3][tH];
        lit4(); ctx.strokeStyle = tH === 4 ? mix('#ffffff', hcol, 0.3) : '#efe6cf'; ctx.lineWidth = 2.6 + tH * 0.5;
        for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * hr * 0.8, hy - hr * 0.55); ctx.quadraticCurveTo(sx * (hr + 9 * k), hy - hr * 0.6, sx * (hr + 6 * k), top - 9 * k); ctx.stroke(); }
        glowOff();
        if (tH >= 3) { ctx.fillStyle = htrim; poly([-2.5, top + 1, 0, top - 6, 2.5, top + 1]); }
      } else {                     // crested helm
        const ch = [0, 3, 7, 9, 10][tH];
        ctx.fillStyle = tH === 1 ? shade(m, -0.2) : hacc;
        ctx.beginPath(); ctx.moveTo(hr * 0.6, top + 2); ctx.quadraticCurveTo(0, top - ch * 1.6, -hr - 2, top + 5); ctx.lineTo(-hr * 0.5, top + 3); ctx.closePath(); ctx.fill();
      }
      if (tH === 4) jewel(hcol, 4, hr * 0.35, hy - hr * 0.6, 2.6);
    } else if (sH && armor === 'mail') {
      if (sH === 1) {              // pointed helm
        const m = METAL[tH], tip = top - 5 - tH * 2;
        if (tH >= 2) { ctx.fillStyle = shade(m, -0.4); ctx.fillRect(-hr - 1.5, hy - 3, 5.5, hr * 1.05); }
        ctx.fillStyle = m; poly([-hr - 1.5, hy - 3, -hr * 0.55, top + 1, 0, tip, hr * 0.55, top + 1, hr + 1.5, hy - 3]); ctx.fillRect(hr * 0.5, hy - 4, 2.6, 9);
        ctx.fillStyle = tH >= 3 ? htrim : shade(m, -0.3); ctx.fillRect(-hr - 1.5, hy - 4.5, hr * 2 + 3, 2.2);
        if (tH >= 3) {
          ctx.fillRect(-1, tip + 2, 2, hy - 6 - tip);
          lit4(); ctx.strokeStyle = tH === 4 ? hcol : hacc; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(0, tip); ctx.quadraticCurveTo(-8, tip - 9, -15 - sway, tip + 7); ctx.stroke(); glowOff();
        } else { ctx.fillStyle = shade(m, 0.2); circle(0, tip, 1.6); }
        if (tH === 4) jewel(hcol, 4, hr * 0.3, hy - hr * 0.62, 2.3);
      } else {                     // wolf pelt
        const k = tH >= 3 ? 1.2 : 1;
        ctx.fillStyle = ['#8a7a68', '#6f6a66', '#a8703a', '#d8d2c4', '#4a4a52'][(IH.n + 5) % 5];
        if (tH >= 2) { rr(-hr - 3, hy - 5, 7, hr + 8 + tH, 3); ctx.fill(); }
        ctx.beginPath(); ctx.arc(0, hy - 2, hr + 1.8, Math.PI, 0); ctx.closePath(); ctx.fill();
        poly([-hr * 0.75, top + 3, -hr * 0.6, top - 7 * k, -hr * 0.15, top]); poly([hr * 0.05, top - 0.5, hr * 0.4, top - 8 * k, hr * 0.75, top + 2]);
        poly([hr * 0.3, top + 1, hr + 6 * k, hy - hr * 0.5, hr + 5 * k, hy - hr * 0.2, hr * 0.4, hy - 3]);
        ctx.fillStyle = '#1b1b1b'; circle(hr + 5 * k, hy - hr * 0.42, 1.2);
        if (tH >= 3) { ctx.fillStyle = '#ffffff'; poly([hr * 0.75, hy - 3.2, hr * 0.95, hy + 1.5, hr * 1.15, hy - 3.2]); poly([hr * 0.3, hy - 3, hr * 0.48, hy + 1, hr * 0.66, hy - 3]); }
        lit4(); ctx.fillStyle = tH === 4 ? hcol : '#ffe14a'; circle(hr * 0.55, top + 5, 1.5); glowOff();
      }
    } else if (sH && armor === 'leather') {
      if (sH === 1) {              // tricorn
        const up = 6 + tH;
        ctx.fillStyle = shade(LEATHER, -0.15); rr(-hr * 0.75, top - up + 3, hr * 1.5, up + 3, 3); ctx.fill();
        poly([-hr - 6 - tH, top + 5, -hr * 0.3, top + 0.5, hr * 0.5, top + 0.5, hr + 7 + tH, top + 4, hr * 0.3, top + 7, -hr * 0.4, top + 7]);
        ctx.fillStyle = tH >= 3 ? htrim : hacc; ctx.fillRect(-hr * 0.75, top + 0.5, hr * 1.5, 2.2);
        if (tH >= 2) { ctx.save(); ctx.translate(-hr * 0.3, top - 1); ctx.rotate(-0.9 - sway * 0.04); lit4(); ctx.fillStyle = tH === 4 ? hcol : tH === 3 ? '#f0f0f0' : hacc; oval(0, -7 - tH, 2.4 + tH * 0.3, 6 + tH * 1.6); ctx.restore(); glowOff(); }
        if (tH >= 3) jewel(hcol, tH, hr * 0.3, top + 1.6, 1.9);
      } else {                     // bandana with tails
        const n = tH >= 3 ? 14 + tH * 2 : 7 + tH * 2;
        ctx.fillStyle = hacc; ctx.beginPath(); ctx.arc(0, hy - 2, hr + 0.8, Math.PI * 1.02, -0.25); ctx.closePath(); ctx.fill();
        lit4(); for (let i = 0; i < 2; i++) poly([-hr + 1, hy - 5, -hr - n - sway * (i + 1), hy - 2 + i * 6 + sway, -hr - n * 0.6, hy + 2 + i * 5, -hr + 1, hy - 1]);
        glowOff(); circle(-hr + 0.5, hy - 3.5, 2.2);
        if (tH >= 2) { ctx.fillStyle = shade(hacc, -0.35); rr(-hr * 0.2, hy + 4, hr * 1.2, 7, 3); ctx.fill(); }
        if (tH >= 3) { ctx.fillStyle = METAL[tH]; rr(hr * 0.05, hy - hr * 0.78, hr * 0.8, 4.6, 1.5); ctx.fill(); jewel(hcol, tH, hr * 0.45, hy - hr * 0.78 + 2.3, 1.5); }
      }
    } else if (sH === 1) {         // cloth: circlet, then tiara, then a crown that floats
      const gold = tH === 4 ? htrim : tH >= 2 ? GOLD : hacc, by = hy - hr * 0.55;
      if (tH <= 3) band(gold, tH === 1 ? 2.4 : 2.8);
      if (tH === 2) jewel(hcol, 2, hr * 0.6, by + 1.3, 2);
      else if (tH === 3) { ctx.fillStyle = gold; poly([hr * 0.1, by, hr * 0.3, by - 6, hr * 0.5, by - 1.5, hr * 0.68, by - 9, hr * 0.86, by - 1.5, hr * 0.98, by - 5, hr - 0.5, by]); jewel(hcol, 3, hr * 0.68, by + 1.3, 2.1); }
      else if (tH === 4) {
        const cy = top - 8 + Math.sin(t * 2 + seed) * 1.5;
        lit4(); ctx.fillStyle = gold; poly([-9, cy + 3, -9, cy - 3, -5.5, cy, -3, cy - 5, 0, cy - 0.5, 3, cy - 5, 5.5, cy, 9, cy - 3, 9, cy + 3]); glowOff();
        for (let i = 0; i < 3; i++) { const a = t * 1.8 + seed + i * TAU / 3; jewel(hcol, 4, Math.cos(a) * (hr + 7), hy - 2 + Math.sin(a) * 4, 1.7); }
      }
    } else if (sH === 2) {         // cloth: a deep hood (the hood itself is drawn above)
      if (tH >= 3) { ctx.fillStyle = hoodCol; poly([-hr * 0.2, top - 1, -hr - 7, top - 5 - tH, -hr - 1, hy - 4]); }
      if (tH === 2) { const r = hr + 1.8; ctx.strokeStyle = htrim; ctx.lineWidth = 1.3; line([r * Math.cos(Math.PI * 0.98), hy - 1 + r * Math.sin(Math.PI * 0.98), r * Math.cos(-Math.PI * 0.22), hy - 1 + r * Math.sin(-Math.PI * 0.22)]); }
      if (tH >= 3) { lit4(); ctx.fillStyle = tH === 4 ? hcol : htrim; for (const q of [-2.5, -1.9, -1.3]) circle((hr - 1.5) * Math.cos(q), hy - 1 + (hr - 1.5) * Math.sin(q), 1.1); glowOff(); }
      if (tH === 4) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = hcol; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]); ctx.lineDashOffset = -t * 8; glowOn(hcol, 8); ctx.beginPath(); ctx.arc(-1, hy - 2, hr + 8, 0, TAU); ctx.stroke(); ctx.restore(); glowOff(); }
    } else if (d.cls === 'warrior' || d.cls === 'paladin') {
      const m = metalOf(tH);
      if (tH === 4) { ctx.fillStyle = htrim; poly([-hr * 0.5, hy - 7, -hr - 13, top - 9, -hr - 6, top + 2, -hr - 11, top + 6, -hr - 1, hy - 1]); }
      ctx.fillStyle = m; ctx.beginPath(); ctx.arc(0, hy - 2, hr + 1.5, Math.PI, 0); ctx.closePath(); ctx.fill();
      if (tH >= 2) { ctx.fillRect(hr * 0.45, hy - 4, 3, 9); ctx.fillRect(-hr - 1.5, hy - 3, 5, hr * 0.75); }
      ctx.fillStyle = tH >= 3 ? htrim : shade(m, -0.3); ctx.fillRect(-hr - 1.5, hy - 4, hr * 2 + 3, 2);
      if (tH >= 3) { ctx.fillStyle = d.cls === 'paladin' ? '#ffffff' : hm; ctx.beginPath(); ctx.moveTo(4, top - 1); ctx.quadraticCurveTo(-2, top - 16, -14, top - 4); ctx.quadraticCurveTo(-6, top - 5, -2, top); ctx.closePath(); ctx.fill(); }
      if (tH === 4) jewel(hcol, 4, hr * 0.35, hy - hr * 0.6, 2.6);
    } else if (d.cls === 'mage') {
      const tip = [0, 11, 20, 25, 30][tH], brim = [0, 2.5, 5, 6.5, 8][tH], by = top + hr * 0.45;
      ctx.fillStyle = hm; poly([-hr * 0.85, by, hr * 0.85, by, -5, top - tip]);
      if (tH === 1) circle(-7, top - tip + 2, 2.4);
      if (tH >= 2) { ctx.fillStyle = tH >= 3 ? htrim : shade(hm, 0.35); poly([-hr * 0.78, by - 2, hr * 0.78, by - 2, hr * 0.66, by - 5.5, -hr * 0.7, by - 5.5]); }
      ctx.fillStyle = hdark; oval(0, by, hr + brim, tH === 1 ? 3 : 4);
      if (tH === 3) { ctx.fillStyle = '#ffe14a'; circle(-2.5, top - tip * 0.42, 2); }
      if (tH === 4) jewel(hcol, 4, -2.5, top - tip * 0.42, 2.8);
    } else if (d.cls === 'hunter') {
      if (tH === 1) band(LEATHER, 3.5);
      const cols = ['#e2572b', '#f0f0f0', hcol];
      ctx.lineWidth = 3;
      for (let i = 0; i < tH - 1; i++) { ctx.strokeStyle = cols[i]; line([-4 - i * 3, top + i, -13 - i * 4, top - 13 + i * 3]); }
      if (tH === 4) jewel(hcol, 4, hr * 0.25, top + 4, 2.3);
    } else if (d.cls === 'rogue') {
      ctx.fillStyle = tH >= 3 ? '#5c1f2a' : '#8a2f2f'; rr(-hr * 0.2, hy + 4, hr * 1.2, 7, 3); ctx.fill();
      if (tH >= 3) { ctx.fillStyle = hoodCol; poly([-hr * 0.7, top + 1, -hr - 9, top - 3, -hr - 1, top + 9]); }
      if (tH === 4) jewel(hcol, 4, hr * 0.15, top + 3.5, 2.2);
    } else if (d.cls === 'warlock') {
      if (tH >= 2) {
        const len = [0, 0, 8, 14, 16][tH]; ctx.strokeStyle = '#3b2a4a'; ctx.lineWidth = [0, 0, 3, 4, 4.5][tH];
        for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 7 - 1, top); ctx.quadraticCurveTo(sx * 13 - 1, top - len * 0.4, sx * 9 - 1, top - len); ctx.stroke(); if (tH === 4) { glowOn(hcol, 8); ctx.fillStyle = hcol; circle(sx * 9 - 1, top - len, 2); glowOff(); } }
      }
      if (tH === 4) jewel(hcol, 4, hr * 0.15, top + 3.5, 2.2);
    } else if (d.cls === 'priest') {
      if (tH === 1) band('#e8dfc8', 3.2);
      else if (tH === 2) { band(GOLD, 2.6); jewel(hcol, 2, hr * 0.6, hy - hr * 0.5, 2); }
      else {
        const by = top + hr * 0.45;
        ctx.fillStyle = '#f4efe2'; poly([-hr * 0.8, by, hr * 0.8, by, hr * 0.62, top - 8, 0, top - 19, -hr * 0.62, top - 8]);
        ctx.fillStyle = htrim; ctx.fillRect(-1.5, top - 15, 3, 15 + hr * 0.45); ctx.fillRect(-hr * 0.8, by - 3, hr * 1.6, 3);
        if (tH === 4) { glowOn('#ffe9a8', 10); ctx.strokeStyle = '#ffd95a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, top - 25, 11, 3.5, 0, 0, TAU); ctx.stroke(); glowOff(); jewel(hcol, 4, 0, top - 7, 2.2); }
      }
    } else if (d.cls === 'druid') {
      if (tH >= 2) {
        const k = [0, 0, 0.6, 1, 1.15][tH]; ctx.strokeStyle = '#7a5230'; ctx.lineWidth = tH === 2 ? 2.4 : 3;
        for (const sx of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(sx * 5, top + 2); ctx.lineTo(sx * (5 + 5 * k), top + 2 - 15 * k);
          if (tH >= 3) { ctx.moveTo(sx * 8, top - 6); ctx.lineTo(sx * 15, top - 9); }
          ctx.stroke();
          if (tH === 4) { glowOn(hcol, 8); ctx.fillStyle = hcol; circle(sx * (5 + 5 * k), top + 2 - 15 * k, 2.2); circle(sx * 15, top - 9, 1.8); glowOff(); }
        }
      }
      [[-0.62, 3.5], [-0.2, 1.2], [0.25, 1.6], [0.68, 4.5]].forEach(([fx, fy], i) => { ctx.fillStyle = i % 2 ? '#5cb04a' : '#3f8f3a'; oval(hr * fx, top + fy, 4, 2.2); });
    } else if (d.cls === 'shaman') {
      band(hm, 4);
      if (tH >= 3) { ctx.fillStyle = htrim; for (let i = -2; i <= 2; i++) circle(i * hr * 0.36, hy - hr * 0.55 + 2, 1); }
      if (tH === 4) jewel(hcol, 4, hr * 0.55, hy - hr * 0.55 + 2, 2.4);
    }
    if (tH === 4 && !p.dead) sparkle(IH.fx, 0, top + 6, hr * 2 + 12, 18, 4, t, seed + 21);
  }

  // ── arm and weapon ──
  const hx = bw / 2 + 3, handY = shY + bodyH * 0.55;
  const bare = tC === 0 || (!robe && !plate && armor !== 'mail');   // a bare arm, or a sleeve of the chest piece
  gate(bare ? 'body' : 'chest');
  ctx.strokeStyle = bare ? skin : robe ? cm : plate ? (tC >= 2 ? cmetal : cm) : cdark;
  ctx.lineWidth = fem ? 5 : 6;
  line([bw / 2 - 4, shY + 8, hx, handY]);
  if (armor === 'leather' && tC >= 2) { gate('chest'); ctx.strokeStyle = LEATHER; line([hx - 1.6, handY - 5, hx - 0.6, handY - 2]); }
  if (tG) {   // the glove slot: a cuff up the forearm and a covered hand
    gate('gloves');
    const gm = tone(tG), gcol = colOf('gloves'), col = plate ? metalOf(tG) : armor === 'mail' ? shade(gm, -0.38) : robe ? (tG === 1 ? shade(gm, -0.2) : gm) : tG === 1 ? '#6b4a2e' : LEATHER;
    const ax = bw / 2 - 4, ay = shY + 8, f = tG >= 3 ? 0.42 : 0.58, cx0 = ax + (hx - ax) * f, cy0 = ay + (handY - ay) * f;
    ctx.strokeStyle = col; ctx.lineWidth = (fem ? 5 : 6) + (tG >= 2 ? 1.4 : 0.4); line([cx0, cy0, hx, handY]);
    ctx.fillStyle = col; circle(hx, handY, tG >= 3 ? 4.2 : 3.8);
    if (tG >= 2) { ctx.strokeStyle = trimOf(IG, gm); ctx.lineWidth = 1.4; ctx.lineCap = 'butt'; line([cx0 - 3, cy0 + 1.2, cx0 + 3, cy0 - 1.2]); ctx.lineCap = 'round'; }
    if (tG === 4) jewel(gcol, 4, hx, handY, 1.9);
  } else { gate('body'); ctx.fillStyle = skin; circle(hx, handY, 3.5); }
  gate('weapon');
  const wtype = gear.weapon ? gear.weapon.type : K.weapons[0];
  ctx.save(); ctx.translate(hx, handY); ctx.rotate(wtype === 'bow' ? 0 : wtype === 'staff' ? 0.08 + lunge * 0.5 : 0.35 + lunge * 1.1);
  drawWeapon(wtype, tW, K, IW); ctx.restore();

  if (gear.special && !only && !p.noPet) specialFront(gear.special, t, seed, p, { bw, shY, waistY, hx, handY, hr, hy, lunge });
  gate('trinket');
  // ── trinket: a small charm circling the hero; a legendary one leaves a trail ──
  if (tT && !p.dead) {
    const at = a => [Math.cos(a) * bw * 0.95, shY + bodyH * 0.35 + Math.sin(a * 2) * 5], a = t * 2.2 + seed, ga = ctx.globalAlpha;
    if (tT === 4) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = IT.col; for (let i = 1; i <= 6; i++) { const q = at(a - i * 0.13); ctx.globalAlpha = ga * 0.5 * (1 - i / 7); circle(q[0], q[1], 3.6 - i * 0.4); } ctx.restore(); }
    const q = at(a); drawTrinket(q[0], q[1], IT, t, seed);
  }
  ctx.restore();
}

// Rings are never drawn on a hero, only on their own: a band, with a stone from rare upward.
function drawRing(o, t, seed) {
  const tier = o.tier, col = o.col, sh = o.style % 3, band = tier >= 3 ? GOLD : METAL[Math.max(1, tier)];
  ctx.save();
  if (tier === 4) glowOn(col, 8 + Math.sin(t * 4 + seed) * 3);
  ctx.strokeStyle = band; ctx.lineWidth = sh === 0 ? 2.6 : 2;
  ctx.beginPath(); ctx.ellipse(0, 2, 7, 8, 0, 0, TAU); ctx.stroke();
  if (sh === 2) { ctx.lineWidth = 1; ctx.strokeStyle = shade(band, -0.3); ctx.beginPath(); ctx.ellipse(0, 2, 7, 8, 0, 0.4, 2.7); ctx.stroke(); }   // a coiled band
  glowOff();
  if (sh === 1 || tier >= 2) {
    ctx.fillStyle = band; rr(-3.6, -9.2, 7.2, 5, 1.5); ctx.fill();
    if (tier === 4) glowOn(col, 10);
    ctx.fillStyle = tier >= 2 ? col : shade(band, -0.3);
    if (sh === 1) poly([0, -11.5, 3.2, -7, 0, -3.6, -3.2, -7]); else circle(0, -7, 2.6);
    glowOff(); ctx.fillStyle = '#ffffff'; circle(-0.9, -8, 0.8);
  }
  ctx.restore();
}

// One item on its own, fitted into a box w wide and h tall whose top left corner is the origin: the loot window
// and the gallery. cls is a class that can use it, because armour is shaped by the class that wears it.
const fits = new Map(); let probe = null;
// The Druid's cat form, drawn like drawHero: feet at 0, facing right. Its fur takes the hero's hair colour, the
// collar its dye (or the class colour). pose: t, seed, moving, lunge (a pounce with a claw swipe).
function drawCat(c, d, pose) {
  const form = d.gear && d.gear.special; if (form && SPECIAL_DATA[form.type] && SPECIAL_DATA[form.type].cls === 'druid') return drawForm(c, d, pose, form);
  ctx = c;
  const p = pose || {}, t = p.t || 0, seed = p.seed || 0, lunge = p.lunge || 0;
  const R = RACES[d.race], L = lookOf(d), K = CLASSES[d.cls];
  const k = 0.8 + 0.3 * R.h, fur = mix(HAIR_COLORS[L.hairColor][1], '#2a2432', 0.45), dark = shade(fur, -0.4), light = shade(fur, 0.3);
  const band = DYES[L.dye][1] || K.color, run = t * 13 + seed, gait = p.moving ? Math.sin(run) : 0, breathe = p.moving ? 0 : Math.sin(t * 2.4 + seed);
  if (d.gear && d.gear.pet && !p.noPet) drawPet(d.gear.pet, -44 * k, t, seed, p, -46 * k);
  ctx.save(); ctx.scale(k, k);
  ctx.translate(lunge * 16, -Math.abs(gait) * 3 - lunge * 7); ctx.rotate(-lunge * 0.12);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const sw = Math.sin(t * 3 + seed) * 5;   // the tail
  ctx.strokeStyle = fur; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-25, -27); ctx.quadraticCurveTo(-40, -28 + sw, -43, -43 + sw); ctx.stroke();
  ctx.strokeStyle = dark; ctx.lineWidth = 5.4; ctx.beginPath(); ctx.moveTo(-42.5, -40 + sw); ctx.lineTo(-43, -44 + sw); ctx.stroke();
  const leg = (x, ph, col) => {
    const sx = p.moving ? Math.sin(run + ph) * 7 : 0, lift = p.moving ? Math.max(0, Math.cos(run + ph)) * 3 : 0;
    ctx.strokeStyle = col; ctx.lineWidth = 6.5; ctx.beginPath(); ctx.moveTo(x, -21); ctx.lineTo(x + sx * 0.6, -11 - lift); ctx.lineTo(x + sx, -2.5 - lift); ctx.stroke();
    ctx.fillStyle = col; oval(x + sx + 1.6, -2 - lift, 4.3, 2.5);
  };
  leg(-18, Math.PI, dark); leg(13, 0.4, dark);   // the far legs
  ctx.fillStyle = fur; ctx.beginPath(); ctx.ellipse(-3, -25 + breathe * 0.4, 25, 11.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = light; oval(-1, -17.5, 17, 3.6);
  ctx.fillStyle = dark; for (const x of [-16, -8, 0]) poly([x, -36, x + 4, -36.2, x + 1.5, -28]);   // stripes
  leg(-12, 0, fur); leg(18, Math.PI + 0.4, fur);   // the near legs
  const hx = 25, hy = -35;
  ctx.fillStyle = fur; poly([9, -33, 21, -42, 29, -29, 13, -18]); circle(hx, hy, 9.5);
  poly([hx - 7, hy - 5, hx - 4, hy - 16, hx + 1, hy - 8]); poly([hx + 1, hy - 8, hx + 5, hy - 17, hx + 8.5, hy - 5]);
  ctx.fillStyle = '#c98a94'; poly([hx - 5.4, hy - 7, hx - 4, hy - 12.5, hx - 1.2, hy - 8]); poly([hx + 3, hy - 8.5, hx + 5, hy - 13.5, hx + 6.8, hy - 7]);
  ctx.fillStyle = light; oval(hx + 7, hy + 3.5, 5.5, 4);
  ctx.fillStyle = '#22161a'; circle(hx + 11.6, hy + 1.6, 1.7);
  ctx.strokeStyle = '#22161a'; ctx.lineWidth = 1; line([hx + 9, hy + 6.5, hx + 11, hy + 7.5]);
  glowOn('#d8ff6a', 7); ctx.fillStyle = '#e6ff7a'; oval(hx + 4.2, hy - 2, 2.6, 1.7); glowOff();
  ctx.fillStyle = '#1a1210'; oval(hx + 4.6, hy - 2, 0.7, 1.5);
  ctx.strokeStyle = band; ctx.lineWidth = 3.2; line([14, -38, 19, -22]);   // the collar, with a leaf
  ctx.fillStyle = '#5cb04a'; ctx.save(); ctx.translate(17.5, -26); ctx.rotate(0.5); oval(0, 0, 2.2, 4.2); ctx.restore();
  if (lunge > 0.35) {   // the claw swipe
    ctx.save(); ctx.globalAlpha *= Math.min(1, (lunge - 0.35) / 0.5); glowOn('#fff3c0', 8); ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 2.2;
    for (const i of [-1, 0, 1]) { ctx.beginPath(); ctx.arc(hx + 6, hy + 9 + i * 6, 15, -0.95, 0.65); ctx.stroke(); }
    glowOff(); ctx.restore();
  }
  ctx.restore();
}
// A Unique item's picture: a wheel of every colour turning slowly behind it, a frame of running colour, and sparks of
// every colour going round it. Its element (mythicAura) is drawn as well, between the two layers.
function uniqueAura(c, w, h, t, back) {
  const cx = w / 2, cy = h / 2, u = Math.min(w / 176, h / 224), hue = k => `hsl(${((k % 360) + 360) % 360},100%,62%)`;
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  if (back) {
    const R = Math.max(w, h) * 0.75;
    for (let i = 0; i < 24; i++) {   // the colour wheel
      const a0 = t * 0.5 + i * TAU / 24; c.fillStyle = `hsla(${(i * 15 + t * 40) % 360},100%,60%,0.13)`;
      c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, a0, a0 + TAU / 24 + 0.01); c.closePath(); c.fill();
    }
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.6); g.addColorStop(0, 'rgba(255,255,255,0.26)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.restore(); return;
  }
  const lw = 4 * u, x0 = lw / 2, y0 = lw / 2, x1 = w - lw / 2, y1 = h - lw / 2, P = 2 * (x1 - x0 + y1 - y0);
  const at = s => { let d = (((s % 1) + 1) % 1) * P; const a = x1 - x0, b = y1 - y0; if (d < a) return [x0 + d, y0]; d -= a; if (d < b) return [x1, y0 + d]; d -= b; if (d < a) return [x1 - d, y1]; d -= a; return [x0, y1 - d]; };
  const N = 64; c.lineWidth = lw; c.shadowBlur = 8 * u;
  for (let i = 0; i < N; i++) {   // the frame: colour running round it
    const col = hue(i / N * 720 - t * 160), [ax, ay] = at(i / N), [bx, by] = at((i + 1.05) / N);
    c.strokeStyle = col; c.shadowColor = col; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
  }
  c.shadowBlur = 0;
  for (let i = 0; i < 12; i++) {   // sparks of every colour on an oval round the item
    const a = t * 0.9 + i * TAU / 12, x = cx + Math.cos(a) * w * 0.4, y = cy + Math.sin(a) * h * 0.36, f = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7), s = (1.5 + 3.5 * f) * u, k = s * 0.3;
    c.fillStyle = hue(i * 30 + t * 90); c.globalAlpha = 0.5 + 0.5 * f;
    c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + k, y - k); c.lineTo(x + s, y); c.lineTo(x + k, y + k); c.lineTo(x, y + s); c.lineTo(x - k, y + k); c.lineTo(x - s, y); c.lineTo(x - k, y - k); c.closePath(); c.fill();
  }
  c.restore();
}
// A Mythic item of an element wears it, wherever its picture is drawn (the inspect window, the loot window, the panel):
// a red Mythic halo behind it, so it still reads as Mythic, and the element at work around it, bigger than a
// Legendary's sparkles: flames, snow and ice, lightning, bubbles, smoke, light, a rune circle or blood.
// back = the layer behind the item, otherwise the one in front of it. w × h is the picture's box.
function mythicAura(c, it, w, h, t, back) {
  const col = FX[it.fx], el = it.fx, u = Math.min(w / 176, h / 224), cx = w / 2, cy = h / 2, fr = n => n - Math.floor(n);
  const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${Math.max(0, Math.min(1, a))})`;
  const dot = (x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); c.fill(); };
  const red = (RARITY[it.rarity] || RARITY.mythic).color;   // the halo: Mythic red, or a Unique's own colour
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.lineCap = 'round'; c.lineJoin = 'round';   // never past the picture's box
  if (back) {
    const p = 0.8 + 0.2 * Math.sin(t * 2.2), g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.62);
    g.addColorStop(0, rgba(col, 0.34 * p)); g.addColorStop(0.55, rgba(red, 0.2 * p)); g.addColorStop(1, rgba(red, 0));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    if (el === 'holy') {   // slow rays turning behind it
      c.fillStyle = rgba('#fff2b0', 0.13);
      for (let i = 0; i < 12; i++) { const a = t * 0.25 + i * TAU / 12, r = Math.max(w, h) * 0.7; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a - 0.09, a + 0.09); c.closePath(); c.fill(); }
    } else if (el === 'arcane') {   // a rune circle, turning
      for (const [R, sp, n] of [[0.42, 0.35, 12], [0.3, -0.55, 8]]) {
        const r = Math.min(w, h) * R; c.strokeStyle = rgba(col, 0.5); c.lineWidth = 1.6 * u; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
        for (let i = 0; i < n; i++) { const a = t * sp + i * TAU / n, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, k = 3.2 * u; c.fillStyle = rgba(i % 3 ? col : '#ffffff', 0.8); c.beginPath(); c.moveTo(x, y - k * 1.4); c.lineTo(x + k, y); c.lineTo(x, y + k * 1.4); c.lineTo(x - k, y); c.closePath(); c.fill(); }
      }
    } else if (el === 'fire' || el === 'venom' || el === 'blood') {   // a glow rising from the bottom
      const g2 = c.createLinearGradient(0, h, 0, h * 0.45); g2.addColorStop(0, rgba(col, 0.45 + 0.1 * Math.sin(t * 7))); g2.addColorStop(1, rgba(col, 0));
      c.fillStyle = g2; c.fillRect(0, h * 0.45, w, h * 0.55);
    } else if (el === 'frost') {   // frosted corners
      for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { const g2 = c.createRadialGradient(x, y, 0, x, y, 70 * u); g2.addColorStop(0, rgba('#e8fbff', 0.4)); g2.addColorStop(1, rgba(col, 0)); c.fillStyle = g2; c.fillRect(0, 0, w, h); }
    } else if (el === 'thunder') {   // the sky flickers now and then
      const k = Math.floor(t * 8); if (hash(k * 0.71) < 0.25) { c.fillStyle = rgba(col, 0.22); c.fillRect(0, 0, w, h); }
    } else if (el === 'shadow') {   // dark smoke curling round
      for (let i = 0; i < 6; i++) { const a = t * 0.5 + i * TAU / 6, r = Math.min(w, h) * (0.3 + 0.06 * Math.sin(t + i)); c.fillStyle = rgba(col, 0.12); dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.2, 26 * u); }
    }
    c.restore(); return;
  }
  c.globalCompositeOperation = 'lighter';
  if (el === 'fire') {
    for (let i = 0; i < 7; i++) {   // flames licking up from the bottom
      const x = w * (i + 0.5) / 7, fh = (22 + 10 * Math.sin(t * 7 + i * 2.1) + 6 * Math.sin(t * 11.3 + i)) * u, fw = 9 * u;
      const g = c.createLinearGradient(0, h, 0, h - fh); g.addColorStop(0, rgba('#fff0b0', 0.9)); g.addColorStop(0.45, rgba(col, 0.75)); g.addColorStop(1, rgba('#ff2a1a', 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(x - fw, h); c.quadraticCurveTo(x - fw * 0.8, h - fh * 0.5, x + Math.sin(t * 5 + i) * 3 * u, h - fh); c.quadraticCurveTo(x + fw * 0.8, h - fh * 0.5, x + fw, h); c.closePath(); c.fill();
    }
    for (let i = 0; i < 16; i++) {   // embers rising
      const ph = fr(t * (0.45 + 0.3 * hash(i + 1)) + hash(i + 3)), x = w * (0.08 + 0.84 * hash(i + 7)) + Math.sin(t * 3 + i) * 5 * u, y = h * (0.97 - 0.8 * ph);
      c.fillStyle = rgba(ph < 0.3 ? '#fff0b0' : ph < 0.65 ? col : '#ff3b2a', Math.sin(ph * Math.PI)); dot(x, y, (1 - ph) * 3.6 * u + 0.6 * u);
    }
  } else if (el === 'frost') {
    c.strokeStyle = rgba('#e8fbff', 0.75); c.fillStyle = rgba('#e8fbff', 0.5);
    for (const [x, y, sx, sy] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) {   // ice growing in from the corners
      const sh = 0.55 + 0.45 * Math.sin(t * 1.5 + x * 0.01 + y * 0.02);
      for (let j = 0; j < 4; j++) { const a = (j + 0.5) / 4 * Math.PI / 2, L = (20 + 14 * hash(j + x + y * 0.3)) * u, ex = x + sx * Math.cos(a) * L, ey = y + sy * Math.sin(a) * L, nx = -Math.sin(a) * 3 * u, ny = Math.cos(a) * 3 * u;
        c.globalAlpha = sh; c.beginPath(); c.moveTo(x + sx * nx, y - sy * ny); c.lineTo(ex, ey); c.lineTo(x - sx * nx, y + sy * ny); c.closePath(); c.fill(); }
    }
    c.globalAlpha = 1; c.lineWidth = 1.2 * u;
    for (let i = 0; i < 10; i++) {   // snowflakes drifting down
      const ph = fr(t * (0.12 + 0.08 * hash(i + 2)) + hash(i + 5)), x = w * hash(i + 9) + Math.sin(t * 1.3 + i * 2) * 8 * u, y = h * (ph * 1.1 - 0.05), k = (2.5 + 2 * hash(i + 4)) * u, a0 = t * 0.6 + i;
      c.strokeStyle = rgba('#ffffff', 0.85 * Math.sin(ph * Math.PI)); c.beginPath();
      for (let j = 0; j < 3; j++) { const a = a0 + j * Math.PI / 3; c.moveTo(x - Math.cos(a) * k, y - Math.sin(a) * k); c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
      c.stroke();
    }
  } else if (el === 'thunder') {
    const k = Math.floor(t * 8);
    for (let j = 0; j < 2; j++) if (hash(k * 1.3 + j * 7) < 0.7) {   // a bolt from the edge towards the item, a new one 8 times a second
      const side = Math.floor(hash(k + j * 3) * 4), q = hash(k * 2.1 + j); let x = [q * w, w, q * w, 0][side], y = [0, q * h, h, q * h][side];
      const tx = cx + (hash(k + j + 0.5) - 0.5) * w * 0.3, ty = cy + (hash(k + j + 0.9) - 0.5) * h * 0.3, pts = [[x, y]];
      for (let i = 1; i <= 5; i++) { const f = i / 5 * 0.6; pts.push([x + (tx - x) * f + (hash(k * 3 + i + j * 11) - 0.5) * 22 * u, y + (ty - y) * f + (hash(k * 5 + i + j * 13) - 0.5) * 22 * u]); }
      for (const [lw, cc] of [[5 * u, rgba(col, 0.5)], [1.8 * u, '#ffffff']]) { c.strokeStyle = cc; c.lineWidth = lw; c.beginPath(); for (const [px, py] of pts) c.lineTo(px, py); c.stroke(); }
    }
    for (let i = 0; i < 10; i++) { const a = hash(k * 0.3 + i) * TAU, r = Math.min(w, h) * (0.25 + 0.2 * hash(i + k)); c.fillStyle = rgba(i % 2 ? '#ffffff' : col, 0.8); dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.4 * u); }   // sparks
  } else if (el === 'venom') {
    c.lineWidth = 1.1 * u;
    for (let i = 0; i < 11; i++) {   // small, faint bubbles rising from the bottom and popping before they are halfway up
      const ph = fr(t * (0.25 + 0.2 * hash(i + 1)) + hash(i + 6)), x = w * (0.1 + 0.8 * hash(i + 8)) + Math.sin(t * 2 + i) * 3 * u, y = h * (1.0 - 0.42 * ph), r = (1.5 + 2 * hash(i + 3)) * u;
      if (ph > 0.9) { const k = (ph - 0.9) / 0.1; c.strokeStyle = rgba(col, 0.45 * (1 - k)); c.beginPath(); c.arc(x, y, r * (1 + k * 1.2), 0, TAU); c.stroke(); continue; }
      const a = 0.45 * Math.min(1, ph * 6); c.strokeStyle = rgba(col, a); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.fillStyle = rgba('#eaffd8', a * 0.6); dot(x - r * 0.35, y - r * 0.35, r * 0.28);
    }
    for (let i = 0; i < 5; i++) {   // drips from the top
      const ph = fr(t * 0.35 + hash(i + 11)), x = w * (0.15 + 0.7 * hash(i + 13)), L = Math.min(1, ph * 3) * 12 * u, y = ph < 0.33 ? 0 : (ph - 0.33) * (ph - 0.33) * h * 2.4;
      c.fillStyle = rgba(col, 0.8 * (1 - ph * 0.6)); c.beginPath(); c.ellipse(x, y + L / 2, 2.4 * u, L / 2 + 1.5 * u, 0, 0, TAU); c.fill();
    }
  } else if (el === 'shadow') {
    for (let i = 0; i < 12; i++) {   // wisps of smoke spiralling up
      const ph = fr(t * (0.18 + 0.1 * hash(i + 2)) + hash(i + 4)), a = ph * TAU * 1.2 + i, r = Math.min(w, h) * (0.42 - 0.18 * ph);
      c.fillStyle = rgba(col, 0.32 * Math.sin(ph * Math.PI)); dot(cx + Math.cos(a) * r, h * (0.95 - 0.85 * ph), (5 + 9 * ph) * u);
    }
    for (let i = 0; i < 6; i++) { const a = -t * 0.9 + i * TAU / 6, r = Math.min(w, h) * 0.36; c.fillStyle = rgba('#e6c8ff', 0.6 + 0.3 * Math.sin(t * 3 + i)); dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.25, 1.6 * u); }   // motes going round
  } else if (el === 'holy') {
    c.fillStyle = '#fffbe0';
    for (let i = 0; i < 12; i++) {   // stars twinkling in place
      const x = w * (0.08 + 0.84 * hash(i + 21)), y = h * (0.06 + 0.88 * hash(i + 31)), f = Math.max(0, Math.sin(t * (1.6 + hash(i)) + i * 2.3)), s = (1.5 + 4.5 * f) * u, k = s * 0.28;
      c.globalAlpha = f; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + k, y - k); c.lineTo(x + s, y); c.lineTo(x + k, y + k); c.lineTo(x, y + s); c.lineTo(x - k, y + k); c.lineTo(x - s, y); c.lineTo(x - k, y - k); c.closePath(); c.fill();
    }
  } else if (el === 'arcane') {
    for (let i = 0; i < 8; i++) {   // diamonds orbiting, with a short trail
      for (let j = 0; j < 4; j++) {
        const a = t * 1.1 + i * TAU / 8 - j * 0.09, x = cx + Math.cos(a) * w * 0.4, y = cy + Math.sin(a) * h * 0.34, k = (3.2 - j * 0.6) * u;
        c.fillStyle = rgba(i % 2 ? '#ffffff' : col, 0.9 - j * 0.22); c.beginPath(); c.moveTo(x, y - k * 1.5); c.lineTo(x + k, y); c.lineTo(x, y + k * 1.5); c.lineTo(x - k, y); c.closePath(); c.fill();
      }
    }
  } else if (el === 'blood') {
    for (let i = 0; i < 8; i++) {   // drops falling and splashing
      const ph = fr(t * (0.3 + 0.15 * hash(i + 2)) + hash(i + 7)), x = w * (0.1 + 0.8 * hash(i + 12)), y = ph * ph * h * 1.02, r = (2.2 + 1.2 * hash(i)) * u;
      if (ph > 0.94) { const k = (ph - 0.94) / 0.06; c.strokeStyle = rgba(col, 1 - k); c.lineWidth = 1.4 * u; c.beginPath(); c.ellipse(x, h - 4 * u, r * (1 + 3 * k), r * (0.4 + k), 0, Math.PI, 0); c.stroke(); continue; }
      c.fillStyle = rgba(col, 0.9); c.beginPath(); c.moveTo(x, y - r * 2.6); c.quadraticCurveTo(x + r * 1.1, y - r * 0.2, x, y + r); c.quadraticCurveTo(x - r * 1.1, y - r * 0.2, x, y - r * 2.6); c.fill();
    }
  }
  c.restore();
}
function drawItem(c, it, cls, w, h, t, bare) {   // bare: without the Unique or Mythic aura (itemAura draws it elsewhere)
  const I = itemLook(it), K = CLASSES[cls];
  const paint = (cc, tt) => {
    ctx = cc;
    if (it.slot === 'weapon') { cc.save(); cc.rotate(it.type === 'bow' ? 0.2 : 0.6); I.t = tt; I.seed = 1; drawWeapon(it.type, I.tier, K, I); cc.restore(); }
    else if (it.slot === 'trinket') drawTrinket(0, 0, I, tt, 1);
    else if (it.slot === 'ring') drawRing(I, tt, 1);
    else if (it.slot === 'pet') drawPet(it, 0, tt, 1, {}, 0);
    else if (it.slot === 'special') drawSpecialItem(it, tt);
    else drawHero(cc, { race: 'human', cls, gear: { [it.slot]: it }, look: defaultLook('human', 0) }, { t: tt, seed: 1, only: it.slot });
  };
  const key = [it.slot, it.type, it.rarity, it.style, it.fx, cls].join('|');
  let f = fits.get(key);
  if (!f) {   // measured once per kind of item: the box its pixels fill
    const S = 480, k = 2, ox = 240, oy = 340;
    if (!probe) { probe = document.createElement('canvas'); probe.width = probe.height = S; }
    const pc = probe.getContext('2d', { willReadFrequently: true });
    pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, S, S); pc.setTransform(k, 0, 0, k, ox, oy);
    paint(pc, 0);
    const px = pc.getImageData(0, 0, S, S).data;
    let x0 = S, y0 = S, x1 = -1, y1 = -1;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (px[(y * S + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    f = x1 < 0 ? { cx: 0, cy: 0, w: 10, h: 10 } : { cx: ((x0 + x1) / 2 - ox) / k, cy: ((y0 + y1) / 2 - oy) / k, w: (x1 - x0) / k + 1, h: (y1 - y0) / k + 1 };
    fits.set(key, f);
  }
  const pad = Math.min(w, h) * 0.13, k = Math.min((w - pad * 2) / f.w, (h - pad * 2) / f.h, w / 16);
  const uq = !bare && it.rarity === 'unique', aura = !bare && (it.rarity === 'mythic' || uq) && FX[it.fx];   // a Mythic of an element wears it, and so does a Unique
  if (uq) uniqueAura(c, w, h, t || 0, true);
  if (aura) mythicAura(c, it, w, h, t || 0, true);
  c.save(); c.translate(w / 2, h / 2); c.scale(k, k); c.translate(-f.cx, -f.cy); paint(c, t); c.restore();
  if (aura) mythicAura(c, it, w, h, t || 0, false);
  if (uq) uniqueAura(c, w, h, t || 0, false);
}
// The same aura on its own, for any box (the hero page puts it on an item's tooltip): back = the layer under the item.
const hasAura = it => !!it && (it.rarity === 'unique' || (it.rarity === 'mythic' && !!FX[it.fx]));
function itemAura(c, it, w, h, t, back) {
  const uq = it.rarity === 'unique', aura = (it.rarity === 'mythic' || uq) && FX[it.fx];
  if (back) { if (uq) uniqueAura(c, w, h, t || 0, true); if (aura) mythicAura(c, it, w, h, t || 0, true); }
  else { if (aura) mythicAura(c, it, w, h, t || 0, false); if (uq) uniqueAura(c, w, h, t || 0, false); }
}

// ───────────────────────── skill icons ─────────────────────────
// One picture per skill, under the skill's id. Each is drawn in a 64 × 64 box with the origin in the middle;
// drawSkillIcon(c, id, size) paints it size wide with its top left corner at the origin of c.
const drawSkillIcon = (() => {
  let g, K = 1;
  const PI = Math.PI, TAU = PI * 2;
  const path = (p, close) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); if (close) g.closePath(); };
  const fill = (p, col) => { path(p, true); g.fillStyle = col; g.fill(); };
  const line = (p, col, w, close) => { path(p, close); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
  const dot = (x, y, r, col) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); };
  const ring = (x, y, r, col, w, a0 = 0, a1 = TAU) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const oval = (x, y, rx, ry, col, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fillStyle = col; g.fill(); };
  const ovalLine = (x, y, rx, ry, col, w, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  const box = (x, y, w, h, r, col) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); if (col) { g.fillStyle = col; g.fill(); } };
  const glow = (col, b) => { g.shadowColor = col || 'transparent'; g.shadowBlur = (b || 0) * K; };   // a shadow is not scaled with the drawing
  const at = (x, y, rot, sc, fn) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sc && sc !== 1) g.scale(sc, sc); fn(); g.restore(); };
  const flip = fn => { g.save(); g.scale(-1, 1); fn(); g.restore(); };
  const bez = (p, col, w) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  const rays = (n, r0, r1, col, w, rot = 0) => { for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; line([Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1], col, w); } };

  // ── shapes, all around the origin; the pointed ones point up ──
  const sword = (blade = '#e3e8ef', dark = '#9aa3b2', hilt = '#d4a83f') => {
    fill([0, -25, 3.6, -19, 3.6, 9, -3.6, 9, -3.6, -19], blade); fill([0, -25, 3.6, -19, 3.6, 9, 0, 9], dark);
    box(-9, 9, 18, 3.6, 1.5, hilt); box(-2, 12.6, 4, 9, 1, '#5a3d22'); dot(0, 23, 2.8, hilt);
  };
  const dagger = (blade = '#e3e8ef', dark = '#9aa3b2', hilt = '#b8923f') => {
    fill([0, -19, 4, -8, 3, 6, -3, 6, -4, -8], blade); fill([0, -19, 4, -8, 3, 6, 0, 6], dark);
    box(-6.5, 6, 13, 3, 1.2, hilt); box(-1.8, 9, 3.6, 8, 1, '#4a3520'); dot(0, 18, 2.2, hilt);
  };
  const arrow = (L = 44, shaft = '#d9c38f', head = '#eef2f7', fl = '#c0392b') => {
    const a = -L / 2, b = L / 2;
    line([0, a + 5, 0, b - 2], shaft, 2.2);
    fill([0, a - 3, 4.8, a + 7, 0, a + 4.5, -4.8, a + 7], head);
    fill([0, b - 11, 4.6, b - 6, 4.6, b + 1, 0, b - 4], fl); fill([0, b - 11, -4.6, b - 6, -4.6, b + 1, 0, b - 4], fl);
  };
  const axe = () => {
    box(-1.9, -22, 3.8, 47, 1.5, '#7a5530');
    g.beginPath(); g.moveTo(1, -19); g.lineTo(17, -27); g.quadraticCurveTo(27, -12, 19, 4); g.lineTo(1, -5); g.closePath(); g.fillStyle = '#b9c1cd'; g.fill();
    g.beginPath(); g.moveTo(17, -27); g.quadraticCurveTo(27, -12, 19, 4); g.strokeStyle = '#f4f7fb'; g.lineWidth = 2.4; g.lineCap = 'round'; g.stroke();
    box(-3, -20, 6, 16, 1.5, '#5a606c');
  };
  const hammer = (head, band, haft) => { box(-2.2, -8, 4.4, 34, 1.5, haft); box(-13, -24, 26, 16, 3, head); box(-13, -18, 26, 4, 0, band); box(-3.5, -26, 7, 20, 1.5, band); dot(0, 26, 3, band); };
  const zap = col => fill([7, -27, -11, 3, -2, 3, -8, 27, 13, -6, 4, -6, 12, -27], col);
  const flameP = s => {
    g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * 0.15, -s * 0.5, s * 0.8, -s * 0.15, s * 0.62, s * 0.45);
    g.bezierCurveTo(s * 0.5, s * 1.02, -s * 0.5, s * 1.02, -s * 0.62, s * 0.45); g.bezierCurveTo(-s * 0.78, s * 0.05, -s * 0.42, -s * 0.1, -s * 0.4, -s * 0.5);
    g.bezierCurveTo(-s * 0.22, -s * 0.3, -s * 0.12, -s * 0.6, 0, -s);
  };
  const flame = (s, cols = ['#e2531b', '#f6a11a', '#ffe98a']) => cols.forEach((c, i) => { const k = [1, 0.62, 0.32][i]; g.save(); g.translate(0, s * (1 - k) * 0.72); flameP(s * k); g.fillStyle = c; g.fill(); g.restore(); });
  const drop = (s, col, hi) => {
    g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * 0.12, -s * 0.5, s * 0.7, -s * 0.1, s * 0.7, s * 0.32); g.arc(0, s * 0.32, s * 0.7, 0, PI); g.bezierCurveTo(-s * 0.7, -s * 0.1, -s * 0.12, -s * 0.5, 0, -s);
    g.fillStyle = col; g.fill(); if (hi) oval(-s * 0.3, s * 0.3, s * 0.11, s * 0.25, hi, 0.4);
  };
  const heart = (s, col, hi) => {
    g.beginPath(); g.moveTo(0, s * 0.9); g.bezierCurveTo(-s * 1.35, s * 0.05, -s * 0.95, -s, 0, -s * 0.38); g.bezierCurveTo(s * 0.95, -s, s * 1.35, s * 0.05, 0, s * 0.9);
    g.fillStyle = col; g.fill(); if (hi) oval(-s * 0.45, -s * 0.3, s * 0.2, s * 0.12, hi, -0.6);
  };
  const shieldP = s => { g.beginPath(); g.moveTo(-s * 0.82, -s * 0.9); g.lineTo(s * 0.82, -s * 0.9); g.lineTo(s * 0.82, -s * 0.05); g.bezierCurveTo(s * 0.82, s * 0.55, s * 0.35, s * 0.85, 0, s); g.bezierCurveTo(-s * 0.35, s * 0.85, -s * 0.82, s * 0.55, -s * 0.82, -s * 0.05); g.closePath(); };
  const shield = (s, col, rim, inner) => { shieldP(s); g.fillStyle = rim; g.fill(); glow(); at(0, 0, 0, 0.8, () => { shieldP(s); g.fillStyle = col; g.fill(); }); if (inner) inner(); };
  const star = (n, R, r, col, rot = -PI / 2) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * PI / n, q = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = col; g.fill(); };
  const spark = (x, y, r, col = '#ffffff') => at(x, y, 0, 1, () => star(4, r, r * 0.26, col));
  const skull = (s, col = '#ece6d6', eye = '#1b1218') => {
    oval(0, -s * 0.18, s * 0.82, s * 0.74, col); box(-s * 0.46, s * 0.22, s * 0.92, s * 0.6, s * 0.14, col);
    oval(-s * 0.34, -s * 0.1, s * 0.22, s * 0.26, eye, 0.2); oval(s * 0.34, -s * 0.1, s * 0.22, s * 0.26, eye, -0.2);
    fill([0, s * 0.14, s * 0.11, s * 0.36, -s * 0.11, s * 0.36], eye);
    for (const x of [-0.22, 0, 0.22]) line([s * x, s * 0.54, s * x, s * 0.8], eye, s * 0.07);
  };
  const moon = (s, col, bite = 0.42) => { g.save(); g.beginPath(); g.rect(-40, -40, 80, 80); g.arc(s * bite, -s * bite * 0.5, s * 0.86, 0, TAU); g.clip('evenodd'); dot(0, 0, s, col); g.restore(); };
  const leaf = (s, col, vein, w = 0.6) => { g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * w * 1.6, -s * 0.1, 0, s); g.quadraticCurveTo(-s * w * 1.6, -s * 0.1, 0, -s); g.fillStyle = col; g.fill(); if (vein) line([0, -s * 0.7, 0, s], vein, Math.max(1, s * 0.09)); };
  const plus = (s, w, col) => { box(-w / 2, -s, w, s * 2, w * 0.2, col); box(-s, -w / 2, s * 2, w, w * 0.2, col); };
  const wing = (col, dark) => {   // the right wing, its root at the origin
    fill([1, 8, 4, -12, 14, -22, 29, -25, 25, -15, 28, -10, 22, -4, 24, 1, 16, 5, 17, 10, 8, 11], col);
    if (dark) { line([5, 6, 12, -10, 24, -20], dark, 1.4); line([9, 8, 16, -3, 23, -8], dark, 1.2); }
  };
  const wings = (col, dark, gap = 2) => { at(gap, 0, 0, 1, () => wing(col, dark)); flip(() => at(gap, 0, 0, 1, () => wing(col, dark))); };
  const snow = (r, col, w) => { for (let i = 0; i < 6; i++) at(0, 0, i * PI / 3, 1, () => { line([0, 0, 0, -r], col, w); line([0, -r * 0.58, -r * 0.26, -r * 0.86], col, w); line([0, -r * 0.58, r * 0.26, -r * 0.86], col, w); }); };
  const comet = (cols, r) => {   // the head at the origin, the tail trailing below
    g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(-r * 0.6, r * 2.2, 0, r * 3.7); g.quadraticCurveTo(r * 0.6, r * 2.2, r, 0); g.closePath(); g.fillStyle = cols[0]; g.fill();
    dot(0, 0, r, cols[1]); dot(0, -r * 0.08, r * 0.58, cols[2]);
  };
  const paw = (s, col) => { oval(0, s * 0.32, s * 0.56, s * 0.46, col); for (const [x, y] of [[-0.62, -0.2], [-0.23, -0.62], [0.23, -0.62], [0.62, -0.2]]) oval(s * x, s * y, s * 0.2, s * 0.25, col); };
  const cross4 = (r0, r1, col, w) => rays(4, r0, r1, col, w, 0);
  const cloud = col => { dot(-12, 0, 9, col); dot(0, -6, 12, col); dot(12, 0, 9.5, col); box(-20, 0, 40, 9, 4.5, col); };
  const hand = col => { box(-9, -1, 18, 19, 6, col); box(-9, -14, 4.2, 18, 2.1, col); box(-4.4, -19, 4.2, 22, 2.1, col); box(0.2, -18, 4.2, 22, 2.1, col); box(4.8, -13, 4.2, 18, 2.1, col); at(-10, 6, -0.7, 1, () => box(-2.2, -9, 4.4, 12, 2.2, col)); };
  const hex = r => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = -PI / 2 + i * PI / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };

  // id → [light, dark, picture]: the two colours of the background, then the drawing on it
  const ICON = {
    // warrior
    wall: ['#4f6686', '#121a28', () => { glow('#9cc4ff', 8); shield(23, '#8794a8', '#e3e9f2', () => { box(-2.6, -17, 5.2, 31, 1, '#e8edf5'); box(-15, -9, 30, 5.2, 1, '#e8edf5'); dot(0, -6.4, 4.2, '#d4a83f'); }); }],
    mortal: ['#8a2a22', '#1c0808', () => { glow('#ff5a4a', 8); bez([-25, -2, -10, -24, 14, -22, 25, 2], '#ff5546', 4); bez([-22, 10, -6, -8, 12, -10, 24, 12], 'rgba(255,90,70,.5)', 2.2); glow('#000', 4); at(-1, 1, 0.78, 1.08, () => sword()); glow(); at(19, 18, 0, 1, () => drop(5, '#e0241c', '#ff9a8a')); dot(8, 24, 2, '#e0241c'); }],
    clap: ['#40509a', '#0c1030', () => { [14, 21, 28].forEach((r, i) => ring(0, 20, r, ['#fff6c0', '#bcd4ff', 'rgba(160,190,255,.6)'][i], 3 - i * 0.6, PI * 1.1, PI * 1.9)); oval(0, 22, 23, 4, 'rgba(255,240,170,.5)'); glow('#ffe36a', 10); at(0, -6, 0.12, 0.86, () => zap('#ffe36a')); glow(); spark(-20, 14, 4, '#fff6c0'); spark(21, 12, 3.5, '#fff6c0'); }],
    rally: ['#9a6422', '#24140a', () => { line([-15, -26, -15, 28], '#a8834a', 3); dot(-15, -26, 3.2, '#f0cf7a'); glow('#ffb84a', 8); fill([-13, -22, 23, -22, 15, -9, 23, 4, -13, 4], '#c8322a'); glow(); fill([-13, -22, 23, -22, 20.5, -18, -13, -18], '#f0cf7a'); fill([-13, 0, 20.5, 0, 23, 4, -13, 4], '#f0cf7a'); at(3, -9, 0, 1, () => star(5, 6.5, 2.7, '#f0cf7a')); for (const y of [14, 21]) ring(-15, 18, y, 'rgba(255,225,150,.55)', 2, -0.5, 0.35); }],
    execute: ['#641616', '#0e0304', () => { glow('#ff2a1a', 10); at(-3, 2, -0.6, 1.05, () => axe()); glow(); at(15, 17, 0, 1, () => drop(5.5, '#d81e1e', '#ff9a8a')); dot(23, 8, 2.2, '#d81e1e'); dot(6, 25, 1.8, '#d81e1e'); }],
    bladestorm: ['#5a6a86', '#10141c', () => { for (let i = 0; i < 3; i++) ring(0, 0, 26, 'rgba(225,238,255,.75)', 2.6, i * TAU / 3 + 0.45, i * TAU / 3 + 1.7); glow('#d6e6ff', 6); for (let i = 0; i < 3; i++) at(0, 0, i * TAU / 3, 1, () => at(0, -15, 0, 0.6, () => sword())); glow(); dot(0, 0, 3.6, '#f0cf7a'); }],
    avatar: ['#c0701a', '#2a0f06', () => {
      glow('#ffb03a', 10);
      for (const s of [1, -1]) { g.beginPath(); g.moveTo(11 * s, -9); g.quadraticCurveTo(29 * s, -9, 24 * s, -28); g.quadraticCurveTo(21 * s, -16, 9 * s, -17); g.closePath(); g.fillStyle = '#f2e6c8'; g.fill(); }
      glow();
      g.beginPath(); g.moveTo(-15, 17); g.lineTo(-15, -6); g.quadraticCurveTo(-15, -23, 0, -23); g.quadraticCurveTo(15, -23, 15, -6); g.lineTo(15, 17); g.lineTo(6, 25); g.lineTo(6, 8); g.lineTo(-6, 8); g.lineTo(-6, 25); g.closePath(); g.fillStyle = '#8f99ab'; g.fill();
      box(-11, -5, 22, 7, 2, '#1a0e08'); glow('#ffd23a', 6); oval(-6, -1.5, 3.2, 1.9, '#ffe36a'); oval(6, -1.5, 3.2, 1.9, '#ffe36a'); glow(); box(-1.6, -23, 3.2, 31, 1, '#d5dbe6');
    }],
    // paladin
    hands: ['#c9973a', '#3a2408', () => { rays(12, 21, 30, 'rgba(255,244,180,.6)', 2); glow('#fff3b0', 12); at(0, 1, 0, 1.02, () => hand('#fff6d6')); glow(); at(0, 10, 0, 1, () => plus(5.5, 3.2, '#e0a02a')); }],
    crusader: ['#93303e', '#1e0a12', () => { at(0, -5, 0, 1, () => { glow('#ffd76a', 8); ring(0, 0, 16, '#f0cf7a', 3); glow(); rays(8, 20, 26, '#f0cf7a', 2.2, PI / 8); }); glow('#000', 4); at(0, 2, 0, 1.08, () => sword('#ffffff', '#cfd6e2')); glow(); }],
    consecrate: ['#8a6a1a', '#1c1204', () => { glow('#ffd76a', 10); ovalLine(0, 17, 25, 8, '#ffe36a', 3); oval(0, 17, 20, 5.5, 'rgba(255,220,110,.35)'); for (const [x, y, s] of [[-15, 7, 9], [14, 6, 10], [0, -5, 17]]) at(x, y, 0, 1, () => flame(s, ['#e0a020', '#ffd84a', '#fffbe0'])); glow(); }],
    aura: ['#2f5a9a', '#0a1430', () => { ring(0, 0, 21, 'rgba(255,230,140,.85)', 2.2); ring(0, 0, 27, 'rgba(255,230,140,.45)', 2); glow('#ffe36a', 8); shield(15, '#e0a82e', '#fff3c0', () => at(0, -2, 0, 1, () => plus(6, 3, '#fff8dc'))); }],
    hammer: ['#5f43a4', '#140a2c', () => { glow('#ffe36a', 10); at(1, 1, 0.62, 1, () => hammer('#f0cf7a', '#fff6d0', '#a8834a')); glow(); spark(-18, -15, 6); spark(19, 17, 4); }],
    wrath: ['#d0601a', '#3a0c06', () => { glow('#ffcf4a', 10); at(0, 7, 0, 1, () => wings('#ffe9a0', '#d49a2a')); glow('#7a2a00', 4); at(0, 0, 0, 0.85, () => sword('#ffffff', '#f0dca0', '#f0cf7a')); glow(); }],
    kings: ['#2c43a0', '#0a0e30', () => { rays(10, 22, 30, 'rgba(255,225,130,.5)', 2, 0.3); glow('#ffe36a', 10); at(0, 1, 0, 1, () => { fill([-18, 12, -21, -10, -11, 1, 0, -16, 11, 1, 21, -10, 18, 12], '#f0cf7a'); box(-18, 9, 36, 6, 1.5, '#c9952a'); dot(-21, -10, 2.6, '#f0cf7a'); dot(21, -10, 2.6, '#f0cf7a'); dot(0, -16, 2.8, '#f0cf7a'); glow(); dot(0, 12, 2.4, '#e0443a'); dot(-10, 12, 2, '#6ab8ff'); dot(10, 12, 2, '#6ab8ff'); }); }],
    // hunter
    rapid: ['#3f7f3a', '#0c1c0c', () => at(-1, 1, 0.85, 1, () => { for (const [x, y] of [[-11, 6], [0, -4], [11, 6]]) { line([x, y + 16, x, y + 30], 'rgba(255,255,255,.4)', 1.6); at(x, y, 0, 0.8, () => arrow(44, '#e8d9b0', '#f4f7fb', '#f0cf7a')); } })],
    aimed: ['#1f6060', '#061818', () => { ring(0, 0, 21, '#e8edf2', 2.6); ring(0, 0, 12, '#e8edf2', 2); cross4(21, 28, '#e8edf2', 2.4); dot(0, 0, 5, '#e0443a'); glow('#000', 4); at(11, -11, -2.356, 1, () => arrow(30, '#e8d9b0', '#ffffff', '#f0cf7a')); glow(); }],
    sting: ['#2f6f2a', '#0a1a10', () => {
      const S = [-6, 25, 22, 24, 22, 6, 0, 3, -22, 0, -22, -19, -2, -20];
      glow('#8dff5a', 6); bez(S, '#4fa834', 8); glow(); bez(S, '#8fdc5e', 2.4);
      oval(4, -20, 9, 6, '#4fa834', 0.05); dot(7, -22, 1.7, '#ffe36a'); dot(7.4, -22, 0.8, '#1a1a0a'); line([12, -19, 19, -18, 23, -22], '#e0443a', 1.5); line([19, -18, 23, -15], '#e0443a', 1.5);
      at(16, -5, 0, 1, () => drop(4, '#c4ff5a'));
    }],
    mark: ['#7f2c1a', '#1a0806', () => { glow('#ff4a2a', 10); ring(0, 3, 17, '#ff5a3a', 3); at(0, 3, 0, 1, () => cross4(17, 24, '#ff5a3a', 3)); glow(); at(0, 3, 0, 1, () => paw(11, '#ffd9a8')); }],
    killshot: ['#3f1010', '#0a0204', () => { glow('#ff2a1a', 8); at(13, 13, 0, 1, () => star(9, 15, 5.5, '#c81e1e', 0.3)); glow('#000', 3); at(-3, -3, 2.356, 1, () => arrow(44, '#d5dbe4', '#ffffff', '#e0443a')); glow(); dot(25, 2, 2.2, '#e0241c'); dot(3, 26, 2, '#e0241c'); }],
    volley: ['#43546f', '#0c1018', () => { for (const [x, y, s] of [[-15, -13, 0.5], [3, -17, 0.56], [19, -5, 0.5], [-5, 3, 0.62], [12, 13, 0.56], [-18, 17, 0.5]]) at(x, y, PI + 0.35, s, () => { line([0, 22, 0, 42], 'rgba(255,255,255,.35)', 2.4); arrow(40, '#e8d9b0', '#f4f7fb', '#7fd0ff'); }); }],
    wyrm: ['#a8401a', '#200a14', () => at(-2, 2, 0.78, 1, () => { glow('#ffb03a', 12); at(0, -3, 0, 0.62, () => wings('#ff8a2a', '#7a1e0a', 1)); arrow(52, '#ffd76a', '#fff6c0', '#e2531b'); glow(); dot(0, -22, 1.6, '#ffffff'); })],
    // rogue
    ambush: ['#3f2d62', '#08060e', () => {
      g.beginPath(); g.moveTo(0, -27); g.bezierCurveTo(21, -25, 23, -4, 20, 7); g.lineTo(-20, 7); g.bezierCurveTo(-23, -4, -21, -25, 0, -27); g.fillStyle = '#211a2e'; g.fill();
      oval(0, -6, 13, 11, '#07050a'); glow('#ffe14a', 6); oval(-5.5, -6, 3.2, 1.7, '#ffe14a', 0.25); oval(5.5, -6, 3.2, 1.7, '#ffe14a', -0.25); glow('#c9b0ff', 5);
      at(0, 16, PI, 0.74, () => dagger()); glow();
    }],
    sinister: ['#5f4e1a', '#141006', () => { glow('#ffe14a', 8); bez([-23, 15, -10, -6, 6, -18, 25, -20], '#ffe14a', 3.6); bez([-17, 24, -4, 6, 10, -6, 27, -9], 'rgba(255,225,74,.5)', 2); glow('#000', 4); at(-1, 1, -0.8, 1.25, () => dagger()); glow(); }],
    poison: ['#2c5f1f', '#06140a', () => {
      box(-5, -25, 10, 5, 1.5, '#a8834a');
      g.beginPath(); g.moveTo(-4, -20); g.lineTo(-4, -9); g.bezierCurveTo(-21, -3, -21, 25, 0, 25); g.bezierCurveTo(21, 25, 21, -3, 4, -9); g.lineTo(4, -20); g.closePath(); g.fillStyle = 'rgba(210,235,225,.3)'; g.fill(); g.strokeStyle = '#d6efe6'; g.lineWidth = 2; g.stroke();
      glow('#7dff3a', 8); g.beginPath(); g.moveTo(-14.5, 5); g.bezierCurveTo(-17, 19, -8, 23, 0, 23); g.bezierCurveTo(8, 23, 17, 19, 14.5, 5); g.closePath(); g.fillStyle = '#62d424'; g.fill(); glow();
      at(0, 13, 0, 1, () => skull(6.5, '#eaffd6', '#1f4a10')); dot(-2, -1, 2, '#b6ff7a'); dot(3, -7, 1.4, '#b6ff7a');
    }],
    smoke: ['#5f5f70', '#121218', () => {
      for (const [x, y, r] of [[-15, -8, 10], [-2, -17, 12], [14, -11, 10], [20, 2, 8], [-21, 4, 7]]) dot(x, y, r, 'rgba(200,200,216,.8)');
      for (const [x, y, r] of [[-12, -11, 6], [2, -20, 7], [15, -14, 5]]) dot(x, y, r, 'rgba(240,240,250,.7)');
      dot(0, 13, 13, '#1c1c24'); ring(0, 13, 9.5, 'rgba(255,255,255,.5)', 2, PI * 1.1, PI * 1.5); box(-3, -4, 6, 5, 1, '#3a3a46');
      bez([0, -4, 2, -10, 8, -8, 9, -14], '#d9b87a', 1.8); glow('#ffb03a', 6); spark(9, -15, 5.5, '#ffe36a'); glow();
    }],
    coldblood: ['#234278', '#060a1c', () => { glow('#7fd8ff', 10); drop(25, '#3aa0e8'); glow(); at(0, 8, 0, 1, () => snow(11, '#ffffff', 1.7)); spark(18, -16, 4.5); spark(-19, -8, 3.5); }],
    dance: ['#5f2c92', '#100620', () => { g.globalAlpha = 0.35; at(-9, 1, 0.6, 1.2, () => dagger('#c9a0ff', '#c9a0ff', '#c9a0ff')); at(9, 1, -0.6, 1.2, () => dagger('#c9a0ff', '#c9a0ff', '#c9a0ff')); g.globalAlpha = 1; glow('#c08aff', 8); at(-1, 1, 0.6, 1.2, () => dagger()); at(1, 1, -0.6, 1.2, () => dagger()); glow(); }],
    deathmark: ['#801616', '#140204', () => { glow('#ff2a1a', 8); ring(0, 0, 23, '#ff4030', 2.6); cross4(19, 30, '#ff4030', 2.6); glow('#000', 4); at(0, 1, 0, 1, () => skull(15)); glow(); }],
    // priest
    prayer: ['#c9aa55', '#3a2a10', () => { rays(12, 19, 29, 'rgba(255,250,210,.45)', 2, PI / 12); glow('#fff6b0', 12); plus(15, 8, '#fffbe6'); glow(); for (const [x, y] of [[-20, -18], [20, -18], [-20, 18], [20, 18]]) at(x, y, 0, 1, () => plus(4.6, 2.6, '#ffe36a')); }],
    smite: ['#a8501a', '#200a04', () => { const b = g.createLinearGradient(0, -32, 0, 14); b.addColorStop(0, 'rgba(255,240,170,.15)'); b.addColorStop(1, '#fff3b0'); glow('#ffd76a', 10); fill([-5, -32, 5, -32, 8, 14, -8, 14], b); at(0, 14, 0, 1, () => { star(8, 17, 6, '#ffb03a', 0.2); glow(); star(8, 10, 4, '#fff6d0', 0.6); }); }],
    pws: ['#5f90d0', '#0e1c3a', () => { const b = g.createRadialGradient(-7, -9, 2, 0, 0, 24); b.addColorStop(0, 'rgba(255,255,255,.8)'); b.addColorStop(0.5, 'rgba(170,215,255,.3)'); b.addColorStop(1, 'rgba(120,180,255,.55)'); glow('#bfe3ff', 10); dot(0, 0, 23, b); glow(); ring(0, 0, 23, '#e6f4ff', 2); dot(0, -6, 5, '#fff6d6'); box(-6.5, 0, 13, 14, 5, '#fff6d6'); ring(0, 0, 18, 'rgba(255,255,255,.85)', 2.6, PI * 1.1, PI * 1.42); }],
    purify: ['#35a3a3', '#061c20', () => { ring(0, 0, 21, 'rgba(200,255,250,.5)', 2); glow('#d6fffb', 12); star(4, 27, 5.5, '#ffffff'); star(4, 14, 4, '#d6fffb', -PI / 4); glow(); spark(18, -18, 5); spark(-19, 17, 4.5); spark(-17, -17, 3); }],
    spirit: ['#6aa8d8', '#102a4a', () => { glow('#ffffff', 10); at(0, 8, 0, 0.92, () => wings('#ffffff', '#b8d4ee', 4)); dot(0, 6, 7, '#fff6d0'); glow('#ffe36a', 6); ovalLine(0, -9, 8.5, 3.2, '#ffe36a', 2.4); glow(); }],
    hymn: ['#b85a9a', '#240a20', () => { const c = '#fff3c0'; glow('#ffe9a0', 10); oval(-10, 14, 6.4, 4.8, c, -0.4); oval(10, 10, 6.4, 4.8, c, -0.4); line([-4.6, 13, -4.6, -15], c, 2.8); line([15.4, 9, 15.4, -19], c, 2.8); fill([-6, -17.5, 16.8, -21.5, 16.8, -14, -6, -10], c); glow(); spark(-19, -15, 5); spark(23, 22, 3.5); spark(-21, 2, 3); }],
    shadowform: ['#4a1c78', '#0a0316', () => { glow('#b45cff', 12); ring(0, 0, 22, 'rgba(200,150,255,.55)', 2); at(-2, 0, -0.5, 1, () => moon(21, '#c99bff')); glow('#ffffff', 8); oval(4, 2, 7, 3.6, '#f1e4ff'); dot(4, 2, 2.4, '#3a0a66'); glow(); spark(19, -18, 4.5); spark(-18, 19, 3.5); }],
    // shaman
    lust: ['#8f1c12', '#1a0404', () => {
      glow('#ff3a1a', 12); at(0, -1, 0, 1, () => flame(28, ['#b8180e', '#e2371b', '#e2371b'])); glow('#ffe36a', 5);
      fill([-13, 0, -3, 5, -4, 10, -12, 7], '#ffe36a'); fill([13, 0, 3, 5, 4, 10, 12, 7], '#ffe36a'); glow();
      g.beginPath(); g.moveTo(-9, 15); g.quadraticCurveTo(0, 12, 9, 15); g.quadraticCurveTo(0, 26, -9, 15); g.fillStyle = '#2a0604'; g.fill();
      fill([-7, 14.6, -5, 20, -3, 14.2], '#fff6e0'); fill([7, 14.6, 5, 20, 3, 14.2], '#fff6e0');
    }],
    bolt: ['#2c4ea4', '#060c24', () => { glow('#9fd0ff', 12); at(0, 0, 0.1, 1.06, () => zap('#eaf6ff')); glow(); }],
    chainheal: ['#2c7f4d', '#06180e', () => { glow('#8dffb0', 8); for (const [x, y] of [[-14, 12], [0, 0], [14, -12]]) ovalLine(x, y, 10, 6.5, '#ffe9a0', 3.4, -0.71); glow(); at(-17, -16, 0, 1, () => plus(5.5, 3.2, '#8dffb0')); spark(19, 17, 4, '#d6ffe0'); }],
    totem: ['#8f4d1a', '#1c0c04', () => {
      fill([-9, 6, -20, 1, -9, 13], '#6a4526'); fill([9, 6, 20, 1, 9, 13], '#6a4526');
      box(-9, -3, 18, 30, 3, '#9a6634'); box(-11, 3, 22, 3.6, 1, '#5a3418'); box(-11, 17, 22, 3.6, 1, '#5a3418');
      glow('#ffb03a', 6); dot(-4, 11, 2.2, '#ffd23a'); dot(4, 11, 2.2, '#ffd23a'); glow(); line([-3, 24, 3, 24], '#3a2010', 1.6);
      glow('#ff8a2a', 10); at(0, -15, 0, 1, () => flame(12)); glow();
    }],
    chainbolt: ['#5f3ca8', '#0e0626', () => { const c = '#f0e6ff'; glow('#c9a8ff', 10); line([-25, -23, -11, -12, -15, -4, 0, 2], c, 3.4); line([0, 2, 11, -11, 6, -16, 22, -24], c, 2.6); line([0, 2, 14, 6, 10, 12, 24, 18], c, 2.6); line([0, 2, -4, 14, 2, 17, -8, 27], c, 2.6); dot(22, -24, 3.4, '#ffffff'); dot(24, 18, 3.4, '#ffffff'); dot(-8, 26, 3.4, '#ffffff'); glow(); }],
    stormcaller: ['#3f4c60', '#0a0c12', () => { at(0, -11, 0, 1.05, () => cloud('#7d899d')); at(-3, -14, 0, 0.6, () => cloud('#aab4c4')); glow('#ffe36a', 10); at(-9, 14, 0.1, 0.5, () => zap('#ffe36a')); at(10, 16, -0.1, 0.42, () => zap('#ffe36a')); glow(); }],
    link: ['#1f7f7f', '#041a1c', () => { ring(-16, 10, 12.5, 'rgba(190,255,240,.5)', 1.6); ring(16, -10, 12.5, 'rgba(190,255,240,.5)', 1.6); glow('#7dffe0', 10); bez([-16, 10, -6, -16, 6, 16, 16, -10], '#bffff0', 3.2); dot(-16, 10, 8, '#5fe8cc'); dot(16, -10, 8, '#5fe8cc'); glow(); dot(-16, 10, 4, '#ffffff'); dot(16, -10, 4, '#ffffff'); }],
    // mage
    pyro: ['#a82c12', '#200604', () => { glow('#ff7a1a', 12); at(9, 9, 2.356, 1, () => comet(['#e2431b', '#ff9a1a', '#fff3a0'], 13)); glow(); }],
    frost: ['#215fa8', '#041228', () => { at(7, 7, 2.356, 1, () => { glow('#9fe0ff', 10); fill([-5, 4, 0, 44, 5, 4], 'rgba(160,220,255,.55)'); fill([0, -17, 8.5, 0, 0, 13, -8.5, 0], '#a8dcff'); glow(); fill([0, -17, 8.5, 0, 0, 13], '#eefaff'); }); at(-17, 15, 0, 1, () => snow(5.5, '#ffffff', 1.2)); at(19, -17, 0, 1, () => snow(4.5, '#ffffff', 1.1)); }],
    missiles: ['#7f2cc8', '#14042c', () => { glow('#ff8aff', 8); for (const [p, x, y] of [[[-27, -6, -10, -27, 6, -23, 18, -16], 18, -16], [[-27, 7, -8, -8, 8, 7, 22, 2], 22, 2], [[-25, 21, -8, 8, 6, 27, 17, 19], 17, 19]]) { bez(p, 'rgba(232,150,255,.85)', 3); dot(x, y, 4.6, '#ffe0ff'); } glow(); }],
    barrier: ['#3ab0d8', '#082a40', () => { glow('#d6f6ff', 10); hex(25); g.fillStyle = 'rgba(190,235,255,.4)'; g.fill(); g.strokeStyle = '#eaf9ff'; g.lineWidth = 2.6; g.stroke(); glow(); hex(18); g.strokeStyle = 'rgba(234,249,255,.45)'; g.lineWidth = 1.2; g.stroke(); snow(14, '#ffffff', 2); }],
    combust: ['#c84c1a', '#200804', () => { glow('#ffb03a', 12); star(10, 28, 12, '#e2431b', 0.2); star(10, 20, 9, '#ff9a1a', 0.5); glow(); star(8, 12, 5, '#fff3a0'); for (const [x, y] of [[-24, -20], [25, -16], [22, 24], [-25, 20]]) dot(x, y, 1.8, '#ffd76a'); }],
    meteor: ['#4f2c70', '#0a0612', () => { at(-8, 9, -2.356, 1, () => { glow('#ff7a1a', 12); comet(['#e2431b', '#ff9a1a', '#ffd76a'], 12.5); glow(); fill([-9, -3, -4, -10, 6, -9, 10, -1, 6, 8, -5, 9], '#5f4e44'); dot(-2, -3, 2.2, '#3a2e28'); dot(4, 3, 1.6, '#3a2e28'); }); spark(-20, -18, 3); spark(20, 20, 2.6); }],
    warp: ['#3c5ec8', '#0a0e30', () => {
      for (const a of [0, PI]) { ring(0, 0, 26, 'rgba(170,225,255,.85)', 2.6, a + 0.5, a + 2.5); at(Math.cos(a + 2.5) * 26, Math.sin(a + 2.5) * 26, a + 2.5 + PI, 1, () => fill([-5, -2, 5, -2, 0, 6], '#bfe6ff')); }
      glow('#ffe9a0', 8); box(-13, -21, 26, 4, 1.5, '#f0cf7a'); box(-13, 17, 26, 4, 1.5, '#f0cf7a'); glow();
      const G = [-10, -17, 10, -17, 1.5, 0, 10, 17, -10, 17, -1.5, 0]; fill(G, 'rgba(220,240,255,.4)'); line(G, '#e6f4ff', 1.6, true);
      fill([-6, -10, 6, -10, 0, -1], '#ffe36a'); fill([-8, 17, 8, 17, 0, 9], '#ffe36a'); line([0, 0, 0, 10], '#ffe36a', 1.2);
    }],
    // warlock
    doom: ['#4f2180', '#0c0418', () => { glow('#b05aff', 10); at(0, -2, 0, 1, () => flame(29, ['#6a2ab0', '#9247dc', '#9247dc'])); glow(); at(0, 7, 0, 1, () => skull(13, '#e9e0f4', '#1a0a2a')); glow('#7dff3a', 5); dot(-4.4, 5.6, 1.9, '#9dff5a'); dot(4.4, 5.6, 1.9, '#9dff5a'); glow(); }],
    sbolt: ['#3f2170', '#06020e', () => at(8, 7, 2.1, 1, () => { glow('#b05aff', 12); comet(['rgba(150,80,230,.85)', '#8a48e0', '#160826'], 12.5); glow(); ring(0, 0, 12.5, '#dab0ff', 1.6); dot(-2.5, -3, 2, 'rgba(218,176,255,.7)'); })],
    drain: ['#1f5f2c', '#04140a', () => { glow('#7dff5a', 8); bez([4, -4, 20, -22, -4, -31, -22, -19], '#8dff6a', 3.2); bez([8, 0, 29, -8, 27, -24, 15, -27], 'rgba(141,255,106,.6)', 2); dot(-22, -19, 3.2, '#d6ffc0'); glow('#ff3a3a', 8); at(3, 9, 0, 1, () => heart(15, '#d8282a', '#ff9a9a')); glow(); }],
    tap: ['#701634', '#12040a', () => { glow('#ff3a4a', 8); drop(25, '#c81e2a', '#ff9aa0'); glow('#c08aff', 8); at(1, 7, 0, 0.5, () => zap('#ecd6ff')); glow(); }],
    imp: ['#3f701f', '#0a1404', () => {
      fill([-12, -2, -28, -13, -14, 8], '#c8421e'); fill([12, -2, 28, -13, 14, 8], '#c8421e'); fill([-10, -11, -14, -27, -3, -14], '#f2e6c8'); fill([10, -11, 14, -27, 3, -14], '#f2e6c8');
      glow('#ff8a2a', 6); oval(0, 3, 15.5, 16.5, '#e0531e'); glow();
      fill([-10.5, -4, -2, 0, -3, 4.5, -10, 2.5], '#ffe14a'); fill([10.5, -4, 2, 0, 3, 4.5, 10, 2.5], '#ffe14a'); dot(-5, 1, 1.3, '#1a0a04'); dot(5, 1, 1.3, '#1a0a04');
      g.beginPath(); g.moveTo(-9, 9); g.quadraticCurveTo(0, 20, 9, 9); g.quadraticCurveTo(0, 12.5, -9, 9); g.fillStyle = '#2a0a04'; g.fill();
      fill([-6.5, 10.2, -4.6, 14.5, -2.8, 11], '#ffffff'); fill([6.5, 10.2, 4.6, 14.5, 2.8, 11], '#ffffff');
    }],
    chaos: ['#215014', '#020a02', () => { glow('#7dff3a', 12); star(7, 26, 10, '#35981c', 0.3); star(7, 17, 7, '#9dff4a', 0.75); glow(); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * 0.32, r = 1 + i * 0.3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.strokeStyle = '#0c2a06'; g.lineWidth = 2.4; g.lineCap = 'round'; g.stroke(); }],
    cataclysm: ['#80200e', '#100204', () => {
      fill([-32, 11, -12, 5, 0, 9, 14, 4, 32, 10, 32, 32, -32, 32], '#2c1b17');
      glow('#ff6a1a', 10); line([-2, 31, -6, 21, 2, 15, -3, 7], '#ffb03a', 3); line([2, 15, 14, 21, 20, 31], '#ff8a2a', 2.2); line([-6, 21, -18, 25, -24, 32], '#ff8a2a', 2.2);
      at(-2, -9, 0, 1, () => flame(17)); glow();
      fill([-21, -12, -15, -17, -12, -9, -18, -6], '#5a4036'); fill([14, -18, 21, -21, 23, -13, 16, -11], '#5a4036'); dot(23, -2, 2.4, '#ffb03a'); dot(-23, 1, 2, '#ffb03a');
    }],
    // druid
    rebirth: ['#5f7f2c', '#101a06', () => { at(0, -4, 0, 1, () => rays(9, 17, 27, 'rgba(255,245,170,.4)', 2, -PI / 2)); oval(0, 25, 21, 7, '#6a4526'); glow('#b6ff6a', 10); bez([0, 23, 0, 9, -2, 3, 0, -6], '#6fcf3a', 3.6); at(-8, -8, -0.9, 1, () => leaf(10, '#8de04a', '#3f8a1e')); at(8.5, -12, 0.8, 1, () => leaf(12, '#8de04a', '#3f8a1e')); glow(); }],
    moonfire: ['#2c2c92', '#04041c', () => { glow('#bcd0ff', 12); at(3, -9, -0.5, 1, () => moon(15, '#eef2ff')); glow('#7fa8ff', 10); at(-5, 16, 0, 1, () => flame(11, ['#3f6ae0', '#8ab4ff', '#f0f6ff'])); glow(); spark(20, 13, 4); spark(-20, -15, 3.5); }],
    rejuv: ['#2c8f3c', '#06180a', () => { ring(0, 0, 25, 'rgba(190,255,170,.6)', 2.2, 0.7, 3.5); glow('#b6ff8a', 10); at(0, 0, 0.7, 1, () => { leaf(23, '#5fd04a', '#2a7a22', 0.55); glow(); for (const y of [-8, 2, 11]) { line([0, y, 7, y - 6], '#2a7a22', 1.3); line([0, y, -7, y - 6], '#2a7a22', 1.3); } }); spark(18, -17, 5, '#f6ffd0'); spark(-18, 15, 4, '#f6ffd0'); }],
    shred: ['#7a4a1a', '#180c04', () => { at(-12, 15, -0.35, 1, () => paw(10, 'rgba(232,212,160,.5)')); glow('#ffb36a', 9); for (const x of [-11, 0, 11]) bez([x - 8, -23, x - 3, -9, x + 2, 5, x + 8, 22], '#fff1d6', 3.4); glow(); }],
    bite: ['#8a2a2a', '#1a0404', () => {
      oval(0, 0, 24, 19, '#2a0808'); oval(0, 0, 19, 13, '#5a1414');
      for (let i = 0; i < 5; i++) { const x = -14 + i * 7, big = i === 0 || i === 4; fill([x - 3, -12, x + 3, -12, x, big ? 4 : -3], '#f4efe2'); fill([x - 3, 12, x + 3, 12, x, big ? -4 : 3], '#e8e0cc'); }
      glow('#ff4a3a', 6); at(16, 17, 0, 1, () => drop(5, '#e03030', '#ff9a8a')); glow();
    }],
    tranq: ['#2c7092', '#04141c', () => { ovalLine(0, 18, 14, 4, 'rgba(190,240,255,.55)', 1.6); ovalLine(0, 18, 24, 7, 'rgba(190,240,255,.35)', 1.6); glow('#ffc0e6', 10); for (const a of [-1.15, 1.15, -0.58, 0.58, 0]) at(0, 16, a, 1, () => at(0, -14, 0, 1, () => leaf(14, a ? (Math.abs(a) > 1 ? '#e07ab4' : '#f29ac8') : '#ffd6ec', null, 0.5))); glow(); dot(0, 13, 3, '#ffe36a'); }],
    treants: ['#2c702c', '#061206', () => {
      fill([-6, 27, -4, 2, 4, 2, 6, 27], '#7a5230'); line([-5, 13, -16, 7], '#7a5230', 3.4); line([5, 13, 16, 7], '#7a5230', 3.4);
      glow('#8dff5a', 8); for (const [x, y, r] of [[-11, -8, 10], [11, -8, 10], [0, -16, 12], [0, -4, 10]]) dot(x, y, r, '#3f9a2a'); glow(); dot(-6, -14, 5, '#5fc03a'); dot(7, -17, 4, '#5fc03a');
      glow('#ffe36a', 5); dot(-2.4, 10, 1.6, '#ffe36a'); dot(2.4, 10, 1.6, '#ffe36a'); glow(); line([-2, 16, 2, 16], '#2a1a0c', 1.4);
    }],
  };

  return function drawSkillIcon(c, id, size) {
    const I = ICON[id]; g = c; K = size / 64;
    g.save(); g.scale(K, K); g.translate(32, 32);
    box(-32, -32, 64, 64, 10); g.clip();
    const bg = g.createRadialGradient(-12, -16, 4, 0, 0, 48); bg.addColorStop(0, I ? I[0] : '#5a5a5a'); bg.addColorStop(1, I ? I[1] : '#161616');
    g.fillStyle = bg; g.fillRect(-32, -32, 64, 64);
    if (I) { g.save(); I[2](); g.restore(); }
    g.shadowBlur = 0; g.shadowColor = 'transparent'; g.globalAlpha = 1;
    box(-31, -31, 62, 62, 9); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.stroke();          // a dark rim, then a bevel
    box(-29.5, -29.5, 59, 59, 8); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1; g.stroke();
    g.restore();
  };
})();

// ───────────────────────── mounts ─────────────────────────
// Bought with gold in the game (!mount buy <name>) and ridden between fights; the hero page shows them too.
// cost: the list price in gold (the game's mountCost setting scales it). speed: how much faster the rider moves.
// legH, bx, bh: leg length, half body length and half body height, in hero sizes. fly: how high it hovers. z: drawn this
// much bigger, so the dearer mounts tower over the first ones.
const MOUNTS = {
  pony:     { name: 'Shaggy Pony',      cost: 100,  kind: 'horse',   speed: 1.5, keys: ['pony'], legH: 18, bx: 24, bh: 12, c: { body: '#8a5a34', dark: '#6a4024', belly: '#b07a4e', mane: '#3a2414', hoof: '#2a1c12' } },
  wolf:     { name: 'Dire Wolf',        cost: 200,  kind: 'wolf',    speed: 1.7, keys: ['wolf'], legH: 18, bx: 26, bh: 11, c: { body: '#7a7f88', dark: '#565a62', belly: '#a9aeb6', mane: '#4a4e56', hoof: '#2a2c30' } },
  ram:      { name: 'Mountain Ram',     cost: 200,  kind: 'ram',     speed: 1.5, keys: ['ram', 'goat'], legH: 16, bx: 24, bh: 14, c: { body: '#e8e0cc', dark: '#8a7a64', belly: '#f6f0e0', mane: '#d8ceb6', hoof: '#3a3028', horn: '#b09a6e' } },
  raptor:   { name: 'Swift Raptor',     cost: 300,  kind: 'raptor',  speed: 2.0, keys: ['raptor', 'dino'], z: 1.06, legH: 26, bx: 22, bh: 11, c: { body: '#4f9a45', dark: '#357030', belly: '#c8d890', mane: '#e05a2a', hoof: '#2a2a20' } },
  warhorse: { name: 'Armored Warhorse', cost: 450,  kind: 'horse',   speed: 1.8, keys: ['warhorse', 'horse', 'steed'], armor: true, z: 1.14, legH: 25, bx: 30, bh: 14, c: { body: '#3a3036', dark: '#241e22', belly: '#4a4046', mane: '#141012', hoof: '#0c0a0c' } },
  sabercat: { name: 'Frost Sabercat',   cost: 600,  kind: 'cat',     speed: 1.9, keys: ['sabercat', 'saber', 'tiger', 'cat'], z: 1.2, legH: 18, bx: 30, bh: 12, c: { body: '#e8f2fa', dark: '#9ab8d0', belly: '#ffffff', mane: '#5a7fa0', hoof: '#3a4a5a' } },
  gryphon:  { name: 'Gryphon',          cost: 800,  kind: 'gryphon', speed: 2.0, keys: ['gryphon', 'griffin'], fly: 16, wing: true, z: 1.26, legH: 18, bx: 28, bh: 13, c: { body: '#c08a4a', dark: '#8a5e30', belly: '#e0b47a', mane: '#f6f2ea', hoof: '#e8b440', wing: '#a8743e' } },
  drake:    { name: 'Ember Drake',      cost: 1000, kind: 'drake',   speed: 2.2, keys: ['drake', 'dragon'], fly: 24, wing: true, z: 1.36, legH: 20, bx: 34, bh: 15, c: { body: '#c0302a', dark: '#8a1e1a', belly: '#f0a050', mane: '#ffd24a', hoof: '#3a1410', wing: '#9a2420', glow: '#ff8a2a' } },
};
const MOUNT_IDS = Object.keys(MOUNTS); for (const k of MOUNT_IDS) MOUNTS[k].id = k;
const mountRaise = (M, d) => (M.legH + 2 * M.bh - 2) * (M.z || 1) - 16 * RACES[d.race].h * ([1, 0.9, 1.1, 0.82, 1.18][lookOf(d).height] || 1);   // the hero's hips on its back
// A mount, in the hero's own drawing space: facing right, feet at 0,0, in hero sizes. layer 'back' is what is behind the
// rider (far legs, tail, far wing), 'front' covers the rider's legs (body, near legs, saddle, neck and head).
// Painted like the bosses: shaded bodies, muscled legs, faces with a glint in the eye. M.z: the dearer mounts are bigger.
function drawMount(M, layer, t, mv, seed, trim) {
  ctx.save(); const z = M.z || 1; ctx.scale(z, z);
  try { mountArt(M, layer, t, mv, seed, trim); } finally { ctx.restore(); }
}
function mountArt(M, layer, t, mv, seed, trim) {
  const frac = v => v - Math.floor(v);
  const sh = (col, amt) => {   // shade() for #rrggbb or rgb(), giving #rrggbb back so it can be shaded again
    let r, g, b; if (col[0] === '#') { const n = parseInt(col.slice(1), 16); r = n >> 16; g = n >> 8 & 255; b = n & 255; } else [r, g, b] = col.match(/\d+/g).map(Number);
    const to = amt < 0 ? 0 : 255, p = Math.abs(amt), f = v => Math.round(v + (to - v) * p);
    return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1);
  };
  const c = M.c, k = M.kind, fly = !!M.fly, run = mv && !fly, ph = t * 9 * Math.min(1.3, M.speed / 1.6) + seed * 7;
  const L = M.legH, bx = M.bx, bh = M.bh, by = -(L + bh) - (run ? Math.abs(Math.sin(ph)) * 2 : Math.sin(t * 2 + seed) * 0.6), top = by - bh;
  const biped = k === 'raptor', lw = (biped ? 7 : 5) * Math.max(1, bx / 28);
  const ink = sh(c.dark, -0.6), lite = sh(c.body, 0.25), dark = '#16100e', gold = '#e6c35a';
  const tw = Math.sin(t * 3 + seed) * 0.15 + (run ? Math.sin(ph) * 0.1 : 0), bob = run ? Math.sin(ph * 2) * 1.5 : 0;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const vg = (y0, y1, cols) => { const g = ctx.createLinearGradient(0, y0, 0, y1); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); return g; };
  const shape = pts => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); };
  const seg = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const edge = (w = 1.1, a = 0.55) => { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = ink; ctx.lineWidth = w; ctx.stroke(); ctx.restore(); };
  const qb = (x0, y0, cx, cy, x1, y1, u) => [(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * cx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * cy + u * u * y1];
  const along = (x0, y0, cx, cy, x1, y1, n) => { const out = []; for (let i = 0; i <= n; i++) out.push(...qb(x0, y0, cx, cy, x1, y1, i / n)); return out; };
  const limb = (pts, ws, fill) => {   // a tapered limb (or neck, or tail) through points [x0, y0, x1, y1, ...], ws = its width at each point
    ctx.fillStyle = fill;
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const x0 = pts[i], y0 = pts[i + 1], x1 = pts[i + 2], y1 = pts[i + 3], w0 = ws[i / 2] / 2, w1 = ws[i / 2 + 1] / 2, a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
      shape([x0 + nx * w0, y0 + ny * w0, x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1, x0 - nx * w0, y0 - ny * w0]); ctx.fill();
      circle(x1, y1, w1);
    }
    circle(pts[0], pts[1], ws[0] / 2);
  };
  const lerpW = (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  const eye = (x, y, r, glow, slit) => {
    if (glow) { glowOn(glow, r * 4); ctx.fillStyle = glow; circle(x, y, r); glowOff(); ctx.fillStyle = dark; if (slit) ctx.fillRect(x - r * 0.18, y - r * 0.8, r * 0.36, r * 1.6); else circle(x + r * 0.15, y, r * 0.45); }
    else { ctx.fillStyle = dark; circle(x, y, r); }
    ctx.fillStyle = 'rgba(255,255,255,.9)'; circle(x + r * 0.35, y - r * 0.38, r * 0.34);
  };
  const leaf = (x, y, len, ang, w, col) => {   // one feather or tuft, from its root at x, y
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len, nx = -Math.sin(ang) * w, ny = Math.cos(ang) * w, mx = (x + ex) / 2, my = (y + ey) / 2;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx + nx, my + ny, ex, ey); ctx.quadraticCurveTo(mx - nx, my - ny, x, y); ctx.fill();
  };
  const spark = (x, y, r, col) => { ctx.fillStyle = col; shape([x, y - r, x + r * 0.28, y - r * 0.28, x + r, y, x + r * 0.28, y + r * 0.28, x, y + r, x - r * 0.28, y + r * 0.28, x - r, y, x - r * 0.28, y - r * 0.28]); ctx.fill(); };

  // ── legs: thigh, shin and a foot of its kind; swinging when it walks, folded up in flight
  const leg = (x, off, near, w, tuck) => {
    const len = (L + bh * 0.6) / 2, hy = by + bh * 0.4, front = x > 0;
    const sway = Math.sin(t * 2.5 + seed + off) * 0.06;   // in flight the front legs hang a little forward and the hind legs trail
    const a1 = fly ? (front ? 0.35 : -0.7) + sway : run ? Math.sin(ph + off) * 0.5 : 0, a2 = fly ? (front ? -0.4 : 0.45) - sway : a1 - (run ? Math.max(0, Math.sin(ph + off + 1.6)) * 0.9 * tuck : 0);
    const kx = x + Math.sin(a1) * len + (fly ? 0 : front ? 1.5 : -2.5), ky = hy + Math.cos(a1) * len, fx = kx + Math.sin(a2) * len, fy = ky + Math.cos(a2) * len;
    const col = near ? c.body : c.dark, col2 = sh(col, -0.18);
    if (k === 'gryphon' && front) {   // an eagle's leg: feathered thigh, scaly gold shin, black talons
      limb([x, hy, kx, ky], [w * 2, w * 1.3], near ? c.mane : sh(c.mane, -0.3));
      limb([kx, ky, fx, fy - 1], [w * 0.8, w * 0.6], near ? c.hoof : sh(c.hoof, -0.3));
      ctx.strokeStyle = dark; ctx.lineWidth = 1.4; for (const d of [-1, 0.2, 1.3]) { ctx.beginPath(); ctx.moveTo(fx, fy - 1); ctx.quadraticCurveTo(fx + d * 3, fy - 1, fx + d * 3.6 + 1, fy + 0.6); ctx.stroke(); }
      return;
    }
    limb([x, hy, kx, ky, fx, fy - w * 0.5], [w * (biped ? 2.4 : 1.9), w * 1.05, w * 0.72], vg(hy, fy, [col, col2]));
    ctx.save(); ctx.globalAlpha *= near ? 0.16 : 0.07; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.2; seg(x + w * 0.5, hy + 2, kx + w * 0.3, ky); ctx.restore();   // light down its front
    if (k === 'horse' || k === 'ram') {   // a hoof, and a shaggy fetlock on the pony
      if (k === 'horse' && !M.armor) { ctx.fillStyle = near ? c.mane : sh(c.mane, -0.2); shape([fx - w * 0.9, fy - w * 1.7, fx + w * 0.9, fy - w * 1.6, fx + w * 1.1, fy - w * 0.6, fx - w * 1.2, fy - w * 0.5]); ctx.fill(); }
      ctx.fillStyle = vg(fy - w, fy, [sh(c.hoof, 0.25), c.hoof]); shape([fx - w * 0.62, fy - w * 0.95, fx + w * 0.62, fy - w * 0.95, fx + w * 0.92, fy, fx - w * 0.78, fy]); ctx.fill();
      if (M.armor) { ctx.fillStyle = vg(fy - w * 2.4, fy - w, ['#e8eef4', '#7a8490']); rr(fx - w * 0.75, fy - w * 2.4, w * 1.5, w * 1.4, 1.5); ctx.fill(); }
    } else if (k === 'wolf' || k === 'cat' || (k === 'gryphon' && !front)) {   // a padded paw with toes
      ctx.fillStyle = col2; oval(fx + w * 0.45, fy - w * 0.42, w * 0.95, w * 0.5);
      ctx.strokeStyle = sh(col2, -0.35); ctx.lineWidth = 0.8; for (const d of [0.1, 0.6]) seg(fx + w * (0.4 + d), fy - w * 0.75, fx + w * (0.45 + d), fy - w * 0.05);
    } else if (k === 'raptor' || k === 'drake') {   // three toes forward and a hooked claw
      ctx.strokeStyle = col2; ctx.lineWidth = w * 0.42; seg(fx, fy - 1.5, fx + w * 1.5, fy - 0.6); seg(fx, fy - 1.5, fx + w * 1.0, fy - 0.2); seg(fx, fy - 1.5, fx - w * 0.6, fy - 0.4);
      ctx.fillStyle = k === 'drake' ? dark : '#e8e0c8'; for (const [dx, dy] of [[1.5, -0.6], [1.0, -0.2]]) shape([fx + w * dx, fy + dy - 1, fx + w * dx + 2.6, fy + dy + 0.3, fx + w * dx, fy + dy + 0.8]), ctx.fill();
      if (k === 'raptor') { ctx.strokeStyle = '#e8e0c8'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(fx + 1, fy - 2.5); ctx.quadraticCurveTo(fx + 3.5, fy - 6.5, fx + 1.5, fy - 7.5); ctx.stroke(); }   // the sickle claw
    }
  };

  // ── wings: a gryphon's feathers, a drake's membrane; both behind the rider
  const wing = far => {
    const f = Math.sin(t * (mv ? 8 : 2.5) + seed), dim = far ? -0.3 : 0;
    ctx.save(); ctx.translate(-bx * 0.1 + (far ? 5 : 0), top + 4); ctx.rotate(-f * 0.4 - (far ? 0.2 : 0));
    if (k === 'drake') {
      const W = sh(c.wing, dim), bone = sh(c.wing, -0.5 + dim), tips = [[-30, -50], [-46, -34], [-48, -14], [-34, 4]], wr = [-14, -40];
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wr[0], wr[1]);
      ctx.lineTo(...tips[0]); ctx.quadraticCurveTo(-32, -38, ...tips[1]); ctx.quadraticCurveTo(-38, -22, ...tips[2]); ctx.quadraticCurveTo(-34, -8, ...tips[3]); ctx.quadraticCurveTo(-16, 0, 0, 6); ctx.closePath();
      const g = ctx.createLinearGradient(0, 0, -44, -36); g.addColorStop(0, sh(W, -0.15)); g.addColorStop(0.55, W); g.addColorStop(1, sh(W, 0.22)); ctx.fillStyle = g; ctx.fill(); edge(1, 0.5);
      if (!far && c.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.18 + 0.1 * Math.sin(t * 3 + seed); ctx.strokeStyle = c.glow; ctx.lineWidth = 0.9; for (const [x, y] of tips) { ctx.beginPath(); ctx.moveTo(wr[0], wr[1]); ctx.quadraticCurveTo((wr[0] + x) / 2 + 3, (wr[1] + y) / 2 + 4, x, y); ctx.stroke(); } ctx.restore(); }   // embers glowing in its veins
      ctx.strokeStyle = bone; ctx.lineWidth = 3; seg(0, 0, wr[0], wr[1]); ctx.lineWidth = 1.8; for (const [x, y] of tips) seg(wr[0], wr[1], x, y);
      ctx.fillStyle = sh(c.mane, dim - 0.2); shape([wr[0] - 1, wr[1] - 1, wr[0] + 2, wr[1] - 7, wr[0] + 2.5, wr[1]]); ctx.fill();   // the claw on its wrist
    } else {
      const W = sh(c.wing, dim), C2 = sh(c.belly, dim), lt = sh(c.wing, 0.2 + dim);
      for (let i = 0; i < 7; i++) {   // the long flight feathers, fanned from the hand of the wing
        const u = i / 6, x = -20 + u * 16, y = -40 + u * 30, ang = -2.15 - u * 0.9 - f * 0.08, len = 24 - u * 8;
        leaf(x, y, len, ang, 4, i % 2 ? W : lt); ctx.save(); ctx.globalAlpha *= 0.4; ctx.strokeStyle = sh(W, -0.4); ctx.lineWidth = 0.7; seg(x, y, x + Math.cos(ang) * len * 0.9, y + Math.sin(ang) * len * 0.9); ctx.restore();
      }
      ctx.fillStyle = vg(-44, 4, [sh(C2, 0.1), C2]); ctx.beginPath(); ctx.moveTo(2, 4); ctx.quadraticCurveTo(-4, -30, -22, -44); ctx.quadraticCurveTo(-22, -24, -8, 2); ctx.closePath(); ctx.fill(); edge(0.9, 0.4);   // the arm and its small feathers
      for (let i = 0; i < 5; i++) { const u = i / 4; leaf(-3 - u * 13, -6 - u * 28, 9, -2.4, 2.4, sh(C2, -0.12)); }
    }
    ctx.restore();
  };

  // ───────── behind the rider ─────────
  if (layer === 'back') {
    if (biped) leg(-bx * 0.1 + 3, Math.PI, false, lw, -1); else { leg(bx * 0.55 + 3, Math.PI, false, lw, 1); leg(-bx * 0.55 + 3, 0, false, lw, -1); }
    ctx.save(); ctx.translate(-bx * 0.9, by - bh * 0.3); ctx.rotate(tw);   // the tail
    if (k === 'horse') {
      for (let i = 0; i < 6; i++) {   // long strands, swishing
        const s = (i - 2.5) * 1.6, sway = Math.sin(t * 2.4 + seed + i * 0.6) * 2 + (run ? Math.sin(ph + i) * 3 : 0);
        ctx.strokeStyle = i % 2 ? c.mane : sh(c.mane, 0.18); ctx.lineWidth = 3.2 - Math.abs(i - 2.5) * 0.35;
        ctx.beginPath(); ctx.moveTo(0, -2); ctx.bezierCurveTo(-8 + s, 0, -14 + s + sway * 0.5, 10, -12 + s * 1.4 + sway, 26 - Math.abs(s));
        ctx.stroke();
      }
      ctx.fillStyle = c.mane; circle(-1, -1, 3.2);
    } else if (k === 'wolf') {   // a bushy tail with a pale tip
      ctx.rotate(-0.45); ctx.fillStyle = vg(-7, 7, [sh(c.body, 0.1), c.dark]); ctx.beginPath(); ctx.moveTo(2, -3); ctx.quadraticCurveTo(-10, -8, -24, -2); ctx.quadraticCurveTo(-28, 1, -24, 4); ctx.quadraticCurveTo(-10, 7, 2, 3); ctx.closePath(); ctx.fill(); edge(0.9, 0.4);
      for (let i = 0; i < 3; i++) leaf(-7 - i * 6, 4.5, 3.5, 2.2, 1.4, c.dark);
      ctx.fillStyle = c.belly; ctx.beginPath(); ctx.moveTo(-18, -4); ctx.quadraticCurveTo(-29, 0, -18, 4); ctx.quadraticCurveTo(-21, 0, -18, -4); ctx.fill();
    } else if (k === 'ram') { ctx.fillStyle = c.belly; circle(-2, 0, 5); ctx.fillStyle = c.mane; circle(-3.5, 1.5, 3); }
    else if (k === 'raptor') {   // long and stiff, banded, with quills at the end
      const p = along(4, 0, -16, -5, -34, -7 + Math.sin(t * 2 + seed) * 2, 5);
      limb(p, lerpW(6, 13, 3), vg(-14, 6, [lite, c.body, c.dark]));
      ctx.fillStyle = c.dark; for (let i = 1; i < 5; i++) { const [x, y] = [p[i * 2], p[i * 2 + 1]], w = 12 - i * 1.9; ctx.save(); ctx.globalAlpha *= 0.7; ctx.fillRect(x - 1.4, y - w / 2, 2.8, w * 0.6); ctx.restore(); }
      for (let i = 0; i < 3; i++) leaf(p[10], p[11], 9 - i, Math.PI + (i - 1) * 0.35, 1.8, i === 1 ? c.mane : sh(c.mane, -0.25));
    } else if (k === 'cat' || k === 'gryphon') {   // a long curling tail; a cat's banded, a gryphon's with a tuft
      const p = along(0, 0, -20, 4, -24, -16 + Math.sin(t * 1.7 + seed) * 2, 6);
      limb(p, lerpW(7, 5, 3), k === 'cat' ? c.body : c.dark);
      if (k === 'cat') { ctx.strokeStyle = c.mane; ctx.lineWidth = 1.8; for (let i = 2; i < 7; i++) { const x = p[i * 2], y = p[i * 2 + 1], a = Math.atan2(y - p[i * 2 - 1], x - p[i * 2 - 2]) + Math.PI / 2, w = 2.6 - i * 0.15; seg(x - Math.cos(a) * w, y - Math.sin(a) * w, x + Math.cos(a) * w, y + Math.sin(a) * w); } }   // bands round it
      else for (let i = 0; i < 4; i++) leaf(p[12], p[13], 7, -1.9 + i * 0.4, 2, i % 2 ? c.dark : sh(c.dark, -0.25));
    } else if (k === 'drake') {   // heavy, spiked, and a spade at the end
      const p = along(4, 0, -20, 4, -36, -8 + Math.sin(t * 1.6 + seed) * 3, 6);
      ctx.fillStyle = c.mane; for (let i = 1; i < 6; i++) { const x = p[i * 2], y = p[i * 2 + 1], w = 14 - i * 1.8; shape([x - 2.5, y - w * 0.4, x, y - w * 0.4 - 4.5, x + 2, y - w * 0.4]); ctx.fill(); }
      limb(p, lerpW(7, 14, 3), vg(-12, 8, [lite, c.body, c.dark]));
      ctx.fillStyle = c.belly; ctx.save(); ctx.globalAlpha *= 0.85; limb(p.map((v, i) => v + (i % 2 ? 3 : 0)), lerpW(7, 6, 1.2), c.belly); ctx.restore();
      ctx.fillStyle = sh(c.mane, -0.1); const ex = p[12], ey = p[13]; shape([ex + 1, ey, ex - 8, ey - 7, ex - 13, ey + 1, ex - 7, ey + 6]); ctx.fill(); edge(0.8, 0.5);
    }
    ctx.restore();
    if (M.wing) { wing(true); wing(false); }
    return;
  }

  // ───────── in front of the rider ─────────
  const slim = k === 'wolf' || k === 'cat' ? 0.62 : 0.85;
  const bodyPath = () => {
    ctx.beginPath(); ctx.moveTo(-bx, by + bh * 0.1);
    ctx.bezierCurveTo(-bx * 1.03, by - bh * 0.7, -bx * 0.76, top - bh * 0.06, -bx * 0.45, top + bh * 0.02);   // the rump
    ctx.quadraticCurveTo(0, top + bh * 0.24, bx * 0.5, top - bh * 0.02);   // the back, dipping a little under the saddle
    ctx.bezierCurveTo(bx * 0.86, top + bh * 0.04, bx * 1.07, by - bh * 0.42, bx * 1.02, by + bh * 0.15);   // the shoulder and the chest
    ctx.bezierCurveTo(bx * 0.98, by + bh * 0.86, bx * 0.62, by + bh * 1.02, bx * 0.2, by + bh * 0.96);   // the girth
    ctx.quadraticCurveTo(-bx * 0.3, by + bh * slim, -bx * 0.62, by + bh * (slim + 0.1));   // the belly tucks up to the flank
    ctx.bezierCurveTo(-bx * 0.95, by + bh * 0.95, -bx * 1.01, by + bh * 0.6, -bx, by + bh * 0.1); ctx.closePath();
  };
  ctx.save(); if (biped) { ctx.translate(0, by); ctx.rotate(-0.12); ctx.translate(0, -by); }
  if (k === 'drake' || k === 'raptor') { ctx.fillStyle = c.mane; for (let i = 0; i < 5; i++) { const x = -bx * 0.85 + i * bx * 0.3; if (Math.abs(x) > 12) { shape([x - 3, top + 3, x, top - (k === 'drake' ? 7 : 4), x + 3, top + 3]); ctx.fill(); } } }   // spikes or quills along the spine
  bodyPath(); ctx.fillStyle = vg(top, by + bh, [lite, c.body, c.dark]); ctx.fill();
  ctx.save(); bodyPath(); ctx.clip();
  ctx.fillStyle = vg(by, by + bh, [c.belly, sh(c.belly, -0.12)]); oval(bx * 0.05, by + bh * 0.82, bx * 0.82, bh * 0.45);   // the belly
  if (k === 'wolf') { ctx.fillStyle = sh(c.dark, -0.1); ctx.save(); ctx.globalAlpha *= 0.6; oval(-bx * 0.1, top + bh * 0.15, bx * 0.85, bh * 0.5); ctx.restore(); }   // a darker saddle of fur
  if (k === 'horse' && !M.armor) { ctx.fillStyle = sh(c.body, 0.12); ctx.save(); ctx.globalAlpha *= 0.5; for (let i = 0; i < 9; i++) circle(-bx * 0.8 + frac(i * 0.37 + 0.1) * bx * 0.6, by - bh * 0.3 + frac(i * 0.61) * bh * 0.9, 1.8); ctx.restore(); }   // dapples on its rump
  if (k === 'raptor') { ctx.fillStyle = c.dark; ctx.save(); ctx.globalAlpha *= 0.65; for (let i = 0; i < 5; i++) { const x = -bx * 0.8 + i * bx * 0.38; shape([x, top - 2, x + 4.5, top - 2, x + 2, by + bh * 0.2, x - 1.5, by + bh * 0.2]); ctx.fill(); } ctx.restore(); }   // tiger bands
  if (k === 'cat') { ctx.strokeStyle = c.mane; ctx.lineWidth = 2.4; for (const x of [-bx * 0.75, -bx * 0.5, -bx * 0.25, bx * 0.35, bx * 0.6]) { ctx.beginPath(); ctx.moveTo(x, top); ctx.quadraticCurveTo(x - 5, by - 2, x + 1, by + bh * 0.3); ctx.stroke(); } }
  if (k === 'gryphon') {   // the front half is feathered: white plumage over the chest, scalloped
    ctx.fillStyle = vg(top, by + bh, ['#ffffff', c.mane, sh(c.mane, -0.18)]); ctx.beginPath(); ctx.moveTo(bx * 0.05, top - 4); ctx.quadraticCurveTo(-bx * 0.05, by + 2, bx * 0.2, by + bh + 4); ctx.lineTo(bx * 1.2, by + bh + 4); ctx.lineTo(bx * 1.2, top - 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = sh(c.mane, -0.22); ctx.lineWidth = 0.9; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = bx * (0.25 + i * 0.22) + (r % 2) * 3, y = by - bh * 0.5 + r * bh * 0.55; ctx.beginPath(); ctx.arc(x, y, 3, 0.2, Math.PI - 0.2); ctx.stroke(); }
  }
  if (k === 'drake') {   // scales, and plates under its belly
    ctx.strokeStyle = sh(c.body, -0.3); ctx.lineWidth = 0.9; ctx.save(); ctx.globalAlpha *= 0.55;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = -bx * 0.9 + i * bx * 0.23 + (r % 2) * bx * 0.11, y = top + 3 + r * bh * 0.42; ctx.beginPath(); ctx.arc(x, y, 3.2, 0.25, Math.PI - 0.25); ctx.stroke(); }
    ctx.restore(); ctx.strokeStyle = sh(c.belly, -0.3); ctx.lineWidth = 1; for (let i = 0; i < 7; i++) { const x = -bx * 0.55 + i * bx * 0.22; seg(x, by + bh * 0.45, x - 1.5, by + bh * 1.1); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.22 + 0.12 * Math.sin(t * 3 + seed); const fg = ctx.createRadialGradient(bx * 0.75, by + bh * 0.3, 1, bx * 0.75, by + bh * 0.3, bh * 1.3); fg.addColorStop(0, c.glow); fg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = fg; ctx.fillRect(-bx, top, bx * 2.2, bh * 2.2); ctx.restore();   // the fire in its chest
  }
  ctx.fillStyle = vg(by + bh * 0.3, by + bh, ['rgba(0,0,0,0)', 'rgba(0,0,0,.3)']); ctx.fillRect(-bx * 1.1, by, bx * 2.3, bh * 1.2);   // shadow underneath
  ctx.save(); ctx.globalAlpha *= 0.16; ctx.fillStyle = '#ffffff'; oval(-bx * 0.15, top + bh * 0.3, bx * 0.75, bh * 0.28); ctx.restore();   // sheen along the back
  ctx.restore();
  bodyPath(); edge(1.3, 0.6);
  if (k === 'ram') {   // a fleece that puffs past the outline
    for (let i = 0; i < 9; i++) {
      const u = i / 8, x = -bx * 0.95 + u * bx * 1.75, y = top + 3 + Math.sin(u * Math.PI) * -1.5 + (i % 2) * 2.5, r = 6.2 - Math.abs(u - 0.5) * 2;
      ctx.fillStyle = vg(y - r, y + r, [sh(c.belly, 0.06), c.belly, c.mane]); circle(x, y, r);
      ctx.strokeStyle = sh(c.mane, -0.18); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y + 0.5, r * 0.45, 0.6, 3.4); ctx.stroke();
    }
    for (let i = 0; i < 6; i++) { const x = -bx * 0.85 + i * bx * 0.35, y = by + bh * 0.25 + (i % 2) * 3; ctx.fillStyle = vg(y - 5, y + 5, [c.belly, c.mane]); circle(x, y, 5); }
  }
  ctx.restore();
  if (biped) leg(-bx * 0.1, 0, true, lw, -1); else { leg(bx * 0.55, 0, true, lw, 1); leg(-bx * 0.55, Math.PI, true, lw, -1); }

  if (M.armor) {   // barding: a caparison in the rider's colour with a gold hem, plate over the rump
    ctx.fillStyle = vg(top, by + bh * 1.25, [sh(trim, 0.15), trim, sh(trim, -0.4)]);
    ctx.beginPath(); ctx.moveTo(-bx * 0.98, by - bh * 0.45);
    for (let i = 0; i <= 6; i++) { const x = -bx * 0.98 + i * bx * 1.96 / 6, y = by + bh * 1.05 + (run ? Math.sin(ph + i) * 1.2 : 0); ctx.lineTo(x, y - 3); ctx.quadraticCurveTo(x + bx * 0.16, y + 3, x + bx * 0.33, y - 3); }
    ctx.lineTo(bx * 1.0, by - bh * 0.3); ctx.quadraticCurveTo(0, by - bh * 0.05, -bx * 0.98, by - bh * 0.45); ctx.fill(); edge(1, 0.5);
    ctx.strokeStyle = gold; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-bx * 0.98, by + bh * 0.8); ctx.quadraticCurveTo(0, by + bh * 0.95, bx, by + bh * 0.82); ctx.stroke();
    ctx.fillStyle = gold; circle(-bx * 0.45, by + bh * 0.25, 4.2); ctx.fillStyle = sh(trim, -0.3); circle(-bx * 0.45, by + bh * 0.25, 2.6); ctx.fillStyle = gold; spark(-bx * 0.45, by + bh * 0.25, 2, gold);   // a crest on the flank
    ctx.fillStyle = vg(top - 2, by, ['#eef3f8', '#aab4c0', '#6a7480']); ctx.beginPath(); ctx.moveTo(-bx * 1.0, by - bh * 0.4); ctx.quadraticCurveTo(-bx * 0.95, top - 2, -bx * 0.5, top); ctx.lineTo(-bx * 0.35, by - bh * 0.3); ctx.quadraticCurveTo(-bx * 0.7, by - bh * 0.2, -bx * 1.0, by - bh * 0.4); ctx.fill(); edge(1, 0.5);
  }

  // ── the saddle: a blanket in the rider's colour, the leather seat, a girth and a stirrup
  const sy = top + bh * 0.2;
  ctx.fillStyle = vg(sy - 3, sy + bh + 4, [sh(trim, 0.2), trim, sh(trim, -0.35)]);
  ctx.beginPath(); ctx.moveTo(-14, sy - 2); ctx.lineTo(13, sy - 2); ctx.lineTo(14, sy + bh * 0.85); ctx.lineTo(0, sy + bh + 3.5); ctx.lineTo(-14, sy + bh * 0.85); ctx.closePath(); ctx.fill(); edge(1, 0.5);
  ctx.strokeStyle = gold; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-12, sy + bh * 0.7); ctx.lineTo(0, sy + bh + 1); ctx.lineTo(12, sy + bh * 0.7); ctx.stroke();
  ctx.fillStyle = '#3a2616'; ctx.fillRect(3, sy + bh * 0.6, 3.2, by + bh * 0.92 - sy - bh * 0.6);   // the girth
  ctx.fillStyle = vg(sy - 9, sy + 3, ['#a06a3e', '#6a4226', '#3a2414']);
  ctx.beginPath(); ctx.moveTo(-13, sy + 2); ctx.quadraticCurveTo(-14.5, sy - 8, -9.5, sy - 8.5); ctx.quadraticCurveTo(-5, sy - 2.5, 3, sy - 2.5); ctx.quadraticCurveTo(7.5, sy - 3, 8.5, sy - 9.5); ctx.quadraticCurveTo(13, sy - 9, 13, sy + 2); ctx.closePath(); ctx.fill(); edge(1, 0.6);
  ctx.fillStyle = gold; circle(-10, sy - 6.5, 1.3); circle(10, sy - 7.5, 1.3); circle(-9, sy + 0.5, 0.9); circle(9, sy + 0.5, 0.9);
  ctx.strokeStyle = '#3a2616'; ctx.lineWidth = 1.5; seg(0, sy + 1, 0.5, sy + 8 + bh * 0.4); ctx.strokeStyle = '#cfc8b8'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0.5, sy + 10 + bh * 0.4, 2.4, 0, TAU); ctx.stroke();

  // ───────── necks and heads ─────────
  if (k === 'horse') {
    const hx = bx + 8, hy = top - 14 + bob, nod = run ? Math.sin(ph * 2) * 0.06 : Math.sin(t * 1.3 + seed) * 0.03;
    ctx.beginPath(); ctx.moveTo(bx * 0.28, top + 5); ctx.quadraticCurveTo(bx * 0.62, top - 6, hx - 7, hy - 6); ctx.lineTo(hx + 1, hy + 5); ctx.quadraticCurveTo(bx * 0.96, top + 7, bx * 1.01, by + 4); ctx.lineTo(bx * 0.55, by); ctx.closePath();
    ctx.fillStyle = vg(hy - 6, by + 4, [lite, c.body, c.dark]); ctx.fill(); edge();
    if (M.armor) {   // the crinet: plates down its neck
      for (let i = 0; i < 4; i++) { const [x, y] = qb(bx * 0.34, top + 3, bx * 0.62, top - 5, hx - 7, hy - 4, 0.12 + i * 0.24); ctx.save(); ctx.translate(x, y); ctx.rotate(-0.9); ctx.fillStyle = vg(-4, 4, ['#eef3f8', '#9aa4b0', '#5a6470']); rr(-5, -3.5, 10, 7, 2); ctx.fill(); edge(0.8, 0.6); ctx.fillStyle = gold; circle(0, 0, 1); ctx.restore(); }
    } else for (let i = 7; i >= 0; i--) {   // the mane, in locks down its crest
      const u = i / 7, [x, y] = qb(bx * 0.26, top + 4, bx * 0.62, top - 6, hx - 7, hy - 6, u), sw = Math.sin(t * 2 + seed + i) * 0.12 + (run ? -0.25 : 0);
      leaf(x, y - 1, 9 + (i % 2) * 2, 2.35 + sw, 2.6, i % 2 ? c.mane : sh(c.mane, 0.2));
    }
    ctx.save(); ctx.translate(hx + 3, hy + 1); ctx.rotate(0.55 + nod);
    ctx.beginPath(); ctx.moveTo(-9, -6); ctx.quadraticCurveTo(2, -9, 12, -5.5); ctx.quadraticCurveTo(17, -3.5, 17, 1.5); ctx.quadraticCurveTo(16.5, 6.5, 10, 6.5); ctx.quadraticCurveTo(2, 6.5, -4, 8); ctx.quadraticCurveTo(-11, 7, -11, 0); ctx.quadraticCurveTo(-11, -4, -9, -6); ctx.closePath();
    ctx.fillStyle = vg(-8, 8, [lite, c.body, c.dark]); ctx.fill(); edge();
    ctx.save(); ctx.globalAlpha *= 0.55; ctx.fillStyle = c.dark; oval(12, 1.5, 5.5, 4.6); ctx.fillStyle = 'rgba(0,0,0,.25)'; oval(-5, 3, 5.5, 4.5); ctx.restore();
    if (!M.armor) { ctx.fillStyle = '#f2e6d0'; ctx.beginPath(); ctx.moveTo(-2, -7.5); ctx.quadraticCurveTo(6, -8, 13, -4.5); ctx.lineTo(12, -3); ctx.quadraticCurveTo(5, -5.5, -1, -5.5); ctx.closePath(); ctx.fill(); }   // a blaze
    ctx.fillStyle = dark; oval(15, 0, 1.4, 1); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; seg(11, 5.2, 16, 4.4);
    if (M.armor) {   // the chanfron over its face, and a spike
      ctx.fillStyle = vg(-8, 2, ['#f2f6fa', '#aab4c0', '#6a7480']); ctx.beginPath(); ctx.moveTo(-7, -7.5); ctx.quadraticCurveTo(3, -9.5, 12, -6); ctx.lineTo(13, -1); ctx.quadraticCurveTo(3, -1, -6, 1); ctx.closePath(); ctx.fill(); edge(0.9, 0.7);
      ctx.strokeStyle = gold; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, 0.5); ctx.quadraticCurveTo(3, -1.5, 13, -1.2); ctx.stroke();
      ctx.fillStyle = '#d8dee6'; shape([-1, -8.5, 1, -14, 3, -8.5]); ctx.fill();
      ctx.fillStyle = dark; oval(-2, -3, 2.6, 2); eye(-2, -3, 1.4, '#ffe08a');
    } else eye(-2, -2.8, 1.7);
    ctx.strokeStyle = sh(trim, -0.25); ctx.lineWidth = 1.4; seg(8, -5.8, 8, 6.4); seg(-7, -6.5, 8, 2); ctx.strokeStyle = gold; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(12, 5.2, 1.6, 0, TAU); ctx.stroke();   // the bridle
    ctx.restore();
    const r = 0.55 + nod, bitX = hx + 3 + Math.cos(r) * 12 - Math.sin(r) * 5.2, bitY = hy + 1 + Math.sin(r) * 12 + Math.cos(r) * 5.2;
    ctx.strokeStyle = sh(trim, -0.35); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bitX, bitY); ctx.quadraticCurveTo((bitX + 9) / 2, Math.max(bitY, sy) + 5, 9, sy - 6); ctx.stroke();   // the reins, up to the saddle
    const ear = (x, y, col, inner) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 2.6, y + 2); ctx.quadraticCurveTo(x - 2.8, y - 6, x + 0.5, y - 9.5); ctx.quadraticCurveTo(x + 2.8, y - 4, x + 2.6, y + 2); ctx.closePath(); ctx.fill(); if (inner) { ctx.fillStyle = sh(c.dark, -0.3); oval(x + 0.2, y - 2.5, 1, 3.5); } };
    ear(hx - 1, hy - 6, c.dark, false); ear(hx - 4, hy - 6.5, c.body, true);
    if (M.armor) for (let i = 0; i < 3; i++) leaf(hx - 4, hy - 9, 11 - i * 1.5, -2.2 - i * 0.3 + Math.sin(t * 3 + seed + i) * 0.08, 2.4, i === 1 ? sh(trim, 0.25) : trim);   // a plume
    else { ctx.fillStyle = c.mane; ctx.beginPath(); ctx.moveTo(hx - 6, hy - 8); ctx.quadraticCurveTo(hx + 2, hy - 7, hx + 1, hy - 1); ctx.quadraticCurveTo(hx - 2, hy - 4, hx - 6, hy - 4); ctx.fill(); }   // the forelock
  } else if (k === 'wolf') {
    const hx = bx + 6, hy = top - 4 + bob;
    ctx.beginPath(); ctx.moveTo(bx * 0.28, top + 3); ctx.quadraticCurveTo(bx * 0.7, top - 6, hx - 4, hy - 6); ctx.lineTo(hx + 3, hy + 7); ctx.quadraticCurveTo(bx * 0.97, by + 2, bx * 0.85, by + 5); ctx.lineTo(bx * 0.5, by); ctx.closePath();
    ctx.fillStyle = vg(hy - 6, by + 4, [sh(c.mane, 0.2), c.mane, sh(c.mane, -0.25)]); ctx.fill(); edge();
    for (let i = 0; i < 5; i++) { const u = i / 4, [x, y] = qb(hx + 3, hy + 7, bx * 0.97, by + 2, bx * 0.85, by + 5, u); leaf(x, y, 6, 1.9 - u * 0.4, 1.8, sh(c.mane, -0.08)); }   // the ruff under its throat
    ctx.beginPath(); ctx.moveTo(hx - 8, hy - 2); ctx.quadraticCurveTo(hx - 6, hy - 10, hx + 2, hy - 9); ctx.quadraticCurveTo(hx + 8, hy - 7.5, hx + 10, hy - 3.5); ctx.lineTo(hx + 19, hy - 1.5); ctx.quadraticCurveTo(hx + 21.5, hy + 1, hx + 18, hy + 3); ctx.lineTo(hx + 9, hy + 5); ctx.quadraticCurveTo(hx + 2, hy + 10, hx - 5, hy + 6); ctx.quadraticCurveTo(hx - 9, hy + 3, hx - 8, hy - 2); ctx.closePath();
    ctx.fillStyle = vg(hy - 10, hy + 8, [lite, c.body, c.dark]); ctx.fill(); edge();
    ctx.fillStyle = c.belly; ctx.beginPath(); ctx.moveTo(hx + 5, hy + 1.5); ctx.lineTo(hx + 18, hy + 2.5); ctx.lineTo(hx + 9, hy + 5); ctx.quadraticCurveTo(hx + 3, hy + 8.5, hx - 2, hy + 6); ctx.closePath(); ctx.fill();
    leaf(hx - 5, hy + 1, 7, 2.6, 2, c.body); leaf(hx - 5, hy + 4, 6, 2.2, 1.8, c.belly);   // cheek tufts
    ctx.fillStyle = dark; oval(hx + 19, hy, 2.4, 1.9); ctx.fillStyle = 'rgba(255,255,255,.5)'; circle(hx + 19.6, hy - 0.8, 0.6);
    ctx.strokeStyle = ink; ctx.lineWidth = 1; seg(hx + 17.5, hy + 3, hx + 9.5, hy + 4.6); ctx.fillStyle = '#f4f0e6'; shape([hx + 13, hy + 3.4, hx + 14.5, hy + 3.2, hx + 13.8, hy + 6]); ctx.fill();
    const ear = (x, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 3.5, hy - 5); ctx.quadraticCurveTo(x - 2.5, hy - 14, x + 0.5, hy - 17); ctx.quadraticCurveTo(x + 3.5, hy - 11, x + 3.5, hy - 5); ctx.closePath(); ctx.fill(); };
    ear(hx + 2.5, c.dark); ear(hx - 2.5, c.body); ctx.fillStyle = '#3a2a2a'; oval(hx - 2, hy - 9.5, 1.2, 3.5);
    ctx.strokeStyle = sh(c.dark, -0.35); ctx.lineWidth = 1.3; seg(hx + 1, hy - 5.5, hx + 7, hy - 4.6);
    eye(hx + 4, hy - 3, 1.8, '#ffd24a');
  } else if (k === 'ram') {
    const hx = bx + 5, hy = top - 2 + bob;
    const wool = (x, y, r) => { ctx.fillStyle = vg(y - r, y + r, [sh(c.belly, 0.06), c.belly, c.mane]); circle(x, y, r); ctx.strokeStyle = sh(c.mane, -0.18); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y + 0.5, r * 0.45, 0.6, 3.4); ctx.stroke(); };
    for (const [x, y, r] of [[bx * 0.55, top + 4, 8], [bx * 0.78, top + 1, 8], [bx * 0.92, by - 1, 7.5], [hx - 3, hy + 3, 6.5]]) wool(x, y, r);
    ctx.save(); ctx.translate(hx + 6, hy + 3); ctx.rotate(0.55);
    ctx.beginPath(); ctx.moveTo(-6, -6); ctx.quadraticCurveTo(4, -8, 11, -4); ctx.quadraticCurveTo(15, -1, 13, 3); ctx.quadraticCurveTo(10, 7, 2, 6); ctx.quadraticCurveTo(-6, 6, -7, 0); ctx.closePath();
    ctx.fillStyle = vg(-8, 7, [sh(c.dark, 0.3), c.dark, sh(c.dark, -0.3)]); ctx.fill(); edge();
    ctx.fillStyle = dark; oval(12, 0, 1.6, 1.1); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; seg(9, 4.5, 13, 3); ctx.fillStyle = c.belly; shape([3, 5.5, 8, 5.5, 5, 10]); ctx.fill();   // nostril, mouth, a beard
    ctx.restore();
    ctx.fillStyle = sh(c.dark, -0.1); ctx.beginPath(); ctx.ellipse(hx - 6, hy + 1, 5, 2, 0.5, 0, TAU); ctx.fill();   // a floppy ear
    ctx.fillStyle = '#e0b040'; circle(hx + 4, hy - 0.5, 1.9); ctx.fillStyle = dark; ctx.fillRect(hx + 2.6, hy - 0.9, 2.8, 0.9); ctx.fillStyle = 'rgba(255,255,255,.85)'; circle(hx + 4.6, hy - 1.3, 0.55);   // a goat's eye
    wool(hx, hy - 7, 4.5);
    const pts = [], ws = []; for (let i = 0; i <= 12; i++) { const s = i / 12, a = -1.4 - s * 4.3, r = 8.5 - s * 6; pts.push(hx - 4 + Math.cos(a) * r, hy + 1 + Math.sin(a) * r); ws.push(6 - s * 4.2); }
    limb(pts, ws, vg(hy - 9, hy + 6, [sh(c.horn, 0.35), c.horn, sh(c.horn, -0.35)]));
    ctx.strokeStyle = sh(c.horn, -0.45); ctx.lineWidth = 0.8; for (let i = 1; i < 12; i++) { const x = pts[i * 2], y = pts[i * 2 + 1], a = -1.4 - i / 12 * 4.3, w = ws[i] / 2; seg(x - Math.cos(a) * w, y - Math.sin(a) * w, x + Math.cos(a) * w, y + Math.sin(a) * w); }   // ridges on the horn
  } else if (k === 'raptor') {
    const hx = bx + 12, hy = top - 16 + bob * 1.4;
    const p = along(bx * 0.55, by - 2, bx + 4, top - 2, hx - 2, hy + 2, 5);
    limb(p, lerpW(6, 13, 7.5), vg(hy, by, [lite, c.body, c.dark]));
    ctx.save(); ctx.globalAlpha *= 0.85; limb(p.map((v, i) => v + (i % 2 ? 3 : 2)), lerpW(6, 6, 3), c.belly); ctx.restore();
    ctx.fillStyle = c.dark; ctx.save(); ctx.globalAlpha *= 0.6; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.arc(p[i * 2] - 1, p[i * 2 + 1] - 1, 2.6, Math.PI, TAU); ctx.fill(); } ctx.restore();
    ctx.strokeStyle = c.dark; ctx.fillStyle = c.dark; limb([bx * 0.72, by + 1, bx * 0.9, by + 7, bx * 1.02, by + 5.5], [3.4, 2.4, 1.8], c.dark);   // a small arm
    ctx.fillStyle = '#e8e0c8'; shape([bx * 1.02, by + 4.5, bx * 1.02 + 3, by + 6, bx * 1.02, by + 7]); ctx.fill();
    for (let i = 0; i < 4; i++) leaf(hx - 4, hy - 4, 11 - i, -2.5 - i * 0.22 + Math.sin(t * 2 + seed + i) * 0.06, 2, i % 2 ? c.mane : sh(c.mane, 0.2));   // its crest of quills
    ctx.save(); ctx.translate(hx + 4, hy); ctx.rotate(0.15);
    ctx.beginPath(); ctx.moveTo(-9, -3); ctx.quadraticCurveTo(-6, -8.5, 2, -7.5); ctx.quadraticCurveTo(12, -6.5, 17, -2.5); ctx.quadraticCurveTo(18.5, -0.5, 16, 1); ctx.lineTo(-6, 2); ctx.closePath(); ctx.fillStyle = vg(-8, 2, [lite, c.body, sh(c.body, -0.1)]); ctx.fill(); edge();
    ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(16, 1); ctx.quadraticCurveTo(14, 4.5, 8, 5); ctx.quadraticCurveTo(-2, 6, -7, 4); ctx.closePath(); ctx.fillStyle = vg(1, 6, [c.belly, sh(c.belly, -0.2)]); ctx.fill(); edge();
    ctx.fillStyle = '#f6f2e4'; for (let x = 1; x < 15; x += 2.6) shape([x, 1.4, x + 1.3, 1.3, x + 0.6, 3.2]), ctx.fill();
    ctx.fillStyle = c.dark; ctx.save(); ctx.globalAlpha *= 0.6; for (const x of [-4, 3]) shape([x, -7.5, x + 3, -7.2, x + 2, -4, x - 0.5, -4.5]), ctx.fill(); ctx.restore();
    ctx.fillStyle = dark; oval(14.5, -2.6, 1, 0.7);
    ctx.strokeStyle = sh(c.dark, -0.3); ctx.lineWidth = 1.3; seg(-0.5, -6, 5, -5.2);
    eye(2, -3.6, 2.1, '#ffd24a', true);
    ctx.restore();
  } else if (k === 'cat') {
    const hx = bx + 6, hy = top - 3 + bob;
    ctx.beginPath(); ctx.moveTo(bx * 0.4, top + 3); ctx.quadraticCurveTo(bx * 0.8, top - 4, hx - 5, hy - 6); ctx.lineTo(hx + 3, hy + 8); ctx.quadraticCurveTo(bx * 0.97, by + 3, bx * 0.87, by + 5); ctx.lineTo(bx * 0.5, by); ctx.closePath();
    ctx.fillStyle = vg(hy - 6, by + 4, [lite, c.body, c.dark]); ctx.fill(); edge();
    ctx.strokeStyle = c.mane; ctx.lineWidth = 2; for (const u of [0.35, 0.65]) { const [x, y] = qb(bx * 0.4, top + 3, bx * 0.8, top - 4, hx - 5, hy - 6, u); ctx.beginPath(); ctx.moveTo(x, y + 1); ctx.quadraticCurveTo(x + 4, y + 5, x + 2, y + 9); ctx.stroke(); }
    ctx.fillStyle = c.belly; ctx.beginPath(); ctx.moveTo(hx - 6, hy + 1); ctx.lineTo(hx - 14, hy + 4); ctx.lineTo(hx - 8, hy + 6); ctx.lineTo(hx - 12, hy + 9.5); ctx.lineTo(hx - 3, hy + 9); ctx.closePath(); ctx.fill();   // the ruff of its cheeks
    const ear = (x, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 4, hy - 6); ctx.quadraticCurveTo(x - 3, hy - 15, x + 1, hy - 15.5); ctx.quadraticCurveTo(x + 4, hy - 11, x + 3.5, hy - 5); ctx.closePath(); ctx.fill(); };
    ear(hx + 3, c.dark); ear(hx - 3.5, c.body); ctx.fillStyle = '#c8a8b8'; oval(hx - 3, hy - 9.5, 1.3, 2.8); ctx.strokeStyle = c.body; ctx.lineWidth = 1; seg(hx - 2.5, hy - 15, hx - 1.5, hy - 19);
    ctx.beginPath(); ctx.moveTo(hx - 9, hy); ctx.quadraticCurveTo(hx - 9, hy - 10.5, hx + 1, hy - 10.5); ctx.quadraticCurveTo(hx + 9, hy - 9.5, hx + 12, hy - 3.5); ctx.quadraticCurveTo(hx + 15, hy - 0.5, hx + 14, hy + 3); ctx.quadraticCurveTo(hx + 11, hy + 8, hx + 4, hy + 8); ctx.quadraticCurveTo(hx - 6, hy + 9, hx - 9, hy); ctx.closePath();
    ctx.fillStyle = vg(hy - 11, hy + 8, [lite, c.body, c.dark]); ctx.fill(); edge();
    ctx.fillStyle = c.belly; oval(hx + 9, hy + 3.5, 5.5, 4);
    ctx.strokeStyle = c.mane; ctx.lineWidth = 1.6; seg(hx - 3, hy - 9, hx - 1, hy - 5.5); seg(hx + 1, hy - 10, hx + 2, hy - 6.5); seg(hx - 7, hy + 1, hx - 2.5, hy + 0.5); seg(hx - 6.5, hy + 4, hx - 2, hy + 3);
    const fang = (x, y, l, a) => { ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = vg(y, y + l, ['#ffffff', '#cfe0ec']); ctx.beginPath(); ctx.moveTo(x - 1.4, y); ctx.quadraticCurveTo(x - 1, y + l * 0.6, x + 1.2, y + l); ctx.quadraticCurveTo(x + 1.8, y + l * 0.5, x + 1.6, y); ctx.closePath(); ctx.fill(); edge(0.6, 0.5); ctx.restore(); };
    fang(hx + 11, hy + 5.5, 9, 0.75); fang(hx + 7.5, hy + 5.5, 12, 1);   // the sabres
    ctx.fillStyle = '#5a6a7a'; shape([hx + 12, hy - 0.5, hx + 15, hy - 0.5, hx + 13.5, hy + 1.8]); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.6; for (const d of [-1.5, 0.5, 2.5]) seg(hx + 12, hy + 3 + d * 0.5, hx + 21, hy + 1 + d * 1.6);
    ctx.strokeStyle = sh(c.dark, -0.4); ctx.lineWidth = 1.3; seg(hx + 1, hy - 5.5, hx + 7, hy - 4.6);
    eye(hx + 4.5, hy - 2.6, 1.9, '#7ad8ff', true);
    for (let i = 0; i < 4; i++) { const p = frac(t * 0.35 + i / 4 + seed * 0.13); ctx.save(); ctx.globalAlpha *= Math.sin(p * Math.PI) * 0.8; spark(-bx + frac(i * 0.37 + seed) * bx * 2.2, by - p * 34 + 6, 1.8, '#e8f8ff'); ctx.restore(); }   // frost drifting off it
  } else if (k === 'gryphon') {
    const hx = bx + 6, hy = top - 10 + Math.sin(t * 2 + seed);
    ctx.beginPath(); ctx.moveTo(bx * 0.3, top + 3); ctx.quadraticCurveTo(bx * 0.7, top - 6, hx - 7, hy - 5); ctx.lineTo(hx + 4, hy + 8); ctx.quadraticCurveTo(bx * 0.97, by, bx * 0.87, by + 4); ctx.lineTo(bx * 0.4, by); ctx.closePath();
    ctx.fillStyle = vg(hy - 6, by + 4, ['#ffffff', c.mane, sh(c.mane, -0.18)]); ctx.fill(); edge();
    for (let i = 0; i < 8; i++) { const u = i / 7, x = bx * 0.45 + u * (hx - bx * 0.45) + (i % 2) * 3, y = by - 2 - u * (by - hy - 4) + (i % 2) * 3; leaf(x, y, 6, 2.3, 1.8, i % 2 ? sh(c.mane, -0.14) : '#ffffff'); }   // neck feathers
    for (let i = 0; i < 3; i++) leaf(hx - 6, hy - 3 + i * 2, 8 - i, 3.4 - i * 0.15, 2, i % 2 ? sh(c.mane, -0.14) : c.mane);   // tufts behind its head
    ctx.beginPath(); ctx.moveTo(hx - 8, hy + 2); ctx.quadraticCurveTo(hx - 9, hy - 9, hx + 1, hy - 9); ctx.quadraticCurveTo(hx + 8, hy - 8.5, hx + 9, hy - 3); ctx.lineTo(hx + 8, hy + 5); ctx.quadraticCurveTo(hx + 1, hy + 9, hx - 8, hy + 2); ctx.closePath();
    ctx.fillStyle = vg(hy - 9, hy + 8, ['#ffffff', c.mane, sh(c.mane, -0.15)]); ctx.fill(); edge();
    ctx.beginPath(); ctx.moveTo(hx + 6, hy - 5); ctx.quadraticCurveTo(hx + 17, hy - 6.5, hx + 19.5, hy + 1); ctx.quadraticCurveTo(hx + 19.5, hy + 5.5, hx + 16.5, hy + 6.5); ctx.quadraticCurveTo(hx + 15.5, hy + 2.5, hx + 12, hy + 2); ctx.lineTo(hx + 7, hy + 2); ctx.closePath();
    ctx.fillStyle = vg(hy - 6, hy + 6, [sh(c.hoof, 0.35), c.hoof, sh(c.hoof, -0.3)]); ctx.fill(); edge();
    ctx.fillStyle = sh(c.hoof, -0.25); shape([hx + 7, hy + 2, hx + 13, hy + 2.5, hx + 9, hy + 5]); ctx.fill();
    ctx.fillStyle = dark; circle(hx + 10.5, hy - 2.5, 0.8);
    ctx.strokeStyle = sh(c.mane, -0.5); ctx.lineWidth = 1.5; seg(hx - 1, hy - 5.8, hx + 6, hy - 4.2);
    eye(hx + 3, hy - 2.4, 1.8, '#ffb020');
  } else if (k === 'drake') {
    const hx = bx + 14, hy = top - 18 + Math.sin(t * 2 + seed) * 1.5;
    const p = along(bx * 0.5, by - 4, bx + 6, top - 4, hx - 4, hy + 2, 5);
    ctx.fillStyle = c.mane; for (let i = 1; i < 6; i++) { const x = p[i * 2], y = p[i * 2 + 1]; shape([x - 4, y - 4, x - 3, y - 10, x + 1, y - 4.5]); ctx.fill(); }   // spines down its neck
    limb(p, lerpW(6, 15, 8.5), vg(hy, by, [lite, c.body, c.dark]));
    limb(p.map((v, i) => v + (i % 2 ? 3 : 2.5)), lerpW(6, 7, 3), c.belly);
    ctx.strokeStyle = sh(c.belly, -0.3); ctx.lineWidth = 0.9; for (let i = 1; i < 6; i++) { const x = p[i * 2] + 2.5, y = p[i * 2 + 1] + 3; seg(x - 2.5, y - 1, x + 2.5, y + 1); }
    const horn = (dx, col) => limb(along(hx - 6 + dx, hy - 5, hx - 14 + dx, hy - 9, hx - 20 + dx, hy - 15, 4), [4.2, 3.4, 2.6, 1.8, 0.8], col);
    horn(4, sh(c.mane, -0.4));
    ctx.save(); ctx.translate(hx + 2, hy); ctx.rotate(0.2);
    ctx.beginPath(); ctx.moveTo(-10, -4); ctx.quadraticCurveTo(-6, -9.5, 2, -8.5); ctx.lineTo(14, -5.5); ctx.quadraticCurveTo(19.5, -4.5, 19.5, -1); ctx.lineTo(17, 1); ctx.lineTo(-6, 3); ctx.closePath(); ctx.fillStyle = vg(-9, 3, [lite, c.body, sh(c.body, -0.15)]); ctx.fill(); edge();
    ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(17, 1); ctx.quadraticCurveTo(15, 5, 8, 5.5); ctx.lineTo(-5, 6.5); ctx.closePath(); ctx.fillStyle = vg(1, 7, [sh(c.body, -0.15), c.belly]); ctx.fill(); edge();
    ctx.fillStyle = '#fff4dc'; for (let x = 3; x < 16; x += 3) shape([x, 1.6, x + 1.4, 1.4, x + 0.7, 3.6]), ctx.fill();
    ctx.fillStyle = sh(c.body, -0.35); shape([-3, -8, 6, -7.5, 4, -5, -2, -5.3]); ctx.fill();   // its brow plate
    ctx.fillStyle = c.mane; shape([-6, 4, -14, 1, -12, 7]); ctx.fill();   // a fin at the jaw
    glowOn(c.glow, 6); ctx.fillStyle = c.glow; circle(17, -3, 0.9); glowOff();
    eye(2, -4.3, 2, '#ffe27a', true);
    ctx.restore();
    horn(0, vg(hy - 16, hy - 4, [sh(c.mane, 0.2), sh(c.mane, -0.15)]));
    for (let i = 0; i < 4; i++) { const q = frac(t * 0.8 + i / 4 + seed); ctx.save(); ctx.globalAlpha *= 1 - q; glowOn(c.glow, 6); ctx.fillStyle = i % 2 ? c.glow : '#ffe27a'; circle(hx + 21 + q * 10, hy + 1 - q * 14, 2.4 * (1 - q) + 0.5); glowOff(); ctx.restore(); }   // embers from its nose
  }
}
// A hero in the saddle, feet of the mount at 0,0 (the hero page; the game does the same in drawActor, with more on top).
function drawMounted(c, d, M, pose = {}) {
  const t = pose.t || 0, seed = pose.seed || 0, up = mountRaise(M, d), trim = CLASSES[d.cls].color;
  c.save(); ctx = c;
  if (M.fly) c.translate(0, -M.fly - Math.sin(t * 2.5 + seed) * 3);
  drawMount(M, 'back', t, !!pose.moving, seed, trim); c.translate(0, -up);
  drawHero(c, d, Object.assign({}, pose, { moving: false }));
  ctx = c; c.translate(0, up); drawMount(M, 'front', t, !!pose.moving, seed, trim);
  c.restore();
}

// ───────────────────────── achievements and titles ─────────────────────────
// Long-term goals of a viewer: all their heroes count together. The game keeps the counts in d.ach (id → number),
// from the day achievements came in: nothing played before counts. Four steps each; some steps give a title, worn
// over the name on stream with !title (the hero page has the buttons). d.title: the key of the title worn.
// state: a count read off the hero data itself (heroes at the top level, mounts owned). The game keeps the highest
// it has been in d.ach, so a step once reached stays.
const ACH = [
  { id: 'boss',   name: 'Boss Hunter',     text: 'bosses beaten',              steps: [100, 500, 1500, 4000], titles: { 3: 'the Bossbane', 4: 'the Unending' } },
  { id: 'raid',   name: 'Raider',          text: 'raid clears',                steps: [1, 10, 25, 60],        titles: { 3: 'Raidwarden', 4: 'the Raidborn' } },
  { id: 'wyrm',   name: 'Wyrmhollow',      text: 'Wyrmhollow clears',          steps: [1, 5, 15, 30],         titles: { 4: 'Wyrmslayer' } },
  { id: 'cath',   name: 'Cathedral',       text: 'Cathedral clears',           steps: [1, 5, 15, 30],         titles: { 4: 'the Choirbreaker' } },
  { id: 'delve',  name: 'Delver',          text: 'dungeon rooms beaten',       steps: [25, 150, 500, 1500],   titles: { 4: 'the Deep Delver' } },
  { id: 'duel',   name: 'Duelist',         text: 'duels won',                  steps: [5, 25, 75, 200],       titles: { 3: 'the Duelist', 4: 'Blademaster' } },
  { id: 'brawl',  name: 'Brawler',         text: 'brawls won',                 steps: [5, 25, 75, 200],       titles: { 4: 'Last One Standing' } },
  { id: 'ambush', name: 'Ambush Breaker',  text: 'ambushes beaten',            steps: [10, 50, 150, 400],     titles: { 4: 'the Unsurprised' } },
  { id: 'trial',  name: 'Tested',          text: 'strength trials fought',     steps: [5, 25, 60, 150],       titles: { 4: 'the Tested' } },
  { id: 'quest',  name: 'Errand Runner',   text: 'daily quests done',          steps: [10, 50, 200, 500],     titles: { 4: 'Friend of the Inn' } },
  { id: 'dmg',    name: 'Heavy Hitter',    text: 'damage done',                steps: [1e6, 1e7, 1e8, 1e9],   titles: { 4: 'Worldbreaker' } },
  { id: 'heal',   name: 'Lifebinder',      text: 'healing done',               steps: [5e5, 5e6, 5e7, 5e8],   titles: { 4: 'the Lifebinder' } },
  { id: 'fall',   name: 'Floor Inspector', text: 'times fallen in a fight',    steps: [50, 250, 1000, 3000],  titles: { 4: 'Floor Inspector' } },
  { id: 'days',   name: 'Old Guard',       text: 'streams joined',             steps: [10, 30, 100, 250],     titles: { 3: 'the Regular', 4: 'Old Guard' } },
  { id: 'myth',   name: "Fortune's Pet",   text: 'Mythic or Unique items won', steps: [1, 5, 15, 40],         titles: { 4: 'the Fortunate' } },
  { id: 'lv60',   name: 'Many Faces',      text: `heroes at level ${MAX_LEVEL}`, steps: [1, 2, 3, 5],         titles: { 4: 'the Many-Faced' },
    state: d => [d].concat(Array.isArray(d.alts) ? d.alts : []).filter(h => h && h.cls && h.level >= MAX_LEVEL).length },
  { id: 'mounts', name: 'Stablemaster',    text: 'mounts owned',               steps: [2, 4, 6, 8],           titles: { 4: 'Stablemaster' },
    state: d => (Array.isArray(d.mounts) ? d.mounts.filter(k => MOUNTS[k]).length : 0) },
];
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
const ACH_BY = {}; for (const X of ACH) ACH_BY[X.id] = X;
const titleKey = t => t.toLowerCase().replace(/^the /, '').replace(/[^a-z]/g, '');   // 'the Deep Delver' → 'deepdelver', as in !title deepdelver
// The frame around a title, 1 to 4: Bronze for a step III title, Silver for step IV, and these, the hardest, higher.
const TITLE_TIER = { deepdelver: 3, blademaster: 3, lastonestanding: 3, unsurprised: 3, lifebinder: 3, unending: 4, raidborn: 4, worldbreaker: 4, oldguard: 4 };
const TITLES = {};   // key → { key, name, A, step, tier }
for (const X of ACH) for (const k of Object.keys(X.titles)) { const key = titleKey(X.titles[k]); TITLES[key] = { key, name: X.titles[k], A: X, step: +k, tier: TITLE_TIER[key] || (+k >= 4 ? 2 : 1) }; }
const TITLE_FRAMES = [null,
  { name: 'Bronze', text: '#f0c79a', edge: '#b9773f', fill: 'rgba(40,22,10,.72)' },
  { name: 'Silver', text: '#f2f5fa', edge: '#cfd6e2', fill: 'rgba(22,26,34,.78)' },
  { name: 'Gold',   text: '#ffe08a', edge: '#ffcc4d', fill: 'rgba(48,32,6,.82)' },
  { name: 'Mythic', text: '#fff1c4', edge: '#ffcc4d', edge2: '#c77dff', fill: 'rgba(36,12,52,.86)' },
];
function drawTitle(c, text, x, y, tier, t = 0) {   // a title in its frame, centred on x, y (the middle of the plate); t: seconds, for the Mythic shine
  const F = TITLE_FRAMES[tier] || TITLE_FRAMES[1];
  c.save(); c.font = 'italic 600 11px "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + (tier >= 3 ? 18 : 14), h = 15, l = x - w / 2, top = y - h / 2, r = tier === 1 ? 3 : 7;
  if (tier >= 3) {   // Gold and Mythic: a point out of each end
    c.shadowColor = tier === 4 ? F.edge2 : F.edge; c.shadowBlur = tier === 4 ? 6 + 3 * Math.sin(t * 3) : 5;
    c.fillStyle = tier === 4 ? F.edge2 : F.edge;
    for (const s of [-1, 1]) { const ex = x + s * w / 2; c.beginPath(); c.moveTo(ex - s * 2, y - 5); c.lineTo(ex + s * 8, y); c.lineTo(ex - s * 2, y + 5); c.closePath(); c.fill(); }
  }
  c.beginPath(); c.roundRect(l, top, w, h, r); c.fillStyle = F.fill; c.fill(); c.shadowBlur = 0;
  if (tier === 4) { const g = c.createLinearGradient(l, 0, l + w, 0), p = 0.1 + 0.8 * ((t * 0.4) % 1); g.addColorStop(0, F.edge2); g.addColorStop(p, '#fff6d0'); g.addColorStop(1, F.edge2); c.strokeStyle = g; }
  else c.strokeStyle = F.edge;
  c.lineWidth = tier === 1 ? 1 : 1.5; c.stroke();
  if (tier >= 3) { c.lineWidth = 0.75; c.globalAlpha = 0.6; c.strokeStyle = F.edge; c.beginPath(); c.roundRect(l + 2.5, top + 2.5, w - 5, h - 5, Math.max(1, r - 2.5)); c.stroke(); c.globalAlpha = 1; }   // a second line inside
  if (tier === 2) { c.fillStyle = F.edge; for (const s of [-1, 1]) { const ex = x + s * w / 2; c.beginPath(); c.moveTo(ex, y - 3.5); c.lineTo(ex + 3, y); c.lineTo(ex, y + 3.5); c.lineTo(ex - 3, y); c.closePath(); c.fill(); } }   // a stud on each end
  if (tier === 4) for (const s of [-1, 1]) {   // two sparks that twinkle
    const a = 0.5 + 0.5 * Math.sin(t * 4 + s * 1.7), sx = x + s * (w / 2 - 3), sy = top - 1, k = 2.5 + a * 1.5;
    c.globalAlpha = a; c.fillStyle = '#fff6d0'; c.beginPath(); c.moveTo(sx, sy - k); c.lineTo(sx + 0.8, sy - 0.8); c.lineTo(sx + k, sy); c.lineTo(sx + 0.8, sy + 0.8); c.lineTo(sx, sy + k); c.lineTo(sx - 0.8, sy + 0.8); c.lineTo(sx - k, sy); c.lineTo(sx - 0.8, sy - 0.8); c.closePath(); c.fill(); c.globalAlpha = 1;
  }
  if (tier === 4) { c.shadowColor = F.edge2; c.shadowBlur = 4; }
  c.fillStyle = F.text; c.fillText(text, x, y + 0.5);
  c.restore();
}
const achValue = (d, X) => { const v = +((d && d.ach) || {})[X.id] || 0; return X.state && d ? Math.max(v, X.state(d)) : v; };
const achStep = (X, v) => X.steps.filter(n => v >= n).length;   // 0 to 4
const achTitles = d => Object.values(TITLES).filter(T => achStep(T.A, achValue(d, T.A)) >= T.step);   // the ones earned
const wornTitle = d => (d && d.title && TITLES[d.title] ? TITLES[d.title].name : '');   // checked when it is put on: earned steps never go back

window.ChatRaidArt = { ACH, ACH_BY, ROMAN, TITLES, TITLE_FRAMES, drawTitle, titleKey, achValue, achStep, achTitles, wornTitle, RAID_SETS, SET_SLOTS, SET_HIT, SET_COLOR, SET_AT, SET_PROC, raidSetFor, setPieceName, setCount, setOf, skillSlots, beats, sellPrice, buyPrice, goldOf, ITEM_SLOTS, slotsFor, SLOT_WEIGHT, HASTE_CAP, HIT_CAP, MISS, RINGS, CLOAKS, SKILLS, SKILL_UNLOCKS, skillStat, skillList, activeSkills, autoSkills, drawSkillIcon,
  RACES, RACE_KEYS, CLASSES, CLASS_KEYS, SLOTS, SLOT_NAMES, ICONS, RARITY, RARITY_KEYS, MAX_LEVEL, xpNeed, typeLabel, gearPower, itemLevel, heroItemLevel, itemKey, allItems, ownedCopy, itemsFor, itemReq, itemLines, fillTip, STATS, rollStats, itemStats, mainStat, statLine, statsOf, heroHeight, shade,
  starterName, BODIES, HAIR_STYLES, HAIR_COLORS, BEARDS, EYES, MARKS, DYES, BUILDS, HEIGHTS, FACES, FEATURE, FEATURE_SIZES, ACCESSORIES, ACCENTS, PET_DATA, PET_KINDS, petsOf, petBuff, makePet, SPECIAL_CLASS, SPECIAL_DATA, SPECIAL_KINDS, SPECIAL_RAR, specialsOf, specialBuff, makeSpecial, drawCompanion: (c, it, t, seed, p) => { ctx = c; return drawCompanion(it, t, seed, p); }, HEAD_SIZES, JAWS, EYE_SHAPES, BROWS, NOSES, RAGS, RAG_STYLES, FEET,
  LOOK_FIELDS, defaultLook, lookOf, relook, encodeLook, decodeLook, drawHero, drawCat, drawItem, itemAura, hasAura, UNIQUES, MOUNTS, MOUNT_IDS, mountRaise, drawMount: (c, ...a) => { ctx = c; return drawMount(...a); }, drawMounted, FX, TINTS, BASE_CRIT, CRIT_CAP, CRIT_MULT, CDMG_CAP, ARMOR_CAP, SPEED_CAP, WEAPON_NAMES, ARMOR_NAMES, TRINKETS };
})();
