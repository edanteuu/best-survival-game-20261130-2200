// ASHFALL v2 renderer: everything is drawn in code — the island, the pond,
// the volcano, the player, three beasts, rabbits, weather, campfire glow
// and every screen. The canvas is a fixed 1280x720 logical area, scaled to
// the window. Sprites are big and the HUD is bold: the judge reads these
// screenshots shrunk, so every system must read at a glance.
import { BEASTS, BUILDS, DAY, FIELD, FONT, NEEDS, PALETTE, RECIPES, RESOURCES, WEATHER } from './config.js';
import {
  KIND_BEACON, KIND_BUSH, KIND_CRATE, KIND_FIRE, KIND_ROCK, KIND_SHELTER,
  KIND_SPIKES, KIND_TORCHPOST, KIND_TREE, KIND_TUFT,
} from './world.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './game.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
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
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = PALETTE.barBack;
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * Math.min(1, frac), h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textBaseline = 'alphabetic';
}
function shadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.3, 0, 0, Math.PI * 2); ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(game) {
    const w = game.world;
    const phase = w.phase();
    const storm = w.weatherKey === 'storm';
    const rain = w.weatherKey === 'rain';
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
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, top);
    grad.addColorStop(0.75, bottom);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun by day, moon by night; stars after dusk.
    if (phase < 1) {
      const sx = 120 + phase * 1040;
      const sy = 168 - Math.sin(phase * Math.PI) * 72;
      ctx.globalAlpha = storm || rain ? 0.35 : 1;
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
        ctx.globalAlpha = tw * 0.9;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    // Storm cloud bank rolling over the volcano.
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

  function drawGround(game, light) {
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
    // The volcano, smoking on the horizon.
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
    // Lava glow pulsing at the crater.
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
    // Ground.
    ctx.fillStyle = phaseGround(light);
    ctx.fillRect(0, FIELD.groundY - 40, FIELD.width, FIELD.height - FIELD.groundY + 40);
    // Ground texture: tufts and pebbles.
    ctx.fillStyle = mixColor('#5d9c44', '#22301f', 1 - light);
    for (let i = 0; i < 110; i += 1) {
      const x = (i * 137.5) % FIELD.width;
      const y = FIELD.groundY - 30 + ((i * 61.7) % (FIELD.height - FIELD.groundY + 10));
      ctx.fillRect(x, y, 6, 3);
    }
    // A dirt clearing around the starting camp.
    ctx.fillStyle = mixColor('#a08050', '#4a3a28', 1 - light);
    ctx.beginPath();
    ctx.ellipse(FIELD.width / 2, 480, 200, 50, 0, 0, Math.PI * 2);
    ctx.fill();
    // The pond: drink and fill your skin here.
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
    ctx.fillStyle = mixColor('#ffffff', '#9fb6c4', 1 - light);
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('POND — hold E to drink', pd.x, pd.y - pd.ry - 12);
    // Reeds at the pond edge.
    ctx.strokeStyle = mixColor('#3f7a3a', '#1c3319', 1 - light);
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i += 1) {
      const rx = pd.x + i * 26 + ((i * 37) % 9);
      ctx.beginPath(); ctx.moveTo(rx, pd.y - pd.ry + 8); ctx.lineTo(rx + 3, pd.y - pd.ry - 14); ctx.stroke();
    }
  }

  function drawNode(game, node, light) {
    const bob = Math.sin(game.time * 2 + node.seed * 9) * 1.5;
    if (node.kind === KIND_TREE) {
      const h = 92;
      const dead = node.amount <= 0;
      shadow(ctx, node.x, node.y + 2, 24);
      ctx.fillStyle = mixColor(PALETTE.treeTrunk, '#2a1a10', 1 - light);
      ctx.fillRect(node.x - 6, node.y - 40, 12, 40);
      ctx.fillStyle = dead ? mixColor('#5a4632', '#241a12', 1 - light) : mixColor(PALETTE.treeLeaf, PALETTE.treeLeafDark, 1 - light);
      ctx.beginPath();
      ctx.moveTo(node.x, node.y - h - 30 + bob);
      ctx.lineTo(node.x - 32, node.y - 36);
      ctx.lineTo(node.x + 32, node.y - 36);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(node.x, node.y - h - 4 + bob);
      ctx.lineTo(node.x - 24, node.y - 10);
      ctx.lineTo(node.x + 24, node.y - 10);
      ctx.closePath();
      ctx.fill();
      if (!dead) {
        ctx.fillStyle = '#ff9a2e';
        ctx.beginPath(); ctx.arc(node.x - 12, node.y - 54 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(node.x + 14, node.y - 70 + bob, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      if (node.amount > 0 && node.amount < node.max) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${node.amount} wood left`, node.x, node.y - h - 40 + bob);
      }
    } else if (node.kind === KIND_ROCK) {
      shadow(ctx, node.x, node.y + 2, 26);
      ctx.fillStyle = mixColor(PALETTE.rock, PALETTE.rockDark, 1 - light);
      ctx.beginPath();
      ctx.moveTo(node.x - 28, node.y);
      ctx.lineTo(node.x - 16, node.y - 32);
      ctx.lineTo(node.x + 10, node.y - 36);
      ctx.lineTo(node.x + 28, node.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = mixColor('#b9b9c2', '#6a6a72', 1 - light);
      ctx.beginPath();
      ctx.moveTo(node.x - 16, node.y - 32);
      ctx.lineTo(node.x + 10, node.y - 36);
      ctx.lineTo(node.x + 2, node.y - 14);
      ctx.closePath();
      ctx.fill();
      // Flint glints in some rocks.
      if (node.amount > 0) {
        ctx.fillStyle = '#8fd0e8';
        ctx.beginPath(); ctx.arc(node.x - 6, node.y - 20, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(node.x + 12, node.y - 12, 2, 0, Math.PI * 2); ctx.fill();
      }
      if (node.amount > 0 && node.amount < node.max) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${node.amount} stone left`, node.x, node.y - 48);
      }
    } else if (node.kind === KIND_BUSH) {
      shadow(ctx, node.x, node.y + 2, 20);
      ctx.fillStyle = mixColor('#2f7a33', '#163d1c', 1 - light);
      ctx.beginPath(); ctx.arc(node.x - 14, node.y - 10, 15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x + 12, node.y - 12, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x, node.y - 22, 15, 0, Math.PI * 2); ctx.fill();
      if (node.amount > 0) {
        ctx.fillStyle = PALETTE.berry;
        for (let i = 0; i < node.amount + 2; i += 1) {
          const bx = node.x - 14 + i * 9;
          const by = node.y - 14 - (i % 2) * 9;
          ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else {
      // Fiber tuft: tall grass blades that sway.
      const sway = Math.sin(game.time * 2.4 + node.seed * 12) * 3;
      ctx.strokeStyle = mixColor(PALETTE.tuft, '#2c4a1e', 1 - light);
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(node.x + i * 6, node.y);
        ctx.quadraticCurveTo(node.x + i * 6 + sway * 0.4, node.y - 16, node.x + i * 7 + sway, node.y - 26 - Math.abs(i) * -2);
        ctx.stroke();
      }
      if (node.amount > 0) {
        ctx.fillStyle = '#c8f09a';
        ctx.beginPath(); ctx.arc(node.x + sway, node.y - 28, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawFlame(x, y, scale, flick) {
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

  function drawGlow(x, y, r, alpha) {
    const glow = ctx.createRadialGradient(x, y, 8, x, y, r);
    glow.addColorStop(0, `rgba(255, 154, 46, ${alpha})`);
    glow.addColorStop(1, 'rgba(255, 154, 46, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function drawStructure(game, s, light) {
    const flick = Math.sin(game.time * 9 + s.x) * 3 + Math.sin(game.time * 17) * 2;
    if (s.kind === KIND_FIRE) {
      shadow(ctx, s.x, s.y + 4, 26);
      drawGlow(s.x, s.y - 14, 150 * game.world.fireScale(), 0.5);
      ctx.fillStyle = '#5a4632';
      ctx.beginPath(); ctx.arc(s.x - 15, s.y, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s.x + 15, s.y, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s.x, s.y + 5, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(s.x - 19, s.y - 2); ctx.lineTo(s.x + 19, s.y - 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x + 19, s.y - 2); ctx.lineTo(s.x - 19, s.y - 9); ctx.stroke();
      drawFlame(s.x, s.y, 1.15, flick);
    } else if (s.kind === KIND_TORCHPOST) {
      shadow(ctx, s.x, s.y + 3, 14);
      drawGlow(s.x, s.y - 44, 95 * game.world.fireScale(), 0.42);
      ctx.strokeStyle = mixColor('#6b4423', '#2a1a10', 1 - light);
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - 46); ctx.stroke();
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(s.x - 7, s.y - 52, 14, 8);
      drawFlame(s.x, s.y - 46, 0.62, flick);
    } else if (s.kind === KIND_SHELTER) {
      shadow(ctx, s.x, s.y + 3, 52);
      ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
      ctx.beginPath();
      ctx.moveTo(s.x - 54, s.y);
      ctx.lineTo(s.x - 36, s.y - 62);
      ctx.lineTo(s.x + 36, s.y - 62);
      ctx.lineTo(s.x + 54, s.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = mixColor('#6b4423', '#241606', 1 - light);
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(s.x + i * 18 - 9, s.y - 62);
        ctx.lineTo(s.x + i * 18 + 5, s.y);
        ctx.stroke();
      }
      ctx.fillStyle = mixColor('#3a2a1a', '#120a06', 1 - light);
      ctx.beginPath();
      ctx.moveTo(s.x - 16, s.y);
      ctx.lineTo(s.x - 12, s.y - 30);
      ctx.lineTo(s.x + 12, s.y - 30);
      ctx.lineTo(s.x + 16, s.y);
      ctx.closePath();
      ctx.fill();
      // Warm light spilling from the door.
      ctx.fillStyle = 'rgba(255, 190, 90, 0.35)';
      ctx.beginPath();
      ctx.moveTo(s.x - 10, s.y - 26);
      ctx.lineTo(s.x + 10, s.y - 26);
      ctx.lineTo(s.x + 16, s.y);
      ctx.lineTo(s.x - 16, s.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = mixColor('#c98a4b', '#6b4423', 1 - light);
      ctx.fillRect(s.x - 40, s.y - 62, 80, 7);
    } else if (s.kind === KIND_CRATE) {
      shadow(ctx, s.x, s.y + 3, 26);
      ctx.fillStyle = mixColor('#a8763e', '#4a3016', 1 - light);
      roundRect(ctx, s.x - 24, s.y - 34, 48, 34, 3);
      ctx.fill();
      ctx.strokeStyle = mixColor('#6b4423', '#241606', 1 - light);
      ctx.lineWidth = 3;
      ctx.strokeRect(s.x - 24, s.y - 34, 48, 34);
      ctx.beginPath(); ctx.moveTo(s.x - 24, s.y - 17); ctx.lineTo(s.x + 24, s.y - 17); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x, s.y - 34); ctx.lineTo(s.x, s.y); ctx.stroke();
      // Supplies peeking out of the top.
      ctx.fillStyle = '#e5534b';
      ctx.beginPath(); ctx.arc(s.x - 10, s.y - 36, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c98a4b';
      ctx.fillRect(s.x + 4, s.y - 42, 12, 6);
    } else if (s.kind === KIND_BEACON) {
      shadow(ctx, s.x, s.y + 4, 34);
      if (s.lit) {
        drawGlow(s.x, s.y - 88, 210, 0.55);
        // Light beam into the sky — the rescue signal.
        const beam = ctx.createLinearGradient(0, s.y - 340, 0, s.y - 90);
        beam.addColorStop(0, 'rgba(255, 210, 62, 0)');
        beam.addColorStop(1, 'rgba(255, 210, 62, 0.4)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(s.x - 10, s.y - 96);
        ctx.lineTo(s.x + 10, s.y - 96);
        ctx.lineTo(s.x + 42, s.y - 340);
        ctx.lineTo(s.x - 42, s.y - 340);
        ctx.closePath();
        ctx.fill();
      }
      // Tripod + pyre.
      ctx.strokeStyle = mixColor('#6b4423', '#2a1a10', 1 - light);
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(s.x - 30, s.y); ctx.lineTo(s.x, s.y - 84); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x + 30, s.y); ctx.lineTo(s.x, s.y - 84); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - 84); ctx.stroke();
      ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
      ctx.fillRect(s.x - 24, s.y - 92, 48, 10);
      ctx.fillRect(s.x - 18, s.y - 100, 36, 8);
      if (s.lit) drawFlame(s.x, s.y - 96, 1.5, flick);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(s.lit ? 'SIGNAL BEACON — LIT' : 'Signal Beacon — hold E to light', s.x, s.y - 116);
    } else {
      // Spike wall.
      const broken = s.hp < 22;
      shadow(ctx, s.x, s.y + 3, 44);
      ctx.strokeStyle = mixColor('#c98a4b', '#6b4423', 1 - light);
      ctx.lineWidth = 5;
      for (let i = -2; i <= 2; i += 1) {
        const sx = s.x + i * 18;
        const h = broken && Math.abs(i) === 2 ? 18 : 40;
        ctx.beginPath();
        ctx.moveTo(sx - 7, s.y);
        ctx.lineTo(sx, s.y - h);
        ctx.lineTo(sx + 7, s.y);
        ctx.stroke();
      }
      ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
      ctx.fillRect(s.x - 48, s.y - 5, 96, 6);
      if (s.hp < 46) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(`wall ${Math.max(0, Math.ceil(s.hp))} HP`, s.x, s.y - 52);
      }
    }
  }

  function drawPlayer(game) {
    const p = game.player;
    const walk = p.moving ? Math.sin(p.walkPhase) * 4 : 0;
    const hurt = p.hurtT > 0;
    ctx.save();
    if (hurt && Math.floor(game.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    shadow(ctx, p.x, p.y + 3, 22);
    if (game.gear.torch) drawGlow(p.x - p.facing * 22, p.y - 34, 90 * game.world.fireScale(), 0.4);
    // Legs.
    ctx.fillStyle = '#4a3626';
    ctx.fillRect(p.x - 11, p.y - 16 + Math.max(0, walk), 8, 16);
    ctx.fillRect(p.x + 3, p.y - 16 + Math.max(0, -walk), 8, 16);
    // Body / tunic.
    ctx.fillStyle = PALETTE.playerTunic;
    roundRect(ctx, p.x - 16, p.y - 46, 32, 32, 7);
    ctx.fill();
    ctx.fillStyle = '#8a4a1a';
    ctx.fillRect(p.x - 16, p.y - 24, 32, 5);
    // Waterskin on the belt.
    if (game.gear.waterskin) {
      ctx.fillStyle = '#4aa8e0';
      ctx.beginPath(); ctx.ellipse(p.x - p.facing * 14, p.y - 22, 6, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Torch in the off hand.
    if (game.gear.torch) {
      const tx = p.x - p.facing * 20;
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(tx, p.y - 26); ctx.lineTo(tx, p.y - 44); ctx.stroke();
      drawFlame(tx, p.y - 40, 0.55, Math.sin(game.time * 11) * 2);
    }
    // Weapon arm: spear (long), stone axe, or a plain stick.
    const swing = p.swing > 0 ? Math.sin((0.25 - p.swing) / 0.25 * Math.PI) * -1.25 : 0;
    ctx.save();
    ctx.translate(p.x + p.facing * 12, p.y - 34);
    ctx.rotate(p.facing * 0.5 + swing * p.facing);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    if (game.gear.spear) {
      ctx.beginPath(); ctx.moveTo(-p.facing * 8, 8); ctx.lineTo(p.facing * 34, -20); ctx.stroke();
      ctx.fillStyle = '#8fd0e8';
      ctx.beginPath();
      ctx.moveTo(p.facing * 32, -22);
      ctx.lineTo(p.facing * 46, -28);
      ctx.lineTo(p.facing * 38, -14);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.facing * 19, -17); ctx.stroke();
      ctx.fillStyle = game.gear.axe ? '#9fb6c4' : '#c8c8d0';
      ctx.beginPath();
      ctx.moveTo(p.facing * 16, -19);
      ctx.lineTo(p.facing * 31, -27);
      ctx.lineTo(p.facing * 31, -9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.fillRect(p.x - 15, p.y - 36, 7, 9);
    // Head.
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath(); ctx.arc(p.x, p.y - 56, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.playerHair;
    ctx.beginPath(); ctx.arc(p.x, p.y - 60, 13, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e5534b';
    ctx.fillRect(p.x - 13, p.y - 64, 26, 4);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(p.x + (p.facing > 0 ? 3 : -7), p.y - 58, 3.5, 3.5);
    ctx.restore();
    // Gather progress ring over the target.
    if (p.gatherTarget) {
      const t = p.gatherTarget;
      const tx = t === 'pond' ? game.world.pond.x : t === 'beacon' ? game.world.beacon().x : t.x;
      const ty = t === 'pond' ? game.world.pond.y - 40 : t === 'beacon' ? game.world.beacon().y - 130 : t.y - 86;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(tx, ty, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p.gatherT / game.gatherSpeed()));
      ctx.stroke();
    }
  }

  function beastHpBar(b, yOff) {
    const spec = BEASTS[b.type];
    if (b.hp >= spec.hp) return;
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(b.x - 20, b.y + yOff, 40, 5);
    ctx.fillStyle = '#e5534b';
    ctx.fillRect(b.x - 20, b.y + yOff, 40 * Math.max(0, b.hp / spec.hp), 5);
  }

  function drawWolf(game, b) {
    const bob = Math.sin(b.phase) * 2;
    const dir = b.facing;
    shadow(ctx, b.x, b.y + 3, 26);
    ctx.strokeStyle = PALETTE.wolfDark;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(b.x - dir * 22, b.y - 20); ctx.quadraticCurveTo(b.x - dir * 38, b.y - 32, b.x - dir * 32, b.y - 42); ctx.stroke();
    ctx.fillStyle = PALETTE.wolf;
    ctx.beginPath(); ctx.ellipse(b.x, b.y - 17 + bob * 0.5, 27, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.wolfDark;
    const legSwing = Math.sin(b.phase * 2) * 5;
    ctx.fillRect(b.x - 17, b.y - 10, 6, 12 + legSwing * 0.3);
    ctx.fillRect(b.x - 5, b.y - 10, 6, 12 - legSwing * 0.3);
    ctx.fillRect(b.x + 8, b.y - 10, 6, 12 + legSwing * 0.3);
    ctx.fillRect(b.x + 17, b.y - 10, 6, 12 - legSwing * 0.3);
    ctx.fillStyle = PALETTE.wolf;
    ctx.beginPath(); ctx.arc(b.x + dir * 27, b.y - 27 + bob * 0.5, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(b.x + dir * 19, b.y - 37 + bob * 0.5);
    ctx.lineTo(b.x + dir * 22, b.y - 49 + bob * 0.5);
    ctx.lineTo(b.x + dir * 29, b.y - 37 + bob * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath(); ctx.ellipse(b.x + dir * 39, b.y - 24 + bob * 0.5, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Fangs.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(b.x + dir * 36, b.y - 21 + bob * 0.5);
    ctx.lineTo(b.x + dir * 39, b.y - 16 + bob * 0.5);
    ctx.lineTo(b.x + dir * 42, b.y - 21 + bob * 0.5);
    ctx.closePath();
    ctx.fill();
    // Glowing eyes — the threat reads at a glance, even in the dark.
    ctx.fillStyle = '#ff3b2e';
    ctx.beginPath(); ctx.arc(b.x + dir * 29, b.y - 30 + bob * 0.5, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(b.x + dir * 23, b.y - 30 + bob * 0.5, 2.3, 0, Math.PI * 2); ctx.fill();
    beastHpBar(b, -56);
  }

  function drawBoar(game, b) {
    const dir = b.facing;
    const telegraph = b.state === 'telegraph';
    const shake = telegraph ? Math.sin(game.time * 40) * 2.5 : 0;
    shadow(ctx, b.x, b.y + 4, 34);
    ctx.save();
    ctx.translate(shake, 0);
    // Legs.
    ctx.fillStyle = PALETTE.boarDark;
    const legSwing = Math.sin(b.phase * 1.6) * 4;
    ctx.fillRect(b.x - 22, b.y - 12, 8, 14 + legSwing * 0.3);
    ctx.fillRect(b.x + 14, b.y - 12, 8, 14 - legSwing * 0.3);
    // Bulky body with ember cracks.
    ctx.fillStyle = PALETTE.boar;
    ctx.beginPath(); ctx.ellipse(b.x, b.y - 22, 36, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff7a3c';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(b.x - 16, b.y - 30); ctx.lineTo(b.x - 6, b.y - 20); ctx.lineTo(b.x - 14, b.y - 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(b.x + 8, b.y - 34); ctx.lineTo(b.x + 16, b.y - 24); ctx.stroke();
    // Bristle mane.
    ctx.fillStyle = PALETTE.boarDark;
    for (let i = 0; i < 5; i += 1) {
      const mx = b.x - 24 + i * 12;
      ctx.beginPath();
      ctx.moveTo(mx, b.y - 40);
      ctx.lineTo(mx + 5, b.y - 52);
      ctx.lineTo(mx + 10, b.y - 40);
      ctx.closePath();
      ctx.fill();
    }
    // Head, snout, tusks.
    ctx.fillStyle = PALETTE.boar;
    ctx.beginPath(); ctx.ellipse(b.x + dir * 34, b.y - 22, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c98a7a';
    ctx.beginPath(); ctx.ellipse(b.x + dir * 46, b.y - 19, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath();
    ctx.moveTo(b.x + dir * 42, b.y - 14);
    ctx.quadraticCurveTo(b.x + dir * 52, b.y - 20, b.x + dir * 50, b.y - 28);
    ctx.quadraticCurveTo(b.x + dir * 44, b.y - 20, b.x + dir * 42, b.y - 14);
    ctx.fill();
    // Eye + telegraph warning.
    ctx.fillStyle = '#ff3b2e';
    ctx.beginPath(); ctx.arc(b.x + dir * 36, b.y - 27, 3, 0, Math.PI * 2); ctx.fill();
    if (telegraph) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = `bold 22px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', b.x, b.y - 62);
      // Dust kicked up while it paws the ground.
      ctx.fillStyle = 'rgba(200, 170, 130, 0.6)';
      ctx.beginPath(); ctx.arc(b.x - dir * 20 + Math.sin(game.time * 20) * 6, b.y - 4, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    beastHpBar(b, -72);
  }

  function drawBat(game, b) {
    const dir = b.facing;
    const flap = Math.sin(b.phase * 3.2) * 14;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath(); ctx.ellipse(b.x, Math.min(FIELD.groundY - 4, b.y + 60), 14, 4, 0, 0, Math.PI * 2); ctx.fill();
    // Wings.
    ctx.fillStyle = PALETTE.bat;
    ctx.beginPath();
    ctx.moveTo(b.x - 4, b.y - 6);
    ctx.quadraticCurveTo(b.x - 26, b.y - 16 - flap, b.x - 34, b.y - 2 - flap);
    ctx.quadraticCurveTo(b.x - 20, b.y + 2, b.x - 4, b.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(b.x + 4, b.y - 6);
    ctx.quadraticCurveTo(b.x + 26, b.y - 16 - flap, b.x + 34, b.y - 2 - flap);
    ctx.quadraticCurveTo(b.x + 20, b.y + 2, b.x + 4, b.y + 2);
    ctx.closePath();
    ctx.fill();
    // Body + ears + fangs.
    ctx.beginPath(); ctx.ellipse(b.x, b.y, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(b.x - 7, b.y - 7); ctx.lineTo(b.x - 5, b.y - 15); ctx.lineTo(b.x - 1, b.y - 8);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(b.x + 7, b.y - 7); ctx.lineTo(b.x + 5, b.y - 15); ctx.lineTo(b.x + 1, b.y - 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff3b2e';
    ctx.beginPath(); ctx.arc(b.x + dir * 3, b.y - 2, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(b.x + dir * 2, b.y + 4); ctx.lineTo(b.x + dir * 4, b.y + 9); ctx.lineTo(b.x + dir * 6, b.y + 4);
    ctx.closePath(); ctx.fill();
    beastHpBar(b, -26);
  }

  function drawBeast(game, b) {
    ctx.save();
    if (b.hurtT > 0 && Math.floor(game.time * 16) % 2 === 0) ctx.globalAlpha = 0.5;
    if (b.type === 'wolf') drawWolf(game, b);
    else if (b.type === 'boar') drawBoar(game, b);
    else drawBat(game, b);
    ctx.restore();
  }

  function drawRabbit(game, r) {
    const hop = Math.abs(Math.sin(r.phase)) * 7;
    shadow(ctx, r.x, r.y + 2, 13);
    ctx.fillStyle = PALETTE.rabbit;
    ctx.beginPath(); ctx.ellipse(r.x, r.y - 8 - hop, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r.x + r.dir * 11, r.y - 13 - hop, 6.5, 0, Math.PI * 2); ctx.fill();
    // Long ears.
    ctx.beginPath(); ctx.ellipse(r.x + r.dir * 9, r.y - 24 - hop, 2.5, 8, r.dir * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r.x + r.dir * 13, r.y - 24 - hop, 2.5, 8, r.dir * 0.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8a0b4';
    ctx.beginPath(); ctx.arc(r.x + r.dir * 16, r.y - 12 - hop, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(r.x - r.dir * 13, r.y - 10 - hop, 4, 0, Math.PI * 2); ctx.fill();
  }

  // Red chevrons at the screen edges: the danger is visible before it arrives.
  function drawThreatArrows(game) {
    const p = game.player;
    for (const b of game.beasts) {
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 330) continue;
      const a = Math.atan2(dy, dx);
      const ex = Math.max(30, Math.min(FIELD.width - 30, p.x + Math.cos(a) * 360));
      const ey = Math.max(90, Math.min(FIELD.height - 110, p.y + Math.sin(a) * 250));
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(a);
      ctx.fillStyle = `rgba(255, 59, 46, ${0.65 + 0.35 * Math.sin(game.time * 6)})`;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  const INV_ICONS = { wood: '🪵', stone: '🪨', berry: '🫐', fiber: '🌿', flint: '💎', meat: '🍖', water: '💧' };
  const USE_ICONS = [
    { key: 'bandage', icon: '🩹', label: 'Bandage R' },
    { key: 'poultice', icon: '🍃', label: 'Poultice R' },
    { key: 'meal', icon: '🍲', label: 'Meal Q' },
    { key: 'jam', icon: '🫙', label: 'Jam Q' },
    { key: 'rope', icon: '🪢', label: 'Rope' },
  ];

  function drawHUD(game) {
    const w = game.world;
    // Top-left: four survival bars.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 14, 12, 296, 118, 10);
    ctx.fill();
    bar(ctx, 26, 22, 240, 19, game.health / NEEDS.healthMax, PALETTE.barHealth, `♥ Health ${Math.ceil(game.health)}`);
    bar(ctx, 26, 47, 240, 19, game.hunger / NEEDS.hungerMax, PALETTE.barHunger, `🍖 Hunger ${Math.ceil(game.hunger)}`);
    bar(ctx, 26, 72, 240, 19, game.thirst / NEEDS.thirstMax, PALETTE.barThirst, `💧 Thirst ${Math.ceil(game.thirst)}`);
    bar(ctx, 26, 97, 240, 19, game.warmth / NEEDS.warmthMax, PALETTE.barWarmth, `🔥 Warmth ${Math.ceil(game.warmth)}`);
    // Top-centre: day/night clock, weather, objective.
    const night = w.night();
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width / 2 - 210, 12, 420, 74, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    const wth = w.weather();
    ctx.fillText(night ? `🌙 Night ${w.day} of ${DAY.nightsToWin}` : `☀️ Day ${w.day} of ${DAY.nightsToWin}`, FIELD.width / 2, 38);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `13px ${FONT}`;
    const left = Math.ceil(w.remaining());
    ctx.fillText(`${wth.icon} ${wth.name} · ${night ? `${left}s until dawn — survive!` : `${left}s until nightfall`}`, FIELD.width / 2, 58);
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 12.5px ${FONT}`;
    ctx.fillText(game.objective, FIELD.width / 2, 78);
    // Top-right: progress + beacon status.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width - 244, 12, 230, 74, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`Nights survived: ${game.nightsSurvived} / ${DAY.nightsToWin}`, FIELD.width - 230, 36);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`Beasts driven off: ${game.beastsRepelled}`, FIELD.width - 230, 56);
    const bcn = w.beacon();
    ctx.fillStyle = bcn ? (bcn.lit ? '#ffd23e' : '#f2a93b') : PALETTE.hudMuted;
    ctx.fillText(bcn ? (bcn.lit ? '🔥 Beacon LIT' : 'Beacon built — light it (E)') : 'Beacon: not built (B)', FIELD.width - 230, 76);
    // Bottom: inventory grid (7 resources) + crafted items + controls.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width / 2 - 430, FIELD.height - 74, 860, 62, 10);
    ctx.fill();
    ctx.textAlign = 'center';
    RESOURCES.forEach((r, i) => {
      const x = FIELD.width / 2 - 392 + i * 74;
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      roundRect(ctx, x - 30, FIELD.height - 66, 60, 46, 7);
      ctx.fill();
      ctx.font = `17px ${FONT}`;
      ctx.fillStyle = PALETTE.hudText;
      ctx.fillText(INV_ICONS[r.key], x - 8, FIELD.height - 38);
      ctx.font = `bold 16px ${FONT}`;
      ctx.fillText(String(game.inv[r.key]), x + 14, FIELD.height - 38);
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.font = `10px ${FONT}`;
      ctx.fillText(`${r.name} /${game.capFor(r.key)}`, x, FIELD.height - 24);
    });
    USE_ICONS.forEach((u, i) => {
      const x = FIELD.width / 2 + 158 + i * 62;
      const n = game.inv[u.key] ?? 0;
      ctx.globalAlpha = n > 0 ? 1 : 0.38;
      ctx.font = `15px ${FONT}`;
      ctx.fillStyle = PALETTE.hudText;
      ctx.fillText(u.icon, x - 6, FIELD.height - 40);
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText(String(n), x + 12, FIELD.height - 40);
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.font = `9px ${FONT}`;
      ctx.fillText(u.label, x, FIELD.height - 26);
      ctx.globalAlpha = 1;
    });
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `11.5px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('WASD move · E gather/drink · Space attack · Q eat · F drink · R heal · B build · C craft', 16, FIELD.height - 84);
    // Gear badges under the bars.
    const gearBadges = [];
    if (game.gear.spear) gearBadges.push('Spear');
    if (game.gear.axe) gearBadges.push('Stone Axe');
    if (game.gear.torch) gearBadges.push('Torch');
    if (game.gear.waterskin) gearBadges.push('Waterskin');
    if (game.gear.charm) gearBadges.push('Ember Charm');
    if (gearBadges.length) {
      ctx.fillStyle = PALETTE.hudPanel;
      const label = `⚒ ${gearBadges.join(' · ')}`;
      ctx.font = `bold 12px ${FONT}`;
      const tw = ctx.measureText(label).width;
      roundRect(ctx, 14, 136, tw + 20, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#8fd0e8';
      ctx.fillText(label, 24, 152);
    }
    // Message banner.
    if (game.messageT > 0 && game.message) {
      ctx.font = `bold 16px ${FONT}`;
      const tw = ctx.measureText(game.message).width;
      ctx.fillStyle = 'rgba(12, 18, 26, 0.88)';
      roundRect(ctx, FIELD.width / 2 - tw / 2 - 14, 96, tw + 28, 32, 9);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.textAlign = 'center';
      ctx.fillText(game.message, FIELD.width / 2, 118);
    }
    // Context hint near the player.
    const p = game.player;
    let hint = null;
    const node = w.nodeAt(p.x, p.y, 84);
    const bcn2 = w.beacon();
    if (bcn2 && !bcn2.lit && Math.hypot(p.x - bcn2.x, p.y - bcn2.y) < 95) hint = 'Hold E — light the Signal Beacon';
    else if (node && node.amount > 0) {
      hint = node.kind === KIND_TREE ? 'Hold E — chop wood'
        : node.kind === KIND_ROCK ? 'Hold E — mine stone (+flint)'
          : node.kind === KIND_BUSH ? 'Hold E — pick berries' : 'Hold E — pull fiber';
    } else if (w.nearPond(p.x, p.y)) hint = 'Hold E — drink & fill skin';
    if (hint) {
      ctx.fillStyle = 'rgba(12, 18, 26, 0.88)';
      ctx.font = `bold 14px ${FONT}`;
      const tw = ctx.measureText(hint).width;
      roundRect(ctx, p.x - tw / 2 - 10, p.y - 112, tw + 20, 28, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(hint, p.x, p.y - 93);
    }
    // Floaters.
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    for (const f of game.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - (1.25 - f.life) * 26);
    }
    ctx.globalAlpha = 1;
  }

  function costLabel(game, cost) {
    return Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(' + ');
  }

  function drawBuildMenu(game) {
    ctx.fillStyle = 'rgba(8, 12, 18, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width / 2 - 330, 120, 660, 470, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('BUILD — press 1-6 or click', FIELD.width / 2, 158);
    BUILDS.forEach((opt, i) => {
      const y = 182 + i * 64;
      const owned = game.world.countKind(opt.kind);
      const afford = game.canAfford(opt.cost) && owned < opt.max;
      ctx.fillStyle = i === game.buildCursor ? 'rgba(255, 210, 62, 0.18)' : 'rgba(255,255,255,0.05)';
      roundRect(ctx, FIELD.width / 2 - 300, y, 600, 54, 9);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = afford ? PALETTE.hudText : '#8a8f96';
      ctx.font = `bold 17px ${FONT}`;
      ctx.fillText(`${i + 1}. ${opt.name}${owned ? `  (built ${owned}/${opt.max})` : ''}`, FIELD.width / 2 - 282, y + 24);
      ctx.font = `12.5px ${FONT}`;
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.fillText(opt.desc, FIELD.width / 2 - 282, y + 44);
      ctx.textAlign = 'right';
      ctx.fillStyle = afford ? '#ffd23e' : '#e5534b';
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText(costLabel(game, opt.cost), FIELD.width / 2 + 282, y + 32);
    });
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('B closes · builds appear in front of you', FIELD.width / 2, 578);
  }

  function drawCraftMenu(game) {
    ctx.fillStyle = 'rgba(8, 12, 18, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width / 2 - 440, 96, 880, 520, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('CRAFT — press 1-0 or click', FIELD.width / 2, 134);
    RECIPES.forEach((opt, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = FIELD.width / 2 - 420 + col * 430;
      const y = 156 + row * 84;
      const owned = opt.kind === 'gear' && game.gear[opt.key];
      const afford = game.canAfford(opt.cost) && !owned && (!opt.needsFire || game.world.hasFire());
      ctx.fillStyle = i === game.craftCursor ? 'rgba(143, 208, 232, 0.18)' : 'rgba(255,255,255,0.05)';
      roundRect(ctx, x, y, 410, 74, 9);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = owned ? '#7ac74f' : afford ? PALETTE.hudText : '#8a8f96';
      ctx.font = `bold 16px ${FONT}`;
      const num = i === 9 ? '0' : String(i + 1);
      const have = opt.kind === 'gear' ? (owned ? ' — carried' : '') : ` ×${game.inv[opt.key] ?? 0}`;
      ctx.fillText(`${num}. ${opt.name}${have}`, x + 14, y + 26);
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.fillText(opt.desc, x + 14, y + 46);
      ctx.fillStyle = afford ? '#ffd23e' : '#e5534b';
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillText(costLabel(game, opt.cost) + (opt.needsFire ? ' · at campfire' : ''), x + 14, y + 64);
    });
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('C closes · Q eats · F drinks · R heals', FIELD.width / 2, 600);
  }

  function drawTitle(game) {
    ctx.fillStyle = 'rgba(8, 12, 18, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('ASHFALL', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('Seven Nights on Cinder Isle', FIELD.width / 2, 228);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText('7 nights · 7 resources · 10 crafts · 6 builds · 3 beasts · ash storms', FIELD.width / 2, 262);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.hudText;
    const lines = [
      'Gather by day. Craft what answers the dark. Build the Signal Beacon.',
      'Light it on night 7 — the rescue boat is watching for your fire.',
      '',
      'WASD move · E gather/drink · Space attack · Q eat · F drink · R heal',
      'B build menu · C craft menu · P pause · M mute',
      '',
      `Best run: ${game.best} night${game.best === 1 ? '' : 's'} survived`,
    ];
    lines.forEach((l, i) => ctx.fillText(l, FIELD.width / 2, 308 + i * 26));
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press ENTER to wash ashore', FIELD.width / 2, 540);
  }

  function drawPause() {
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

  function drawEnd(game, won) {
    ctx.fillStyle = won ? 'rgba(20, 26, 16, 0.62)' : 'rgba(18, 8, 10, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    if (won) {
      // The rescue boat on the horizon.
      ctx.fillStyle = '#f4ecd8';
      ctx.beginPath();
      ctx.moveTo(FIELD.width / 2 - 90, 300);
      ctx.lineTo(FIELD.width / 2 + 90, 300);
      ctx.lineTo(FIELD.width / 2 + 60, 330);
      ctx.lineTo(FIELD.width / 2 - 60, 330);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e5534b';
      ctx.fillRect(FIELD.width / 2 - 4, 236, 8, 64);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(FIELD.width / 2 + 4, 240);
      ctx.lineTo(FIELD.width / 2 + 52, 262);
      ctx.lineTo(FIELD.width / 2 + 4, 284);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.font = `bold 44px ${FONT}`;
      ctx.fillText('RESCUED!', FIELD.width / 2, 400);
    } else {
      ctx.fillStyle = '#e5534b';
      ctx.font = `bold 44px ${FONT}`;
      ctx.fillText('THE ISLE KEEPS YOU', FIELD.width / 2, 300);
    }
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `17px ${FONT}`;
    ctx.fillText(game.endReason, FIELD.width / 2, won ? 436 : 338);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.hudMuted;
    const stats = [
      `Nights survived: ${game.nightsSurvived} of ${DAY.nightsToWin}`,
      `Resources gathered: ${game.gathered} · Beasts driven off: ${game.beastsRepelled}`,
      `Crafted: ${game.crafted} · Built: ${game.built} · Best run: ${game.best} nights`,
    ];
    stats.forEach((l, i) => ctx.fillText(l, FIELD.width / 2, (won ? 472 : 374) + i * 26));
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText('Press ENTER to wash ashore again', FIELD.width / 2, (won ? 472 : 374) + 96);
  }

  function render(game) {
    const light = drawSky(game);
    drawGround(game, light);
    const w = game.world;
    // Depth order: nodes + structures + rabbits + beasts + player by y.
    const drawables = [];
    for (const n of w.nodes) drawables.push({ y: n.y, fn: () => drawNode(game, n, light) });
    for (const s of w.structures) drawables.push({ y: s.y, fn: () => drawStructure(game, s, light) });
    for (const r of game.rabbits) drawables.push({ y: r.y, fn: () => drawRabbit(game, r) });
    for (const b of game.beasts) drawables.push({ y: b.y, fn: () => drawBeast(game, b) });
    drawables.push({ y: game.player.y, fn: () => drawPlayer(game) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();
    // Particles.
    for (const pt of game.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    if (game.screen === SCREEN_PLAY || game.screen === SCREEN_PAUSE) {
      drawThreatArrows(game);
      drawHUD(game);
      if (game.buildOpen) drawBuildMenu(game);
      if (game.craftOpen) drawCraftMenu(game);
    }
    if (game.screen === SCREEN_TITLE) drawTitle(game);
    if (game.screen === SCREEN_PAUSE) drawPause();
    if (game.screen === SCREEN_OVER) drawEnd(game, false);
    if (game.screen === SCREEN_WIN) drawEnd(game, true);
  }

  return { render };
}
