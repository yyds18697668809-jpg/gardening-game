// Particles and floating text: water droplets, harvest sparkles, coin pops,
// and the "+9 coins" labels that make every action answer at once.
export function createParticles() {
  const items = [];

  function add(p) { items.push(p); }

  return {
    droplets(x, y) {
      for (let i = 0; i < 14; i++) {
        add({
          kind: 'drop', x: x + (Math.random() - 0.5) * 36, y: y - 10 - Math.random() * 26,
          vx: (Math.random() - 0.5) * 30, vy: 60 + Math.random() * 60,
          life: 0.55, age: 0, size: 2 + Math.random() * 2.5, color: '#5db9f0',
        });
      }
    },
    sparkle(x, y, color = '#ffd94d') {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        add({
          kind: 'spark', x, y, vx: Math.cos(a) * 42, vy: Math.sin(a) * 42 - 20,
          life: 0.6, age: 0, size: 2 + Math.random() * 2, color,
        });
      }
    },
    floatText(x, y, text, color = '#2f7d32') {
      add({ kind: 'text', x, y, vx: 0, vy: -34, life: 1.1, age: 0, size: 17, color, text });
    },
    update(dt) {
      for (let i = items.length - 1; i >= 0; i--) {
        const p = items[i];
        p.age += dt;
        if (p.age >= p.life) { items.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'spark') p.vy += 60 * dt;
      }
    },
    draw(ctx) {
      for (const p of items) {
        const alpha = 1 - p.age / p.life;
        if (p.kind === 'text') {
          ctx.globalAlpha = alpha;
          ctx.font = 'bold 17px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, p.x, p.y);
          ctx.globalAlpha = 1;
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    },
  };
}
