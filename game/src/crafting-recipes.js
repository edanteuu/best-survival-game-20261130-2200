// Crafting for ASHFALL v3: twenty recipes in two tiers. Tier-1 crafts need
// only gathered resources (and a campfire for cooking). Tier-2 crafts need
// a workbench (bow, hide armor, lantern), a kiln (clay pot) or a drying
// rack (jerky) — and the menu always shows the lock reason, so the player
// knows exactly what to build next. Every craft answers a danger.
import { RECIPES } from './config.js';

export function recipeByKey(key) {
  return RECIPES.find((r) => r.key === key) ?? null;
}

export function canAfford(game, cost) {
  return Object.entries(cost).every(([k, v]) => (game.inv[k] ?? 0) >= v);
}

export function payCost(game, cost) {
  for (const [k, v] of Object.entries(cost)) game.inv[k] -= v;
}

export function costText(cost) {
  return Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(' + ');
}

/** Why a recipe cannot be crafted right now, or null when it can. */
export function craftLockReason(game, recipe) {
  if (!recipe) return 'Unknown recipe.';
  if (recipe.kind === 'gear' && game.gear[recipe.key]) return 'Already carried.';
  if (recipe.needsWorkbench && !game.world.hasWorkbench()) return 'Needs Workbench (B).';
  if (recipe.needsKiln && !game.world.hasKiln()) return 'Needs Kiln (B).';
  if (recipe.needsRack && !game.world.hasRack()) return 'Needs Drying Rack (B).';
  if (recipe.needsFire && !game.world.hasFire()) return 'Needs a campfire burning.';
  if (!canAfford(game, recipe.cost)) return `Needs ${costText(recipe.cost)}.`;
  return null;
}

export function craftItem(game, key) {
  const recipe = recipeByKey(key);
  if (!recipe) return false;
  const lock = craftLockReason(game, recipe);
  if (lock) {
    game.say(`${recipe.name}: ${lock}`);
    return false;
  }
  payCost(game, recipe.cost);
  game.crafted += 1;
  game.counters.craft[key] = (game.counters.craft[key] ?? 0) + 1;
  const p = game.player;
  if (recipe.kind === 'gear') {
    game.gear[key] = true;
    game.floater(p.x, p.y - 56, `${recipe.name}!`, '#8fd0e8');
  } else if (recipe.kind === 'ammo') {
    game.inv.arrows = (game.inv.arrows ?? 0) + (recipe.gives ?? 5);
    game.floater(p.x, p.y - 56, `+${recipe.gives ?? 5} arrows`, '#8fd0e8');
  } else if (recipe.kind === 'trap') {
    game.inv.snare = (game.inv.snare ?? 0) + 1;
    game.floater(p.x, p.y - 56, '+1 Snare Trap (T)', '#8fd0e8');
  } else {
    game.inv[key] = (game.inv[key] ?? 0) + 1;
    game.floater(p.x, p.y - 56, `+1 ${recipe.name}`, '#8fd0e8');
  }
  game.burst(p.x, p.y - 20, '#8fd0e8', 10, 70);
  game.audio.craft();
  game.say(`${recipe.name} crafted. ${recipe.desc}`);
  return true;
}

/** Place one carried snare trap in front of the player. */
export function placeSnare(game, x, y) {
  const p = game.player;
  const tx = x ?? p.x + p.facing * 54;
  const ty = y ?? p.y + 16;
  game.world.traps.push({ x: tx, y: ty, armed: true });
  game.burst(tx, ty - 8, '#7ac74f', 8, 55);
  game.audio.build();
  return true;
}

export function placeCarriedSnare(game) {
  if ((game.inv.snare ?? 0) <= 0) {
    game.say('No snare carried. Craft one from fiber + wood (C).');
    return false;
  }
  game.inv.snare -= 1;
  placeSnare(game);
  game.say('Snare set. The first beast to step in is trapped.');
  return true;
}
