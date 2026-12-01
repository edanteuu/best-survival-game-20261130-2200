// Beast behaviour for ASHFALL v3: six night hunters with six answers.
// Ash-wolves circle the fire in packs; ember boars paw the ground, telegraph
// and charge (sidestep!); night bats swoop over walls; mire wisps drift in
// to drink your warmth and flee lantern light; thorn lynxes dart in to steal
// food and fear firelight; cinder hounds run fast in packs but will not
// enter firelight at all. Snare traps hold the first ground beast that
// steps in. The player's melee swing and bow arrows also live here.
import { BEASTS, FIELD, NEEDS, PLAYER, WORLD } from './config.js';
import { KIND_BEACON } from './world-zones.js';
import { beastKeepAway } from './weather.js';
import { hurtPlayer, spendStamina } from './survival-stats.js';
import { damageWall } from './building.js';
import { counterHit } from './boss-stalker.js';

export function makeBeast(type, x, y, opts = {}) {
  const spec = BEASTS[type];
  return {
    type, x, y,
    hp: opts.hp ?? spec.hp,
    maxHp: spec.hp,
    speed: spec.speed * (opts.speedScale ?? (0.9 + Math.random() * 0.25)),
    biteCd: 0,
    hurtT: opts.hurt ?? 0,
    phase: opts.phase ?? Math.random() * Math.PI * 2,
    state: opts.state ?? 'hunt',
    stateT: opts.stateT ?? 0,
    tx: 0, ty: 0,
    facing: opts.facing ?? (x < FIELD.width / 2 ? 1 : -1),
    stole: false,
  };
}

export function spawnNightBeasts(game, extraWolves = 0) {
  const world = game.world;
  const night = Math.min(world.day, 7);
  const plan = { ...(BEASTS.perNight[night - 1] ?? BEASTS.perNight[0]) };
  plan.wolf += extraWolves;
  const add = (type) => {
    const side = Math.random() < 0.5 ? -1 : 1;
    game.beasts.push(makeBeast(type,
      side < 0 ? -50 : FIELD.width + 50,
      type === 'bat' || type === 'wisp' ? 300 : 230 + Math.random() * (FIELD.groundY - 280)));
  };
  for (let i = 0; i < plan.wolf; i += 1) add('wolf');
  for (let i = 0; i < plan.boar; i += 1) add('boar');
  for (let i = 0; i < plan.bat; i += 1) add('bat');
  for (let i = 0; i < plan.wisp; i += 1) add('wisp');
  for (let i = 0; i < plan.lynx; i += 1) add('lynx');
  for (let i = 0; i < plan.hound; i += 1) add('hound');
  const parts = [];
  if (plan.wolf) parts.push(`${plan.wolf} ash-wolves`);
  if (plan.boar) parts.push(`${plan.boar} ember boar${plan.boar > 1 ? 's' : ''}`);
  if (plan.bat) parts.push(`${plan.bat} night bat${plan.bat > 1 ? 's' : ''}`);
  if (plan.wisp) parts.push(`${plan.wisp} mire wisp${plan.wisp > 1 ? 's' : ''}`);
  if (plan.lynx) parts.push(`${plan.lynx} thorn lynx${plan.lynx > 1 ? 'es' : ''}`);
  if (plan.hound) parts.push(`${plan.hound} cinder hounds`);
  game.say(`Night ${world.day}: ${parts.join(' · ')}. Stay in the light!`);
  game.audio.growl();
  return plan;
}

/** Tonight's beast forecast, shown on the HUD before dark. */
export function tonightForecast(game) {
  const night = Math.min(game.world.day, 7);
  const plan = BEASTS.perNight[night - 1] ?? BEASTS.perNight[0];
  const labels = { wolf: 'wolves', boar: 'boars', bat: 'bats', wisp: 'wisps', lynx: 'lynxes', hound: 'hounds' };
  return Object.entries(plan).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${labels[k]}`).join(' · ');
}

export function spawnRabbits(game) {
  game.rabbits = [];
  for (let i = 0; i < WORLD.rabbits; i += 1) {
    game.rabbits.push({
      x: 140 + Math.random() * (FIELD.width - 280),
      y: 260 + Math.random() * (FIELD.groundY - 320),
      hopT: Math.random() * 1.4,
      dir: Math.random() < 0.5 ? -1 : 1,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function dropLoot(game, b) {
  const spec = BEASTS[b.type];
  if (b.type === 'boar') {
    game.addResource('meat', 2, b.x, b.y - 20, '+2 meat');
    game.addResource('hide', 1, b.x + 18, b.y - 34, '+1 hide');
  } else if (spec.hideChance && Math.random() < spec.hideChance) {
    game.addResource('hide', 1, b.x, b.y - 20, '+1 hide');
  }
}

export function damageBeast(game, b, dmg, knockDir = 0) {
  const spec = BEASTS[b.type];
  b.hp -= dmg;
  b.hurtT = 0.3;
  if (knockDir) b.x += knockDir * 24;
  game.floater(b.x, b.y - 44, `-${dmg}`, '#ffffff');
  game.burst(b.x, b.y - 12, '#ff6b5e', 9, 85);
  if (b.hp <= 0) {
    game.beastsRepelled += 1;
    game.counters.kills += 1;
    game.floater(b.x, b.y - 70, `${spec.label} driven off!`, '#ffd23e');
    dropLoot(game, b);
    game.audio.beastDie();
    return true;
  }
  return false;
}

export function playerDamage(game) {
  return PLAYER.attackDamage + (game.gear.axe ? 18 : 0) + (game.gear.spear ? 6 : 0);
}

export function playerReach(game) {
  return PLAYER.attackRange + (game.gear.spear ? 36 : 0);
}

/** Melee swing: hits every beast (and the boss) in the facing arc. */
export function playerMeleeAttack(game) {
  const p = game.player;
  if (p.attackCd > 0) return false;
  if (!spendStamina(game, NEEDS.staminaAttackCost)) return false;
  p.attackCd = PLAYER.attackCooldown;
  p.swing = 0.25;
  game.audio.chop();
  const reach = playerReach(game);
  const mx = p.x + p.facing * reach;
  const my = p.y - 14;
  const dmg = playerDamage(game);
  let hit = false;
  for (const b of game.beasts) {
    const spec = BEASTS[b.type];
    if (Math.hypot(b.x - mx, b.y - my) < 52 + spec.radius * 0.4) {
      damageBeast(game, b, dmg, p.facing);
      hit = true;
    }
  }
  game.beasts = game.beasts.filter((b) => b.hp > 0);
  if (game.boss && game.boss.active) {
    const boss = game.boss;
    if (Math.hypot(boss.x - mx, boss.y - my) < 60 + boss.radius * 0.5) {
      hit = true;
      if (boss.state === 'telegraph') counterHit(game, dmg);
      else damageBoss(game, dmg, p.facing);
    }
  }
  for (const r of game.rabbits) {
    if (Math.hypot(r.x - mx, r.y - my) < 46) {
      r.dead = true;
      game.addResource('meat', 1, r.x, r.y - 16, '+1 meat');
      if (Math.random() < WORLD.rabbitHideChance) game.addResource('hide', 1, r.x + 14, r.y - 28, '+1 hide');
      game.burst(r.x, r.y - 8, '#d97b8f', 8, 60);
      hit = true;
      game.audio.gather();
    }
  }
  game.rabbits = game.rabbits.filter((r) => !r.dead);
  if (!hit) game.burst(mx, my - 6, '#d8d2c0', 4, 40);
  return hit;
}

export function damageBoss(game, dmg, knockDir = 0) {
  const boss = game.boss;
  if (!boss || !boss.active) return false;
  boss.hp -= dmg;
  boss.hurtT = 0.3;
  if (knockDir) boss.x += knockDir * 10;
  game.floater(boss.x, boss.y - 84, `-${dmg}`, '#ffffff');
  game.burst(boss.x, boss.y - 20, '#ff6b5e', 10, 90);
  if (boss.hp <= 0) {
    boss.active = false;
    game.beastsRepelled += 1;
    game.counters.kills += 1;
    game.bonusScore += 150;
    game.floater(boss.x, boss.y - 110, 'CINDER STALKER DRIVEN OFF! +150', '#ffd23e');
    game.addResource('hide', 2, boss.x, boss.y - 30, '+2 hide');
    game.addResource('crystal', 1, boss.x + 20, boss.y - 44, '+1 crystal');
    game.say('The Cinder Stalker flees into the ash! The night is yours.');
    game.audio.bossDie();
    return true;
  }
  return false;
}

/** Bow shot toward a point (mouse aim, or straight ahead with G). */
export function playerBowShot(game, aimX, aimY) {
  const p = game.player;
  if (!game.gear.bow) {
    game.say('No bow. Craft one at a workbench (C).');
    return false;
  }
  if ((game.inv.arrows ?? 0) <= 0) {
    game.say('No arrows. Craft Arrows x5 (C).');
    return false;
  }
  if (p.bowCd > 0) return false;
  if (!spendStamina(game, NEEDS.staminaBowCost)) return false;
  p.bowCd = PLAYER.bowCooldown;
  p.swing = 0.18;
  game.inv.arrows -= 1;
  const tx = aimX ?? p.x + p.facing * 300;
  const ty = aimY ?? p.y - 20;
  const dx = tx - p.x;
  const dy = (ty - (p.y - 24)) * 1.4;
  const d = Math.hypot(dx, dy) || 1;
  if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
  game.projectiles.push({
    x: p.x + p.facing * 16, y: p.y - 30,
    vx: (dx / d) * PLAYER.arrowSpeed, vy: (dy / d) * PLAYER.arrowSpeed,
    life: 0.9,
  });
  game.audio.bow();
  return true;
}

export function stepProjectiles(game, dt) {
  for (const a of game.projectiles) {
    a.life -= dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.vy += 120 * dt;
    for (const b of game.beasts) {
      if (Math.hypot(b.x - a.x, b.y - 14 - a.y) < 30) {
        damageBeast(game, b, PLAYER.bowDamage, Math.sign(a.vx));
        a.life = 0;
        break;
      }
    }
    if (a.life > 0 && game.boss && game.boss.active) {
      const boss = game.boss;
      if (Math.hypot(boss.x - a.x, boss.y - 24 - a.y) < 48) {
        if (boss.state === 'telegraph') counterHit(game, PLAYER.bowDamage);
        else damageBoss(game, PLAYER.bowDamage, Math.sign(a.vx));
        a.life = 0;
      }
    }
    if (a.y > FIELD.groundY - 4) a.life = 0;
  }
  game.beasts = game.beasts.filter((b) => b.hp > 0);
  game.projectiles = game.projectiles.filter((a) => a.life > 0);
}

function stealFood(game, b) {
  const foods = ['meal', 'stew', 'jerky', 'jam', 'berry', 'fish', 'meat', 'egg'];
  for (const key of foods) {
    if ((game.inv[key] ?? 0) > 0) {
      game.inv[key] -= 1;
      b.stole = true;
      game.floater(b.x, b.y - 52, `Lynx stole your ${key}!`, '#f2a93b');
      game.say('The thorn lynx snatched your food and fled!');
      return true;
    }
  }
  return false;
}

export function stepBeast(game, b, dt) {
  const world = game.world;
  const p = game.player;
  const spec = BEASTS[b.type];
  if (b.hurtT > 0) b.hurtT -= dt;
  if (b.biteCd > 0) b.biteCd -= dt;
  b.phase += dt * 6;

  // Snare traps: the first ground beast to step in is held.
  if (b.type !== 'bat' && b.type !== 'wisp' && b.state !== 'trapped') {
    const trap = world.traps.find((t) => t.armed && Math.hypot(b.x - t.x, b.y - t.y) < 30);
    if (trap) {
      trap.armed = false;
      world.traps = world.traps.filter((t) => t !== trap);
      b.state = 'trapped';
      b.stateT = WORLD.trapHoldTime;
      game.counters.traps += 1;
      game.floater(b.x, b.y - 64, 'TRAPPED!', '#7ac74f');
      game.burst(b.x, b.y - 8, '#7ac74f', 10, 60);
      game.audio.trap();
      game.say(`Snare! The ${spec.label.toLowerCase()} is held — strike now!`);
    }
  }
  if (b.state === 'trapped') {
    b.stateT -= dt;
    if (b.stateT <= 0) b.state = 'hunt';
    return;
  }

  const keepAway = beastKeepAway(world);
  const boost = game.tonightFireBoost ?? 1;
  const lightD = world.lightAt(b.x, b.y);
  const playerLight = game.gear.lantern ? 185 : game.gear.torch ? 115 : 0;
  const distToPlayer = Math.hypot(p.x - b.x, p.y - b.y);
  const safeR = world.safeRadius(keepAway, boost) * (b.type === 'bat' ? 0.62 : 1);
  const inBuiltLight = lightD < safeR;
  const inPlayerLight = playerLight > 0 && distToPlayer < playerLight;

  // Walls block ground beasts; bats and wisps pass over.
  if (b.type !== 'bat' && b.type !== 'wisp') {
    const wall = world.wallNear(b.x, b.y, 52);
    if (wall) {
      if (b.biteCd <= 0) {
        b.biteCd = spec.biteCd;
        damageWall(game, wall, b.type === 'boar' ? 16 : b.type === 'hound' ? 10 : 8);
      }
      return;
    }
  }

  let tx = p.x;
  let ty = p.y;

  if (b.type === 'wisp') {
    // Wisps drink warmth up close and flee lantern light outright.
    if (game.gear.lantern && distToPlayer < 210) {
      tx = b.x + (b.x - p.x);
      ty = b.y + (b.y - p.y) - 40;
      b.state = 'flee';
    } else if (inBuiltLight) {
      const fire = world.nearestLight(b.x, b.y);
      if (fire) { tx = b.x + (b.x - fire.x); ty = b.y - 30; }
      b.state = 'flee';
    } else {
      b.state = 'hunt';
      tx = p.x + Math.sin(b.phase * 0.8) * 30;
      ty = p.y - 30 + Math.sin(b.phase * 1.3) * 12;
    }
  }

  if (b.type === 'lynx') {
    // Lynxes fear firelight more than hunger; in mist they grow bold.
    const bold = world.weatherKey === 'mist' ? 0.7 : 1;
    if (b.stole) {
      tx = b.x < FIELD.width / 2 ? -80 : FIELD.width + 80;
      ty = b.y;
      if (b.x < -60 || b.x > FIELD.width + 60) b.hp = 0; // escaped with the food
    } else if (inBuiltLight || inPlayerLight) {
      const fire = world.nearestLight(b.x, b.y);
      if (fire) {
        const a = Math.atan2(b.y - fire.y, b.x - fire.x) + dt * 0.8;
        tx = fire.x + Math.cos(a) * safeR * 1.25 * bold;
        ty = fire.y + Math.sin(a) * safeR * 0.75 * bold;
      }
    } else if (distToPlayer < 44 && b.biteCd <= 0) {
      b.biteCd = spec.biteCd;
      if (!stealFood(game, b)) hurtPlayer(game, spec.bite, p.x, p.y - 14);
    }
  }

  if (b.type === 'boar') {
    // Stalk, telegraph, charge: sidestep the charge and it misses.
    b.stateT -= dt;
    if (b.state === 'hunt') {
      if (distToPlayer < 280 && !inBuiltLight) { b.state = 'telegraph'; b.stateT = 0.6; b.tx = p.x; b.ty = p.y; }
    } else if (b.state === 'telegraph') {
      b.tx = p.x; b.ty = p.y;
      if (b.stateT <= 0) { b.state = 'charge'; b.stateT = 0.75; game.audio.boarCharge(); }
      return;
    } else if (b.state === 'charge') {
      tx = b.tx; ty = b.ty;
      const d = Math.hypot(tx - b.x, ty - b.y) || 1;
      b.x += ((tx - b.x) / d) * spec.chargeSpeed * dt;
      b.y += ((ty - b.y) / d) * spec.chargeSpeed * 0.7 * dt;
      b.facing = tx >= b.x ? 1 : -1;
      if (d < 46 && b.biteCd <= 0) {
        b.biteCd = spec.biteCd;
        hurtPlayer(game, spec.bite, p.x, p.y - 14, true);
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
      if (b.stateT <= 0 && !inBuiltLight) { b.state = 'swoop'; b.stateT = 0.55; b.tx = p.x; b.ty = p.y - 10; }
    } else if (b.state === 'swoop') {
      tx = b.tx; ty = b.ty;
      if (b.stateT <= 0) { b.state = 'hunt'; b.stateT = 1.6 + Math.random(); }
    }
  }

  if (b.type === 'hound') {
    // Hounds will not enter firelight: they race the edge and wait.
    if (inBuiltLight || inPlayerLight) {
      const fire = world.nearestLight(b.x, b.y);
      const cx = fire ? fire.x : p.x;
      const cy = fire ? fire.y : p.y;
      const a = Math.atan2(b.y - cy, b.x - cx) + dt * 1.1;
      tx = cx + Math.cos(a) * safeR * 1.08;
      ty = cy + Math.sin(a) * safeR * 0.66;
    }
  }

  if (b.type === 'wolf' && inBuiltLight) {
    // Circle the light instead of charging through it.
    const fire = world.nearestLight(b.x, b.y);
    if (fire) {
      const a = Math.atan2(b.y - fire.y, b.x - fire.x) + dt * 0.55;
      tx = fire.x + Math.cos(a) * safeR;
      ty = fire.y + Math.sin(a) * safeR * 0.6;
    }
  }
  if ((b.type === 'wolf' || b.type === 'boar') && inPlayerLight && b.state === 'hunt') {
    // A carried torch or lantern keeps hunters at arm's length.
    tx = b.x + (b.x - p.x) * 0.4;
    ty = b.y + (b.y - p.y) * 0.4;
  }

  const dx = tx - b.x;
  const dy = ty - b.y;
  const d = Math.hypot(dx, dy) || 1;
  const spd = b.type === 'bat' && b.state === 'swoop' ? spec.speed * 1.7
    : b.type === 'wisp' && b.state === 'flee' ? spec.speed * 1.6
      : b.speed;
  b.x += (dx / d) * spd * dt;
  b.y += (dy / d) * spd * 0.72 * dt;
  b.facing = dx >= 0 ? 1 : -1;
  b.x = Math.max(-80, Math.min(FIELD.width + 80, b.x));
  b.y = Math.max(150, Math.min(FIELD.groundY - 6, b.y));

  const biteRange = b.type === 'bat' ? 40 : 46;
  if (b.type !== 'wisp' && b.type !== 'lynx'
    && Math.hypot(p.x - b.x, p.y - b.y) < biteRange && b.biteCd <= 0 && b.state !== 'telegraph') {
    b.biteCd = spec.biteCd;
    hurtPlayer(game, spec.bite, p.x, p.y - 14);
  }
}

export function stepBeasts(game, dt) {
  for (const b of game.beasts) {
    stepBeast(game, b, dt);
    if (game.screen !== 'play') return;
  }
  game.beasts = game.beasts.filter((b) => b.hp > 0);
}

export function stepRabbits(game, dt) {
  const p = game.player;
  for (const r of game.rabbits) {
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
}
