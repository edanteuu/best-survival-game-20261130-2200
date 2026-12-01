// World rendering for ASHFALL v3: everything is drawn in code — the four
// tinted zones, textured ground with dirt paths, the pond and shore
// shallows, the volcano, three tree shapes, twelve structures, the player,
// six beasts, the Cinder Stalker, weather grading and the dusk vignette.
// Sprites are drawn about 1.4x larger than v2 and the camp fills the frame,
// so every system reads at thumbnail size.
import { BEASTS, BOSS, FIELD, FONT, PALETTE, ZONES } from './config.js';
import {
  KIND_BEACON, KIND_BUSH, KIND_CLAY, KIND_CRATE, KIND_CRYSTAL, KIND_FARM,
  KIND_FIRE, KIND_HERB, KIND_KILN, KIND_NEST, KIND_PALISADE, KIND_RACK,
  KIND_ROCK, KIND_SHELTER, KIND_SPIKES, KIND_TORCHPOST, KIND_TREE, KIND_TUFT,
  KIND_WATCHTOWER, KIND_WORKBENCH,
} from './world-zones.js';

export function lerp(a, b, t) { return a + (b - a) * t; }

export function mixColor(c1, c2, t) {
  // Accepts #rrggbb or rgb(r, g, b) — mixes can feed back into mixes.
  const p = (c) => {
    if (c.startsWith('#')) return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    const m = c.match(/\d+/g);
    return [Number(m[0]), Number(m[1]), Number(m[2])];
  };
  const a = p(c1);
  const b = p(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))})`;
}

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawShadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.3, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawFlame(ctx, x, y, scale, flick) {
  ctx.fillStyle = PALETTE.fire;
  ctx.beginPath();
  ctx.moveTo(x, y - 40 * scale - flick);
  ctx.quadraticCurveTo(x + 14 * scale, y - 16 * scale, x, y - 4 * scale);
  ctx.quadraticCurveTo(x - 14 * scale, y - 16 * scale, x, y - 40 * scale - flick);
  ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.moveTo(x, y - 26 * scale - flick * 0.6);
  ctx.quadraticCurveTo(x + 8 * scale, y - 12 * scale, x, y - 4 * scale);
  ctx.quadraticCurveTo(x - 8 * scale, y - 12 * scale, x, y - 26 * scale - flick * 0.6);
  ctx.fill();
}

export function drawGlow(ctx, x, y, r, alpha) {
  const glow = ctx.createRadialGradient(x, y, 8, x, y, r);
  glow.addColorStop(0, `rgba(255, 154, 46, ${alpha})`);
  glow.addColorStop(1, 'rgba(255, 154, 46, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

export function drawSky(ctx, game) {
  const w = game.world;
  const phase = w.phase();
  const storm = w.weatherKey === 'storm';
  const rain = w.weatherKey === 'rain';
  const mist = w.weatherKey === 'mist';
  const ember = w.weatherKey === 'ember';
  let top;
  let bottom;
  let light;
  if (phase < 0.85) {
    top = PALETTE.skyDayTop; bottom = PALETTE.skyDayBottom; light = 1;
  } else if (phase < 1) {
    const t = (phase - 0.85) / 0.15;
    top = mixColor(PALETTE.skyDayTop, PALETTE.skyDuskTop, t);
    bottom = mixColor(PALETTE.skyDayBottom, PALETTE.skyDuskBottom, t);
    light = lerp(1, 0.55, t);
  } else if (phase < 1.15) {
    const t = (phase - 1) / 0.15;
    top = mixColor(PALETTE.skyDuskTop, PALETTE.skyNightTop, t);
    bottom = mixColor(PALETTE.skyDuskBottom, PALETTE.skyNightBottom, t);
    light = lerp(0.55, 0.3, t);
  } else {
    top = PALETTE.skyNightTop; bottom = PALETTE.skyNightBottom; light = 0.3;
  }
  if (storm) {
    top = mixColor(top, PALETTE.skyStormTop, 0.65);
    bottom = mixColor(bottom, PALETTE.skyStormBottom, 0.65);
    light *= 0.72;
  }
  if (rain) {
    top = mixColor(top, '#5a6b7a', 0.45);
    bottom = mixColor(bottom, '#7a8a94', 0.4);
    light *= 0.85;
  }
  if (mist) {
    top = mixColor(top, PALETTE.skyMistTop, 0.5);
    bottom = mixColor(bottom, PALETTE.skyMistBottom, 0.45);
    light *= 0.88;
  }
  if (ember) {
    top = mixColor(top, PALETTE.skyEmberTop, 0.5);
    bottom = mixColor(bottom, PALETTE.skyEmberBottom, 0.45);
    light *= 0.95;
  }
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, top);
  grad.addColorStop(0.75, bottom);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (phase < 1) {
    const sx = 120 + phase * 1040;
    const sy = 168 - Math.sin(phase * Math.PI) * 72;
    ctx.globalAlpha = storm || rain || mist ? 0.35 : 1;
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 210, 62, 0.25)';
    ctx.beginPath(); ctx.arc(sx, sy, 52, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    const nt = phase - 1;
    const mx = 120 + nt * 1040;
    const my = 148 - Math.sin(nt * Math.PI) * 48;
    ctx.fillStyle = '#e8ecf4';
    ctx.beginPath(); ctx.arc(mx, my, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c4cad8';
    ctx.beginPath(); ctx.arc(mx - 8, my - 4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 7, my + 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 70; i += 1) {
      const sx = (i * 173.31) % FIELD.width;
      const sy = (i * 97.13) % 300;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(i * 2.7 + game.time * 0.7));
      ctx.globalAlpha = tw * (mist ? 0.3 : 0.9);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  if (storm) {
    ctx.fillStyle = 'rgba(52, 42, 40, 0.55)';
    for (let i = 0; i < 6; i += 1) {
      const cx = ((i * 260 + game.time * 26) % (FIELD.width + 240)) - 120;
      ctx.beginPath(); ctx.ellipse(cx, 52 + (i % 3) * 22, 130, 26, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  return light;
}

function phaseGround(light) {
  if (light > 0.85) return PALETTE.groundDay;
  if (light > 0.45) return mixColor(PALETTE.groundDay, PALETTE.groundDusk, (0.85 - light) / 0.4);
  return mixColor(PALETTE.groundDusk, PALETTE.groundNight, (0.45 - light) / 0.2);
}

export function drawGround(ctx, game, light) {
  const w = game.world;
  // Distant hills.
  ctx.fillStyle = mixColor(PALETTE.groundFar, '#1d2b52', 1 - light);
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(220, 120, 480, 200);
  ctx.quadraticCurveTo(760, 280, 1000, 190);
  ctx.quadraticCurveTo(1180, 130, 1280, 190);
  ctx.lineTo(1280, FIELD.groundY);
  ctx.lineTo(0, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  // The volcano, smoking over Ashen Ridge.
  const v = w.volcano;
  ctx.fillStyle = mixColor('#4a3630', '#241a20', 1 - light);
  ctx.beginPath();
  ctx.moveTo(v.x - v.w / 2, 210);
  ctx.lineTo(v.x - 34, v.y - v.h + 40);
  ctx.lineTo(v.x + 34, v.y - v.h + 40);
  ctx.lineTo(v.x + v.w / 2, 210);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5a2e';
  ctx.beginPath();
  ctx.moveTo(v.x - 34, v.y - v.h + 40);
  ctx.lineTo(v.x - 12, v.y - v.h + 58);
  ctx.lineTo(v.x + 4, v.y - v.h + 44);
  ctx.lineTo(v.x + 18, v.y - v.h + 60);
  ctx.lineTo(v.x + 34, v.y - v.h + 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(255, 90, 46, ${0.25 + 0.15 * Math.sin(game.time * 2)})`;
  ctx.beginPath(); ctx.ellipse(v.x, v.y - v.h + 46, 46, 12, 0, 0, Math.PI * 2); ctx.fill();
  // Decorative pines on the hill.
  for (const d of w.decor) {
    ctx.fillStyle = mixColor('#1e5226', '#101d18', 1 - light);
    ctx.beginPath();
    ctx.moveTo(d.x, d.y - 34 * d.s);
    ctx.lineTo(d.x - 16 * d.s, d.y);
    ctx.lineTo(d.x + 16 * d.s, d.y);
    ctx.closePath();
    ctx.fill();
  }
  // Ground base.
  ctx.fillStyle = phaseGround(light);
  ctx.fillRect(0, FIELD.groundY - 40, FIELD.width, FIELD.height - FIELD.groundY + 40);
  ctx.fillRect(0, 170, FIELD.width, FIELD.groundY - 170);
  // Zone tints: each quadrant wears its own colour.
  for (const zone of ZONES) {
    ctx.fillStyle = zone.tint;
    ctx.fillRect(zone.x0, Math.max(170, zone.y0), zone.x1 - zone.x0, Math.min(FIELD.height, zone.y1) - Math.max(170, zone.y0));
  }
  // Dirt paths: camp to pond, camp to ridge, camp to shore.
  ctx.strokeStyle = mixColor(PALETTE.pathDirt, '#4a3a28', 1 - light);
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.55;
  ctx.beginPath(); ctx.moveTo(640, 492); ctx.quadraticCurveTo(430, 520, 270, 508); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(640, 480); ctx.quadraticCurveTo(820, 420, 980, 330); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(640, 496); ctx.quadraticCurveTo(830, 530, 1010, 524); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(640, 472); ctx.quadraticCurveTo(500, 400, 360, 300); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineCap = 'butt';
  // Ground texture: speckles, grass blades and pebbles from the seed.
  for (const s of w.speckles) {
    if (s.kind === 'blade') {
      ctx.strokeStyle = mixColor('#5d9c44', '#22301f', 1 - light);
      ctx.lineWidth = 2;
      const sway = Math.sin(game.time * 1.8 + s.s * 20) * 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + sway, s.y - 7 - s.s * 5);
      ctx.stroke();
    } else {
      ctx.fillStyle = mixColor('#7a7a72', '#2e2e28', 1 - light);
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 3 + s.s * 3, 2, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // A dirt clearing around the camp.
  ctx.fillStyle = mixColor('#a08050', '#4a3a28', 1 - light);
  ctx.beginPath();
  ctx.ellipse(FIELD.width / 2, 488, 230, 56, 0, 0, Math.PI * 2);
  ctx.fill();
  // Mirror Pond: drink, fill water and fish here.
  const pd = w.pond;
  ctx.fillStyle = mixColor('#8a6b42', '#3a2c1c', 1 - light);
  ctx.beginPath(); ctx.ellipse(pd.x, pd.y + 6, pd.rx + 10, pd.ry + 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mixColor(PALETTE.pond, PALETTE.pondDeep, 1 - light);
  ctx.beginPath(); ctx.ellipse(pd.x, pd.y, pd.rx, pd.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const rr = ((game.time * 14 + i * 26) % 60) / 60;
    ctx.globalAlpha = 0.5 * (1 - rr);
    ctx.beginPath(); ctx.ellipse(pd.x - 20 + i * 24, pd.y - 4, 8 + rr * 30, 3 + rr * 9, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Pond shimmer: bright flecks drifting on the surface.
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < 8; i += 1) {
    const fx = pd.x - 70 + ((i * 37 + game.time * 12) % 140);
    const fy = pd.y - 12 + (i % 3) * 9;
    ctx.fillRect(fx, fy, 7, 2);
  }
  ctx.fillStyle = mixColor('#ffffff', '#9fb6c4', 1 - light);
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('MIRROR POND — hold E to drink / fish', pd.x, pd.y - pd.ry - 12);
  ctx.strokeStyle = mixColor('#3f7a3a', '#1c3319', 1 - light);
  ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i += 1) {
    const rx = pd.x + i * 26 + ((i * 37) % 9);
    ctx.beginPath(); ctx.moveTo(rx, pd.y - pd.ry + 8); ctx.lineTo(rx + 3, pd.y - pd.ry - 14); ctx.stroke();
  }
  // Cinder Shore shallows: salty, but the fish bite.
  const sh = w.shore;
  ctx.fillStyle = mixColor(PALETTE.shoreSand, '#5a4226', 1 - light);
  ctx.beginPath(); ctx.ellipse(sh.x, sh.y + 5, sh.rx + 12, sh.ry + 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mixColor('#4a9ec4', '#265a7a', 1 - light);
  ctx.beginPath(); ctx.ellipse(sh.x, sh.y, sh.rx, sh.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 6; i += 1) {
    const fx = sh.x - 60 + ((i * 31 + game.time * 10) % 120);
    ctx.fillRect(fx, sh.y - 8 + (i % 2) * 10, 6, 2);
  }
  ctx.fillStyle = mixColor('#ffffff', '#9fb6c4', 1 - light);
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText('CINDER SHORE — fish the shallows', sh.x, sh.y - sh.ry - 12);
  // Zone nameplates on the ground.
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('EMBERWOOD GLADE', 300, 215);
  ctx.fillText('ASHEN RIDGE', 940, 215);
}

export function drawNode(ctx, game, node, light) {
  const bob = Math.sin(game.time * 2 + node.seed * 9) * 1.5;
  if (node.kind === KIND_TREE) {
    const dead = node.amount <= 0;
    drawShadow(ctx, node.x, node.y + 3, 30);
    ctx.fillStyle = mixColor(PALETTE.treeTrunk, '#2a1a10', 1 - light);
    ctx.fillRect(node.x - 7, node.y - 52, 14, 52);
    if (node.variant === 'dead' || dead) {
      // Bare branches: dead ridge trees and felled trunks.
      ctx.strokeStyle = mixColor(PALETTE.treeDead, '#241a12', 1 - light);
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(node.x, node.y - 48); ctx.lineTo(node.x - 26, node.y - 92 + bob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(node.x, node.y - 56); ctx.lineTo(node.x + 24, node.y - 100 + bob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(node.x, node.y - 50); ctx.lineTo(node.x + 2, node.y - 112 + bob); ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(node.x - 14, node.y - 74); ctx.lineTo(node.x - 32, node.y - 86); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(node.x + 12, node.y - 82); ctx.lineTo(node.x + 30, node.y - 92); ctx.stroke();
    } else if (node.variant === 'round') {
      ctx.fillStyle = mixColor(PALETTE.treeRound, PALETTE.treeLeafDark, 1 - light);
      ctx.beginPath(); ctx.arc(node.x - 22, node.y - 78 + bob, 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x + 22, node.y - 82 + bob, 28, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x, node.y - 104 + bob, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9a2e';
      ctx.beginPath(); ctx.arc(node.x - 16, node.y - 86 + bob, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x + 18, node.y - 96 + bob, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x + 2, node.y - 74 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
    } else {
      // Pine: three stacked tiers, taller than v2.
      ctx.fillStyle = mixColor(PALETTE.treeLeaf, PALETTE.treeLeafDark, 1 - light);
      ctx.beginPath();
      ctx.moveTo(node.x, node.y - 138 + bob);
      ctx.lineTo(node.x - 26, node.y - 84);
      ctx.lineTo(node.x + 26, node.y - 84);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(node.x, node.y - 112 + bob);
      ctx.lineTo(node.x - 36, node.y - 48);
      ctx.lineTo(node.x + 36, node.y - 48);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(node.x, node.y - 82 + bob);
      ctx.lineTo(node.x - 30, node.y - 18);
      ctx.lineTo(node.x + 30, node.y - 18);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff9a2e';
      ctx.beginPath(); ctx.arc(node.x - 14, node.y - 66 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x + 16, node.y - 88 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    if (node.amount > 0 && node.amount < node.max) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${node.amount} wood left`, node.x, node.y - 150 + bob);
    }
  } else if (node.kind === KIND_ROCK) {
    drawShadow(ctx, node.x, node.y + 3, 32);
    ctx.fillStyle = mixColor(PALETTE.rock, PALETTE.rockDark, 1 - light);
    ctx.beginPath();
    ctx.moveTo(node.x - 34, node.y);
    ctx.lineTo(node.x - 20, node.y - 40);
    ctx.lineTo(node.x + 12, node.y - 44);
    ctx.lineTo(node.x + 34, node.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = mixColor('#b9b9c2', '#6a6a72', 1 - light);
    ctx.beginPath();
    ctx.moveTo(node.x - 20, node.y - 40);
    ctx.lineTo(node.x + 12, node.y - 44);
    ctx.lineTo(node.x + 2, node.y - 18);
    ctx.closePath(); ctx.fill();
    if (node.amount > 0) {
      ctx.fillStyle = '#8fd0e8';
      ctx.beginPath(); ctx.arc(node.x - 7, node.y - 25, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x + 14, node.y - 15, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    if (node.amount > 0 && node.amount < node.max) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${node.amount} stone left`, node.x, node.y - 58);
    }
  } else if (node.kind === KIND_BUSH) {
    drawShadow(ctx, node.x, node.y + 3, 26);
    ctx.fillStyle = mixColor('#2f7a33', '#163d1c', 1 - light);
    ctx.beginPath(); ctx.arc(node.x - 18, node.y - 12, 19, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(node.x + 15, node.y - 14, 20, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(node.x, node.y - 28, 19, 0, Math.PI * 2); ctx.fill();
    if (node.amount > 0) {
      ctx.fillStyle = PALETTE.berry;
      for (let i = 0; i < node.amount + 3; i += 1) {
        const bx = node.x - 18 + i * 9;
        const by = node.y - 16 - (i % 2) * 11;
        ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (node.kind === KIND_CLAY) {
    drawShadow(ctx, node.x, node.y + 3, 26);
    ctx.fillStyle = mixColor(PALETTE.clayDark, '#3a2412', 1 - light);
    ctx.beginPath(); ctx.ellipse(node.x, node.y - 2, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = mixColor(PALETTE.clay, '#6b3a1e', 1 - light);
    ctx.beginPath(); ctx.ellipse(node.x, node.y - 6, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(node.x - 10, node.y - 12, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(node.x + 12, node.y - 10, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    if (node.amount > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('clay', node.x, node.y - 26);
    }
  } else if (node.kind === KIND_HERB) {
    drawShadow(ctx, node.x, node.y + 3, 20);
    ctx.strokeStyle = mixColor(PALETTE.herb, '#1e4a26', 1 - light);
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i += 1) {
      const sway = Math.sin(game.time * 2 + node.seed * 8 + i) * 2;
      ctx.beginPath();
      ctx.moveTo(node.x + i * 6, node.y);
      ctx.quadraticCurveTo(node.x + i * 6 + sway, node.y - 14, node.x + i * 7 + sway, node.y - 24 - (3 - Math.abs(i)) * 3);
      ctx.stroke();
    }
    if (node.amount > 0) {
      ctx.fillStyle = '#e8b4e0';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath(); ctx.arc(node.x - 12 + i * 8, node.y - 26 - (i % 2) * 5, 3.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('herbs', node.x, node.y - 42);
    }
  } else if (node.kind === KIND_NEST) {
    drawShadow(ctx, node.x, node.y + 3, 20);
    ctx.strokeStyle = mixColor(PALETTE.nest, '#4a3016', 1 - light);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(node.x, node.y - 6, 20, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(node.x - 18, node.y - 4); ctx.lineTo(node.x + 16, node.y - 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(node.x - 14, node.y - 10); ctx.lineTo(node.x + 18, node.y - 3); ctx.stroke();
    if (node.amount > 0) {
      ctx.fillStyle = '#f4ecd8';
      ctx.beginPath(); ctx.ellipse(node.x - 6, node.y - 9, 5, 6.5, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(node.x + 6, node.y - 8, 5, 6.5, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('nest', node.x, node.y - 26);
    }
  } else if (node.kind === KIND_CRYSTAL) {
    drawShadow(ctx, node.x, node.y + 3, 22);
    ctx.fillStyle = mixColor(PALETTE.rock, PALETTE.rockDark, 1 - light);
    ctx.beginPath();
    ctx.moveTo(node.x - 22, node.y);
    ctx.lineTo(node.x - 8, node.y - 16);
    ctx.lineTo(node.x + 16, node.y - 14);
    ctx.lineTo(node.x + 22, node.y);
    ctx.closePath(); ctx.fill();
    if (node.amount > 0) {
      ctx.fillStyle = PALETTE.crystal;
      ctx.beginPath();
      ctx.moveTo(node.x - 4, node.y - 14);
      ctx.lineTo(node.x + 2, node.y - 44);
      ctx.lineTo(node.x + 9, node.y - 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#bfeaf8';
      ctx.beginPath();
      ctx.moveTo(node.x + 2, node.y - 44);
      ctx.lineTo(node.x + 9, node.y - 14);
      ctx.lineTo(node.x + 3, node.y - 14);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(node.x - 14, node.y - 12);
      ctx.lineTo(node.x - 10, node.y - 28);
      ctx.lineTo(node.x - 4, node.y - 12);
      ctx.closePath(); ctx.fill();
      // Crystal sparkles.
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 3; i += 1) {
        const tw = Math.abs(Math.sin(game.time * 2.4 + node.seed * 10 + i * 2.1));
        ctx.globalAlpha = 0.35 + tw * 0.65;
        const sxp = node.x - 8 + i * 9;
        const syp = node.y - 34 - i * 4;
        ctx.fillRect(sxp - 1, syp - 5, 2, 10);
        ctx.fillRect(sxp - 5, syp - 1, 10, 2);
      }
      ctx.globalAlpha = 1;
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('crystal', node.x, node.y - 56);
    }
  } else {
    // Fiber tuft: tall grass blades that sway.
    const sway = Math.sin(game.time * 2.4 + node.seed * 12) * 3;
    ctx.strokeStyle = mixColor(PALETTE.tuft, '#2c4a1e', 1 - light);
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(node.x + i * 6, node.y);
      ctx.quadraticCurveTo(node.x + i * 6 + sway * 0.4, node.y - 16, node.x + i * 7 + sway, node.y - 26);
      ctx.stroke();
    }
    if (node.amount > 0) {
      ctx.fillStyle = '#c8f09a';
      ctx.beginPath(); ctx.arc(node.x + sway, node.y - 28, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawStructure(ctx, game, s, light) {
  const flick = Math.sin(game.time * 9 + s.x) * 3 + Math.sin(game.time * 17) * 2;
  const boost = game.tonightFireBoost ?? 1;
  if (s.kind === KIND_FIRE) {
    drawShadow(ctx, s.x, s.y + 4, 30);
    drawGlow(ctx, s.x, s.y - 16, 165 * game.world.fireScale() * boost, 0.52);
    ctx.fillStyle = '#5a4632';
    ctx.beginPath(); ctx.arc(s.x - 17, s.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x + 17, s.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x, s.y + 6, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(s.x - 21, s.y - 2); ctx.lineTo(s.x + 21, s.y - 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x + 21, s.y - 2); ctx.lineTo(s.x - 21, s.y - 10); ctx.stroke();
    drawFlame(ctx, s.x, s.y, 1.3, flick);
  } else if (s.kind === KIND_TORCHPOST) {
    drawShadow(ctx, s.x, s.y + 3, 16);
    drawGlow(ctx, s.x, s.y - 50, 100 * game.world.fireScale() * boost, 0.42);
    ctx.strokeStyle = mixColor('#6b4423', '#2a1a10', 1 - light);
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - 52); ctx.stroke();
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(s.x - 8, s.y - 59, 16, 9);
    drawFlame(ctx, s.x, s.y - 52, 0.7, flick);
  } else if (s.kind === KIND_SHELTER) {
    drawShadow(ctx, s.x, s.y + 3, 60);
    ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
    ctx.beginPath();
    ctx.moveTo(s.x - 62, s.y);
    ctx.lineTo(s.x - 42, s.y - 72);
    ctx.lineTo(s.x + 42, s.y - 72);
    ctx.lineTo(s.x + 62, s.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = mixColor('#6b4423', '#241606', 1 - light);
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(s.x + i * 20 - 10, s.y - 72);
      ctx.lineTo(s.x + i * 20 + 6, s.y);
      ctx.stroke();
    }
    ctx.fillStyle = mixColor('#3a2a1a', '#120a06', 1 - light);
    ctx.beginPath();
    ctx.moveTo(s.x - 18, s.y);
    ctx.lineTo(s.x - 13, s.y - 34);
    ctx.lineTo(s.x + 13, s.y - 34);
    ctx.lineTo(s.x + 18, s.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255, 190, 90, 0.35)';
    ctx.beginPath();
    ctx.moveTo(s.x - 11, s.y - 30);
    ctx.lineTo(s.x + 11, s.y - 30);
    ctx.lineTo(s.x + 18, s.y);
    ctx.lineTo(s.x - 18, s.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = mixColor('#c98a4b', '#6b4423', 1 - light);
    ctx.fillRect(s.x - 46, s.y - 72, 92, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('SHELTER', s.x, s.y - 84);
  } else if (s.kind === KIND_CRATE) {
    drawShadow(ctx, s.x, s.y + 3, 30);
    ctx.fillStyle = mixColor('#a8763e', '#4a3016', 1 - light);
    roundRectPath(ctx, s.x - 28, s.y - 40, 56, 40, 3);
    ctx.fill();
    ctx.strokeStyle = mixColor('#6b4423', '#241606', 1 - light);
    ctx.lineWidth = 3;
    ctx.strokeRect(s.x - 28, s.y - 40, 56, 40);
    ctx.beginPath(); ctx.moveTo(s.x - 28, s.y - 20); ctx.lineTo(s.x + 28, s.y - 20); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x, s.y - 40); ctx.lineTo(s.x, s.y); ctx.stroke();
    ctx.fillStyle = '#e5534b';
    ctx.beginPath(); ctx.arc(s.x - 11, s.y - 42, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c98a4b';
    ctx.fillRect(s.x + 4, s.y - 49, 14, 7);
  } else if (s.kind === KIND_WORKBENCH) {
    drawShadow(ctx, s.x, s.y + 3, 36);
    ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
    ctx.fillRect(s.x - 34, s.y - 30, 68, 10);
    ctx.fillRect(s.x - 30, s.y - 20, 8, 20);
    ctx.fillRect(s.x + 22, s.y - 20, 8, 20);
    ctx.fillStyle = mixColor('#c98a4b', '#6b4423', 1 - light);
    ctx.fillRect(s.x - 38, s.y - 36, 76, 7);
    // Tools on the bench: hammer, saw, bow stave.
    ctx.strokeStyle = '#9fb6c4';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(s.x - 22, s.y - 36); ctx.lineTo(s.x - 10, s.y - 46); ctx.stroke();
    ctx.fillStyle = '#9fb6c4';
    ctx.fillRect(s.x - 12, s.y - 50, 10, 6);
    ctx.strokeStyle = '#6b4423';
    ctx.beginPath(); ctx.arc(s.x + 16, s.y - 42, 12, -1.2, 1.2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('WORKBENCH', s.x, s.y - 60);
  } else if (s.kind === KIND_RACK) {
    drawShadow(ctx, s.x, s.y + 3, 30);
    ctx.strokeStyle = mixColor('#6b4423', '#2a1a10', 1 - light);
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(s.x - 28, s.y); ctx.lineTo(s.x - 28, s.y - 48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x + 28, s.y); ctx.lineTo(s.x + 28, s.y - 48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x - 32, s.y - 48); ctx.lineTo(s.x + 32, s.y - 48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x - 32, s.y - 30); ctx.lineTo(s.x + 32, s.y - 30); ctx.stroke();
    // Strips of drying meat.
    ctx.fillStyle = mixColor('#a85a4a', '#5e2a22', 1 - light);
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(s.x - 24 + i * 14, s.y - 48, 8, 16);
      ctx.fillRect(s.x - 18 + i * 14, s.y - 30, 8, 13);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('DRYING RACK', s.x, s.y - 60);
  } else if (s.kind === KIND_KILN) {
    drawShadow(ctx, s.x, s.y + 3, 32);
    ctx.fillStyle = mixColor('#8a6a52', '#3a2a1e', 1 - light);
    ctx.beginPath();
    ctx.moveTo(s.x - 30, s.y);
    ctx.lineTo(s.x - 24, s.y - 44);
    ctx.quadraticCurveTo(s.x, s.y - 62, s.x + 24, s.y - 44);
    ctx.lineTo(s.x + 30, s.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = mixColor('#6b4a32', '#2a1a10', 1 - light);
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(s.x - 27, s.y - 16); ctx.lineTo(s.x + 27, s.y - 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x - 25, s.y - 30); ctx.lineTo(s.x + 25, s.y - 30); ctx.stroke();
    // Fire mouth.
    ctx.fillStyle = '#1a120a';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 10, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
    drawFlame(ctx, s.x, s.y - 6, 0.45, flick);
    drawGlow(ctx, s.x, s.y - 12, 46, 0.3);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('KILN', s.x, s.y - 72);
  } else if (s.kind === KIND_FARM) {
    drawShadow(ctx, s.x, s.y + 3, 34);
    ctx.fillStyle = mixColor('#5e4426', '#2a1e10', 1 - light);
    roundRectPath(ctx, s.x - 36, s.y - 16, 72, 18, 4);
    ctx.fill();
    ctx.strokeStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
    ctx.lineWidth = 3;
    ctx.strokeRect(s.x - 36, s.y - 16, 72, 18);
    ctx.beginPath(); ctx.moveTo(s.x - 36, s.y - 7); ctx.lineTo(s.x + 36, s.y - 7); ctx.stroke();
    const growth = s.growth ?? 0;
    const cropH = 6 + growth * 22;
    ctx.strokeStyle = mixColor('#5ec46a', '#1e4a26', 1 - light);
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      const cxp = s.x - 26 + i * 13;
      ctx.beginPath();
      ctx.moveTo(cxp, s.y - 8);
      ctx.lineTo(cxp, s.y - 8 - cropH);
      ctx.stroke();
      if (growth > 0.5) {
        ctx.fillStyle = mixColor('#2f7a33', '#163d1c', 1 - light);
        ctx.beginPath(); ctx.arc(cxp, s.y - 10 - cropH, 5 + growth * 3, 0, Math.PI * 2); ctx.fill();
      }
      if (s.ready) {
        ctx.fillStyle = '#e5534b';
        ctx.beginPath(); ctx.arc(cxp + 3, s.y - 14 - cropH, 3.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(s.ready ? 'FARM — ripe! (E)' : `FARM ${Math.floor(growth * 100)}%`, s.x, s.y - 44);
  } else if (s.kind === KIND_WATCHTOWER) {
    drawShadow(ctx, s.x, s.y + 4, 36);
    ctx.strokeStyle = mixColor('#6b4423', '#2a1a10', 1 - light);
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(s.x - 26, s.y); ctx.lineTo(s.x - 14, s.y - 104); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x + 26, s.y); ctx.lineTo(s.x + 14, s.y - 104); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(s.x - 22, s.y - 34); ctx.lineTo(s.x + 22, s.y - 62); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x + 22, s.y - 34); ctx.lineTo(s.x - 22, s.y - 62); ctx.stroke();
    // Platform + roof + lookout flag.
    ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
    ctx.fillRect(s.x - 30, s.y - 112, 60, 9);
    ctx.fillRect(s.x - 30, s.y - 128, 6, 18);
    ctx.fillRect(s.x + 24, s.y - 128, 6, 18);
    ctx.beginPath();
    ctx.moveTo(s.x - 36, s.y - 128);
    ctx.lineTo(s.x, s.y - 148);
    ctx.lineTo(s.x + 36, s.y - 128);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(s.x, s.y - 148); ctx.lineTo(s.x, s.y - 164); ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - 164);
    ctx.lineTo(s.x + 18 + Math.sin(game.time * 3) * 2, s.y - 159);
    ctx.lineTo(s.x, s.y - 154);
    ctx.closePath(); ctx.fill();
    drawFlame(ctx, s.x, s.y - 108, 0.5, flick);
    drawGlow(ctx, s.x, s.y - 112, 60, 0.3);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('WATCHTOWER', s.x, s.y - 176);
  } else if (s.kind === KIND_BEACON) {
    drawShadow(ctx, s.x, s.y + 4, 38);
    if (s.lit) {
      drawGlow(ctx, s.x, s.y - 96, 220, 0.55);
      const beam = ctx.createLinearGradient(0, s.y - 360, 0, s.y - 96);
      beam.addColorStop(0, 'rgba(255, 210, 62, 0)');
      beam.addColorStop(1, 'rgba(255, 210, 62, 0.4)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(s.x - 11, s.y - 102);
      ctx.lineTo(s.x + 11, s.y - 102);
      ctx.lineTo(s.x + 46, s.y - 360);
      ctx.lineTo(s.x - 46, s.y - 360);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = mixColor('#6b4423', '#2a1a10', 1 - light);
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(s.x - 34, s.y); ctx.lineTo(s.x, s.y - 94); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x + 34, s.y); ctx.lineTo(s.x, s.y - 94); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - 94); ctx.stroke();
    ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
    ctx.fillRect(s.x - 27, s.y - 102, 54, 11);
    ctx.fillRect(s.x - 20, s.y - 111, 40, 9);
    if (s.lit) drawFlame(ctx, s.x, s.y - 104, 1.6, flick);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(s.lit ? 'SIGNAL BEACON — LIT' : 'Signal Beacon — hold E to light', s.x, s.y - 128);
  } else if (s.kind === KIND_PALISADE) {
    const broken = s.hp < 55;
    drawShadow(ctx, s.x, s.y + 3, 50);
    // Tall logs with stone feet: visibly tougher than spikes.
    for (let i = -3; i <= 3; i += 1) {
      const lx = s.x + i * 15;
      const h = broken && Math.abs(i) === 3 ? 30 : 62;
      ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
      ctx.fillRect(lx - 6, s.y - h, 12, h);
      ctx.beginPath();
      ctx.moveTo(lx - 6, s.y - h);
      ctx.lineTo(lx, s.y - h - 9);
      ctx.lineTo(lx + 6, s.y - h);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = mixColor('#9a9aa2', '#4a4a52', 1 - light);
      ctx.fillRect(lx - 7, s.y - 8, 14, 8);
    }
    ctx.fillStyle = mixColor('#6b4423', '#2a1a10', 1 - light);
    ctx.fillRect(s.x - 52, s.y - 40, 104, 7);
    if (s.hp < 115) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`palisade ${Math.max(0, Math.ceil(s.hp))} HP`, s.x, s.y - 80);
    }
  } else {
    // Spike wall.
    const broken = s.hp < 22;
    drawShadow(ctx, s.x, s.y + 3, 48);
    ctx.strokeStyle = mixColor('#c98a4b', '#6b4423', 1 - light);
    ctx.lineWidth = 6;
    for (let i = -2; i <= 2; i += 1) {
      const sx = s.x + i * 20;
      const h = broken && Math.abs(i) === 2 ? 20 : 46;
      ctx.beginPath();
      ctx.moveTo(sx - 8, s.y);
      ctx.lineTo(sx, s.y - h);
      ctx.lineTo(sx + 8, s.y);
      ctx.stroke();
    }
    ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
    ctx.fillRect(s.x - 54, s.y - 6, 108, 7);
    if (s.hp < 46) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`wall ${Math.max(0, Math.ceil(s.hp))} HP`, s.x, s.y - 60);
    }
  }
}

export function drawTrap(ctx, game, trap) {
  ctx.strokeStyle = '#c8a86a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(trap.x, trap.y - 2, 16, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(trap.x, trap.y - 4); ctx.lineTo(trap.x + 20, trap.y - 16); ctx.stroke();
  ctx.fillStyle = '#7ac74f';
  ctx.beginPath(); ctx.arc(trap.x + 21, trap.y - 17, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = `bold 10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('snare', trap.x, trap.y - 14);
}

export function drawPlayer(ctx, game) {
  const p = game.player;
  const walk = p.moving ? Math.sin(p.walkPhase) * 4 : 0;
  const hurt = p.hurtT > 0;
  ctx.save();
  if (hurt && Math.floor(game.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  drawShadow(ctx, p.x, p.y + 3, 26);
  if (game.gear.lantern) drawGlow(ctx, p.x - p.facing * 26, p.y - 40, 150 * game.world.fireScale(), 0.45);
  else if (game.gear.torch) drawGlow(ctx, p.x - p.facing * 24, p.y - 38, 95 * game.world.fireScale(), 0.4);
  // Legs (1.25x scale over v2).
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(p.x - 13, p.y - 20 + Math.max(0, walk), 10, 20);
  ctx.fillRect(p.x + 4, p.y - 20 + Math.max(0, -walk), 10, 20);
  // Body / tunic, or hide armor over it.
  ctx.fillStyle = game.gear.armor ? PALETTE.armorHide : PALETTE.playerTunic;
  roundRectPath(ctx, p.x - 20, p.y - 58, 40, 40, 8);
  ctx.fill();
  ctx.fillStyle = game.gear.armor ? '#8a5a2b' : '#8a4a1a';
  ctx.fillRect(p.x - 20, p.y - 30, 40, 6);
  if (game.gear.armor) {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x - 14, p.y - 52); ctx.lineTo(p.x + 14, p.y - 36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x + 14, p.y - 52); ctx.lineTo(p.x - 14, p.y - 36); ctx.stroke();
  }
  if (game.gear.waterskin || game.gear.pot) {
    ctx.fillStyle = '#4aa8e0';
    ctx.beginPath(); ctx.ellipse(p.x - p.facing * 17, p.y - 27, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Bow on the back.
  if (game.gear.bow) {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x - p.facing * 14, p.y - 44, 20, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = '#d8d2c0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x - p.facing * 14 + Math.cos(-1.1) * 20, p.y - 44 + Math.sin(-1.1) * 20);
    ctx.lineTo(p.x - p.facing * 14 + Math.cos(1.1) * 20, p.y - 44 + Math.sin(1.1) * 20);
    ctx.stroke();
  }
  // Lantern or torch in the off hand.
  if (game.gear.lantern) {
    const lx = p.x - p.facing * 26;
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 3;
    ctx.strokeRect(lx - 7, p.y - 48, 14, 18);
    ctx.fillStyle = PALETTE.crystal;
    ctx.fillRect(lx - 4, p.y - 45, 8, 12);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(lx, p.y - 39, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (game.gear.torch) {
    const tx = p.x - p.facing * 24;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(tx, p.y - 30); ctx.lineTo(tx, p.y - 52); ctx.stroke();
    drawFlame(ctx, tx, p.y - 48, 0.62, Math.sin(game.time * 11) * 2);
  }
  // Fishing rod held while fishing.
  if (p.gatherTarget === 'fish') {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(p.x + p.facing * 10, p.y - 38);
    ctx.lineTo(p.x + p.facing * 52, p.y - 62);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x + p.facing * 52, p.y - 62);
    ctx.lineTo(p.x + p.facing * 56, p.y - 18);
    ctx.stroke();
  }
  // Weapon arm: spear (long), stone axe, or a plain stick.
  const swing = p.swing > 0 ? Math.sin((0.25 - p.swing) / 0.25 * Math.PI) * -1.25 : 0;
  ctx.save();
  ctx.translate(p.x + p.facing * 14, p.y - 42);
  ctx.rotate(p.facing * 0.5 + swing * p.facing);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  if (game.gear.spear) {
    ctx.beginPath(); ctx.moveTo(-p.facing * 9, 9); ctx.lineTo(p.facing * 40, -24); ctx.stroke();
    ctx.fillStyle = '#8fd0e8';
    ctx.beginPath();
    ctx.moveTo(p.facing * 38, -26);
    ctx.lineTo(p.facing * 54, -33);
    ctx.lineTo(p.facing * 44, -16);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.facing * 22, -20); ctx.stroke();
    ctx.fillStyle = game.gear.axe ? '#9fb6c4' : '#c8c8d0';
    ctx.beginPath();
    ctx.moveTo(p.facing * 19, -22);
    ctx.lineTo(p.facing * 36, -31);
    ctx.lineTo(p.facing * 36, -10);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.playerSkin;
  ctx.fillRect(p.x - 18, p.y - 44, 8, 10);
  // Head.
  ctx.fillStyle = PALETTE.playerSkin;
  ctx.beginPath(); ctx.arc(p.x, p.y - 68, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.playerHair;
  ctx.beginPath(); ctx.arc(p.x, p.y - 72, 15, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e5534b';
  ctx.fillRect(p.x - 15, p.y - 77, 30, 5);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(p.x + (p.facing > 0 ? 4 : -8), p.y - 70, 4, 4);
  ctx.restore();
  // Gather progress ring over the target.
  if (p.gatherTarget) {
    const t = p.gatherTarget;
    let tx;
    let ty;
    let need = game.gatherSpeed();
    if (t === 'pond') { tx = game.world.pond.x; ty = game.world.pond.y - 46; }
    else if (t === 'shore') { tx = game.world.shore.x; ty = game.world.shore.y - 40; }
    else if (t === 'fish') { tx = p.x + p.facing * 54; ty = p.y - 30; need = 1.2; }
    else if (t === 'beacon') { tx = game.world.beacon().x; ty = game.world.beacon().y - 140; need = 1.2; }
    else if (t === 'kiln') { const k = game.world.structure('kiln'); tx = k.x; ty = k.y - 84; }
    else if (t === 'farm') { tx = p.farmTarget.x; ty = p.farmTarget.y - 56; }
    else { tx = t.x; ty = t.y - 100; }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(tx, ty, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p.gatherT / need));
    ctx.stroke();
  }
}

function beastHpBar(ctx, b, yOff) {
  const spec = BEASTS[b.type];
  if (b.hp >= spec.hp) return;
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(b.x - 24, b.y + yOff, 48, 6);
  ctx.fillStyle = '#e5534b';
  ctx.fillRect(b.x - 24, b.y + yOff, 48 * Math.max(0, b.hp / spec.hp), 6);
}

function drawWolf(ctx, game, b) {
  const bob = Math.sin(b.phase) * 2;
  const dir = b.facing;
  drawShadow(ctx, b.x, b.y + 4, 32);
  ctx.strokeStyle = PALETTE.wolfDark;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(b.x - dir * 27, b.y - 24); ctx.quadraticCurveTo(b.x - dir * 46, b.y - 38, b.x - dir * 39, b.y - 50); ctx.stroke();
  ctx.fillStyle = PALETTE.wolf;
  ctx.beginPath(); ctx.ellipse(b.x, b.y - 20 + bob * 0.5, 33, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.wolfDark;
  const legSwing = Math.sin(b.phase * 2) * 5;
  ctx.fillRect(b.x - 20, b.y - 12, 7, 14 + legSwing * 0.3);
  ctx.fillRect(b.x - 6, b.y - 12, 7, 14 - legSwing * 0.3);
  ctx.fillRect(b.x + 9, b.y - 12, 7, 14 + legSwing * 0.3);
  ctx.fillRect(b.x + 20, b.y - 12, 7, 14 - legSwing * 0.3);
  ctx.fillStyle = PALETTE.wolf;
  ctx.beginPath(); ctx.arc(b.x + dir * 33, b.y - 32 + bob * 0.5, 14, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(b.x + dir * 23, b.y - 44 + bob * 0.5);
  ctx.lineTo(b.x + dir * 27, b.y - 58 + bob * 0.5);
  ctx.lineTo(b.x + dir * 35, b.y - 44 + bob * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.wolfDark;
  ctx.beginPath(); ctx.ellipse(b.x + dir * 47, b.y - 28 + bob * 0.5, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(b.x + dir * 43, b.y - 25 + bob * 0.5);
  ctx.lineTo(b.x + dir * 47, b.y - 19 + bob * 0.5);
  ctx.lineTo(b.x + dir * 51, b.y - 25 + bob * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff3b2e';
  ctx.beginPath(); ctx.arc(b.x + dir * 35, b.y - 36 + bob * 0.5, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + dir * 28, b.y - 36 + bob * 0.5, 2.6, 0, Math.PI * 2); ctx.fill();
  if (b.state === 'trapped') drawTrappedMark(ctx, b);
  beastHpBar(ctx, b, -66);
}

function drawTrappedMark(ctx, b) {
  ctx.strokeStyle = '#7ac74f';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(b.x, b.y - 4, 30, 9, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7ac74f';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('TRAPPED', b.x, b.y - 56);
}

function drawBoar(ctx, game, b) {
  const dir = b.facing;
  const telegraph = b.state === 'telegraph';
  const shake = telegraph ? Math.sin(game.time * 40) * 2.5 : 0;
  drawShadow(ctx, b.x, b.y + 5, 40);
  ctx.save();
  ctx.translate(shake, 0);
  ctx.fillStyle = PALETTE.boarDark;
  const legSwing = Math.sin(b.phase * 1.6) * 4;
  ctx.fillRect(b.x - 26, b.y - 14, 9, 16 + legSwing * 0.3);
  ctx.fillRect(b.x + 17, b.y - 14, 9, 16 - legSwing * 0.3);
  ctx.fillStyle = PALETTE.boar;
  ctx.beginPath(); ctx.ellipse(b.x, b.y - 26, 43, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff7a3c';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x - 19, b.y - 36); ctx.lineTo(b.x - 7, b.y - 24); ctx.lineTo(b.x - 16, b.y - 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x + 9, b.y - 40); ctx.lineTo(b.x + 19, b.y - 28); ctx.stroke();
  ctx.fillStyle = PALETTE.boarDark;
  for (let i = 0; i < 5; i += 1) {
    const mx = b.x - 28 + i * 14;
    ctx.beginPath();
    ctx.moveTo(mx, b.y - 47);
    ctx.lineTo(mx + 6, b.y - 61);
    ctx.lineTo(mx + 12, b.y - 47);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = PALETTE.boar;
  ctx.beginPath(); ctx.ellipse(b.x + dir * 40, b.y - 26, 18, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c98a7a';
  ctx.beginPath(); ctx.ellipse(b.x + dir * 55, b.y - 22, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4ecd8';
  ctx.beginPath();
  ctx.moveTo(b.x + dir * 50, b.y - 16);
  ctx.quadraticCurveTo(b.x + dir * 62, b.y - 24, b.x + dir * 59, b.y - 33);
  ctx.quadraticCurveTo(b.x + dir * 52, b.y - 24, b.x + dir * 50, b.y - 16);
  ctx.fill();
  ctx.fillStyle = '#ff3b2e';
  ctx.beginPath(); ctx.arc(b.x + dir * 43, b.y - 32, 3.4, 0, Math.PI * 2); ctx.fill();
  if (telegraph) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('!', b.x, b.y - 74);
    ctx.fillStyle = 'rgba(200, 170, 130, 0.6)';
    ctx.beginPath(); ctx.arc(b.x - dir * 24 + Math.sin(game.time * 20) * 6, b.y - 4, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (b.state === 'trapped') drawTrappedMark(ctx, b);
  beastHpBar(ctx, b, -84);
}

function drawBat(ctx, game, b) {
  const dir = b.facing;
  const flap = Math.sin(b.phase * 3.2) * 16;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.beginPath(); ctx.ellipse(b.x, Math.min(FIELD.groundY - 4, b.y + 70), 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.bat;
  ctx.beginPath();
  ctx.moveTo(b.x - 5, b.y - 7);
  ctx.quadraticCurveTo(b.x - 31, b.y - 19 - flap, b.x - 41, b.y - 2 - flap);
  ctx.quadraticCurveTo(b.x - 24, b.y + 3, b.x - 5, b.y + 3);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(b.x + 5, b.y - 7);
  ctx.quadraticCurveTo(b.x + 31, b.y - 19 - flap, b.x + 41, b.y - 2 - flap);
  ctx.quadraticCurveTo(b.x + 24, b.y + 3, b.x + 5, b.y + 3);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(b.x, b.y, 13, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(b.x - 8, b.y - 8); ctx.lineTo(b.x - 6, b.y - 18); ctx.lineTo(b.x - 1, b.y - 9);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(b.x + 8, b.y - 8); ctx.lineTo(b.x + 6, b.y - 18); ctx.lineTo(b.x + 1, b.y - 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff3b2e';
  ctx.beginPath(); ctx.arc(b.x + dir * 4, b.y - 2, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(b.x + dir * 2, b.y + 5); ctx.lineTo(b.x + dir * 5, b.y + 11); ctx.lineTo(b.x + dir * 7, b.y + 5);
  ctx.closePath(); ctx.fill();
  beastHpBar(ctx, b, -30);
}

function drawWisp(ctx, game, b) {
  const pulse = 1 + Math.sin(b.phase * 2.2) * 0.12;
  const fleeing = b.state === 'flee';
  // Cold glow: the wisp drinks warmth, and it shows.
  const glow = ctx.createRadialGradient(b.x, b.y - 20, 4, b.x, b.y - 20, 52 * pulse);
  glow.addColorStop(0, 'rgba(159, 232, 216, 0.55)');
  glow.addColorStop(1, 'rgba(159, 232, 216, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(b.x, b.y - 20, 52 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.wisp;
  ctx.beginPath(); ctx.ellipse(b.x, b.y - 20, 15 * pulse, 19 * pulse, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.wispCore;
  ctx.beginPath(); ctx.ellipse(b.x, b.y - 23, 8, 11, 0, 0, Math.PI * 2); ctx.fill();
  // Trailing wisps of mist.
  ctx.strokeStyle = 'rgba(159, 232, 216, 0.6)';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(b.x + i * 7, b.y - 4);
    ctx.quadraticCurveTo(b.x + i * 9 + Math.sin(b.phase + i) * 4, b.y + 8, b.x + i * 6, b.y + 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#123a34';
  ctx.beginPath(); ctx.arc(b.x - 4, b.y - 24, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 4, b.y - 24, 2.4, 0, Math.PI * 2); ctx.fill();
  if (fleeing) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(b.x - b.facing * (20 + i * 8), b.y - 26 + i * 7);
      ctx.lineTo(b.x - b.facing * (32 + i * 8), b.y - 26 + i * 7);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `bold 10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(fleeing ? 'WISP FLEES!' : 'MIRE WISP', b.x, b.y - 52);
  beastHpBar(ctx, b, -62);
}

function drawLynx(ctx, game, b) {
  const dir = b.facing;
  const bob = Math.sin(b.phase * 1.4) * 2;
  drawShadow(ctx, b.x, b.y + 4, 28);
  ctx.strokeStyle = PALETTE.lynxDark;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(b.x - dir * 24, b.y - 22); ctx.quadraticCurveTo(b.x - dir * 38, b.y - 30, b.x - dir * 34, b.y - 18); ctx.stroke();
  ctx.fillStyle = PALETTE.lynx;
  ctx.beginPath(); ctx.ellipse(b.x, b.y - 19 + bob * 0.5, 29, 14, 0, 0, Math.PI * 2); ctx.fill();
  // Thorn spots.
  ctx.fillStyle = PALETTE.lynxDark;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath(); ctx.arc(b.x - 16 + i * 10, b.y - 24 + (i % 2) * 6, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  const legSwing = Math.sin(b.phase * 2.4) * 6;
  ctx.fillRect(b.x - 18, b.y - 11, 6, 13 + legSwing * 0.3);
  ctx.fillRect(b.x + 12, b.y - 11, 6, 13 - legSwing * 0.3);
  // Head with ear tufts — tellable from the wolf at a glance.
  ctx.fillStyle = PALETTE.lynx;
  ctx.beginPath(); ctx.arc(b.x + dir * 28, b.y - 28 + bob * 0.5, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.lynxDark;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x + dir * 22, b.y - 38); ctx.lineTo(b.x + dir * 20, b.y - 50); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x + dir * 32, b.y - 38); ctx.lineTo(b.x + dir * 34, b.y - 50); ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(b.x + dir * 31, b.y - 30 + bob * 0.5, 2.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a0b4';
  ctx.beginPath(); ctx.arc(b.x + dir * 39, b.y - 25 + bob * 0.5, 2.4, 0, Math.PI * 2); ctx.fill();
  if (b.stole) {
    ctx.fillStyle = '#f2a93b';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('STOLE FOOD!', b.x, b.y - 56);
  }
  if (b.state === 'trapped') drawTrappedMark(ctx, b);
  beastHpBar(ctx, b, -64);
}

function drawHound(ctx, game, b) {
  const dir = b.facing;
  const bob = Math.sin(b.phase * 1.8) * 2;
  drawShadow(ctx, b.x, b.y + 4, 30);
  ctx.strokeStyle = PALETTE.hound;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(b.x - dir * 26, b.y - 22); ctx.quadraticCurveTo(b.x - dir * 40, b.y - 34, b.x - dir * 36, b.y - 44); ctx.stroke();
  // Ember tail tip.
  ctx.fillStyle = PALETTE.houndEmber;
  ctx.beginPath(); ctx.arc(b.x - dir * 36, b.y - 44, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.hound;
  ctx.beginPath(); ctx.ellipse(b.x, b.y - 19 + bob * 0.5, 31, 15, 0, 0, Math.PI * 2); ctx.fill();
  // Glowing ember cracks along the back.
  ctx.strokeStyle = PALETTE.houndEmber;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(b.x - 14, b.y - 30); ctx.lineTo(b.x - 4, b.y - 22); ctx.lineTo(b.x - 10, b.y - 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(b.x + 8, b.y - 32); ctx.lineTo(b.x + 16, b.y - 24); ctx.stroke();
  const legSwing = Math.sin(b.phase * 2.6) * 6;
  ctx.fillStyle = PALETTE.hound;
  ctx.fillRect(b.x - 19, b.y - 11, 7, 13 + legSwing * 0.3);
  ctx.fillRect(b.x + 12, b.y - 11, 7, 13 - legSwing * 0.3);
  ctx.beginPath(); ctx.arc(b.x + dir * 31, b.y - 29 + bob * 0.5, 13, 0, Math.PI * 2); ctx.fill();
  // Floppy ember ears.
  ctx.fillStyle = '#2e1a1a';
  ctx.beginPath(); ctx.ellipse(b.x + dir * 24, b.y - 36 + bob * 0.5, 5, 9, dir * 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.houndEmber;
  ctx.beginPath(); ctx.arc(b.x + dir * 34, b.y - 32 + bob * 0.5, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(b.x + dir * 40, b.y - 24 + bob * 0.5);
  ctx.lineTo(b.x + dir * 44, b.y - 18 + bob * 0.5);
  ctx.lineTo(b.x + dir * 47, b.y - 24 + bob * 0.5);
  ctx.closePath(); ctx.fill();
  if (b.state === 'trapped') drawTrappedMark(ctx, b);
  beastHpBar(ctx, b, -64);
}

export function drawBeast(ctx, game, b) {
  ctx.save();
  if (b.hurtT > 0 && Math.floor(game.time * 16) % 2 === 0) ctx.globalAlpha = 0.5;
  if (b.type === 'wolf') drawWolf(ctx, game, b);
  else if (b.type === 'boar') drawBoar(ctx, game, b);
  else if (b.type === 'bat') drawBat(ctx, game, b);
  else if (b.type === 'wisp') drawWisp(ctx, game, b);
  else if (b.type === 'lynx') drawLynx(ctx, game, b);
  else drawHound(ctx, game, b);
  ctx.restore();
}

export function drawBoss(ctx, game) {
  const boss = game.boss;
  if (!boss || !boss.active) return;
  const dir = boss.facing;
  const telegraph = boss.state === 'telegraph';
  const stagger = boss.state === 'stagger';
  const shake = telegraph ? Math.sin(game.time * 36) * 3 : 0;
  ctx.save();
  if (boss.hurtT > 0 && Math.floor(game.time * 16) % 2 === 0) ctx.globalAlpha = 0.55;
  ctx.translate(shake, 0);
  drawShadow(ctx, boss.x, boss.y + 6, 58);
  // Ember aura.
  drawGlow(ctx, boss.x, boss.y - 34, 110, 0.3);
  // Legs.
  ctx.fillStyle = '#241a2e';
  const legSwing = Math.sin(boss.phase * 1.8) * 6;
  ctx.fillRect(boss.x - 34, boss.y - 20, 12, 22 + legSwing * 0.3);
  ctx.fillRect(boss.x - 10, boss.y - 20, 12, 22 - legSwing * 0.3);
  ctx.fillRect(boss.x + 14, boss.y - 20, 12, 22 + legSwing * 0.3);
  ctx.fillRect(boss.x + 30, boss.y - 20, 12, 22 - legSwing * 0.3);
  // Massive body with ember cracks.
  ctx.fillStyle = PALETTE.bossBody;
  ctx.beginPath(); ctx.ellipse(boss.x, boss.y - 36, 58, 32, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.bossEmber;
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(boss.x - 30, boss.y - 52); ctx.lineTo(boss.x - 14, boss.y - 36); ctx.lineTo(boss.x - 24, boss.y - 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(boss.x + 10, boss.y - 58); ctx.lineTo(boss.x + 24, boss.y - 40); ctx.lineTo(boss.x + 14, boss.y - 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(boss.x - 2, boss.y - 62); ctx.lineTo(boss.x + 4, boss.y - 48); ctx.stroke();
  // Spined back.
  ctx.fillStyle = '#241a2e';
  for (let i = 0; i < 6; i += 1) {
    const sx = boss.x - 44 + i * 17;
    ctx.beginPath();
    ctx.moveTo(sx, boss.y - 62);
    ctx.lineTo(sx + 7, boss.y - 84 - (i % 2) * 6);
    ctx.lineTo(sx + 14, boss.y - 62);
    ctx.closePath(); ctx.fill();
  }
  // Head: horns, ember eyes, fangs.
  ctx.fillStyle = PALETTE.bossBody;
  ctx.beginPath(); ctx.ellipse(boss.x + dir * 56, boss.y - 40, 24, 19, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d8d2c0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(boss.x + dir * 46, boss.y - 56);
  ctx.quadraticCurveTo(boss.x + dir * 38, boss.y - 78, boss.x + dir * 52, boss.y - 84);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(boss.x + dir * 64, boss.y - 54);
  ctx.quadraticCurveTo(boss.x + dir * 66, boss.y - 74, boss.x + dir * 78, boss.y - 78);
  ctx.stroke();
  ctx.fillStyle = '#ff5a2e';
  ctx.beginPath(); ctx.arc(boss.x + dir * 60, boss.y - 44, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(boss.x + dir * 68, boss.y - 30);
  ctx.lineTo(boss.x + dir * 73, boss.y - 21);
  ctx.lineTo(boss.x + dir * 78, boss.y - 30);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(boss.x + dir * 60, boss.y - 29);
  ctx.lineTo(boss.x + dir * 64, boss.y - 22);
  ctx.lineTo(boss.x + dir * 67, boss.y - 29);
  ctx.closePath(); ctx.fill();
  // Telegraph: pawing dust, warning mark and the lunge line.
  if (telegraph) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('!', boss.x, boss.y - 104);
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('COUNTER NOW!', boss.x, boss.y - 84);
    ctx.fillStyle = 'rgba(200, 170, 130, 0.6)';
    ctx.beginPath(); ctx.arc(boss.x - dir * 40 + Math.sin(game.time * 18) * 8, boss.y - 4, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 90, 46, 0.55)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(boss.x + dir * 60, boss.y - 30);
    ctx.lineTo(boss.tx, boss.ty - 20);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (stagger) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('STAGGERED!', boss.x, boss.y - 100);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 3; i += 1) {
      const a = game.time * 3 + i * 2.1;
      ctx.beginPath(); ctx.arc(boss.x + Math.cos(a) * 26, boss.y - 78 + Math.sin(a) * 6, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawRabbit(ctx, game, r) {
  const hop = Math.abs(Math.sin(r.phase)) * 8;
  drawShadow(ctx, r.x, r.y + 3, 15);
  ctx.fillStyle = PALETTE.rabbit;
  ctx.beginPath(); ctx.ellipse(r.x, r.y - 9 - hop, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(r.x + r.dir * 13, r.y - 15 - hop, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r.x + r.dir * 10, r.y - 27 - hop, 3, 9, r.dir * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r.x + r.dir * 15, r.y - 27 - hop, 3, 9, r.dir * 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a0b4';
  ctx.beginPath(); ctx.arc(r.x + r.dir * 19, r.y - 14 - hop, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(r.x - r.dir * 15, r.y - 11 - hop, 4.5, 0, Math.PI * 2); ctx.fill();
}

export function drawProjectiles(ctx, game) {
  ctx.strokeStyle = '#d8d2c0';
  ctx.lineWidth = 3;
  for (const a of game.projectiles) {
    const ang = Math.atan2(a.vy, a.vx);
    ctx.beginPath();
    ctx.moveTo(a.x - Math.cos(ang) * 14, a.y - Math.sin(ang) * 14);
    ctx.lineTo(a.x, a.y);
    ctx.stroke();
    ctx.fillStyle = '#8fd0e8';
    ctx.beginPath(); ctx.arc(a.x, a.y, 3, 0, Math.PI * 2); ctx.fill();
  }
}

/** Weather grading + vignette laid over the world (under the HUD). */
export function drawAtmosphere(ctx, game, light) {
  const wk = game.world.weatherKey;
  if (wk === 'mist') {
    ctx.fillStyle = 'rgba(196, 207, 198, 0.16)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(230, 238, 232, 0.20)';
    for (let i = 0; i < 4; i += 1) {
      const bx = ((i * 380 + game.time * 14) % (FIELD.width + 300)) - 150;
      ctx.beginPath(); ctx.ellipse(bx, 300 + i * 70, 220, 30, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (wk === 'ember') {
    ctx.fillStyle = 'rgba(224, 122, 62, 0.07)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  if (wk === 'storm') {
    ctx.fillStyle = 'rgba(61, 50, 48, 0.10)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  // Dusk/night vignette: the dark closes in at the edges.
  const dark = Math.max(0, 1 - light);
  if (dark > 0.12) {
    const vg = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 320, FIELD.width / 2, FIELD.height / 2, 820);
    vg.addColorStop(0, 'rgba(4, 6, 14, 0)');
    vg.addColorStop(1, `rgba(4, 6, 14, ${dark * 0.62})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}

export function drawWorld(ctx, game) {
  const light = drawSky(ctx, game);
  drawGround(ctx, game, light);
  const w = game.world;
  const drawables = [];
  for (const n of w.nodes) drawables.push({ y: n.y, fn: () => drawNode(ctx, game, n, light) });
  for (const s of w.structures) drawables.push({ y: s.y, fn: () => drawStructure(ctx, game, s, light) });
  for (const t of w.traps) drawables.push({ y: t.y, fn: () => drawTrap(ctx, game, t) });
  for (const r of game.rabbits) drawables.push({ y: r.y, fn: () => drawRabbit(ctx, game, r) });
  for (const b of game.beasts) drawables.push({ y: b.y, fn: () => drawBeast(ctx, game, b) });
  if (game.boss && game.boss.active) drawables.push({ y: game.boss.y, fn: () => drawBoss(ctx, game) });
  drawables.push({ y: game.player.y, fn: () => drawPlayer(ctx, game) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  drawProjectiles(ctx, game);
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  drawAtmosphere(ctx, game, light);
  return light;
}

export { BOSS };
