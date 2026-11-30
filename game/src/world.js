// The island of Cinder Isle: terrain, trees, rocks, berry bushes, the day/night
// cycle and the things the player builds. Everything is placed from a seeded
// random, so the same seed always grows the same island.
import { DAY, FIELD, WORLD } from './config.js';
import { createRandom } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_FIRE = 'campfire';
export const KIND_SHELTER = 'shelter';
export const KIND_SPIKES = 'spikes';

export function makeWorld(seed) {
  const rand = createRandom(seed);
  const nodes = [];
  // Scatter resource nodes over the walkable ground, keeping the middle clear
  // for the starting camp.
  const place = (kind, count, amount, minY, maxY) => {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard < count * 40) {
      guard += 1;
      const x = 60 + rand() * (FIELD.width - 120);
      const y = minY + rand() * (maxY - minY);
      if (Math.hypot(x - FIELD.width / 2, y - 470) < 120) continue;
      if (nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 64)) continue;
      nodes.push({ kind, x, y, amount, max: amount, seed: rand() });
      placed += 1;
    }
  };
  place(KIND_TREE, WORLD.trees, WORLD.woodPerTree, 180, FIELD.groundY - 30);
  place(KIND_ROCK, WORLD.rocks, WORLD.stonePerRock, 200, FIELD.groundY - 30);
  place(KIND_BUSH, WORLD.bushes, WORLD.berriesPerBush, 200, FIELD.groundY - 30);
  // A few decorative trees high on the hill, out of reach, for depth.
  const decor = [];
  for (let i = 0; i < 10; i += 1) {
    decor.push({ x: 40 + rand() * (FIELD.width - 80), y: 96 + rand() * 70, s: 0.5 + rand() * 0.5, seed: rand() });
  }
  // The volcano on the horizon, smoking.
  const volcano = { x: 1080, y: 150, w: 260, h: 120 };
  return {
    seed,
    nodes,
    decor,
    volcano,
    structures: [], // { kind, x, y, hp }
    time: 6, // seconds into the current day (day starts at dawn)
    day: 1,
    isNight: false,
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
    nearestStructure(x, y, range) {
      let best = null;
      let bestD = range;
      for (const s of this.structures) {
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < bestD) { bestD = d; best = s; }
      }
      return best;
    },
    hasFire() {
      return this.structures.some((s) => s.kind === KIND_FIRE);
    },
    hasShelter() {
      return this.structures.some((s) => s.kind === KIND_SHELTER);
    },
  };
}
