// Tuning for Sunnyhollow Garden: crops, seasons, water, money and the goal.
// Every number here is a design decision the world rules read, nothing else.
export const BEST_KEY = 'sunnyhollow-best';

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const COLS = 6;
export const ROWS = 4;

export const DAYS_PER_SEASON = 10;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: ['#bfe8ff', '#e8f7d9'] },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: ['#8fd4ff', '#fff3c4'] },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: ['#ffd9a0', '#ffe9c9'] },
];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 30
export const GOAL_EARNED = 600; // lifetime coins earned by the end of Autumn
export const START_COINS = 40;

export const CAN_CAPACITY = 12; // waterings per full can
export const WATER_PER_USE = 45; // moisture added by one watering
export const MOISTURE_DECAY = 30; // moisture lost overnight
export const WEED_DRAIN = 15; // extra moisture a weed drinks overnight
export const DRY_LINE = 25; // below this, growth nearly stalls

// Crops: payoff schedules are deliberately spread (2 to 7 days) so the
// player must choose between quick cash now and big payoffs later, and each
// crop has a favourite season that grows it 25% faster (others 40% slower).
export const CROPS = [
  { id: 'radish', name: 'Radish', days: 2, cost: 3, sell: 9, season: 'spring', color: '#e14b5a', leaf: '#3f9e4d' },
  { id: 'lettuce', name: 'Lettuce', days: 3, cost: 4, sell: 12, season: 'spring', color: '#69b455', leaf: '#4d8f3e' },
  { id: 'sunflower', name: 'Sunflower', days: 4, cost: 6, sell: 19, season: 'summer', color: '#f7c948', leaf: '#3f9e4d' },
  { id: 'tomato', name: 'Tomato', days: 5, cost: 8, sell: 26, season: 'summer', color: '#e2483d', leaf: '#2f7d32' },
  { id: 'strawberry', name: 'Strawberry', days: 6, cost: 10, sell: 34, season: 'summer', color: '#ef476f', leaf: '#2f7d32', regrow: 2 },
  { id: 'pumpkin', name: 'Pumpkin', days: 7, cost: 12, sell: 46, season: 'autumn', color: '#ef8354', leaf: '#3f7d32' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Growth stages: 0 seed, 1 sprout, 2 growing, 3 mature, 4 ready to harvest.
export function growthStage(growth) {
  if (growth >= 1) return 4;
  if (growth >= 0.7) return 3;
  if (growth >= 0.35) return 2;
  if (growth >= 0.12) return 1;
  return 0;
}

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
