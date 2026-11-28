// Gobble Run — the cast and props, drawn with canvas shapes in an autumn palette.
// Every function draws one thing at a screen x with its feet on `groundY`, so the world
// only worries about positions and the renderer about looks. No image files anywhere.

export const PALETTE = {
  turkeyBody: '#b5772e',
  turkeyDark: '#8a5520',
  turkeyCream: '#f3e2bb',
  featherA: '#c94f2c',
  featherB: '#e08a2e',
  featherC: '#7a9a3d',
  wattle: '#d43a2f',
  beak: '#f2a81d',
  farmerShirt: '#b23a2e',
  farmerDenim: '#33526e',
  farmerSkin: '#eec39a',
  farmerHat: '#e3b959',
  wood: '#8a5a2b',
  woodDark: '#6e451f',
  hay: '#e0aa3e',
  hayDark: '#bd8623',
  ironDark: '#33383f',
  ovenGlow: '#ff8c3a',
  steel: '#cfd6dd',
  steelDark: '#9aa5ae',
  corn: '#f7c948',
  cornDark: '#e0a81c',
  husk: '#5d8a3c',
};

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

/** The hero. `pose` carries runPhase (legs), ducking, airborne and a flap phase. */
export function drawTurkey(ctx, cx, groundY, pose) {
  const { runPhase = 0, ducking = false, airborne = false, tilt = 0 } = pose;
  const bodyY = groundY - (ducking ? 26 : 40);
  ctx.save();
  ctx.translate(cx, bodyY);
  ctx.rotate(tilt);

  // Tail fan: five feathers fanned behind, in Thanksgiving colours.
  const fan = [-0.95, -0.5, 0, 0.5, 0.95];
  const fanColors = [PALETTE.featherA, PALETTE.featherB, PALETTE.featherC, PALETTE.featherB, PALETTE.featherA];
  fan.forEach((a, i) => {
    ctx.save();
    ctx.translate(-26, -6);
    ctx.rotate(a - 0.5);
    ellipse(ctx, -16, 0, 20, 7.5, fanColors[i]);
    ellipse(ctx, -30, 0, 6, 5, PALETTE.turkeyCream);
    ctx.restore();
  });

  // Legs (skip when ducking: tucked under the body).
  if (!ducking) {
    const stride = airborne ? 0.5 : Math.sin(runPhase) * 11;
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const s of [stride, -stride]) {
      const hipX = 2 + s * 0.3;
      const footY = groundY - bodyY - (airborne ? 12 : Math.max(0, s) * 0.35);
      ctx.beginPath();
      ctx.moveTo(hipX, 14);
      ctx.lineTo(hipX + s * 0.6, footY - 8);
      ctx.lineTo(hipX + s * 0.6 + 7, footY);
      ctx.stroke();
    }
  }

  // Body and wing.
  ellipse(ctx, 0, 0, 34, 24, PALETTE.turkeyBody);
  ellipse(ctx, 4, 4, 26, 17, PALETTE.turkeyDark);
  const wingLift = airborne ? -8 : Math.sin(runPhase * 0.5) * 2;
  ellipse(ctx, 2, wingLift - 2, 14, 8, '#e9d3a0');

  // Neck and head, stretched out in a run, tucked when ducking.
  const neckX = ducking ? 24 : 32;
  const neckY = ducking ? -8 : -22;
  ctx.strokeStyle = PALETTE.turkeyBody;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.quadraticCurveTo(neckX, neckY + 8, neckX + 4, neckY);
  ctx.stroke();
  ellipse(ctx, neckX + 6, neckY - 2, 11, 10, PALETTE.turkeyBody);
  // Beak, wattle and one determined eye.
  poly(ctx, [[neckX + 15, neckY - 5], [neckX + 28, neckY - 1], [neckX + 15, neckY + 3]], PALETTE.beak);
  ellipse(ctx, neckX + 12, neckY + 6, 4.5, 7, PALETTE.wattle);
  ellipse(ctx, neckX + 8, neckY - 5, 2.4, 2.4, '#1d1408');
  ctx.restore();
}

/** The farmer. Tall, red-shirted, straw hat, pitchfork in the back hand; the front arm reaches when he is close. */
export function drawFarmer(ctx, cx, groundY, pose) {
  const { runPhase = 0, reaching = false, searching = false } = pose;
  const hipY = groundY - 62;
  ctx.save();
  ctx.translate(cx, 0);
  if (searching) ctx.rotate(0.06);

  // Legs in denim, running.
  const stride = searching ? 3 : Math.sin(runPhase) * 15;
  ctx.strokeStyle = PALETTE.farmerDenim;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  for (const s of [stride, -stride]) {
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(s * 0.7, groundY - 16 - Math.max(0, s) * 0.3);
    ctx.lineTo(s * 0.7 + 4, groundY - 4);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(-14 + stride * 0.7, groundY - 8, 20, 7);
  ctx.fillRect(-14 - stride * 0.7, groundY - 8, 20, 7);

  // Torso: denim bib over a red shirt.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(-17, hipY - 44, 34, 46);
  ctx.fillStyle = PALETTE.farmerDenim;
  ctx.fillRect(-13, hipY - 26, 26, 28);
  ctx.fillRect(-13, hipY - 44, 7, 20);
  ctx.fillRect(6, hipY - 44, 7, 20);

  // Back arm pumps; front arm either pumps or reaches for the turkey.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-14, hipY - 38);
  ctx.lineTo(-24, hipY - 16 + Math.sin(runPhase) * 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, hipY - 38);
  if (reaching) ctx.lineTo(44, hipY - 30 + Math.sin(runPhase * 2) * 3);
  else if (searching) ctx.lineTo(30, hipY - 6);
  else ctx.lineTo(24, hipY - 16 - Math.sin(runPhase) * 6);
  ctx.stroke();

  // Pitchfork held up in the back hand.
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-24, hipY - 12);
  ctx.lineTo(-34, hipY - 62);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.steelDark;
  ctx.lineWidth = 3;
  for (const dx of [-6, 0, 6]) {
    ctx.beginPath();
    ctx.moveTo(-34 + dx * 0.4, hipY - 58);
    ctx.lineTo(-34 + dx, hipY - 76);
    ctx.stroke();
  }

  // Head and straw hat.
  ellipse(ctx, 2, hipY - 58, 12, 13, PALETTE.farmerSkin);
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.fillRect(-14, hipY - 68, 32, 6);
  ctx.fillRect(-8, hipY - 78, 20, 11);
  ellipse(ctx, 8, hipY - 56, 2, 2, '#1d1408');
  ctx.restore();
}

/** A cast-iron oven: the kitchen's roadblock, glowing at the door seams. */
export function drawOven(ctx, x, groundY, w = 96, h = 108) {
  ctx.fillStyle = PALETTE.ironDark;
  ctx.fillRect(x, groundY - h, w, h);
  ctx.fillStyle = '#22262b';
  ctx.fillRect(x, groundY - h, w, 14);
  for (const cx of [x + w * 0.3, x + w * 0.7]) {
    ellipse(ctx, cx, groundY - h + 7, 9, 4, '#101216');
  }
  // Door with a fire window.
  ctx.fillStyle = '#1b1e23';
  ctx.fillRect(x + 12, groundY - h + 26, w - 24, h - 44);
  const grad = ctx.createLinearGradient(0, groundY - h + 34, 0, groundY - 26);
  grad.addColorStop(0, '#ffb03a');
  grad.addColorStop(1, '#e2541e');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 20, groundY - h + 34, w - 40, h - 62);
  ctx.fillStyle = PALETTE.ironDark;
  for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 20, groundY - h + 44 + i * 14, w - 40, 4);
  ctx.fillStyle = PALETTE.steelDark;
  ctx.fillRect(x + w / 2 - 16, groundY - 16, 32, 5);
  // Chimney.
  ctx.fillStyle = '#26292f';
  ctx.fillRect(x + w - 24, groundY - h - 22, 12, 24);
}

/** A carving knife, pointing right; `spin` rotates it for the thrown ones. */
export function drawKnife(ctx, x, y, spin = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.scale(scale, scale);
  poly(ctx, [[-16, -4], [14, -5], [22, 0], [14, 5], [-16, 4]], PALETTE.steel);
  ctx.fillStyle = PALETTE.steelDark;
  ctx.fillRect(-16, -1.4, 30, 2.8);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(-30, -4.5, 15, 9);
  ctx.restore();
}

/** A golden ear of corn (or a plain one), standing in the path. */
export function drawCorn(ctx, x, groundY, golden = false) {
  const top = groundY - 44;
  ctx.fillStyle = PALETTE.husk;
  poly(ctx, [[x - 4, groundY], [x - 13, groundY - 18], [x - 3, groundY - 10]], PALETTE.husk);
  poly(ctx, [[x + 4, groundY], [x + 13, groundY - 18], [x + 3, groundY - 10]], PALETTE.husk);
  ctx.fillStyle = golden ? '#ffe066' : PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(x, top + 16, 8, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = golden ? '#f2b81d' : PALETTE.cornDark;
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      ctx.fillRect(x - 5 + c * 5, top + 4 + r * 6, 3, 3);
    }
  }
  if (golden) {
    ctx.strokeStyle = 'rgba(255,224,102,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, top + 16, 13, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** A round hay bale to hurdle. */
export function drawBale(ctx, x, groundY, r = 30) {
  ellipse(ctx, x, groundY - r, r, r, PALETTE.hay);
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 3;
  for (const rr of [r * 0.66, r * 0.36]) {
    ctx.beginPath();
    ctx.ellipse(x, groundY - r, rr, rr, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(146,106,32,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, groundY - r * 0.45, r * 0.92, r * 0.4, 0, 0, Math.PI);
  ctx.fill();
}

/** A split-rail fence section. */
export function drawFence(ctx, x, groundY, w = 86) {
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x, groundY - 52, 9, 52);
  ctx.fillRect(x + w - 9, groundY - 52, 9, 52);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x - 4, groundY - 46, w + 8, 9);
  ctx.fillRect(x - 4, groundY - 26, w + 8, 9);
}

/** A wooden crate; `h` may stack two. */
export function drawCrate(ctx, x, groundY, w = 62, h = 56) {
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x, groundY - h, w, h);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, groundY - h + 2, w - 4, h - 4);
  ctx.beginPath();
  ctx.moveTo(x + 3, groundY - h + 3);
  ctx.lineTo(x + w - 3, groundY - 3);
  ctx.moveTo(x + w - 3, groundY - h + 3);
  ctx.lineTo(x + 3, groundY - 3);
  ctx.stroke();
}

/** A flat puddle (or grease slick in the kitchen): slows the turkey, never stops it. */
export function drawPuddle(ctx, x, groundY, w = 110, kitchen = false) {
  ctx.fillStyle = kitchen ? 'rgba(70,58,40,0.85)' : 'rgba(96,140,170,0.75)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, groundY - 3, w / 2, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.38, groundY - 4, w * 0.16, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A haystack (or flour-sack pile): duck inside and the farmer loses the trail. */
export function drawHaystack(ctx, x, groundY, w = 120, kitchen = false) {
  ctx.fillStyle = kitchen ? '#d9c9a8' : PALETTE.hay;
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.quadraticCurveTo(x + w * 0.5, groundY - 118, x + w, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = kitchen ? '#b8a67e' : PALETTE.hayDark;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 7; i += 1) {
    const sx = x + 12 + i * (w - 24) / 6;
    ctx.beginPath();
    ctx.moveTo(sx, groundY - 6);
    ctx.quadraticCurveTo(sx + 6, groundY - 52, sx + 2, groundY - 88 + (i % 3) * 9);
    ctx.stroke();
  }
  if (kitchen) {
    ctx.fillStyle = '#c4b28c';
    ctx.fillRect(x + w * 0.32, groundY - 44, 34, 44);
    ctx.fillRect(x + w * 0.55, groundY - 34, 28, 34);
  }
}

/** The Freedom Gate at a stage's end: posts, a banner and bunting, forest beyond. */
export function drawGate(ctx, x, groundY) {
  // The forest beyond: separate tree silhouettes, trunks and canopies, no solid wall.
  for (let i = 0; i < 5; i += 1) {
    const tx = x + 96 + i * 64;
    ctx.fillStyle = '#4a3520';
    ctx.fillRect(tx - 6, groundY - 148 - (i % 2) * 22, 12, 148 + (i % 2) * 22);
    ctx.fillStyle = i % 2 ? '#356128' : '#3f7031';
    ctx.beginPath();
    ctx.ellipse(tx, groundY - 196 - (i % 2) * 26, 46, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(tx - 30, groundY - 158, 30, 40, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(x, groundY - 218, 14, 218);
  ctx.fillRect(x + 52, groundY - 218, 14, 218);
  ctx.fillStyle = '#f3e2bb';
  ctx.fillRect(x - 16, groundY - 232, 128, 34);
  ctx.fillStyle = '#b23a2e';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', x + 48, groundY - 209);
  const flags = [PALETTE.featherA, PALETTE.featherB, PALETTE.featherC, '#b23a2e', PALETTE.featherB];
  flags.forEach((c, i) => {
    poly(ctx, [[x - 10 + i * 26, groundY - 196], [x + 16 + i * 26, groundY - 196], [x + 3 + i * 26, groundY - 178]], c);
  });
}

/** One feather, the life icon: a pointed teardrop with a quill line. */
export function drawFeather(ctx, x, y, lost = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.fillStyle = lost ? 'rgba(120,110,95,0.4)' : PALETTE.featherB;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.quadraticCurveTo(4, -9, -12, -5);
  ctx.quadraticCurveTo(-17, -2, -16, 0);
  ctx.quadraticCurveTo(-17, 2, -12, 5);
  ctx.quadraticCurveTo(4, 9, 16, 0);
  ctx.fill();
  ctx.strokeStyle = lost ? 'rgba(120,110,95,0.4)' : PALETTE.turkeyCream;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(14, 0);
  ctx.stroke();
  ctx.restore();
}
