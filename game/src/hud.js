// HUD data for ASHFALL v3: the dusk choice (spend one resource to save
// another), the use-item row, gear badges and the score line. Drawing lives
// in render-hud.js; this file owns what the HUD means.
import { placeSnare } from './crafting-recipes.js';
import { scoreOf } from './quests.js';

export function duskChoices() {
  return [
    {
      key: 'bank',
      title: 'Bank the Fire',
      cost: { wood: 2 },
      costLabel: '-2 wood',
      effect: 'Fire radius +50% tonight. Beasts keep farther back.',
    },
    {
      key: 'snares',
      title: 'Set Snares',
      cost: { fiber: 2 },
      costLabel: '-2 fiber',
      effect: 'Two snares by the camp. The first beasts in are trapped.',
    },
    {
      key: 'rest',
      title: 'Rest Early',
      cost: {},
      costLabel: 'Free — but risky',
      effect: '+20 health now. One extra wolf pack hunts tonight.',
    },
  ];
}

export function duskChoiceAffordable(game, choice) {
  return Object.entries(choice.cost).every(([k, v]) => (game.inv[k] ?? 0) >= v);
}

/** Apply the player's dusk pick; returns false when it cannot be paid for. */
export function applyDuskChoice(game, index) {
  const choice = duskChoices()[index];
  if (!choice) return false;
  if (!duskChoiceAffordable(game, choice)) {
    game.say(`${choice.title} needs ${choice.costLabel.replace('-', '')}. Pick another.`);
    return false;
  }
  for (const [k, v] of Object.entries(choice.cost)) game.inv[k] -= v;
  if (choice.key === 'bank') {
    game.tonightFireBoost = 1.5;
    game.say('You bank the fire high. Tonight its light reaches half again as far.');
  } else if (choice.key === 'snares') {
    const fire = game.world.structure('campfire');
    const cx = fire ? fire.x : game.player.x;
    const cy = fire ? fire.y : game.player.y;
    placeSnare(game, cx - 120, cy + 26);
    placeSnare(game, cx + 120, cy + 26);
    game.say('Two snares set around the camp. Let the wolves come.');
  } else {
    game.health = Math.min(100, game.health + 20);
    game.extraWolvesTonight = 2;
    game.floater(game.player.x, game.player.y - 70, '+20 health', '#7ac74f');
    game.say('You rest early and wake stronger — but another pack is coming.');
  }
  game.duskChoiceOpen = false;
  game.duskChosen = true;
  game.audio.duskChoice();
  return true;
}

/** Open the dusk cards once per day, in the last light before nightfall. */
export function maybeOpenDuskChoice(game) {
  const world = game.world;
  if (game.duskChosen || game.duskChoiceOpen) return false;
  if (world.night()) return false;
  const phase = world.phase();
  if (phase >= 0.9 && phase < 1) {
    game.duskChoiceOpen = true;
    game.say('Dusk. Choose how to spend the last light (1-3).');
    return true;
  }
  return false;
}

export function useItemRow() {
  return [
    { key: 'bandage', icon: '🩹', label: 'Bandage R' },
    { key: 'poultice', icon: '🍃', label: 'Poultice R' },
    { key: 'meal', icon: '🍲', label: 'Meal Q' },
    { key: 'jam', icon: '🫙', label: 'Jam Q' },
    { key: 'stew', icon: '🍜', label: 'Stew Q' },
    { key: 'tea', icon: '🍵', label: 'Tea Q' },
    { key: 'jerky', icon: '🥩', label: 'Jerky Q' },
    { key: 'arrows', icon: '🏹', label: 'Arrows G' },
    { key: 'snare', icon: '🪤', label: 'Snare T' },
    { key: 'rope', icon: '🪢', label: 'Rope' },
  ];
}

export function gearBadges(game) {
  const badges = [];
  if (game.gear.spear) badges.push('Spear');
  if (game.gear.bow) badges.push('Bow');
  if (game.gear.axe) badges.push('Stone Axe');
  if (game.gear.lantern) badges.push('Lantern');
  else if (game.gear.torch) badges.push('Torch');
  if (game.gear.armor) badges.push('Hide Armor');
  if (game.gear.rod) badges.push('Fishing Rod');
  if (game.gear.waterskin) badges.push('Waterskin');
  if (game.gear.pot) badges.push('Clay Pot');
  if (game.gear.charm) badges.push('Ember Charm');
  return badges;
}

export function scoreLine(game) {
  return `Score ${scoreOf(game).toLocaleString('en-US')} · Beasts ${game.beastsRepelled} · Crafts ${game.crafted} · Builds ${game.built}`;
}

export function beaconLine(game) {
  const beacon = game.world.beacon();
  if (!beacon) return 'Beacon: not built (B)';
  return beacon.lit ? '🔥 Beacon LIT — survive!' : 'Beacon built — light it (E)';
}
