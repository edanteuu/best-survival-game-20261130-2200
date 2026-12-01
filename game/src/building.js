// Building for ASHFALL v3: twelve structures from campfire to Signal
// Beacon. The workbench, kiln and drying rack unlock tier-2 crafts; the
// farm plot ripens berries over a day; the watchtower feeds the minimap
// and the threat arrows; spike walls and palisades block beasts until they
// are chewed through. Structures appear in front of the player.
import { BUILDS, FIELD, WORLD } from './config.js';
import { KIND_BEACON, KIND_FARM } from './world-zones.js';
import { canAfford, costText, payCost } from './crafting-recipes.js';

export function buildByKind(kind) {
  return BUILDS.find((b) => b.kind === kind) ?? null;
}

export function buildStructure(game, kind) {
  const opt = buildByKind(kind);
  if (!opt) return false;
  const world = game.world;
  if (world.countKind(kind) >= opt.max) {
    game.say(opt.max === 1 ? `You already have a ${opt.name}.` : `No room for another ${opt.name}.`);
    return false;
  }
  if (!canAfford(game, opt.cost)) {
    game.say(`Not enough — ${opt.name} needs ${costText(opt.cost)}.`);
    return false;
  }
  payCost(game, opt.cost);
  const px = game.player.x + game.player.facing * 76;
  const py = Math.min(FIELD.groundY - 10, Math.max(210, game.player.y + 34));
  const structure = { kind, x: px, y: py, hp: opt.hp, lit: false };
  if (kind === KIND_FARM) {
    structure.growth = 0;
    structure.ready = false;
  }
  world.structures.push(structure);
  game.built += 1;
  game.counters.build[kind] = (game.counters.build[kind] ?? 0) + 1;
  game.burst(px, py - 12, '#ffd23e', 16, 95);
  game.floater(px, py - 48, `${opt.name} built!`, '#ffd23e');
  game.audio.build();
  game.say(kind === KIND_BEACON
    ? 'Signal Beacon built! Light it with E before night 7 ends.'
    : `${opt.name} built. ${opt.desc}`);
  if (kind === KIND_BEACON) game.objective = 'Light the Signal Beacon (E) — survive night 7.';
  return true;
}

export function lightBeacon(game) {
  const beacon = game.world.beacon();
  if (!beacon || beacon.lit) return false;
  beacon.lit = true;
  game.counters.beaconLit = 1;
  game.burst(beacon.x, beacon.y - 90, '#ffd23e', 30, 130);
  game.floater(beacon.x, beacon.y - 120, 'BEACON LIT!', '#ffd23e');
  game.audio.beacon();
  game.say('The Signal Beacon blazes! Survive the night — rescue comes at dawn.');
  game.objective = 'Survive the night. Rescue comes at dawn.';
  return true;
}

/** Per-frame structure life: farm plots ripen in daylight. */
export function stepStructures(game, dt) {
  const dayRate = game.world.night() ? 0.35 : 1;
  for (const s of game.world.structures) {
    if (s.kind !== KIND_FARM || s.ready) continue;
    s.growth = Math.min(1, (s.growth ?? 0) + (dt * dayRate) / WORLD.farmGrowTime);
    if (s.growth >= 1) {
      s.ready = true;
      game.floater(s.x, s.y - 44, 'Berries ripe! (E)', '#e5534b');
    }
  }
}

/** Damage a wall; returns true when it falls. */
export function damageWall(game, wall, dmg) {
  wall.hp -= dmg;
  game.burst(wall.x, wall.y - 12, '#c98a4b', 6, 65);
  if (wall.hp <= 0) {
    game.world.structures = game.world.structures.filter((s) => s !== wall);
    game.say(wall.kind === 'palisade' ? 'A palisade was torn down!' : 'A spike wall was torn down!');
    return true;
  }
  return false;
}
