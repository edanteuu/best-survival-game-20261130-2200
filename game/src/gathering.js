// Gathering for ASHFALL v3: hold E beside a tree, rock, bush, tuft, clay
// pit, herb patch, nest or crystal node to take its resource; hold E at
// Mirror Pond to drink and fill your water; hold E at the water with a
// fishing rod to fish; hold E at a ripe farm plot to harvest and at a kiln
// to burn wood into charcoal. Every zone feeds a different craft chain.
import { NEEDS, WORLD } from './config.js';
import {
  KIND_BUSH, KIND_CLAY, KIND_CRYSTAL, KIND_FARM, KIND_HERB, KIND_KILN,
  KIND_NEST, KIND_ROCK, KIND_TREE, KIND_TUFT,
} from './world-zones.js';

export function gatherNode(game, node) {
  if (!node || node.amount <= 0) return false;
  node.amount -= 1;
  game.counters.gather[node.kind] = (game.counters.gather[node.kind] ?? 0) + 1;
  const take = (key, n, dx, dy, label) => {
    if (game.addResource(key, n, node.x + dx, node.y + dy, label)) {
      game.counters.gather[key] = (game.counters.gather[key] ?? 0) + n;
    }
  };
  if (node.kind === KIND_TREE) {
    take('wood', 1, 0, -30, '+1 wood');
    game.burst(node.x, node.y - 40, '#8a5a2b', 9, 75);
    game.audio.chop();
  } else if (node.kind === KIND_ROCK) {
    take('stone', 1, 0, -10, '+1 stone');
    if (Math.random() < WORLD.flintChance) take('flint', 1, 16, -26, '+1 flint');
    game.burst(node.x, node.y - 24, '#9a9aa2', 9, 75);
    game.audio.chop();
  } else if (node.kind === KIND_BUSH) {
    take('berry', 1, 0, -12, '+1 berry');
    game.burst(node.x, node.y - 24, '#e5534b', 9, 65);
    game.audio.gather();
  } else if (node.kind === KIND_TUFT) {
    take('fiber', 1, 0, -8, '+1 fiber');
    game.burst(node.x, node.y - 16, '#7ac74f', 8, 60);
    game.audio.gather();
  } else if (node.kind === KIND_CLAY) {
    take('clay', 1, 0, -10, '+1 clay');
    game.burst(node.x, node.y - 18, '#c47a4a', 9, 65);
    game.audio.gather();
  } else if (node.kind === KIND_HERB) {
    take('herb', 1, 0, -10, '+1 herb');
    game.burst(node.x, node.y - 18, '#5ec46a', 9, 60);
    game.audio.gather();
  } else if (node.kind === KIND_NEST) {
    take('egg', 1, 0, -12, '+1 egg');
    game.burst(node.x, node.y - 20, '#f4ecd8', 8, 55);
    game.audio.gather();
  } else if (node.kind === KIND_CRYSTAL) {
    take('crystal', 1, 0, -16, '+1 crystal');
    game.burst(node.x, node.y - 26, '#7ad0e8', 12, 80);
    game.audio.crystal();
  }
  if (node.amount === 0) {
    const spent = {
      [KIND_TREE]: 'Tree felled — it will not regrow.',
      [KIND_ROCK]: 'Rock mined out.',
      [KIND_BUSH]: 'Bush picked clean.',
      [KIND_TUFT]: 'Tuft pulled bare.',
      [KIND_CLAY]: 'Clay pit dug out.',
      [KIND_HERB]: 'Herb patch picked clean.',
      [KIND_NEST]: 'Nest emptied.',
      [KIND_CRYSTAL]: 'Crystal taken. The ridge keeps few.',
    };
    game.say(spent[node.kind] ?? 'Gathered.');
  }
  return true;
}

export function drinkAtPond(game) {
  const p = game.player;
  game.thirst = NEEDS.thirstMax;
  const before = game.inv.water;
  game.inv.water = game.waterCap();
  game.counters.drinks += 1;
  game.floater(p.x, p.y - 56, game.inv.water > before ? `Water filled (${game.inv.water})` : 'You drink deep', '#4aa8e0');
  game.burst(p.x, p.y - 16, '#4aa8e0', 10, 60);
  game.audio.drink();
  game.say('Cold, clean water. Thirst quenched.');
  return true;
}

/** One cast of the fishing rod: a bite most casts, a slip sometimes. */
export function fishAtWater(game) {
  const p = game.player;
  game.burst(p.x + p.facing * 30, p.y - 8, '#4aa8e0', 10, 55);
  if (Math.random() < WORLD.fishChance) {
    game.addResource('fish', 1, p.x, p.y - 24, '+1 fish');
    game.counters.fish += 1;
    game.counters.gather.fish = (game.counters.gather.fish ?? 0) + 1;
    game.audio.fish();
    game.say('A fish! Stew it with herbs at the fire (C).');
    return true;
  }
  game.floater(p.x, p.y - 56, 'It slipped away…', '#b9c2b2');
  game.audio.splash();
  return false;
}

/** Burn one wood into one charcoal at the kiln. */
export function burnAtKiln(game) {
  const kiln = game.world.structure(KIND_KILN);
  if (!kiln) return false;
  if (game.inv.wood <= 0) {
    game.say('The kiln needs wood to burn into charcoal.');
    return false;
  }
  game.inv.wood -= 1;
  game.addResource('charcoal', 1, kiln.x, kiln.y - 30, '+1 charcoal');
  game.burst(kiln.x, kiln.y - 34, '#ff7a3c', 12, 70);
  game.audio.kiln();
  game.say('Wood smoulders down to charcoal. Lanterns burn it clean.');
  return true;
}

/** Harvest a ripe farm plot; it replants itself for the next cycle. */
export function harvestFarm(game, farm) {
  if (!farm || farm.kind !== KIND_FARM || !farm.ready) return false;
  farm.ready = false;
  farm.growth = 0;
  game.addResource('berry', WORLD.farmYield, farm.x, farm.y - 24, `+${WORLD.farmYield} berry`);
  game.counters.gather.berry = (game.counters.gather.berry ?? 0) + WORLD.farmYield;
  game.burst(farm.x, farm.y - 18, '#e5534b', 12, 65);
  game.audio.gather();
  game.say('A ripe harvest! The plot replants itself.');
  return true;
}

/** Hint text for whatever the player is standing next to. */
export function interactHint(game) {
  const p = game.player;
  const world = game.world;
  const beacon = world.beacon();
  if (beacon && !beacon.lit && Math.hypot(p.x - beacon.x, p.y - beacon.y) < 95) {
    return 'Hold E — light the Signal Beacon';
  }
  const farm = world.structures.find((s) => s.kind === KIND_FARM && s.ready && Math.hypot(p.x - s.x, p.y - s.y) < 80);
  if (farm) return 'Hold E — harvest berries';
  const kiln = world.structure(KIND_KILN);
  if (kiln && Math.hypot(p.x - kiln.x, p.y - kiln.y) < 80) return 'Hold E — burn wood to charcoal';
  const node = world.nodeAt(p.x, p.y, 84);
  if (node && node.amount > 0) {
    const hints = {
      [KIND_TREE]: 'Hold E — chop wood',
      [KIND_ROCK]: 'Hold E — mine stone (+flint)',
      [KIND_BUSH]: 'Hold E — pick berries',
      [KIND_TUFT]: 'Hold E — pull fiber',
      [KIND_CLAY]: 'Hold E — dig clay',
      [KIND_HERB]: 'Hold E — pick herbs',
      [KIND_NEST]: 'Hold E — take an egg',
      [KIND_CRYSTAL]: 'Hold E — pry the crystal',
    };
    return hints[node.kind] ?? 'Hold E — gather';
  }
  if (world.nearPond(p.x, p.y)) {
    if (game.gear.rod && game.inv.water >= game.waterCap() && game.thirst > 90) return 'Hold E — fish Mirror Pond';
    return game.gear.rod ? 'Hold E — drink & fill water' : 'Hold E — drink & fill water';
  }
  if (world.nearShore(p.x, p.y)) {
    return game.gear.rod ? 'Hold E — fish the shore shallows' : 'Shore shallows — a fishing rod would help (C)';
  }
  return null;
}
