// ASHFALL — Seven Nights on Cinder Isle. App entrypoint: canvas setup, the
// fixed-step loop, screen flow (title → play → pause / game over / win) and
// the deterministic ?shot= staging used for the screenshots.
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { ACTION_ATTACK, ACTION_BUILD, ACTION_CONFIRM, ACTION_EAT, ACTION_GATHER, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { BUILD_OPTIONS, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, createGame } from './game.js';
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
    const { flags, buildKey } = input.takeActions();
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
          audio.click();
        }
        if (game.buildOpen && buildKey >= 1 && buildKey <= 3) {
          game.build(BUILD_OPTIONS[buildKey - 1].kind);
        }
        if (flags & ACTION_EAT) game.eatBerry();
        if (flags & ACTION_ATTACK) game.attack();
        // Mouse click on a build card while the menu is open (click edge only).
        const mouse = input.mouse();
        if (game.buildOpen && mouse.down && !prevMouseDown) {
          const idx = Math.floor((mouse.y - 240) / 72);
          if (idx >= 0 && idx < BUILD_OPTIONS.length && Math.abs(mouse.x - 640) < 270) {
            game.buildCursor = idx;
            game.build(BUILD_OPTIONS[idx].kind);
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
        ? `${night ? 'Night' : 'Day'} ${game.world.day}. Health ${Math.ceil(game.health)}, hunger ${Math.ceil(game.hunger)}. Wood ${game.inv.wood}, stone ${game.inv.stone}, berries ${game.inv.berry}.`
        : game.screen;
    }
    renderer.render(game);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
