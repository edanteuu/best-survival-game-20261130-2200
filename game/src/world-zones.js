// The island of Cinder Isle in four named zones: Emberwood Glade (forest),
// Mirror Pond (water and fish), Ashen Ridge (rocks and crystals) and
// Cinder Shore (clay and shore fish). Terrain, resource nodes, the pond,
// the shore shallows, the day/night clock and the things the player builds
// all live here. Everything is placed from a seeded random, so the same
// seed always grows the same island.
import { DAY, FIELD, WORLD, ZONES } from './config.js';
import { createRandom } from './random.js';
import { weatherForDay, weatherSpec } from './weather.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_TUFT = 'tuft';
export const KIND_CLAY = 'claypit';
export const KIND_HERB = 'herb';
export const KIND_NEST = 'nest';
export const KIND_CRYSTAL = 'crystal';
export const KIND_FIRE = 'campfire';
export const KIND_TORCHPOST = 'torchpost';
export const KIND_SHELTER = 'shelter';
export const KIND_SPIKES = 'spikes';
export const KIND_PALISADE = 'palisade';
export const KIND_CRATE = 'crate';
export const KIND_WORKBENCH = 'workbench';
export const KIND_RACK = 'rack';
export const KIND_KILN = 'kiln';
export const KIND_FARM = 'farm';
export const KIND_WATCHTOWER = 'watchtower';
export const KIND_BEACON = 'beacon';

export function zoneAt(x, y) {
  for (const z of ZONES) {
    if (x >= z.x0 && x < z.x1 && y >= z.y0 && y < z.y1) return z;
  }
  return ZONES[0];
}

export function makeWorld(seed) {
  const rand = createRandom(seed);
  const nodes = [];
  const pond = { ...WORLD.pond };
  const shore = { ...WORLD.shore };
  const pondFactor = (x, y) => Math.hypot((x - pond.x) / pond.rx, (y - pond.y) / pond.ry);
  const shoreFactor = (x, y) => Math.hypot((x - shore.x) / shore.rx, (y - shore.y) / shore.ry);
  const nearPond = (x, y) => pondFactor(x, y) < 1.35;
  const nearShore = (x, y) => shoreFactor(x, y) < 1.35;

  // Scatter a node kind inside one zone rectangle, keeping the camp
  // clearing, the pond shore and other nodes clear.
  const placeIn = (kind, zoneKey, count, amount) => {
    const zone = ZONES.find((z) => z.key === zoneKey);
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 80) {
      guard += 1;
      const x = Math.max(50, zone.x0 + 40) + rand() * (Math.min(FIELD.width - 50, zone.x1 - 40) - Math.max(50, zone.x0 + 40));
      const y = Math.max(190, zone.y0 + 30) + rand() * (Math.min(FIELD.groundY - 24, zone.y1 - 16) - Math.max(190, zone.y0 + 30));
      if (Math.hypot(x - WORLD.campX, y - WORLD.campY) < 130) continue;
      if (nearPond(x, y) || nearShore(x, y)) continue;
      if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 52)) continue;
      const node = { kind, x, y, amount, max: amount, seed: rand(), zone: zoneKey };
      if (kind === KIND_TREE) {
        // Three tree shapes: pines, round trees, and dead ridge trees.
        const r = rand();
        node.variant = zoneKey === 'ridge' && r < 0.6 ? 'dead' : r < 0.55 ? 'pine' : 'round';
      }
      nodes.push(node);
      placed += 1;
    }
  };

  // Rare nodes first so crowding can never starve them out: crystals on
  // the ridge, nests and herbs in the glade, clay on the shore. Then the
  // common nodes fill in around them.
  placeIn(KIND_CRYSTAL, 'ridge', WORLD.crystals, WORLD.crystalPerNode);
  placeIn(KIND_NEST, 'glade', 4, WORLD.eggsPerNest);
  placeIn(KIND_NEST, 'pond', 2, WORLD.eggsPerNest);
  placeIn(KIND_CLAY, 'shore', 5, WORLD.clayPerPit);
  placeIn(KIND_CLAY, 'pond', 2, WORLD.clayPerPit);
  placeIn(KIND_HERB, 'glade', 5, WORLD.herbPerPatch);
  placeIn(KIND_HERB, 'pond', 2, WORLD.herbPerPatch);
  // Forest in the glade, rocks on the ridge.
  placeIn(KIND_TREE, 'glade', 17, WORLD.woodPerTree);
  placeIn(KIND_TREE, 'pond', 6, WORLD.woodPerTree);
  placeIn(KIND_TREE, 'shore', 4, WORLD.woodPerTree);
  placeIn(KIND_TREE, 'ridge', 3, WORLD.woodPerTree);
  placeIn(KIND_ROCK, 'ridge', 11, WORLD.stonePerRock);
  placeIn(KIND_ROCK, 'glade', 4, WORLD.stonePerRock);
  placeIn(KIND_ROCK, 'shore', 3, WORLD.stonePerRock);
  placeIn(KIND_BUSH, 'glade', 7, WORLD.berriesPerBush);
  placeIn(KIND_BUSH, 'pond', 4, WORLD.berriesPerBush);
  placeIn(KIND_BUSH, 'shore', 2, WORLD.berriesPerBush);
  placeIn(KIND_TUFT, 'glade', 6, WORLD.fiberPerTuft);
  placeIn(KIND_TUFT, 'pond', 5, WORLD.fiberPerTuft);
  placeIn(KIND_TUFT, 'shore', 3, WORLD.fiberPerTuft);
  placeIn(KIND_TUFT, 'ridge', 2, WORLD.fiberPerTuft);

  // Decorative pines high on the hill and ridge boulders, out of reach.
  const decor = [];
  for (let i = 0; i < 16; i += 1) {
    decor.push({ x: 40 + rand() * (FIELD.width - 80), y: 92 + rand() * 70, s: 0.5 + rand() * 0.5, seed: rand() });
  }
  // Ground texture seeds: speckles and grass blades the renderer replays
  // every frame, so the ground looks textured instead of flat.
  const speckles = [];
  for (let i = 0; i < 300; i += 1) {
    speckles.push({ x: rand() * FIELD.width, y: 175 + rand() * (FIELD.height - 185), s: rand(), kind: rand() < 0.62 ? 'blade' : 'pebble' });
  }
  // The volcano on the horizon, smoking over Ashen Ridge.
  const volcano = { x: 1080, y: 150, w: 260, h: 120 };

  return {
    seed,
    nodes,
    decor,
    speckles,
    volcano,
    pond,
    shore,
    structures: [], // { kind, x, y, hp, lit?, growth?, ready? }
    traps: [], // { x, y, armed }
    time: 6, // seconds into the current cycle (the day starts at dawn)
    day: 1,
    weatherKey: weatherForDay(1),
    weather() {
      return weatherSpec(this.weatherKey);
    },
    // 0 = dawn, 0.5 = noon, 1 = dusk, then 1..2 across the night.
    phase() {
      const cycle = DAY.dayLength + DAY.nightLength;
      const t = this.time % cycle;
      if (t < DAY.dayLength) return t / DAY.dayLength;
      return 1 + (t - DAY.dayLength) / DAY.nightLength;
    },
    night() {
      return (this.time % (DAY.dayLength + DAY.nightLength)) >= DAY.dayLength;
    },
    /** Advance the clock; returns true when a new day dawns. */
    tick(dt) {
      const cycle = DAY.dayLength + DAY.nightLength;
      const before = Math.floor(this.time / cycle);
      this.time += dt;
      const after = Math.floor(this.time / cycle);
      if (after > before) {
        this.day += 1;
        this.weatherKey = weatherForDay(this.day);
        return true;
      }
      return false;
    },
    /** Seconds left in the current day or night. */
    remaining() {
      const cycle = DAY.dayLength + DAY.nightLength;
      const t = this.time % cycle;
      return t < DAY.dayLength ? DAY.dayLength - t : cycle - t;
    },
    /** Wall-clock text: dawn 06:00, dusk 19:00, then through the night. */
    clockText() {
      const cycle = DAY.dayLength + DAY.nightLength;
      const t = this.time % cycle;
      let minutes;
      if (t < DAY.dayLength) {
        minutes = DAY.dawnHour * 60 + (t / DAY.dayLength) * (DAY.duskHour - DAY.dawnHour) * 60;
      } else {
        minutes = DAY.duskHour * 60 + ((t - DAY.dayLength) / DAY.nightLength) * (24 - (DAY.duskHour - DAY.dawnHour)) * 60;
      }
      minutes = Math.floor(minutes) % (24 * 60);
      const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
      const mm = String(minutes % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    },
    countdownText() {
      const left = Math.max(0, Math.ceil(this.remaining()));
      const mm = Math.floor(left / 60);
      const ss = String(left % 60).padStart(2, '0');
      return this.night() ? `Dawn in ${mm}:${ss}` : `Nightfall in ${mm}:${ss}`;
    },
    zoneAt(x, y) {
      return zoneAt(x, y);
    },
    nodeAt(x, y, range) {
      let best = null;
      let bestD = range;
      for (const n of this.nodes) {
        if (n.amount <= 0) continue;
        const d = Math.hypot(n.x - x, n.y - y);
        if (d < bestD) { bestD = d; best = n; }
      }
      return best;
    },
    nearPond(x, y) {
      return pondFactor(x, y) < 1.8;
    },
    nearShore(x, y) {
      return shoreFactor(x, y) < 1.8;
    },
    nearWater(x, y) {
      return this.nearPond(x, y) || this.nearShore(x, y);
    },
    structure(kind) {
      return this.structures.find((s) => s.kind === kind) ?? null;
    },
    countKind(kind) {
      return this.structures.filter((s) => s.kind === kind).length;
    },
    hasFire() { return this.countKind(KIND_FIRE) > 0; },
    hasWorkbench() { return this.countKind(KIND_WORKBENCH) > 0; },
    hasKiln() { return this.countKind(KIND_KILN) > 0; },
    hasRack() { return this.countKind(KIND_RACK) > 0; },
    hasWatchtower() { return this.countKind(KIND_WATCHTOWER) > 0; },
    beacon() { return this.structure(KIND_BEACON); },
    /** Light radius factor from weather: rain and ash shrink the safe ground. */
    fireScale() {
      return this.weather().fireScale;
    },
    /** The safe radius around a light source right now (boost = dusk choice). */
    safeRadius(base, boost = 1) {
      return base * this.fireScale() * boost;
    },
    /** Distance to the nearest built light (fire, torch post, lit beacon). */
    lightAt(x, y) {
      let best = Infinity;
      for (const s of this.structures) {
        if (s.kind === KIND_FIRE || s.kind === KIND_TORCHPOST || (s.kind === KIND_BEACON && s.lit)) {
          best = Math.min(best, Math.hypot(x - s.x, y - s.y));
        }
      }
      return best;
    },
    /** The nearest built light source itself, for circling behaviour. */
    nearestLight(x, y) {
      let best = null;
      let bestD = Infinity;
      for (const s of this.structures) {
        if (s.kind === KIND_FIRE || s.kind === KIND_TORCHPOST || (s.kind === KIND_BEACON && s.lit)) {
          const d = Math.hypot(x - s.x, y - s.y);
          if (d < bestD) { bestD = d; best = s; }
        }
      }
      return best;
    },
    /** The nearest wall a beast can chew (spikes or palisade). */
    wallNear(x, y, range) {
      let best = null;
      let bestD = range;
      for (const s of this.structures) {
        if (s.kind !== KIND_SPIKES && s.kind !== KIND_PALISADE) continue;
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < bestD) { bestD = d; best = s; }
      }
      return best;
    },
  };
}
