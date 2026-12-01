// The Cinder Stalker: the boss of ASHFALL v3, hunting on nights 5-7.
// It stalks the edge of the firelight, telegraphs a lunging strike (hit it
// during the telegraph to land a counter crit and stagger it), raids walls
// when ignored, and retreats at dawn. The HUD boss panel always names its
// next move, so the player can plan the counter.
import { BOSS, FIELD } from './config.js';
import { damageWall } from './building.js';
import { hurtPlayer } from './survival-stats.js';

export function makeBoss(x, y, opts = {}) {
  return {
    active: true,
    x, y,
    hp: opts.hp ?? BOSS.hp,
    maxHp: BOSS.hp,
    radius: BOSS.radius,
    speed: BOSS.speed,
    biteCd: 0,
    hurtT: opts.hurt ?? 0,
    phase: opts.phase ?? 1.3,
    state: opts.state ?? 'stalk',
    stateT: opts.stateT ?? 3,
    tx: 0, ty: 0,
    facing: opts.facing ?? (x < FIELD.width / 2 ? 1 : -1),
    staggered: false,
    raidTarget: null,
  };
}

export function spawnBoss(game) {
  const side = Math.random() < 0.5 ? -1 : 1;
  game.boss = makeBoss(side < 0 ? -70 : FIELD.width + 70, 430);
  game.say('The Cinder Stalker prowls the dark! Watch for its telegraph — counter it!');
  game.audio.bossRoar();
  return game.boss;
}

/** The boss panel's "next move" line for the current state. */
export function bossNextMove(game) {
  const boss = game.boss;
  if (!boss || !boss.active) return '';
  if (boss.state === 'telegraph') return 'Lunge telegraphed — counter now!';
  if (boss.state === 'lunge') return 'Lunging! Sidestep!';
  if (boss.state === 'stagger') return 'Staggered — strike freely!';
  if (boss.state === 'raid') return 'Raiding your walls!';
  if (boss.state === 'retreat') return 'Retreats at dawn';
  return 'Stalking firelight';
}

/** A hit landed during the telegraph: triple damage and a stagger. */
export function counterHit(game, baseDamage) {
  const boss = game.boss;
  if (!boss || !boss.active) return false;
  const dmg = baseDamage * BOSS.counterScale;
  boss.hp -= dmg;
  boss.hurtT = 0.35;
  boss.staggered = true;
  boss.state = 'stagger';
  boss.stateT = 1.7;
  game.counters.counter += 1;
  game.floater(boss.x, boss.y - 100, `COUNTER! -${dmg}`, '#ffd23e');
  game.burst(boss.x, boss.y - 24, '#ffd23e', 18, 110);
  game.audio.counter();
  game.say('Counter! The Stalker staggers — press the attack!');
  if (boss.hp <= 0) {
    boss.active = false;
    game.beastsRepelled += 1;
    game.counters.kills += 1;
    game.bonusScore += 150;
    game.floater(boss.x, boss.y - 130, 'CINDER STALKER DRIVEN OFF! +150', '#ffd23e');
    game.addResource('hide', 2, boss.x, boss.y - 30, '+2 hide');
    game.addResource('crystal', 1, boss.x + 20, boss.y - 44, '+1 crystal');
    game.audio.bossDie();
  }
  return true;
}

export function stepBoss(game, dt) {
  const boss = game.boss;
  if (!boss || !boss.active) return;
  const world = game.world;
  const p = game.player;
  if (boss.hurtT > 0) boss.hurtT -= dt;
  if (boss.biteCd > 0) boss.biteCd -= dt;
  boss.phase += dt * 5;

  // Dawn sends it fleeing off the island.
  if (!world.night() && boss.state !== 'retreat') {
    boss.state = 'retreat';
    game.say('Dawn breaks — the Cinder Stalker retreats into the ash.');
  }
  if (boss.state === 'retreat') {
    const dir = boss.x < FIELD.width / 2 ? -1 : 1;
    boss.x += dir * boss.speed * 2.2 * dt;
    boss.facing = dir;
    if (boss.x < -90 || boss.x > FIELD.width + 90) boss.active = false;
    return;
  }

  const dist = Math.hypot(p.x - boss.x, p.y - boss.y);
  const lightD = world.lightAt(boss.x, boss.y);
  const safeR = world.safeRadius(150, game.tonightFireBoost ?? 1);
  boss.stateT -= dt;

  if (boss.state === 'stagger') {
    if (boss.stateT <= 0) { boss.state = 'stalk'; boss.stateT = 2.2; boss.staggered = false; }
    return;
  }

  if (boss.state === 'telegraph') {
    boss.tx = p.x;
    boss.ty = p.y;
    boss.facing = p.x >= boss.x ? 1 : -1;
    if (boss.stateT <= 0) {
      boss.state = 'lunge';
      boss.stateT = 0.7;
      game.audio.bossRoar();
    }
    return;
  }

  if (boss.state === 'lunge') {
    const d = Math.hypot(boss.tx - boss.x, boss.ty - boss.y) || 1;
    boss.x += ((boss.tx - boss.x) / d) * BOSS.lungeSpeed * dt;
    boss.y += ((boss.ty - boss.y) / d) * BOSS.lungeSpeed * 0.7 * dt;
    boss.facing = boss.tx >= boss.x ? 1 : -1;
    if (Math.hypot(p.x - boss.x, p.y - boss.y) < 52 && boss.biteCd <= 0) {
      boss.biteCd = BOSS.biteCd;
      hurtPlayer(game, BOSS.bite, p.x, p.y - 14, true);
    }
    if (boss.stateT <= 0 || d < 24) { boss.state = 'stalk'; boss.stateT = 2.6 + Math.random() * 1.6; }
    return;
  }

  if (boss.state === 'raid') {
    const wall = boss.raidTarget;
    if (!wall || !world.structures.includes(wall)) {
      boss.state = 'stalk';
      boss.stateT = 1.6;
      return;
    }
    const d = Math.hypot(wall.x - boss.x, wall.y - boss.y);
    if (d > 54) {
      boss.x += ((wall.x - boss.x) / d) * boss.speed * 1.25 * dt;
      boss.y += ((wall.y - boss.y) / d) * boss.speed * 0.9 * dt;
      boss.facing = wall.x >= boss.x ? 1 : -1;
    } else if (boss.biteCd <= 0) {
      boss.biteCd = 0.9;
      damageWall(game, wall, 14);
    }
    if (boss.stateT <= 0) { boss.state = 'stalk'; boss.stateT = 2; }
    return;
  }

  // Stalk: circle the firelight, then either telegraph a lunge at the
  // player or slip away to raid a wall the player is not guarding.
  const fire = world.nearestLight(boss.x, boss.y);
  let tx = p.x;
  let ty = p.y;
  if (fire && lightD < safeR * 1.35) {
    const a = Math.atan2(boss.y - fire.y, boss.x - fire.x) + dt * 0.5;
    tx = fire.x + Math.cos(a) * safeR * 1.18;
    ty = fire.y + Math.sin(a) * safeR * 0.72;
  }
  const dx = tx - boss.x;
  const dy = ty - boss.y;
  const d = Math.hypot(dx, dy) || 1;
  boss.x += (dx / d) * boss.speed * dt;
  boss.y += (dy / d) * boss.speed * 0.72 * dt;
  boss.facing = dx >= 0 ? 1 : -1;
  boss.x = Math.max(-80, Math.min(FIELD.width + 80, boss.x));
  boss.y = Math.max(170, Math.min(FIELD.groundY - 8, boss.y));

  if (boss.stateT <= 0) {
    const walls = world.structures.filter((s) => s.kind === 'spikes' || s.kind === 'palisade');
    if (walls.length && Math.random() < 0.38) {
      boss.raidTarget = walls[Math.floor(Math.random() * walls.length)];
      boss.state = 'raid';
      boss.stateT = 7;
      game.say('The Stalker is raiding your walls!');
    } else if (dist < 420) {
      boss.state = 'telegraph';
      boss.stateT = BOSS.telegraphTime;
      boss.tx = p.x;
      boss.ty = p.y;
      game.audio.bossTelegraph();
    } else {
      boss.stateT = 1.2;
    }
  }
}
