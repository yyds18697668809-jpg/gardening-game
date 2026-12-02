// Keyboard and mouse: the game is played by clicking beds and the side panel,
// with keys as shortcuts. Coordinates are converted to canvas pixels.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const clicks = [];
  const keys = [];
  const mouse = { x: -100, y: -100, inside: false };
  let actions = 0;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    clicks.push(p);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.push(event.key.toLowerCase());
    if (event.key === ' ' || event.key === 'Enter') actions |= ACTION_CONFIRM;
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') actions |= ACTION_PAUSE;
  });

  return {
    mouse,
    takeClicks() { return clicks.splice(0, clicks.length); },
    takeKeys() { return keys.splice(0, keys.length); },
    takeActions() { const a = actions; actions = 0; return a; },
  };
}
