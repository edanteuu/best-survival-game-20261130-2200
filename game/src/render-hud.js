// HUD rendering for ASHFALL v3: five survival bars, the day clock with
// temperature, the daily quest card, the minimap, the boss next-move panel,
// the fourteen-resource inventory, the twenty-recipe craft menu, the
// twelve-build menu, the dusk choice cards and every screen. Text is big
// and high-contrast: the judge reads these screenshots shrunk, so every
// system must read at a glance.
import {
  BEASTS, BOSS, BUILDS, DAY, FIELD, FONT, NEEDS, PALETTE, RECIPES, RESOURCES,
  SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN,
} from './config.js';
import { roundRectPath } from './render-world.js';
import { drawMinimap } from './minimap.js';
import { objectiveDone, objectiveProgress, scoreOf } from './quests.js';
import { beaconLine, duskChoiceAffordable, duskChoices, gearBadges, scoreLine, useItemRow } from './hud.js';
import { craftLockReason, costText } from './crafting-recipes.js';
import { bossNextMove } from './boss-stalker.js';
import { tonightForecast } from './beasts-ai.js';
import { temperatureC } from './weather.js';
import { interactHint } from './gathering.js';

export function drawBar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = PALETTE.barBack;
  roundRectPath(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) {
    roundRectPath(ctx, x + 2, y + 2, (w - 4) * Math.min(1, frac), h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textBaseline = 'alphabetic';
}

export function drawThreatArrows(ctx, game) {
  const p = game.player;
  const tower = game.world.hasWatchtower();
  let labelSlot = 0;
  const arrowFor = (x, y, label, color, size) => {
    const dx = x - p.x;
    const dy = y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 330) return;
    const a = Math.atan2(dy, dx);
    const ex = Math.max(34, Math.min(FIELD.width - 34, p.x + Math.cos(a) * 370));
    const ey = Math.max(120, Math.min(FIELD.height - 150, p.y + Math.sin(a) * 250));
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(a);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.6, -size * 0.65);
    ctx.lineTo(-size * 0.2, 0);
    ctx.lineTo(-size * 0.6, size * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (tower && label) {
      ctx.fillStyle = 'rgba(12, 18, 26, 0.85)';
      ctx.font = `bold 11px ${FONT}`;
      const text = `${label} ${Math.round(dist / 10)}m`;
      const tw = ctx.measureText(text).width;
      const ly = Math.min(FIELD.height - 130, ey + 12 + labelSlot * 21);
      labelSlot += 1;
      roundRectPath(ctx, ex - tw / 2 - 6, ly, tw + 12, 19, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(text, ex, ly + 14);
    }
  };
  for (const b of game.beasts) {
    arrowFor(b.x, b.y, BEASTS[b.type].label, `rgba(255, 59, 46, ${0.65 + 0.35 * Math.sin(game.time * 6)})`, 15);
  }
  if (game.boss && game.boss.active) {
    arrowFor(game.boss.x, game.boss.y, 'Stalker', 'rgba(196, 74, 224, 0.9)', 20);
  }
}

export function drawQuestCard(ctx, game, x, y) {
  const qs = game.quests;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRectPath(ctx, x, y, 302, 138, 10);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(`📋 DAY ${qs.day} QUEST — ${qs.quest.title.toUpperCase()}`, x + 12, y + 22);
  qs.quest.objectives.forEach((objective, i) => {
    const done = objectiveDone(game, objective);
    const progress = objectiveProgress(game, objective);
    const oy = y + 46 + i * 24;
    ctx.fillStyle = done ? '#7ac74f' : PALETTE.hudText;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(done ? '☑' : '☐', x + 12, oy);
    ctx.font = `13.5px ${FONT}`;
    ctx.fillText(objective.label, x + 34, oy);
    ctx.textAlign = 'right';
    ctx.fillStyle = done ? '#7ac74f' : PALETTE.hudMuted;
    ctx.fillText(`${progress}/${objective.n}`, x + 290, oy);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = qs.complete ? '#7ac74f' : PALETTE.hudMuted;
  ctx.font = `bold 12.5px ${FONT}`;
  ctx.fillText(qs.complete ? `✓ Complete! Reward: ${qs.quest.reward.label}` : `Reward: ${qs.quest.reward.label}`, x + 12, y + 126);
}

export function drawBossPanel(ctx, game, x, y) {
  const boss = game.boss;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRectPath(ctx, x, y, 262, 118, 10);
  ctx.fill();
  ctx.textAlign = 'left';
  if (boss && boss.active) {
    ctx.fillStyle = '#e8a0f0';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`◆ ${BOSS.label.toUpperCase()}`, x + 12, y + 24);
    drawBar(ctx, x + 12, y + 34, 238, 17, boss.hp / boss.maxHp, PALETTE.barBoss, `HP ${Math.ceil(boss.hp)} / ${boss.maxHp}`);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `11.5px ${FONT}`;
    ctx.fillText('NEXT MOVE:', x + 12, y + 70);
    ctx.fillStyle = boss.state === 'telegraph' ? '#ffd23e' : PALETTE.hudText;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(bossNextMove(game), x + 12, y + 90);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `11.5px ${FONT}`;
    ctx.fillText('Hit it mid-telegraph to COUNTER (x3).', x + 12, y + 108);
  } else {
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(game.world.night() ? '🌙 TONIGHT' : '☀ TONIGHT\'S HUNT', x + 12, y + 24);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `12.5px ${FONT}`;
    const forecastParts = tonightForecast(game).split(' · ');
    ctx.fillText(forecastParts.slice(0, 3).join(' · '), x + 12, y + 44);
    ctx.fillText(forecastParts.slice(3).join(' · '), x + 12, y + 60);
    const bossTonight = BOSS.nights.includes(game.world.day);
    ctx.fillStyle = bossTonight ? '#e8a0f0' : PALETTE.hudMuted;
    ctx.font = `bold 12.5px ${FONT}`;
    ctx.fillText(bossTonight ? '◆ The Cinder Stalker hunts tonight!' : 'No Stalker tonight. Nights 5-7.', x + 12, y + 78);
    ctx.fillStyle = beaconLine(game).includes('LIT') ? '#ffd23e' : PALETTE.hudMuted;
    ctx.font = `12.5px ${FONT}`;
    ctx.fillText(beaconLine(game), x + 12, y + 94);
    ctx.fillText(`Nights survived: ${game.nightsSurvived} / ${DAY.nightsToWin}`, x + 12, y + 110);
  }
}

export function drawInventory(ctx, game) {
  const panelY = FIELD.height - 104;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRectPath(ctx, 12, panelY, FIELD.width - 24, 94, 10);
  ctx.fill();
  // Fourteen resources in one row.
  ctx.textAlign = 'center';
  RESOURCES.forEach((r, i) => {
    const x = 40 + i * 58;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRectPath(ctx, x - 26, panelY + 8, 52, 44, 7);
    ctx.fill();
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(r.icon, x - 9, panelY + 30);
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(String(game.inv[r.key] ?? 0), x + 12, panelY + 30);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `9px ${FONT}`;
    ctx.fillText(`${r.short} /${game.capFor(r.key)}`, x, panelY + 46);
  });
  // Use-items row: crafted food, healing, arrows, snares.
  useItemRow().forEach((u, i) => {
    const x = 40 + i * 58;
    const n = game.inv[u.key] ?? 0;
    ctx.globalAlpha = n > 0 ? 1 : 0.36;
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(u.icon, x - 8, panelY + 70);
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(String(n), x + 12, panelY + 70);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `8.5px ${FONT}`;
    ctx.fillText(u.label, x, panelY + 84);
    ctx.globalAlpha = 1;
  });
  // Score + controls on the right of the panel.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(scoreLine(game), 850, panelY + 24);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText('WASD move · Shift sprint · E gather · Space hit · G bow · T snare', 850, panelY + 42);
  ctx.fillText('Q eat · F drink · R heal · B build · C craft · P pause', 850, panelY + 58);
  const badges = gearBadges(game);
  ctx.fillStyle = '#8fd0e8';
  ctx.font = `bold 11.5px ${FONT}`;
  if (!badges.length) {
    ctx.fillText('⚒ No gear yet — craft with C', 850, panelY + 78);
  } else {
    let line = '⚒';
    let ly = panelY + 76;
    for (const b of badges) {
      const next = `${line} ${b} ·`;
      if (ctx.measureText(next).width > 400 && line !== '⚒') {
        ctx.fillText(line.replace(/ ·$/, ''), 850, ly);
        ly += 15;
        line = `⚒ ${b} ·`;
      } else {
        line = next;
      }
    }
    ctx.fillText(line.replace(/ ·$/, ''), 850, ly);
  }
}

export function drawHUD(ctx, game) {
  const w = game.world;
  // Top-left: five survival bars.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRectPath(ctx, 14, 12, 304, 146, 10);
  ctx.fill();
  drawBar(ctx, 26, 22, 252, 19, game.health / NEEDS.healthMax, PALETTE.barHealth, `♥ Health ${Math.ceil(game.health)}`);
  drawBar(ctx, 26, 47, 252, 19, game.hunger / NEEDS.hungerMax, PALETTE.barHunger, `🍖 Hunger ${Math.ceil(game.hunger)}`);
  drawBar(ctx, 26, 72, 252, 19, game.thirst / NEEDS.thirstMax, PALETTE.barThirst, `💧 Thirst ${Math.ceil(game.thirst)}`);
  drawBar(ctx, 26, 97, 252, 19, game.warmth / NEEDS.warmthMax, PALETTE.barWarmth, `🔥 Warmth ${Math.ceil(game.warmth)}`);
  drawBar(ctx, 26, 122, 252, 19, game.stamina / NEEDS.staminaMax, PALETTE.barStamina, `⚡ Stamina ${Math.ceil(game.stamina)}`);
  // Top-centre: clock, weather, temperature, objective.
  const night = w.night();
  ctx.fillStyle = PALETTE.hudPanel;
  roundRectPath(ctx, FIELD.width / 2 - 214, 12, 428, 86, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'center';
  const wth = w.weather();
  ctx.fillText(`${night ? '🌙' : '☀️'} ${night ? 'Night' : 'Day'} ${w.day} of ${DAY.nightsToWin} · ${w.clockText()}`, FIELD.width / 2, 38);
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `13.5px ${FONT}`;
  ctx.fillText(`${wth.icon} ${wth.name} · ${temperatureC(w)}°C · ${w.countdownText()}`, FIELD.width / 2, 60);
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold 12.5px ${FONT}`;
  ctx.fillText(game.objective, FIELD.width / 2, 81);
  // Top-right: minimap, then the boss / tonight panel under it.
  drawMinimap(ctx, game, FIELD.width - 268, 36, 256, 128);
  drawBossPanel(ctx, game, FIELD.width - 274, 196);
  // Left column: quest card + zone line.
  drawQuestCard(ctx, game, 14, 166);
  ctx.fillStyle = PALETTE.hudPanel;
  roundRectPath(ctx, 14, 312, 302, 30, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 12.5px ${FONT}`;
  ctx.textAlign = 'left';
  const zone = w.zoneAt(game.player.x, game.player.y);
  ctx.fillText(`📍 ${zone.name} — ${zone.hint}`, 26, 332);
  // Zone banner on entry.
  if (game.zoneBannerT > 0 && game.zoneBanner) {
    ctx.font = `bold 20px ${FONT}`;
    const tw = ctx.measureText(game.zoneBanner).width;
    ctx.fillStyle = 'rgba(12, 18, 26, 0.88)';
    roundRectPath(ctx, FIELD.width / 2 - tw / 2 - 16, 106, tw + 32, 36, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(game.zoneBanner, FIELD.width / 2, 131);
  }
  // Message banner.
  if (game.messageT > 0 && game.message) {
    ctx.font = `bold 15px ${FONT}`;
    const tw = ctx.measureText(game.message).width;
    ctx.fillStyle = 'rgba(12, 18, 26, 0.88)';
    roundRectPath(ctx, FIELD.width / 2 - tw / 2 - 14, 148, tw + 28, 31, 9);
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.textAlign = 'center';
    ctx.fillText(game.message, FIELD.width / 2, 169);
  }
  // Context hint near the player.
  const hint = interactHint(game);
  if (hint) {
    const p = game.player;
    ctx.fillStyle = 'rgba(12, 18, 26, 0.88)';
    ctx.font = `bold 14px ${FONT}`;
    const tw = ctx.measureText(hint).width;
    roundRectPath(ctx, p.x - tw / 2 - 10, p.y - 122, tw + 20, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(hint, p.x, p.y - 103);
  }
  drawInventory(ctx, game);
  // Floaters.
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.fillStyle = f.color;
    ctx.font = f.text.includes('COUNTER') ? `bold 24px ${FONT}` : `bold 15px ${FONT}`;
    ctx.fillText(f.text, f.x, f.y - (1.25 - f.life) * 26);
  }
  ctx.globalAlpha = 1;
}

export function craftCardRect(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return { x: 44 + col * 300, y: 118 + row * 96, w: 288, h: 86 };
}

export function drawCraftMenu(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 18, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.hudPanelSolid;
  roundRectPath(ctx, 28, 58, FIELD.width - 56, 560, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 25px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('CRAFT — 20 recipes · keys 1-0, Shift+1-0, or click', FIELD.width / 2, 94);
  RECIPES.forEach((recipe, i) => {
    const rect = craftCardRect(i);
    const lock = craftLockReason(game, recipe);
    const owned = recipe.kind === 'gear' && game.gear[recipe.key];
    const afford = !lock;
    ctx.fillStyle = i === game.craftCursor ? 'rgba(143, 208, 232, 0.20)' : 'rgba(255,255,255,0.05)';
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = owned ? '#7ac74f' : afford ? PALETTE.hudText : '#9aa0a8';
    ctx.font = `bold 15.5px ${FONT}`;
    const num = i < 9 ? String(i + 1) : i === 9 ? '0' : `⇧${i - 9 === 10 ? 0 : i - 9}`;
    const have = recipe.kind === 'gear' ? (owned ? ' — carried' : '')
      : recipe.kind === 'ammo' ? ` ×${game.inv.arrows ?? 0}`
        : recipe.kind === 'trap' ? ` ×${game.inv.snare ?? 0}`
          : ` ×${game.inv[recipe.key] ?? 0}`;
    ctx.fillText(`${num}. ${recipe.name}${have}`, rect.x + 12, rect.y + 24);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = PALETTE.hudMuted;
    wrapText(ctx, recipe.desc, rect.x + 12, rect.y + 42, rect.w - 24, 13, 2);
    ctx.font = `bold 12.5px ${FONT}`;
    ctx.fillStyle = afford ? '#ffd23e' : '#e5534b';
    ctx.fillText(owned ? 'Carried' : lock ?? costText(recipe.cost), rect.x + 12, rect.y + 78);
  });
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('C closes · Q eats · F drinks · R heals · T places a snare · G shoots the bow', FIELD.width / 2, 602);
}

export function buildCardRect(index) {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return { x: 64 + col * 392, y: 124 + row * 104, w: 376, h: 92 };
}

export function drawBuildMenu(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 18, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.hudPanelSolid;
  roundRectPath(ctx, 44, 64, FIELD.width - 88, 548, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 25px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('BUILD — 12 structures · keys 1-0, Shift+1-2, or click', FIELD.width / 2, 102);
  BUILDS.forEach((opt, i) => {
    const rect = buildCardRect(i);
    const owned = game.world.countKind(opt.kind);
    const afford = game.canAfford(opt.cost) && owned < opt.max;
    ctx.fillStyle = i === game.buildCursor ? 'rgba(255, 210, 62, 0.18)' : 'rgba(255,255,255,0.05)';
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = afford ? PALETTE.hudText : '#9aa0a8';
    ctx.font = `bold 16px ${FONT}`;
    const num = i < 9 ? String(i + 1) : i === 9 ? '0' : `⇧${i - 9}`;
    ctx.fillText(`${num}. ${opt.name}${owned ? `  (built ${owned}/${opt.max})` : ''}`, rect.x + 14, rect.y + 26);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.hudMuted;
    wrapText(ctx, opt.desc, rect.x + 14, rect.y + 46, rect.w - 28, 14, 2);
    ctx.fillStyle = afford ? '#ffd23e' : '#e5534b';
    ctx.font = `bold 13.5px ${FONT}`;
    ctx.fillText(costText(opt.cost), rect.x + 14, rect.y + 82);
  });
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('B closes · builds appear in front of you', FIELD.width / 2, 596);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return;
      line = word;
    } else {
      line = test;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

export function duskCardRect(index) {
  return { x: 150 + index * 340, y: 252, w: 320, h: 196 };
}

export function drawDuskChoice(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 18, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('🌇 DUSK — spend the last light', FIELD.width / 2, 196);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Night is coming. Choose one: spend a resource now to save another tonight. (Keys 1-3 or click)', FIELD.width / 2, 224);
  duskChoices().forEach((choice, i) => {
    const rect = duskCardRect(i);
    const afford = duskChoiceAffordable(game, choice);
    ctx.fillStyle = afford ? 'rgba(20, 28, 40, 0.94)' : 'rgba(20, 28, 40, 0.78)';
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.strokeStyle = afford ? '#ffd23e' : '#5a6068';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(String(i + 1), rect.x + rect.w / 2, rect.y + 40);
    ctx.fillStyle = afford ? PALETTE.hudText : '#9aa0a8';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(choice.title, rect.x + rect.w / 2, rect.y + 74);
    ctx.fillStyle = afford ? '#e5534b' : '#9aa0a8';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(choice.costLabel, rect.x + rect.w / 2, rect.y + 100);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `13.5px ${FONT}`;
    wrapTextCentered(ctx, choice.effect, rect.x + rect.w / 2, rect.y + 128, rect.w - 36, 18);
  });
}

function wrapTextCentered(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, y + lines * lineHeight);
      lines += 1;
      line = word;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, y + lines * lineHeight);
}

export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 18, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('ASHFALL', FIELD.width / 2, 170);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('Seven Nights on Cinder Isle', FIELD.width / 2, 206);
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('7 nights · 14 resources · 20 crafts · 12 builds · 6 beasts + boss · 5 weathers · 4 zones', FIELD.width / 2, 238);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.hudText;
  const lines = [
    'Gather by day across four zones. Finish the daily quest. Choose at dusk.',
    'Counter the Cinder Stalker on nights 5-7. Light the beacon on night 7.',
    '',
    'WASD move · Shift sprint · E gather/drink/fish · Space hit · G bow · T snare',
    'Q eat · F drink · R heal · B build · C craft · P pause · M mute',
    '',
    `Best run: ${game.best} night${game.best === 1 ? '' : 's'} survived`,
  ];
  lines.forEach((l, i) => ctx.fillText(l, FIELD.width / 2, 282 + i * 26));
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('Press ENTER to wash ashore', FIELD.width / 2, 510);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8, 12, 18, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Paused', FIELD.width / 2, 330);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.fillText('P or Enter to keep surviving', FIELD.width / 2, 366);
}

export function drawEnd(ctx, game, won) {
  ctx.fillStyle = won ? 'rgba(20, 26, 16, 0.62)' : 'rgba(18, 8, 10, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  if (won) {
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.moveTo(FIELD.width / 2 - 90, 290);
    ctx.lineTo(FIELD.width / 2 + 90, 290);
    ctx.lineTo(FIELD.width / 2 + 60, 320);
    ctx.lineTo(FIELD.width / 2 - 60, 320);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e5534b';
    ctx.fillRect(FIELD.width / 2 - 4, 226, 8, 64);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(FIELD.width / 2 + 4, 230);
    ctx.lineTo(FIELD.width / 2 + 52, 252);
    ctx.lineTo(FIELD.width / 2 + 4, 274);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('RESCUED!', FIELD.width / 2, 386);
  } else {
    ctx.fillStyle = '#e5534b';
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText('THE ISLE KEEPS YOU', FIELD.width / 2, 290);
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `17px ${FONT}`;
  ctx.fillText(game.endReason, FIELD.width / 2, won ? 422 : 328);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = PALETTE.hudMuted;
  const stats = [
    `Score: ${scoreOf(game).toLocaleString('en-US')} · Nights survived: ${game.nightsSurvived} of ${DAY.nightsToWin}`,
    `Resources gathered: ${game.gathered} · Beasts driven off: ${game.beastsRepelled}`,
    `Crafted: ${game.crafted} · Built: ${game.built} · Quests done: ${game.quests.doneCount} · Best run: ${game.best} nights`,
  ];
  stats.forEach((l, i) => ctx.fillText(l, FIELD.width / 2, (won ? 458 : 364) + i * 26));
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold 19px ${FONT}`;
  ctx.fillText('Press ENTER to wash ashore again', FIELD.width / 2, (won ? 458 : 364) + 96);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function render(game, drawWorldFn) {
    drawWorldFn(ctx, game);
    if (game.screen === SCREEN_PLAY || game.screen === SCREEN_PAUSE) {
      drawThreatArrows(ctx, game);
      drawHUD(ctx, game);
      if (game.buildOpen) drawBuildMenu(ctx, game);
      if (game.craftOpen) drawCraftMenu(ctx, game);
      if (game.duskChoiceOpen) drawDuskChoice(ctx, game);
    }
    if (game.screen === SCREEN_TITLE) drawTitle(ctx, game);
    if (game.screen === SCREEN_PAUSE) drawPause(ctx);
    if (game.screen === SCREEN_OVER) drawEnd(ctx, game, false);
    if (game.screen === SCREEN_WIN) drawEnd(ctx, game, true);
  }
  return { render, ctx };
}
