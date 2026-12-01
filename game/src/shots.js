// The screenshot scenes behind ?shot=cover|dusk|night|craft.
// Each one builds a real game from the real rules and freezes a fixed state,
// so the same URL always renders the same frame: a real render of the game's
// own code, never a mock-up. The camp fills the frame in every shot — no
// empty grass band — and every HUD system (five bars, clock, temperature,
// quest card, minimap, boss panel, fourteen-resource pack) is on screen.
//
// cover — dusk on day 5 in ember rain: the full camp (fire, shelter,
//   palisade, workbench, kiln, drying rack, farm plots, watchtower, beacon
//   frame), the Cinder Stalker telegraphing its lunge mid-frame, wolves,
//   hounds, a wisp and a bat closing in, the Day 5 quest at 2/3.
// dusk — the dusk choice cards over the camp while the player fishes
//   Mirror Pond; farm plot ripe, quest progress visible.
// night — deep night 6 in mist: the counter crit lands on the Stalker
//   (COUNTER! -174), wisps flee the lantern light, hounds wait at the
//   fire's edge, a wolf held in a snare, the palisade chewed.
// craft — the twenty-recipe craft menu over a built camp: workbench tier
//   unlocked, the clay pot still locked behind the kiln.
import { DAY, SCREEN_PLAY } from './config.js';
import {
  KIND_BEACON, KIND_CRATE, KIND_FARM, KIND_FIRE, KIND_KILN, KIND_PALISADE,
  KIND_RACK, KIND_SHELTER, KIND_SPIKES, KIND_TORCHPOST, KIND_WATCHTOWER, KIND_WORKBENCH,
} from './world-zones.js';
import { makeBeast } from './beasts-ai.js';
import { makeBoss } from './boss-stalker.js';
import { startQuestForDay } from './quests.js';

function emberParticles(n) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    out.push({
      x: (i * 173.3) % 1280, y: (i * 97.7) % 520,
      vx: -14, vy: 70, life: 1.4, max: 1.6,
      color: i % 2 ? '#ff9a2e' : '#ffd23e', size: 2.5,
    });
  }
  return out;
}

function mistParticles(n) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    out.push({
      x: (i * 211.7) % 1280, y: 260 + (i * 53.3) % 280,
      vx: 10, vy: 2, life: 2, max: 2.4,
      color: 'rgba(220, 230, 224, 0.4)', size: 7,
    });
  }
  return out;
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
  g.stamina = opts.stamina ?? 80;
  g.inv = {
    wood: 0, stone: 0, berry: 0, fiber: 0, flint: 0, meat: 0, water: 0,
    clay: 0, charcoal: 0, hide: 0, egg: 0, herb: 0, crystal: 0, fish: 0,
    rope: 0, bandage: 0, meal: 0, jam: 0, poultice: 0, stew: 0, tea: 0,
    jerky: 0, arrows: 0, snare: 0, ...opts.inv,
  };
  g.gear = {
    torch: false, axe: false, spear: false, waterskin: false, charm: false,
    rod: false, bow: false, armor: false, pot: false, lantern: false, ...opts.gear,
  };
  g.gathered = opts.gathered ?? 0;
  g.beastsRepelled = opts.repelled ?? 0;
  g.crafted = opts.crafted ?? 0;
  g.built = opts.built ?? 0;
  g.bonusScore = opts.bonusScore ?? 0;
  g.objective = opts.objective ?? g.objective;
  g.player.x = opts.px;
  g.player.y = opts.py;
  g.player.facing = opts.facing ?? 1;
  g.player.gatherT = opts.gatherT ?? 0;
  g.player.gatherTarget = opts.gatherTarget ?? null;
  g.player.swing = opts.swing ?? 0;
  g.player.walkPhase = opts.walkPhase ?? 1.1;
  g.player.hurtT = opts.hurtT ?? 0;
  w.structures = opts.structures ?? [];
  w.traps = opts.traps ?? [];
  g.beasts = opts.beasts ?? [];
  g.boss = opts.boss ?? null;
  g.rabbits = (opts.rabbits ?? []).map((r) => ({ hopT: 0.3, phase: r.phase ?? 1.4, ...r }));
  g.projectiles = opts.projectiles ?? [];
  g.message = opts.message ?? '';
  g.messageT = opts.message ? 10 : 0;
  g.floaters = opts.floaters ?? [];
  g.particles = opts.particles ?? [];
  g.buildOpen = opts.buildOpen ?? false;
  g.buildCursor = opts.buildCursor ?? 0;
  g.craftOpen = opts.craftOpen ?? false;
  g.craftCursor = opts.craftCursor ?? 0;
  g.duskChoiceOpen = opts.duskChoiceOpen ?? false;
  g.duskChosen = opts.duskChosen ?? false;
  g.tonightFireBoost = opts.fireBoost ?? 1;
  g.zoneBanner = opts.zoneBanner ?? '';
  g.zoneBannerT = opts.zoneBanner ? 10 : 0;
  g.currentZoneKey = w.zoneAt(opts.px, opts.py).key;
  // Quest progress: snapshot a clean baseline, then apply the staged counts.
  g.counters = { gather: {}, craft: {}, build: {}, kills: 0, fish: 0, traps: 0, counter: 0, drinks: 0, beaconLit: 0 };
  startQuestForDay(g, opts.day);
  if (opts.counters) {
    g.counters.gather = { ...opts.counters.gather };
    g.counters.craft = { ...opts.counters.craft };
    g.counters.build = { ...opts.counters.build };
    g.counters.kills = opts.counters.kills ?? 0;
    g.counters.fish = opts.counters.fish ?? 0;
    g.counters.traps = opts.counters.traps ?? 0;
    g.counters.counter = opts.counters.counter ?? 0;
  }
  if (opts.questComplete) {
    g.quests.complete = true;
    g.quests.rewarded = true;
    g.quests.doneCount = opts.day - 1;
  } else {
    g.quests.doneCount = Math.max(0, opts.day - 2);
  }
  g.screen = SCREEN_PLAY;
}

function fullCamp() {
  return [
    { kind: KIND_FIRE, x: 640, y: 508, hp: 999, lit: false },
    { kind: KIND_TORCHPOST, x: 465, y: 500, hp: 60, lit: false },
    { kind: KIND_TORCHPOST, x: 862, y: 468, hp: 60, lit: false },
    { kind: KIND_SHELTER, x: 838, y: 530, hp: 999, lit: false },
    { kind: KIND_CRATE, x: 752, y: 536, hp: 80, lit: false },
    { kind: KIND_WORKBENCH, x: 522, y: 540, hp: 999, lit: false },
    { kind: KIND_RACK, x: 582, y: 550, hp: 70, lit: false },
    { kind: KIND_KILN, x: 712, y: 550, hp: 999, lit: false },
    { kind: KIND_FARM, x: 455, y: 544, hp: 60, lit: false, growth: 1, ready: true },
    { kind: KIND_FARM, x: 908, y: 552, hp: 60, lit: false, growth: 0.6, ready: false },
    { kind: KIND_WATCHTOWER, x: 948, y: 498, hp: 999, lit: false },
    { kind: KIND_BEACON, x: 1052, y: 502, hp: 999, lit: false },
    { kind: KIND_PALISADE, x: 868, y: 548, hp: 115, lit: false },
    { kind: KIND_SPIKES, x: 360, y: 548, hp: 30, lit: false },
  ];
}

export function stageShot(name, game) {
  const w = game.world;
  // Keep the camp ground clear of stray nodes so the staged camp reads clean.
  const clearCamp = () => {
    for (const n of w.nodes) {
      if (Math.hypot(n.x - 640, n.y - 505) < 240) { n.x += n.x < 640 ? -300 : 300; n.y -= 90; }
    }
  };
  const placeNode = (kind, x, y, amount) => {
    const node = w.nodes.find((n) => n.kind === kind && n.amount > 0);
    if (node) { node.x = x; node.y = y; node.amount = amount ?? node.amount; }
    return node;
  };

  if (name === 'dusk') {
    clearCamp();
    placeNode('tree', 170, 420, 3);
    placeNode('bush', 520, 440, 3);
    placeNode('claypit', 980, 470, 3);
    seedCamp(game, {
      time: DAY.dayLength * 0.93, day: 4, weather: 'rain',
      health: 86, hunger: 62, thirst: 58, warmth: 66, stamina: 78,
      inv: {
        wood: 7, stone: 5, berry: 5, fiber: 6, flint: 2, meat: 2, water: 3,
        clay: 3, charcoal: 1, hide: 2, egg: 2, herb: 3, crystal: 0, fish: 1,
        bandage: 1, meal: 1, jam: 1, arrows: 0, snare: 1,
      },
      gear: { torch: true, spear: true, rod: true, waterskin: true, axe: true },
      gathered: 88, repelled: 9, crafted: 8, built: 7,
      px: 300, py: 515, facing: 1,
      gatherT: 0.7, gatherTarget: 'fish',
      structures: [
        { kind: KIND_FIRE, x: 640, y: 508, hp: 999, lit: false },
        { kind: KIND_SHELTER, x: 802, y: 522, hp: 999, lit: false },
        { kind: KIND_WORKBENCH, x: 522, y: 540, hp: 999, lit: false },
        { kind: KIND_KILN, x: 712, y: 550, hp: 999, lit: false },
        { kind: KIND_FARM, x: 762, y: 544, hp: 60, lit: false, growth: 1, ready: true },
        { kind: KIND_SPIKES, x: 470, y: 548, hp: 46, lit: false },
        { kind: KIND_CRATE, x: 920, y: 536, hp: 80, lit: false },
      ],
      rabbits: [{ x: 430, y: 468, dir: 1, phase: 2.2 }],
      counters: { build: { kiln: 1 }, fish: 0, craft: {} },
      duskChoiceOpen: true,
      objective: 'Day 4 quest: Kiln and Catch — fish, then fire a clay pot.',
      message: '',
    });
    return;
  }

  if (name === 'night') {
    clearCamp();
    placeNode('tree', 150, 430, 3);
    placeNode('crystal', 1020, 300, 1);
    const boss = makeBoss(745, 462, { hp: 238, hurt: 0.2, state: 'stagger', stateT: 1.4, facing: -1, phase: 0.7 });
    seedCamp(game, {
      time: DAY.dayLength + DAY.nightLength * 0.55, day: 6, weather: 'mist',
      health: 52, hunger: 41, thirst: 47, warmth: 55, stamina: 38,
      inv: {
        wood: 4, stone: 3, berry: 3, fiber: 3, flint: 2, meat: 2, water: 2,
        clay: 1, charcoal: 2, hide: 4, egg: 1, herb: 2, crystal: 1, fish: 2,
        rope: 1, bandage: 1, meal: 1, stew: 1, jerky: 1, arrows: 7, snare: 1,
      },
      gear: { spear: true, bow: true, lantern: true, armor: true, rod: true, waterskin: true, pot: true, charm: true, axe: true },
      gathered: 142, repelled: 23, crafted: 15, built: 13, bonusScore: 50,
      px: 622, py: 508, facing: 1, swing: 0.16, hurtT: 0.2,
      structures: [
        { kind: KIND_FIRE, x: 640, y: 508, hp: 999, lit: false },
        { kind: KIND_TORCHPOST, x: 465, y: 500, hp: 60, lit: false },
        { kind: KIND_SHELTER, x: 838, y: 530, hp: 999, lit: false },
        { kind: KIND_WORKBENCH, x: 522, y: 540, hp: 999, lit: false },
        { kind: KIND_KILN, x: 712, y: 550, hp: 999, lit: false },
        { kind: KIND_WATCHTOWER, x: 948, y: 498, hp: 999, lit: false },
        { kind: KIND_BEACON, x: 1052, y: 502, hp: 999, lit: false },
        { kind: KIND_PALISADE, x: 868, y: 548, hp: 38, lit: false },
        { kind: KIND_SPIKES, x: 360, y: 548, hp: 46, lit: false },
      ],
      traps: [{ x: 905, y: 565, armed: false }],
      boss,
      beasts: [
        makeBeast('wisp', 830, 382, { state: 'flee', phase: 1.1, facing: 1 }),
        makeBeast('wisp', 468, 348, { state: 'flee', phase: 2.6, facing: -1 }),
        makeBeast('hound', 428, 544, { phase: 0.9 }),
        makeBeast('hound', 1010, 548, { phase: 2.2 }),
        makeBeast('wolf', 905, 565, { hp: 34, state: 'trapped', stateT: 2.4, phase: 1.8 }),
        makeBeast('bat', 690, 300, { state: 'swoop', stateT: 0.3, phase: 3.1 }),
        makeBeast('lynx', 1120, 470, { phase: 0.5 }),
      ],
      counters: { counter: 1, build: { watchtower: 1 }, craft: { lantern: 1 } },
      questComplete: true,
      floaters: [
        { x: 745, y: 332, text: 'COUNTER! -174', color: '#ffd23e', life: 1.1, max: 1.25 },
        { x: 600, y: 438, text: '-20', color: '#e5534b', life: 0.9, max: 1.25 },
        { x: 905, y: 505, text: 'TRAPPED!', color: '#7ac74f', life: 1.0, max: 1.25 },
      ],
      particles: mistParticles(16),
      message: 'Night 6: counter landed! The Stalker staggers — wisps flee the lantern.',
      objective: 'Survive night 6. The beacon waits for night 7.',
    });
    return;
  }

  if (name === 'craft') {
    clearCamp();
    placeNode('tree', 180, 430, 3);
    placeNode('herb', 420, 452, 2);
    placeNode('nest', 1080, 440, 2);
    seedCamp(game, {
      time: DAY.dayLength * 0.35, day: 3, weather: 'clear',
      health: 88, hunger: 66, thirst: 71, warmth: 100, stamina: 84,
      inv: {
        wood: 9, stone: 6, berry: 6, fiber: 8, flint: 4, meat: 3, water: 3,
        clay: 4, charcoal: 1, hide: 3, egg: 2, herb: 3, crystal: 1, fish: 2,
        bandage: 1, jam: 1, arrows: 5, snare: 1,
      },
      gear: { axe: true, spear: true, waterskin: true, rod: true },
      gathered: 74, repelled: 5, crafted: 6, built: 6,
      px: 640, py: 578, facing: 1,
      structures: [
        { kind: KIND_FIRE, x: 640, y: 508, hp: 999, lit: false },
        { kind: KIND_WORKBENCH, x: 522, y: 540, hp: 999, lit: false },
        { kind: KIND_RACK, x: 582, y: 550, hp: 70, lit: false },
        { kind: KIND_SHELTER, x: 802, y: 522, hp: 999, lit: false },
        { kind: KIND_CRATE, x: 752, y: 536, hp: 80, lit: false },
        { kind: KIND_FARM, x: 442, y: 544, hp: 60, lit: false, growth: 0.7, ready: false },
        { kind: KIND_SPIKES, x: 398, y: 548, hp: 46, lit: false },
      ],
      rabbits: [{ x: 300, y: 500, dir: 1, phase: 1.0 }],
      counters: { gather: { stone: 5 }, build: { workbench: 1 }, craft: { bandage: 1 } },
      craftOpen: true, craftCursor: 12,
      objective: 'Day 3 quest done — craft a Bow before the Stalker nights.',
    });
    return;
  }

  // Default: cover — dusk day 5, ember rain, the Stalker telegraphing.
  clearCamp();
  placeNode('tree', 168, 424, 2);
  placeNode('tree', 1140, 414, 3);
  placeNode('crystal', 1020, 300, 1);
  placeNode('claypit', 975, 468, 3);
  placeNode('herb', 330, 350, 2);
  const boss = makeBoss(760, 458, { state: 'telegraph', stateT: 0.6, facing: -1, phase: 1.2 });
  boss.tx = 655;
  boss.ty = 512;
  seedCamp(game, {
    time: DAY.dayLength * 0.96, day: 5, weather: 'ember',
    health: 74, hunger: 56, thirst: 62, warmth: 64, stamina: 71,
    inv: {
      wood: 8, stone: 6, berry: 5, fiber: 6, flint: 3, meat: 3, water: 4,
      clay: 3, charcoal: 2, hide: 4, egg: 2, herb: 3, crystal: 1, fish: 2,
      rope: 1, bandage: 1, meal: 1, stew: 1, tea: 1, arrows: 9, snare: 2,
    },
    gear: { spear: true, bow: true, lantern: true, armor: true, rod: true, waterskin: true, pot: true, charm: true, axe: true },
    gathered: 118, repelled: 14, crafted: 11, built: 12, bonusScore: 50,
    px: 655, py: 512, facing: 1, swing: 0.12,
    structures: fullCamp(),
    traps: [{ x: 520, y: 566, armed: true }, { x: 760, y: 566, armed: true }],
    boss,
    beasts: [
      makeBeast('wolf', 362, 522, { hp: 38, hurt: 0.15, phase: 0.9 }),
      makeBeast('wolf', 988, 556, { phase: 2.4 }),
      makeBeast('hound', 296, 548, { phase: 1.6 }),
      makeBeast('hound', 1105, 528, { phase: 3.3 }),
      makeBeast('wisp', 702, 392, { phase: 1.9 }),
      makeBeast('bat', 545, 312, { phase: 1.1 }),
      makeBeast('boar', 1240, 430, { phase: 2.8 }),
      makeBeast('lynx', 180, 480, { phase: 0.4 }),
    ],
    rabbits: [{ x: 250, y: 462, dir: -1, phase: 2.6 }],
    counters: { craft: { bow: 1 }, build: { palisade: 1 }, kills: 1 },
    floaters: [
      { x: 362, y: 462, text: '-58', color: '#ffffff', life: 1.0, max: 1.25 },
      { x: 1020, y: 240, text: '+1 crystal', color: '#7ad0e8', life: 0.9, max: 1.25 },
    ],
    particles: emberParticles(36),
    zoneBanner: 'CINDER SHORE — clay pits and shore fish',
    message: 'Dusk — ember rain. The Stalker telegraphs its lunge!',
    objective: 'Counter the Stalker — hit it mid-telegraph!',
  });
}
