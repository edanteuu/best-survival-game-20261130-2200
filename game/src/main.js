// ASHFALL v2 — Seven Nights on Cinder Isle. App entrypoint: canvas setup,
// the fixed-step loop, screen flow (title → play → pause / game over / win),
// build + craft menus, and the deterministic ?shot= staging used for the
// screenshots.
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import {
  ACTION_ATTACK, ACTION_BUILD, ACTION_CONFIRM, ACTION_CRAFT, ACTION_DRINK,
  ACTION_EAT, ACTION_GATHER, ACTION_HEAL, ACTION_MUTE, ACTION_PAUSE, createInput,
} from './input.js';
import {
  BUILD_OPTIONS, CRAFT_OPTIONS, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY,
  SCREEN_TITLE, SCREEN_WIN, createGame,
} from './game.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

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
  game.best = Number(window.localStorage.getItem('ashfall.best-nights') ?? 0) || 0;
} catch {
  game.best = 0;
}
if (shotName) {
  // Screenshot mode: freeze a staged scene and render it once a frame without
  // advancing the rules, so the frame is identical every time.
  stageShot(shotName, game);
  game.time = 4.2; // fixed light/particle phase for every shot
  const loop = () => {
    renderer.render(game);
    requestAnimationFrame(loop);
  };
  loop();
} else {
  // Normal play.
  let last = performance.now();
  let acc = 0;
  let prevMouseDown = false;
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const { flags, selectKey } = input.takeActions();
    if (flags & ACTION_MUTE) {
      game.muted = audio.toggleMute();
    }
    if (game.screen === SCREEN_TITLE) {
      if (flags & ACTION_CONFIRM || flags & ACTION_ATTACK) {
        audio.unlock();
        audio.click();
        game.screen = SCREEN_PLAY;
        game.say('Day 1 — gather wood, stone and berries before dark.');
      }
    } else if (game.screen === SCREEN_PLAY) {
      if (flags & ACTION_PAUSE) {
        game.screen = SCREEN_PAUSE;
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
          if (game.buildOpen && selectKey <= BUILD_OPTIONS.length) {
            game.buildCursor = selectKey - 1;
            game.build(BUILD_OPTIONS[selectKey - 1].kind);
          } else if (game.craftOpen && selectKey <= CRAFT_OPTIONS.length) {
            game.craftCursor = selectKey - 1;
            game.craft(CRAFT_OPTIONS[selectKey - 1].key);
          }
        }
        if (flags & ACTION_EAT) game.eat();
        if (flags & ACTION_DRINK) game.drink();
        if (flags & ACTION_HEAL) game.heal();
        if (flags & ACTION_ATTACK && !game.buildOpen && !game.craftOpen) game.attack();
        // Mouse click on a menu card while a menu is open (click edge only).
        const mouse = input.mouse();
        if (mouse.down && !prevMouseDown) {
          if (game.buildOpen) {
            const idx = Math.floor((mouse.y - 182) / 64);
            if (idx >= 0 && idx < BUILD_OPTIONS.length && Math.abs(mouse.x - 640) < 300) {
              game.buildCursor = idx;
              game.build(BUILD_OPTIONS[idx].kind);
            }
          } else if (game.craftOpen) {
            const col = mouse.x < 640 ? 0 : 1;
            const row = Math.floor((mouse.y - 156) / 84);
            const idx = row * 2 + col;
            if (row >= 0 && row < 5 && idx < CRAFT_OPTIONS.length) {
              game.craftCursor = idx;
              game.craft(CRAFT_OPTIONS[idx].key);
            }
          }
        }
        prevMouseDown = mouse.down;
        acc += dt;
        while (acc >= STEP) {
          game.step(STEP, {
            move: () => input.move(),
            gatherHeld: input.gatherHeld(),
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
          window.localStorage.setItem('ashfall.best-nights', String(game.best));
        } catch {
          // Storage unavailable — the best run is just not kept.
        }
        game.reset();
        game.screen = SCREEN_PLAY;
        game.say('Day 1 — gather wood, stone and berries before dark.');
      }
    }
    // Screen-reader status line.
    if (statusEl) {
      const night = game.world.night();
      statusEl.textContent = game.screen === SCREEN_PLAY
        ? `${night ? 'Night' : 'Day'} ${game.world.day}. Health ${Math.ceil(game.health)}, hunger ${Math.ceil(game.hunger)}, thirst ${Math.ceil(game.thirst)}, warmth ${Math.ceil(game.warmth)}. Wood ${game.inv.wood}, stone ${game.inv.stone}, berries ${game.inv.berry}, fiber ${game.inv.fiber}, flint ${game.inv.flint}, meat ${game.inv.meat}, water ${game.inv.water}.`
        : game.screen;
    }
    renderer.render(game);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
