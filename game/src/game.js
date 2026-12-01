// ASHFALL v2 game state and rules: four survival stats (health, hunger,
// thirst, warmth), seven resources, ten crafts, six buildables, three
// beasts, rabbits, weather, and the Signal Beacon win goal. Pure logic over
// the world; the renderer draws whatever state this produces.
import { BEASTS, BUILDS, DAY, FIELD, NEEDS, PLAYER, RECIPES, RESOURCES, WEATHER, WORLD } from './config.js';
import {
  KIND_BEACON, KIND_BUSH, KIND_CRATE, KIND_FIRE, KIND_ROCK, KIND_SHELTER,
  KIND_SPIKES, KIND_TORCHPOST, KIND_TREE, KIND_TUFT, makeWorld,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export const BUILD_OPTIONS = BUILDS;
export const CRAFT_OPTIONS = RECIPES;

const RESOURCE_KEYS = RESOURCES.map((r) => r.key);

export function createGame(seed, audio) {
  const world = makeWorld(seed);
  const game = {
    screen: SCREEN_TITLE,
    world,
    player: {
      x: FIELD.width / 2,
      y: 470,
      facing: 1,
      moving: false,
      gatherT: 0,
      gatherTarget: null,
      attackT: 0,
      attackCd: 0,
      swing: 0,
      hurtT: 0,
      walkPhase: 0,
    },
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0, flint: 0, meat: 0, water: 0, rope: 0, bandage: 0, meal: 0, jam: 0, poultice: 0 },
    gear: { torch: false, axe: false, spear: false, waterskin: false, charm: false },
    health: NEEDS.healthMax,
    hunger: NEEDS.hungerMax,
    thirst: NEEDS.thirstMax,
    warmth: NEEDS.warmthMax,
    beasts: [],
    rabbits: [],
    floaters: [], // { x, y, text, color, life, max }
    particles: [], // { x, y, vx, vy, life, max, color, size }
    buildOpen: false,
    buildCursor: 0,
    craftOpen: false,
    craftCursor: 0,
    message: '',
    messageT: 0,
    warnT: 0,
    nightsSurvived: 0,
    gathered: 0,
    beastsRepelled: 0,
    crafted: 0,
    built: 0,
    best: 0,
    muted: false,
    time: 0,
    endReason: '',
    objective: 'Gather wood, stone and berries before dark.',

    reset() {
      const fresh = createGame(world.seed, audio);
      Object.assign(this, fresh);
      this.screen = SCREEN_PLAY;
    },

    say(text) {
      this.message = text;
      this.messageT = 3.4;
    },

    floater(x, y, text, color) {
      this.floaters.push({ x, y, text, color, life: 1.25, max: 1.25 });
    },

    burst(x, y, color, n, speed) {
      for (let i = 0; i < n; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.4 + Math.random() * 0.8);
        this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.6 + Math.random() * 0.4, max: 1, color, size: 2 + Math.random() * 3 });
      }
    },

    carryCap() {
      return WORLD.carryCap + 2 * world.countKind(KIND_CRATE);
    },

    waterCap() {
      return this.gear.waterskin ? 3 : WORLD.waterCap;
    },

    capFor(key) {
      return key === 'water' ? this.waterCap() : this.carryCap();
    },

    addResource(key, n, x, y, label) {
      const cap = this.capFor(key);
      if (this.inv[key] >= cap) {
        this.floater(x, y - 46, 'Pack full!', '#e5534b');
        return false;
      }
      this.inv[key] = Math.min(cap, this.inv[key] + n);
      this.gathered += n;
      this.floater(x, y - 46, label ?? `+${n} ${key}`, '#ffd23e');
      return true;
    },

    canAfford(cost) {
      return Object.entries(cost).every(([k, v]) => (this.inv[k] ?? 0) >= v);
    },

    pay(cost) {
      for (const [k, v] of Object.entries(cost)) this.inv[k] -= v;
    },

    costText(cost) {
      return Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(' + ');
    },

    damage() {
      return PLAYER.attackDamage + (this.gear.axe ? 18 : 0) + (this.gear.spear ? 6 : 0);
    },

    reach() {
      return PLAYER.attackRange + (this.gear.spear ? 36 : 0);
    },

    gatherSpeed() {
      return PLAYER.gatherTime * (this.gear.axe ? 0.68 : 1);
    },

    build(kind) {
      const opt = BUILD_OPTIONS.find((o) => o.kind === kind);
      if (!opt) return false;
      if (world.countKind(kind) >= opt.max) {
        this.say(opt.max === 1 ? `You already have a ${opt.name}.` : `No room for another ${opt.name}.`);
        return false;
      }
      if (!this.canAfford(opt.cost)) {
        this.say(`Not enough — ${opt.name} needs ${this.costText(opt.cost)}.`);
        return false;
      }
      this.pay(opt.cost);
      const px = this.player.x + this.player.facing * 76;
      const py = Math.min(FIELD.groundY - 10, Math.max(210, this.player.y + 34));
      world.structures.push({ kind, x: px, y: py, hp: opt.hp, lit: false });
      this.built += 1;
      this.burst(px, py - 12, '#ffd23e', 16, 95);
      this.floater(px, py - 48, `${opt.name} built!`, '#ffd23e');
      audio.build();
      this.say(kind === KIND_BEACON
        ? 'Signal Beacon built! Light it with E before night 7 ends.'
        : `${opt.name} built. ${opt.desc}`);
      if (kind === KIND_BEACON) this.objective = 'Light the Signal Beacon (E) — survive night 7.';
      return true;
    },

    craft(key) {
      const opt = CRAFT_OPTIONS.find((o) => o.key === key);
      if (!opt) return false;
      if (opt.kind === 'gear' && this.gear[key]) {
        this.say(`You already carry a ${opt.name}.`);
        return false;
      }
      if (opt.needsFire && !world.hasFire()) {
        this.say(`${opt.name} needs a campfire burning.`);
        return false;
      }
      if (!this.canAfford(opt.cost)) {
        this.say(`Not enough — ${opt.name} needs ${this.costText(opt.cost)}.`);
        return false;
      }
      this.pay(opt.cost);
      this.crafted += 1;
      const p = this.player;
      if (opt.kind === 'gear') {
        this.gear[key] = true;
        this.floater(p.x, p.y - 56, `${opt.name}!`, '#8fd0e8');
      } else {
        this.inv[key] = (this.inv[key] ?? 0) + 1;
        this.floater(p.x, p.y - 56, `+1 ${opt.name}`, '#8fd0e8');
      }
      this.burst(p.x, p.y - 20, '#8fd0e8', 10, 70);
      audio.craft();
      this.say(`${opt.name} crafted. ${opt.desc}`);
      return true;
    },

    gather(node) {
      if (!node || node.amount <= 0) return;
      node.amount -= 1;
      if (node.kind === KIND_TREE) {
        this.addResource('wood', 1, node.x, node.y - 30, '+1 wood');
        this.burst(node.x, node.y - 40, '#8a5a2b', 9, 75);
        audio.chop();
      } else if (node.kind === KIND_ROCK) {
        this.addResource('stone', 1, node.x, node.y - 10, '+1 stone');
        if (Math.random() < WORLD.flintChance) {
          this.addResource('flint', 1, node.x + 16, node.y - 26, '+1 flint');
        }
        this.burst(node.x, node.y - 24, '#9a9aa2', 9, 75);
        audio.chop();
      } else if (node.kind === KIND_BUSH) {
        this.addResource('berry', 1, node.x, node.y - 12, '+1 berry');
        this.burst(node.x, node.y - 24, '#e5534b', 9, 65);
        audio.gather();
      } else if (node.kind === KIND_TUFT) {
        this.addResource('fiber', 1, node.x, node.y - 8, '+1 fiber');
        this.burst(node.x, node.y - 16, '#7ac74f', 8, 60);
        audio.gather();
      }
      if (node.amount === 0) {
        this.say(node.kind === KIND_TREE ? 'Tree felled — it will not regrow.'
          : node.kind === KIND_ROCK ? 'Rock mined out.'
            : node.kind === KIND_BUSH ? 'Bush picked clean.' : 'Tuft pulled bare.');
      }
    },

    drinkAtPond() {
      const p = this.player;
      this.thirst = NEEDS.thirstMax;
      const before = this.inv.water;
      this.inv.water = this.waterCap();
      this.floater(p.x, p.y - 56, this.inv.water > before ? `Water skin filled (${this.inv.water})` : 'You drink deep', '#4aa8e0');
      this.burst(p.x, p.y - 16, '#4aa8e0', 10, 60);
      audio.drink();
      this.say('Cold, clean water. Thirst quenched.');
    },

    drink() {
      if (this.inv.water <= 0) {
        this.say(world.nearPond(this.player.x, this.player.y) ? 'Hold E at the pond to drink.' : 'No water carried. The pond is west.');
        return;
      }
      this.inv.water -= 1;
      this.thirst = Math.min(NEEDS.thirstMax, this.thirst + NEEDS.drinkRestore);
      this.floater(this.player.x, this.player.y - 56, '+45 thirst', '#4aa8e0');
      audio.drink();
    },

    eat() {
      const p = this.player;
      if (this.inv.meal > 0) {
        this.inv.meal -= 1;
        this.hunger = Math.min(NEEDS.hungerMax, this.hunger + NEEDS.mealFood);
        this.health = Math.min(NEEDS.healthMax, this.health + NEEDS.mealHeal);
        this.floater(p.x, p.y - 56, '+70 food', '#f2a93b');
      } else if (this.inv.jam > 0) {
        this.inv.jam -= 1;
        this.hunger = Math.min(NEEDS.hungerMax, this.hunger + NEEDS.jamFood);
        this.floater(p.x, p.y - 56, '+55 food', '#e5534b');
      } else if (this.inv.berry > 0) {
        this.inv.berry -= 1;
        this.hunger = Math.min(NEEDS.hungerMax, this.hunger + NEEDS.berryFood);
        this.health = Math.min(NEEDS.healthMax, this.health + 4);
        this.floater(p.x, p.y - 56, '+26 food', '#f2a93b');
      } else if (this.inv.meat > 0) {
        this.inv.meat -= 1;
        this.hunger = Math.min(NEEDS.hungerMax, this.hunger + 12);
        this.floater(p.x, p.y - 56, '+12 food (raw)', '#d97b8f');
        this.say('Raw meat. Cook it at the fire next time (C).');
      } else {
        this.say('Nothing to eat. Berries grow on the red bushes; rabbits give meat.');
        return;
      }
      audio.eat();
    },

    heal() {
      const p = this.player;
      if (this.inv.poultice > 0) {
        this.inv.poultice -= 1;
        this.health = Math.min(NEEDS.healthMax, this.health + NEEDS.poulticeHeal);
        this.floater(p.x, p.y - 56, `+${NEEDS.poulticeHeal} health`, '#7ac74f');
      } else if (this.inv.bandage > 0) {
        this.inv.bandage -= 1;
        this.health = Math.min(NEEDS.healthMax, this.health + NEEDS.bandageHeal);
        this.floater(p.x, p.y - 56, `+${NEEDS.bandageHeal} health`, '#7ac74f');
      } else {
        this.say('No bandage. Craft one from fiber (C).');
        return;
      }
      audio.heal();
    },

    lightBeacon() {
      const b = world.beacon();
      if (!b || b.lit) return false;
      b.lit = true;
      this.burst(b.x, b.y - 90, '#ffd23e', 30, 130);
      this.floater(b.x, b.y - 120, 'BEACON LIT!', '#ffd23e');
      audio.beacon();
      this.say('The Signal Beacon blazes! Survive the night — rescue comes at dawn.');
      this.objective = 'Survive the night. Rescue comes at dawn.';
      return true;
    },

    spawnBeasts() {
      const night = Math.min(world.day, DAY.nightsToWin);
      const plan = BEASTS.perNight[night - 1] ?? { wolf: 3, boar: 0, bat: 0 };
      const add = (type) => {
        const spec = BEASTS[type];
        const side = Math.random() < 0.5 ? -1 : 1;
        this.beasts.push({
          type,
          x: side < 0 ? -50 : FIELD.width + 50,
          y: type === 'bat' ? 300 : 230 + Math.random() * (FIELD.groundY - 280),
          hp: spec.hp,
          maxHp: spec.hp,
          speed: spec.speed * (0.9 + Math.random() * 0.25),
          biteCd: 0,
          hurtT: 0,
          phase: Math.random() * Math.PI * 2,
          state: 'hunt',
          stateT: 0,
          tx: 0,
          ty: 0,
          facing: side < 0 ? 1 : -1,
        });
      };
      for (let i = 0; i < plan.wolf; i += 1) add('wolf');
      for (let i = 0; i < plan.boar; i += 1) add('boar');
      for (let i = 0; i < plan.bat; i += 1) add('bat');
      const parts = [];
      if (plan.wolf) parts.push(`${plan.wolf} ash-wolves`);
      if (plan.boar) parts.push(`${plan.boar} ember boar${plan.boar > 1 ? 's' : ''}`);
      if (plan.bat) parts.push(`${plan.bat} night bat${plan.bat > 1 ? 's' : ''}`);
      this.say(`Night ${world.day}: ${parts.join(' · ')}. Stay in the light!`);
      audio.growl();
    },

    spawnRabbits() {
      this.rabbits = [];
      for (let i = 0; i < WORLD.rabbits; i += 1) {
        this.rabbits.push({
          x: 140 + Math.random() * (FIELD.width - 280),
          y: 260 + Math.random() * (FIELD.groundY - 320),
          hopT: Math.random() * 1.4,
          dir: Math.random() < 0.5 ? -1 : 1,
          phase: Math.random() * Math.PI * 2,
        });
      }
    },

    attack() {
      const p = this.player;
      if (p.attackCd > 0) return;
      p.attackCd = PLAYER.attackCooldown;
      p.swing = 0.25;
      audio.chop();
      const reach = this.reach();
      const mx = p.x + p.facing * reach;
      const my = p.y - 14;
      const dmg = this.damage();
      let hit = false;
      for (const b of this.beasts) {
        const spec = BEASTS[b.type];
        if (Math.hypot(b.x - mx, b.y - my) < 52 + spec.radius * 0.4) {
          b.hp -= dmg;
          b.hurtT = 0.3;
          b.x += p.facing * 24;
          this.floater(b.x, b.y - 40, `-${dmg}`, '#ffffff');
          this.burst(b.x, b.y - 12, '#ff6b5e', 9, 85);
          hit = true;
          if (b.hp <= 0) {
            this.beastsRepelled += 1;
            this.floater(b.x, b.y - 66, `${spec.label} driven off!`, '#ffd23e');
            if (b.type === 'boar') this.addResource('meat', 2, b.x, b.y - 20, '+2 meat');
            audio.beastDie();
          }
        }
      }
      this.beasts = this.beasts.filter((b) => b.hp > 0);
      for (const r of this.rabbits) {
        if (Math.hypot(r.x - mx, r.y - my) < 46) {
          r.dead = true;
          this.addResource('meat', 1, r.x, r.y - 16, '+1 meat');
          this.burst(r.x, r.y - 8, '#d97b8f', 8, 60);
          hit = true;
          audio.gather();
        }
      }
      this.rabbits = this.rabbits.filter((r) => !r.dead);
      if (!hit) this.burst(mx, my - 6, '#d8d2c0', 4, 40);
    },

    hurtPlayer(dmg, x, y) {
      const p = this.player;
      this.health -= dmg;
      p.hurtT = 0.4;
      this.floater(p.x, p.y - 56, `-${dmg}`, '#e5534b');
      this.burst(x, y, '#e5534b', 10, 90);
      audio.hurt();
      if (this.health <= 0) {
        this.health = 0;
        this.endReason = 'The island claimed another castaway.';
        this.screen = SCREEN_OVER;
        this.best = Math.max(this.best, this.nightsSurvived);
        audio.lose();
      }
    },

    stepStats(dt) {
      const night = world.night();
      const wk = world.weatherKey;
      // Hunger.
      this.hunger = Math.max(0, this.hunger - (night ? NEEDS.hungerDrainNight : NEEDS.hungerDrain) * dt);
      // Thirst (storms dry you out; rain eases it).
      const tScale = wk === 'storm' ? 1.35 : wk === 'rain' ? 0.8 : 1;
      this.thirst = Math.max(0, this.thirst - NEEDS.thirstDrain * tScale * dt);
      // Warmth: drains in the cold, returns near light and shelter.
      const p = this.player;
      let drain = 0;
      if (night) drain += NEEDS.warmthDrainNight;
      if (wk === 'rain') drain += NEEDS.warmthDrainRain * 0.6;
      if (wk === 'storm') drain += NEEDS.warmthDrainStorm * 0.55;
      if (this.gear.charm) drain *= 1 - NEEDS.charmWarmth;
      let gain = 0;
      const lightD = world.lightAt(p.x, p.y, this.gear.torch);
      if (lightD < 150) gain += NEEDS.warmthGainFire;
      else if (this.gear.torch) gain += NEEDS.warmthGainTorch;
      const shelter = world.structure(KIND_SHELTER);
      if (shelter && Math.hypot(p.x - shelter.x, p.y - shelter.y) < 95) {
        gain += 1.2;
        if (this.health < NEEDS.healthMax) {
          this.health = Math.min(NEEDS.healthMax, this.health + NEEDS.shelterHeal * dt);
        }
      }
      this.warmth = Math.max(0, Math.min(NEEDS.warmthMax, this.warmth + (gain - drain) * dt));
      // Empty stats bite.
      let hurt = 0;
      if (this.hunger <= 0) hurt += NEEDS.starveDamage;
      if (this.thirst <= 0) hurt += NEEDS.dehydrateDamage;
      if (this.warmth <= 0) hurt += NEEDS.chillDamage;
      if (hurt > 0) {
        this.health -= hurt * dt;
        if (this.warnT <= 0) {
          this.warnT = 4;
          this.say(this.thirst <= 0 ? 'Parched! Drink (F) or reach the pond.'
            : this.hunger <= 0 ? 'Starving! Eat something (Q).' : 'Freezing! Get to the fire.');
        }
      }
      if (this.warnT > 0) this.warnT -= dt;
      if (this.health <= 0) {
        this.health = 0;
        this.endReason = this.thirst <= 0 ? 'Thirst took the castaway.' : this.warmth <= 0 ? 'The cold took the castaway.' : 'Hunger took the castaway.';
        this.screen = SCREEN_OVER;
        this.best = Math.max(this.best, this.nightsSurvived);
        audio.lose();
      }
    },

    stepBeast(b, dt) {
      const p = this.player;
      const spec = BEASTS[b.type];
      if (b.hurtT > 0) b.hurtT -= dt;
      if (b.biteCd > 0) b.biteCd -= dt;
      b.phase += dt * 6;
      const keepAway = world.weatherKey === 'storm' ? BEASTS.stormKeepAway : BEASTS.fireKeepAway;
      const lightD = world.lightAt(b.x, b.y, false);
      const safeR = world.safeRadius(keepAway) * (b.type === 'bat' ? 0.62 : 1);
      const inLight = lightD < safeR;

      // Spike walls block ground beasts; bats fly over.
      if (b.type !== 'bat') {
        const wall = world.structures.find((s) => s.kind === KIND_SPIKES && Math.hypot(b.x - s.x, b.y - s.y) < 50);
        if (wall) {
          if (b.biteCd <= 0) {
            wall.hp -= b.type === 'boar' ? 16 : 8;
            b.biteCd = spec.biteCd;
            this.burst(wall.x, wall.y - 12, '#c98a4b', 6, 65);
            if (wall.hp <= 0) {
              world.structures = world.structures.filter((s) => s !== wall);
              this.say('A spike wall was torn down!');
            }
          }
          return;
        }
      }

      let tx = p.x;
      let ty = p.y;
      if (b.type === 'boar') {
        // Stalk, telegraph, charge: sidestep the charge and it misses.
        b.stateT -= dt;
        const dist = Math.hypot(p.x - b.x, p.y - b.y);
        if (b.state === 'hunt') {
          if (dist < 280 && !inLight) { b.state = 'telegraph'; b.stateT = 0.6; b.tx = p.x; b.ty = p.y; }
        } else if (b.state === 'telegraph') {
          b.tx = p.x; b.ty = p.y;
          if (b.stateT <= 0) { b.state = 'charge'; b.stateT = 0.75; audio.boarCharge(); }
          return;
        } else if (b.state === 'charge') {
          tx = b.tx; ty = b.ty;
          const d = Math.hypot(tx - b.x, ty - b.y) || 1;
          b.x += ((tx - b.x) / d) * spec.chargeSpeed * dt;
          b.y += ((ty - b.y) / d) * spec.chargeSpeed * 0.7 * dt;
          b.facing = tx >= b.x ? 1 : -1;
          if (d < 46 && b.biteCd <= 0) {
            b.biteCd = spec.biteCd;
            this.hurtPlayer(spec.bite, p.x, p.y - 14);
          }
          if (b.stateT <= 0 || d < 20) { b.state = 'recover'; b.stateT = 1.1; }
          return;
        } else if (b.state === 'recover') {
          if (b.stateT <= 0) b.state = 'hunt';
          return;
        }
      }
      if (b.type === 'bat') {
        // Swoop: circle high, then dive at the player.
        b.stateT -= dt;
        if (b.state === 'hunt') {
          tx = p.x + Math.sin(b.phase * 0.7) * 130;
          ty = p.y - 110 + Math.sin(b.phase) * 16;
          if (b.stateT <= 0 && !inLight) { b.state = 'swoop'; b.stateT = 0.55; b.tx = p.x; b.ty = p.y - 10; }
        } else if (b.state === 'swoop') {
          tx = b.tx; ty = b.ty;
          if (b.stateT <= 0) { b.state = 'hunt'; b.stateT = 1.6 + Math.random(); }
        }
      }
      if (inLight && b.type !== 'bat') {
        // Circle the light instead of charging through it.
        const fire = world.structure(KIND_FIRE) ?? world.structure(KIND_TORCHPOST);
        if (fire) {
          const a = Math.atan2(b.y - fire.y, b.x - fire.x) + dt * 0.55;
          tx = fire.x + Math.cos(a) * safeR;
          ty = fire.y + Math.sin(a) * safeR * 0.6;
        }
      }
      const dx = tx - b.x;
      const dy = ty - b.y;
      const d = Math.hypot(dx, dy) || 1;
      const spd = b.type === 'bat' && b.state === 'swoop' ? spec.speed * 1.7 : b.speed;
      b.x += (dx / d) * spd * dt;
      b.y += (dy / d) * spd * 0.72 * dt;
      b.facing = dx >= 0 ? 1 : -1;
      b.x = Math.max(-70, Math.min(FIELD.width + 70, b.x));
      b.y = Math.max(160, Math.min(FIELD.groundY - 6, b.y));
      const biteRange = b.type === 'bat' ? 40 : 46;
      if (Math.hypot(p.x - b.x, p.y - b.y) < biteRange && b.biteCd <= 0 && b.state !== 'telegraph') {
        b.biteCd = spec.biteCd;
        this.hurtPlayer(spec.bite, p.x, p.y - 14);
      }
    },

    stepRabbits(dt) {
      const p = this.player;
      for (const r of this.rabbits) {
        r.phase += dt * 7;
        r.hopT -= dt;
        const pd = Math.hypot(p.x - r.x, p.y - r.y);
        if (pd < 130) r.dir = r.x >= p.x ? 1 : -1;
        if (r.hopT <= 0) {
          r.hopT = 0.5 + Math.random() * 0.9;
          if (pd >= 130 && Math.random() < 0.4) r.dir *= -1;
        }
        const hopping = (r.hopT % 0.5) < 0.22;
        if (hopping) {
          r.x += r.dir * (pd < 130 ? 150 : 55) * dt;
          r.y += Math.sin(r.phase) * 10 * dt;
        }
        r.x = Math.max(50, Math.min(FIELD.width - 50, r.x));
        r.y = Math.max(220, Math.min(FIELD.groundY - 16, r.y));
      }
    },

    step(dt, input) {
      const p = this.player;
      this.time += dt;
      if (this.messageT > 0) this.messageT -= dt;
      for (const f of this.floaters) f.life -= dt;
      this.floaters = this.floaters.filter((f) => f.life > 0);
      for (const pt of this.particles) {
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 160 * dt;
      }
      this.particles = this.particles.filter((pt) => pt.life > 0);

      // Clock + dawn/night announcements.
      const wasNight = world.night();
      const dawned = world.tick(dt);
      if (dawned) {
        this.nightsSurvived = world.day - 1;
        if (this.nightsSurvived >= DAY.nightsToWin) {
          const b = world.beacon();
          if (b && b.lit) {
            this.screen = SCREEN_WIN;
            this.endReason = 'The rescue boat saw your beacon. You made it home.';
            audio.win();
          } else {
            this.screen = SCREEN_OVER;
            this.endReason = 'Seven nights survived — but no beacon burned. The rescue ship sailed past.';
            audio.lose();
          }
          this.best = Math.max(this.best, this.nightsSurvived);
          return;
        }
        const wname = world.weather().name;
        this.say(`Day ${world.day} — ${wname === 'Clear' ? 'a clear dawn' : wname === 'Rain' ? 'rain drums the leaves' : 'an ash storm is rising'} over Cinder Isle.`);
        audio.dawn();
        this.beasts = [];
        this.spawnRabbits();
        if (world.day === DAY.nightsToWin) {
          this.objective = world.beacon() ? 'Light the Signal Beacon (E) — survive night 7.' : 'Build the Signal Beacon (B) before night 7 ends!';
        }
      } else if (!wasNight && world.night()) {
        this.spawnBeasts();
        audio.night();
      }

      // Movement.
      const mv = input.move();
      p.moving = mv.x !== 0 || mv.y !== 0;
      if (p.moving) {
        p.x = Math.max(24, Math.min(FIELD.width - 24, p.x + mv.x * PLAYER.speed * dt));
        p.y = Math.max(170, Math.min(FIELD.groundY - 8, p.y + mv.y * PLAYER.speed * 0.82 * dt));
        if (mv.x !== 0) p.facing = mv.x > 0 ? 1 : -1;
        p.walkPhase += dt * 9;
      }
      if (p.attackCd > 0) p.attackCd -= dt;
      if (p.swing > 0) p.swing -= dt;
      if (p.hurtT > 0) p.hurtT -= dt;

      this.stepStats(dt);
      if (this.screen !== SCREEN_PLAY) return;

      // Gathering / drinking / beacon-lighting: hold E near a target.
      const node = world.nodeAt(p.x, p.y, PLAYER.gatherRange);
      const atPond = world.nearPond(p.x, p.y);
      const beacon = world.beacon();
      const atBeacon = beacon && !beacon.lit && Math.hypot(p.x - beacon.x, p.y - beacon.y) < 95;
      if (input.gatherHeld && (node || atPond || atBeacon)) {
        p.gatherT += dt;
        p.gatherTarget = atBeacon ? 'beacon' : atPond ? 'pond' : node;
        const need = atBeacon ? 1.2 : this.gatherSpeed();
        if (p.gatherT >= need) {
          p.gatherT = 0;
          // The pond and the beacon are places, not pickups: standing at
          // them means you came to drink or to light, even if a bush is near.
          if (atBeacon) this.lightBeacon();
          else if (atPond) this.drinkAtPond();
          else this.gather(node);
        }
      } else {
        p.gatherT = 0;
        p.gatherTarget = null;
      }

      // Beasts and rabbits.
      for (const b of this.beasts) {
        this.stepBeast(b, dt);
        if (this.screen !== SCREEN_PLAY) return;
      }
      if (!world.night()) this.stepRabbits(dt);

      // Ambient particles: fire embers, volcano smoke, weather.
      const fire = world.structure(KIND_FIRE);
      if (fire && Math.random() < dt * 9) {
        this.particles.push({
          x: fire.x + (Math.random() - 0.5) * 20,
          y: fire.y - 16,
          vx: (Math.random() - 0.5) * 12,
          vy: -42 - Math.random() * 30,
          life: 0.7 + Math.random() * 0.5,
          max: 1,
          color: Math.random() < 0.5 ? '#ff9a2e' : '#ffd23e',
          size: 2 + Math.random() * 2,
        });
      }
      if (beacon && beacon.lit && Math.random() < dt * 12) {
        this.particles.push({
          x: beacon.x + (Math.random() - 0.5) * 16,
          y: beacon.y - 96,
          vx: (Math.random() - 0.5) * 10,
          vy: -60 - Math.random() * 40,
          life: 0.9,
          max: 1,
          color: '#ffd23e',
          size: 3,
        });
      }
      if (Math.random() < dt * 3) {
        this.particles.push({
          x: world.volcano.x + (Math.random() - 0.5) * 40,
          y: world.volcano.y - 60,
          vx: 20 + Math.random() * 20,
          vy: -26 - Math.random() * 16,
          life: 1.6,
          max: 1.6,
          color: 'rgba(120, 110, 100, 0.55)',
          size: 5 + Math.random() * 5,
        });
      }
      if (world.weatherKey === 'rain') {
        for (let i = 0; i < 3; i += 1) {
          this.particles.push({
            x: Math.random() * FIELD.width,
            y: -6,
            vx: -60,
            vy: 420,
            life: 1.6,
            max: 1.6,
            color: 'rgba(140, 190, 230, 0.7)',
            size: 2,
          });
        }
      } else if (world.weatherKey === 'storm') {
        for (let i = 0; i < 3; i += 1) {
          this.particles.push({
            x: Math.random() * FIELD.width,
            y: Math.random() * 300,
            vx: 130 + Math.random() * 90,
            vy: 30 + Math.random() * 40,
            life: 1.4,
            max: 1.4,
            color: 'rgba(160, 140, 120, 0.6)',
            size: 2 + Math.random() * 2,
          });
        }
      }
    },
  };
  game.spawnRabbits();
  return game;
}

/** One fixed update step for the headless engine test (no input). */
export function stepGame(game, dt) {
  game.step(dt, { move: () => ({ x: 0, y: 0 }), gatherHeld: false });
}

export { RESOURCE_KEYS };
