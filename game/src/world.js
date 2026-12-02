// The garden rules: planting, watering, growth, weeds, harvest, selling and days.
// Pixel-free: the renderer owns all layout, this file owns all numbers.
import {
  CAN_CAPACITY, COLS, CROP_BY_ID, CROPS, DRY_LINE, GOAL_EARNED, MOISTURE_DECAY,
  ROWS, START_COINS, TOTAL_DAYS, WATER_PER_USE, WEED_DRAIN, seasonOf,
} from './config.js';

function emptyPlot() {
  return { crop: null, moisture: 55, weed: false, withered: false };
}

export function createWorld(rng) {
  const state = {
    day: 1,
    coins: START_COINS,
    earned: 0,
    seeds: { radish: 4, lettuce: 3, sunflower: 2, tomato: 0, strawberry: 0, pumpkin: 0 },
    basket: {},
    can: CAN_CAPACITY,
    plots: [],
    selected: 'seed:radish',
    message: 'Pick a seed, then click a bed to plant it.',
    report: null,
    over: false,
    won: false,
    stats: { planted: 0, watered: 0, harvested: 0, weeded: 0, sold: 0, earned: 0 },
  };
  for (let i = 0; i < COLS * ROWS; i++) state.plots.push(emptyPlot());

  function plotAt(col, row) {
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
    return state.plots[row * COLS + col];
  }

  function seasonFactor(crop) {
    return crop.season === seasonOf(state.day).id ? 1.25 : 0.6;
  }

  function selectedSeedId() {
    return state.selected.startsWith('seed:') ? state.selected.slice(5) : null;
  }

  function plant(col, row) {
    const plot = plotAt(col, row);
    const id = selectedSeedId();
    if (!plot || !id) return false;
    const crop = CROP_BY_ID[id];
    if (plot.crop) { state.message = 'That bed is already planted.'; return false; }
    if (plot.weed) { state.message = 'Pull the weed first (trowel).'; return false; }
    if (plot.withered) { state.message = 'Clear the withered plant first (trowel).'; return false; }
    if ((state.seeds[id] ?? 0) <= 0) { state.message = `No ${crop.name} seeds left — buy more in the seed box.`; return false; }
    state.seeds[id] -= 1;
    plot.crop = { type: id, growth: 0, picksLeft: crop.regrow ?? 0 };
    plot.moisture = Math.max(plot.moisture, 40); // fresh seed goes into damp, turned soil
    state.stats.planted += 1;
    state.message = `${crop.name} planted. Keep its soil damp and it grows overnight.`;
    return true;
  }

  function water(col, row) {
    const plot = plotAt(col, row);
    if (!plot) return false;
    if (state.can <= 0) { state.message = 'The can is empty — refill it at the pond (R).'; return false; }
    if (plot.moisture >= 100) { state.message = 'That soil is soaked already.'; return false; }
    state.can -= 1;
    plot.moisture = Math.min(100, plot.moisture + WATER_PER_USE);
    state.stats.watered += 1;
    state.message = 'Watered. Damp soil grows crops; dry soil nearly stalls them.';
    return true;
  }

  function harvest(col, row) {
    const plot = plotAt(col, row);
    if (!plot || !plot.crop) { state.message = 'Nothing to harvest here.'; return false; }
    if (plot.crop.growth < 1) { state.message = 'Not ripe yet — watch the growth ring fill up.'; return false; }
    const crop = CROP_BY_ID[plot.crop.type];
    state.basket[crop.id] = (state.basket[crop.id] ?? 0) + 1;
    state.stats.harvested += 1;
    if (plot.crop.picksLeft > 0) {
      plot.crop.picksLeft -= 1;
      plot.crop.growth = 0.55; // strawberries fruit again
      state.message = `${crop.name} picked — this plant fruits again!`;
    } else {
      plot.crop = null;
      state.message = `${crop.name} harvested into the basket. It sells at dusk.`;
    }
    return true;
  }

  function clear(col, row) {
    const plot = plotAt(col, row);
    if (!plot) return false;
    if (plot.weed) {
      plot.weed = false;
      state.stats.weeded += 1;
      state.message = 'Weed pulled. It was drinking the bed dry.';
      return true;
    }
    if (plot.withered && plot.crop) {
      plot.crop = null;
      plot.withered = false;
      state.message = 'Withered plant cleared. Water sooner next time.';
      return true;
    }
    state.message = 'Nothing to clear here.';
    return false;
  }

  function buySeed(id) {
    const crop = CROP_BY_ID[id];
    if (state.coins < crop.cost) { state.message = `Not enough coins for ${crop.name} seeds.`; return false; }
    state.coins -= crop.cost;
    state.seeds[id] = (state.seeds[id] ?? 0) + 1;
    state.message = `Bought 1 ${crop.name} seed for ${crop.cost} coins.`;
    return true;
  }

  function refillCan() {
    if (state.can >= CAN_CAPACITY) { state.message = 'The can is already full.'; return false; }
    state.can = CAN_CAPACITY;
    state.message = 'Can refilled at the pond.';
    return true;
  }

  function basketValue() {
    return Object.entries(state.basket).reduce((sum, [id, n]) => sum + CROP_BY_ID[id].sell * n, 0);
  }

  function readyCount() {
    return state.plots.filter((p) => p.crop && p.crop.growth >= 1).length;
  }

  // One night passes: crops grow on damp soil, soil dries, weeds arrive,
  // thirsty crops wither, and the basket sells at the market stall.
  function endDay() {
    if (state.over) return null;
    const sold = [];
    let earnedToday = 0;
    for (const [id, n] of Object.entries(state.basket)) {
      if (n <= 0) continue;
      const value = CROP_BY_ID[id].sell * n;
      sold.push({ id, n, value });
      earnedToday += value;
    }
    state.basket = {};
    state.coins += earnedToday;
    state.earned += earnedToday;
    state.stats.earned += earnedToday;
    state.stats.sold += sold.reduce((s, x) => s + x.n, 0);

    let grew = 0;
    let withered = 0;
    for (const plot of state.plots) {
      if (plot.crop && !plot.withered) {
        const crop = CROP_BY_ID[plot.crop.type];
        const before = plot.crop.growth;
        const rate = (plot.moisture >= DRY_LINE ? 1 : 0.15) * seasonFactor(crop) / crop.days;
        plot.crop.growth = Math.min(1, plot.crop.growth + rate);
        if (Math.floor(plot.crop.growth * 4) > Math.floor(before * 4)) grew += 1;
      }
      // Empty beds hold their moisture; only a crop or a weed drinks.
      if (plot.crop || plot.weed) {
        plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY - (plot.weed ? WEED_DRAIN : 0));
      }
      if (plot.moisture <= 0 && plot.crop && !plot.withered) {
        plot.withered = true;
        withered += 1;
      }
    }
    // Weeds move in overnight: 0-2 new ones, favouring damp beds.
    const weedSpots = state.plots.filter((p) => !p.weed);
    const newWeeds = rng.int(0, 2);
    for (let i = 0; i < newWeeds && weedSpots.length > 0; i++) {
      const pick = weedSpots.splice(rng.int(0, weedSpots.length - 1), 1)[0];
      pick.weed = true;
    }
    state.day += 1;
    state.report = { sold, earnedToday, grew, withered, weeds: newWeeds, day: state.day };
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.won = state.earned >= GOAL_EARNED;
    }
    return state.report;
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.seeds = { radish: 4, lettuce: 3, sunflower: 2, tomato: 0, strawberry: 0, pumpkin: 0 };
    state.basket = {};
    state.can = CAN_CAPACITY;
    state.plots = [];
    for (let i = 0; i < COLS * ROWS; i++) state.plots.push(emptyPlot());
    state.selected = 'seed:radish';
    state.message = 'Pick a seed, then click a bed to plant it.';
    state.report = null;
    state.over = false;
    state.won = false;
    state.stats = { planted: 0, watered: 0, harvested: 0, weeded: 0, sold: 0, earned: 0 };
  }

  return {
    state, plotAt, selectedSeedId, plant, water, harvest, clear,
    buySeed, refillCan, basketValue, readyCount, endDay, reset,
  };
}
