// Keyboard and pointer input for ASHFALL v2.
// WASD / arrows move, E gathers (and drinks at the pond, lights the beacon),
// Space or click attacks, Q eats, F drinks, R heals, B opens the build menu
// (1-6 picks), C opens the craft menu (1-0 picks), P pauses, M mutes,
// Enter/Space starts. Held keys give a steering direction; one-shot presses
// are queued as bit flags and taken once by the loop, so a press between
// two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GATHER = 4;
export const ACTION_ATTACK = 8;
export const ACTION_EAT = 16;
export const ACTION_BUILD = 32;
export const ACTION_MUTE = 64;
export const ACTION_CRAFT = 128;
export const ACTION_DRINK = 256;
export const ACTION_HEAL = 512;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const GATHER = new Set(['KeyE']);
const ATTACK = new Set(['Space']);
const EAT = new Set(['KeyQ']);
const DRINK = new Set(['KeyF']);
const HEAL = new Set(['KeyR']);
const BUILD = new Set(['KeyB']);
const CRAFT = new Set(['KeyC']);
const SELECT = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let gather = false;
  let actions = 0;
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let selectKey = 0;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (GATHER.has(event.code)) { gather = true; if (!event.repeat) actions |= ACTION_GATHER; }
    else if (ATTACK.has(event.code)) { if (!event.repeat) actions |= ACTION_ATTACK; }
    else if (EAT.has(event.code)) { if (!event.repeat) actions |= ACTION_EAT; }
    else if (DRINK.has(event.code)) { if (!event.repeat) actions |= ACTION_DRINK; }
    else if (HEAL.has(event.code)) { if (!event.repeat) actions |= ACTION_HEAL; }
    else if (BUILD.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BUILD;
    } else if (CRAFT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CRAFT;
    } else if (SELECT.has(event.code)) {
      // Number keys pick a menu card; they never toggle a menu itself.
      if (!event.repeat) {
        selectKey = event.code === 'Digit0' ? 10 : Number(event.code.slice(5));
      }
    } else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (MUTE.has(event.code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (GATHER.has(event.code)) gather = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    up = false; down = false; left = false; right = false; gather = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    mouseX = (event.clientX - rect.left) * (1280 / rect.width);
    mouseY = (event.clientY - rect.top) * (720 / rect.height);
    mouseDown = true;
    actions |= ACTION_ATTACK;
  });
  target.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    mouseX = (event.clientX - rect.left) * (1280 / rect.width);
    mouseY = (event.clientY - rect.top) * (720 / rect.height);
  });
  target.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    /** Movement vector, normalised, from held keys. */
    move() {
      const x = (right ? 1 : 0) - (left ? 1 : 0);
      const y = (down ? 1 : 0) - (up ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      const key = selectKey;
      selectKey = 0;
      return { flags: taken, selectKey: key };
    },
    /** True while the gather key (E) is held down. */
    gatherHeld() {
      return gather;
    },
    mouse() {
      return { x: mouseX, y: mouseY, down: mouseDown };
    },
  };
}
