// ASHFALL v3 — Seven Nights on Cinder Isle. App entrypoint and game
// orchestration: canvas setup, the fixed-step loop, screen flow
// (title → play → pause / game over / win), menus, the dusk choice, zone
// banners, hold-E interactions, ambient particles and the deterministic
// ?shot= staging used for the screenshots. The rules themselves live in
// the system modules: survival-stats, gathering, crafting-recipes,
// building, beasts-ai, boss-stalker, weather and quests.
import {
  BEST_KEY, BOSS, BUILDS, DAY, FIELD, NEEDS, PLAYER, RECIPES, RESOURCES,
  SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, STEP, WORLD,
} from './config.js';
import { createAudio } from './audio.js';
import {
  ACTION_ATTACK, ACTION_BUILD, ACTION_CONFIRM, ACTION_CRAFT, ACTION_DRINK,
  ACTION_EAT, ACTION_HEAL, ACTION_MUTE, ACTION_PAUSE, ACTION_SHOOT, ACTION_TRAP, createInput,
} from './input.js';
import { KIND_FARM, KIND_KILN, makeWorld } from './world-zones.js';
import { createStats, drinkWater, eatFood, healWith, stepSurvivalStats } from './survival-stats.js';
import { burnAtKiln, drinkAtPond, fishAtWater, gatherNode, harvestFarm } from './gathering.js';
import { canAfford, craftItem, placeCarriedSnare } from './crafting-recipes.js';
import { buildStructure, lightBeacon, stepStructures } from './building.js';
import {
  playerBowShot, playerMeleeAttack, spawnNightBeasts, spawnRabbits, stepBeasts, stepProjectiles, stepRabbits,
} from './beasts-ai.js';
import { spawnBoss, stepBoss } from './boss-stalker.js';
import { dawnLine } from './weather.js';
import { createQuestState, startQuestForDay, stepQuests } from './quests.js';
import { applyDuskChoice, maybeOpenDuskChoice } from './hud.js';
import { drawWorld } from './render-world.js';
import { buildCardRect, craftCardRect, createRenderer, duskCardRect } from './render-hud.js';
import { stageShot } from './shots.js';

export function createGame(seed, audio) {
  const world = makeWorld(seed);
  const stats = createStats();
  const game = {
    screen: SCREEN_TITLE,
    world,
    audio,
    player: {
      x: WORLD.campX,
      y: 470,
      facing: 1,
      moving: false,
      gatherT: 0,
      gatherTarget: null,
      farmTarget: null,
      attackT: 0,
      attackCd: 0,
      bowCd: 0,
      swing: 0,
      hurtT: 0,
      walkPhase: 0,
    },
    inv: {
      wood: 0, stone: 0, berry: 0, fiber: 0, flint: 0, meat: 0, water: 0,
      clay: 0, charcoal: 0, hide: 0, egg: 0, herb: 0, crystal: 0, fish: 0,
      rope: 0, bandage: 0, meal: 0, jam: 0, poultice: 0, stew: 0, tea: 0,
      jerky: 0, arrows: 0, snare: 0,
    },
    gear: {
      torch: false, axe: false, spear: false, waterskin: false, charm: false,
      rod: false, bow: false, armor: false, pot: false, lantern: false,
    },
    health: stats.health,
    hunger: stats.hunger,
    thirst: stats.thirst,
    warmth: stats.warmth,
    stamina: stats.stamina,
    sprinting: false,
    beasts: [],
    rabbits: [],
    boss: null,
    projectiles: [],
    floaters: [], // { x, y, text, color, life, max }
    particles: [], // { x, y, vx, vy, life, max, color, size }
    counters: { gather: {}, craft: {}, build: {}, kills: 0, fish: 0, traps: 0, counter: 0, drinks: 0, beaconLit: 0 },
    quests: null,
    buildOpen: false,
    buildCursor: 0,
    craftOpen: false,
    craftCursor: 0,
    duskChoiceOpen: false,
    duskChosen: false,
    tonightFireBoost: 1,
    extraWolvesTonight: 0,
    currentZoneKey: world.zoneAt(WORLD.campX, 470).key,
    zoneBanner: '',
    zoneBannerT: 0,
    message: '',
    messageT: 0,
    warnT: 0,
    nightsSurvived: 0,
    gathered: 0,
    beastsRepelled: 0,
    crafted: 0,
    built: 0,
    bonusScore: 0,
    best: 0,
    muted: false,
    time: 0,
    endReason: '',
    objective: 'Finish the Day 1 quest: wood, campfire, torch.',

    reset() {
      const fresh = createGame(world.seed, audio);
      const best = this.best;
      Object.assign(this, fresh);
      this.best = best;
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

    die() {
      this.screen = SCREEN_OVER;
      this.best = Math.max(this.best, this.nightsSurvived);
      audio.lose();
    },

    carryCap() {
      return WORLD.carryCap + 2 * world.countKind('crate');
    },

    waterCap() {
      return WORLD.waterCap + (this.gear.waterskin ? 2 : 0) + (this.gear.pot ? 2 : 0);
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
      return canAfford(this, cost);
    },

    gatherSpeed() {
      return PLAYER.gatherTime * (this.gear.axe ? 0.68 : 1);
    },

    build(kind) { return buildStructure(this, kind); },
    craft(key) { return craftItem(this, key); },
    eat() { return eatFood(this); },
    drink() { return drinkWater(this); },
    heal() { return healWith(this); },
    attack() { return playerMeleeAttack(this); },
    shoot(aimX, aimY) { return playerBowShot(this, aimX, aimY); },
    placeSnare() { return placeCarriedSnare(this); },
    lightBeacon() { return lightBeacon(this); },
    triggerDuskChoice() {
      this.duskChosen = false;
      this.duskChoiceOpen = true;
      this.say('Dusk. Choose how to spend the last light (1-3).');
      return true;
    },
    chooseDusk(index) { return applyDuskChoice(this, index); },

    step(dt, input) {
      const p = this.player;
      this.time += dt;
      if (this.messageT > 0) this.messageT -= dt;
      if (this.zoneBannerT > 0) this.zoneBannerT -= dt;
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
        this.say(dawnLine(world.day, world.weatherKey));
        audio.dawn();
        this.beasts = [];
        this.tonightFireBoost = 1;
        this.extraWolvesTonight = 0;
        this.duskChosen = false;
        this.duskChoiceOpen = false;
        spawnRabbits(this);
        startQuestForDay(this, world.day);
        this.objective = `Day ${world.day} quest: ${this.quests.quest.title}.`;
        if (world.day === DAY.nightsToWin) {
          this.objective = world.beacon() ? 'Light the Signal Beacon (E) — survive night 7.' : 'Build the Signal Beacon (B) before night 7 ends!';
        }
      } else if (!wasNight && world.night()) {
        this.duskChoiceOpen = false;
        spawnNightBeasts(this, this.extraWolvesTonight);
        if (BOSS.nights.includes(world.day)) spawnBoss(this);
        audio.night();
      }

      // The dusk choice opens in the last light.
      maybeOpenDuskChoice(this);
      if (this.duskChoiceOpen) return; // the world holds its breath

      // Movement (+ sprint on Shift while stamina lasts).
      const mv = input.move();
      p.moving = mv.x !== 0 || mv.y !== 0;
      this.sprinting = p.moving && input.sprintHeld && this.stamina > 1;
      const speed = PLAYER.speed * (this.sprinting ? PLAYER.sprintScale : 1);
      if (p.moving) {
        p.x = Math.max(24, Math.min(FIELD.width - 24, p.x + mv.x * speed * dt));
        p.y = Math.max(170, Math.min(FIELD.groundY - 8, p.y + mv.y * speed * 0.82 * dt));
        if (mv.x !== 0) p.facing = mv.x > 0 ? 1 : -1;
        p.walkPhase += dt * (this.sprinting ? 13 : 9);
      }
      if (p.attackCd > 0) p.attackCd -= dt;
      if (p.bowCd > 0) p.bowCd -= dt;
      if (p.swing > 0) p.swing -= dt;
      if (p.hurtT > 0) p.hurtT -= dt;

      // Zone banner on entry.
      const zone = world.zoneAt(p.x, p.y);
      if (zone.key !== this.currentZoneKey) {
        this.currentZoneKey = zone.key;
        this.zoneBanner = `${zone.name.toUpperCase()} — ${zone.hint}`;
        this.zoneBannerT = 2.8;
      }

      stepSurvivalStats(this, dt);
      if (this.screen !== SCREEN_PLAY) return;
      stepStructures(this, dt);
      stepQuests(this);

      // Hold-E interactions, nearest purpose first: beacon, ripe farm,
      // kiln, pond/shore water, then resource nodes.
      const beacon = world.beacon();
      const atBeacon = beacon && !beacon.lit && Math.hypot(p.x - beacon.x, p.y - beacon.y) < 95;
      const farm = world.structures.find((s) => s.kind === KIND_FARM && s.ready && Math.hypot(p.x - s.x, p.y - s.y) < 80);
      const kiln = world.structure(KIND_KILN);
      const atKiln = kiln && Math.hypot(p.x - kiln.x, p.y - kiln.y) < 80;
      const atPond = world.nearPond(p.x, p.y);
      const atShore = world.nearShore(p.x, p.y);
      const wantsFish = this.gear.rod && (atShore || (atPond && this.inv.water >= this.waterCap() && this.thirst > 90));
      const node = world.nodeAt(p.x, p.y, PLAYER.gatherRange);
      const nodeClose = node && Math.hypot(p.x - node.x, p.y - node.y) < 55;
      const needsDrink = atPond && (this.thirst < 90 || this.inv.water < this.waterCap());
      let target = null;
      let need = this.gatherSpeed();
      if (atBeacon) { target = 'beacon'; need = 1.2; }
      else if (farm) { target = 'farm'; p.farmTarget = farm; }
      else if (atKiln) { target = 'kiln'; }
      else if (needsDrink) { target = 'pond'; }
      else if (nodeClose) { target = node; }
      else if (wantsFish) { target = 'fish'; need = PLAYER.fishTime; }
      else if (atPond) { target = 'pond'; }
      else if (atShore) { target = 'shore'; need = PLAYER.fishTime; }
      else if (node) { target = node; }
      if (input.gatherHeld && target) {
        p.gatherT += dt;
        p.gatherTarget = target;
        if (p.gatherT >= need) {
          p.gatherT = 0;
          if (target === 'beacon') lightBeacon(this);
          else if (target === 'farm') harvestFarm(this, farm);
          else if (target === 'kiln') burnAtKiln(this);
          else if (target === 'fish') fishAtWater(this);
          else if (target === 'pond') drinkAtPond(this);
          else if (target === 'shore') {
            if (this.gear.rod) fishAtWater(this);
            else this.say('Salty shallows — fine for fish, poor for drinking. Craft a rod (C).');
          } else gatherNode(this, node);
        }
      } else {
        p.gatherT = 0;
        p.gatherTarget = null;
      }

      // Beasts, boss, arrows and rabbits.
      stepBeasts(this, dt);
      if (this.screen !== SCREEN_PLAY) return;
      stepBoss(this, dt);
      if (this.screen !== SCREEN_PLAY) return;
      stepProjectiles(this, dt);
      if (!world.night()) stepRabbits(this, dt);

      // Ambient particles: fire embers, beacon sparks, volcano smoke, weather.
      const fire = world.structure('campfire');
      if (fire && Math.random() < dt * 9) {
        this.particles.push({
          x: fire.x + (Math.random() - 0.5) * 22, y: fire.y - 18,
          vx: (Math.random() - 0.5) * 12, vy: -42 - Math.random() * 30,
          life: 0.7 + Math.random() * 0.5, max: 1,
          color: Math.random() < 0.5 ? '#ff9a2e' : '#ffd23e', size: 2 + Math.random() * 2,
        });
      }
      if (beacon && beacon.lit && Math.random() < dt * 12) {
        this.particles.push({
          x: beacon.x + (Math.random() - 0.5) * 16, y: beacon.y - 104,
          vx: (Math.random() - 0.5) * 10, vy: -60 - Math.random() * 40,
          life: 0.9, max: 1, color: '#ffd23e', size: 3,
        });
      }
      if (Math.random() < dt * 3) {
        this.particles.push({
          x: world.volcano.x + (Math.random() - 0.5) * 40, y: world.volcano.y - 60,
          vx: 20 + Math.random() * 20, vy: -26 - Math.random() * 16,
          life: 1.6, max: 1.6, color: 'rgba(120, 110, 100, 0.55)', size: 5 + Math.random() * 5,
        });
      }
      if (world.weatherKey === 'rain') {
        for (let i = 0; i < 3; i += 1) {
          this.particles.push({ x: Math.random() * FIELD.width, y: -6, vx: -60, vy: 420, life: 1.6, max: 1.6, color: 'rgba(140, 190, 230, 0.7)', size: 2 });
        }
      } else if (world.weatherKey === 'storm') {
        for (let i = 0; i < 3; i += 1) {
          this.particles.push({ x: Math.random() * FIELD.width, y: Math.random() * 300, vx: 130 + Math.random() * 90, vy: 30 + Math.random() * 40, life: 1.4, max: 1.4, color: 'rgba(160, 140, 120, 0.6)', size: 2 + Math.random() * 2 });
        }
      } else if (world.weatherKey === 'ember') {
        for (let i = 0; i < 3; i += 1) {
          this.particles.push({ x: Math.random() * FIELD.width, y: -6, vx: -20 + Math.random() * 30, vy: 90 + Math.random() * 70, life: 2.2, max: 2.2, color: Math.random() < 0.5 ? '#ff9a2e' : '#ffd23e', size: 2 + Math.random() * 2 });
        }
      } else if (world.weatherKey === 'mist' && Math.random() < dt * 4) {
        this.particles.push({ x: Math.random() * FIELD.width, y: 240 + Math.random() * 280, vx: 14, vy: 2, life: 2.4, max: 2.4, color: 'rgba(220, 230, 224, 0.35)', size: 6 + Math.random() * 6 });
      }
    },
  };
  game.quests = createQuestState(game);
  spawnRabbits(game);
  return game;
}

/** One fixed update step for the headless engine test (no input). */
export function stepGame(game, dt) {
  game.step(dt, { move: () => ({ x: 0, y: 0 }), gatherHeld: false, sprintHeld: false });
}

function boot() {
  const canvas = document.getElementById('game');
  const statusEl = document.getElementById('status');
  const audio = createAudio();
  const input = createInput(canvas);
  const renderer = createRenderer(canvas);

  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seed = Number(params.get('seed') ?? 7) || 7;

  const game = createGame(seed, audio);
  // Exposed for headless play-testing only; the game never reads it.
  window.__ashfall = game;
  try {
    game.best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
  } catch {
    game.best = 0;
  }
  if (shotName) {
    // Screenshot mode: freeze a staged scene and render it once a frame
    // without advancing the rules, so the frame is identical every time.
    stageShot(shotName, game);
    game.time = 4.2; // fixed light/particle phase for every shot
    const loop = () => {
      renderer.render(game, drawWorld);
      requestAnimationFrame(loop);
    };
    loop();
    return;
  }
  // Normal play.
  let last = performance.now();
  let acc = 0;
  let prevMouseDown = false;
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const { flags, selectKey } = input.takeActions();
    const mouse = input.mouse();
    const clickEdge = mouse.down && !prevMouseDown;
    prevMouseDown = mouse.down;
    if (flags & ACTION_MUTE) {
      game.muted = audio.toggleMute();
    }
    if (game.screen === SCREEN_TITLE) {
      if (flags & ACTION_CONFIRM || flags & ACTION_ATTACK) {
        audio.unlock();
        audio.click();
        game.screen = SCREEN_PLAY;
        game.say('Day 1 — finish the quest card: wood, campfire, torch.');
      }
    } else if (game.screen === SCREEN_PLAY) {
      if (flags & ACTION_PAUSE) {
        game.screen = SCREEN_PAUSE;
      } else if (game.duskChoiceOpen) {
        if (selectKey >= 1 && selectKey <= 3) game.chooseDusk(selectKey - 1);
        if (clickEdge) {
          for (let i = 0; i < 3; i += 1) {
            const r = duskCardRect(i);
            if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
              game.chooseDusk(i);
              break;
            }
          }
        }
        game.step(dt, { move: () => ({ x: 0, y: 0 }), gatherHeld: false, sprintHeld: false });
      } else {
        if (flags & ACTION_BUILD) {
          game.buildOpen = !game.buildOpen;
          if (game.buildOpen) game.craftOpen = false;
          audio.click();
        }
        if (flags & ACTION_CRAFT) {
          game.craftOpen = !game.craftOpen;
          if (game.craftOpen) game.buildOpen = false;
          audio.click();
        }
        if (selectKey >= 1) {
          if (game.buildOpen && selectKey <= BUILDS.length) {
            game.buildCursor = selectKey - 1;
            game.build(BUILDS[selectKey - 1].kind);
          } else if (game.craftOpen && selectKey <= RECIPES.length) {
            game.craftCursor = selectKey - 1;
            game.craft(RECIPES[selectKey - 1].key);
          }
        }
        if (flags & ACTION_EAT) game.eat();
        if (flags & ACTION_DRINK) game.drink();
        if (flags & ACTION_HEAL) game.heal();
        if (flags & ACTION_TRAP) game.placeSnare();
        if (flags & ACTION_SHOOT && !game.buildOpen && !game.craftOpen) game.shoot();
        if (clickEdge) {
          if (game.buildOpen) {
            for (let i = 0; i < BUILDS.length; i += 1) {
              const r = buildCardRect(i);
              if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
                game.buildCursor = i;
                game.build(BUILDS[i].kind);
                break;
              }
            }
          } else if (game.craftOpen) {
            for (let i = 0; i < RECIPES.length; i += 1) {
              const r = craftCardRect(i);
              if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
                game.craftCursor = i;
                game.craft(RECIPES[i].key);
                break;
              }
            }
          } else if (game.gear.bow) {
            game.shoot(mouse.x, mouse.y);
          } else {
            game.attack();
          }
        } else if ((flags & ACTION_ATTACK) && !game.buildOpen && !game.craftOpen) {
          game.attack();
        }
        acc += dt;
        while (acc >= STEP) {
          game.step(STEP, {
            move: () => input.move(),
            gatherHeld: input.gatherHeld(),
            sprintHeld: input.sprintHeld(),
          });
          acc -= STEP;
          if (game.screen !== SCREEN_PLAY) break;
        }
      }
    } else if (game.screen === SCREEN_PAUSE) {
      if (flags & ACTION_PAUSE || flags & ACTION_CONFIRM) {
        game.screen = SCREEN_PLAY;
        audio.click();
      }
    } else if (game.screen === SCREEN_OVER || game.screen === SCREEN_WIN) {
      if (flags & ACTION_CONFIRM || flags & ACTION_ATTACK) {
        audio.click();
        try {
          window.localStorage.setItem(BEST_KEY, String(game.best));
        } catch {
          // Storage unavailable — the best run is just not kept.
        }
        game.reset();
        game.say('Day 1 — finish the quest card: wood, campfire, torch.');
      }
    }
    // Screen-reader status line.
    if (statusEl) {
      const night = game.world.night();
      const zone = game.world.zoneAt(game.player.x, game.player.y);
      statusEl.textContent = game.screen === SCREEN_PLAY
        ? `${night ? 'Night' : 'Day'} ${game.world.day}, ${game.world.clockText()}, ${zone.name}. Health ${Math.ceil(game.health)}, hunger ${Math.ceil(game.hunger)}, thirst ${Math.ceil(game.thirst)}, warmth ${Math.ceil(game.warmth)}, stamina ${Math.ceil(game.stamina)}. ${RESOURCES.map((r) => `${r.name} ${game.inv[r.key]}`).join(', ')}.`
        : game.screen;
    }
    renderer.render(game, drawWorld);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot();
