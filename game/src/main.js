// Boot and the one loop: clicks and keys are dispatched to the garden, the day
// advances through the dusk report, and the renderer paints what is there.
//
// ?seed=N fixes the garden. ?shot=title|spring|harvest|autumn (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, CROP_BY_ID } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_REPORT, SCREEN_TITLE, plotRect } from './render.js';
import { createAudio } from './audio.js';
import { createParticles } from './particles.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const particles = createParticles();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, staged.screen, readBest(), staged.mouse, performance.now(), particles, false, false, audio.muted);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const zones = renderer.zones;
  let screen = SCREEN_TITLE;
  let best = readBest();
  let paused = false;
  let helpOpen = false;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water the beds, harvest at dusk.');
  }

  function endDay() {
    const before = world.state.day;
    const report = world.endDay();
    if (!report) return;
    if (report.earnedToday > 0) audio.coin();
    else audio.day();
    if (world.state.over) {
      if (world.state.earned > best) {
        best = world.state.earned;
        saveBest(best);
      }
    }
    screen = SCREEN_REPORT;
    announce(`Day ${before} ended. Earned ${report.earnedToday} coins at dusk.`);
  }

  function plotCenter(col, row) {
    const r = plotRect(col, row);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }

  function applyTool(col, row) {
    const s = world.state;
    const c = plotCenter(col, row);
    if (s.selected === 'can') {
      if (world.water(col, row)) {
        audio.water();
        particles.droplets(c.x, c.y);
      } else audio.error();
    } else if (s.selected === 'hand') {
      if (world.harvest(col, row)) {
        audio.harvest();
        particles.sparkle(c.x, c.y - 10);
        particles.floatText(c.x, c.y - 30, 'picked!', '#c0392b');
      } else audio.error();
    } else if (s.selected === 'trowel') {
      if (world.clear(col, row)) {
        audio.weed();
        particles.sparkle(c.x, c.y, '#7ed957');
      } else audio.error();
    } else {
      // A seed is selected: plant it.
      if (world.plant(col, row)) {
        audio.plant();
        particles.sparkle(c.x, c.y, '#8ed07a');
      } else audio.error();
    }
  }

  function clickAt(x, y) {
    audio.unlock();
    if (helpOpen) { helpOpen = false; return; }
    const inRect = (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
    if (screen === SCREEN_TITLE) { audio.click(); startGame(); return; }
    if (screen === SCREEN_OVER) {
      if (inRect(zones.restart)) { audio.click(); startGame(); }
      return;
    }
    if (screen === SCREEN_REPORT) {
      if (inRect(zones.continue)) {
        audio.click();
        screen = world.state.over ? SCREEN_OVER : SCREEN_PLAY;
      }
      return;
    }
    // SCREEN_PLAY.
    if (inRect(zones.endDay)) { audio.click(); endDay(); return; }
    if (inRect(zones.pond)) {
      if (world.refillCan()) audio.water();
      else audio.error();
      return;
    }
    if (inRect(zones.mute)) { audio.toggleMute(); return; }
    if (inRect(zones.help)) { helpOpen = true; return; }
    for (const t of zones.tools) {
      if (inRect(t.rect)) {
        world.state.selected = t.id;
        audio.click();
        world.state.message = t.id === 'can' ? 'Watering can: click a bed to water it.' : t.id === 'hand' ? 'Harvest hand: click a ripe crop to pick it.' : 'Trowel: click a weed or a withered plant to clear it.';
        return;
      }
    }
    for (const z of zones.seeds) {
      if (inRect(z.buy)) {
        if (world.buySeed(z.id)) audio.coin();
        else audio.error();
        return;
      }
      if (inRect(z.rect)) {
        world.state.selected = `seed:${z.id}`;
        audio.click();
        const crop = CROP_BY_ID[z.id];
        world.state.message = `${crop.name}: ${crop.days} days, loves ${crop.season}. Click a bed to plant.`;
        return;
      }
    }
    for (const p of zones.plots) {
      if (inRect(p.rect)) { applyTool(p.col, p.row); return; }
    }
  }

  function handleKeys() {
    for (const key of input.takeKeys()) {
      if (key === 'm') { audio.toggleMute(); continue; }
      if (screen !== SCREEN_PLAY) continue;
      if (key >= '1' && key <= '6') {
        const crop = CROPS[Number(key) - 1];
        if (crop) {
          world.state.selected = `seed:${crop.id}`;
          audio.click();
        }
      } else if (key === 'w') world.state.selected = 'can';
      else if (key === 'h') world.state.selected = 'hand';
      else if (key === 't') world.state.selected = 'trowel';
      else if (key === 'r') {
        if (world.refillCan()) audio.water();
        else audio.error();
      }
      // Space / Enter end the day through handleActions, not here.
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (helpOpen) {
      if (actions & ACTION_CONFIRM) helpOpen = false;
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_REPORT) screen = world.state.over ? SCREEN_OVER : SCREEN_PLAY;
      else if (screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PLAY && !paused) endDay();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        paused = !paused;
        announce(paused ? 'Paused.' : 'Playing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (const c of input.takeClicks()) clickAt(c.x, c.y);
    handleKeys();
    handleActions();
    if (!paused) particles.update(dt);
    renderer.draw(world.state, screen, best, input.mouse, now, particles, helpOpen, paused, audio.muted);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      paused = true;
      announce('Paused.');
    }
  });

  // R restarts from the game-over screen (handled on keydown for immediacy).
  window.addEventListener('keydown', (event) => {
    if ((event.key === 'r' || event.key === 'R') && screen === SCREEN_OVER) startGame();
  });

  announce('Sunnyhollow Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
