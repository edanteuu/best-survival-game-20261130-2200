// ASHFALL game state and rules: movement, gathering, building, hunger and
// health, wolves, day/night, win and lose. Pure logic over the world; the
// renderer draws whatever state this produces.
import { COST, DAY, FIELD, NEEDS, PLAYER, STEP, WOLF } from './config.js';
import { KIND_BUSH, KIND_FIRE, KIND_ROCK, KIND_SHELTER, KIND_SPIKES, KIND_TREE, makeWorld } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export const BUILD_OPTIONS = [
  { key: 1, kind: KIND_FIRE, name: 'Campfire', desc: 'Light + warmth. Wolves keep their distance.', cost: COST.campfire },
  { key: 2, kind: KIND_SHELTER, name: 'Shelter', desc: 'Rest here: health slowly returns.', cost: COST.shelter },
  { key: 3, kind: KIND_SPIKES, name: 'Spike Wall', desc: 'Blocks wolves. They chew through it, slowly.', cost: COST.spikes },
];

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
      chopT: 0,
      chopTarget: null,
      attackT: 0,
      attackCd: 0,
      swing: 0,
      hurtT: 0,
    },
    inv: { wood: 0, stone: 0, berry: 0 },
    health: NEEDS.healthMax,
    hunger: NEEDS.hungerMax,
    wolves: [],
    floaters: [], // { x, y, text, color, life, max }
    particles: [], // { x, y, vx, vy, life, max, color, size }
    buildOpen: false,
    buildCursor: 0,
    message: '',
    messageT: 0,
    nightsSurvived: 0,
    gathered: 0,
    wolvesRepelled: 0,
    best: 0,
    muted: false,
    time: 0,
    nightAnnounced: false,
    dawnAnnounced: false,

    reset() {
      const fresh = createGame(world.seed, audio);
      Object.assign(this, fresh);
      this.screen = SCREEN_PLAY;
    },

    say(text) {
      this.message = text;
      this.messageT = 3;
    },

    floater(x, y, text, color) {
      this.floaters.push({ x, y, text, color, life: 1.2, max: 1.2 });
    },

    burst(x, y, color, n, speed) {
      for (let i = 0; i < n; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.4 + Math.random() * 0.8);
        this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.6 + Math.random() * 0.4, max: 1, color, size: 2 + Math.random() * 3 });
      }
    },

    canAfford(cost) {
      return this.inv.wood >= cost.wood && this.inv.stone >= cost.stone;
    },

    build(kind) {
      const opt = BUILD_OPTIONS.find((o) => o.kind === kind);
      if (!opt) return false;
      if (!this.canAfford(opt.cost)) {
        this.say(`Not enough — ${opt.name} needs ${opt.cost.wood} wood${opt.cost.stone ? ` + ${opt.cost.stone} stone` : ''}.`);
        return false;
      }
      if (kind === KIND_FIRE && world.hasFire()) { this.say('You already have a campfire burning.'); return false; }
      if (kind === KIND_SHELTER && world.hasShelter()) { this.say('You already have a shelter.'); return false; }
      this.inv.wood -= opt.cost.wood;
      this.inv.stone -= opt.cost.stone;
      const px = this.player.x + this.player.facing * 70;
      const py = Math.min(FIELD.groundY - 10, Math.max(200, this.player.y + 30));
      const hp = kind === KIND_SPIKES ? 40 : 999;
      world.structures.push({ kind, x: px, y: py, hp });
      this.burst(px, py - 10, '#ffd23e', 14, 90);
      this.floater(px, py - 40, `${opt.name} built!`, '#ffd23e');
      audio.build();
      this.say(`${opt.name} built. ${opt.desc}`);
      return true;
    },

    gather(node) {
      if (!node || node.amount <= 0) return;
      node.amount -= 1;
      this.gathered += 1;
      if (node.kind === KIND_TREE) {
        this.inv.wood += 1;
        this.floater(node.x, node.y - 60, '+1 wood', '#c98a4b');
        this.burst(node.x, node.y - 30, '#8a5a2b', 8, 70);
        audio.chop();
      } else if (node.kind === KIND_ROCK) {
        this.inv.stone += 1;
        this.floater(node.x, node.y - 40, '+1 stone', '#c8c8d0');
        this.burst(node.x, node.y - 20, '#9a9aa2', 8, 70);
        audio.chop();
      } else {
        this.inv.berry += 1;
        this.floater(node.x, node.y - 40, '+1 berry', '#e5534b');
        this.burst(node.x, node.y - 20, '#e5534b', 8, 60);
        audio.gather();
      }
      if (node.amount === 0) this.say(node.kind === KIND_TREE ? 'Tree felled — it will not regrow.' : node.kind === KIND_ROCK ? 'Rock mined out.' : 'Bush picked clean.');
    },

    eatBerry() {
      if (this.inv.berry <= 0) { this.say('No berries. Pick them from the red bushes.'); return; }
      this.inv.berry -= 1;
      this.hunger = Math.min(NEEDS.hungerMax, this.hunger + NEEDS.berryFood);
      this.health = Math.min(NEEDS.healthMax, this.health + 4);
      this.floater(this.player.x, this.player.y - 50, '+26 food', '#f2a93b');
      audio.eat();
    },

    spawnWolves() {
      const night = Math.min(this.world.day, DAY.nightsToWin);
      const count = WOLF.spawnPerNight[night - 1] ?? 3;
      for (let i = 0; i < count; i += 1) {
        const side = Math.random() < 0.5 ? -1 : 1;
        this.wolves.push({
          x: side < 0 ? -40 : FIELD.width + 40,
          y: 220 + Math.random() * (FIELD.groundY - 260),
          hp: WOLF.hp,
          speed: WOLF.speedNight * (0.9 + Math.random() * 0.25),
          biteCd: 0,
          hurtT: 0,
          phase: Math.random() * Math.PI * 2,
          state: 'hunt',
        });
      }
      this.say(`Night ${this.world.day}: ${count} ash-wolves prowl the dark. Stay near the fire!`);
      audio.growl();
    },

    attack() {
      const p = this.player;
      if (p.attackCd > 0) return;
      p.attackCd = PLAYER.attackCooldown;
      p.swing = 0.25;
      audio.chop();
      const mx = p.x + p.facing * PLAYER.attackRange;
      const my = p.y;
      let hit = false;
      for (const w of this.wolves) {
        if (Math.hypot(w.x - mx, w.y - my) < 58) {
          w.hp -= PLAYER.attackDamage;
          w.hurtT = 0.3;
          w.x += p.facing * 26;
          this.floater(w.x, w.y - 34, `-${PLAYER.attackDamage}`, '#ffffff');
          this.burst(w.x, w.y - 10, '#ff6b5e', 8, 80);
          hit = true;
          if (w.hp <= 0) {
            this.wolvesRepelled += 1;
            this.floater(w.x, w.y - 60, 'Wolf driven off!', '#ffd23e');
            audio.wolfDie();
          }
        }
      }
      this.wolves = this.wolves.filter((w) => w.hp > 0);
      if (!hit) this.burst(mx, my - 10, '#d8d2c0', 4, 40);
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

      // Clock + day/night announcements.
      const wasNight = world.night();
      const dawned = world.tick(dt);
      if (dawned) {
        this.nightsSurvived = world.day - 1;
        if (this.nightsSurvived >= DAY.nightsToWin) {
          this.screen = SCREEN_WIN;
          this.best = Math.max(this.best, this.nightsSurvived);
          audio.win();
          return;
        }
        this.say(`Day ${world.day} — dawn breaks over Cinder Isle.`);
        audio.dawn();
        this.wolves = [];
      } else if (!wasNight && world.night()) {
        this.spawnWolves();
        audio.night();
      }

      // Movement.
      const mv = input.move();
      p.moving = mv.x !== 0 || mv.y !== 0;
      if (p.moving) {
        p.x = Math.max(24, Math.min(FIELD.width - 24, p.x + mv.x * PLAYER.speed * dt));
        p.y = Math.max(170, Math.min(FIELD.groundY - 8, p.y + mv.y * PLAYER.speed * 0.82 * dt));
        if (mv.x !== 0) p.facing = mv.x > 0 ? 1 : -1;
      }
      if (p.attackCd > 0) p.attackCd -= dt;
      if (p.swing > 0) p.swing -= dt;
      if (p.hurtT > 0) p.hurtT -= dt;

      // Hunger + health.
      const drain = world.night() ? NEEDS.hungerDrainNight : NEEDS.hungerDrainPerSec;
      this.hunger = Math.max(0, this.hunger - drain * dt);
      if (this.hunger <= 0) {
        this.health -= NEEDS.starveDamagePerSec * dt;
        if (Math.random() < dt * 0.5) this.say('Starving! Eat berries (Q).');
      }
      const shelter = world.structures.find((s) => s.kind === KIND_SHELTER);
      if (shelter && Math.hypot(p.x - shelter.x, p.y - shelter.y) < 90 && this.health < NEEDS.healthMax) {
        this.health = Math.min(NEEDS.healthMax, this.health + NEEDS.shelterHealPerSec * dt);
      }
      if (this.health <= 0) {
        this.health = 0;
        this.screen = SCREEN_OVER;
        this.best = Math.max(this.best, this.nightsSurvived);
        audio.lose();
        return;
      }

      // Gathering: hold-to-chop the nearest resource in range.
      const node = world.nodeAt(p.x, p.y, PLAYER.chopRange);
      if (input.gatherHeld && node) {
        p.chopT += dt;
        p.chopTarget = node;
        if (p.chopT >= PLAYER.chopTime) {
          p.chopT = 0;
          this.gather(node);
        }
      } else {
        p.chopT = 0;
        p.chopTarget = null;
      }

      // Wolves: hunt the player, keep away from fire, chew spike walls.
      const fire = world.structures.find((s) => s.kind === KIND_FIRE);
      for (const w of this.wolves) {
        if (w.hurtT > 0) w.hurtT -= dt;
        if (w.biteCd > 0) w.biteCd -= dt;
        w.phase += dt * 6;
        let tx = p.x;
        let ty = p.y;
        if (fire && Math.hypot(w.x - fire.x, w.y - fire.y) < WOLF.fireKeepAway && Math.hypot(p.x - fire.x, p.y - fire.y) > 130) {
          // Circle the fire at a distance instead of charging through it.
          const a = Math.atan2(w.y - fire.y, w.x - fire.x) + dt * 0.5;
          tx = fire.x + Math.cos(a) * WOLF.fireKeepAway;
          ty = fire.y + Math.sin(a) * WOLF.fireKeepAway * 0.6;
        }
        const dx = tx - w.x;
        const dy = ty - w.y;
        const d = Math.hypot(dx, dy) || 1;
        // Spike walls block: a wolf touching one chews it instead of passing.
        const wall = world.structures.find((s) => s.kind === KIND_SPIKES && Math.hypot(w.x - s.x, w.y - s.y) < 46);
        if (wall) {
          if (w.biteCd <= 0) {
            wall.hp -= 8;
            w.biteCd = WOLF.wolfBiteCooldown;
            this.burst(wall.x, wall.y - 10, '#c98a4b', 5, 60);
            if (wall.hp <= 0) {
              world.structures = world.structures.filter((s) => s !== wall);
              this.say('A spike wall was torn down!');
            }
          }
          continue;
        }
        w.x += (dx / d) * w.speed * dt;
        w.y += (dy / d) * w.speed * 0.7 * dt;
        w.x = Math.max(-60, Math.min(FIELD.width + 60, w.x));
        w.y = Math.max(170, Math.min(FIELD.groundY - 8, w.y));
        if (d < 44 && w.biteCd <= 0) {
          w.biteCd = WOLF.wolfBiteCooldown;
          this.health -= NEEDS.wolfBiteDamage;
          p.hurtT = 0.4;
          this.floater(p.x, p.y - 50, `-${NEEDS.wolfBiteDamage}`, '#e5534b');
          this.burst(p.x, p.y - 10, '#e5534b', 10, 90);
          audio.hurt();
          if (this.health <= 0) {
            this.health = 0;
            this.screen = SCREEN_OVER;
            this.best = Math.max(this.best, this.nightsSurvived);
            audio.lose();
            return;
          }
        }
      }

      // Campfire embers.
      if (fire && Math.random() < dt * 8) {
        this.particles.push({
          x: fire.x + (Math.random() - 0.5) * 18,
          y: fire.y - 14,
          vx: (Math.random() - 0.5) * 12,
          vy: -40 - Math.random() * 30,
          life: 0.7 + Math.random() * 0.5,
          max: 1,
          color: Math.random() < 0.5 ? '#ff9a2e' : '#ffd23e',
          size: 2 + Math.random() * 2,
        });
      }
      // Volcano smoke.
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
    },
  };
  return game;
}

/** One fixed update step for the headless engine test (no input). */
export function stepGame(game, dt) {
  game.step(dt, { move: () => ({ x: 0, y: 0 }), gatherHeld: false });
}
