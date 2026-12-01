// The minimap of ASHFALL v3: the whole island in the top-right corner.
// Zone tints show where to gather next; the player, the fire, the pond,
// beasts and the Cinder Stalker all read as coloured dots. Without a
// watchtower only nearby beasts show — build one and the map sees every
// threat on the island, so danger is visible before it arrives.
import { FIELD, FONT, PALETTE, WORLD, ZONES } from './config.js';

export function minimapRange(game) {
  return game.world.hasWatchtower() ? Infinity : 520;
}

export function drawMinimap(ctx, game, x, y, w, h) {
  const world = game.world;
  const sx = (wx) => x + (wx / FIELD.width) * w;
  const sy = (wy) => y + ((wy - 120) / (FIELD.height - 120)) * h;
  ctx.save();
  // Panel + zone tints.
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.roundRect(x - 6, y - 24, w + 12, h + 52, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(world.hasWatchtower() ? 'MAP — Watchtower sees all' : 'MAP — build Watchtower (B)', x, y - 8);
  for (const zone of ZONES) {
    ctx.fillStyle = zone.mapTint;
    const zx = sx(zone.x0);
    const zy = sy(Math.max(120, zone.y0));
    const zw = sx(zone.x1) - zx;
    const zh = sy(Math.min(FIELD.height, zone.y1)) - zy;
    ctx.fillRect(zx, zy, zw, zh);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  // Zone initials.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = `bold 9px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('GLADE', sx(320), sy(270));
  ctx.fillText('RIDGE', sx(960), sy(270));
  ctx.fillText('POND', sx(320), sy(600));
  ctx.fillText('SHORE', sx(960), sy(600));
  // Pond + shore shallows.
  ctx.fillStyle = '#4aa8e0';
  ctx.beginPath(); ctx.ellipse(sx(WORLD.pond.x), sy(WORLD.pond.y), 16, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6ab8d8';
  ctx.beginPath(); ctx.ellipse(sx(WORLD.shore.x), sy(WORLD.shore.y), 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Structures: fire orange, beacon gold, others pale.
  for (const s of world.structures) {
    ctx.fillStyle = s.kind === 'campfire' ? '#ff9a2e' : s.kind === 'beacon' ? '#ffd23e' : '#d8d2c0';
    const r = s.kind === 'campfire' || s.kind === 'beacon' ? 3.4 : 2.2;
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), r, 0, Math.PI * 2); ctx.fill();
  }
  // Traps.
  ctx.fillStyle = '#7ac74f';
  for (const t of world.traps) {
    ctx.beginPath(); ctx.arc(sx(t.x), sy(t.y), 2, 0, Math.PI * 2); ctx.fill();
  }
  // Beasts in range (all of them with a watchtower).
  const range = minimapRange(game);
  const p = game.player;
  for (const b of game.beasts) {
    if (Math.hypot(b.x - p.x, b.y - p.y) > range) continue;
    ctx.fillStyle = b.type === 'wisp' ? '#9fe8d8' : '#ff3b2e';
    ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // The Stalker: a purple diamond.
  if (game.boss && game.boss.active) {
    const bx = sx(game.boss.x);
    const by = sy(game.boss.y);
    ctx.fillStyle = '#c44ae0';
    ctx.beginPath();
    ctx.moveTo(bx, by - 5); ctx.lineTo(bx + 5, by); ctx.lineTo(bx, by + 5); ctx.lineTo(bx - 5, by);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Player: white dot with a dark ring.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // One-line legend.
  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('● you  ● fire  ● beast  ◆ Stalker  ● pond', x, y + h + 18);
  ctx.restore();
}
