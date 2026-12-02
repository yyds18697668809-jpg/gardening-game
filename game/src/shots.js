// Screenshot scenes behind ?shot=title|spring|harvest|autumn. Each one plays the
// real rules forward from a fresh world with a scripted gardener (water, harvest,
// weed, plant by season), so every frame is what real play looks like and the
// same seed always gives the same frame.
import { CROPS, CROP_BY_ID } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_REPORT, SCREEN_TITLE } from './render.js';
import { plotRect } from './render.js';

function seasonPick(world) {
  const day = world.state.day;
  if (day <= 10) return ['radish', 'lettuce', 'sunflower', 'tomato'];
  if (day <= 20) return ['tomato', 'sunflower', 'strawberry', 'radish'];
  return ['pumpkin', 'tomato', 'strawberry', 'lettuce'];
}

// One morning of real play: harvest what is ripe, water every bed, pull weeds,
// clear withered plants, and fill empty beds with the season's crops.
function morningRoutine(world) {
  const s = world.state;
  world.state.selected = 'hand';
  // Harvest only every third morning, so ripe crops stay visible in between.
  const harvestDay = world.state.day % 3 === 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const plot = world.plotAt(col, row);
      if (harvestDay && plot.crop && plot.crop.growth >= 1) world.harvest(col, row);
      if (plot.weed || plot.withered) world.clear(col, row);
    }
  }
  world.state.selected = 'can';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const plot = world.plotAt(col, row);
      if (!plot.crop || plot.withered) continue;
      while (plot.moisture < 80 && world.state.can > 0) world.water(col, row);
      if (world.state.can <= 0) world.refillCan();
    }
  }
  const picks = seasonPick(world);
  let pi = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const plot = world.plotAt(col, row);
      if (plot.crop || plot.weed || plot.withered) continue;
      const id = picks[pi % picks.length];
      pi += 1;
      if ((world.state.seeds[id] ?? 0) <= 0) world.buySeed(id);
      world.state.selected = `seed:${id}`;
      world.plant(col, row);
    }
  }
  world.state.selected = 'seed:radish';
}

// Play forward until the garden is on targetDay, doing a morning routine each day.
function playUntil(world, targetDay) {
  while (world.state.day < targetDay) {
    morningRoutine(world);
    world.endDay();
    if (world.state.over) break;
  }
  morningRoutine(world);
}

function plotCenter(col, row) {
  const r = plotRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2, inside: true };
}

export function stageShot(name, world) {
  // Staging starts the gardener off well stocked, so every scene shows the
  // game at its best: full beds, seeds to spare, coins in hand.
  world.state.seeds = { radish: 20, lettuce: 18, sunflower: 16, tomato: 16, strawberry: 12, pumpkin: 12 };
  world.state.coins = 120;
  if (name === 'title') {
    playUntil(world, 3);
    world.state.day = 1;
    world.state.message = 'Grow a garden, mind the seasons, earn 600 coins.';
    return { screen: SCREEN_TITLE, mouse: null };
  }
  if (name === 'spring') {
    playUntil(world, 6);
    // Leave a few beds mid-growth and hold the watering can over one of them.
    world.state.selected = 'can';
    world.state.message = 'Spring, Day 6 — the beds are drinking. Water the dry ones.';
    return { screen: SCREEN_PLAY, mouse: plotCenter(3, 1) };
  }
  if (name === 'harvest') {
    playUntil(world, 14);
    // Pick half the ripe crops so the basket is full and ripe beds remain.
    let picked = 0;
    world.state.selected = 'hand';
    for (let row = 0; row < 4 && picked < 3; row++) {
      for (let col = 0; col < 6 && picked < 3; col++) {
        const plot = world.plotAt(col, row);
        if (plot.crop && plot.crop.growth >= 1) {
          if (world.harvest(col, row)) picked += 1;
        }
      }
    }
    world.state.message = 'Summer harvest — ripe crops glow gold. Pick them with the hand.';
    return { screen: SCREEN_PLAY, mouse: plotCenter(4, 2) };
  }
  if (name === 'autumn') {
    playUntil(world, 28);
    // Pick the ripe crops first, so the dusk report shows the day's sales.
    world.state.selected = 'hand';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 6; col++) {
        const plot = world.plotAt(col, row);
        if (plot.crop && plot.crop.growth >= 1) world.harvest(col, row);
      }
    }
    world.endDay(); // dusk report: sales, growth, weeds — the day ending cleanly
    world.state.selected = 'can';
    return { screen: SCREEN_REPORT, mouse: null };
  }
  return { screen: SCREEN_TITLE, mouse: null };
}
