// ASHFALL renderer: everything is drawn in code — the island, the volcano,
// the player, the wolves, the campfire glow and every screen. The canvas is a
// fixed 1280x720 logical area, scaled to the window.
import { DAY, FIELD, FONT, NEEDS, PALETTE } from './config.js';
import { KIND_BUSH, KIND_FIRE, KIND_ROCK, KIND_SHELTER, KIND_SPIKES, KIND_TREE } from './world.js';
import { BUILD_OPTIONS, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './game.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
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
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(game) {
    const w = game.world;
    const phase = w.phase();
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
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 210, 62, 0.25)';
      ctx.beginPath(); ctx.arc(sx, sy, 52, 0, Math.PI * 2); ctx.fill();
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
    return light;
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
    const gcol = phaseGround(light);
    ctx.fillStyle = gcol;
    ctx.fillRect(0, FIELD.groundY - 40, FIELD.width, FIELD.height - FIELD.groundY + 40);
    ctx.fillStyle = mixColor('#00000000', '#00000022', 0); // keep the band crisp
    // Ground texture: tufts and pebbles.
    ctx.fillStyle = mixColor('#5d9c44', '#22301f', 1 - light);
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 137.5) % FIELD.width;
      const y = FIELD.groundY - 30 + ((i * 61.7) % (FIELD.height - FIELD.groundY + 10));
      ctx.fillRect(x, y, 5, 3);
    }
    // A dirt clearing around the starting camp.
    ctx.fillStyle = mixColor('#a08050', '#4a3a28', 1 - light);
    ctx.beginPath();
    ctx.ellipse(FIELD.width / 2, 480, 190, 46, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function phaseGround(light) {
    if (light > 0.85) return PALETTE.groundDay;
    if (light > 0.45) return mixColor(PALETTE.groundDay, PALETTE.groundDusk, (0.85 - light) / 0.4);
    return mixColor(PALETTE.groundDusk, PALETTE.groundNight, (0.45 - light) / 0.2);
  }

  function drawNode(game, node, light) {
    const bob = Math.sin(game.time * 2 + node.seed * 9) * 1.5;
    if (node.kind === KIND_TREE) {
      const h = 74;
      const dead = node.amount <= 0;
      ctx.fillStyle = mixColor(PALETTE.treeTrunk, '#2a1a10', 1 - light);
      ctx.fillRect(node.x - 5, node.y - 34, 10, 34);
      ctx.fillStyle = dead ? mixColor('#5a4632', '#241a12', 1 - light) : mixColor(dead ? '#5a4632' : PALETTE.treeLeaf, PALETTE.treeLeafDark, 1 - light);
      ctx.beginPath();
      ctx.moveTo(node.x, node.y - h - 26 + bob);
      ctx.lineTo(node.x - 26, node.y - 30);
      ctx.lineTo(node.x + 26, node.y - 30);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(node.x, node.y - h - 6 + bob);
      ctx.lineTo(node.x - 20, node.y - 8);
      ctx.lineTo(node.x + 20, node.y - 8);
      ctx.closePath();
      ctx.fill();
      if (!dead) {
        ctx.fillStyle = '#ff9a2e';
        ctx.beginPath(); ctx.arc(node.x - 10, node.y - 44 + bob, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(node.x + 12, node.y - 58 + bob, 3, 0, Math.PI * 2); ctx.fill();
      }
      if (node.amount > 0 && node.amount < node.max) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${node.amount} wood left`, node.x, node.y - h - 34 + bob);
      }
    } else if (node.kind === KIND_ROCK) {
      ctx.fillStyle = mixColor(PALETTE.rock, PALETTE.rockDark, 1 - light);
      ctx.beginPath();
      ctx.moveTo(node.x - 24, node.y);
      ctx.lineTo(node.x - 14, node.y - 26);
      ctx.lineTo(node.x + 8, node.y - 30);
      ctx.lineTo(node.x + 24, node.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = mixColor('#b9b9c2', '#6a6a72', 1 - light);
      ctx.beginPath();
      ctx.moveTo(node.x - 14, node.y - 26);
      ctx.lineTo(node.x + 8, node.y - 30);
      ctx.lineTo(node.x + 2, node.y - 12);
      ctx.closePath();
      ctx.fill();
      if (node.amount > 0 && node.amount < node.max) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${node.amount} stone left`, node.x, node.y - 40);
      }
    } else {
      ctx.fillStyle = mixColor('#2f7a33', '#163d1c', 1 - light);
      ctx.beginPath(); ctx.arc(node.x - 12, node.y - 8, 12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x + 10, node.y - 10, 13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(node.x, node.y - 18, 12, 0, Math.PI * 2); ctx.fill();
      if (node.amount > 0) {
        ctx.fillStyle = PALETTE.berry;
        for (let i = 0; i < node.amount; i += 1) {
          const bx = node.x - 12 + i * 11;
          const by = node.y - 12 - (i % 2) * 8;
          ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  function drawStructure(game, s, light) {
    if (s.kind === KIND_FIRE) {
      const flick = Math.sin(game.time * 9) * 3 + Math.sin(game.time * 17) * 2;
      // Warm glow on the ground.
      const glow = ctx.createRadialGradient(s.x, s.y - 12, 8, s.x, s.y - 12, 130);
      glow.addColorStop(0, 'rgba(255, 154, 46, 0.5)');
      glow.addColorStop(1, 'rgba(255, 154, 46, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(s.x, s.y - 12, 130, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a4632';
      ctx.beginPath(); ctx.arc(s.x - 12, s.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s.x + 12, s.y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s.x, s.y + 4, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(s.x - 16, s.y - 2); ctx.lineTo(s.x + 16, s.y - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x + 16, s.y - 2); ctx.lineTo(s.x - 16, s.y - 8); ctx.stroke();
      ctx.fillStyle = PALETTE.fire;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 34 - flick);
      ctx.quadraticCurveTo(s.x + 12, s.y - 14, s.x, s.y - 4);
      ctx.quadraticCurveTo(s.x - 12, s.y - 14, s.x, s.y - 34 - flick);
      ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - 22 - flick * 0.6);
      ctx.quadraticCurveTo(s.x + 7, s.y - 10, s.x, s.y - 4);
      ctx.quadraticCurveTo(s.x - 7, s.y - 10, s.x, s.y - 22 - flick * 0.6);
      ctx.fill();
    } else if (s.kind === KIND_SHELTER) {
      ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
      ctx.beginPath();
      ctx.moveTo(s.x - 46, s.y);
      ctx.lineTo(s.x - 30, s.y - 52);
      ctx.lineTo(s.x + 30, s.y - 52);
      ctx.lineTo(s.x + 46, s.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = mixColor('#6b4423', '#241606', 1 - light);
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath();
        ctx.moveTo(s.x + i * 16 - 8, s.y - 52);
        ctx.lineTo(s.x + i * 16 + 4, s.y);
        ctx.stroke();
      }
      ctx.fillStyle = mixColor('#3a2a1a', '#120a06', 1 - light);
      ctx.beginPath();
      ctx.moveTo(s.x - 14, s.y);
      ctx.lineTo(s.x - 10, s.y - 26);
      ctx.lineTo(s.x + 10, s.y - 26);
      ctx.lineTo(s.x + 14, s.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = mixColor('#c98a4b', '#6b4423', 1 - light);
      ctx.fillRect(s.x - 34, s.y - 52, 68, 6);
    } else {
      // Spike wall.
      const broken = s.hp < 20;
      ctx.strokeStyle = mixColor('#c98a4b', '#6b4423', 1 - light);
      ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i += 1) {
        const sx = s.x + i * 16;
        const h = broken && Math.abs(i) === 2 ? 16 : 34;
        ctx.beginPath();
        ctx.moveTo(sx - 6, s.y);
        ctx.lineTo(sx, s.y - h);
        ctx.lineTo(sx + 6, s.y);
        ctx.stroke();
      }
      ctx.fillStyle = mixColor('#8a5a2b', '#3a2412', 1 - light);
      ctx.fillRect(s.x - 42, s.y - 4, 84, 5);
      if (s.hp < 40) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 12px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(`wall ${Math.max(0, Math.ceil(s.hp))} HP`, s.x, s.y - 44);
      }
    }
  }

  function drawPlayer(game) {
    const p = game.player;
    const walk = p.moving ? Math.sin(game.time * 12) * 3 : 0;
    const hurt = p.hurtT > 0;
    ctx.save();
    if (hurt && Math.floor(game.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Legs.
    ctx.fillStyle = '#4a3626';
    ctx.fillRect(p.x - 9, p.y - 14 + Math.max(0, walk), 7, 14);
    ctx.fillRect(p.x + 2, p.y - 14 + Math.max(0, -walk), 7, 14);
    // Body / tunic.
    ctx.fillStyle = PALETTE.playerTunic;
    roundRect(ctx, p.x - 13, p.y - 38, 26, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#8a4a1a';
    ctx.fillRect(p.x - 13, p.y - 20, 26, 4);
    // Arm + axe (swings when attacking).
    const swing = p.swing > 0 ? Math.sin((0.25 - p.swing) / 0.25 * Math.PI) * -1.2 : 0;
    ctx.save();
    ctx.translate(p.x + p.facing * 10, p.y - 28);
    ctx.rotate(p.facing * 0.5 + swing * p.facing);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.facing * 16, -14); ctx.stroke();
    ctx.fillStyle = '#c8c8d0';
    ctx.beginPath();
    ctx.moveTo(p.facing * 14, -16);
    ctx.lineTo(p.facing * 26, -22);
    ctx.lineTo(p.facing * 26, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.fillRect(p.x - 12, p.y - 30, 6, 8);
    // Head.
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath(); ctx.arc(p.x, p.y - 46, 11, 0, Math.PI * 2); ctx.fill();
    // Hair + headband.
    ctx.fillStyle = PALETTE.playerHair;
    ctx.beginPath(); ctx.arc(p.x, p.y - 49, 11, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e5534b';
    ctx.fillRect(p.x - 11, p.y - 52, 22, 3);
    // Eyes.
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(p.x + (p.facing > 0 ? 2 : -6), p.y - 48, 3, 3);
    ctx.restore();
    // Chop progress ring over the target.
    if (p.chopTarget) {
      const t = p.chopTarget;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y - 70, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p.chopT / 0.55));
      ctx.stroke();
    }
  }

  function drawWolf(game, w) {
    const bob = Math.sin(w.phase) * 2;
    ctx.save();
    if (w.hurtT > 0 && Math.floor(game.time * 16) % 2 === 0) ctx.globalAlpha = 0.5;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath(); ctx.ellipse(w.x, w.y + 2, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    const dir = w.x < game.player.x ? 1 : -1;
    // Tail.
    ctx.strokeStyle = PALETTE.wolfDark;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(w.x - dir * 18, w.y - 16); ctx.quadraticCurveTo(w.x - dir * 30, w.y - 26, w.x - dir * 26, w.y - 34); ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.wolf;
    ctx.beginPath(); ctx.ellipse(w.x, w.y - 14 + bob * 0.5, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
    // Legs.
    ctx.fillStyle = PALETTE.wolfDark;
    const legSwing = Math.sin(w.phase * 2) * 4;
    ctx.fillRect(w.x - 14, w.y - 8, 5, 10 + legSwing * 0.3);
    ctx.fillRect(w.x - 4, w.y - 8, 5, 10 - legSwing * 0.3);
    ctx.fillRect(w.x + 7, w.y - 8, 5, 10 + legSwing * 0.3);
    ctx.fillRect(w.x + 14, w.y - 8, 5, 10 - legSwing * 0.3);
    // Head + ears + snout.
    ctx.fillStyle = PALETTE.wolf;
    ctx.beginPath(); ctx.arc(w.x + dir * 22, w.y - 22 + bob * 0.5, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w.x + dir * 16, w.y - 30 + bob * 0.5);
    ctx.lineTo(w.x + dir * 18, w.y - 40 + bob * 0.5);
    ctx.lineTo(w.x + dir * 24, w.y - 30 + bob * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath(); ctx.ellipse(w.x + dir * 32, w.y - 20 + bob * 0.5, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
    // Glowing eyes — the threat reads at a glance, even in the dark.
    ctx.fillStyle = '#ff3b2e';
    ctx.beginPath(); ctx.arc(w.x + dir * 24, w.y - 25 + bob * 0.5, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w.x + dir * 19, w.y - 25 + bob * 0.5, 2, 0, Math.PI * 2); ctx.fill();
    // HP bar.
    if (w.hp < 60) {
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(w.x - 18, w.y - 46 + bob * 0.5, 36, 5);
      ctx.fillStyle = '#e5534b';
      ctx.fillRect(w.x - 18, w.y - 46 + bob * 0.5, 36 * (w.hp / 60), 5);
    }
    ctx.restore();
  }

  function drawHUD(game) {
    const w = game.world;
    // Top-left panel: health + hunger.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 16, 14, 300, 86, 10);
    ctx.fill();
    bar(ctx, 28, 26, 240, 20, game.health / NEEDS.healthMax, PALETTE.barHealth, `♥ ${Math.ceil(game.health)}`);
    bar(ctx, 28, 54, 240, 20, game.hunger / NEEDS.hungerMax, PALETTE.barHunger, `🍖 ${Math.ceil(game.hunger)}`);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Health drains from wolf bites and starvation.', 28, 92);
    // Top-centre: day / night clock.
    const phase = w.phase();
    const night = w.night();
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width / 2 - 150, 14, 300, 56, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(night ? `🌙 Night ${w.day} of ${DAY.nightsToWin}` : `☀️ Day ${w.day} of ${DAY.nightsToWin}`, FIELD.width / 2, 38);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `13px ${FONT}`;
    const left = Math.ceil(w.remaining());
    ctx.fillText(night ? `${left}s until dawn — survive!` : `${left}s until nightfall`, FIELD.width / 2, 58);
    // Day/night progress arc.
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(FIELD.width / 2 + 132, 42, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = night ? '#8fa8ff' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(FIELD.width / 2 + 132, 42, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (night ? 1 - w.remaining() / DAY.nightLength : 1 - w.remaining() / DAY.dayLength));
    ctx.stroke();
    // Top-right: nights survived + wolves repelled.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width - 236, 14, 220, 56, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`Nights survived: ${game.nightsSurvived}`, FIELD.width - 222, 36);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`Wolves driven off: ${game.wolvesRepelled}`, FIELD.width - 222, 58);
    // Bottom inventory bar.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width / 2 - 260, FIELD.height - 64, 520, 50, 10);
    ctx.fill();
    const inv = [
      { icon: '🪵', label: 'Wood', n: game.inv.wood },
      { icon: '🪨', label: 'Stone', n: game.inv.stone },
      { icon: '🫐', label: 'Berry', n: game.inv.berry },
    ];
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'left';
    inv.forEach((it, i) => {
      const x = FIELD.width / 2 - 244 + i * 110;
      ctx.fillStyle = PALETTE.hudText;
      ctx.fillText(`${it.icon} ${it.n}`, x, FIELD.height - 32);
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.font = `11px ${FONT}`;
      ctx.fillText(it.label, x + 2, FIELD.height - 18);
      ctx.font = `bold 17px ${FONT}`;
    });
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('E gather · Q eat · B build · Space attack', FIELD.width / 2 + 96, FIELD.height - 32);
    // Context hint near the player.
    const node = w.nodeAt(game.player.x, game.player.y, 78);
    if (node && node.amount > 0) {
      ctx.fillStyle = 'rgba(12, 18, 26, 0.85)';
      const label = node.kind === KIND_TREE ? 'Hold E — chop wood' : node.kind === KIND_ROCK ? 'Hold E — mine stone' : 'Hold E — pick berries';
      ctx.font = `bold 14px ${FONT}`;
      const tw = ctx.measureText(label).width;
      roundRect(ctx, game.player.x - tw / 2 - 10, game.player.y - 108, tw + 20, 28, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(label, game.player.x, game.player.y - 88);
    }
    // Message line.
    if (game.messageT > 0 && game.message) {
      ctx.fillStyle = 'rgba(12, 18, 26, 0.85)';
      ctx.font = `bold 15px ${FONT}`;
      const tw = ctx.measureText(game.message).width;
      roundRect(ctx, FIELD.width / 2 - tw / 2 - 12, 84, tw + 24, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.textAlign = 'center';
      ctx.fillText(game.message, FIELD.width / 2, 104);
    }
    // Build menu.
    if (game.buildOpen) drawBuildMenu(game);
    // Night vignette + darkness overlay handled by the caller after the world.
  }

  function drawBuildMenu(game) {
    ctx.fillStyle = 'rgba(6, 10, 16, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, FIELD.width / 2 - 300, 150, 600, 330, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('⛺ Build — Cinder Isle Camp', FIELD.width / 2, 192);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText('Press 1 / 2 / 3 or click a card. B or Esc closes.', FIELD.width / 2, 218);
    BUILD_OPTIONS.forEach((opt, i) => {
      const y = 240 + i * 72;
      const afford = game.canAfford(opt.cost);
      const sel = game.buildCursor === i;
      ctx.fillStyle = sel ? 'rgba(255, 210, 62, 0.18)' : 'rgba(255, 255, 255, 0.06)';
      roundRect(ctx, FIELD.width / 2 - 270, y, 540, 62, 10);
      ctx.fill();
      ctx.strokeStyle = sel ? '#ffd23e' : 'rgba(255,255,255,0.2)';
      ctx.lineWidth = sel ? 3 : 1;
      roundRect(ctx, FIELD.width / 2 - 270, y, 540, 62, 10);
      ctx.stroke();
      ctx.fillStyle = afford ? PALETTE.hudText : '#8a6a5a';
      ctx.font = `bold 19px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${opt.key}. ${opt.name}`, FIELD.width / 2 - 252, y + 26);
      ctx.fillStyle = PALETTE.hudMuted;
      ctx.font = `13px ${FONT}`;
      ctx.fillText(opt.desc, FIELD.width / 2 - 252, y + 48);
      ctx.fillStyle = afford ? '#ffd23e' : '#e5534b';
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`🪵${opt.cost.wood}  🪨${opt.cost.stone}`, FIELD.width / 2 + 252, y + 32);
    });
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`You carry: 🪵 ${game.inv.wood} wood · 🪨 ${game.inv.stone} stone · 🫐 ${game.inv.berry} berries`, FIELD.width / 2, 462);
  }

  function drawTitle(game) {
    ctx.fillStyle = 'rgba(8, 12, 20, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('ASHFALL', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('Seven Nights on Cinder Isle', FIELD.width / 2, 232);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('A volcano island. Seven nights. Ash-wolves in the dark.', FIELD.width / 2, 268);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `16px ${FONT}`;
    const lines = [
      '🌲 Gather wood, stone and berries by day — hold E beside a tree, rock or bush.',
      '🔥 Build a campfire, a shelter and spike walls — press B, then 1 / 2 / 3.',
      '🐺 At night the ash-wolves come. Fight with Space or a click. Stay near the fire.',
      '🍖 Hunger drains — eat berries with Q. Survive all 7 nights to win.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 320 + i * 30));
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('Press Enter or click to begin', FIELD.width / 2, 480);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText('WASD / arrows move · E gather · Space attack · Q eat · B build · P pause · M mute', FIELD.width / 2, 516);
    if (game.best > 0) {
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = `15px ${FONT}`;
      ctx.fillText(`Best run: ${game.best} night${game.best === 1 ? '' : 's'} survived`, FIELD.width / 2, 548);
    }
  }

  function drawPause(game) {
    ctx.fillStyle = 'rgba(8, 12, 20, 0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `bold 44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Paused', FIELD.width / 2, 300);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('Press P or Esc to keep surviving.', FIELD.width / 2, 340);
  }

  function drawEnd(game, won) {
    ctx.fillStyle = won ? 'rgba(20, 40, 20, 0.72)' : 'rgba(30, 8, 8, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = won ? '#7ee787' : '#ff6b5e';
    ctx.font = `bold 52px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(won ? '☀️ DAWN OF DAY 8' : '💀 THE ISLE CLAIMS YOU', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(
      won ? 'Seven nights survived — the rescue boat sees your smoke!' : `You survived ${game.nightsSurvived} night${game.nightsSurvived === 1 ? '' : 's'} on Cinder Isle.`,
      FIELD.width / 2,
      296,
    );
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText(`Gathered ${game.gathered} resources · drove off ${game.wolvesRepelled} wolves · best: ${game.best} nights`, FIELD.width / 2, 336);
    ctx.fillStyle = '#ffd23e';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press Enter to play again', FIELD.width / 2, 400);
  }

  function render(game) {
    const light = drawSky(game);
    drawGround(game, light);
    // World entities, sorted by y so nearer things draw over farther ones.
    const drawables = [];
    for (const n of game.world.nodes) drawables.push({ y: n.y, draw: () => drawNode(game, n, light) });
    for (const s of game.world.structures) drawables.push({ y: s.y, draw: () => drawStructure(game, s, light) });
    for (const w of game.wolves) drawables.push({ y: w.y, draw: () => drawWolf(game, w) });
    drawables.push({ y: game.player.y, draw: () => drawPlayer(game) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();
    // Particles.
    for (const pt of game.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Floaters.
    ctx.textAlign = 'center';
    for (const f of game.floaters) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.fillStyle = f.color;
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText(f.text, f.x, f.y - (1.2 - f.life) * 30);
    }
    ctx.globalAlpha = 1;
    // Night darkness + fire glow cut-through.
    if (light < 0.9) {
      ctx.fillStyle = `rgba(6, 10, 26, ${0.55 * (1 - light)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      const fire = game.world.structures.find((s) => s.kind === KIND_FIRE);
      if (fire) {
        const glow = ctx.createRadialGradient(fire.x, fire.y - 12, 10, fire.x, fire.y - 12, 220);
        glow.addColorStop(0, 'rgba(255, 170, 60, 0.28)');
        glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(fire.x, fire.y - 12, 220, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (game.screen === SCREEN_PLAY || game.screen === SCREEN_PAUSE) drawHUD(game);
    if (game.screen === SCREEN_TITLE) drawTitle(game);
    if (game.screen === SCREEN_PAUSE) drawPause(game);
    if (game.screen === SCREEN_OVER) drawEnd(game, false);
    if (game.screen === SCREEN_WIN) drawEnd(game, true);
  }

  return { render };
}
