// Everything the player sees: the garden beds, the season calendar, the seed and
// harvest inventory, the watering can, and the title / report / game-over screens.
// Layout is computed once here so the main loop can hit-test the same rects.
import {
  COLS, CROP_BY_ID, CROPS, DAYS_PER_SEASON, GOAL_EARNED, ROWS, SEASONS,
  TOTAL_DAYS, dayInSeason, growthStage, seasonOf,
} from './config.js';
import { drawCrop, drawSeedIcon, drawWeed, roundRect } from './plants.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_REPORT = 'report';
export const SCREEN_OVER = 'over';

const GARDEN = { x: 20, y: 66, cellW: 128, cellH: 136, gap: 6 };
const PANEL = { x: 832, y: 66, w: 432, h: 582 };

export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (GARDEN.cellW + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.cellH + GARDEN.gap),
    w: GARDEN.cellW,
    h: GARDEN.cellH,
  };
}

function pointIn(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

// All clickable zones, in the same coordinates the renderer draws them.
export function layoutZones() {
  const zones = {
    plots: [],
    tools: [
      { id: 'can', rect: { x: 844, y: 88, w: 130, h: 44 } },
      { id: 'hand', rect: { x: 982, y: 88, w: 130, h: 44 } },
      { id: 'trowel', rect: { x: 1120, y: 88, w: 130, h: 44 } },
    ],
    seeds: [],
    pond: { x: 1124, y: 366, w: 126, h: 52 },
    endDay: { x: 844, y: 540, w: 404, h: 56 },
    mute: { x: 844, y: 606, w: 80, h: 30 },
    help: { x: 1170, y: 606, w: 80, h: 30 },
    continue: { x: 540, y: 520, w: 200, h: 48 },
    restart: { x: 540, y: 520, w: 200, h: 48 },
  };
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) zones.plots.push({ col, row, rect: plotRect(col, row) });
  }
  CROPS.forEach((crop, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const rect = { x: 844 + col * 206, y: 158 + row * 66, w: 198, h: 58 };
    zones.seeds.push({ id: crop.id, rect, buy: { x: rect.x + rect.w - 34, y: rect.y + 14, w: 26, h: 30 } });
  });
  return zones;
}

function soilColor(moisture) {
  // Wet soil is dark and rich, dry soil is pale and cracked.
  const t = moisture / 100;
  const r = Math.round(166 - 72 * t);
  const g = Math.round(124 - 48 * t);
  const b = Math.round(82 - 28 * t);
  return `rgb(${r},${g},${b})`;
}

function drawCan(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.25);
  ctx.fillStyle = '#5b8dd9';
  roundRect(ctx, -s * 0.5, -s * 0.28, s, s * 0.56, s * 0.12);
  ctx.fill();
  ctx.strokeStyle = '#3a6db0';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#7fb3e8';
  ctx.beginPath();
  ctx.moveTo(s * 0.42, -s * 0.1);
  ctx.lineTo(s * 0.85, -s * 0.32);
  ctx.lineTo(s * 0.85, -s * 0.18);
  ctx.lineTo(s * 0.42, s * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a6db0';
  ctx.beginPath();
  ctx.arc(s * 0.85, -s * 0.25, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a6db0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-s * 0.52, 0, s * 0.26, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const zones = layoutZones();

  function drawBackground(state, time) {
    const season = seasonOf(state.day);
    const grad = ctx.createLinearGradient(0, 0, 0, 720);
    grad.addColorStop(0, '#cdeec0');
    grad.addColorStop(1, '#9ed68a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 720);
    // Drifting clouds over the garden.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 3; i++) {
      const cx = ((time / 60 + i * 430) % 1400) - 100;
      const cy = 30 + i * 14;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30, cy + 5, 34, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Season tint: autumn warms the whole garden.
    if (season.id === 'autumn') {
      ctx.fillStyle = 'rgba(224,123,57,0.07)';
      ctx.fillRect(0, 0, 1280, 720);
    } else if (season.id === 'summer') {
      ctx.fillStyle = 'rgba(242,183,5,0.05)';
      ctx.fillRect(0, 0, 1280, 720);
    }
    // Butterflies.
    for (let i = 0; i < 3; i++) {
      const bx = 300 + i * 260 + Math.sin(time / 1400 + i * 2.1) * 60;
      const by = 120 + i * 40 + Math.cos(time / 1100 + i) * 26;
      const flap = Math.sin(time / 90 + i) * 0.5;
      ctx.fillStyle = i === 1 ? '#f7a8c4' : '#ffd94d';
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(flap * 0.3);
      ctx.beginPath();
      ctx.ellipse(-5, 0, 6, 4 + flap * 2, -0.5, 0, Math.PI * 2);
      ctx.ellipse(5, 0, 6, 4 + flap * 2, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPlot(state, col, row, time) {
    const plot = state.plots[row * COLS + col];
    const r = plotRect(col, row);
    // Bed frame.
    ctx.fillStyle = '#8a6d3b';
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
    ctx.fill();
    // Soil, shaded by moisture.
    ctx.fillStyle = soilColor(plot.moisture);
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    // Dry cracks and label: only a planted bed can be thirsty.
    if (plot.crop && !plot.withered && plot.moisture < 25) {
      ctx.strokeStyle = 'rgba(60,35,15,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r.x + 22, r.y + 26);
      ctx.lineTo(r.x + 44, r.y + 40);
      ctx.lineTo(r.x + 38, r.y + 58);
      ctx.moveTo(r.x + 96, r.y + 80);
      ctx.lineTo(r.x + 78, r.y + 96);
      ctx.lineTo(r.x + 88, r.y + 112);
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,70,20,0.9)';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('DRY', r.x + 8, r.y + 20);
    }
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 + 14;
    if (plot.crop) {
      if (plot.withered) {
        ctx.strokeStyle = '#8d8578';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy);
        ctx.lineTo(cx - 4, cy - 26);
        ctx.moveTo(cx + 10, cy);
        ctx.lineTo(cx + 2, cy - 22);
        ctx.stroke();
        ctx.fillStyle = '#6d675e';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WITHERED', cx, r.y + 20);
      } else {
        drawCrop(ctx, plot.crop.type, plot.crop.growth, cx, cy, 92, time);
        // Growth ring, top-right: fills as the crop grows.
        const gx = r.x + r.w - 18;
        const gy = r.y + 18;
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(gx, gy, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = plot.crop.growth >= 1 ? '#ffd700' : '#7ed957';
        ctx.beginPath();
        ctx.arc(gx, gy, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * plot.crop.growth);
        ctx.stroke();
      }
    }
    if (plot.weed) drawWeed(ctx, r.x + 26, r.y + r.h - 18, 46);
  }

  function drawTopBar(state) {
    ctx.fillStyle = '#fff8e7';
    ctx.fillRect(0, 0, 1280, 56);
    ctx.fillStyle = '#e8d9b8';
    ctx.fillRect(0, 56, 1280, 3);
    ctx.fillStyle = '#4a7c2f';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Sunnyhollow Garden', 20, 36);
    // Season calendar: three blocks, current one lit, past ones ticked.
    const season = seasonOf(state.day);
    SEASONS.forEach((s, i) => {
      const x = 340 + i * 160;
      const isCurrent = s.id === season.id;
      const isPast = SEASONS.indexOf(season) > i;
      ctx.fillStyle = isCurrent ? s.color : isPast ? '#c9c9c9' : '#e8e2d2';
      roundRect(ctx, x, 8, 150, 40, 8);
      ctx.fill();
      ctx.fillStyle = isCurrent || isPast ? '#fff' : '#8a7d5f';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const label = isPast ? `${s.name}  done` : isCurrent ? `${s.name}  Day ${dayInSeason(state.day)}/${DAYS_PER_SEASON}` : s.name;
      ctx.fillText(label, x + 75, 33);
    });
    // Day counter.
    ctx.fillStyle = '#5a4a2f';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Day ${state.day}/${TOTAL_DAYS}`, 836, 35);
    // Coins.
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.arc(952, 28, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9930a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#7a5a00';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', 952, 33);
    ctx.fillStyle = '#5a4a2f';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${state.coins}`, 970, 35);
    // Goal progress.
    ctx.fillStyle = '#5a4a2f';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`Goal ${GOAL_EARNED}`, 1046, 24);
    ctx.fillStyle = '#e0d6bd';
    roundRect(ctx, 1046, 30, 170, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#7ed957';
    const gw = Math.min(1, state.earned / GOAL_EARNED) * 170;
    if (gw > 0) {
      roundRect(ctx, 1046, 30, gw, 12, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#5a4a2f';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${state.earned} earned`, 1264, 24);
    ctx.textAlign = 'left';
  }

  function drawPanel(state, muted) {
    ctx.fillStyle = 'rgba(255,248,231,0.96)';
    roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#e0d6bd';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#5a4a2f';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TOOLS  (click, or press a key)', 844, 82);
    // Tool buttons.
    const toolDefs = [
      { id: 'can', label: 'Watering can', key: 'W' },
      { id: 'hand', label: 'Harvest hand', key: 'H' },
      { id: 'trowel', label: 'Trowel', key: 'T' },
    ];
    zones.tools.forEach((z, i) => {
      const active = state.selected === z.id;
      ctx.fillStyle = active ? '#7ed957' : '#fff';
      roundRect(ctx, z.rect.x, z.rect.y, z.rect.w, z.rect.h, 8);
      ctx.fill();
      ctx.strokeStyle = active ? '#4a7c2f' : '#d8cba6';
      ctx.lineWidth = active ? 3 : 2;
      ctx.stroke();
      ctx.fillStyle = active ? '#fff' : '#5a4a2f';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(toolDefs[i].label, z.rect.x + z.rect.w / 2, z.rect.y + 19);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = active ? '#eafbe0' : '#9a8c6a';
      ctx.fillText(`key ${toolDefs[i].key}`, z.rect.x + z.rect.w / 2, z.rect.y + 35);
    });
    // Seed inventory.
    ctx.fillStyle = '#5a4a2f';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SEEDS  (click to plant · + to buy)', 844, 152);
    zones.seeds.forEach((z) => {
      const crop = CROP_BY_ID[z.id];
      const selected = state.selected === `seed:${z.id}`;
      const count = state.seeds[z.id] ?? 0;
      ctx.fillStyle = selected ? '#e6f7d9' : '#fff';
      roundRect(ctx, z.rect.x, z.rect.y, z.rect.w, z.rect.h, 8);
      ctx.fill();
      ctx.strokeStyle = selected ? '#4a7c2f' : '#d8cba6';
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.stroke();
      drawSeedIcon(ctx, z.id, z.rect.x + 26, z.rect.y + 29, 34, 40);
      ctx.fillStyle = '#3a3226';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(crop.name, z.rect.x + 50, z.rect.y + 20);
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = '#7a6a4a';
      ctx.fillText(`${crop.days}d · ${crop.sell}c · ${crop.season}`, z.rect.x + 50, z.rect.y + 38);
      ctx.fillStyle = count > 0 ? '#4a7c2f' : '#c0392b';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`x${count}`, z.rect.x + z.rect.w - 40, z.rect.y + 24);
      // Buy button.
      ctx.fillStyle = state.coins >= crop.cost ? '#f7c948' : '#e0d6bd';
      roundRect(ctx, z.buy.x, z.buy.y, z.buy.w, z.buy.h, 6);
      ctx.fill();
      ctx.fillStyle = '#5a4a2f';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+', z.buy.x + 13, z.buy.y + 21);
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(`${crop.cost}c`, z.buy.x + 13, z.buy.y + 44);
    });
    // Watering can gauge + pond refill.
    ctx.fillStyle = '#5a4a2f';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WATERING CAN', 844, 380);
    ctx.fillStyle = '#dceefb';
    roundRect(ctx, 844, 390, 200, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#5db9f0';
    const ww = (state.can / 12) * 200;
    if (ww > 0) {
      roundRect(ctx, 844, 390, ww, 16, 8);
      ctx.fill();
    }
    ctx.fillStyle = '#3a6a8a';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${state.can}/12`, 1052, 403);
    const pond = zones.pond;
    ctx.fillStyle = '#7cc7ef';
    roundRect(ctx, pond.x, pond.y, pond.w, pond.h, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Pond: refill', pond.x + pond.w / 2, pond.y + 21);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('click or press R', pond.x + pond.w / 2, pond.y + 38);
    // Harvest basket.
    ctx.fillStyle = '#5a4a2f';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HARVEST BASKET  — sells itself at dusk', 844, 448);
    const entries = Object.entries(state.basket).filter(([, n]) => n > 0);
    if (entries.length === 0) {
      ctx.fillStyle = '#9a8c6a';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText('Empty. Ripe crops go here when you pick them.', 844, 470);
    } else {
      entries.forEach(([id, n], i) => {
        const crop = CROP_BY_ID[id];
        const y = 470 + i * 20;
        ctx.fillStyle = crop.color;
        ctx.beginPath();
        ctx.arc(852, y - 4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3a3226';
        ctx.font = '13px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${crop.name} x${n}  =  ${crop.sell * n}c`, 866, y);
      });
    }
    // End Day button.
    const ed = zones.endDay;
    ctx.fillStyle = '#4a7c2f';
    roundRect(ctx, ed.x, ed.y, ed.w, ed.h, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`End Day ${state.day}  (Space)`, ed.x + ed.w / 2, ed.y + 35);
    // Mute / help.
    for (const z of [zones.mute, zones.help]) {
      ctx.fillStyle = '#fff';
      roundRect(ctx, z.x, z.y, z.w, z.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#d8cba6';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#5a4a2f';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(z === zones.mute ? (muted ? 'Muted' : 'Sound') : 'How to play', z.x + z.w / 2, z.y + 20);
    }
    ctx.fillStyle = '#9a8c6a';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Seasons reward their own crops.', 934, 625);
  }

  function drawBottomBar(state) {
    ctx.fillStyle = 'rgba(255,248,231,0.94)';
    ctx.fillRect(0, 656, 1280, 64);
    ctx.fillStyle = '#e8d9b8';
    ctx.fillRect(0, 656, 1280, 2);
    ctx.fillStyle = '#3a3226';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(state.message, 20, 684);
    ctx.fillStyle = '#7a6a4a';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('1-6 seeds · W can · H hand · T trowel · R refill · Space end day · P pause', 20, 706);
    const ready = state.plots.filter((p) => p.crop && p.crop.growth >= 1).length;
    ctx.fillStyle = ready > 0 ? '#c0392b' : '#7a6a4a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ready > 0 ? `${ready} crop${ready > 1 ? 's' : ''} ripe — pick them!` : 'Keep the soil damp and watch the rings fill.', 1260, 684);
  }

  function drawCursorTool(state, mouse, time) {
    if (!mouse || !mouse.inside) return;
    if (state.selected === 'can') {
      drawCan(ctx, mouse.x, mouse.y - 12, 44);
      ctx.fillStyle = 'rgba(93,185,240,0.9)';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(mouse.x + 26 + i * 5, mouse.y + 16 + Math.sin(time / 200 + i) * 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (state.selected === 'hand') {
      ctx.strokeStyle = '#4a7c2f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function overlayPanel(x, y, w, h) {
    ctx.fillStyle = 'rgba(40,30,15,0.45)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawTitle(state, best) {
    overlayPanel(290, 110, 700, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a7c2f';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('Sunnyhollow Garden', 640, 200);
    ctx.fillStyle = '#7a6a4a';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Grow a garden, mind the seasons, earn 600 coins', 640, 240);
    ctx.fillText('before Autumn ends.', 640, 268);
    ctx.fillStyle = '#3a3226';
    ctx.font = '16px system-ui, sans-serif';
    const lines = [
      '1  Pick a seed and click a bed to plant it.',
      '2  Water with the can — damp soil grows, dry soil stalls.',
      '3  Pick ripe crops with the hand. The basket sells at dusk.',
      '4  Each crop loves one season: plant ahead of the calendar.',
      '5  Pull weeds, clear withered plants, mind the pond.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, 316 + i * 28));
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Click or press Space to start', 640, 490);
    if (best > 0) {
      ctx.fillStyle = '#7a6a4a';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`Best season so far: ${best} coins earned`, 640, 528);
    }
    ctx.fillStyle = '#9a8c6a';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('6 crops · 3 seasons · 30 days · 1 garden', 640, 556);
  }

  function drawReport(state) {
    const rep = state.report;
    if (!rep) return;
    overlayPanel(390, 130, 500, 440);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a7c2f';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`Dusk — Day ${rep.day - 1} ends`, 640, 190);
    ctx.fillStyle = '#3a3226';
    ctx.font = '16px system-ui, sans-serif';
    const lines = [];
    if (rep.sold.length > 0) {
      for (const s of rep.sold) lines.push(`Sold ${s.n} ${CROP_BY_ID[s.id].name} for ${s.value} coins`);
      lines.push(`Dusk sales: +${rep.earnedToday} coins`);
    } else {
      lines.push('Nothing in the basket — nothing sold.');
    }
    lines.push(`${rep.grew} bed${rep.grew === 1 ? '' : 's'} grew a stage overnight`);
    if (rep.weeds > 0) lines.push(`${rep.weeds} weed${rep.weeds === 1 ? '' : 's'} moved in — pull them`);
    if (rep.withered > 0) lines.push(`${rep.withered} crop${rep.withered === 1 ? '' : 's'} withered from thirst`);
    if (rep.day <= TOTAL_DAYS) lines.push(`Tomorrow is Day ${rep.day} (${seasonOf(rep.day).name})`);
    lines.forEach((line, i) => ctx.fillText(line, 640, 240 + i * 30));
    const c = zones.continue;
    ctx.fillStyle = '#4a7c2f';
    roundRect(ctx, c.x, c.y, c.w, c.h, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Continue', 640, c.y + 31);
  }

  function drawOver(state) {
    overlayPanel(340, 130, 600, 440);
    ctx.textAlign = 'center';
    ctx.fillStyle = state.won ? '#4a7c2f' : '#8a6d3b';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(state.won ? 'A fine harvest!' : 'The season ends', 640, 200);
    ctx.fillStyle = '#3a3226';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(
      state.won
        ? `You earned ${state.earned} coins — past the ${GOAL_EARNED} goal.`
        : `You earned ${state.earned} of ${GOAL_EARNED} coins. The frost comes early.`,
      640, 250,
    );
    const s = state.stats;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`Planted ${s.planted} · watered ${s.watered} · harvested ${s.harvested} · sold ${s.sold}`, 640, 300);
    ctx.fillText(`Weeds pulled ${s.weeded} · coins in hand ${state.coins}`, 640, 332);
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press R to plant a new season', 640, 400);
    const r = zones.restart;
    ctx.fillStyle = '#4a7c2f';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Play again', 640, r.y + 31);
  }

  function drawHelp() {
    overlayPanel(340, 110, 600, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a7c2f';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('How to play', 640, 170);
    ctx.fillStyle = '#3a3226';
    ctx.font = '16px system-ui, sans-serif';
    const lines = [
      'Seeds 1-6: pick a seed, click a bed to plant.',
      'Watering can (W): click a bed to water it. 12 drinks per fill.',
      'Pond (R): refills the can. Free, as ponds are.',
      'Harvest hand (H): click a ripe crop (gold ring) to pick it.',
      'Trowel (T): pulls weeds and clears withered plants.',
      'End Day (Space): crops grow overnight, basket sells at dusk.',
      'Dry soil (pale, cracked) nearly stops growth.',
      'A crop left dry overnight withers.',
      'Each crop loves one season: it grows 25% faster there,',
      '40% slower elsewhere. Strawberries fruit three times.',
      'Goal: earn 600 coins before Day 30 ends.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, 220 + i * 28));
    ctx.fillStyle = '#7a6a4a';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Click anywhere to close', 640, 548);
  }

  function draw(state, screen, best, mouse, time, particles, helpOpen, paused, muted) {
    drawBackground(state, time);
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) drawPlot(state, col, row, time);
    }
    drawTopBar(state);
    drawPanel(state, muted);
    drawBottomBar(state);
    if (particles) particles.draw(ctx);
    if (screen === SCREEN_PLAY) drawCursorTool(state, mouse, time);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_REPORT) drawReport(state);
    else if (screen === SCREEN_OVER) drawOver(state);
    if (helpOpen) drawHelp();
    if (paused && screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(40,30,15,0.5)';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused', 640, 350);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText('Press P to keep gardening', 640, 390);
    }
  }

  return { draw, zones, pointIn };
}
