// The island of Cinder Isle: terrain, resource nodes, the pond, weather,
// the day/night cycle and the things the player builds. Everything is
// placed from a seeded random, so the same seed always grows the same island.
import { DAY, FIELD, WEATHER, WORLD } from './config.js';
import { createRandom } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_TUFT = 'tuft';
export const KIND_FIRE = 'campfire';
export const KIND_TORCHPOST = 'torchpost';
export const KIND_SHELTER = 'shelter';
export const KIND_SPIKES = 'spikes';
export const KIND_CRATE = 'crate';
export const KIND_BEACON = 'beacon';

export function makeWorld(seed) {
  const rand = createRandom(seed);
  const nodes = [];
  const pond = { ...WORLD.pond };
  const nearPond = (x, y) => Math.hypot((x - pond.x) / pond.rx, (y - pond.y) / pond.ry) < 1.35;
  // Scatter resource nodes over the walkable ground, keeping the middle
  // clear for the starting camp and the pond shore clear for drinking.
  const place = (kind, count, amount, minY, maxY) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 60) {
      guard += 1;
      const x = 60 + rand() * (FIELD.width - 120);
      const y = minY + rand() * (maxY - minY);
      if (Math.hypot(x - FIELD.width / 2, y - 470) < 125) continue;
      if (nearPond(x, y)) continue;
      if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 58)) continue;
      nodes.push({ kind, x, y, amount, max: amount, seed: rand() });
      placed += 1;
    }
  };
  place(KIND_TREE, WORLD.trees, WORLD.woodPerTree, 180, FIELD.groundY - 30);
  place(KIND_ROCK, WORLD.rocks, WORLD.stonePerRock, 200, FIELD.groundY - 30);
  place(KIND_BUSH, WORLD.bushes, WORLD.berriesPerBush, 200, FIELD.groundY - 30);
  place(KIND_TUFT, WORLD.tufts, WORLD.fiberPerTuft, 210, FIELD.groundY - 20);
  // Decorative pines high on the hill, out of reach, for depth.
  const decor = [];
  for (let i = 0; i < 14; i += 1) {
    decor.push({ x: 40 + rand() * (FIELD.width - 80), y: 96 + rand() * 70, s: 0.5 + rand() * 0.5, seed: rand() });
  }
  // The volcano on the horizon, smoking. Ember rocks near it yield flint.
  const volcano = { x: 1080, y: 150, w: 260, h: 120 };
  return {
    seed,
    nodes,
    decor,
    volcano,
    pond,
    structures: [], // { kind, x, y, hp, lit? }
    time: 6, // seconds into the current day (day starts at dawn)
    day: 1,
    isNight: false,
    weatherKey: WEATHER.byDay[0],
    weather() {
      return WEATHER[this.weatherKey];
    },
    // 0 = dawn, 0.5 = noon, 1 = dusk, then night. Derived from time.
    phase() {
      const cycle = DAY.dayLength + DAY.nightLength;
      const t = this.time % cycle;
      if (t < DAY.dayLength) return t / DAY.dayLength; // 0..1 across the day
      return 1 + (t - DAY.dayLength) / DAY.nightLength; // 1..2 across the night
    },
    night() {
      return this.time >= DAY.dayLength;
    },
    /** Advance the clock; returns true when a new day dawns. */
    tick(dt) {
      const cycle = DAY.dayLength + DAY.nightLength;
      const before = Math.floor(this.time / cycle);
      this.time += dt;
      const after = Math.floor(this.time / cycle);
      if (after > before) {
        this.day += 1;
        this.weatherKey = WEATHER.byDay[Math.min(this.day, DAY.nightsToWin) - 1];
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
      return Math.hypot((x - pond.x) / pond.rx, (y - pond.y) / pond.ry) < 1.8;
    },
    nearestStructure(x, y, range) {
      let best = null;
      let bestD = range;
      for (const s of this.structures) {
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < bestD) { bestD = d; best = s; }
      }
      return best;
    },
    structure(kind) {
      return this.structures.find((s) => s.kind === kind) ?? null;
    },
    countKind(kind) {
      return this.structures.filter((s) => s.kind === kind).length;
    },
    hasFire() {
      return this.countKind(KIND_FIRE) > 0;
    },
    hasShelter() {
      return this.countKind(KIND_SHELTER) > 0;
    },
    beacon() {
      return this.structure(KIND_BEACON);
    },
    /** Light radius factor from weather: rain and ash shrink the safe ground. */
    fireScale() {
      return this.weather().fireScale;
    },
    /** The safe radius around a light source right now. */
    safeRadius(base) {
      return base * this.fireScale();
    },
    /** Distance to the nearest lit light (fire, torch post, beacon, torch). */
    lightAt(x, y, carriedTorch) {
      let best = Infinity;
      for (const s of this.structures) {
        if (s.kind === KIND_FIRE || s.kind === KIND_TORCHPOST || (s.kind === KIND_BEACON && s.lit)) {
          best = Math.min(best, Math.hypot(x - s.x, y - s.y));
        }
      }
      if (carriedTorch) best = 0;
      return best;
    },
  };
}
