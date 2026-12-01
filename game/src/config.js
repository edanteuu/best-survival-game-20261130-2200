// ASHFALL v3 — Seven Nights on Cinder Isle: every tuning number, recipe,
// buildable, beast, weather, zone and colour in one place.
// v3 expands v2 to five survival stats, fourteen resources, twenty crafts,
// twelve buildables, six beasts plus the Cinder Stalker boss, five weathers
// and four named zones, with daily quests, a minimap and a dusk choice.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export function fieldWidth() { return FIELD.width; }
export function fieldHeight() { return FIELD.height; }

export const FIELD = { width: 1280, height: 720, groundY: 560 };

export const STEP = 1 / 60;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export const PLAYER = {
  radius: 18,
  speed: 218,
  sprintScale: 1.55,
  gatherRange: 84,
  attackRange: 70,
  attackDamage: 34,
  attackCooldown: 0.42,
  gatherTime: 0.5,
  fishTime: 1.2,
  bowDamage: 32,
  bowCooldown: 0.55,
  arrowSpeed: 560,
};

// One full cycle: 75 seconds of daylight (06:00-19:00 on the clock),
// then 55 seconds of night (19:00-06:00). Light the Signal Beacon and
// survive night 7 to win.
export const DAY = {
  dayLength: 75,
  nightLength: 55,
  nightsToWin: 7,
  dawnHour: 6,
  duskHour: 19,
};

// Five survival stats. Hunger, thirst and warmth drain; stamina is spent on
// sprinting and fighting. When hunger, thirst or warmth hits zero it starts
// eating health, so every resource trade-off matters.
export const NEEDS = {
  healthMax: 100,
  hungerMax: 100,
  thirstMax: 100,
  warmthMax: 100,
  staminaMax: 100,
  hungerDrain: 0.5,
  hungerDrainNight: 0.68,
  thirstDrain: 0.62,
  thirstDrainStorm: 0.85,
  warmthDrainNight: 1.15,
  warmthDrainRain: 1.7,
  warmthDrainStorm: 2.2,
  warmthDrainMist: 0.9,
  warmthGainFire: 6,
  warmthGainTorch: 2.6,
  warmthGainLantern: 3.4,
  wispWarmthDrain: 3.2,
  staminaSprintDrain: 22,
  staminaAttackCost: 8,
  staminaBowCost: 6,
  staminaRegen: 15,
  starveDamage: 2.4,
  dehydrateDamage: 2.8,
  chillDamage: 2.0,
  berryFood: 26,
  jamFood: 55,
  mealFood: 70,
  mealHeal: 12,
  stewFood: 62,
  stewWarmth: 24,
  teaWarmth: 30,
  teaStamina: 45,
  jerkyFood: 84,
  eggFood: 18,
  fishFood: 20,
  drinkRestore: 45,
  bandageHeal: 30,
  poulticeHeal: 60,
  shelterHeal: 1.6,
  charmWarmth: 0.55, // ember charm slows warmth drain by this share
};

// Four named zones, one per quadrant of the island. Each zone holds the
// resources its name promises, and the minimap tints them so the player
// always knows where the next gather run should go.
export const ZONES = [
  { key: 'glade', name: 'Emberwood Glade', hint: 'wood, berries, herbs, nests', x0: 0, x1: 640, y0: 150, y1: 430, tint: 'rgba(46, 110, 52, 0.20)', mapTint: '#3f7d3a' },
  { key: 'ridge', name: 'Ashen Ridge', hint: 'stone, flint, rare crystals', x0: 640, x1: 1280, y0: 150, y1: 430, tint: 'rgba(112, 92, 78, 0.26)', mapTint: '#7a6552' },
  { key: 'pond', name: 'Mirror Pond', hint: 'drinking water and fish', x0: 0, x1: 640, y0: 430, y1: 720, tint: 'rgba(38, 96, 110, 0.20)', mapTint: '#2e6b7a' },
  { key: 'shore', name: 'Cinder Shore', hint: 'clay pits and shore fish', x0: 640, x1: 1280, y0: 430, y1: 720, tint: 'rgba(140, 104, 58, 0.22)', mapTint: '#8a6b42' },
];

// The fourteen things you can carry. Order matters: it is the inventory grid.
export const RESOURCES = [
  { key: 'wood', name: 'Wood', short: 'Wood', icon: '🪵', color: '#c98a4b' },
  { key: 'stone', name: 'Stone', short: 'Stone', icon: '🪨', color: '#b9b9c2' },
  { key: 'berry', name: 'Berry', short: 'Berry', icon: '🫐', color: '#e5534b' },
  { key: 'fiber', name: 'Fiber', short: 'Fiber', icon: '🌿', color: '#7ac74f' },
  { key: 'flint', name: 'Flint', short: 'Flint', icon: '💎', color: '#8fd0e8' },
  { key: 'meat', name: 'Meat', short: 'Meat', icon: '🍖', color: '#d97b8f' },
  { key: 'water', name: 'Water', short: 'Water', icon: '💧', color: '#4aa8e0' },
  { key: 'clay', name: 'Clay', short: 'Clay', icon: '🏺', color: '#c47a4a' },
  { key: 'charcoal', name: 'Charcoal', short: 'Char.', icon: '⬛', color: '#4a4a52' },
  { key: 'hide', name: 'Hide', short: 'Hide', icon: '🦌', color: '#b98a5e' },
  { key: 'egg', name: 'Egg', short: 'Egg', icon: '🥚', color: '#f4ecd8' },
  { key: 'herb', name: 'Herb', short: 'Herb', icon: '🌱', color: '#5ec46a' },
  { key: 'crystal', name: 'Crystal', short: 'Cryst.', icon: '🔷', color: '#7ad0e8' },
  { key: 'fish', name: 'Fish', short: 'Fish', icon: '🐟', color: '#6ab8d8' },
];

// Twenty crafts. Gathering leads to crafting, and every craft answers a
// danger: a torch answers the dark, a snare answers the wolf pack, hide
// armor answers the boar's charge, a lantern answers the mire wisps.
// Tier-2 crafts need a workbench, a kiln or a drying rack; the menu shows
// the lock reason so the player always knows what to build next.
export const RECIPES = [
  { key: 'torch', name: 'Torch', desc: 'Carried light. Beasts keep back, warmth holds.', cost: { wood: 1, fiber: 1 }, kind: 'gear' },
  { key: 'bandage', name: 'Bandage', desc: 'Stops the bleeding. +30 health (R).', cost: { fiber: 2 }, kind: 'use' },
  { key: 'meal', name: 'Cooked Meal', desc: 'Meat over the fire. +70 hunger, +12 health (Q).', cost: { meat: 1 }, kind: 'use', needsFire: true },
  { key: 'jam', name: 'Berry Jam', desc: 'Three berries, one jar. +55 hunger (Q).', cost: { berry: 3 }, kind: 'use' },
  { key: 'axe', name: 'Stone Axe', desc: 'Sharper edge: +18 damage, faster gathering.', cost: { stone: 2, wood: 1 }, kind: 'gear' },
  { key: 'spear', name: 'Spear', desc: 'Long reach: hit beasts before they bite.', cost: { wood: 2, flint: 1 }, kind: 'gear' },
  { key: 'waterskin', name: 'Waterskin', desc: 'Carry +2 water from the pond.', cost: { fiber: 2 }, kind: 'gear' },
  { key: 'rope', name: 'Rope', desc: 'Twisted fiber. The Signal Beacon needs one.', cost: { fiber: 3 }, kind: 'item' },
  { key: 'poultice', name: 'Herbal Poultice', desc: 'Herb + fiber paste. +60 health (R).', cost: { herb: 1, fiber: 1 }, kind: 'use' },
  { key: 'charm', name: 'Ember Charm', desc: 'Warm flint on a cord. Warmth drains 55% slower.', cost: { flint: 1, wood: 1 }, kind: 'gear' },
  { key: 'rod', name: 'Fishing Rod', desc: 'Fish at the pond or shore (hold E).', cost: { wood: 2, fiber: 2 }, kind: 'gear' },
  { key: 'snare', name: 'Snare Trap', desc: 'Place with T. Traps the first beast that steps in.', cost: { fiber: 2, wood: 1 }, kind: 'trap' },
  { key: 'bow', name: 'Bow', desc: 'Shoot arrows with G or click. Counter the Stalker!', cost: { wood: 3, fiber: 2, flint: 1 }, kind: 'gear', needsWorkbench: true },
  { key: 'arrows', name: 'Arrows x5', desc: 'Five flint-tipped arrows for the bow.', cost: { wood: 1, flint: 1 }, kind: 'ammo', gives: 5 },
  { key: 'pot', name: 'Clay Pot', desc: 'Fired clay. Carry +2 more water.', cost: { clay: 2 }, kind: 'gear', needsKiln: true },
  { key: 'armor', name: 'Hide Armor', desc: 'Boar charges and Stalker lunges hurt half as much.', cost: { hide: 3, fiber: 1 }, kind: 'gear', needsWorkbench: true },
  { key: 'stew', name: 'Fish Stew', desc: 'Fish + herb broth. +62 hunger, +24 warmth (Q).', cost: { fish: 1, herb: 1 }, kind: 'use', needsFire: true },
  { key: 'tea', name: 'Herb Tea', desc: 'Hot and bitter. +30 warmth, +45 stamina (Q).', cost: { herb: 1 }, kind: 'use', needsFire: true },
  { key: 'lantern', name: 'Lantern', desc: 'Crystal light. Wisps flee it; safe ground grows.', cost: { crystal: 1, charcoal: 1, wood: 1 }, kind: 'gear', needsWorkbench: true },
  { key: 'jerky', name: 'Jerky', desc: 'Dried meat that keeps. +84 hunger (Q).', cost: { meat: 1 }, kind: 'use', needsRack: true },
];

// Twelve buildables. The workbench, kiln and drying rack unlock tier-2
// crafts; the watchtower feeds the minimap and threat arrows; the farm
// plot turns one berry into a harvest; the Signal Beacon is the win goal.
export const BUILDS = [
  { kind: 'campfire', name: 'Campfire', desc: 'Light + warmth. Beasts keep their distance.', cost: { wood: 2, stone: 1 }, hp: 999, max: 1 },
  { kind: 'torchpost', name: 'Torch Post', desc: 'A second light. Widens the safe ground.', cost: { wood: 2, fiber: 1 }, hp: 60, max: 3 },
  { kind: 'shelter', name: 'Shelter', desc: 'Rest here: health slowly returns.', cost: { wood: 5, stone: 2 }, hp: 999, max: 1 },
  { kind: 'spikes', name: 'Spike Wall', desc: 'Blocks beasts. They chew through it, slowly.', cost: { wood: 3 }, hp: 46, max: 6 },
  { kind: 'palisade', name: 'Palisade', desc: 'Stone-footed wall. Far tougher than spikes.', cost: { wood: 5, stone: 2 }, hp: 115, max: 6 },
  { kind: 'crate', name: 'Storage Crate', desc: 'A tidy camp: +2 to every carry cap.', cost: { wood: 3, fiber: 1 }, hp: 80, max: 2 },
  { kind: 'workbench', name: 'Workbench', desc: 'Unlocks bow, hide armor and lantern crafts.', cost: { wood: 4, stone: 2 }, hp: 999, max: 1 },
  { kind: 'rack', name: 'Drying Rack', desc: 'Dry meat into jerky that never spoils.', cost: { wood: 3, fiber: 2 }, hp: 70, max: 1 },
  { kind: 'kiln', name: 'Kiln', desc: 'Hold E: burn wood to charcoal. Fires clay pots.', cost: { stone: 4, clay: 2 }, hp: 999, max: 1 },
  { kind: 'farm', name: 'Farm Plot', desc: 'Plants a berry. Hold E to harvest when ripe.', cost: { wood: 2, berry: 1 }, hp: 60, max: 3 },
  { kind: 'watchtower', name: 'Watchtower', desc: 'Minimap sees all beasts; arrows show distance.', cost: { wood: 6, stone: 2 }, hp: 999, max: 1 },
  { kind: 'beacon', name: 'Signal Beacon', desc: 'Light it on night 7 — the rescue boat is watching.', cost: { wood: 8, stone: 4, rope: 1 }, hp: 999, max: 1 },
];

// Six beasts, six answers: outrun the wolf, sidestep the boar, time the
// bat, light a lantern for the wisp, guard your food from the lynx, and
// never leave the firelight when cinder hounds circle. Counts grow nightly.
export const BEASTS = {
  wolf: { hp: 60, speed: 150, bite: 9, biteCd: 1.1, radius: 26, label: 'Ash-Wolf', hideChance: 0.4 },
  boar: { hp: 130, speed: 96, chargeSpeed: 300, bite: 16, biteCd: 1.6, radius: 32, label: 'Ember Boar', hideChance: 1 },
  bat: { hp: 30, speed: 175, bite: 6, biteCd: 0.9, radius: 18, label: 'Night Bat', hideChance: 0 },
  wisp: { hp: 24, speed: 105, bite: 0, biteCd: 1.4, radius: 16, label: 'Mire Wisp', hideChance: 0 },
  lynx: { hp: 48, speed: 196, bite: 5, biteCd: 1.2, radius: 22, label: 'Thorn Lynx', hideChance: 0.5 },
  hound: { hp: 52, speed: 188, bite: 11, biteCd: 1.0, radius: 24, label: 'Cinder Hound', hideChance: 0.3 },
  fireKeepAway: 150,
  stormKeepAway: 95, // in an ash storm the fire looks smaller: beasts press closer
  mistKeepAway: 118, // mist shortens sight: beasts press closer, lynxes bolder
  emberKeepAway: 132, // ember rain emboldens beasts a little
  perNight: [
    { wolf: 2, boar: 0, bat: 0, wisp: 0, lynx: 0, hound: 0 },
    { wolf: 3, boar: 0, bat: 1, wisp: 0, lynx: 1, hound: 0 },
    { wolf: 3, boar: 1, bat: 1, wisp: 1, lynx: 1, hound: 0 },
    { wolf: 4, boar: 1, bat: 2, wisp: 1, lynx: 1, hound: 2 },
    { wolf: 4, boar: 2, bat: 2, wisp: 2, lynx: 1, hound: 2 },
    { wolf: 5, boar: 2, bat: 3, wisp: 2, lynx: 2, hound: 3 },
    { wolf: 6, boar: 3, bat: 3, wisp: 3, lynx: 2, hound: 3 },
  ],
};

// The Cinder Stalker: a boss that stalks the firelight on nights 5-7.
// It telegraphs its lunge — hit it during the telegraph to land a counter
// crit and stagger it. It raids walls when ignored and retreats at dawn.
export const BOSS = {
  label: 'Cinder Stalker',
  hp: 430,
  speed: 128,
  lungeSpeed: 430,
  bite: 20,
  biteCd: 1.8,
  radius: 42,
  telegraphTime: 1.05,
  counterScale: 3,
  nights: [5, 6, 7],
};

// Five weathers. Each one changes what is safe: rain shrinks the fire's
// safe ground, ash storms darken the day, mist shortens sight so lynxes
// grow bold, and ember rain warms the air while beasts press closer.
export const WEATHER = {
  clear: { name: 'Clear', icon: '☀', fireScale: 1, thirstScale: 1, tempMod: 0, keepAwayKey: 'fireKeepAway' },
  rain: { name: 'Rain', icon: '☂', fireScale: 0.72, thirstScale: 0.8, tempMod: -4, keepAwayKey: 'fireKeepAway' },
  storm: { name: 'Ash Storm', icon: '🌋', fireScale: 0.8, thirstScale: 1.25, tempMod: -7, keepAwayKey: 'stormKeepAway' },
  mist: { name: 'Mist', icon: '🌫', fireScale: 0.88, thirstScale: 0.95, tempMod: -3, keepAwayKey: 'mistKeepAway' },
  ember: { name: 'Ember Rain', icon: '🔥', fireScale: 1.05, thirstScale: 1.1, tempMod: 5, keepAwayKey: 'emberKeepAway' },
  // Seeded pick per day: [day1..day7]
  byDay: ['clear', 'mist', 'storm', 'rain', 'ember', 'storm', 'mist'],
};

export const WORLD = {
  trees: 30,
  rocks: 18,
  bushes: 13,
  tufts: 16,
  clayPits: 7,
  herbPatches: 7,
  nests: 6,
  crystals: 5,
  woodPerTree: 3,
  stonePerRock: 3,
  flintChance: 0.4, // a mined rock sometimes also yields flint
  berriesPerBush: 3,
  fiberPerTuft: 2,
  clayPerPit: 3,
  herbPerPatch: 2,
  eggsPerNest: 2,
  crystalPerNode: 1,
  rabbits: 4,
  rabbitHideChance: 0.5,
  fishChance: 0.75,
  farmGrowTime: 45, // seconds of daylight for a planted berry to ripen
  farmYield: 3,
  trapHoldTime: 4,
  carryCap: 12, // per resource; each Storage Crate adds +2
  waterCap: 1, // waterskin +2, clay pot +2
  pond: { x: 205, y: 505, rx: 105, ry: 34 },
  shore: { x: 1060, y: 522, rx: 92, ry: 26 },
  campX: 640,
  campY: 480,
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
  skyMistTop: '#8a9a94',
  skyMistBottom: '#c4cfc6',
  skyEmberTop: '#6e3a2e',
  skyEmberBottom: '#e07a3e',
  groundDay: '#6fae4e',
  groundDusk: '#7d7a4a',
  groundNight: '#2c3a2e',
  groundFar: '#5d9c44',
  pathDirt: '#a08050',
  treeTrunk: '#6b4423',
  treeLeaf: '#2f7a33',
  treeLeafDark: '#1e5226',
  treeRound: '#3f9a44',
  treeDead: '#6a5a4a',
  rock: '#8d8d94',
  rockDark: '#5f5f66',
  berry: '#c0392b',
  tuft: '#8fce5a',
  clay: '#c47a4a',
  clayDark: '#8a4f2a',
  herb: '#5ec46a',
  nest: '#a8763e',
  crystal: '#7ad0e8',
  pond: '#3d8fc4',
  pondDeep: '#2a6b9e',
  shoreSand: '#c9a86a',
  playerSkin: '#f2c89b',
  playerTunic: '#c96f2e',
  playerHair: '#3a2a1a',
  armorHide: '#b98a5e',
  wolf: '#5a5f6e',
  wolfDark: '#3c4049',
  boar: '#7a4a34',
  boarDark: '#54301f',
  bat: '#4a3a5e',
  wisp: '#9fe8d8',
  wispCore: '#e8fff8',
  lynx: '#8a6a3e',
  lynxDark: '#5e4426',
  hound: '#4a2e2e',
  houndEmber: '#ff7a3c',
  bossBody: '#3a2a3e',
  bossEmber: '#ff5a2e',
  rabbit: '#d8cfc4',
  fire: '#ff9a2e',
  fireCore: '#ffd23e',
  hudPanel: 'rgba(12, 18, 26, 0.84)',
  hudPanelSolid: 'rgba(12, 18, 26, 0.92)',
  hudText: '#f4f1e6',
  hudMuted: '#b9c2b2',
  barHealth: '#e5534b',
  barHunger: '#f2a93b',
  barThirst: '#4aa8e0',
  barWarmth: '#ff7a3c',
  barStamina: '#8fce5a',
  barBoss: '#c44ae0',
  barBack: '#2a2f38',
  night: '#0e1424',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'ashfall.best-nights';
