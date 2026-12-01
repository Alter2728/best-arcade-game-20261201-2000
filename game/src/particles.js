// Particles, floating score text and shockwave rings: the juice layer. One fixed pool
// allocated at boot; update advances everything, draw paints it. Nothing here knows
// the game rules, it only receives bursts and labels.

const MAX_PARTICLES = 420;
const MAX_TEXTS = 28;
const MAX_RINGS = 10;

export function createParticles(random) {
  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#fff', drag: 0 });
  }
  const texts = [];
  for (let i = 0; i < MAX_TEXTS; i += 1) {
    texts.push({ active: false, x: 0, y: 0, life: 0, maxLife: 1, value: '', color: '#fff', size: 20 });
  }
  const rings = [];
  for (let i = 0; i < MAX_RINGS; i += 1) {
    rings.push({ active: false, x: 0, y: 0, radius: 0, maxRadius: 100, life: 0, maxLife: 1, color: '#fff' });
  }

  function burst(x, y, color, count, speed, size = 4) {
    let spawned = 0;
    for (const p of particles) {
      if (p.active) continue;
      const angle = random() * Math.PI * 2;
      const velocity = speed * (0.25 + random() * 0.95);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * velocity;
      p.vy = Math.sin(angle) * velocity;
      p.maxLife = p.life = 0.35 + random() * 0.55;
      p.size = size * (0.5 + random());
      p.color = color;
      p.drag = 2.6;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  function trail(x, y, color) {
    for (const p of particles) {
      if (p.active) continue;
      p.active = true;
      p.x = x + (random() - 0.5) * 6;
      p.y = y + (random() - 0.5) * 6;
      p.vx = (random() - 0.5) * 30;
      p.vy = (random() - 0.5) * 30;
      p.maxLife = p.life = 0.22 + random() * 0.15;
      p.size = 3;
      p.color = color;
      p.drag = 1;
      return;
    }
  }

  function floatText(x, y, value, color, size = 21) {
    for (const t of texts) {
      if (t.active) continue;
      t.active = true;
      t.x = x;
      t.y = y;
      t.maxLife = t.life = 0.95;
      t.value = value;
      t.color = color;
      t.size = size;
      return;
    }
  }

  function ring(x, y, maxRadius, color) {
    for (const r of rings) {
      if (r.active) continue;
      r.active = true;
      r.x = x;
      r.y = y;
      r.radius = 6;
      r.maxRadius = maxRadius;
      r.maxLife = r.life = 0.45;
      r.color = color;
      return;
    }
  }

  function update(dt) {
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      const damp = Math.max(0, 1 - p.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (const t of texts) {
      if (!t.active) continue;
      t.life -= dt;
      t.y -= 42 * dt;
      if (t.life <= 0) t.active = false;
    }
    for (const r of rings) {
      if (!r.active) continue;
      r.life -= dt;
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 9);
      if (r.life <= 0) r.active = false;
    }
  }

  function draw(context, font) {
    for (const r of rings) {
      if (!r.active) continue;
      context.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.8;
      context.strokeStyle = r.color;
      context.lineWidth = 5;
      context.beginPath();
      context.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      context.stroke();
    }
    context.globalAlpha = 1;
    for (const p of particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const t of texts) {
      if (!t.active) continue;
      context.globalAlpha = Math.min(1, (t.life / t.maxLife) * 1.6);
      context.font = `bold ${t.size}px ${font}`;
      context.fillStyle = t.color;
      context.fillText(t.value, t.x, t.y);
    }
    context.globalAlpha = 1;
  }

  function clear() {
    for (const p of particles) p.active = false;
    for (const t of texts) t.active = false;
    for (const r of rings) r.active = false;
  }

  return { burst, trail, floatText, ring, update, draw, clear };
}
