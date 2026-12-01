// The screenshot scenes behind ?shot=cover|day|night|craft.
// Each one builds a real game from the real rules and freezes a fixed state,
// so the same URL always renders the same frame: a real render of the game's
// own code, never a mock-up.
//
// cover — dusk on night 3 as an ash storm rises: the player with spear and
//   torch by a full camp (campfire, shelter, spike walls, torch post,
//   storage crate), four stat bars, a full seven-resource pack, a wolf and
//   an ember boar closing in, a night bat overhead, a rabbit by the pond.
//   Every required element is visible in this one frame.
// day — bright midday gathering: the player pulling fiber beside the pond,
//   a rabbit hopping past, thirst on the HUD.
// night — deep night 4 combat: spear swing against a charging ember boar,
//   wolves at the fire's edge, bats swooping, the Signal Beacon standing.
// craft — the craft menu open over a built camp: ten recipes with costs.
import { BEASTS, DAY } from './config.js';
import { KIND_BEACON, KIND_CRATE, KIND_FIRE, KIND_SHELTER, KIND_SPIKES, KIND_TORCHPOST } from './world.js';
import { SCREEN_PLAY } from './game.js';

function beast(type, x, y, opts = {}) {
  const spec = BEASTS[type];
  return {
    type, x, y,
    hp: opts.hp ?? spec.hp,
    maxHp: spec.hp,
    speed: spec.speed,
    biteCd: 0,
    hurtT: opts.hurt ?? 0,
    phase: opts.phase ?? 1.2,
    state: opts.state ?? 'hunt',
    stateT: opts.stateT ?? 0,
    tx: 0, ty: 0,
    facing: opts.facing ?? (x < 640 ? 1 : -1),
  };
}

function seedCamp(game, opts) {
  const g = game;
  const w = g.world;
  w.time = opts.time;
  w.day = opts.day;
  w.weatherKey = opts.weather ?? 'clear';
  g.nightsSurvived = opts.day - 1;
  g.health = opts.health;
  g.hunger = opts.hunger;
  g.thirst = opts.thirst;
  g.warmth = opts.warmth;
  g.inv = { wood: 0, stone: 0, berry: 0, fiber: 0, flint: 0, meat: 0, water: 0, rope: 0, bandage: 0, meal: 0, jam: 0, poultice: 0, ...opts.inv };
  g.gear = { torch: false, axe: false, spear: false, waterskin: false, charm: false, ...opts.gear };
  g.gathered = opts.gathered;
  g.beastsRepelled = opts.repelled;
  g.crafted = opts.crafted ?? 0;
  g.built = opts.built ?? 0;
  g.objective = opts.objective ?? g.objective;
  g.player.x = opts.px;
  g.player.y = opts.py;
  g.player.facing = opts.facing ?? 1;
  g.player.gatherT = opts.gatherT ?? 0;
  g.player.gatherTarget = opts.gatherTarget ?? null;
  g.player.swing = opts.swing ?? 0;
  g.player.walkPhase = opts.walkPhase ?? 1.1;
  w.structures = [];
  if (opts.fire) w.structures.push({ kind: KIND_FIRE, x: 650, y: 500, hp: 999, lit: false });
  if (opts.torchpost) w.structures.push({ kind: KIND_TORCHPOST, x: 470, y: 505, hp: 60, lit: false });
  if (opts.shelter) w.structures.push({ kind: KIND_SHELTER, x: 845, y: 522, hp: 999, lit: false });
  if (opts.crate) w.structures.push({ kind: KIND_CRATE, x: 760, y: 528, hp: 80, lit: false });
  if (opts.spikes) {
    w.structures.push({ kind: KIND_SPIKES, x: 500, y: 540, hp: 46, lit: false });
    w.structures.push({ kind: KIND_SPIKES, x: 815, y: 472, hp: 30, lit: false });
  }
  if (opts.beacon) w.structures.push({ kind: KIND_BEACON, x: 960, y: 500, hp: 999, lit: opts.beaconLit ?? false });
  g.beasts = opts.beasts ?? [];
  g.rabbits = (opts.rabbits ?? []).map((r) => ({ hopT: 0.3, phase: r.phase ?? 1.4, ...r }));
  g.message = opts.message ?? '';
  g.messageT = opts.message ? 10 : 0;
  g.floaters = opts.floaters ?? [];
  g.particles = opts.particles ?? [];
  g.buildOpen = opts.buildOpen ?? false;
  g.buildCursor = opts.buildCursor ?? 0;
  g.craftOpen = opts.craftOpen ?? false;
  g.craftCursor = opts.craftCursor ?? 0;
  g.screen = SCREEN_PLAY;
}

export function stageShot(name, game) {
  const w = game.world;
  // Keep the player's immediate ground clear of stray nodes so the context
  // hint tells the scene's story, not a random bush's.
  const clearNear = (x, y, keep) => {
    for (const n of w.nodes) {
      if (n === keep) continue;
      if (Math.hypot(n.x - x, n.y - y) < 110) { n.x += 260; n.y -= 40; }
    }
  };
  if (name === 'day') {
    // Midday day 2: pulling fiber by the pond, rabbit hopping past.
    const tuft = w.nodes.find((n) => n.kind === 'tuft' && n.amount > 0);
    const bush = w.nodes.find((n) => n.kind === 'bush' && n.amount > 0);
    if (tuft) { tuft.x = 470; tuft.y = 480; tuft.amount = 2; }
    if (bush) { bush.x = 600; bush.y = 430; bush.amount = 3; }
    clearNear(425, 488, tuft);
    seedCamp(game, {
      time: DAY.dayLength * 0.42, day: 2, weather: 'clear',
      health: 100, hunger: 74, thirst: 38, warmth: 100,
      inv: { wood: 6, stone: 3, berry: 4, fiber: 3, flint: 1, meat: 0, water: 1, bandage: 1 },
      gear: { waterskin: true },
      gathered: 21, repelled: 2, crafted: 2, built: 2,
      px: 425, py: 488, facing: 1,
      gatherT: 0.3, gatherTarget: tuft ?? null,
      fire: true, shelter: false, spikes: false,
      rabbits: [{ x: 330, y: 470, dir: 1, phase: 2.2 }, { x: 1010, y: 430, dir: -1, phase: 0.7 }],
      message: 'Thirsty work — the pond is right here. Hold E to drink.',
      objective: 'Craft a Spear (C) before night 2. Boars come tonight.',
    });
    return;
  }
  if (name === 'night') {
    clearNear(610, 505, null);
    seedCamp(game, {
      time: DAY.dayLength + DAY.nightLength * 0.5, day: 4, weather: 'clear',
      health: 57, hunger: 44, thirst: 52, warmth: 63,
      inv: { wood: 5, stone: 4, berry: 2, fiber: 2, flint: 2, meat: 3, water: 2, rope: 1, bandage: 1, meal: 1, poultice: 1 },
      gear: { torch: true, spear: true, waterskin: true, charm: true },
      gathered: 64, repelled: 11, crafted: 7, built: 6,
      px: 610, py: 505, facing: 1, swing: 0.16,
      fire: true, torchpost: true, shelter: true, crate: true, spikes: true, beacon: true,
      beasts: [
        beast('boar', 735, 528, { hp: 84, hurt: 0.2, phase: 0.8, state: 'telegraph', stateT: 0.4, facing: -1 }),
        beast('wolf', 430, 545, { phase: 2.2 }),
        beast('wolf', 925, 505, { phase: 3.6 }),
        beast('bat', 690, 360, { phase: 1.1, state: 'swoop', stateT: 0.3 }),
        beast('bat', 520, 315, { phase: 4.0 }),
      ],
      floaters: [
        { x: 735, y: 462, text: '-58', color: '#ffffff', life: 1.0, max: 1.25 },
        { x: 600, y: 440, text: '-9', color: '#e5534b', life: 0.9, max: 1.25 },
      ],
      message: 'Night 4: the boar is about to charge — sidestep it!',
      objective: 'Survive night 4. The beacon waits for night 7.',
    });
    return;
  }
  if (name === 'craft') {
    seedCamp(game, {
      time: DAY.dayLength * 0.32, day: 3, weather: 'clear',
      health: 88, hunger: 66, thirst: 71, warmth: 100,
      inv: { wood: 9, stone: 5, berry: 6, fiber: 7, flint: 3, meat: 2, water: 2, bandage: 1, jam: 1 },
      gear: { axe: true, waterskin: true },
      gathered: 48, repelled: 5, crafted: 3, built: 4,
      px: 640, py: 565, facing: 1,
      fire: true, torchpost: true, shelter: true, crate: true, spikes: true,
      rabbits: [{ x: 300, y: 500, dir: 1, phase: 1.0 }],
      craftOpen: true, craftCursor: 5,
      objective: 'Craft a Spear (C) — boars charge tonight.',
    });
    return;
  }
  // Default: cover — dusk, night 3, ash storm rising, everything at once.
  const tree = w.nodes.find((n) => n.kind === 'tree' && n.amount > 0);
  if (tree) {
    tree.x = 520;
    tree.y = 445;
    tree.amount = 1;
  }
  clearNear(595, 505, tree);
  seedCamp(game, {
    time: DAY.dayLength * 0.96, day: 3, weather: 'storm',
    health: 72, hunger: 54, thirst: 61, warmth: 58,
    inv: { wood: 8, stone: 6, berry: 4, fiber: 5, flint: 2, meat: 2, water: 3, rope: 1, bandage: 1, meal: 1 },
    gear: { torch: true, spear: true, waterskin: true, charm: true },
    gathered: 57, repelled: 8, crafted: 6, built: 6,
    px: 595, py: 505, facing: 1, swing: 0.12,
    fire: true, torchpost: true, shelter: true, crate: true, spikes: true, beacon: true,
    beasts: [
      beast('wolf', 750, 545, { hp: 26, hurt: 0.15, phase: 0.9 }),
      beast('boar', 415, 540, { phase: 2.4, state: 'telegraph', stateT: 0.5 }),
      beast('bat', 690, 320, { phase: 1.7 }),
      beast('wolf', 1240, 430, { phase: 3.1 }),
    ],
    rabbits: [{ x: 250, y: 460, dir: -1, phase: 2.6 }],
    floaters: [
      { x: 750, y: 495, text: '-58', color: '#ffffff', life: 1.0, max: 1.25 },
      { x: 560, y: 445, text: '+1 wood', color: '#c98a4b', life: 0.9, max: 1.25 },
    ],
    message: 'Dusk — night 3 falls in an ash storm. The beasts smell the fire.',
    objective: 'Survive night 3. Build the Signal Beacon before night 7 ends.',
  });
}
