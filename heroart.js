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
  // Mythic items only drop from the Mythic boss. They are drawn like legendaries (tier 4).
  mythic:    { name: 'Mythic',    color: '#ff3b5c', power: [46, 54], tier: 4, beam: 5, req: 15, gold: 20 },
  // Unique items are one of a kind and made by hand (UNIQUES below): only a Mythic boss drops them, now and then.
  unique:    { name: 'Unique',    color: '#2ff5c4', power: [56, 62], tier: 4, beam: 5, req: 15, gold: 40 },
};
const RARITY_KEYS = Object.keys(RARITY);
// Unique items: one of a kind, a level above Mythic, with an effect no other item has (proc, read in act() in game.js).
// Only a Mythic boss drops them (UNIQUE_DROP in game.js). Each has a fixed name, look (style, tint), element and the
// extra stats it always carries besides Crit. Three cloaks (slot 'back') and three rings (slot 'ring'), one of each for every
// armour type (armor: the classes that wear it, the same as one main stat), and one weapon for each class (slot 'weapon',
// cls: only that class can use it). No Unique is for a slot of the raid sets (SET_SLOTS: head, shoulders, chest, gloves,
// belt, legs): Season 1's first helmets became the cloaks on 24 December 2026, with the same ids and effects.
const UNIQUES = {
  echo:  { name: 'Warcloak of the Second Blow', slot: 'back', armor: 'plate', icon: '🧥', style: 0, tint: 3, fx: 'thunder', extra: ['cdmg', 'armor'], proc: 'double', chance: 25, word: 'Double Strike!',
    text: v => `${v}% chance that an attack strikes twice.` },
  chain: { name: 'Cloak of the Endless Hunt', slot: 'back', armor: 'leather', icon: '🧥', style: 0, tint: 0, fx: 'blood', extra: ['cdmg', 'speed'], proc: 'chain', chance: 40, word: 'Chain Strike',
    text: v => `Every critical hit has a ${v}% chance to strike again at once, and that strike can do the same (up to 5 in a row).` },
  twin:  { name: 'Shroud of the Twin Moons', slot: 'back', armor: 'cloth', icon: '🧥', style: 1, tint: 4, fx: 'arcane', extra: ['haste', 'speed'], proc: 'twice', chance: 25, word: 'Double Cast!',
    text: v => `${v}% chance that a spell or a heal is cast twice.` },
  // the rings: one for each armour type
  ironheart: { name: 'Ironheart Signet', slot: 'ring', armor: 'plate', icon: '💍', style: 0, tint: 3, fx: 'holy', extra: ['armor', 'hit'], proc: 'bulwark', chance: 15, word: 'Ironheart!',
    text: v => `${v}% chance that an attack also heals you for 8% of your health.` },
  bloodfang: { name: 'Bloodfang Loop', slot: 'ring', armor: 'leather', icon: '💍', style: 1, tint: 0, fx: 'blood', extra: ['cdmg', 'speed'], proc: 'rend', chance: 20, word: 'Rend!',
    text: v => `${v}% chance that an attack makes the boss bleed: 30% of your damage every second for 4 seconds (one bleed at a time).` },
  wakingstar: { name: 'Seal of the Waking Star', slot: 'ring', armor: 'cloth', icon: '💍', style: 2, tint: 1, fx: 'arcane', extra: ['haste', 'speed'], proc: 'spark', chance: 20, word: 'Starspark!',
    text: v => `${v}% chance that a spell or a heal makes your skills recharge 1.5 seconds sooner.` },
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
// The Hungering Moon's own loot (Season 1): seven things nothing else drops. Its kill fight drops two of them, rolled for
// like any boss's loot (moonLoot in game.js). One is a pet any class can use: the Morrowling (PET_DATA.moonling), the only
// Unique pet. The other six (two for each main stat) are Mythic pieces with a fixed name and look, for the classes that wear them (stat), each
// with an effect of the moon (proc, read in act() and hurtHero in game.js, like a Unique's). chance is in %, except for
// the Full Moon: every chance-th attack or heal.
const MOON_COLOR = '#cfe0ff';
const MOON_GEAR = {
  morrowling: { pet: 'moonling' },
  moonplate: { name: 'Moonforged Breastplate', slot: 'chest', type: 'plate', stat: 'str', style: 2, tint: 6, fx: 'frost', extra: ['armor', 'cdmg'], proc: 'tide', chance: 10, word: 'Moon Tide!',
    text: v => `${v}% chance that a hit on you is turned aside by the tide of the moon and heals you for as much instead.` },
  eclipse: { name: 'Maul of the Eclipse', slot: 'weapon', type: 'mace', stat: 'str', style: 1, tint: 7, fx: 'shadow', extra: ['cdmg', 'armor'], proc: 'eclipse', chance: 12, word: 'Eclipse!',
    text: v => `${v}% chance that an attack eclipses the boss: it takes 15% more damage from everyone for 4 seconds.` },
  crescent: { name: 'Crescent Mantle', slot: 'shoulders', type: 'leather', stat: 'agi', style: 1, tint: 4, fx: 'shadow', extra: ['cdmg', 'speed'], proc: 'crescent', chance: 20, word: 'Crescent!',
    text: v => `${v}% chance that an attack also hurls a crescent blade that hits the boss as hard again.` },
  stalker: { name: "Moonstalker's Hide", slot: 'chest', type: 'leather', stat: 'agi', style: 2, tint: 1, fx: 'arcane', extra: ['cdmg', 'haste'], proc: 'stalk', chance: 10, word: 'Moonlit!',
    text: v => `${v}% chance that an attack bathes you in moonlight: every attack is a critical hit for 3 seconds.` },
  phases: { name: "Robe of the Moon's Phases", slot: 'chest', type: 'cloth', stat: 'int', style: 1, tint: 1, fx: 'frost', extra: ['haste', 'speed'], proc: 'phase', chance: 10, word: 'Full Moon!',
    text: v => `The moon turns with every attack and heal: every ${v}th is a Full Moon and does three times as much.` },
  starfall: { name: 'Starfall Staff', slot: 'weapon', type: 'staff', stat: 'int', style: 0, tint: 4, fx: 'arcane', extra: ['haste', 'cdmg'], proc: 'starfall', chance: 12, word: 'Starfall!',
    text: v => `${v}% chance that an attack or a heal brings down three falling stars: each hits the boss for half your damage and heals the most hurt hero for as much.` },
};
// Vasthrak, the Sky Leviathan's own loot (Season 1, from: 'vasthrak'): its kill fight drops three of these seven (LEVI_DEF.wb in
// game.js), rolled for like the moon's. The Skyling is a Unique pet; the six Mythic pieces each have an effect nothing else
// has (proc, read with the moon's in game.js). color: the colour of their words.
const LEVI_COLOR = '#8fe0ff';
Object.assign(MOON_GEAR, {
  skyling: { pet: 'skyling', from: 'vasthrak' },
  skybreaker: { from: 'vasthrak', color: LEVI_COLOR, name: 'Skybreaker', slot: 'weapon', type: 'axe', stat: 'str', style: 1, tint: 5, fx: 'thunder', extra: ['cdmg', 'armor'], proc: 'skyfall', chance: 10, cd: 12, secs: 2, word: 'Skyfall!',
    text: v => `${v}% chance that an attack leaps you into the sky to crash down on the boss: three times your damage, and the boss is staggered for 2 seconds (it takes 50% more damage from everyone). Once every 12 seconds.` },
  scales: { from: 'vasthrak', color: LEVI_COLOR, name: 'Leviathan Scale Pauldrons', slot: 'shoulders', type: 'plate', stat: 'str', style: 2, tint: 5, fx: 'frost', extra: ['armor', 'cdmg'], proc: 'scales', chance: 12, word: 'Scaleburst!',
    text: v => `Every hit you take loosens a scale. At ${v} scales they burst off and shield every hero in the fight for 6% of their health, for 6 seconds.` },
  undertow: { from: 'vasthrak', color: LEVI_COLOR, name: 'Undertow Cloak', slot: 'back', type: 'cloak', stat: 'agi', style: 1, tint: 1, fx: 'frost', extra: ['speed', 'cdmg'], proc: 'undertow', chance: 20, word: 'Undertow!',
    text: v => `${v}% chance that a boss's move (not its swings) is swept away by the undertow and does you no harm at all.` },
  galecutter: { from: 'vasthrak', color: LEVI_COLOR, name: 'Galecutter Grips', slot: 'gloves', type: 'leather', stat: 'agi', style: 1, tint: 5, fx: 'thunder', extra: ['speed', 'cdmg'], proc: 'tailwind', chance: 8, word: 'Tailwind!',
    text: v => `${v}% chance that an attack sends a tailwind through the raid: every hero in the fight attacks 30% faster for 4 seconds.` },
  tidecaller: { from: 'vasthrak', color: LEVI_COLOR, name: 'Tidecaller', slot: 'weapon', type: 'staff', stat: 'int', style: 0, tint: 1, fx: 'frost', extra: ['haste', 'cdmg'], proc: 'riptide', chance: 12, word: 'Riptide!',
    text: v => `${v}% chance that an attack or a heal calls a wave across the field: it hits the boss for 150% of your damage and heals every hero for 40% of it.` },
  stormheart: { from: 'vasthrak', color: LEVI_COLOR, name: 'Stormheart Robe', slot: 'chest', type: 'cloth', stat: 'int', style: 1, tint: 5, fx: 'thunder', extra: ['haste', 'speed'], proc: 'eye', chance: 8, word: 'Eye of the Storm!',
    text: v => `${v}% chance that an attack or a heal makes you the eye of the storm: for 5 seconds your skills recharge three times as fast.` },
});
const moonGear = it => (it && it.moon && MOON_GEAR[it.moon]) || null;
const gearFrom = G => (G && G.from === 'vasthrak' ? { word: 'Storm', who: 'the Sky Leviathan', color: LEVI_COLOR } : { word: 'Moon', who: 'the Hungering Moon', color: MOON_COLOR });
// Item effects (Season 1): now and then a dropped item has an effect of its own on top of its stats (EFFECT_ODDS in
// game.js). It pays for it with a share of its stats, as if it had one more extra stat, and its name tells it (of).
// Each effect fits one kind of slot (on): weapons, armour (with cloaks) or jewels (rings and trinkets). It is
// stronger on a rarer item: v is [uncommon, rare, epic, legendary, mythic] (low: a smaller number is better). Different
// effects all work together; two of the same do not add up, the best one counts. They work in boss fights, dungeons,
// raids and the trial (procs in game.js), like the effects of Unique items, but each is only about half as strong.
const EFFECT_KIND = { weapon: 'weapon', ring: 'jewel', trinket: 'jewel', head: 'armor', shoulders: 'armor', chest: 'armor', legs: 'armor', gloves: 'armor', belt: 'armor', back: 'armor' };
const EFFECTS = {
  // weapons: on every automatic attack (and heal, for the classes that heal)
  iceblast:  { name: 'Ice Blast', on: 'weapon', fx: 'frost', icon: '❄️', of: 'of Winter', v: [4, 5, 6, 7, 9],
    text: v => `${v}% chance on an attack or heal to blast the boss with ice: it takes 120% of your damage and its swings do 25% less for 4 seconds.` },
  searing:   { name: 'Searing Flame', on: 'weapon', fx: 'fire', icon: '🔥', of: 'of Cinders', v: [6, 8, 10, 12, 14],
    text: v => `${v}% chance on an attack or heal to set the boss burning: 25% of your damage each second for 4 seconds.` },
  static:    { name: 'Static Charge', on: 'weapon', fx: 'thunder', icon: '⚡', of: 'of the Storm', v: [16, 14, 12, 10, 8], low: true,
    text: v => `Every attack or heal builds a charge, and every ${v}th lets loose a bolt that hits the boss for 100% of your damage.` },
  envenom:   { name: 'Envenom', on: 'weapon', fx: 'venom', icon: '🐍', of: 'of the Viper', v: [6, 8, 10, 12, 14],
    text: v => `${v}% chance on an attack or heal to poison the boss: 12% of your damage each second for 6 seconds, up to 3 poisons at once.` },
  leech:     { name: 'Leech', on: 'weapon', fx: 'blood', icon: '🩸', of: 'of the Leech', v: [5, 6, 8, 10, 12],
    text: v => `Your attacks heal you for ${v}% of the damage they do.` },
  missiles:  { name: 'Arcane Missiles', on: 'weapon', fx: 'arcane', icon: '✨', of: 'of the Arcanist', v: [3, 4, 5, 6, 8],
    text: v => `${v}% chance on an attack or heal to fire three arcane missiles, each hitting the boss for 50% of your damage.` },
  radiance:  { name: 'Radiance', on: 'weapon', fx: 'holy', icon: '☀️', of: 'of Dawn', v: [6, 8, 10, 12, 14],
    text: v => `${v}% chance on an attack or heal to flash with light: the boss takes 60% of your damage and the most hurt hero is healed for as much.` },
  voidecho:  { name: 'Void Echo', on: 'weapon', fx: 'shadow', icon: '🌑', of: 'of the Void', v: [12, 15, 20, 25, 30],
    text: v => `The critical hits of your attacks echo from the void a moment later for ${v}% of their damage.` },
  // armour and cloaks: when the boss hits you, or on your attacks
  thorns:    { name: 'Thorns', on: 'armor', fx: 'venom', icon: '🌵', of: 'of Thorns', v: [30, 40, 50, 60, 75],
    text: v => `When the boss swings at you and hits, it takes ${v}% of your damage back.` },
  frostward: { name: 'Frost Ward', on: 'armor', fx: 'frost', icon: '🧊', of: 'of the Glacier', v: [6, 8, 10, 12, 15],
    text: v => `${v}% chance when you are hit to gain an ice shield of 10% of your health for 5 seconds.` },
  secondwind: { name: 'Second Wind', on: 'armor', fx: 'holy', icon: '💨', of: 'of the Second Wind', v: [12, 15, 20, 25, 30],
    text: v => `The first time in a fight that you fall under 35% health, you heal ${v}% of your health.` },
  shadowstep: { name: 'Shadowstep', on: 'armor', fx: 'shadow', icon: '👤', of: 'of Shadows', v: [2, 3, 4, 5, 6],
    text: v => `${v}% chance to step aside from a swing of the boss: it misses you.` },
  vengeance: { name: 'Vengeance', on: 'armor', fx: 'fire', icon: '😠', of: 'of Vengeance', v: [10, 12, 15, 18, 22],
    text: v => `${v}% chance when the boss hits you that your next attack does twice as much.` },
  warsong:   { name: 'War Song', on: 'armor', fx: 'thunder', icon: '🥁', of: 'of the Warsong', v: [1, 1.5, 2, 2.5, 3],
    text: v => `${v}% chance on an attack or heal to sound a war song: every hero in the fight does 6% more damage for 5 seconds.` },
  // rings and trinkets
  frenzy:    { name: 'Frenzy', on: 'jewel', fx: 'blood', icon: '💢', of: 'of Frenzy', v: [6, 8, 10, 12, 15],
    text: v => `A critical hit with an attack makes you attack and cast ${v}% faster for 4 seconds.` },
  berserk:   { name: 'Berserker', on: 'jewel', fx: 'fire', icon: '🪓', of: 'of the Berserker', v: [8, 10, 12, 15, 18],
    text: v => `While you are under 50% health, you do ${v}% more damage.` },
  echo:      { name: 'Echoing Spells', on: 'jewel', fx: 'arcane', icon: '🔁', of: 'of Echoes', v: [4, 5, 6, 8, 10],
    text: v => `${v}% chance that a skill you use is ready again at once.` },
  guardian:  { name: 'Guardian Light', on: 'jewel', fx: 'holy', icon: '🛡️', of: 'of the Guardian', v: [10, 12, 15, 18, 22],
    text: v => `${v}% chance that a heal of yours also shields the hero for half as much, for 5 seconds.` },
  momentum:  { name: 'Momentum', on: 'jewel', fx: 'thunder', icon: '🌀', of: 'of Momentum', v: [3, 4, 5, 6, 8],
    text: v => `Every attack you make in a row adds 1% to your damage, up to ${v}%. A hit on you starts it over.` },
};
const EFFECT_RAR = { uncommon: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 };
const effectOf = it => { const E = it && it.eff && EFFECTS[it.eff], i = E && EFFECT_RAR[it.rarity]; return E && i != null ? { id: it.eff, E, v: E.v[i] } : null; };
// Raid sets: three sets of six armour pieces, one for each armour type. Only the last boss of a raid drops them (Dravaxis
// and Vael'Sorrow, setDrops in game.js). Each piece is a Mythic with Crit and Hit (SET_HIT: 3, all a hero needs, for the whole set).
// Worn together they give bonuses: two (stats, in statsOf), four (an effect each time a skill is used, setProc in
// game.js) and six pieces (a third skill slot, skillSlots). style and tint keep every piece of a set alike.
// two: the 2-piece stats in %: hp (more health), armor (and armorCap, how far it raises ARMOR_CAP), crit, speed, haste.
const SET_SLOTS = ['head', 'shoulders', 'chest', 'gloves', 'belt', 'legs'];
const SET_HIT = { head: 0.6, chest: 0.6, legs: 0.6, shoulders: 0.4, gloves: 0.4, belt: 0.4 };
const SET_COLOR = '#ffd76a';
const RAID_SETS = {
  oathsworn: { name: 'Oathsworn Battleplate', word: 'Oathsworn', armor: 'plate', style: 2, tint: 6, fx: 'holy', proc: 'Oath Ward',
    pieces: { head: 'Greathelm', shoulders: 'Pauldrons', chest: 'Breastplate', gloves: 'Gauntlets', belt: 'Girdle', legs: 'Legplates' },
    two: { hp: 10, armor: 1, armorCap: 1 },
    bonus: ['+10% health and +1% Armour, and your Armour can reach 7%.', 'Every skill you use also shields you for 12% of your health for 6 seconds.', 'A third skill slot.'] },
  nightglass: { name: 'Nightglass Harness', word: 'Nightglass', armor: 'leather', style: 0, tint: 4, fx: 'shadow', proc: 'Nightglass Frenzy',
    pieces: { head: 'Hood', shoulders: 'Mantle', chest: 'Jerkin', gloves: 'Grips', belt: 'Sash', legs: 'Leggings' },
    two: { crit: 1, speed: 2 },
    bonus: ['+1% Crit and +2% Attack Speed.', 'After every skill you use, your automatic attacks come 40% faster for 4 seconds.', 'A third skill slot.'] },
  starbound: { name: 'Starbound Vestments', word: 'Starbound', armor: 'cloth', style: 1, tint: 1, fx: 'frost', proc: 'Starbound Echo',
    pieces: { head: 'Cowl', shoulders: 'Mantle', chest: 'Robe', gloves: 'Handwraps', belt: 'Cord', legs: 'Leggings' },
    two: { haste: 2, crit: 1 },
    bonus: ['+2% Haste and +1% Crit.', 'Every skill you use has a 25% chance to be ready again at once.', 'A third skill slot.'] },
};
const SET_AT = [2, 4, 6];   // how many pieces each bonus needs
const SET_PROC = { oathsworn: { shield: 0.12, secs: 6 }, nightglass: { speed: 0.4, secs: 4 }, starbound: { chance: 25 } };   // the 4-piece effects, used in game.js
const raidSetFor = cls => Object.keys(RAID_SETS).find(k => RAID_SETS[k].armor === CLASSES[cls].armor);
const setPieceName = (id, slot) => RAID_SETS[id].word + ' ' + RAID_SETS[id].pieces[slot];
// The hero sets (Season 1): three Legendary sets of four pieces, one for each armour type. Hard and Mythic bosses and the last
// boss of a dungeon run drop them (LSET_DROP in game.js). They are a step on the way to the raid sets: they leave the shoulders
// and the belt free, so four of these and two raid pieces work together. An item's lset is its set (a raid piece has set).
// two: stats in %, as a raid set's. The four-piece bonus is counted in lsetStoke and lsetComet in game.js:
// at: how many attacks, heals (and hits taken, for the plate) or skills it takes.
const LSET_SLOTS = ['head', 'chest', 'gloves', 'legs'];
const LSET_COLOR = '#ffb45a';
const LSET_AT = [2, 4];
const LSETS = {
  emberforged: { name: 'Emberforged Bulwark', word: 'Emberforged', armor: 'plate', style: 1, tint: 0, fx: 'fire', proc: 'Meltdown', icon: '🌋', col: '#ff8a2a', extra: 'armor',
    pieces: { head: 'Visor', chest: 'Forgeplate', gloves: 'Hammerhands', legs: 'Legguards' },
    two: { hp: 6, armor: 0.5 }, at: 12, mult: 1.5, shield: 0.08, secs: 5,
    bonus: ['+6% health and +0.5% Armour.', 'Every attack, every heal and every hit you take stokes the forge. At 12 it melts down: the boss takes 150% of your damage and you gain a shield of 8% of your health for 5 seconds.'] },
  packcaller: { name: 'Regalia of the Pack', word: "Packcaller's", armor: 'leather', style: 2, tint: 2, fx: 'venom', proc: 'Spirit Wolf', icon: '🐺', col: '#8ff0a8', extra: 'speed',
    pieces: { head: 'Pelt Mask', chest: 'Harness', gloves: 'Claws', legs: 'Striders' },
    two: { crit: 0.5, speed: 1 }, at: 10, mult: 0.2, heal: 0.1, secs: 8,
    bonus: ['+0.5% Crit and +1% Attack Speed.', 'Every 10th attack or heal calls a spirit wolf for 8 seconds. Each second it bites the boss for 20% of your damage and heals the most hurt hero for half as much.'] },
  cometcaller: { name: 'Vestments of the Comet', word: "Cometcaller's", armor: 'cloth', style: 1, tint: 4, fx: 'arcane', proc: 'Comets', icon: '☄️', col: '#ff9ae0', extra: 'haste',
    pieces: { head: 'Circlet', chest: 'Robe', gloves: 'Fingerwraps', legs: 'Skirts' },
    two: { haste: 1, crit: 0.5 }, at: 3, mult: 0.5, heal: 0.25,
    bonus: ['+1% Haste and +0.5% Crit.', 'Every skill you use sets a comet circling you. The third brings all three down: each hits the boss for 50% of your damage and heals the most hurt hero for half as much.'] },
};
const lsetFor = cls => Object.keys(LSETS).find(k => LSETS[k].armor === CLASSES[cls].armor);
const lsetPieceName = (id, slot) => LSETS[id].word + ' ' + LSETS[id].pieces[slot];
const lsetCount = (d, id) => LSET_SLOTS.reduce((n, s) => n + (d && d.gear && d.gear[s] && d.gear[s].lset === id ? 1 : 0), 0);
function lsetOf(d) {   // the hero set the hero wears: { id, n }, or null
  let best = null;
  for (const id in LSETS) { const n = lsetCount(d, id); if (n && (!best || n > best.n)) best = { id, n }; }
  return best;
}
// Storied items (Season 1): made by hand, each with a name, a look and a line of its own. NAMED_DROP in game.js says how often
// a drop is one. THE RULE: every class can use exactly three in each rarity, one weapon and two others, so no class has more to
// find than another. An armour piece, cloak, ring or trinket serves the three classes of its main stat (stat); a weapon the
// classes that carry its type, or only those in cls. chatRaid.namedCheck() counts them: run it after adding one.
// extra: the extra stats it always has, eff: its effect (EFFECTS above; from Rare up, it counts as one extra stat), fx: its
// element (Legendary and Mythic). Its numbers are rolled as any item's of its rarity and item level (makeNamed in game.js).
const NAMED = {
  // Uncommon
  lastcall:   { rarity: 'uncommon', name: "The Innkeeper's Last Call", slot: 'weapon', type: 'mace', stat: 'str', style: 0, tint: 3, extra: ['cdmg'], text: 'Everybody out.' },
  sparemitts: { rarity: 'uncommon', name: "Blacksmith's Spare Mitts", slot: 'gloves', stat: 'str', style: 3, tint: 7, extra: ['armor'], text: 'Only slightly on fire.' },
  helping:    { rarity: 'uncommon', name: 'Belt of the Second Helping', slot: 'belt', stat: 'str', style: 2, tint: 3, extra: ['hit'], text: 'It has one more hole than it used to.' },
  squirrel:   { rarity: 'uncommon', name: 'Squirrelbane', slot: 'weapon', type: 'bow', stat: 'agi', style: 0, tint: 2, extra: ['speed'], text: 'The squirrels are winning.' },
  spoon:      { rarity: 'uncommon', name: 'Suspiciously Sharp Spoon', slot: 'weapon', type: 'dagger', stat: 'agi', cls: ['rogue'], style: 0, tint: 6, extra: ['crit'], text: 'Nobody checks the spoons.' },
  walking:    { rarity: 'uncommon', name: 'Walking Stick of Walking', slot: 'weapon', type: 'staff', stat: 'agi', cls: ['druid'], style: 1, tint: 2, extra: ['haste'], text: 'Does what it says.' },
  practice:   { rarity: 'uncommon', name: "Pickpocket's Practice Gloves", slot: 'gloves', stat: 'agi', style: 2, tint: 7, extra: ['speed'], text: 'The bells have been taken off.' },
  rope:       { rarity: 'uncommon', name: 'Rope That Was Right There', slot: 'belt', stat: 'agi', style: 0, tint: 3, extra: ['crit'], text: 'Something was tied to it a moment ago.' },
  broom:      { rarity: 'uncommon', name: 'Broom of Minor Sweeping', slot: 'weapon', type: 'staff', stat: 'int', style: 2, tint: 0, extra: ['haste'], text: 'It cannot fly. Everyone asks.' },
  inkmitts:   { rarity: 'uncommon', name: 'Ink-Stained Mittens', slot: 'gloves', stat: 'int', style: 0, tint: 1, extra: ['speed'], text: 'The spell was almost right.' },
  bookmark:   { rarity: 'uncommon', name: 'Bookmark Sash', slot: 'belt', stat: 'int', style: 1, tint: 0, extra: ['haste'], text: 'Still holds the page.' },
  // Rare
  watchfire:  { rarity: 'rare', name: 'Watchfire Blade', slot: 'weapon', type: 'sword', stat: 'str', style: 2, tint: 0, extra: ['crit'], eff: 'searing', text: 'Kept warm through every night shift.' },
  stormhatchet: { rarity: 'rare', name: "Stormchaser's Hatchet", slot: 'weapon', type: 'axe', stat: 'str', cls: ['shaman'], style: 4, tint: 5, extra: ['crit'], eff: 'static', text: 'Do not hold it up on a hill.' },
  mule:       { rarity: 'rare', name: 'Greaves of the Stubborn Mule', slot: 'legs', stat: 'str', style: 2, tint: 3, extra: ['armor'], eff: 'thorns', text: 'They have never taken a step back.' },
  laststand:  { rarity: 'rare', name: 'Last Stand Signet', slot: 'ring', stat: 'str', style: 1, tint: 0, extra: ['crit'], eff: 'berserk', text: 'Worn by the one who stayed behind.' },
  frostfeather: { rarity: 'rare', name: 'Frostfeather', slot: 'weapon', type: 'bow', stat: 'agi', style: 3, tint: 1, extra: ['speed'], eff: 'iceblast', text: 'Its arrows arrive before the cold does.' },
  mosquito:   { rarity: 'rare', name: 'The Mosquito', slot: 'weapon', type: 'dagger', stat: 'agi', cls: ['rogue'], style: 3, tint: 0, extra: ['speed'], eff: 'leech', text: 'You only hear it once.' },
  beehive:    { rarity: 'rare', name: 'Beehive on a Stick', slot: 'weapon', type: 'mace', stat: 'agi', cls: ['druid'], style: 3, tint: 3, extra: ['crit'], eff: 'envenom', text: 'The bees agreed to this.' },
  quickexit:  { rarity: 'rare', name: 'Breeches of the Quick Exit', slot: 'legs', stat: 'agi', style: 0, tint: 4, extra: ['speed'], eff: 'shadowstep', text: 'Which way did they go?' },
  gambler:    { rarity: 'rare', name: "Gambler's Lucky Loop", slot: 'ring', stat: 'agi', style: 2, tint: 3, extra: ['crit'], eff: 'frenzy', text: 'It lands on the same side every time.' },
  vespers:    { rarity: 'rare', name: 'Vespers', slot: 'weapon', type: 'mace', stat: 'int', style: 2, tint: 6, extra: ['haste'], eff: 'radiance', text: 'It rings when nobody touches it.' },
  letteropener: { rarity: 'rare', name: 'Letter Opener of Doom', slot: 'weapon', type: 'dagger', stat: 'int', style: 1, tint: 4, extra: ['crit'], eff: 'voidecho', text: 'Bad news travels fast.' },
  insight:    { rarity: 'rare', name: 'Trousers of Sudden Insight', slot: 'legs', stat: 'int', style: 0, tint: 1, extra: ['haste'], eff: 'secondwind', text: 'It always comes to you while sitting down.' },
  betteridea: { rarity: 'rare', name: 'Echo of a Better Idea', slot: 'ring', stat: 'int', style: 3, tint: 5, extra: ['haste'], eff: 'echo', text: 'Say it again, slower.' },
  // Epic
  argument:   { rarity: 'epic', name: "Gravedigger's Argument", slot: 'weapon', type: 'mace', stat: 'str', style: 0, tint: 7, extra: ['crit'], eff: 'voidecho', text: 'It always has the last word.' },
  laststanding: { rarity: 'epic', name: 'Helm of the Last One Standing', slot: 'head', stat: 'str', style: 3, tint: 6, extra: ['armor'], eff: 'secondwind', text: 'The dents are a list of names.' },
  drumbearer: { rarity: 'epic', name: "Drumbearer's Pauldrons", slot: 'shoulders', stat: 'str', style: 2, tint: 0, extra: ['hit'], eff: 'warsong', text: 'The left one still keeps time.' },
  thornwhisper: { rarity: 'epic', name: 'Thornwhisper', slot: 'weapon', type: 'bow', stat: 'agi', style: 1, tint: 2, extra: ['speed'], eff: 'envenom', text: 'Grown, not made.' },
  excuse:     { rarity: 'epic', name: 'The Twelfth Excuse', slot: 'weapon', type: 'dagger', stat: 'agi', cls: ['rogue'], style: 1, tint: 5, extra: ['crit'], eff: 'static', text: 'The first eleven did not work.' },
  owleyed:    { rarity: 'epic', name: 'Owl-Eyed Moonstaff', slot: 'weapon', type: 'staff', stat: 'agi', cls: ['druid'], style: 0, tint: 3, extra: ['haste'], eff: 'missiles', text: 'It blinks when you are not looking.' },
  unseenguest: { rarity: 'epic', name: 'Hood of the Unseen Guest', slot: 'head', stat: 'agi', style: 3, tint: 7, extra: ['crit'], eff: 'shadowstep', text: 'There was one chair too many at the table.' },
  patientwolf: { rarity: 'epic', name: 'Mantle of the Patient Wolf', slot: 'shoulders', stat: 'agi', style: 2, tint: 6, extra: ['cdmg'], eff: 'vengeance', text: 'It can wait longer than you can run.' },
  longnight:  { rarity: 'epic', name: 'Lantern of the Long Night', slot: 'weapon', type: 'staff', stat: 'int', style: 1, tint: 3, extra: ['haste'], eff: 'radiance', text: 'Lit once. Never put out.' },
  manners:    { rarity: 'epic', name: "Tiara of Winter's Manners", slot: 'head', stat: 'int', style: 1, tint: 1, extra: ['speed'], eff: 'frostward', text: 'Cold, but very polite about it.' },
  choirmaster: { rarity: 'epic', name: "Choirmaster's Mantle", slot: 'shoulders', stat: 'int', style: 2, tint: 0, extra: ['haste'], eff: 'warsong', text: 'From the top, everyone.' },
  // Legendary
  sunder:     { rarity: 'legendary', name: 'Sunder, the Unanswered', slot: 'weapon', type: 'sword', stat: 'str', style: 0, tint: 0, fx: 'blood', extra: ['crit', 'cdmg'], eff: 'leech', text: 'It asked one question. No army had a reply.' },
  quarrel:    { rarity: 'legendary', name: "The Skyfather's Quarrel", slot: 'weapon', type: 'axe', stat: 'str', cls: ['shaman'], style: 2, tint: 1, fx: 'thunder', extra: ['crit', 'speed'], eff: 'static', text: 'Thrown down in anger, never picked up again.' },
  unbroken:   { rarity: 'legendary', name: 'Band of the Unbroken Line', slot: 'ring', stat: 'str', style: 2, tint: 3, fx: 'holy', extra: ['crit', 'armor'], eff: 'berserk', text: 'Nine hundred stood. Nine hundred stand.' },
  oldmountain: { rarity: 'legendary', name: 'Heart of the Old Mountain', slot: 'trinket', stat: 'str', style: 1, tint: 0, fx: 'fire', extra: ['crit', 'armor'], eff: 'frenzy', text: 'It beats once a year. You were there.' },
  farewell:   { rarity: 'legendary', name: 'Farewell', slot: 'weapon', type: 'bow', stat: 'agi', style: 0, tint: 6, fx: 'frost', extra: ['crit', 'speed'], eff: 'iceblast', text: 'It is only ever said once.' },
  quietus:    { rarity: 'legendary', name: 'Quietus', slot: 'weapon', type: 'dagger', stat: 'agi', cls: ['rogue'], style: 2, tint: 7, fx: 'shadow', extra: ['crit', 'cdmg'], eff: 'voidecho', text: 'The silence afterwards is the loud part.' },
  elderbloom: { rarity: 'legendary', name: 'Elderbloom', slot: 'weapon', type: 'staff', stat: 'agi', cls: ['druid'], style: 2, tint: 2, fx: 'venom', extra: ['crit', 'haste'], eff: 'envenom', text: 'It flowers once every hundred years, and it is not gentle.' },
  ninthlife:  { rarity: 'legendary', name: 'Coil of the Ninth Life', slot: 'ring', stat: 'agi', style: 1, tint: 4, fx: 'shadow', extra: ['crit', 'speed'], eff: 'momentum', text: 'The other eight were practice.' },
  firsthunt:  { rarity: 'legendary', name: 'Eye of the First Hunt', slot: 'trinket', stat: 'agi', style: 0, tint: 0, fx: 'blood', extra: ['crit', 'cdmg'], eff: 'frenzy', text: 'It still follows whatever runs.' },
  matins:     { rarity: 'legendary', name: 'Matins, the Morning Bell', slot: 'weapon', type: 'mace', stat: 'int', style: 1, tint: 3, fx: 'holy', extra: ['crit', 'haste'], eff: 'radiance', text: 'Every night has ended so far.' },
  pagethirteen: { rarity: 'legendary', name: 'Page Thirteen', slot: 'weapon', type: 'dagger', stat: 'int', style: 0, tint: 4, fx: 'arcane', extra: ['crit', 'power'], eff: 'missiles', text: 'Cut from the book so that nobody would read it.' },
  unfinished: { rarity: 'legendary', name: 'Ring of Unfinished Sentences', slot: 'ring', stat: 'int', style: 3, tint: 1, fx: 'arcane', extra: ['crit', 'haste'], eff: 'echo', text: 'And then the wizard said' },
  mothamber:  { rarity: 'legendary', name: 'Moth in Amber', slot: 'trinket', stat: 'int', style: 3, tint: 3, fx: 'thunder', extra: ['crit', 'speed'], eff: 'momentum', text: 'Its wings have never stopped.' },
  // Legendary, and only from Vintermoor Manor (from: 'manor', NAMED_FROM below): two for each main stat, so six more that every class has two of
  sundayapron: { rarity: 'legendary', from: 'manor', name: "Ma Hobbs's Sunday Apron", slot: 'chest', stat: 'str', style: 1, tint: 0, fx: 'fire', extra: ['crit', 'armor'], eff: 'vengeance', text: 'Most of that is gravy.' },
  stiffcollar: { rarity: 'legendary', from: 'manor', name: 'Collar of the Stiff Upper Lip', slot: 'shoulders', stat: 'str', style: 2, tint: 7, fx: 'arcane', extra: ['crit', 'armor'], eff: 'thorns', text: 'One does not flinch. One takes notes.' },
  missingsilver: { rarity: 'legendary', from: 'manor', name: 'Gloves of the Missing Silver', slot: 'gloves', stat: 'agi', style: 1, tint: 6, fx: 'shadow', extra: ['crit', 'speed'], eff: 'shadowstep', text: 'Twelve forks went in. Eleven came out.' },
  uninvited:  { rarity: 'legendary', from: 'manor', name: 'Cloak of the Uninvited', slot: 'back', stat: 'agi', style: 2, tint: 0, fx: 'blood', extra: ['crit', 'cdmg'], eff: 'secondwind', text: 'Nobody asked. Everybody assumed.' },
  thirteenth: { rarity: 'legendary', from: 'manor', name: 'Crown of the Thirteenth Guest', slot: 'head', stat: 'int', style: 2, tint: 4, fx: 'arcane', extra: ['crit', 'haste'], eff: 'warsong', text: 'The table was set for twelve.' },
  napkin:     { rarity: 'legendary', from: 'manor', name: "The Endless Host's Napkin", slot: 'belt', stat: 'int', style: 0, tint: 0, fx: 'blood', extra: ['crit', 'haste'], eff: 'frostward', text: 'Tied twice around, for the seventh course.' },
  // Mythic
  kingdomfall: { rarity: 'mythic', name: 'Kingdomfall', slot: 'weapon', type: 'mace', stat: 'str', style: 0, tint: 3, fx: 'fire', extra: ['crit', 'cdmg'], eff: 'searing', text: 'Seven crowns were melted into its head.' },
  thousanddents: { rarity: 'mythic', name: 'Cuirass of a Thousand Dents', slot: 'chest', stat: 'str', style: 3, tint: 7, fx: 'blood', extra: ['crit', 'armor'], eff: 'vengeance', text: 'The thousand and first is yours to give.' },
  finalcharge: { rarity: 'mythic', name: 'Banner of the Final Charge', slot: 'back', stat: 'str', style: 3, tint: 0, fx: 'thunder', extra: ['crit', 'armor'], eff: 'warsong', text: 'It was never lowered.' },
  horizon:    { rarity: 'mythic', name: "Horizon's End", slot: 'weapon', type: 'bow', stat: 'agi', style: 2, tint: 0, fx: 'fire', extra: ['crit', 'cdmg'], eff: 'searing', text: 'What it shoots at sets, like the sun.' },
  secondshadow: { rarity: 'mythic', name: 'The Second Shadow', slot: 'weapon', type: 'dagger', stat: 'agi', cls: ['rogue'], style: 1, tint: 4, fx: 'shadow', extra: ['crit', 'speed'], eff: 'voidecho', text: 'Count them again.' },
  worldseed:  { rarity: 'mythic', name: 'The Last Worldseed', slot: 'weapon', type: 'mace', stat: 'agi', cls: ['druid'], style: 1, tint: 2, fx: 'venom', extra: ['crit', 'haste'], eff: 'radiance', text: 'Plant it only when everything else is gone.' },
  vanishing:  { rarity: 'mythic', name: 'Vest of the Vanishing Act', slot: 'chest', stat: 'agi', style: 3, tint: 4, fx: 'arcane', extra: ['crit', 'speed'], eff: 'shadowstep', text: 'The crowd is still waiting for the second half.' },
  emptyroad:  { rarity: 'mythic', name: 'Cloak of the Empty Road', slot: 'back', stat: 'agi', style: 0, tint: 6, fx: 'frost', extra: ['crit', 'speed'], eff: 'frostward', text: 'Snow falls behind it and covers the tracks.' },
  lastlight:  { rarity: 'mythic', name: 'The Last Light of Aldrun', slot: 'weapon', type: 'staff', stat: 'int', style: 1, tint: 6, fx: 'holy', extra: ['crit', 'haste'], eff: 'radiance', text: 'The city fell. The lamp did not.' },
  frozenhour: { rarity: 'mythic', name: 'Robe of the Frozen Hour', slot: 'chest', stat: 'int', style: 3, tint: 1, fx: 'frost', extra: ['crit', 'haste'], eff: 'frostward', text: 'It is always eleven to midnight.' },
  fallingchoir: { rarity: 'mythic', name: 'Veil of the Falling Choir', slot: 'back', stat: 'int', style: 1, tint: 4, fx: 'shadow', extra: ['crit', 'speed'], eff: 'warsong', text: 'They sang all the way down.' },
  // Mythic, and only from the Hall of Legends (from: 'legends'): three for each main stat, one after each of the three legends, in the colours they wore
  owlbearhelm: { rarity: 'mythic', from: 'legends', name: 'Helm of the Owlbear', slot: 'head', stat: 'str', style: 2, tint: 2, fx: 'venom', extra: ['crit', 'armor'], eff: 'thorns', text: 'It hoots when you are about to do something brave.' },
  prayerhands: { rarity: 'mythic', from: 'legends', name: 'Hands of the Unending Prayer', slot: 'gloves', stat: 'str', style: 2, tint: 6, fx: 'holy', extra: ['crit', 'armor'], eff: 'secondwind', text: 'Folded for a whole season. Now they are fists.' },
  undefeated: { rarity: 'mythic', from: 'legends', name: 'Kingsring of the Undefeated', slot: 'ring', stat: 'str', style: 0, tint: 4, fx: 'fire', extra: ['crit', 'cdmg'], eff: 'berserk', text: 'It says first place on the inside.' },
  rootwalkers: { rarity: 'mythic', from: 'legends', name: 'Boots of the Rootwalker', slot: 'legs', stat: 'agi', style: 2, tint: 2, fx: 'venom', extra: ['crit', 'speed'], eff: 'shadowstep', text: 'The path grows in front of them.' },
  stolenvictory: { rarity: 'mythic', from: 'legends', name: 'Cape of the Stolen Victory', slot: 'back', stat: 'agi', style: 1, tint: 5, fx: 'arcane', extra: ['crit', 'cdmg'], eff: 'vengeance', text: 'The champion is still looking for it.' },
  timeskip:   { rarity: 'mythic', from: 'legends', name: 'Band of the Timeskip Hare', slot: 'ring', stat: 'agi', style: 2, tint: 4, fx: 'thunder', extra: ['crit', 'speed'], eff: 'momentum', text: 'You are already wearing it.' },
  thirdmoon:  { rarity: 'mythic', from: 'legends', name: 'Crown of the Third Moon', slot: 'head', stat: 'int', style: 1, tint: 4, fx: 'arcane', extra: ['crit', 'haste'], eff: 'warsong', text: 'The other two never mentioned it.' },
  meteorhands: { rarity: 'mythic', from: 'legends', name: 'Gloves of the Falling Sky', slot: 'gloves', stat: 'int', style: 2, tint: 7, fx: 'fire', extra: ['crit', 'power'], eff: 'vengeance', text: 'Point at something. Then step back.' },
  wisplight:  { rarity: 'mythic', from: 'legends', name: 'Ring of the Last Wisp', slot: 'ring', stat: 'int', style: 2, tint: 3, fx: 'holy', extra: ['crit', 'haste'], eff: 'echo', text: 'It followed its hero in, and waited.' },
};
const NAMED_COLOR = '#d8c08a', NAMED_FROM = { manor: 'Vintermoor Manor', legends: 'the Hall of Legends' };   // a storied item with from drops nowhere else
const namedType = N => N.slot === 'weapon' ? N.type : N.slot === 'back' ? 'cloak' : N.slot === 'ring' || N.slot === 'trinket' ? N.slot : CLASSES[CLASS_KEYS.find(k => CLASSES[k].stat === N.stat)].armor;
const namedClasses = N => CLASS_KEYS.filter(k => CLASSES[k].stat === N.stat && (N.cls ? N.cls.includes(k) : N.slot !== 'weapon' || CLASSES[k].weapons.includes(N.type)));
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
// The altar (Season 1): three spare items of one rarity burn, and one random item of that rarity comes out (game.js
// sacrificeCmd). These can go on it: gear from Uncommon to Mythic, but no Unique, raid set piece, moon item, pet or special item.
const ALTAR_RARITIES = ['uncommon', 'rare', 'epic', 'legendary', 'mythic'];
const altarOK = it => !!it && ALTAR_RARITIES.includes(it.rarity) && it.slot !== 'pet' && it.slot !== 'special' && !it.set && !it.lset && !it.moon && !it.unique;
// What the altar gives back (Season 1). ALTAR_UP % of the time the new item is one rarity higher than the three given up. Mythic is
// as high as it goes: the altar never makes a Unique. In a roll of its own, so with luck both, ALTAR_CORRUPT % of the time the item
// comes out corrupted: its item level is CORRUPT_LVL times as high (its main stat and Stamina with it) and it carries one of the
// effects in CORRUPT, picked at random (it.corrupt). v: the numbers by rarity, Uncommon to Mythic, as in EFFECTS. Four are stats
// with a price (own: what v is, price: what it costs, in %; statsOf adds them, past the caps); the other four happen in fights
// (game.js: effStrike, effHurt, gravePact). Two of the same do not add up: the best counts. A corrupted item can have an effect of
// its own and an enchant as well.
const ALTAR_UP = 15, ALTAR_CORRUPT = 15, CORRUPT_LVL = 1.1, CORRUPT_COLOR = '#b8f02e';
const CORRUPT = {
  blood:    { name: 'Blood Price', icon: '🩸', v: [3, 4, 5, 6, 8], own: 'dmg', price: { hp: 4 }, text: v => `You do ${v}% more damage and healing, but have 4% less health.` },
  whispers: { name: 'Maddening Whispers', icon: '👂', v: [2, 3, 4, 5, 6], own: 'haste', price: { armor: 2 }, text: v => `+${v}% Haste, past the cap, but you take 2% more damage.` },
  gaze:     { name: 'Hollow Gaze', icon: '👁️', v: [2, 2.5, 3, 4, 5], own: 'crit', price: { hp: 3 }, text: v => `+${v}% Crit, past the cap, but you have 3% less health.` },
  flesh:    { name: 'Twisted Flesh', icon: '🫀', v: [4, 5, 6, 8, 10], own: 'hp', price: { dmg: 2 }, text: v => `You have ${v}% more health, but do 2% less damage and healing.` },
  maw:      { name: 'Hungering Maw', icon: '🦷', v: [3, 4, 5, 6, 8], text: v => `${v}% chance on an attack or heal that a maw bites the boss for 150% of your damage and heals you for half of that.` },
  doom:     { name: 'Creeping Doom', icon: '💀', v: [4, 5, 6, 8, 10], text: v => `${v}% chance on an attack or heal to doom the boss: 25% of your damage each second for 5 seconds.` },
  tendrils: { name: 'Grasping Tendrils', icon: '🐙', v: [6, 8, 10, 12, 15], text: v => `${v}% chance when you are hit that tendrils seize the boss: its swings do 25% less for 4 seconds.` },
  pact:     { name: 'Grave Pact', icon: '⚰️', v: [15, 20, 25, 30, 40], text: v => `Once a fight, ${v}% chance to rise again with 30% health when you would fall.` },
};
const corruptOf = it => { const C = it && it.corrupt && CORRUPT[it.corrupt], i = C && EFFECT_RAR[it.rarity]; return C && i != null ? { id: it.corrupt, C, v: C.v[i] } : null; };
function corrupts(d) {   // id → value of every corruption a hero wears
  const out = {}, g = d && d.gear; if (!g) return out;
  for (const s in g) { const c = corruptOf(g[s]); if (c && !(out[c.id] >= c.v)) out[c.id] = c.v; }
  return out;
}
// A hero set piece (lset) goes on by its power like anything else, but also over any item up to Legendary when the hero already
// wears a piece of its set; and while two or more are worn, no ordinary item takes a piece's place. d: the hero.
const beats = (old, it, d) => {
  if (!old) return true;
  if (it.set) return old.set !== it.set || old.power < it.power;
  if (old.set) return false;
  if (it.lset) return old.power < it.power || (!!d && old.lset !== it.lset && RARITY_KEYS.indexOf(old.rarity) <= RARITY_KEYS.indexOf('legendary') && lsetCount(d, it.lset) >= 1);
  if (old.lset && d && lsetCount(d, old.lset) >= 2) return false;
  return old.power < it.power;
};
const cap = s => s[0].toUpperCase() + s.slice(1);
const typeLabel = it => it.slot === 'weapon' ? cap(it.type) : it.slot === 'trinket' ? 'Trinket' : it.slot === 'pet' ? 'Pet' : it.slot === 'special' ? (SPECIAL_DATA[it.type] ? SPECIAL_CLASS[SPECIAL_DATA[it.type].cls].word : 'Special') : it.slot === 'ring' ? 'Ring' : it.slot === 'back' ? 'Cloak' : `${cap(it.type)} ${cap(it.slot)}`;
const MAX_LEVEL = 60;
// XP for the next level (Season 1), slower than the beta from the start: first XP, step more for each level, and all of it
// grows by grow for each level, so the high levels slow down a lot. The last `last` levels before MAX_LEVEL take lastK
// times as much: a wall at the end. Rounded to tens. Level 10 takes about 17 Medium boss kills, level 57 about 1,550, 60 about 3,150.
const XP_CURVE = { first: 130, step: 30, grow: 1.04, last: 3, lastK: 5 };
const xpNeed = lvl => { const C = XP_CURVE; return Math.round((C.first + C.step * (lvl - 1)) * C.grow ** (lvl - 1) * (lvl >= MAX_LEVEL - C.last ? C.lastK : 1) / 10) * 10; };
const gearPower = d => SLOTS.reduce((p, s) => p + (d.gear[s] ? d.gear[s].power : 0), 0);
// An item's level is its strength before the slot's share is taken: a ring carries half of what a chest piece does,
// but both can be level 50. Items made before levels were stored get theirs worked back from their power.
// An enchant adds a little on top (ENCH_TIERS lvl). baseLevel is the item's own, without its enchant: for comparing copies of
// an item, for what the altar gives back and for how strong a Hard boss gets, so that enchanting never works against a hero.
// A hero's item level is the levels of everything it wears added up.
const baseLevel = it => (it ? it.ilvl || Math.max(1, Math.round((it.power || 0) / (SLOT_WEIGHT[it.slot] || 1))) : 0);
const itemLevel = it => { const E = enchOf(it); return baseLevel(it) + (E ? ENCH_TIERS[E.tier].lvl : 0); };
const heroItemLevel = d => SLOTS.reduce((p, s) => p + itemLevel(d.gear && d.gear[s]), 0);
const heroBaseLevel = d => SLOTS.reduce((p, s) => p + baseLevel(d.gear && d.gear[s]), 0);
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
// Strength and Agility items, Cast Speed on Intellect items), 'hit' (less chance to miss a boss), 'power' (all the hero's
// damage and healing: Spell Power on Intellect items, Attack Power on Strength and Agility items) and, on Strength items
// only, 'armor' (less damage taken).
const STATS = { sta: 'Stamina', str: 'Strength', agi: 'Agility', int: 'Intellect' };
const STAT_SHORT = { sta: 'Sta', str: 'Str', agi: 'Agi', int: 'Int' };
// Season 1: every % stat is about a fifth of the beta's (items roll 0.5 to 2 or so), and the caps with them.
const BASE_CRIT = 5, CRIT_CAP = 15, CRIT_MULT = 2.5;   // every hero starts at 5% crit; gear can raise it to 15%
// A critical hit does CRIT_MULT times the damage (250%), and Crit Damage adds to that: the cap, 100%, makes it 3.5 times.
// Crit Damage was cut to a fifth with the other % stats, but it adds to 250%, so +2% did next to nothing: items keep
// rolling the small numbers (CDMG_ROLL in game.js, stored in it.stats) and itemStats makes them CDMG_K times bigger,
// which turns the items already won the same way. Enchants and stable mounts give it in full numbers.
const CDMG_K = 5, CDMG_CAP = 100;
const ARMOR_CAP = 6;   // Armour: each point is 1% less damage taken. Strength items carry it, so it belongs to the tanks and the Shaman
const SPEED_CAP = 12;   // Attack Speed and Cast Speed: each point makes the automatic attacks (and a healer's automatic heals) come 1% faster
const speedName = stat => (stat === 'int' ? 'Cast Speed' : 'Attack Speed');
// Spell Power (Intellect items) and Attack Power (Strength and Agility items) are one stat, 'power', with two names, like
// speed. Season 1 only, and on few items. Spell Power: each point makes the hero's skills (spells, and the heals and
// shields they cast) 1% stronger. Attack Power: each point makes the hero's automatic attacks (and a healer's
// automatic heals) 1% stronger. Neither touches the other half, so both come in twice the numbers of the other
// extras (SPELL_K) and go twice as high: 24%.
const POWER_CAP = 12, SPELL_K = 2;
const powerName = stat => (stat === 'int' ? 'Spell Power' : 'Attack Power');
const HASTE_CAP = 10;   // Haste: each point makes skills recharge 1% faster, and some skills grow with it
// Hit: every hit on a boss can miss. MISS = the chance in % for each kind of boss; each point of Hit takes 1% off it, so
// 3 Hit never misses anything and more does nothing (HIT_CAP).
const MISS = { easy: 0.8, medium: 1.2, hard: 1.6, mythic: 2, raid: 3 };
const HIT_CAP = 3;
// share = the part of an item's power spent on Stamina; one power buys 3 Stamina or 2.4 of a main stat, counted in
// STAT_K's: Season 1 items show small numbers (a green 2 to 5, a mythic 20 to 26), and every point of Stamina or of
// a main stat is worth STAT_K of the beta's, so heroes are exactly as strong (statsOf).
const STAT_K = 5;
const pct1 = x => Math.round(x * 10) / 10;   // % stats are kept to one decimal
const rollStats = (power, stat, share, extra) => Object.assign({ sta: Math.max(1, Math.round(power * share * 3 / STAT_K)), [stat]: Math.max(1, Math.round(power * (1 - share) * 2.4 / STAT_K)) }, extra);
// Items won before stats existed only have a power: they count as an even split in the wearer's main stat.
const itemStats = (it, cls) => (it.stats ? (it.stats.cdmg ? Object.assign({}, it.stats, { cdmg: pct1(it.stats.cdmg * CDMG_K) }) : it.stats) : rollStats(it.power || 0, CLASSES[cls].stat, it.slot === 'weapon' ? 0.25 : 0.5));
const mainStat = (it, cls) => Object.keys(itemStats(it, cls)).find(k => k !== 'sta' && STATS[k]);
function statLine(it, cls, short) {
  if (it.slot === 'pet' || it.slot === 'special') { const B = petBuff(it) || specialBuff(it); return B ? B.short : ''; }
  const g = itemStats(it, cls), out = Object.keys(STATS).filter(k => g[k]).map(k => `+${g[k]} ${(short ? STAT_SHORT : STATS)[k]}`);
  if (g.crit) out.push(`+${g.crit}% Crit`);
  if (g.cdmg) out.push(`+${g.cdmg}% Crit ${short ? 'Dmg' : 'Damage'}`);
  if (g.power) out.push(`+${g.power}% ${short ? (g.int ? 'Spell' : 'Atk') + ' Pwr' : powerName(g.int ? 'int' : '')}`);
  if (g.speed) out.push(`+${g.speed}% ${short ? (g.int ? 'Cast' : 'Atk') + ' Spd' : speedName(g.int ? 'int' : '')}`);
  if (g.haste) out.push(`+${g.haste}% Haste`);
  if (g.hit) out.push(`+${g.hit}% Hit`);
  if (g.armor) out.push(`+${g.armor}% Armour`);
  const E = enchOf(it); if (E) out.push(short ? '✦ ' + E.name : `✦ ${E.name} (${enchParts(E, cls).join(', ')})`);
  const EF = effectOf(it); if (EF) out.push(short ? EF.E.icon + ' ' + EF.E.name : `${EF.E.icon} ${EF.E.name}: ${EF.E.text(EF.v)}`);
  const CO = corruptOf(it); if (CO) out.push(short ? CO.C.icon + ' ' + CO.C.name : `${CO.C.icon} Corrupted, ${CO.C.name}: ${CO.C.text(CO.v)}`);
  return out.join(short ? ' ' : ' · ');
}
const sellPrice = it => ((it && RARITY[it.rarity] && RARITY[it.rarity].gold) || 1) * (it && it.slot === 'pet' ? 2 : it && it.slot === 'special' ? 3 : 1);   // pets are rarer, so worth twice as much, and special items three times
const SHOP_MARKUP = 5;   // an item in the shop costs this many times what selling it gives
const buyPrice = it => sellPrice(it) * SHOP_MARKUP;
// The shop grows with the season (Season 1). SHOP_SEASON: from day `day` of the season on, the chances in % of each
// rarity. The season's days are the days a stream was on (streamDay): day 1 is the first stream of the season. The counter has SHOP_FREE places that every
// viewer can buy from; the back room has one more place for each of SHOP_KEYS, open to a viewer who has that key: a
// count of their achievements (ACH below, all their heroes together) at n or more. The back room never sells Uncommon.
const SHOP_SEASON = [
  { day: 1,  odds: { uncommon: 65, rare: 35 } },
  { day: 3,  odds: { uncommon: 45, rare: 40, epic: 15 } },
  { day: 7,  odds: { uncommon: 30, rare: 40, epic: 24, legendary: 6 } },
  { day: 14, odds: { uncommon: 25, rare: 35, epic: 26, legendary: 11, mythic: 3 } },
];
const SHOP_FREE = 3;
const SHOP_KEYS = [
  { ach: 'quest', n: 10,  name: 'The Back Shelf',     icon: '🗝️', text: 'Finish 10 daily quests' },
  { ach: 'boss',  n: 100, name: 'The Locked Cabinet', icon: '🔐', text: 'Beat 100 bosses' },
  { ach: 'raid',  n: 1,   name: 'The Vault',          icon: '👑', text: 'Clear a raid' },
];
const DAY_MS = 86400000;
const seasonDay = (at, now) => (at > 0 ? Math.max(1, Math.floor(((now || Date.now()) - at) / DAY_MS) + 1) : 1);   // calendar days (old saves only)
// Season 1: only days with a stream count. days: the local dates ('2026-12-21') a stream started on (the game's
// store.streamDays); the season's day is how many of them there have been since it started, and day 1 before the first.
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const streamDay = (at, days) => { const from = dayKey(at > 0 ? at : 0); return Math.max(1, (Array.isArray(days) ? days : []).filter(k => typeof k === 'string' && k >= from).length); };
const shopTier = day => SHOP_SEASON.filter(s => day >= s.day).pop() || SHOP_SEASON[0];
const shopNextTier = day => SHOP_SEASON.find(s => s.day > day) || null;
const tierTop = T => RARITY_KEYS.filter(k => T.odds[k]).pop();   // the best rarity it sells
const backOdds = odds => {   // the back room: Uncommon's share goes to Rare
  const o = Object.assign({}, odds); if (o.uncommon) { o.rare = (o.rare || 0) + o.uncommon; delete o.uncommon; } return o;
};
const shopKeyCount = (d, K) => { const X = ACH_BY[K.ach]; return X ? achValue(d, X) : +((d && d.ach) || {})[K.ach] || 0; };
const shopKeyHas = (d, K) => !!d && shopKeyCount(d, K) >= K.n;
// The Mystery Box (Season 1): one box a day, from day `day` of the season on. Viewers offer gold for it (at least
// `min`, and more than the highest offer); after `hours` of stream time the highest offer wins and only the winner
// pays. A new highest offer in the last `extend` minutes puts the clock back to `extend` minutes, so nobody can snipe
// it. The next box waits for the next day of the season. What is inside is one random item made for the winner's hero:
// boxOdds(day) gives the chances in %, `from` on day 1 growing a little every day up to `to` on day `full` and after.
const MBOX = { day: 1, hours: 3, min: 10, extend: 2, full: 28,
  from: { uncommon: 60, rare: 30, epic: 5, legendary: 4, mythic: 1 }, to: { uncommon: 15, rare: 30, epic: 30, legendary: 18, mythic: 7 } };
const boxOdds = day => {   // whole percents that add up to 100
  const t = Math.max(0, Math.min(1, ((day || 1) - 1) / (MBOX.full - 1))), keys = Object.keys(MBOX.from);
  const raw = keys.map(k => MBOX.from[k] + (MBOX.to[k] - MBOX.from[k]) * t), whole = raw.map(Math.floor);
  let left = 100 - whole.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - whole[i], i]).sort((p, q) => q[0] - p[0]).forEach(([, i]) => { if (left > 0) { whole[i]++; left--; } });
  const out = {}; keys.forEach((k, i) => { out[k] = whole[i]; }); return out;
};
const boxDay = (at, last) => (last && last.n > 0 ? (last.day > 0 ? last.day : seasonDay(at, last.at)) : 0);   // the season day of the last box (0: none yet)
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
  if (g.power) out.push({ k: 'equip', text: g.int ? `Equip: Your skills are ${g.power}% stronger (Spell Power).` : `Equip: Your automatic attacks are ${g.power}% stronger (Attack Power).` });
  if (g.speed) out.push({ k: 'equip', text: g.int ? `Equip: You cast ${g.speed}% faster (Cast Speed).` : `Equip: You attack ${g.speed}% faster (Attack Speed).` });
  if (g.haste) out.push({ k: 'equip', text: `Equip: Skills recharge ${g.haste}% faster (Haste).` });
  if (g.hit) out.push({ k: 'equip', text: `Equip: ${g.hit}% less chance to miss a boss (Hit).` });
  if (g.armor) out.push({ k: 'equip', text: `Equip: You take ${g.armor}% less damage (Armour).` });
  const EN = enchOf(it);
  if (EN) {   // the enchant in a block of its own: its name and tier, then each bonus on a line
    const T = ENCH_TIERS[EN.tier], col = enchColor(EN);
    out.push({ k: 'ench enchname', text: '✦ ' + EN.name, color: col, right: T.name + ' enchant', rcolor: T.color });
    for (const p of enchParts(EN, cls)) out.push({ k: 'ench', text: p, color: col });
    if (EN.tier === 'legendary') out.push({ k: 'ench enchnote', text: 'Goes past the stat caps.' });
  }
  const U = it.rarity === 'unique' && UNIQUES[it.unique]; if (U) out.push({ k: 'unique', text: 'Unique: ' + U.text(U.chance), color: R.color });
  const EF = effectOf(it); if (EF) out.push({ k: 'unique', text: `${EF.E.icon} ${EF.E.name}: ${EF.E.text(EF.v)}`, color: FX[EF.E.fx] });
  const CO = corruptOf(it); if (CO) out.push({ k: 'unique', text: `${CO.C.icon} Corrupted, ${CO.C.name}: ${CO.C.text(CO.v)}`, color: CORRUPT_COLOR });
  const MG = moonGear(it), GF = gearFrom(MG); if (MG && MG.proc) out.push({ k: 'unique', text: GF.word + ': ' + MG.text(MG.chance), color: GF.color });
  if (MG) out.push({ k: 'fx', text: `Only ${GF.who} drops it.`, color: GF.color });
  const LS = it.lset && LSETS[it.lset];
  if (LS) {   // a hero set: like a raid set below, with four pieces
    const n = d ? lsetCount(d, it.lset) : 0, lit = s => (d && d.gear && d.gear[s] && d.gear[s].lset === it.lset ? '#ffe9a8' : '#7d7668');
    out.push({ k: 'set', text: LS.name, color: LSET_COLOR, right: d ? `${n}/4` : 'Hero Set', rcolor: LSET_COLOR });
    if (d) for (let i = 0; i < 4; i += 2) { const p = LSET_SLOTS[i], q = LSET_SLOTS[i + 1]; out.push({ k: 'setp', text: LS.pieces[p], color: lit(p), right: LS.pieces[q], rcolor: lit(q) }); }
    LS.bonus.forEach((b, i) => out.push({ k: 'equip', text: `(${LSET_AT[i]}) Set: ${b}`, color: n >= LSET_AT[i] ? '#1eff00' : '#8d8578' }));
  }
  const NM = it.named && NAMED[it.named]; if (NM) out.push({ k: 'fx', text: '“' + NM.text + '”' + (NM.from ? ' Only from ' + NAMED_FROM[NM.from] + '.' : ''), color: NAMED_COLOR });
  const RS = it.set && RAID_SETS[it.set];
  if (RS) {   // the set: its name, the bonuses (green when on) and, for a hero, the six pieces two to a row (the worn ones lit)
    const n = d ? setCount(d, it.set) : 0, lit = s => (d && d.gear && d.gear[s] && d.gear[s].set === it.set ? '#ffe9a8' : '#7d7668');
    out.push({ k: 'set', text: RS.name, color: SET_COLOR, right: d ? `${n}/6` : 'Raid Set', rcolor: SET_COLOR });
    if (d) for (let i = 0; i < 6; i += 2) { const p = SET_SLOTS[i], q = SET_SLOTS[i + 1]; out.push({ k: 'setp', text: RS.pieces[p], color: lit(p), right: RS.pieces[q], rcolor: lit(q) }); }
    RS.bonus.forEach((b, i) => out.push({ k: 'equip', text: `(${SET_AT[i]}) Set: ${b}`, color: n >= SET_AT[i] ? '#1eff00' : '#8d8578' }));
  }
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
// noPet = what the hero would have without its pet, its special item and its stable: a boss is sized by that, so all three are a real advantage.
// owner: the viewer's record, when d is one of their other heroes (the stable is the viewer's, like the gold).
function statsOf(d, noPet, owner) {
  const K = CLASSES[d.cls], L = 1 + 0.06 * (d.level - 1);
  let sta = K.hp / 10 / STAT_K * L, main = K.dmg / STAT_K * L, staGear = 0, crit = BASE_CRIT, haste = 0, cdmg = 0, armor = 0, speed = 0, hit = 0, power = 0;
  const en = {}, over = {};   // the enchants: Minor and Greater ones (under the caps), Legendary ones (past them)
  for (const s of SLOTS) if (d.gear[s]) { const g = itemStats(d.gear[s], d.cls); sta += g.sta || 0; staGear += g.sta || 0; main += g[K.stat] || 0; power += g.power > 0 ? g.power : 0; crit += g.crit > 0 ? g.crit : 0; haste += g.haste > 0 ? g.haste : 0; cdmg += g.cdmg > 0 ? g.cdmg : 0; armor += g.armor > 0 ? g.armor : 0; speed += g.speed > 0 ? g.speed : 0; hit += g.hit > 0 ? g.hit : 0;
    const E = enchOf(d.gear[s]); if (E) { const to = E.tier === 'legendary' ? over : en; for (const k in E.fx) to[k] = (to[k] || 0) + E.fx[k]; } }
  const pet = noPet ? null : petBuff(d.gear.pet), sb = noPet ? null : specialBuff(d.gear.special), spec = sb && sb.cls === d.cls ? sb : null, up = kind => (pet && pet.kind === kind ? pet.v : 0);
  const set = noPet ? null : setOf(d), T = (set && set.n >= 2 && RAID_SETS[set.id].two) || {};   // a raid set's 2-piece bonus: not in the boss's sizing either
  crit += T.crit || 0; haste += T.haste || 0; speed += T.speed || 0; armor += T.armor || 0;
  const lset = noPet ? null : lsetOf(d), T4 = (lset && lset.n >= 2 && LSETS[lset.id].two) || {};   // and a hero set's
  crit += T4.crit || 0; haste += T4.haste || 0; speed += T4.speed || 0; armor += T4.armor || 0;
  crit += en.crit || 0; haste += en.haste || 0; cdmg += en.cdmg || 0; armor += en.armor || 0; speed += en.speed || 0; hit += en.hit || 0; power += en.power || 0;
  const stb = noPet ? {} : stableBuffs(owner || d);   // the mounts in the stable (under the caps)
  crit += stb.crit || 0; haste += stb.haste || 0; cdmg += stb.cdmg || 0; armor += stb.armor || 0; speed += stb.speed || 0; power += stb.power || 0;
  crit = pct1(Math.min(CRIT_CAP, crit + up('crit'))); haste = pct1(Math.min(HASTE_CAP, haste + up('haste') + (spec ? spec.haste : 0))); cdmg = pct1(Math.min(CDMG_CAP, cdmg)); armor = pct1(Math.min(ARMOR_CAP + (T.armorCap || 0), armor)); speed = pct1(Math.min(SPEED_CAP, speed)); hit = pct1(Math.min(HIT_CAP, hit));
  const spellPow = K.stat === 'int'; power = pct1(Math.min(POWER_CAP * SPELL_K, power));
  crit = pct1(crit + (over.crit || 0)); haste = pct1(haste + (over.haste || 0)); cdmg = pct1(cdmg + (over.cdmg || 0)); armor = pct1(armor + (over.armor || 0)); speed = pct1(speed + (over.speed || 0)); power = pct1(power + (over.power || 0));
  main *= 1 + ((en.main || 0) + (over.main || 0)) / 100; const hpUp = 1 + ((en.hp || 0) + (over.hp || 0)) / 100;
  const co = { dmg: 0, hp: 0, crit: 0, haste: 0, armor: 0 };   // corrupted items: past the caps, and not in the boss's sizing
  if (!noPet) { const X = corrupts(d); for (const id in X) { const C = CORRUPT[id]; if (!C.own) continue; co[C.own] += X[id]; for (const k in C.price) co[k] -= C.price[k]; } }
  crit = pct1(crit + co.crit); haste = pct1(haste + co.haste); armor = pct1(armor + co.armor); main *= 1 + co.dmg / 100;
  return { sta: Math.round(sta), main: Math.round(main), gearShare: sta > 0 ? staGear / sta : 0, stat: K.stat, pet, spec, set, lset, hp: Math.round(sta * STAT_K * 10 * (1 + up('hp') / 100) * (1 + (T.hp || 0) / 100) * (1 + (T4.hp || 0) / 100) * (1 + (stb.hp || 0) / 100) * hpUp * (1 + co.hp / 100)), dmg: Math.round(main * STAT_K), spell: spellPow ? 1 + power / 100 : 1, attack: spellPow ? 1 : 1 + power / 100, powerPct: power, powerName: powerName(K.stat), critPct: crit, crit: crit / 100, hastePct: haste, haste: haste / 100, speedPct: speed, speed: speed / 100, speedName: speedName(K.stat),
    critMult: CRIT_MULT + cdmg / 100, critDmgPct: pct1(CRIT_MULT * 100 + cdmg), armorPct: armor, armor: armor / 100, hitPct: hit };   // critMult: what a critical hit multiplies damage by
}
const heroHeight = d => { const L = lookOf(d); return 46 * RACES[d.race].h * HEIGHTS[L.height][1] + RACES[d.race].head * 2 * HEAD_SIZES[L.head][1]; };
// ───────────────────────── pets ─────────────────────────
// A pet is an item in a slot of its own. Any class can roll for it and it has no stats, only one buff, which grows with
// its rarity. v = the buff's strength for [uncommon, rare, epic, legendary, mythic]; null = this pet is not found that
// common. every = seconds between its turns (active pets). names and cols ([fur, second colour, glow]) go with v.
// What an active pet does in a fight is in PET_ACT in game.js; passive ones are read in statsOf, hurtHero and victory.
const PET_DATA = {
  cat: { name: 'Cat', icon: '🐱', kind: 'crit', v: [0.6, 1, 1.4, 2, 2.6], text: v => `Your chance to crit is ${v}% higher.`, short: v => `+${v}% Crit`,
    names: ['Alley Cat', 'Silver Lynx Kitten', 'Nightshade Kitten', 'Sunmane Cub', 'Astral Sabercub'],
    cols: [['#8f7c66', '#d8c5a6', '#ffe14a'], ['#a9bacb', '#eef4fa', '#7fd0ff'], ['#43346a', '#8b62d6', '#c98bff'], ['#eaa640', '#b8561c', '#ffd35a'], ['#33204e', '#ff5f8a', '#ff6ad5']] },
  rabbit: { name: 'Rabbit', icon: '🐰', kind: 'haste', v: [0.8, 1.2, 1.8, 2.4, 3.2], text: v => `Your skills recharge ${v}% faster (Haste).`, short: v => `+${v}% Haste`,
    names: ['Meadow Rabbit', 'Snow Hare', 'Moonleap Hare', 'Golden Hare', 'Timeskip Hare'],
    cols: [['#b39a78', '#e9d7bb', '#ffffff'], ['#eef1f6', '#f0b8c0', '#9fd8ff'], ['#6d5fb0', '#d0b8ff', '#b58cff'], ['#f0c04a', '#fff2c4', '#ffd95a'], ['#2f6f86', '#8ff6ff', '#5ff0ff']] },
  dog: { name: 'Dog', icon: '🐶', kind: 'guard', v: [0.6, 1, 1.4, 2, 2.6], text: v => `You take ${v}% less damage.`, short: v => `${v}% less damage taken`,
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
  // the Hungering Moon's child: only its kill fight drops it (MOON_GEAR), and only as a Unique
  moonling: { name: 'Moonling', icon: '🌕', kind: 'moonbeam', every: 6, v: [null, null, null, null, null, 130], text: v => `Every 6 seconds it calls down a moonbeam: it hits the enemy for ${v}% of your damage and heals the most hurt hero for as much.`, short: v => `moonbeam for ${v}% damage and healing every 6 s`,
    names: ['', '', '', '', '', 'Morrowling'],
    cols: [null, null, null, null, null, ['#eef0ff', '#8d93cf', '#9fe8ff']] },
  // the Sky Leviathan's calf: only its kill fight drops it, and only as a Unique
  skyling: { name: 'Skyling', icon: '🐋', kind: 'whalesong', every: 8, v: [null, null, null, null, null, 100], text: v => `Every 8 seconds it sings a whale song: it spouts a bolt at the enemy for ${v}% of your damage, and every hero in the fight does 12% more damage for 4 seconds.`, short: v => `whale song: ${v}% damage bolt, +12% raid damage`,
    names: ['', '', '', '', '', 'Skyling'],
    cols: [null, null, null, null, null, ['#7d93a8', '#d8e8f0', '#8fe0ff']] },
  // the haunted teapot of Vintermoor Manor: only Lord Vintermoor drops it, very rarely (R1.pet in game.js), and only as a Unique
  teapot: { name: 'Teapot', icon: '🫖', kind: 'tea', every: 7, v: [null, null, null, null, null, 120], text: v => `Every 7 seconds it pours a round of midnight tea: the enemy is scalded for ${v}% of your damage, and every hero in the fight heals for 15% of your damage.`, short: v => `tea every 7 s: ${v}% damage, heals the whole raid`,
    names: ['', '', '', '', '', 'Earl, the Midnight Teapot'],
    cols: [null, null, null, null, null, ['#cdd5e2', '#9a2440', '#ffc07a']] },
  // the champion of the Hall of Legends, pocket size: only the last legend drops it, very rarely (R3.pet in game.js), and only as a Unique
  champion: { name: 'Tiny Champion', icon: '☄️', kind: 'meteor', every: 8, v: [null, null, null, null, null, 240], text: v => `Every 8 seconds the Tiny Champion calls down a meteor on the enemy for ${v}% of your damage.`, short: v => `meteor for ${v}% damage every 8 s`,
    names: ['', '', '', '', '', 'Tiny Champion'],
    cols: [null, null, null, null, null, ['#8a5a3c', '#2f6fd0', '#7fdcff']] },
};
// The Founder's Fox: the beta founders' pet (LEGACY, level 30 in the beta). It is a look, not an item: it stands in
// for the pet worn, whose buff stays, or keeps the hero company when no pet is worn. look.fpet = 1 hides it.
const FOX_PET = { name: "Founder's Fox", icon: '🦊', cols: [null, null, null, null, ['#c98f3a', '#fff0d2', '#ffd27a']] };
const FOX_ITEM = { name: FOX_PET.name, slot: 'pet', type: 'fox', rarity: 'mythic', icon: FOX_PET.icon, stats: {}, look: true };
const founderT = d => (d && +d.founder) || 0;   // the legacy rewards the game marked on a hero record (legacyMark)
const shownPet = d => (founderT(d) & 2 && !lookOf(d).fpet ? FOX_ITEM : (d && d.gear && d.gear.pet) || null);   // the pet drawn beside a hero
const PET_KINDS = Object.keys(PET_DATA), PET_ILVL = { uncommon: 10, rare: 20, epic: 30, legendary: 45, mythic: 60, unique: 75 };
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
// heroes of its class can roll for it, and like a pet it has no stats, only what it does. Each class has six kinds and
// each kind comes as Epic, Legendary and Mythic: v and names follow that order (Uncommon and Rare: SPECIAL_LOW). every = seconds between its turns (none
// = it works all the time). run = it leaves its owner's side in a fight and goes for the enemy.
// col = [main colour, second colour, glow]. What each kind does in a fight is in SPEC_ACT and below it in game.js.
const SPECIAL_CLASS = {
  warrior: { word: 'War Horn', many: 'war horns' }, paladin: { word: 'Holy Orbs', many: 'orbs that circle it' }, shaman: { word: 'Totem', many: 'totems' },
  warlock: { word: 'Demon', many: 'demons' }, hunter: { word: 'Beast', many: 'fighting beasts' }, rogue: { word: 'Poison', many: 'poisons' },
  priest: { word: 'Angel', many: 'guardian angels' }, mage: { word: 'Elemental', many: 'elementals' }, druid: { word: 'Animal Form', many: 'animal forms' },
};
const SPECIAL_RAR = ['uncommon', 'rare', 'epic', 'legendary', 'mythic'], SPECIAL_ILVL = { uncommon: 10, rare: 20, epic: 30, legendary: 45, mythic: 60 };
// Season 1: Uncommon and Rare ones are weaker copies of the Epic one, SPECIAL_LOW of its strength (for the two kinds
// where a smaller number is better, Sanctuary and the Arcane Elemental, the wait is that much longer). Their names are
// the Epic name with a word in front (SPECIAL_WORD).
const SPECIAL_LOW = [0.55, 0.75];
const SPECIAL_WORD = { warrior: ['Worn', 'Sturdy'], paladin: ['Dim', 'Bright'], shaman: ['Small', 'Carved'], warlock: ['Lesser', 'Bound'], hunter: ['Young', 'Wild'],
  rogue: ['Diluted', 'Potent'], priest: ['Fledgling', 'Blessed'], mage: ['Minor', 'Bound'], druid: ['Lesser', 'Wild'] };
function specVal(arr, i) {   // the number for rarity index i (0 Uncommon … 4 Mythic) from [Epic, Legendary, Mythic]
  if (i >= 2) return arr[i - 2];
  const e = arr[0], x = arr[0] > arr[2] ? e / SPECIAL_LOW[i] : e * SPECIAL_LOW[i];
  return Number.isInteger(e) && e >= 3 ? Math.round(x) : Math.round(x * 10) / 10;
}
const specName = (S, i) => (i >= 2 ? S.names[i - 2] : SPECIAL_WORD[S.cls][i] + ' ' + S.names[0]);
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
  rally: { cls: 'warrior', name: 'Rallying Cry', icon: '🎺', every: 18, v: [4, 6, 8], col: ['#6a4a2a', '#f2d68a', '#7dff8a'], names: ['Horn of Rallying', 'Bannerman\'s Horn', 'Horn of the Last Stand'],
    short: v => `heals the raid for ${v}% health every 18 s`, text: v => `Every 18 seconds you sound a Rallying Cry: every hero is healed for ${v}% of their own health.` },
  sunder: { cls: 'warrior', name: 'Sundering Shout', icon: '🔨', every: 15, v: [6, 8, 11], col: ['#3a3f4a', '#c8ccd6', '#ffb02e'], names: ['Horn of Sundering', 'Shieldbreaker Horn', 'Horn of the Broken Wall'],
    short: v => `enemy takes +${v}% damage, 6 s of 15`, text: v => `Every 15 seconds you roar a Sundering Shout: the enemy takes ${v}% more damage from everyone for 6 seconds. In duels and brawls it weakens the enemy instead.` },
  // paladin: orbs that circle the hero
  wardorb: { cls: 'paladin', name: 'Protection', icon: '🛡️', every: 9, v: [8, 11, 15], col: ['#5fa8ff', '#e6f2ff', '#7fc0ff'], names: ['Orbs of Protection', 'Orbs of the Guardian', 'Orbs of the Unbroken Oath'],
    short: v => `${v}% shield every 9 s`, text: v => `Every 9 seconds an orb shields the most hurt hero for ${v}% of your health.` },
  wrathorb: { cls: 'paladin', name: 'Retribution', icon: '☄️', every: 4, v: [50, 70, 95], col: ['#ffb02e', '#fff2c4', '#ff8a1a'], names: ['Orbs of Retribution', 'Orbs of the Crusade', 'Orbs of Final Judgement'],
    short: v => `strikes for ${v}% damage every 4 s`, text: v => `Every 4 seconds an orb flies at the enemy for ${v}% of your damage.` },
  lightorb: { cls: 'paladin', name: 'Light', icon: '☀️', every: 5, v: [130, 180, 240], col: ['#ffe27a', '#ffffff', '#ffe58a'], names: ['Orbs of Light', 'Orbs of the Dawn', 'Orbs of Eternal Grace'],
    short: v => `heals for ${v}% damage every 5 s`, text: v => `Every 5 seconds an orb heals the most hurt hero for ${v}% of your damage.` },
  aegis: { cls: 'paladin', name: 'Sanctuary', icon: '💠', v: [11, 9, 7], col: ['#e9edf5', '#c9a13f', '#ffffff'], names: ['Orbs of Sanctuary', 'Orbs of the Bulwark', 'Orbs of Divine Refusal'],
    short: v => `blocks a hit every ${v} s`, text: v => `Each orb bursts to block one hit on you completely. A new orb appears every ${v} seconds, up to three. In duels and brawls an orb blocks half of a hit.` },
  valororb: { cls: 'paladin', name: 'Valor', icon: '⚔️', every: 10, v: [20, 28, 38], col: ['#d84a3a', '#ffe0b0', '#ff7a4a'], names: ['Orbs of Valor', 'Orbs of the Champion', 'Orbs of the Unconquered'],
    short: v => `top hero deals +${v}% for 6 s every 10 s`, text: v => `Every 10 seconds an orb flies to the hero who has dealt the most damage: they deal ${v}% more damage for 6 seconds.` },
  purgeorb: { cls: 'paladin', name: 'Purity', icon: '✨', every: 6, v: [90, 125, 165], col: ['#5fd8b8', '#ffffff', '#9fffe8'], names: ['Orbs of Purity', 'Orbs of the Cleansing Light', 'Orbs of the Untouched'],
    short: v => `cleanses and heals for ${v}% damage every 6 s`, text: v => `Every 6 seconds an orb cleanses a hero of poison and curses (or finds the most hurt one) and heals them for ${v}% of your damage.` },
  // shaman: totems planted beside the hero
  stream: { cls: 'shaman', name: 'Healing Stream', icon: '💧', every: 4, v: [45, 62, 85], col: ['#7a5a3c', '#3fa8d8', '#58d8ff'], names: ['Healing Stream Totem', 'Spring of Life Totem', 'Totem of the First Rain'],
    short: v => `heals three for ${v}% damage every 4 s`, text: v => `Every 4 seconds its water heals the three most hurt heroes for ${v}% of your damage.` },
  magma: { cls: 'shaman', name: 'Magma', icon: '🌋', every: 3, v: [38, 52, 70], col: ['#4a3430', '#ff7a1a', '#ff5a1f'], names: ['Magma Totem', 'Volcano Totem', 'Totem of the Molten Heart'],
    short: v => `burns for ${v}% damage every 3 s`, text: v => `Every 3 seconds it spits lava at the enemy for ${v}% of your damage.` },
  stoneskin: { cls: 'shaman', name: 'Stoneskin', icon: '🪨', every: 1, v: [4, 6, 8], col: ['#7d7f86', '#b9a06a', '#d8c48a'], names: ['Stoneskin Totem', 'Mountain King Totem', 'Totem of the World Pillar'],
    short: v => `raid takes ${v}% less damage`, text: v => `The whole raid takes ${v}% less damage.` },
  windfury: { cls: 'shaman', name: 'Windfury', icon: '🌪️', every: 1, v: [8, 11, 15], col: ['#6a7f78', '#d8f2ea', '#8fffe0'], names: ['Windfury Totem', 'Hurricane Totem', 'Totem of the Storm Mother'],
    short: v => `raid: ${v}% chance to strike twice`, text: v => `Every hero in the raid has a ${v}% chance to strike twice with each attack.` },
  tide: { cls: 'shaman', name: 'Tide', icon: '🌊', every: 1, v: [8, 11, 15], col: ['#2f5a7a', '#7fe0ff', '#58c8ff'], names: ['Tide Totem', 'Moontide Totem', 'Totem of the Deep Ocean'],
    short: v => `raid skills recharge ${v}% faster`, text: v => `Every hero in the raid has their skills recharge ${v}% faster.` },
  ancestral: { cls: 'shaman', name: 'Ancestral', icon: '👻', v: [20, 30, 40], col: ['#5a4a6a', '#e8e0ff', '#b8a8ff'], names: ['Ancestral Totem', 'Totem of the Old Ones', 'Totem of the First Ancestors'],
    short: v => `once a fight saves a falling hero (${v}% health)`, text: v => `Once in each boss fight, when a hero would fall, the ancestors bring them back with ${v}% of their health.` },
  // warlock: demons that stand by their master
  imp: { cls: 'warlock', name: 'Imp', icon: '👿', every: 2, v: [26, 36, 48], col: ['#c0451f', '#ffb84a', '#ff7a1a'], names: ['Cackling Imp', 'Emberhide Imp', 'Imp Overlord'],
    short: v => `firebolt for ${v}% damage every 2 s`, text: v => `It throws a firebolt every 2 seconds for ${v}% of your damage.` },
  voidwalker: { cls: 'warlock', name: 'Voidwalker', icon: '👤', every: 5, v: [12, 16, 21], col: ['#2f2f7a', '#7f8fff', '#6f7fff'], names: ['Voidwalker', 'Abyssal Voidwalker', 'Lord of the Void'],
    short: v => `takes ${v}% of your damage for you`, text: v => `It throws itself in the way: you take ${v}% less damage. Every 5 seconds it also strikes the enemy for 30% of your damage.` },
  felhound: { cls: 'warlock', name: 'Felhound', icon: '🐕', every: 4, run: true, v: [38, 52, 68], col: ['#7a2430', '#3fd04a', '#7dff5a'], names: ['Felhound', 'Spellbane Felhound', 'Felhound Alpha'],
    short: v => `bites for ${v}% damage every 4 s, skills sooner`, text: v => `It runs at the enemy and bites every 4 seconds for ${v}% of your damage. Each bite makes your skills ready ${Math.min(0.5, v * 0.013).toFixed(1)} seconds sooner.` },
  doomguard: { cls: 'warlock', name: 'Doomguard', icon: '👹', every: 8, v: [108, 150, 200], col: ['#6a2a22', '#2a1512', '#ff4a1a'], names: ['Doomguard', 'Doomguard Champion', 'Lord of the Burning Pit'],
    short: v => `hits for ${v}% damage every 8 s`, text: v => `Every 8 seconds it hurls a ball of doom for ${v}% of your damage.` },
  bats: { cls: 'warlock', name: 'Bats', icon: '🦇', every: 3, v: [16, 22, 30], col: ['#3a2a3a', '#c06a8a', '#ff4a7a'], names: ['Brood of Bats', 'Bloodwing Brood', 'Brood of the Night Mother'],
    short: v => `up to 3 bats bite for ${v}% each every 3 s`, text: v => `A bat bites the enemy every 3 seconds for ${v}% of your damage. Every 6 seconds of a fight another bat joins, up to three.` },
  eye: { cls: 'warlock', name: 'Abyssal Eye', icon: '👁️', every: 6, v: [50, 70, 92], col: ['#4a1f5a', '#ffd84a', '#c84aff'], names: ['Abyssal Eye', 'Eye of the Deep Dark', 'Eye That Never Closes'],
    short: v => `beam for ${v}% every 6 s, more on a weak enemy`, text: v => `Every 6 seconds it fires a beam for ${v}% of your damage. The less health the enemy has left, the harder it hits: up to twice as hard.` },
  // hunter: beasts that run in and fight
  saber: { cls: 'hunter', name: 'Sabretooth', icon: '🐅', every: 2, run: true, v: [27, 37, 49], col: ['#c98a3a', '#f3e2c0', '#ffd35a'], names: ['Sabretooth', 'Frostfang Sabretooth', 'Ghost of the High Peaks'],
    short: v => `bites for ${v}% damage every 2 s`, text: v => `It runs at the enemy and bites every 2 seconds for ${v}% of your damage, with 15% more chance to crit.` },
  boar: { cls: 'hunter', name: 'Warboar', icon: '🐗', every: 7, run: true, v: [75, 105, 140], col: ['#5a4434', '#a88a6a', '#ff8a3a'], names: ['Ironhide Warboar', 'Earthbreaker Warboar', 'Tusk of the World'],
    short: v => `charges for ${v}% damage every 7 s`, text: v => `Every 7 seconds it charges the enemy for ${v}% of your damage, and the enemy deals 10% less damage for 4 seconds.` },
  scorpion: { cls: 'hunter', name: 'Scorpion', icon: '🦂', every: 6, run: true, v: [17, 23, 31], col: ['#8a6a2a', '#3a2c18', '#9fe03a'], names: ['Dune Scorpion', 'Deathstalker Scorpion', 'Scorpion Emperor'],
    short: v => `venom for ${v}% damage a second`, text: v => `It stings the enemy every 6 seconds. The venom does ${v}% of your damage every second.` },
  eagle: { cls: 'hunter', name: 'Great Eagle', icon: '🦅', every: 6, run: true, v: [60, 83, 110], col: ['#5f4026', '#f4f1e8', '#ffe58a'], names: ['Great Eagle', 'Stormwing Eagle', 'King of the Skies'],
    short: v => `swoops for ${v}% damage every 6 s, marks`, text: v => `Every 6 seconds it swoops at the enemy for ${v}% of your damage, and the enemy takes 4% more damage from everyone for 3 seconds.` },
  panther: { cls: 'hunter', name: 'Shadow Panther', icon: '🐆', every: 4, run: true, v: [50, 68, 90], col: ['#2a2630', '#8a7fa8', '#b48aff'], names: ['Shadow Panther', 'Nightstalker Panther', 'Queen of the Moonless Night'],
    short: v => `pounces for ${v}% every 4 s, sure crits early`, text: v => `It runs at the enemy and pounces every 4 seconds for ${v}% of your damage. While the enemy has more than 70% of its health, every pounce is a critical hit.` },
  spider: { cls: 'hunter', name: 'Giant Spider', icon: '🕷️', every: 8, run: true, v: [66, 92, 122], col: ['#3a2a20', '#d8c8a8', '#9fe04a'], names: ['Giant Spider', 'Webweaver Spider', 'Matriarch of the Deep Web'],
    short: v => `bites for ${v}% every 8 s, webs the enemy`, text: v => `Every 8 seconds it bites the enemy for ${v}% of your damage and webs it: its attacks deal 25% less damage for 3 seconds.` },
  // rogue: what the blades are dipped in
  deadly: { cls: 'rogue', name: 'Deadly Poison', icon: '🧪', every: 2, v: [25, 35, 46], col: ['#4fae2a', '#c8ff8a', '#7fe03a'], names: ['Deadly Poison', 'Widowmaker Poison', 'Kiss of the Basilisk'],
    short: v => `${v}% damage every 2 s`, text: v => `The enemy is poisoned for the whole fight: ${v}% of your damage every 2 seconds.` },
  crippling: { cls: 'rogue', name: 'Crippling Poison', icon: '🕸️', v: [6, 9, 12], col: ['#3f8fb0', '#c4f2ff', '#6fd8ff'], names: ['Crippling Poison', 'Marrowchill Poison', 'Stillness of the Grave'],
    short: v => `enemy deals ${v}% less damage`, text: v => `Your hits weaken the enemy: it deals ${v}% less damage to everyone.` },
  leeching: { cls: 'rogue', name: 'Leeching Poison', icon: '🩸', v: [5, 7, 10], col: ['#a01c30', '#ff9aa8', '#ff3b5c'], names: ['Leeching Poison', 'Bloodlord\'s Poison', 'Crimson Thirst'],
    short: v => `heals you for ${v}% of your damage`, text: v => `You are healed for ${v}% of the damage you do.` },
  volatile: { cls: 'rogue', name: 'Volatile Poison', icon: '💥', v: [18, 25, 34], col: ['#e08a1a', '#fff2a8', '#ffb02e'], names: ['Volatile Poison', 'Dragonbile Poison', 'Bottled Cataclysm'],
    short: v => `crits explode for ${v}% more`, text: v => `Your critical hits explode for another ${v}% of their damage.` },
  quicksilver: { cls: 'rogue', name: 'Quicksilver Poison', icon: '⚗️', v: [16, 22, 30], col: ['#8a96a8', '#f2f6ff', '#c8e0ff'], names: ['Quicksilver Poison', 'Mercurial Poison', 'Essence of the Fleeting Hour'],
    short: v => `each hit: skills ${v / 100} s sooner`, text: v => `Every hit you land makes your skills ready ${v / 100} seconds sooner.` },
  corrosive: { cls: 'rogue', name: 'Corrosive Poison', icon: '☣️', v: [2, 2.8, 3.6], col: ['#6a8a2a', '#e8ff7a', '#c8ff3a'], names: ['Corrosive Poison', 'Bonemelt Poison', 'Tears of the Rot King'],
    short: v => `your hits +${v}% per hit, up to 5`, text: v => `Each hit eats into the enemy: your hits on it deal ${v}% more for every hit before, up to five (${Math.round(v * 5)}% more). It wears off 5 seconds after your last hit.` },
  // priest: angels behind the hero
  mercy: { cls: 'priest', name: 'Mercy', icon: '👼', every: 5, v: [110, 150, 200], col: ['#fff6dc', '#ffe27a', '#7dffa8'], names: ['Angel of Mercy', 'Seraph of Mercy', 'Archangel of Mercy'],
    short: v => `heals for ${v}% damage every 5 s`, text: v => `Every 5 seconds it heals the most hurt hero for ${v}% of your damage.` },
  guardian: { cls: 'priest', name: 'Protection', icon: '🕊️', every: 8, v: [210, 285, 380], col: ['#dfeaff', '#7fb0ff', '#8fc8ff'], names: ['Guardian Angel', 'Guardian Seraph', 'Guardian Archangel'],
    short: v => `shield of ${v}% damage every 8 s`, text: v => `Every 8 seconds it shields the most hurt hero for ${v}% of your damage.` },
  vengeance: { cls: 'priest', name: 'Vengeance', icon: '⚖️', every: 5, v: [66, 92, 122], col: ['#fff0c8', '#ff9a2e', '#ffc84a'], names: ['Angel of Vengeance', 'Seraph of Vengeance', 'Archangel of Vengeance'],
    short: v => `smites for ${v}% damage every 5 s`, text: v => `Every 5 seconds it smites the enemy for ${v}% of your damage.` },
  fallen: { cls: 'priest', name: 'Fallen', icon: '🌑', every: 6, v: [58, 80, 106], col: ['#3a2f4f', '#8a5ac9', '#c06aff'], names: ['Fallen Angel', 'Fallen Seraph', 'Fallen Archangel'],
    short: v => `drains ${v}% damage every 6 s`, text: v => `Every 6 seconds it drains the enemy for ${v}% of your damage and heals the most hurt hero for the same amount.` },
  hope: { cls: 'priest', name: 'Hope', icon: '🌟', every: 10, v: [28, 38, 50], col: ['#fff8e8', '#ffc8e8', '#ffb8e8'], names: ['Angel of Hope', 'Seraph of Hope', 'Archangel of Hope'],
    short: v => `heals the raid for ${v}% damage every 10 s`, text: v => `Every 10 seconds it sings: every hero is healed for ${v}% of your damage.` },
  grace: { cls: 'priest', name: 'Grace', icon: '💫', every: 10, v: [14, 19, 25], col: ['#f0f4ff', '#a8d8ff', '#c8f0ff'], names: ['Angel of Grace', 'Seraph of Grace', 'Archangel of Grace'],
    short: v => `shields a hero near death (${v}% health)`, text: v => `When a hero falls below 30% health it dives in and shields them for ${v}% of their health. It can do it again 10 seconds later.` },
  // mage: elementals that cast along
  fireel: { cls: 'mage', name: 'Fire', icon: '🔥', every: 5, v: [45, 62, 82], col: ['#ff6a1a', '#ffd86a', '#ff7a1a'], names: ['Fire Elemental', 'Inferno Elemental', 'Heart of the Sun'],
    short: v => `fireball for ${v}% damage every 5 s, burns`, text: v => `Every 5 seconds it throws a fireball for ${v}% of your damage, which burns for a third of that again over 3 seconds.` },
  frostel: { cls: 'mage', name: 'Frost', icon: '❄️', every: 6, v: [58, 80, 106], col: ['#7fd0f0', '#ffffff', '#8ff0ff'], names: ['Frost Elemental', 'Blizzard Elemental', 'Soul of Winter'],
    short: v => `ice lance for ${v}% damage every 6 s, shields you`, text: v => `Every 6 seconds it throws an ice lance for ${v}% of your damage, and its cold shields you for as much.` },
  stormel: { cls: 'mage', name: 'Storm', icon: '⚡', every: 5, haste: [1.6, 2.2, 3], v: [36, 50, 66], col: ['#5a6a9a', '#dfe8ff', '#7fa8ff'], names: ['Storm Elemental', 'Tempest Elemental', 'Eye of the Storm'],
    short: (v, h) => `lightning for ${v}% damage every 5 s, +${h}% Haste`, text: (v, h) => `Every 5 seconds it strikes with lightning for ${v}% of your damage. Your skills also recharge ${h}% faster (Haste).` },
  arcaneel: { cls: 'mage', name: 'Arcane', icon: '🔮', v: [22, 17, 13], col: ['#a04ad8', '#ffc8ff', '#ff6ae0'], names: ['Arcane Elemental', 'Astral Elemental', 'Mind of the Cosmos'],
    short: v => `a skill ready at once every ${v} s`, text: v => `Every ${v} seconds it makes the skill you have to wait longest for ready at once.` },
  earthel: { cls: 'mage', name: 'Earth', icon: '⛰️', every: 6, v: [20, 28, 38], col: ['#6a5a40', '#c8b48a', '#e0b85a'], names: ['Earth Elemental', 'Mountain Elemental', 'Heart of the Mountain'],
    short: v => `stone wall: a hurt hero takes ${v}% less for 4 s`, text: v => `Every 6 seconds it raises a wall of stone before the most hurt hero: they take ${v}% less damage for 4 seconds.` },
  voidel: { cls: 'mage', name: 'Void', icon: '🌀', every: 9, v: [32, 44, 58], col: ['#2a1f4a', '#9f7fff', '#7f5aff'], names: ['Void Elemental', 'Rift Elemental', 'Maw of the Endless Void'],
    short: v => `rift: hits repeat for ${v}%, 3 s of 9`, text: v => `Every 9 seconds it tears open a rift for 3 seconds: everything you hit is hit again for ${v}% of the damage.` },
  // druid: the animal it turns into instead of a cat
  bear: { cls: 'druid', name: 'Bear', icon: '🐻', v: [16, 22, 29], col: ['#6a4a30', '#b08a60', '#ffb45a'], names: ['Form of the Bear', 'Form of the Cave Bear', 'Form of the Great Bear'],
    short: v => `bear: ${v}% less damage taken, heals`, text: v => `You turn into a bear instead of a cat. As a bear you take ${v}% less damage, and every attack heals you for 2% of your health.` },
  owlbear: { cls: 'druid', name: 'Owlbear', icon: '🦉', v: [22, 30, 40], col: ['#5a5f8a', '#c8d4f2', '#9fb8ff'], names: ['Form of the Owlbear', 'Form of the Moonfeather', 'Form of the Eclipse'],
    short: v => `owlbear: attacks add ${v}% moonfire`, text: v => `You turn into an owlbear instead of a cat. Every attack as an owlbear also calls down moonfire for ${v}% of your damage.` },
  stag: { cls: 'druid', name: 'Stag', icon: '🦌', v: [55, 75, 100], col: ['#8a6a48', '#f0e2c8', '#8fff9a'], names: ['Form of the Stag', 'Form of the Silver Stag', 'Form of the Forest King'],
    short: v => `stag: attacks heal for ${v}% damage`, text: v => `You turn into a stag instead of a cat. Every attack as a stag heals the most hurt hero for ${v}% of your damage.` },
  raptor: { cls: 'druid', name: 'Raptor', icon: '🦖', v: [20, 28, 37], col: ['#3f7a4a', '#d8c45a', '#c8ff4a'], names: ['Form of the Raptor', 'Form of the Swiftclaw', 'Form of the Primal Terror'],
    short: v => `raptor: attacks ${v}% faster`, text: v => `You turn into a raptor instead of a cat. As a raptor you attack ${v}% faster.` },
  wolfform: { cls: 'druid', name: 'Wolf', icon: '🐺', v: [25, 33, 44], col: ['#6a6a72', '#d8d8e0', '#8fd8ff'], names: ['Form of the Wolf', 'Form of the Winter Wolf', 'Form of the Pack Mother'],
    short: v => `wolf: ${v}% chance to call the pack`, text: v => `You turn into a wolf instead of a cat. Every attack as a wolf has a ${v}% chance to call two spirit wolves that bite for 50% of your damage each.` },
  boarform: { cls: 'druid', name: 'Boar', icon: '🐗', v: [12, 17, 23], col: ['#5a3a2a', '#c8a080', '#ff8a4a'], names: ['Form of the Boar', 'Form of the Bristleback', 'Form of the Thunder Tusk'],
    short: v => `boar: +${v}% damage, 10% less taken`, text: v => `You turn into a boar instead of a cat. As a boar you deal ${v}% more damage and take 10% less.` },
};
const SPECIAL_KINDS = Object.keys(SPECIAL_DATA), specialsOf = cls => SPECIAL_KINDS.filter(k => SPECIAL_DATA[k].cls === cls);
// What a special item does: { type, cls, v, every, run, haste, text, short, col, icon, word, n }, or null for anything else.
function specialBuff(it) {
  const S = it && it.slot === 'special' && SPECIAL_DATA[it.type], i = S ? SPECIAL_RAR.indexOf(it.rarity) : -1; if (i < 0) return null;
  const v = specVal(S.v, i), haste = S.haste ? specVal(S.haste, i) : 0;
  return { type: it.type, cls: S.cls, v, every: S.every || 0, run: !!S.run, haste, text: S.text(v, haste), short: S.short(v, haste), col: S.col[2], icon: S.icon, word: SPECIAL_CLASS[S.cls].word, name: S.name, n: Math.max(1, i - 1) };
}
function makeSpecial(type, rarity) {   // as with a pet, only a rarer one replaces a worn one by itself
  const S = SPECIAL_DATA[type], r = SPECIAL_RAR.includes(rarity) ? rarity : 'epic', n = SPECIAL_ILVL[r];
  return { name: specName(S, SPECIAL_RAR.indexOf(r)), slot: 'special', type, rarity: r, power: n, ilvl: n, stats: {}, classes: [S.cls], icon: S.icon, style: 0 };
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
// For armour the three places are three lines of design: plain, then two that change the silhouette (see heroart.js);
// a fourth name (place 3) wears the plain line again (style % 3). Every weapon type has as many names per list as the
// others (reshapeWeapon in game.js swaps names by place), and a new name only ever goes at the end of a list, so the
// places, and the looks, of the items players own stay the same.
const WEAPON_NAMES = {
  sword:  [['Shortsword', 'Scimitar', 'Broadsword', 'Rapier', 'Leafblade'], ['Runeblade', 'Flamberge', 'Rendblade'], ['Kingsblade', 'Soulreaver', 'Heavenfall']],
  axe:    [['Hatchet', 'Battleaxe', 'Twinaxe', 'Cleaver', 'Bearded Axe'], ['Moonaxe', 'Reaver', 'Gloomhewer'], ['Worldsplitter', 'Doomaxe', 'Skyrender']],
  mace:   [['Cudgel', 'Warhammer', 'Flanged Mace', 'Morningstar', 'War Pick'], ['Great Maul', 'Scepter', 'Censer'], ['Earthshaker', 'Sunmace', 'Skybreaker']],
  dagger: [['Dirk', 'Kris', 'Sickle', 'Stiletto', 'Sai'], ['Serpent Fang', 'Splitblade', 'Veilpiercer'], ['Glass Shard', 'Moonblade', 'Duskfang']],
  staff:  [['Staff', 'Crook', 'Forked Staff', 'Totem', 'Ringstaff'], ['Moonstaff', 'Lantern Staff', 'Serpent Staff'], ['Starcaller', 'Sunspire', 'Worldroot']],
  bow:    [['Shortbow', 'Longbow', 'Recurve Bow', 'Horn Bow', 'Antler Bow'], ['Wingbow', 'Thornbow', 'Hawkbow'], ['Starbow', 'Wyrmbow', 'Eclipse Bow']],
};
const ARMOR_NAMES = {
  plate: {
    head:  [['Greathelm', 'Horned Helm', 'Crested Helm', 'Ironhelm'], ['Warhelm', 'Dreadhorn Helm', 'Winged Helm', 'Rampart Helm'], ['Warcrown', 'Demonhorn Helm', 'Valkyrie Helm', 'Bulwark Crown']],
    shoulders: [['Pauldrons', 'Spiked Pauldrons', 'Fur Pauldrons', 'Iron Pauldrons'], ['War Pauldrons', 'Dreadspike Pauldrons', 'Warlord Mantle', 'Rampart Pauldrons'], ['Titan Pauldrons', 'Demonspike Pauldrons', 'Mantle of Kings', 'Bulwark Pauldrons']],
    gloves: [['Gauntlets', 'Studded Gauntlets', 'Banded Gauntlets', 'Iron Gauntlets'], ['War Gauntlets', 'Crusher Gauntlets', 'Oath Gauntlets', 'Rampart Gauntlets'], ['Titan Grips', 'Worldbreaker Fists', 'Hands of Kings', 'Bulwark Grips']],
    belt:  [['Girdle', 'Studded Girdle', 'Pouched Girdle', 'Iron Belt'], ['War Girdle', 'Champion Girdle', 'Siege Belt', 'Rampart Girdle'], ['Titan Girdle', 'Girdle of Might', 'Kingsguard Belt', 'Bulwark Girdle']],
    chest: [['Breastplate', 'Battle Tabard', 'Mantled Cuirass', 'Cuirass'], ['Warplate', 'Crusader Tabard', 'Warlord Mantle', 'Rampart Plate'], ['Dragonplate', 'Oathkeeper Tabard', 'Winged Warplate', 'Bulwark Plate']],
    legs:  [['Legplates', 'Tassets', 'Greaves', 'Iron Legguards'], ['Warlegs', 'War Tassets', 'Spiked Greaves', 'Rampart Legplates'], ['Titan Legplates', 'Kingsguard Tassets', 'Titanstride Greaves', 'Bulwark Legplates']] },
  mail: {   // no class wears mail since Dec 2026: the names are kept to turn old pieces into plate or leather (reshapeArmor in game.js)
    head:  [['Coif', 'Pointed Helm', 'Wolf Pelt'], ['War Coif', 'Plumed Helm', 'Dire Wolf Headdress'], ['Skycaller Coif', 'Spire Helm', 'Alpha Headdress']],
    shoulders: [['Spaulders', 'Fanged Spaulders', 'Pelt Spaulders'], ['Scale Spaulders', 'Tusked Spaulders', 'Beastlord Mantle'], ['Dragonscale Spaulders', 'Wyrmfang Spaulders', 'Mantle of the Pack']],
    gloves: [['Chain Gloves', 'Studded Grips', 'Banded Grips'], ['Scale Gloves', 'Stormgrips', 'Beast Grips'], ['Dragonscale Grips', 'Skyfury Grips', 'Grips of the Wilds']],
    belt:  [['Chain Belt', 'Studded Belt', 'Pouched Belt'], ['Scale Belt', 'Totem Belt', 'Quiver Belt'], ['Dragonscale Belt', 'Stormbinder Belt', 'Belt of the Wilds']],
    chest: [['Hauberk', 'Mail Tabard', 'Fur-Trimmed Mail'], ['Scale Hauberk', 'Champion Tabard', 'Beastlord Mantle'], ['Dragonscale Hauberk', 'Farstrider Tabard', 'Winged Hauberk']],
    legs:  [['Chain Leggings', 'Chain Kilt', 'Chain Greaves'], ['Scale Leggings', 'War Kilt', 'Scale Greaves'], ['Dragonscale Leggings', 'Kilt of the Wilds', 'Windrunner Greaves']] },
  leather: {
    head:  [['Headguard', 'Tricorn', 'Bandana', 'Scout Headguard'], ['Stalker Headguard', 'Plumed Tricorn', 'Assassin Bandana', 'Prowler Headguard'], ['Mask of the Wilds', 'Corsair Tricorn', 'Windtail Bandana', 'Duskwalker Mask']],
    shoulders: [['Shoulderpads', 'Barbed Pads', 'Fur Shoulders', 'Scout Pads'], ['Stalker Pads', 'Bladed Pads', 'Beastmantle', 'Prowler Pads'], ['Shadowskin Pads', 'Pads of Blades', 'Mantle of the Wilds', 'Duskwalker Pads']],
    gloves: [['Leather Gloves', 'Studded Gloves', 'Wrapped Gloves', 'Scout Gloves'], ['Stalker Gloves', 'Cutthroat Gloves', 'Clawed Gloves', 'Prowler Gloves'], ['Shadowskin Gloves', 'Gloves of Blades', 'Wildclaw Gloves', 'Duskwalker Gloves']],
    belt:  [['Leather Belt', 'Studded Belt', 'Pouched Belt', 'Scout Belt'], ['Stalker Belt', 'Duelist Belt', 'Smuggler Belt', 'Prowler Belt'], ['Shadowstep Belt', 'Belt of Blades', 'Belt of the Hunt', 'Duskwalker Belt']],
    chest: [['Jerkin', 'Leather Tabard', 'Fur Vest', 'Scout Jerkin'], ['Nightjerkin', 'Duelist Tabard', 'Beastmantle', 'Prowler Jerkin'], ['Shadowskin Jerkin', 'Tabard of Blades', 'Winged Jerkin', 'Duskwalker Jerkin']],
    legs:  [['Breeches', 'Leather Kilt', 'Riding Boots', 'Scout Breeches'], ['Stalker Breeches', 'Duelist Kilt', 'Strider Boots', 'Prowler Breeches'], ['Shadowstep Breeches', 'Kilt of Blades', 'Swiftwind Boots', 'Duskwalker Breeches']] },
  cloth: {
    head:  [['Cowl', 'Circlet', 'Deep Hood', 'Acolyte Cowl'], ['Mystic Cowl', 'Tiara', 'Runed Hood', 'Arcanist Cowl'], ['Cowl of Ages', 'Floating Crown', 'Hood of Whispers', 'Eventide Cowl']],
    shoulders: [['Shoulder Wraps', 'Pointed Mantle', 'Feathered Mantle', 'Acolyte Mantle'], ['Mystic Mantle', 'Runed Spires', 'Archmantle', 'Arcanist Mantle'], ['Mantle of Ages', 'Spires of Stars', 'Mantle of Whispers', 'Eventide Mantle']],
    gloves: [['Cloth Gloves', 'Runed Gloves', 'Wrapped Gloves', 'Acolyte Gloves'], ['Mystic Gloves', 'Spellgrips', 'Seer Wraps', 'Arcanist Gloves'], ['Gloves of Ages', 'Grips of Stars', 'Hands of Whispers', 'Eventide Gloves']],
    belt:  [['Sash', 'Corded Sash', 'Pouched Sash', 'Acolyte Sash'], ['Mystic Sash', 'Runed Cord', 'Reagent Belt', 'Arcanist Sash'], ['Sash of Ages', 'Cord of Stars', 'Belt of Whispers', 'Eventide Sash']],
    chest: [['Robe', 'Stole Robe', 'Mantled Robe', 'Acolyte Robe'], ['Mystic Robe', 'Runed Stole', 'Archmantle', 'Arcanist Robe'], ['Robe of Ages', 'Stole of Stars', 'Winged Vestment', 'Eventide Robe']],
    legs:  [['Trousers', 'Split Skirt', 'Layered Skirt', 'Acolyte Trousers'], ['Mystic Trousers', 'Runed Skirt', 'Tiered Robes', 'Arcanist Trousers'], ['Trousers of Ages', 'Skirt of Stars', 'Cascade Robes', 'Eventide Trousers']] },
};
const TRINKETS = [['Idol', 'Amulet', 'Fang', 'Coin', 'Feather'], ['Star Charm', 'Watching Eye', 'Crescent', 'Hourglass'], ['Ringed Orb', 'Sunstone', 'Soulstones', 'Prism']];
const RINGS = [['Band', 'Signet', 'Loop', 'Twinband'], ['Seal', 'Gemmed Ring', 'Coil', 'Triad Ring'], ['Kingsring', 'Eye Ring', 'Eternal Band', 'Oathring']];
// a cloak's fourth name (place 3) wears the plain line (3 % 3 = 0), like the first
const CLOAKS = [['Cloak', 'Tattered Cape', 'Short Cape', 'Riding Cloak'], ['Drape', 'Battle Cape', 'Shroud', 'Gilded Cloak'], ['Great Cloak', 'Cape of Tails', 'Mantle Cloak', 'Sovereign Cloak']];

// ───────────────────────── skills ─────────────────────────
// Every class has seven skills and uses two at a time (a hero's d.skills holds their ids). The first two are known
// from the start; each of the others unlocks at a level (SKILL_UNLOCKS). In Season 1 no item teaches a skill.
// cd = seconds between uses. stat = what the skill grows with: 'main' is the class's damage stat, then 'sta'
// (Stamina), 'crit' and 'haste'. kind is what it mostly does, which is also how it behaves in a duel.
// What each one does in a fight is in game.js (CAST), under the same id.
const SKILL_UNLOCKS = [1, 1, 5, 12, 20, 30, 40];
const SK = (id, name, cd, stat, kind, text) => ({ id, name, cd, stat, kind, text });
const SKILLS = {
  warrior: [
    SK('wall', 'Shield Wall', 14, 'sta', 'def', 'Takes 60% less damage and holds the boss on you for 6 seconds, then slams it for 12% of your health.'),
    SK('mortal', 'Mortal Strike', 9, 'main', 'dmg', 'One heavy blow for 3.2 times your damage.'),
    SK('clap', 'Thunder Clap', 12, 'main', 'dmg', 'Hits the boss and weakens it: its swings do 25% less for 6 seconds.'),
    SK('rally', 'Rallying Cry', 22, 'sta', 'def', 'Shields every hero for 8% of your health for 8 seconds.'),
    SK('execute', 'Execute', 10, 'crit', 'dmg', 'A finishing blow that grows with your Crit, and hits twice as hard once the boss is below 30% health.'),
    SK('bladestorm', 'Bladestorm', 18, 'haste', 'dmg', 'Eight fast hits in two seconds. Haste adds more.'),
    SK('avatar', 'Avatar of War', 30, 'main', 'buff', 'For 10 seconds you deal double damage and take 50% less.'),
  ],
  paladin: [
    SK('hands', 'Lay on Hands', 16, 'sta', 'heal', 'Heals the most hurt hero for 45% of your health and makes them immune for 4 seconds.'),
    SK('crusader', 'Crusader Strike', 8, 'main', 'dmg', 'Hits for 2.8 times your damage and heals you a little.'),
    SK('consecrate', 'Consecration', 12, 'main', 'dmg', 'Holy ground burns the boss for 8 seconds and heals you.'),
    SK('aura', 'Devotion Aura', 22, 'haste', 'def', 'The whole raid takes 35% less damage for 6 seconds. Haste makes it last longer.'),
    SK('hammer', 'Hammer of Justice', 24, 'main', 'dmg', 'Stuns the boss for 4 seconds: it takes 50% more damage from everyone.'),
    SK('wrath', 'Avenging Wrath', 18, 'crit', 'buff', 'For 10 seconds you deal 70% more damage and crit 30% more often.'),
    SK('kings', 'Guardian of Kings', 30, 'sta', 'heal', 'Every hero is immune for 4 seconds and healed for 25% of your health.'),
  ],
  hunter: [
    SK('rapid', 'Rapid Fire', 11, 'haste', 'dmg', 'Looses six arrows in one second. Haste adds more.'),
    SK('aimed', 'Aimed Shot', 9, 'crit', 'dmg', 'A careful shot for 2.6 times your damage with 30% more crit chance.'),
    SK('sting', 'Serpent Sting', 10, 'main', 'dmg', 'Poisons the boss for 10 seconds.'),
    SK('mark', "Hunter's Mark", 20, 'haste', 'buff', 'The boss takes 12% more damage from everyone for 8 seconds, on top of any other mark. Haste makes it last longer.'),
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
    SK('spirit', 'Guardian Spirit', 18, 'main', 'heal', 'The two most hurt heroes cannot die for 6 seconds and get a big heal.'),
    SK('hymn', 'Divine Hymn', 24, 'haste', 'heal', 'Heals the whole raid every second for 5 seconds. Haste adds more.'),
    SK('shadowform', 'Shadow Form', 20, 'main', 'dmg', 'The damage spec: while you use it you stop healing and your attacks hit 50% harder. Casts Mind Blast: 3.5 times your damage, then it burns.'),
  ],
  shaman: [
    SK('lust', 'Bloodlust', 30, 'haste', 'buff', 'The whole raid attacks 50% faster for 9 seconds. Haste makes it last longer. While the raid is still worn out from the last one, it is a Stormstrike instead.'),
    SK('bolt', 'Stormstrike', 8, 'main', 'dmg', 'A lightning-charged strike for 3 times your damage.'),
    SK('chainheal', 'Chain Heal', 11, 'main', 'heal', 'Heals the three most hurt heroes.'),
    SK('totem', 'Searing Totem', 16, 'haste', 'dmg', 'A totem burns the boss for 10 seconds. Haste makes it shoot faster.'),
    SK('chainbolt', 'Chain Lightning', 12, 'crit', 'dmg', 'Three arcs in a row, each with 20% more crit chance.'),
    SK('stormcaller', 'Stormcaller', 18, 'main', 'buff', 'For 10 seconds you deal two and a half times your damage.'),
    SK('link', 'Spirit Link', 32, 'sta', 'heal', 'Shares health across the raid: everyone is set to the raid\'s average, then healed for 15% of your health.'),
  ],
  mage: [
    SK('pyro', 'Pyroblast', 12, 'main', 'dmg', 'One enormous fireball for 4.5 times your damage.'),
    SK('frost', 'Frostbolt', 8, 'main', 'dmg', 'Hits for 2.4 times your damage and chills the boss: its swings do 25% less for 5 seconds.'),
    SK('missiles', 'Arcane Missiles', 10, 'haste', 'dmg', 'Five missiles in a row. Haste adds more.'),
    SK('barrier', 'Ice Barrier', 14, 'main', 'def', 'Shields you and the most hurt hero against damage for 10 seconds.'),
    SK('combust', 'Combustion', 20, 'crit', 'buff', 'For 10 seconds every hit is a critical hit.'),
    SK('meteor', 'Meteor', 22, 'main', 'dmg', 'Two seconds later a meteor lands for 9 times your damage.'),
    SK('warp', 'Time Warp', 40, 'haste', 'buff', 'Every other hero\'s skills are ready at once (but not another Time Warp), and the raid attacks 50% faster for 5 seconds.'),
  ],
  warlock: [
    SK('doom', 'Curse of Doom', 12, 'main', 'dmg', 'Burns the boss for 8 seconds and feeds you health.'),
    SK('sbolt', 'Shadow Bolt', 8, 'main', 'dmg', 'A bolt for 3 times your damage.'),
    SK('drain', 'Drain Life', 10, 'main', 'heal', 'Hits for 2.6 times your damage and heals you for as much.'),
    SK('tap', 'Life Tap', 12, 'sta', 'dmg', 'Spends 8% of your health to hit for 60% of your maximum health.'),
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
  return SKILLS[d.cls].map((S, i) => {
    const u = SKILL_UNLOCKS[i];
    return Object.assign({ n: i + 1, open: (d.level || 1) >= u, need: u > 1 ? 'Level ' + u : '' }, S);
  });
}
// The skills in use: two, or three with a full raid set (skillSlots). A pick that is not unlocked falls back to the automatic ones.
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
// fpet and gild only mean something to a beta founder (LEGACY): 0 shows the Founder's Fox and the old-gold shimmer.
const FOUNDER_LOOKS = { fpet: ['Shown', 'Hidden'], gild: ['On', 'Off'] };
const LOOK_FIELDS = [['skin', 8], ['hair', HAIR_STYLES.length], ['hairColor', HAIR_COLORS.length], ['beard', BEARDS.length],
  ['eyes', EYES.length], ['mark', MARKS.length], ['dye', DYES.length], ['helm', 2],
  ['build', BUILDS.length], ['height', HEIGHTS.length], ['face', FACES.length], ['feature', FEATURE_SIZES.length],
  ['acc', ACCESSORIES.length], ['accent', ACCENTS.length], ['pet', 9],
  ['head', HEAD_SIZES.length], ['jaw', JAWS.length], ['eyeShape', EYE_SHAPES.length], ['brows', BROWS.length], ['nose', NOSES.length],
  ['streak', HAIR_COLORS.length + 1], ['rags', RAGS.length], ['ragStyle', RAG_STYLES.length], ['feet', FEET.length],
  ['fpet', FOUNDER_LOOKS.fpet.length], ['gild', FOUNDER_LOOKS.gild.length]];
function defaultLook(race, body) {
  const R = RACES[race], fem = body === 1;
  return { body: fem ? 1 : 0, skin: 0, hair: fem ? R.fhair : R.hair, hairColor: R.hairColor, beard: fem ? 0 : R.beard || 0, eyes: R.eyes || 0, mark: 0, dye: 0, helm: 1,
    build: 0, height: 0, face: 0, feature: 0, acc: 0, accent: 0, pet: 0,
    head: 0, jaw: 0, eyeShape: 0, brows: 0, nose: 0, streak: 0, rags: 0, ragStyle: 0, feet: 0, fpet: 0, gild: 0 };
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
  acc: 24, accent: 20, pet: 16, head: 6, jaw: 8, eyeShape: 12, brows: 10, nose: 10, streak: 30, rags: 14, ragStyle: 12, feet: 8, fpet: 2, gild: 2 };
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

// ───────────────────────── enchants (Season 1) ─────────────────────────
// The last boss of a dungeon or a raid gives every hero in the fight elementals of its element (game.js elemDrops); the
// raids' last bosses give the rare Starheart and Voidheart too. Elementals belong to the viewer, like gold (d.elem).
// An enchant costs elementals and binds to one item: one enchant per item (it.ench); a new one takes the old one's place.
// The recipes are taught by last bosses, and one taught is known to everybody (store.ench in game.js); ENCH_START are
// known from the start. fx, in %: crit, cdmg, haste, speed, hit, armor, power as the extras on gear, main and hp as
// more of the main stat and of health. Minor and Greater enchants count towards the stat caps; Legendary ones go past them.
const ELEMENTALS = {
  fire: { name: 'Fire', color: FX.fire }, frost: { name: 'Frost', color: FX.frost }, holy: { name: 'Holy', color: FX.holy }, shadow: { name: 'Shadow', color: FX.shadow },
  arcane: { name: 'Arcane', color: FX.arcane }, venom: { name: 'Venom', color: FX.venom }, thunder: { name: 'Thunder', color: FX.thunder }, blood: { name: 'Blood', color: FX.blood },
  starheart: { name: 'Starheart', color: '#ffd84a', rare: true }, voidheart: { name: 'Voidheart', color: '#8f5cff', rare: true },
};
const ENCH_TIERS = { minor: { name: 'Minor', color: '#1eff00', lvl: 2 }, greater: { name: 'Greater', color: '#4aa3ff', lvl: 3 }, legendary: { name: 'Legendary', color: '#ff8000', lvl: 5 } };   // lvl: item levels it adds to its item
const ENCH_ON = { weapon: { name: 'Weapon', slots: ['weapon'] }, armor: { name: 'Armour', slots: ['head', 'shoulders', 'chest', 'legs', 'back', 'gloves', 'belt'] }, jewel: { name: 'Ring or trinket', slots: ['ring', 'trinket'] } };
const ENCHANTS = {
  emberglow: { name: 'Emberglow', tier: 'minor', el: 'fire', on: 'weapon', fx: { cdmg: 10 }, cost: { fire: 4 } },
  frostweave: { name: 'Frostweave', tier: 'minor', el: 'frost', on: 'armor', fx: { armor: 0.6 }, cost: { frost: 4 } },
  vigor: { name: 'Blessing of Vigor', tier: 'minor', el: 'holy', on: 'armor', fx: { hp: 2 }, cost: { holy: 4 } },
  nightstep: { name: 'Nightstep', tier: 'minor', el: 'shadow', on: 'armor', fx: { speed: 1 }, cost: { shadow: 4 } },
  focus: { name: 'Arcane Focus', tier: 'minor', el: 'arcane', on: 'jewel', fx: { haste: 1 }, cost: { arcane: 4 } },
  viper: { name: "Viper's Bite", tier: 'minor', el: 'venom', on: 'weapon', fx: { crit: 0.7 }, cost: { venom: 4 } },
  stormcharge: { name: 'Stormcharged', tier: 'minor', el: 'thunder', on: 'weapon', fx: { power: 1.2 }, cost: { thunder: 4 } },
  bloodbound: { name: 'Bloodbound', tier: 'minor', el: 'blood', on: 'jewel', fx: { main: 1.5 }, cost: { blood: 4 } },
  inferno: { name: 'Inferno Brand', tier: 'greater', el: 'fire', on: 'weapon', fx: { cdmg: 20, crit: 1 }, cost: { fire: 10, thunder: 5 } },
  glacial: { name: 'Glacial Bulwark', tier: 'greater', el: 'frost', on: 'armor', fx: { armor: 1.2, hp: 3 }, cost: { frost: 10, holy: 5 } },
  seraph: { name: "Seraph's Grace", tier: 'greater', el: 'holy', on: 'jewel', fx: { haste: 1.5, power: 1.5 }, cost: { holy: 10, arcane: 5 } },
  assassin: { name: "Assassin's Mark", tier: 'greater', el: 'shadow', on: 'weapon', fx: { crit: 1.2, hit: 0.5 }, cost: { shadow: 10, venom: 5 } },
  runic: { name: 'Runic Clarity', tier: 'greater', el: 'arcane', on: 'armor', fx: { power: 2, haste: 1 }, cost: { arcane: 10, frost: 5 } },
  plague: { name: 'Plaguebloom', tier: 'greater', el: 'venom', on: 'armor', fx: { main: 3 }, cost: { venom: 10, blood: 5 } },
  tempest: { name: 'Tempest Step', tier: 'greater', el: 'thunder', on: 'armor', fx: { speed: 2, crit: 0.5 }, cost: { thunder: 10, shadow: 5 } },
  crimson: { name: 'Crimson Fury', tier: 'greater', el: 'blood', on: 'weapon', fx: { main: 3, cdmg: 10 }, cost: { blood: 10, fire: 5 } },
  dragonstorm: { name: 'Heart of the Dragonstorm', tier: 'legendary', el: 'fire', on: 'weapon', fx: { main: 6, cdmg: 25, crit: 1.5 }, cost: { fire: 20, thunder: 12, starheart: 3 } },
  firstdawn: { name: 'Aegis of the First Dawn', tier: 'legendary', el: 'holy', on: 'armor', fx: { hp: 8, armor: 2 }, cost: { holy: 20, frost: 12, starheart: 3 } },
  voidwoven: { name: 'Voidwoven Mind', tier: 'legendary', el: 'shadow', on: 'jewel', fx: { haste: 3, power: 3, main: 3 }, cost: { shadow: 20, arcane: 12, voidheart: 2 } },
  eclipse: { name: 'Sanguine Eclipse', tier: 'legendary', el: 'blood', on: 'weapon', fx: { main: 5, hp: 5, crit: 1.5 }, cost: { blood: 20, shadow: 12, voidheart: 2, starheart: 2 } },
};
const ENCH_START = ['emberglow', 'frostweave', 'vigor'];
const enchFits = (E, it) => !!(E && it && ENCH_ON[E.on].slots.includes(it.slot));
const enchOf = it => { const E = it && it.ench && ENCHANTS[it.ench]; return enchFits(E, it) ? E : null; };
const enchColor = E => ELEMENTALS[E.el].color;
function enchParts(E, cls) {   // what it does, in words: ['+2% Crit Damage', ...]
  const st = cls && CLASSES[cls] ? CLASSES[cls].stat : '', f = E.fx, out = [];
  if (f.main) out.push(`+${f.main}% ${st ? STATS[st] : 'main stat'}`);
  if (f.hp) out.push(`+${f.hp}% Health`);
  if (f.crit) out.push(`+${f.crit}% Crit`);
  if (f.cdmg) out.push(`+${f.cdmg}% Crit Damage`);
  if (f.power) out.push(`+${f.power}% ${st ? powerName(st) : 'Attack or Spell Power'}`);
  if (f.speed) out.push(`+${f.speed}% ${st ? speedName(st) : 'Attack or Cast Speed'}`);
  if (f.haste) out.push(`+${f.haste}% Haste`);
  if (f.hit) out.push(`+${f.hit}% Hit`);
  if (f.armor) out.push(`+${f.armor}% Armour`);
  out.push(`+${ENCH_TIERS[E.tier].lvl} Item Level`);
  return out;
}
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

// ── shaded item art: weapons, trinkets and rings. Every part is filled with a light-to-dark gradient (lit from the upper
// left), has a darker rim so it reads small, and metal gets a bevel; the shapes and sizes are the old ones. ──
const w2rgb = c => { if (c[0] === '#') { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; } const m = c.match(/[\d.]+/g); return [+m[0], +m[1], +m[2]]; };
// lighten (k > 0) or darken (k < 0) a #rrggbb or rgb() colour
const w2shd = (c, k) => { const [r, g, b] = w2rgb(c), t = k < 0 ? 0 : 255, a = Math.abs(k); return `rgb(${Math.round(r + (t - r) * a)},${Math.round(g + (t - g) * a)},${Math.round(b + (t - b) * a)})`; };
const w2rgba = (c, a) => { const [r, g, b] = w2rgb(c); return `rgba(${r},${g},${b},${a})`; };
// a gradient from the lit side (x0, y0) to the shaded side (x1, y1)
const w2lit = (c, x0, y0, x1, y1, hi = 0.22, lo = -0.32) => { const L = ctx.createLinearGradient(x0, y0, x1, y1); L.addColorStop(0, w2shd(c, hi)); L.addColorStop(0.5, c); L.addColorStop(1, w2shd(c, lo)); return L; };
// a sphere-like fill: bright up-left, dark at the far edge
const w2glass = (c, x, y, r, hi = 0.5) => { const G = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.08, x, y, Math.max(r, 0.01) * 1.05); G.addColorStop(0, w2shd(c, hi)); G.addColorStop(0.5, c); G.addColorStop(1, w2shd(c, -0.42)); return G; };
const w2path = pts => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); };
const w2line = (pts, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; line(pts); };
const w2hi = (pts, a = 0.55, w = 0.6) => w2line(pts, `rgba(255,255,255,${a})`, w);
// Fill the path mk() builds: gradient g = [x0, y0, x1, y1], then (without glow) a shaded half right of o.ridge,
// a light bevel just inside the edge (o.bevel = its strength) and a darker rim.
function w2paint(mk, c, g, o) {
  o = o || {};
  mk(); ctx.fillStyle = w2lit(c, g[0], g[1], g[2], g[3], o.hi, o.lo); ctx.fill();
  const sb = ctx.shadowBlur; ctx.shadowBlur = 0;
  if (o.ridge !== undefined || o.bevel) {
    ctx.save(); mk(); ctx.clip();
    if (o.ridge !== undefined) { ctx.fillStyle = 'rgba(14,18,30,.2)'; ctx.fillRect(o.ridge, -140, 140, 280); }
    if (o.bevel) { mk(); ctx.lineJoin = 'round'; ctx.strokeStyle = `rgba(255,255,255,${o.bevel})`; ctx.lineWidth = o.bw || 1.8; ctx.stroke(); }
    ctx.restore();
  }
  mk(); ctx.lineJoin = 'round'; ctx.strokeStyle = o.rim || w2shd(c, -0.52); ctx.lineWidth = o.lw || 0.7; ctx.stroke();
  ctx.shadowBlur = sb;
}
// a round thing: a sphere with a rim
function w2ball(x, y, r, c, hi) {
  r = Math.max(0, r); ctx.fillStyle = w2glass(c, x, y, r, hi); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  const sb = ctx.shadowBlur; ctx.shadowBlur = 0; ctx.strokeStyle = w2shd(c, -0.58); ctx.lineWidth = Math.min(0.7, r * 0.3); ctx.stroke(); ctx.shadowBlur = sb;
}
// a stroked part (a branch, a bow limb, a hook): a dark edge under it, the colour, a thin lit streak on its left
function w2stroke(mk, c, w, hi = 0.3) {
  ctx.lineJoin = 'round'; mk(); ctx.strokeStyle = w2shd(c, -0.52); ctx.lineWidth = w + 1.1; ctx.stroke();
  const sb = ctx.shadowBlur; ctx.shadowBlur = 0;
  mk(); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke();
  if (hi) { ctx.save(); ctx.translate(-w * 0.22, -w * 0.08); mk(); ctx.strokeStyle = w2shd(c, hi); ctx.lineWidth = w * 0.32; ctx.stroke(); ctx.restore(); }
  ctx.shadowBlur = sb;
}
// a wooden shaft standing in the box: lit left side, a grain line on the dark side
function w2wood(x, y, w, h, c) {
  w2paint(() => { ctx.beginPath(); ctx.rect(x, y, w, h); }, c, [x, 0, x + w, 0], { hi: 0.18, lo: -0.38 });
  w2line([x + w * 0.68, y + 1.5, x + w * 0.68, y + h * 0.45, x + w * 0.6, y + h * 0.7, x + w * 0.68, y + h - 1.5], w2rgba('#1a0e06', 0.32), 0.45);
}
// a wrapped grip: cloth or leather wound round, the bands slanting
function w2grip(x, y, w, h, c) {
  const mk = () => { ctx.beginPath(); ctx.rect(x, y, w, h); };
  w2paint(mk, c, [x, 0, x + w, 0], { hi: 0.2, lo: -0.4 });
  ctx.save(); mk(); ctx.clip(); ctx.strokeStyle = w2shd(c, -0.5); ctx.lineWidth = 0.5;
  for (let yy = y + 1.3; yy < y + h + 1; yy += 1.7) { ctx.beginPath(); ctx.moveTo(x - 0.2, yy); ctx.lineTo(x + w + 0.2, yy - 1); ctx.stroke(); }
  ctx.restore();
}
// a band round a shaft (a wrap, a collar, a rope binding)
const w2band = (x, y, w, h, c) => w2paint(() => rr(x, y, w, h, Math.min(0.8, h / 2)), c, [0, y, 0, y + h], { hi: 0.3, lo: -0.35, lw: 0.55 });
const w2rivet = (x, y, c) => { ctx.fillStyle = w2shd(c, -0.55); circle(x, y, 0.8); ctx.fillStyle = w2shd(c, 0.5); circle(x - 0.25, y - 0.25, 0.32); };

// Draws a weapon held at (0,0) pointing up. tier 0 is the starter version.  o: { style, col, acc, fx, t, seed } (see itemLook)
// Every weapon type has eleven shapes: five for uncommon and rare items, three that only epics have and three that only
// legendaries have. Shapes 0-7 are the first eight (four, two and two); the third epic and legendary and the fifth
// uncommon/rare shape came later and are 8 (uncommon/rare), 9 (epic) and 10 (legendary), so every older style keeps its shape.
// Held by a hero: o.draw (bow: how far the string is pulled back, an arrow nocked past 4), o.twang (bow: the string shivers),
// o.reach (staff: how far down its foot reaches, to stand on the ground).
const WEAPON_SHAPES = [[0, 1, 2, 3, 8], [4, 5, 9], [6, 7, 10]];   // [uncommon and rare, epic, legendary]: style → shape
const weaponShape = (tier, style) => { const L = WEAPON_SHAPES[tier <= 2 ? 0 : tier === 3 ? 1 : 2]; return L[style % L.length]; };
const SKY_FEATHERS = [[-33, -9, -48], [-29, -15, -42], [-25, -18, -33]];   // the skyrender's steel feathers: [base y, tip x, tip y]
const skyFeather = ([by, fx, fy]) => {   // a leaf-shaped outline from the haft (-1, by) to its tip, widest a little below the middle
  const dx = fx + 1, dy = fy - by, L = Math.hypot(dx, dy), nx = -dy / L * 2.6, ny = dx / L * 2.6, mx = -1 + dx * 0.42, my = by + dy * 0.42;
  return [-1, by - 1.6, mx + nx, my + ny, fx, fy, mx - nx, my - ny, -1, by + 1.6];
};
function drawWeapon(type, tier, K, o) {
  const col = o.col, t = o.t || 0, seed = o.seed || 0, leg = tier === 4, sh = weaponShape(tier, o.style);
  const metal = leg ? mix(METAL[3], col, 0.5) : METAL[tier], dark = w2shd(metal, -0.25);
  const guard = tier >= 3 ? GOLD : tier === 2 ? '#a8894a' : '#4d4238', grip = o.acc ? w2shd(o.acc, -0.2) : WOOD, s = WEAPON_SIZE[tier];
  const aura = () => { if (leg) glowOn(col, 9 + Math.sin(t * 3 + seed) * 4); else if (tier === 3) glowOn(col, 5); };
  const gem = (x, y, r) => { if (tier < 2) return; if (tier >= 3) glowOn(col, leg ? 8 : 3); w2ball(x, y, tier === 2 ? r * 0.8 : r, col, 0.6); glowOff(); ctx.fillStyle = '#fff'; circle(x - r * 0.3, y - r * 0.3, r * 0.32); };
  const lit = fn => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowOn(col, 8); fn(); ctx.restore(); glowOff(); };   // glowing inlays
  const wrap = (y, h) => { if (o.acc) w2band(-2, y, 4, h, o.acc); };
  const curve = pts => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); };
  const steel = (mk, g, ridge) => w2paint(mk, metal, g || [-4, 0, 4, 0], { ridge, bevel: 0.24 });   // a metal part
  const gold = (mk, y0, y1) => w2paint(mk, guard, [0, y0, 0, y1], { hi: 0.35, lo: -0.38, bevel: 0.2, bw: 1.2, lw: 0.6 });   // guards, collars, pommels
  ctx.save(); ctx.scale(s, s); ctx.lineCap = 'round';
  if (type === 'sword') {
    if (tier === 0) {   // a practice sword: a plank with a crossbar
      w2paint(() => w2path([-2.2, 0, -2.2, -24, 0, -28, 2.2, -24, 2.2, 0]), PALE_WOOD, [-2.2, 0, 2.2, 0], { ridge: 0.4, hi: 0.25 });
      w2line([0.4, -2, 0.4, -12, 0.1, -17, 0.4, -24], w2rgba(WOOD, 0.45), 0.45); w2hi([-1.6, -1, -1.6, -23.6, -0.2, -26.6], 0.35, 0.5);
      ctx.fillStyle = w2shd(PALE_WOOD, -0.35); ctx.fillRect(-2.2, -15, 2, 1); ctx.fillRect(0.4, -9, 1.8, 1);
      w2paint(() => rr(-5.5, -2, 11, 2.6, 1), WOOD, [0, -2, 0, 0.6], { hi: 0.3 }); w2grip(-1.5, 0.6, 3, 7, WOOD);
    } else {
      let len = 32, gw = 7;   // where the fuller ends, and half the width of the guard
      let mk, edge;
      if (sh === 0) { mk = () => w2path([-2.5, 0, -2.5, -32, 0, -38, 2.5, -32, 2.5, 0]); edge = [-1.9, -1, -1.9, -32, -0.2, -36.6]; }                     // shortsword
      else if (sh === 1) { mk = () => { curve([-2.4, 0, -3.5, -22, 5.5, -39, 5.5, -18, 2.4, 0]); ctx.closePath(); }; len = 0; }                             // scimitar
      else if (sh === 2) { mk = () => w2path([-4, 0, -4, -29, 0, -35, 4, -29, 4, 0]); len = 30; gw = 8.5; edge = [-3.3, -1, -3.3, -29, -0.2, -33.6]; }      // broadsword
      else if (sh === 3) { mk = () => w2path([-1.2, 0, -1.2, -38, 0, -43, 1.2, -38, 1.2, 0]); len = 0; gw = 5; edge = [-0.6, -1, -0.6, -38.5]; }              // rapier
      else if (sh === 4) { mk = () => w2path([-2.5, 0, -2.5, -14, -5, -30, 0, -44, 5, -30, 2.5, -14, 2.5, 0]); len = 38; gw = 9; edge = [-1.9, -1, -1.9, -14, -4.3, -30, -0.2, -42.6]; }   // runeblade
      else if (sh === 5) { mk = () => w2path([-3, 0, -5, -7, -2.6, -13, -4.6, -20, -2.4, -26, -4, -33, 0, -44, 4, -33, 2.4, -26, 4.6, -20, 2.6, -13, 5, -7, 3, 0]); len = 38; gw = 9; edge = [-2.4, -1, -4.3, -7, -2, -13, -4, -20, -1.8, -26, -3.4, -33, -0.2, -42.6]; }   // flamberge
      else if (sh === 6) { mk = () => w2path([-4, 0, -4.5, -30, -7.5, -36, -3, -38, 0, -51, 3, -38, 7.5, -36, 4.5, -30, 4, 0]); len = 45; gw = 10.5; edge = [-3.4, -1, -3.9, -30, -6.6, -35.8, -2.5, -37.6, -0.2, -49.6]; }   // kingsblade
      else if (sh === 7) { mk = () => w2path([-3.6, 0, -4.2, -34, -6.5, -48, -1.6, -39, 0, -30, 1.6, -39, 6.5, -48, 4.2, -34, 3.6, 0]); len = 29; gw = 10.5; edge = [-3, -1, -3.6, -34, -5.6, -45.6]; }   // soulreaver
      else if (sh === 8) { mk = () => w2path([-1.8, 0, -1.8, -10, -4, -24, -3.4, -31, 0, -39, 3.4, -31, 4, -24, 1.8, -10, 1.8, 0]); len = 30; gw = 6.5; edge = [-1.2, -1, -1.2, -10, -3.4, -24, -2.8, -31, -0.2, -37.6]; }   // leafblade
      else if (sh === 9) {                                                                                                                                  // rendblade: teeth down its back
        mk = () => w2path([-3, 0, -3, -35, 0, -44, 2.2, -40, 4.4, -38.5, 2.6, -35.5, 4.6, -32, 2.8, -29.5, 4.6, -26, 2.8, -23.5, 4.6, -20, 2.8, -17.5, 4.4, -14, 3, -12, 3, 0]);
        len = 38; gw = 9; edge = [-2.4, -1, -2.4, -35, -0.2, -42.6];
      } else { mk = () => w2path([-3.4, 0, -3.8, -36, -2, -44, 0, -52, 2, -44, 3.8, -36, 3.4, 0]); len = 46; gw = 10.5; edge = [-2.8, -1, -3.2, -36, -1.5, -44, -0.2, -50.6]; }   // heavenfall
      const halo = (q0, q1) => { if (sh === 10) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, -27 + Math.sin(t * 2 + seed) * 1.5, 8, 2.6, 0, q0, q1); ctx.stroke(); }); };
      halo(Math.PI, TAU);   // the back of the ring round the blade
      aura(); steel(mk, [-4, 0, 4, 0], sh === 1 ? undefined : 0);
      glowOff();
      if (sh === 1) { ctx.beginPath(); ctx.moveTo(-1.8, -1); ctx.quadraticCurveTo(-2.8, -21.5, 4.6, -37.4); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.6; ctx.stroke(); ctx.beginPath(); ctx.moveTo(1.2, -1); ctx.quadraticCurveTo(4.2, -18, 5.2, -36); ctx.strokeStyle = w2rgba('#0e121e', 0.25); ctx.lineWidth = 0.8; ctx.stroke(); }
      else w2hi(edge);
      if (tier >= 3) lit(() => { ctx.fillStyle = leg ? '#ffffff' : col; ctx.fillRect(-0.8, -len + 4, 1.6, len - 9); if (!leg) for (let i = 0; i < 3; i++) ctx.fillRect(-2, -12 - i * 8, 4, 1.2); });
      else if (tier === 2 && len) { w2line([0, -3, 0, -len + 3], dark, 1.2); w2line([0.75, -3.5, 0.75, -len + 3.5], 'rgba(255,255,255,.35)', 0.4); }   // the fuller
      if (sh === 3) {   // a rapier's bar and knuckle bow
        gold(() => rr(-gw, -2, gw * 2, 2.4, 1), -2, 0.4);
        w2stroke(() => { ctx.beginPath(); ctx.arc(0.5, 3.5, 5.5, -1.3, 1.5); }, guard, 1.5, 0.35);
      } else if (tier >= 3) gold(() => w2path([-gw, -6, -gw + 3.5, -2, gw - 3.5, -2, gw, -6, gw - 1.5, 1.4, -gw + 1.5, 1.4]), -6, 1.4);
      else gold(() => rr(-gw, -2, gw * 2, 3, 1.2), -2, 1);
      w2grip(-1.5, 1, 3, 8, grip);
      if (tier >= 2) w2ball(0, 10, 2.2, guard, 0.55); else w2ball(0, 9.6, 1.5, guard, 0.4);
      if (tier >= 3) gem(0, -0.5, 2.1); else gem(0, 10, 1.5);
      if (sh === 6) lit(() => { ctx.fillStyle = col; for (const sx of [-1, 1]) { const y = -31 + Math.sin(t * 2.2 + seed + sx) * 2.5; poly([sx * 11, y - 5, sx * 13, y, sx * 11, y + 5, sx * 9, y]); } });
      if (sh === 10) {   // wings swept up from the guard, and the front of the ring
        for (const sx of [-1, 1]) gold(() => w2path([sx * 4, -5, sx * 9, -11, sx * 14, -20, sx * 13.5, -11, sx * 10.5, -4.5, sx * 6.5, -2]), -20, -2);
        lit(() => { ctx.fillStyle = col; for (const sx of [-1, 1]) poly([sx * 9.5, -9, sx * 12.8, -17, sx * 12.4, -10.5]); });
        halo(0, Math.PI);
      }
      if (leg) sparkle(o.fx, 0, -4, 14, 46, 7, t, seed);
    }
  } else if (type === 'axe') {
    w2wood(-1.5, tier ? -32 : -26, 3, tier ? 42 : 36, WOOD);
    if (tier === 0) {   // a woodcutter's axe, its head lashed on with rope
      w2paint(() => w2path([0, -27, 11, -24, 12, -15, 1, -17]), METAL[0], [0, -27, 12, -15], { bevel: 0.22 });
      w2line([11.2, -23.4, 12, -15.8], 'rgba(255,255,255,.6)', 0.7);
      w2band(-2.5, -23, 5, 2, ROPE); w2band(-2.5, -19.5, 5, 2, ROPE);
    } else {
      wrap(1, 2.2); wrap(5.5, 2.2);
      const head = (sx, w, lo) => () => { curve([sx, -33, sx * w, -30, sx * (w - 3), lo]); ctx.lineTo(sx, -19); ctx.closePath(); };
      const g = [-14, -42, 18, -10];
      aura();
      if (sh === 0) steel(head(1, 13, -15), g);                                                         // hatchet
      else if (sh === 1) steel(head(1, 19, -10), g);                                                    // battleaxe
      else if (sh === 2) { steel(head(1, 14, -14), g); steel(head(-1, 14, -14), g); }                    // twinaxe
      else if (sh === 3) steel(() => w2path([1, -35, 13, -35, 14.5, -16, 1, -18]), g);                  // cleaver
      else if (sh === 4) {                                                                               // moonaxe
        for (const sx of [-1, 1]) steel(() => { curve([sx * 1.5, -37, sx * 23, -40, sx * 17, -11, sx * 12, -24, sx * 1.5, -20]); ctx.closePath(); }, g);
        steel(() => w2path([-2.2, -34, 0, -45, 2.2, -34]), [-2.2, 0, 2.2, 0], 0);
      } else if (sh === 5) { steel(() => w2path([1, -36, 10, -41, 17, -33, 13, -30, 18.5, -24, 13, -20, 16, -12, 1, -18]), g); steel(() => w2path([-1, -31, -10, -27, -1, -23]), g); }   // reaver
      else if (sh === 6) {                                                                               // worldsplitter
        for (const sx of [-1, 1]) steel(() => w2path([sx * 1.5, -38, sx * 12, -45, sx * 21, -34, sx * 19, -18, sx * 11, -9, sx * 13, -22, sx * 1.5, -20]), g);
        steel(() => w2path([-2.6, -36, 0, -51, 2.6, -36]), [-2.6, 0, 2.6, 0], 0);
      } else if (sh === 7) { steel(() => w2path([1, -40, 14, -45, 22.5, -30, 20, -14, 10, -7, 1, -16]), g); steel(() => w2path([-1, -37, -10, -41, -7, -30, -1, -28]), g); }   // doomaxe
      else if (sh === 8) steel(() => { ctx.beginPath(); ctx.moveTo(1, -33); ctx.quadraticCurveTo(9, -36, 12.5, -30); ctx.quadraticCurveTo(14.5, -19, 10.5, -7); ctx.lineTo(7.6, -11.5); ctx.quadraticCurveTo(7, -17, 1, -19); ctx.closePath(); }, g);   // bearded axe
      else if (sh === 9) {                                                                               // gloomhewer: a tall blade with a hole through it
        steel(() => w2path([-2.2, -34, 0, -45, 2.2, -34]), [-2.2, 0, 2.2, 0], 0);
        steel(() => w2path([-1, -31, -7.5, -34, -5, -28.5, -1, -25]), g);
        steel(() => { ctx.beginPath(); ctx.moveTo(1, -38); ctx.quadraticCurveTo(10, -46, 16.5, -44); ctx.quadraticCurveTo(21, -27, 13, -9); ctx.quadraticCurveTo(9.5, -14, 1, -17); ctx.closePath(); ctx.moveTo(11.6, -27); ctx.arc(9, -27, 2.6, 0, TAU, true); }, g);
      } else {                                                                                           // skyrender: a broad bit and three feathers of steel
        for (const F of SKY_FEATHERS) steel(() => w2path(skyFeather(F)), g);
        steel(() => { ctx.beginPath(); ctx.moveTo(1, -37); ctx.lineTo(8, -40); ctx.quadraticCurveTo(14, -47, 21, -47); ctx.quadraticCurveTo(27, -29, 20.5, -10); ctx.quadraticCurveTo(14, -14.5, 8, -15); ctx.lineTo(1, -19); ctx.closePath(); }, g);
      }
      glowOff();
      if (sh === 9) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(9, -27, 3.7, 0, TAU); ctx.stroke(); ctx.fillStyle = col; ctx.fillRect(14.2, -36, 1.2, 4); ctx.fillRect(15.2, -22, 1.2, 4); });
      if (sh === 10) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(19.5, -46); ctx.quadraticCurveTo(25.6, -29, 20, -11.5); ctx.stroke(); ctx.lineWidth = 0.6; for (const [by, fx, fy] of SKY_FEATHERS) line([fx * 0.3, by + (fy - by) * 0.3, fx * 0.8, by + (fy - by) * 0.8]); });
      if (sh <= 1 || sh === 3 || sh === 8) { w2rivet(3.5, -30.5, metal); w2rivet(3.5, -21.5, metal); }
      if (sh === 3) { ctx.fillStyle = w2shd(metal, -0.55); circle(10, -31, 1.6); ctx.strokeStyle = w2shd(metal, 0.45); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(10, -31, 1.6, 0.2, 1.9); ctx.stroke(); }
      if (sh === 7) lit(() => { ctx.fillStyle = col; circle(11, -28, 3); circle(15, -18, 1.8); });
      if (sh === 6) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 1.4; for (const sx of [-1, 1]) line([sx * 12, -45, sx * 21, -34, sx * 19, -18, sx * 11, -9]); });
      if (tier >= 2) { gold(() => rr(-2.5, -28, 5, 4.5, 0.8), -28, -23.5); }
      gem(0, -25.8, 2.2);
      if (leg) sparkle(o.fx, sh === 7 ? 9 : 0, -8, sh === 7 ? 26 : 40, 38, 7, t, seed);
    }
  } else if (type === 'mace') {
    if (tier === 0) {   // a knobbly club
      w2paint(() => w2path([-1.6, 10, -2.2, -14, -5.5, -27, -3, -33, 3.5, -33, 5.5, -26, 2.2, -14, 1.6, 10]), WOOD, [-5, 0, 5, 0], { hi: 0.25, lo: -0.4 });
      w2line([0.8, 8, 1.1, -12, 2.4, -24], w2rgba('#1a0e06', 0.35), 0.5); w2hi([-1, 8, -1.5, -14, -4.4, -26.6], 0.2, 0.6);
      for (const [x, y, r] of [[-1.5, -25, 1.4], [2, -19, 1.1]]) { ctx.fillStyle = w2shd(WOOD, -0.4); circle(x, y, r); ctx.strokeStyle = w2shd(WOOD, 0.25); ctx.lineWidth = 0.45; ctx.beginPath(); ctx.arc(x, y, r, 0.3, 2.2); ctx.stroke(); }
    } else {
      w2wood(-1.5, -28, 3, 38, WOOD); wrap(1, 2.2); wrap(5.5, 2.2);
      let gy = -33.5;
      const g = [-10, -46, 10, -26];
      aura();
      if (sh === 0) w2ball(0, -33, 6.8, metal, 0.55);                                                     // cudgel
      else if (sh === 1) steel(() => rr(-8.5, -40, 17, 13, 3), g);                                       // warhammer
      else if (sh === 2) {                                                                               // flanged mace
        for (const sx of [-1, 1]) { steel(() => w2path([sx * 2, -43, sx * 9.5, -38, sx * 2, -35]), g); steel(() => w2path([sx * 2, -35.5, sx * 9.5, -30.5, sx * 2, -27]), g); }
        steel(() => { ctx.beginPath(); ctx.rect(-2.6, -44, 5.2, 18); }, [-2.6, 0, 2.6, 0]); gy = -35;
      } else if (sh === 3) {                                                                             // morningstar
        ctx.fillStyle = w2lit(metal, -8, -42, 8, -26); rays(0, -34, 4.6, 11, 8, 0.39, 1.8);
        const sb = ctx.shadowBlur; ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.35)'; rays(0, -34, 4.6, 9.5, 8, 0.39, 0.5); ctx.shadowBlur = sb;
        w2ball(0, -34, 5.6, metal, 0.55); gy = -34;
      } else if (sh === 4) {                                                                             // great maul
        for (const sx of [-1, 1]) steel(() => w2path([sx * 11, -44, sx * 16, -36, sx * 11, -28]), g);
        steel(() => w2path([-3, -44, 0, -51, 3, -44]), [-3, 0, 3, 0], 0);
        steel(() => rr(-11, -44, 22, 16, 2), g); gy = -36;
      } else if (sh === 5) {                                                                             // scepter
        for (const sx of [-1, 1]) w2stroke(() => curve([sx * 1.5, -27, sx * 10, -31, sx * 4.5, -43]), guard, 2, 0.35);
        steel(() => w2path([-1.6, -42, 0, -50, 1.6, -42]), [-1.6, 0, 1.6, 0], 0); gy = -36;
      } else if (sh === 6) { steel(() => rr(-13, -46, 11.5, 18, 2), g); steel(() => rr(1.5, -46, 11.5, 18, 2), g); gy = 0; }   // earthshaker
      else if (sh === 7) { w2ball(0, -36, 6.5, metal, 0.55); gy = 0; }                                    // sunmace
      else if (sh === 8) {                                                                               // war pick: a hammer face and a long beak
        steel(() => w2path([2, -35.5, 9, -34, 16.5, -28, 8.5, -30.5, 2, -29.5]), g);
        steel(() => w2path([-1.6, -36.5, 0, -40, 1.6, -36.5]), [-1.6, 0, 1.6, 0], 0);
        steel(() => rr(-6.5, -37, 9, 9, 1.4), g); gy = -32.5;
      } else if (sh === 9) {                                                                             // censer: a lantern of a head, lit from inside
        w2ball(0, -38.5, 8.5, w2shd(metal, -0.3), 0.5); gy = 0;
      } else {                                                                                           // skybreaker: a great crystal in gold claws
        const cc = mix('#ffffff', col, 0.45), cr = () => w2path([0, -56, 5.6, -47, 5.6, -36, 0, -29, -5.6, -36, -5.6, -47]);
        for (const sx of [-1, 1]) gold(() => w2path([sx * 2.5, -29, sx * 8, -34, sx * 7.6, -42, sx * 5.2, -37, sx * 3, -31]), -42, -29);
        glowOn(col, 14); w2paint(cr, cc, [-5.6, -56, 5.6, -29], { hi: 0.4, lo: -0.25, rim: w2shd(col, -0.2) }); glowOff(); gy = 0;
      }
      glowOff();
      if (sh === 9) {
        const slits = () => { ctx.fillRect(-1, -45.5, 2, 13.5); for (const sx of [-1, 1]) ctx.fillRect(sx * 4.6 - 0.8, -44, 1.6, 10.5); };
        ctx.fillStyle = 'rgba(20,16,30,.55)'; slits();
        lit(() => { ctx.fillStyle = col; ctx.save(); ctx.translate(0, -38.8); ctx.scale(0.7, 0.9); ctx.translate(0, 38.8); slits(); ctx.restore(); });
        gold(() => rr(-8.8, -40, 17.6, 2.6, 1), -40, -37.4);
        gold(() => w2path([-3.4, -46.6, 0, -50.8, 3.4, -46.6]), -50.8, -46.6);
        w2stroke(() => { ctx.beginPath(); ctx.arc(0, -53, 2.1, 0, TAU); }, guard, 1.1, 0.3);
        lit(() => { ctx.fillStyle = col; for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i / 3 + seed * 0.13) % 1; ctx.globalAlpha = (1 - ph) * 0.55; circle(Math.sin(ph * 7 + i) * 2.5, -56 - ph * 11, 1 + ph * 2.2); } });   // a thread of smoke
      }
      if (sh === 10) {
        ctx.fillStyle = 'rgba(255,255,255,.4)'; poly([0, -56, -5.6, -47, -5.6, -36, -1.6, -41]);
        lit(() => { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.9; line([0, -52, -1.8, -46, 1.6, -41.5, -1, -35.5, 0.6, -31]); ctx.fillStyle = col; for (const sx of [-1, 1]) { const y = -52 + Math.sin(t * 2.4 + seed + sx * 1.3) * 2, x = sx * 9.5; poly([x - sx * 1.2, y - 3.6, x + sx * 1.8, y + 1.5, x - sx * 1.6, y + 2.4]); } });
      }
      if (sh === 0) w2hi([-4.6, -36.5, -3, -38.6], 0.6, 0.8);
      if (sh === 8) { w2rivet(-4, -34.5, metal); w2rivet(-4, -30.5, metal); }
      if (sh === 1) { w2rivet(-5.5, -36.5, metal); w2rivet(5.5, -36.5, metal); w2rivet(-5.5, -30.5, metal); w2rivet(5.5, -30.5, metal); }
      if (sh === 4) { gold(() => { ctx.beginPath(); ctx.rect(-8, -44, 2.5, 16); }, -44, -28); gold(() => { ctx.beginPath(); ctx.rect(5.5, -44, 2.5, 16); }, -44, -28); }
      if (sh === 6) lit(() => { ctx.fillStyle = '#ffffff'; ctx.fillRect(-1.5, -46, 3, 18); ctx.fillStyle = col; for (let i = 0; i < 3; i++) { const a = t * 1.3 + seed + i * TAU / 3; ctx.fillRect(Math.cos(a) * 17 - 1.5, -37 + Math.sin(a) * 9 - 1.5, 3, 3); } });
      if (sh === 7) lit(() => { ctx.fillStyle = col; rays(0, -36, 7.5, 14.5, 8, t * 0.8 + seed, 1.7); ctx.fillStyle = '#ffffff'; circle(0, -36, 3.6); });
      if (tier >= 2) { gold(() => rr(-2.5, -27, 5, 2.6, 0.8), -27, -24.4); if (sh <= 1) gold(() => rr(sh ? -8.5 : -6.5, -35, sh ? 17 : 13, 2.6, 0.8), -35, -32.4); }
      if (gy) gem(0, gy, sh === 5 ? 4 : 2.4);
      if (leg) sparkle(o.fx, 0, -22, 30, 32, 7, t, seed);
    }
  } else if (type === 'dagger') {
    if (tier === 0) {   // a whittled knife with a rope grip
      w2paint(() => w2path([-1.6, 0, -1.6, -10, 0.6, -13, 1.6, -9, 1.6, 0]), '#9a6b4a', [-1.6, 0, 1.6, 0], { ridge: 0.3, hi: 0.25 });
      w2hi([-1, -1, -1, -10, 0.3, -12], 0.3, 0.45); w2grip(-2, 0, 4, 6, ROPE);
    } else {
      let mk, edge;
      if (sh === 0) { mk = () => w2path([-2, 0, -2, -14, 0, -19, 2, -14, 2, 0]); edge = [-1.4, -1, -1.4, -14, -0.2, -17.6]; }                               // dirk
      else if (sh === 1) { mk = () => w2path([-2, 0, -3.2, -5, -1.2, -9, -3, -13, -1, -17, 0, -22, 1, -17, 3, -13, 1.2, -9, 3.2, -5, 2, 0]); edge = [-1.6, -1, -2.6, -5, -0.7, -9, -2.4, -13, -0.6, -17, -0.1, -20.6]; }   // kris
      else if (sh === 2) { mk = () => { curve([-2, 0, -3, -12, 5.5, -20, 3, -9, 2, 0]); ctx.closePath(); }; }                                               // sickle
      else if (sh === 3) { mk = () => w2path([-1.1, 0, -1.1, -20, 0, -25, 1.1, -20, 1.1, 0]); edge = [-0.5, -1, -0.5, -20.5]; }                            // stiletto
      else if (sh === 4) { mk = () => { curve([-2.6, 0, -4, -14, 4.5, -26]); ctx.lineTo(3, -19.5); ctx.lineTo(4.8, -17.5); ctx.lineTo(2.8, -13); ctx.lineTo(4.2, -11); ctx.lineTo(2.6, 0); ctx.closePath(); }; }   // fang
      else if (sh === 5) { mk = () => w2path([-3.2, 0, -3.2, -18, -1.2, -25, -0.7, -9, 0.7, -9, 1.2, -25, 3.2, -18, 3.2, 0]); edge = [-2.6, -1, -2.6, -18, -1.3, -23]; }   // splitblade
      else if (sh === 6) { mk = () => w2path([-2.6, 0, -4.5, -12, -1, -28, 4, -17, 2.6, 0]); }                                                             // glass shard
      else if (sh === 7) { mk = () => { curve([-2.2, 0, -11, -16, 3.5, -29, -2.5, -15, 2.2, 0]); ctx.closePath(); }; }                                    // moonblade
      else if (sh === 8) { mk = () => w2path([-1.5, 0, -1.5, -17, 0, -22, 1.5, -17, 1.5, 0]); edge = [-0.9, -1, -0.9, -17, -0.1, -20.6]; }                    // sai: a spike and two prongs
      else if (sh === 9) { mk = () => w2path([-4, 0, -4.2, -6, -3, -7.5, -3.4, -10, 0, -27, 3.4, -10, 3, -7.5, 4.2, -6, 4, 0]); edge = [-3.4, -1, -3.6, -6, -2.4, -7.6, -2.8, -10, -0.2, -25.4]; }   // veilpiercer
      else { mk = () => { ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(-2.2, -16); ctx.quadraticCurveTo(-2, -25, 2.6, -31); ctx.quadraticCurveTo(2.7, -22, 2, -14); ctx.lineTo(2, 0); ctx.closePath(); }; edge = [-1.5, -1, -1.6, -16, -1.2, -23.5]; }   // duskfang
      aura();
      if (sh === 8) for (const sx of [-1, 1]) steel(() => w2path([sx * 1.5, -1.5, sx * 6, -4, sx * 6.8, -12.5, sx * 5.3, -12.8, sx * 4.6, -6, sx * 1.5, -4.4]), [-7, -12, 7, 0]);
      if (sh === 6) { ctx.save(); ctx.globalAlpha *= 0.85; w2paint(mk, metal, [-4.5, -28, 4, 0], { bevel: 0.4, hi: 0.45 }); ctx.restore(); }
      else steel(mk, [-3.5, 0, 3.5, 0], sh === 2 || sh === 4 || sh === 7 ? undefined : 0);
      glowOff();
      if (sh === 10) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -15); ctx.quadraticCurveTo(0.2, -22, 1.8, -27); ctx.stroke(); });
      if (sh === 6) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; line([-1, -28, -0.4, -11, 2.6, 0]); line([-0.4, -11, -4.5, -12]); }
      else if (edge) w2hi(edge, 0.5, 0.55);
      else if (sh === 2) { ctx.beginPath(); ctx.moveTo(-1.4, -1); ctx.quadraticCurveTo(-2.2, -11.5, 4.6, -18.8); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 0.55; ctx.stroke(); }
      else if (sh === 4) { ctx.beginPath(); ctx.moveTo(-2, -1); ctx.quadraticCurveTo(-3.3, -13.5, 3.8, -24.6); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 0.55; ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(-1.6, -1); ctx.quadraticCurveTo(-9.6, -15.5, 2.8, -27.6); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 0.6; ctx.stroke(); }
      if (tier === 3) lit(() => { ctx.fillStyle = col; ctx.fillRect(-0.6, -15, 1.2, 11); if (sh === 9) for (const sx of [-1, 1]) poly([sx * 1.4, -6, sx * 2.6, -8.5, sx * 1.4, -11]); });
      if (sh === 10) for (const sx of [-1, 1]) gold(() => { ctx.beginPath(); ctx.moveTo(sx * 3.5, -0.6); ctx.quadraticCurveTo(sx * 9, -2.5, sx * 8.6, -10); ctx.quadraticCurveTo(sx * 7, -4.6, sx * 3, -2.4); ctx.closePath(); }, -10, 0);   // horns curling up from the guard
      gold(() => rr(sh === 3 ? -3.5 : -5, -1, sh === 3 ? 7 : 10, 3, 1), -1, 2); w2grip(-1.3, 2, 2.6, 5, grip);
      gem(0, 0.5, 1.6);
      if (sh === 10) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, 0.5, 3, 0, TAU); ctx.stroke(); });
      if (leg) sparkle(o.fx, 0, -2, 10, 28, 4, t, seed + 3);
    }
  } else if (type === 'staff') {
    const foot = Math.max(18, o.reach || 0);   // a hero's staff may reach down to the ground
    if (tier === 0) {   // a crooked branch with a leaf
      w2stroke(() => { ctx.beginPath(); ctx.moveTo(0, foot); ctx.lineTo(0, 18); ctx.quadraticCurveTo(2.5, -5, -0.5, -22); ctx.quadraticCurveTo(-1, -31, 3, -38); ctx.moveTo(-0.6, -25); ctx.lineTo(-6, -33); }, WOOD, 2.6, 0.28);
      ctx.fillStyle = w2shd(WOOD, -0.4); circle(1.3, -2, 0.8); circle(0.4, 9, 0.7);
      ctx.save(); ctx.translate(-7, -34.5); ctx.fillStyle = w2lit('#6a8f3a', 0, -1.5, 0, 1.5, 0.3, -0.3); oval(0, 0, 2.6, 1.5); w2line([-2.2, 0.2, 2.2, -0.2], w2shd('#6a8f3a', -0.35), 0.4); ctx.restore();
    } else {
      w2wood(-1.5, -46, 3, 46 + foot, WOOD);
      gold(() => rr(-1.9, foot - 2.6, 3.8, 2.6, 0.8), foot - 2.6, foot);   // the iron foot
      if (o.acc) w2grip(-2, -4, 4, 7, o.acc);
      if (tier >= 2) { gold(() => rr(-2.2, -44, 4.4, 3, 0.8), -44, -41); gold(() => rr(-2.2, 8, 4.4, 2.5, 0.8), 8, 10.5); }
      const orbCol = tier === 1 ? mix(K.color, '#77777a', 0.55) : col;
      const orb = (x, y, r) => { if (tier >= 2) glowOn(orbCol, leg ? 16 : 9); w2ball(x, y, r, orbCol, tier >= 2 ? 0.7 : 0.35); glowOff(); if (tier >= 2) { ctx.fillStyle = 'rgba(255,255,255,.75)'; circle(x - r * 0.3, y - r * 0.3, r * 0.3); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0.5, 1.6); ctx.stroke(); } };
      const sc = tier >= 3 ? guard : WOOD, sw = tier >= 3 ? 1.9 : 2.6;
      const arm = (pts, w) => w2stroke(() => curve(pts), sc, w || sw, 0.3);
      if (sh === 0) { if (tier === 1) w2paint(() => w2path([0, -54, 3.4, -49.5, 0, -45, -3.4, -49.5]), orbCol, [-3.4, -54, 3.4, -45], { bevel: 0.25, bw: 1.2 }); else orb(0, -50, 5); }   // staff
      else if (sh === 1) { arm([0, -44, -1, -60, 8, -58, 14, -55, 9, -49]); orb(9, -45.5, tier === 1 ? 2.4 : 3.2); }                     // crook
      else if (sh === 2) { for (const sx of [-1, 1]) arm([0, -42, sx * 7, -46, sx * 6.5, -58]); orb(0, -52, tier === 1 ? 3.2 : 4.2); }   // forked staff
      else if (sh === 3) {                                                                                                              // totem
        w2paint(() => rr(-4.6, -59, 9.2, 15, 2), PALE_WOOD, [-4.6, 0, 4.6, 0], { hi: 0.25, lo: -0.4 });
        ctx.fillStyle = w2shd(WOOD, -0.3); circle(-1.9, -54, 1.2); circle(1.9, -54, 1.2); ctx.fillRect(-2.4, -49.5, 4.8, 1.4);
        w2line([-4, -46.5, 4, -46.5], w2rgba('#1a0e06', 0.35), 0.5); w2hi([-3.6, -57.6, 3, -57.6], 0.3, 0.5);
        for (const [sx, fc] of [[-1, o.acc || '#e2572b'], [1, '#f0f0f0']]) {
          ctx.save(); ctx.translate(sx * 4.5, -43); ctx.rotate(-sx * 0.5);
          ctx.fillStyle = w2lit(fc, -1.9, 0, 1.9, 0, 0.3, -0.35); oval(0, 4.5, 1.9, 5.5); w2line([0, 0, 0, 9.4], w2shd(fc, -0.4), 0.45); ctx.restore();
        }
        orb(0, -62, tier === 1 ? 2.4 : 3.2);
      } else if (sh === 4) { for (const sx of [-1, 1]) arm([sx * 1.5, -45, sx * 11, -48, sx * 7, -61], 2.2); orb(0, -52, 6); }           // moonstaff
      else if (sh === 5) { w2stroke(() => w2path([0, -65, 8, -54, 0, -43, -8, -54]), sc, sw, 0.3); orb(0, -54, 4.4); }                    // lantern staff
      else if (sh === 6) {                                                                                                              // starcaller
        for (const sx of [-1, 1]) arm([sx * 1.5, -45, sx * 7, -46, sx * 5.5, -52]);
        const by = Math.sin(t * 2 + seed) * 2, cc = mix('#ffffff', col, 0.45);
        glowOn(col, 16); w2paint(() => w2path([0, -73 + by, 5.5, -61 + by, 0, -52 + by, -5.5, -61 + by]), cc, [-5.5, -73 + by, 5.5, -52 + by], { hi: 0.4, lo: -0.25, rim: w2shd(col, -0.2) }); glowOff();
        ctx.fillStyle = '#ffffff'; poly([0, -73 + by, 1.6, -61 + by, 0, -52 + by, -1.2, -61 + by]);
        lit(() => { ctx.fillStyle = col; for (let i = 0; i < 3; i++) { const a = t * 1.6 + seed + i * TAU / 3, x = Math.cos(a) * 12, y = -61 + by + Math.sin(a) * 4.5; poly([x, y - 3, x + 1.5, y, x, y + 3, x - 1.5, y]); } });
      } else if (sh === 7) {                                                                                                            // sunspire
        for (const sx of [-1, 1]) arm([sx * 1.5, -45, sx * 14, -48, sx * 10, -66], 2.2);
        lit(() => { ctx.fillStyle = col; rays(0, -56, 7.5, 14, 8, t * 0.7 + seed, 1.6); }); orb(0, -56, 6.5);
      } else if (sh === 8) {                                                                                                            // ringstaff: a big ring hung with little ones
        w2stroke(() => { ctx.beginPath(); ctx.arc(0, -54, 7.5, 0, TAU); }, metal, 1.8, 0.3);
        for (const sx of [-1, 1]) w2stroke(() => { ctx.beginPath(); ctx.arc(sx * 7.4, -50.2, 2.3, 0, TAU); }, metal, 0.9, 0.3);
        steel(() => w2path([-1.5, -61, 0, -66, 1.5, -61]), [-1.5, 0, 1.5, 0], 0);
        orb(0, -54, tier === 1 ? 2.2 : 3);
      } else if (sh === 9) {                                                                                                            // serpent staff: a snake coils up it, an orb in its hook
        w2stroke(() => { ctx.beginPath(); ctx.moveTo(-3, -26); ctx.quadraticCurveTo(4.5, -30, 0, -35); ctx.quadraticCurveTo(-4.5, -39, 0, -43); ctx.quadraticCurveTo(7.5, -48, 6, -56); ctx.quadraticCurveTo(4.5, -63, -1, -62.5); }, sc, 2.2, 0.3);
        w2line([-7.6, -61.3, -9.6, -60.2, -10.4, -60.9], '#c8323a', 0.5); w2line([-9.6, -60.2, -10.1, -59.2], '#c8323a', 0.5);   // its tongue
        gold(() => w2path([0.6, -65.6, -4.2, -65.4, -7.8, -61.4, -4.4, -59.4, 0.4, -60.2]), -65.6, -59.4);
        lit(() => { ctx.fillStyle = col; circle(-3.4, -63, 0.85); });
        orb(0.4, -53, 4.4);
      } else {                                                                                                                          // worldroot: golden boughs round an orb, leaves of light
        for (const sx of [-1, 1]) { arm([sx * 1.5, -45, sx * 10.5, -50, sx * 7.5, -59], 2); arm([sx * 7.5, -59, sx * 4.5, -65, sx * 0.8, -68.5], 1.6); arm([sx * 9, -54, sx * 12.5, -56, sx * 13.5, -62], 1.2); }
        orb(0, -56.5, 5.5);
        lit(() => { ctx.fillStyle = col; for (const [x, y, a] of [[-13.5, -63.5, -0.5], [13.5, -63.5, 0.5], [-3.5, -68, -1.1], [3.5, -68, 1.1], [-11.5, -47.5, -2.2], [11.5, -47.5, 2.2]]) { const w = Math.sin(t * 2.2 + seed + x) * 0.25; ctx.save(); ctx.translate(x, y); ctx.rotate(a + w); oval(0, 0, 1.3, 2.7); ctx.restore(); } });
      }
      if (leg) sparkle(o.fx, 0, -44, 26, 34, 7, t, seed);
    }
  } else if (type === 'bow') {
    // the grip is at (10, -4); the string runs between the two tips
    const big = sh === 1 || (sh >= 4 && sh !== 8), r = sh === 0 ? 20 : sh === 2 ? 24 : sh === 8 ? 22 : sh === 9 ? 25 : 26, a = sh === 2 ? 0.85 : sh === 8 ? 1 : 1.05, cx = 10 - r, cy = -4;
    let tx = cx + r * Math.cos(a), ty = r * Math.sin(a);
    const wood = tier === 0 ? PALE_WOOD : sh === 3 ? '#d8cbb2' : sh === 5 ? '#3b2e25' : sh === 9 ? '#8a5a32' : sh === 10 ? metal : WOOD;
    const along = (q, k) => [cx + Math.cos(q) * (r + k), cy + Math.sin(q) * (r + k)];   // a point on the limb's curve, k out from it
    if (sh === 9) for (const q of [-0.95, -0.72, -0.48, 0.48, 0.72, 0.95]) {   // hawkbow: feathers along the back of the limbs, under them
      const [x, y] = along(q, 0), fc = mix(o.acc || '#e9e6de', '#f4f1ea', 0.3);
      ctx.save(); ctx.translate(x, y); ctx.rotate(q + (q < 0 ? -0.6 : 0.6));
      w2paint(() => w2path([0, -2.2, 6.5, -2.1, 12, 0, 6.5, 2.1, 0, 2.2]), fc, [0, -2.2, 0, 2.2], { hi: 0.3, lo: -0.3, lw: 0.5 }); w2line([0.5, 0, 11, 0], GOLD, 0.5);
      ctx.restore();
    }
    if (sh === 10) lit(() => {   // eclipse bow: a ring of light outside the limbs, held off them by struts
      ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, r + 5.5, -a + 0.1, a - 0.1); ctx.stroke();
      ctx.lineWidth = 0.9; for (const q of [-0.8, -0.4, 0.4, 0.8]) line([...along(q, 1.5), ...along(q, 5.5)]);
    });
    const lw = [2, 3, 3.5, 3.8, 4][tier] + (sh === 3 ? 1.2 : 0), arc = (q0, q1) => () => { ctx.beginPath(); ctx.arc(cx, cy, r, q0, q1); };
    aura();
    if (sh === 4 || sh === 7) {   // wingbow and wyrmbow: the limbs are blades
      const bc = sh === 7 ? mix('#2a2630', col, 0.55) : metal; ty = sh === 7 ? 27 : 24; tx = sh === 7 ? -9 : -5;
      for (const sy of [-1, 1]) {
        const pts = sh === 4 ? [8.5, cy, 13, cy + sy * 8, 7, cy + sy * 19, tx, cy + sy * ty, 2, cy + sy * 16, 7.5, cy + sy * 7]
          : [8.5, cy, 14, cy + sy * 9, 9, cy + sy * 14, 11, cy + sy * 20, 3, cy + sy * 21, 2, cy + sy * 26, tx, cy + sy * ty, 0, cy + sy * 15, 7, cy + sy * 6];
        w2paint(() => w2path(pts), bc, [0, cy + sy * 4, 14, cy + sy * 22], { bevel: 0.24 });
      }
    } else {
      w2stroke(arc(-a, a), sh === 6 ? col : wood, lw, 0.3);
      if (sh === 2) for (const sy of [-1, 1]) w2stroke(() => curve([tx, cy + sy * ty, tx + 1, cy + sy * (ty + 5), tx + 7, cy + sy * (ty + 6)]), wood, lw, 0.3);
    }
    glowOff();
    if (sh === 2) { tx += 7; ty += 6; }
    if (sh === 3) { for (const q of [-0.7, -0.35, 0.35, 0.7]) w2stroke(arc(q - 0.05, q + 0.05), o.acc || LEATHER, 5.4, 0.25); }
    if (sh === 5) { for (const q of [-0.85, -0.5, 0.5, 0.85]) { const c = Math.cos(q), s2 = Math.sin(q); w2paint(() => w2path([cx + c * r - s2 * 2, cy + s2 * r + c * 2, cx + c * (r + 7), cy + s2 * (r + 7), cx + c * r + s2 * 2, cy + s2 * r - c * 2]), GOLD, [cx + c * r - 2, cy + s2 * r - 2, cx + c * (r + 7), cy + s2 * (r + 7)], { lw: 0.5 }); } }
    if (sh === 7) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 1.2; for (const sy of [-1, 1]) line([8.5, cy, 9, cy + sy * 14, 3, cy + sy * 21, tx, cy + sy * ty]); });
    if (sh === 8) for (const sy of [-1, 1]) {   // antler bow: tines of bone off the limbs and forked tips
      const [x, y] = along(sy * 0.55, 0), bone = '#e6dcc4';
      w2stroke(() => curve([x, y, x + 4, y + sy * 0.5, x + 4.5, y + sy * 5]), bone, 1.4, 0.3);
      w2stroke(() => curve([tx, cy + sy * ty, tx + 0.5, cy + sy * (ty + 3), tx + 3, cy + sy * (ty + 5.5)]), bone, 1.5, 0.3);
      w2stroke(() => curve([tx + 0.3, cy + sy * (ty - 1), tx - 3, cy + sy * (ty + 1), tx - 4, cy + sy * (ty + 4.5)]), bone, 1.3, 0.3);
    }
    if (sh === 10) lit(() => { ctx.strokeStyle = col; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(10.5, cy, 4.6, 0, TAU); ctx.stroke(); });
    if (sh !== 4 && sh !== 7) {   // the grip: leather, or the guard colour from rare up
      const gc = tier >= 2 ? (o.acc && tier === 2 ? o.acc : guard) : LEATHER;
      w2stroke(arc(-0.14, 0.14), gc, tier >= 2 ? 4.6 : lw + 1, 0.3);
      if (tier < 2) { ctx.strokeStyle = w2shd(gc, -0.5); ctx.lineWidth = 0.5; for (const q of [-0.07, 0, 0.07]) line([cx + Math.cos(q) * (r - lw * 0.6), cy + Math.sin(q) * (r - lw * 0.6) + 0.5, cx + Math.cos(q) * (r + lw * 0.6), cy + Math.sin(q) * (r + lw * 0.6) - 0.5]); }
    }
    if (tier >= 3 && sh !== 7) { w2stroke(() => { ctx.beginPath(); ctx.moveTo(tx, cy - ty); ctx.lineTo(tx + 4, cy - ty - 4); }, GOLD, 3, 0.35); w2stroke(() => { ctx.beginPath(); ctx.moveTo(tx, cy + ty); ctx.lineTo(tx + 4, cy + ty + 4); }, GOLD, 3, 0.35); }
    // the string: pulled back to (px, cy) while drawn, shivering after a shot
    const d = o.draw || 0, px = tx - d, wv = d > 0.3 ? 0 : Math.sin(t * 60) * (o.twang || 0);
    const str = () => { ctx.beginPath(); ctx.moveTo(tx, cy - ty); if (d > 0.3) ctx.lineTo(px, cy); else if (wv) ctx.quadraticCurveTo(tx + wv * 2, cy, tx, cy + ty); ctx.lineTo(tx, cy + ty); };
    if (leg) lit(() => {
      ctx.strokeStyle = col; ctx.lineWidth = 1.3; str(); ctx.stroke();
      if (sh === 6) { const ax = d > 0.3 ? px : tx; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; line([ax, cy, 17, cy]); ctx.fillStyle = '#ffffff'; poly([15, cy - 3, 21, cy, 15, cy + 3]); }   // an arrow of light, always nocked
    });
    else { ctx.strokeStyle = tier ? '#ddd' : '#a39a86'; ctx.lineWidth = 1; str(); ctx.stroke(); }
    gem(10.5, cy, big ? 2 : 1.7);
    if (d > 4 && !(leg && sh === 6)) {   // a nocked arrow: shaft, metal head, two feathers
      const L = 27, fc = o.acc || '#e9e6de', hc = tier ? metal : METAL[1];
      w2line([px + 0.5, cy, px + L, cy], '#4a3220', 1.8); w2line([px + 0.5, cy, px + L, cy], '#c8a070', 1.05); w2line([px + 2, cy - 0.3, px + L - 1, cy - 0.3], 'rgba(255,240,210,.45)', 0.35);
      w2paint(() => w2path([px + L + 4.6, cy, px + L - 0.6, cy - 2.3, px + L + 0.4, cy, px + L - 0.6, cy + 2.3]), hc, [px + L, cy - 2.3, px + L + 3, cy + 2.3], { lw: 0.5 });
      for (const sy of [-1, 1]) w2paint(() => w2path([px + 0.8, cy, px + 5.6, cy + sy * 2.7, px + 6.8, cy + sy * 0.2]), fc, [px + 1, cy + sy * 2.7, px + 6, cy], { lw: 0.45 });
      ctx.fillStyle = '#3a2a1c'; ctx.fillRect(px - 0.4, cy - 0.7, 1.2, 1.4);
    }
    if (leg) sparkle(o.fx, 2, cy + ty, 20, ty * 2, 7, t, seed);
  }
  glowOff(); ctx.restore();
}

// A trinket circles its hero. Thirteen shapes: five for uncommon and rare, four for epics, four for legendaries. The
// last of each list came later and got the next free numbers (10, 11, 12), so every older style keeps its shape.
const TRINKET_SHAPES = [[0, 1, 2, 3, 10], [4, 5, 6, 11], [7, 8, 9, 12]];   // [uncommon and rare, epic, legendary]: style → shape
function drawTrinket(x, y, o, t, seed) {
  const tier = o.tier, col = o.col, leg = tier === 4, r = [0, 2.3, 2.8, 3.6, 4.2][tier];
  const SL = TRINKET_SHAPES[tier <= 2 ? 0 : tier === 3 ? 1 : 2], sh = SL[o.style % SL.length];
  const G = (c, k) => w2glass(c, 0, 0, r * (k || 1.25), 0.55), rim = w2shd(col, -0.55);
  const edge = (c, w) => { const sb = ctx.shadowBlur; ctx.shadowBlur = 0; ctx.strokeStyle = c || rim; ctx.lineWidth = w || 0.5; ctx.stroke(); ctx.shadowBlur = sb; };
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
  glowOn(col, 4 + tier * 2 + (leg ? Math.sin(t * 4 + seed) * 3 : 0)); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1.3;
  if (sh === 0) {                                                                                                   // signet
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.strokeStyle = rim; ctx.lineWidth = 2.1; ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = w2lit(col, -r, -r, r, r, 0.35, -0.3); ctx.lineWidth = 1.3; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 0.45; ctx.beginPath(); ctx.arc(0, 0, r, 3.4, 4.5); ctx.stroke();
    ctx.fillStyle = '#ffffff'; circle(0, -r, 1);
  } else if (sh === 1) {                                                                                            // amulet
    w2path([0, -r * 1.3, r, 0, 0, r * 1.3, -r, 0]); ctx.fillStyle = w2lit(col, -r, -r, r, r, 0.4, -0.35); ctx.fill(); edge();
    ctx.fillStyle = 'rgba(0,0,0,.18)'; poly([0, -r * 1.3, r, 0, 0, r * 1.3, 0, 0]); ctx.fillStyle = 'rgba(255,255,255,.3)'; poly([0, -r * 1.3, -r, 0, 0, 0]);
    ctx.fillStyle = '#ffffff'; circle(-r * 0.35, -r * 0.35, Math.max(0.1, r * 0.18));
  } else if (sh === 2) {                                                                                            // fang
    w2path([-r * 0.7, -r, r * 0.7, -r, r * 0.2, r * 1.5]); ctx.fillStyle = w2lit('#efe6cf', -r * 0.7, 0, r * 0.7, 0, 0.3, -0.3); ctx.fill(); edge('#8a7d62');
    ctx.shadowBlur = 0; w2line([-r * 0.8, -r, r * 0.8, -r], col, 1); w2hi([-r * 0.4, -r * 0.6, r * 0.05, r * 1.1], 0.5, 0.4);
  } else if (sh === 3) {                                                                                            // coin
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = w2glass(GOLD, 0, 0, r * 1.2, 0.5); ctx.fill(); edge(w2shd(GOLD, -0.5));
    ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, TAU); ctx.fillStyle = w2shd(GOLD, -0.35); ctx.fill(); edge(w2shd(GOLD, -0.55), 0.35);
    ctx.strokeStyle = 'rgba(255,250,220,.6)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.arc(0, 0, r * 0.75, 3.3, 4.6); ctx.stroke();
  } else if (sh === 4) {                                                                                            // star charm
    ctx.fillStyle = G(col); rays(0, 0, r * 0.45, r * 1.25, 5, t * 1.2 + seed, r * 0.5);
    ctx.shadowBlur = 0; ctx.fillStyle = w2glass('#ffffff', 0, 0, r * 0.5, 0); circle(0, 0, r * 0.32);
  } else if (sh === 5) {                                                                                            // watching eye
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r * 0.8, 0, 0, TAU); ctx.fillStyle = G(col); ctx.fill(); edge();
    ctx.fillStyle = w2shd(col, -0.45); circle(0, 0, r * 0.58); ctx.fillStyle = '#1b1b1b'; circle(0, 0, r * 0.45); ctx.fillStyle = '#ffffff'; circle(-r * 0.18, -r * 0.18, r * 0.14);
  } else if (sh === 6) {                                                                                            // crescent
    ctx.beginPath(); ctx.arc(0, 0, r, 0.6, TAU - 0.6); ctx.quadraticCurveTo(-r * 0.2, 0, r * Math.cos(0.6), r * Math.sin(0.6)); ctx.fillStyle = G(col); ctx.fill(); edge();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 0.45; ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 3.4, 4.6); ctx.stroke();
  } else if (sh === 7) {                                                                                            // ringed orb
    const ring = (q0, q1) => { ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.5, 0.4, q0, q1); ctx.strokeStyle = w2shd(col, -0.4); ctx.lineWidth = 1.7; ctx.stroke(); ctx.strokeStyle = w2shd(col, 0.3); ctx.lineWidth = 1.1; ctx.stroke(); };
    ring(Math.PI, TAU); w2ball(0, 0, r * 0.8, col, 0.6); ctx.shadowBlur = 0; ring(0, Math.PI);
  } else if (sh === 8) {                                                                                            // sunstone
    ctx.fillStyle = G(col, 1.6); rays(0, 0, r * 0.7, r * 1.5, 8, t + seed, r * 0.25);
    ctx.fillStyle = w2glass('#ffffff', 0, 0, r * 0.9, 0); ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, TAU); ctx.fill(); edge(w2shd(col, 0.2), 0.45);
  } else if (sh === 9) for (let i = 0; i < 3; i++) w2ball(Math.cos(t * 3 + i * TAU / 3) * r, Math.sin(t * 3 + i * TAU / 3) * r, r * 0.42, col, 0.6);   // soulstones
  else if (sh === 10) {                                                                                             // feather
    ctx.rotate(0.45);
    w2path([0, -r * 1.55, r * 0.62, -r * 0.7, r * 0.52, r * 0.55, 0, r * 0.95, -r * 0.5, r * 0.6, -r * 0.62, -r * 0.65]); ctx.fillStyle = w2lit(col, -r * 0.6, 0, r * 0.6, 0, 0.35, -0.3); ctx.fill(); edge();
    ctx.shadowBlur = 0; w2line([0, r * 1.6, 0, -r * 1.3], w2shd(col, 0.55), 0.45);
    ctx.strokeStyle = w2shd(col, -0.45); ctx.lineWidth = 0.35; line([r * 0.55, r * 0.05, r * 0.2, -r * 0.15]); line([-r * 0.58, -r * 0.3, -r * 0.2, -r * 0.5]);
  } else if (sh === 11) {                                                                                           // hourglass: the sand runs down and starts again
    const ph = (t * 0.2 + seed * 0.37) % 1, hw = y => r * 0.12 + r * 0.7 * Math.abs(y) / (r * 1.15), ys = -r * 1.05 * (1 - ph) - r * 0.06;
    ctx.shadowBlur = 0;
    w2path([-r * 0.82, -r * 1.15, r * 0.82, -r * 1.15, r * 0.12, 0, r * 0.82, r * 1.15, -r * 0.82, r * 1.15, -r * 0.12, 0]); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill(); edge(w2shd(col, 0.3), 0.4);
    glowOn(col, 5); ctx.fillStyle = col;
    if (ph < 0.97) poly([-hw(ys), ys, hw(ys), ys, r * 0.12, -r * 0.04, -r * 0.12, -r * 0.04]);
    poly([-r * 0.8, r * 1.13, r * 0.8, r * 1.13, 0, r * 1.13 - r * 0.95 * ph - r * 0.08]); ctx.fillRect(-0.2, 0, 0.4, r * 1.1);
    ctx.shadowBlur = 0;
    for (const sy of [-1, 1]) w2paint(() => rr(-r * 1.05, sy < 0 ? -r * 1.5 : r * 1.15, r * 2.1, r * 0.35, 0.4), GOLD, [0, sy * r * 1.15, 0, sy * r * 1.5], { hi: 0.35, lo: -0.38, lw: 0.4 });
    for (const sx of [-1, 1]) w2line([sx * r * 0.98, -r * 1.15, sx * r * 0.98, r * 1.15], GOLD, 0.6);
  } else {                                                                                                          // prism: a crystal turning on its point
    const e = [0, 1, 2, 3].map(i => { const a = t * 1.4 + seed + i * TAU / 4; return [Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.28, Math.sin(a)]; });
    for (let i = 0; i < 4; i++) {
      const p = e[i], q = e[(i + 1) % 4]; if (p[2] + q[2] < -0.05) continue;   // only the faces turned towards us
      const k = -(p[0] + q[0]) / (2 * r);   // lit from the left
      ctx.fillStyle = w2shd(col, k > 0 ? k * 0.55 : k * 0.4); poly([0, -r * 1.55, p[0], p[1], q[0], q[1]]);
      ctx.fillStyle = w2shd(col, k > 0 ? k * 0.3 - 0.2 : k * 0.4 - 0.25); poly([0, r * 1.25, p[0], p[1], q[0], q[1]]);
    }
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.35;
    for (const p of e) if (p[2] > -0.2) line([0, -r * 1.55, p[0], p[1], 0, r * 1.25]);
    ctx.fillStyle = '#ffffff'; circle(-r * 0.2, -r * 0.7, r * 0.12);
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col;
    for (let i = 0; i < 3; i++) { const a = -t * 2 + seed + i * TAU / 3; circle(Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.5 + r * 0.1, r * 0.13); }
  }
  glowOff(); ctx.restore();
}

// Rings are never drawn on a hero, only on their own: a band, with a stone from rare upward. Four shapes, the same for
// every rarity: a plain band, a set stone, a coiled band and (added last, so older styles keep theirs) a double band.
function drawRing(o, t, seed) {
  const tier = o.tier, col = o.col, sh = o.style % 4, band = tier >= 3 ? GOLD : METAL[Math.max(1, tier)], lw = sh === 0 ? 2.6 : sh === 3 ? 1.6 : 2;
  const loop = (q0, q1) => { ctx.beginPath(); ctx.ellipse(0, 2, 7, 8, 0, q0, q1); };
  ctx.save(); ctx.lineJoin = 'round';
  if (tier === 4) glowOn(col, 8 + Math.sin(t * 4 + seed) * 3);
  loop(0, TAU); ctx.strokeStyle = w2shd(band, -0.55); ctx.lineWidth = lw + 1.1; ctx.stroke();
  glowOff();
  loop(0, TAU); ctx.strokeStyle = w2lit(band, -7, -6, 7, 10, 0.3, -0.35); ctx.lineWidth = lw; ctx.stroke();
  loop(2.5, 4.3); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 0.55; ctx.stroke();                          // light on the upper left
  ctx.beginPath(); ctx.ellipse(0, 2, 7 - lw * 0.32, 8 - lw * 0.32, 0, 0.2, 1.4); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 0.5; ctx.stroke();
  if (sh === 2) {   // a coiled band
    ctx.lineWidth = 1; ctx.strokeStyle = w2shd(band, -0.3); loop(0.4, 2.7); ctx.stroke();
    ctx.strokeStyle = w2shd(band, -0.45); ctx.lineWidth = 0.45;
    for (let q = 0.6; q < 2.6; q += 0.42) { const c = Math.cos(q), s2 = Math.sin(q); line([c * 6, 2 + s2 * 7, c * 8, 2 + s2 * 9]); }
  }
  if (sh === 3) {   // a second, thinner band inside the first; from rare up three stones in a row on top
    const inner = (q0, q1) => { ctx.beginPath(); ctx.ellipse(0, 2.4, 4.7, 5.7, 0, q0, q1); };
    inner(0, TAU); ctx.strokeStyle = w2shd(band, -0.55); ctx.lineWidth = 2.3; ctx.stroke();
    inner(0, TAU); ctx.strokeStyle = w2lit(band, -5, -4, 5, 8, 0.3, -0.35); ctx.lineWidth = 1.3; ctx.stroke();
    inner(2.5, 4.3); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 0.45; ctx.stroke();
    if (tier >= 2) {
      if (tier === 4) glowOn(col, 9);
      for (const [px, py, pr] of [[-3.3, -5.4, 1.5], [3.3, -5.4, 1.5], [0, -6.6, 2.1]]) { ctx.fillStyle = w2shd(band, -0.45); circle(px, py + 0.4, pr + 0.55); w2ball(px, py, pr, col, 0.6); }
      glowOff(); ctx.fillStyle = '#ffffff'; circle(-0.7, -7.3, 0.6);
    } else for (const px of [-2.4, 0, 2.4]) w2rivet(px, -5.9, band);
  } else if (sh === 1 || tier >= 2) {
    w2paint(() => rr(-3.6, -9.2, 7.2, 5, 1.5), band, [-3.6, -9.2, 3.6, -4.2], { hi: 0.35, lo: -0.38, bevel: 0.25, bw: 1.1, lw: 0.55 });
    ctx.fillStyle = w2shd(band, 0.35); for (const px of [-2.6, 2.6]) circle(px, -8.6, 0.55);   // prongs
    if (tier === 4) glowOn(col, 10);
    const sc = tier >= 2 ? col : w2shd(band, -0.3);
    if (sh === 1) {
      w2paint(() => w2path([0, -11.5, 3.2, -7, 0, -3.6, -3.2, -7]), sc, [-3.2, -11.5, 3.2, -3.6], { hi: 0.45, lo: -0.4, lw: 0.5 });
      ctx.fillStyle = 'rgba(0,0,0,.18)'; poly([0, -11.5, 3.2, -7, 0, -3.6, 0, -7]); ctx.fillStyle = 'rgba(255,255,255,.25)'; poly([0, -11.5, -3.2, -7, 0, -7]);
    } else w2ball(0, -7, 2.6, sc, 0.6);
    glowOff(); ctx.fillStyle = '#ffffff'; circle(-0.9, -8, 0.8);
  }
  ctx.restore();
}

// A pet beside its hero. it is the pet item, x where it stands (its near edge), shY the hero's shoulder height: the
// flying ones hover there. It grows with its rarity (n = 1 uncommon … 5 mythic): rare pets wear a collar, epic ones
// stand in a pool of light, legendary and mythic ones glow and shed sparks. p.petAct (1 → 0) is a leap as it acts.
const PET_SIZE = [0, 1.15, 1.25, 1.38, 1.55, 1.72, 1.8], PET_FLY = { owl: 4, bat: 6, dragon: 8, wisp: 8, phoenix: 4, moonling: 9, skyling: 9, teapot: 6 };
function drawPet(it, x, t, seed, p, shY) {
  const frac = v => v - Math.floor(v);
  const P = it && (it.type === 'fox' ? FOX_PET : PET_DATA[it.type]), n = P ? RARITY_KEYS.indexOf(it.rarity) + 1 : 0, C = n ? P.cols[n - 1] : null; if (!C) return;
  const [main, alt, glow] = C, kind = it.type, sc = PET_SIZE[n], fly = PET_FLY[kind], act = p.petAct || 0, ga = ctx.globalAlpha;
  const hop = p.moving && !fly ? Math.abs(Math.sin(t * 9 + seed + 1)) * 3 : 0, blink = Math.sin(t * 1.3 + seed) > 0.97;
  const dark = shade(main, -0.35), lite = shade(main, 0.35), eye = n >= 3 ? glow : '#1b1b1b', rim = p2sh(main, -0.48);
  const collar = (cx, cy, w) => {
    if (n < 2) return; const c = n >= 4 ? GOLD : glow;
    p2part(() => p2R(cx, cy, w, 1.6, 0.6), p2lin(c, 0, cy, 0, cy + 1.6, 0.4, -0.35), p2sh(c, -0.5), 0.4); p2ball(cx + w * 0.6, cy + 2, 1.2, n >= 4 ? glow : GOLD, 0.5);
  };
  ctx.save(); ctx.translate(x - 12.5 * sc, 0); ctx.scale(sc, sc);
  if (n >= 3) {   // light on the ground
    ctx.save(); ctx.globalAlpha = ga * (0.2 + 0.07 * Math.sin(t * 2.4 + seed)) * (n >= 4 ? 1.5 : 1); ctx.fillStyle = glow; oval(0, 0, 12 + n, 3); ctx.restore();
  }
  ctx.translate(Math.sin(act * Math.PI) * 4, -hop - Math.sin(act * Math.PI) * 9 + (fly ? shY / sc + fly + Math.sin(t * 2.4 + seed) * 2 : 0)); ctx.lineCap = 'round';
  if (n >= 4) glowOn(glow, 7 + Math.sin(t * 3 + seed) * 2 + act * 10);
  if (kind === 'cat') {
    const tail = Math.sin(t * 3 + seed) * 3, legs = () => { p2R(-5, -3, 2.4, 3, 0.6); p2R(3, -3, 2.4, 3, 0.6); };
    const ears = () => { p2P([3.2, -12, 4, -16.5, 6.6, -13]); p2P([7, -13.2, 9.6, -16.5, 10, -11.8]); };
    p2tail(() => { ctx.beginPath(); ctx.moveTo(-6, -4); ctx.quadraticCurveTo(-12, -8, -10 + tail, -15); }, main, 2.4);
    if (n >= 4) { p2ball(-10 + tail, -15, 2.2, alt, 0.35); p2ball(6, -9.5, 6.4, alt, 0.3); }   // a lion's tuft and mane
    p2rim(() => { legs(); p2E(0, -4.5, 7, 4.5); }, rim); glowOff();
    p2fill(legs, p2lin(main, 0, -3, 0, 0, 0, -0.24)); p2fill(() => p2E(0, -4.5, 7, 4.5), p2rad(main, 0, -4.5, 7));
    p2fill(() => p2E(1, -2.6, 4, 1.8), p2lin(alt, 0, -4.4, 0, -0.8, 0.2, -0.15));
    if (n < 4) { ctx.strokeStyle = alt; ctx.lineWidth = 1; ctx.beginPath(); for (const s of [-3, 0, 3]) { ctx.moveTo(s, -8.1); ctx.lineTo(s, -6.1); } ctx.stroke(); }
    p2rim(() => { ears(); p2E(6.5, -9.5, 4.3, 4.3); }, rim, 0.95);
    p2fill(ears, p2lin(main, 4, -16.5, 9, -11, 0.2, -0.24)); p2fill(() => { p2P([4.1, -12.7, 4.5, -15.2, 5.8, -13.1]); p2P([7.8, -13.2, 9.3, -15.2, 9.4, -12.4]); }, alt);
    p2fill(() => p2E(6.5, -9.5, 4.3, 4.3), p2rad(main, 6.5, -9.5, 4.3));
    p2fill(() => p2E(8.6, -8, 2, 1.4), p2rad(alt, 8.6, -8, 2, 0.3, -0.15)); ctx.fillStyle = '#e8788a'; circle(10, -8.8, 0.6);
    if (n === 5) { p2fill(() => { p2P([7.6, -7.4, 8.1, -3.4, 8.7, -7.4]); p2P([9.3, -7.4, 9.8, -3.8, 10.3, -7.6]); }, '#ffffff'); }
    collar(2.8, -6.4, 5.2);
    p2eye(5.6, -10.2, 1.2, glow, blink, 1); p2eye(8.8, -10.2, 1.2, glow, blink, 1);
  } else if (kind === 'dog' || kind === 'wolf') {
    const wolf = kind === 'wolf', wag = Math.sin(t * (wolf ? 4 : 9) + seed) * 2.5, up = wolf && act > 0.15;   // the wolf throws its head back to howl
    const legs = () => { p2R(-6.5, -4, 2.7, 4, 0.7); p2R(3, -4, 2.7, 4, 0.7); }, ruff = [3, -10.5, 8, -9, 5, -4];
    p2tail(() => { ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(wolf ? -13 : -10 + wag, wolf ? -5 + wag * 0.5 : -13); }, main, wolf ? 3.6 : 2.6);
    if (!wolf && n === 5) { ctx.fillStyle = glow; for (const [fx, fh] of [[-6, 4], [-3, 5.5], [0, 5], [3, 4]]) poly([fx - 1.6, -9.5, fx + Math.sin(t * 8 + fx) * 1.2, -9.5 - fh - Math.sin(t * 11 + fx) * 1.4, fx + 1.6, -9.5]); }
    p2rim(() => { legs(); p2R(-8, -10, 15, 7, 3); if (wolf) p2P(ruff); }, rim); glowOff();
    p2fill(legs, p2lin(main, 0, -4, 0, 0, 0, -0.24)); p2fill(() => p2R(-8, -10, 15, 7, 3), p2rad(main, -0.5, -6.5, 8.5));
    p2fill(() => p2E(0.5, -4.2, 5, 1.6), p2lin(alt, 0, -5.8, 0, -2.6, 0.2, -0.15)); if (wolf) p2fill(() => p2P(ruff), p2lin(alt, 3, -10.5, 7, -5, 0.25, -0.2));
    ctx.save(); ctx.translate(8, -12); if (up) ctx.rotate(-0.75);
    const ears = () => { p2P([-4, -2.6, -3.4, -9, 0, -4.2]); p2P([0.4, -4.2, 3, -9, 4.2, -2.2]); };
    p2rim(() => { p2E(0, 0, 4.8, 4.8); p2R(1.5, -0.5, 6, 4, 1.8); if (wolf) ears(); }, rim, 0.95);
    if (wolf) { p2fill(ears, p2lin(main, -3, -9, 3, -3, 0.2, -0.24)); p2fill(() => { p2P([-3.1, -4, -3, -7.4, -1.2, -4.6]); p2P([1.4, -4.4, 2.9, -7.4, 3.5, -3.4]); }, alt); }
    p2fill(() => p2E(0, 0, 4.8, 4.8), p2rad(main, 0, 0, 4.8)); p2fill(() => p2R(1.5, -0.5, 6, 4, 1.8), p2lin(alt, 3, -0.5, 4, 3.5, 0.25, -0.2));
    if (!wolf) p2part(() => p2E(-3.2, 1, 2, 4), p2rad(dark, -3.2, 0, 4, 0.2, -0.24), p2sh(dark, -0.45), 0.42);
    p2ball(7, 0.1, 1.1, '#1b1b1b', 0.45); p2eye(1.4, -1.5, 1.15, eye, blink);
    ctx.restore(); collar(4.4, -8.2, 5.6);
    if (!wolf && n >= 3) {   // spikes on its collar
      p2fill(() => { for (const s of [5, 7, 9]) p2P([s - 0.8, -6.6, s, -4.4, s + 0.8, -6.6]); }, METAL[4]); p2fill(() => { for (const s of [5, 7, 9]) p2P([s, -6.6, s, -4.4, s + 0.8, -6.6]); }, 'rgba(20,24,34,.3)');
    }
    if (up) { ctx.strokeStyle = glow; ctx.lineWidth = 1.2; for (const r of [5, 9, 13]) { ctx.globalAlpha = ga * act * (1 - r / 18); ctx.beginPath(); ctx.arc(13, -20, r, -1.5, 0.2); ctx.stroke(); } ctx.globalAlpha = ga; }
  } else if (kind === 'rabbit') {
    const tw = Math.sin(t * 6 + seed) * 0.12, legs = () => { p2R(-4.5, -2.5, 2.4, 2.6, 0.7); p2R(2.6, -2.5, 2.4, 2.6, 0.7); };
    p2rim(() => { legs(); p2E(0, -4.6, 6.5, 4.8); p2E(6, -10.5, 4.2, 4.2); }, rim); glowOff();
    p2fill(legs, p2lin(main, 0, -2.5, 0, 0, 0, -0.24)); p2fill(() => p2E(0, -4.6, 6.5, 4.8), p2rad(main, 0, -4.6, 6.5));
    p2fill(() => p2E(1.5, -2.8, 3.4, 1.8), p2lin(alt, 0, -4.6, 0, -1, 0.2, -0.15)); p2ball(-6.4, -4.6, 2.4, alt, 0.35);
    [[4.6, -0.18 + tw - act * 0.5], [7.6, 0.12 + tw - act * 0.5]].forEach(([ex, rot], i) => {
      const c = i ? main : p2sh(main, -0.16);   // the far ear a little darker
      ctx.save(); ctx.translate(ex, -13.5); ctx.rotate(rot);
      p2part(() => p2E(0, -5, 1.8, 5.6), p2lin(c, -1.8, -6, 1.8, -6, 0.22, -0.24), rim, 0.45); p2fill(() => p2E(0, -5, 0.8, 3.8), p2lin(alt, -0.8, -5, 0.8, -5, 0.1, -0.2));
      if (n >= 4) p2ball(0, -10, 1.1, glow, 0.5);
      ctx.restore();
    });
    p2part(() => p2E(6, -10.5, 4.2, 4.2), p2rad(main, 6, -10.5, 4.2), rim, 0.45);
    collar(3, -7.2, 5.6);
    if (n === 5) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(-0.5, -5, 3.2, 0, TAU); ctx.stroke(); line([-0.5, -5, -0.5 + Math.cos(t * 2) * 2.4, -5 + Math.sin(t * 2) * 2.4]); line([-0.5, -5, -0.5, -7]); }   // a clock on its side
    p2eye(7.4, -11, 1.2, eye, blink); ctx.fillStyle = '#f08a9a'; circle(10, -10, 0.8);
  } else if (kind === 'turtle') {
    const peek = Math.sin(t * 1.6 + seed) * 0.8, tl = [-8, -3, -12, -1.4, -8, -1];
    const shell = () => { ctx.moveTo(-9, -2.4); ctx.ellipse(0, -2.4, 9, 9, 0, Math.PI, 0); ctx.closePath(); };
    p2rim(() => { p2E(-5.5, -1.6, 2.2, 1.8); p2E(5, -1.6, 2.2, 1.8); p2P(tl); p2E(10.4 + peek, -5.6, 3.6, 3); ctx.rect(6, -5.6, 4 + peek, 3); }, rim);
    p2fill(() => { p2P(tl); p2E(-5.5, -1.6, 2.2, 1.8); p2E(5, -1.6, 2.2, 1.8); }, p2lin(main, 0, -3.4, 0, 0.2, 0.22, -0.24));
    p2fill(() => ctx.rect(6, -5.6, 4 + peek, 3), p2lin(main, 0, -5.6, 0, -2.6, 0.2, -0.24));
    ctx.translate(peek, 0); p2fill(() => p2E(10.4, -5.6, 3.6, 3), p2rad(main, 10.4, -5.6, 3.6)); ctx.translate(-peek, 0);
    p2rim(shell, p2sh(alt, -0.55)); glowOff(); p2fill(shell, p2rad(alt, -1, -6.5, 9.5, 0.3, -0.25));
    const sa = p2sh(alt, 0.3); p2part(() => { p2P([-3, -5, -1.6, -9, 1.6, -9, 3, -5, 0, -3.4]); p2P([-7.4, -4, -5.8, -7.6, -3.8, -5, -5, -3]); p2P([7.4, -4, 5.8, -7.6, 3.8, -5, 5, -3]); }, p2lin(sa, -6, -9, 6, -3, 0.2, -0.22), p2sh(alt, -0.24), 0.45);
    const sb = p2sh(alt, -0.24); p2part(() => p2R(-9.4, -3.6, 18.8, 1.8, 0.9), p2lin(sb, 0, -3.6, 0, -1.8, 0.25, -0.24), p2sh(alt, -0.62), 0.45);
    ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(0, -2.4, 7.5, 7.5, 0, Math.PI * 1.13, Math.PI * 1.42); ctx.stroke();   // the shine on the shell
    if (n === 2) p2part(() => { for (const [mx, my] of [[-4, -10], [0, -11.4], [4, -10]]) p2E(mx, my, 1.7, 1.7); }, p2lin('#7fd43a', -4, -13, -1, -8.5, 0.35, -0.25), p2sh('#7fd43a', -0.5), 0.4);   // moss
    if (n >= 3) {   // crystals
      const cr = []; for (const [gx, gh] of [[-4.4, 4.5], [0, 7], [4.4, 4.5]]) { const gy = -10.4 + Math.abs(gx) * 0.35; cr.push([gx, gy, gh]); }
      ctx.fillStyle = glow; if (n >= 4) glowOn(glow, 6);
      for (const [gx, gy, gh] of cr) poly([gx - 1.8, gy + 1, gx, gy - gh, gx + 1.8, gy + 1]);
      glowOff(); ctx.strokeStyle = p2sh(glow, -0.45); ctx.lineWidth = 0.4; ctx.lineJoin = 'round';
      p2fill(() => { for (const [gx, gy, gh] of cr) p2P([gx + 0.2, gy + 1, gx, gy - gh, gx + 1.8, gy + 1]); }, 'rgba(20,10,40,.22)'); ctx.beginPath(); for (const [gx, gy, gh] of cr) { ctx.moveTo(gx - 1.8, gy + 1); ctx.lineTo(gx, gy - gh); ctx.lineTo(gx + 1.8, gy + 1); } ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; poly([-0.8, -10.4, 0, -16.4, 0.1, -10.4]); p2fill(() => { p2P([-5.6, -8, -4.4, -13.3, -4.3, -8]); p2P([3.2, -8, 4.4, -13.3, 4.5, -8]); }, 'rgba(255,255,255,.4)');
    }
    p2eye(11.8 + peek, -6.4, 1.05, eye, blink);
  } else if (kind === 'frog') {
    const br = Math.sin(t * 3 + seed) * 0.6, legs = () => { p2E(-5.5, -1.6, 3.2, 1.9); p2E(5.5, -1.6, 3.2, 1.9); };
    p2rim(() => { legs(); p2E(0, -4.4, 7.2, 4.6 + br * 0.4); p2E(-3, -8.6, 2.7, 2.7); p2E(3.6, -8.6, 2.7, 2.7); }, rim); glowOff();
    p2fill(() => p2E(-5.5, -1.6, 3.2, 1.9), p2rad(dark, -5.5, -1.6, 3.2, 0.2, -0.24)); p2fill(() => p2E(5.5, -1.6, 3.2, 1.9), p2rad(dark, 5.5, -1.6, 3.2, 0.2, -0.24));
    p2fill(() => p2E(-3, -8.6, 2.7, 2.7), p2rad(main, -3, -8.6, 2.7)); p2fill(() => p2E(3.6, -8.6, 2.7, 2.7), p2rad(main, 3.6, -8.6, 2.7));
    p2fill(() => p2E(0, -4.4, 7.2, 4.6 + br * 0.4), p2rad(main, 0, -4.4, 7.2));
    p2fill(() => p2E(0.5, -2.6, 4.6, 2.2 + br), p2lin(alt, 0, -4.8, 0, -0.4, 0.2, -0.15));
    for (const ex of [-3, 3.6]) {
      if (blink) { p2fill(() => p2E(ex, -9, 1.8, 1.8), p2rad(main, ex, -9, 1.8)); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 0.5; line([ex - 1.4, -8.9, ex + 1.4, -8.9]); }
      else { p2part(() => p2E(ex, -9, 1.8, 1.8), p2rad('#ffffff', ex, -9, 1.8, 0, -0.2), 'rgba(0,0,0,.35)', 0.35); p2eye(ex + 0.4, -9, 1, '#1b1b1b', false); }
    }
    p2fill(() => { p2E(-4.8, -4.8, 0.9, 0.9); p2E(-1.6, -6.2, 0.8, 0.8); p2E(5.2, -5, 0.8, 0.8); }, n >= 2 ? glow : lite);
    if (n >= 4) { p2part(() => p2P([-3.4, -10.8, -3.8, -15, -1.6, -12.8, 0.3, -16, 2.2, -12.8, 4.4, -15, 4, -10.8]), p2lin(GOLD, -3, -16, 4, -10.8, 0.35, -0.35), p2sh(GOLD, -0.5), 0.45); p2ball(0.3, -12.2, 0.9, glow, 0.6); }   // a crown
  } else if (kind === 'slime') {
    const sq = Math.sin(t * 4 + seed) * 0.9 - act * 2, body = () => { ctx.moveTo(-8 - sq, 0); ctx.ellipse(0, 0, 8 + sq, 9 - sq, 0, Math.PI, 0); ctx.closePath(); };
    ctx.save(); ctx.globalAlpha *= 0.88; p2fill(body, p2rad(main, -1, -4, 9.5, 0.35, -0.28)); glowOff();
    ctx.lineJoin = 'round'; ctx.strokeStyle = p2sh(main, -0.45); ctx.lineWidth = 0.7; ctx.stroke();
    if (n >= 3) { ctx.fillStyle = glow; for (let i = 0; i < 4; i++) circle(Math.sin(i * 2.4 + seed) * 4.6, -1.6 - ((t * 1.6 + i * 1.7) % 5), 0.8); }   // bubbles rising inside
    ctx.restore(); const sb = ctx.shadowBlur; glowOff();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(0, 0, 6.7 + sq, 7.7 - sq, 0, Math.PI * 1.1, Math.PI * 1.34); ctx.stroke();
    ctx.fillStyle = alt; oval(-3.5, -5.5, 1.9, 1.3); ctx.fillStyle = 'rgba(255,255,255,.85)'; circle(-4.1, -5.9, 0.55);
    p2eye(1, -3.6, 1.25, '#1b1b1b', blink); p2eye(5, -3.6, 1.25, '#1b1b1b', blink);
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(3, -2.6, 1.2, 0.2, 2.9); ctx.stroke();
    if (n >= 4) {
      const cy = -8.2 + sq; ctx.shadowColor = glow; ctx.shadowBlur = sb; ctx.translate(0, cy);
      p2part(() => p2P([-4, 0, -4.6, -5, -2, -2.6, 0, -6, 2, -2.6, 4.6, -5, 4, 0]), p2lin(GOLD, -3, -6, 4, 0, 0.35, -0.35), p2sh(GOLD, -0.5), 0.45);
      p2ball(0, -1.6, 1, n === 5 ? '#ffffff' : '#e0305a', 0.5); ctx.translate(0, -cy); glowOff();
    }
  } else if (kind === 'owl') {
    const fl = Math.sin(t * 10 + seed) * 3, wl = [-4, -2, -13, -5 - fl, -5, 4], wr = [4, -2, 13, -5 - fl, 5, 4], tufts = () => { p2P([-4.5, -5, -4.8, -9.5, -1.5, -6.2]); p2P([4.5, -5, 4.8, -9.5, 1.5, -6.2]); };
    if (n >= 4) { ctx.strokeStyle = glow; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0.4, -12.5, 5, 1.7, 0, 0, TAU); ctx.stroke(); }   // a halo
    p2part(() => p2P(wl), p2lin(dark, -13, -7, -4, 3, 0.28, -0.1), p2sh(dark, -0.5), 0.42); p2part(() => p2P(wr), p2lin(dark, 4, -7, 13, 3, 0.15, -0.22), p2sh(dark, -0.5), 0.42);
    ctx.strokeStyle = p2sh(dark, -0.24); ctx.lineWidth = 0.45; ctx.beginPath(); ctx.moveTo(-5.2, 0.6); ctx.lineTo(-11.6, -4.4 - fl); ctx.moveTo(5.2, 0.6); ctx.lineTo(11.6, -4.4 - fl); ctx.stroke();
    p2rim(() => { p2E(0, 0, 5.5, 7); tufts(); }, rim); glowOff();
    p2fill(tufts, p2lin(main, -5, -9.5, 5, -5, 0.2, -0.24)); p2fill(() => p2E(0, 0, 5.5, 7), p2rad(main, 0, -1, 7));
    p2fill(() => p2E(0.5, 2.5, 3.4, 3.6), p2rad(alt, 0.5, 2.2, 3.6, 0.2, -0.15)); p2fill(() => { for (const [vx, vy] of [[-1, 1.6], [1.8, 1.6], [0.4, 3.6]]) p2P([vx - 0.9, vy, vx, vy + 1.3, vx + 0.9, vy]); }, main);
    const disc = n >= 3 ? glow : '#ffffff';
    for (const ex of [-1.4, 3]) {
      if (blink) { p2fill(() => p2E(ex, -2.4, 2.3, 2.3), p2rad(main, ex, -2.4, 2.3)); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 0.5; line([ex - 1.7, -2.3, ex + 1.7, -2.3]); }
      else { p2part(() => p2E(ex, -2.4, 2.3, 2.3), p2rad(disc, ex, -2.4, 2.3, 0.25, -0.25), 'rgba(0,0,0,.3)', 0.4); p2eye(ex + 0.5, -2.4, 1.15, '#1b1b1b', false); }
    }
    p2part(() => p2P([0, -0.8, 2, -0.8, 1.2, 1.4]), p2lin('#e8a23a', 0, -0.8, 2, 1.4, 0.3, -0.24), '#8a5a14', 0.35);
    if (n === 5) { p2ball(0.8, -5.6, 1.5, '#ffffff', 0); ctx.fillStyle = glow; circle(0.8, -5.6, 0.8); ctx.fillStyle = '#ffffff'; circle(0.55, -5.85, 0.28); }   // the third eye
  } else if (kind === 'bat') {
    const fl = Math.sin(t * 14 + seed) * 4, wl = [-3, -1, -14, -6 - fl, -11, 1, -7, -1 + fl * 0.3, -4, 3], wr = [3, -1, 14, -6 - fl, 11, 1, 7, -1 + fl * 0.3, 4, 3];
    const ears = () => { p2P([-3.8, -3.5, -3.4, -9, -0.8, -4.6]); p2P([3.8, -3.5, 3.4, -9, 0.8, -4.6]); };
    p2part(() => p2P(wl), p2lin(alt, -14, -6, -3, 3, 0.22, -0.12), p2sh(alt, -0.5), 0.42); p2part(() => p2P(wr), p2lin(alt, 3, -6, 14, 3, 0.1, -0.22), p2sh(alt, -0.5), 0.42);
    p2rim(() => { p2E(0, 0, 4.4, 5.2); ears(); }, rim); glowOff();
    p2fill(ears, p2lin(main, -4, -9, 4, -4, 0.2, -0.24)); p2fill(() => { p2P([-3.1, -4.4, -3.1, -7.4, -1.6, -4.9]); p2P([3.1, -4.4, 3.1, -7.4, 1.6, -4.9]); }, alt);
    p2fill(() => p2E(0, 0, 4.4, 5.2), p2rad(main, 0, -0.5, 5.2)); p2fill(() => p2E(0.2, 1.4, 2.6, 2.8), p2rad(p2sh(main, 0.18), 0.2, 1.2, 2.8, 0.15, -0.12));
    ctx.strokeStyle = shade(alt, 0.25); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-3, -1); ctx.lineTo(-13, -5.6 - fl); ctx.moveTo(3, -1); ctx.lineTo(13, -5.6 - fl); ctx.stroke();
    p2eye(-1.5, -1.2, 1.2, glow, blink); p2eye(1.9, -1.2, 1.2, glow, blink);
    p2fill(() => { p2P([-1, 1.6, -0.3, 3.8, 0.4, 1.6]); p2P([0.6, 1.6, 1.2, 3.8, 1.9, 1.6]); }, '#fff');
  } else if (kind === 'dragon') {
    const fl = Math.sin(t * 9 + seed) * 3.5, far = dark, near = p2sh(main, -0.2), sn = [8, -4.6, 13, -3.4, 8.4, -1.4];
    p2part(() => p2P([-2, -3, -12, -12 - fl, -10, -1, -5, -2 + fl * 0.3]), p2lin(far, -12, -12, -3, -1, 0.15, -0.25), p2sh(far, -0.45), 0.42);
    p2part(() => p2P([2, -3, 10, -13 - fl, 8, -2]), p2lin(near, 2, -13, 10, -2, 0.2, -0.25), p2sh(near, -0.45), 0.42);
    ctx.strokeStyle = p2sh(dark, -0.24); ctx.lineWidth = 0.45; ctx.beginPath(); ctx.moveTo(-11.4, -11.2 - fl); ctx.lineTo(-7.4, -1.6 + fl * 0.15); ctx.moveTo(9.6, -12.2 - fl); ctx.lineTo(5, -2.6); ctx.stroke();
    p2tail(() => { ctx.beginPath(); ctx.moveTo(-4, 2); ctx.quadraticCurveTo(-11, 5, -12, -1); }, main, 2.6);
    p2part(() => p2P([-14, -0.4, -12, -4.4, -10, -0.4]), p2lin(glow, -14, -4.4, -10, -0.4, 0.3, -0.24), p2sh(glow, -0.5), 0.4);
    p2rim(() => { p2E(0, 0, 5.8, 4.8); p2E(6, -4.6, 4, 4); p2P(sn); }, rim); glowOff();
    p2fill(() => p2E(0, 0, 5.8, 4.8), p2rad(main, 0, -0.5, 6)); p2fill(() => p2P(sn), p2lin(main, 8, -4.6, 12, -1.5, 0.15, -0.24)); p2fill(() => p2E(6, -4.6, 4, 4), p2rad(main, 6, -4.6, 4));
    p2fill(() => p2E(0.6, 1.6, 3.6, 2.4), p2lin(alt, 0, -0.8, 0, 4, 0.2, -0.15)); ctx.strokeStyle = p2sh(alt, -0.28); ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(-2, 0.7); ctx.lineTo(3.2, 0.7); ctx.moveTo(-2, 2.6); ctx.lineTo(3.2, 2.6); ctx.stroke();
    p2part(() => { p2P([4, -7.4, 4.4, -12, 6.4, -7.8]); p2P([6.8, -7.8, 8.4, -11.6, 9, -7.2]); }, p2lin(GOLD, 4, -12, 9, -7, 0.35, -0.35), p2sh(GOLD, -0.5), 0.4);
    if (n === 5) { p2fill(() => { for (const s of [-4, -1, 2]) p2P([s - 1.2, -4, s, -7.4, s + 1.2, -4]); }, glow); }
    ctx.fillStyle = p2sh(main, -0.55); circle(12, -3.5, 0.35); p2eye(7.2, -5.2, 1.15, n >= 4 ? '#fff6c2' : '#1b1b1b', blink, 1);
    if (act > 0.2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ga * act; ctx.fillStyle = glow; poly([13, -3.2, 25, -7, 23, -2.6, 26, 1.5]); ctx.fillStyle = '#fff6c2'; poly([13, -3.2, 20, -4.6, 19, -1]); ctx.restore(); }
  } else if (kind === 'wisp') {
    const fl = Math.sin(t * 7 + seed), r = 4.6 + fl * 0.4 + act * 1.5;
    ctx.save(); ctx.globalAlpha *= 0.35; ctx.fillStyle = main; circle(0, 0, r * 1.75); ctx.restore();
    p2fill(() => { ctx.moveTo(-r, 0); ctx.quadraticCurveTo(-r * 0.9, -6, -2 + fl * 1.6, -12.5); ctx.quadraticCurveTo(1.4, -9, 1.8, -7); ctx.quadraticCurveTo(r * 1.1, -4, r, 0); ctx.arc(0, 0, r, 0, Math.PI); }, p2rad(main, -0.5, -3, 7.5, 0.45, -0.22)); glowOff();
    ctx.lineJoin = 'round'; ctx.strokeStyle = p2sh(main, -0.25); ctx.lineWidth = 0.5; ctx.stroke();
    p2fill(() => p2E(0.4, 0.4, r * 0.62, r * 0.7), p2rad(alt, 0.4, 0.2, 3.3, 0.35, -0.1));
    if (blink) { ctx.strokeStyle = '#2a2430'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-1.6, 0); ctx.lineTo(0, 0); ctx.moveTo(1.4, 0); ctx.lineTo(3, 0); ctx.stroke(); }
    else { p2fill(() => { p2E(-0.8, -0.2, 0.82, 1.25); p2E(2.2, -0.2, 0.82, 1.25); }, '#2a2430'); p2fill(() => { p2E(-1.05, -0.7, 0.34, 0.34); p2E(1.95, -0.7, 0.34, 0.34); }, '#ffffff'); }
    const m = n >= 4 ? 3 : n >= 2 ? 2 : 1; ctx.fillStyle = alt; for (let i = 0; i < m; i++) { const a = t * 2 + seed + i * TAU / m; circle(Math.cos(a) * 9, Math.sin(a) * 3.4, 1.1); }
  } else if (kind === 'mimic') {
    const jaw = Math.max(0, Math.sin(t * 2.2 + seed)) * 2.4 + act * 5 + 1.4, tongue = () => { ctx.moveTo(1, -7.6); ctx.quadraticCurveTo(8, -9, 10 + Math.sin(t * 4), -4.6); ctx.quadraticCurveTo(8.4, -3, 7.6, -5.4); ctx.quadraticCurveTo(5, -7, 1, -6.6); ctx.closePath(); };
    p2part(() => p2R(-8, -7.5, 16, 7.5, 1.5), p2lin(dark, 0, -7.5, 0, 0, 0.15, -0.24), p2sh(dark, -0.5), 0.5); glowOff();
    p2fill(() => p2R(-7.4, -6.8, 14.8, 6, 1.2), p2lin(main, -7.4, -6.8, 7.4, -0.8, 0.22, -0.28)); ctx.strokeStyle = p2sh(main, -0.24); ctx.lineWidth = 0.35; line([-7, -4.7, 7, -4.7]); line([-7, -2.7, 7, -2.7]);
    ctx.fillStyle = '#2a0d12'; ctx.fillRect(-7.4, -7.5 - jaw, 14.8, jaw + 0.5);
    p2part(() => { for (const [gx, gy] of [[-4, -7.6], [0, -8.2], [4, -7.6]]) p2E(gx, gy, 2.2, 1.1); }, p2lin('#ffd95a', 0, -9.3, 0, -6.5, 0.35, -0.24), '#9a6a14', 0.35); p2fill(() => { for (const [gx, gy] of [[-4, -7.6], [0, -8.2], [4, -7.6]]) p2E(gx - 0.9, gy - 0.4, 0.35, 0.35); }, 'rgba(255,255,255,.8)');
    p2part(tongue, p2lin('#e8485a', 1, -9, 9, -4, 0.25, -0.25), p2sh('#e8485a', -0.45), 0.4);   // the tongue
    ctx.save(); ctx.translate(-8, -7.5 - jaw); ctx.rotate(-0.06 * jaw);
    p2part(() => { ctx.moveTo(0, 0); ctx.lineTo(0, -2.4); ctx.quadraticCurveTo(8, -8.6, 16, -2.4); ctx.lineTo(16, 0); ctx.closePath(); }, p2lin(dark, 0, -6, 0, 0, 0.2, -0.25), p2sh(dark, -0.5), 0.5);
    p2fill(() => { ctx.moveTo(1, -0.8); ctx.lineTo(1, -2.4); ctx.quadraticCurveTo(8, -7.2, 15, -2.4); ctx.lineTo(15, -0.8); ctx.closePath(); }, p2lin(main, 1, -6, 15, -1, 0.25, -0.25));
    ctx.beginPath(); for (let i = 0; i < 5; i++) p2P([1.4 + i * 2.8, 0, 2.8 + i * 2.8, 2.6, 4.2 + i * 2.8, 0]); ctx.fillStyle = '#fffbe8'; ctx.fill(); ctx.strokeStyle = 'rgba(90,60,40,.45)'; ctx.lineWidth = 0.3; ctx.stroke();
    p2eye(5.4, -3.2, 1.35, n >= 3 ? glow : '#ffe14a', blink); p2eye(10.6, -3.2, 1.35, n >= 3 ? glow : '#ffe14a', blink);
    ctx.restore();
    const riv = (d, r) => () => { for (const sx of [-5.8, 4.2]) for (const ry of [-5.6, -2]) p2E(sx + 0.8 - d, ry - d, r, r); };
    p2part(() => { ctx.rect(-5.8, -6.8, 1.6, 6); ctx.rect(4.2, -6.8, 1.6, 6); }, p2lin(alt, 0, -6.8, 0, -0.8, 0.3, -0.24), p2sh(alt, -0.5), 0.35); p2fill(riv(0, 0.5), p2sh(alt, -0.55)); p2fill(riv(0.15, 0.22), p2sh(alt, 0.5));
    p2part(() => p2R(-1.6, -6, 3.2, 3, 0.8), p2lin(glow, -1.6, -6, 1.6, -3, 0.35, -0.24), p2sh(glow, -0.5), 0.4); ctx.fillStyle = '#2a0d12'; circle(0, -4.8, 0.45); ctx.fillRect(-0.18, -4.8, 0.36, 1);
  } else if (kind === 'moonling') {   // a little moon with a toothy grin, a shadow that turns across it, tendrils and stars
    const r = 6 + act * 1.4, ph = Math.sin(t * 0.5 + seed), sway = Math.sin(t * 2.2 + seed);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.22 + 0.08 * Math.sin(t * 2 + seed) + act * 0.3; ctx.fillStyle = glow; circle(0, -2, r * 2); ctx.globalAlpha *= 0.6; circle(0, -2, r * 1.45); ctx.restore();
    ctx.strokeStyle = alt; ctx.lineWidth = 1.1;   // two tendrils hang under it
    for (const sx of [-2.4, 2.2]) { ctx.beginPath(); ctx.moveTo(sx, -2 + r * 0.8); ctx.quadraticCurveTo(sx + sway * 1.6, r + 2, sx - sway * 1.2 + (sx < 0 ? -1 : 1), r + 5.5); ctx.stroke(); }
    p2rim(() => p2E(0, -2, r, r), rim); glowOff();
    p2fill(() => p2E(0, -2, r, r), p2rad(main, -1.6, -3.8, r * 1.35, 0.35, -0.2));
    p2fill(() => { p2E(-3, -5.2, 1.2, 0.95); p2E(3.1, 0.4, 1.5, 1.15); p2E(-3.6, 0.2, 0.7, 0.6); p2E(1.8, -5.8, 0.6, 0.5); }, shade(main, -0.16));   // craters
    ctx.save(); ctx.beginPath(); ctx.arc(0, -2, r, 0, TAU); ctx.clip();   // the shadow of its phase, sliding across
    ctx.fillStyle = 'rgba(28,24,70,.5)'; ctx.beginPath(); ctx.arc(-r * 1.15 + ph * r * 0.35, -2, r * 0.95, 0, TAU); ctx.fill(); ctx.restore();
    p2eye(-1.6, -3.2, 1.15, glow, blink); p2eye(2.4, -3.2, 1.15, glow, blink);
    const m = 0.9 + act * 1.6;   // the grin opens as it calls the moonbeam
    ctx.fillStyle = '#241a3a'; ctx.beginPath(); ctx.moveTo(-2.6, 0.4); ctx.quadraticCurveTo(0.4, 2 + m, 3.4, 0.4); ctx.quadraticCurveTo(0.4, 1.2, -2.6, 0.4); ctx.fill();
    ctx.fillStyle = '#ffffff'; for (const fx of [-1.5, 0.2, 1.9]) poly([fx - 0.45, 0.6 + (fx === 0.2 ? 0.25 : 0), fx, 1.5 + m * 0.4, fx + 0.45, 0.6 + (fx === 0.2 ? 0.25 : 0)]);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow;   // three small stars go round it
    for (let i = 0; i < 3; i++) { const a = t * 1.3 + seed + i * TAU / 3, sx = Math.cos(a) * (r + 4), sy = -2 + Math.sin(a) * 3, k = 0.9 + 0.5 * Math.sin(t * 5 + i);
      ctx.globalAlpha = ga * (Math.sin(a) > 0 ? 0.95 : 0.5); poly([sx, sy - 2 * k, sx + 0.5 * k, sy - 0.5 * k, sx + 2 * k, sy, sx + 0.5 * k, sy + 0.5 * k, sx, sy + 2 * k, sx - 0.5 * k, sy + 0.5 * k, sx - 2 * k, sy, sx - 0.5 * k, sy - 0.5 * k]); }
    ctx.restore();
  } else if (kind === 'skyling') {   // a little whale of grey stone with a tiny temple on its back, swimming in the air
    const sw = Math.sin(t * 2 + seed), tl = Math.sin(t * 2.4 + seed) * 0.35, m = act;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.18 + act * 0.3; ctx.fillStyle = glow; oval(0, -2, 13, 8); ctx.restore();
    ctx.save(); ctx.translate(-8.5, -2.5); ctx.rotate(tl); ctx.fillStyle = shade(main, -0.2); poly([0, 0, -5, -4.5, -3.6, 0, -5, 4, 0, 1]); ctx.restore();   // the flukes
    const body = () => { ctx.moveTo(10, -1.5); ctx.bezierCurveTo(10, -7, 3, -8, -2, -6.6); ctx.bezierCurveTo(-6, -5.6, -8, -4, -9, -2.6); ctx.lineTo(-9, -1.6); ctx.bezierCurveTo(-6, 1.6, 0, 3.4, 5, 3); ctx.bezierCurveTo(8.4, 2.6, 10, 1, 10, -1.5); };
    p2rim(body, rim); p2fill(body, p2rad(main, 3, -5, 12, 0.3, -0.25));
    ctx.strokeStyle = alt; ctx.globalAlpha = ga * 0.6; ctx.lineWidth = 0.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(8.6 - i * 0.4, 0.6 + i * 0.8); ctx.quadraticCurveTo(3, 2.6 + i * 0.6, -2, 1.6 + i * 0.5); ctx.stroke(); } ctx.globalAlpha = ga;   // belly grooves
    ctx.fillStyle = '#c9c3b2'; ctx.fillRect(-2.6, -9.6, 4.6, 3.4); ctx.fillStyle = '#e6e1d2'; ctx.beginPath(); ctx.arc(-0.3, -9.6, 2.3, Math.PI, 0); ctx.fill();   // its temple
    ctx.save(); glowOn(glow, 4 + act * 6); ctx.fillStyle = glow; circle(-0.3, -7.6, 0.9 + act * 0.5); ctx.restore();
    ctx.save(); ctx.translate(2.4, 1.6); ctx.rotate(0.5 + sw * 0.3); ctx.fillStyle = shade(main, -0.12); ctx.beginPath(); p2E(2.4, 0, 2.6, 1.1); ctx.fill(); ctx.restore();   // its fin
    p2eye(6.4, -2.8, 0.95, glow, blink);
    ctx.strokeStyle = '#2a3440'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(9.6, -0.6); ctx.quadraticCurveTo(7.6, 0.4 + m, 5, 0.2); ctx.stroke();
    if (act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.7; for (let i = 0; i < 3; i++) { const a = -0.6 + i * 0.6, r = 5 + (1 - act) * 6; ctx.beginPath(); ctx.arc(10, -3, r, a - 0.25, a + 0.25); ctx.stroke(); } ctx.restore(); }   // its song
    ctx.save(); ctx.globalAlpha = ga * 0.7; ctx.fillStyle = '#d8f0ff'; for (let i = 0; i < 2; i++) { const f = frac(t * 0.8 + i * 0.5 + seed); circle(2 + i * 1.5, -10 - f * 6, 0.6 * (1 - f)); } ctx.restore();   // a spout
  } else if (kind === 'teapot') {   // a haunted silver teapot with a wine-red band, a gold knob and a ghost's tail; it tips over to pour
    const sw = Math.sin(t * 2.1 + seed), pour = Math.sin(act * Math.PI), hop2 = Math.max(0, Math.sin(t * 1.7 + seed)) * 0.5 + pour * 2.2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.2 + 0.06 * sw + act * 0.3; ctx.fillStyle = glow; oval(0, -3, 13, 10); ctx.restore();
    ctx.save(); ctx.globalAlpha = ga * 0.55; ctx.fillStyle = '#d8e4ff'; ctx.beginPath(); ctx.moveTo(-4.4, 1); ctx.quadraticCurveTo(-3.4 + sw, 6, -6.4 + sw * 2, 9.4); ctx.quadraticCurveTo(1 + sw, 7.4, 4.2, 1); ctx.closePath(); ctx.fill(); ctx.restore();   // the ghost it hangs on
    ctx.translate(0, -3); ctx.rotate(pour * 0.62 + sw * 0.05); ctx.translate(0, 3);
    ctx.lineCap = 'round'; for (const [c, w] of [[rim, 2.9], [p2sh(main, -0.12), 1.7]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-5.6, -6.4); ctx.bezierCurveTo(-12.6, -9.4, -12.4, 0.6, -5.8, -0.6); ctx.stroke(); }   // the handle
    const spout = () => { ctx.moveTo(5, -1.4); ctx.quadraticCurveTo(9.4, -1.6, 9.8, -7.6); ctx.lineTo(12.6, -8.6); ctx.quadraticCurveTo(12.2, 0.8, 5, 1.6); ctx.closePath(); };
    p2rim(() => { spout(); p2E(0, -3, 7.2, 5.6); p2E(0, 2.4, 4.2, 1.1); }, rim); glowOff();
    p2fill(spout, p2lin(main, 6, -8, 12, 0, 0.3, -0.3)); p2fill(() => p2E(0, 2.4, 4.2, 1.1), p2sh(main, -0.25)); p2fill(() => p2E(0, -3, 7.2, 5.6), p2rad(main, -1.6, -5, 8.4, 0.42, -0.3));
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, -3, 7.2, 5.6, 0, 0, TAU); ctx.clip(); ctx.fillStyle = alt; ctx.beginPath(); ctx.ellipse(0, -7.4, 9, 2.6, 0, 0, Math.PI); ctx.fill(); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.ellipse(0, -7.2, 9, 3.2, 0, 0, Math.PI); ctx.ellipse(0, -7.3, 9, 2.6, 0, Math.PI, 0, true); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(-0.4, -8.1 - hop2); ctx.rotate(sw * 0.1 - pour * 0.3); p2part(() => { ctx.moveTo(-4.4, 0.4); ctx.quadraticCurveTo(0, -4.4, 4.4, 0.4); ctx.closePath(); }, p2lin(main, -4, -2, 4, 0, 0.35, -0.25), rim, 0.45); p2ball(0, -2.8, 1.25, GOLD, 0.6); ctx.restore();   // the lid, which will not sit still
    p2eye(-1.4, -3.2, 1.15, glow, blink); p2eye(3, -3.2, 1.15, glow, blink); ctx.strokeStyle = '#2a1a2a'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-1, -0.6); ctx.quadraticCurveTo(0.9, 1 + pour, 2.8, -0.6); ctx.stroke();
    ctx.lineWidth = 0.35; ctx.beginPath(); ctx.arc(3, -3.2, 1.9, 0, TAU); ctx.strokeStyle = GOLD; ctx.stroke();   // a monocle, of course
    if (pour > 0.15) { ctx.strokeStyle = '#c8783a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(12, -8); ctx.quadraticCurveTo(16, -7.4, 16.4, -1); ctx.stroke(); }
    ctx.save(); ctx.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { const q = frac(t * 0.55 + i / 3 + seed); ctx.globalAlpha = ga * 0.5 * (1 - q); circle(11.4 + Math.sin(t * 2 + i * 2) * 1.2, -9.4 - q * 8, 0.8 + q * 1.5); } ctx.restore();   // steam
  } else if (kind === 'champion') {   // a pocket-size minotaur mage in a blue mantle and the crown of the twin moons; the arms go up and a meteor comes down
    const sw = Math.sin(t * 2.2 + seed), up = Math.sin(act * Math.PI), step = p.moving ? Math.sin(t * 11 + seed) * 1.5 : 0, horn = '#efe3c8', robe = '#22305e';
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.16 + 0.05 * sw + up * 0.35; ctx.fillStyle = glow; oval(0, -9, 13, 12); ctx.restore();
    const hoofs = () => { p2R(-4.2 + step, -2.2, 3.2, 2.2, 0.7); p2R(1.2 - step, -2.2, 3.2, 2.2, 0.7); };
    const cape = () => { ctx.moveTo(-3.6, -9.6); ctx.quadraticCurveTo(-9.6 - sw * 0.7, -5, -8.8 - sw * 1.2, -0.8); ctx.quadraticCurveTo(-4, -1.8, 0, -1.4); ctx.lineTo(1, -9.6); ctx.closePath(); };
    const body = () => { ctx.moveTo(-3.6, -9.8); ctx.quadraticCurveTo(-6.2, -4, -5.4, -1.5); ctx.quadraticCurveTo(0, -0.4, 5.6, -1.5); ctx.quadraticCurveTo(6.2, -4, 4, -9.8); ctx.closePath(); };
    const horns = () => { for (const s of [-1, 1]) { ctx.moveTo(1.2 + s * 4, -17); ctx.quadraticCurveTo(1.2 + s * 8.6, -17.2, 1.2 + s * 8.4, -21.8); ctx.quadraticCurveTo(1.2 + s * 6.6, -19.6, 1.2 + s * 3, -19.8); ctx.closePath(); } };
    const ears = () => { p2E(-4.6, -14.9, 2, 1.1); p2E(7, -14.9, 2, 1.1); };
    p2rim(() => { hoofs(); cape(); body(); ears(); horns(); p2E(1.2, -14.4, 5, 4.7); }, rim); glowOff();
    p2fill(cape, p2lin(alt, -8, -9, -2, -1, 0.2, -0.35)); p2fill(hoofs, '#2b211e');
    p2fill(body, p2lin(robe, -4, -9, 5, -1, 0.35, -0.25));
    p2fill(() => p2P([-0.4, -9.6, 2.2, -9.6, 2.9, -1.2, -0.7, -1.2]), p2lin(GOLD, 0, -9, 0, -1, 0.25, -0.3)); ctx.fillStyle = glow; circle(1, -5.4, 0.9);
    p2part(() => { ctx.moveTo(-5.4, -7.6); ctx.quadraticCurveTo(1, -12.6, 6.4, -7.6); ctx.quadraticCurveTo(1, -6.2, -5.4, -7.6); ctx.closePath(); }, p2lin(alt, 0, -11, 0, -6, 0.3, -0.25), p2sh(alt, -0.5), 0.4);
    ctx.lineCap = 'round'; for (const s of [-1, 1]) {   // the arms, up as the spell goes off
      const hx = 0.6 + s * (6.8 - up * 0.6), hy = -4.6 - up * 9;
      for (const [c, w] of [[rim, 3], [p2sh(robe, 0.15), 2.1]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0.6 + s * 4.6, -7.4); ctx.lineTo(hx, hy); ctx.stroke(); }
      p2ball(hx, hy, 1.35, main, 0.3);
    }
    p2fill(horns, p2lin(horn, 0, -22, 0, -16, 0.2, -0.3)); p2fill(ears, p2sh(main, -0.2));
    p2fill(() => p2E(1.2, -14.4, 5, 4.7), p2rad(main, 1.2, -14.4, 5)); p2fill(() => p2E(2, -12.1, 3.5, 2.3), p2rad('#d8b08c', 2, -12.1, 3.5));
    ctx.fillStyle = '#4a2a20'; circle(0.9, -12.3, 0.45); circle(3.2, -12.3, 0.45); ctx.strokeStyle = GOLD; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(2.05, -11.3, 1.1, 0.2, Math.PI - 0.2); ctx.stroke();   // a gold ring in the nose
    p2eye(-0.8, -15, 1.15, glow, blink); p2eye(3.9, -15, 1.15, glow, blink);
    p2part(() => p2P([-2.6, -17.6, -3, -20.2, -0.8, -18.9, 1.2, -21.6, 3.2, -18.9, 5.4, -20.2, 5, -17.6]), p2lin(GOLD, 0, -21, 0, -17.6, 0.35, -0.25), p2sh(GOLD, -0.5), 0.4);
    ctx.save(); glowOn('#c9a0ff', 5); ctx.fillStyle = '#f0e6ff'; for (const s of [-1, 1]) { const mx = 1.2 + s * 3.1, my = -24 + Math.sin(t * 2 + s) * 0.6; ctx.beginPath(); ctx.arc(mx, my, 1.5, 0, TAU); ctx.fill(); } ctx.restore(); ctx.globalAlpha = ga;   // the twin moons
    if (up > 0.1) { ctx.save(); glowOn('#ff8a3a', 8); ctx.globalAlpha = ga * up; ctx.fillStyle = '#ff8a3a'; circle(0.6, -29, 2.6 * up); ctx.fillStyle = '#ffe9a8'; circle(0.6, -29, 1.4 * up); ctx.restore(); }   // the spark that calls it
  } else if (kind === 'fox') {   // old gold, dark socks, a white-tipped brush of a tail and a little star on its brow
    const sw = Math.sin(t * 2.6 + seed), ta = 0.78 + sw * 0.12, tx = -10.5, ty = -8.6 + sw * 0.4, ex = tx - Math.cos(ta) * 5, ey = ty - Math.sin(ta) * 5;
    const legs = () => { p2R(-5, -3.2, 2.3, 3.2, 0.6); p2R(3.2, -3.2, 2.3, 3.2, 0.6); };
    const ears = () => { p2P([3.4, -11.6, 3.9, -18, 7, -12.9]); p2P([7.4, -13.1, 10.2, -18, 10.4, -11.3]); };
    const snout = () => p2P([8.6, -11, 13.6, -8.6, 8.4, -6.6]);
    p2rim(() => { ctx.moveTo(tx + 7.4, ty); ctx.ellipse(tx, ty, 7.4, 3.5, ta, 0, TAU); }, rim); glowOff();   // the tail
    p2fill(() => ctx.ellipse(tx, ty, 7.4, 3.5, ta, 0, TAU), p2lin(main, -17, -15, -4, -4, 0.3, -0.22));
    p2fill(() => ctx.ellipse(ex, ey, 2.8, 2.2, ta, 0, TAU), p2rad(alt, ex, ey, 2.8, 0.2, -0.12));
    p2rim(() => { legs(); p2E(0, -4.6, 7, 4.3); }, rim);
    p2fill(legs, p2lin(dark, 0, -3.2, 0, 0, 0.2, -0.24)); p2fill(() => p2E(0, -4.6, 7, 4.3), p2rad(main, 0, -4.6, 7));
    p2fill(() => p2E(4, -4.4, 2.8, 2.6), p2rad(alt, 4, -4.8, 2.8, 0.2, -0.12));   // a white chest
    p2rim(() => { ears(); p2E(6.6, -9.6, 4.2, 4); snout(); }, rim, 0.95);
    p2fill(ears, p2lin(main, 4, -18, 9, -11, 0.2, -0.24)); p2fill(() => { p2P([4.4, -12.4, 4.7, -16, 6.1, -13]); p2P([8, -13.1, 9.6, -16, 9.7, -12]); }, dark);
    p2fill(() => p2E(6.6, -9.6, 4.2, 4), p2rad(main, 6.6, -9.6, 4.2));
    p2fill(snout, p2lin(alt, 8.5, -11, 13, -6.6, 0.2, -0.18)); p2ball(13.4, -8.7, 0.9, '#231a18', 0.3);
    p2fill(() => p2P([6.7, -14.6, 7.15, -13.55, 8.2, -13.1, 7.15, -12.65, 6.7, -11.6, 6.25, -12.65, 5.2, -13.1, 6.25, -13.55]), glow);   // the star
    collar(2.8, -6.6, 5.2);
    p2eye(5.6, -10.2, 1.1, glow, blink, 1); p2eye(8.6, -10.2, 1.1, glow, blink, 1);
  } else if (kind === 'phoenix') {
    const fl = Math.sin(t * 8 + seed) * 4, wf = p2sh(main, -0.25), wn = p2sh(main, -0.15);
    ctx.strokeStyle = p2sh(main, -0.5); ctx.lineWidth = 3.3; ctx.beginPath(); ctx.moveTo(-3, 2); ctx.quadraticCurveTo(-9, 4, -13, 10 + Math.sin(t * 5) * 2); ctx.stroke();
    [shade(main, -0.25), main, alt].forEach((col, i) => { ctx.strokeStyle = col; ctx.lineWidth = 2.6 - i * 0.6; ctx.beginPath(); ctx.moveTo(-3, 2); ctx.quadraticCurveTo(-9, 4 + i, -13 + i * 2, 10 + Math.sin(t * 5 + i) * 2); ctx.stroke(); });   // the tail
    p2part(() => p2P([-1, -3, -9, -13 - fl, -13, -9 - fl, -11, -5 - fl * 0.5, -8, -2, -3, 3]), p2lin(wf, -13, -13, -2, 2, 0.2, -0.25), p2sh(wf, -0.45), 0.42);
    p2part(() => p2P([2, -3, 8, -14 - fl, 12, -10 - fl, 10, -5 - fl * 0.5, 5, 2]), p2lin(wn, 2, -14, 12, 2, 0.25, -0.25), p2sh(wn, -0.45), 0.42);
    ctx.strokeStyle = p2sh(wn, -0.28); ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(4, -2.4); ctx.lineTo(9.6, -11.6 - fl); ctx.moveTo(5, -0.6); ctx.lineTo(10.6, -7.2 - fl * 0.7); ctx.stroke();
    p2fill(() => p2P([-2, -2, -8.6, -9 - fl, -9.6, -5 - fl * 0.6, -4, 1.6]), p2lin(alt, -9, -9, -3, 1, 0.2, -0.2));
    p2rim(() => { p2E(0.5, 0, 4.8, 5.6); p2E(4.6, -6, 3.6, 3.6); }, rim); glowOff();
    p2fill(() => p2E(0.5, 0, 4.8, 5.6), p2rad(main, 0.5, -0.5, 5.6)); p2fill(() => p2E(4.6, -6, 3.6, 3.6), p2rad(main, 4.6, -6, 3.6));
    p2fill(() => p2E(1.6, 1.2, 2.8, 3.6), p2rad(alt, 1.6, 0.8, 3.6, 0.3, -0.1));
    p2fill(() => { for (const [hx, hh] of [[2.6, 4], [4.4, 5.6], [6, 4]]) p2P([hx - 1, -8.8, hx - 1.4 + Math.sin(t * 7 + hx), -8.8 - hh, hx + 1, -8.8]); }, glow);   // the crest
    p2part(() => p2P([7.6, -6.6, 11.4, -5.2, 7.4, -4.2]), p2lin('#ffe9a8', 7.5, -6.6, 9, -4.2, 0.3, -0.24), p2sh('#ffe9a8', -0.5), 0.35); p2eye(5.6, -6.6, 1.05, '#1b1b1b', blink);
  }
  glowOff();
  if (n >= 4) {   // sparks that circle a legendary and rise from a mythic
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = glow; const low = fly ? 4 : 0;
    for (let i = 0; i < 4; i++) { const a = t * 1.7 + seed + i * TAU / 4; ctx.globalAlpha = ga * (0.45 + 0.4 * Math.sin(a * 2)); circle(Math.cos(a) * 12, low - 7 + Math.sin(a) * 3.2, 1.1); }
    if (n >= 5) for (let i = 0; i < 6; i++) { const k = (t * 0.7 + i / 6 + hash(i + 3)) % 1; ctx.globalAlpha = ga * Math.sin(k * Math.PI) * 0.9; circle((hash(i * 7 + 1) - 0.5) * 22 + Math.sin(t * 3 + i) * 1.4, low - k * 20, 1.3 - k * 0.6); }
    ctx.restore();
  }
  ctx.restore();
}
// The old-gold shimmer of a beta founder (LEGACY): 'back' is a slow ring on the ground under the hero (w wide),
// 'front' gold motes rising to h above the feet and a glint now and then. look.gild = 1 turns it off.
const GILD = '#d9ae55', GILD_LITE = '#ffe7a8';
const gildOn = d => !!(founderT(d) & 4) && !lookOf(d).gild;
function founderGlow(d, t, seed, layer, w, h) {
  if (!gildOn(d)) return;
  const ga = ctx.globalAlpha; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (layer === 'back') {
    const rx = w * 0.62 + 9, ry = 4.2, pulse = 0.5 + 0.5 * Math.sin(t * 1.6 + seed);
    ctx.strokeStyle = GILD; ctx.lineWidth = 1.1; ctx.globalAlpha = ga * (0.32 + 0.16 * pulse); ctx.beginPath(); ctx.ellipse(0, 1, rx, ry, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = ga * (0.16 + 0.1 * pulse); ctx.beginPath(); ctx.ellipse(0, 1, rx + 4, ry + 1.4, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = GILD_LITE;
    for (let i = 0; i < 8; i++) { const a = t * 0.5 + seed + i * TAU / 8, z = Math.sin(a); ctx.globalAlpha = ga * (0.35 + 0.3 * (z + 1) / 2); circle(Math.cos(a) * rx, 1 + z * ry, 0.9 + 0.35 * (z + 1)); }
  } else {
    ctx.shadowColor = GILD; ctx.shadowBlur = 4; ctx.fillStyle = GILD_LITE;
    for (let i = 0; i < 6; i++) {
      const k = (t * 0.28 + i / 6 + hash(i * 3 + 1)) % 1, x = (hash(i * 5 + 2) - 0.5) * (w * 1.3 + 14) + Math.sin(t * 1.4 + i * 2) * 2.2;
      ctx.globalAlpha = ga * Math.sin(k * Math.PI) * 0.85; circle(x, -k * (h + 8), 1.25 - k * 0.45);
    }
    const g = Math.pow(Math.max(0, Math.sin(t * 0.9 + seed)), 14);   // a glint, every seven seconds
    if (g > 0.02) {
      const gx = (hash(Math.floor((t * 0.9 + seed) / TAU) + 7) - 0.5) * w, gy = -h * (0.45 + 0.3 * hash(Math.floor((t * 0.9 + seed) / TAU) + 11)), k = 2 + g * 3.5;
      ctx.globalAlpha = ga * g; ctx.fillStyle = '#fff6d8'; poly([gx, gy - k, gx + 0.8, gy - 0.8, gx + k, gy, gx + 0.8, gy + 0.8, gx, gy + k, gx - 0.8, gy + 0.8, gx - k, gy, gx - 0.8, gy - 0.8]);
    }
  }
  ctx.restore();
}
// ── shaded pets (p2): each part is filled with a light-to-dark gradient lit from the upper left; a whole animal (or its
// head) is first outlined in a darker rim twice as wide as it shows and its fills then cover the inner half, so parts
// that touch show no seam. Far wings and ears are darker, bellies lighter, eyes get a catch-light. Gradients and shades
// are kept by colour and position (they never depend on the animation), so a pet makes almost none per frame. ──
const p2Grads = new Map(), p2Shades = new Map();
function p2keep(k, mk) { let G = p2Grads.get(k); if (!G) { G = mk(); if (p2Grads.size > 4000) p2Grads.clear(); p2Grads.set(k, G); } return G; }
// w2shd, remembered
function p2sh(c, k) { const key = c + '|' + k; let v = p2Shades.get(key); if (v === undefined) { v = w2shd(c, k); if (p2Shades.size > 4000) p2Shades.clear(); p2Shades.set(key, v); } return v; }
// a round fill for a part centred on (x, y) about r across: bright up-left, darker at the far edge
function p2rad(c, x, y, r, hi = 0.3, lo = -0.22) {
  return p2keep(`r${c}|${x}|${y}|${r}|${hi}|${lo}`, () => { const G = ctx.createRadialGradient(x - r * 0.42, y - r * 0.5, r * 0.08, x - r * 0.12, y - r * 0.15, r * 1.2); G.addColorStop(0, p2sh(c, hi)); G.addColorStop(0.55, c); G.addColorStop(1, p2sh(c, lo)); return G; });
}
// a straight fill from the lit point (x0, y0) to the shaded one (x1, y1)
function p2lin(c, x0, y0, x1, y1, hi = 0.25, lo = -0.22) {
  return p2keep(`l${c}|${x0}|${y0}|${x1}|${y1}|${hi}|${lo}`, () => { const G = ctx.createLinearGradient(x0, y0, x1, y1); G.addColorStop(0, p2sh(c, hi)); G.addColorStop(0.5, c); G.addColorStop(1, p2sh(c, lo)); return G; });
}
// pieces of a path (no beginPath, so several make one outline): an ellipse, a polygon, a rounded box
function p2E(x, y, rx, ry) { ctx.moveTo(x + rx, y); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
function p2P(pts) { ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); }
function p2R(x, y, w, h, r) { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
// the outline of the parts mk() adds, w wide (half of it shows); with a glow on, the parts are filled first to cast it
function p2rim(mk, c, w) {
  ctx.beginPath(); mk(); const sb = ctx.shadowBlur;
  if (sb) { ctx.fillStyle = c; ctx.fill(); ctx.fill(); ctx.shadowBlur = 0; }   // twice: the old flat fills each cast one
  ctx.lineJoin = 'round'; ctx.strokeStyle = c; ctx.lineWidth = w || 0.95; ctx.stroke(); ctx.shadowBlur = sb;
}
function p2fill(mk, f) { ctx.beginPath(); mk(); ctx.fillStyle = f; ctx.fill(); }
// a part with a rim of its own (rc, lw wide); a glow lights the fill only
function p2part(mk, f, rc, lw) {
  ctx.beginPath(); mk(); ctx.fillStyle = f; ctx.fill();
  const sb = ctx.shadowBlur; ctx.shadowBlur = 0; ctx.lineJoin = 'round'; ctx.strokeStyle = rc; ctx.lineWidth = lw || 0.5; ctx.stroke(); ctx.shadowBlur = sb;
}
// a ball (a tuft, a nose, a gem): drawn about its own centre so the gradient is the same wherever it moves
function p2ball(x, y, r, c, hi = 0.4) {
  ctx.translate(x, y); ctx.fillStyle = p2rad(c, 0, 0, r, hi, -0.3); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  const sb = ctx.shadowBlur; ctx.shadowBlur = 0; ctx.strokeStyle = p2sh(c, -0.55); ctx.lineWidth = Math.min(0.6, r * 0.3); ctx.stroke(); ctx.shadowBlur = sb; ctx.translate(-x, -y);
}
// a tail: a dark edge, the colour, a lit streak on its upper side
function p2tail(mk, c, w) {
  ctx.lineJoin = 'round'; mk(); ctx.strokeStyle = p2sh(c, -0.55); ctx.lineWidth = w + 0.6; ctx.stroke();
  const sb = ctx.shadowBlur; ctx.shadowBlur = 0; ctx.strokeStyle = c; ctx.lineWidth = w - 0.5; ctx.stroke();
  ctx.translate(-w * 0.16, -w * 0.14); mk(); ctx.strokeStyle = p2sh(c, 0.3); ctx.lineWidth = w * 0.28; ctx.stroke(); ctx.translate(w * 0.16, w * 0.14); ctx.shadowBlur = sb;
}
// an eye: a shaded iris, a dark pupil (a slit for cats and dragons) when the iris is bright, a white catch-light; a lid when it blinks
function p2eye(x, y, r, iris, shut, slit) {
  ctx.translate(x, y);
  if (shut) { ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = Math.max(0.4, r * 0.42); ctx.beginPath(); ctx.moveTo(-r, -r * 0.1); ctx.quadraticCurveTo(0, r * 0.55, r, -r * 0.1); ctx.stroke(); }
  else {
    const dk = iris === '#1b1b1b'; ctx.fillStyle = dk ? '#1d1a22' : p2rad(iris, 0, 0, r, 0.35, -0.4); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    if (!dk) { ctx.fillStyle = '#17121c'; ctx.beginPath(); if (slit) ctx.ellipse(r * 0.12, 0, r * 0.22, r * 0.78, 0, 0, TAU); else ctx.arc(r * 0.15, r * 0.05, r * 0.5, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.34, r * 0.34, 0, TAU); ctx.fill();
  }
  ctx.translate(-x, -y);
}

// ───────────────────────── special items, drawn ─────────────────────────
// Everything here faces right with its feet at (0,0). n = 1 Epic, 2 Legendary, 3 Mythic: each step is bigger, wears more
// gold and glows more. p.specAct (1 → 0) is the moment it acts; p.run = it is out fighting (drawn by game.js).
const SPEC_SIZE = [0, 1, 1.12, 1.25];
const specN = it => { const i = SPECIAL_RAR.indexOf(it.rarity); return i < 0 ? 0 : Math.max(1, i - 1); };   // 1 Epic (and Uncommon, Rare), 2 Legendary, 3 Mythic
const specLowK = it => (it.rarity === 'uncommon' ? 0.86 : it.rarity === 'rare' ? 0.93 : 1);   // Uncommon and Rare are a little smaller
const hexOf = c => c[0] === '#' ? c : '#' + c.match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('');   // shade and mix only take #rrggbb
function specCols(it) {   // [main, second, glow] for its rarity
  const [m, a, g] = SPECIAL_DATA[it.type].col, n = specN(it);
  if (n === 3 && SPECIAL_DATA[it.type].cls === 'priest' && it.type !== 'fallen') return [m, a, mix(g, '#ffffff', 0.12)].map(hexOf);   // an archangel stays white
  if (it.rarity === 'uncommon' || it.rarity === 'rare') { const k = it.rarity === 'uncommon' ? 0.3 : 0.15; return [mix(m, '#8a8a8a', k), mix(a, '#a8a8a8', k), mix(g, '#9a9a9a', k * 1.4)].map(hexOf); }   // paler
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
// ── the shaded look of the new heroes and weapons: every part lit from the upper left, with a darker rim. Gradients
// are remembered by colour and rounded position, so a creature that only breathes, walks or flaps makes no new ones. ──
const S2G = new Map(), S2S = new Map();
const s2s = (c, k) => { const key = c + k; let v = S2S.get(key); if (v === undefined) { v = w2shd(c, k); if (S2S.size > 4000) S2S.clear(); S2S.set(key, v); } return v; };
function s2lin(c, x0, y0, x1, y1, soft) {   // light at (x0, y0), shade at (x1, y1); soft: less shade, for the see-through angels
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const key = c + '|' + x0 + '|' + y0 + '|' + x1 + '|' + y1 + (soft ? 's' : ''); let G = S2G.get(key);
  if (!G) { G = ctx.createLinearGradient(x0, y0, x1, y1); G.addColorStop(0, s2s(c, 0.26)); G.addColorStop(0.5, c); G.addColorStop(1, s2s(c, soft ? -0.14 : -0.3)); if (S2G.size > 6000) S2G.clear(); S2G.set(key, G); }
  return G;
}
function s2rad(c, x, y, r, hi = 0.3) {   // a sphere: bright up-left, dark at the far edge
  x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; r = Math.max(0.5, Math.round(r * 2) / 2);
  const key = c + '@' + x + '|' + y + '|' + r + '|' + hi; let G = S2G.get(key);
  if (!G) { G = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.08, x, y, r * 1.05); G.addColorStop(0, s2s(c, hi)); G.addColorStop(0.5, c); G.addColorStop(1, s2s(c, -0.4)); if (S2G.size > 6000) S2G.clear(); S2G.set(key, G); }
  return G;
}
// Fill the path just built with st and give it a rim of c darkened (lw 0: none). Without a glow the rim is stroked
// first at twice the width and the fill covers its inner half, so parts built as one path get one outline.
function s2fill(c, st, lw = 0.7) {
  ctx.lineJoin = 'round';
  if (!lw) { ctx.fillStyle = st; ctx.fill(); return; }
  const sb = ctx.shadowBlur;
  if (!sb) { ctx.strokeStyle = s2s(c, -0.5); ctx.lineWidth = lw * 2; ctx.stroke(); ctx.fillStyle = st; ctx.fill(); return; }
  ctx.fillStyle = st; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = s2s(c, -0.5); ctx.lineWidth = lw; ctx.stroke(); ctx.shadowBlur = sb;
}
function s2box(c, x0, y0, x1, y1, lw) {   // the path just built, lit across its box: from the top for wide parts, from the left for tall ones
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, tall = h > w * 1.3, ux = tall ? 0.94 : 0.5, uy = tall ? 0.34 : 0.87, e = (w * ux + h * uy) / 2;
  s2fill(c, s2lin(c, cx - ux * e, cy - uy * e, cx + ux * e, cy + uy * e), lw);
}
const s2E = (x, y, rx, ry, a = 0) => { ctx.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a)); ctx.ellipse(x, y, rx, ry, a, 0, TAU); };   // add to the path
const s2C = (x, y, r) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); };
const s2P = pts => { ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); };
function s2poly(c, pts, lw) {
  let x0 = pts[0], x1 = x0, y0 = pts[1], y1 = y0;
  for (let i = 2; i < pts.length; i += 2) { const x = pts[i], y = pts[i + 1]; if (x < x0) x0 = x; else if (x > x1) x1 = x; if (y < y0) y0 = y; else if (y > y1) y1 = y; }
  ctx.beginPath(); s2P(pts); s2box(c, x0, y0, x1, y1, lw);
}
function s2oval(c, x, y, rx, ry, a, lw) { ctx.beginPath(); s2E(x, y, rx, ry, a || 0); const m = a ? Math.max(rx, ry) : 0; s2box(c, x - (m || rx), y - (m || ry), x + (m || rx), y + (m || ry), lw); }
function s2ball(c, x, y, r, hi, lw) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); s2fill(c, s2rad(c, x, y, r, hi), lw === undefined ? Math.min(0.7, r * 0.3) : lw); }
const s2flat = (c, lw) => s2fill(c, c, lw);   // tiny or fast-moving parts: one colour and the rim
function s2limb(c, w, pts, hi = 1) {   // a stroked part (a leg, an arm): a dark edge, the colour, a lit streak on its upper left (hi 0: none)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = s2s(c, -0.48); ctx.lineWidth = w + 1.2; line(pts);
  const sb = ctx.shadowBlur; if (sb) ctx.shadowBlur = 0;
  ctx.strokeStyle = c; ctx.lineWidth = w; line(pts);
  if (hi) { const dx = w * 0.2, dy = w * 0.12; ctx.beginPath(); ctx.moveTo(pts[0] - dx, pts[1] - dy); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] - dx, pts[i + 1] - dy);
  ctx.strokeStyle = s2s(c, 0.24); ctx.lineWidth = w * 0.3; ctx.stroke(); }
  if (sb) ctx.shadowBlur = sb;
}
function s2stroke(mk, c, w, hi = 0.3) {   // w2stroke with remembered colours: a curved part (a tail, horns, antlers)
  ctx.lineJoin = 'round'; mk(); ctx.strokeStyle = s2s(c, -0.5); ctx.lineWidth = w + 1.1; ctx.stroke();
  const sb = ctx.shadowBlur; if (sb) ctx.shadowBlur = 0;
  mk(); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke();
  if (hi) { const dx = w * 0.22, dy = w * 0.08; ctx.translate(-dx, -dy); mk(); ctx.strokeStyle = s2s(c, hi); ctx.lineWidth = w * 0.32; ctx.stroke(); ctx.translate(dx, dy); }
  if (sb) ctx.shadowBlur = sb;
}
const s2nose = (x, y, rx, ry) => { ctx.fillStyle = '#1c1412'; oval(x, y, rx, ry); ctx.fillStyle = 'rgba(255,255,255,.45)'; oval(x - rx * 0.3, y - ry * 0.35, rx * 0.36, ry * 0.3); };
// Eyes in the new heroes' spirit: a glowing iris, a dark pupil and a white catch-light. pupil 0: a magic glow only.
const eyeGlow = (glow, pts, r, pupil = 1) => {
  r *= 1.1; glowOn(glow, 6); for (const [x, y] of pts) { ctx.fillStyle = s2rad(glow, x, y, r, 0.55); circle(x, y, r); } glowOff();
  if (pupil) { ctx.fillStyle = '#16121c'; for (const [x, y] of pts) circle(x + r * 0.16, y + r * 0.04, r * 0.52); ctx.fillStyle = '#ffffff'; for (const [x, y] of pts) circle(x - r * 0.04, y - r * 0.28, r * 0.28); }
  else { ctx.fillStyle = '#ffffff'; for (const [x, y] of pts) circle(x + r * 0.2, y - r * 0.2, r * 0.42); }
};

// ── beasts: the hunter's, the felhound and the animals a Druid turns into ──
function legsOf(o, p, t, seed) {   // returns leg(x, phase, colour): a walking leg from the body down
  const run = t * 13 + seed;
  return (x, ph, col) => {
    const sx = p.moving ? Math.sin(run + ph) * (o.step || 7) : 0, lift = p.moving ? Math.max(0, Math.cos(run + ph)) * 3 : 0, top = o.top;
    s2limb(col, o.w, [x, top, x + sx * 0.6 - (o.bend || 0), top * 0.5 - lift, x + sx, -2.5 - lift], 0);
    if (o.hoof) { ctx.beginPath(); s2P([x + sx - o.w * 0.6, -3.6 - lift, x + sx + o.w * 0.6, -3.6 - lift, x + sx + o.w * 0.9, 0 - lift, x + sx - o.w * 0.6, 0 - lift]); s2flat(o.hoof, 0.5); }
    else { ctx.beginPath(); s2E(x + sx + 1.6, -2 - lift, o.w * 0.7, 2.5); s2flat(col, 0.45); if (o.claw) { ctx.fillStyle = o.claw; for (const c of [0, 2, 4]) poly([x + sx + c, -3 - lift, x + sx + c + 3.4, -0.2 - lift, x + sx + c - 0.4, -1 - lift]); } }
  };
}
function drawBeast(kind, C, n, p, t, seed) {
  if (kind === 'boarform') kind = 'boar';   // the Druid's boar is the Hunter's, in its own colours
  const [main, alt, glow] = C, dark = shade(main, -0.38), lite = shade(main, 0.28), act = p.specAct || 0, ga = ctx.globalAlpha;
  const br = p.moving ? 0 : Math.sin(t * 2.4 + seed), gait = p.moving ? Math.sin(t * 13 + seed) : 0, sw = Math.sin(t * 3 + seed) * 4;
  const GLD = n >= 2 ? GOLD : shade(alt, -0.1);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind !== 'eagle') { ctx.translate(act * 14, -Math.abs(gait) * 3 - Math.sin(Math.min(1, act) * Math.PI) * 8); ctx.rotate(-act * 0.1); }
  const swipe = (x, y) => { if (act < 0.35) return; ctx.save(); ctx.globalAlpha = ga * Math.min(1, (act - 0.35) / 0.5); glowOn(glow, 8); ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 2.2; for (const i of [-1, 0, 1]) { ctx.beginPath(); ctx.arc(x, y + i * 6, 15, -0.95, 0.65); ctx.stroke(); } glowOff(); ctx.restore(); };
  if (kind === 'saber') {
    const leg = legsOf({ w: 7.4, top: -21, claw: '#f3efe2' }, p, t, seed);
    s2stroke(() => { ctx.beginPath(); ctx.moveTo(-25, -27); ctx.quadraticCurveTo(-34, -28 + sw, -36, -21 + sw); }, main, 6, 0.24);
    leg(-18, Math.PI, dark); leg(14, 0.4, dark); leg(-12, 0, main); leg(19, Math.PI + 0.4, main);   // the near legs too: the body covers their tops
    ctx.beginPath(); s2E(-3, -25 + br * 0.4, 26, 13, 0.05); s2E(12, -29, 13, 13); s2P([8, -36, 22, -47, 33, -30, 14, -18]); s2box(main, -29, -47, 33, -12);   // body, chest and neck in one outline
    s2oval(alt, 0, -16.5, 18, 3.8, 0, 0);
    ctx.fillStyle = s2s(dark, -0.1); for (const x of [-20, -12, -4, 4]) poly([x, -37 + Math.abs(x + 6) * 0.1, x + 4.4, -37.4, x + 1.5, -27]);
    const hx = 28, hy = -37;
    ctx.beginPath(); s2C(hx, hy, 11); s2P([hx - 8, hy - 6, hx - 6, hy - 15, hx, hy - 9]); s2P([hx + 1, hy - 9, hx + 5, hy - 16, hx + 9, hy - 6]); s2box(main, 17, -53, 39, -26);
    ctx.beginPath(); s2P([hx - 9, hy + 3, hx - 3, hy + 16, hx + 4, hy + 8]); s2E(hx + 8, hy + 3.6, 6.6, 5); s2box(alt, hx - 9, hy - 1.4, hx + 14.6, hy + 16, 0.45);
    ctx.fillStyle = dark; poly([hx - 4, hy - 10, hx - 2, hy - 4, hx, hy - 10]);
    s2nose(hx + 13.5, hy + 1.2, 2, 2);
    ctx.beginPath(); s2P([hx + 7, hy + 6, hx + 10, hy + 6, hx + 8 - act * 2, hy + 18]); s2P([hx + 11, hy + 5.5, hx + 13.6, hy + 5, hx + 12 - act * 2, hy + 16]); s2flat('#fffbe8', 0.35);
    eyeGlow(glow, [[hx + 4.6, hy - 2.6]], 2);
    if (n >= 2) { s2limb(GOLD, 3.4, [14, -43, 20, -23]); s2ball(glow, 18.4, -27, 2.4, 0.55); }
    if (n === 3) { ctx.fillStyle = glow; glowOn(glow, 8); for (const x of [-16, -8, 0, 8]) poly([x - 2.4, -37, x - 4 + Math.sin(t * 7 + x), -46, x + 2.4, -37.5]); glowOff(); }
    swipe(hx + 6, hy + 10);
  } else if (kind === 'boar') {
    const leg = legsOf({ w: 7, top: -17, hoof: '#1e1612', step: 6 }, p, t, seed);
    s2stroke(() => { ctx.beginPath(); ctx.moveTo(-27, -26); ctx.quadraticCurveTo(-35, -30, -32, -22 + sw * 0.6); }, dark, 2.6, 0.2);
    leg(-17, Math.PI, dark); leg(11, 0.4, dark); leg(-11, 0, main); leg(17, Math.PI + 0.4, main);   // the near legs too: the body covers their tops
    ctx.beginPath(); s2E(-3, -24 + br * 0.4, 27, 15); s2E(11, -27, 15, 16); s2P([12, -40, 28, -35, 42, -22, 40, -13, 24, -10, 12, -14]); s2box(main, -30, -43, 42, -9);   // body and head in one outline
    ctx.fillStyle = shade(main, -0.5); for (let x = -20; x <= 20; x += 5) poly([x - 3, -36 - (x + 20) * 0.12, x - 4 - act * 2, -46 - (x + 20) * 0.1 + Math.sin(t * 4 + x), x + 3.4, -36.4 - (x + 20) * 0.12]);   // bristles
    const hx = 27, hy = -24;
    ctx.strokeStyle = s2s(main, -0.42); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(25, -34); ctx.quadraticCurveTo(22, -22, 26, -11); ctx.stroke();   // where the head meets the shoulder
    s2poly(dark, [20, -37, 17, -47, 27, -38], 0.5);
    s2oval(alt, 41.5, -17.5, 3.6, 5.2, 0, 0.5); ctx.fillStyle = '#2a1a14'; oval(42.2, -19, 0.9, 1.3); oval(42.2, -16, 0.9, 1.3);
    s2stroke(() => { ctx.beginPath(); ctx.moveTo(35, -13); ctx.quadraticCurveTo(44, -10, 45, -23); }, '#f7efd8', 3.6, 0.25); s2stroke(() => { ctx.beginPath(); ctx.moveTo(29, -12); ctx.quadraticCurveTo(36, -8, 37, -18); }, '#f7efd8', 2.6, 0.25);
    eyeGlow(glow, [[hx + 4, hy - 4]], 1.9);
    if (n >= 2) {   // plated
      ctx.beginPath(); ctx.ellipse(6, -30, 13, 12, 0, Math.PI, 0); ctx.closePath(); s2box(GOLD, -7, -42, 19, -30); ctx.beginPath(); ctx.ellipse(6, -30, 10.6, 9.6, 0, Math.PI, 0); ctx.closePath(); s2box('#5a5f6a', -4.6, -39.6, 16.6, -30, 0.4); s2ball(glow, 6, -34, 2.6, 0.55);
      ctx.beginPath(); for (const x of [-3, 6, 15]) s2P([x - 2.4, -40 + Math.abs(x - 6) * 0.3, x, -50 + Math.abs(x - 6) * 0.3, x + 2.4, -40 + Math.abs(x - 6) * 0.3]); s2box(GOLD, -5.4, -50, 17.4, -37.3, 0.5);
    }
    if (n === 3) { ctx.strokeStyle = glow; ctx.lineWidth = 1.6; glowOn(glow, 8); line([-22, -24, -16, -28, -13, -20, -7, -24]); line([-18, -16, -10, -14]); glowOff(); }
    if (act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act * 0.6; ctx.fillStyle = '#d8c4a0'; for (let i = 0; i < 4; i++) circle(-28 - i * 7, -3 - hash(i) * 6, 5 - i); ctx.restore(); }
  } else if (kind === 'bear' || kind === 'owlbear') {
    const owl = kind === 'owlbear', leg = legsOf({ w: 9.6, top: -20, claw: n >= 2 ? GOLD : '#efe6d2', step: 6 }, p, t, seed);
    s2ball(dark, -27, -28, 4, 0.25);
    if (owl) s2poly(dark, [-24, -30, -38, -27 + sw * 0.5, -36, -20 + sw * 0.5, -22, -20], 0.5);
    leg(-17, Math.PI, dark); leg(13, 0.4, dark); leg(-10, 0, main); leg(19, Math.PI + 0.4, main);   // the near legs too: the body covers their tops
    ctx.beginPath(); s2E(-4, -28 + br * 0.5, 27, 17); s2E(11, -33, 15, 16); s2P([10, -44, 24, -50, 30, -28, 12, -20]); s2box(main, -31, -50, 30, -11);
    ctx.save(); ctx.globalAlpha *= owl ? 0.75 : 0.5; s2oval(owl ? alt : lite, -2, -15.5, 17, 4, 0, 0); ctx.restore();
    if (owl) { ctx.beginPath(); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) s2P([-24 + i * 9 + r * 3, -38 + r * 7, -15 + i * 9 + r * 3, -38 + r * 7, -19.5 + i * 9 + r * 3, -30 + r * 7]); s2box(shade(main, 0.18), -24, -38, 18, -16, 0.4); }   // feathers
    else { ctx.fillStyle = dark; ctx.save(); ctx.globalAlpha *= 0.5; for (const x of [-18, -10, -2]) poly([x, -44, x + 3, -44, x + 1, -36]); ctx.restore(); }
    const hx = 29, hy = -39;
    s2ball(main, hx, hy, 12.5, 0.26);
    if (owl) {
      ctx.beginPath(); s2P([hx - 10, hy - 6, hx - 9, hy - 20, hx - 1, hy - 10]); s2P([hx + 2, hy - 10, hx + 9, hy - 20, hx + 11, hy - 5]); s2box(dark, hx - 10, hy - 20, hx + 11, hy - 5, 0.5);   // ear tufts
      s2ball(alt, hx - 1, hy - 1, 6.4, 0.25, 0.5); s2ball(alt, hx + 8, hy - 1, 6, 0.25, 0.5);
      s2poly('#e8a23a', [hx + 2, hy + 1, hx + 8, hy + 1, hx + 6, hy + 10 + act * 2], 0.5);
      eyeGlow(glow, [[hx - 0.4, hy - 1.4], [hx + 8, hy - 1.4]], 3);
      ctx.save(); glowOn(glow, 10); ctx.fillStyle = glow; ctx.translate(2, -36); ctx.beginPath(); ctx.arc(0, 0, 6, 0.6, TAU - 0.6); ctx.quadraticCurveTo(-1.4, 0, 6 * Math.cos(0.6), 6 * Math.sin(0.6)); ctx.fill(); glowOff(); ctx.restore();   // a moon on its shoulder
    } else {
      s2ball(main, hx - 8, hy - 10, 4.6, 0.3); s2ball(main, hx + 4, hy - 12, 4.6, 0.3); ctx.fillStyle = s2s(dark, -0.15); circle(hx - 8, hy - 9.6, 2.4); circle(hx + 4, hy - 11.6, 2.4);
      s2oval(alt, hx + 9, hy + 3.4, 8, 6, 0, 0.5); s2nose(hx + 15.6, hy, 2.7, 2.1);
      ctx.fillStyle = '#4a1a1a'; poly([hx + 5, hy + 6, hx + 16, hy + 5, hx + 12, hy + 8 + act * 8]); ctx.fillStyle = '#fff'; poly([hx + 12, hy + 5.4, hx + 14, hy + 5.2, hx + 13, hy + 9]); poly([hx + 7, hy + 6, hx + 9, hy + 6, hx + 8, hy + 9]);
      eyeGlow(glow, [[hx + 4, hy - 3.6]], 1.9);
    }
    if (n >= 2) { s2poly(GOLD, [4, -49, 18, -49, 24, -36, 12, -30, 2, -38]); s2poly(shade(main, -0.5), [6, -47, 16.6, -47, 21, -37, 12, -32.4, 5, -38.6], 0.4); glowOn(glow, 8); if (!owl) s2poly(glow, [12, -45, 16, -40, 12, -34.6, 8, -40], 0.4); else s2ball(glow, 12, -40, 3.6, 0.55, 0.4); glowOff(); }
    if (n === 3) { ctx.fillStyle = glow; glowOn(glow, 9); for (const x of [-20, -12, -4]) poly([x - 2.6, -43, x - 3 + Math.sin(t * 6 + x) * 1.6, -54 - Math.sin(t * 9 + x) * 2, x + 2.6, -43.6]); glowOff(); }
    if (owl && act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act * 0.8; ctx.strokeStyle = glow; ctx.lineWidth = 2; glowOn(glow, 10); ctx.beginPath(); ctx.arc(hx + 4, hy, 18 + (1 - act) * 14, -0.9, 0.9); ctx.stroke(); ctx.restore(); } else swipe(hx + 8, hy + 12);
  } else if (kind === 'stag') {
    const leg = legsOf({ w: 4.6, top: -30, hoof: n >= 2 ? GOLD : '#3a2c20', step: 8, bend: 1 }, p, t, seed);
    s2poly(alt, [-20, -40, -28, -44 + sw * 0.4, -25, -34], 0.5);
    leg(-14, Math.PI, dark); leg(12, 0.4, dark); leg(-9, 0, main); leg(17, Math.PI + 0.4, main);   // the near legs too: the body covers their tops
    ctx.beginPath(); s2E(-2, -36 + br * 0.4, 21, 10.5); s2E(11, -38, 10, 11); s2P([8, -44, 19, -66, 28, -60, 19, -32]); s2box(main, -23, -66, 28, -25);
    s2oval(alt, -2, -28, 14, 3, 0, 0); ctx.fillStyle = alt; if (n < 3) for (const [x, y] of [[-14, -40], [-8, -43], [-3, -39], [-10, -36]]) circle(x, y, 1.3);
    s2poly(alt, [14, -36, 22, -54, 25, -50, 19, -32], 0.4);   // neck and ruff
    const hx = 26, hy = -65;
    ctx.beginPath(); s2C(hx, hy, 6.8); s2P([hx, hy - 5, hx + 14, hy + 2, hx + 12, hy + 7, hx - 1, hy + 6]); s2box(main, hx - 7, hy - 7, hx + 14, hy + 7); s2oval(alt, hx + 11, hy + 5, 3.4, 2.4, 0, 0.4); s2nose(hx + 13.4, hy + 2.8, 1.5, 1.5);
    s2poly(dark, [hx - 5, hy - 2, hx - 14, hy - 6, hx - 4, hy - 6], 0.4);
    eyeGlow(glow, [[hx + 3, hy - 0.6]], 1.6);
    if (n >= 2) glowOn(glow, 8);   // antlers
    const antler = (x, y, s) => { ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 10 * s, y - 10, x - 5 * s, y - 24 - n * 2); ctx.moveTo(x - 6 * s, y - 9); ctx.lineTo(x + 3 * s, y - 16); ctx.moveTo(x - 7.6 * s, y - 15); ctx.lineTo(x - 15 * s, y - 22); ctx.moveTo(x - 6.6 * s, y - 20); ctx.lineTo(x + 1 * s, y - 27); };
    s2stroke(() => { ctx.beginPath(); antler(hx - 2, hy - 6, 1); antler(hx + 3, hy - 6, -0.8); }, n >= 2 ? GOLD : '#d8c4a0', 2.6, 0.3); glowOff();
    if (n >= 2) { ctx.fillStyle = glow; for (let i = 0; i < 4 + n; i++) { const a = hash(i * 5) * TAU; circle(hx + Math.cos(a) * 14, hy - 22 + Math.sin(a) * 9, 1.4 + Math.sin(t * 3 + i) * 0.5); } }
    for (const [x, y, r] of [[13, -42, 0.6], [17, -47, -0.4], [10, -37, 1.1]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); s2oval('#5cb04a', 0, 0, 2, 4.4, 0, 0.35); ctx.restore(); }
    if (act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act * 0.8; ctx.strokeStyle = glow; ctx.lineWidth = 2; glowOn(glow, 10); ctx.beginPath(); ctx.ellipse(0, -2, 20 + (1 - act) * 34, 5 + (1 - act) * 7, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  } else if (kind === 'raptor') {
    const run = t * 14 + seed, leg = (x, ph, col) => {
      const s = p.moving ? Math.sin(run + ph) * 9 : 0, lift = p.moving ? Math.max(0, Math.cos(run + ph)) * 5 : 0;
      s2limb(col, 8, [x, -26, x + 6 + s * 0.3, -17]); s2limb(col, 4.6, [x + 6 + s * 0.3, -17, x - 2 + s * 0.7, -9 - lift, x + 1 + s, -2 - lift], 0);
      s2limb(col, 3, [x + 1 + s, -2 - lift, x + 9 + s, -1.4 - lift], 0); ctx.fillStyle = '#f3efe2'; poly([x + 4 + s, -3 - lift, x + 7 + s, -9 - lift, x + 8 + s, -2 - lift]);
    };
    ctx.beginPath(); ctx.moveTo(-8, -38); ctx.quadraticCurveTo(-28, -38, -48, -32 + sw * 1.4); ctx.quadraticCurveTo(-28, -26, -8, -22); s2box(main, -48, -44, -8, -22);   // tail
    leg(-4, Math.PI, dark);
    ctx.beginPath(); s2E(0, -31 + br * 0.4, 18, 10.5, -0.22); s2P([10, -42, 20, -58, 29, -54, 19, -32]); s2box(main, -18, -58, 29, -20);   // body and neck in one outline
    ctx.save(); ctx.translate(3, -26); ctx.rotate(-0.25); s2oval(alt, 0, 0, 13, 4.4, 0, 0); ctx.restore();
    ctx.fillStyle = s2s(dark, -0.1); for (const x of [-34, -26, -18, -10, -2, 6]) poly([x - 2.6, -33.6 - (x + 34) * 0.17, x + 1.6, -33.8 - (x + 34) * 0.17, x + 1, -26 - (x + 34) * 0.14]);
    leg(0, 0, main);
    s2limb(main, 3.4, [13, -33, 19, -27 - act * 4, 25 + act * 4, -29]); ctx.strokeStyle = '#f3efe2'; ctx.lineWidth = 1.4; line([25 + act * 4, -29, 28 + act * 4, -26]); line([25 + act * 4, -29, 29 + act * 4, -29]);
    const hx = 27, hy = -58, jaw = 2 + act * 7 + (Math.sin(t * 1.7 + seed) > 0.8 ? 2 : 0);
    ctx.beginPath(); s2C(hx - 1, hy, 7.4); s2P([hx - 2, hy - 7, hx + 19, hy - 1, hx + 19, hy + 2.6, hx, hy + 3]); s2box(main, hx - 8.4, hy - 7.4, hx + 19, hy + 7.4);
    s2poly(shade(main, -0.15), [hx - 3, hy + 4, hx + 16, hy + 2.6 + jaw, hx + 14, hy + 5.4 + jaw, hx - 2, hy + 8], 0.5);
    ctx.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) poly([hx + 5 + i * 2.8, hy + 2.6, hx + 7.4 + i * 2.8, hy + 2.6, hx + 6.2 + i * 2.8, hy + 5.6]);
    eyeGlow(glow, [[hx + 2.4, hy - 2]], 1.9);
    if (n >= 2) glowOn(glow, 7); ctx.beginPath(); for (let i = 0; i < 4 + n; i++) s2P([hx - 4 - i * 2.4, hy - 6 + i * 4.4, hx - 14 - i * 2 - Math.sin(t * 5 + i) * 1.5, hy - 10 + i * 4, hx - 7 - i * 2.2, hy - 1 + i * 4.6]); s2box(n >= 2 ? glow : alt, hx - 30, hy - 10, hx - 4, hy + 30, 0.4); glowOff();   // crest
    if (n >= 2) { s2limb(GOLD, 3, [15, -49, 24, -43]); s2ball(glow, 20, -45, 2.2, 0.55); }
    if (n === 3) { ctx.strokeStyle = glow; glowOn(glow, 8); ctx.lineWidth = 1.5; line([-12, -33, -5, -36, 2, -32, 9, -37]); line([-30, -32, -22, -31]); glowOff(); }
    swipe(hx + 12, hy + 12);
  } else if (kind === 'felhound') {
    const leg = legsOf({ w: 5.8, top: -20, claw: '#e8dcc0' }, p, t, seed);
    s2stroke(() => { ctx.beginPath(); ctx.moveTo(-22, -28); ctx.quadraticCurveTo(-34, -34 + sw, -40, -24 + sw); }, main, 4, 0.24); ctx.beginPath(); s2P([-38, -27 + sw, -46, -20 + sw, -38, -20 + sw]); s2flat(alt, 0.4);
    leg(-16, Math.PI, dark); leg(12, 0.4, dark); leg(-11, 0, main); leg(17, Math.PI + 0.4, main);   // the near legs too: the body covers their tops
    ctx.beginPath(); s2E(-3, -27 + br * 0.4, 23, 10.5, -0.08); s2E(11, -30, 12, 13); s2box(main, -26, -43, 23, -16);
    ctx.beginPath(); for (let i = 0; i < 5; i++) { const x = -19 + i * 7.4; s2P([x - 2.4, -35 - i * 1.4, x - 4, -46 - i * 1.8, x + 2.8, -36 - i * 1.4]); } s2box('#e8dcc0', -23, -54, 14, -35, 0.45);   // spines
    s2stroke(() => { ctx.beginPath(); for (const x of [-12, -5, 2]) { ctx.moveTo(x + 9 * Math.cos(0.9), -28 + 9 * Math.sin(0.9)); ctx.arc(x, -28, 9, 0.9, 2); } }, n >= 2 ? GOLD : alt, 2, 0.3);   // ribs
    for (const s of [0, 1]) { const w = Math.sin(t * 4 + seed + s * 2) * 5, ex = 26 + s * 12 + act * 8, ey = -60 + w; s2stroke(() => { ctx.beginPath(); ctx.moveTo(12 + s * 4, -40); ctx.quadraticCurveTo(8 + s * 10, -62 - w, ex, ey); }, s ? main : dark, 3.2, 0.22); glowOn(glow, 8); ctx.fillStyle = glow; circle(ex, ey, 3); glowOff(); ctx.fillStyle = 'rgba(255,255,255,.8)'; circle(ex - 0.9, ey - 1, 1); }   // feelers that taste magic
    const hx = 27, hy = -34, jaw = 3 + act * 6;
    ctx.beginPath(); s2C(hx, hy, 9); s2P([hx - 2, hy - 8, hx + 17, hy - 2, hx + 17, hy + 2, hx, hy + 3]); s2box(main, hx - 9, hy - 9, hx + 17, hy + 9); s2poly(dark, [hx - 4, hy + 4, hx + 14, hy + 2 + jaw, hx + 11, hy + 5.4 + jaw, hx - 3, hy + 9], 0.5);
    ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) poly([hx + 3 + i * 2.8, hy + 2, hx + 5.6 + i * 2.8, hy + 2, hx + 4.2 + i * 2.8, hy + 6]);
    ctx.beginPath(); s2P([hx - 4, hy - 7, hx - 13, hy - 17, hx + 1, hy - 8.4]); s2P([hx + 2, hy - 8, hx + 1, hy - 19, hx + 7, hy - 7]); s2box('#e8dcc0', hx - 13, hy - 19, hx + 7, hy - 7, 0.45);
    eyeGlow(glow, [[hx + 3.6, hy - 3]], 1.9);
    if (n >= 2) { s2limb(GOLD, 3.4, [15, -43, 19, -23]); ctx.beginPath(); for (const y of [-40, -34, -28]) s2P([14 + (y + 40) * 0.25, y - 2, 9, y, 15 + (y + 40) * 0.25, y + 2]); s2box(GOLD, 9, -42, 18, -26, 0.4); }
    if (n === 3) { ctx.fillStyle = glow; glowOn(glow, 9); for (const x of [-16, -6, 4]) poly([x - 2.4, -36, x + Math.sin(t * 8 + x) * 2, -47 - Math.sin(t * 10 + x) * 3, x + 2.4, -36]); glowOff(); }
  } else if (kind === 'scorpion') {
    const run = t * 15 + seed;
    for (let i = 0; i < 4; i++) { const x = -13 + i * 8, k = p.moving ? Math.sin(run + i * 1.6) * 3 : 0; s2limb(dark, 3.4, [x, -11, x - 5 + k, -18, x - 8 + k, -1], 0); }
    for (let i = 0; i < 4; i++) { const x = -10 + i * 8, k = p.moving ? Math.sin(run + i * 1.6 + 2) * 3 : 0; s2limb(main, 3.8, [x, -10, x + 3 + k, -16, x + 6 + k, 0], 0); }
    // the tail: segments that arch over and strike
    const seg = 8, tail = []; for (let i = 0; i <= seg; i++) { const k = i / seg, a = Math.PI * (0.86 + k * (0.86 + act * 0.2)) + Math.sin(t * 2 + seed) * 0.04; tail.push([-6 + Math.cos(a) * 21 + act * k * 18, -24 + Math.sin(a) * 23 + act * k * 8]); }
    tail.forEach(([x, y], i) => { s2ball(i % 2 ? main : shade(main, 0.12), x, y, 6.4 - i * 0.45, 0.32, 0.5); ctx.fillStyle = dark; circle(x - 1.6, y + 1.4, 1.2); });
    const [ex, ey] = tail[seg]; s2ball(main, ex + 2, ey + 1, 5.4, 0.32, 0.5); glowOn(glow, 10); ctx.fillStyle = glow; poly([ex + 3, ey - 3, ex + 16, ey + 6 + act * 6, ex + 4, ey + 5]); glowOff();
    s2oval(main, -1, -12 + br * 0.3, 21, 9); ctx.beginPath(); for (const x of [-14, -7, 0, 7]) { ctx.moveTo(x - 4.4, -14); ctx.ellipse(x, -14, 4.4, 6.6, 0, Math.PI, 0); ctx.closePath(); } s2box(shade(main, 0.14), -18.4, -20.6, 11.4, -14, 0.4);
    for (const s of [0, 1]) {   // claws
      const cx = 27 + s * 5 + act * 4, cy = -19 + s * 8, op = 0.28 + Math.max(0, Math.sin(t * 2.4 + s * 2 + seed)) * 0.3 + act * 0.3, col = s ? shade(main, 0.1) : dark;
      s2limb(s ? main : dark, 5, [14, -12 + s * 2, 21, -20 + s * 8, cx, cy]);
      ctx.save(); ctx.translate(cx, cy); ctx.save(); ctx.rotate(-op); s2poly(col, [-3, -5, 8, -9, 17, -2, 4, 0], 0.5); ctx.restore(); ctx.rotate(op); s2poly(col, [-3, 4, 7, 7, 15, 2, 4, 0], 0.5); ctx.restore();
    }
    eyeGlow(glow, [[16, -16], [19.6, -14]], 1.5);
    if (n >= 2) { s2poly(GOLD, [-6, -21, -8, -30, -2, -25, 2, -32, 6, -25, 12, -30, 10, -20], 0.5); s2ball(glow, 2, -23, 2, 0.55, 0.4); }
    if (n === 3) { ctx.strokeStyle = glow; ctx.lineWidth = 1.4; glowOn(glow, 8); line([-16, -10, -9, -13, -2, -9, 5, -13, 12, -9]); glowOff(); }
  } else if (kind === 'eagle') {
    const fl = Math.sin(t * (p.moving || act ? 13 : 7) + seed) * 12, dive = act * 0.5;
    ctx.translate(act * 12, -56 + Math.sin(t * 2.2 + seed) * 3 + Math.sin(act * Math.PI) * 14); ctx.rotate(dive - 0.1);
    const wing = (s, col, tip) => { ctx.beginPath(); ctx.moveTo(-6 + s, -3); ctx.quadraticCurveTo(-14 + s, -22 - fl, -40 + s, -28 - fl * 1.5); ctx.lineTo(-38 + s, -18 - fl * 1.3); ctx.lineTo(-33 + s, -20 - fl * 1.1); ctx.lineTo(-31 + s, -10 - fl * 0.9); ctx.lineTo(-25 + s, -13 - fl * 0.7); ctx.lineTo(-22 + s, -4 - fl * 0.4); ctx.lineTo(-15 + s, -7 - fl * 0.2); ctx.lineTo(4 + s, 4); ctx.closePath(); s2box(col, -40 + s, -46, 4 + s, 4, 0.6); ctx.strokeStyle = tip; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-6 + s, -3); ctx.quadraticCurveTo(-14 + s, -20 - fl, -38 + s, -26 - fl * 1.5); ctx.stroke(); };
    wing(12, dark, shade(main, -0.1));
    s2poly(alt, [-14, -2, -30, -3, -28, 2, -31, 6, -13, 6], 0.5);
    s2oval(main, -1, 1, 16, 8, -0.1); ctx.fillStyle = shade(main, 0.22); for (const [x, y] of [[-6, 2], [0, 4], [5, 1], [-1, 0]]) poly([x - 2, y, x + 2, y, x, y + 3.4]);
    ctx.beginPath(); s2P([8, -6, 18, -12, 22, 0, 9, 6]); s2C(18, -6, 6.6); s2box(alt, 8, -12.6, 24.6, 6, 0.5); s2poly('#f0b02e', [22, -8.6, 31, -4.6, 29, -0.4, 26.6, -3, 22, -3], 0.5);
    ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1.2; line([17, -9.6, 22.6, -8.2]); eyeGlow(glow, [[19.6, -6.6]], 1.4);
    s2stroke(() => { ctx.beginPath(); for (const x of [-2, 4]) { ctx.moveTo(x, 7); ctx.lineTo(x + 2 + act * 5, 13); ctx.lineTo(x + 6 + act * 6, 16); ctx.moveTo(x + 2 + act * 5, 13); ctx.lineTo(x - 1 + act * 5, 17); } }, '#e8a82e', 2.4, 0);
    wing(0, main, n >= 2 ? GOLD : shade(main, 0.3));
    if (n >= 2) { s2poly(GOLD, [12, -12, 13, -19, 16.4, -14.6, 19, -20, 21, -13.4], 0.45); ctx.fillStyle = glow; circle(16.6, -13.6, 1.6); ctx.fillStyle = 'rgba(255,255,255,.8)'; circle(16.1, -14.1, 0.55); }
    if (n === 3) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = glow; ctx.lineWidth = 2; ctx.globalAlpha = ga * 0.7; for (let i = 0; i < 3; i++) line([-34 - i * 6, -4 + i * 5 + Math.sin(t * 9 + i) * 2, -18 - i * 4, -1 + i * 4]); ctx.restore(); }
  } else if (kind === 'panther') {   // long, low and black: ghost rosettes, a long tail, eyes that glow; it leaps with its paws out
    const run = t * 13 + seed, sheen = mix(main, alt, 0.5), st = p.moving || act > 0.2 ? 1 : 0, L = (a, b) => a + (b - a) * st, tw = Math.sin(t * 2.2 + seed) * 2.5;
    ctx.translate(-4 + act * 6, -Math.sin(Math.min(1, act) * Math.PI) * 6); ctx.rotate(-act * 0.08);   // a longer leap than the others; it is long, so a step back keeps it centred
    if (n === 3) {   // shadow peeling off its back
      ctx.save(); glowOn(glow, 7); ctx.fillStyle = mix(main, glow, 0.3);
      for (let i = 0; i < 7; i++) { const k = (t * 0.55 + i / 7 + hash(i) * 0.3) % 1; ctx.globalAlpha = ga * Math.sin(k * Math.PI) * 0.55; circle(-24 + i * 7 - k * (14 + st * 10), -33 - k * 15 + Math.sin(t * 3 + i) * 1.5, 2.4 + k * 4.4); }
      glowOff(); ctx.restore();
    }
    const tx = L(-59, -63), ty = L(-18 + sw * 0.5, -36);   // a long tail: it hangs and curls up at the tip, or streams out behind
    s2stroke(() => { ctx.beginPath(); ctx.moveTo(-27, -29); ctx.bezierCurveTo(-40, L(-30, -33), L(-44, -48), L(-10, -24 + gait * 2), L(-51, -56), L(-9 + tw, -30 - gait * 2)); ctx.quadraticCurveTo(L(-59, -63), L(-8 + tw, -29), tx, ty); }, main, 4.2, 0.3);
    const leg = (x, ph, col, fr) => {   // legsOf, but the paws reach out in the pounce
      const sx = (p.moving ? Math.sin(run + ph) * 8 : 0) + (fr ? act * 11 : -act * 8), lift = (p.moving ? Math.max(0, Math.cos(run + ph)) * 3 : 0) + (fr ? act * 7 : act * 2);
      s2limb(col, 6.2, [x, -19, x + sx * 0.6 - 1, -10 - lift * 0.6, x + sx, -2.5 - lift], 0);
      ctx.beginPath(); s2E(x + sx + 1.6, -2 - lift, 4.4, 2.4); s2flat(col, 0.45);
      if (fr && act > 0.25) { ctx.fillStyle = n >= 2 ? GOLD : '#ece4f4'; for (const c of [0, 2, 4]) poly([x + sx + c, -3 - lift, x + sx + c + 3.8, -0.2 - lift, x + sx + c - 0.4, -1.2 - lift]); }
    };
    leg(-21, Math.PI, dark, 0); leg(15, 0.4, dark, 1); leg(-15, 0, main, 0); leg(20, Math.PI + 0.4, main, 1);   // the near legs too: the body covers their tops
    ctx.beginPath(); s2E(-4, -25 + br * 0.4, 28, 10, 0.02); s2E(13, -27, 11.5, 11); s2P([9, -35, 25, -42, 33, -27, 16, -17]); s2box(main, -32, -42, 33, -15);   // body, chest and neck in one outline
    ctx.save(); ctx.globalAlpha = ga * 0.22; s2oval(sheen, -2, -17, 17, 2.4, 0, 0); ctx.restore();
    ctx.save(); ctx.globalAlpha = ga * 0.6; ctx.strokeStyle = sheen; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(-4, -25 + br * 0.4, 26.4, 8.4, 0.02, Math.PI * 1.12, Math.PI * 1.8); ctx.stroke();   // the sheen along its back
    ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(7, -35); ctx.quadraticCurveTo(13, -30, 12, -21); ctx.stroke(); ctx.restore();   // the shoulder blade
    ctx.save(); ctx.globalAlpha = ga * (n === 3 ? 0.7 : n === 2 ? 0.5 : 0.42); ctx.fillStyle = n >= 2 ? mix(sheen, glow, n === 3 ? 0.8 : 0.5) : sheen; if (n === 3) glowOn(glow, 5);   // the rosettes that show only in the light: rings of little spots
    for (const [x, y, r] of [[-25, -27, 2.3], [-17, -31, 2.5], [-9, -26.6, 2.7], [-1, -31, 2.5], [-19, -21, 2.1], [-10, -20, 2.3], [-1, -23, 2.5], [6, -27.6, 2.1], [-27, -20.6, 1.7]]) for (let i = 0; i < 5; i++) { const a = i * 1.26 + x; circle(x + Math.cos(a) * r, y + br * 0.3 + Math.sin(a) * r * 0.9, 0.75); }
    glowOff(); ctx.restore();
    const hx = 33, hy = -34;
    ctx.beginPath(); s2E(hx, hy, 9.6, 8.2); s2P([hx - 8.4, hy - 3, hx - 7.4, hy - 11, hx - 2.4, hy - 6.6]); s2P([hx - 3, hy - 7, hx - 0.6, hy - 12.4, hx + 3.4, hy - 7]); s2E(hx + 7, hy + 2.4, 6.6, 4.6); s2box(main, hx - 9.6, hy - 12.4, hx + 13.6, hy + 8.2);
    ctx.fillStyle = mix(main, alt, 0.3); poly([hx - 7, hy - 5, hx - 6.6, hy - 9, hx - 4.2, hy - 6.6]); poly([hx - 1.8, hy - 7.4, hx - 0.6, hy - 10.4, hx + 1.6, hy - 7.4]);   // inside the ears
    ctx.save(); ctx.globalAlpha = ga * 0.35; s2oval(sheen, hx + 8, hy + 4, 4.6, 2.6, 0, 0); ctx.restore();   // the lit muzzle
    if (act > 0.05) {   // the snarl: an open jaw, short fangs
      const jaw = act * 5; ctx.fillStyle = '#3a1428'; poly([hx + 3, hy + 4.4, hx + 12.6, hy + 3.4, hx + 10, hy + 6 + jaw]);
      ctx.fillStyle = '#fffbe8'; poly([hx + 9.6, hy + 3.8, hx + 11.2, hy + 3.6, hx + 10.4, hy + 6.4]); poly([hx + 6, hy + 4.2, hx + 7.4, hy + 4.1, hx + 6.7, hy + 6.2]);
      s2poly(main, [hx + 2, hy + 5, hx + 11, hy + 5.4 + jaw, hx + 9.6, hy + 7.2 + jaw, hx + 1, hy + 8.6], 0.5);
    } else { ctx.strokeStyle = s2s(main, -0.5); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(hx + 4, hy + 5.4); ctx.quadraticCurveTo(hx + 8, hy + 6.4, hx + 12, hy + 4.2); ctx.stroke(); }
    s2nose(hx + 12.8, hy + 1, 1.8, 1.4);
    ctx.save(); ctx.globalAlpha = ga * 0.55; ctx.strokeStyle = alt; ctx.lineWidth = 0.5; line([hx + 9, hy + 3.4, hx + 18, hy + 1.4]); line([hx + 9, hy + 4.2, hx + 18, hy + 5]); ctx.restore();   // whiskers
    const ex = hx + 4.4, ey = hy - 2;   // a narrow, glowing eye with a slit
    if (n === 3 && (p.moving || act > 0.2)) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = glow; ctx.lineWidth = 1.4; ctx.globalAlpha = ga * 0.6; line([ex - 2, ey, ex - 14, ey - 1.6 + Math.sin(t * 7) * 0.8]); ctx.restore(); }
    glowOn(glow, n === 3 ? 10 : 7); ctx.fillStyle = s2rad(glow, ex, ey, 2.6, 0.55); ctx.beginPath(); ctx.moveTo(ex - 3, ey + 0.8); ctx.quadraticCurveTo(ex - 0.2, ey - 2.8, ex + 3, ey - 0.8); ctx.quadraticCurveTo(ex + 0.4, ey + 2.2, ex - 3, ey + 0.8); ctx.fill(); glowOff();
    ctx.fillStyle = '#100c16'; oval(ex + 0.3, ey - 0.2, 0.6, 1.5); ctx.fillStyle = '#ffffff'; circle(ex - 0.9, ey - 0.6, 0.5);
    ctx.strokeStyle = s2s(main, -0.5); ctx.lineWidth = 0.8; line([ex - 3.4, ey - 1.6, ex + 3, ey - 3.6]);   // the brow
    if (n >= 2) {   // a gold collar with a crescent moon
      s2stroke(() => { ctx.beginPath(); ctx.moveTo(20, -41); ctx.quadraticCurveTo(19, -31, 25, -25); }, GOLD, 2.4, 0.4);
      ctx.save(); ctx.translate(25.4, -21.6); glowOn(glow, 8); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0.5, TAU - 0.5); ctx.arc(1.6, 0, 2.6, TAU - 0.8, 0.8, true); ctx.closePath(); ctx.fill(); glowOff(); ctx.restore();
      ctx.strokeStyle = GOLD; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(hx - 4.4, hy - 6.4, 1.4, 0, TAU); ctx.stroke();   // a ring in its ear
    }
    if (n === 3) {   // war paint that glows: under the eye and down the shoulder
      ctx.save(); glowOn(glow, 8); ctx.strokeStyle = glow; ctx.lineWidth = 1.2; line([ex - 1, ey + 2, ex + 0.4, ey + 5]); line([ex + 1.4, ey + 2, ex + 3, ey + 4.6]);
      glowOff(); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowOn(glow, 9); ctx.fillStyle = glow; ctx.globalAlpha = ga * (0.6 + 0.3 * Math.sin(t * 4 + seed)); circle(tx, ty, 2.2); glowOff(); ctx.restore();   // the tip of the tail
    }
    swipe(hx + 10, hy + 12);
  } else if (kind === 'spider') {   // eight hairy legs that scuttle, a round abdomen, fangs, and silk
    const run = t * 16 + seed, by = -21 + br * 0.3, band = n >= 2 ? GOLD : mix(main, alt, 0.55), rear = Math.min(1, act * 1.6), silk = '#f4f0e6';
    ctx.translate(-4, 0);   // its legs reach far forward: a step back keeps it centred
    if (n === 3) {   // its web behind it
      ctx.save(); ctx.globalAlpha = ga * 0.32; ctx.strokeStyle = silk; ctx.lineWidth = 0.6; const wx = -8, wy = -30, R = 34;
      ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * R, wy + Math.sin(a) * R * 0.8); } ctx.stroke();
      for (let r = 8; r < R; r += 6) { ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8, q = r + Math.sin(i * 2.3) * 1.2; if (i) ctx.lineTo(wx + Math.cos(a) * q, wy + Math.sin(a) * q * 0.8); else ctx.moveTo(wx + Math.cos(a) * q, wy + Math.sin(a) * q * 0.8); } ctx.stroke(); }
      ctx.globalAlpha = ga * 0.7; glowOn(glow, 6); ctx.fillStyle = glow; for (let i = 0; i < 4; i++) { const a = Math.PI + (i * 2 + 1) * Math.PI / 8, q = 14 + i * 4 + Math.sin(t * 2 + i) * 0.6; circle(wx + Math.cos(a) * q, wy + Math.sin(a) * q * 0.8, 0.9); } glowOff(); ctx.restore();   // dew on it
    }
    if (n >= 2) { ctx.save(); ctx.globalAlpha = ga * 0.75; ctx.strokeStyle = silk; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-30, -23); ctx.quadraticCurveTo(-40, -18 + (p.moving ? gait * 2 : 0), -46, 0); ctx.stroke(); ctx.lineWidth = 0.5; line([-49, 0, -46, -3, -43, 0]); ctx.restore(); }   // the silk it trails
    // the legs: knees high above the body, a foot on the ground; near and far sides step in turn
    const legsOn = (far) => {
      for (let i = 0; i < 4; i++) {
        const ph = i * Math.PI + (far ? Math.PI : 0), s = far ? 0.84 : 1, col = far ? dark : main;
        const ax = [11, 7, 3, -1][i] + (far ? -1 : 0), ay = by + 2 - (far ? 1.5 : 0), dx = [35, 21, -15, -31][i] * s;
        const sx = p.moving ? Math.sin(run + ph) * 4 : 0, lift = p.moving ? Math.max(0, Math.cos(run + ph)) * 3.5 : i === 0 && !far ? Math.max(0, Math.sin(t * 2.6 + seed) - 0.7) * 8 : 0;
        let kx = ax + dx * 0.36 + sx * 0.4, ky = by - 19 + i * 1.4 - lift * 0.5 + (far ? 2 : 0), fx = ax + dx + sx, fy = -lift - (far ? 1.6 : 0);
        if (i === 0 && rear > 0) { kx += rear * 4; ky -= rear * 6; fx += (ax + 26 - fx) * rear; fy += (by - 20 - fy) * rear; }   // the front legs come up to strike
        const out = dx > 0 ? 1 : -1, mx = kx + (fx - kx) * 0.5 + out * (5 - rear * (i ? 0 : 3)), my = ky + (fy - ky) * 0.38;   // the joint between: it bends out
        s2limb(col, 3, [ax, ay, kx, ky]); s2limb(col, 2.3, [kx, ky, mx, my], 0); s2limb(col, 1.6, [mx, my, fx, fy], 0);
        ctx.strokeStyle = s2s(main, -0.5); ctx.lineWidth = 0.6; for (const k of [0.3, 0.6]) { const x = ax + (kx - ax) * k, y = ay + (ky - ay) * k; line([x, y, x - 1.4, y - 2.2]); }   // hairs
        ctx.strokeStyle = band; ctx.lineWidth = 1.2; const bx = kx + (fx - kx) * 0.12, bY = ky + (fy - ky) * 0.12; line([bx - 1.6, bY - 0.2, bx + 1.6, bY + 0.2]);
        s2ball(far ? s2s(band, -0.2) : band, kx, ky, 1.7, 0.4, 0.4);
      }
    };
    legsOn(1);
    ctx.save(); ctx.translate(-16, -27 + br * 0.6); ctx.rotate(-0.14);   // the abdomen
    ctx.strokeStyle = s2s(main, 0.12); ctx.lineWidth = 0.8; ctx.beginPath(); for (let i = 0; i < 22; i++) { const a = Math.PI * 0.75 + i * Math.PI * 1.25 / 21, r = 14.4; ctx.moveTo(Math.cos(a) * 16 * (r / 14), Math.sin(a) * r); ctx.lineTo(Math.cos(a) * 18.4, Math.sin(a) * 15.8 + Math.sin(t * 3 + i) * 0.3); } ctx.stroke();   // its hair
    s2oval(main, 0, 0, 17, 14);
    s2poly(s2s(main, -0.3), [-17, 2, -21, 0, -20.4, 4.2], 0.4);   // spinnerets
    ctx.save(); if (n >= 2) glowOn(glow, n === 3 ? 9 : 6); const mk = n >= 2 ? glow : alt;   // the marking on its back
    ctx.fillStyle = mk; for (const [x, s] of n === 3 ? [[6, 0.9], [1, 0.75]] : [[5, 1], [-2, 0.85], [-9, 0.65]]) { const y = -8.6 + Math.abs(x + 2) * 0.12; poly([x - 2.6 * s, y - 3.6 * s, x + 2 * s, y, x - 2.6 * s, y + 3.6 * s, x - 1.2 * s, y]); }   // chevrons along its back
    if (n === 3) { const hx = -7, hy = -6, pu = 1 + Math.sin(t * 3 + seed) * 0.08; glowOn(glow, 11); poly([hx - 3.4 * pu, hy - 5.4, hx + 3.4 * pu, hy - 5.4, hx, hy, hx + 3.4 * pu, hy + 5.4, hx - 3.4 * pu, hy + 5.4, hx, hy]); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = ga * 0.7; poly([hx - 1.4, hy - 4.2, hx + 1.4, hy - 4.2, hx, hy - 1.6]); }   // the Matriarch's hourglass
    glowOff(); ctx.restore();
    ctx.restore();
    ctx.beginPath(); s2E(-2, -22 + br * 0.4, 3, 2.6); s2flat(dark, 0.4);   // the narrow waist
    legsOn(0);   // the near legs come out from under the head
    ctx.beginPath(); s2E(5, by, 10.5, 7.4, -0.05); s2E(13, by - 0.6, 6, 5.4); s2box(main, -5.5, by - 7.4, 19, by + 7.4);   // head and body in one outline
    ctx.strokeStyle = s2s(main, -0.4); ctx.lineWidth = 0.7; for (const a of [-2.4, -1.9, -1.4]) line([4, by - 1, 4 + Math.cos(a) * 8, by - 1 + Math.sin(a) * 5.6]);   // the grooves of its back
    if (n >= 2) { ctx.beginPath(); ctx.ellipse(3, by - 3, 6.6, 4, 0, Math.PI, 0); ctx.closePath(); s2box(GOLD, -3.6, by - 7, 9.6, by - 3, 0.5); s2ball(glow, 3, by - 4.6, 1.7, 0.55, 0.4); if (n === 3) { ctx.beginPath(); for (const x of [-1, 3, 7]) s2P([x - 1.6, by - 6.4 + Math.abs(x - 3) * 0.2, x, by - 12 + Math.abs(x - 3) * 0.5, x + 1.6, by - 6.4 + Math.abs(x - 3) * 0.2]); s2box(GOLD, -2.6, by - 12, 8.6, by - 6, 0.4); } }   // a plate, and a crown on the Matriarch
    eyeGlow(glow, [[15.6, by - 3.4], [12.4, by - 4.6]], 1.25); eyeGlow(glow, [[9.6, by - 5.2], [17.6, by - 1.6], [11, by - 2.4]], 0.62, 0);
    for (const s of [0, 1]) {   // the feelers by its mouth
      const k = p.moving ? Math.sin(run + s * 2) * 1.5 : Math.sin(t * 3 + s * 1.7 + seed) * 1;
      s2limb(s ? main : dark, 2.2, [16 - s, by + 2, 21 + k + act * 3, by - 2 - s, 22 + k + act * 4, by + 5 - s], 0);
    }
    const open = act * 4;   // the fangs: they spread to bite
    for (const s of [0, 1]) { const x = 16 + s * 3, fx = x + (s ? open : -open * 0.5); s2oval(s ? main : dark, x, by + 4.2, 2.6, 3.4, 0, 0.5); ctx.beginPath(); ctx.moveTo(x - 1.4, by + 6.4); ctx.quadraticCurveTo(fx + 2.6, by + 8, fx - 0.6, by + 11.6); ctx.quadraticCurveTo(fx + 0.6, by + 8.4, x + 1.4, by + 6.6); ctx.closePath(); s2flat(n >= 2 ? '#f6ead0' : alt, 0.4); }   // jaws and fangs
    if (n >= 2) { const k = (t * 0.7 + seed) % 1; ctx.save(); glowOn(glow, 6); ctx.fillStyle = glow; ctx.globalAlpha = ga * (1 - k); circle(19.4 + open, by + 13 + k * 8, 1.1 - k * 0.4); circle(17, by + 12.6, 0.8); glowOff(); ctx.restore(); }   // venom
    if (act > 0.35) {   // a web thrown at the enemy
      const k = Math.min(1, (act - 0.35) / 0.45), wx = 32 + k * 14, wy = -26, R = 5 + k * 8; ctx.save(); ctx.globalAlpha = ga * Math.min(1, k * 1.6) * 0.9; ctx.strokeStyle = silk; ctx.lineWidth = 0.8; if (n >= 2) glowOn(glow, 6);
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * R, wy + Math.sin(a) * R); } ctx.stroke();
      for (const q of [0.45, 0.85]) { ctx.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * TAU / 8 + 0.2; ctx.lineTo(wx + Math.cos(a) * R * q, wy + Math.sin(a) * R * q); } ctx.stroke(); }
      line([20, by + 2, wx - R * 0.6, wy]); glowOff(); ctx.restore();
    }
  } else if (kind === 'wolfform') {   // lean and long in the leg: a pale ruff, tall ears, a bushy tail; frost on the better ones
    const leg = legsOf({ w: 5.2, top: -22, claw: '#eef2f8', step: 8, bend: 1 }, p, t, seed), st = p.moving || act > 0.2 ? 1 : 0, L = (a, b) => a + (b - a) * st, frost = mix(alt, glow, 0.45);
    const tx = L(-40 + sw * 0.3, -50), ty = L(-13, -31 + gait * 2), tail = (k, c) => {   // the bushy tail hanging low (streaming out when it runs), k of its length: pale at the tip
      const x0 = -23, y0 = -32.5, X = x => x0 + (x - x0) * k, Y = y => y0 + (y - y0) * k, ex = X(tx), ey = Y(ty), dl = Math.hypot(ex - x0, ey - y0) || 1, dx = (ex - x0) / dl, dy = (ey - y0) / dl, w = 3.4 * Math.min(1, k + 0.2);
      ctx.beginPath(); ctx.moveTo(-23, -37.4); ctx.quadraticCurveTo(X(L(-37, -38)), Y(L(-35, -40)), ex - dy * w - dx * 1.5, ey + dx * w - dy * 1.5); ctx.quadraticCurveTo(ex + dx * 4, ey + dy * 4, ex + dy * w - dx * 1.5, ey - dx * w - dy * 1.5);
      ctx.quadraticCurveTo(X(L(-27, -34)), Y(L(-22, -27)), -21, -27.4); ctx.closePath(); s2box(c, Math.min(ex, -40), -42, -21, Math.max(ey, -27), 0.6);
    };
    tail(1, alt); tail(0.8, main);
    leg(-17, Math.PI, dark); leg(12, 0.4, dark); leg(-12, 0, main); leg(17, Math.PI + 0.4, main);   // the near legs too: the body covers their tops
    ctx.beginPath(); s2E(-4, -30 + br * 0.4, 23, 9.4, -0.03); s2E(11, -31, 10.5, 11.5); s2P([7, -38, 21, -50, 30, -42, 17, -21]); s2box(main, -27, -50, 30, -19);   // body, chest and neck in one outline
    ctx.save(); ctx.globalAlpha = ga * 0.5; ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(-5, -30.6 + br * 0.4, 21.6, 8.6, -0.03, Math.PI * 1.06, Math.PI * 1.94); ctx.ellipse(-5, -28.6 + br * 0.4, 18, 4, -0.03, Math.PI * 1.94, Math.PI * 1.06, true); ctx.fill(); ctx.restore();   // the dark saddle
    ctx.beginPath(); s2P([-20, -23, -14, -20.6, -12, -23, -7, -20, -4, -22.6, 1, -19.4, 3, -22, 7, -20, 6, -25, -18, -26]); s2flat(alt, 0.35);   // the pale belly
    s2poly(alt, [21, -48, 15, -44, 16.4, -41, 11, -38, 14, -35.4, 9, -32, 13, -30, 10, -26, 15, -26.6, 15, -21.6, 19, -25, 22, -23, 23, -29, 27, -40], 0.45);   // the ruff
    if (n >= 2) { ctx.save(); ctx.globalAlpha = ga * 0.8; ctx.fillStyle = frost; glowOn(glow, 5); for (const [x, y] of [[15, -44], [11, -38], [9, -32], [10, -26]]) poly([x, y, x - 2.4, y - 0.6, x + 0.6, y + 1.4]); glowOff(); ctx.restore(); }   // frost on its fur
    const hx = 30, hy = -45, jaw = 0.6 + act * 5;
    ctx.beginPath(); s2C(hx, hy, 7.6); s2P([hx - 1, hy - 4.6, hx + 15, hy + 0.4, hx + 15.4, hy + 3.4, hx + 1, hy + 6]); s2P([hx - 6.4, hy - 2.6, hx - 5.4, hy - 15.4, hx - 0.6, hy - 6]); s2P([hx - 1.4, hy - 6.6, hx + 1.6, hy - 16.4, hx + 5, hy - 5]); s2box(main, hx - 7.6, hy - 16.4, hx + 15.4, hy + 7.6);
    ctx.fillStyle = s2s(main, -0.45); poly([hx - 4.6, hy - 5, hx - 4.4, hy - 12.4, hx - 2, hy - 6.4]); poly([hx + 0.4, hy - 6.6, hx + 1.8, hy - 13.4, hx + 3.6, hy - 6]);   // inside the ears
    s2poly(alt, [hx - 4, hy + 1, hx + 2, hy + 7.4, hx + 3, hy + 4, hx + 7, hy + 6, hx + 13, hy + 3.4, hx + 3, hy + 1.6], 0.4);   // the pale cheek and muzzle
    if (act > 0.05) { ctx.fillStyle = '#4a1a22'; poly([hx + 3, hy + 3, hx + 15, hy + 2.6, hx + 12, hy + 4 + jaw]); ctx.fillStyle = '#ffffff'; for (const x of [6, 9, 12]) poly([x + hx - 0.8, hy + 2.8, x + hx + 0.8, hy + 2.8, x + hx, hy + 5]); }
    s2poly(s2s(alt, -0.12), [hx + 1, hy + 4.4, hx + 13, hy + 3.4 + jaw, hx + 11, hy + 5.6 + jaw, hx + 1.6, hy + 7.4], 0.45);   // the jaw
    s2nose(hx + 15, hy + 1.4, 1.8, 1.5);
    ctx.fillStyle = alt; ctx.save(); ctx.globalAlpha = ga * 0.8; poly([hx + 1, hy - 4.6, hx + 6, hy - 4, hx + 3.4, hy - 3]); ctx.restore();   // a pale brow
    eyeGlow(glow, [[hx + 3.8, hy - 1.6]], 1.6, n === 3 ? 0 : 1);
    if (n >= 2) {   // a druid's gold torc with a frost stone, and its breath freezing
      s2stroke(() => { ctx.beginPath(); ctx.moveTo(19, -46); ctx.quadraticCurveTo(17, -37, 23, -31); }, GOLD, 2.4, 0.4); s2ball(GOLD, 19, -46, 1.6, 0.4, 0.4); s2ball(glow, 23.4, -30.6, 2.3, 0.55, 0.45);
      ctx.save(); ctx.fillStyle = '#f4fbff'; glowOn(glow, 4); for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3 + seed) % 1; ctx.globalAlpha = ga * (1 - k) * 0.75; circle(hx + 17 + k * 9, hy + 3 - k * 5, 1 + k * 2.2); } ctx.restore();
    }
    if (n === 3) {   // the Pack Mother: ice along her back, a rune of frost, snow around her
      ctx.save(); glowOn(glow, 9); ctx.beginPath(); for (const x of [-18, -11, -4, 3]) s2P([x - 2.4, -37.4 - (x + 18) * 0.05, x - 2 + Math.sin(t * 5 + x) * 0.6, -46 - (x === -11 || x === -4 ? 3 : 0), x + 2.4, -37.8 - (x + 18) * 0.05]); s2box(frost, -21, -49, 6, -37, 0.4); glowOff();
      ctx.strokeStyle = glow; ctx.lineWidth = 1.1; glowOn(glow, 7); ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, c = Math.cos(a), s = Math.sin(a), x = -6 + c * 4.2, y = -28 + s * 4.2; ctx.moveTo(-6, -28); ctx.lineTo(x, y); ctx.moveTo(-6 + c * 2.4 - s * 1.3, -28 + s * 2.4 + c * 1.3); ctx.lineTo(-6 + c * 3.2, -28 + s * 3.2); ctx.lineTo(-6 + c * 2.4 + s * 1.3, -28 + s * 2.4 - c * 1.3); } ctx.stroke(); glowOff(); ctx.restore();   // a snowflake
      ctx.save(); ctx.fillStyle = '#ffffff'; glowOn(glow, 5); for (let i = 0; i < 6; i++) { const k = (t * 0.35 + hash(i * 3 + 2)) % 1; ctx.globalAlpha = ga * Math.sin(k * Math.PI) * 0.8; circle(-30 + hash(i * 5 + 1) * 64 + Math.sin(t * 2 + i) * 2, -58 + k * 56, 0.9); } glowOff(); ctx.restore();
    }
    swipe(hx + 10, hy + 10);
  }
  ctx.restore();
}

// ── floating bodies: the mage's elementals and the voidwalker ──
function drawElemental(kind, C, n, p, t, seed) {
  const [main, alt, glow] = C, dark = shade(main, -0.35), act = p.specAct || 0, ga = ctx.globalAlpha, w = Math.sin(t * 3 + seed), isVoid = kind === 'voidwalker';
  ctx.save(); ctx.translate(act * 6, -6 + Math.sin(t * 2.2 + seed) * 2); ctx.lineCap = 'round';
  glowOn(glow, 6 + n * 3);
  if (kind === 'arcaneel') {   // a core with crystals and rings turning around it
    const cy = -30; s2poly(dark, [0, cy + 25, 7, cy + 8, 0, cy + 2, -7, cy + 8], 0.5); s2poly(main, [0, cy - 18, 13, cy - 3, 0, cy + 14, -13, cy - 3], 0.6); glowOff(); ctx.fillStyle = w2rgba(shade(main, 0.35), 0.75); poly([0, cy - 18, 0, cy + 14, -13, cy - 3]); w2hi([-12, cy - 3.6, -0.6, cy - 16.6], 0.6, 0.7); s2poly(alt, [0, cy - 10, 5, cy - 2, 0, cy + 6, -5, cy - 2], 0.4);
    ctx.strokeStyle = glow; ctx.lineWidth = 1.8; for (const s of [0, 1].slice(0, n >= 2 ? 2 : 1)) { ctx.save(); ctx.translate(0, cy); ctx.rotate(s ? -0.5 : 0.45); ctx.beginPath(); ctx.ellipse(0, 0, 21 + act * 8, 6, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    for (let i = 0, m = 3 + n; i < m; i++) { const a = t * 1.6 + i * TAU / m + seed, x = Math.cos(a) * (20 + act * 8), y = cy + Math.sin(a * 1) * 9; ctx.fillStyle = i % 2 ? glow : main; poly([x, y - 6, x + 3, y, x, y + 6, x - 3, y]); ctx.fillStyle = 'rgba(255,255,255,.45)'; poly([x, y - 6, x - 3, y, x, y]); }
    eyeGlow('#ffffff', [[-4, cy - 5], [4, cy - 5]], 1.8, 0);
  } else if (kind === 'earthel') {   // boulders held together by glowing seams, with fists of stone
    glowOff(); const lt = w2shd(main, 0.16), seam = pts => { ctx.strokeStyle = glow; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; glowOn(glow, 5 + n * 2 + act * 6); line(pts); glowOff(); };
    const rock = (c, x, y, r, a, lw = 0.55) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); s2poly(c, [-r, r * 0.1, -r * 0.6, -r * 0.85, r * 0.35, -r, r, -r * 0.3, r * 0.8, r * 0.7, -r * 0.2, r], lw); ctx.restore(); };
    const fist = (x, y, c, front) => { rock(c, x, y, 7, front ? 0.2 : -0.3); ctx.strokeStyle = 'rgba(20,12,8,.35)'; ctx.lineWidth = 0.7; line([x + 1.6, y - 5, x + 2.6, y + 1]); line([x + 4.2, y - 3.6, x + 5, y + 2]);   // knuckles
      if (n >= 2) { ctx.save(); ctx.translate(x - 0.6, y - 6.2); ctx.rotate(front ? -0.15 : 0.15); rr(-4.6, -1.6, 9.2, 3.2, 1.2); s2fill(GOLD, s2lin(GOLD, 0, -1.6, 0, 1.6), 0.4); ctx.restore(); } };   // a gold band at the wrist
    const bx = -21 + w, by = -27 - w, rx = 23 + act * 12, ry = -28 - act * 5;
    s2limb(dark, 7, [-14, -42, -21, -36, bx, by + 2], 0); fist(bx, by, dark, false);   // the far arm
    for (const [x, y, r, ph] of [[-6, -14, 4.4, 0], [5, -9, 3.6, 2], [-1, -2, 2.8, 4]]) rock(main, x, y + Math.sin(t * 2.6 + ph) * 1.6, r, ph + t * 0.3, 0.5);   // stones floating under it
    s2poly(main, [-17, -44, -8, -51, 8, -52, 18, -43, 16, -25, 8, -15, -7, -15, -15, -25], 0.6);
    ctx.fillStyle = w2rgba(lt, 0.7); poly([-17, -44, -8, -51, -3, -41, -12, -30]); ctx.fillStyle = 'rgba(20,12,8,.2)'; poly([18, -43, 16, -25, 8, -15, 6, -30]);
    seam([-8, -50, -5, -42, -9, -33, -6, -24]); seam([8, -51, 5, -44, 10, -36, 7, -27]); seam([-5, -42, 5, -44]); seam([-9, -33, 0, -30, 10, -36]);
    glowOn(glow, 8 + n * 3 + act * 8); s2poly(n === 3 ? glow : alt, [0, -37, 3.6, -33, 0, -28, -3.6, -33], 0.4); glowOff();   // the heart stone
    for (const s of [-1, 1]) { ctx.beginPath(); s2P([s * 22, -45, s * 18, -52, s * 9, -51, s * 8, -43, s * 15, -40]); s2box(lt, Math.min(s * 22, s * 8), -52, Math.max(s * 22, s * 8), -40, 0.55); }   // shoulder boulders
    if (n >= 2) for (const s of [-1, 1]) for (const [x, h, a] of [[13, 9 + n * 2, 0.3], [17.6, 6 + n, 0.7]]) { ctx.save(); ctx.translate(s * x, -49); ctx.rotate(s * a); glowOn(glow, 6); s2poly(n === 3 ? GOLD : alt, [-2.2, 0, 0, -h, 2.2, 0], 0.4); glowOff(); ctx.fillStyle = 'rgba(255,255,255,.45)'; poly([-2.2, 0, 0, -h, -0.3, 0]); ctx.restore(); }   // crystals growing out of it
    ctx.beginPath(); s2P([-6, -50, -7, -57, -2, -62, 5, -61, 8, -55, 6, -49]); s2box(main, -7, -62, 8, -49, 0.55); ctx.fillStyle = w2rgba(lt, 0.6); poly([-6, -50, -7, -57, -2, -62, 0, -55]);   // the head, low between the shoulders
    ctx.strokeStyle = w2shd(main, -0.5); ctx.lineWidth = 1.3; line([-2.4, -58.4, 2, -57.4, 7, -58.4]);
    eyeGlow(glow, [[0, -55.6], [5, -55.6]], 1.5, 0);
    s2limb(main, 7.5, [14, -42, 22 + act * 4, -36 - act * 2, rx - 2, ry + 2], 0); fist(rx, ry, main, true);   // the near arm, punching when it acts
    if (act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act; ctx.fillStyle = alt; for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, d = 8 + (1 - act) * 12; rock(alt, rx + 4 + Math.cos(a) * d, ry + Math.sin(a) * d, 1.6, i, 0.3); } glowOn(glow, 12); ctx.fillStyle = glow; ctx.globalAlpha = ga * act * 0.6; circle(rx + 7, ry, 3 + act * 4); ctx.restore(); }   // the stone wall rises: grit flies
  } else if (kind === 'voidel') {   // a rift torn in the air: dark inside, rimmed with violet light, stars turning in it
    glowOff(); const wd = 1 + act * 0.3, ccy = -34, body = () => { ctx.beginPath(); ctx.moveTo(0, -66); ctx.bezierCurveTo(13 * wd, -60, 17 * wd, -38, 3 + w * 2, -4); ctx.bezierCurveTo(-16 * wd, -30, -14 * wd, -58, 0, -66); ctx.closePath(); };
    ctx.save(); ctx.globalAlpha = ga * 0.55; ctx.strokeStyle = alt; ctx.lineWidth = 1.2; for (let i = 0; i < 2 + n; i++) { const a = t * (1.6 + i * 0.3) + i * 2.1; ctx.beginPath(); ctx.ellipse(0, ccy, 20 + i * 2.6, 8 + i * 1.4, -0.3 + i * 0.25, a, a + 1.3); ctx.stroke(); } ctx.restore();   // matter swirling in
    const arm = (s, x1, y1) => { s2stroke(() => { ctx.beginPath(); ctx.moveTo(s * 9, -46); ctx.quadraticCurveTo(s * 20, -50, x1, y1); }, w2shd(main, 0.08), 5, 0.2); ctx.save(); ctx.strokeStyle = alt; ctx.lineWidth = 1.2; glowOn(glow, 8); for (const a of [-0.6, 0, 0.6]) { const d = s > 0 ? 0 : Math.PI; line([x1, y1, x1 + Math.cos(a + d + 0.3) * 6, y1 + Math.sin(a + d + 0.3) * 6]); } ctx.restore(); };   // tendrils with claws of light
    arm(-1, -22 + w, -30 - w);
    glowOn(glow, 10 + n * 4 + act * 10); body(); ctx.fillStyle = '#0c0818'; ctx.fill(); glowOff();
    ctx.save(); body(); ctx.clip();
    const G = ctx.createRadialGradient(0, ccy, 1, 0, ccy, 24); G.addColorStop(0, w2rgba(glow, 0.6 + act * 0.4)); G.addColorStop(0.45, w2rgba(main, 0.7)); G.addColorStop(1, 'rgba(8,4,16,0)'); ctx.fillStyle = G; ctx.fillRect(-20, -70, 40, 70);
    ctx.strokeStyle = w2rgba(alt, 0.55); ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { ctx.beginPath(); for (let j = 0; j <= 24; j++) { const k = j / 24, a = -t * 2.2 + i * TAU / 3 + k * 5, r = 1 + k * 15; ctx.lineTo(Math.cos(a) * r * 0.7, ccy + Math.sin(a) * r); } ctx.stroke(); }   // the swirl inside
    for (let i = 0, m = 6 + n * 3; i < m; i++) { const a = t * 0.5 + hash(i + 1) * TAU, r = 3 + hash(i + 7) * 14, x = Math.cos(a) * r * 0.7, y = ccy + Math.sin(a) * r, f = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7), s = 0.6 + f * (i % 3 ? 0.9 : 1.6); ctx.fillStyle = i % 3 ? alt : '#ffffff'; ctx.globalAlpha = ga * (0.5 + f * 0.5); poly([x, y - s * 1.6, x + s * 0.4, y - s * 0.4, x + s * 1.6, y, x + s * 0.4, y + s * 0.4, x, y + s * 1.6, x - s * 0.4, y + s * 0.4, x - s * 1.6, y, x - s * 0.4, y - s * 0.4]); } ctx.globalAlpha = ga;   // its stars
    ctx.restore();
    ctx.save(); body(); ctx.strokeStyle = glow; ctx.lineWidth = 2; glowOn(glow, 10 + n * 3); ctx.stroke(); ctx.strokeStyle = w2rgba(alt, 0.8); ctx.lineWidth = 0.8; ctx.stroke(); ctx.restore();   // its rim of light
    eyeGlow(alt, [[-2, -54], [4.4, -54]], 1.8, 0);
    if (n >= 2) for (let i = 0; i < 3; i++) { const a = t * 1.2 + i * TAU / 3, x = Math.cos(a) * 22, y = ccy - 6 + Math.sin(a) * 6; ctx.save(); ctx.translate(x, y); ctx.rotate(a); s2poly(GOLD, [0, -4, 2.2, 0, 0, 4, -2.2, 0], 0.4); ctx.fillStyle = glow; glowOn(glow, 6); circle(0, 0, 1.1); glowOff(); ctx.restore(); }   // bound shards of gold
    arm(1, 23 + act * 10, -36 - act * 8);
    if (act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act; ctx.globalCompositeOperation = 'lighter'; glowOn(glow, 16); ctx.fillStyle = glow; circle(0, ccy, 4 + act * 6); ctx.strokeStyle = alt; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(0, ccy, 8 + (1 - act) * 16, 18 + (1 - act) * 12, 0, 0, TAU); ctx.stroke(); ctx.restore(); }   // the rift opens
  } else {
    // the lower body trails off into its element
    ctx.beginPath(); ctx.moveTo(-13, -30); ctx.quadraticCurveTo(-12, -10, -2 + w * 3, 4); ctx.quadraticCurveTo(12, -10, 13, -30); s2box(dark, -13, -30, 13, 4, 0.5);
    glowOff(); const arm = (s, up) => { const ax = s * 23 + (s > 0 ? act * 12 : 0), ay = -30 + w * 1.6 * s - up, col = s > 0 ? main : dark; s2stroke(() => { ctx.beginPath(); ctx.moveTo(s * 15, -39); ctx.quadraticCurveTo(s * 25, -40, ax, ay); }, col, 8, 0.24); return [ax, ay + 2]; };
    const [lx, ly] = arm(-1, 0), [rx, ry] = arm(1, act * 12);   // the arms come out from under the body
    glowOn(glow, 6 + n * 3); ctx.beginPath(); ctx.moveTo(-17, -42); ctx.quadraticCurveTo(-18, -22, -6 + w * 2, -9); ctx.quadraticCurveTo(0, -5, 6 + w * 2, -10); ctx.quadraticCurveTo(18, -22, 17, -42); ctx.quadraticCurveTo(0, -51, -17, -42); s2box(main, -18, -47, 18, -5); glowOff(); s2ball(dark, lx, ly, 6.4, 0.3, 0.5); s2ball(main, rx, ry, 6.4, 0.3, 0.5);
    s2ball(main, 0, -52, 9, 0.32);
    if (kind === 'fireel') {
      ctx.fillStyle = main; for (let i = -2; i <= 2; i++) poly([i * 4 - 3.6, -56, i * 4.6 + Math.sin(t * 9 + i) * 2, -70 - (2 - Math.abs(i)) * 5 - Math.sin(t * 11 + i * 2) * 3, i * 4 + 3.6, -56]);
      ctx.fillStyle = alt; for (let i = -1; i <= 1; i++) poly([i * 4 - 2.4, -56, i * 4 + Math.sin(t * 10 + i) * 1.4, -66 - Math.sin(t * 12 + i) * 2, i * 4 + 2.4, -56]);
      ctx.beginPath(); ctx.moveTo(-9, -38); ctx.quadraticCurveTo(-8, -22, 0, -14); ctx.quadraticCurveTo(8, -22, 9, -38); ctx.quadraticCurveTo(0, -44, -9, -38); s2box(alt, -9, -41, 9, -14, 0);
      for (const [x, y] of [[lx, ly], [rx, ry]]) { ctx.fillStyle = main; poly([x - 5, y - 3, x + Math.sin(t * 10 + x) * 2, y - 16, x + 5, y - 3]); s2ball(alt, x, y, 3.4, 0.5, 0); }
    } else if (kind === 'frostel') {
      for (const [x, h, r] of [[-12, 15, -0.5], [-5, 20, -0.15], [4, 22, 0.1], [12, 15, 0.5]]) { ctx.save(); ctx.translate(x, -46); ctx.rotate(r); s2poly(alt, [-4, 0, 0, -h, 4, 0], 0.45); w2hi([-3.2, -0.6, -0.3, -h + 2], 0.6, 0.6); ctx.restore(); }
      ctx.fillStyle = w2rgba(shade(main, 0.35), 0.85); poly([-12, -40, 0, -43, -3, -20]); poly([4, -41, 13, -38, 5, -18]); s2ball(main, 0, -51, 8, 0.4, 0.5);
      ctx.fillStyle = alt; for (const [x, y] of [[lx, ly], [rx, ry]]) for (const a of [-0.8, 0, 0.8]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); poly([-2.4, -3, 0, -13, 2.4, -3]); ctx.restore(); }
    } else if (kind === 'stormel') {
      ctx.beginPath(); for (const [x, y, r] of [[-12, -42, 8], [-3, -46, 9], [8, -44, 9], [14, -38, 6], [-15, -35, 6]]) s2C(x + w, y, r); s2box(shade(main, 0.2), -22, -55, 21, -29, 0.6);
      ctx.beginPath(); for (const [x, y, r] of [[-7, -58, 5], [0, -61, 6], [7, -58, 5]]) s2C(x, y, r); s2box(main, -12, -67, 12, -53, 0.6);
      const k = Math.floor(t * 8 + seed); ctx.strokeStyle = alt; ctx.lineWidth = 2; glowOn(glow, 10); for (let j = 0; j < 1 + n; j++) if (hash(k + j * 9) < 0.7) { let px = (hash(k + j) - 0.5) * 24, py = -38; ctx.beginPath(); ctx.moveTo(px, py); for (let i = 1; i < 5; i++) { px += (hash(k * 3 + i + j * 7) - 0.5) * 11; py += 7; ctx.lineTo(px, py); } ctx.stroke(); } glowOff();
      ctx.fillStyle = glow; circle(lx, ly, 3); circle(rx, ry, 3 + act * 3);
    } else {   // the void: bound in bracers and a collar
      ctx.beginPath(); s2P([-9, -59, -15, -72, -3, -60]); s2P([9, -59, 15, -72, 3, -60]); s2box(shade(main, 0.15), -15, -72, 15, -59, 0.5);
      const band = n >= 2 ? GOLD : '#8f97a8'; rr(-14, -45, 28, 5, 2); s2fill(band, s2lin(band, 0, -45, 0, -40), 0.5); for (const [x, y] of [[lx, ly], [rx, ry]]) { rr(x - 7, y - 9, 14, 6, 2); s2fill(band, s2lin(band, 0, y - 9, 0, y - 3), 0.5); } s2ball(glow, 0, -42.5, 2.6, 0.55, 0.4);
      ctx.save(); ctx.globalAlpha = ga * 0.5; ctx.strokeStyle = alt; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -28, 7, t * 2, t * 2 + 4.2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -28, 3.4, -t * 3, -t * 3 + 4); ctx.stroke(); ctx.restore();
    }
    eyeGlow(isVoid ? alt : kind === 'fireel' ? '#fff6c2' : glow, [[-3 + 1, -52], [5, -52]], 1.9, 0);
    if (n >= 2 && !isVoid) { for (const [x, y] of [[lx, ly], [rx, ry]]) s2stroke(() => { ctx.beginPath(); ctx.ellipse(x - Math.sign(x) * 2, y - 8, 6.4, 2.6, Math.sign(x) * 0.3, 0, TAU); }, GOLD, 2.4, 0.35); }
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
    s2stroke(() => { ctx.beginPath(); ctx.moveTo(-6, -12); ctx.quadraticCurveTo(-18, -10, -16, -22 + Math.sin(t * 4) * 2); }, main, 2.4, 0.25); ctx.beginPath(); s2P([-19, -21, -16, -28, -13, -21]); s2flat(main, 0.45);
    s2limb(dark, 4, [-4, -10, -5 + step * 0.5, 0 + hop * 0.6]); s2limb(dark, 4, [4, -10, 5 - step * 0.5, 0 + hop * 0.6]);
    s2oval(main, 0, -14, 7.4, 8); s2oval(lite, 1.4, -12, 4.4, 5, 0, 0);
    s2limb(main, 3.2, [-6, -18, -12, -13]); s2limb(main, 3.2, [6, -18, 13 + act * 5, -21 - act * 7]);
    const fx = 14 + act * 5, fy = -23 - act * 7; glowOn(glow, 12); ctx.fillStyle = glow; poly([fx - 5, fy, fx + Math.sin(t * 12) * 2, fy - 13 - act * 6, fx + 5, fy]); circle(fx, fy, 4.6); ctx.fillStyle = '#fff2b0'; circle(fx, fy, 2.4); glowOff();   // a flame in its hand
    ctx.beginPath(); s2C(1, -28, 9.4); s2P([-6, -30, -20, -35, -7, -25]); s2P([7, -32, 17, -40, 10, -26]); s2fill(main, s2rad(main, 1, -28, 12, 0.3));
    ctx.beginPath(); s2P([-5, -35, -8, -45 - n, -1, -37]); s2P([4, -37, 8, -46 - n, 8, -34]); s2box(n >= 2 ? GOLD : '#e8dcc0', -8, -46 - n, 8, -34, 0.45);
    eyeGlow('#ffe14a', [[-1.4, -29], [6, -29]], 2.1); ctx.strokeStyle = '#2a0d08'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(2.6, -25, 4.4, 0.2, 2.7); ctx.stroke(); ctx.fillStyle = '#fff'; poly([0, -22, 1.6, -22, 0.8, -19.6]); poly([4, -22, 5.6, -22.4, 5, -20]);
    if (n >= 2) { rr(-6, -19.6, 12, 3, 1.4); s2fill(GOLD, s2lin(GOLD, 0, -19.6, 0, -16.6), 0.4); s2ball(glow, 0.6, -18, 1.7, 0.55, 0.3); }
    if (n === 3) { s2poly(GOLD, [-6, -36, -7, -46, -2.6, -41, 1.4, -49, 5, -41.4, 9.4, -46, 8.4, -35.6], 0.45); s2ball(glow, 1.4, -39.4, 1.9, 0.55, 0.3); }
  } else if (kind === 'bats') {   // a little swarm hovering by its master: two bats, three from Legendary, led by the biggest
    const mem = mix(main, alt, 0.42);
    const bat = (x, y, s, ph, lead) => {
      const f = Math.sin(t * 13 + ph), u = f * 7;
      ctx.save(); ctx.translate(x, y); ctx.rotate(act * 0.4 + Math.sin(t * 2 + ph) * 0.08); ctx.scale(s, s);
      if (act > 0.15) { ctx.save(); ctx.globalAlpha = ga * act * 0.55; ctx.strokeStyle = glow; ctx.lineWidth = 1.4; glowOn(glow, 6); for (const dy of [-5, 0, 4]) line([-8 - act * 18, dy, -5, dy]); ctx.restore(); }   // darting
      glowOn(glow, 2 + n * 2);
      for (const side of [-1, 1]) {   // the wings, the far one darker; f beats them up and down
        ctx.save(); ctx.scale(side, 1); const wc = side < 0 ? w2shd(mem, -0.18) : mem, wy = -6 - u * 0.65;
        ctx.beginPath(); ctx.moveTo(1.5, -2.4); ctx.quadraticCurveTo(4, -6 - u * 0.4, 8, wy); ctx.lineTo(16.5, -4 - u); ctx.quadraticCurveTo(13.4, -1.6 - u * 0.8, 14, 2 - u * 0.7); ctx.quadraticCurveTo(10.6, 0.4 - u * 0.55, 9, 4 - u * 0.4); ctx.quadraticCurveTo(5.6, 1.4, 2, 3); ctx.closePath(); s2fill(wc, s2lin(wc, 3, -9 - u, 13, 4), 0.45);
        glowOff(); ctx.strokeStyle = w2shd(main, -0.25); ctx.lineWidth = 0.75; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(1.6, -2.6); ctx.quadraticCurveTo(4, -6 - u * 0.4, 8, wy); ctx.lineTo(16.5, -4 - u); ctx.moveTo(8, wy); ctx.lineTo(14, 2 - u * 0.7); ctx.moveTo(8, wy); ctx.lineTo(9, 4 - u * 0.4); ctx.stroke();
        glowOn(glow, 2 + n * 2); ctx.restore();
      }
      glowOff();
      s2limb(dark, 1, [-1.2, 3.6, -1.6, 6.6], 0); s2limb(dark, 1, [1.2, 3.6, 1.6, 6.6], 0);
      ctx.beginPath(); s2P([-2.8, -7.4, -3.8, -13.4, 0, -8.8]); s2P([1.6, -8.8, 4.2, -13.6, 3.8, -7.2]); s2flat(main, 0.4); ctx.fillStyle = alt; poly([-2.4, -8.2, -3, -11.6, -1, -8.8]); poly([2.4, -8.8, 3.8, -11.8, 3.2, -8]);   // ears
      s2oval(main, 0, 0, 3.8, 5); s2oval(w2shd(main, 0.18), 0.7, 1, 2, 3, 0, 0);
      s2ball(main, 0.6, -6.6, 3.7, 0.32);
      eyeGlow(glow, [[-0.7, -7.2], [2.6, -7.2]], 1.05, 0);
      ctx.fillStyle = '#fff'; poly([0.1, -4.3, 0.9, -4.3, 0.5, -2.6]); poly([1.7, -4.3, 2.5, -4.3, 2.1, -2.6]);   // fangs
      if (lead && n >= 2) { rr(-3.2, -3.8, 6.8, 1.6, 0.8); s2fill(GOLD, s2lin(GOLD, 0, -3.8, 0, -2.2), 0.35); s2ball(glow, 0.4, -2.4, 1.1, 0.55, 0.25); }
      if (lead && n === 3) s2poly(GOLD, [-1.8, -9.6, -2, -12.8, -0.6, -11, 0.8, -13.8, 2, -11, 3.4, -12.8, 3, -9.6], 0.3);
      ctx.restore();
    };
    const sw = [[-11, -30, 0.78, 2.1], [12, -27, 0.74, 4.3]].slice(0, n >= 2 ? 2 : 1), dart = act * act;
    for (let i = 0; i < sw.length; i++) { const [x, y, s, ph] = sw[i]; bat(x + Math.cos(t * 1.7 + ph) * 2.4 + dart * (16 + i * 6), y + Math.sin(t * 3.1 + ph) * 2.6 - dart * 4, s * (n === 3 ? 1.08 : 1), ph + seed, false); }
    bat(2 + Math.cos(t * 1.5 + seed) * 2 + dart * 12, -45 + Math.sin(t * 2.7 + seed) * 2.4 - dart * 6, n === 3 ? 1.32 : n === 2 ? 1.16 : 1.06, seed, true);
  } else if (kind === 'eye') {   // one great eye, trailing feelers, in a ring of dark stones that turns around it
    const cy = -40 + Math.sin(t * 1.8 + seed) * 2, R = 12, bk = (t * 0.31 + seed * 0.17) % 1, lid = act > 0.1 || n === 3 ? 0 : bk < 0.05 ? Math.sin(bk / 0.05 * Math.PI) : 0;
    const stone = n >= 2 ? '#3e3448' : '#4a4452', m = 7 + n;
    const ring = front => { for (let i = 0; i < m; i++) {   // the stones, in front of or behind the eye
      const a = t * 0.8 + seed + i * TAU / m, z = Math.sin(a); if ((z >= 0) !== front) continue;
      const ex = Math.cos(a) * 21, ey = z * 5, x = ex * 0.98 - ey * 0.2, y = cy + 5 + ex * 0.2 + ey, k = 0.74 + z * 0.16, col = n >= 2 && i % 2 ? GOLD : z > 0 ? stone : w2shd(stone, -0.25);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a * 0.5); ctx.scale(k, k); s2poly(col, [-3, -1.6, -1, -3, 2.6, -2.2, 3.2, 1, 0.6, 2.6, -2.6, 1.8], 0.45);
      if (front && !(n >= 2 && i % 2)) { ctx.fillStyle = glow; glowOn(glow, 5); ctx.globalAlpha = ga * (0.5 + 0.4 * Math.sin(t * 3 + i)); ctx.fillRect(-1.4, -0.4, 2.8, 0.9); ctx.fillRect(-0.4, -1.4, 0.9, 2.8); glowOff(); ctx.globalAlpha = ga; }
      ctx.restore(); } };
    const path = (a0, a1) => { ctx.save(); ctx.globalAlpha = ga * (n === 3 ? 0.55 : 0.35); ctx.strokeStyle = n === 3 ? glow : stone; ctx.lineWidth = n === 3 ? 1.1 : 0.9; if (n === 3) glowOn(glow, 5); ctx.beginPath(); ctx.ellipse(0, cy + 5, 21.4, 5.1, 0.2, a0, a1); ctx.stroke(); ctx.restore(); };   // the path the stones keep to
    path(Math.PI, TAU); ring(false);
    for (let j = 0, tn = 3 + (n >= 2 ? 1 : 0) + (n === 3 ? 1 : 0); j < tn; j++) {   // feelers, tapering
      const x0 = (j / (tn - 1) - 0.5) * 14, len = 13 + (j % 2) * 4 + n, L = [], Rr = [];
      for (let i = 0; i <= 7; i++) { const k = i / 7, x = x0 + Math.sin(t * 3 + j * 1.9 + k * 3) * k * 3.4 - act * k * 4, y = cy + R * 0.62 + k * len, wd = (2.3 - Math.abs(x0) * 0.06) * (1 - k * 0.85); L.push(x - wd, y); Rr.unshift(x + wd, y); }
      ctx.beginPath(); s2P(L.concat(Rr)); s2box(dark, x0 - 5, cy + R * 0.6, x0 + 5, cy + R * 0.6 + len, 0.45);
      if (n >= 2) { ctx.fillStyle = glow; glowOn(glow, 6); circle(Rr[0] - 0.4, Rr[1], 0.9); glowOff(); }
    }
    glowOn(glow, 6 + n * 3 + act * 10); s2ball(main, 0, cy, R, 0.32); glowOff();
    ctx.fillStyle = w2rgba(w2shd(main, -0.3), 0.6); for (const [x, y, r] of [[-7, cy - 4, 1.4], [-5, cy + 6, 1.1], [-9, cy + 2, 0.9], [-2, cy - 9, 1]]) circle(x, y, r);   // pocks in its hide
    if (n === 3) { ctx.beginPath(); s2P([-6, cy - 9.6, -8, cy - 17, -3, cy - 11]); s2P([-1.6, cy - 11.4, 0, cy - 20, 2.6, cy - 11.6]); s2P([5, cy - 10.6, 8.6, cy - 16.6, 8, cy - 8.6]); s2box(GOLD, -8, cy - 20, 9, cy - 8, 0.4); }   // a crown of spines
    const ex = 4.4, er = 6.6 + act * 0.6;
    ctx.fillStyle = w2shd(main, -0.45); oval(ex, cy, er + 1.3, er + 0.8);   // the socket
    ctx.save(); ctx.beginPath(); ctx.ellipse(ex, cy, er, er * 0.94, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = s2rad('#f3e4ea', ex, cy, er, 0.4); ctx.fillRect(ex - er, cy - er, er * 2, er * 2);
    ctx.strokeStyle = 'rgba(200,50,90,.55)'; ctx.lineWidth = 0.5; for (const [a, b, c, d] of [[-1.6, -4.6, 0, -2.4], [-2, 3.4, -0.2, 1.8], [-1.2, 0, 0.4, 0.6]]) line([ex + a, cy + b, ex + c, cy + d]);   // veins
    const ix = ex + 1.3, ir = 4.1 + act * 0.5; glowOn(glow, 4 + act * 12); s2ball(alt, ix, cy, ir, 0.55, 0.4); glowOff();
    ctx.fillStyle = w2rgba(w2shd(alt, -0.4), 0.7); ctx.beginPath(); ctx.arc(ix, cy, ir * 0.75, 0, TAU); ctx.arc(ix, cy, ir * 0.55, 0, TAU, true); ctx.fill();
    ctx.fillStyle = '#140a16'; oval(ix + 0.3, cy, 0.9 + act * 1.6, ir * 0.86); ctx.fillStyle = '#ffffff'; circle(ix - 1.6, cy - 1.9, 0.95);   // the slit pupil, wide when it fires
    if (lid > 0) { ctx.fillStyle = s2lin(main, ex, cy - er, ex, cy + er); ctx.fillRect(ex - er, cy - er, er * 2, er * 2 * lid); }
    ctx.restore();
    s2stroke(() => { ctx.beginPath(); ctx.arc(ex, cy + 0.6, er + 0.6, Math.PI * 1.1, Math.PI * 1.92); }, w2shd(main, -0.2), 1.6, 0.25);   // the brow
    path(0, Math.PI); ring(true);
    if (act > 0.15) { ctx.save(); ctx.globalAlpha = ga * act; ctx.globalCompositeOperation = 'lighter'; glowOn(glow, 16); ctx.fillStyle = glow; poly([ex + 6, cy - 2.6 * act, ex + 6 + 34 * act, cy - 1, ex + 6 + 34 * act, cy + 1, ex + 6, cy + 2.6 * act]); circle(ex + 5, cy, 3 + act * 4); ctx.fillStyle = '#fff4ff'; poly([ex + 6, cy - 0.9, ex + 4 + 30 * act, cy, ex + 6, cy + 0.9]); ctx.restore(); }   // the beam
  } else {
    const fl = Math.sin(t * 2.4 + seed) * 3 + act * 8, br = Math.sin(t * 2 + seed);
    for (const s of [-1, 1]) { const wc = s < 0 ? alt : shade(alt, 0.12); ctx.beginPath(); ctx.moveTo(s * 5, -48); ctx.quadraticCurveTo(s * 18, -74 - fl, s * 40, -72 - fl); ctx.quadraticCurveTo(s * 34, -58, s * 36, -42 - fl * 0.5); ctx.quadraticCurveTo(s * 27, -48, s * 24, -32); ctx.quadraticCurveTo(s * 16, -40, s * 8, -28); ctx.closePath(); s2box(wc, Math.min(s * 5, s * 40), -86, Math.max(s * 5, s * 40), -28, 0.5); ctx.strokeStyle = main; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(s * 5, -48); ctx.quadraticCurveTo(s * 18, -74 - fl, s * 40, -72 - fl); ctx.stroke(); ctx.lineWidth = 1.2; line([s * 20, -66 - fl * 0.8, s * 24, -34]); }   // wings
    s2limb(dark, 8, [-6, -24, -9 + step, -12, -6 + step, -2]); s2limb(dark, 8, [7, -24, 11 - step, -12, 8 - step, -2]); ctx.beginPath(); s2P([-12 + step, -4, -2 + step, -4, 0 + step, 0, -12 + step, 0]); s2P([3 - step, -4, 13 - step, -4, 15 - step, 0, 3 - step, 0]); s2flat('#2a1e1a', 0.4);
    s2poly(main, [-14, -52, 14, -52, 9, -24, -9, -24]); ctx.beginPath(); s2P([-9, -48, -1, -48, -2, -39, -8, -40]); s2P([1, -48, 9, -48, 8, -40, 2, -39]); s2box(lite, -9, -48, 9, -39, 0.4);
    const arm = n >= 2 ? GOLD : '#4a4048';
    s2poly(arm, [-11, -28, 11, -28, 9, -20, 0, -14, -9, -20], 0.6); s2ball(glow, 0, -23, 2.6, 0.55, 0.4);
    ctx.beginPath(); s2P([-12, -56, -24, -54, -21, -45, -10, -48]); s2P([12, -56, 24, -54, 21, -45, 10, -48]); s2P([-22, -54, -27, -63, -17, -55]); s2P([22, -54, 27, -63, 17, -55]); s2box(arm, -27, -63, 27, -45, 0.6);
    s2limb(main, 7, [-17, -47, -21, -36, -16, -27]); s2limb(main, 7, [17, -47, 24 + act * 4, -40 - act * 14, 27 + act * 6, -33 - act * 24]);
    const hx = 27 + act * 6, hy = -33 - act * 24; ctx.save(); ctx.translate(hx, hy); ctx.rotate(0.35 + act * 0.6); glowOn(glow, 12); ctx.fillStyle = glow; poly([-4, -4, -5 + Math.sin(t * 9) * 1.5, -30, 0, -44 - n * 3, 5 + Math.sin(t * 11) * 1.5, -28, 4, -4]); ctx.fillStyle = '#ffe9a8'; poly([-1.6, -4, 0, -34, 1.6, -4]); glowOff(); rr(-7, -5, 14, 4, 1.5); s2fill('#3a2a26', s2lin('#3a2a26', 0, -5, 0, -1), 0.4); ctx.beginPath(); ctx.rect(-1.6, -2, 3.2, 10); s2fill('#2a1a18', s2lin('#2a1a18', -1.6, 0, 1.6, 0), 0.4); ctx.restore();   // a sword of fire
    ctx.beginPath(); s2C(0, -60 + br * 0.5, 8.6); s2P([-6, -56, 6, -56, 3, -48, -3, -48]); s2fill(main, s2rad(main, 0, -60, 10, 0.3));
    s2stroke(() => { ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(s * 6, -65); ctx.quadraticCurveTo(s * 18, -68, s * 14, -80 - n * 2); } }, n === 3 ? GOLD : '#d8c9b0', 4, 0.3);
    eyeGlow(glow, [[-2, -61], [5, -61]], 1.9, 0); ctx.fillStyle = '#fff'; poly([-1, -54.6, 1, -54.6, 0, -51.4]); poly([4, -55, 6, -55, 5, -52]);
    if (act > 0.2) { ctx.save(); ctx.globalAlpha = ga * act; glowOn(glow, 16); ctx.fillStyle = glow; circle(30, -70, 8 * act); ctx.fillStyle = '#fff2b0'; circle(30, -70, 4 * act); ctx.restore(); }
  }
  ctx.restore();
}

// ── the shaman's totems ──
function drawTotem(kind, C, n, p, t, seed) {
  const [main, alt, glow] = C, dark = shade(main, -0.35), lite = shade(main, 0.25), act = p.specAct || 0, ga = ctx.globalAlpha, trim = n >= 2 ? GOLD : shade(alt, -0.1);
  const hop = p.moving ? Math.abs(Math.sin(t * 9 + seed + 2)) * 4 : 0;
  ctx.save(); ctx.translate(0, -hop); if (p.moving) ctx.rotate(Math.sin(t * 9 + seed) * 0.06); ctx.lineCap = 'round';
  s2poly(dark, [-10, 0, -8, -5, 8, -5, 10, 0], 0.5);
  const face = (y, h, w, mood) => {   // one carved block
    rr(-w, y - h, w * 2, h, 2.4); s2fill(main, s2lin(main, -w, y - h, w, y - h * 0.6)); ctx.fillStyle = 'rgba(20,12,8,.22)'; ctx.fillRect(w * 0.45, y - h + 1, w * 0.55 - 1, h - 2);
    ctx.strokeStyle = 'rgba(20,12,8,.25)'; ctx.lineWidth = 0.5; line([-w * 0.75, y - h + 2.5, -w * 0.7, y - 3.5]);   // grain
    ctx.beginPath(); ctx.rect(-w, y - 2.2, w * 2, 2.2); s2fill(trim, s2lin(trim, 0, y - 2.2, 0, y), 0.4);
    ctx.fillStyle = '#1a1210'; oval(-w * 0.42, y - h * 0.62, 2.6, 2.1); oval(w * 0.42, y - h * 0.62, 2.6, 2.1); ctx.fillStyle = glow; glowOn(glow, 6 + act * 10); circle(-w * 0.36, y - h * 0.62, 1.4 + act * 0.6); circle(w * 0.48, y - h * 0.62, 1.4 + act * 0.6); glowOff();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; circle(-w * 0.36 - 0.4, y - h * 0.62 - 0.5, 0.5); circle(w * 0.48 - 0.4, y - h * 0.62 - 0.5, 0.5);
    s2poly(lite, [-1.6, y - h * 0.62, 1.6, y - h * 0.62, 2.6, y - h * 0.36, -2.6, y - h * 0.36], 0.35);
    ctx.fillStyle = '#1a1210'; rr(-w * 0.6, y - h * 0.32, w * 1.2, 3.4, 1.4); ctx.fill(); ctx.fillStyle = '#f3e9d0'; for (let i = 0; i < 4; i++) ctx.fillRect(-w * 0.5 + i * w * 0.28, y - h * 0.32, w * 0.16, mood ? 2.6 : 1.6);
  };
  face(-5, 17, 8.4, true); face(-22, 15, 7.4, false); if (n === 3) face(-37, 13, 6.6, true);
  const top = n === 3 ? -50 : -37;
  if (kind === 'windfury') {   // feathers that turn in the wind
    ctx.beginPath(); ctx.rect(-1.4, top - 9, 2.8, 9); s2fill(trim, s2lin(trim, -1.4, 0, 1.4, 0), 0.4);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(s * 6, top + 4 + i * 2); ctx.rotate(s * (0.9 + i * 0.35 + Math.sin(t * 6 + i + seed) * 0.12)); s2oval(i % 2 ? alt : shade(glow, -0.15), 0, -11, 2.8, 11, 0, 0.4); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 0.5; line([0, -1, 0, -20]); ctx.restore(); }
    ctx.save(); ctx.translate(0, top - 11); ctx.strokeStyle = glow; ctx.lineWidth = 2.2; glowOn(glow, 8); for (let i = 0; i < 3; i++) { ctx.rotate(TAU / 3); ctx.save(); ctx.rotate(t * (3 + act * 4)); ctx.beginPath(); ctx.arc(4, 0, 5.4, Math.PI, 0.6); ctx.stroke(); ctx.restore(); } ctx.restore();
  } else if (kind === 'magma') {
    s2poly(dark, [-9, top, -6.6, top - 8, 6.6, top - 8, 9, top], 0.5); glowOn(glow, 12); ctx.fillStyle = glow; oval(0, top - 8, 6.6, 2.4);
    for (let i = -1; i <= 1; i++) poly([i * 3.6 - 3, top - 8, i * 4 + Math.sin(t * 9 + i) * 2, top - 19 - (1 - Math.abs(i)) * 6 - act * 9 - Math.sin(t * 12 + i) * 2, i * 3.6 + 3, top - 8]); ctx.fillStyle = '#ffe98a'; poly([-2.4, top - 8, Math.sin(t * 10), top - 17 - act * 6, 2.4, top - 8]); glowOff();
    ctx.strokeStyle = alt; ctx.lineWidth = 1.6; glowOn(glow, 5); line([-5, top + 2, -3, top + 8, -6, top + 13, -4, top + 22]); line([5, top + 12, 3, top + 19, 5, top + 27]); glowOff();
  } else if (kind === 'stream') {
    s2poly(trim, [-10, top - 8, 10, top - 8, 6, top, -6, top], 0.5); glowOn(glow, 9); ctx.fillStyle = alt; oval(0, top - 8, 9, 3 + Math.sin(t * 3) * 0.4); ctx.beginPath(); s2P([-4.4, top - 13, 0, top - 25 - act * 5, 4.4, top - 13]); s2C(0, top - 13, 4.6); s2fill(glow, s2rad(glow, 0, top - 15, 7, 0.55), 0); glowOff(); ctx.fillStyle = '#fff'; circle(-1.5, top - 14, 1.2);
    ctx.fillStyle = alt; for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i / 4) % 1; ctx.globalAlpha = ga * (1 - k); oval((i % 2 ? 1 : -1) * (9 + k * 3), top - 6 + k * k * 40, 1.4, 2.4); } ctx.globalAlpha = ga;
  } else if (kind === 'tide') {   // a scallop shell, and a wave that rises out of it and curls over
    const shell = n >= 2 ? '#eef4f2' : '#e2d6c4', R = 12, sw = Math.sin(t * 2.6 + seed) * 1.4, h = 1 + act * 0.4, wy = top - 3;
    if (n === 3) { ctx.save(); glowOn(glow, 10); ctx.fillStyle = '#eef8ff'; ctx.beginPath(); ctx.arc(-9, top - 31, 5, -1.9, 1.9, true); ctx.arc(-6.8, top - 31, 4.3, 1.95, -1.95, false); ctx.closePath(); ctx.fill(); ctx.restore(); }   // the moon that pulls the tide
    ctx.beginPath(); ctx.moveTo(0, top); for (let j = 0; j < 6; j++) { const a0 = Math.PI * (1.04 + j * 0.92 / 6), a1 = a0 + Math.PI * 0.92 / 6, am = (a0 + a1) / 2; if (!j) ctx.lineTo(Math.cos(a0) * R, top + Math.sin(a0) * R); ctx.quadraticCurveTo(Math.cos(am) * R * 1.16, top + Math.sin(am) * R * 1.16, Math.cos(a1) * R, top + Math.sin(a1) * R); } ctx.closePath(); s2box(shell, -R, top - R, R, top, 0.5);
    ctx.strokeStyle = w2shd(shell, -0.28); ctx.lineWidth = 0.6; for (let j = 1; j < 6; j++) { const a = Math.PI * (1.04 + j * 0.92 / 6); line([0, top, Math.cos(a) * R * 0.96, top + Math.sin(a) * R * 0.96]); }   // its ribs
    ctx.save(); ctx.translate(0, wy); glowOn(glow, 7 + n * 2 + act * 8);
    const wave = () => { ctx.beginPath(); ctx.moveTo(-6, 0); ctx.bezierCurveTo(-8, -10 * h, -4, -20 * h, 3 + sw, -22 * h); ctx.quadraticCurveTo(12 + sw, -23 * h, 12.5 + sw, -14.5 * h); ctx.quadraticCurveTo(12 + sw, -9.5 * h, 7.4 + sw, -10.6 * h); ctx.quadraticCurveTo(9.6 + sw, -15 * h, 4.6 + sw, -15.4 * h); ctx.quadraticCurveTo(-0.6, -14.6 * h, 0.6, -6 * h); ctx.quadraticCurveTo(1.6, -1.6, 6, 0); ctx.closePath(); };
    wave(); s2fill(alt, s2lin(alt, -7, -22 * h, 10, 0), 0.5); glowOff();
    ctx.fillStyle = w2rgba(w2shd(main, 0.1), 0.45); ctx.beginPath(); ctx.moveTo(4.6 + sw, -15.4 * h); ctx.quadraticCurveTo(-0.6, -14.6 * h, 0.6, -6 * h); ctx.quadraticCurveTo(1.6, -1.6, 6, 0); ctx.quadraticCurveTo(3.4, -8, 4.6 + sw, -15.4 * h); ctx.fill();   // the hollow under the curl
    ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-5.4, -11 * h); ctx.bezierCurveTo(-5, -18 * h, -1, -21 * h, 3 + sw, -21.4 * h); ctx.quadraticCurveTo(11 + sw, -22 * h, 11.6 + sw, -14.6 * h); ctx.stroke();   // foam on the crest
    ctx.fillStyle = '#ffffff'; circle(8 + sw, -11.2 * h, 1.3); circle(10.4 + sw, -10.4 * h, 0.9); circle(12.6 + sw, -12 * h, 0.8);
    ctx.fillStyle = alt; glowOn(glow, 5); for (let i = 0, m = 2 + n + (act > 0.1 ? 3 : 0); i < m; i++) { const k = (t * 0.9 + i / m + hash(i)) % 1; ctx.globalAlpha = ga * Math.sin(k * Math.PI); circle(12 + sw + k * (6 + hash(i + 4) * 6), -16 * h - Math.sin(k * Math.PI) * 6 + k * 10, 1.1 - k * 0.4); } ctx.globalAlpha = ga; glowOff();   // spray
    ctx.restore();
    ctx.beginPath(); ctx.rect(-4.4, top - 2.6, 8.8, 2.6); s2fill(trim, s2lin(trim, 0, top - 2.6, 0, top), 0.4);   // the hinge
    if (n >= 2) { glowOn(glow, 8); s2ball('#fff4fa', 0, top - 4.2, 2.3, 0.6, 0.3); glowOff(); }   // a pearl
  } else if (kind === 'ancestral') {   // a carved elder with a long pale beard, and the spirits of the ancestors drifting up around it
    const head = lite, eyesOpen = act > 0.15;
    for (let i = 0, m = 5; i < m; i++) { const a = (i / (m - 1) - 0.5) * 1.5 + Math.sin(t * 2 + i) * 0.03; ctx.save(); ctx.translate(Math.sin(a) * 4, top - 12); ctx.rotate(a); const fc = i % 2 ? w2shd(alt, -0.08) : alt; s2oval(fc, 0, -5.6, 1.9, 6, 0, 0.35); ctx.fillStyle = n >= 2 ? glow : w2shd(main, -0.2); if (n >= 2) glowOn(glow, 6); oval(0, -10, 1.3, 1.8); glowOff(); ctx.strokeStyle = w2rgba(w2shd(alt, -0.35), 0.8); ctx.lineWidth = 0.4; line([0, 0, 0, -11]); ctx.restore(); }   // a fan of feathers
    ctx.beginPath(); ctx.moveTo(-7.4, top); ctx.lineTo(-7.4, top - 9); ctx.quadraticCurveTo(-7.4, top - 17.4, 0, top - 17.4); ctx.quadraticCurveTo(7.4, top - 17.4, 7.4, top - 9); ctx.lineTo(7.4, top); ctx.closePath(); s2box(head, -7.4, top - 17.4, 7.4, top, 0.6);
    ctx.fillStyle = 'rgba(20,12,8,.2)'; ctx.fillRect(3.4, top - 14, 3.4, 13);
    rr(-7.8, top - 13.4, 15.6, 3, 1.2); s2fill(trim, s2lin(trim, 0, top - 13.4, 0, top - 10.4), 0.4); if (n >= 2) { glowOn(glow, 6); s2ball(glow, 0, top - 11.9, 1.6, 0.55, 0.3); glowOff(); }   // the headband
    if (eyesOpen) { ctx.fillStyle = '#ffffff'; glowOn(glow, 6 + act * 12); oval(-3, top - 7.4, 1.8, 0.9 + act * 0.6); oval(3.4, top - 7.4, 1.8, 0.9 + act * 0.6); glowOff(); }
    else { ctx.strokeStyle = '#2a1c18'; ctx.lineWidth = 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-3, top - 8.4, 1.9, 0.25, Math.PI - 0.25); ctx.moveTo(5.2, top - 7.8); ctx.arc(3.4, top - 8.4, 1.9, 0.25, Math.PI - 0.25); ctx.stroke(); }   // eyes closed in their long sleep
    ctx.strokeStyle = 'rgba(20,12,8,.4)'; ctx.lineWidth = 0.7; line([-5.4, top - 10, -1.4, top - 9.4]); line([1.8, top - 9.4, 5.8, top - 10]);
    s2poly(w2shd(head, 0.12), [-1.2, top - 8, 1.4, top - 8, 2.2, top - 4.6, -1.6, top - 4.6], 0.35);
    const bw = Math.sin(t * 1.8 + seed) * 0.8; ctx.beginPath(); ctx.moveTo(-6.4, top - 4.4); ctx.quadraticCurveTo(-5, top - 2.6, 0, top - 3.2); ctx.quadraticCurveTo(5, top - 2.6, 6.8, top - 4.4); ctx.quadraticCurveTo(6.4, top + 2, 2 + bw, top + 6.4); ctx.lineTo(0.4 + bw, top + 4.4); ctx.lineTo(-1.4 + bw, top + 6.8); ctx.quadraticCurveTo(-6.6, top + 2, -6.4, top - 4.4); ctx.closePath(); s2box(alt, -6.6, top - 4.4, 6.8, top + 6.8, 0.45);   // the beard
    ctx.strokeStyle = w2rgba(w2shd(alt, -0.3), 0.7); ctx.lineWidth = 0.5; line([-3, top - 2.6, -2.4 + bw, top + 3]); line([2.6, top - 2.6, 2.4 + bw, top + 3]);
    if (n === 3) { ctx.save(); ctx.globalAlpha = ga * (0.32 + act * 0.5 + 0.08 * Math.sin(t * 2)); glowOn(glow, 12); ctx.fillStyle = alt; ctx.beginPath(); ctx.arc(0, top - 27, 6.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-11, top - 18); ctx.quadraticCurveTo(0, top - 25, 11, top - 18); ctx.quadraticCurveTo(4, top - 16, 0, top - 13); ctx.quadraticCurveTo(-4, top - 16, -11, top - 18); ctx.fill(); ctx.fillStyle = '#ffffff'; oval(-2.2, top - 27.4, 1.1, 0.7); oval(2.4, top - 27.4, 1.1, 0.7); glowOff(); ctx.strokeStyle = w2rgba(w2shd(main, -0.1), 0.6); ctx.lineWidth = 0.6; line([-1.4, top - 23.6, 0, top - 23, 1.4, top - 23.6]); ctx.restore(); }   // the first ancestor, watching over it
    for (let i = 0, m = 2 + n; i < m; i++) {   // spirits rising and fading
      const k = (t * 0.28 + i / m + hash(i + 9) * 0.2) % 1, x = Math.sin(k * TAU * 0.9 + i * 2.2) * (13 + hash(i) * 4), y = -4 - k * (top < -40 ? 62 : 52), z = Math.cos(k * TAU * 0.9 + i * 2.2);
      ctx.save(); ctx.translate(x, y); ctx.globalAlpha = ga * Math.sin(k * Math.PI) * (z > 0 ? 0.75 : 0.4) * (1 + act * 0.5); glowOn(glow, 8 + act * 8); ctx.fillStyle = alt;
      ctx.beginPath(); ctx.arc(0, 0, 2.8, Math.PI, 0); ctx.quadraticCurveTo(3, 4, Math.sin(t * 4 + i) * 2.4, 9); ctx.quadraticCurveTo(-3, 4, -2.8, 0); ctx.fill(); glowOff();
      ctx.fillStyle = w2shd(main, -0.35); circle(-1, -0.4, 0.55); circle(1.1, -0.4, 0.55); ctx.restore();
    }
    if (act > 0.1) { ctx.save(); ctx.globalAlpha = ga * act * 0.7; glowOn(glow, 18); ctx.fillStyle = alt; ctx.beginPath(); ctx.arc(0, top - 30 - act * 8, 5 + act * 2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-15, top - 34 - act * 10); ctx.quadraticCurveTo(-8, top - 22, -5, top - 24 - act * 6); ctx.quadraticCurveTo(0, top - 16, 5, top - 24 - act * 6); ctx.quadraticCurveTo(8, top - 22, 15, top - 34 - act * 10); ctx.quadraticCurveTo(9, top - 14, 0, top - 4); ctx.quadraticCurveTo(-9, top - 14, -15, top - 34 - act * 10); ctx.fill(); ctx.restore(); }   // an ancestor rises, arms raised
  } else {
    s2poly(alt, [-11, top, -13, top - 6, -5, top - 12, 4, top - 14, 12, top - 7, 11, top]); ctx.fillStyle = w2rgba(shade(alt, 0.25), 0.8); poly([-11, top - 6, -5, top - 12, 4, top - 14, 1, top - 7]); glowOn(glow, 8); ctx.fillStyle = glow; poly([-3, top - 12, 0, top - 24 - act * 2, 4, top - 13]); poly([3, top - 12, 9, top - 19, 9, top - 8]); glowOff(); ctx.fillStyle = 'rgba(255,255,255,.55)'; poly([-1.6, top - 13, 0, top - 22 - act * 2, 0.4, top - 13]);
    for (let i = 0, m = 2 + n; i < m; i++) { const a = t * 0.9 + i * TAU / m, z = Math.sin(a); ctx.save(); ctx.translate(Math.cos(a) * 17, -26 + z * 4); ctx.rotate(a); s2poly(z > 0 ? shade(main, 0.15) : dark, [-4, -2, 0, -4, 4, -1, 2, 4, -3, 3], 0.45); ctx.restore(); }   // stones that circle it
  }
  if (act > 0.1) { ctx.globalAlpha = ga * act * 0.8; ctx.strokeStyle = glow; ctx.lineWidth = 2; glowOn(glow, 8); ctx.beginPath(); ctx.ellipse(0, hop, 14 + (1 - act) * 30, 4 + (1 - act) * 6, 0, 0, TAU); ctx.stroke(); glowOff(); ctx.globalAlpha = ga; }
  ctx.restore();
}

// ── the priest's angels: see-through, floating ──
function drawAngel(kind, C, n, p, t, seed) {
  const [main, alt, glow] = C, act = p.specAct || 0, ga = ctx.globalAlpha, fallen = kind === 'fallen', fl = Math.sin(t * 2 + seed) * 4 + act * 10, wc = fallen ? '#2a2238' : '#ffffff', skin = fallen ? '#b8a8c8' : '#ffe6cc';
  const grace = kind === 'grace', ww = grace ? 1.24 : 1;   // Grace swoops in, leaning forward on wider wings
  ctx.save(); ctx.translate(0, -12 + Math.sin(t * 1.7 + seed) * 2.4); if (grace) ctx.rotate(0.1 + act * 0.16); ctx.globalAlpha = ga * (0.78 + act * 0.2); ctx.lineCap = 'round';
  glowOn(glow, 8 + n * 4 + act * 8);
  for (let pair = 0; pair < (n === 3 ? 2 : 1); pair++) for (const s of [-1, 1]) {   // wings: an archangel has four
    ctx.save(); ctx.translate(s * 4, -46 + pair * 9); ctx.rotate(s * (pair ? 0.55 : 0) + s * fl * 0.012 - (grace ? s * 0.12 : 0)); ctx.scale(s * (pair ? 0.8 : 1 + n * 0.06) * ww, pair ? 0.8 : 1 + n * 0.06);
    const col = pair ? shade(wc, fallen ? 0.12 : -0.08) : s < 0 ? shade(wc, fallen ? -0.1 : -0.06) : wc;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -24 - fl * 0.5, 32, -26 - fl); ctx.quadraticCurveTo(38, -16, 32, -8 - fl * 0.5); ctx.lineTo(35, 2 - fl * 0.4); ctx.lineTo(27, 3); ctx.lineTo(28, 12); ctx.lineTo(19, 10); ctx.lineTo(17, 19); ctx.lineTo(9, 14); ctx.quadraticCurveTo(3, 14, 0, 8); ctx.closePath(); s2fill(col, s2lin(col, 4, -30, 30, 18, 1), 0.5);
    glowOff(); ctx.strokeStyle = fallen ? '#7a5aa8' : mix(alt, '#ffffff', 0.4); ctx.lineWidth = 1.1; for (const [x, y, u, v] of [[8, -8, 31, -7], [8, -2, 26, 4], [7, 3, 18, 11]]) line([x, y, u, v - fl * 0.3]);
    ctx.restore();
  }
  ctx.beginPath(); ctx.moveTo(-9, -46); ctx.quadraticCurveTo(-8, -26, -15, 0 + Math.sin(t * 3) * 2); ctx.quadraticCurveTo(-6, -5, 0, 3 + Math.sin(t * 3 + 1) * 2); ctx.quadraticCurveTo(7, -5, 14, -1 + Math.sin(t * 3 + 2) * 2); ctx.quadraticCurveTo(8, -26, 9, -46); ctx.closePath(); s2fill(main, s2lin(main, -15, -40, 14, -20, 1), 0.5); glowOff();   // the robe
  ctx.fillStyle = shade(main, fallen ? 0.18 : -0.12); poly([1, -42, 6, -42, 9, -8, 3, -5]); const band = n >= 2 ? GOLD : alt; rr(-7.4, -33, 14.8, 3.4, 1.4); s2fill(band, s2lin(band, 0, -33, 0, -29.6), 0.4); s2poly(band, [-2.4, -30, 2.4, -30, 3.4, -10, -3.4, -10], 0.4);
  s2poly(n >= 2 ? GOLD : mix(main, alt, 0.6), [-9, -48, 9, -48, 6, -38, 0, -35, -6, -38], 0.45);
  const hand = (x, y) => { s2limb(main, 5, [x > 0 ? 8 : -8, -44, x * 0.72, (y - 44) / 2 + 2, x, y]); s2ball(skin, x, y, 2.8, 0.3, 0.4); };
  ctx.beginPath(); ctx.arc(0, -56, 7.4, 0, TAU); s2fill(skin, s2lin(skin, -6, -63, 5, -49, 1), 0.45); const hair = fallen ? '#1c1628' : kind === 'vengeance' ? '#b8541e' : kind === 'guardian' ? '#e8e2d0' : kind === 'hope' ? '#f0a86a' : grace ? '#d4e2f2' : '#e8b84a'; ctx.beginPath(); ctx.arc(-0.6, -57, 8, Math.PI * 0.82, Math.PI * 1.92); ctx.quadraticCurveTo(0, -59, -6, -50); ctx.closePath(); s2P([-8, -58, -10.6, -42, -4.4, -50]); s2fill(hair, s2lin(hair, -9, -65, 3, -45), 0.45);
  if (fallen) { ctx.fillStyle = glow; circle(1.2, -55.6, 1.1); circle(5, -55.6, 1.1); } else { ctx.fillStyle = '#3a4a6a'; circle(1.2, -55.6, 1.25); circle(5, -55.6, 1.25); } ctx.fillStyle = '#ffffff'; circle(1, -56.1, 0.45); circle(4.8, -56.1, 0.45);
  if (kind === 'vengeance') { hand(-13, -34); hand(16 + act * 6, -44 - act * 10); ctx.save(); ctx.translate(16 + act * 6, -44 - act * 10); ctx.rotate(0.4 + act * 0.8); glowOn(glow, 12); ctx.fillStyle = glow; poly([-2.6, -4, -2.2, -30, 0, -36 - n * 2, 2.2, -30, 2.6, -4]); ctx.fillStyle = '#fff'; poly([-0.9, -4, 0, -31, 0.9, -4]); glowOff(); rr(-6, -5, 12, 3, 1.2); s2fill(GOLD, s2lin(GOLD, 0, -5, 0, -2), 0.4); ctx.beginPath(); ctx.rect(-1.2, -2, 2.4, 7); s2fill(GOLD, s2lin(GOLD, -1.2, 0, 1.2, 0), 0.35); ctx.restore(); }
  else if (kind === 'guardian') { hand(-13, -34); hand(13 + act * 5, -38); ctx.save(); ctx.translate(16 + act * 6, -36); const k = 1 + act * 0.25; ctx.scale(k, k); glowOn(glow, 10); const sh = n >= 2 ? GOLD : '#c9d4e8'; ctx.beginPath(); ctx.moveTo(-10, -13); ctx.quadraticCurveTo(0, -17, 10, -13); ctx.quadraticCurveTo(11, 5, 0, 15); ctx.quadraticCurveTo(-11, 5, -10, -13); s2fill(sh, s2lin(sh, -10, -15, 8, 12), 0.5); glowOff(); ctx.beginPath(); ctx.moveTo(-7.4, -10.6); ctx.quadraticCurveTo(0, -13.6, 7.4, -10.6); ctx.quadraticCurveTo(8, 3.4, 0, 11); ctx.quadraticCurveTo(-8, 3.4, -7.4, -10.6); s2fill(alt, s2lin(alt, -7, -12, 6, 9), 0.4); ctx.fillStyle = '#fff'; ctx.fillRect(-1.3, -9, 2.6, 15); ctx.fillRect(-5, -4.6, 10, 2.6); w2hi([-8.6, -11.4, -8.4, 1], 0.5, 0.7); ctx.restore(); }
  else if (kind === 'hope') {   // it sings, a lantern swinging from its hand
    hand(-12, -36); const lx = 15, ly = -42 - act * 6, trim = n >= 2 ? GOLD : '#d8c8b0', sway = Math.sin(t * 2.2 + seed) * 0.12;
    ctx.save(); ctx.translate(lx, ly + 1); ctx.rotate(sway);
    ctx.save(); ctx.globalAlpha = ga * (0.3 + 0.12 * Math.sin(t * 3 + seed) + act * 0.45); glowOn(glow, 14 + act * 16); ctx.fillStyle = glow; circle(0, 12.5, 6 + n + act * 5); ctx.restore();   // its warm light
    ctx.strokeStyle = trim; ctx.lineWidth = 0.8; line([0, -1, 0, 6.4]); ctx.beginPath(); ctx.arc(0, 4.6, 1.5, 0, TAU); ctx.stroke();
    s2poly(trim, [-2.6, 6.2, 2.6, 6.2, 4.2, 8.6, -4.2, 8.6], 0.35);
    rr(-3.4, 8.6, 6.8, 8, 1.6); glowOn('#ffe9a0', 10 + act * 12); ctx.fillStyle = s2rad('#fff2c0', 0, 12.6, 4.6, 0.6); ctx.fill(); glowOff();
    ctx.fillStyle = '#ffffff'; poly([-1.1, 14.6, Math.sin(t * 9) * 0.5, 10.4 - act * 1.5, 1.1, 14.6]); circle(0, 14.4, 1.15);   // the flame
    ctx.strokeStyle = trim; ctx.lineWidth = 0.7; line([-3.4, 8.6, -3.4, 16.6]); line([3.4, 8.6, 3.4, 16.6]); if (n >= 2) { line([-1.5, 8.6, -1.2, 16.6]); line([1.5, 8.6, 1.2, 16.6]); }
    s2poly(trim, [-4.2, 16.6, 4.2, 16.6, 2.8, 18.8, -2.8, 18.8], 0.35); if (n === 3) s2ball(glow, 0, 19.8, 1.2, 0.55, 0.3);
    ctx.restore(); hand(lx, ly);
    ctx.fillStyle = '#a2505e'; oval(4.4, -51.6, 0.95, 0.75 + act * 0.5);   // singing
    ctx.save(); glowOn(glow, 8); ctx.fillStyle = mix(glow, '#ffffff', 0.35); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.6;
    for (let i = 0, m = 1 + n + (act > 0.1 ? 2 : 0); i < m; i++) {   // notes drifting up from the song
      const k = (t * 0.42 + i / m + hash(i + 3) * 0.3) % 1, x = 9 + k * 12 + Math.sin(k * 6 + i * 2) * 2.6, y = -55 - k * 22, s = 0.9 + act * 0.4 + (i % 2) * 0.15;
      ctx.globalAlpha = ga * Math.sin(k * Math.PI) * 0.95; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.ellipse(0, 0, 1.6, 1.15, -0.4, 0, TAU); ctx.fill(); ctx.fillRect(1.05, -6.4, 0.6, 6.4); ctx.beginPath(); ctx.moveTo(1.6, -6.4); ctx.quadraticCurveTo(3.6, -5, 3.2, -2.8); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
  else if (grace) {   // diving in on wide wings, a feather of light held out to the one it saves
    const fx = 16 + act * 6, fy = -43 - act * 4; hand(-11, -38);
    ctx.save(); ctx.globalAlpha = ga * (0.3 + act * 0.45); ctx.strokeStyle = glow; ctx.lineWidth = 1.2; glowOn(glow, 6); for (const [y, l] of [[-22, 18], [-13, 14], [-5, 10]]) { ctx.beginPath(); ctx.moveTo(-11, y); ctx.quadraticCurveTo(-11 - l * 0.6, y - 3, -11 - l, y - 9); ctx.stroke(); } ctx.restore();   // the rush of the dive
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(0.3 + act * 0.7 + Math.sin(t * 2 + seed) * 0.05); glowOn(glow, 10 + act * 12);
    const fc = n >= 2 ? '#fffdf2' : '#f4f8ff', ft = n >= 2 ? GOLD : alt;   // a long curved feather, notched like a real one
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.bezierCurveTo(-8, -6, -9, -16, -4, -24); ctx.lineTo(-5.4, -15.6); ctx.lineTo(-2.4, -22); ctx.bezierCurveTo(-1, -26, 2, -28, 4.6, -29); ctx.bezierCurveTo(6.4, -20, 6.4, -12, 4.4, -8.6); ctx.lineTo(2.4, -11.4); ctx.lineTo(3, -6); ctx.quadraticCurveTo(2.2, -3, 0.8, -2); ctx.closePath(); s2fill(fc, s2lin(fc, -7, -24, 5, -4, 1), 0.45); glowOff();
    ctx.fillStyle = w2rgba(ft, 0.55); ctx.beginPath(); ctx.moveTo(-4, -24); ctx.bezierCurveTo(-1, -26.6, 2, -28, 4.6, -29); ctx.bezierCurveTo(5.4, -25, 5.6, -22, 5.6, -19); ctx.quadraticCurveTo(1, -24, -4, -24); ctx.fill();   // its bright tip
    ctx.strokeStyle = w2rgba(w2shd(alt, -0.2), 0.8); ctx.lineWidth = 0.45; for (let i = 1; i < 6; i++) { const y = -4 - i * 3.9, x = i * 0.55; line([x, y, x - 4.6 + i * 0.3, y - 2.4]); line([x + 0.1, y, x + 3.6 - i * 0.15, y - 3]); }
    ctx.lineCap = 'round'; ctx.strokeStyle = n >= 2 ? GOLD : '#a8b8cc'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-0.4, 5); ctx.quadraticCurveTo(0.6, -14, 4.2, -28); ctx.stroke(); ctx.restore();   // the quill
    hand(fx, fy);
    if (act > 0.1) { ctx.save(); ctx.globalAlpha = ga * act * 0.85; ctx.strokeStyle = glow; ctx.lineWidth = 1.8; glowOn(glow, 12); ctx.beginPath(); ctx.arc(fx + 12, fy - 4, 5 + (1 - act) * 14, 0, TAU); ctx.stroke(); ctx.restore(); }   // its shield
  }
  else if (fallen) { hand(-13, -34); hand(15 + act * 5, -38 - act * 6); ctx.save(); ctx.translate(15 + act * 5, -38 - act * 6); ctx.rotate(0.15 + act * 0.7); s2limb('#4a3a30', 2.6, [0, 26, 0, -28]); glowOn(glow, 10); const bl = n >= 2 ? glow : '#c9c4d8'; ctx.beginPath(); ctx.moveTo(-1, -28); ctx.quadraticCurveTo(18, -34, 25, -14); ctx.quadraticCurveTo(14, -25, -1, -21); ctx.closePath(); s2fill(bl, s2lin(bl, 0, -32, 12, -14), 0.4); glowOff(); w2hi([0, -28.6, 10, -30.6, 18, -26], 0.55, 0.6); ctx.restore(); }
  else { const y = -40 - act * 14; hand(-14, y); hand(14, y); ctx.save(); glowOn(glow, 12); ctx.fillStyle = glow; for (const x of [-14, 14]) { ctx.globalAlpha = ga * (0.55 + 0.35 * Math.sin(t * 3 + x)); circle(x, y - 5, 4 + act * 4); } ctx.globalAlpha = ga; ctx.fillStyle = '#fff'; for (const x of [-14, 14]) { ctx.fillRect(x - 0.9, y - 8.4, 1.8, 6.8); ctx.fillRect(x - 3.4, y - 5.9, 6.8, 1.8); } ctx.restore(); }
  ctx.strokeStyle = fallen ? glow : '#ffe58a'; ctx.lineWidth = 2.2; glowOn(fallen ? glow : '#ffd95a', 10); ctx.beginPath(); if (fallen) { ctx.ellipse(0, -68, 8, 2.6, -0.2, 0.5, 2.6); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -68, 8, 2.6, -0.2, 3.2, 5.6); } else ctx.ellipse(0, -68, 8, 2.6, 0, 0, TAU); ctx.stroke();   // the halo; a fallen angel's is broken
  if (n === 3 && !fallen) { ctx.fillStyle = '#ffe58a'; for (let i = -2; i <= 2; i++) poly([i * 4 - 1.3, -70, i * 5, -78 + Math.abs(i) * 2, i * 4 + 1.3, -70]); }
  glowOff(); ctx.restore();
}

// ── a war horn, a bottle of poison and an orb ──
function drawHorn(C, n, t, seed) {   // the mouth of the horn at the right, the mouthpiece at (-13, 6)
  const [main, alt, glow] = C, trim = n >= 2 ? GOLD : '#a8acb4';
  ctx.save(); ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(-14, 5); ctx.quadraticCurveTo(2, 12, 11, -10); ctx.lineTo(1, -13); ctx.quadraticCurveTo(-3, 4, -14, 3); ctx.closePath(); s2fill(main, s2lin(main, -6, -10, 4, 8), 0.6);
  ctx.fillStyle = w2rgba(shade(main, 0.3), 0.85); ctx.beginPath(); ctx.moveTo(-12, 3.6); ctx.quadraticCurveTo(-1, 5, 3, -12.4); ctx.lineTo(1, -13); ctx.quadraticCurveTo(-3, 4, -14, 3); ctx.fill();
  ctx.lineCap = 'round'; w2hi([-11, 3.4, -4, 2.2, 1, -5, 2.2, -11.6], 0.45, 0.5); ctx.lineCap = 'butt';
  if (n >= 2) glowOn(glow, 6); ctx.save(); ctx.translate(6.4, -12.4); ctx.rotate(0.25); s2oval(trim, 0, 0, 6.8, 2.9, 0, 0.5); ctx.fillStyle = '#1a1210'; oval(0, -0.3, 4.9, 1.8); ctx.fillStyle = glow; ctx.globalAlpha *= 0.55 + 0.3 * Math.sin(t * 3 + seed); oval(0, -0.3, 3.6, 1.1); ctx.restore(); glowOff();
  s2limb(trim, 2, [0.4, -6, 9.6, -3]); s2limb(trim, 2, [-7, 3.2, -5, 7.6]); s2ball(alt, 5, -4.6, 1.5, 0.55, 0.3); s2ball(trim, -14, 4, 1.9, 0.45, 0.4);
  if (n === 3) { ctx.fillStyle = glow; for (const [x, y] of [[-2, 6], [3, 1.4], [8, -7]]) poly([x - 1.5, y, x + 2.6, y + 5, x + 1.8, y - 1]); }
  ctx.restore();
}
function drawBottle(C, n, t, seed) {
  const [main, alt, glow] = C, trim = n >= 2 ? GOLD : '#b0a58a', ga = ctx.globalAlpha;
  ctx.save(); if (n >= 2) glowOn(glow, 7 + Math.sin(t * 3) * 2);
  ctx.globalAlpha = ga * 0.35; ctx.fillStyle = '#dfeaf2'; circle(0, -7, 8.4); ctx.fillRect(-3, -20, 6, 8); ctx.globalAlpha = ga;
  ctx.beginPath(); ctx.arc(0, -7, 7, 0.02 - 0.15, Math.PI + 0.15); ctx.quadraticCurveTo(-3, -10 + Math.sin(t * 3) * 1, 0, -8); ctx.quadraticCurveTo(3, -6.6 - Math.sin(t * 3), 7, -8); s2fill(main, s2rad(main, 0, -6, 7.5, 0.35), 0); glowOff();
  ctx.fillStyle = alt; for (let i = 0; i < 4; i++) { const k = (t * 0.7 + i / 4) % 1; ctx.globalAlpha = ga * (1 - k); circle((hash(i) - 0.5) * 8, -2 - k * 6, 1 + hash(i + 2) * 0.7); } ctx.globalAlpha = ga;
  ctx.strokeStyle = 'rgba(40,60,80,.45)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(0, -7, 8.4, -1.2, Math.PI + 1.2); ctx.moveTo(-3, -13.6); ctx.lineTo(-3, -20); ctx.moveTo(3, -13.6); ctx.lineTo(3, -20); ctx.stroke();   // the glass's edge
  rr(-4, -14.6, 8, 2.6, 1); s2fill(trim, s2lin(trim, 0, -14.6, 0, -12), 0.4); rr(-2.8, -23, 5.6, 4.4, 1); s2fill('#7a5230', s2lin('#7a5230', -2.8, -23, 2.8, -19), 0.4); ctx.fillStyle = 'rgba(255,255,255,.75)'; oval(-3.6, -9.6, 1.2, 2.4);
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(0, -7, 7.5, Math.PI * 0.62, Math.PI * 0.9); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.fillStyle = '#f3ecd8'; circle(0.6, -5.6, 2.6); ctx.fillRect(-0.6, -4, 2.6, 2.2); ctx.fillStyle = '#1a1210'; circle(-0.4, -5.8, 0.75); circle(1.7, -5.8, 0.75);   // a skull on the label
  if (n === 3) s2stroke(() => { ctx.beginPath(); ctx.arc(0, -7, 8.6, 0.5, 2.6); ctx.moveTo(-8, -3); ctx.lineTo(-10.6, 1); ctx.moveTo(8, -3); ctx.lineTo(10.6, 1); }, GOLD, 1.4, 0.35);
  ctx.restore();
}
function drawOrb(kind, C, n, x, y, r, t, seed) {
  const [main, alt, glow] = C, ga = ctx.globalAlpha;
  ctx.save(); ctx.translate(x, y); glowOn(glow, 7 + n * 3 + Math.sin(t * 4 + seed) * 2); ctx.globalAlpha = ga * 0.8; ctx.fillStyle = s2rad(main, 0, 0, r, 0.6); circle(0, 0, r); glowOff(); ctx.globalAlpha = ga; ctx.fillStyle = kind === 'aegis' ? shade(alt, 0.1) : alt; const k = r / 6;
  if (kind === 'wardorb') poly([-3 * k, -3 * k, 0, -4 * k, 3 * k, -3 * k, 2.6 * k, 1.4 * k, 0, 4 * k, -2.6 * k, 1.4 * k]);
  else if (kind === 'wrathorb') { poly([-1 * k, 2 * k, 0, -4.6 * k, 1 * k, 2 * k]); ctx.fillRect(-2.6 * k, 1.4 * k, 5.2 * k, 1.1 * k); ctx.fillRect(-0.6 * k, 2 * k, 1.2 * k, 2.4 * k); }
  else if (kind === 'lightorb') rays(0, 0, 1.4 * k, 4.6 * k, 8, t * 1.5, 0.8 * k);
  else if (kind === 'valororb') for (const s of [-1, 1]) {   // two crossed swords
    ctx.save(); ctx.rotate(s * 0.72); poly([-0.6 * k, 1.4 * k, -0.6 * k, -3.6 * k, 0, -4.8 * k, 0.6 * k, -3.6 * k, 0.6 * k, 1.4 * k]); ctx.fillRect(-2 * k, 1.3 * k, 4 * k, 0.9 * k); ctx.fillRect(-0.45 * k, 2.1 * k, 0.9 * k, 1.6 * k); circle(0, 4 * k, 0.6 * k); ctx.restore();
  }
  else if (kind === 'purgeorb') {   // a drop of clean water with a glint
    ctx.beginPath(); ctx.moveTo(0, -4.4 * k); ctx.quadraticCurveTo(3.1 * k, -0.8 * k, 2.8 * k, 1.2 * k); ctx.arc(0, 1.2 * k, 2.8 * k, 0, Math.PI); ctx.quadraticCurveTo(-3.1 * k, -0.8 * k, 0, -4.4 * k); ctx.fill();
    ctx.fillStyle = main; const sx = -0.8 * k, sy = 1.4 * k, a = 1.6 * k, b = 0.45 * k; poly([sx, sy - a, sx + b, sy - b, sx + a, sy, sx + b, sy + b, sx, sy + a, sx - b, sy + b, sx - a, sy, sx - b, sy - b]);
  }
  else { ctx.strokeStyle = alt; ctx.lineWidth = 1.3 * k; ctx.beginPath(); ctx.arc(0, 0, 3.4 * k, 0, TAU); ctx.stroke(); circle(0, 0, 1.3 * k); }
  ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.arc(0, 0, r, -0.3, Math.PI * 0.85); ctx.arc(-r * 0.12, -r * 0.14, r * 0.86, Math.PI * 0.85, -0.3, true); ctx.fill();   // the shaded lower rim of the glass
  ctx.strokeStyle = n >= 2 ? GOLD : 'rgba(255,255,255,.75)'; ctx.lineWidth = n >= 2 ? 1.3 : 0.9; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); if (n >= 2) { ctx.strokeStyle = 'rgba(255,248,214,.7)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(0, 0, r - 0.2, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.85)'; circle(-r * 0.4, -r * 0.45, r * 0.18); ctx.fillStyle = 'rgba(255,255,255,.35)'; circle(r * 0.3, r * 0.42, r * 0.1); ctx.restore();
}

// Something that stands on its own feet, painted at the origin in its own size: a totem, a demon, a beast, an elemental,
// an angel. False for a horn, orbs and poison, which the hero carries.
function drawCompanion(it, t, seed, p) {
  const S = SPECIAL_DATA[it.type], n = specN(it), C = specCols(it), cls = S.cls, k = SPEC_SIZE[n] * specLowK(it); if (!n) return false;
  if (cls === 'warrior' || cls === 'paladin' || cls === 'rogue') return false;
  const beast = cls === 'hunter' || cls === 'druid' || it.type === 'felhound', sc = k * (beast ? 0.82 : cls === 'shaman' ? 1 : it.type === 'imp' ? 1.05 : it.type === 'doomguard' ? 0.92 : it.type === 'bats' ? 1.08 : it.type === 'eye' ? 0.94 : cls === 'priest' ? 0.9 : 0.86);
  ctx.save(); ctx.scale(sc, sc);
  if (!p.noLight) specLight(n, C[2], beast ? 30 : 20, t, seed);
  if (beast) drawBeast(it.type, C, n, p, t, seed);
  else if (cls === 'shaman') drawTotem(it.type, C, n, p, t, seed);
  else if (cls === 'priest') drawAngel(it.type, C, n, p, t, seed);
  else if (it.type === 'imp' || it.type === 'doomguard' || it.type === 'bats' || it.type === 'eye') drawDemon(it.type, C, n, p, t, seed);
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
  else ctx.translate(-bw / 2 - (S.cls === 'hunter' || it.type === 'felhound' ? 25 : it.type === 'doomguard' || it.type === 'bats' ? 24 : it.type === 'eye' ? 21 : 18), -5);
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
  ctx = c; const p = pose || {}, t = p.t || 0, seed = p.seed || 0, n = specN(it), C = specCols(it), k = (0.86 + 0.3 * RACES[d.race].h) * (0.92 + n * 0.06) * specLowK(it);
  if (shownPet(d) && !p.noPet) drawPet(shownPet(d), -46 * k, t, seed, p, -46 * k);
  ctx.save(); ctx.scale(k, k); if (!p.noPet) specLight(n, C[2], 32, t, seed);
  drawBeast(it.type, C, n, { moving: p.moving, specAct: Math.max(p.lunge || 0, p.specAct || 0) }, t, seed); if (!p.noPet) specSparks(n, C[2], 60, 50, t, seed); ctx.restore();
}

// ───────────── the hero drawing: a body per race, the viewer's look, and every item worn drawn on it ─────────────
// Drawn in the bosses' style (shapes with a lit and a shaded side, soft glows, small details). Feet at 0, 0; the hero
// faces right; one unit is one pixel at size 1. It has its own scope, so its small helpers keep their short names.
const HERO2 = ((O) => {
'use strict';
const A = O.A;
const TAU = Math.PI * 2;
const DYE_PARTS = { warrior: ['#b8342a'], paladin: ['#f6f2e6'], hunter: ['#2f6a32', '#3b7c3c', '#3f8a3e'], rogue: ['#2e2a3c', '#5a4f78'], priest: ['#f4f2ec'], shaman: ['#5a7a82', '#4a6a72'], mage: ['#2f5fa8', '#1f3f7a', '#24467a'], warlock: ['#3a2448', '#2a1a36', '#2a1a34'], druid: ['#6a5038', '#7a9a3a'] };
const dyeMaps = {};
function dyeMap(cls, d) {   // each cloth colour becomes the dye, kept as light or dark as it was
  const key = cls + d; if (dyeMaps[key]) return dyeMaps[key];
  const lum = c => { const [r, gg, b] = hex(c); return (0.3 * r + 0.59 * gg + 0.11 * b) / 255; }, toHex = c => '#' + c.match(/\d+/g).map(n => (+n).toString(16).padStart(2, '0')).join('');
  const m = {}; for (const s of DYE_PARTS[cls]) { const ls = lum(s), ld = lum(d); m[s] = ls < ld ? toHex(shdRaw(d, -Math.min(0.65, (ld - ls) / ld))) : toHex(shdRaw(d, Math.min(0.6, (ls - ld) / (1 - ld)))); }
  return (dyeMaps[key] = m);
}   // the game's own look lists and saved looks
let g = null;   // the canvas being drawn on
const HEX = new Map(), SHD = new Map(), LIT = new Map();   // remembered colours and gradients
const hex = c => { let v = HEX.get(c); if (v) return v; if (c[0] !== '#') v = c.match(/[\d.]+/g).slice(0, 3).map(Number); else { const n = parseInt(c.slice(1), 16); v = [n >> 16, (n >> 8) & 255, n & 255]; } if (HEX.size > 4000) HEX.clear(); HEX.set(c, v); return v; };
const shdRaw = (c, k) => { const [r, gg, b] = hex(c), t = k < 0 ? 0 : 255, a = Math.abs(k); return `rgb(${Math.round(r + (t - r) * a)},${Math.round(gg + (t - gg) * a)},${Math.round(b + (t - b) * a)})`; };
const shd = (c, k) => { c = dy(c); const key = c + '|' + k; let v = SHD.get(key); if (v) return v; const [r, gg, b] = hex(c), t = k < 0 ? 0 : 255, a = Math.abs(k); v = `rgb(${Math.round(r + (t - r) * a)},${Math.round(gg + (t - gg) * a)},${Math.round(b + (t - b) * a)})`; if (SHD.size > 8000) SHD.clear(); SHD.set(key, v); return v; };
const rgba = (c, a) => { const [r, gg, b] = hex(c); return `rgba(${r},${gg},${b},${a})`; };
// a part lit from the upper left: light on the left edge, shade on the right
let DYE = null;   // the editor's dye: the outfit's cloth colours mapped to the chosen one
const dy = c => DYE && DYE[c] || c;
const q4 = v => Math.round(v * 4);   // gradients are remembered by colour and quarter-unit position
const lit = (c, x0, x1, y0 = 0, y1 = 0) => { c = dy(c); const key = c + '|' + q4(x0) + '|' + q4(x1) + '|' + q4(y0) + '|' + q4(y1); let L = LIT.get(key); if (L) return L; L = g.createLinearGradient(x0, y0, x1, y1); L.addColorStop(0, shd(c, 0.16)); L.addColorStop(0.55, c); L.addColorStop(1, shd(c, -0.28)); if (LIT.size > 6000) LIT.clear(); LIT.set(key, L); return L; };
const fill = (st, f) => { g.fillStyle = st; g.beginPath(); f(); g.fill(); };
const poly = (st, p) => fill(st, () => { for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); });
const ell = (st, x, y, rx, ry, a = 0) => fill(st, () => g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, TAU));
const circ = (st, x, y, r) => ell(st, x, y, r, r);
const rr = (st, x, y, w, h, r) => fill(st, () => g.roundRect(x, y, w, h, r));
const line = (st, w, p, cap = 'round') => { g.strokeStyle = st; g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const curve = (st, w, x0, y0, cx, cy, x1, y1) => { g.strokeStyle = st; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke(); };
const glow = (c, x, y, r, a = 0.6) => { const R = g.createRadialGradient(x, y, 0, x, y, r); R.addColorStop(0, rgba(c, a)); R.addColorStop(1, rgba(c, 0)); g.fillStyle = R; g.fillRect(x - r, y - r, r * 2, r * 2); };
const limb = (c, w, x0, y0, x1, y1) => { line(shd(c, -0.3), w + 1.4, [x0, y0, x1, y1]); line(c, w, [x0 - 0.5, y0, x1 - 0.5, y1]); line(shd(c, 0.18), w * 0.28, [x0 - w * 0.3, y0 + 1, x1 - w * 0.3, y1 - 1]); };
const star = (st, x, y, r) => poly(st, [x, y - r, x + r * 0.25, y - r * 0.25, x + r, y, x + r * 0.25, y + r * 0.25, x, y + r, x - r * 0.25, y + r * 0.25, x - r, y, x - r * 0.25, y - r * 0.25]);

// ───────────── races: the body, the face and what makes each one easy to tell apart ─────────────
const RACE = {
  human:    { name: 'Human',  h: 1.00, w: 1.00, head: 14, skin: '#e8b796', hair: '#6b3f22', leg: '#4a3a2c' },
  dwarf:    { name: 'Dwarf',  h: 0.76, w: 1.30, head: 14.5, skin: '#e0a585', hair: '#c0602a' },
  elf:      { name: 'Elf',    h: 1.10, w: 0.86, head: 13, skin: '#f1d9c0', hair: '#f0e0a0' },
  gnome:    { name: 'Gnome',  h: 0.58, w: 0.92, head: 15.5, skin: '#f2cfb4', hair: '#f4f4f8' },
  orc:      { name: 'Orc',    h: 1.05, w: 1.32, head: 15, skin: '#6f9a3e', hair: '#1e1a16' },
  troll:    { name: 'Troll',  h: 1.16, w: 0.96, head: 14, skin: '#4f9fb5', hair: '#e04a3a' },
  undead:   { name: 'Undead', h: 0.98, w: 0.88, head: 14, skin: '#b4c0a8', hair: '#3a3a40' },
  goblin:   { name: 'Goblin', h: 0.62, w: 0.95, head: 15, skin: '#8fbf3f', hair: '#2a2a2a' },
  minotaur: { name: 'Tauren', h: 1.20, w: 1.45, head: 16, skin: '#8a5a3a', hair: '#3e2618' },
};
const EYE = '#1d1a24';
const FACE = {   // drawn at the head's centre (0, 0) of radius r, facing right
  human(F, r) {
    ear(F, r, 'round');
    eyes(F, r); brow(F, r, F.hairCol, 0); nose(F, r, 0.8); mouth(F, r);
  },
  dwarf(F, r) {
    ear(F, r, 'round');
    eyes(F, r * 0.92, null, 0.8); brow(F, r, shd(F.hairCol, 0.1), 0.12, 2.6);
    nose(F, r, 1.55); mouth(F, r);
  },
  elf(F, r) {
    eyes(F, r, null, 1, true); brow(F, r, shd(F.hairCol, -0.25), -0.12, 1.2); nose(F, r, 0.6); mouth(F, r, 0.7);
  },
  gnome(F, r) {
    ear(F, r, 'round', 1.15);
    eyes(F, r, null, 1.3); brow(F, r, F.hairCol, 0.05, 1.6);
    circ(lit(shd(F.skin, -0.04), r * 0.7, r * 1.12), r * 0.93, r * 0.14, r * 0.2);   // a round nose, clear of the eye and mouth
    circ(rgba('#ff8a7a', 0.25), r * 0.95, r * 0.18, r * 0.14); circ('rgba(255,255,255,.45)', r * 0.87, r * 0.06, r * 0.05);
    mouth(F, r, 0.9);
  },
  orc(F, r) {
    ear(F, r, 'point', 0.9);
    fill(F.headFill, () => { g.moveTo(-r * 0.2, r * 0.35); g.quadraticCurveTo(r * 0.5, r * 1.15, r * 1.02, r * 0.5); g.lineTo(r * 0.95, r * 0.1); g.closePath(); });   // the heavy jaw, in the head's own shading
    g.strokeStyle = rgba(shd(F.skin, -0.5), 0.35); g.lineWidth = 0.9; g.beginPath(); g.moveTo(r * 0.05, r * 0.62); g.quadraticCurveTo(r * 0.5, r * 1.15, r * 1.02, r * 0.5); g.stroke();
    const tk = r * 0.42 * F.fs;   // tusks, sized by the editor's feature size
    poly('#f2ead0', [r * 0.58, r * 0.5, r * 0.66, r * 0.5 - tk, r * 0.76, r * 0.46]);
    poly('#f2ead0', [r * 0.84, r * 0.42, r * 0.92, r * 0.44 - tk, r * 0.98, r * 0.4]);
    eyes(F, r * 0.92, null, 0.7); brow(F, r, shd(F.skin, -0.4), 0.18, 3.2);
    nose(F, r, 1.0, true);
  },
  troll(F, r) {
    fill(F.headFill, () => { g.moveTo(r * 0.5, -r * 0.25); g.quadraticCurveTo(r * 1.6, -r * 0.05, r * 1.35, r * 0.35); g.lineTo(r * 0.7, r * 0.3); g.closePath(); });   // the long nose
    g.save(); g.translate(r * 0.55, r * 0.5); g.scale(F.fs, F.fs); g.translate(-r * 0.55, -r * 0.5);   // the tusk, sized by the editor
    fill('#f2ead0', () => { g.moveTo(r * 0.55, r * 0.55); g.quadraticCurveTo(r * 1.25, r * 0.5, r * 1.15, -r * 0.35); g.quadraticCurveTo(r * 1.05, r * 0.25, r * 0.5, r * 0.35); g.closePath(); });   // the big curved tusk
    g.restore();
    eyes(F, r, null, 0.9); brow(F, r, shd(F.skin, -0.35), 0.1, 2);
  },
  undead(F, r) {
    ear(F, r, 'round', 0.9);
    ell('rgba(40,50,40,.35)', r * 0.35, r * 0.2, r * 0.3, r * 0.22);   // sunken cheek
    rr('#e8e4d0', r * 0.2, r * 0.42, r * 0.75, r * 0.3, 2);   // the bare jaw
    for (let i = 0; i < 4; i++) line('#5a5048', 0.8, [r * (0.3 + i * 0.17), r * 0.44, r * (0.3 + i * 0.17), r * 0.7]);
    if (F.eyeGlow && !F.dead) { glow(F.eyeCol, r * 0.48, -r * 0.08, r * 0.6, 0.55); circ(shd(F.eyeCol, 0.5), r * 0.48, -r * 0.08, r * 0.14); } else eyes(F, r);   // one glowing eye, or plain ones
    mouth(F, r);
    line('#5a6050', 0.9, [-r * 0.2, -r * 0.7, -r * 0.1, -r * 0.3, -r * 0.25, 0]);   // stitches
    for (let i = 0; i < 3; i++) line('#5a6050', 0.8, [-r * 0.28, -r * 0.62 + i * r * 0.25, -r * 0.05, -r * 0.6 + i * r * 0.25]);
  },
  goblin(F, r) {
    fill(F.headFill, () => { g.moveTo(r * 0.6, -r * 0.2); g.lineTo(r * 1.65, r * 0.15); g.lineTo(r * 0.7, r * 0.3); g.closePath(); });   // the pointed nose
    eyes(F, r, null, 1.25); brow(F, r, shd(F.skin, -0.4), -0.15, 1.4);
    if (F.look.face) { mouth(F, r); return; }   // any chosen expression replaces the goblin grin
    fill('#3a1a14', () => { g.moveTo(r * 0.1, r * 0.5); g.quadraticCurveTo(r * 0.6, r * 0.85, r * 0.98, r * 0.42); g.closePath(); });   // the grin
    for (let i = 0; i < 4; i++) poly('#f6f0d8', [r * (0.2 + i * 0.19), r * 0.52, r * (0.29 + i * 0.19), r * 0.52, r * (0.25 + i * 0.19), r * 0.66]);
  },
  minotaur(F, r) {
    ell(lit(shd(F.skin, -0.1), -r, -r * 1.6), -r * 0.95, -r * 0.2, r * 0.45, r * 0.2, -0.3);   // ear out to the side
    fill(F.headFill, () => { g.moveTo(r * 0.2, -r * 0.05); g.quadraticCurveTo(r * 1.5, -r * 0.3, r * 1.45, r * 0.45); g.quadraticCurveTo(r * 0.9, r * 0.95, r * 0.05, r * 0.7); g.closePath(); });   // the broad snout, in the head's own shading
    curve(shd(F.skin, -0.4), 1, r * 0.75, r * 0.7, r * 1.0, r * 0.78, r * 1.25, r * 0.62);   // mouth
    ell('#2a1a14', r * 1.3, r * 0.18, r * 0.08, r * 0.11);   // nostril
    g.save(); g.translate(0, -r * 0.12); eyes(F, r * 0.92, null, 0.75); g.restore(); brow(F, r, shd(F.skin, -0.4), 0.18, 2.2);   // eyes up on the brow, above the snout
  },
};
const EARS = {   // long ears, drawn last so they stick out of any hood or helm
  elf(F, r) {
    poly(lit(F.skin, -r - 12, -r * 0.3), [-r * 0.35, -r * 0.05, -r - 13, -r * 0.85, -r * 0.5, r * 0.32]);
    poly(shd(F.skin, -0.22), [-r * 0.5, r * 0.05, -r - 8, -r * 0.62, -r * 0.55, r * 0.2]);
  },
  troll(F, r) {
    poly(lit(F.skin, -r - 15, -r * 0.3), [-r * 0.35, -r * 0.15, -r - 16, -r * 0.3, -r * 0.45, r * 0.25]);
    poly(shd(F.skin, -0.22), [-r * 0.5, -r * 0.05, -r - 10, -r * 0.25, -r * 0.5, r * 0.14]);
  },
  goblin(F, r) {
    poly(lit(F.skin, -r * 2.2, -r * 0.3), [-r * 0.35, -r * 0.3, -r * 2.15, -r * 1.05, -r * 1.0, -r * 0.05, -r * 0.45, r * 0.3]);
    poly(shd('#e87a8a', -0.1), [-r * 0.55, -r * 0.18, -r * 1.8, -r * 0.85, -r * 0.95, -r * 0.05]);
  },
};
function ear(F, r, kind, k = 1) {
  const x = -r * 0.42, y = r * 0.02;
  if (kind === 'point') poly(lit(F.skin, x - 6, x + 4), [x + 2, y - r * 0.25, x - r * 0.75 * k, y - r * 0.55 * k, x + 1, y + r * 0.3]);
  else { ell(lit(F.skin, x - 5, x + 5), x, y, r * 0.26 * k, r * 0.34 * k); ell(shd(F.skin, -0.22), x + 0.8, y + 0.5, r * 0.12 * k, r * 0.18 * k); }
}
function horns(F, r, front) {   // the Tauren's horns: the front one behind the head, the back one last so it comes through any hood; sized by the editor
  g.save(); g.translate(0, -r * 0.65); g.scale(F.fs, F.fs); g.translate(0, r * 0.65);
  for (const [x, k] of (front ? [[r * 0.25, -0.18]] : [[-r * 0.35, 0]])) {
    fill(lit(shd('#e8dcc0', k), x - 4, x + 14), () => { g.moveTo(x - r * 0.22, -r * 0.65); g.quadraticCurveTo(x + r * 0.2, -r * 1.25, x + r * 0.95, -r * 1.4); g.quadraticCurveTo(x + r * 0.35, -r * 0.95, x + r * 0.25, -r * 0.55); g.closePath(); });
    line('rgba(90,70,50,.5)', 0.8, [x + r * 0.05, -r * 0.9, x + r * 0.2, -r * 0.85]);
  }
  g.restore();
}

// ───────────── the look editor: every choice a viewer can make, drawn in the new style ─────────────
// The look is the same saved look the game already keeps (ChatRaidArt.lookOf), so nobody's hero changes.
// Index 0 of brows, nose and jaw means "the race's own".
function eyes(F, r, col, k = 1, slim) {
  if (F.dead) { line(shd(F.skin, -0.5), 1.2, [r * 0.32, -r * 0.08, r * 0.62, -r * 0.05]); return; }
  const S = F.look.eyeShape, ex = F.look.face;
  if (S === 1) k *= 1.25; if (S === 2) slim = true; if (ex === 5) k *= 1.15;
  const x = r * 0.48, y = -r * 0.1, w = r * 0.16 * k, h = r * (slim ? 0.13 : 0.2) * k * (S === 5 ? 1.35 : 1), c = F.eyeCol;
  if (F.eyeGlow) glow(c, x + w * 0.3, y, r * 0.5, 0.55);
  ell('#fbfbf4', x, y, w * 1.15, h * 1.1); ell(c, x + w * 0.3, y + h * 0.1, w * 0.7, h * 0.85); circ('#fff', x + w * 0.5, y - h * 0.35, w * 0.25);
  if (S === 3) fill(shd(F.skin, -0.08), () => { g.ellipse(x, y - h * 0.15, w * 1.3, h * 1.15, 0, Math.PI, TAU); });   // a heavy lid
  if (S === 4) for (let i = 0; i < 3; i++) line(EYE, 0.7, [x + w * (0.2 + i * 0.4), y - h * 1.0, x + w * (0.5 + i * 0.45), y - h * 1.45]);   // lashes
}
function brow(F, r, col, tilt = 0, w = 1.6) {
  const B = F.look.brows, ex = F.look.face;
  if (B) { col = shd(F.hairCol, -0.15); w = [0, 0.9, 2.4, 3.2, 1.5][B]; }
  tilt += ex === 4 ? -0.16 : ex === 3 ? -0.08 : 0;   // angry or cross: the inner end comes down
  const up = ex === 5 ? r * 0.1 : 0, y0 = -r * (0.42 - tilt) - up, y1 = -r * (0.44 + tilt) - up;
  if (B === 4) curve(col, w, r * 0.25, y0, r * 0.48, y0 - r * 0.16, r * 0.72, y1);
  else line(col, w, [r * 0.25, y0, r * 0.72, y1]);
  if (B === 3) for (let i = 0; i < 4; i++) line(col, 0.8, [r * (0.28 + i * 0.13), mix(y0, y1, i / 3) - 1.2, r * (0.33 + i * 0.13), mix(y0, y1, i / 3) - 2.2]);
}
function nose(F, r, k = 1, flat) {
  const N = F.look.nose, x = r * 0.95, sk = shd(F.skin, -0.12);
  if (N === 1) { circ(sk, x - r * 0.02, r * 0.1, r * 0.09); return; }   // button
  if (N === 2) { circ(lit(F.skin, x - r * 0.3, x + r * 0.2), x - r * 0.02, r * 0.1, r * 0.17); return; }   // round
  if (N === 3) { poly(sk, [x - r * 0.12, -r * 0.1, x + r * 0.28, r * 0.18, x - r * 0.08, r * 0.22]); return; }   // pointed
  if (N === 4) { fill(sk, () => g.ellipse(x - r * 0.04, r * 0.12, r * 0.15, r * 0.12, 0, 0, TAU)); circ(shd(F.skin, -0.35), x + r * 0.02, r * 0.17, r * 0.035); return; }   // wide
  fill(sk, () => { g.moveTo(x - r * 0.12, -r * 0.05); g.quadraticCurveTo(x + r * 0.22 * k, r * (flat ? 0.15 : 0.12), x - r * 0.06, r * 0.28 * k); g.closePath(); });
}
function mouth(F, r, k = 1) {   // the expression chosen in the editor
  const ex = F.dead ? 0 : F.look.face, c = shd(F.skin, -0.45), x0 = r * 0.48, x1 = r * 0.82, y = r * 0.52;
  const dark = '#3a1a14';
  if (ex === 1) curve(c, 1.1, x0, y - r * 0.04, r * 0.66, y + r * 0.14, x1, y - r * 0.08);   // smile
  else if (ex === 2) { fill(dark, () => { g.moveTo(x0, y - r * 0.03); g.quadraticCurveTo(r * 0.65, y + r * 0.22, x1, y - r * 0.06); g.closePath(); }); rr('#f6f0d8', x0 + 1, y - r * 0.03, (x1 - x0) * 0.8, r * 0.06, 0.5); }   // grin
  else if (ex === 3) curve(c, 1.1, x0, y + r * 0.06, r * 0.65, y - r * 0.08, x1, y + r * 0.06);   // frown
  else if (ex === 4) { line(c, 1.3, [x0, y + r * 0.02, x1, y - r * 0.02]); }   // angry: a hard line
  else if (ex === 5) ell(dark, r * 0.66, y + r * 0.02, r * 0.07, r * 0.1);   // surprised
  else if (ex === 6) curve(c, 1.1, x0, y + r * 0.02, r * 0.7, y + r * 0.04, x1, y - r * 0.1);   // smirk
  else if (ex === 7) { fill(dark, () => { g.moveTo(x0, y - r * 0.04); g.quadraticCurveTo(r * 0.65, y + r * 0.26, x1, y - r * 0.08); g.closePath(); }); ell('#e06a6a', r * 0.64, y + r * 0.1, r * 0.08, r * 0.04); }   // open smile
  else if (ex === 8) { circ(dark, r * 0.8, y, r * 0.05); if (!F.dead) { const q = (F.t * 0.7) % 1, ga = g.globalAlpha; g.globalAlpha = ga * (1 - q); line('#f2f2f2', 0.8, [r * 1.05, -r * 0.2 - q * 6, r * 1.05, -r * 0.45 - q * 6]); circ('#f2f2f2', r * 1.0, -r * 0.2 - q * 6, 1); g.globalAlpha = ga; } }   // whistling, a note drifting up
  else curve(c, 1.1, x0, y, r * 0.65, r * 0.6 * k, x1, y - r * 0.04);   // calm
}
function headPath(r, jaw) {   // the head's outline: round, square, pointed or chubby
  if (jaw === 1) { g.moveTo(-r, 0); g.ellipse(0, 0, r, r * 0.98, 0, Math.PI, TAU); g.lineTo(r * 0.98, r * 0.55); g.quadraticCurveTo(r * 0.95, r * 0.95, r * 0.5, r * 0.97); g.lineTo(-r * 0.5, r * 0.97); g.quadraticCurveTo(-r * 0.95, r * 0.95, -r * 0.98, r * 0.55); g.closePath(); return; }
  if (jaw === 2) { g.ellipse(0, 0, r, r * 0.94, 0, 0, TAU); g.moveTo(r * 0.2, r * 0.85); g.quadraticCurveTo(r * 0.75, r * 1.25, r * 0.9, r * 0.45); g.closePath(); return; }
  if (jaw === 3) { g.ellipse(0, 0, r, r * 0.98, 0, 0, TAU); g.moveTo(r * 0.95, r * 0.1); g.ellipse(r * 0.35, r * 0.45, r * 0.72, r * 0.55, 0, 0, TAU); return; }
  g.ellipse(0, 0, r, r * 0.98, 0, 0, TAU);
}
// hair: what hangs behind the head (drawn first), then what sits on top
const HAIR_BACK = {
  Long(c, r) { fill(lit(c, -r * 1.3, 0), () => { g.moveTo(-r * 0.3, -r * 0.6); g.quadraticCurveTo(-r * 1.35, r * 0.2, -r * 0.95, r * 1.7); g.lineTo(-r * 0.15, r * 1.25); g.closePath(); }); },
  Bob(c, r) { fill(lit(c, -r * 1.2, r), () => { g.moveTo(r * 0.3, -r * 0.6); g.quadraticCurveTo(-r * 1.5, -r * 1.2, -r * 1.12, r * 0.55); g.quadraticCurveTo(-r * 0.6, r * 0.95, -r * 0.1, r * 0.75); g.closePath(); }); },
  Afro(c, r) { circ(lit(c, -r * 1.4, r), -r * 0.15, -r * 0.3, r * 1.38); for (let i = 0; i < 9; i++) { const a = -3.0 + i * 0.42; curve(shd(c, -0.18), 0.8, -r * 0.15 + Math.cos(a) * r * 1.05, -r * 0.3 + Math.sin(a) * r * 1.05, -r * 0.15 + Math.cos(a + 0.15) * r * 1.2, -r * 0.3 + Math.sin(a + 0.15) * r * 1.2, -r * 0.15 + Math.cos(a + 0.3) * r * 1.05, -r * 0.3 + Math.sin(a + 0.3) * r * 1.05); } },
  'Long curls'(c, r) { HAIR_BACK.Long(c, r); for (let i = 0; i < 4; i++) circ(lit(c, -r, 0), -r * (1.05 - i * 0.22), r * (1.5 - i * 0.1), r * 0.24); },
  'Wild mane'(c, r) { fill(lit(c, -r * 1.6, r), () => { g.moveTo(r * 0.3, -r * 0.9); for (let i = 0; i <= 8; i++) { const a = -1.4 - i * 0.27, rr2 = r * (i % 2 ? 1.25 : 1.7); g.lineTo(-r * 0.2 + Math.cos(a) * rr2, -r * 0.1 + Math.sin(a) * rr2 * -1 * -1); } g.lineTo(-r * 0.2, r * 1.3); g.lineTo(r * 0.1, r * 0.5); g.closePath(); }); },
  Ponytail(c, r) { line(lit(c, -r * 1.5, -r), r * 0.42, [-r * 0.85, -r * 0.3, -r * 1.3, r * 0.3, -r * 1.25, r * 1.1]); rr(shd(c, -0.3), -r * 1.0, -r * 0.42, r * 0.3, r * 0.22, 1); },
  'High ponytail'(c, r) { line(lit(c, -r * 1.6, -r), r * 0.4, [-r * 0.5, -r * 1.05, -r * 1.25, -r * 0.7, -r * 1.45, r * 0.4]); },
  Braid(c, r) { for (let i = 0; i < 6; i++) ell(lit(c, -r * 1.3, -r * 0.6), -r * (0.95 + i * 0.05), -r * 0.1 + i * r * 0.32, r * 0.2, r * 0.17, 0.4 * (i % 2 ? 1 : -1)); rr(F_ACC(), -r * 1.35, r * 1.75, r * 0.28, r * 0.16, 1); },
  Pigtails(c, r) { for (const [x, k] of [[-r * 0.55, -0.25], [-r * 1.0, 0]]) line(lit(shd(c, k), x - r * 0.5, x), r * 0.34, [x, -r * 0.2, x - r * 0.45, r * 0.5, x - r * 0.3, r * 1.15]); },
  Dreadlocks(c, r) { for (let i = 0; i < 6; i++) { const x = -r * (0.3 + i * 0.15); line(lit(shd(c, i % 2 ? -0.15 : 0), x - 3, x + 3), r * 0.2, [x, -r * 0.5, x - r * 0.15, r * 0.6, x - r * 0.05, r * (1.1 + (i % 3) * 0.15)]); } },
};
let F_ACC = () => '#c09040';   // the hair tie's colour, set per hero
// Each style is one outline filled once with one shading over the whole head, so no piece shows its own edge.
// Every outline shares the back of the head: over the crown, down behind the ear, the sideburn and the temple.
const hairG = (c, r) => lit(c, -r * 1.1, r * 1.1);
function hairBackEdge(r, from = -1.75) {   // from a point on the crown round the back to the temple
  g.arc(0, 0, r * 1.07, from, -Math.PI - 0.32, true); g.lineTo(-r * 0.62, r * 0.32);
  g.quadraticCurveTo(-r * 0.7, -r * 0.2, -r * 0.3, -r * 0.42);
}
function capPath(r) {   // short hair: the outline follows the head a little above it, with a soft hairline at the front
  g.moveTo(r * 0.8, -r * 0.6); g.arc(0, 0, r * 1.07, -0.64, -1.75, true); hairBackEdge(r);
  g.lineTo(-r * 0.12, -r * 0.2); g.lineTo(r * 0.05, -r * 0.52); g.quadraticCurveTo(r * 0.4, -r * 0.5, r * 0.8, -r * 0.6); g.closePath();
}
function strands(c, r, list) { for (const p of list) curve(shd(c, -0.24), 0.75, ...p.map(v => v * r)); }
const STRANDS = [[-0.1, -0.98, -0.35, -0.85, -0.55, -0.6], [0.3, -0.98, 0.2, -0.85, 0.1, -0.66], [-0.6, -0.62, -0.8, -0.4, -0.85, -0.1]];
function hairFill(c, r, path, str = STRANDS) { fill(hairG(c, r), path); strands(c, r, str); }
function cap(c, r) { hairFill(c, r, () => capPath(r)); }
function knot(c, r, x, y, k, tie) {   // a bun or knot, in the same shading as the hair under it
  fill(hairG(c, r), () => g.ellipse(x, y, k, k * 0.92, 0, 0, TAU)); curve(shd(c, -0.24), 0.7, x - k * 0.6, y - k * 0.1, x, y - k * 0.55, x + k * 0.55, y - k * 0.05);
  if (tie) rr(F_ACC(), x - k * 0.55, y + k * 0.6, k * 1.1, k * 0.36, 1);
}
function shaved(c, r) {   // a faint shadow and stubble where the scalp is shaved, kept above the brow and ear
  g.save(); g.beginPath(); g.ellipse(0, 0, r, r * 0.98, 0, 0, TAU); g.clip();
  fill(rgba(c, 0.16), () => g.ellipse(-r * 0.35, -r * 0.62, r * 0.78, r * 0.42, -0.15, 0, TAU));
  for (let i = 0; i < 14; i++) circ(rgba(c, 0.3), -r * (0.95 - (i % 7) * 0.2), -r * (0.62 + Math.floor(i / 7) * 0.2 - (i % 2) * 0.06), 0.3);
  g.restore();
}
const HAIR_TOP = {
  Bald(c, r) { ell('rgba(255,255,255,.18)', -r * 0.25, -r * 0.7, r * 0.3, r * 0.14, -0.3); },
  Short: cap, Long: cap, Bob: cap, Ponytail: cap, Braid: cap, Pigtails: cap, Dreadlocks: cap, 'Long curls': cap, 'Wild mane': cap,
  Afro(c, r) { fill(hairG(c, r), () => capPath(r)); },
  Mohawk(c, r) {   // one crest of spikes standing out of the head along its curve, swept back a little
    shaved(c, r);
    hairFill(c, r, () => { const p = (q, d) => [Math.cos(q) * d, Math.sin(q) * d]; g.moveTo(...p(-0.87, r * 0.9));
      for (let i = 0; i < 6; i++) { const a = -1.0 - i * 0.22, h = r * (1.5 + Math.sin(i / 5 * Math.PI) * 0.25); g.lineTo(...p(a - 0.12, h)); g.lineTo(...p(a - 0.13, r * 1.0)); }
      g.arc(0, 0, r * 0.82, -2.33, -0.87); g.closePath(); }, []);
    for (let i = 0; i < 6; i++) { const a = -1.0 - i * 0.22; line(shd(c, -0.24), 0.6, [Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, Math.cos(a - 0.1) * r * 1.3, Math.sin(a - 0.1) * r * 1.3]); }
  },
  Spiky(c, r) {   // short hair whose outline breaks into spikes all over the top
    hairFill(c, r, () => { g.moveTo(r * 0.8, -r * 0.6); for (let i = 0; i <= 10; i++) { const a = -0.7 - i * 0.24, d = r * (i % 2 ? 1.5 : 1.04); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
      g.lineTo(-r * 1.03, r * 0.3); g.lineTo(-r * 0.62, r * 0.32); g.quadraticCurveTo(-r * 0.7, -r * 0.2, -r * 0.3, -r * 0.42); g.lineTo(-r * 0.12, -r * 0.2); g.lineTo(r * 0.05, -r * 0.52); g.quadraticCurveTo(r * 0.4, -r * 0.5, r * 0.8, -r * 0.6); g.closePath(); });
  },
  Puffy(c, r) {   // soft puffs, all one shading
    fill(hairG(c, r), () => { for (const [x, y, a, k] of [[-r * 0.85, -r * 0.45, -0.6, 1], [-r * 0.95, 0, 0.2, 0.9], [-r * 0.45, -r * 0.88, -0.2, 1], [r * 0.12, -r * 0.98, 0.3, 0.95], [r * 0.6, -r * 0.75, 0.6, 0.7]]) { g.moveTo(x + r * 0.44 * k, y); g.ellipse(x, y, r * 0.44 * k, r * 0.3 * k, a, 0, TAU); } });
    strands(c, r, [[-0.95, -0.4, -0.8, -0.55, -0.6, -0.45], [-0.5, -0.85, -0.35, -0.98, -0.15, -0.9], [0.05, -0.98, 0.2, -1.08, 0.38, -0.98]]);
  },
  Topknot(c, r) { cap(c, r); knot(c, r, -r * 0.2, -r * 1.2, r * 0.28, true); },
  Bun(c, r) { cap(c, r); knot(c, r, -r * 0.85, -r * 0.82, r * 0.34, false); line(F_ACC(), 1.1, [-r * 1.15, -r * 1.05, -r * 0.55, -r * 0.6]); },
  'Twin buns'(c, r) { cap(c, r); knot(c, r, -r * 0.7, -r * 1.0, r * 0.3, false); knot(c, r, r * 0.12, -r * 1.12, r * 0.28, false); },
  'High ponytail'(c, r) { cap(c, r); knot(c, r, -r * 0.45, -r * 1.08, r * 0.22, true); },
  Quiff(c, r) {   // the front sweeps up and forward in one piece with the rest
    hairFill(c, r, () => { g.moveTo(r * 0.84, -r * 0.6); g.quadraticCurveTo(r * 1.16, -r * 0.92, r * 0.92, -r * 1.24); g.quadraticCurveTo(r * 0.5, -r * 1.58, -r * 0.19, -r * 1.06); hairBackEdge(r);
      g.lineTo(-r * 0.12, -r * 0.2); g.lineTo(r * 0.05, -r * 0.52); g.quadraticCurveTo(r * 0.45, -r * 0.52, r * 0.84, -r * 0.6); g.closePath(); },
      [[-0.1, -1.0, 0.4, -1.4, 0.85, -1.2], [0.0, -0.75, 0.5, -1.15, 0.9, -0.9], STRANDS[2]]);
  },
  'Side swept'(c, r) {   // a long fringe swept to the front, ending past the brow
    hairFill(c, r, () => { g.moveTo(r * 0.96, -r * 0.42); g.quadraticCurveTo(r * 0.98, -r * 0.92, r * 0.5, -r * 0.98); g.arc(0, 0, r * 1.07, -1.1, -1.75, true); hairBackEdge(r);
      g.quadraticCurveTo(-r * 0.1, -r * 0.62, r * 0.3, -r * 0.62); g.quadraticCurveTo(r * 0.7, -r * 0.6, r * 0.96, -r * 0.42); g.closePath(); },
      [[-0.4, -0.95, 0.2, -0.95, 0.85, -0.55], [-0.2, -0.7, 0.3, -0.8, 0.75, -0.6], STRANDS[2]]);
  },
  Fringe(c, r) {   // short bangs cut straight across, above the brows
    hairFill(c, r, () => { g.moveTo(r * 0.88, -r * 0.52); g.arc(0, 0, r * 1.07, -0.53, -1.75, true); hairBackEdge(r); g.lineTo(-r * 0.05, -r * 0.5);
      for (let i = 0; i < 8; i++) g.lineTo(r * (0.05 + i * 0.115), -r * (i % 2 ? 0.6 : 0.5)); g.closePath(); },
      [[0.15, -0.95, 0.2, -0.75, 0.2, -0.55], [0.5, -0.92, 0.52, -0.75, 0.5, -0.56], STRANDS[2]]);
  },
  Curtains(c, r) {   // parted in the middle, each side falling to the temple
    hairFill(c, r, () => { g.moveTo(r * 0.86, -r * 0.45); g.arc(0, 0, r * 1.07, -0.6, -1.75, true); hairBackEdge(r); g.quadraticCurveTo(-r * 0.05, -r * 0.42, r * 0.12, -r * 0.48);
      g.quadraticCurveTo(r * 0.3, -r * 0.62, r * 0.45, -r * 0.82); g.quadraticCurveTo(r * 0.62, -r * 0.6, r * 0.86, -r * 0.45); g.closePath(); },
      [[0.45, -0.82, 0.4, -0.95, 0.3, -1.05], [0.3, -0.95, 0.15, -0.75, 0.12, -0.52], [0.6, -0.95, 0.72, -0.7, 0.82, -0.5], STRANDS[2]]);
  },
  'Flat top'(c, r) {   // cut flat on top, square at the front and back
    hairFill(c, r, () => { g.moveTo(r * 0.8, -r * 0.6); g.quadraticCurveTo(r * 0.82, -r * 0.92, r * 0.66, -r * 1.08); g.quadraticCurveTo(r * 0.58, -r * 1.18, r * 0.42, -r * 1.18); g.lineTo(-r * 0.66, -r * 1.18);
      g.quadraticCurveTo(-r * 0.98, -r * 1.16, -r * 1.04, -r * 0.85); g.lineTo(-r * 1.06, r * 0.3); g.lineTo(-r * 0.62, r * 0.32); g.quadraticCurveTo(-r * 0.7, -r * 0.2, -r * 0.3, -r * 0.42);
      g.lineTo(-r * 0.12, -r * 0.2); g.lineTo(r * 0.05, -r * 0.52); g.quadraticCurveTo(r * 0.4, -r * 0.5, r * 0.8, -r * 0.6); g.closePath(); },
      [[-0.5, -1.12, -0.5, -0.9, -0.6, -0.6], [0.2, -1.12, 0.2, -0.9, 0.15, -0.7]]);
  },
  'Shaved sides'(c, r) {   // shaved low on the sides, a thick band of hair on top
    shaved(c, r);
    hairFill(c, r, () => { g.moveTo(r * 0.72, -r * 0.66); g.arc(0, 0, r * 1.08, -0.75, -2.55, true); g.quadraticCurveTo(-r * 0.35, -r * 0.62, r * 0.1, -r * 0.62); g.quadraticCurveTo(r * 0.45, -r * 0.6, r * 0.72, -r * 0.66); g.closePath(); },
      [[-0.5, -0.95, -0.2, -1.0, 0.1, -0.95], [0.1, -0.85, 0.35, -0.9, 0.6, -0.78]]);
  },
};
function hairBack(F, r) { const s = A.HAIR_STYLES[F.look.hair]; if (HAIR_BACK[s]) HAIR_BACK[s](F.hairCol, r); }
function hairTop(F, r) {
  const s = A.HAIR_STYLES[F.look.hair]; (HAIR_TOP[s] || cap)(F.hairCol, r);
  if (F.look.streak && s !== 'Bald') { const sc = A.HAIR_COLORS[F.look.streak - 1][1]; g.save(); g.beginPath(); capPath(r); g.clip(); line(sc, r * 0.2, [r * 0.45, -r * 1.1, -r * 0.4, -r * 0.55]); g.restore(); }
}
// beards hang over the arm (drawn after it)
function beard(F, r) {
  const b = A.BEARDS[F.look.beard], c = F.hairCol;
  if (!b || b === 'None' || F.race === 'minotaur' && b !== 'Stubble') return;
  const tache = curl => fill(shd(c, -0.05), () => { g.moveTo(r * 0.42, r * 0.3); g.quadraticCurveTo(r * 0.8, r * 0.15, r * 1.08, r * 0.38); if (curl) { g.quadraticCurveTo(r * 1.3, r * 0.5, r * 1.2, r * 0.25); g.quadraticCurveTo(r * 1.28, r * 0.62, r * 0.95, r * 0.48); } g.quadraticCurveTo(r * 0.8, r * 0.45, r * 0.42, r * 0.3); });
  if (b === 'Stubble') { for (let i = 0; i < 14; i++) circ(rgba(c, 0.5), r * (0.05 + (i % 7) * 0.13), r * (0.5 + Math.floor(i / 7) * 0.18 + (i % 2) * 0.05), 0.5); return; }
  if (b === 'Moustache') return tache(false);
  if (b === 'Handlebar') return tache(true);
  if (b === 'Soul patch') { poly(c, [r * 0.62, r * 0.64, r * 0.74, r * 0.64, r * 0.68, r * 0.82]); return; }
  if (b === 'Goatee') { fill(lit(c, r * 0.4, r), () => { g.moveTo(r * 0.45, r * 0.62); g.quadraticCurveTo(r * 0.7, r * 1.25, r * 0.92, r * 0.6); g.closePath(); }); tache(false); return; }
  if (b === 'Mutton chops') { fill(lit(c, -r * 0.4, r * 0.4), () => { g.moveTo(-r * 0.3, -r * 0.1); g.quadraticCurveTo(-r * 0.1, r * 0.9, r * 0.5, r * 0.55); g.lineTo(r * 0.35, r * 0.25); g.quadraticCurveTo(-r * 0.05, r * 0.3, -r * 0.05, -r * 0.15); g.closePath(); }); tache(false); return; }
  if (b === 'Short beard') { fill(lit(c, -r * 0.2, r), () => { g.moveTo(-r * 0.3, 0); g.quadraticCurveTo(-r * 0.1, r * 1.05, r * 0.55, r * 1.02); g.quadraticCurveTo(r * 1.0, r * 0.9, r * 0.98, r * 0.55); g.lineTo(r * 0.5, r * 0.62); g.quadraticCurveTo(r * 0.1, r * 0.6, -r * 0.05, 0); g.closePath(); }); tache(false); return; }
  if (b === 'Full beard') { fill(lit(c, -r * 0.3, r * 1.2), () => { g.moveTo(-r * 0.4, -r * 0.1); g.quadraticCurveTo(-r * 0.4, r * 1.45, r * 0.5, r * 1.35); g.quadraticCurveTo(r * 1.2, r * 1.2, r * 1.0, r * 0.45); g.lineTo(r * 0.5, r * 0.62); g.quadraticCurveTo(r * 0.1, r * 0.6, -r * 0.1, -r * 0.1); g.closePath(); }); tache(false); return; }
  // the long ones: long, braided, forked
  fill(lit(c, -r * 0.2, r * 1.2), () => { g.moveTo(-r * 0.28, r * 0.02); g.quadraticCurveTo(r * 0.3, r * 0.48, r * 1.0, r * 0.34); g.quadraticCurveTo(r * 1.14, r * 0.5, r * 1.0, r * 0.75); if (b === 'Forked beard') { g.lineTo(r * 0.95, r * 1.7); g.lineTo(r * 0.68, r * 1.15); g.lineTo(r * 0.4, r * 1.75); } else { g.quadraticCurveTo(r * 0.8, r * 1.6, r * 0.35, r * 1.75); } g.quadraticCurveTo(-r * 0.1, r * 1.2, -r * 0.25, 0); });
  line(shd(c, -0.3), 1, [r * 0.3, r * 0.4, r * 0.4, r * 1.1]); line(shd(c, -0.3), 1, [r * 0.7, r * 0.5, r * 0.75, r * 0.95]);
  if (b === 'Braided beard') for (const [x, y] of [[r * 0.45, r * 1.75], [r * 0.82, r * 1.55]]) { line(lit(c, x - 3, x + 3), r * 0.28, [x - 1, y - r * 0.5, x, y + r * 0.45]); rr('#ffcf4a', x - r * 0.18, y - r * 0.05, r * 0.36, r * 0.2, 1.5); }
  tache(false);
}
// marks on the face: some under the eyes and brows, some over them
function marksUnder(F, r) {
  const m = A.MARKS[F.look.mark], ac = F.accent;
  if (m === 'Rosy cheeks') ell(rgba('#ff6a6a', 0.45), r * 0.45, r * 0.32, r * 0.2, r * 0.12);
  if (m === 'Freckles') for (const [x, y] of [[0.3, 0.2], [0.42, 0.28], [0.55, 0.22], [0.36, 0.36], [0.5, 0.36], [0.62, 0.3]]) circ(rgba('#8a4a2a', 0.6), r * x, r * y, 0.55);
  if (m === 'War paint') for (let i = 0; i < 2; i++) line(ac, 1.3, [r * 0.3, r * (0.12 + i * 0.16), r * 0.7, r * (0.08 + i * 0.16)]);
  if (m === 'Tattoo') { g.strokeStyle = ac; g.lineWidth = 0.9; g.beginPath(); g.arc(-r * 0.05, -r * 0.35, r * 0.18, 0.5, 5.5); g.stroke(); line(ac, 0.9, [-r * 0.05, -r * 0.17, -r * 0.1, r * 0.1]); }
  if (m === 'Whisker stripes') for (let i = 0; i < 3; i++) line(ac, 0.9, [r * 0.2, r * (0.15 + i * 0.12), r * 0.5, r * (0.18 + i * 0.12)]);
  if (m === 'Mask paint') fill(rgba(ac, 0.85), () => g.roundRect(r * 0.15, -r * 0.32, r * 0.85, r * 0.42, r * 0.12));
  if (m === 'Chin stripe') line(ac, 1.4, [r * 0.62, r * 0.66, r * 0.62, r * 0.95]);
  if (m === 'Mole') circ('#4a2a1a', r * 0.78, r * 0.35, 0.8);
  if (m === 'Star') star(ac, r * 0.32, r * 0.2, r * 0.13);
}
function marksOver(F, r) {
  const m = A.MARKS[F.look.mark];
  if (m === 'Scar') line('rgba(110,30,20,.75)', 1.3, [r * 0.15, -r * 0.55, r * 0.38, -r * 0.05]);
  if (m === 'Eye scar') { line('rgba(90,30,20,.7)', 1.1, [r * 0.42, -r * 0.42, r * 0.56, r * 0.2]); }
  if (m === 'Eyepatch') { line('#1e1a1a', 0.9, [-r * 0.9, -r * 0.5, r * 0.35, -r * 0.3]); fill('#1e1a1a', () => g.ellipse(r * 0.5, -r * 0.1, r * 0.2, r * 0.22, 0, 0, TAU)); }
}
function marksTop(F, r) {   // a bandage wrapped over the hair
  if (A.MARKS[F.look.mark] !== 'Bandage') return;
  g.save(); g.beginPath(); g.ellipse(0, 0, r * 1.08, r * 1.06, 0, 0, TAU); g.clip();
  g.translate(r * 0.1, -r * 0.55); g.rotate(-0.35); rr(lit('#f2ece0', -r, r), -r * 1.2, -r * 0.13, r * 2.4, r * 0.26, 1.5); g.restore();
  g.save(); g.translate(r * 0.55, -r * 0.62); line('#c84a3a', 1.1, [0, -r * 0.1, 0, r * 0.1]); line('#c84a3a', 1.1, [-r * 0.1, 0, r * 0.1, 0]); g.restore();
}
// accessories: on the head (after the hair, before any helm), at the neck, or as an earring
function accHead(F, r) {
  const a = A.ACCESSORIES[F.look.acc], ac = F.accent;
  if (a === 'Glasses' || a === 'Monocle') { g.strokeStyle = '#3a3028'; g.lineWidth = 0.9; g.beginPath(); g.arc(r * 0.5, -r * 0.1, r * 0.2, 0, TAU); g.stroke(); fill('rgba(200,230,255,.25)', () => g.arc(r * 0.5, -r * 0.1, r * 0.2, 0, TAU)); if (a === 'Glasses') line('#3a3028', 0.9, [r * 0.3, -r * 0.12, -r * 0.4, -r * 0.05]); else curve('#c8a040', 0.6, r * 0.5, r * 0.1, r * 0.4, r * 0.5, r * 0.2, r * 0.6); }
  if (a === 'Goggles') { line('#5a3a24', 1.6, [-r * 0.95, -r * 0.35, r * 0.1, -r * 0.62]); for (const x of [r * 0.2, r * 0.66]) { circ(lit('#d8a040', x - 4, x + 4), x, -r * 0.62, r * 0.25); circ(lit('#7ad0ff', x - 3, x + 3), x, -r * 0.62, r * 0.16); circ('rgba(255,255,255,.75)', x - r * 0.06, -r * 0.68, r * 0.05); } }
  if (a === 'Headband') { g.save(); g.beginPath(); g.ellipse(0, 0, r * 1.04, r * 1.02, 0, 0, TAU); g.clip(); fill(lit(ac, -r, r), () => g.rect(-r * 1.1, -r * 0.62, r * 2.2, r * 0.22)); g.restore(); line(ac, 1.2, [-r * 0.95, -r * 0.5, -r * 1.35, -r * 0.2]); }
  if (a === 'Flower') { for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; circ(ac, -r * 0.55 + Math.cos(q) * 2, -r * 0.7 + Math.sin(q) * 2, 1.6); } circ('#ffe066', -r * 0.55, -r * 0.7, 1.1); }
  if (a === 'Feather') { fill(lit(ac, -r, -r * 0.5), () => { g.moveTo(-r * 0.6, -r * 0.7); g.quadraticCurveTo(-r * 1.4, -r * 1.3, -r * 1.2, -r * 1.9); g.quadraticCurveTo(-r * 0.8, -r * 1.3, -r * 0.6, -r * 0.7); }); line(shd(ac, -0.3), 0.6, [-r * 0.6, -r * 0.7, -r * 1.15, -r * 1.8]); }
  if (a === 'Bow') { for (const s of [-1, 1]) poly(lit(ac, -r, 0), [-r * 0.45, -r * 0.92, -r * 0.45 + s * r * 0.35, -r * 1.12, -r * 0.45 + s * r * 0.35, -r * 0.72]); circ(shd(ac, -0.2), -r * 0.45, -r * 0.92, r * 0.08); }
  if (a === 'Earmuffs') { line('#5a5060', 1.4, [-r * 0.45, 0, -r * 0.2, -r * 1.05]); circ(lit(ac, -r * 0.7, -r * 0.2), -r * 0.42, r * 0.02, r * 0.3); }
  if (a === 'Bandana mask') fill(lit(ac, 0, r), () => { g.moveTo(-r * 0.3, r * 0.05); g.lineTo(r * 1.05, r * 0.02); g.quadraticCurveTo(r * 1.05, r * 0.7, r * 0.5, r * 0.85); g.lineTo(-r * 0.2, r * 0.6); g.closePath(); });
}
function accEar(F, r) {   // an earring; a Tauren wears it in the nose
  if (A.ACCESSORIES[F.look.acc] !== 'Earring') return;
  g.strokeStyle = '#ffd24a'; g.lineWidth = 1.4; g.beginPath();
  if (F.race === 'minotaur') g.arc(r * 1.32, r * 0.42, r * 0.2, -0.4, Math.PI + 0.4);
  else if (F.race === 'troll' || F.race === 'elf' || F.race === 'goblin') g.arc(-r * 0.75, r * 0.05, r * 0.12, 0, TAU);
  else g.arc(-r * 0.4, r * 0.38, r * 0.1, 0, TAU);
  g.stroke();
}
function accNeck(F) {
  const a = A.ACCESSORIES[F.look.acc], ac = F.accent;
  if (a === 'Scarf') { fill(lit(ac, -F.tw, F.tw), () => g.roundRect(-F.tw * 0.75, F.chest - 2, F.tw * 1.5, 5, 2.5)); fill(lit(ac, -F.tw, 0), () => { g.moveTo(-F.tw * 0.5, F.chest + 2); g.lineTo(-F.tw * 0.95 - F.wind * 3, F.chest + 12); g.lineTo(-F.tw * 0.45 - F.wind * 3, F.chest + 13); g.lineTo(-F.tw * 0.2, F.chest + 2); g.closePath(); }); }
  if (a === 'Necklace') { g.strokeStyle = '#c8a040'; g.lineWidth = 0.8; g.beginPath(); g.arc(0, F.chest - 1, F.tw * 0.55, 0.35, Math.PI - 0.35); g.stroke(); poly(ac, [0, F.chest + F.tw * 0.5, 2, F.chest + F.tw * 0.5 + 3, 0, F.chest + F.tw * 0.5 + 6, -2, F.chest + F.tw * 0.5 + 3]); }
}
// the starter clothes from the editor: cloth colour, style and feet
function rags(F, patch) {
  const R = A.RAGS[F.look.rags], c = R[1], dk = R[2], st = A.RAG_STYLES[F.look.ragStyle], w = F.tw, top = F.chest, bot = F.hip + 1.5, h = F.hem || 0;   // short enough that the knees show
  const body = () => { g.moveTo(-w + 1.5, top); g.lineTo(w - 1.5, top); g.quadraticCurveTo(w + 0.5, (top + bot) / 2, w + 1.5 + h * 0.5, bot); for (let i = 1; i <= 7; i++) g.lineTo(w + 1.5 + h * 0.5 - i * (2 * w + 3) / 7, bot + (i % 2 ? 2.6 : 0.4) + (i === 3 ? 1 : 0)); g.quadraticCurveTo(-w - 0.5, (top + bot) / 2, -w + 1.5, top); g.closePath(); };
  if (st === 'Open vest' || st === 'One shoulder') fill(lit(F.skin, -w, w), () => g.roundRect(-w + 1, top, 2 * w - 2, F.hip - top + 2, [5, 5, 2, 2]));   // the bare chest under it
  g.save();
  if (st === 'Open vest') { g.beginPath(); g.rect(-w * 3, top - 5, w * 2.4, 80); g.rect(w * 0.35, top - 5, w * 3, 80); g.rect(-w * 3, F.hip - 3, w * 6, 40); g.clip(); }
  if (st === 'One shoulder') { g.beginPath(); g.moveTo(-w * 2, top - 3); g.lineTo(-w * 0.2, top - 3); g.lineTo(w * 1.6, top + 11); g.lineTo(w * 2, 60); g.lineTo(-w * 2, 60); g.closePath(); g.clip(); }
  fill(lit(c, -w, w), body);
  if (st === 'Striped') { g.save(); g.beginPath(); body(); g.clip(); for (let y = top + 4; y < bot + 3; y += 5) line(rgba(dk, 0.8), 1.8, [-w * 2, y, w * 2, y]); g.restore(); }
  g.restore();
  if (st !== 'Open vest' && st !== 'One shoulder') poly(dk, [-3.2, top, 0, top + 5, 3.2, top]);   // the neck opening
  line(dk, 0.7, [-w * 0.45, top + 3, -w * 0.55, bot - 1]); line(dk, 0.7, [w * 0.35, top + 4, w * 0.45, bot]);   // folds
  for (let i = 0; i < 4; i++) line(dk, 0.6, [-w + 2 + i * w * 0.55, bot + 1, -w + 2.5 + i * w * 0.55, bot + 3.2]);   // loose threads
  line('#6a4c2c', 1.8, [-w, F.hip - 2, w, F.hip - 3]); circ('#7a5a34', w * 0.35, F.hip - 2.5, 1.6); line('#6a4c2c', 1.1, [w * 0.35, F.hip - 2, w * 0.3, F.hip + 4]); line('#6a4c2c', 1.1, [w * 0.4, F.hip - 2, w * 0.55, F.hip + 3]);   // rope belt and knot
  if (st === 'Sash') fill(lit(patch, -w, w), () => { g.moveTo(-w + 1, top + 1); g.lineTo(-w + 5, top + 1); g.lineTo(w, F.hip - 3); g.lineTo(w - 4, F.hip - 1); g.closePath(); });
  const patches = st === 'Patched' ? [[-w * 0.55, top + 8], [w * 0.15, top + 15], [-w * 0.2, bot - 6]] : st === 'Sash' ? [] : [[-w * 0.55, top + 8]];
  patches.forEach(([px, py], i) => { const pc = i ? shd(c, i === 1 ? -0.18 : 0.15) : patch; rr(lit(pc, px, px + 6), px, py, 6, 5.5, 1); g.save(); g.setLineDash([1.2, 1.2]); g.strokeStyle = shd(pc, -0.45); g.lineWidth = 0.6; g.strokeRect(px + 0.8, py + 0.8, 4.4, 3.9); g.restore(); });
}
function foot(F, far) {   // bare feet, sandals, boots or wraps (the editor's Feet), drawn at the ankle
  const B = F.K.body, R = F.R, kind = B.feet, sk = far ? shd(F.skin, -0.2) : F.skin, w = 9 * R.w;
  if (kind === 'Bare' || kind === 'Sandals') {
    const fw = 7.2 * R.w, lw = 4.2 * R.w / 2;   // a small heel, straight under the leg
    fill(lit(sk, -lw, fw), () => { g.moveTo(-lw, -3); g.lineTo(-lw, -0.6); g.quadraticCurveTo(-lw, 0.5, -lw + 1, 0.5); g.lineTo(fw - 1.2, 0.5); g.quadraticCurveTo(fw + 0.4, 0.4, fw - 0.3, -0.9); g.quadraticCurveTo(fw - 2, -1.9, lw, -3); g.closePath(); });
    for (let i = 0; i < 2; i++) line(shd(sk, -0.25), 0.45, [fw - 1.8 - i * 1.2, 0.3, fw - 1.6 - i * 1.2, -0.5]);   // toe lines
    if (kind === 'Sandals') { rr(far ? '#4a3020' : '#6b4a30', -2.4 * R.w, -0.1, 7.2 * R.w + 0.8, 1.2, 0.6); line(far ? '#4a3020' : '#6b4a30', 0.8, [0, -0.1, 1.6, -2.6, 3.2, -0.1]); }
    return;
  }
  if (kind === 'Wraps') { rr(lit(far ? '#a89070' : '#c8b090', -3, 7), -2.4 * R.w, -4.2, 7.6 * R.w + 0.6, 4.7, [1.5, 3, 1.5, 1]); for (let i = 0; i < 3; i++) line(far ? '#8a7458' : '#a89070', 0.7, [-2 + i * 2.8, -4, -0.6 + i * 2.8, 0.8]); return; }
  const bc = far ? shd(B.boots, -0.2) : B.boots;
  rr(lit(bc, -3, 7), -2.5 * R.w, -4.8, 7.8 * R.w + 1, 5.3, [1.5, 3, 1.5, 1]); line(shd(bc, 0.3), 1, [-2 * R.w, -4.3, 4.5 * R.w, -4.3]); line(shd(bc, -0.35), 1, [-2.3 * R.w, 0.3, 7.2 * R.w, 0.3]);
}

// ───────────── classes: the outfit, the weapon and one thing that shows the class from far away ─────────────
const KIT = {
  warrior: {
    body: { col: '#9aa4b0', trim: '#d0453a', legs: '#5a5f68', boots: '#3a3230' },
    back(F) { shield(F, -F.sw * 0.9, F.chest + 12, 8.5, '#8a2a22', '#c8ccd2', 'stripe'); },
    torso(F) { plate(F); tabard(F, '#b8342a', '#e8c070'); },
    shoulders(F) { pauldron(F, '#aab4c0', true); },
    head(F, r) { helm(F, r, '#aab4c0', 'horns'); },
    helm: true,
    grip: 'blade', weapon(F) { sword(F, 6, 0, 0, 26, '#dfe6ee'); },
  },
  paladin: {
    body: { col: '#dfe3ea', trim: '#f5c542', legs: '#9aa0aa', boots: '#6a5a40' },
    back(F) { shield(F, -F.sw * 0.9, F.chest + 12, 9, '#f2f2ea', '#f5c542', 'sun'); },
    torso(F) { plate(F, '#f5c542'); tabard(F, '#f6f2e6', '#f5c542', 'sun'); },
    shoulders(F) { pauldron(F, '#e8ecf2', false, '#f5c542'); },
    head(F, r) { helm(F, r, '#e8ecf2', 'wings', '#f5c542'); },
    helm: true,
    grip: 'blade', weapon(F) { hammer(F, 0, 0, 0); },
    aura: '#ffe58a',
  },
  hunter: {
    body: { col: '#7a5a3a', trim: '#4caf50', legs: '#4a3a2a', boots: '#3a2a1c' },
    back(F) { quiver(F); cloak(F, '#2f6a32'); },
    torso(F) { leather(F, '#7a5a3a', '#3f8a3e'); fur(F, '#c8b090'); },
    shoulders(F) {},
    head(F, r) { hood(F, r, '#3b7c3c', true); },
    hood: '#3b7c3c',
    grip: 'bow', weapon(F) { bow(F); },
  },
  rogue: {
    body: { col: '#3a3448', trim: '#8d7fa8', legs: '#2a2636', boots: '#1e1a26' },
    back(F) {},
    off(F) { dagger(F, 4, 0, 0, '#cfd4e0'); },   // a second dagger in the far hand, held point down
    torso(F) { leather(F, '#3a3448', '#8d7fa8'); straps(F, '#5a4a3a'); },
    shoulders(F) {},
    head(F, r) { hood(F, r, '#2e2a3c', false); mask(F, r, '#5a4f78'); },
    hood: '#2e2a3c',
    grip: 'stab', weapon(F) { dagger(F, 4, 0, 0, '#e6ebf5'); },
  },
  priest: {
    body: { col: '#f2f0ea', trim: '#e8c35a', legs: '#f2f0ea', boots: '#c8b88a', robe: true },
    back(F) {},
    torso(F) { robe(F, '#f4f2ec', '#e8c35a'); stole(F, '#e8c35a'); },
    shoulders(F) {},
    head(F, r) { cowl(F, r, '#f4f2ec', '#e8c35a'); },
    hood: '#f4f2ec',
    grip: 'staff', weapon(F) { staff(F, 0, 0, '#d8c8a0', 'halo'); },
    aura: '#fff6c8',
  },
  shaman: {
    body: { col: '#4a6a72', trim: '#2bb3a3', legs: '#3a4a50', boots: '#3a2a20' },
    back(F) {},
    torso(F) { mail(F, '#5a7a82'); necklace(F); },
    shoulders(F) { furMantle(F, '#8a7a60'); },
    head(F, r) { wolfHelm(F, r); },
    hood: '#9a8a72',
    grip: 'staff', weapon(F) { totemStaff(F); },
    aura: '#7af0ff',
  },
  mage: {
    body: { col: '#2f5fa8', trim: '#4aa3ff', legs: '#24467a', boots: '#2a2440', robe: true },
    back(F) { cape(F, '#1f3f7a', '#4aa3ff'); },
    torso(F) { robe(F, '#2f5fa8', '#9ad0ff', 'runes'); collar(F, '#4aa3ff'); },
    shoulders(F) {},
    head(F, r) { circlet(F, r, '#9ad0ff'); },
    grip: 'staff', weapon(F) { staff(F, 0, 0, '#6a4a8a', 'crystal'); }, fx(F) { orb(F, '#7ad0ff'); },
    aura: '#7ac8ff',
  },
  warlock: {
    body: { col: '#3a2448', trim: '#a05cd6', legs: '#2a1a34', boots: '#1e1424', robe: true },
    back(F) { tome(F); },
    torso(F) { robe(F, '#3a2448', '#a05cd6', 'tatters'); },
    shoulders(F) { spikes(F, '#2a2030'); },
    head(F, r) { hood(F, r, '#2a1a36', false, true); },
    hood: '#2a1a36',
    grip: 'flame', weapon(F) {}, fx(F) { felFlame(F); },
    aura: '#8aff5a',
  },
  druid: {
    body: { col: '#6a5038', trim: '#a3c644', legs: '#4a3a28', boots: '#3a2a1c' },
    back(F) { mossCape(F); },
    torso(F) { leather(F, '#6a5038', '#7a9a3a'); leaves(F); },
    shoulders(F) {},
    head(F, r) { antlers(F, r); },
    grip: 'staff', weapon(F) { staff(F, 0, 0, '#7a5a38', 'sprout'); },
    aura: '#c8ff7a',
  },
};

// the parts the kits share
function plate(F, trim) {
  fill(lit(F.K.body.col, -F.tw, F.tw), () => g.roundRect(-F.tw, F.chest, F.tw * 2, F.hip - F.chest + 2, [6, 6, 3, 3]));
  line(shd(F.K.body.col, 0.3), 1.2, [-F.tw * 0.55, F.chest + 3, -F.tw * 0.55, F.hip - 3]);
  if (trim) line(trim, 1.6, [-F.tw + 1, F.chest + 1, F.tw - 1, F.chest + 1]);
  rr('#4a3426', -F.tw, F.hip - 3, F.tw * 2, 4, 1); rr('#e8c070', -2.5, F.hip - 3.5, 5, 5, 1);   // belt and buckle
}
function tabard(F, c, trim, sign) {
  const w = F.tw * 0.55;
  poly(lit(c, -w, w), [-w, F.chest + 6, w, F.chest + 6, w * 0.9, F.hip + 4, 0, F.hip + 7, -w * 0.9, F.hip + 4]);
  line(trim, 1, [-w, F.chest + 6, w, F.chest + 6]);
  if (sign === 'sun') { const y = (F.chest + F.hip) / 2 + 2; circ(trim, 0, y, 3); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(trim, 0.9, [Math.cos(a) * 4, y + Math.sin(a) * 4, Math.cos(a) * 6, y + Math.sin(a) * 6]); } }
}
function pauldron(F, c, spiked, trim) {
  for (const [x, k] of [[-F.sw * 0.7, -0.22], [F.sw * 0.55, 0]]) {
    const cc = shd(c, k), y = F.chest + 1;
    fill(lit(cc, x - 8, x + 8, y - 8, y + 4), () => { g.ellipse(x, y, 8.5 * F.R.w, 6.5, 0, Math.PI, 0); g.lineTo(x + 8.5 * F.R.w, y + 2); g.lineTo(x - 8.5 * F.R.w, y + 2); });
    line(shd(cc, -0.3), 1, [x - 8 * F.R.w, y + 2, x + 8 * F.R.w, y + 2]);
    if (trim) line(trim, 1.5, [x - 7.5 * F.R.w, y + 1, x + 7.5 * F.R.w, y + 1]);
    for (const dx of [-4, 0, 4]) circ(shd(cc, 0.35), x + dx * F.R.w, y - 2, 0.9);
    if (spiked) for (const dx of [-3, 3]) poly(shd(cc, 0.2), [x + dx * F.R.w - 1.5, y - 5, x + dx * F.R.w * 1.6, y - 11, x + dx * F.R.w + 1.5, y - 5]);
  }
}
function helm(F, r, c, deco, trim) {
  fill(lit(c, -r, r), () => { g.moveTo(-r * 1.02, r * 0.15); g.quadraticCurveTo(-r * 1.1, -r * 1.2, 0, -r * 1.12); g.quadraticCurveTo(r * 1.05, -r * 1.1, r * 1.0, -r * 0.2); g.lineTo(r * 0.35, -r * 0.25); g.lineTo(r * 0.3, r * 0.15); g.closePath(); });
  rr(shd(c, -0.15), r * 0.2, -r * 0.3, r * 0.16, r * 0.75, 1);   // nose guard
  line(trim || shd(c, -0.3), 1.4, [-r * 1.0, -r * 0.2, r * 0.95, -r * 0.25]);
  line(shd(c, 0.35), 1, [-r * 0.6, -r * 0.85, -r * 0.2, -r * 1.05]);
  if (deco === 'horns') for (const [x, k] of [[-r * 0.55, -0.2], [r * 0.45, 0]]) fill(lit(shd('#efe6cc', k), x - 4, x + 6), () => { g.moveTo(x - 2.5, -r * 0.8); g.quadraticCurveTo(x - 2, -r * 1.7, x + r * 0.55, -r * 1.85); g.quadraticCurveTo(x + 1, -r * 1.4, x + 3, -r * 0.85); g.closePath(); });
  if (deco === 'wings') for (const [x, s, k] of [[-r * 0.85, -1, -0.2], [r * 0.6, 1, 0]]) { fill(lit(shd('#fffdf2', k), x - 6, x + 6), () => { g.moveTo(x, -r * 0.45); g.quadraticCurveTo(x - s * 2 - 6, -r * 1.3, x - s * 2 - 10, -r * 1.75); g.quadraticCurveTo(x + s * 2, -r * 1.25, x + s * 3, -r * 0.5); g.closePath(); }); line(trim, 0.9, [x, -r * 0.55, x - s * 2 - 7, -r * 1.45]); }
}
function shield(F, x, y, r, face, rim, deco) {
  circ(shd(rim, -0.35), x + 0.8, y + 0.8, r + 1.4); circ(lit(face, x - r, x + r), x, y, r); g.strokeStyle = rim; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  if (deco === 'stripe') { g.save(); g.beginPath(); g.arc(x, y, r - 1, 0, TAU); g.clip(); poly(rim, [x - 3, y - r, x + 3, y - r, x + 3, y + r, x - 3, y + r]); g.restore(); }
  if (deco === 'sun') { circ(rim, x, y, r * 0.3); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(rim, 1.2, [x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7]); } }
  circ(shd(rim, 0.3), x, y, 1.6);
}
function sword(F, x, y, a, len, blade) {
  g.save(); g.translate(x, y); g.rotate(a);
  poly(lit(blade, 0, 4, 0, 0), [-2, -3, len, -2.2, len + 4, 0, len, 2.2, -2, 3]); line('rgba(255,255,255,.7)', 0.8, [0, -1, len, -0.6]);
  rr('#c8a040', -3, -6, 3, 12, 1); rr('#5a3a24', -10, -1.8, 7.5, 3.6, 1); circ('#e8c060', -11, 0, 2.2);
  g.restore();
}
function hammer(F, x, y, a) {
  g.save(); g.translate(x, y); g.rotate(a);
  line('#7a5a3a', 2.6, [-8, 0, 20, 0]); line('#c8a040', 1.4, [8, 0, 12, 0]);
  glow('#ffe58a', 22, 0, 12, 0.55);
  rr(lit('#f2f0e8', 16, 28), 16, -6.5, 11, 13, 2); rr('#f5c542', 16, -1.2, 11, 2.4, 1); star('#fff6c8', 21.5, 0, 3);
  g.restore();
}
function quiver(F) { const x = -F.sw * 0.55, y = F.chest - 2; g.save(); g.translate(x, y); g.rotate(-0.45); rr(lit('#6a4428', -3, 3), -3.2, -2, 6.4, 20, 2); rr('#4caf50', -3.4, 3, 6.8, 1.6, 0.5); for (let i = 0; i < 3; i++) { line('#c8b090', 1, [-1.5 + i * 1.5, -2, -1.5 + i * 1.5, -7]); poly('#e8e8e8', [-1.5 + i * 1.5, -10, -3 + i * 1.5, -6.5, i * 1.5, -6.5]); } g.restore(); }
function cloak(F, c) { fill(lit(c, -F.sw, F.sw * 0.3), () => { g.moveTo(-F.sw * 0.8, F.chest - 1); g.quadraticCurveTo(-F.sw * 1.6 + wv(F) * 0.5, (F.chest + F.hip) / 2 + 6, -F.sw * 1.15 + wv(F), F.hip + 10); for (let i = 0; i < 4; i++) g.lineTo(-F.sw * 1.15 + wv(F) * (1 - i / 4) + i * 4 + 2, F.hip + 6 + (i % 2) * 3); g.lineTo(F.sw * 0.1, F.hip + 2); g.closePath(); }); }
function leather(F, c, trim) {
  fill(lit(c, -F.tw, F.tw), () => g.roundRect(-F.tw, F.chest, F.tw * 2, F.hip - F.chest + 4, [5, 5, 3, 3]));
  for (const y of [0.35, 0.65]) line(shd(c, -0.25), 0.8, [-F.tw + 2, F.chest + (F.hip - F.chest) * y, F.tw - 2, F.chest + (F.hip - F.chest) * y]);
  for (let i = 0; i < 4; i++) circ(shd(c, 0.35), 0, F.chest + 4 + i * (F.hip - F.chest - 6) / 3, 0.8);
  rr('#3a2418', -F.tw, F.hip - 2, F.tw * 2, 3.5, 1); rr(trim, -2, F.hip - 2.5, 4, 4.5, 1);
}
function fur(F, c) { for (let i = 0; i < 7; i++) { const x = -F.sw * 0.85 + i * F.sw * 0.27; ell(lit(c, x - 3, x + 3), x, F.chest + 1 + Math.sin(i * 2) * 0.8, 3.4, 2.8); } }
function straps(F, c) { line(c, 2, [-F.tw + 1, F.chest + 2, F.tw - 1, F.hip - 4]); for (let i = 0; i < 3; i++) rr('#5a4a3a', -F.tw + 3 + i * 5, F.hip - 1, 3.5, 4, 1); }
function hoodBack(F, r, c) { fill(lit(shd(c, -0.2), -r * 1.4, r * 0.5), () => { g.moveTo(-r * 0.2, -r * 0.9); g.quadraticCurveTo(-r * 1.5, -r * 0.6, -r * 1.25, r * 1.35); g.lineTo(r * 0.6, r * 1.2); g.closePath(); }); }
function hoodFront(F, r, c, o = {}) {
  const hole = () => g.ellipse(r * 0.46, r * 0.14, r * 0.66, r * 0.8, -0.1, 0, TAU);
  g.save(); g.beginPath(); g.rect(-r * 3, -r * 3, r * 6, r * 6); hole(); g.clip('evenodd');
  fill(lit(c, -r * 1.2, r * 1.1, -r, r), () => { if (o.point) { g.moveTo(r * 0.9, -r * 0.4); g.quadraticCurveTo(r * 0.7, -r * 1.2, -r * 0.1, -r * 1.25); g.lineTo(-r * 0.55, -r * 1.85); g.quadraticCurveTo(-r * 0.75, -r * 1.2, -r * 1.2, -r * 0.6); g.quadraticCurveTo(-r * 1.35, r * 0.5, -r * 0.7, r * 1.15); g.lineTo(r * 0.75, r * 1.0); g.closePath(); } else g.ellipse(-r * 0.08, -r * 0.06, r * 1.12, r * 1.1, 0, 0, TAU); });
  line(shd(c, 0.22), 1, [-r * 0.9, -r * 0.55, -r * 0.35, -r * 1.0]);
  g.restore();
  g.save(); g.beginPath(); hole(); g.clip();   // shadow under the rim
  const sh = g.createLinearGradient(0, -r * 0.7, 0, o.dark ? r * 0.9 : r * 0.1); sh.addColorStop(0, 'rgba(10,6,18,.75)'); sh.addColorStop(1, 'rgba(10,6,18,0)'); g.fillStyle = sh; g.fillRect(-r, -r * 1.2, r * 3, r * 2.4);
  g.restore();
  g.strokeStyle = o.trim || shd(c, -0.3); g.lineWidth = o.trim ? 1.4 : 1; g.beginPath(); g.ellipse(r * 0.46, r * 0.14, r * 0.66, r * 0.8, -0.1, -2.3, 1.4); g.stroke();
}
function hood(F, r, c, open, horned) {
  hoodFront(F, r, c, { dark: !open });
  if (horned) for (const [x, k] of [[-r * 0.7, -0.25], [-r * 0.1, 0]]) fill(lit(shd('#3a2a36', k), x - 4, x + 8), () => { g.moveTo(x - 2.5, -r * 1.05); g.quadraticCurveTo(x - r * 0.4, -r * 1.95, x + r * 0.5, -r * 1.95); g.quadraticCurveTo(x, -r * 1.55, x + 3, -r * 1.1); g.closePath(); });
}
function mask(F, r, c) {
  fill(lit(c, 0, r), () => { g.moveTo(r * 0.1, r * 0.05); g.lineTo(r * 1.08, -r * 0.02); g.quadraticCurveTo(r * 1.1, r * 0.6, r * 0.5, r * 0.7); g.lineTo(r * 0.1, r * 0.6); g.closePath(); });
  const t = F.t; fill(lit(c, -r, 0), () => { g.moveTo(-r * 0.2, r * 0.5); g.quadraticCurveTo(-r * 1.2, r * 0.8 + Math.sin(t * 3) * 2, -r * 2.1, r * 0.3 + Math.sin(t * 3 + 1) * 3); g.lineTo(-r * 1.9, r * 0.9); g.quadraticCurveTo(-r * 1.1, r * 1.2, -r * 0.1, r * 0.8); g.closePath(); });   // the trailing scarf
  ell('#e8e0ff', r * 0.5, -r * 0.12, r * 0.15, r * 0.06);   // narrowed eyes in the shadow
}
function dagger(F, x, y, a, blade) { g.save(); g.translate(x, y); g.rotate(a); poly(lit(blade, 0, 3, 0, 0), [0, -2, 13, 0, 0, 2]); rr('#8d7fa8', -1.5, -3.5, 2, 7, 1); rr('#2a2030', -6, -1.3, 4.5, 2.6, 1); circ('#c8a0ff', -6.5, 0, 1.3); g.restore(); }
function robe(F, c, trim, deco) {
  const w = F.tw, bot = -3.2;
  const sw = F.hem || 0;
  fill(lit(c, -w * 1.3, w * 1.3), () => { g.moveTo(-w, F.chest); g.lineTo(w, F.chest); g.quadraticCurveTo(w * 1.15, F.hip, w * 1.45 + sw, bot); g.lineTo(-w * 1.45 + sw * 0.5, bot); g.quadraticCurveTo(-w * 1.15, F.hip, -w, F.chest); });
  line(shd(c, -0.2), 0.9, [-w * 0.3, F.hip, -w * 0.5, bot]); line(shd(c, -0.2), 0.9, [w * 0.4, F.hip, w * 0.6, bot]);
  line(trim, 1.8, [-w * 1.42, bot - 1, w * 1.42, bot - 1]);
  if (deco === 'runes') for (let i = 0; i < 4; i++) { const x = -w * 1.05 + i * w * 0.7, y = bot - 4.5; g.save(); g.globalAlpha *= 0.8 + 0.2 * Math.sin(F.t * 3 + i); glow(trim, x, y, 3.5, 0.5); line(trim, 0.8, [x - 1.2, y + 1.5, x, y - 1.5, x + 1.2, y + 1.5]); g.restore(); }
  if (deco === 'tatters') for (let i = 0; i < 6; i++) poly(shd(c, -0.1), [-w * 1.45 + i * w * 0.5, bot, -w * 1.2 + i * w * 0.5, bot + 2.5, -w * 0.95 + i * w * 0.5, bot]);
  rr(shd(trim, -0.2), -w, F.hip - 2, w * 2, 3, 1);
}
function stole(F, c) { for (const x of [-F.tw * 0.35, F.tw * 0.35]) { rr(lit(c, x - 2, x + 2), x - 1.8, F.chest, 3.6, F.hip - F.chest + 12, 1); } circ('#fff6c8', F.tw * 0.35, F.chest + 8, 1.4); }
function cowl(F, r, c, trim) { hoodFront(F, r, c, { point: true, trim }); star(trim, -r * 0.5, -r * 1.3, r * 0.2); }
function mail(F, c) {
  fill(lit(c, -F.tw, F.tw), () => g.roundRect(-F.tw, F.chest, F.tw * 2, F.hip - F.chest + 3, [5, 5, 3, 3]));
  g.save(); g.beginPath(); g.roundRect(-F.tw, F.chest, F.tw * 2, F.hip - F.chest + 3, 4); g.clip();
  for (let y = F.chest + 2; y < F.hip + 3; y += 2.6) for (let x = -F.tw + ((y * 7) % 2.6); x < F.tw; x += 2.6) { g.strokeStyle = shd(c, -0.25); g.lineWidth = 0.6; g.beginPath(); g.arc(x, y, 1.1, Math.PI, 0); g.stroke(); }
  g.restore();
  rr('#4a3020', -F.tw, F.hip - 2, F.tw * 2, 3.5, 1); rr('#2bb3a3', -2, F.hip - 2.5, 4, 4.5, 1);
}
function necklace(F) { g.strokeStyle = '#3a2a1c'; g.lineWidth = 0.8; g.beginPath(); g.arc(0, F.chest - 1, F.tw * 0.6, 0.3, Math.PI - 0.3); g.stroke(); for (let i = 0; i < 5; i++) { const a = 0.45 + i * 0.55; const x = Math.cos(a) * F.tw * 0.6, y = F.chest - 1 + Math.sin(a) * F.tw * 0.6; poly('#f2ead0', [x - 1, y, x + 1, y, x, y + 3.5]); } }
function furMantle(F, c) { for (let i = 0; i < 9; i++) { const x = -F.sw * 1.0 + i * F.sw * 0.25, y = F.chest + 1 + Math.abs(i - 4) * 0.4; poly(lit(c, x - 3, x + 3), [x - 3.5, y - 2.5, x, y - 4.5, x + 3.5, y - 2.5, x + 1.5, y + 4, x - 1.5, y + 3]); } }
function wolfHelm(F, r) {   // a wolf's head worn as a hood: the snout over the brow, ears up, teeth along the rim
  const c = '#9a8a72';
  hoodFront(F, r, c);
  for (const [x, k] of [[-r * 0.75, -0.2], [-r * 0.15, 0]]) poly(lit(shd(c, k), x - 3, x + 3), [x - 3.5, -r * 1.0, x - 0.5, -r * 1.7, x + 3.5, -r * 1.05]);
  fill(lit(c, 0, r * 1.4, -r, 0), () => { g.moveTo(-r * 0.1, -r * 1.15); g.quadraticCurveTo(r * 0.9, -r * 1.15, r * 1.4, -r * 0.72); g.lineTo(r * 1.3, -r * 0.5); g.quadraticCurveTo(r * 0.8, -r * 0.55, r * 0.2, -r * 0.6); g.closePath(); });
  ell('#2a2020', r * 1.36, -r * 0.68, r * 0.09, r * 0.07);
  for (let i = 0; i < 4; i++) poly('#f2ead0', [r * (0.35 + i * 0.25), -r * 0.56, r * (0.45 + i * 0.25), -r * 0.4, r * (0.55 + i * 0.25), -r * 0.56]);
  circ('#7af0ff', r * 0.65, -r * 0.88, 1.1);
  for (const [x, y] of [[r * 0.25, r * 0.2], [r * 0.35, r * 0.45]]) line('#2bb3a3', 1, [x, y, x + r * 0.25, y]);   // teal paint on the cheek
}
function totemStaff(F) {
  const x = 0, y0 = Math.max(14, (F.reach || 0) - 1.5), top = -30;
  line(shd('#6a4a2a', -0.3), 3.2, [x + 0.5, y0, x + 0.5, top]); line('#7a5a32', 2.4, [x, y0, x, top]);
  rr(lit('#2bb3a3', x - 5, x + 5), x - 4.5, top - 8, 9, 9, 2); rr(lit('#c8503a', x - 4, x + 4), x - 4, top - 15, 8, 7, 2);   // carved totem heads
  circ(EYE, x + 2, top - 4.5, 0.9); circ(EYE, x + 2, top - 12, 0.9);
  for (const s of [-1, 1]) poly('#e8dcc0', [x, top - 13, x + s * 8, top - 19, x + s * 3, top - 11]);
  const k = 0.5 + 0.5 * Math.sin(F.t * 9); g.save(); g.globalAlpha *= k; glow('#7af0ff', x, top - 10, 13, 0.5);
  line('#dffaff', 1, [x + 5, top - 16, x + 9, top - 12, x + 7, top - 9, x + 12, top - 4]); g.restore();
}
const wv = F => -F.wind * 5 - Math.sin(F.t * 8) * F.wind * 1.5;   // how far a cape's tail blows back
function cape(F, c, trim) { fill(lit(c, -F.sw * 1.4, F.sw * 0.5), () => { g.moveTo(-F.sw * 0.9, F.chest - 2); g.quadraticCurveTo(-F.sw * 1.7, F.hip, -F.sw * 1.35 - Math.sin(F.t * 2) * 1.5 + wv(F), -2); g.lineTo(F.sw * 0.2, -2); g.lineTo(F.sw * 0.3, F.chest); g.closePath(); }); line(trim, 1.2, [-F.sw * 1.35 - Math.sin(F.t * 2) * 1.5 + wv(F), -2, F.sw * 0.2, -2]); }
function collar(F, c) { for (const [x, s, k] of [[-F.tw * 0.75, -1, -0.25], [F.tw * 0.6, 1, 0]]) poly(lit(shd(c, k), x - 4, x + 4), [x - 3, F.chest + 2, x + s * 2, F.chest - 9, x + 3, F.chest + 2]); }
function circlet(F, r, c) { line(c, 1.2, [-r * 0.95, -r * 0.55, r * 0.9, -r * 0.62]); glow(c, r * 0.6, -r * 0.65, 4, 0.8); poly('#e8f6ff', [r * 0.6, -r * 0.85, r * 0.72, -r * 0.62, r * 0.6, -r * 0.42, r * 0.48, -r * 0.62]); }
function orb(F, c) { const x = F.hx + 10, y = F.hy - 22 + Math.sin(F.t * 2.4) * 2; glow(c, x, y, 9, 0.6); circ(lit('#dff4ff', x - 3, x + 3), x, y, 2.6); for (let i = 0; i < 3; i++) { const a = F.t * 2 + i * TAU / 3; circ('#bfe6ff', x + Math.cos(a) * 5.5, y + Math.sin(a) * 2.5, 0.8); } }
function staff(F, x, y, wood, top) {
  const y0 = y + Math.max(14, (F.reach || 0) - 1.5), y1 = y - 28;
  line(shd(wood, -0.3), 2.8, [x + 0.5, y0, x + 1.5, y1]); line(wood, 2, [x, y0, x + 1, y1]);
  if (top === 'crystal') { g.save(); g.translate(x + 1, y1 - 5); glow('#7ac8ff', 0, 0, 10, 0.6); poly(lit('#bfe6ff', -3, 3), [0, -7, 3.5, 0, 0, 6, -3.5, 0]); line(shd(wood, 0.2), 1.2, [-3.5, 4, 0, 1, 3.5, 4]); g.restore(); }
  if (top === 'halo') { glow('#fff6c8', x + 1, y1 - 6, 12, 0.6); g.strokeStyle = '#ffe58a'; g.lineWidth = 1.8; g.beginPath(); g.arc(x + 1, y1 - 6, 5, 0, TAU); g.stroke(); star('#fffbe8', x + 1, y1 - 6, 3.2); }
  if (top === 'sprout') { g.save(); g.translate(x + 1, y1); curve(wood, 1.6, 0, 0, -4, -6, -2, -10); curve(wood, 1.4, 0, 0, 5, -4, 4, -9); for (const [lx, ly, a] of [[-5, -7, -0.8], [5, -6, 0.6], [0, -11, 0]]) ell(lit('#7ac83a', lx - 2, lx + 2), lx, ly, 3.2, 1.5, a); glow('#c8ff7a', 0, -6, 7, 0.55); circ('#f0ffb0', 0, -6, 1.6); g.restore(); }
}
function spikes(F, c) { for (const [x, k] of [[-F.sw * 0.7, -0.2], [F.sw * 0.55, 0]]) { const y = F.chest + 1; fill(lit(shd(c, k), x - 7, x + 7), () => { g.ellipse(x, y, 7.5 * F.R.w, 5.5, 0, Math.PI, 0); g.closePath(); }); for (const dx of [-4, 0, 4]) poly('#cfc8d8', [x + dx - 1.4, y - 4, x + dx + dx * 0.4, y - 10, x + dx + 1.4, y - 4]); } }
function tome(F) { const x = -F.tw - 1, y = F.hip + 1; line('#6a6a72', 0.8, [x + 2, y - 4, x + 3, y]); rr(lit('#5a2a6a', x - 4, x + 4), x - 4, y, 8, 9, 1); rr('#c8b070', x - 3, y + 1, 1.3, 7, 0.5); circ('#8aff5a', x + 1, y + 4.5, 1.2); }
function felFlame(F) {   // over the open palm, bigger as the spell goes off
  const x = F.hx + 1, y = F.hy - 3, t = F.t, k = (F.small ? 0.7 : 1) + F.k * 0.6;
  g.save(); g.translate(x, y); g.scale(k, k); g.translate(-x, -y);
  glow('#8aff5a', x, y - 4, 13, 0.65);
  for (let i = 0; i < 3; i++) { const k = 1 - i * 0.28, ph = Math.sin(t * 8 + i * 2) * 1.5; fill(i ? (i === 1 ? '#8aff5a' : '#e8ffc8') : '#3fbf2a', () => { g.moveTo(x - 5 * k, y); g.quadraticCurveTo(x - 6 * k, y - 8 * k, x + ph, y - 15 * k); g.quadraticCurveTo(x + 6 * k, y - 7 * k, x + 5 * k, y); g.quadraticCurveTo(x, y + 3 * k, x - 5 * k, y); }); }
  { const ga = g.globalAlpha; for (let i = 0; i < 3; i++) { const p = (t * 0.8 + i / 3) % 1; g.globalAlpha = ga * (1 - p); circ('#b4ff8a', x + Math.sin(i * 3 + t * 3) * 4, y - 12 - p * 12, 0.9); } g.globalAlpha = ga; }
  g.restore();
}
function mossCape(F) {
  fill(lit('#4a6a2a', -F.sw * 1.3, F.sw * 0.3), () => { g.moveTo(-F.sw * 0.8, F.chest - 1); g.quadraticCurveTo(-F.sw * 1.55 + wv(F) * 0.5, F.hip, -F.sw * 1.2 + wv(F), F.hip + 8); for (let i = 0; i < 5; i++) g.lineTo(-F.sw * 1.2 + wv(F) * (1 - i / 5) + i * 3.5 + 1.5, F.hip + 5 + (i % 2) * 4); g.lineTo(F.sw * 0.1, F.hip); g.closePath(); });
  for (let i = 0; i < 5; i++) ell(lit('#7aa83a', -3, 3), -F.sw * (0.9 + (i % 3) * 0.15), F.chest + 4 + i * 4, 2.4, 1.2, 0.6 * (i % 2 ? 1 : -1));
}
function leaves(F) { for (let i = 0; i < 5; i++) { const x = -F.sw * 0.8 + i * F.sw * 0.4, y = F.chest + 0.5; ell(lit(i % 2 ? '#8ac040' : '#6a9a30', x - 3, x + 3), x, y, 3.6, 1.8, i % 2 ? 0.5 : -0.5); } line('#5a8a28', 1, [-F.tw + 1, F.hip + 1, F.tw - 1, F.hip - 2]); }
function antlers(F, r) {
  const wood = '#8a6a48';
  for (const [x, s, k] of [[-r * 0.45, -1, -0.2], [r * 0.15, 1, 0]]) {
    const c = shd(wood, k); curve(c, 2, x, -r * 0.8, x + s * 2, -r * 1.5, x + s * 6, -r * 2.0); curve(c, 1.5, x + s * 1.5, -r * 1.35, x + s * 6, -r * 1.45, x + s * 8, -r * 1.65); curve(c, 1.3, x + s * 3.5, -r * 1.75, x + s * 1.5, -r * 2.15, x + s * 1, -r * 2.35);
  }
  for (let i = 0; i < 6; i++) { const x = -r * 0.9 + i * r * 0.33, y = -r * 0.72 - Math.sin(i / 5 * Math.PI) * r * 0.25; ell(lit(i % 2 ? '#8ac040' : '#5f9a2a', x - 3, x + 3), x, y, 3.2, 1.6, (i - 2.5) * 0.25); }
  circ('#ff7ab0', r * 0.35, -r * 0.92, 1.4); circ('#fff', r * 0.35, -r * 0.92, 0.5);
}
function bow(F) {   // grip at 0, 0; the string is pulled back by F.draw
  const x = -4, y = 0, d = F.draw || 0, nx = x - 2 - d;
  g.strokeStyle = shd('#6a4428', -0.3); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - 2, y - 20); g.quadraticCurveTo(x + 10, y, x - 2, y + 20); g.stroke();
  g.strokeStyle = '#8a5a30'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - 2, y - 20); g.quadraticCurveTo(x + 10, y, x - 2, y + 20); g.stroke();
  rr(F.plain ? '#c8b090' : '#4caf50', x + 1.5, y - 2.5, 3, 5, 1);
  line('rgba(240,240,230,.85)', 0.6, d > 0.3 ? [x - 2, y - 20, nx, y, x - 2, y + 20] : [x - 2 + Math.sin(F.t * 60) * F.twang, y - 20, x - 2, y + 20]);
  if (d > 4) { line('#c8a070', 1.1, [nx, y, nx + 26, y]); poly('#dfe6ee', [nx + 30, y, nx + 25, y - 2, nx + 25, y + 2]); poly('#4caf50', [nx, y, nx + 4, y - 2.2, nx + 5, y]); poly('#3f8a3e', [nx, y, nx + 4, y + 2.2, nx + 5, y]); }
}

// ───────────── the skeleton: every arm and leg has a joint, so hands, feet and what they hold stay attached ─────────────
// A limb angle of 0 hangs straight down; more swings it forward (the hero faces right).
const dirA = a => [Math.sin(a), Math.cos(a)];
const mix = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// the near arm for each grip: [shoulder swing, elbow bend, wrist turn], standing and at the moment of the hit
const GRIP = {
  blade: { idle: [0.2, 0.8, 0.15], hit: [1.25, 0.2, 1.85] },     // sword, hammer: raised, then chopped forward and down
  stab:  { idle: [0.2, 0.85, 0.4], hit: [1.4, 0.0, 1.57] },    // dagger: a straight thrust
  staff: { idle: [0.15, 0.7, 0], hit: [1.0, 0.4, 0] },         // staff upright, then pushed forward and tipped
  bow:   { idle: [0.1, 0.45, 0], hit: [1.45, 0.0, 0] },         // bow held low, then out at arm's length
  flame: { idle: [0.25, 1.15, 0], hit: [1.35, 0.05, 0] },        // palm up, then thrown forward
};
function hand(x, y, th, col, open) {   // th: the way the forearm points. A fist closes round a grip; an open hand spreads its fingers
  g.save(); g.translate(x, y); g.rotate(th);
  if (open) {
    ell(lit(col, -3, 3, -3, 3), 0.6, 0, 3, 2.7);
    for (let i = 0; i < 3; i++) line(col, 1.35, [2.6, (i - 1) * 1.35, 5.2, (i - 1) * 1.9]);
    line(shd(col, -0.12), 1.35, [0.6, -2.3, 2.6, -3.9]);
  } else {
    rr(lit(col, -3, 3, -3, 3), -2.4, -3, 5.4, 6, 2.2);
    line(shd(col, -0.32), 0.7, [1.7, -2.3, 1.7, 2.3]);
    ell(shd(col, 0.14), -0.4, -2.7, 2, 1.3, 0.25);   // the thumb wrapped over the grip
  }
  g.restore();
}
function ik(sx, sy, tx, ty, u, f) {   // the shoulder and elbow angles that put the hand on (tx, ty), elbow down
  const dx = tx - sx, dy = ty - sy, d = clamp(Math.hypot(dx, dy), Math.abs(u - f) + 0.01, u + f - 0.01);
  const base = Math.atan2(dy, dx), k = Math.acos(clamp((u * u + d * d - f * f) / (2 * u * d), -1, 1));
  const t1 = base + k, ex = sx + Math.cos(t1) * u, ey = sy + Math.sin(t1) * u, t2 = Math.atan2(ty - ey, tx - ex);
  return [Math.PI / 2 - t1, (Math.PI / 2 - t2) - (Math.PI / 2 - t1)];
}
function fk(F, sx, sy, a1, bend) {   // where the elbow and hand end up, without drawing
  const [ux, uy] = dirA(a1), ex = sx + ux * F.ua, ey = sy + uy * F.ua, [fx, fy] = dirA(a1 + bend);
  return { ex, ey, fx, fy, hx: ex + fx * F.fa, hy: ey + fy * F.fa, th: Math.atan2(fy, fx) };
}
const ARMOR = { warrior: 'plate', paladin: 'plate', shaman: 'mail', hunter: 'leather', rogue: 'leather', druid: 'leather' };
function arm(F, sx, sy, a1, bend, far) {   // upper arm, elbow, forearm; returns where the hand is and which way it points
  const B = F.K.body, { ex, ey, fx, fy, hx, hy } = fk(F, sx, sy, a1, bend);
  const col = far ? shd(B.col, -0.25) : B.col, w = 4.7 * F.R.w;
  limb(col, w, sx, sy, ex, ey); limb(col, w * 0.92, ex, ey, hx, hy);
  if (F.armor === 'plate') { circ(lit(shd(col, 0.1), ex - 3, ex + 3), ex, ey, w * 0.62); circ(shd(col, 0.4), ex - 0.6, ey - 0.6, 0.8); }
  if (B.robe) { const [px, py] = [-fy, fx], cx = ex + fx * F.fa * 0.7, cy = ey + fy * F.fa * 0.7, s = w * 0.95; poly(lit(col, cx - 4, cx + 4), [ex + px * w * 0.4, ey + py * w * 0.4, cx + px * s, cy + py * s, cx + fx * 2.5 + px * s * 0.9, cy + fy * 2.5 + py * s * 0.9, cx + fx * 2.5 - px * s * 0.9, cy + fy * 2.5 - py * s * 0.9, cx - px * s, cy - py * s, ex - px * w * 0.4, ey - py * w * 0.4]); line(F.K.body.trim, 1, [cx + fx * 2.5 + px * s * 0.9, cy + fy * 2.5 + py * s * 0.9, cx + fx * 2.5 - px * s * 0.9, cy + fy * 2.5 - py * s * 0.9]); }
  if (B.cuff) { const cx = ex + fx * F.fa * 0.62, cy = ey + fy * F.fa * 0.62; line(far ? shd(B.cuff, -0.25) : B.cuff, w * 1.15, [cx, cy, cx + fx * 2.6, cy + fy * 2.6]); }
  return { ex, ey, hx, hy, th: Math.atan2(fy, fx) };
}
function leg(F, x, ta, sa, far) {   // thigh, knee, shin and boot; the boot stays level until the heel lifts
  const B = F.K.body, R = F.R, [tx, ty] = dirA(ta), kx = x + tx * F.th, ky = F.hip + ty * F.th, [sx, sy] = dirA(sa), fx = kx + sx * F.sh, fy = ky + sy * F.sh;
  const lc = far ? shd(B.legs, -0.2) : B.legs, bc = far ? shd(B.boots, -0.2) : B.boots, w = 4.2 * R.w;
  const cap = w * 0.5 + 0.7;   // the shin stops at the ankle, so its round end never shows under the foot
  if (!B.robe) { limb(lc, w, x, F.hip, kx, ky); limb(lc, w * 0.95, kx, ky, fx - sx * cap * 0.8, fy - sy * cap * 0.8); }
  if (B.feet === 'Wraps') for (let i = 0; i < 3; i++) { const q = 0.35 + i * 0.2, x0 = kx + (fx - kx) * q, y0 = ky + (fy - ky) * q; line(far ? '#a89070' : '#c8b090', 1.3, [x0 - w * 0.55, y0 - 0.6, x0 + w * 0.55, y0 + 0.6]); }   // cloth wrapped round the shins
  if (F.armor === 'plate' && !B.robe) { ell(lit(shd(B.col, far ? -0.25 : 0), kx - 3, kx + 3), kx + 0.6, ky, 3, 3.4); }
  g.save(); g.translate(fx, fy); g.rotate(Math.max(0, -sa) * 0.7);
  if (F.race === 'minotaur') { rr(lit(shd('#3a2a22', far ? -0.2 : 0), -3, 6), -3.4, -2.6, 8.4 * R.w, 3.6, [1, 3, 1, 1]); line('#1e1612', 0.8, [2, -2.4, 2, 1]); }   // hooves
  else if (B.robe) ell(lit(bc, -3, 6), 2, -1.3, 4.2 * R.w, 2.4);   // a shoe peeking out under the hem
  else foot(F, far);
  g.restore();
  return [fx, fy];
}

// ───────────── putting one hero together ─────────────
// pose: t (seconds), seed, moving, lunge (1 at the hit, falling to 0 like the game's), dead, aim (a ranged hero holding its shot)
function handColor(F) { const a = F.armor; return a === 'plate' ? shd(F.K.body.col, 0.05) : a === 'leather' ? '#4a3222' : a === 'mail' ? '#5a4030' : F.skin; }
function swoosh(F, sh, na, G) {   // the blur of the swing, from raised to the hit, fading as the arm comes back
  const pts = [], n = 10, len = 26;
  for (let i = 0; i <= n; i++) {
    const q = i / n, a1 = mix(2.6, G.hit[0], q), b = mix(0.3, G.hit[1], q), w = mix(-0.2, G.hit[2], q);   // from overhead down to the hit
    const [ux, uy] = dirA(a1), ex = sh[0] + ux * F.ua, ey = sh[1] + uy * F.ua, [fx, fy] = dirA(a1 + b), hx = ex + fx * F.fa, hy = ey + fy * F.fa, th = Math.atan2(fy, fx) - Math.PI / 2 + w;
    pts.push([hx + Math.cos(th) * len, hy + Math.sin(th) * len, hx + Math.cos(th) * len * 0.45, hy + Math.sin(th) * len * 0.45]);
  }
  g.save(); g.globalAlpha *= F.L * 0.42; g.fillStyle = '#fffbe8'; g.beginPath();
  pts.forEach(p => g.lineTo(p[0], p[1])); for (let i = pts.length - 1; i >= 0; i--) { const q = i / n; g.lineTo(mix(pts[i][2], pts[i][0], 1 - q * q), mix(pts[i][3], pts[i][1], 1 - q * q)); }
  g.fill(); g.restore();
}

// ───────────── the starter look: no visible gear yet, only rags, bare arms and legs and a simple weapon ─────────────
const STARTER = {   // the grip, the weapon and anything that marks the class before any gear drops
  warrior: { grip: 'blade', weapon(F) { woodSword(F); } },
  paladin: { grip: 'blade', weapon(F) { mallet(F); } },
  hunter:  { grip: 'bow',   weapon(F) { F.plain = true; bow(F); } },
  rogue:   { grip: 'stab',  weapon(F) { knife(F); } },
  priest:  { grip: 'staff', weapon(F) { stick(F, '#a08058'); } },
  shaman:  { grip: 'blade', weapon(F) { club(F); } },
  mage:    { grip: 'staff', weapon(F) { stick(F, '#7a5a44', '#9ad0ff'); } },
  warlock: { grip: 'flame', weapon(F) {}, fx(F) { F.small = true; felFlame(F); } },
  druid:   { grip: 'staff', weapon(F) { stick(F, '#7a5a38', null, true); } },
};
function starter(cls, R, look) {   // rags in the editor's colour and style, the editor's feet, a patch in the dye (or class) colour
  const S = STARTER[cls], patch = look.dye ? A.DYES[look.dye][1] : CLASS_COL[cls];
  return { ...S, body: { col: R.skin, legs: R.skin, boots: '#6b4a30', feet: A.FEET[look.feet], trim: patch }, back() {}, shoulders() {}, head() {}, torso(F) { rags(F, patch); } };
}
const CLASS_COL = { warrior: '#d0453a', paladin: '#f5c542', hunter: '#4caf50', rogue: '#8d7fa8', priest: '#f2f2f2', shaman: '#2bb3a3', mage: '#4aa3ff', warlock: '#a05cd6', druid: '#a3c644' };
function woodSword(F) {   // a practice sword: a plank with a rounded tip and a crossbar
  rr(lit('#b08a5a', 0, 0, -2, 2), 3, -2, 19, 4, [0, 2, 2, 0]); line('#8a6a42', 0.6, [5, 0, 20, 0]); rr('#7a5a38', 1.5, -4.5, 2.4, 9, 1); rr('#6a4a2c', -4, -1.6, 5.5, 3.2, 1);
}
function mallet(F) { line('#8a6a42', 2.2, [-6, 0, 15, 0]); rr(lit('#a8865a', 13, 22), 13, -5, 9, 10, 2); line('#7a5a38', 0.8, [15, -5, 15, 5]); line('#7a5a38', 0.8, [20, -5, 20, 5]); }
function club(F) { fill(lit('#8a6a42', 0, 0, -3, 3), () => { g.moveTo(-5, -1.3); g.lineTo(10, -2); g.quadraticCurveTo(21, -4.5, 21, 0); g.quadraticCurveTo(21, 4.5, 10, 2); g.lineTo(-5, 1.3); g.closePath(); }); for (const [x, y] of [[14, -2.5], [18, 1.5], [12, 1.8]]) circ('#6a4a2c', x, y, 0.9); }
function knife(F) { poly(lit('#b8bcc4', 0, 3, 0, 0), [-1, -1.6, 9, -0.4, 10, 0, 9, 0.8, -1, 1.6]); rr('#5a3a24', -6, -1.3, 5, 2.6, 1); }
function stick(F, wood, tip, leaf) {   // a walking stick, its foot on the ground
  const y0 = Math.max(14, (F.reach || 0) - 1.5);
  line(shd(wood, -0.3), 2.6, [0.5, y0, 1.5, -26]); line(wood, 1.9, [0, y0, 1, -26]);
  circ(lit(shd(wood, 0.1), -2, 4), 1, -27, 2.6); line(shd(wood, -0.25), 0.7, [0, -14, 1.6, -12]);
  if (tip) { glow(tip, 1, -27, 5, 0.5); circ(tip, 1.6, -27.6, 0.9); }   // a mage's stick already holds a spark
  if (leaf) ell(lit('#7ac83a', -1, 4), 3.4, -24, 2.8, 1.3, -0.6);
}

// ───────────── the hero in the game: the body above, every slot drawn from the item worn there ─────────────
// An item's look (itemLook): tier 0 nothing worn … 4 legendary, a line (0 the class's own, 1 and 2 change the
// silhouette), a gem/glow colour, an accent tint and, on legendaries, an element. Uncommon is dull, rare full colour,
// epic adds gold, legendary glows in its element and sheds its sparks.
const GOLD = '#e2b84a', LEATHER = '#5a3d26', DULL = '#7d7468', WS = 0.82;   // WS: weapons are drawn a little smaller in the new hands
const GRIP_OF = { sword: 'blade', axe: 'blade', mace: 'blade', dagger: 'stab', staff: 'staff', bow: 'bow' };
let ONLY = '', GA = 1;   // pose.only: just that slot is drawn (the loot window); the rest is drawn fully transparent
const gate = part => { if (ONLY) g.globalAlpha = part === ONLY ? GA : 0; };
const toHex = c => { if (c[0] === '#') return c; const [r, gg, b] = hex(c); return '#' + [r, gg, b].map(n => Math.round(n).toString(16).padStart(2, '0')).join(''); };
const cmix = (a, b, p) => O.mix(toHex(a), toHex(b), p);
function jewel(col, x, y, r, bright) {   // a cut stone; a legendary one glows
  if (bright) glow(col, x, y, r * 2.4, 0.5);
  circ(shd(col, -0.45), x + 0.25, y + 0.25, r + 0.45); circ(lit(col, x - r, x + r, y - r, y + r), x, y, r); circ('rgba(255,255,255,.85)', x - r * 0.35, y - r * 0.35, r * 0.32);
}
function sparks(I, x, y, w, h, n, F) { if (I.tier === 4 && !F.dead && !ONLY) { O.setCtx(g); O.sparkle(I.fx, x, y, w, h, n, F.t, F.seed); } }

// Colours of every slot, worked out once per drawing (the same rules as the old drawing)
function outfit(d, look, R) {
  const cls = d.cls, C = O.CLASSES[cls], gear = d.gear || {}, armor = C.armor;
  const base = A.DYES[look.dye][1] || C.color;
  const I = {};
  for (const s of ['head', 'chest', 'legs', 'weapon', 'shoulders', 'back', 'gloves', 'belt', 'trinket']) I[s] = O.itemLook(s === 'head' && look.helm !== 1 ? null : gear[s]);
  for (const s in I) I[s].line = I[s].tier ? I[s].style % 3 : 0;
  const tone = tier => tier === 1 ? cmix(base, DULL, 0.5) : base;
  // legendary metal takes a little of its element's colour, so it does not wash out to white
  const metalOf = (tier, col) => cls === 'paladin' && tier >= 3 ? (tier === 4 ? '#f7dc85' : '#e6c35a') : tier === 4 && col ? cmix('#c9d1db', col, 0.2) : O.METAL[tier];
  const trimOf = (T, col) => T.tier >= 4 ? cmix('#ffffff', T.col, 0.4) : T.tier === 3 ? GOLD : T.acc ? (T.tier === 1 ? cmix(T.acc, DULL, 0.4) : T.acc) : shd(col, 0.35);
  const accOf = (T, col) => T.acc ? (T.tier === 1 ? cmix(T.acc, DULL, 0.45) : T.acc) : shd(col, -0.3);
  const S = { cls, C, armor, base, I, tone, metalOf, trimOf, accOf, gear, cloth: armor === 'cloth', plate: armor === 'plate' };
  const rag = A.RAGS[look.rags];
  S.rag = rag[1]; S.ragD = rag[2]; S.patch = look.dye ? A.DYES[look.dye][1] : C.color;
  // chest and arms
  const Ic = I.chest; S.cm = tone(Ic.tier); S.ctrim = trimOf(Ic, S.cm); S.cacc = accOf(Ic, S.cm); S.cmetal = metalOf(Ic.tier, Ic.col);
  // legs and boots
  const Il = I.legs, lm = tone(Il.tier);
  S.lm = lm; S.ltrim = trimOf(Il, lm); S.lacc = accOf(Il, lm);
  S.trouser = Il.tier === 1 ? '#5a4b3e' : shd(lm, -0.55);
  S.bootCol = Il.tier === 1 ? '#3a2c22' : S.plate ? metalOf(Il.tier, Il.col) : Il.tier >= 3 ? shd(LEATHER, -0.1) : LEATHER;
  S.bootH = Il.tier ? [0, 0.18, 0.45, 0.62, 0.66][Il.tier] : 0;   // how far up the shin the boot comes
  // head: which headgear covers the hair (crown) and which is a hood (line 0 is the class's own headgear)
  const Ih = I.head, tH = Ih.tier, sH = Ih.line;
  S.hm = tone(tH); S.hdark = shd(S.hm, -0.38); S.htrim = trimOf(Ih, S.hm); S.hacc = accOf(Ih, S.hm); S.hmetal = metalOf(tH, Ih.col);
  S.hood = tH > 0 && (sH === 0 ? cls === 'warlock' || ((cls === 'rogue' || cls === 'hunter') && tH >= 2) : S.cloth && sH === 2);
  S.crown = tH > 0 && (sH === 0 ? S.hood || cls === 'warrior' || cls === 'paladin' || cls === 'mage' || (cls === 'priest' && tH >= 3) : !(S.cloth && sH === 1));
  S.hoodCol = sH === 0 && cls === 'rogue' ? '#2a2630' : S.hdark;
  // gloves: the hands and a cuff up the forearm
  const Ig = I.gloves, gm = tone(Ig.tier);
  S.glove = Ig.tier ? (S.plate ? metalOf(Ig.tier, Ig.col) : S.cloth ? (Ig.tier === 1 ? shd(gm, -0.2) : gm) : Ig.tier === 1 ? '#6b4a2e' : LEATHER) : null;
  S.gtrim = trimOf(Ig, gm);
  // weapon: what the near hand holds and how
  const Iw = I.weapon, wit = gear.weapon;
  S.wtype = wit ? wit.type : null;
  S.grip = wit ? GRIP_OF[wit.type] || 'blade' : STARTER[cls].grip;
  return S;
}

// ── the chest slot ──
function torsoPath(F, bot) { const w = F.tw; return () => g.roundRect(-w, F.chest, w * 2, bot - F.chest, [6, 6, 3, 3]); }
function chestPiece(F, S) {
  const T = S.I.chest, tier = T.tier;
  if (!tier) { gate('body'); rags(F, S.patch); return; }
  gate('chest');
  const w = F.tw, top = F.chest, bot = F.hip + 3, col = S.cm, tr = S.ctrim, h = bot - top;
  let path = torsoPath(F, bot);
  if (S.plate) {
    if (tier === 1) {   // a padded coat with one plate over the chest
      fill(lit(col, -w, w), path);
      for (const f of [0.3, 0.55, 0.8]) line(shd(col, -0.22), 0.7, [-w + 1.5, top + h * f, w - 1.5, top + h * f]);
      rr(lit(S.cmetal, -w * 0.6, w * 0.6), -w * 0.62, top + 3, w * 1.24, h * 0.42, 3);
      for (const x of [-w * 0.45, w * 0.45]) circ(shd(S.cmetal, -0.45), x, top + 5.5, 0.8);
    } else {            // a breastplate
      const m = S.cmetal;
      fill(lit(m, -w, w), path);
      line(shd(m, -0.3), 0.9, [0, top + 4, 0, top + h * 0.55]);             // the ridge down the middle
      line(shd(m, 0.45), 1.3, [-w * 0.55, top + 3, -w * 0.6, top + h * 0.6]);  // light on the metal
      for (const f of tier >= 3 ? [0.64, 0.8] : [0.72]) line(shd(m, -0.32), 1.1, [-w, top + h * f, w, top + h * f]);   // the plates over the belly
      if (tier >= 3) { g.strokeStyle = tr; g.lineWidth = 1.5; g.beginPath(); g.roundRect(-w + 0.8, top + 0.8, w * 2 - 1.6, h - 1.6, [5, 5, 2, 2]); g.stroke(); }
    }
  } else if (S.armor === 'leather') {   // a jerkin in the class colour, laced up the front
    fill(lit(col, -w, w), path);
    line(shd(col, -0.4), 0.8, [w * 0.25, top + 2, w * 0.25, top + h * 0.5]);
    for (let i = 0; i < 3; i++) line(shd(col, 0.3), 0.6, [w * 0.25 - 1.3, top + 4 + i * 3.2, w * 0.25 + 1.3, top + 5.6 + i * 3.2]);
    for (const x of [-w + 1.4, w - 1.4]) { g.save(); g.setLineDash([1.2, 1.3]); line(shd(col, -0.35), 0.5, [x, top + 3, x, bot - 2]); g.restore(); }   // stitching
    if (tier >= 2) { line(shd(LEATHER, -0.2), 3.2, [-w + 1, top + 2, w - 1, bot - 6]); line(shd(LEATHER, 0.25), 0.8, [-w + 1, top + 1, w - 1, bot - 7]); }   // a strap across the chest
    if (tier >= 3) for (let i = 1; i <= 3; i++) { const f = i / 4; circ(tr, -w + 1 + (2 * w - 2) * f, top + 2 + (h - 8) * f, 1.1); }
  } else {              // cloth: the top of a robe, a little wider at the hem
    path = () => { g.moveTo(-w, top); g.lineTo(w, top); g.quadraticCurveTo(w * 1.08, (top + bot) / 2, w * 1.14, bot + 2); g.lineTo(-w * 1.14, bot + 2); g.quadraticCurveTo(-w * 1.08, (top + bot) / 2, -w, top); g.closePath(); };
    fill(lit(col, -w * 1.1, w * 1.1), path);
    line(shd(col, -0.2), 0.8, [-w * 0.55, top + h * 0.4, -w * 0.7, bot + 1]);
    if (tier >= 2) rr(lit(tr, -1.2, 1.2), -1.1, top + 5, 2.2, h - 3, 1);   // a band down the front
    poly(shd(col, -0.42), [-4.5, top, 4.5, top, 0, top + 6 + tier]);         // the collar opening
    if (tier >= 3) line(tr, 1.3, [-5, top + 0.5, 0, top + 6.5 + tier, 5, top + 0.5]);
  }
  // the item's line: a tabard down the front, or bands across
  if (T.line === 1) {
    const ac = S.cacc, tw = w * 0.55, y0 = top + 4;
    poly(lit(ac, -tw, tw), [-tw, y0, tw, y0, tw * 0.9, F.hip + 6, 0, F.hip + 9, -tw * 0.9, F.hip + 6]);
    line(tier >= 3 ? tr : shd(ac, 0.4), 1.2, [-tw, y0, tw, y0]); line(tier >= 3 ? tr : shd(ac, 0.4), 0.8, [-tw * 0.9, F.hip + 6, 0, F.hip + 9, tw * 0.9, F.hip + 6]);
    if (tier === 2) circ(shd(ac, 0.4), 0, top + h * 0.45, 2.4);
  } else if (T.line === 2) {
    g.save(); g.beginPath(); path(); g.clip();
    for (const f of [0.28, 0.48]) rr(lit(T.acc && tier >= 2 ? T.acc : shd(col, -0.38), -w, w), -w - 1, top + h * f, w * 2 + 2, 2, 0.6);
    g.restore();
  }
  // the emblem: gold on an epic, burning in its element on a legendary
  const ey = top + h * 0.45;
  if (tier === 3) { if (T.line === 1) { g.fillStyle = tr; O.setCtx(g); O.rays(0, ey, 2, 5.5, 8, 0.39, 1.1); circ(tr, 0, ey, 2.4); } else poly(lit(tr, -3, 3), [0, ey - 4.5, 3.6, ey, 0, ey + 4.5, -3.6, ey]); }
  if (tier === 4) {
    const k = 1 + Math.sin(F.t * 3 + F.seed) * 0.12;
    glow(T.col, 0, ey, 10 * k, 0.8);
    if (T.line === 1) { g.fillStyle = '#ffffff'; O.setCtx(g); O.rays(0, ey, 2.2, 6.5 * k, 8, F.t * 0.6, 1.2); circ('#fff', 0, ey, 2.6); }
    else poly('#ffffff', [0, ey - 5 * k, 4 * k, ey, 0, ey + 5 * k, -4 * k, ey]);
  }
  sparks(T, 0, bot, F.sw * 2 + 14, h + 16, 4, F);
  gate('body');
}
function chestBehind(F, S) {   // a legendary chest lights the ground; line 2 brings a high collar, and wings of light on a legendary
  const T = S.I.chest, tier = T.tier; if (!tier) return;
  gate('chest');
  if (tier === 4 && !F.dead && !ONLY) { g.save(); g.globalAlpha *= 0.24 + Math.sin(F.t * 2.5 + F.seed) * 0.08; ell(T.col, 0, -F.lift, F.sw * 1.9, 4.5); g.restore(); }
  if (tier === 4 && T.line === 2) {
    const flap = F.dead ? 0 : Math.sin(F.t * 2.4 + F.seed) * 0.1, ry = F.chest + 8;
    for (const sx of [1, -1]) for (let i = 0; i < 4; i++) {
      const a = -1.95 - i * 0.34 - flap * (i + 1) * 0.5, len = (sx < 0 ? 38 : 28) - i * 6, rx = sx < 0 ? -F.tw + 3 : F.tw - 6;
      const ex = Math.cos(a) * len * (sx < 0 ? 1 : -0.8), ey = Math.sin(a) * len, nx = -ey / len * 4.5, ny = ex / len * 4.5;
      poly(lit(i % 2 ? cmix('#ffffff', T.col, 0.55) : cmix('#ffffff', T.col, 0.3), rx, rx + ex), [rx, ry, rx + ex * 0.55 + nx, ry + ey * 0.55 + ny, rx + ex, ry + ey, rx + ex * 0.55 - nx, ry + ey * 0.55 - ny]);
    }
    glow(T.col, -F.tw, F.chest, 22, 0.35);
  } else if (tier >= 3 && T.line === 2) {   // a high collar behind the head
    const c = shd(S.cm, -0.38);
    poly(lit(c, -F.tw - 4, 0), [-F.tw + 1, F.chest + 4, -F.hr - 6, F.chest - F.hr * 1.3, -F.hr * 0.1, F.chest + 1]);
    line(S.ctrim, 1.3, [-F.tw + 1, F.chest + 4, -F.hr - 6, F.chest - F.hr * 1.3]);
  }
  gate('body');
}

// ── the belt slot ──
function beltPiece(F, S) {
  const E = S.I.belt, w = F.tw + 0.3, y = F.hip - 1.5;
  if (!E.tier) { if (S.I.chest.tier) { gate('chest'); rr(S.cloth ? '#cdb787' : '#3b2e25', -w, y - 1.1, w * 2, 2.2, 1); gate('body'); } return; }   // no belt won yet: a plain cord
  gate('belt');
  const em = S.tone(E.tier), h = [0, 3, 3.8, 4.6, 5.2][E.tier], top = y - h / 2;
  const col = E.tier === 1 ? '#5a4632' : S.cloth ? shd(em, -0.3) : S.plate ? shd(S.metalOf(E.tier), -0.3) : '#3b2e25';
  rr(lit(col, -w, w, top, top + h), -w, top, w * 2, h, 1);
  line(shd(col, 0.3), 0.6, [-w + 1, top + 0.6, w - 1, top + 0.6]);
  if (E.tier >= 3) { const tc = S.trimOf(E, em); line(tc, 0.9, [-w, top + 0.4, w, top + 0.4]); line(tc, 0.9, [-w, top + h - 0.4, w, top + h - 0.4]); }
  if (E.line === 1) for (let i = -2; i <= 2; i++) if (i) circ(lit(E.tier >= 3 ? GOLD : '#c8ccd2', -1, 1), i * w * 0.36, top + h / 2, 0.95);
  if (E.line === 2) { rr(lit(LEATHER, -w, -w + 6), -w * 0.85, top + h - 0.5, 5.5, 5, 1.2); rr(shd(LEATHER, -0.25), -w * 0.85, top + h - 0.5, 5.5, 1.8, 1); circ(E.tier >= 3 ? GOLD : '#2a1f16', -w * 0.85 + 2.75, top + h + 1.6, 0.8); }   // a pouch
  if (E.tier >= 2) { const bc = E.tier >= 3 ? GOLD : '#b4bdc7'; rr(lit(bc, -3.6, 3.6), -3.6, top - 1, 7.2, h + 2, 1.2); rr(shd(bc, -0.4), -2, top + 0.5, 4, h - 1, 0.8); if (E.tier < 4) circ(E.col, 0, top + h / 2, Math.min(1.4, h * 0.3)); }
  if (E.tier === 4) jewel(E.col, 0, top + h / 2, 1.8, true);
  gate('body');
}

// ── the legs slot: trousers and boots, a kilt or greaves; a cloth wearer's skirt ──
function kiltPiece(F, S) {   // line 1 for leather and plate: three flaps over the thighs
  const L = S.I.legs; if (!L.tier || S.cloth || L.line !== 1) return;
  gate('legs');
  const kb = F.hip + (0 - F.hip) * 0.45, top = F.hip - 2;
  for (const i of [-1, 1, 0]) { const x = i * F.tw * 0.62, c = i ? shd(S.lacc, -0.2) : S.lacc, hw = F.tw * 0.42; poly(lit(c, x - hw, x + hw), [x - hw, top, x + hw, top, x + hw * 0.85, kb, x, kb + 3.5, x - hw * 0.85, kb]); }
  if (L.tier >= 3) { for (let i = -1; i <= 1; i++) { if (L.tier === 4) glow(L.col, i * F.tw * 0.62, kb - 2, 4, 0.7); circ(L.tier === 4 ? L.col : S.ltrim, i * F.tw * 0.62, kb - 2, 1.3); } }
  gate('body');
}
function skirtPiece(F, S) {   // cloth: the leg slot is the skirt of the robe, longer and wider with the tier
  const L = S.I.legs, tier = L.tier; if (!tier || !S.cloth) return;
  gate('legs');
  const w = F.tw, top = F.hip - 4, bot = tier === 1 ? -3.5 : -1, flare = [0, 2, 4, 5.5, 7][tier], sw = (F.stride || 0) * 4;
  const col = tier === 1 ? shd(S.lm, -0.12) : S.lm;
  const path = () => { g.moveTo(-w * 1.04, top); g.lineTo(w * 1.04, top); g.quadraticCurveTo(w * 1.1, (top + bot) / 2, w + flare + sw, bot); g.lineTo(-w - flare + sw * 0.5, bot); g.quadraticCurveTo(-w * 1.1, (top + bot) / 2, -w * 1.04, top); g.closePath(); };
  fill(lit(col, -w - flare, w + flare), path);
  line(shd(col, -0.22), 0.9, [-w * 0.3, top + 4, -w * 0.45 + sw * 0.3, bot]); line(shd(col, -0.22), 0.9, [w * 0.45, top + 4, w * 0.65 + sw * 0.6, bot]);   // folds
  if (L.line === 1) {   // split at the front over a darker lining
    const sx = w * 0.35, sl = 3 + flare;
    poly(shd(col, -0.55), [sx, top + (bot - top) * 0.25, sx + sl + sw * 0.8, bot, sx - sl + sw * 0.8, bot]);
    line(tier >= 3 ? S.ltrim : S.lacc, 1.2, [sx - sl + sw * 0.8, bot, sx, top + (bot - top) * 0.25, sx + sl + sw * 0.8, bot]);
  } else if (L.line === 2) {   // layered: two bands across
    g.save(); g.beginPath(); path(); g.clip();
    for (const f of [0.4, 0.7]) rr(lit(tier >= 3 ? S.ltrim : S.lacc, -w * 1.5, w * 1.5), -w * 2, top + (bot - top) * f, w * 4, 2.6, 0.6);
    g.restore();
  }
  if (tier >= 3) { rr(lit(S.ltrim, -1, 1), -1.1, top + 2, 2.2, bot - top - 4, 1); }
  if (tier >= 2) {
    if (tier === 4) glow(L.col, sw * 0.7, bot - 1, w + flare + 4, 0.35);
    line(tier === 4 ? L.col : tier === 3 ? S.ltrim : shd(col, -0.38), 2, [-w - flare + sw * 0.5 + 0.6, bot - 1, w + flare + sw - 0.6, bot - 1]);
    if (tier >= 3) for (let i = -2; i <= 2; i++) if (i) circ(tier === 4 ? '#fff' : shd(col, -0.38), i * (w + flare) * 0.36 + sw * 0.7, bot - 4, 0.9);
  }
  sparks(L, sw * 0.6, 1, F.sw * 2 + 10, -F.hip + 4, 3, F);
  gate('body');
}
function leg2(F, S, x, ta, sa, far) {   // thigh, knee, shin, boot or foot
  const L = S.I.legs, tier = L.tier, R = F.R, w = 4.2 * R.w, dk = c => far ? shd(c, -0.2) : c;
  const [tx, ty] = dirA(ta), kx = x + tx * F.th, ky = F.hip + ty * F.th, [sx, sy] = dirA(sa), fx = kx + sx * F.sh, fy = ky + sy * F.sh;
  const cap = w * 0.5 + 0.7, ax = fx - sx * cap * 0.8, ay = fy - sy * cap * 0.8;
  const robe = S.cloth && tier > 0;
  if (!robe) {
    const trousers = tier > 0, shorts = !trousers && S.I.chest.tier > 0;   // a chest piece without legs: short breeches in the rags' cloth
    gate(trousers ? 'legs' : 'body');
    limb(dk(trousers ? S.trouser : shorts ? S.ragD : F.skin), w, x, F.hip, kx, ky);
    gate(trousers ? 'legs' : 'body');
    limb(dk(trousers ? S.trouser : F.skin), w * 0.95, kx, ky, ax, ay);
    if (shorts) { gate('body'); line(dk(shd(S.ragD, -0.2)), 0.8, [x + tx * F.th * 0.55 - w * 0.6, F.hip + ty * F.th * 0.55, x + tx * F.th * 0.55 + w * 0.6, F.hip + ty * F.th * 0.55]); }
    if (trousers) {
      gate('legs');
      if (L.line === 2) { line(dk(S.lacc), w * 0.32, [x + tx * 1.5, F.hip + 1, kx - tx * 1.5, ky - ty * 1.5]); }   // greaves: a stripe down the thigh
      if (S.bootH > 0) {   // the boot up the shin, a greave on plate
        const bx = fx - (fx - kx) * S.bootH, by = fy - (fy - ky) * S.bootH;
        limb(dk(S.bootCol), w * 1.12, bx, by, ax, ay);
        line(dk(tier >= 3 ? S.ltrim : shd(S.bootCol, 0.25)), tier >= 3 ? 1.6 : 1.1, [bx - w * 0.62, by + 0.4, bx + w * 0.62, by - 0.4]);
      }
      if ((S.plate && tier >= 2) || tier >= 3) ell(lit(dk(S.plate ? shd(S.metalOf(tier), 0.15) : shd(S.lm, -0.15)), kx - 3, kx + 3), kx + 0.6, ky, 3, 3.3);   // a knee cop
      if (L.line === 2 && tier >= 2) poly(dk(S.plate ? S.metalOf(tier) : tier >= 3 ? S.ltrim : LEATHER), [kx - 2.2, ky + 1.5, kx + 3.4, ky - 3.4 - tier * 0.6, kx + 2.6, ky + 2]);
      if (tier === 4 && !far) jewel(L.col, kx + 0.6, ky, 1.5, true);
    }
  }
  // the foot: boots come with the leg slot; without it, the editor's feet
  gate(tier ? 'legs' : 'body');
  g.save(); g.translate(fx, fy); g.rotate(Math.max(0, -sa) * 0.7);
  if (F.race === 'minotaur') { rr(lit(shd('#3a2a22', far ? -0.2 : 0), -3, 6), -3.4, -2.6, 8.4 * R.w, 3.6, [1, 3, 1, 1]); line('#1e1612', 0.8, [2, -2.4, 2, 1]); }   // hooves
  else if (robe) ell(lit(dk('#33271f'), -3, 6), 2, -1.3, 4.2 * R.w, 2.4);   // a shoe peeking out under the hem
  else { F.K.body.feet = tier ? 'Boots' : A.FEET[F.look.feet]; F.K.body.boots = tier ? shd(S.bootCol, -0.1) : '#6b4a30'; foot(F, far); }
  g.restore();
  gate('body');
  return [fx, fy];
}

// ── the shoulders slot ──
function shoulderPiece(F, S, near) {
  const T = S.I.shoulders, tier = T.tier; if (!tier) return;
  gate('shoulders');
  g.save();
  if (near) { g.beginPath(); g.rect(-200, -300, 400, 400); g.ellipse(F.headX, F.headY, F.hr * 1.08, F.hr * 1.06, 0, 0, TAU); g.clip('evenodd'); }   // drawn over the arm, but always under the head
  const s = near ? 1 : -1, x = near ? F.sw * 0.5 : -F.sw * 0.66, y = F.chest + 1.5, k = near ? 0 : -0.22, Rw = F.R.w;
  const sm = S.tone(tier), strim = S.trimOf(T, sm), dk = c => shd(c, k);
  if (S.cloth) {   // a mantle: a point over each shoulder, higher with the tier
    const out = [0, 3, 5, 6, 8][tier] * Rw, up = [0, 1, 0, 0, -6][tier], c = dk(tier === 1 ? shd(sm, -0.2) : shd(sm, -0.3));
    poly(lit(c, x - 5, x + 5), [x - s * 4, F.chest - 1, x + s * out + s * 2, F.chest + up, x - s * 0.5, F.chest + 9]);
    if (tier >= 2) line(dk(strim), 1.2, [x - s * 4, F.chest - 1, x + s * out + s * 2, F.chest + up]);
    if (T.line === 1) poly(dk(strim), [x - 2, F.chest - 1, x + s * 2, F.chest - 6 - tier * 1.5, x + 2, F.chest - 1]);   // a small spire
    if (T.line === 2) for (let i = 0; i < 4; i++) { const fx = x - s * i * 2.6, fc = dk(cmix(T.acc || toHex(sm), '#ffffff', 0.35)); ell(lit(fc, fx - 2, fx + 2), fx, F.chest + 3 + i * 0.6, 1.8, 4.2 + tier * 0.4, s * 0.4); }   // feathers
    if (tier === 4) jewel(T.col, x + s * 4, F.chest - 1, 1.9, near);
  } else {
    const r = (S.plate ? [0, 5.2, 6.8, 8, 9.4] : [0, 4, 5, 6, 7])[tier] * Rw, col = dk(S.plate ? S.metalOf(tier, T.col) : tier === 1 ? '#6b4a2e' : LEATHER);
    if (T.line === 2) for (let i = 0; i < 4; i++) { const fx = x - s * i * 2.8 + s * 2, fc = dk(['#d8cbb2', '#8a7a68', '#efeae0', '#4a4a52'][(T.n + 4) % 4]); circ(lit(fc, fx - 3, fx + 3), fx, F.chest + 1 - (i === 1 ? 1 : 0), 3 + tier * 0.4); }   // a fur mantle
    if (tier === 4 && S.plate) poly(lit(shd(col, -0.1), x - 4, x + 4), [x - 3.5, y - r * 0.6, x + s * (r + 4), y - r - 4, x + 3.5, y - r * 0.6]);
    fill(lit(col, x - r, x + r, y - r, y + 3), () => { g.ellipse(x, y, r, r * 0.78, 0, Math.PI, 0); g.lineTo(x + r, y + 2.2); g.quadraticCurveTo(x, y + 3.6, x - r, y + 2.2); g.closePath(); });
    line(shd(col, -0.35), 0.9, [x - r, y + 2.2, x + r, y + 2.2]);
    line(shd(col, 0.4), 0.9, [x - r * 0.55, y - r * 0.55, x + r * 0.1, y - r * 0.75]);
    if (S.plate) for (const dx of [-0.55, 0, 0.55]) circ(shd(col, 0.35), x + dx * r, y + 0.6, 0.75);
    else { g.save(); g.setLineDash([1, 1.2]); line(shd(col, 0.3), 0.5, [x - r * 0.8, y, x + r * 0.8, y]); g.restore(); }
    if (tier >= 3) { g.strokeStyle = dk(strim); g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, r - 0.7, r * 0.78 - 0.7, 0, Math.PI, 0); g.stroke(); }
    if (T.line === 1) { const sc = dk(S.plate ? shd(S.metalOf(tier), -0.12) : LEATHER); poly(lit(sc, x - 3, x + 3), [x - 3.5, y - r * 0.5, x + s * (r * 0.6 + 2 + tier), y - r - 2 - tier, x + 3.5, y - r * 0.5]); if (tier >= 3) poly(sc, [x - s * r * 0.6 - 2.5, y - r * 0.4, x - s * r * 0.5, y - r - 2 - tier, x - s * r * 0.6 + 2.5, y - r * 0.4]); }
    if (tier === 4 && !S.plate) poly(col, [x - 3, y - r * 0.5, x + s * 4, y - r - 6, x + 3, y - r * 0.5]);
    if (tier === 4) jewel(T.col, x, y - r * 0.3, 1.8, near);
  }
  g.restore();
  if (near) sparks(T, 0, F.chest + 10, F.sw * 2 + 22, 22, 2, F);
  gate('body');
}

// ── the back slot: a cloak, longer with every tier. Line 1 is cut into tails, line 2 is a short mantle ──
function cloakPiece(F, S) {
  const T = S.I.back, tier = T.tier; if (!tier) return;
  gate('back');
  const bm = S.tone(tier), col = T.acc ? shd(tier === 1 ? cmix(T.acc, DULL, 0.45) : T.acc, -0.22) : shd(bm, -0.5);
  const bodyH = F.hip - F.chest, bot = T.line === 2 ? F.chest + bodyH * [0, 0.55, 0.7, 0.85, 1][tier] : [0, F.chest + bodyH * 0.8, F.hip + 2, F.hip * 0.42, -2.5][tier];
  const blow = wv(F) + Math.sin(F.t * 2.6 + F.seed) * (F.dead ? 0 : 1.2), back = (T.line === 2 ? 3 : [0, 4, 6, 8, 10][tier]) - blow, x0 = -F.sw * 0.85, x1 = F.sw * 0.25;
  const bx = x0 - back, path = () => {
    g.moveTo(x0, F.chest - 2); g.quadraticCurveTo(x0 - back * 0.9 - 2, (F.chest + bot) / 2, bx, bot);
    if (T.line === 1) { const n = 4; for (let i = 1; i <= n; i++) g.lineTo(bx + (x1 - bx) * (i - 0.5) / n, bot - (i % 2 ? 8 : 4)), g.lineTo(bx + (x1 - bx) * i / n, bot - (i === n ? 0 : 0)); }
    else g.lineTo(x1, bot);
    g.lineTo(x1, F.chest); g.closePath();
  };
  fill(lit(col, bx, x1), path);
  line(shd(col, -0.25), 0.9, [x0 - 2, F.chest + 4, bx + 3, bot - 1]); line(shd(col, 0.2), 0.7, [x0 + 2, F.chest + 3, bx + 8, bot - 1]);   // folds
  if (tier === 1 && T.line !== 1) for (let i = 0; i < 5; i++) poly(shd(col, -0.3), [bx + i * (x1 - bx) / 5, bot - 0.3, bx + (i + 0.5) * (x1 - bx) / 5, bot + 2.2, bx + (i + 1) * (x1 - bx) / 5, bot - 0.3]);   // a frayed hem
  if (tier >= 3 && T.line !== 1) { if (tier === 4) glow(T.col, (bx + x1) / 2, bot - 1, 12, 0.5); line(tier === 4 ? T.col : GOLD, 2.4, [bx + 0.5, bot - 1.2, x1, bot - 1.2]); }
  if (tier >= 2) { circ(lit(tier >= 3 ? GOLD : '#b4bdc7', x0 - 2, x0 + 2), x0 + 1.5, F.chest + 2, 2.2); if (tier === 4) jewel(T.col, x0 + 1.5, F.chest + 2, 1.5, true); }   // the clasp
  sparks(T, (bx + x1) / 2, bot + 2, F.sw * 1.6, -F.chest, 3, F);
  gate('body');
}

// ── the head slot ──
function headBehind(F, r, S) {   // what sits behind the head: a shaman's feathers, a winged helm's wings, a bandana's tails
  const T = S.I.head, tier = T.tier; if (!tier) return;
  gate('head');
  const { cls, cloth, plate } = S, sH = T.line, sway = F.dead ? 0 : Math.sin(F.t * 2.6 + F.seed) * 2 - F.wind * 3;
  if (cls === 'shaman' && sH === 0 && tier >= 2) {
    const n = tier === 2 ? 1 : tier === 3 ? 3 : 5, cols = ['#e2572b', '#f0f0f0', '#2bb3a3', '#f5c542', T.col];
    for (let i = 0; i < n; i++) { g.save(); g.translate(-r * 0.55, -r * 0.6); g.rotate(-0.9 - (i - (n - 1) / 2) * 0.32 - (n > 1 ? 0.3 : 0)); feather(cols[i], 0, 0, 10 + (tier === 4 ? 2 : 0)); g.restore(); }
  }
  if (cls === 'hunter' && sH === 0 && tier >= 2) { const cols = ['#e2572b', '#f0f0f0', T.col]; for (let i = 0; i < tier - 1; i++) { g.save(); g.translate(-r * 0.3 - i * 2.5, -r * 0.85 + i); g.rotate(-1.05 - i * 0.25); feather(cols[i], 0, 0, 11); g.restore(); } }
  if (plate && ((sH === 2 && tier >= 3) || (sH === 0 && tier === 4 && (cls === 'warrior' || cls === 'paladin')))) {   // the wings of a winged helm, and of a legendary class helm
    for (let i = 0; i < 3; i++) { const c = tier === 4 ? cmix('#ffffff', T.col, 0.35) : '#f0ece2', len = (15 - i * 3.5) * (tier === 4 ? 1.25 : 1); poly(lit(c, -r - len, -r * 0.6), [-r * 0.7, -r * 0.45 + i * 2, -r - len, -r * 1.85 + i * 7, -r * 0.9, -r * 0.1 + i * 2]); }
    if (tier === 4) glow(T.col, -r * 1.3, -r * 1.1, 14, 0.4);
  }
  if (!cloth && !plate && sH === 2) {   // a bandana's tails
    const n = tier >= 3 ? 14 + tier * 2 : 7 + tier * 2;
    for (let i = 0; i < 2; i++) poly(lit(shd(S.hacc, -0.15 * i), -r - n, -r), [-r * 0.95, -r * 0.45, -r - n - sway * (i + 1), -r * 0.2 + i * 6 + sway, -r - n * 0.6, r * 0.05 + i * 5, -r * 0.95, -r * 0.1]);
    if (tier === 4) glow(T.col, -r - n * 0.6, -r * 0.1, 8, 0.5);
  }
  if (S.hood) hoodBack(F, r, S.hoodCol);
  gate('body');
}
function feather(c, x, y, len) {   // a feather pointing up from (x, y)
  ell(lit(c, x - 3, x + 3), x, y - len * 0.55, 2.6, len * 0.55);
  line(shd(c, -0.35), 0.6, [x, y, x, y - len * 1.05]);
  for (let i = 1; i < 4; i++) line(shd(c, -0.2), 0.4, [x, y - len * i * 0.25, x - 2, y - len * i * 0.25 + 1.4]);
}
function plateHelm(F, r, S, T) {   // a metal helm over the whole head: open at tier 1, with a nose guard and cheeks from tier 2
  const m = S.hmetal, tier = T.tier;
  fill(lit(m, -r, r, -r, r * 0.3), () => {
    g.moveTo(-r * 1.04, tier >= 2 ? r * 0.35 : -r * 0.05); g.quadraticCurveTo(-r * 1.12, -r * 1.22, 0, -r * 1.14); g.quadraticCurveTo(r * 1.06, -r * 1.12, r * 1.02, -r * 0.22);
    if (tier >= 2) { g.lineTo(r * 0.42, -r * 0.27); g.lineTo(r * 0.34, r * 0.18); g.lineTo(-r * 0.25, r * 0.1); g.quadraticCurveTo(-r * 0.55, r * 0.35, -r * 0.7, r * 0.5); } else g.lineTo(-r * 0.2, -r * 0.25);
    g.closePath();
  });
  if (tier >= 2) rr(lit(shd(m, -0.1), r * 0.2, r * 0.4), r * 0.22, -r * 0.32, r * 0.16, r * 0.72, 1);   // the nose guard
  line(tier >= 3 ? S.htrim : shd(m, -0.3), tier >= 3 ? 1.8 : 1.3, [-r * 1.04, -r * 0.24, r * 1.0, -r * 0.27]);
  line(shd(m, 0.45), 1, [-r * 0.6, -r * 0.85, -r * 0.15, -r * 1.06]);
  if (tier >= 2) for (const x of [-r * 0.75, -r * 0.35]) circ(shd(m, 0.35), x, -r * 0.16, 0.6);
}
function headPiece(F, r, S) {
  const T = S.I.head, tier = T.tier; if (!tier) return;
  gate('head');
  const { cls, cloth, plate } = S, sH = T.line, hm = S.hm, tr = S.htrim, hc = T.col, top = -r, sway = F.dead ? 0 : Math.sin(F.t * 2.6 + F.seed) * 2;
  const band = (c, h, y = -r * 0.55) => { g.save(); g.beginPath(); g.ellipse(0, 0, r * 1.06, r * 1.04, 0, 0, TAU); g.clip(); rr(lit(c, -r, r), -r * 1.1, y - h / 2, r * 2.2, h, 1); g.restore(); };
  if (S.hood) {   // a hood over the head (its back is drawn behind the head)
    hoodFront(F, r, S.hoodCol, { trim: tier >= 3 ? tr : null, point: cloth && sH === 2 && tier >= 3, dark: true });
  }
  if (sH && plate) {
    plateHelm(F, r, S, T);
    if (sH === 1) {   // horned
      const k = [0, 0.55, 0.8, 1.1, 1.3][tier], c = tier === 4 ? cmix('#ffffff', hc, 0.3) : '#efe6cf';
      if (tier === 4) glow(hc, 0, -r, r * 1.6, 0.35);
      for (const [sx, kk] of [[-1, -0.22], [1, 0]]) fill(lit(shd(c, kk), sx * r - 4, sx * r + 4), () => { g.moveTo(sx * r * 0.75, -r * 0.7); g.quadraticCurveTo(sx * (r + 9 * k), -r * 0.75, sx * (r + 6 * k), -r - 9 * k); g.quadraticCurveTo(sx * (r + 4 * k), -r * 0.9, sx * r * 0.85, -r * 0.4); g.closePath(); });
      if (tier >= 3) poly(lit(tr, -2, 2), [-2.5, -r * 1.08, 0, -r * 1.08 - 6, 2.5, -r * 1.08]);
    } else {          // crested
      const ch = [0, 3, 7, 9, 10][tier], c = tier === 1 ? shd(S.hmetal, -0.2) : S.hacc;
      fill(lit(c, -r, r * 0.6, -r - ch * 1.6, -r), () => { g.moveTo(r * 0.6, -r * 0.95); g.quadraticCurveTo(0, -r * 1.1 - ch * 1.6, -r - 2, -r * 0.75); g.lineTo(-r * 0.5, -r * 0.85); g.closePath(); });
    }
    if (tier === 4) jewel(hc, r * 0.35, -r * 0.6, 2.3, true);
  } else if (sH && S.armor === 'leather') {
    if (sH === 1) {   // a tricorn
      const up = 6 + tier, c = shd(LEATHER, -0.15);
      rr(lit(c, -r, r), -r * 0.75, -r - up + 3, r * 1.5, up + 3, 3);
      poly(lit(c, -r - 6, r + 7), [-r - 6 - tier, -r + 5, -r * 0.3, -r + 0.5, r * 0.5, -r + 0.5, r + 7 + tier, -r + 4, r * 0.3, -r + 7, -r * 0.4, -r + 7]);
      rr(tier >= 3 ? tr : S.hacc, -r * 0.75, -r + 0.5, r * 1.5, 2.2, 0.8);
      if (tier >= 2) { g.save(); g.translate(-r * 0.3, -r - 1); g.rotate(-0.9 - sway * 0.04); feather(tier === 4 ? hc : tier === 3 ? '#f0f0f0' : S.hacc, 0, 0, 8 + tier * 2.4); g.restore(); if (tier === 4) glow(hc, -r * 0.6, -r * 1.6, 8, 0.5); }
      if (tier >= 3) jewel(hc, r * 0.3, -r + 1.6, 1.8, tier === 4);
    } else {          // a bandana (its tails hang behind)
      fill(lit(S.hacc, -r, r), () => { g.ellipse(0, -r * 0.08, r * 1.06, r * 1.04, 0, Math.PI * 1.02, -0.25); g.closePath(); });
      circ(lit(shd(S.hacc, -0.15), -r - 2, -r + 2), -r * 0.97, -r * 0.25, 2.3);
      if (tier >= 2) fill(lit(shd(S.hacc, -0.35), 0, r), () => { g.moveTo(r * 0.05, r * 0.25); g.lineTo(r * 1.08, r * 0.15); g.quadraticCurveTo(r * 1.05, r * 0.75, r * 0.45, r * 0.8); g.lineTo(r * 0.05, r * 0.7); g.closePath(); });   // a mask over the mouth
      if (tier >= 3) { rr(lit(O.METAL[tier], 0, r), r * 0.05, -r * 0.82, r * 0.8, 4.6, 1.5); jewel(hc, r * 0.45, -r * 0.82 + 2.3, 1.5, tier === 4); }
    }
  } else if (sH === 1 && cloth) {   // circlet, tiara, crown, then a crown that floats
    const gold = tier === 4 ? tr : tier >= 2 ? GOLD : S.hacc, by = -r * 0.55;
    if (tier <= 3) band(gold, tier === 1 ? 2.2 : 2.6);
    if (tier === 2) jewel(hc, r * 0.6, by, 1.8);
    else if (tier === 3) { poly(lit(gold, 0, r), [r * 0.1, by, r * 0.3, by - 6, r * 0.5, by - 1.5, r * 0.68, by - 9, r * 0.86, by - 1.5, r * 0.98, by - 5, r - 0.5, by]); jewel(hc, r * 0.68, by + 0.3, 1.8); }
    else if (tier === 4) {
      const cy = -r - 8 + Math.sin(F.t * 2 + F.seed) * 1.5;
      glow(hc, 0, cy, 12, 0.45);
      poly(lit(gold, -9, 9), [-9, cy + 3, -9, cy - 3, -5.5, cy, -3, cy - 5, 0, cy - 0.5, 3, cy - 5, 5.5, cy, 9, cy - 3, 9, cy + 3]);
      for (let i = 0; i < 3; i++) { const a = F.t * 1.8 + F.seed + i * TAU / 3; jewel(hc, Math.cos(a) * (r + 7), -2 + Math.sin(a) * 4, 1.5, true); }
    }
  } else if (sH === 2 && cloth) {   // a deep hood (drawn above), trimmed and lit with runes from epic
    if (tier >= 3) for (const q of [-2.5, -1.9, -1.3]) { const x = (r * 1.06) * Math.cos(q), y = (r * 1.04) * Math.sin(q); if (tier === 4) glow(hc, x, y, 4, 0.7); circ(tier === 4 ? hc : tr, x, y, 1); }
    if (tier === 4) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = hc; g.lineWidth = 1.4; g.setLineDash([4, 3]); g.lineDashOffset = -F.t * 8; g.beginPath(); g.arc(-1, -2, r + 8, 0, TAU); g.stroke(); g.restore(); }
  } else if (cls === 'warrior' || cls === 'paladin') {   // the class's own helm
    plateHelm(F, r, S, T);
    if (tier >= 3) { const pc = cls === 'paladin' ? '#ffffff' : hm; fill(lit(pc, -14, 4), () => { g.moveTo(4, -r * 1.1); g.quadraticCurveTo(-2, -r * 1.1 - 15, -14 - sway, -r * 1.1 - 3); g.quadraticCurveTo(-6, -r * 1.1 - 4, -2, -r * 1.05); g.closePath(); }); }   // a plume
    if (tier === 4) jewel(hc, r * 0.35, -r * 0.6, 2.3, true);
  } else if (cls === 'mage') {   // a pointed hat, taller with the tier
    const tip = [0, 11, 20, 25, 30][tier], brim = [0, 2.5, 5, 6.5, 8][tier], by = -r + r * 0.45;
    fill(lit(hm, -r, r * 0.6), () => { g.moveTo(-r * 0.85, by); g.lineTo(r * 0.85, by); g.quadraticCurveTo(r * 0.2, by - tip * 0.5, -5 - sway * 0.6, -r - tip); g.quadraticCurveTo(-r * 0.4, by - tip * 0.4, -r * 0.85, by); g.closePath(); });
    if (tier >= 2) rr(lit(tier >= 3 ? tr : shd(hm, 0.35), -r, r), -r * 0.8, by - 4.5, r * 1.6, 3, 1);
    ell(lit(S.hdark, -r - brim, r + brim), 0, by, r + brim, tier === 1 ? 2.6 : 3.4);
    if (tier === 3) star('#ffe14a', -2.5, -r - tip * 0.42, 2.4);
    if (tier === 4) jewel(hc, -2.5, -r - tip * 0.42, 2.4, true);
  } else if (cls === 'hunter') {   // a headband, then feathers (behind), then a hood
    if (tier === 1) { g.save(); g.translate(-r * 0.78, -r * 0.6); g.rotate(-0.75); feather('#b89060', 0, 0, 9); g.restore(); band(LEATHER, 3.2); }   // a plain band with a tucked feather
    if (tier === 4) jewel(hc, r * 0.25, -r + 4, 2, true);
  } else if (cls === 'rogue') {   // a mask over the mouth, a hood from rare upward
    fill(lit(tier >= 3 ? '#5c1f2a' : '#8a2f2f', 0, r), () => { g.moveTo(r * 0.05, r * 0.2); g.lineTo(r * 1.08, r * 0.12); g.quadraticCurveTo(r * 1.08, r * 0.75, r * 0.45, r * 0.82); g.lineTo(r * 0.05, r * 0.7); g.closePath(); });
    if (tier >= 3) poly(lit(S.hoodCol, -r - 9, -r * 0.6), [-r * 0.7, -r + 1, -r - 9, -r - 3, -r - 1, -r + 9]);
    if (tier === 4) jewel(hc, r * 0.15, -r + 3.5, 2, true);
  } else if (cls === 'warlock') {   // a hood with horns that grow
    if (tier >= 2) {
      const len = [0, 0, 8, 14, 16][tier], wd = [0, 0, 2.6, 3.4, 3.8][tier];
      for (const [sx, k] of [[-1, -0.25], [1, 0]]) { const c = shd('#3b2a4a', k); fill(lit(c, sx * 7 - 4, sx * 7 + 4), () => { g.moveTo(sx * 7 - 1 - wd, -r + 1); g.quadraticCurveTo(sx * 13 - 1, -r - len * 0.4, sx * 9 - 1, -r - len); g.quadraticCurveTo(sx * 10, -r - len * 0.35, sx * 7 - 1 + wd, -r + 1); g.closePath(); }); if (tier === 4) jewel(hc, sx * 9 - 1, -r - len, 1.8, true); }
    }
    if (tier === 4) jewel(hc, r * 0.15, -r + 3.5, 2, true);
  } else if (cls === 'priest') {   // a band, a circlet, then a mitre and a halo
    if (tier === 1) band('#e8dfc8', 3);
    else if (tier === 2) { band(GOLD, 2.4); jewel(hc, r * 0.6, -r * 0.55, 1.8); }
    else {
      const by = -r + r * 0.45;
      fill(lit('#f4efe2', -r, r), () => { g.moveTo(-r * 0.8, by); g.lineTo(r * 0.8, by); g.lineTo(r * 0.62, -r - 8); g.quadraticCurveTo(r * 0.3, -r - 16, 0, -r - 19); g.quadraticCurveTo(-r * 0.3, -r - 16, -r * 0.62, -r - 8); g.closePath(); });
      rr(lit(tr, -1.5, 1.5), -1.5, -r - 15, 3, 15 + r * 0.45, 1); rr(lit(tr, -r, r), -r * 0.8, by - 3, r * 1.6, 3, 1);
      if (tier === 4) { glow('#ffe9a8', 0, -r - 25, 14, 0.5); g.strokeStyle = '#ffd95a'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(0, -r - 25, 11, 3.5, 0, 0, TAU); g.stroke(); jewel(hc, 0, -r - 7, 2, true); }
    }
  } else if (cls === 'druid') {   // a crown of leaves, antlers from rare upward
    if (tier >= 2) {
      const k = [0, 0, 0.6, 1, 1.15][tier], wood = '#7a5230';
      for (const [sx, kk] of [[-1, -0.2], [1, 0]]) {
        const c = shd(wood, kk), x0 = sx * 5, y0 = -r + 2, x1 = sx * (5 + 5 * k), y1 = -r + 2 - 15 * k;
        curve(c, tier === 2 ? 2.2 : 2.8, x0, y0, x0 + sx * 1.5, (y0 + y1) / 2, x1, y1);
        if (tier >= 3) curve(c, 2, sx * 7, -r - 6, sx * 11, -r - 7, sx * 15, -r - 9);
        if (tier === 4) { jewel(hc, x1, y1, 1.8, true); jewel(hc, sx * 15, -r - 9, 1.5, true); }
      }
    }
    [[-0.62, 3.5], [-0.2, 1.2], [0.25, 1.6], [0.68, 4.5]].forEach(([fx, fy], i) => ell(lit(i % 2 ? '#5cb04a' : '#3f8f3a', r * fx - 4, r * fx + 4), r * fx, -r + fy, 4, 2.2, (fx) * 0.5));
  } else if (cls === 'shaman') {   // a band, studded from epic (the feathers are behind)
    band(hm, 3.6);
    if (tier >= 3) for (let i = -2; i <= 2; i++) circ(tr, i * r * 0.36, -r * 0.55, 0.9);
    if (tier === 4) jewel(hc, r * 0.55, -r * 0.55, 2, true);
  }
  sparks(T, 0, -r + 6, r * 2 + 12, 18, 2, F);
  gate('body');
}

// ── the weapon slot, and what the class carries on its back because of it ──
function weaponBehind(F, S) {
  const T = S.I.weapon, tier = T.tier, cls = S.cls; if (!tier) return;
  gate('weapon');
  if (cls === 'warrior') {   // a shield on the back that grows with the weapon
    const r = [0, 8, 9.2, 10, 10.8][tier], x = -F.sw * 0.95, y = F.chest + (F.hip - F.chest) * 0.5;
    if (tier === 1) { circ(shd('#4f3920', -0.3), x + 0.8, y + 0.8, r + 1); circ(lit('#7a5a36', x - r, x + r), x, y, r); for (const dx of [-3.5, 3.5]) line('#4f3920', 1.1, [x + dx, y - r + 1.5, x + dx, y + r - 1.5]); circ(lit(O.METAL[1], x - 3, x + 3), x, y, 2.8); }
    else { shield(F, x, y, r, S.base, tier >= 3 ? GOLD : S.metalOf(tier), tier >= 3 ? 'stripe' : null); if (tier === 4) jewel(T.col, x, y, 2.4, true); }
  }
  if (cls === 'hunter') { quiver(F); if (tier >= 3) { g.save(); g.translate(-F.sw * 0.55, F.chest - 2); g.rotate(-0.45); rr(GOLD, -3.4, 0.5, 6.8, 1.8, 0.5); g.restore(); } }
  gate('body');
}
function weaponInHand(F, S) {   // at the near hand, already turned the way the forearm points
  const T = S.I.weapon, it = S.gear.weapon;
  if (!it) { STARTER[S.cls].weapon(F); return; }
  gate('weapon');
  const o = Object.assign({}, T, { t: F.t, seed: F.seed, draw: (F.draw || 0) / WS, twang: (F.twang || 0) / WS, reach: S.grip === 'staff' ? Math.max(0, (F.reach || 0) - 1.5) / WS : 0 });
  g.save(); g.scale(WS, WS);   // already turned so that the weapon's up is along the forearm's swing
  if (it.type === 'bow') g.translate(-10 / 1, 4);   // the bow's grip
  else if (it.type === 'staff') g.translate(0, 2);
  else g.translate(0, -4.5);                         // the middle of the grip in the fist
  O.setCtx(g); O.drawWeapon(it.type, T.tier, S.C, o);
  g.restore();
  gate('body');
}
function offHand(F, S) {   // a rogue's second dagger, from rare upward
  const T = S.I.weapon, it = S.gear.weapon; if (S.cls !== 'rogue' || !it || T.tier < 2) return null;
  return () => { gate('weapon'); g.save(); g.rotate(Math.PI / 2); g.scale(WS, WS); g.translate(0, -4.5); O.setCtx(g); O.drawWeapon('dagger', T.tier, S.C, Object.assign({}, T, { t: F.t, seed: F.seed + 3 })); g.restore(); gate('body'); };
}

// ── arms: bare, or a sleeve of the chest piece; the glove slot covers the hand and a cuff up the forearm ──
function arm2(F, S, sx, sy, a1, bend, far) {
  const { ex, ey, fx, fy, hx, hy } = fk(F, sx, sy, a1, bend), w = 4.7 * F.R.w, dk = c => far ? shd(c, -0.25) : c;
  const C = S.I.chest, tier = C.tier, skin = F.skin;
  let up = skin, low = skin, cop = null, bell = null;
  if (tier) {
    if (S.cloth) { up = low = S.cm; bell = tier >= 2 ? S.ctrim : shd(S.cm, -0.3); }
    else if (S.plate) { if (tier === 1) up = low = S.cm; else { up = low = S.cmetal; cop = S.cmetal; } }
    else { up = shd(S.cm, -0.08); }   // leather: a short sleeve, the forearm bare
  }
  gate(tier ? 'chest' : 'body');
  limb(dk(up), w, sx, sy, ex, ey);
  gate(tier && low !== skin ? 'chest' : 'body');
  limb(dk(low), w * 0.92, ex, ey, hx, hy);
  if (tier && !S.cloth && !S.plate) { gate('chest'); line(dk(shd(S.cm, -0.3)), w * 1.05, [sx + (ex - sx) * 0.82, sy + (ey - sy) * 0.82, sx + (ex - sx) * 0.92, sy + (ey - sy) * 0.92]); }   // the sleeve's hem
  if (cop) { gate('chest'); circ(lit(dk(shd(cop, 0.1)), ex - 3, ex + 3), ex, ey, w * 0.62); circ(shd(cop, 0.45), ex - 0.6, ey - 0.6, 0.8); }
  if (bell) {   // a wide sleeve end
    gate('chest');
    const [px, py] = [-fy, fx], cx = ex + fx * F.fa * 0.7, cy = ey + fy * F.fa * 0.7, s = w * 0.95;
    poly(lit(dk(S.cm), cx - 4, cx + 4), [ex + px * w * 0.4, ey + py * w * 0.4, cx + px * s, cy + py * s, cx + fx * 2.5 + px * s * 0.9, cy + fy * 2.5 + py * s * 0.9, cx + fx * 2.5 - px * s * 0.9, cy + fy * 2.5 - py * s * 0.9, cx - px * s, cy - py * s, ex - px * w * 0.4, ey - py * w * 0.4]);
    line(dk(bell), 1, [cx + fx * 2.5 + px * s * 0.9, cy + fy * 2.5 + py * s * 0.9, cx + fx * 2.5 - px * s * 0.9, cy + fy * 2.5 - py * s * 0.9]);
  }
  if (S.glove) {   // the glove's cuff
    gate('gloves');
    const G = S.I.gloves, f = G.tier >= 3 ? 0.4 : 0.58, cx = ex + fx * F.fa * f, cy = ey + fy * F.fa * f;
    line(shd(dk(S.glove), -0.3), w * 1.12 + 1.2, [cx, cy, hx - fx * 1.5, hy - fy * 1.5]); line(dk(S.glove), w * 1.12, [cx, cy, hx - fx * 1.5, hy - fy * 1.5]);
    if (G.tier >= 2) { const [px, py] = [-fy, fx]; line(dk(S.gtrim), 1.3, [cx + px * w * 0.6, cy + py * w * 0.6, cx - px * w * 0.6, cy - py * w * 0.6]); }
  }
  gate('body');
  return { ex, ey, hx, hy, th: Math.atan2(fy, fx) };
}
function fist(F, S, x, y, th, far, open) {
  gate(S.glove ? 'gloves' : 'body');
  hand(x, y, th, far ? shd(S.glove || F.skin, -0.22) : S.glove || F.skin, open);
  if (S.glove && S.I.gloves.tier === 4 && !far) jewel(S.I.gloves.col, x, y, 1.5, true);
  gate('body');
}

// pose: { t, moving, lunge, dead, seed, petAct, noPet (no pet and no special item), specAct, run, orbs, only, aim }
// Returns where the head is (x, y, r), for anything the game puts on it.
function drawGame(c, d, pose) {
  g = c; O.setCtx(c);
  const P = pose || {}, t = P.t || 0, seed = P.seed || 0, race = d.race, cls = d.cls, gear = d.gear || {};
  ONLY = P.only || ''; GA = g.globalAlpha;
  const look = A.lookOf(d), fem = look.body === 1, R0 = RACE[race], RG = A.RACES[race];
  const R = { ...R0, h: RG.h * A.HEIGHTS[look.height][1], w: R0.w * A.BUILDS[look.build][1] * (fem ? 0.9 : 1), head: RG.head * A.HEAD_SIZES[look.head][1], skin: RG.skins[look.skin] || R0.skin };
  const S = outfit(d, look, R), grip = S.grip, G = GRIP[grip];
  const L = P.dead ? 0 : clamp(P.lunge || 0, 0, 1), k = Math.sin(Math.min(1, L * 1.3) * Math.PI / 2), mv = P.moving && !P.dead ? 1 : 0;
  const ph = t * 9 + seed, br = P.dead ? 0 : Math.sin(t * 2.2 + seed) * 0.6;
  const E = A.EYES[look.eyes];
  const F = { R, K: { body: { feet: A.FEET[look.feet], boots: '#6b4a30' } }, race, cls, look, armor: S.armor, t, seed, k, L, dead: !!P.dead, skin: R.skin, hairCol: A.HAIR_COLORS[look.hairColor][1], eyeCol: E[1], eyeGlow: !!E[2], accent: A.ACCENTS[look.accent][1], fs: A.FEATURE_SIZES[look.feature][1], wind: mv + L * 0.5, lift: 0 };
  F_ACC = () => F.accent; DYE = null;
  const legH = 20 * R.h, bodyH = 26 * R.h; F.th = legH * 0.5; F.sh = legH * 0.5; F.ua = 8.5 * R.h + 2; F.fa = 8 * R.h + 2;
  F.tw = 10.5 * R.w; F.sw = 13 * R.w; F.hr = R.head;
  const st = mv ? Math.sin(ph) * 0.55 : 0, nT = st, fT = -st, nS = nT - (mv ? 0.9 * Math.max(0, Math.cos(ph)) : 0), fS = fT - (mv ? 0.9 * Math.max(0, -Math.cos(ph)) : 0);
  F.stride = st;
  const drop = Math.max(Math.cos(nT) * F.th + Math.cos(nS) * F.sh, Math.cos(fT) * F.th + Math.cos(fS) * F.sh);
  F.hip = -drop; F.chest = F.hip - bodyH + br;
  const hr = F.hr, r = hr, lean = race === 'troll' ? 3 : race === 'orc' || race === 'minotaur' ? 2 : 0;
  const headX = lean, headY = F.chest - hr + 4 + br * 0.4;
  F.headX = headX; F.headY = headY;
  const nSh = [F.sw * 0.44, F.chest + 6], fSh = [-F.sw * 0.46, F.chest + 6];
  const walkA = mv * -Math.sin(ph) * 0.3 * (1 - k);
  let aim = P.aim && grip === 'bow' ? 1 : 0;
  let na = [mix(G.idle[0], G.hit[0], Math.max(k, aim)) + walkA, mix(G.idle[1], G.hit[1], Math.max(k, aim)), mix(G.idle[2], G.hit[2], k)];
  if (P.dead) { na = [0.25, 0.35, 1.2]; aim = 0; }
  const bw = F.sw * 2.15, H = fk(F, nSh[0], nSh[1], na[0], na[1]);
  // the pet and a special item stand behind the hero
  if (!ONLY && !P.dead && !P.mounted) { O.setCtx(g); O.founderGlow(d, t, seed, 'back', bw, 0); }
  if (!ONLY && !P.noPet) {
    if (gear.special) { O.setCtx(g); O.specialBehind(gear.special, t, seed, P, bw, F.chest); }
    const pet = O.shownPet(d); if (pet) { O.setCtx(g); O.drawPet(pet, -bw / 2 - 5, t, seed, P, F.chest); }
  }
  g = c; O.setCtx(c);
  g.save(); g.lineCap = 'round';
  if (P.dead) { g.translate(28 - 14, -F.sw * 0.9); g.rotate(-Math.PI / 2); g.globalAlpha *= 0.7; GA = g.globalAlpha; }   // lying on its back
  g.translate(L * 10, 0);
  gate('body');
  const upper = f => { g.save(); g.translate(0, F.hip); g.rotate(k * 0.13); g.translate(0, -F.hip); f(); g.restore(); };
  upper(() => {
    chestBehind(F, S);
    cloakPiece(F, S);
    weaponBehind(F, S);
    g.save(); g.translate(headX, headY);
    headBehind(F, r, S);
    if (!S.hood) { gate('body'); hairBack(F, r); }
    g.restore();
    // the far arm, behind the body
    let fa = [0.12 + mv * Math.sin(ph) * 0.3, 0.45], open = false;
    if (grip === 'staff' || grip === 'flame') { fa = [mix(fa[0], 1.35, k), mix(0.45, 0.35, k)]; open = k > 0.3; }
    let bowHand = null;
    if (grip === 'bow' && (aim || L > 0)) {
      F.draw = aim ? 13 * (1 - k) : 0; F.twang = L * 1.6;
      const al = H.th * (0.4 + 0.6 * Math.max(k, aim)), nx = -4 - 2 - F.draw - (aim ? 0 : 7 * k);
      bowHand = [H.hx + Math.cos(al) * nx, H.hy + Math.sin(al) * nx - (aim ? 0 : 2 * k)];
      fa = ik(fSh[0], fSh[1], bowHand[0], bowHand[1], F.ua, F.fa); open = !aim;
    }
    const FA = arm2(F, S, fSh[0], fSh[1], fa[0], fa[1], true);
    const off = offHand(F, S);
    if (off) { g.save(); g.translate(FA.hx, FA.hy); g.rotate(FA.th + 2.0); off(); g.restore(); }
    fist(F, S, FA.hx, FA.hy, FA.th, true, open);
    F.far = FA;
  });
  // legs (a robe hides them, its shoes still step)
  leg2(F, S, -3, fT, fS, true); leg2(F, S, 3, nT, nS, false);
  upper(() => {
    skirtPiece(F, S);
    chestPiece(F, S);
    kiltPiece(F, S);
    beltPiece(F, S);
    gate('body'); accNeck(F);
    shoulderPiece(F, S, false);
    // the head, then what is worn on it
    g.save(); g.translate(headX, headY);
    gate('body');
    F.headFill = lit(F.skin, -r, race === 'minotaur' || race === 'troll' || race === 'goblin' ? r * 1.6 : r);
    if (race === 'minotaur') horns(F, r, true);
    fill(F.headFill, () => headPath(r, race === 'undead' || race === 'minotaur' ? 0 : look.jaw));
    ell(rgba('#ff7a6a', 0.25), r * 0.45, r * 0.38, r * 0.18, r * 0.1);
    marksUnder(F, r);
    FACE[race](F, r);
    marksOver(F, r);
    if (!(S.crown || S.hood)) { hairTop(F, r); marksTop(F, r); }
    accHead(F, r);
    headPiece(F, r, S);
    gate('body');
    if (race === 'minotaur') horns(F, r, false);
    if (EARS[race]) { g.save(); g.translate(-r * 0.4, 0); g.scale(F.fs * (P.dead ? 0.55 : 1), P.dead ? 0.8 : 1); g.translate(r * 0.4, 0); EARS[race](F, r); g.restore(); }
    accEar(F, r);
    g.restore();
    // the near arm, its shoulder piece, the weapon in its hand and the fist closed over the grip
    const NA = arm2(F, S, nSh[0], nSh[1], na[0], na[1], false);
    shoulderPiece(F, S, true);
    F.hx = NA.hx; F.hy = NA.hy; F.reach = P.dead ? 0 : -NA.hy * (1 - k * 0.6);
    let wa = NA.th - Math.PI / 2 + na[2];
    if (grip === 'staff') wa = -Math.PI / 2 + 0.12 + k * 0.75;
    if (grip === 'bow') wa = NA.th * (0.4 + 0.6 * Math.max(k, aim)) - Math.PI / 2;
    if (P.dead) wa = grip === 'staff' ? -Math.PI / 2 + 0.1 : Math.PI / 2 - 0.25;
    if (grip === 'blade' && L > 0.05) swoosh(F, nSh, na, G);
    g.save(); g.translate(NA.hx, NA.hy);
    if (gear.weapon) { g.rotate(wa + Math.PI / 2); weaponInHand(F, S); }   // drawWeapon points up
    else { g.rotate(grip === 'bow' || grip === 'staff' ? wa + Math.PI / 2 : wa); gate('body'); STARTER[cls].weapon(F); }
    g.restore();
    fist(F, S, NA.hx, NA.hy, NA.th, false, grip === 'flame');
    gate('body');
    g.save(); g.translate(headX, headY); beard(F, r); g.restore();   // a beard hangs over the arm
    if (!gear.weapon && STARTER[cls].fx && !P.dead) STARTER[cls].fx(F);
    if (cls === 'warlock' && gear.weapon && !P.dead) { F.small = true; F.hx = F.far.hx; F.hy = F.far.hy; if (k > 0.05) felFlame(F); F.hx = NA.hx; F.hy = NA.hy; }   // shadow fire in the free hand as it casts
    const sc = S.I.weapon.tier >= 2 ? S.I.weapon.col : O.CLASSES[cls].color;
    if (k > 0.05 && grip === 'staff') { const top = [NA.hx + Math.cos(wa) * 34, NA.hy + Math.sin(wa) * 34]; glow(sc, top[0], top[1], 10 + 14 * k, 0.75 * k); glow(sc, F.far.hx, F.far.hy, 6 + 8 * k, 0.6 * k); }
    if (grip === 'bow' && L > 0.05 && !aim) { const al = NA.th, ga = g.globalAlpha; for (let i = 0; i < 3; i++) { g.globalAlpha = ga * L * (1 - i * 0.3); line('#fff6d8', 1.2 - i * 0.3, [NA.hx + Math.cos(al) * (8 + i * 8), NA.hy + Math.sin(al) * (8 + i * 8), NA.hx + Math.cos(al) * (14 + i * 8), NA.hy + Math.sin(al) * (14 + i * 8)]); } g.globalAlpha = ga; }
  });
  // the trinket circles its hero; a legendary one leaves a trail
  const Tt = S.I.trinket;
  if (Tt.tier && !P.dead) {
    gate('trinket');
    const at = a => [Math.cos(a) * bw * 0.95, F.chest + bodyH * 0.35 + Math.sin(a * 2) * 5], a = t * 2.2 + seed, ga = g.globalAlpha;
    if (Tt.tier === 4) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 1; i <= 6; i++) { const q = at(a - i * 0.13); g.globalAlpha = ga * 0.5 * (1 - i / 7); circ(Tt.col, q[0], q[1], 3.6 - i * 0.4); } g.restore(); }
    const q = at(a); O.setCtx(g); O.drawTrinket(q[0], q[1], Tt, t, seed);
    gate('body');
  }
  if (gear.special && !ONLY && !P.noPet) { O.setCtx(g); O.specialFront(gear.special, t, seed, P, { bw, shY: F.chest, waistY: F.hip - 3, hx: F.hx + L * 10, handY: F.hy, hr, hy: headY, lunge: P.lunge || 0 }); }
  if (!ONLY && !P.dead) { O.setCtx(g); O.founderGlow(d, t, seed, 'front', bw, -headY + hr); }
  g.restore();
  O.setCtx(c);
  return { x: headX + L * 10, y: headY, r: hr };
}

return { draw: drawGame };
})({ A: { HAIR_STYLES, HAIR_COLORS, BEARDS, EYES, MARKS, DYES, BUILDS, HEIGHTS, FEATURE_SIZES, ACCESSORIES, ACCENTS, HEAD_SIZES, RAGS, RAG_STYLES, FEET, RACES, lookOf }, mix, METAL, CLASSES, itemLook, sparkle, rays, drawWeapon, drawTrinket, drawPet, specialBehind, specialFront, shownPet, founderGlow, setCtx: c => { ctx = c; } });

// Draws a hero standing at (0,0) facing right. The caller positions, scales and flips the canvas.
// pose: { t, moving, lunge, dead, seed, petAct, noPet (no pet and no special item), specAct, run, orbs, only, aim }
// Returns where the head is ({ x, y, r } in the hero's own units), for anything put on it.
function drawHero(c, d, pose) { ctx = c; const H = HERO2.draw(c, d, pose || {}); ctx = c; return H; }

// One item on its own, fitted into a box w wide and h tall whose top left corner is the origin: the loot window
// and the gallery. cls is a class that can use it, because armour is shaped by the class that wears it.
const fits = new Map(); let probe = null;
// The Druid's cat form, drawn like drawHero: feet at 0, facing right. Its fur takes the hero's hair colour, the
// collar its dye (or the class colour). pose: t, seed, moving, lunge (a pounce with a claw swipe).
// the cat's shading: its gradients are kept by colour and place, so a cat drawn every frame makes none
const CAT2 = new Map();
const c2lit = (c, x0, y0, x1, y1, hi = 0.22, lo = -0.32) => { const key = c + '|' + Math.round(x0 * 2) + '|' + Math.round(y0 * 2) + '|' + Math.round(x1 * 2) + '|' + Math.round(y1 * 2) + '|' + hi + '|' + lo; let G = CAT2.get(key); if (!G) { if (CAT2.size > 2000) CAT2.clear(); G = w2lit(c, x0, y0, x1, y1, hi, lo); CAT2.set(key, G); } return G; };
const c2glass = (c, x, y, r, hi) => { const key = 'o|' + c + '|' + x + '|' + y + '|' + r + '|' + hi; let G = CAT2.get(key); if (!G) { G = w2glass(c, x, y, r, hi); CAT2.set(key, G); } return G; };
const c2paint = (mk, c, g, hi, lo, lw) => { mk(); ctx.fillStyle = c2lit(c, g[0], g[1], g[2], g[3], hi, lo); ctx.fill(); ctx.strokeStyle = w2shd(c, -0.52); ctx.lineWidth = lw; ctx.stroke(); };
function drawCat(c, d, pose) {
  const form = d.gear && d.gear.special; if (form && SPECIAL_DATA[form.type] && SPECIAL_DATA[form.type].cls === 'druid') return drawForm(c, d, pose, form);
  ctx = c;
  const p = pose || {}, t = p.t || 0, seed = p.seed || 0, lunge = p.lunge || 0;
  const R = RACES[d.race], L = lookOf(d), K = CLASSES[d.cls];
  const k = 0.8 + 0.3 * R.h, fur = mix(HAIR_COLORS[L.hairColor][1], '#2a2432', 0.45), dark = shade(fur, -0.4), light = shade(fur, 0.3);
  const band = DYES[L.dye][1] || K.color, run = t * 13 + seed, gait = p.moving ? Math.sin(run) : 0, breathe = p.moving ? 0 : Math.sin(t * 2.4 + seed);
  if (!p.dead && !p.mounted) founderGlow(d, t, seed, 'back', 52 * k, 0);
  if (shownPet(d) && !p.noPet) drawPet(shownPet(d), -44 * k, t, seed, p, -46 * k);
  ctx.save(); ctx.scale(k, k);
  ctx.translate(lunge * 16, -Math.abs(gait) * 3 - lunge * 7); ctx.rotate(-lunge * 0.12);
  if (!p.dead) { const a = ctx.globalAlpha; founderGlow(d, t, seed, 'front', 50, 46); ctx.globalAlpha = a; }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // the tail: a shaded stroke with a dark tip
  const sw = Math.sin(t * 3 + seed) * 5;
  w2stroke(() => { ctx.beginPath(); ctx.moveTo(-25, -27); ctx.quadraticCurveTo(-40, -28 + sw, -43, -43 + sw); }, fur, 5, 0.25);
  w2stroke(() => { ctx.beginPath(); ctx.moveTo(-42.6, -39.5 + sw); ctx.lineTo(-43, -44 + sw); }, dark, 5.2, 0.2);
  // a leg: upper and lower part as one shaded stroke, then the paw (the far legs are darker, as the heroes' far limbs)
  const leg = (x, ph, col) => {
    const sx = p.moving ? Math.sin(run + ph) * 7 : 0, lift = p.moving ? Math.max(0, Math.cos(run + ph)) * 3 : 0;
    w2stroke(() => { ctx.beginPath(); ctx.moveTo(x, -21); ctx.lineTo(x + sx * 0.6, -11 - lift); ctx.lineTo(x + sx, -2.5 - lift); }, col, 6.5, 0);
    ctx.fillStyle = col; oval(x + sx + 1.6, -2 - lift, 4.3, 2.5);
    ctx.strokeStyle = w2shd(col, -0.45); ctx.lineWidth = 0.6; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; oval(x + sx + 0.6, -3 - lift, 2.2, 0.9);
  };
  leg(-18, Math.PI, dark); leg(13, 0.4, dark);   // the far legs
  // the body: lit from above, a lighter belly, stripes kept inside it
  const by = -25 + breathe * 0.4, body = () => { ctx.beginPath(); ctx.ellipse(-3, by, 25, 11.5, 0, 0, TAU); };
  c2paint(body, fur, [-12, Math.round(by) - 12, 4, Math.round(by) + 11], 0.24, -0.34, 0.8);
  ctx.save(); body(); ctx.clip();
  ctx.fillStyle = w2rgba(light, 0.9); oval(-1, -16.5, 18, 4.4);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; oval(-8, by - 7.5, 14, 2.4);   // the shine along the back
  ctx.fillStyle = dark; for (const x of [-16, -8, 0]) poly([x, -37.5, x + 4, -37.7, x + 1.5, -28]);   // stripes
  ctx.restore();
  leg(-12, 0, fur); leg(18, Math.PI + 0.4, fur);   // the near legs
  // the head: neck and head as one shaded shape, ears with a pink inside
  const hx = 25, hy = -35;
  const ear = pts => c2paint(() => w2path(pts), fur, [pts[0], pts[3], pts[4], pts[1]], 0.2, -0.3, 0.7);
  ear([hx - 7, hy - 5, hx - 4, hy - 16, hx + 1, hy - 8]); ear([hx + 1, hy - 8, hx + 5, hy - 17, hx + 8.5, hy - 5]);
  ctx.fillStyle = '#c98a94'; poly([hx - 5.4, hy - 7, hx - 4, hy - 12.5, hx - 1.2, hy - 8]); poly([hx + 3, hy - 8.5, hx + 5, hy - 13.5, hx + 6.8, hy - 7]);
  const neck = () => w2path([9, -33, 21, -42, 29, -29, 13, -18]), skull = () => { ctx.beginPath(); ctx.arc(hx, hy, 9.5, 0, TAU); };
  neck(); ctx.fillStyle = c2lit(fur, 10, -40, 20, -20, 0.2, -0.3); ctx.fill();   // the neck melts into the body: no rim
  c2paint(skull, fur, [hx - 9, hy - 9, hx + 6, hy + 9], 0.26, -0.3, 0.8);
  ctx.fillStyle = w2rgba(w2shd(fur, -0.3), 0.45); ctx.beginPath(); ctx.arc(hx, hy, 9.1, 1.75, 3.2); ctx.quadraticCurveTo(hx - 3, hy + 3, hx - 1, hy + 9.1); ctx.fill();   // the shaded jaw
  // the muzzle, nose, mouth and whiskers
  ctx.fillStyle = c2glass(light, hx + 7, hy + 3.5, 5.5, 0.35); oval(hx + 7, hy + 3.5, 5.5, 4);
  ctx.fillStyle = '#3a2228'; poly([hx + 10.2, hy + 0.6, hx + 13, hy + 0.9, hx + 11.6, hy + 2.6]);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; circle(hx + 11.1, hy + 1.1, 0.45);
  ctx.strokeStyle = '#22161a'; ctx.lineWidth = 0.9; line([hx + 11.6, hy + 2.6, hx + 11.2, hy + 4.6, hx + 9, hy + 6.5]);
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 0.45; line([hx + 9, hy + 3.4, hx + 16, hy + 2.4]); line([hx + 9, hy + 4.4, hx + 15.6, hy + 5.2]);
  // the eye: a green glow, the slit, and a white catch-light
  glowOn('#d8ff6a', 7); ctx.fillStyle = '#e6ff7a'; oval(hx + 4.2, hy - 2, 2.6, 1.8); glowOff();
  ctx.fillStyle = w2rgba('#6a8a10', 0.55); oval(hx + 4.2, hy - 1.2, 2.4, 0.9);
  ctx.fillStyle = '#1a1210'; oval(hx + 4.6, hy - 2, 0.75, 1.6);
  ctx.fillStyle = '#fff'; circle(hx + 3.5, hy - 2.8, 0.55);
  ctx.strokeStyle = shade(fur, -0.55); ctx.lineWidth = 0.7; line([hx + 1.4, hy - 4.2, hx + 6.4, hy - 4.1]);   // the brow
  // the collar, with a leaf
  w2stroke(() => { ctx.beginPath(); ctx.moveTo(14, -38); ctx.lineTo(19, -22); }, band, 3.2, 0.3);
  ctx.save(); ctx.translate(17.5, -26); ctx.rotate(0.5);
  c2paint(() => { ctx.beginPath(); ctx.ellipse(0, 0, 2.2, 4.2, 0, 0, TAU); }, '#5cb04a', [-2, -4, 2, 4], 0.3, -0.3, 0.5);
  ctx.strokeStyle = 'rgba(30,70,20,.7)'; ctx.lineWidth = 0.4; line([0, -3.4, 0, 3.4]);
  ctx.restore();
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

// ───────────────────────── item icons ─────────────────────────
// Every item has a square icon for the loot card, the gear slots and the tooltips: a dark painted background, the item
// lit from the upper left with a dark outline, and a frame in its rarity's colour. Weapons, rings, trinkets, pets and
// special items are their own drawing (drawItem) repainted; armour and cloaks have a drawing of the piece on its own
// (armorIcon below), in the colours the hero wears it in (class colour, metal by tier, trim, tint, element).
// itemIcon(it, cls) → a 256 × 256 canvas, made once per look; drawItemIcon draws it in a box, with the live sparks of a
// legendary and the aura of a Mythic or Unique; iconEl gives a canvas element for a slot.
const ICON = (() => {
  const GOLD = '#e2b84a', LEATHER = '#5a3d26', DULL = '#7d7468';   // as the hero's outfit (METAL, TINTS, GEMS and FX are the file's own)
  const FUR = ['#d8cbb2', '#8a7a68', '#efeae0', '#4a4a52'];
  const lt = (c, k) => mix(c, '#ffffff', k), dk = (c, k) => mix(c, '#000000', k);

  // the colours of one piece, by the same rules as the heroes' outfits
  function pal(it, cls) {
    const R = RARITY[it.rarity] || RARITY.uncommon, t = R.tier, tint = Number.isInteger(it.tint) && it.tint >= 0 ? it.tint % 8 : -1;
    const fx = t === 4 ? (FX[it.fx] ? it.fx : 'holy') : '', col = fx ? FX[fx] : tint >= 0 && t >= 2 ? GEMS[tint] : R.color, acc0 = tint >= 0 ? TINTS[tint] : '';
    const base = CLASSES[cls].color, tone = t === 1 ? mix(base, DULL, 0.5) : base;
    const metal = cls === 'paladin' && t >= 3 ? (t === 4 ? '#f7dc85' : '#e6c35a') : t === 4 ? mix('#c9d1db', col, 0.25) : METAL[t];
    const trim = t >= 4 ? mix('#ffffff', col, 0.4) : t === 3 ? GOLD : acc0 ? (t === 1 ? mix(acc0, DULL, 0.4) : acc0) : dk(tone, 0.35);
    const acc = acc0 ? (t === 1 ? mix(acc0, DULL, 0.45) : acc0) : dk(tone, 0.3);
    const leather = t === 1 ? '#6b4a2e' : t >= 3 ? mix(LEATHER, tone, 0.22) : mix(LEATHER, tone, 0.12);
    return { t, line: t ? (it.style || 0) % 3 : 0, fx, col, tone, metal, trim, acc, leather, gem: col, glow: t === 4,
      fur: FUR[((tint < 0 ? 0 : tint) + 4) % 4], cloth: t === 4 ? mix(tone, col, 0.25) : tone };
  }

  // ── drawing in the 100 box ──
  let g;
  const pairs = d => { const out = []; d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => out.push([+x, +y])); return out; };
  const mir = d => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => (100 - x) + ' ' + y);
  const both = d => d + ' ' + mir(d);
  function F(d, col, o = {}) {   // a shape: lit from the upper left, a dark edge
    const p = new Path2D(d), q = pairs(d); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of q) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    g.save();
    if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = 10; }
    if (o.flat) g.fillStyle = col; else { const gr = g.createLinearGradient(x0, y0, x1 + (x1 - x0) * 0.2, y1 + (y1 - y0) * 0.2); gr.addColorStop(0, lt(col, o.shine ?? 0.38)); gr.addColorStop(0.45, col); gr.addColorStop(1, dk(col, 0.5)); g.fillStyle = gr; }
    g.globalAlpha = o.a ?? 1; g.fill(p, o.even ? 'evenodd' : 'nonzero'); g.shadowBlur = 0;
    if (!o.noLine) { g.strokeStyle = o.line || dk(col, 0.72); g.lineWidth = o.lw || 1.3; g.lineJoin = 'round'; g.stroke(p); }
    g.restore();
  }
  function L(d, col, w = 1.5, o = {}) { g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = o.a ?? 1; if (o.dash) g.setLineDash(o.dash); if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = 8; } g.stroke(new Path2D(d)); g.restore(); }
  function E(x, y, rx, ry, col, o = {}) { const k = 0.552 * rx, m = 0.552 * ry; F(`M${x - rx} ${y} C${x - rx} ${y - m} ${x - k} ${y - ry} ${x} ${y - ry} C${x + k} ${y - ry} ${x + rx} ${y - m} ${x + rx} ${y} C${x + rx} ${y + m} ${x + k} ${y + ry} ${x} ${y + ry} C${x - k} ${y + ry} ${x - rx} ${y + m} ${x - rx} ${y} Z`, col, o); }
  function gem(x, y, r, col, glow) {
    g.save(); if (glow) { g.shadowColor = col; g.shadowBlur = 14; }
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1); gr.addColorStop(0, lt(col, 0.7)); gr.addColorStop(0.4, col); gr.addColorStop(1, dk(col, 0.55));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = dk(col, 0.75); g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.38, r * 0.3, r * 0.2, -0.6, 0, 7); g.fill(); g.restore();
  }
  const rivet = (x, y, c, r = 1.7) => { E(x, y, r, r, c, { lw: 0.8 }); };
  const rr = (x, y, w, h, r) => `M${x + r} ${y} L${x + w - r} ${y} Q${x + w} ${y} ${x + w} ${y + r} L${x + w} ${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} L${x + r} ${y + h} Q${x} ${y + h} ${x} ${y + h - r} L${x} ${y + r} Q${x} ${y} ${x + r} ${y} Z`;
  const tri = (a, b, c) => `M${a[0]} ${a[1]} L${b[0]} ${b[1]} L${c[0]} ${c[1]} Z`;
  const fur = (pts, col, r) => { for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i]; E(x, y, r, r * 0.85, i % 2 ? dk(col, 0.12) : col, { lw: 0.9 }); } };
  const row = (x0, x1, n, y, fn) => { for (let i = 0; i < n; i++) fn(x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : 0.5), y, i); };
  const star = (x, y, r, col, glow) => { const d = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; d.push(`${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`); } F('M' + d.join(' L') + ' Z', col, { glow }); };
  const rune = (x, y, s, col) => L(`M${x} ${y - s} L${x + s * 0.7} ${y} L${x} ${y + s} L${x - s * 0.7} ${y} Z M${x} ${y - s * 0.45} L${x} ${y + s * 0.45}`, col, 1.5, { glow: col });
  // the jewel a piece wears: none on plain pieces, a tint stone on rare, gold-set on epic, glowing on legendary
  const jewel = (P, x, y, r) => { if (P.t >= 3) { E(x, y, r + 2, r + 2, P.t === 3 ? GOLD : P.trim, { lw: 1 }); gem(x, y, r, P.gem, P.glow); } else if (P.t === 2) gem(x, y, r * 0.8, P.gem, false); };
  const sparks = P => { if (!P.glow) return; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = lt(P.col, 0.5); for (const [x, y, r] of [[16, 20, 1.6], [84, 26, 2], [80, 80, 1.4], [20, 76, 1.8]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.restore(); };

  // ── helmets ──
  const HEAD = {
    plate(P) {
      const m = P.metal, l = P.line;
      if (l === 1) { const hc = P.t >= 4 ? dk(P.col, 0.3) : P.t === 3 ? '#5e4f48' : '#e8dcc0'; for (const d of [`M28 42 Q8 38 6 8 Q16 26 32 32 Z`]) { F(d, hc); F(mir(d), hc); } if (P.t >= 3) { L('M10 18 L14 22 M8 12 L12 15', lt(hc, 0.4), 1.2); L(mir('M10 18 L14 22 M8 12 L12 15'), lt(hc, 0.4), 1.2); } if (P.glow) { E(7, 9, 2.4, 2.4, P.col, { glow: P.col, noLine: true }); E(93, 9, 2.4, 2.4, P.col, { glow: P.col, noLine: true }); } }
      if (l === 2 && P.t >= 3) { const wc = P.t >= 4 ? lt(P.col, 0.55) : '#f2efe6'; for (const d of ['M28 50 Q6 44 2 14 Q12 22 16 18 Q14 30 20 30 Q18 38 28 40 Z']) { F(d, wc); F(mir(d), wc); } L('M8 22 Q16 34 26 42 M14 30 Q20 38 27 45', dk(wc, 0.3), 1); L(mir('M8 22 Q16 34 26 42 M14 30 Q20 38 27 45'), dk(wc, 0.3), 1); }
      if (l === 2 && P.t < 3) F('M40 24 Q34 4 50 2 Q66 4 60 24 Q50 18 40 24 Z', P.cloth);
      if (l === 0 && P.t >= 4) { for (const x of [30, 40, 50, 60, 70]) F(tri([x - 5, 22 + Math.abs(x - 50) * 0.3], [x, x === 50 ? 2 : 8 + Math.abs(x - 50) * 0.3], [x + 5, 22 + Math.abs(x - 50) * 0.3]), P.trim); }
      F('M24 54 Q22 16 50 14 Q78 16 76 54 L76 80 Q64 90 50 90 Q36 90 24 80 Z', m);
      if (l === 2) { F('M34 48 Q50 40 66 48 L64 76 Q50 84 36 76 Z', '#14110f', { flat: true }); F('M47 40 L53 40 L53 70 L50 74 L47 70 Z', m); }
      else { F('M30 48 L70 48 L68 55 L32 55 Z', '#100d0c', { flat: true }); F('M47 55 L53 55 L53 80 L47 80 Z', '#100d0c', { flat: true }); if (l === 0) for (const y of [62, 68, 74]) { E(61, y, 1.6, 1.6, '#100d0c', { flat: true, noLine: true }); E(66, y, 1.6, 1.6, '#100d0c', { flat: true, noLine: true }); } }
      F('M48 14 Q50 13 52 14 L53 46 L47 46 Z', lt(m, 0.15), { lw: 0.8 });
      if (P.t >= 2) { F('M24 44 Q50 36 76 44 L76 48 Q50 40 24 48 Z', P.trim, { lw: 0.9 }); row(28, 72, 5, 45.5, (x, y, i) => i !== 2 && rivet(x, y - (2 - Math.abs(i - 2)) * 1.6, lt(m, 0.2), 1.3)); }
      if (P.t >= 3) L('M24 80 Q50 94 76 80', P.trim, 3);
      jewel(P, 50, 30, 4);
      L('M30 24 Q38 18 46 17', 'rgba(255,255,255,.7)', 2);
    },
    leather(P) {
      const c = P.leather, l = P.line;
      if (l === 0) {
        F('M20 58 Q18 16 50 12 Q82 16 80 58 L76 80 L64 74 L64 56 Q50 48 36 56 L36 74 L24 80 Z', c);
        F('M36 56 Q50 48 64 56 L64 62 Q50 56 36 62 Z', dk(c, 0.45), { flat: true, noLine: true });
        L('M50 13 L50 50', dk(c, 0.5), 1.2, { dash: [2.5, 2] }); L('M30 22 Q24 40 26 70', lt(c, 0.25), 1, { dash: [2.5, 2] }); L(mir('M30 22 Q24 40 26 70'), lt(c, 0.25), 1, { dash: [2.5, 2] });
        F('M20 46 Q50 34 80 46 L80 52 Q50 40 20 52 Z', P.t >= 3 ? P.trim : P.t === 2 ? P.acc : dk(c, 0.3), { lw: 0.9 });
        for (const s of [0, 1]) { const d = 'M24 64 L34 66 L34 76 L26 78 Z'; F(s ? mir(d) : d, dk(c, 0.15)); }
        jewel(P, 50, 26, 3.6);
      } else if (l === 1) {
        F('M30 52 Q30 24 50 22 Q70 24 70 52 Z', c);
        F('M32 48 L68 48 L68 53 L32 53 Z', P.acc, { lw: 0.9 });
        if (P.t >= 3) { F('M60 46 Q78 12 96 10 Q86 22 70 34 Q80 26 92 26 Q80 38 64 48 Z', P.t >= 4 ? lt(P.col, 0.3) : P.cloth); L('M62 46 Q78 22 94 12', dk(P.cloth, 0.3), 1); }
        F('M6 44 Q28 58 50 52 Q72 58 94 44 Q88 64 70 70 Q50 62 30 70 Q12 64 6 44 Z', c);
        L('M6 44 Q28 58 50 52 Q72 58 94 44', P.trim, 2.6);
        jewel(P, 50, 51, 3.4);
      } else {
        const cc = P.t >= 2 ? P.acc : P.cloth;
        F('M76 56 Q90 64 96 86 Q86 78 78 70 Z', dk(cc, 0.1)); F('M72 60 Q80 76 74 94 Q70 78 68 64 Z', dk(cc, 0.18));
        F('M20 62 Q16 20 50 16 Q84 20 80 62 Q66 52 50 52 Q34 52 20 62 Z', cc);
        if (P.t >= 2) row(30, 70, 5, 34, (x, y, i) => E(x, y + Math.abs(x - 50) * 0.18, 2, 2, lt(cc, 0.45), { noLine: true, flat: true }));
        L('M22 50 Q50 40 78 50', dk(cc, 0.35), 1.2); L('M24 40 Q50 28 76 40', dk(cc, 0.3), 1);
        E(76, 56, 6, 5, cc); jewel(P, 76, 56, 3);
        if (P.t >= 3) L('M20 62 Q34 52 50 52 Q66 52 80 62', P.trim, 2.4);
      }
    },
    cloth(P) {
      const c = P.cloth, l = P.line;
      if (l === 0) {
        E(50, 76, 42, 11, c);
        F('M28 76 Q38 50 50 10 Q58 4 66 12 Q58 16 60 30 Q64 52 72 76 Q50 82 28 76 Z', c);
        F('M28 70 Q50 76 72 70 L73 77 Q50 84 27 77 Z', P.t >= 2 ? P.trim : dk(c, 0.3), { lw: 0.9 });
        if (P.t >= 3) { star(44, 46, 4, P.trim); star(56, 30, 3, P.trim); }
        jewel(P, 50, 74, 3.6);
      } else if (l === 1) {
        const m = P.t >= 3 ? GOLD : P.t === 2 ? '#d3dae2' : '#b8a07a', mm = P.t >= 4 ? mix(GOLD, P.col, 0.3) : m;
        if (P.t >= 3) { for (const [x, h] of [[30, 12], [40, 20], [50, 32], [60, 20], [70, 12]]) F(tri([x - 5, 50], [x, 50 - h - (P.t >= 4 ? 8 : 0)], [x + 5, 50]), mm); }
        F('M10 48 Q50 30 90 48 L90 54 Q50 36 10 54 Z', dk(mm, 0.35));
        F('M10 54 Q50 76 90 54 L90 62 Q50 84 10 62 Z', mm);
        L('M14 57 Q50 77 86 57', lt(mm, 0.5), 1);
        if (P.t >= 3) { gem(28, 65, 2.6, P.gem, P.glow); gem(72, 65, 2.6, P.gem, P.glow); }
        E(50, 68, 8, 8, mm); gem(50, 68, 5.5, P.t >= 2 ? P.gem : '#7fc8ff', P.glow);
        if (P.t >= 4) { g.save(); g.globalAlpha = 0.5; L('M10 50 Q50 96 90 50', P.col, 1, { glow: P.col, dash: [2, 4] }); g.restore(); }
      } else {
        F('M16 90 Q10 44 28 24 Q44 6 64 12 Q86 24 86 60 L86 90 Q70 78 50 78 Q30 78 16 90 Z', c);
        F('M30 78 Q28 44 50 34 Q72 44 70 78 Q50 72 30 78 Z', '#0b0910', { flat: true });
        L('M30 78 Q28 44 50 34 Q72 44 70 78', P.t >= 2 ? P.trim : dk(c, 0.35), 2.6);
        L('M40 16 Q60 12 76 26', lt(c, 0.35), 1.4);
        if (P.t >= 3) { rune(22, 60, 3, P.gem); rune(78, 60, 3, P.gem); }
        if (P.glow) { E(42, 56, 3, 1.8, P.col, { glow: P.col, noLine: true, flat: true }); E(58, 56, 3, 1.8, P.col, { glow: P.col, noLine: true, flat: true }); }
        else jewel(P, 50, 34, 3.4);
      }
    },
  };

  // ── shoulders: one big pauldron ──
  const SHOULDERS = {
    plate(P) {
      const m = P.metal, l = P.line;
      if (l === 1) { const sc = P.t === 3 ? '#5e4f48' : dk(m, 0.15); for (const d of ['M30 32 L18 4 L42 26 Z', 'M48 24 L52 0 L60 24 Z', 'M68 30 L86 8 L76 36 Z']) F(d, sc); if (P.glow) for (const [x, y] of [[18, 4], [52, 0], [86, 8]]) E(x, y + 3, 2, 2, P.col, { glow: P.col, noLine: true }); }
      if (l === 2 && P.t >= 3) F('M8 70 Q20 76 22 96 L78 96 Q80 76 92 70 L88 60 L12 60 Z', P.t >= 4 ? P.cloth : dk(P.cloth, 0.1));
      F('M22 78 Q36 70 50 70 Q64 70 78 76 L74 88 Q62 82 50 82 Q38 82 26 90 Z', dk(m, 0.12));
      F('M14 66 Q32 56 50 56 Q70 54 86 62 L82 76 Q66 68 50 70 Q34 70 18 78 Z', dk(m, 0.06));
      F('M12 62 Q12 22 50 18 Q88 22 88 60 Q70 52 50 54 Q30 56 12 62 Z', m);
      L('M12 62 Q12 22 50 18 Q88 22 88 60', P.t >= 2 ? P.trim : dk(m, 0.4), P.t >= 2 ? 3.4 : 1.6);
      if (l === 2) { const fc = P.fur; fur([[12, 64], [21, 68], [30, 70], [40, 71], [50, 71], [60, 71], [70, 69], [79, 67], [88, 63]], fc, 6.4); }
      row(20, 80, 5, 0, (x, y, i) => rivet(x, 31 - (2 - Math.abs(i - 2)) * 5 + Math.abs(i - 2) * Math.abs(i - 2) * 2.5 + 8, lt(m, 0.25), 1.5));
      jewel(P, 50, 38, 5);
      L('M22 40 Q26 28 40 24', 'rgba(255,255,255,.75)', 2.2);
    },
    leather(P) {
      const c = P.leather, l = P.line;
      if (l === 1) { const mc = P.t >= 4 ? lt(P.metal, 0.2) : '#c9d1db'; for (const d of ['M28 36 Q14 18 18 2 Q26 18 40 28 Z', 'M46 28 Q44 10 54 0 Q54 16 58 28 Z', 'M66 32 Q80 16 92 14 Q82 24 76 38 Z']) F(d, mc); }
      if (l === 2) {
        const fc = mix(P.fur, P.leather, 0.45);
        F('M6 70 Q10 26 50 18 Q90 26 94 70 L86 64 L82 76 L72 66 L66 80 L56 68 L50 82 L44 68 L34 80 L28 66 L18 76 L14 64 Z', fc);
        for (const d of ['M20 40 Q24 54 22 66', 'M36 28 Q40 46 36 62', 'M62 28 Q60 46 64 62', 'M80 40 Q76 54 78 66']) L(d, dk(fc, 0.3), 1.2);
        if (P.t >= 3) for (const [x, y, a] of [[30, 72, -0.3], [50, 78, 0], [70, 72, 0.3]]) { g.save(); g.translate(x, y); g.rotate(a); F('M-3 0 Q-2 12 4 18 Q1 10 3 0 Z', '#efe8d8', { lw: 0.8 }); g.restore(); }
        jewel(P, 50, 42, 4.2);
        return;
      }
      F('M18 74 Q34 64 50 64 Q66 64 82 72 L78 84 Q64 78 50 78 Q36 78 22 86 Z', dk(c, 0.15));
      F('M12 64 Q14 24 50 20 Q86 24 88 62 Q50 50 12 64 Z', c);
      L('M17 60 Q19 29 50 25 Q81 29 83 58', lt(c, 0.35), 1.1, { dash: [3, 2.2] });
      F('M28 26 L36 22 L76 56 L68 62 Z', dk(c, 0.35));
      F(rr(46, 36, 12, 10, 2), P.t >= 3 ? GOLD : '#b8b0a0'); F(rr(49, 39, 6, 4, 1), dk(c, 0.5), { flat: true });
      if (P.t >= 2) L('M12 64 Q50 50 88 62', P.trim, 3);
      jewel(P, 30, 48, 3.6);
    },
    cloth(P) {
      const c = P.cloth, l = P.line;
      if (l === 2) { const fc = P.t >= 4 ? lt(P.col, 0.4) : P.t >= 2 ? lt(P.acc, 0.3) : '#efe8da'; for (let i = 0; i < 6; i++) { const a = -2.6 + i * 0.42; g.save(); g.translate(50, 62); g.rotate(a + Math.PI / 2); F('M0 0 Q-7 -22 0 -46 Q7 -22 0 0 Z', i % 2 ? dk(fc, 0.12) : fc); L('M0 -4 L0 -42', dk(fc, 0.35), 0.8); g.restore(); } }
      if (l === 1) { F('M60 40 Q78 32 86 16 L94 2 Q96 30 90 54 Z', c); if (P.t >= 4) star(94, 6, 5, P.trim, P.col); else if (P.t >= 3) gem(93, 8, 3, P.gem); }
      F('M10 70 Q12 30 50 26 Q88 30 90 70 Q70 62 50 64 Q30 62 10 70 Z', c);
      for (const d of ['M30 34 Q28 50 26 64', 'M50 28 L50 62', 'M70 34 Q72 50 74 64']) L(d, dk(c, 0.3), 1.2);
      F('M10 70 Q30 62 50 64 Q70 62 90 70 L89 76 Q70 68 50 70 Q30 68 11 76 Z', P.t >= 2 ? P.trim : dk(c, 0.3), { lw: 0.9 });
      if (P.t >= 2) row(18, 82, 7, 0, (x) => { const y = 78 + (1 - ((x - 50) / 40) ** 2) * -6 + 2; L(`M${x} ${y - 4} L${x} ${y + 2}`, P.trim, 1.2); E(x, y + 4, 2.2, 2.6, P.trim, { lw: 0.6 }); });
      if (P.t >= 3 && l === 1) { rune(34, 46, 3, P.gem); rune(66, 46, 3, P.gem); }
      jewel(P, 50, 44, 4.4);
    },
  };

  // ── chest ──
  const BODY = 'M30 16 L42 12 Q50 24 58 12 L70 16 L86 28 L78 46 L72 42 L72 90 L28 90 L28 42 L22 46 L14 28 Z';
  const ROBE = 'M30 16 L42 12 Q50 24 58 12 L70 16 L86 28 L78 46 L70 42 L78 94 L22 94 L30 42 L22 46 L14 28 Z';
  const wings = P => { const wc = lt(P.col, 0.45); for (const d of ['M30 34 Q8 26 2 4 Q10 12 16 10 Q12 20 22 20 Q16 28 30 28 Z']) { F(d, wc, { glow: P.col }); F(mir(d), wc, { glow: P.col }); } };
  const CHEST = {
    plate(P) {
      const m = P.metal, l = P.line;
      if (l === 2 && P.t >= 4) wings(P);
      F('M26 24 Q38 16 44 14 Q50 22 56 14 Q62 16 74 24 L76 44 Q76 66 68 88 L32 88 Q24 66 24 44 Z', m);
      F('M40 14 Q50 26 60 14 L58 9 Q50 19 42 9 Z', dk(m, 0.1));
      for (const y of [64, 72, 80]) L(`M${28 + (y - 60) * 0.12} ${y} Q50 ${y + 5} ${72 - (y - 60) * 0.12} ${y}`, dk(m, 0.45), 1.4);
      L('M50 24 L50 58', lt(m, 0.5), 1.6);
      if (l === 1) { F('M40 30 L60 30 L62 96 L50 90 L38 96 Z', P.cloth); L('M41 34 L59 34', P.trim, 2); if (P.t >= 3) star(50, 52, 7, P.trim, P.glow ? P.col : ''); else E(50, 52, 5, 5, P.trim); }
      const pd = l === 2 ? 15 : 12;
      E(22, 28, pd, pd * 0.8, m); E(78, 28, pd, pd * 0.8, m);
      if (l === 2) { fur([[34, 16], [42, 12], [50, 13], [58, 12], [66, 16]], P.fur, 6); if (P.t >= 3) { E(22, 28, 6, 5, P.trim); E(78, 28, 6, 5, P.trim); } }
      if (P.t >= 2) { L('M26 24 Q38 16 44 14 M56 14 Q62 16 74 24', P.trim, 2.6); L('M32 88 L68 88', P.trim, 3); }
      if (l !== 1) jewel(P, 50, 40, 5);
      L('M30 30 Q34 24 40 22', 'rgba(255,255,255,.7)', 2);
    },
    leather(P) {
      const c = P.leather, l = P.line;
      if (l === 2 && P.t >= 4) wings(P);
      F(BODY, c);
      F('M16 28 L30 16 L36 26 L24 46 Z', dk(c, 0.2)); F(mir('M16 28 L30 16 L36 26 L24 46 Z'), dk(c, 0.2));
      L('M40 28 L40 62 M60 28 L60 62', lt(c, 0.3), 1.1, { dash: [2.5, 2.2] });
      if (l === 1) { F('M40 26 L60 26 L62 96 L50 90 L38 96 Z', P.cloth); if (P.t >= 3) star(50, 48, 6, P.trim, P.glow ? P.col : ''); else E(50, 48, 4.5, 4.5, P.trim); }
      else { L('M46 22 L54 28 L46 34 L54 40 L46 46 L54 52', P.t >= 2 ? P.trim : '#d8c8a8', 1.4); }
      F('M28 64 L72 64 L72 73 L28 73 Z', dk(c, 0.35)); F(rr(44, 61, 12, 15, 2), P.t >= 3 ? GOLD : '#a8a090');
      if (l === 2) fur([[30, 16], [37, 20], [44, 23], [50, 24], [56, 23], [63, 20], [70, 16], [24, 22], [76, 22]], P.fur, 6);
      if (P.t >= 2 && l !== 1) jewel(P, 50, 68.5, 3.2);
    },
    cloth(P) {
      const c = P.cloth, l = P.line;
      if (l === 2 && P.t >= 4) wings(P);
      F(ROBE, c);
      F('M42 12 Q50 24 58 12 L56 34 L50 40 L44 34 Z', dk(c, 0.45), { flat: true });
      L('M42 12 L50 40 L58 12', P.t >= 2 ? P.trim : dk(c, 0.3), 2.2);
      for (const d of ['M36 56 L32 92', 'M50 58 L50 94', 'M64 56 L68 92']) L(d, dk(c, 0.25), 1.2);
      if (l === 1) { const sc = P.t >= 2 ? P.acc : dk(c, 0.3); F('M40 13 L46 15 L42 96 L35 96 Z', sc); F(mir('M40 13 L46 15 L42 96 L35 96 Z'), sc); if (P.t >= 3) for (const y of [56, 70, 84]) { rune(39.5, y, 2.4, P.trim); rune(60.5, y, 2.4, P.trim); } }
      F('M30 48 Q50 54 70 48 L71 56 Q50 62 29 56 Z', P.t >= 2 ? P.acc : dk(c, 0.3));
      if (l === 2) { F('M10 34 Q30 6 50 10 Q70 6 90 34 L80 46 Q66 26 50 26 Q34 26 20 46 Z', P.t >= 3 ? dk(P.acc, 0.1) : dk(c, 0.15)); L('M10 34 Q30 6 50 10 Q70 6 90 34', P.trim, 2.4); }
      L('M22 94 L78 94', P.t >= 2 ? P.trim : dk(c, 0.3), 3);
      jewel(P, 50, 54, 3.6);
    },
  };

  // ── gloves: one hand, fingers up ──
  const HAND = (c, P, seg, studs) => {
    F('M30 46 Q16 46 12 32 Q14 26 20 30 Q26 38 34 40 Z', c);   // thumb
    for (const [x, top] of [[33, 16], [43, 10], [53, 12], [63, 20]]) { F(rr(x - 4.6, top, 9.2, 34, 4.6), c); if (seg) for (const y of [top + 11, top + 21]) L(`M${x - 4} ${y} Q${x} ${y + 1.6} ${x + 4} ${y}`, dk(c, 0.45), 1.1); }
    F('M28 72 Q26 48 30 40 L68 40 Q72 52 70 72 Z', c);
    if (studs) row(33, 63, 4, 42, (x) => F(tri([x - 3, 45], [x, 35], [x + 3, 45]), studs, { lw: 0.8 }));
  };
  const GLOVES = {
    plate(P) {
      const m = P.metal, l = P.line;
      HAND(m, P, true, l === 1 ? dk(m, 0.25) : '');
      F('M28 40 Q50 34 70 40 L70 47 Q50 41 28 47 Z', dk(m, 0.08));
      F('M24 70 L74 70 L82 96 L16 96 Z', m);
      if (l === 2 || P.t >= 2) { L('M22 78 L76 78', P.trim, 3); L('M19 88 L79 88', P.trim, 3); }
      jewel(P, 49, 58, 4.6);
      L('M34 52 Q36 46 42 44', 'rgba(255,255,255,.7)', 1.8);
    },
    leather(P) {
      const c = P.leather, l = P.line;
      HAND(c, P, false, l === 1 ? '#c9d1db' : '');
      if (l === 2) { for (const [x, top] of [[33, 16], [43, 10], [53, 12], [63, 20]]) F(`M${x - 3} ${top + 3} Q${x} ${top - 10} ${x + 5} ${top - 12} Q${x + 2} ${top - 4} ${x + 3} ${top + 3} Z`, '#efe8d8', { lw: 0.8 }); for (const y of [50, 58, 66]) L(`M28 ${y} L70 ${y - 4}`, P.t >= 2 ? P.acc : '#c8b090', 2.4); }
      L('M31 44 Q50 40 67 44', lt(c, 0.3), 1, { dash: [2.4, 2] });
      F('M24 70 L74 70 L80 94 L18 94 Z', dk(c, 0.12));
      L('M24 76 L76 76', P.t >= 2 ? P.trim : dk(c, 0.4), 2.4);
      if (l === 1 && P.t >= 3) F('M70 74 L96 56 L92 64 L74 82 Z', P.metal);
      jewel(P, 49, 84, 3.6);
    },
    cloth(P) {
      const c = P.cloth, l = P.line;
      HAND(c, P, false, '');
      if (l === 2) for (const y of [44, 52, 60, 68]) L(`M27 ${y + 2} L71 ${y - 2}`, lt(c, 0.45), 3);
      F('M24 70 Q50 66 74 70 L84 96 L14 96 Z', P.t >= 2 ? P.acc : dk(c, 0.15));
      L('M18 86 Q50 80 80 86', P.t >= 2 ? P.trim : dk(c, 0.4), 2.4);
      if (l === 1) rune(49, 56, 6, P.t >= 2 ? P.gem : '#9ad0ff'); else jewel(P, 49, 58, 4);
    },
  };

  // ── belts: a curved band with a big buckle ──
  const BAND = 'M2 42 Q50 58 98 42 L98 62 Q50 78 2 62 Z';
  const pouch = (x, y, c, P) => { F(rr(x - 9, y, 18, 20, 4), c); F(`M${x - 10} ${y - 1} L${x + 10} ${y - 1} L${x + 9} ${y + 9} Q${x} ${y + 12} ${x - 9} ${y + 9} Z`, dk(c, 0.15)); E(x, y + 8, 2, 2, P.t >= 3 ? GOLD : '#b8b0a0', { lw: 0.7 }); };
  const BELT = {
    plate(P) {
      const m = P.metal, l = P.line;
      if (l === 2) { pouch(18, 58, P.leather, P); pouch(82, 58, P.leather, P); }
      F(BAND, l === 0 ? m : P.leather);
      if (l === 0) for (const x of [16, 28, 72, 84]) L(`M${x} ${44 + (1 - Math.abs(x - 50) / 50) * 12} L${x} ${64 + (1 - Math.abs(x - 50) / 50) * 12}`, dk(m, 0.4), 1.3);
      if (l === 1) row(10, 90, 9, 0, (x) => { if (Math.abs(x - 50) > 12) E(x, 53 + (1 - ((x - 50) / 48) ** 2) * 9, 2.6, 2.6, lt(m, 0.15), { lw: 0.8 }); });
      if (P.t >= 2) { L('M2 44 Q50 60 98 44', P.trim, 2); L('M2 60 Q50 76 98 60', P.trim, 2); }
      F(l === 1 ? 'M32 40 Q50 32 68 40 L70 70 Q50 84 30 70 Z' : rr(34, 40, 32, 34, 5), P.t >= 3 ? GOLD : m);
      F(rr(41, 48, 18, 18, 3), '#120f0c', { flat: true }); F(rr(44, 51, 12, 12, 2), P.t >= 3 ? lt(GOLD, 0.1) : dk(m, 0.1));
      jewel(P, 50, 57, 4.6);
    },
    leather(P) {
      const c = P.leather, l = P.line;
      if (l === 2) { pouch(20, 58, dk(c, 0.1), P); pouch(80, 58, dk(c, 0.1), P); F('M60 60 L64 96 L68 60 Z', '#c9d1db'); }
      F(BAND, c);
      L('M2 46 Q50 62 98 46', lt(c, 0.3), 1, { dash: [2.6, 2] }); L('M2 58 Q50 74 98 58', lt(c, 0.3), 1, { dash: [2.6, 2] });
      if (l === 1) row(8, 92, 10, 0, (x) => { if (Math.abs(x - 50) > 12) E(x, 52 + (1 - ((x - 50) / 48) ** 2) * 9, 2.2, 2.2, '#c9d1db', { lw: 0.7 }); });
      F(rr(36, 42, 28, 30, 4), P.t >= 3 ? GOLD : '#b8b0a0'); F(rr(41, 47, 18, 20, 3), dk(c, 0.3), { flat: true }); L('M41 57 L58 57', P.t >= 3 ? GOLD : '#b8b0a0', 2.4);
      if (P.t >= 2) L('M2 52 Q50 68 98 52', P.trim, 1.6, { a: 0.8 });
      jewel(P, 50, 57, 3.8);
    },
    cloth(P) {
      const c = P.cloth, l = P.line, sc = P.t >= 2 ? P.acc : dk(c, 0.12);
      if (l === 2) { pouch(78, 58, P.leather, P); for (const [x, col] of [[22, '#5ad06a'], [32, '#e04a6a']]) { F(rr(x - 4, 62, 8, 16, 3), col, { glow: P.glow ? col : '' }); F(rr(x - 2, 56, 4, 7, 1), '#d8cfc0'); } }
      F(BAND, c);
      for (const d of ['M10 46 Q30 54 40 52', 'M60 52 Q70 54 90 46', 'M10 58 Q30 66 40 64']) L(d, dk(c, 0.3), 1.1);
      if (l === 1) { L('M2 52 Q50 68 98 52', P.t >= 2 ? P.trim : '#d8c8a0', 3.2, { dash: [4, 1.5] }); for (const x of [44, 56]) { L(`M${x} 64 L${x + (x - 50) * 0.6} 88`, P.t >= 2 ? P.trim : '#d8c8a0', 2.4); E(x + (x - 50) * 0.6, 90, 3, 4, P.t >= 2 ? P.trim : '#d8c8a0'); } }
      else { F('M50 62 Q36 70 34 92 Q42 84 50 70 Z', sc); F('M50 62 Q62 72 66 94 Q56 84 50 70 Z', dk(sc, 0.1)); }
      E(50, 60, 9, 8, sc);
      if (P.t >= 2) { L('M2 44 Q50 60 98 44', P.trim, 1.8); L('M2 60 Q50 76 98 60', P.trim, 1.8); }
      jewel(P, 50, 60, 3.6);
    },
  };

  // ── legs ──
  const PANTS = 'M24 8 L76 8 L78 50 L70 94 L54 94 L51 42 L49 42 L46 94 L30 94 L22 50 Z';
  const boots = (c, P, tall) => { for (const s of [0, 1]) { const d = `M14 ${tall ? 30 : 46} L40 ${tall ? 30 : 46} L42 80 Q46 86 48 92 L48 96 L8 96 Q8 88 16 84 Z`; F(s ? mir(d) : d, s ? dk(c, 0.1) : c); L(s ? mir(`M14 ${tall ? 38 : 54} L40 ${tall ? 38 : 54}`) : `M14 ${tall ? 38 : 54} L40 ${tall ? 38 : 54}`, P.t >= 2 ? P.trim : dk(c, 0.4), 2.6); } };
  const LEGS = {
    plate(P) {
      const m = P.metal, l = P.line;
      if (l === 2) { boots(m, P, true); for (const x of [27, 73]) { E(x, 30, 9, 7, lt(m, 0.05)); jewel(P, x, 30, 3); } F(tri([18, 62], [6, 56], [16, 70]), dk(m, 0.2)); F(mir(tri([18, 62], [6, 56], [16, 70])), dk(m, 0.2)); return; }
      F(PANTS, m);
      F('M24 8 L76 8 L76 16 L24 16 Z', dk(m, 0.15));
      E(35, 56, 8, 7, lt(m, 0.08)); E(65, 56, 8, 7, lt(m, 0.08));
      L('M36 20 L36 46 M64 20 L64 46', lt(m, 0.45), 1.6);
      if (l === 1) { for (const [x, i] of [[30, 0], [44, 1], [56, 1], [70, 0]]) F(`M${x - 8} 14 L${x + 8} 14 L${x + 7} ${42 - i * 4} Q${x} ${46 - i * 4} ${x - 7} ${42 - i * 4} Z`, i ? dk(m, 0.05) : m); }
      if (P.t >= 2) L('M24 12 L76 12', P.trim, 3.2);
      jewel(P, 50, 12, 3.4);
    },
    leather(P) {
      const c = P.leather, l = P.line;
      if (l === 2) { boots(c, P, true); for (const x of [27, 73]) { F(rr(x - 13, 26, 26, 8, 3), dk(c, 0.2)); F(rr(x - 3, 47, 6, 6, 1), P.t >= 3 ? GOLD : '#b8b0a0'); } jewel(P, 27, 30, 2.6); return; }
      F(PANTS, c);
      F('M24 8 L76 8 L76 16 L24 16 Z', dk(c, 0.3));
      for (const x of [36, 64]) F(rr(x - 7, 50, 14, 14, 4), dk(c, 0.2));
      L('M32 20 L30 46 M68 20 L70 46', lt(c, 0.3), 1, { dash: [2.4, 2] });
      if (l === 1) { const kc = P.t >= 2 ? P.acc : dk(c, 0.1); for (const [x, i] of [[28, 0], [40, 1], [52, 0], [64, 1], [74, 0]]) F(`M${x - 6} 14 L${x + 6} 14 L${x + 6} ${46 - i * 3} L${x - 6} ${46 - i * 3} Z`, i ? dk(kc, 0.15) : kc); }
      if (P.t >= 2) L('M24 12 L76 12', P.trim, 2.6);
      jewel(P, 50, 12, 3);
    },
    cloth(P) {
      const c = P.cloth, l = P.line;
      if (l === 0) {
        F('M24 8 L76 8 L82 56 L74 94 L56 94 L51 40 L49 40 L44 94 L26 94 L18 56 Z', c);
        for (const d of ['M34 24 L30 90', 'M66 24 L70 90', 'M42 40 L38 70', 'M58 40 L62 70']) L(d, dk(c, 0.25), 1.1);
        for (const x of [35, 65]) F(rr(x - 10, 84, 20, 8, 2), P.t >= 2 ? P.acc : dk(c, 0.2));
      } else {
        const tiers = l === 2 ? [[8, 40, 0], [32, 66, 0.1], [56, 94, 0.2]] : [[8, 94, 0]];
        for (const [y0, y1, k] of tiers.slice().reverse()) F(`M${30 - y0 * 0.18} ${y0} L${70 + y0 * 0.18} ${y0} L${82 + y1 * 0.04} ${y1} Q50 ${y1 + 4} ${18 - y1 * 0.04} ${y1} Z`, dk(c, k));
        if (l === 1) { F('M44 30 L56 30 L60 94 L40 94 Z', '#1a1620', { flat: true }); L('M44 30 L40 94 M56 30 L60 94', P.t >= 2 ? P.trim : dk(c, 0.35), 2); }
        for (const [, y1] of tiers) L(`M${18 - y1 * 0.04} ${y1} Q50 ${y1 + 4} ${82 + y1 * 0.04} ${y1}`, P.t >= 2 ? P.trim : dk(c, 0.35), 2.2);
      }
      F('M24 8 L76 8 L76 16 L24 16 Z', P.t >= 2 ? P.acc : dk(c, 0.3));
      jewel(P, 50, 12, 3);
    },
  };

  // ── cloaks ──
  function cloak(P) {
    const l = P.line, c = P.cloth, lin = P.t >= 2 ? dk(P.acc, 0.2) : dk(c, 0.4);
    const hem = l === 1 ? ' L84 92 L76 82 L68 94 L60 84 L52 96 L44 84 L36 94 L28 82 L20 92 L12 90' : l === 2 ? ' Q50 72 18 66' : ' Q70 86 50 92 Q30 86 12 92';
    const right = l === 2 ? 'M30 10 Q50 16 70 10 Q78 36 82 66' : 'M30 10 Q50 16 70 10 Q80 50 88 92';
    F('M30 10 Q50 16 70 10 Q80 50 88 92 L12 92 Q20 50 30 10 Z', lin, { a: 0.9 });
    F(right + hem + (l === 2 ? ' Q22 36 30 10 Z' : ' Q20 50 30 10 Z'), c);
    for (const d of l === 2 ? ['M40 18 Q38 40 34 62', 'M60 18 Q62 40 66 62'] : ['M40 18 Q36 50 30 86', 'M52 18 L52 90', 'M62 18 Q66 50 72 86']) L(d, dk(c, 0.3), 1.3);
    if (l === 2 && P.t >= 2) fur([[26, 14], [34, 18], [42, 20], [50, 21], [58, 20], [66, 18], [74, 14]], P.fur, 6);
    if (P.t >= 2 && l !== 1) L(l === 2 ? 'M18 66 Q50 72 82 66' : 'M12 92 Q30 86 50 92 Q70 86 88 92', P.trim, 2.6);
    if (P.t >= 3 && l === 1) star(50, 50, 8, P.trim, P.glow ? P.col : '');
    E(50, 14, 7, 6, P.t >= 3 ? GOLD : '#a8a090'); jewel(P, 50, 14, 3.6);
  }

  const SLOT = { head: HEAD, shoulders: SHOULDERS, chest: CHEST, gloves: GLOVES, belt: BELT, legs: LEGS };
  function armorIcon(ctx, it, cls) {
    const type = it.slot === 'back' ? 'cloth' : it.type === 'mail' ? 'leather' : it.type;
    const fn = it.slot === 'back' ? cloak : SLOT[it.slot] && SLOT[it.slot][type];
    if (!fn) return false;
    g = ctx; const P = pal(it, cls);
    g.save(); if (it.slot === 'belt') { g.translate(50, 50); g.scale(1.25, 1.25); g.translate(-50, -58); } fn(P); g.restore(); sparks(P); return true;
  }

  // ── the icon: the item, repainted ──
  const hex = (r, gg, b) => '#' + [r, gg, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mk = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  function mainColour(cv) {   // the average of a drawing's most coloured pixels
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let r = 0, gg = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 200) { const s = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); if (s > 40) { r += d[i] * s; gg += d[i + 1] * s; b += d[i + 2] * s; n += s; } }
    return n ? hex(r / n, gg / n, b / n) : '#8a8f99';
  }
  function star4(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.25, y - r * 0.25); c.lineTo(x + r, y); c.lineTo(x + r * 0.25, y + r * 0.25); c.lineTo(x, y + r); c.lineTo(x - r * 0.25, y + r * 0.25); c.lineTo(x - r, y); c.lineTo(x - r * 0.25, y - r * 0.25); c.closePath(); c.fill(); }
  const ARMOUR = ['head', 'shoulders', 'chest', 'gloves', 'belt', 'legs', 'back'];
  function make(it, cls) {
    const N = 256, keep = ctx;
    // 1. the item alone, filling the square
    const subC = mk(N), sc = subC.getContext('2d');
    if (ARMOUR.includes(it.slot)) { sc.translate(N * 0.08, N * 0.08); sc.scale(N / 100 * 0.84, N / 100 * 0.84); armorIcon(sc, it, cls); }
    else { const sub = mk(N), z = it.slot === 'weapon' ? 1.3 : 1.12; drawItem(sub.getContext('2d'), it, cls, N * z, N * z, 0, true); sc.drawImage(sub, -N * (z - 1) / 2, -N * (z - 1) / 2); }
    ctx = keep;
    const RC = (RARITY[it.rarity] || RARITY.uncommon).color, top = (RARITY[it.rarity] || {}).tier === 4;
    const col = top && FX[it.fx] ? FX[it.fx] : mix(mainColour(subC), RC, 0.3);
    return dress(subC, col, RC, top, it.style || 0);
  }
  // steps 2 and 3, for an item or a mount: subC is the drawing alone on a 256 square, col the glow, RC the frame
  function dress(subC, col, RC, top, seed) {
    const N = 256;
    // 2. lit from the upper left, with a rim of light on the upper-left edges and a shade on the lower-right ones
    const lit = mk(N), l = lit.getContext('2d');
    l.drawImage(subC, 0, 0);
    l.globalCompositeOperation = 'soft-light'; const gr = l.createLinearGradient(0, 0, N, N); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#9a9a9a'); gr.addColorStop(1, '#000000'); l.fillStyle = gr; l.fillRect(0, 0, N, N);
    l.globalCompositeOperation = 'destination-in'; l.drawImage(subC, 0, 0);
    const edge = (dx, dy, colr, a) => { const e = mk(N), x = e.getContext('2d'); x.drawImage(subC, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = colr; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'destination-out'; x.drawImage(subC, dx, dy); l.globalCompositeOperation = 'source-atop'; l.globalAlpha = a; l.drawImage(e, 0, 0); l.globalAlpha = 1; };
    edge(3, 3, '#ffffff', 0.55); edge(-4, -4, '#000000', 0.45);
    const out = mk(N), o = out.getContext('2d'); o.drawImage(subC, 0, 0); o.globalCompositeOperation = 'source-in'; o.fillStyle = '#0b0907'; o.fillRect(0, 0, N, N);
    // 3. the icon: background, shadow and outline, the item, sparks, a vignette and the frame
    const cv = mk(N), c = cv.getContext('2d'); c.scale(N / 100, N / 100);
    const bg = c.createRadialGradient(44, 40, 3, 50, 50, 74); bg.addColorStop(0, mix(col, '#2a241e', 0.5)); bg.addColorStop(0.55, mix(col, '#17140f', 0.85)); bg.addColorStop(1, '#060504'); c.fillStyle = bg; c.fillRect(0, 0, 100, 100);
    c.save(); c.globalAlpha = 0.07; c.fillStyle = '#fff'; for (let i = 0; i < 360; i++) c.fillRect(rnd(i + 1) * 100, rnd(i + 99) * 100, 0.5 + rnd(i + 7), 0.5 + rnd(i + 3)); c.restore();
    if (top) { const h = c.createRadialGradient(50, 50, 4, 50, 50, 46); h.addColorStop(0, col + '66'); h.addColorStop(1, col + '00'); c.fillStyle = h; c.fillRect(0, 0, 100, 100); }
    c.save(); c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 6 * N / 100; c.shadowOffsetX = 2.5 * N / 100; c.shadowOffsetY = 3.5 * N / 100;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7]]) c.drawImage(out, dx * 1.1, dy * 1.1, 100, 100);
    c.restore();
    c.drawImage(lit, 0, 0, 100, 100);
    if (top) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) star4(c, 12 + rnd(i * 3 + seed) * 76, 10 + rnd(i * 5 + 2) * 76, 1.4 + rnd(i) * 2.2, mix(col, '#ffffff', 0.45)); c.restore(); }
    const v = c.createRadialGradient(50, 50, 38, 50, 50, 72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.7)'); c.fillStyle = v; c.fillRect(0, 0, 100, 100);
    c.lineWidth = 6; c.strokeStyle = '#0a0908'; c.strokeRect(3, 3, 94, 94);
    c.lineWidth = 3; const fg = c.createLinearGradient(0, 0, 100, 100); fg.addColorStop(0, mix(RC, '#ffffff', 0.35)); fg.addColorStop(0.5, RC); fg.addColorStop(1, mix(RC, '#000000', 0.45)); c.strokeStyle = fg; c.strokeRect(2.5, 2.5, 95, 95);
    c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.18)'; c.strokeRect(6.5, 6.5, 87, 87);
    return cv;
  }
  // a mount's icon (Season 1): the mount standing, cut to fill the square, lit and framed as a legendary item, glowing in its aura
  function mountIcon(id) {
    const M = MOUNTS[id]; if (!M) return null;
    const key = 'mount|' + id; let cv = made.get(key); if (cv) return cv;
    const W = 900, big = mk(W), bc = big.getContext('2d'), keep = ctx;
    ctx = bc; bc.translate(W / 2, W * 0.72); bc.scale(3, 3); mountBare = true;
    try { drawMount(M, 'back', 0.6, false, 1, '#7a2a2a'); drawMount(M, 'front', 0.6, false, 1, '#7a2a2a'); } finally { mountBare = false; ctx = keep; }
    const d = bc.getImageData(0, 0, W, W).data; let x0 = W, y0 = W, x1 = 0, y1 = 0;
    for (let y = 0; y < W; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    // close up, as the items are: a square on the front of the beast (head and chest in the middle), the back half out of the frame
    const bw = x1 - x0 + 2, bh = y1 - y0 + 2, L = Math.max(bh * 0.95, bw * 0.6), cx = x1 + L * 0.1 - L * 0.5, cy = y0 + L * 0.47;
    const N = 256, sub = mk(N), sc = sub.getContext('2d'); sc.imageSmoothingQuality = 'high';
    sc.drawImage(big, cx - L / 2, cy - L / 2, L, L, 0, 0, N, N);
    cv = dress(sub, M.aura || mainColour(sub), RARITY.legendary.color, true, id.length);
    made.set(key, cv); return cv;
  }
  function mountIconEl(id, px, className) {
    const ic = mountIcon(id); if (!ic) return null;
    const cv = document.createElement('canvas'), k = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), n = Math.round(px * k);
    cv.width = cv.height = n; cv.style.width = cv.style.height = px + 'px'; if (className) cv.className = className;
    const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(ic, 0, 0, n, n); return cv;
  }
  const made = new Map();
  function rot(cv) {   // a corrupted item: dark veins with a sickly glow creep in from the corners of its icon
    const c = cv.getContext('2d'), n = cv.width; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.scale(n / 100, n / 100); c.lineCap = c.lineJoin = 'round';
    const veins = [[7, 93, 20, 84, 24, 70, 36, 63], [20, 84, 34, 82, 42, 88], [93, 7, 81, 15, 77, 30, 65, 36], [81, 15, 67, 14, 58, 9], [93, 93, 84, 82, 72, 80, 66, 70], [84, 82, 86, 68, 92, 60], [7, 40, 15, 46, 14, 57]];
    for (const [col, w, blur] of [['#16240a', 5, 0], [CORRUPT_COLOR, 1.8, 5]]) {
      c.strokeStyle = col; c.lineWidth = w; c.shadowColor = CORRUPT_COLOR; c.shadowBlur = blur * n / 100;
      for (const p of veins) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }
    }
    c.restore();
  }
  function itemIcon(it, cls) {
    const key = [it.slot, it.type, it.rarity, it.style, it.tint, it.fx, cls, it.corrupt ? 'c' : ''].join('|');
    let cv = made.get(key);
    if (!cv) { if (made.size > 400) made.clear(); cv = make(it, cls); if (it.corrupt) rot(cv); made.set(key, cv); }
    return cv;
  }
  // the icon in a box w × h (a square as big as fits, in the middle); bare: without the Unique or Mythic aura
  function drawItemIcon(c, it, cls, w, h, t, bare) {
    const s = Math.min(w, h), x = (w - s) / 2, y = (h - s) / 2, R = RARITY[it.rarity] || {};
    const uq = !bare && it.rarity === 'unique', aura = !bare && (it.rarity === 'mythic' || uq) && FX[it.fx];
    if (uq) uniqueAura(c, w, h, t || 0, true);
    if (aura) mythicAura(c, it, w, h, t || 0, true);
    c.save(); c.imageSmoothingQuality = 'high'; c.drawImage(itemIcon(it, cls), x, y, s, s); c.restore();
    if (R.tier === 4 && FX[it.fx] && t) { const keep = ctx; ctx = c; c.save(); c.beginPath(); c.rect(x + s * 0.07, y + s * 0.07, s * 0.86, s * 0.86); c.clip(); c.translate(x, y); c.scale(s / 100, s / 100); sparkle(it.fx, 50, 90, 70, 72, 6, t, 3); c.restore(); ctx = keep; }
    if (aura) mythicAura(c, it, w, h, t || 0, false);
    if (uq) uniqueAura(c, w, h, t || 0, false);
  }
  // a canvas element px wide showing the icon, sharp on any screen
  function iconEl(it, cls, px, className) {
    const cv = document.createElement('canvas'), k = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), n = Math.round(px * k);
    cv.width = cv.height = n; cv.style.width = cv.style.height = px + 'px'; if (className) cv.className = className;
    const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(itemIcon(it, cls), 0, 0, n, n); return cv;
  }
  return { itemIcon, drawItemIcon, iconEl, mountIcon, mountIconEl };
})();
const { itemIcon, drawItemIcon, iconEl, mountIcon, mountIconEl } = ICON;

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
// Season 1 boss mounts: drop: the boss they drop from (CFG.mountDrop % each kill, rolled for by the heroes of the fight whose viewer
// lacks it), never sold (cost 0); from: that boss for the page; aura: the light around them. Season resets are
// to keep them (d.mountDrops records when and from whom each one came).
const MOUNTS = {
  pony:     { name: 'Shaggy Pony',      cost: 100,  kind: 'horse',   speed: 1.5, keys: ['pony'], legH: 18, bx: 24, bh: 12, c: { body: '#8a5a34', dark: '#6a4024', belly: '#b07a4e', mane: '#3a2414', hoof: '#2a1c12' } },
  wolf:     { name: 'Dire Wolf',        cost: 200,  kind: 'wolf',    speed: 1.7, keys: ['wolf'], legH: 18, bx: 26, bh: 11, c: { body: '#7a7f88', dark: '#565a62', belly: '#a9aeb6', mane: '#4a4e56', hoof: '#2a2c30' } },
  ram:      { name: 'Mountain Ram',     cost: 200,  kind: 'ram',     speed: 1.5, keys: ['ram', 'goat'], legH: 16, bx: 24, bh: 14, c: { body: '#e8e0cc', dark: '#8a7a64', belly: '#f6f0e0', mane: '#d8ceb6', hoof: '#3a3028', horn: '#b09a6e' } },
  raptor:   { name: 'Swift Raptor',     cost: 300,  kind: 'raptor',  speed: 2.0, keys: ['raptor', 'dino'], z: 1.06, legH: 26, bx: 22, bh: 11, c: { body: '#4f9a45', dark: '#357030', belly: '#c8d890', mane: '#e05a2a', hoof: '#2a2a20' } },
  warhorse: { name: 'Armored Warhorse', cost: 450,  kind: 'horse',   speed: 1.8, keys: ['warhorse', 'horse', 'steed'], armor: true, z: 1.14, legH: 25, bx: 30, bh: 14, c: { body: '#3a3036', dark: '#241e22', belly: '#4a4046', mane: '#141012', hoof: '#0c0a0c' } },
  sabercat: { name: 'Frost Sabercat',   cost: 600,  kind: 'cat',     speed: 1.9, keys: ['sabercat', 'saber', 'tiger', 'cat'], z: 1.2, legH: 18, bx: 30, bh: 12, c: { body: '#e8f2fa', dark: '#9ab8d0', belly: '#ffffff', mane: '#5a7fa0', hoof: '#3a4a5a' } },
  gryphon:  { name: 'Gryphon',          cost: 800,  kind: 'gryphon', speed: 2.0, keys: ['gryphon', 'griffin'], fly: 16, wing: true, z: 1.26, legH: 18, bx: 28, bh: 13, c: { body: '#c08a4a', dark: '#8a5e30', belly: '#e0b47a', mane: '#f6f2ea', hoof: '#e8b440', wing: '#a8743e' } },
  drake:    { name: 'Ember Drake',      cost: 1000, kind: 'drake',   speed: 2.2, keys: ['drake', 'dragon'], fly: 24, wing: true, z: 1.36, legH: 20, bx: 34, bh: 15, c: { body: '#c0302a', dark: '#8a1e1a', belly: '#f0a050', mane: '#ffd24a', hoof: '#3a1410', wing: '#9a2420', glow: '#ff8a2a' } },
  deathcharger: { name: 'Deathcharger', cost: 0, drop: 'malgrim', from: 'Malgrim the Lich-Lord', aura: '#7dff8a', kind: 'skel', speed: 2.0, keys: ['deathcharger', 'death charger', 'charger'], z: 1.18, legH: 25, bx: 30, bh: 14, c: { body: '#e8e1cc', dark: '#9a917a', belly: '#f2ecdc', mane: '#7dff8a', hoof: '#3a4044' } },
  shadowfang:   { name: 'Shadowfang',   cost: 0, drop: 'umbrak', from: 'Umbrak the Night Stalker', aura: '#a070ff', kind: 'wolf', magic: 'shadow', speed: 2.0, keys: ['shadowfang', 'shadow wolf'], z: 1.16, legH: 19, bx: 27, bh: 11, c: { body: '#2e2838', dark: '#18141f', belly: '#4e4460', mane: '#8a5cff', hoof: '#120e18' } },
  frostmane:    { name: 'Frostmane Ram', cost: 0, drop: 'grumblefrost', from: 'Grumblefrost the Snow Tyrant', aura: '#9fe8ff', kind: 'ram', magic: 'frost', speed: 1.8, keys: ['frostmane', 'frost ram'], z: 1.12, legH: 17, bx: 25, bh: 14, c: { body: '#e4f6ff', dark: '#5a8ab0', belly: '#ffffff', mane: '#bfe8fa', hoof: '#6fb4dc', horn: '#8fd8f6' } },
  stormwing:    { name: 'Stormwing Gryphon', cost: 0, drop: 'nethrax', from: 'Nethrax the Sky Tyrant', aura: '#7fd0ff', kind: 'gryphon', magic: 'storm', speed: 2.2, keys: ['stormwing', 'storm gryphon'], fly: 18, wing: true, z: 1.3, legH: 18, bx: 28, bh: 13, c: { body: '#4a6a9a', dark: '#2a3f66', belly: '#dfe8f6', mane: '#ffffff', hoof: '#ffd84a', wing: '#3a5a8a' } },
  cinderwing:   { name: 'Cinderwing Drake', cost: 0, drop: 'ignaroth', from: 'Ignaroth the Undying Phoenix', aura: '#ff7a2a', kind: 'drake', lava: true, speed: 2.3, keys: ['cinderwing', 'cinder drake'], fly: 24, wing: true, z: 1.4, legH: 20, bx: 34, bh: 15, c: { body: '#2e2428', dark: '#161012', belly: '#5a221a', mane: '#ff9a3a', hoof: '#120c0c', wing: '#3a1a14', glow: '#ffb02e' } },
  moonsaber:    { name: 'Moonshadow Saber', cost: 0, drop: 'morvaen', from: 'Morvaen the Hollow Moon', aura: '#c8d0ff', kind: 'cat', magic: 'moon', speed: 2.1, keys: ['moonshadow', 'moonsaber', 'moon saber'], z: 1.24, legH: 18, bx: 30, bh: 12, c: { body: '#3a3462', dark: '#221e40', belly: '#c8c8f0', mane: '#e8e8ff', hoof: '#1a1830' } },
};
const MOUNT_IDS = Object.keys(MOUNTS); for (const k of MOUNT_IDS) MOUNTS[k].id = k;
// ───────────────────────── the stable ─────────────────────────
// Season 1. A viewer keeps mounts they own in the stable's stalls, and each mount in a stall gives its buff (STABLE_BUFF)
// to whichever of their heroes is in play. A mount can be ridden and stand in a stall at once. Stall 1 is open to
// everyone; the others open with gold (gold: bought with !stable buy, the cheapest first) or with an achievement (ach,
// n: a count of the viewer's achievements, as the shop's keys). d.stable: the mount in each stall ('' = empty);
// d.stalls: the numbers of the gold stalls bought. k: the stat it adds to, under the caps (hp, xp and gold: in %).
const STABLE_BUFF = {
  pony:     { k: 'haste', v: 1,   text: '+1% Haste: skills recharge faster' },   // was +5% gold: a stat like every other mount's
  wolf:     { k: 'crit',  v: 1,   text: '+1% chance to crit' },
  ram:      { k: 'armor', v: 1,   text: '+1 Armour: 1% less damage taken' },
  raptor:   { k: 'speed', v: 1.5, text: '+1.5% Attack and Cast Speed' },
  warhorse: { k: 'hp',    v: 3,   text: '+3% health' },
  sabercat: { k: 'cdmg',  v: 10,  text: '+10% Crit Damage' },
  gryphon:  { k: 'xp',    v: 5,   text: '+5% XP from bosses' },
  drake:    { k: 'power', v: 1.5, text: '+1.5% Attack and Spell Power' },
  // the boss mounts: rarer, so a little stronger
  deathcharger: { k: 'hp',    v: 5,   text: '+5% health' },
  shadowfang:   { k: 'crit',  v: 1.5, text: '+1.5% chance to crit' },
  frostmane:    { k: 'armor', v: 1.5, text: '+1.5 Armour: 1.5% less damage taken' },
  stormwing:    { k: 'haste', v: 1.5, text: '+1.5% Haste: skills recharge faster' },
  cinderwing:   { k: 'power', v: 2.5, text: '+2.5% Attack and Spell Power' },
  moonsaber:    { k: 'cdmg',  v: 15,  text: '+15% Crit Damage' },
};
const STALLS = [{}, { gold: 300 }, { ach: 'quest', n: 10, text: 'Finish 10 daily quests' }, { gold: 1500 }, { ach: 'boss', n: 100, text: 'Beat 100 bosses' }, { ach: 'raid', n: 10, text: 'Clear 10 raids' }];
const stallsBought = d => (Array.isArray(d && d.stalls) ? d.stalls.filter(i => STALLS[i] && STALLS[i].gold) : []);
const stallOpen = (d, i) => { const S = STALLS[i]; return !!S && (S.gold ? stallsBought(d).includes(i) : S.ach ? shopKeyHas(d, S) : true); };
const stallNextBuy = d => STALLS.findIndex((S, i) => S.gold && !stallsBought(d).includes(i));   // the gold stall !stable buy opens (-1: all bought)
const stableOf = d => {   // the mount in each stall: owned, one stall each, open stalls only
  const own = Array.isArray(d && d.mounts) ? d.mounts : [], st = Array.isArray(d && d.stable) ? d.stable : [], seen = new Set();
  return STALLS.map((S, i) => { const id = st[i]; if (!id || !MOUNTS[id] || !own.includes(id) || seen.has(id) || !stallOpen(d, i)) return ''; seen.add(id); return id; });
};
const stableBuffs = d => { const o = {}; for (const id of stableOf(d)) if (id && STABLE_BUFF[id]) { const B = STABLE_BUFF[id]; o[B.k] = (o[B.k] || 0) + B.v; } return o; };
const mountRaise = (M, d) => (M.legH + 2 * M.bh - 2) * (M.z || 1) - 16 * RACES[d.race].h * ([1, 0.9, 1.1, 0.82, 1.18][lookOf(d).height] || 1);   // the hero's hips on its back
// A mount, in the hero's own drawing space: facing right, feet at 0,0, in hero sizes. layer 'back' is what is behind the
// rider (far legs, tail, far wing), 'front' covers the rider's legs (body, near legs, saddle, neck and head).
// Painted like the bosses: shaded bodies, muscled legs, faces with a glint in the eye. M.z: the dearer mounts are bigger.
let mountBare = false;   // the mount icons: no saddle and no reins, the beast alone
function drawMount(M, layer, t, mv, seed, trim) {
  ctx.save(); const z = M.z || 1; ctx.scale(z, z);
  try { if (M.aura && layer === 'back') mountAura(M, t, seed); mountArt(M, layer, t, mv, seed, trim); } finally { ctx.restore(); }
}
// a boss mount's own light: a soft glow that breathes around it, and motes drifting up off it
function mountAura(M, t, seed) {
  const cy = -(M.legH + M.bh), r = (M.bx + M.legH) * 1.3, p = 0.75 + Math.sin(t * 2.2 + seed) * 0.25;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.34 * p;
  const g = ctx.createRadialGradient(0, cy, 2, 0, cy, r); g.addColorStop(0, M.aura); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-r, cy - r, 2 * r, 2 * r);
  ctx.globalAlpha /= 0.34 * p; ctx.fillStyle = M.aura;
  for (let k = 0; k < 7; k++) { const f = (t * 0.4 + k / 7 + seed * 0.13) % 1, x = Math.sin(k * 2.1 + seed) * M.bx * 1.1, y = cy + M.bh - f * (M.bh * 2.4 + M.legH); ctx.globalAlpha = 0.8 * Math.sin(f * Math.PI); ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// How far the saddle has moved up (negative) or down from where it sits at rest, in the caller's units: the rider
// is drawn this much lower so they ride the mount's stride instead of floating still above a bounding back.
// Matches the body's rise in mountArt: a bound per stride when running, a slow breath when standing.
function mountBob(M, t, mv, seed) {
  if (M.fly) return 0;   // flyers bob as one piece already (the caller lifts the whole mount)
  const ph = t * 9 * Math.min(1.3, M.speed / 1.6) + seed * 7;
  return -(mv ? Math.abs(Math.sin(ph)) * 2 : Math.sin(t * 2 + seed) * 0.6) * (M.z || 1);
}
// The rider's lean with the stride, in radians: forward as the mount pushes off, back as it lands. Only when running.
const mountLean = (M, t, mv, seed) => (mv && !M.fly ? Math.cos(t * 9 * Math.min(1.3, M.speed / 1.6) + seed * 7) * Math.sign(Math.sin(t * 9 * Math.min(1.3, M.speed / 1.6) + seed * 7)) * 0.035 : 0);
// ── painting helpers for the mounts (m2): every part is lit from the upper left like the heroes and their gear, with a
// darker rim. Gradients are made relative to a point and drawn there (m2at), so each one is made once and remembered.
const m2SH = new Map(), m2G = new Map();
const m2sh = (c, k) => { const key = c + '|' + k; let v = m2SH.get(key); if (v === undefined) { v = w2shd(c, k); if (m2SH.size > 4000) m2SH.clear(); m2SH.set(key, v); } return v; };
const m2q = v => Math.round(v * 4);
// a linear gradient through the colours cs (the lit one first) from x0, y0 to x1, y1
function m2lg(cs, x0, y0, x1, y1) {
  const key = cs.join('/') + '|' + m2q(x0) + '|' + m2q(y0) + '|' + m2q(x1) + '|' + m2q(y1);
  let G = m2G.get(key); if (G) return G;
  G = ctx.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i < cs.length; i++) G.addColorStop(i / (cs.length - 1), cs[i]);
  if (m2G.size > 3000) m2G.clear(); m2G.set(key, G); return G;
}
// a ball of radius r round 0, 0: cs[0] up-left, cs[1] in the middle, cs[2] at the far edge
function m2rg(cs, r) {
  const key = 'R' + cs.join('/') + '|' + m2q(r);
  let G = m2G.get(key); if (G) return G;
  G = ctx.createRadialGradient(-r * 0.38, -r * 0.42, r * 0.08, 0, 0, Math.max(r, 0.01) * 1.05); G.addColorStop(0, cs[0]); G.addColorStop(0.5, cs[1]); G.addColorStop(1, cs[2]);
  if (m2G.size > 3000) m2G.clear(); m2G.set(key, G); return G;
}
// fill the path already made with a remembered gradient, made relative to ox, oy
const m2at = (G, ox, oy) => { if (ox || oy) { ctx.translate(ox, oy); ctx.fillStyle = G; ctx.fill(); ctx.translate(-ox, -oy); } else { ctx.fillStyle = G; ctx.fill(); } };
const m2rim = (col, w = 0.75) => { ctx.strokeStyle = m2sh(col, -0.5); ctx.lineWidth = w; ctx.stroke(); };
// a rim that fades in from (x0, y0) to (x1, y1), made relative to ox, oy: where a part grows out of the body
const m2fade = (col, w, ox, oy, x0, y0, x1, y1) => { const rc = m2sh(col, -0.5); ctx.translate(ox, oy); ctx.strokeStyle = m2lg([w2rgba(rc, 0), rc], x0, y0, x1, y1); ctx.lineWidth = w; ctx.stroke(); ctx.translate(-ox, -oy); };
// a shaded ball with a rim
const m2ball = (x, y, r, col, hi = 0.4, lo = -0.4) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); m2at(m2rg([m2sh(col, hi), col, m2sh(col, lo)], r), x, y); m2rim(col, Math.min(0.7, r * 0.3)); };
// a gold or metal stud: a dark ring, the metal, a light point
const m2stud = (x, y, r, col) => { ctx.fillStyle = m2sh(col, -0.45); circle(x, y, r); ctx.fillStyle = col; circle(x - r * 0.12, y - r * 0.12, r * 0.72); ctx.fillStyle = m2sh(col, 0.6); circle(x - r * 0.32, y - r * 0.32, r * 0.3); };

function mountArt(M, layer, t, mv, seed, trim) {
  const frac = v => v - Math.floor(v), sh = m2sh, lg = m2lg, at = m2at, rim = m2rim;
  const c = M.c, k = M.kind, fly = !!M.fly, run = mv && !fly, ph = t * 9 * Math.min(1.3, M.speed / 1.6) + seed * 7;
  const L = M.legH, bx = M.bx, bh = M.bh, by = -(L + bh) - (run ? Math.abs(Math.sin(ph)) * 2 : Math.sin(t * 2 + seed) * 0.6), top = by - bh;
  const biped = k === 'raptor', lw = (biped ? 7 : 5) * Math.max(1, bx / 28);
  const ink = sh(c.dark, -0.6), lite = sh(c.body, 0.25), dark = '#16100e', gold = '#e6c35a', steel = '#aab4c0';
  const tw = Math.sin(t * 3 + seed) * 0.15 + (run ? Math.sin(ph) * 0.1 : 0), bob = run ? Math.sin(ph * 2) * 1.5 : 0;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const lit3 = (col, hi = 0.22, lo = -0.32) => [sh(col, hi), col, sh(col, lo)];   // the three tones of a lit part
  const shape = pts => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); };
  const seg = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const hiLine = (w = 0.6, a = 0.4) => { ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = w; ctx.stroke(); };   // a thin light line on the lit edge (path made by the caller)
  const qb = (x0, y0, cx, cy, x1, y1, u) => [(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * cx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * cy + u * u * y1];
  const along = (x0, y0, cx, cy, x1, y1, n) => { const out = []; for (let i = 0; i <= n; i++) out.push(...qb(x0, y0, cx, cy, x1, y1, i / n)); return out; };
  const limbPath = (pts, ws) => {   // the outline of a tapered limb (or neck, or tail) through [x0, y0, x1, y1, ...], ws = its width at each point
    const n = pts.length / 2, A = [], Lx = [], Ly = [], Rx = [], Ry = [];
    for (let i = 0; i < n - 1; i++) A.push(Math.atan2(pts[i * 2 + 3] - pts[i * 2 + 1], pts[i * 2 + 2] - pts[i * 2]));
    for (let i = 0; i < n; i++) {
      const a0 = A[Math.max(0, i - 1)], a1 = A[Math.min(n - 2, i)], dx = Math.cos(a0) + Math.cos(a1), dy = Math.sin(a0) + Math.sin(a1), d = Math.hypot(dx, dy);
      const a = d > 1e-6 ? Math.atan2(dy, dx) : a1, w = ws[i] / 2 * Math.min(1.5, 2 / Math.max(1.33, d)), nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
      Lx.push(pts[i * 2] + nx); Ly.push(pts[i * 2 + 1] + ny); Rx.push(pts[i * 2] - nx); Ry.push(pts[i * 2 + 1] - ny);
    }
    const side = (X, Y, from, to, st) => { for (let i = from + st; i !== to; i += st) ctx.quadraticCurveTo(X[i], Y[i], (X[i] + X[i + st]) / 2, (Y[i] + Y[i + st]) / 2); ctx.lineTo(X[to], Y[to]); };
    ctx.beginPath(); ctx.moveTo(Lx[0], Ly[0]); side(Lx, Ly, 0, n - 1, 1);
    ctx.arc(pts[n * 2 - 2], pts[n * 2 - 1], ws[n - 1] / 2, A[n - 2] + Math.PI / 2, A[n - 2] - Math.PI / 2, true);
    ctx.lineTo(Rx[n - 1], Ry[n - 1]); side(Rx, Ry, n - 1, 0, -1);
    ctx.arc(pts[0], pts[1], ws[0] / 2, A[0] - Math.PI / 2, A[0] + Math.PI / 2, true); ctx.closePath();
  };
  const limb = (pts, ws, fill, rc, ox = 0, oy = 0) => { limbPath(pts, ws); at(fill, ox, oy); if (rc) rim(rc, 0.7); };
  const lerpW = (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  const eye = (x, y, r, glow, slit) => {   // a round, shaded eye with a dark rim, a pupil and a white catch-light
    ctx.fillStyle = dark; circle(x, y, r + 0.45);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    if (glow) {
      glowOn(glow, r * 4); at(m2rg([sh(glow, 0.55), glow, sh(glow, -0.35)], r), x, y); glowOff();
      ctx.fillStyle = dark; if (slit) { ctx.beginPath(); ctx.ellipse(x + r * 0.1, y, r * 0.22, r * 0.82, 0, 0, TAU); ctx.fill(); } else circle(x + r * 0.18, y, r * 0.48);
    } else at(m2rg(['#6a4a36', '#2a1a12', '#0a0604'], r), x, y);
    ctx.fillStyle = '#ffffff'; circle(x + r * 0.3, y - r * 0.36, r * 0.36); ctx.fillStyle = 'rgba(255,255,255,.55)'; circle(x - r * 0.38, y + r * 0.36, r * 0.15);
  };
  const leafPath = (x, y, len, ang, w) => { const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len, nx = -Math.sin(ang) * w, ny = Math.cos(ang) * w, mx = (x + ex) / 2, my = (y + ey) / 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(mx + nx, my + ny, ex, ey); ctx.quadraticCurveTo(mx - nx, my - ny, x, y); };
  const leaf = (x, y, len, ang, w, col, rc, ox = 0, oy = 0) => { leafPath(x, y, len, ang, w); at(col, ox, oy); if (rc) rim(rc, 0.5); };   // one feather or tuft, from its root at x, y; col may be a gradient made relative to ox, oy
  const tuft = (list, rc) => {   // locks of hair or feathers [x, y, len, ang, w, fill]: one dark edge round them all, then each filled
    ctx.strokeStyle = sh(rc, -0.5); ctx.lineWidth = 1.1; for (const q of list) { leafPath(q[0], q[1], q[2], q[3], q[4]); ctx.stroke(); }
    for (const q of list) { leafPath(q[0], q[1], q[2], q[3], q[4]); at(q[5], q[6] || 0, q[7] || 0); }
  };
  const spark = (x, y, r, col) => { ctx.fillStyle = col; shape([x, y - r, x + r * 0.28, y - r * 0.28, x + r, y, x + r * 0.28, y + r * 0.28, x, y + r, x - r * 0.28, y + r * 0.28, x - r, y, x - r * 0.28, y - r * 0.28]); ctx.fill(); };
  const lick = (x, y, len, ang, w, p, col = '#ff7a1a', core = '#fff0b0') => {   // a lick of flame from x, y, flickering
    const fl = 0.72 + 0.28 * Math.sin(t * 7 + p * 1.7), a = ang + Math.sin(t * 3 + p) * 0.18;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= 0.6; leafPath(x, y, len * fl, a, w); ctx.fillStyle = col; ctx.fill();
    ctx.globalAlpha *= 0.9; leafPath(x, y, len * fl * 0.55, a, w * 0.45); ctx.fillStyle = core; ctx.fill();
    ctx.restore();
  };
  const lava = (pts, w, p = 0) => {   // a glowing crack of molten fire through [x0, y0, x1, y1, ...], pulsing
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.75 + 0.25 * Math.sin(t * 2.2 + seed + p);
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    glowOn('#ff6a10', w * 4); ctx.strokeStyle = '#e8400c'; ctx.lineWidth = w * 2; ctx.stroke(); glowOff();
    ctx.strokeStyle = '#ffd86a'; ctx.lineWidth = w * 0.75; ctx.stroke(); ctx.restore();
  };
  const spike = (pts, col) => { shape(pts); ctx.fillStyle = col; ctx.fill(); rim(col, 0.5); };   // a spike, quill or fin: one tone and a rim
  // the boss mounts' magic (M.magic): Shadowfang's shadow, Frostmane's frost, Stormwing's storm, Moonshadow's moon
  const mg = M.magic, hsh = v => frac(Math.sin(v) * 43758.5453);
  const zap = p => frac(t * 0.7 + p * 0.37) < 0.18;   // the storm's lightning: a flicker now and then
  const bolt = (x1, y1, x2, y2, p, w = 1) => {   // a jagged fork of lightning, a new shape each flicker
    const k2 = Math.floor(t * 14 + p * 7), len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.moveTo(x1, y1);
    for (let i = 1; i < 6; i++) { const u = i / 6, o = (hsh(k2 * 12.9 + i * 78.2 + p) - 0.5) * len * 0.3; ctx.lineTo(x1 + (x2 - x1) * u + nx * o, y1 + (y2 - y1) * u + ny * o); }
    ctx.lineTo(x2, y2); glowOn('#7fd0ff', 6); ctx.strokeStyle = 'rgba(120,200,255,.85)'; ctx.lineWidth = w * 2.4; ctx.stroke(); glowOff();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.9; ctx.stroke(); ctx.restore();
  };
  const ice = (x, y, h, a, w) => {   // a shard of ice from its root at x, y, h long, pointing at angle a (0 = straight up)
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); shape([-w, 0, -w * 0.7, -h * 0.65, 0, -h, w * 0.7, -h * 0.65, w, 0]);
    at(lg(['#ffffff', '#bfeaff', '#4a98cc'], -w, -h, w, 0), 0, 0); ctx.strokeStyle = 'rgba(30,80,130,.85)'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w * 0.2, -h * 0.9); ctx.lineTo(-w * 0.35, -h * 0.1); hiLine(0.5, 0.8); ctx.restore();
  };
  const flake = (x, y, r) => { ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + 0.3; ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.stroke(); };   // a snowflake

  // ── legs: thigh, shin and a foot of its kind; swinging when it walks, folded up in flight. Lit down the front, darker
  // behind; the far legs are the darker colour
  const leg = (x, off, near, w, tuck) => {
    const len = (L + bh * 0.6) / 2, hy = by + bh * 0.4, front = x > 0;
    const sway = Math.sin(t * 2.5 + seed + off) * 0.06;   // in flight the front legs hang a little forward and the hind legs trail
    const a1 = fly ? (front ? 0.35 : -0.7) + sway : run ? Math.sin(ph + off) * 0.5 : 0, a2 = fly ? (front ? -0.4 : 0.45) - sway : a1 - (run ? Math.max(0, Math.sin(ph + off + 1.6)) * 0.9 * tuck : 0);
    const kx = x + Math.sin(a1) * len + (fly ? 0 : front ? 1.5 : -2.5), ky = hy + Math.cos(a1) * len, fx = kx + Math.sin(a2) * len, fy = ky + Math.cos(a2) * len;
    const col = near ? c.body : c.dark, col2 = sh(col, -0.18);
    if (k === 'gryphon' && front) {   // an eagle's leg: feathered thigh, scaly gold shin, black talons
      const fm = near ? c.mane : sh(c.mane, -0.3), fh = near ? c.hoof : sh(c.hoof, -0.3);
      limb([x, hy, kx, ky], [w * 2, w * 1.3], lg(lit3(fm, 0.3, -0.25), -w * 1.2, 0, w * 1.4, len * 0.6), null, x, hy); m2fade(fm, 0.7, x, hy, 0, w * 0.3, 0, len * 0.7);
      limb([kx, ky, fx, fy - 1], [w * 0.8, w * 0.6], lg(lit3(fh, 0.3), -w * 0.6, 0, w * 0.6, 0), fh, kx, ky);
      ctx.strokeStyle = dark; ctx.lineWidth = 1.4; for (const d of [-1, 0.2, 1.3]) { ctx.beginPath(); ctx.moveTo(fx, fy - 1); ctx.quadraticCurveTo(fx + d * 3, fy - 1, fx + d * 3.6 + 1, fy + 0.6); ctx.stroke(); }
      return;
    }
    limb([x, hy, kx, ky, fx, fy - w * 0.5], [w * (biped ? 2.4 : 1.9), w * 1.05, w * 0.72], lg([sh(col, 0.2), col, col2, sh(col, -0.34)], -w * 1.2, -2, w * 1.6, len * 1.4), null, x, hy); m2fade(col, 0.75, x, hy, 0, w * 0.3, 0, len * 0.7);
    ctx.save(); ctx.globalAlpha *= near ? 0.2 : 0.08; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.22; seg(x - w * 0.35, hy + 2, kx - w * 0.2, ky); ctx.restore();   // light down its lit side
    if (k === 'horse' || k === 'ram') {   // a hoof, and a shaggy fetlock on the pony
      if (k === 'horse' && !M.armor) { const fc = near ? c.mane : sh(c.mane, -0.2); shape([fx - w * 0.9, fy - w * 1.7, fx + w * 0.9, fy - w * 1.6, fx + w * 1.1, fy - w * 0.6, fx - w * 1.2, fy - w * 0.5]); at(lg(lit3(fc, 0.25), -w, -w * 1.7, w, -w * 0.5), fx, fy); rim(fc, 0.5); }
      shape([fx - w * 0.62, fy - w * 0.95, fx + w * 0.62, fy - w * 0.95, fx + w * 0.92, fy, fx - w * 0.78, fy]); at(lg(lit3(c.hoof, 0.35, -0.3), -w * 0.7, -w, w * 0.8, 0), fx, fy); rim(c.hoof, 0.55);
      ctx.beginPath(); ctx.moveTo(fx - w * 0.5, fy - w * 0.82); ctx.lineTo(fx + w * 0.5, fy - w * 0.82); hiLine(0.5, 0.3);
      if (M.armor) { rr(fx - w * 0.75, fy - w * 2.4, w * 1.5, w * 1.4, 1.5); at(lg(['#f2f6fa', steel, '#5a6470'], -w * 0.7, -w * 2.4, w * 0.7, -w), fx, fy); rim(steel, 0.6); ctx.beginPath(); ctx.moveTo(fx - w * 0.5, fy - w * 2.2); ctx.lineTo(fx + w * 0.4, fy - w * 2.2); hiLine(0.5, 0.6); }
    } else if (k === 'wolf' || k === 'cat' || (k === 'gryphon' && !front)) {   // a padded paw with toes
      ctx.beginPath(); ctx.ellipse(fx + w * 0.45, fy - w * 0.42, w * 0.95, w * 0.5, 0, 0, TAU); at(lg(lit3(col2, 0.2), -w * 0.5, -w, w * 1.4, 0), fx, fy); rim(col2, 0.55);
      ctx.strokeStyle = sh(col2, -0.35); ctx.lineWidth = 0.8; for (const d of [0.1, 0.6]) seg(fx + w * (0.4 + d), fy - w * 0.75, fx + w * (0.45 + d), fy - w * 0.05);
    } else if (k === 'raptor' || k === 'drake') {   // three toes forward and a hooked claw
      const toes = () => { ctx.beginPath(); for (const [dx, dy] of [[1.5, -0.6], [1.0, -0.2], [-0.6, -0.4]]) { ctx.moveTo(fx, fy - 1.5); ctx.lineTo(fx + w * dx, fy + dy); } };
      toes(); ctx.strokeStyle = sh(col2, -0.5); ctx.lineWidth = w * 0.42 + 1; ctx.stroke(); ctx.strokeStyle = col2; ctx.lineWidth = w * 0.42; ctx.stroke();
      const cc = k === 'drake' ? '#2a2420' : '#e8e0c8'; for (const [dx, dy] of [[1.5, -0.6], [1.0, -0.2]]) { shape([fx + w * dx, fy + dy - 1, fx + w * dx + 2.6, fy + dy + 0.3, fx + w * dx, fy + dy + 0.8]); ctx.fillStyle = cc; ctx.fill(); rim(cc, 0.4); }
      if (k === 'raptor') { ctx.beginPath(); ctx.moveTo(fx + 1, fy - 2.5); ctx.quadraticCurveTo(fx + 3.5, fy - 6.5, fx + 1.5, fy - 7.5); ctx.strokeStyle = '#8a8270'; ctx.lineWidth = 2.1; ctx.stroke(); ctx.strokeStyle = '#ece4cc'; ctx.lineWidth = 1.3; ctx.stroke(); }   // the sickle claw
    }
  };

  // ── wings: a gryphon's feathers, a drake's membrane; both behind the rider. The far one is darker.
  const wing = far => {
    const f = Math.sin(t * (mv ? 8 : 2.5) + seed), dim = far ? -0.3 : 0;
    ctx.save(); ctx.translate(-bx * 0.1 + (far ? 5 : 0), top + 4); ctx.rotate(-f * 0.4 - (far ? 0.2 : 0));
    if (k === 'drake') {
      const W = sh(c.wing, dim), bone = sh(c.wing, -0.5 + dim), tips = [[-30, -50], [-46, -34], [-48, -14], [-34, 4]], wr = [-14, -40];
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wr[0], wr[1]);
      ctx.lineTo(...tips[0]); ctx.quadraticCurveTo(-32, -38, ...tips[1]); ctx.quadraticCurveTo(-38, -22, ...tips[2]); ctx.quadraticCurveTo(-34, -8, ...tips[3]); ctx.quadraticCurveTo(-16, 0, 0, 6); ctx.closePath();
      at(lg([sh(W, 0.24), W, sh(W, -0.2)], -40, -44, -4, 2), 0, 0); rim(W, 0.8);
      if (!far && c.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.18 + 0.1 * Math.sin(t * 3 + seed); ctx.strokeStyle = c.glow; ctx.lineWidth = 0.9; for (const [x, y] of tips) { ctx.beginPath(); ctx.moveTo(wr[0], wr[1]); ctx.quadraticCurveTo((wr[0] + x) / 2 + 3, (wr[1] + y) / 2 + 4, x, y); ctx.stroke(); } ctx.restore(); }   // embers glowing in its veins
      if (M.lava) {
        ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wr[0], wr[1]); ctx.lineTo(...tips[0]); ctx.quadraticCurveTo(-32, -38, ...tips[1]); ctx.quadraticCurveTo(-38, -22, ...tips[2]); ctx.quadraticCurveTo(-34, -8, ...tips[3]); ctx.quadraticCurveTo(-16, 0, 0, 6); ctx.closePath(); ctx.clip();
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= (far ? 0.4 : 0.75) * (0.8 + 0.2 * Math.sin(t * 2.5 + seed));
        const wg = ctx.createRadialGradient(wr[0], wr[1], 6, wr[0], wr[1], 46); wg.addColorStop(0, 'rgba(0,0,0,0)'); wg.addColorStop(0.55, 'rgba(160,40,8,.35)'); wg.addColorStop(1, 'rgba(255,120,30,.95)'); ctx.fillStyle = wg; ctx.fillRect(-60, -60, 70, 72);
        ctx.restore();
        ctx.beginPath(); ctx.moveTo(...tips[0]); ctx.quadraticCurveTo(-32, -38, ...tips[1]); ctx.quadraticCurveTo(-38, -22, ...tips[2]); ctx.quadraticCurveTo(-34, -8, ...tips[3]);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowOn('#ff6a10', 6); ctx.strokeStyle = far ? 'rgba(255,110,30,.5)' : '#ff8a2a'; ctx.lineWidth = 1.6; ctx.stroke(); glowOff(); ctx.restore();
        if (!far) for (let i = 0; i < tips.length; i++) { const [x, y] = tips[i]; lick(x, y, 10 + (i % 2) * 3, Math.atan2(y - wr[1], x - wr[0]) - 0.5, 3.6, i * 1.9 + seed); }   // fire off each wingtip
      }
      const bones = fingers => { ctx.beginPath(); if (fingers) for (const [x, y] of tips) { ctx.moveTo(wr[0], wr[1]); ctx.lineTo(x, y); } else { ctx.moveTo(0, 0); ctx.lineTo(wr[0], wr[1]); } };
      for (const [fg, bw] of [[true, 1.8], [false, 3]]) { bones(fg); ctx.strokeStyle = sh(bone, -0.45); ctx.lineWidth = bw + 1; ctx.stroke(); ctx.strokeStyle = bone; ctx.lineWidth = bw; ctx.stroke(); ctx.save(); ctx.translate(-bw * 0.2, -bw * 0.12); bones(fg); ctx.strokeStyle = sh(bone, 0.3); ctx.lineWidth = bw * 0.3; ctx.stroke(); ctx.restore(); }
      spike([wr[0] - 1, wr[1] - 1, wr[0] + 2, wr[1] - 7, wr[0] + 2.5, wr[1]], sh(c.mane, dim - 0.2));   // the claw on its wrist
    } else {
      const W = sh(c.wing, dim), C2 = sh(c.belly, dim), lt = sh(c.wing, 0.2 + dim), fr = sh(W, -0.45);
      const fW = lg(lit3(W, 0.18, -0.3), -36, -62, -4, -12), fL = lg(lit3(lt, 0.18, -0.3), -36, -62, -4, -12);
      for (let i = 0; i < 7; i++) {   // the long flight feathers, fanned from the hand of the wing
        const u = i / 6, x = -20 + u * 16, y = -40 + u * 30, ang = -2.15 - u * 0.9 - f * 0.08, len = 24 - u * 8;
        leaf(x, y, len, ang, 4, i % 2 ? fW : fL, fr); ctx.save(); ctx.globalAlpha *= 0.4; ctx.strokeStyle = fr; ctx.lineWidth = 0.7; seg(x, y, x + Math.cos(ang) * len * 0.9, y + Math.sin(ang) * len * 0.9); ctx.restore();
      }
      if (mg === 'storm') {
        const tip = i => { const u = i / 6, x = -20 + u * 16, y = -40 + u * 30, ang = -2.15 - u * 0.9 - f * 0.08, len = 24 - u * 8; return [x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len]; };
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= far ? 0.35 : 0.85; glowOn('#7fd0ff', 4); ctx.strokeStyle = '#a8e4ff'; ctx.lineWidth = 1.5;
        for (let i = 0; i < 7; i++) { const [x, y, ex, ey] = tip(i); seg(x + (ex - x) * 0.62, y + (ey - y) * 0.62, ex, ey); }
        glowOff(); ctx.restore();
        if (!far && zap(2)) { const a = tip(0), b = tip(3), d = tip(6); bolt(a[2], a[3], b[2], b[3], 2); bolt(b[2], b[3], d[2], d[3], 3); }
      }
      ctx.beginPath(); ctx.moveTo(2, 4); ctx.quadraticCurveTo(-4, -30, -22, -44); ctx.quadraticCurveTo(-22, -24, -8, 2); ctx.closePath(); at(lg(lit3(C2, 0.2, -0.2), -20, -40, -2, 0), 0, 0); rim(C2, 0.7);   // the arm and its small feathers
      ctx.beginPath(); ctx.moveTo(1, 0); ctx.quadraticCurveTo(-5, -28, -21, -42); hiLine(0.6, 0.35);
      const cv = lg(lit3(sh(C2, -0.12), 0.15, -0.2), -16, -34, -2, -6); for (let i = 0; i < 5; i++) { const u = i / 4; leaf(-3 - u * 13, -6 - u * 28, 9, -2.4, 2.4, cv, sh(C2, -0.2)); }
    }
    ctx.restore();
  };

  // ── the saddle: a blanket in the rider's colour, the leather seat, a girth and a stirrup
  const drawSaddle = (sy, bare) => {   // bare: no blanket (the skeleton, so its ribs show)
  if (mountBare) return;
  if (!bare) {
  ctx.beginPath(); ctx.moveTo(-14, sy - 2); ctx.lineTo(13, sy - 2); ctx.lineTo(14, sy + bh * 0.85); ctx.lineTo(0, sy + bh + 3.5); ctx.lineTo(-14, sy + bh * 0.85); ctx.closePath();
  at(lg(lit3(trim, 0.24, -0.38), -12, -3, 10, bh + 4), 0, sy); rim(trim, 0.75);
  ctx.beginPath(); ctx.moveTo(-12, sy + bh * 0.7); ctx.lineTo(0, sy + bh + 1); ctx.lineTo(12, sy + bh * 0.7); ctx.strokeStyle = sh(gold, -0.4); ctx.lineWidth = 1.9; ctx.stroke(); ctx.strokeStyle = gold; ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.beginPath(); ctx.rect(3, sy + bh * 0.6, 3.2, by + bh * 0.92 - sy - bh * 0.6); at(lg(['#6a4a2e', '#3a2616', '#22150a'], 0, 0, 3.2, 0), 3, 0);   // the girth
  ctx.beginPath(); ctx.moveTo(-13, sy + 2); ctx.quadraticCurveTo(-14.5, sy - 8, -9.5, sy - 8.5); ctx.quadraticCurveTo(-5, sy - 2.5, 3, sy - 2.5); ctx.quadraticCurveTo(7.5, sy - 3, 8.5, sy - 9.5); ctx.quadraticCurveTo(13, sy - 9, 13, sy + 2); ctx.closePath();
  at(lg(['#b8804e', '#6a4226', '#3a2414'], -12, -9, 8, 3), 0, sy); rim('#6a4226', 0.8);
  ctx.beginPath(); ctx.moveTo(-12.6, sy); ctx.quadraticCurveTo(-13.6, sy - 7.6, -9.6, sy - 7.7); ctx.moveTo(-6, sy - 2); ctx.quadraticCurveTo(-1, sy - 1.6, 3, sy - 1.6); hiLine(0.6, 0.35);
  m2stud(-10, sy - 6.5, 1.4, gold); m2stud(10, sy - 7.5, 1.4, gold); m2stud(-9, sy + 0.5, 1, gold); m2stud(9, sy + 0.5, 1, gold);
  ctx.strokeStyle = '#3a2616'; ctx.lineWidth = 1.5; seg(0, sy + 1, 0.5, sy + 8 + bh * 0.4);
  ctx.beginPath(); ctx.arc(0.5, sy + 10 + bh * 0.4, 2.4, 0, TAU); ctx.strokeStyle = '#5a554c'; ctx.lineWidth = 2.1; ctx.stroke(); ctx.strokeStyle = '#cfc8b8'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.beginPath(); ctx.arc(0.5, sy + 10 + bh * 0.4, 2.4, Math.PI * 1.05, Math.PI * 1.6); hiLine(0.6, 0.8);   // the stirrup

  };

  // ── a skeleton horse (the Deathcharger): bare bones and iron shoes, a green soul-fire burning in its ribs, glowing
  // eyes in a horse's skull, and a mane and tail of ghost flame. Drawn whole here, in both layers.
  if (k === 'skel') {
    const bone = c.body, boneD = c.dark, edge = sh(c.dark, -0.6), fire = M.aura || c.mane, nod = run ? Math.sin(ph * 2) * 0.06 : Math.sin(t * 1.3 + seed) * 0.03;
    const B = (x1, y1, x2, y2, w, col = bone) => {   // one bone: a dark edge, the bone, a knob at each end, light along it
      ctx.strokeStyle = edge; ctx.lineWidth = w + 1.5; seg(x1, y1, x2, y2);
      for (const [x, y] of [[x1, y1], [x2, y2]]) { ctx.fillStyle = edge; circle(x, y, w * 0.8 + 0.75); }
      ctx.strokeStyle = col; ctx.lineWidth = w; seg(x1, y1, x2, y2);
      for (const [x, y] of [[x1, y1], [x2, y2]]) { ctx.fillStyle = col; circle(x, y, w * 0.8); }
      ctx.save(); ctx.globalAlpha *= 0.45; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(0.5, w * 0.24); const ox = -w * 0.18, oy = -w * 0.22;
      seg(x1 + (x2 - x1) * 0.2 + ox, y1 + (y2 - y1) * 0.2 + oy, x1 + (x2 - x1) * 0.8 + ox, y1 + (y2 - y1) * 0.8 + oy); ctx.restore();
    };
    const flame = (x, y, len, ang, w, p) => {   // a lick of ghost fire, flickering
      const fl = 0.72 + 0.28 * Math.sin(t * 7 + p * 1.7), a = ang + Math.sin(t * 3 + p) * 0.18;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= 0.5; leafPath(x, y, len * fl, a, w); ctx.fillStyle = fire; ctx.fill();
      ctx.globalAlpha *= 0.9; leafPath(x, y, len * fl * 0.55, a, w * 0.45); ctx.fillStyle = '#eaffee'; ctx.fill();
      ctx.restore();
    };
    const legB = (x, off, near, tuck) => {
      const len = (L + bh * 0.6) / 2, hy = by + bh * 0.4, front = x > 0;
      const a1 = run ? Math.sin(ph + off) * 0.5 : 0, a2 = a1 - (run ? Math.max(0, Math.sin(ph + off + 1.6)) * 0.9 * tuck : 0);
      const kx = x + Math.sin(a1) * len + (front ? 1.5 : -2.5), ky = hy + Math.cos(a1) * len, fx = kx + Math.sin(a2) * len, fy = ky + Math.cos(a2) * len, col = near ? bone : boneD;
      B(x, hy - 3, kx, ky, 3.8, col); B(kx, ky, fx, fy - 3, 2.6, col);
      shape([fx - 3, fy - 3.4, fx + 2.8, fy - 3.4, fx + 3.8, fy, fx - 3.2, fy]); ctx.fillStyle = near ? c.hoof : sh(c.hoof, -0.3); ctx.fill(); rim(c.hoof, 0.5);   // an iron shoe
      ctx.beginPath(); ctx.moveTo(fx - 2.6, fy - 3); ctx.lineTo(fx + 2.4, fy - 3); hiLine(0.5, 0.35);
    };
    const spine = along(-bx * 0.95, top + 6, 0, top - 3, bx * 0.62, top, 9);
    if (layer === 'back') {
      legB(bx * 0.55 + 3, Math.PI, false, 1); legB(-bx * 0.55 + 3, 0, false, -1);
      ctx.save(); ctx.globalAlpha *= 0.8; for (let i = 0; i < 7; i++) { const x = -bx * 0.22 + i * bx * 0.15 + 3; ctx.strokeStyle = sh(boneD, -0.35); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x, top + 3); ctx.quadraticCurveTo(x + 8, by, x - 1, by + bh * 0.8); ctx.stroke(); } ctx.restore();   // the far ribs
      ctx.save(); ctx.translate(-bx * 0.94, top + 6); ctx.rotate(tw);   // the tail: bones curling down, wrapped in ghost fire
      const tp = along(0, 0, -11, 2, -12, 17 + Math.sin(t * 2 + seed) * 2, 5);
      for (let i = 0; i < 4; i++) flame(tp[i * 2 + 2], tp[i * 2 + 3], 13 + i * 3, 1.75 + i * 0.12 + (run ? 0.7 : 0), 3.4, i + seed);
      for (let i = 0; i < 5; i++) B(tp[i * 2], tp[i * 2 + 1], tp[i * 2 + 2], tp[i * 2 + 3], 2.4 - i * 0.32, boneD);
      ctx.restore();
      return;
    }
    // the soul-fire in its chest, behind the bones
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.8 + 0.2 * Math.sin(t * 3 + seed);
    const g = ctx.createRadialGradient(bx * 0.15, by + 2, 1, bx * 0.15, by + 2, bh * 1.6); g.addColorStop(0, '#f4fff4'); g.addColorStop(0.25, fire); g.addColorStop(0.6, 'rgba(60,200,90,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx * 0.15, by + 2, bh * 1.6, 0, TAU); ctx.fill();
    ctx.restore();
    for (let i = 0; i < 5; i++) flame(-bx * 0.2 + i * bx * 0.18, by + bh * 0.55, 10 + (i % 2) * 4, -1.57 + (i - 2) * 0.12, 4, i * 2.1 + seed);   // flames licking up inside its ribs
    // the pelvis and the shoulder blade
    ctx.beginPath(); ctx.ellipse(-bx * 0.7, by - bh * 0.3, bx * 0.23, bh * 0.52, -0.4, 0, TAU); at(lg(lit3(bone, 0.2, -0.3), -bx * 0.2, -bh * 0.5, bx * 0.2, bh * 0.5), -bx * 0.7, by - bh * 0.3); rim(bone, 0.8);
    ctx.fillStyle = 'rgba(20,24,20,.75)'; ctx.beginPath(); ctx.ellipse(-bx * 0.68, by - bh * 0.18, bx * 0.09, bh * 0.22, -0.4, 0, TAU); ctx.fill();
    shape([bx * 0.38, top + 2, bx * 0.72, top - 1, bx * 0.66, by + bh * 0.35, bx * 0.5, by + bh * 0.3]); at(lg(lit3(bone, 0.2, -0.3), bx * 0.4, top, bx * 0.7, by), 0, 0); rim(bone, 0.8);
    // the ribs, curving down to the breastbone
    for (let i = 0; i < 7; i++) {
      const x = -bx * 0.32 + i * bx * 0.16, y0 = top + 3, ex = x - 1.5, ey = by + bh * (0.86 - Math.abs(i - 3) * 0.04);
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.quadraticCurveTo(x + 9, by - 1, ex, ey); ctx.strokeStyle = edge; ctx.lineWidth = 3.6; ctx.stroke(); ctx.strokeStyle = bone; ctx.lineWidth = 2.3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 0.6, y0 + 1); ctx.quadraticCurveTo(x + 8, by - 2, ex + 1.5, ey - 3); hiLine(0.55, 0.4);
    }
    B(bx * 0.82, by + bh * 0.5, -bx * 0.3, by + bh * 0.86, 2.4);   // the breastbone
    for (let i = 0; i < 9; i++) B(spine[i * 2], spine[i * 2 + 1], spine[i * 2 + 2], spine[i * 2 + 3], 3.6);   // the spine, and a spur up off each bone
    for (let i = 1; i < 9; i++) B(spine[i * 2], spine[i * 2 + 1] - 1, spine[i * 2] - 1.2, spine[i * 2 + 1] - 4.5, 1.6);
    legB(bx * 0.55, 0, true, 1); legB(-bx * 0.55, Math.PI, true, -1);
    const sy = top + bh * 0.2; drawSaddle(sy, true);
    // the neck: a chain of bones up to the skull, with the ghost-fire mane along it
    const hx = bx + 8, hy = top - 14 + bob, neck = along(bx * 0.58, top + 1, bx * 0.8, top - 6, hx - 5, hy + 1, 5);
    for (let i = 0; i < 5; i++) flame(neck[i * 2] - 1, neck[i * 2 + 1] - 2, 12 - i, -2.3 + i * 0.08 + (run ? -0.4 : 0), 3.4, i * 1.3 + seed);
    for (let i = 0; i < 5; i++) B(neck[i * 2], neck[i * 2 + 1], neck[i * 2 + 2], neck[i * 2 + 3], 4 - i * 0.2);
    // the skull, its jaw working a little
    ctx.save(); ctx.translate(hx + 3, hy + 1); ctx.rotate(0.55 + nod);
    const jaw = 0.1 + Math.max(0, Math.sin(t * 1.7 + seed) - 0.6) * 0.5;
    ctx.save(); ctx.translate(-3, 3); ctx.rotate(jaw);
    shape([0, 0, 18.5, 0.6, 17.5, 3.2, 3, 4.6, -3.5, 3]); at(lg(lit3(boneD, 0.15, -0.3), 0, 0, 0, 4), 0, 0); rim(boneD, 0.7);
    ctx.strokeStyle = '#f4eedc'; ctx.lineWidth = 0.9; for (let x = 7; x < 18; x += 2.2) seg(x, 0.3, x + 0.2, -1.6);   // the lower teeth
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(-9, -5.5); ctx.quadraticCurveTo(2, -9, 12, -5.5); ctx.quadraticCurveTo(17.5, -3, 17, 1); ctx.lineTo(15.5, 2.8); ctx.lineTo(-1, 3.4); ctx.quadraticCurveTo(-8, 5.5, -10.5, 1); ctx.quadraticCurveTo(-11, -3, -9, -5.5); ctx.closePath();
    at(lg(lit3(bone, 0.25, -0.3), -6, -9, 6, 4), 0, 0); rim(bone, 0.8);
    ctx.beginPath(); ctx.moveTo(-6, -6.5); ctx.quadraticCurveTo(3, -8.6, 11.5, -5.4); hiLine(0.7, 0.55);
    ctx.fillStyle = sh(boneD, -0.15); ctx.beginPath(); ctx.moveTo(2, 1.5); ctx.quadraticCurveTo(7, -1.5, 12, 0.5); ctx.quadraticCurveTo(7, 2.5, 2, 1.5); ctx.fill();   // the cheekbone's hollow
    ctx.strokeStyle = '#f4eedc'; ctx.lineWidth = 0.9; for (let x = 6; x < 16; x += 2.2) seg(x, 3.2, x + 0.2, 4.8);   // the upper teeth
    ctx.strokeStyle = edge; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-4, -7.2); ctx.lineTo(-2.5, -5); ctx.lineTo(-3.5, -3.6); ctx.stroke();   // a crack
    ctx.fillStyle = '#0c100c'; ctx.beginPath(); ctx.ellipse(-1.5, -2.4, 3.2, 2.5, 0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(14, -1.4, 1.7, 1.1, 0.3, 0, TAU); ctx.fill();   // the eye socket and the nose
    glowOn(fire, 7); ctx.fillStyle = fire; circle(-1.1, -2.3, 1.35 + Math.sin(t * 4 + seed) * 0.15); ctx.fillStyle = '#eaffee'; circle(-0.9, -2.5, 0.55); glowOff();
    ctx.restore();
    flame(hx - 3, hy - 5, 13, -1.95, 3.6, 7 + seed);   // a forelock of fire
    const r = 0.55 + nod, bitX = hx + 3 + Math.cos(r) * 11 - Math.sin(r) * 4.5, bitY = hy + 1 + Math.sin(r) * 11 + Math.cos(r) * 4.5;
    if (!mountBare) { ctx.strokeStyle = sh(trim, -0.35); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bitX, bitY); ctx.quadraticCurveTo((bitX + 9) / 2, Math.max(bitY, sy) + 5, 9, sy - 6); ctx.stroke(); }   // the reins
    return;
  }

  // ───────── behind the rider ─────────
  if (layer === 'back') {
    if (M.lava) {   // smoke and embers streaming off it: back along its path when it moves, up when it hovers
      const back = mv ? 75 : 22, rise = mv ? 26 : 46;
      for (let i = 0; i < 6; i++) { const q = frac(t * 0.32 + i / 6 + seed * 0.13), x = -bx * 0.7 - q * back, y = by - bh * 0.6 - q * rise + Math.sin(i * 2.1 + t) * 4; ctx.fillStyle = `rgba(46,38,38,${0.3 * (1 - q) * Math.min(1, q * 5)})`; circle(x, y, 4 + q * 11); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a0 = ctx.globalAlpha;
      for (let i = 0; i < 16; i++) { const q = frac(t * 0.55 + i / 16 + seed * 0.29), x = -bx * 0.8 + frac(i * 0.618) * bx * 0.9 - q * back, y = by - bh * 0.2 - q * rise + Math.sin(i * 2.7 + t * 3) * 5;
        ctx.globalAlpha = a0 * (1 - q); glowOn('#ff7a1a', 5); ctx.fillStyle = i % 3 ? '#ffb02e' : '#fff0b0'; circle(x, y, 1.9 * (1 - q) + 0.5); glowOff(); }
      ctx.restore();
    }
    if (mg === 'shadow') {   // shadow smoke curling off it, back along its path, and a pool of dark mist where it stands
      ctx.save(); ctx.globalAlpha *= 0.6; const pg = ctx.createRadialGradient(0, -1, 2, 0, -1, bx * 1.4); pg.addColorStop(0, 'rgba(70,24,130,.9)'); pg.addColorStop(1, 'rgba(20,0,40,0)'); ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(0, -1, bx * 1.4, 6, 0, 0, TAU); ctx.fill(); ctx.restore();
      const back = mv ? 70 : 16, rise = mv ? 16 : 30;
      for (let i = 0; i < 9; i++) { const q = frac(t * 0.3 + i / 9 + seed * 0.17), x = -bx * 0.7 + frac(i * 0.618) * bx * 0.9 - q * back, y = by + bh * 0.3 - q * rise + Math.sin(i * 2.3 + t * 1.5) * 4; ctx.fillStyle = `rgba(38,16,66,${0.5 * (1 - q) * Math.min(1, q * 4)})`; circle(x, y, 3.5 + q * 10); }
      for (let i = 0; i < 4; i++) { const q = frac(t * 0.45 + i / 4 + seed * 0.21); ctx.save(); ctx.globalAlpha *= 1 - q; lick(-bx * 0.6 + i * bx * 0.4 - q * back * 0.5, top + 2, 8 + i % 2 * 4, -1.57 - (mv ? 0.9 : 0.25), 3, i * 1.7 + seed, '#7a4cff', '#e6dcff'); ctx.restore(); }   // violet wisps rising
    } else if (mg === 'frost') {   // snow drifting down round it
      ctx.save(); ctx.strokeStyle = '#eef9ff'; ctx.lineWidth = 0.8; const a0 = ctx.globalAlpha;
      for (let i = 0; i < 8; i++) { const q = frac(t * 0.22 + i / 8 + seed * 0.11), x = -bx * 1.3 + frac(i * 0.37 + seed * 0.07) * bx * 2.8 + Math.sin(t * 1.3 + i) * 3, y = -(L + bh) * 2.3 + q * (L + bh) * 2.3; ctx.globalAlpha = a0 * Math.sin(q * Math.PI) * 0.9; flake(x, y, 1.6 + (i % 3) * 0.6); }
      ctx.restore();
    } else if (mg === 'storm') {   // the storm cloud it rides on, lit from inside when the lightning flickers
      const lit = zap(0);
      const puffs = (n, y0, r0, dr) => { ctx.beginPath(); for (let i = 0; i < n; i++) { const x = -bx * 1.1 + i * bx * 2.2 / (n - 1), y = y0 + Math.sin(i * 1.7 + t * 1.2) * 1.2 + (i % 2) * 1.5, r = r0 + ((i * 7) % 3) * dr - Math.abs(i - (n - 1) / 2) * 0.6; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); } };
      ctx.save(); ctx.globalAlpha *= 0.9;   // one soft mass, lit from above; a lighter row of puffs on its top
      puffs(9, 5, 6, 2); ctx.fillStyle = lg(lit ? ['#e8f6ff', '#7a90b0', '#343c50'] : ['#7a8498', '#4a5266', '#262b38'], 0, -6, 0, 14); ctx.fill();
      puffs(7, 1, 4.5, 1.5); ctx.globalAlpha *= 0.7; ctx.fillStyle = lg(lit ? ['#ffffff', '#b8d4f0', 'rgba(120,150,190,0)'] : ['#b4bccb', '#7e889c', 'rgba(80,90,110,0)'], 0, -5, 0, 6); ctx.fill();
      ctx.restore();
      if (lit) bolt(-bx * 0.2 + hsh(Math.floor(t * 0.7)) * bx * 0.6, 8, -bx * 0.3 + hsh(Math.floor(t * 0.7) + 3) * bx * 0.8, 30, 9, 1.1);
    } else if (mg === 'moon') {   // starlight left behind where it treads
      ctx.save(); const a0 = ctx.globalAlpha;
      for (let i = 0; i < 9; i++) { const q = frac(t * 0.5 + i / 9 + seed * 0.19), x = -bx * 0.6 + frac(i * 0.618) * bx * 1.2 - q * (mv ? 60 : 8), y = -2 - frac(i * 0.37) * 10 - q * 8; ctx.globalAlpha = a0 * (1 - q); glowOn('#c8d0ff', 5); spark(x, y, 1.2 + (1 - q) * 1.6, i % 3 ? '#dfe4ff' : '#ffffff'); glowOff(); }
      ctx.restore();
    }
    if (biped) leg(-bx * 0.1 + 3, Math.PI, false, lw, -1); else { leg(bx * 0.55 + 3, Math.PI, false, lw, 1); leg(-bx * 0.55 + 3, 0, false, lw, -1); }
    ctx.save(); ctx.translate(-bx * 0.9, by - bh * 0.3); ctx.rotate(tw);   // the tail
    if (k === 'horse') {
      const strand = i => { const s = (i - 2.5) * 1.6, sway = Math.sin(t * 2.4 + seed + i * 0.6) * 2 + (run ? Math.sin(ph + i) * 3 : 0); ctx.beginPath(); ctx.moveTo(0, -2); ctx.bezierCurveTo(-8 + s, 0, -14 + s + sway * 0.5, 10, -12 + s * 1.4 + sway, 26 - Math.abs(s)); return 3.2 - Math.abs(i - 2.5) * 0.35; };
      for (let i = 0; i < 6; i++) { ctx.lineWidth = strand(i) + 1; ctx.strokeStyle = sh(c.mane, -0.45); ctx.stroke(); }   // long strands, swishing: a dark edge under them all, then each lit
      for (let i = 0; i < 6; i++) { ctx.lineWidth = strand(i); ctx.strokeStyle = i % 2 ? c.mane : sh(c.mane, 0.18); ctx.stroke(); }
      for (const i of [1, 3]) { ctx.save(); ctx.translate(-0.6, -0.3); ctx.lineWidth = strand(i) * 0.3; ctx.strokeStyle = sh(c.mane, 0.32); ctx.stroke(); ctx.restore(); }
      m2ball(-1, -1, 3.2, c.mane, 0.3);
    } else if (k === 'wolf') {   // a bushy tail with a pale tip
      ctx.rotate(-0.45);
      for (let i = 0; i < 3; i++) leaf(-7 - i * 6, 4.5, 3.5, 2.2, 1.4, c.dark, c.dark);
      ctx.beginPath(); ctx.moveTo(2, -3); ctx.quadraticCurveTo(-10, -8, -24, -2); ctx.quadraticCurveTo(-28, 1, -24, 4); ctx.quadraticCurveTo(-10, 7, 2, 3); ctx.closePath(); at(lg([sh(c.body, 0.22), c.body, c.dark], -12, -7, -8, 6), 0, 0); rim(c.body, 0.7);
      ctx.beginPath(); ctx.moveTo(-18, -4); ctx.quadraticCurveTo(-29, 0, -18, 4); ctx.quadraticCurveTo(-21, 0, -18, -4); at(lg([sh(c.belly, 0.3), c.belly, sh(c.belly, -0.15)], -24, -4, -20, 4), 0, 0);
      ctx.beginPath(); ctx.moveTo(-6, -5.6); ctx.quadraticCurveTo(-14, -6.4, -22, -3); hiLine(0.6, 0.3);
      if (mg === 'shadow') for (let i = 0; i < 3; i++) lick(-23, 0, 12 + i * 3, Math.PI + (i - 1) * 0.35 - 0.2, 3.6, i * 1.9 + seed, '#7a4cff', '#e6dcff');   // its tip trails off into shadow fire
    } else if (k === 'ram') { m2ball(-2, 0, 5, c.belly, 0.5, -0.2); m2ball(-3.5, 1.5, 3, c.mane, 0.35, -0.25); }
    else if (k === 'raptor') {   // long and stiff, banded, with quills at the end
      const p = along(4, 0, -16, -5, -34, -7 + Math.sin(t * 2 + seed) * 2, 5);
      for (let i = 0; i < 3; i++) leaf(p[10], p[11], 9 - i, Math.PI + (i - 1) * 0.35, 1.8, i === 1 ? c.mane : sh(c.mane, -0.25), c.mane);
      limb(p, lerpW(6, 13, 3), lg([lite, c.body, c.dark], -14, -12, -10, 6), c.body);
      ctx.fillStyle = c.dark; ctx.save(); ctx.globalAlpha *= 0.7; for (let i = 1; i < 5; i++) { const [x, y] = [p[i * 2], p[i * 2 + 1]], w = 12 - i * 1.9; ctx.fillRect(x - 1.4, y - w / 2, 2.8, w * 0.6); } ctx.restore();
    } else if (k === 'cat' || k === 'gryphon') {   // a long curling tail; a cat's banded, a gryphon's with a tuft
      const p = along(0, 0, -20, 4, -24, -16 + Math.sin(t * 1.7 + seed) * 2, 6), tc = k === 'cat' ? c.body : c.dark;
      limb(p, lerpW(7, 5, 3), lg(lit3(tc, 0.22, -0.3), -18, -12, -10, 6), tc);
      if (k === 'cat') { ctx.strokeStyle = c.mane; ctx.lineWidth = 1.8; for (let i = 2; i < 7; i++) { const x = p[i * 2], y = p[i * 2 + 1], a = Math.atan2(y - p[i * 2 - 1], x - p[i * 2 - 2]) + Math.PI / 2, w = 2.6 - i * 0.15; seg(x - Math.cos(a) * w, y - Math.sin(a) * w, x + Math.cos(a) * w, y + Math.sin(a) * w); } }   // bands round it
      else for (let i = 0; i < 4; i++) leaf(p[12], p[13], 7, -1.9 + i * 0.4, 2, i % 2 ? c.dark : sh(c.dark, -0.25), c.dark);
      if (mg === 'storm' && zap(1)) bolt(p[12], p[13], p[12] - 9, p[13] + 13, 1, 0.8);
      if (mg === 'moon') { lick(p[12], p[13], 11, -1.9 + Math.sin(t * 2 + seed) * 0.2, 3.2, seed, '#aab6ff', '#ffffff'); ctx.save(); glowOn('#c8d0ff', 5); spark(p[12], p[13] - 1, 2.2 + Math.sin(t * 3 + seed) * 0.5, '#ffffff'); glowOff(); ctx.restore(); }   // a tip of moonlight
    } else if (k === 'drake') {   // heavy, spiked, and a spade at the end
      const p = along(4, 0, -20, 4, -36, -8 + Math.sin(t * 1.6 + seed) * 3, 6);
      for (let i = 1; i < 6; i++) { const x = p[i * 2], y = p[i * 2 + 1], w = 14 - i * 1.8; spike([x - 2.5, y - w * 0.4, x, y - w * 0.4 - 4.5, x + 2, y - w * 0.4], c.mane); }
      limb(p, lerpW(7, 14, 3), lg([lite, c.body, c.dark], -18, -12, -14, 8), c.body);
      ctx.save(); ctx.globalAlpha *= 0.85; limb(p.map((v, i) => v + (i % 2 ? 3 : 0)), lerpW(7, 6, 1.2), c.belly); ctx.restore();
      const ex = p[12], ey = p[13]; shape([ex + 1, ey, ex - 8, ey - 7, ex - 13, ey + 1, ex - 7, ey + 6]); at(lg(lit3(c.mane, 0.25, -0.3), -10, -6, -2, 5), ex, ey); rim(c.mane, 0.7);
      if (M.lava) { lava(p.slice(0, 12).map((v, i) => v + (i % 2 ? -1.5 : 0)), 1.1, 1); for (let i = 0; i < 3; i++) lick(ex - 7, ey - 1, 15 + i * 4, -2.5 + i * 0.35, 5 - i, i * 2 + seed); }   // a seam of fire, and its tip burning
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
  if (k === 'drake') {   // the drake's neck, drawn before its body so the shoulders and chest cover its root (its head comes later)
    const hx = bx + 22, hy = top - 15 + Math.sin(t * 2 + seed) * 1.5;
    const p = along(bx * 0.68, by - 3, bx * 1.18, top - 3, hx - 4, hy + 2, 5);   // the neck grows out of the shoulders and arches forward, thick at its root
    for (let i = 2; i < 6; i++) { const x = p[i * 2], y = p[i * 2 + 1]; spike([x - 4, y - 4, x - 3, y - 10, x + 1, y - 4.5], c.mane); }   // spines down its neck
    limb(p, [25, 17, 13, 11, 9.5, 8.5], lg([lite, c.body, c.dark], bx * 0.5, -bh - 22, bx * 1.3, bh * 0.1), c.body, 0, by); m2fade(c.body, 0.9, 0, by, bx * 0.68, -2, bx * 1.08, -bh * 1.05);
    const throat = p.slice(2).map((v, i) => v + (i % 2 ? 3 : 2.5));   // the throat starts where the neck leaves the body
    limb(throat, [7, 5.8, 4.6, 3.6, 3], lg(lit3(c.belly, 0.15, -0.15), bx * 0.7, -bh - 16, bx * 1.3, 0), null, 0, by);
    if (M.lava) lava(p.slice(2).map((v, i) => v + (i % 2 ? -2.5 : -1)), 1.1, 2);
    ctx.strokeStyle = sh(c.belly, -0.3); ctx.lineWidth = 0.9; for (let i = 2; i < 6; i++) { const x = p[i * 2] + 2.5, y = p[i * 2 + 1] + 3; seg(x - 2.5, y - 1, x + 2.5, y + 1); }
  }
  ctx.save(); if (biped) { ctx.translate(0, by); ctx.rotate(-0.12); ctx.translate(0, -by); }
  if (k === 'drake' || k === 'raptor') for (let i = 0; i < 5; i++) { const x = -bx * 0.85 + i * bx * 0.3; if (Math.abs(x) > 12) spike([x - 3, top + 3, x, top - (k === 'drake' ? 7 : 4), x + 3, top + 3], c.mane); }   // spikes or quills along the spine
  bodyPath(); at(lg([lite, c.body, c.dark], -bx * 0.45, -bh * 1.05, bx * 0.3, bh * 1.05), 0, by);
  ctx.save(); ctx.clip();
  ctx.beginPath(); ctx.ellipse(bx * 0.05, by + bh * 0.82, bx * 0.82, bh * 0.45, 0, 0, TAU); at(lg([sh(c.belly, 0.12), c.belly, sh(c.belly, -0.16)], -bx * 0.5, bh * 0.35, bx * 0.3, bh * 1.2), 0, by);   // the belly, paler
  if (k === 'wolf') { ctx.fillStyle = sh(c.dark, -0.1); ctx.save(); ctx.globalAlpha *= 0.6; oval(-bx * 0.1, top + bh * 0.15, bx * 0.85, bh * 0.5); ctx.restore(); }   // a darker saddle of fur
  if (k === 'horse' && !M.armor) { ctx.fillStyle = sh(c.body, 0.12); ctx.save(); ctx.globalAlpha *= 0.5; for (let i = 0; i < 9; i++) circle(-bx * 0.8 + frac(i * 0.37 + 0.1) * bx * 0.6, by - bh * 0.3 + frac(i * 0.61) * bh * 0.9, 1.8); ctx.restore(); }   // dapples on its rump
  if (k === 'raptor') { ctx.fillStyle = c.dark; ctx.save(); ctx.globalAlpha *= 0.65; for (let i = 0; i < 5; i++) { const x = -bx * 0.8 + i * bx * 0.38; shape([x, top - 2, x + 4.5, top - 2, x + 2, by + bh * 0.2, x - 1.5, by + bh * 0.2]); ctx.fill(); } ctx.restore(); }   // tiger bands
  if (k === 'cat') { ctx.strokeStyle = c.mane; ctx.lineWidth = 2.4; for (const x of [-bx * 0.75, -bx * 0.5, -bx * 0.25, bx * 0.35, bx * 0.6]) { ctx.beginPath(); ctx.moveTo(x, top); ctx.quadraticCurveTo(x - 5, by - 2, x + 1, by + bh * 0.3); ctx.stroke(); } }
  if (k === 'gryphon') {   // the front half is feathered: white plumage over the chest, scalloped
    ctx.beginPath(); ctx.moveTo(bx * 0.05, top - 4); ctx.quadraticCurveTo(-bx * 0.05, by + 2, bx * 0.2, by + bh + 4); ctx.lineTo(bx * 1.2, by + bh + 4); ctx.lineTo(bx * 1.2, top - 4); ctx.closePath();
    at(lg(['#ffffff', c.mane, sh(c.mane, -0.24)], bx * 0.1, -bh * 1.1, bx * 0.9, bh * 1.1), 0, by); ctx.strokeStyle = sh(c.mane, -0.3); ctx.lineWidth = 0.7; ctx.stroke();
    ctx.strokeStyle = sh(c.mane, -0.24); ctx.lineWidth = 0.9; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = bx * (0.25 + i * 0.22) + (r % 2) * 3, y = by - bh * 0.5 + r * bh * 0.55; ctx.beginPath(); ctx.arc(x, y, 3, 0.2, Math.PI - 0.2); ctx.stroke(); }
  }
  if (k === 'drake') {   // scales, and plates under its belly
    ctx.strokeStyle = sh(c.body, -0.3); ctx.lineWidth = 0.9; ctx.save(); ctx.globalAlpha *= 0.55;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const x = -bx * 0.9 + i * bx * 0.23 + (r % 2) * bx * 0.11, y = top + 3 + r * bh * 0.42; ctx.beginPath(); ctx.arc(x, y, 3.2, 0.25, Math.PI - 0.25); ctx.stroke(); }
    ctx.restore(); ctx.strokeStyle = sh(c.belly, -0.3); ctx.lineWidth = 1; for (let i = 0; i < 7; i++) { const x = -bx * 0.55 + i * bx * 0.22; seg(x, by + bh * 0.45, x - 1.5, by + bh * 1.1); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.22 + 0.12 * Math.sin(t * 3 + seed);
    let fg = m2G.get('fire' + c.glow + bx + '|' + bh); if (!fg) { fg = ctx.createRadialGradient(bx * 0.75, bh * 0.3, 1, bx * 0.75, bh * 0.3, bh * 1.3); fg.addColorStop(0, c.glow); fg.addColorStop(1, 'rgba(0,0,0,0)'); m2G.set('fire' + c.glow + bx + '|' + bh, fg); }
    ctx.beginPath(); ctx.rect(-bx, top, bx * 2.2, bh * 2.2); at(fg, 0, by); ctx.restore();   // the fire in its chest
    if (M.lava) for (let i = 0; i < 6; i++) {   // cracks of fire through its black hide, branching as they run down
      const pts = []; let x = -bx * 0.92 + i * bx * 0.37, y = top + 1;
      for (let j = 0; j < 5; j++) { pts.push(x, y); x += (frac(i * 0.37 + j * 0.71) - 0.5) * 9; y += bh * 0.42; }
      lava(pts, 1.15, i); lava([pts[4], pts[5], pts[4] + (i % 2 ? 6 : -6), pts[5] + 4.5, pts[4] + (i % 2 ? 8 : -9), pts[5] + 9], 0.8, i + 3);
    }
  }
  if (mg === 'shadow') {   // claw scars of violet light on its flank, pulsing
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.6 + 0.3 * Math.sin(t * 2 + seed); glowOn('#a070ff', 5); ctx.strokeStyle = '#a27aff'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { const x = -bx * 0.62 + i * 4.5; ctx.beginPath(); ctx.moveTo(x, top + 3); ctx.quadraticCurveTo(x - 5, by, x - 1, by + bh * 0.55); ctx.stroke(); }
    glowOff(); ctx.restore();
  }
  if (mg === 'storm') {   // a lightning mark on its flank
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.65 + 0.35 * Math.sin(t * 3 + seed); glowOn('#7fd0ff', 6);
    const x = -bx * 0.8, y = by - bh * 0.45; shape([x + 2, y, x - 3, y + 7, x + 0.5, y + 7, x - 2, y + 14, x + 5, y + 5, x + 1.5, y + 5, x + 4, y]); ctx.fillStyle = '#bfeaff'; ctx.fill(); glowOff(); ctx.restore();
    if (zap(5)) bolt(-bx * 0.8, by - bh * 0.2, -bx * 0.1, by + bh * 0.4, 5, 0.6);
  }
  if (mg === 'moon') {   // the night sky in its coat: twinkling stars, and its stripes shining silver
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a0 = ctx.globalAlpha;
    const ng = ctx.createRadialGradient(-bx * 0.2, by - bh * 0.3, 1, -bx * 0.2, by - bh * 0.3, bx); ng.addColorStop(0, 'rgba(120,110,220,.35)'); ng.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = ng; ctx.fillRect(-bx * 1.2, top - 4, bx * 2.4, bh * 2.4);
    for (let i = 0; i < 16; i++) { const x = -bx + frac(i * 0.618 + 0.2) * bx * 2, y = top + 1 + frac(i * 0.377 + 0.5) * bh * 1.8, w2 = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.9 + seed); ctx.globalAlpha = a0 * (0.35 + 0.65 * w2); if (i % 4 === 0) spark(x, y, 1.5 + w2, '#ffffff'); else { ctx.fillStyle = '#dfe4ff'; circle(x, y, 0.55 + 0.35 * w2); } }
    ctx.globalAlpha = a0 * (0.4 + 0.2 * Math.sin(t * 2 + seed)); glowOn('#c8d0ff', 5); ctx.strokeStyle = '#c8d0ff'; ctx.lineWidth = 1.4;
    for (const x of [-bx * 0.75, -bx * 0.5, -bx * 0.25, bx * 0.35, bx * 0.6]) { ctx.beginPath(); ctx.moveTo(x, top); ctx.quadraticCurveTo(x - 5, by - 2, x + 1, by + bh * 0.3); ctx.stroke(); }
    glowOff(); ctx.restore();
  }
  ctx.beginPath(); ctx.rect(-bx * 1.1, by, bx * 2.3, bh * 1.2); at(lg(['rgba(0,0,0,0)', 'rgba(0,0,0,.3)'], 0, bh * 0.3, 0, bh), 0, by);   // shadow underneath
  ctx.save(); ctx.globalAlpha *= 0.18; ctx.fillStyle = '#ffffff'; oval(-bx * 0.2, top + bh * 0.3, bx * 0.7, bh * 0.26); ctx.restore();   // sheen along the back
  ctx.restore();
  bodyPath(); rim(c.body, 0.9);
  ctx.beginPath(); ctx.moveTo(-bx * 0.97, by - bh * 0.25); ctx.bezierCurveTo(-bx * 0.95, by - bh * 0.62, -bx * 0.76, top + bh * 0.08, -bx * 0.45, top + bh * 0.12); hiLine(0.8, 0.28);   // light on the rump's edge
  if (k === 'ram') {   // a fleece that puffs past the outline
    const wool = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); at(m2rg([sh(c.belly, 0.6), c.belly, c.mane], r), x, y); rim(c.mane, 0.55); ctx.strokeStyle = sh(c.mane, -0.2); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y + 0.5, r * 0.45, 0.6, 3.4); ctx.stroke(); };
    for (let i = 0; i < 9; i++) { const u = i / 8; wool(-bx * 0.95 + u * bx * 1.75, top + 3 + Math.sin(u * Math.PI) * -1.5 + (i % 2) * 2.5, 6.2 - Math.abs(u - 0.5) * 2); }
    for (let i = 0; i < 6; i++) wool(-bx * 0.85 + i * bx * 0.35, by + bh * 0.25 + (i % 2) * 3, 5);
    if (mg === 'frost') {
      for (const [x, h, a] of [[-bx * 0.98, 8, -0.75], [-bx * 0.82, 12, -0.4], [-bx * 0.64, 8, -0.1]]) ice(x, top + 3, h, a, 2.6);
      for (let i = 0; i < 6; i++) ice(-bx * 0.72 + i * bx * 0.27, by + bh * 0.88, 4 + (i % 3) * 2, Math.PI + (i % 2 ? 0.08 : -0.05), 1.3);
    }
  }
  ctx.restore();
  if (biped) leg(-bx * 0.1, 0, true, lw, -1); else { leg(bx * 0.55, 0, true, lw, 1); leg(-bx * 0.55, Math.PI, true, lw, -1); }

  if (M.armor) {   // barding: a caparison in the rider's colour with a gold hem, plate over the rump
    ctx.beginPath(); ctx.moveTo(-bx * 0.98, by - bh * 0.45);
    for (let i = 0; i <= 6; i++) { const x = -bx * 0.98 + i * bx * 1.96 / 6, y = by + bh * 1.05 + (run ? Math.sin(ph + i) * 1.2 : 0); ctx.lineTo(x, y - 3); ctx.quadraticCurveTo(x + bx * 0.16, y + 3, x + bx * 0.33, y - 3); }
    ctx.lineTo(bx * 1.0, by - bh * 0.3); ctx.quadraticCurveTo(0, by - bh * 0.05, -bx * 0.98, by - bh * 0.45); at(lg(lit3(trim, 0.2, -0.42), -bx * 0.6, -bh * 0.5, bx * 0.35, bh * 1.3), 0, by); rim(trim, 0.8);
    ctx.beginPath(); ctx.moveTo(-bx * 0.98, by + bh * 0.8); ctx.quadraticCurveTo(0, by + bh * 0.95, bx, by + bh * 0.82); ctx.strokeStyle = sh(gold, -0.45); ctx.lineWidth = 2.4; ctx.stroke(); ctx.strokeStyle = gold; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-bx * 0.98, by + bh * 0.8 - 0.45); ctx.quadraticCurveTo(0, by + bh * 0.95 - 0.45, bx, by + bh * 0.82 - 0.45); hiLine(0.5, 0.5);
    const cx = -bx * 0.45, cy = by + bh * 0.25; m2ball(cx, cy, 4.2, gold, 0.5, -0.35); ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, TAU); at(m2rg(lit3(sh(trim, -0.3), 0.25, -0.3), 2.6), cx, cy); spark(cx, cy, 2, gold);   // a crest on the flank
    ctx.beginPath(); ctx.moveTo(-bx * 1.0, by - bh * 0.4); ctx.quadraticCurveTo(-bx * 0.95, top - 2, -bx * 0.5, top); ctx.lineTo(-bx * 0.35, by - bh * 0.3); ctx.quadraticCurveTo(-bx * 0.7, by - bh * 0.2, -bx * 1.0, by - bh * 0.4);
    at(lg(['#f2f6fa', steel, '#5a6470'], -bx * 0.95, -bh * 1.05, -bx * 0.45, 0), 0, by); rim(steel, 0.8);
    ctx.beginPath(); ctx.moveTo(-bx * 0.95, by - bh * 0.5); ctx.quadraticCurveTo(-bx * 0.92, top - 0.6, -bx * 0.52, top + 1.2); hiLine(0.7, 0.7);
  }

  const sy = top + bh * 0.2; drawSaddle(sy);
  // ───────── necks and heads ─────────
  if (k === 'horse') {
    const hx = bx + 8, hy = top - 14 + bob, nod = run ? Math.sin(ph * 2) * 0.06 : Math.sin(t * 1.3 + seed) * 0.03;
    ctx.beginPath(); ctx.moveTo(bx * 0.28, top + 5); ctx.quadraticCurveTo(bx * 0.62, top - 6, hx - 7, hy - 6); ctx.lineTo(hx + 1, hy + 5); ctx.quadraticCurveTo(bx * 0.96, top + 7, bx * 1.01, by + 4); ctx.lineTo(bx * 0.55, by); ctx.closePath();
    at(lg([lite, c.body, c.dark], bx * 0.45, -bh - 20, bx * 1.1, bh * 0.4), 0, by); ctx.beginPath(); ctx.moveTo(bx * 0.28, top + 5); ctx.quadraticCurveTo(bx * 0.62, top - 6, hx - 7, hy - 6); ctx.moveTo(hx + 1, hy + 5); ctx.quadraticCurveTo(bx * 0.96, top + 7, bx * 1.01, by + 4); m2fade(c.body, 0.8, 0, by, bx * 0.34, 0, bx * 0.6, 0);
    if (M.armor) {   // the crinet: plates down its neck
      for (let i = 0; i < 4; i++) { const [x, y] = qb(bx * 0.34, top + 3, bx * 0.62, top - 5, hx - 7, hy - 4, 0.12 + i * 0.24); ctx.save(); ctx.translate(x, y); ctx.rotate(-0.9); rr(-5, -3.5, 10, 7, 2); at(lg(['#f2f6fa', '#9aa4b0', '#5a6470'], -4, -4, 3, 4), 0, 0); rim(steel, 0.6); ctx.beginPath(); ctx.moveTo(-3.5, -2.9); ctx.lineTo(3.5, -2.9); hiLine(0.5, 0.6); m2stud(0, 0, 1.1, gold); ctx.restore(); }
    } else {   // the mane, in locks down its crest
      const locks = []; for (let i = 7; i >= 0; i--) { const u = i / 7, [x, y] = qb(bx * 0.26, top + 4, bx * 0.62, top - 6, hx - 7, hy - 6, u), sw = Math.sin(t * 2 + seed + i) * 0.12 + (run ? -0.25 : 0); locks.push([x, y - 1, 9 + (i % 2) * 2, 2.35 + sw, 2.6, i % 2 ? c.mane : sh(c.mane, 0.2)]); }
      tuft(locks, c.mane);
    }
    ctx.save(); ctx.translate(hx + 3, hy + 1); ctx.rotate(0.55 + nod);
    ctx.beginPath(); ctx.moveTo(-9, -6); ctx.quadraticCurveTo(2, -9, 12, -5.5); ctx.quadraticCurveTo(17, -3.5, 17, 1.5); ctx.quadraticCurveTo(16.5, 6.5, 10, 6.5); ctx.quadraticCurveTo(2, 6.5, -4, 8); ctx.quadraticCurveTo(-11, 7, -11, 0); ctx.quadraticCurveTo(-11, -4, -9, -6); ctx.closePath();
    at(lg([lite, c.body, c.dark], -6, -9, 6, 9), 0, 0); rim(c.body, 0.8);
    ctx.save(); ctx.globalAlpha *= 0.55; ctx.fillStyle = c.dark; oval(12, 1.5, 5.5, 4.6); ctx.fillStyle = 'rgba(0,0,0,.25)'; oval(-5, 3, 5.5, 4.5); ctx.restore();
    if (!M.armor) { ctx.fillStyle = '#f2e6d0'; ctx.beginPath(); ctx.moveTo(-2, -7.5); ctx.quadraticCurveTo(6, -8, 13, -4.5); ctx.lineTo(12, -3); ctx.quadraticCurveTo(5, -5.5, -1, -5.5); ctx.closePath(); ctx.fill(); }   // a blaze
    else { ctx.beginPath(); ctx.moveTo(-7, -6.6); ctx.quadraticCurveTo(2, -8.6, 11, -5.4); hiLine(0.6, 0.3); }
    ctx.fillStyle = dark; oval(15, 0, 1.4, 1); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; seg(11, 5.2, 16, 4.4);
    if (M.armor) {   // the chanfron over its face, and a spike
      ctx.beginPath(); ctx.moveTo(-7, -7.5); ctx.quadraticCurveTo(3, -9.5, 12, -6); ctx.lineTo(13, -1); ctx.quadraticCurveTo(3, -1, -6, 1); ctx.closePath(); at(lg(['#f2f6fa', steel, '#6a7480'], -4, -9, 4, 2), 0, 0); rim(steel, 0.7);
      ctx.beginPath(); ctx.moveTo(-5.5, -6.9); ctx.quadraticCurveTo(3, -8.7, 11, -5.6); hiLine(0.6, 0.7);
      ctx.strokeStyle = gold; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, 0.5); ctx.quadraticCurveTo(3, -1.5, 13, -1.2); ctx.stroke();
      spike([-1, -8.5, 1, -14, 3, -8.5], '#d8dee6');
      ctx.fillStyle = dark; oval(-2, -3, 2.6, 2); eye(-2, -3, 1.55, '#ffe08a');
    } else eye(-2, -2.8, 2.1);
    ctx.strokeStyle = sh(trim, -0.25); ctx.lineWidth = 1.4; seg(8, -5.8, 8, 6.4); seg(-7, -6.5, 8, 2); ctx.beginPath(); ctx.arc(12, 5.2, 1.6, 0, TAU); ctx.strokeStyle = sh(gold, -0.4); ctx.lineWidth = 1.6; ctx.stroke(); ctx.strokeStyle = gold; ctx.lineWidth = 1; ctx.stroke();   // the bridle
    ctx.restore();
    const r = 0.55 + nod, bitX = hx + 3 + Math.cos(r) * 12 - Math.sin(r) * 5.2, bitY = hy + 1 + Math.sin(r) * 12 + Math.cos(r) * 5.2;
    if (!mountBare) { ctx.strokeStyle = sh(trim, -0.35); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bitX, bitY); ctx.quadraticCurveTo((bitX + 9) / 2, Math.max(bitY, sy) + 5, 9, sy - 6); ctx.stroke(); }   // the reins, up to the saddle
    const ear = (x, y, col, inner) => { ctx.beginPath(); ctx.moveTo(x - 2.6, y + 2); ctx.quadraticCurveTo(x - 2.8, y - 6, x + 0.5, y - 9.5); ctx.quadraticCurveTo(x + 2.8, y - 4, x + 2.6, y + 2); ctx.closePath(); at(lg(lit3(col, 0.22), -2.6, -6, 2.6, 0), x, y); rim(col, 0.6); if (inner) { ctx.fillStyle = sh(c.dark, -0.3); oval(x + 0.2, y - 2.5, 1, 3.5); } };
    ear(hx - 1, hy - 6, c.dark, false); ear(hx - 4, hy - 6.5, c.body, true);
    if (M.armor) tuft([0, 1, 2].map(i => [hx - 4, hy - 9, 11 - i * 1.5, -2.2 - i * 0.3 + Math.sin(t * 3 + seed + i) * 0.08, 2.4, i === 1 ? sh(trim, 0.25) : trim]), trim);   // a plume
    else { ctx.beginPath(); ctx.moveTo(hx - 6, hy - 8); ctx.quadraticCurveTo(hx + 2, hy - 7, hx + 1, hy - 1); ctx.quadraticCurveTo(hx - 2, hy - 4, hx - 6, hy - 4); at(lg(lit3(c.mane, 0.3), -5, -8, 1, -1), hx, hy); rim(c.mane, 0.5); }   // the forelock
  } else if (k === 'wolf') {
    const hx = bx + 6, hy = top - 4 + bob;
    if (mg === 'shadow') for (let i = 0; i < 6; i++) { const u = i / 5, [x, y] = qb(bx * 0.2, top + 3, bx * 0.7, top - 6, hx - 4, hy - 6, u); lick(x, y + 1, 10 + (i % 2) * 4, -2.1 - u * 0.25 + (run ? -0.5 : 0), 3.2, i * 1.3 + seed, '#7a4cff', '#e6dcff'); }   // a mane of shadow fire
    ctx.beginPath(); ctx.moveTo(bx * 0.28, top + 3); ctx.quadraticCurveTo(bx * 0.7, top - 6, hx - 4, hy - 6); ctx.lineTo(hx + 3, hy + 7); ctx.quadraticCurveTo(bx * 0.97, by + 2, bx * 0.85, by + 5); ctx.lineTo(bx * 0.5, by); ctx.closePath();
    at(lg(lit3(c.mane, 0.24, -0.28), bx * 0.4, -bh - 10, bx * 1.05, bh * 0.4), 0, by); ctx.beginPath(); ctx.moveTo(bx * 0.28, top + 3); ctx.quadraticCurveTo(bx * 0.7, top - 6, hx - 4, hy - 6); ctx.moveTo(hx + 3, hy + 7); ctx.quadraticCurveTo(bx * 0.97, by + 2, bx * 0.85, by + 5); m2fade(c.mane, 0.8, 0, by, bx * 0.34, 0, bx * 0.6, 0);
    const rf = lg(lit3(sh(c.mane, -0.08), 0.15, -0.2), bx * 0.85, -bh * 0.6, bx * 1.2, bh * 0.6);
    const ruff = []; for (let i = 0; i < 5; i++) { const u = i / 4, [x, y] = qb(hx + 3, hy + 7, bx * 0.97, by + 2, bx * 0.85, by + 5, u); ruff.push([x, y, 6, 1.9 - u * 0.4, 1.8, rf, 0, by]); } tuft(ruff, c.mane);   // the ruff under its throat
    ctx.beginPath(); ctx.moveTo(hx - 8, hy - 2); ctx.quadraticCurveTo(hx - 6, hy - 10, hx + 2, hy - 9); ctx.quadraticCurveTo(hx + 8, hy - 7.5, hx + 10, hy - 3.5); ctx.lineTo(hx + 19, hy - 1.5); ctx.quadraticCurveTo(hx + 21.5, hy + 1, hx + 18, hy + 3); ctx.lineTo(hx + 9, hy + 5); ctx.quadraticCurveTo(hx + 2, hy + 10, hx - 5, hy + 6); ctx.quadraticCurveTo(hx - 9, hy + 3, hx - 8, hy - 2); ctx.closePath();
    at(lg([lite, c.body, c.dark], -5, -9, 9, 7), hx, hy); rim(c.body, 0.8);
    ctx.beginPath(); ctx.moveTo(hx - 5, hy - 6.5); ctx.quadraticCurveTo(hx - 3, hy - 8.8, hx + 2, hy - 8.3); hiLine(0.6, 0.35);
    ctx.beginPath(); ctx.moveTo(hx + 5, hy + 1.5); ctx.lineTo(hx + 18, hy + 2.5); ctx.lineTo(hx + 9, hy + 5); ctx.quadraticCurveTo(hx + 3, hy + 8.5, hx - 2, hy + 6); ctx.closePath(); at(lg(lit3(c.belly, 0.2, -0.15), 0, 1.5, 4, 8), hx, hy);
    tuft([[hx - 5, hy + 1, 7, 2.6, 2, c.body], [hx - 5, hy + 4, 6, 2.2, 1.8, c.belly]], c.body);   // cheek tufts
    ctx.beginPath(); ctx.ellipse(hx + 19, hy, 2.4, 1.9, 0, 0, TAU); at(m2rg(['#5a5050', '#1e1818', '#0a0808'], 2.4), hx + 19, hy); ctx.fillStyle = 'rgba(255,255,255,.6)'; circle(hx + 18.4, hy - 0.8, 0.6);   // the nose
    ctx.strokeStyle = ink; ctx.lineWidth = 1; seg(hx + 17.5, hy + 3, hx + 9.5, hy + 4.6); shape([hx + 13, hy + 3.4, hx + 14.5, hy + 3.2, hx + 13.8, hy + 6]); ctx.fillStyle = '#f4f0e6'; ctx.fill(); rim('#c8c0b0', 0.4);
    const ear = (x, col) => { ctx.beginPath(); ctx.moveTo(x - 3.5, hy - 5); ctx.quadraticCurveTo(x - 2.5, hy - 14, x + 0.5, hy - 17); ctx.quadraticCurveTo(x + 3.5, hy - 11, x + 3.5, hy - 5); ctx.closePath(); at(lg(lit3(col, 0.22), -3.5, -12, 3.5, -5), x, hy); rim(col, 0.6); };
    ear(hx + 2.5, c.dark); ear(hx - 2.5, c.body); ctx.fillStyle = '#3a2a2a'; oval(hx - 2, hy - 9.5, 1.2, 3.5);
    ctx.strokeStyle = sh(c.dark, -0.35); ctx.lineWidth = 1.3; seg(hx + 0.5, hy - 6.2, hx + 7, hy - 5.3);
    if (mg === 'shadow') { eye(hx + 4, hy - 2.9, 2.2, '#c8a8ff'); lick(hx + 3, hy - 3, 11, Math.PI + 0.12, 1.5, seed + 3, '#a070ff', '#ffffff'); }   // eyes of violet light, trailing
    else eye(hx + 4, hy - 2.9, 2.2, '#ffd24a');
  } else if (k === 'ram') {
    const hx = bx + 5, hy = top - 2 + bob;
    const wool = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); at(m2rg([sh(c.belly, 0.6), c.belly, c.mane], r), x, y); rim(c.mane, 0.55); ctx.strokeStyle = sh(c.mane, -0.2); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y + 0.5, r * 0.45, 0.6, 3.4); ctx.stroke(); };
    for (const [x, y, r] of [[bx * 0.55, top + 4, 8], [bx * 0.78, top + 1, 8], [bx * 0.92, by - 1, 7.5], [hx - 3, hy + 3, 6.5]]) wool(x, y, r);
    ctx.save(); ctx.translate(hx + 6, hy + 3); ctx.rotate(0.55);
    ctx.beginPath(); ctx.moveTo(-6, -6); ctx.quadraticCurveTo(4, -8, 11, -4); ctx.quadraticCurveTo(15, -1, 13, 3); ctx.quadraticCurveTo(10, 7, 2, 6); ctx.quadraticCurveTo(-6, 6, -7, 0); ctx.closePath();
    at(lg([sh(c.dark, 0.32), c.dark, sh(c.dark, -0.32)], -4, -8, 6, 7), 0, 0); rim(c.dark, 0.8);
    ctx.beginPath(); ctx.moveTo(-4, -5.4); ctx.quadraticCurveTo(4, -7.2, 10, -3.8); hiLine(0.6, 0.35);
    ctx.fillStyle = dark; oval(12, 0, 1.6, 1.1); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; seg(9, 4.5, 13, 3); shape([3, 5.5, 8, 5.5, 5, 10]); at(lg(lit3(c.belly, 0.2, -0.2), 3, 5.5, 8, 10), 0, 0); rim(c.mane, 0.5);   // nostril, mouth, a beard
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(hx - 6, hy + 1, 5, 2, 0.5, 0, TAU); at(lg(lit3(sh(c.dark, -0.1), 0.25), -3, -2, 3, 2), hx - 6, hy + 1); rim(c.dark, 0.6);   // a floppy ear
    { const ex = hx + 4, ey = hy - 0.5, r = 2.3; ctx.fillStyle = dark; circle(ex, ey, r + 0.35); ctx.beginPath(); ctx.arc(ex, ey, r, 0, TAU); if (mg === 'frost') { glowOn('#9fe8ff', 5); at(m2rg(['#ffffff', '#7fe0ff', '#2a7aa8'], r), ex, ey); glowOff(); } else at(m2rg(['#fff0a0', '#e0b040', '#9a6a10'], r), ex, ey); ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(ex + r * 0.05, ey, r * 0.66, r * 0.2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; circle(ex + r * 0.3, ey - r * 0.4, r * 0.32); }   // a goat's eye
    wool(hx, hy - 7, 4.5);
    const pts = [], ws = []; for (let i = 0; i <= 12; i++) { const s = i / 12, a = -1.4 - s * 4.3, r = 8.5 - s * 6; pts.push(hx - 4 + Math.cos(a) * r, hy + 1 + Math.sin(a) * r); ws.push(6 - s * 4.2); }
    limb(pts, ws, lg(lit3(c.horn, 0.38, -0.38), -12, -9, 2, 6), c.horn, hx - 4, hy + 1);
    ctx.strokeStyle = sh(c.horn, -0.45); ctx.lineWidth = 0.8; for (let i = 1; i < 12; i++) { const x = pts[i * 2], y = pts[i * 2 + 1], a = -1.4 - i / 12 * 4.3, w = ws[i] / 2; seg(x - Math.cos(a) * w, y - Math.sin(a) * w, x + Math.cos(a) * w, y + Math.sin(a) * w); }   // ridges on the horn
    if (mg === 'frost') {   // its horn is ice: a shine through it, shards growing off it, and its breath freezing in the air
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.7; glowOn('#bfeaff', 4); ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 1; i <= 12; i++) ctx.lineTo(pts[i * 2] - 0.6, pts[i * 2 + 1] - 0.6); ctx.strokeStyle = '#e8f8ff'; ctx.lineWidth = 1; ctx.stroke(); glowOff(); ctx.restore();
      for (const i of [3, 7]) { const a = -1.4 - i / 12 * 4.3; ice(pts[i * 2] + Math.cos(a) * ws[i] * 0.4, pts[i * 2 + 1] + Math.sin(a) * ws[i] * 0.4, 7 - i * 0.4, a + Math.PI / 2, 1.6); }
      ice(hx + 1, hy - 9, 7, 0.25, 1.8);   // and a crown of ice between its horns
      for (let i = 0; i < 4; i++) { const q = frac(t * 0.5 + i / 4 + seed * 0.3); const al = (1 - q) * Math.min(1, q * 5), bx2 = hx + 17 + q * 11, by2 = hy + 9 - q * 4; ctx.fillStyle = `rgba(236,250,255,${0.35 * al})`; circle(bx2, by2, 0.8 + q * 2.2); ctx.save(); ctx.globalAlpha *= al; spark(bx2 + 1.5, by2 - 1.5, 1.3, '#ffffff'); ctx.restore(); }
    }
  } else if (k === 'raptor') {
    const hx = bx + 12, hy = top - 16 + bob * 1.4;
    const p = along(bx * 0.55, by - 2, bx + 4, top - 2, hx - 2, hy + 2, 5);
    limb(p, lerpW(6, 13, 7.5), lg([lite, c.body, c.dark], bx * 0.55, -bh - 18, bx * 1.25, bh * 0.2), null, 0, by); m2fade(c.body, 0.8, 0, by, bx * 0.62, -3, bx * 0.9, -bh * 0.9);
    ctx.save(); ctx.globalAlpha *= 0.85; limb(p.map((v, i) => v + (i % 2 ? 3 : 2)), lerpW(6, 6, 3), lg(lit3(c.belly, 0.15, -0.18), bx * 0.7, -bh - 12, bx * 1.3, 0), null, 0, by); ctx.restore();
    ctx.fillStyle = c.dark; ctx.save(); ctx.globalAlpha *= 0.6; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.arc(p[i * 2] - 1, p[i * 2 + 1] - 1, 2.6, Math.PI, TAU); ctx.fill(); } ctx.restore();
    limb([bx * 0.72, by + 1, bx * 0.9, by + 7, bx * 1.02, by + 5.5], [3.4, 2.4, 1.8], lg(lit3(c.dark, 0.25), -2, 0, 3, 6), c.dark, bx * 0.72, by + 1);   // a small arm
    shape([bx * 1.02, by + 4.5, bx * 1.02 + 3, by + 6, bx * 1.02, by + 7]); ctx.fillStyle = '#e8e0c8'; ctx.fill(); rim('#e8e0c8', 0.4);
    tuft([0, 1, 2, 3].map(i => [hx - 4, hy - 4, 11 - i, -2.5 - i * 0.22 + Math.sin(t * 2 + seed + i) * 0.06, 2, i % 2 ? c.mane : sh(c.mane, 0.2)]), c.mane);   // its crest of quills
    ctx.save(); ctx.translate(hx + 4, hy); ctx.rotate(0.15);
    ctx.beginPath(); ctx.moveTo(-9, -3); ctx.quadraticCurveTo(-6, -8.5, 2, -7.5); ctx.quadraticCurveTo(12, -6.5, 17, -2.5); ctx.quadraticCurveTo(18.5, -0.5, 16, 1); ctx.lineTo(-6, 2); ctx.closePath(); at(lg([lite, c.body, sh(c.body, -0.22)], -4, -8, 4, 2), 0, 0); rim(c.body, 0.75);
    ctx.beginPath(); ctx.moveTo(-6, -6.1); ctx.quadraticCurveTo(-3, -7.7, 3, -7); hiLine(0.6, 0.4);
    ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(16, 1); ctx.quadraticCurveTo(14, 4.5, 8, 5); ctx.quadraticCurveTo(-2, 6, -7, 4); ctx.closePath(); at(lg([sh(c.belly, 0.1), c.belly, sh(c.belly, -0.25)], 0, 1, 2, 6), 0, 0); rim(c.belly, 0.6);
    ctx.fillStyle = '#f6f2e4'; for (let x = 1; x < 15; x += 2.6) shape([x, 1.4, x + 1.3, 1.3, x + 0.6, 3.2]), ctx.fill();
    ctx.fillStyle = c.dark; ctx.save(); ctx.globalAlpha *= 0.6; for (const x of [-4, 3]) shape([x, -7.5, x + 3, -7.2, x + 2, -4, x - 0.5, -4.5]), ctx.fill(); ctx.restore();
    ctx.fillStyle = dark; oval(14.5, -2.6, 1, 0.7);
    ctx.strokeStyle = sh(c.dark, -0.3); ctx.lineWidth = 1.3; seg(-0.8, -6.6, 5, -5.8);
    eye(2, -3.6, 2.5, '#ffd24a', true);
    ctx.restore();
  } else if (k === 'cat') {
    const hx = bx + 6, hy = top - 3 + bob;
    ctx.beginPath(); ctx.moveTo(bx * 0.4, top + 3); ctx.quadraticCurveTo(bx * 0.8, top - 4, hx - 5, hy - 6); ctx.lineTo(hx + 3, hy + 8); ctx.quadraticCurveTo(bx * 0.97, by + 3, bx * 0.87, by + 5); ctx.lineTo(bx * 0.5, by); ctx.closePath();
    at(lg([lite, c.body, c.dark], bx * 0.5, -bh - 9, bx * 1.1, bh * 0.4), 0, by); ctx.beginPath(); ctx.moveTo(bx * 0.4, top + 3); ctx.quadraticCurveTo(bx * 0.8, top - 4, hx - 5, hy - 6); ctx.moveTo(hx + 3, hy + 8); ctx.quadraticCurveTo(bx * 0.97, by + 3, bx * 0.87, by + 5); m2fade(c.body, 0.8, 0, by, bx * 0.45, 0, bx * 0.7, 0);
    ctx.strokeStyle = c.mane; ctx.lineWidth = 2; for (const u of [0.35, 0.65]) { const [x, y] = qb(bx * 0.4, top + 3, bx * 0.8, top - 4, hx - 5, hy - 6, u); ctx.beginPath(); ctx.moveTo(x, y + 1); ctx.quadraticCurveTo(x + 4, y + 5, x + 2, y + 9); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(hx - 6, hy + 1); ctx.lineTo(hx - 14, hy + 4); ctx.lineTo(hx - 8, hy + 6); ctx.lineTo(hx - 12, hy + 9.5); ctx.lineTo(hx - 3, hy + 9); ctx.closePath(); at(lg(lit3(c.belly, 0.1, -0.14), -12, 1, -4, 9), hx, hy); rim(c.belly, 0.5);   // the ruff of its cheeks
    const ear = (x, col) => { ctx.beginPath(); ctx.moveTo(x - 4, hy - 6); ctx.quadraticCurveTo(x - 3, hy - 15, x + 1, hy - 15.5); ctx.quadraticCurveTo(x + 4, hy - 11, x + 3.5, hy - 5); ctx.closePath(); at(lg(lit3(col, 0.15, -0.25), -4, -14, 4, -5), x, hy); rim(col, 0.6); };
    ear(hx + 3, c.dark); ear(hx - 3.5, c.body); ctx.fillStyle = '#c8a8b8'; oval(hx - 3, hy - 9.5, 1.3, 2.8); ctx.strokeStyle = c.body; ctx.lineWidth = 1; seg(hx - 2.5, hy - 15, hx - 1.5, hy - 19);
    ctx.beginPath(); ctx.moveTo(hx - 9, hy); ctx.quadraticCurveTo(hx - 9, hy - 10.5, hx + 1, hy - 10.5); ctx.quadraticCurveTo(hx + 9, hy - 9.5, hx + 12, hy - 3.5); ctx.quadraticCurveTo(hx + 15, hy - 0.5, hx + 14, hy + 3); ctx.quadraticCurveTo(hx + 11, hy + 8, hx + 4, hy + 8); ctx.quadraticCurveTo(hx - 6, hy + 9, hx - 9, hy); ctx.closePath();
    at(lg([lite, c.body, c.dark], -6, -10, 9, 8), hx, hy); rim(c.body, 0.8);
    ctx.beginPath(); ctx.ellipse(hx + 9, hy + 3.5, 5.5, 4, 0, 0, TAU); at(lg(lit3(c.belly, 0, -0.12), -4, -3, 4, 4), hx + 9, hy + 3.5);
    ctx.strokeStyle = c.mane; ctx.lineWidth = 1.6; seg(hx - 3, hy - 9, hx - 1, hy - 5.5); seg(hx + 1, hy - 10, hx + 2, hy - 6.5); seg(hx - 7, hy + 1, hx - 2.5, hy + 0.5); seg(hx - 6.5, hy + 4, hx - 2, hy + 3);
    const fang = (x, y, l, a) => { ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.moveTo(x - 1.4, y); ctx.quadraticCurveTo(x - 1, y + l * 0.6, x + 1.2, y + l); ctx.quadraticCurveTo(x + 1.8, y + l * 0.5, x + 1.6, y); ctx.closePath(); at(lg(['#ffffff', '#eef6fc', '#aac2d4'], -1.4, 0, 1.8, l), x, y); rim('#cfe0ec', 0.5); ctx.restore(); };
    fang(hx + 11, hy + 5.5, 9, 0.75); fang(hx + 7.5, hy + 5.5, 12, 1);   // the sabres
    shape([hx + 12, hy - 0.5, hx + 15, hy - 0.5, hx + 13.5, hy + 1.8]); at(lg(lit3('#5a6a7a', 0.3), 0, -0.5, 3, 1.8), hx + 12, hy); rim('#5a6a7a', 0.4);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.6; for (const d of [-1.5, 0.5, 2.5]) seg(hx + 12, hy + 3 + d * 0.5, hx + 21, hy + 1 + d * 1.6);
    ctx.strokeStyle = sh(c.dark, -0.4); ctx.lineWidth = 1.3; seg(hx + 0.6, hy - 6.2, hx + 7, hy - 5.3);
    eye(hx + 4.5, hy - 2.5, 2.25, mg === 'moon' ? '#d8dcff' : '#7ad8ff', true);
    if (mg === 'moon') {   // a crescent moon shining on its brow
      ctx.save(); glowOn('#c8d0ff', 7); ctx.beginPath(); ctx.arc(hx + 1, hy - 7, 3.6, 0, TAU); ctx.moveTo(hx + 5.4, hy - 8); ctx.arc(hx + 2.4, hy - 8, 3, 0, TAU, true); ctx.fillStyle = '#ffffff'; ctx.fill('evenodd'); glowOff(); ctx.restore();
    }
    for (let i = 0; i < 4; i++) { const p = frac(t * 0.35 + i / 4 + seed * 0.13); ctx.save(); ctx.globalAlpha *= Math.sin(p * Math.PI) * 0.8; spark(-bx + frac(i * 0.37 + seed) * bx * 2.2, by - p * 34 + 6, 1.8, '#e8f8ff'); ctx.restore(); }   // frost drifting off it
  } else if (k === 'gryphon') {
    const hx = bx + 6, hy = top - 10 + Math.sin(t * 2 + seed);
    ctx.beginPath(); ctx.moveTo(bx * 0.3, top + 3); ctx.quadraticCurveTo(bx * 0.7, top - 6, hx - 7, hy - 5); ctx.lineTo(hx + 4, hy + 8); ctx.quadraticCurveTo(bx * 0.97, by, bx * 0.87, by + 4); ctx.lineTo(bx * 0.4, by); ctx.closePath();
    at(lg(['#ffffff', c.mane, sh(c.mane, -0.24)], bx * 0.45, -bh - 16, bx * 1.1, bh * 0.4), 0, by); ctx.beginPath(); ctx.moveTo(bx * 0.3, top + 3); ctx.quadraticCurveTo(bx * 0.7, top - 6, hx - 7, hy - 5); ctx.moveTo(hx + 4, hy + 8); ctx.quadraticCurveTo(bx * 0.97, by, bx * 0.87, by + 4); m2fade(c.mane, 0.8, 0, by, bx * 0.36, 0, bx * 0.62, 0);
    const nf = []; for (let i = 0; i < 8; i++) { const u = i / 7, x = bx * 0.45 + u * (hx - bx * 0.45) + (i % 2) * 3, y = by - 2 - u * (by - hy - 4) + (i % 2) * 3; nf.push([x, y, 6, 2.3, 1.8, i % 2 ? sh(c.mane, -0.14) : '#ffffff']); }
    for (let i = 0; i < 3; i++) nf.push([hx - 6, hy - 3 + i * 2, 8 - i, 3.4 - i * 0.15, 2, i % 2 ? sh(c.mane, -0.14) : c.mane]);
    tuft(nf, c.mane);   // neck feathers, and tufts behind its head
    ctx.beginPath(); ctx.moveTo(hx - 8, hy + 2); ctx.quadraticCurveTo(hx - 9, hy - 9, hx + 1, hy - 9); ctx.quadraticCurveTo(hx + 8, hy - 8.5, hx + 9, hy - 3); ctx.lineTo(hx + 8, hy + 5); ctx.quadraticCurveTo(hx + 1, hy + 9, hx - 8, hy + 2); ctx.closePath();
    at(lg(['#ffffff', c.mane, sh(c.mane, -0.22)], -5, -9, 7, 8), hx, hy); rim(c.mane, 0.7);
    ctx.beginPath(); ctx.moveTo(hx + 6, hy - 5); ctx.quadraticCurveTo(hx + 17, hy - 6.5, hx + 19.5, hy + 1); ctx.quadraticCurveTo(hx + 19.5, hy + 5.5, hx + 16.5, hy + 6.5); ctx.quadraticCurveTo(hx + 15.5, hy + 2.5, hx + 12, hy + 2); ctx.lineTo(hx + 7, hy + 2); ctx.closePath();
    at(lg(lit3(c.hoof, 0.38, -0.32), 9, -6, 16, 6), hx, hy); rim(c.hoof, 0.7);
    ctx.beginPath(); ctx.moveTo(hx + 8, hy - 4.6); ctx.quadraticCurveTo(hx + 16, hy - 5.6, hx + 18.6, hy + 0.4); hiLine(0.6, 0.55);
    shape([hx + 7, hy + 2, hx + 13, hy + 2.5, hx + 9, hy + 5]); ctx.fillStyle = sh(c.hoof, -0.25); ctx.fill(); rim(c.hoof, 0.5);
    ctx.fillStyle = dark; circle(hx + 10.5, hy - 2.5, 0.8);
    ctx.strokeStyle = sh(c.mane, -0.5); ctx.lineWidth = 1.5; seg(hx - 1.4, hy - 6.4, hx + 6, hy - 4.8);
    eye(hx + 3, hy - 2.3, 2.2, mg === 'storm' ? '#bff0ff' : '#ffb020');
    if (mg === 'storm') { if (zap(4)) bolt(hx - 6, hy - 4, hx - 17, hy - 15, 4, 0.7); if (zap(6)) bolt(hx + 18, hy + 2, hx + 27, hy + 9, 6, 0.6); }   // sparks off its crest and its beak
  } else if (k === 'drake') {
    const hx = bx + 22, hy = top - 15 + Math.sin(t * 2 + seed) * 1.5;
    const horn = (dx, fill, rc) => limb(along(hx - 6 + dx, hy - 5, hx - 14 + dx, hy - 9, hx - 20 + dx, hy - 15, 4), [4.2, 3.4, 2.6, 1.8, 0.8], fill, rc, hx, hy);
    const fh = sh(c.mane, -0.4); horn(4, fh, fh);
    ctx.save(); ctx.translate(hx + 2, hy); ctx.rotate(0.2);
    ctx.beginPath(); ctx.moveTo(-10, -4); ctx.quadraticCurveTo(-6, -9.5, 2, -8.5); ctx.lineTo(14, -5.5); ctx.quadraticCurveTo(19.5, -4.5, 19.5, -1); ctx.lineTo(17, 1); ctx.lineTo(-6, 3); ctx.closePath(); at(lg([lite, c.body, sh(c.body, -0.22)], -5, -9, 5, 3), 0, 0); rim(c.body, 0.75);
    ctx.beginPath(); ctx.moveTo(-7, -6.4); ctx.quadraticCurveTo(-4, -8.8, 2, -8); hiLine(0.6, 0.4);
    ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(17, 1); ctx.quadraticCurveTo(15, 5, 8, 5.5); ctx.lineTo(-5, 6.5); ctx.closePath(); at(lg([sh(c.body, -0.15), c.belly, sh(c.belly, -0.2)], 0, 1, 2, 7), 0, 0); rim(c.body, 0.6);
    ctx.fillStyle = '#fff4dc'; for (let x = 3; x < 16; x += 3) shape([x, 1.6, x + 1.4, 1.4, x + 0.7, 3.6]), ctx.fill();
    spike([-3, -8, 6, -7.5, 4, -5, -2, -5.3], sh(c.body, -0.35));   // its brow plate
    shape([-6, 4, -14, 1, -12, 7]); at(lg(lit3(c.mane, 0.25), -14, 1, -8, 7), 0, 0); rim(c.mane, 0.5);   // a fin at the jaw
    glowOn(c.glow, 6); ctx.fillStyle = c.glow; circle(17, -3, 0.9); glowOff();
    eye(2, -4.3, 2.4, '#ffe27a', true);
    ctx.restore();
    horn(0, lg([sh(c.mane, 0.25), c.mane, sh(c.mane, -0.25)], -18, -16, -8, -4), c.mane);
    for (let i = 0; i < 4; i++) { const q = frac(t * 0.8 + i / 4 + seed); ctx.save(); ctx.globalAlpha *= 1 - q; glowOn(c.glow, 6); ctx.fillStyle = i % 2 ? c.glow : '#ffe27a'; circle(hx + 21 + q * 10, hy + 1 - q * 14, 2.4 * (1 - q) + 0.5); glowOff(); ctx.restore(); }   // embers from its nose
  }
}
// A hero in the saddle, feet of the mount at 0,0 (the hero page; the game does the same in drawActor, with more on top).
function drawMounted(c, d, M, pose = {}) {
  const t = pose.t || 0, seed = pose.seed || 0, up = mountRaise(M, d), trim = CLASSES[d.cls].color;
  c.save(); ctx = c;
  if (M.fly) c.translate(0, -M.fly - Math.sin(t * 2.5 + seed) * 3);
  const bob = mountBob(M, t, !!pose.moving, seed), lean = mountLean(M, t, !!pose.moving, seed);   // the rider rides the stride
  if (!pose.dead) founderGlow(d, t, seed, 'back', (2 * M.bx + 40) * (M.z || 1), 0);
  drawMount(M, 'back', t, !!pose.moving, seed, trim); c.save(); c.translate(0, bob - up); c.rotate(lean);
  drawHero(c, d, Object.assign({}, pose, { moving: false, mounted: true }));
  c.restore(); ctx = c; drawMount(M, 'front', t, !!pose.moving, seed, trim);
  c.restore();
}

// ───────────────────────── achievements and titles ─────────────────────────
// Long-term goals of a viewer: all their heroes count together. The game keeps the counts in d.ach (id → number),
// from the day achievements came in: nothing played before counts. Four steps each; some steps give a title, worn
// over the name on stream with !title (the hero page has the buttons). d.title: the key of the title worn.
// state: a count read off the hero data itself (heroes at the top level, mounts owned). The game keeps the highest
// it has been in d.ach, so a step once reached stays.
// Monster Hunter counts these: every boss there is, the raids' too, but not the Christmas one (it comes only at
// Christmas) nor the world boss. Beaten once is enough; the game keeps the ones each viewer has beaten in d.slain.
// A new boss goes in here too (game.js warns in the console about any it does not find).
const SLAY_BOSSES = {
  gorvax: 'Gorvax', urgokk: 'Urgokk', glorp: 'Glorp', fizzgrind: 'Fizzgrind', grumblor: 'Grumblor', cluckthar: 'Cluckthar', gulpo: 'Gulpo', lumora: 'Lumora', kettleroot: 'Granny Kettleroot', brumble: 'Brumble', spadework: 'Old Spadework', hootsworth: 'Hootsworth', squelch: 'Squelch',
  sythria: 'Sythria', rotjaw: 'Old Rotjaw', kragmaw: 'Kragmaw', vessira: 'Vessira', zephyra: 'Zephyra', umbrak: 'Umbrak', drownbeard: 'Captain Drownbeard', voltaris: 'Voltaris', grimtide: 'Grimtide', cindermaw: 'Cindermaw', seraphis: 'Seraphis',
  hollowking: 'The Hollow King', malgrim: 'Malgrim', xaltheth: "Xal'theth", astraeon: 'Astraeon', ignaroth: 'Ignaroth', mistergrin: 'Mister Grin', yggroth: 'Yggroth', veyla: "Vey'la", ozzra: 'Ozzra', maelvira: 'Maelvira', gorehowl: 'Gorehowl',
  vharzul: 'Vharzul', nethrax: 'Nethrax', chronyx: 'Chronyx', elemyr: 'Elemyr', morvaen: 'Morvaen', velkara: 'Velkara', brazgor: 'Brazgor', quessaril: 'Quessaril',
  gristlesnout: 'Gristlesnout', harrowjack: 'Harrowjack', mahobbs: 'Ma Hobbs', thistlewick: 'Mr. Thistlewick', vintermoor: 'Lord Vintermoor', vorgrim: 'Vorgrim', ruukar: 'Ruukar', dravaxis: 'Dravaxis', candelaine: 'Mother Candelaine', dirgemont: 'Maestro Dirgemont', vaelsorrow: "Vael'Sorrow", legend3: 'MysteryRat', legend2: 'iqipi', legend1: 'nepijau',
};
const SLAY_IDS = Object.keys(SLAY_BOSSES);
// had: who keeps the last step whatever the count says. Monster Hunter's grew with new bosses (51 to 57), and d.mountAch tells who had got its mount before
// mounts: { step: mount id }: the last step of these gives a mount (Season 1), which the shop no longer sells
const ACH = [
  { id: 'boss',   name: 'Boss Hunter',     text: 'bosses beaten',              steps: [100, 500, 1500, 4000], titles: { 3: 'the Bossbane', 4: 'the Unending' } },
  { id: 'slay',   name: 'Monster Hunter',  text: 'different bosses beaten',    steps: [10, 20, 30, SLAY_IDS.length], titles: {}, mounts: { 4: 'drake' }, had: d => !!(d.mountAch && d.mountAch.drake),
    state: d => (d && d.slain ? SLAY_IDS.filter(id => d.slain[id]).length : 0) },
  { id: 'raid',   name: 'Raider',          text: 'raid clears',                steps: [1, 10, 25, 60],        titles: { 3: 'Raidwarden', 4: 'the Raidborn' }, mounts: { 4: 'gryphon' } },
  { id: 'farm',   name: 'Harrowfield',     text: 'Harrowfield Farm clears',    steps: [1, 5, 15, 30],         titles: { 4: 'the Harvester' } },
  { id: 'manor',  name: 'Vintermoor',      text: 'Vintermoor Manor clears',    steps: [1, 5, 15, 30],         titles: { 4: 'the Thirteenth Guest' } },
  { id: 'wyrm',   name: 'Wyrmhollow',      text: 'Wyrmhollow clears',          steps: [1, 5, 15, 30],         titles: { 4: 'Wyrmslayer' } },
  { id: 'cath',   name: 'Cathedral',       text: 'Cathedral clears',           steps: [1, 5, 15, 30],         titles: { 4: 'the Choirbreaker' } },
  { id: 'legends', name: 'Hall of Legends', text: 'Hall of Legends clears',    steps: [1, 5, 15, 30],         titles: { 1: 'Legendslayer' } },   // all three echoes beaten once: the hardest first step there is
  { id: 'delve',  name: 'Delver',          text: 'dungeon rooms beaten',       steps: [25, 150, 500, 1500],   titles: { 4: 'the Deep Delver' } },
  { id: 'duel',   name: 'Duelist',         text: 'duels won',                  steps: [5, 25, 75, 200],       titles: { 3: 'the Duelist', 4: 'Blademaster' } },
  { id: 'brawl',  name: 'Brawler',         text: 'brawls won',                 steps: [5, 25, 75, 200],       titles: { 4: 'Last One Standing' } },
  { id: 'ambush', name: 'Ambush Breaker',  text: 'ambushes beaten',            steps: [10, 50, 150, 400],     titles: { 4: 'the Unsurprised' } },
  { id: 'trial',  name: 'Tested',          text: 'strength trials fought',     steps: [5, 25, 60, 150],       titles: { 4: 'the Tested' } },
  { id: 'moon',   name: 'Moonbreaker',     text: 'Hungering Moons slain',      steps: [1, 3, 6, 10],          titles: { 1: 'Moonbreaker', 4: 'the Moon-Eater' } },
  { id: 'levi',   name: 'Skybreaker',      text: 'Sky Leviathans slain',       steps: [1, 3, 6, 10],          titles: { 1: 'Skybreaker', 4: 'the Leviathan Slayer' } },
  { id: 'quest',  name: 'Errand Runner',   text: 'daily quests done',          steps: [10, 50, 200, 500],     titles: { 4: 'Friend of the Inn' } },
  { id: 'dmg',    name: 'Heavy Hitter',    text: 'damage done',                steps: [1e6, 1e7, 1e8, 1e9],   titles: { 4: 'Worldbreaker' } },
  { id: 'heal',   name: 'Lifebinder',      text: 'healing done',               steps: [5e5, 5e6, 5e7, 5e8],   titles: { 4: 'the Lifebinder' } },
  { id: 'fall',   name: 'Floor Inspector', text: 'times fallen in a fight',    steps: [50, 250, 1000, 3000],  titles: { 4: 'Floor Inspector' } },
  { id: 'days',   name: 'Old Guard',       text: 'streams joined',             steps: [10, 30, 100, 250],     titles: { 3: 'the Regular', 4: 'Old Guard' } },
  { id: 'myth',   name: "Fortune's Pet",   text: 'Mythic or Unique items won', steps: [1, 5, 15, 40],         titles: { 4: 'the Fortunate' } },
  // Many Faces has three steps, not four: heroes at level `level` (55; the id is still lv60 so counts already saved carry on)
  { id: 'lv60',   name: 'Many Faces',      text: 'heroes at level 55',         steps: [1, 2, 3],              titles: { 3: 'the Many-Faced' }, level: 55,
    state: d => [d].concat(Array.isArray(d.alts) ? d.alts : []).filter(h => h && h.cls && h.level >= 55).length },
  { id: 'mounts', name: 'Stablemaster',    text: 'mounts owned',               steps: [2, 4, 6, 8],           titles: { 4: 'Stablemaster' },
    state: d => (Array.isArray(d.mounts) ? d.mounts.filter(k => MOUNTS[k]).length : 0) },
];
const ROMAN = ['', 'I', 'II', 'III', 'IV'];
const ACH_BY = {}; for (const X of ACH) ACH_BY[X.id] = X;
// the achievement mounts: M.ach = { A, step } on each, and ACH_MOUNT (mount id → the same)
const ACH_MOUNT = {}; for (const X of ACH) for (const s of Object.keys(X.mounts || {})) { const id = X.mounts[s]; if (MOUNTS[id]) MOUNTS[id].ach = ACH_MOUNT[id] = { A: X, step: +s }; }
const titleKey = t => t.toLowerCase().replace(/^the /, '').replace(/[^a-z]/g, '');   // 'the Deep Delver' → 'deepdelver', as in !title deepdelver
// The frame around a title, 1 to 4: Bronze for a step III title, Silver for step IV, and these, the hardest, higher.
const TITLE_TIER = { manyfaced: 2, deepdelver: 3, blademaster: 3, lastonestanding: 3, unsurprised: 3, lifebinder: 3, legendslayer: 3, unending: 4, raidborn: 4, worldbreaker: 4, oldguard: 4 };
const TITLES = {};   // key → { key, name, A, step, tier }
for (const X of ACH) for (const k of Object.keys(X.titles)) { const key = titleKey(X.titles[k]); TITLES[key] = { key, name: X.titles[k], A: X, step: +k, tier: TITLE_TIER[key] || (+k >= 4 ? 2 : 1) }; }
// ───────────────────────── legacy ─────────────────────────
// Who played a past season, from legacy.js (window.CHAT_RAID_LEGACY), which no season wipes. The beta's founders have
// t: 1 the title the Founder and the Beta seal, 2 the Founder's Fox, 4 the old-gold shimmer. legacyMark puts t on
// every hero record of the viewer as d.founder, so anything that draws a hero can tell.
const LEGACY = (typeof window !== 'undefined' && window.CHAT_RAID_LEGACY) || {};
const legacyOf = login => { const k = String(login || '').toLowerCase(); return Object.keys(LEGACY).filter(s => LEGACY[s].players && LEGACY[s].players[k]).map(s => Object.assign({ season: s, seasonName: LEGACY[s].name, ended: LEGACY[s].ended }, LEGACY[s].players[k])); };
const legacyT = login => { const B = LEGACY.beta, P = B && B.players && B.players[String(login || '').toLowerCase()]; return P ? P.t : 0; };
function legacyMark(login, d) {
  if (!d || typeof d !== 'object') return;
  const t = legacyT(login);
  for (const h of [d].concat(Array.isArray(d.alts) ? d.alts : [])) if (h && typeof h === 'object') { if (t) h.founder = t; else delete h.founder; }
}
// A past season's seal (legacy.js), for the hero page and the Hall of Fame: the beta's says Founder. full: with the best hero of that season and what it gave.
function sealTag(L, full) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const beta = L.season === 'beta', K = CLASSES[L.cls], R = RACES[L.race], w = el('div', 'seal'), mark = el('i', '', beta ? 'β' : L.seasonName.slice(0, 1));
  const gifts = ['the title the Founder'].concat(L.t & 2 ? ["the Founder's Fox"] : [], L.t & 4 ? ['the old-gold shimmer'] : []);
  const hero = `Level ${L.level} ${R ? R.name + ' ' : ''}${K ? K.name : ''}`.trim(), when = new Date(L.ended + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  mark.setAttribute('aria-hidden', 'true'); w.appendChild(mark);
  const txt = el('span'); txt.appendChild(el('b', '', beta ? 'Beta Founder' : L.seasonName));
  if (full) txt.appendChild(el('small', '', ` · ${hero} in the ${beta ? 'beta' : L.seasonName}`));
  w.appendChild(txt);
  w.title = `Played the Chat Raid ${beta ? 'beta' : L.seasonName}, which ended on ${when}. Best hero: ${hero}.` + (beta ? ` Kept for good: ${gifts.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : '');
  w.setAttribute('aria-label', w.title);
  return w;
}
TITLES.founder = { key: 'founder', name: 'the Founder', A: null, step: 0, tier: 3, legacy: 'beta', need: 'playing the Chat Raid beta, which ended on 19 December 2026' };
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
const achStep = (X, v, d) => (d && X.had && X.had(d) ? X.steps.length : X.steps.filter(n => v >= n).length);   // 0 to the number of steps (4; Many Faces 3). d: whose it is, for a step they keep (had)
const achTitles = d => Object.values(TITLES).filter(T => (T.legacy ? !!(founderT(d) & 1) : achStep(T.A, achValue(d, T.A), d) >= T.step));   // the ones earned
const wornTitle = d => (d && d.title && TITLES[d.title] ? TITLES[d.title].name : '');   // checked when it is put on: earned steps never go back

// ───────────────────────── web page pictures ─────────────────────────
// Used by the hero page and the Hall of Fame: a hero's portrait, on its mount M if it has one, and the aura of a tooltip.
function paintHero(cv, d, ts, M) {
  const ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  if (!d) return;
  if (M) {   // in the saddle: the mount sets the size
    const z = M.z || 1, tall = Math.max(mountRaise(M, d) + heroHeight(d), M.wing ? (M.legH + 2 * M.bh + 48) * z : 0) + (M.fly || 0) + 26, wide = (2 * M.bx + ({ drake: 100, raptor: 76 }[M.kind] || 56)) * z;   // tail to snout, wings up
    const s = Math.min(2.6, (cv.height - 40) / tall, (cv.width - 12) / wide);
    ctx.translate(cv.width / 2, cv.height - 30);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 4, (M.bx * z + 14) * s, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.scale(s, s);
    drawMounted(ctx, d, M, { t: ts / 1000, noPet: true });
    return;
  }
  // tall heroes in big hats are drawn a little smaller so nothing is cut off
  const sp = shownPet(d), pet = !!sp, big = !!(d.gear && d.gear.special) && !['warrior', 'paladin', 'rogue'].includes(d.cls);   // room beside it for its pet, or for what its special item is
  const s = Math.min(big ? 2.3 : pet ? 2.55 : 3, (cv.height - 44) / (heroHeight(d) + (big && d.cls === 'priest' ? 44 : 32)));
  ctx.translate(cv.width / 2 - 8 + (big ? (d.cls === 'priest' ? 10 : 22) * s : pet ? (sp.type === 'fox' ? 19 : 9) * s : 0), cv.height - 34);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 4, 26 * RACES[d.race].w * s, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(s, s);
  drawHero(ctx, d, { t: ts / 1000 });
}
// A Unique's or an elemental Mythic's aura goes on its tooltip box (cv, over the text), not behind the picture: a faint glow
// under the text, the frame and sparks brighter. True when the item has one, so the picture is drawn without it.
function tipAura(cv, tip, it, ts) {
  const on = hasAura(it); cv.classList.toggle('hidden', !on); if (!on) return false;
  const k = devicePixelRatio || 1, w = tip.offsetWidth, h = tip.offsetHeight, pw = Math.round(w * k), ph = Math.round(h * k);
  if (!w || !h) return true;
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  const f = cv.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, pw, ph); f.setTransform(k, 0, 0, k, 0, 0);
  f.globalAlpha = 0.3; itemAura(f, it, w, h, ts / 1000, true); f.globalAlpha = 0.8; itemAura(f, it, w, h, ts / 1000, false); f.globalAlpha = 1;
  return true;
}

window.ChatRaidArt = { SLAY_BOSSES, SLAY_IDS, ACH_MOUNT, STABLE_BUFF, STALLS, stallsBought, stallOpen, stallNextBuy, stableOf, stableBuffs, paintHero, tipAura, LEGACY, legacyOf, legacyT, legacyMark, sealTag, founderT, shownPet, gildOn, FOX_PET, FOX_ITEM, FOUNDER_LOOKS, ACH, ACH_BY, ROMAN, TITLES, TITLE_FRAMES, drawTitle, titleKey, achValue, achStep, achTitles, wornTitle, LSETS, LSET_SLOTS, LSET_AT, LSET_COLOR, lsetFor, lsetPieceName, lsetCount, lsetOf, NAMED, NAMED_COLOR, NAMED_FROM, namedType, namedClasses, RAID_SETS, SET_SLOTS, SET_HIT, SET_COLOR, SET_AT, SET_PROC, raidSetFor, setPieceName, setCount, setOf, skillSlots, beats, sellPrice, buyPrice, SHOP_SEASON, SHOP_FREE, SHOP_KEYS, DAY_MS, seasonDay, dayKey, streamDay, shopTier, shopNextTier, tierTop, backOdds, shopKeyCount, shopKeyHas, MBOX, boxOdds, boxDay, goldOf, ITEM_SLOTS, slotsFor, SLOT_WEIGHT, HASTE_CAP, HIT_CAP, MISS, RINGS, CLOAKS, SKILLS, SKILL_UNLOCKS, skillStat, skillList, activeSkills, autoSkills, drawSkillIcon,
  RACES, RACE_KEYS, CLASSES, CLASS_KEYS, SLOTS, SLOT_NAMES, ICONS, RARITY, RARITY_KEYS, MAX_LEVEL, xpNeed, typeLabel, gearPower, itemLevel, heroItemLevel, baseLevel, heroBaseLevel, itemKey, allItems, ownedCopy, itemsFor, itemReq, itemLines, fillTip, STATS, rollStats, itemStats, STAT_K, pct1, mainStat, statLine, statsOf, heroHeight, shade,
  starterName, BODIES, HAIR_STYLES, HAIR_COLORS, BEARDS, EYES, MARKS, DYES, BUILDS, HEIGHTS, FACES, FEATURE, FEATURE_SIZES, ACCESSORIES, ACCENTS, PET_DATA, PET_KINDS, petsOf, petBuff, makePet, SPECIAL_CLASS, SPECIAL_DATA, SPECIAL_KINDS, SPECIAL_RAR, specialsOf, specialBuff, makeSpecial, drawCompanion: (c, it, t, seed, p) => { ctx = c; return drawCompanion(it, t, seed, p); }, HEAD_SIZES, JAWS, EYE_SHAPES, BROWS, NOSES, RAGS, RAG_STYLES, FEET,
  LOOK_FIELDS, defaultLook, lookOf, relook, encodeLook, decodeLook, drawHero, drawCat, drawItem, drawItemIcon, itemIcon, iconEl, mountIcon, mountIconEl, itemAura, hasAura, UNIQUES, MOON_GEAR, MOON_COLOR, LEVI_COLOR, gearFrom, moonGear, MOUNTS, MOUNT_IDS, mountRaise, mountBob, mountLean, drawMount: (c, ...a) => { ctx = c; return drawMount(...a); }, drawMounted, FX, TINTS, BASE_CRIT, CRIT_CAP, CRIT_MULT, CDMG_CAP, ARMOR_CAP, SPEED_CAP, POWER_CAP, SPELL_K, ALTAR_RARITIES, altarOK, ALTAR_UP, ALTAR_CORRUPT, CORRUPT, CORRUPT_LVL, CORRUPT_COLOR, corruptOf, corrupts, ELEMENTALS, ENCH_TIERS, ENCH_ON, ENCHANTS, ENCH_START, enchOf, enchFits, enchParts, enchColor, EFFECTS, EFFECT_KIND, effectOf, WEAPON_NAMES, ARMOR_NAMES, TRINKETS };
})();
