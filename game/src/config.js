// ASHFALL — Seven Nights on Cinder Isle: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 560 };

export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 210,
  chopRange: 78,
  attackRange: 64,
  attackDamage: 34,
  attackCooldown: 0.45,
  chopTime: 0.55,
};

export const DAY = {
  dayLength: 75, // seconds of daylight per day
  nightLength: 55, // seconds of night
  nightsToWin: 7,
};

export const NEEDS = {
  hungerMax: 100,
  healthMax: 100,
  hungerDrainPerSec: 0.55, // ~3 minutes of hunger per full bar
  hungerDrainNight: 0.75,
  starveDamagePerSec: 2.5,
  berryFood: 26,
  shelterHealPerSec: 1.6,
  wolfBiteDamage: 9,
  wolfBiteCooldown: 1.1,
};

export const COST = {
  campfire: { wood: 2, stone: 1 },
  shelter: { wood: 5, stone: 2 },
  spikes: { wood: 3, stone: 0 },
};

export const WOLF = {
  speed: 132,
  speedNight: 148,
  hp: 60,
  spawnPerNight: [2, 3, 3, 4, 4, 5, 6],
  fireKeepAway: 150,
};

export const WORLD = {
  trees: 26,
  rocks: 14,
  bushes: 12,
  woodPerTree: 3,
  stonePerRock: 3,
  berriesPerBush: 3,
};

export const PALETTE = {
  skyDayTop: '#7ec8f2',
  skyDayBottom: '#cfeecb',
  skyDuskTop: '#5a3d7a',
  skyDuskBottom: '#ff9a5c',
  skyNightTop: '#0b1026',
  skyNightBottom: '#1d2b52',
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
  playerSkin: '#f2c89b',
  playerTunic: '#c96f2e',
  playerHair: '#3a2a1a',
  wolf: '#5a5f6e',
  wolfDark: '#3c4049',
  fire: '#ff9a2e',
  fireCore: '#ffd23e',
  hudPanel: 'rgba(12, 18, 26, 0.78)',
  hudText: '#f4f1e6',
  hudMuted: '#b9c2b2',
  barHealth: '#e5534b',
  barHunger: '#f2a93b',
  barBack: '#2a2f38',
  night: '#0e1424',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'ashfall.best-nights';
