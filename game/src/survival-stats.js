// The five survival stats of ASHFALL v3 — health, hunger, thirst, warmth
// and stamina — and the eating, drinking and healing that keep them up.
// Hunger and thirst always drain; warmth drains with the cold (the °C
// temperature drives it) and returns near firelight; stamina is spent on
// sprinting and fighting and regens when you ease off. Any of hunger,
// thirst or warmth at zero starts eating health.
import { NEEDS } from './config.js';
import { KIND_SHELTER } from './world-zones.js';
import { coldBite } from './weather.js';

export function createStats() {
  return {
    health: NEEDS.healthMax,
    hunger: NEEDS.hungerMax,
    thirst: NEEDS.thirstMax,
    warmth: NEEDS.warmthMax,
    stamina: NEEDS.staminaMax,
  };
}

/** Carried-light radius: a lantern outshines a torch, which outshines dark. */
export function carriedLightRadius(game) {
  if (game.gear.lantern) return 185;
  if (game.gear.torch) return 115;
  return 0;
}

export function stepSurvivalStats(game, dt) {
  const world = game.world;
  const night = world.night();
  const wk = world.weatherKey;
  // Hunger.
  game.hunger = Math.max(0, game.hunger - (night ? NEEDS.hungerDrainNight : NEEDS.hungerDrain) * dt);
  // Thirst (ash storms dry you out; rain eases it).
  const tScale = wk === 'storm' ? 1.35 : wk === 'rain' ? 0.8 : wk === 'ember' ? 1.12 : 1;
  game.thirst = Math.max(0, game.thirst - NEEDS.thirstDrain * tScale * dt);
  // Warmth: drains with the cold, returns near light and shelter.
  const p = game.player;
  let drain = 0;
  if (night) drain += NEEDS.warmthDrainNight;
  if (wk === 'rain') drain += NEEDS.warmthDrainRain * 0.6;
  if (wk === 'storm') drain += NEEDS.warmthDrainStorm * 0.55;
  if (wk === 'mist') drain += NEEDS.warmthDrainMist * 0.5;
  if (wk === 'ember') drain *= 0.45; // ember rain: the air itself is warm
  drain *= coldBite(world);
  if (game.gear.charm) drain *= 1 - NEEDS.charmWarmth;
  // Mire wisps drink your warmth when they drift close.
  for (const b of game.beasts) {
    if (b.type === 'wisp' && Math.hypot(b.x - p.x, b.y - p.y) < 95) drain += NEEDS.wispWarmthDrain;
  }
  let gain = 0;
  const lightD = world.lightAt(p.x, p.y);
  if (lightD < 160) gain += NEEDS.warmthGainFire;
  else if (game.gear.lantern) gain += NEEDS.warmthGainLantern;
  else if (game.gear.torch) gain += NEEDS.warmthGainTorch;
  const shelter = world.structure(KIND_SHELTER);
  if (shelter && Math.hypot(p.x - shelter.x, p.y - shelter.y) < 95) {
    gain += 1.2;
    if (game.health < NEEDS.healthMax) {
      game.health = Math.min(NEEDS.healthMax, game.health + NEEDS.shelterHeal * dt);
    }
  }
  game.warmth = Math.max(0, Math.min(NEEDS.warmthMax, game.warmth + (gain - drain) * dt));
  // Stamina: spent on sprinting, regained when you ease off (slower hungry).
  if (game.sprinting) {
    game.stamina = Math.max(0, game.stamina - NEEDS.staminaSprintDrain * dt);
  } else {
    const regen = NEEDS.staminaRegen * (game.hunger > 25 ? 1 : 0.45);
    game.stamina = Math.min(NEEDS.staminaMax, game.stamina + regen * dt);
  }
  // Empty stats bite.
  let hurt = 0;
  if (game.hunger <= 0) hurt += NEEDS.starveDamage;
  if (game.thirst <= 0) hurt += NEEDS.dehydrateDamage;
  if (game.warmth <= 0) hurt += NEEDS.chillDamage;
  if (hurt > 0) {
    game.health -= hurt * dt;
    if (game.warnT <= 0) {
      game.warnT = 4;
      game.say(game.thirst <= 0 ? 'Parched! Drink (F) or reach Mirror Pond.'
        : game.hunger <= 0 ? 'Starving! Eat something (Q).' : 'Freezing! Get to the fire.');
    }
  }
  if (game.warnT > 0) game.warnT -= dt;
  if (game.health <= 0 && game.screen === 'play') {
    game.health = 0;
    game.endReason = game.thirst <= 0 ? 'Thirst took the castaway.'
      : game.warmth <= 0 ? 'The cold took the castaway.' : 'Hunger took the castaway.';
    game.die();
  }
}

/** Spend stamina for an action; returns false when too exhausted. */
export function spendStamina(game, cost) {
  if (game.stamina < cost) {
    game.say('Exhausted! Ease off and catch your breath.');
    return false;
  }
  game.stamina -= cost;
  return true;
}

export function eatFood(game) {
  const p = game.player;
  const eat = (hunger, health, warmth, stamina, label, color) => {
    game.hunger = Math.min(NEEDS.hungerMax, game.hunger + hunger);
    if (health) game.health = Math.min(NEEDS.healthMax, game.health + health);
    if (warmth) game.warmth = Math.min(NEEDS.warmthMax, game.warmth + warmth);
    if (stamina) game.stamina = Math.min(NEEDS.staminaMax, game.stamina + stamina);
    game.floater(p.x, p.y - 56, label, color);
    game.audio.eat();
  };
  if (game.inv.meal > 0) { game.inv.meal -= 1; eat(NEEDS.mealFood, NEEDS.mealHeal, 0, 0, '+70 food', '#f2a93b'); }
  else if (game.inv.stew > 0) { game.inv.stew -= 1; eat(NEEDS.stewFood, 6, NEEDS.stewWarmth, 0, '+62 food · warm', '#f2a93b'); }
  else if (game.inv.jerky > 0) { game.inv.jerky -= 1; eat(NEEDS.jerkyFood, 0, 0, 0, '+84 food', '#c98a4b'); }
  else if (game.inv.jam > 0) { game.inv.jam -= 1; eat(NEEDS.jamFood, 0, 0, 0, '+55 food', '#e5534b'); }
  else if (game.inv.tea > 0) { game.inv.tea -= 1; eat(6, 0, NEEDS.teaWarmth, NEEDS.teaStamina, '+warmth · +stamina', '#5ec46a'); }
  else if (game.inv.berry > 0) { game.inv.berry -= 1; eat(NEEDS.berryFood, 4, 0, 0, '+26 food', '#f2a93b'); }
  else if (game.inv.egg > 0) { game.inv.egg -= 1; eat(NEEDS.eggFood, 2, 0, 0, '+18 food', '#f4ecd8'); }
  else if (game.inv.fish > 0) { game.inv.fish -= 1; eat(NEEDS.fishFood, 0, 0, 0, '+20 food (raw fish)', '#6ab8d8'); game.say('Raw fish. Stew it at the fire next time (C).'); }
  else if (game.inv.meat > 0) { game.inv.meat -= 1; eat(12, 0, 0, 0, '+12 food (raw)', '#d97b8f'); game.say('Raw meat. Cook it at the fire next time (C).'); }
  else {
    game.say('Nothing to eat. Berries, eggs, fish and rabbits all feed you.');
    return false;
  }
  return true;
}

export function drinkWater(game) {
  if (game.inv.water <= 0) {
    game.say(game.world.nearPond(game.player.x, game.player.y)
      ? 'Hold E at Mirror Pond to drink.'
      : 'No water carried. Mirror Pond is south-west.');
    return false;
  }
  game.inv.water -= 1;
  game.thirst = Math.min(NEEDS.thirstMax, game.thirst + NEEDS.drinkRestore);
  game.floater(game.player.x, game.player.y - 56, '+45 thirst', '#4aa8e0');
  game.audio.drink();
  return true;
}

export function healWith(game) {
  const p = game.player;
  if (game.inv.poultice > 0) {
    game.inv.poultice -= 1;
    game.health = Math.min(NEEDS.healthMax, game.health + NEEDS.poulticeHeal);
    game.floater(p.x, p.y - 56, `+${NEEDS.poulticeHeal} health`, '#7ac74f');
  } else if (game.inv.bandage > 0) {
    game.inv.bandage -= 1;
    game.health = Math.min(NEEDS.healthMax, game.health + NEEDS.bandageHeal);
    game.floater(p.x, p.y - 56, `+${NEEDS.bandageHeal} health`, '#7ac74f');
  } else {
    game.say('No bandage. Craft one from fiber (C) — herbs make poultices.');
    return false;
  }
  game.audio.heal();
  return true;
}

/** Bite damage to the player; hide armor halves boar charges and lunges. */
export function hurtPlayer(game, dmg, x, y, heavy = false) {
  const p = game.player;
  let dealt = dmg;
  if (heavy && game.gear.armor) {
    dealt = Math.ceil(dmg / 2);
    game.floater(p.x, p.y - 78, 'Armor halves it!', '#b98a5e');
  }
  game.health -= dealt;
  p.hurtT = 0.4;
  game.floater(p.x, p.y - 56, `-${dealt}`, '#e5534b');
  game.burst(x, y, '#e5534b', 10, 90);
  game.audio.hurt();
  if (game.health <= 0) {
    game.health = 0;
    game.endReason = 'The island claimed another castaway.';
    game.die();
  }
  return dealt;
}
