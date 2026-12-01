// ASHFALL v2 — Seven Nights on Cinder Isle: every tuning number and colour
// in one place. v2 adds thirst + warmth, seven resources, ten crafts, six
// buildables, three beasts and three weathers on top of the v1 core.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 560 };

export const STEP = 1 / 60;

export const PLAYER = {
  radius: 18,
  speed: 218,
  gatherRange: 84,
  attackRange: 70,
  attackDamage: 34,
  attackCooldown: 0.42,
  gatherTime: 0.5,
};

export const DAY = {
  dayLength: 75, // seconds of daylight per day
  nightLength: 55, // seconds of night
  nightsToWin: 7,
};

// Four survival stats. Hunger, thirst and warmth all drain; when one hits
// zero it starts eating health, so every resource trade-off matters.
export const NEEDS = {
  healthMax: 100,
  hungerMax: 100,
  thirstMax: 100,
  warmthMax: 100,
  hungerDrain: 0.5,
  hungerDrainNight: 0.68,
  thirstDrain: 0.62,
  thirstDrainStorm: 0.85,
  warmthDrainNight: 1.15,
  warmthDrainRain: 1.7,
  warmthDrainStorm: 2.2,
  warmthGainFire: 6,
  warmthGainTorch: 2.6,
  starveDamage: 2.4,
  dehydrateDamage: 2.8,
  chillDamage: 2.0,
  berryFood: 26,
  jamFood: 55,
  mealFood: 70,
  mealHeal: 12,
  drinkRestore: 45,
  bandageHeal: 30,
  poulticeHeal: 60,
  shelterHeal: 1.6,
  charmWarmth: 0.55, // ember charm slows warmth drain by this share
};

// The seven things you can carry. Order matters: it is the inventory grid.
export const RESOURCES = [
  { key: 'wood', name: 'Wood', color: '#c98a4b' },
  { key: 'stone', name: 'Stone', color: '#b9b9c2' },
  { key: 'berry', name: 'Berry', color: '#e5534b' },
  { key: 'fiber', name: 'Fiber', color: '#7ac74f' },
  { key: 'flint', name: 'Flint', color: '#8fd0e8' },
  { key: 'meat', name: 'Meat', color: '#d97b8f' },
  { key: 'water', name: 'Water', color: '#4aa8e0' },
];

// Ten crafts: gathering leads to crafting, and crafting answers a danger —
// a torch answers the dark, a bandage answers a bite, a meal answers hunger.
export const RECIPES = [
  { key: 'torch', name: 'Torch', desc: 'Carried light. Beasts keep back, warmth holds.', cost: { wood: 1, fiber: 1 }, kind: 'gear' },
  { key: 'bandage', name: 'Bandage', desc: 'Stops the bleeding. +30 health (R).', cost: { fiber: 2 }, kind: 'use' },
  { key: 'meal', name: 'Cooked Meal', desc: 'Meat over the fire. +70 hunger, +12 health (Q).', cost: { meat: 1 }, kind: 'use', needsFire: true },
  { key: 'jam', name: 'Berry Jam', desc: 'Three berries, one jar. +55 hunger (Q).', cost: { berry: 3 }, kind: 'use' },
  { key: 'axe', name: 'Stone Axe', desc: 'Sharper edge: +18 damage, faster gathering.', cost: { stone: 2, wood: 1 }, kind: 'gear' },
  { key: 'spear', name: 'Spear', desc: 'Long reach: hit beasts before they bite.', cost: { wood: 2, flint: 1 }, kind: 'gear' },
  { key: 'waterskin', name: 'Waterskin', desc: 'Carry +3 water from the pond.', cost: { fiber: 2 }, kind: 'gear' },
  { key: 'rope', name: 'Rope', desc: 'Twisted fiber. The Signal Beacon needs one.', cost: { fiber: 3 }, kind: 'item' },
  { key: 'poultice', name: 'Herbal Poultice', desc: 'Fiber + berry paste. +60 health (R).', cost: { fiber: 1, berry: 1 }, kind: 'use' },
  { key: 'charm', name: 'Ember Charm', desc: 'Warm flint on a cord. Warmth drains 55% slower.', cost: { flint: 1, wood: 1 }, kind: 'gear' },
];

// Six buildables. The Signal Beacon is the win goal: light it on night 7
// and the rescue boat sees you; end night 7 without it and it sails past.
export const BUILDS = [
  { kind: 'campfire', name: 'Campfire', desc: 'Light + warmth. Beasts keep their distance.', cost: { wood: 2, stone: 1 }, hp: 999, max: 1 },
  { kind: 'torchpost', name: 'Torch Post', desc: 'A second light. Widens the safe ground.', cost: { wood: 2, fiber: 1 }, hp: 60, max: 3 },
  { kind: 'shelter', name: 'Shelter', desc: 'Rest here: health slowly returns.', cost: { wood: 5, stone: 2 }, hp: 999, max: 1 },
  { kind: 'spikes', name: 'Spike Wall', desc: 'Blocks beasts. They chew through it, slowly.', cost: { wood: 3 }, hp: 46, max: 6 },
  { kind: 'crate', name: 'Storage Crate', desc: 'A tidy camp: +2 to every carry cap.', cost: { wood: 3, fiber: 1 }, hp: 80, max: 2 },
  { kind: 'beacon', name: 'Signal Beacon', desc: 'Light it on night 7 — the rescue boat is watching.', cost: { wood: 8, stone: 4, rope: 1 }, hp: 999, max: 1 },
];

// Three beasts, three answers: outrun the wolf, sidestep the boar's charge,
// time the bat's swoop. Counts grow every night.
export const BEASTS = {
  wolf: { hp: 60, speed: 150, bite: 9, biteCd: 1.1, radius: 26, label: 'Ash-Wolf' },
  boar: { hp: 130, speed: 96, chargeSpeed: 300, bite: 16, biteCd: 1.6, radius: 32, label: 'Ember Boar' },
  bat: { hp: 30, speed: 175, bite: 6, biteCd: 0.9, radius: 18, label: 'Night Bat' },
  fireKeepAway: 150,
  stormKeepAway: 95, // in an ash storm the fire looks smaller: beasts press closer
  perNight: [
    { wolf: 2, boar: 0, bat: 0 },
    { wolf: 3, boar: 0, bat: 1 },
    { wolf: 3, boar: 1, bat: 1 },
    { wolf: 4, boar: 1, bat: 2 },
    { wolf: 4, boar: 2, bat: 2 },
    { wolf: 5, boar: 2, bat: 3 },
    { wolf: 6, boar: 3, bat: 3 },
  ],
};

// Three weathers. Rain shrinks the fire's safe ground but fills your skin
// faster; an ash storm darkens the day and makes beasts bold.
export const WEATHER = {
  clear: { name: 'Clear', icon: '☀', fireScale: 1, thirstScale: 1 },
  rain: { name: 'Rain', icon: '☂', fireScale: 0.72, thirstScale: 0.8 },
  storm: { name: 'Ash Storm', icon: '🌋', fireScale: 0.8, thirstScale: 1.25 },
  // Seeded pick per day: [day1..day7]
  byDay: ['clear', 'clear', 'storm', 'rain', 'clear', 'storm', 'rain'],
};

export const WORLD = {
  trees: 30,
  rocks: 16,
  bushes: 13,
  tufts: 16,
  woodPerTree: 3,
  stonePerRock: 3,
  flintChance: 0.4, // a mined rock sometimes also yields flint
  berriesPerBush: 3,
  fiberPerTuft: 2,
  rabbits: 4,
  carryCap: 12, // per resource; each Storage Crate adds +2
  waterCap: 1, // waterskin raises this to 3
  pond: { x: 205, y: 505, rx: 105, ry: 34 },
};

export const PALETTE = {
  skyDayTop: '#7ec8f2',
  skyDayBottom: '#cfeecb',
  skyDuskTop: '#5a3d7a',
  skyDuskBottom: '#ff9a5c',
  skyNightTop: '#0b1026',
  skyNightBottom: '#1d2b52',
  skyStormTop: '#3d3230',
  skyStormBottom: '#6e5546',
  groundDay: '#6fae4e',
  groundDusk: '#7d7a4a',
  groundNight: '#2c3a2e',
  groundFar: '#5d9c44',
  treeTrunk: '#6b4423',
  treeLeaf: '#2f7a33',
  treeLeafDark: '#1e5226',
  rock: '#8d8d94',
  rockDark: '#5f5f66',
  berry: '#c0392b',
  tuft: '#8fce5a',
  pond: '#3d8fc4',
  pondDeep: '#2a6b9e',
  playerSkin: '#f2c89b',
  playerTunic: '#c96f2e',
  playerHair: '#3a2a1a',
  wolf: '#5a5f6e',
  wolfDark: '#3c4049',
  boar: '#7a4a34',
  boarDark: '#54301f',
  bat: '#4a3a5e',
  rabbit: '#d8cfc4',
  fire: '#ff9a2e',
  fireCore: '#ffd23e',
  hudPanel: 'rgba(12, 18, 26, 0.82)',
  hudText: '#f4f1e6',
  hudMuted: '#b9c2b2',
  barHealth: '#e5534b',
  barHunger: '#f2a93b',
  barThirst: '#4aa8e0',
  barWarmth: '#ff7a3c',
  barBack: '#2a2f38',
  night: '#0e1424',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'ashfall.best-nights';
