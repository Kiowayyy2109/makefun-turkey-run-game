// Gobble Run — the renderer: parallax stage scenery, the chase itself, the HUD, and the
// title / stage / caught / escaped screens. It only reads world state; all art is drawn
// from sprites.js in a warm autumn palette.

import { FIELD, TURKEY, FARMER, STAGES, KIND } from './config.js';
import {
  PALETTE, drawTurkey, drawFarmer, drawOven, drawKnife, drawCorn, drawBale,
  drawFence, drawCrate, drawPuddle, drawHaystack, drawGate, drawFeather,
} from './sprites.js';

const W = FIELD.width;
const H = FIELD.height;
const GY = FIELD.groundY;

function panel(ctx, x, y, w, h, alpha = 0.55) {
  ctx.fillStyle = `rgba(24,16,8,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
}

function text(ctx, str, x, y, { size = 20, color = '#fff7e6', align = 'left', bold = false, font = 'Georgia, serif' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  // ---------------------------------------------------------------- scenery
  drawBackground(world) {
    const ctx = this.ctx;
    const theme = world.stage.theme;
    const scroll = world.scrollPx;
    if (theme === 'kitchen') this.kitchenBackdrop(scroll);
    else this.skyBackdrop(theme, scroll);
    this.ground(theme, scroll);
  }

  skyBackdrop(theme, scroll) {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, GY);
    if (theme === 'farm') {
      grad.addColorStop(0, '#f7b733');
      grad.addColorStop(0.55, '#fcd9a0');
      grad.addColorStop(1, '#fdeecd');
    } else {
      grad.addColorStop(0, '#8ec9e8');
      grad.addColorStop(0.6, '#cfe8d8');
      grad.addColorStop(1, '#fdf3d0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GY);

    // Sun (farm) or high noon sun (orchard), drifting slowly.
    const sunX = W - 240 - (scroll * 0.02) % 60;
    ctx.fillStyle = theme === 'farm' ? '#ffdf8a' : '#fff3b0';
    ctx.beginPath();
    ctx.arc(sunX, theme === 'farm' ? 150 : 96, 44, 0, Math.PI * 2);
    ctx.fill();

    // Clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 430 + 120 - scroll * 0.08) % (W + 240) + W + 240) % (W + 240) - 120;
      const cy = 62 + (i % 2) * 54;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 17, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30, cy + 5, 38, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Far hills.
    ctx.fillStyle = theme === 'farm' ? 'rgba(190,120,60,0.35)' : 'rgba(90,140,70,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, GY);
    for (let x = 0; x <= W; x += 80) {
      const off = (x + scroll * 0.15) % 400;
      ctx.lineTo(x, GY - 120 - Math.sin(off * 0.02) * 36);
    }
    ctx.lineTo(W, GY);
    ctx.closePath();
    ctx.fill();

    if (theme === 'farm') this.barns(scroll);
    else this.orchardTrees(scroll);
  }

  barns(scroll) {
    const ctx = this.ctx;
    const spacing = 940;
    const base = -(scroll * 0.35) % spacing;
    for (let x = base - spacing; x < W + spacing; x += spacing) {
      // Barn with a silo, in silhouette reds.
      ctx.fillStyle = '#a03a2a';
      ctx.fillRect(x + 120, GY - 170, 170, 170);
      ctx.fillStyle = '#84301f';
      ctx.beginPath();
      ctx.moveTo(x + 108, GY - 170);
      ctx.lineTo(x + 205, GY - 232);
      ctx.lineTo(x + 302, GY - 170);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f3e2bb';
      ctx.fillRect(x + 182, GY - 96, 46, 96);
      ctx.strokeStyle = '#84301f';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 182, GY - 96, 46, 96);
      ctx.beginPath();
      ctx.moveTo(x + 182, GY - 96);
      ctx.lineTo(x + 228, GY);
      ctx.moveTo(x + 228, GY - 96);
      ctx.lineTo(x + 182, GY);
      ctx.stroke();
      ctx.fillStyle = '#c8ccd2';
      ctx.fillRect(x + 330, GY - 210, 44, 210);
      ctx.beginPath();
      ctx.ellipse(x + 352, GY - 210, 22, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,100,110,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 341, GY - 208);
      ctx.lineTo(x + 341, GY);
      ctx.moveTo(x + 363, GY - 208);
      ctx.lineTo(x + 363, GY);
      ctx.stroke();
    }
    // A mid-ground fence line running the whole stage.
    ctx.fillStyle = 'rgba(110,69,31,0.8)';
    const off = -(scroll * 0.6) % 92;
    for (let x = off - 92; x < W + 92; x += 92) {
      ctx.fillRect(x, GY - 64, 7, 64);
    }
    ctx.fillRect(0, GY - 56, W, 6);
    ctx.fillRect(0, GY - 32, W, 6);
  }

  orchardTrees(scroll) {
    const ctx = this.ctx;
    const spacing = 330;
    const base = -(scroll * 0.45) % spacing;
    for (let x = base - spacing; x < W + spacing; x += spacing) {
      const sway = Math.sin((x + scroll * 0.45) * 0.01) * 3;
      ctx.fillStyle = '#6e451f';
      ctx.fillRect(x + 60, GY - 150, 17, 150);
      ctx.fillStyle = '#5d8a3c';
      for (const [dx, dy, r] of [[40, -190, 52], [95, -205, 60], [70, -160, 48]]) {
        ctx.beginPath();
        ctx.arc(x + dx + sway, GY + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#d43a2f';
      for (let i = 0; i < 7; i += 1) {
        const ax = x + 24 + ((i * 83 + 29) % 118);
        const ay = GY - 146 - ((i * 41 + 13) % 76);
        ctx.beginPath();
        ctx.arc(ax + sway, ay, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  kitchenBackdrop(scroll) {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, GY);
    grad.addColorStop(0, '#4a3226');
    grad.addColorStop(1, '#6b4630');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, GY);

    // Cabinets along the wall, sliding slowly.
    const spacing = 420;
    const base = -(scroll * 0.3) % spacing;
    for (let x = base - spacing; x < W + spacing; x += spacing) {
      ctx.fillStyle = '#5d3a22';
      ctx.fillRect(x + 30, 66, 300, 150);
      ctx.strokeStyle = '#3c2716';
      ctx.lineWidth = 5;
      ctx.strokeRect(x + 46, 82, 130, 118);
      ctx.strokeRect(x + 192, 82, 130, 118);
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath();
      ctx.arc(x + 168, 141, 5, 0, Math.PI * 2);
      ctx.arc(x + 200, 141, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // A window with night outside, and a hanging lamp's warm pool of light.
    ctx.fillStyle = '#1d2f4a';
    ctx.fillRect(W - 300, 60, 170, 190);
    ctx.strokeStyle = '#3c2716';
    ctx.lineWidth = 6;
    ctx.strokeRect(W - 300, 60, 170, 190);
    ctx.beginPath();
    ctx.moveTo(W - 215, 60);
    ctx.lineTo(W - 215, 250);
    ctx.moveTo(W - 300, 155);
    ctx.lineTo(W - 130, 155);
    ctx.stroke();
    ctx.fillStyle = '#f5eeda';
    ctx.beginPath();
    ctx.arc(W - 176, 104, 20, 0, Math.PI * 2);
    ctx.fill();
    const lamp = ctx.createRadialGradient(W / 2, 130, 30, W / 2, 130, 480);
    lamp.addColorStop(0, 'rgba(255,190,90,0.28)');
    lamp.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, W, GY);

    // Hanging utensil silhouettes.
    ctx.strokeStyle = 'rgba(20,12,6,0.55)';
    ctx.lineWidth = 4;
    const uoff = -(scroll * 0.5) % 260;
    for (let x = uoff - 260; x < W + 260; x += 260) {
      ctx.beginPath();
      ctx.moveTo(x + 40, 0);
      ctx.lineTo(x + 40, 52);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x + 40, 74, 15, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ground(theme, scroll) {
    const ctx = this.ctx;
    if (theme === 'kitchen') {
      ctx.fillStyle = '#7a6248';
      ctx.fillRect(0, GY, W, H - GY);
      ctx.strokeStyle = 'rgba(50,36,22,0.5)';
      ctx.lineWidth = 3;
      const off = -(scroll % 92);
      for (let x = off - 92; x < W + 92; x += 92) {
        ctx.beginPath();
        ctx.moveTo(x, GY);
        ctx.lineTo(x - 26, H);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, GY + 38);
      ctx.lineTo(W, GY + 38);
      ctx.moveTo(0, GY + 78);
      ctx.lineTo(W, GY + 78);
      ctx.stroke();
      return;
    }
    ctx.fillStyle = theme === 'farm' ? '#79a843' : '#6f9c3e';
    ctx.fillRect(0, GY, W, H - GY);
    ctx.fillStyle = '#c9a05e';
    ctx.fillRect(0, GY + 26, W, 46);
    ctx.fillStyle = 'rgba(90,60,25,0.35)';
    const off = -(scroll % 64);
    for (let x = off - 64; x < W + 64; x += 64) {
      ctx.fillRect(x, GY + 40, 26, 6);
      ctx.fillRect(x + 20, GY + 58, 20, 5);
    }
    ctx.strokeStyle = 'rgba(50,90,30,0.6)';
    ctx.lineWidth = 2;
    const goff = -(scroll % 46);
    for (let x = goff - 46; x < W + 46; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, GY + 10);
      ctx.lineTo(x + 4, GY - 2);
      ctx.moveTo(x + 9, GY + 10);
      ctx.lineTo(x + 15, GY);
      ctx.stroke();
    }
  }

  // ---------------------------------------------------------------- the chase
  drawPlay(world, fx) {
    const ctx = this.ctx;
    this.drawBackground(world);
    const scroll = world.scrollPx;

    // Items behind the turkey, then the turkey, then cover it may hide in.
    for (const it of world.items) {
      const x = it.wx - scroll;
      if (x < -220 || x > W + 260) continue;
      this.drawItem(it, x, world);
    }

    const f = world.farmer;
    const farmerX = TURKEY.anchorX - f.gap;
    if (farmerX > -140) {
      drawFarmer(ctx, farmerX, GY, {
        runPhase: f.runPhase,
        reaching: f.gap < 210,
        searching: f.mode === 'search',
      });
      if (f.mode === 'search') {
        text(ctx, '?', farmerX + 6, GY - 168, { size: 34, color: '#fff7e6', align: 'center', bold: true });
      }
    }

    const t = world.turkey;
    const blink = t.invulnT > 0 && Math.floor(fx.time * 14) % 2 === 0;
    if (!blink) {
      drawTurkey(ctx, TURKEY.anchorX, GY - t.y, {
        runPhase: t.runPhase,
        ducking: t.ducking,
        airborne: t.y > 0,
        tilt: t.y > 0 ? Math.max(-0.12, Math.min(0.18, -t.vy * 0.00012)) : 0,
      });
    }
    if (t.hidden) {
      // The haystack the turkey ducked into is drawn over it: only a tail feather peeks out.
      for (const it of world.items) {
        if (it.kind === KIND.HAYSTACK && Math.abs(it.wx - world.turkeyWx()) < 130) {
          drawHaystack(ctx, it.wx - scroll, GY, 120, world.stage.theme === 'kitchen');
        }
      }
      text(ctx, 'HIDDEN…', TURKEY.anchorX, GY - 150, { size: 19, color: '#fff7e6', align: 'center', bold: true });
    }

    if (f.gap < 230) {
      const a = 0.16 + 0.1 * Math.sin(fx.time * 10);
      const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, H * 0.78);
      vg.addColorStop(0, 'rgba(180,30,20,0)');
      vg.addColorStop(1, `rgba(180,30,20,${a})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

    this.drawHud(world, fx);
    if (fx.flash && fx.flashT > 0) {
      ctx.globalAlpha = Math.min(1, fx.flashT * 2);
      text(ctx, fx.flash, W / 2, 190, { size: 44, color: '#fff3c4', align: 'center', bold: true });
      ctx.globalAlpha = 1;
    }
  }

  drawItem(it, x, world) {
    const ctx = this.ctx;
    const kitchen = world.stage.theme === 'kitchen';
    switch (it.kind) {
      case KIND.BALE: drawBale(ctx, x + 29, GY); break;
      case KIND.FENCE: drawFence(ctx, x, GY); break;
      case KIND.CRATE: drawCrate(ctx, x, GY, 62, it.h ?? 56); break;
      case KIND.OVEN: drawOven(ctx, x, GY); break;
      case KIND.PUDDLE: drawPuddle(ctx, x, GY, it.w, kitchen); break;
      case KIND.HAYSTACK: drawHaystack(ctx, x, GY, 120, kitchen); break;
      case KIND.CORN: if (!it.taken) drawCorn(ctx, x, GY, false); break;
      case KIND.GOLDEN: if (!it.taken) drawCorn(ctx, x, GY, true); break;
      case KIND.KNIFE: drawKnife(ctx, x, GY - 69, it.spin, 1.05); break;
      case KIND.HANGER: {
        const height = it.state === 'hang' ? 170 : Math.max(24, 170 - it.dropY);
        ctx.strokeStyle = 'rgba(30,20,12,0.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, GY - height - 14);
        ctx.stroke();
        drawKnife(ctx, x, GY - height, Math.PI / 2, 1.1);
        if (it.state === 'hang') {
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.beginPath();
          ctx.ellipse(x, GY - 2, 26, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'gate': drawGate(ctx, x, GY); break;
      default: break;
    }
  }

  drawHud(world, fx) {
    const ctx = this.ctx;
    // Score and stamina, top left.
    panel(ctx, 18, 16, 252, 74);
    text(ctx, `SCORE ${String(Math.floor(world.score)).padStart(6, '0')}`, 34, 46, { size: 23, bold: true });
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(34, 58, 220, 12);
    ctx.fillStyle = world.stamina > 30 ? '#8fd14f' : '#e2541e';
    ctx.fillRect(34, 58, 220 * (world.stamina / 100), 12);
    text(ctx, 'DASH', 34, 84, { size: 12, color: '#ffe9b0' });

    // Stage progress, top centre: a track, the turkey's place on it, the gate at the end.
    panel(ctx, W / 2 - 250, 16, 500, 74);
    text(ctx, world.stage.short, W / 2, 42, { size: 19, bold: true, align: 'center' });
    const trackX = W / 2 - 218;
    const trackW = 436;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(trackX, 58, trackW, 10);
    ctx.fillStyle = '#f2a81d';
    const done = Math.min(1, world.scrollPx / world.goalPx);
    ctx.fillRect(trackX, 58, trackW * done, 10);
    text(ctx, '🚩', trackX + trackW - 8, 68, { size: 17, align: 'center' });
    const metres = Math.floor(world.scrollPx / 46);
    text(ctx, `${metres} m / ${world.stage.goal} m`, W / 2, 84, { size: 13, color: '#ffe9b0', align: 'center' });

    // Lives, top right, as tail feathers.
    panel(ctx, W - 178, 16, 160, 74);
    text(ctx, 'LIVES', W - 98, 42, { size: 15, bold: true, align: 'center' });
    for (let i = 0; i < 3; i += 1) drawFeather(ctx, W - 138 + i * 42, 66, i >= world.lives);

    // Farmer proximity, bottom left: the bar that makes hearts pound.
    const closeness = Math.max(0, Math.min(1, (FARMER.visibleGap - world.farmer.gap) / (FARMER.visibleGap - FARMER.catchGap)));
    panel(ctx, 18, H - 56, 300, 40, 0.45);
    text(ctx, 'FARMER', 32, H - 30, { size: 15, bold: true, color: world.farmer.gap < 230 ? '#ff9a8a' : '#fff7e6' });
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(122, H - 42, 180, 13);
    ctx.fillStyle = closeness > 0.72 ? '#e2541e' : '#f2a81d';
    ctx.fillRect(122, H - 42, 180 * closeness, 13);

    if (fx.muted) text(ctx, '🔇 M to unmute', W - 24, H - 24, { size: 14, align: 'right', color: '#ffe9b0' });
  }

  // ---------------------------------------------------------------- screens
  drawTitle(world, fx) {
    const ctx = this.ctx;
    this.drawBackground(world);
    // A little chase vignette along the bottom.
    drawFarmer(ctx, 300 + Math.sin(fx.time * 2.2) * 8, GY, { runPhase: fx.time * 9, reaching: true });
    drawTurkey(ctx, 470, GY, { runPhase: fx.time * 11 });
    drawCorn(ctx, 760, GY, true);
    drawHaystack(ctx, 900, GY, 120, false);
    drawOven(ctx, 1080, GY);

    panel(ctx, W / 2 - 430, 66, 860, 300, 0.62);
    text(ctx, 'GOBBLE RUN', W / 2, 168, { size: 84, bold: true, align: 'center', color: '#ffe9b0' });
    text(ctx, '· The Great Turkey Escape ·', W / 2, 208, { size: 27, align: 'center', color: '#ffd9a0' });
    text(ctx, 'Thanksgiving is coming. The oven is hot, the carving knife is sharp,', W / 2, 258, { size: 20, align: 'center' });
    text(ctx, 'and Farmer Brown is right behind you. Run, turkey, run!', W / 2, 286, { size: 20, align: 'center' });
    text(ctx, 'Three stages: the farmyard, the orchard, and the kitchen itself.', W / 2, 322, { size: 18, align: 'center', color: '#ffe9b0' });

    panel(ctx, W / 2 - 330, 396, 660, 128, 0.55);
    text(ctx, '← →  trot / dash      ↑ or SPACE  jump      ↓  duck & hide in hay', W / 2, 436, { size: 19, align: 'center' });
    text(ctx, 'Eat corn for dash. Duck under knives. Hide to shake the farmer off.', W / 2, 470, { size: 18, align: 'center' });
    text(ctx, 'Reach the Freedom Gate on every stage to escape for good.', W / 2, 502, { size: 18, align: 'center' });

    if (Math.floor(fx.time * 1.6) % 2 === 0) {
      panel(ctx, W / 2 - 302, 554, 604, 48, 0.55);
      text(ctx, 'PRESS ENTER OR CLICK TO RUN', W / 2, 586, { size: 28, bold: true, align: 'center', color: '#ffe9b0' });
    }
    if (fx.best > 0) text(ctx, `Best score: ${fx.best}`, W / 2, 632, { size: 18, align: 'center', color: '#ffe9b0' });
    text(ctx, 'P pause · M mute', W / 2, 668, { size: 15, align: 'center', color: 'rgba(255,247,230,0.75)' });
  }

  drawStageIntro(world) {
    const ctx = this.ctx;
    this.drawPlay(world, { time: 0, flash: null, flashT: 0, muted: false });
    ctx.fillStyle = 'rgba(16,10,4,0.55)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 360, 218, 720, 220, 0.78);
    text(ctx, world.stage.name, W / 2, 292, { size: 40, bold: true, align: 'center', color: '#ffe9b0' });
    const tips = [
      'Mind the puddles, hurdle the bales, and keep an ear out for that whistle.',
      'Knives fly at head height now — duck! Bushes hide you, just like haystacks.',
      'Ovens block the path and knives drop from above. Almost there, turkey.',
    ];
    text(ctx, tips[world.stageIndex], W / 2, 342, { size: 19, align: 'center' });
    text(ctx, `${world.stage.goal} metres to the Freedom Gate`, W / 2, 380, { size: 19, align: 'center', color: '#ffd9a0' });
    text(ctx, 'Press ENTER when ready', W / 2, 420, { size: 17, align: 'center' });
  }

  drawEnd(world, fx) {
    const ctx = this.ctx;
    const escaped = world.over === 'escaped';
    if (escaped) {
      this.skyBackdrop('orchard', 400);
      this.ground('orchard', 400);
      drawGate(ctx, 120, GY);
      drawTurkey(ctx, 560, GY, { runPhase: 0, airborne: false });
      // Celebration: wings up is faked with two corn sparklers and a happy hop offset.
      drawCorn(ctx, 470, GY, true);
      drawCorn(ctx, 660, GY, true);
      panel(ctx, W / 2 - 400, 84, 800, 240, 0.62);
      text(ctx, 'ESCAPED!', W / 2, 168, { size: 72, bold: true, align: 'center', color: '#ffe9b0' });
      text(ctx, 'Free as a bird — dinner will have to be something else this year.', W / 2, 214, { size: 21, align: 'center' });
    } else {
      this.kitchenBackdrop(0);
      this.ground('kitchen', 0);
      // The pot: a big iron cauldron with our hero's head poking out, lid askew.
      ctx.fillStyle = PALETTE.ironDark;
      ctx.beginPath();
      ctx.ellipse(640, GY - 40, 130, 74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22262b';
      ctx.fillRect(498, GY - 122, 284, 26);
      drawTurkey(ctx, 640, GY - 96, { runPhase: 0 });
      ctx.save();
      ctx.translate(716, GY - 128);
      ctx.rotate(0.5);
      ctx.fillStyle = '#22262b';
      ctx.beginPath();
      ctx.ellipse(0, 0, 74, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawFarmer(ctx, 330, GY, { runPhase: 0, reaching: true });
      panel(ctx, W / 2 - 400, 84, 800, 240, 0.62);
      text(ctx, 'CAUGHT!', W / 2, 168, { size: 72, bold: true, align: 'center', color: '#ff9a8a' });
      text(ctx, 'Farmer Brown finally got his Thanksgiving dinner… this time.', W / 2, 214, { size: 21, align: 'center' });
    }
    const stats = `Score ${Math.floor(world.score)}   ·   Corn eaten ${world.cornEaten}   ·   Near misses ${world.nearMisses}   ·   Stage reached ${world.stageIndex + 1} of ${STAGES.length}`;
    text(ctx, stats, W / 2, 268, { size: 20, align: 'center', color: '#ffe9b0' });
    if (Math.floor(fx.time * 1.6) % 2 === 0) {
      text(ctx, 'PRESS R TO RUN AGAIN', W / 2, 372, { size: 26, bold: true, align: 'center', color: '#ffe9b0' });
    }
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(16,10,4,0.5)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', W / 2, H / 2 - 10, { size: 54, bold: true, align: 'center', color: '#ffe9b0' });
    text(ctx, 'Press P to keep running', W / 2, H / 2 + 34, { size: 20, align: 'center' });
  }
}
