// The screenshot scenes behind ?shot=cover|day|night|build.
// Each one builds a real game from the real rules and freezes a fixed state,
// so the same URL always renders the same frame: a real render of the game's
// own code, never a mock-up.
//
// cover — dusk on night 3: the player by a burning campfire, shelter and spike
//   wall built, wood/stone/berries gathered, two ash-wolves closing in, HUD
//   showing health + hunger + inventory + the night clock. Every required
//   element is visible in this one frame.
// day — bright midday gathering: the player chopping a tree, berries on a
//   bush, campfire unlit in the background.
// night — deep night, wolves attacking at the campfire's edge, shelter behind.
// build — the build menu open over a daytime camp with a campfire and shelter.
import { DAY } from './config.js';
import { KIND_FIRE, KIND_SHELTER, KIND_SPIKES } from './world.js';
import { SCREEN_PLAY } from './game.js';

function seedCamp(game, opts) {
  const g = game;
  const w = g.world;
  // Fixed clock.
  w.time = opts.time;
  w.day = opts.day;
  g.nightsSurvived = opts.day - 1;
  // Fixed needs + inventory.
  g.health = opts.health;
  g.hunger = opts.hunger;
  g.inv = { ...opts.inv };
  g.gathered = opts.gathered;
  g.wolvesRepelled = opts.repelled;
  // Player in the camp clearing.
  g.player.x = opts.px;
  g.player.y = opts.py;
  g.player.facing = opts.facing ?? 1;
  g.player.chopT = opts.chopT ?? 0;
  g.player.chopTarget = opts.chopTarget ?? null;
  g.player.swing = opts.swing ?? 0;
  // Structures.
  w.structures = [];
  if (opts.fire) w.structures.push({ kind: KIND_FIRE, x: 640, y: 500, hp: 999 });
  if (opts.shelter) w.structures.push({ kind: KIND_SHELTER, x: 830, y: 520, hp: 999 });
  if (opts.spikes) {
    w.structures.push({ kind: KIND_SPIKES, x: 480, y: 520, hp: 40 });
    w.structures.push({ kind: KIND_SPIKES, x: 800, y: 470, hp: 26 });
  }
  // Wolves.
  g.wolves = (opts.wolves ?? []).map((pos) => ({
    x: pos.x, y: pos.y, hp: pos.hp ?? 60,
    speed: 140, biteCd: 0, hurtT: pos.hurt ?? 0,
    phase: pos.phase ?? 1.2, state: 'hunt',
  }));
  g.message = opts.message ?? '';
  g.messageT = opts.message ? 10 : 0;
  g.floaters = opts.floaters ?? [];
  g.particles = [];
  g.buildOpen = opts.buildOpen ?? false;
  g.buildCursor = opts.buildCursor ?? 0;
  g.screen = SCREEN_PLAY;
}

export function stageShot(name, game) {
  const w = game.world;
  if (name === 'day') {
    // Midday, player mid-chop on a tree beside a berry bush, centre-frame.
    const tree = w.nodes.find((n) => n.kind === 'tree' && n.amount > 0);
    const bush = w.nodes.find((n) => n.kind === 'bush' && n.amount > 0);
    if (tree) { tree.x = 640; tree.y = 440; tree.amount = 3; }
    if (bush) { bush.x = 780; bush.y = 470; bush.amount = 3; }
    seedCamp(game, {
      time: DAY.dayLength * 0.45, day: 1,
      health: 100, hunger: 82,
      inv: { wood: 4, stone: 1, berry: 2 }, gathered: 7, repelled: 0,
      px: 588, py: 446,
      chopT: 0.32, chopTarget: tree ?? null,
      fire: false, shelter: false, spikes: false,
      message: 'Day 1 — gather wood, stone and berries before dark.',
    });
    return;
  }
  if (name === 'night') {
    seedCamp(game, {
      time: DAY.dayLength + DAY.nightLength * 0.45, day: 2,
      health: 64, hunger: 47,
      inv: { wood: 6, stone: 3, berry: 4 }, gathered: 18, repelled: 2,
      px: 600, py: 500, facing: 1, swing: 0.18,
      fire: true, shelter: true, spikes: true,
      wolves: [
        { x: 700, y: 470, hp: 26, hurt: 0.2, phase: 0.6 },
        { x: 420, y: 540, hp: 60, phase: 2.1 },
        { x: 900, y: 430, hp: 60, phase: 3.4 },
      ],
      floaters: [{ x: 700, y: 420, text: '-34', color: '#ffffff', life: 1.0, max: 1.2 }],
      message: 'Night 2: the ash-wolves are at the fire’s edge!',
    });
    return;
  }
  if (name === 'build') {
    seedCamp(game, {
      time: DAY.dayLength * 0.3, day: 2,
      health: 92, hunger: 71,
      inv: { wood: 9, stone: 4, berry: 5 }, gathered: 22, repelled: 2,
      px: 640, py: 560, facing: 1,
      fire: true, shelter: true, spikes: false,
      buildOpen: true, buildCursor: 1,
      message: '',
    });
    return;
  }
  // Default: cover — dusk, night 3, everything at once.
  seedCamp(game, {
    time: DAY.dayLength * 0.97, day: 3,
    health: 78, hunger: 58,
    inv: { wood: 7, stone: 5, berry: 3 }, gathered: 31, repelled: 4,
    px: 590, py: 500, facing: 1, swing: 0.12,
    fire: true, shelter: true, spikes: true,
    wolves: [
      { x: 730, y: 480, hp: 34, hurt: 0.15, phase: 0.9 },
      { x: 430, y: 545, hp: 60, phase: 2.4 },
    ],
    floaters: [
      { x: 730, y: 430, text: '-34', color: '#ffffff', life: 1.0, max: 1.2 },
      { x: 560, y: 430, text: '+1 wood', color: '#c98a4b', life: 0.9, max: 1.2 },
    ],
    message: 'Dusk — night 3 falls. The wolves smell the fire.',
  });
  // A freshly chopped log pile beside the player, as the gathered resource.
  const tree = w.nodes.find((n) => n.kind === 'tree' && n.amount > 0);
  if (tree) {
    tree.x = 520;
    tree.y = 440;
    tree.amount = 1;
  }
}
