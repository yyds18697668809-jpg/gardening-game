// How each crop looks at every growth stage, drawn with canvas paths only.
// A plant must be recognisable by shape and colour, not just by size:
// radish shows its red root, lettuce its leaf ball, sunflower its tall head,
// tomato its red fruit, strawberry its low berries, pumpkin its big fruit.
import { CROP_BY_ID, growthStage } from './config.js';

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sprout(ctx, x, y, s, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.04);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - s * 0.28);
  ctx.stroke();
  leaf(ctx, x, y - s * 0.28, s * 0.3, -0.7, color);
  leaf(ctx, x, y - s * 0.28, s * 0.3, 0.7, color);
}

function bush(ctx, x, y, s, color, blobs) {
  ctx.fillStyle = color;
  for (const [dx, dy, r] of blobs) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function fruit(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawRadish(ctx, stage, x, y, s) {
  const c = CROP_BY_ID.radish;
  if (stage === 0) return;
  if (stage === 1) { sprout(ctx, x, y, s, c.leaf); return; }
  leaf(ctx, x - s * 0.08, y - s * 0.2, s * 0.5, -0.5, c.leaf);
  leaf(ctx, x + s * 0.08, y - s * 0.2, s * 0.5, 0.5, c.leaf);
  leaf(ctx, x, y - s * 0.28, s * 0.55, 0, '#57b368');
  if (stage >= 2) {
    const r = s * (stage === 2 ? 0.16 : stage === 3 ? 0.24 : 0.3);
    fruit(ctx, x, y - s * 0.02, r, c.color);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y + r * 0.55, r * 0.45, 0, Math.PI);
    ctx.fill();
  }
}

function drawLettuce(ctx, stage, x, y, s) {
  const c = CROP_BY_ID.lettuce;
  if (stage === 0) return;
  if (stage === 1) { sprout(ctx, x, y, s, c.leaf); return; }
  const r = s * (stage === 2 ? 0.22 : stage === 3 ? 0.3 : 0.36);
  bush(ctx, x, y - s * 0.05, 1, c.leaf, [[-0.16, 0.02, r * 0.75], [0.16, 0.02, r * 0.75], [0, -0.12, r * 0.8]]);
  ctx.fillStyle = '#8ed07a';
  ctx.beginPath();
  ctx.arc(x, y - s * 0.14, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  if (stage === 4) {
    ctx.strokeStyle = '#eafbe0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - s * 0.08, r * 1.15, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSunflower(ctx, stage, x, y, s) {
  const c = CROP_BY_ID.sunflower;
  if (stage === 0) return;
  if (stage === 1) { sprout(ctx, x, y, s, c.leaf); return; }
  const h = s * (stage === 2 ? 0.45 : stage === 3 ? 0.65 : 0.8);
  ctx.strokeStyle = c.leaf;
  ctx.lineWidth = Math.max(3, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h);
  ctx.stroke();
  leaf(ctx, x, y - h * 0.45, s * 0.32, -0.8, c.leaf);
  leaf(ctx, x, y - h * 0.6, s * 0.32, 0.8, '#57b368');
  if (stage >= 3) {
    const hx = x;
    const hy = y - h - s * 0.1;
    const pr = s * (stage === 3 ? 0.24 : 0.32);
    ctx.fillStyle = c.color;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(hx + Math.cos(a) * pr * 0.95, hy + Math.sin(a) * pr * 0.95, pr * 0.42, pr * 0.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
    fruit(ctx, hx, hy, pr * 0.62, '#7a4a21');
    ctx.fillStyle = '#a06a35';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.arc(hx + Math.cos(a) * pr * 0.3, hy + Math.sin(a) * pr * 0.3, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTomato(ctx, stage, x, y, s) {
  const c = CROP_BY_ID.tomato;
  if (stage === 0) return;
  if (stage === 1) { sprout(ctx, x, y, s, c.leaf); return; }
  bush(ctx, x, y - s * 0.12, 1, c.leaf, [[-0.22, 0, 0.2], [0.22, 0, 0.2], [0, -0.18, 0.24], [-0.08, -0.05, 0.22], [0.1, -0.05, 0.22]]);
  if (stage >= 3) {
    const n = stage === 3 ? 2 : 4;
    const spots = [[-0.2, -0.08], [0.18, -0.14], [0.02, 0.06], [-0.05, -0.22]];
    for (let i = 0; i < n; i++) {
      fruit(ctx, x + spots[i][0] * s, y + spots[i][1] * s, s * (stage === 3 ? 0.09 : 0.12), stage === 3 ? '#f08a7a' : c.color);
    }
  }
}

function drawStrawberry(ctx, stage, x, y, s) {
  const c = CROP_BY_ID.strawberry;
  if (stage === 0) return;
  if (stage === 1) { sprout(ctx, x, y, s, c.leaf); return; }
  bush(ctx, x, y - s * 0.08, 1, c.leaf, [[-0.24, 0.02, 0.18], [0.24, 0.02, 0.18], [0, -0.1, 0.22], [-0.1, -0.02, 0.2], [0.12, -0.02, 0.2]]);
  if (stage >= 3) {
    const spots = [[-0.2, 0.02], [0.2, 0.0], [0.0, 0.08], [-0.08, -0.14]];
    const n = stage === 3 ? 2 : 4;
    for (let i = 0; i < n; i++) {
      const bx = x + spots[i][0] * s;
      const by = y + spots[i][1] * s;
      ctx.fillStyle = stage === 3 ? '#f27d92' : c.color;
      ctx.beginPath();
      ctx.moveTo(bx, by + s * 0.1);
      ctx.quadraticCurveTo(bx - s * 0.09, by - s * 0.02, bx, by - s * 0.06);
      ctx.quadraticCurveTo(bx + s * 0.09, by - s * 0.02, bx, by + s * 0.1);
      ctx.fill();
    }
  }
}

function drawPumpkin(ctx, stage, x, y, s) {
  const c = CROP_BY_ID.pumpkin;
  if (stage === 0) return;
  if (stage === 1) { sprout(ctx, x, y, s, c.leaf); return; }
  ctx.strokeStyle = c.leaf;
  ctx.lineWidth = Math.max(2, s * 0.04);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.3, y);
  ctx.quadraticCurveTo(x, y - s * 0.25, x + s * 0.3, y - s * 0.05);
  ctx.stroke();
  leaf(ctx, x - s * 0.18, y - s * 0.14, s * 0.3, -0.6, c.leaf);
  leaf(ctx, x + s * 0.15, y - s * 0.18, s * 0.3, 0.6, '#57b368');
  if (stage >= 2) {
    const r = s * (stage === 2 ? 0.14 : stage === 3 ? 0.24 : 0.32);
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.ellipse(x, y - s * 0.02, r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,60,10,0.5)';
    ctx.lineWidth = 2;
    for (const off of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.ellipse(x + off * r, y - s * 0.02, r * 0.45, r * 0.82, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3f7d32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.02 - r * 0.8);
    ctx.quadraticCurveTo(x + 4, y - s * 0.02 - r * 1.05, x + 8, y - s * 0.02 - r * 0.95);
    ctx.stroke();
  }
}

const DRAWERS = {
  radish: drawRadish,
  lettuce: drawLettuce,
  sunflower: drawSunflower,
  tomato: drawTomato,
  strawberry: drawStrawberry,
  pumpkin: drawPumpkin,
};

/** Draw one crop at its growth stage, centred on (x, y) at size s. */
export function drawCrop(ctx, type, growth, x, y, s, time) {
  const stage = growthStage(growth);
  if (stage === 0) {
    // seeds: three dots in the soil
    ctx.fillStyle = '#8a6d3b';
    for (const [dx, dy] of [[-8, 2], [0, -3], [8, 3]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const sway = stage >= 2 ? Math.sin(time / 900 + x * 0.05) * 2 : 0;
  ctx.save();
  ctx.translate(sway, 0);
  DRAWERS[type](ctx, stage, x, y, s);
  ctx.restore();
  if (stage === 4) {
    // ready glow: a soft ring so ripe beds read at a glance
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(x, y - s * 0.1, s * 0.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/** A weed: spiky dark tuft. */
export function drawWeed(ctx, x, y, s) {
  ctx.strokeStyle = '#2c5a2e';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * s * 0.08, y);
    ctx.quadraticCurveTo(x + i * s * 0.14, y - s * 0.3, x + i * s * 0.2, y - s * 0.42);
    ctx.stroke();
  }
}

/** Tiny seed-packet icon for the inventory: packet in the crop colour, sprout on top. */
export function drawSeedIcon(ctx, type, x, y, w, h) {
  const c = CROP_BY_ID[type];
  ctx.fillStyle = '#fff8e7';
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.arc(x, y + h * 0.12, Math.min(w, h) * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = c.leaf;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.05);
  ctx.lineTo(x, y - h * 0.22);
  ctx.stroke();
  leaf(ctx, x, y - h * 0.22, h * 0.28, -0.7, c.leaf);
  leaf(ctx, x, y - h * 0.22, h * 0.28, 0.7, c.leaf);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
