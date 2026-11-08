import type { EffectKind } from './looks';

/**
 * The festival animations, drawn on one canvas: fireworks, diya sparks, snow, confetti, petals, gulal, kites,
 * sky lanterns, stars and gold coins. It sizes itself to its canvas, keeps the particle count to the screen's size,
 * pauses while the tab is hidden, and stops cleanly. Bursts (`burst(x, y)`) answer a tap for the effects that have one.
 */
export interface Stage {
  burst: (x: number, y: number) => void;
  stop: () => void;
}

interface Particle {
  kind: EffectKind | 'spark' | 'trail' | 'shoot';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  colour: string;
  age: number;
  life: number;
  rot: number;
  spin: number;
  phase: number;
  /** For rockets: the height at which they burst. */
  target?: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** How many of each kind to keep on a 1440×900 screen, at full strength. */
const POPULATION: Partial<Record<EffectKind, number>> = {
  snow: 110,
  confetti: 70,
  petals: 38,
  sparks: 60,
  kites: 6,
  lanterns: 14,
  stars: 70,
  coins: 22,
  gulal: 7,
};

export function startStage(canvas: HTMLCanvasElement, kinds: EffectKind[], colours: string[], strength = 1): Stage {
  const ctx = canvas.getContext('2d')!;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let width = 0;
  let height = 0;
  let scale = 1;
  const particles: Particle[] = [];
  let raf = 0;
  let last = performance.now();
  let nextRocket = 900;
  let nextShoot = 4000;
  let running = true;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(1.2, Math.max(0.3, (width * height) / (1440 * 900))) * strength;
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const spawn = (kind: EffectKind, anywhere: boolean): Particle => {
    const base: Particle = {
      kind,
      x: rand(0, width),
      y: anywhere ? rand(0, height) : -20,
      vx: 0,
      vy: 0,
      size: 1,
      colour: pick(colours),
      age: 0,
      life: Infinity,
      rot: rand(0, Math.PI * 2),
      spin: rand(-2, 2),
      phase: rand(0, Math.PI * 2),
    };
    switch (kind) {
      case 'snow':
        return { ...base, vy: rand(14, 42), size: rand(1.2, 3.4), colour: pick(colours) };
      case 'confetti':
        return { ...base, vy: rand(45, 95), vx: rand(-15, 15), size: rand(5, 9), spin: rand(-5, 5) };
      case 'petals':
        return { ...base, vy: rand(22, 55), vx: rand(-10, 10), size: rand(5, 9), spin: rand(-1.8, 1.8) };
      case 'coins':
        return { ...base, vy: rand(55, 110), size: rand(6, 11), spin: rand(3, 7) };
      case 'sparks':
        return { ...base, y: anywhere ? rand(height * 0.4, height) : height + 10, vy: -rand(22, 70), size: rand(0.8, 2.4), life: rand(4, 9) };
      case 'lanterns':
        return { ...base, y: anywhere ? rand(0, height) : height + 40, vy: -rand(10, 24), size: rand(10, 20) };
      case 'kites':
        return { ...base, x: anywhere ? rand(0, width) : -60, y: rand(height * 0.08, height * 0.5), vx: rand(18, 40), size: rand(16, 26) };
      case 'stars':
        return { ...base, y: rand(0, height * 0.75), size: rand(0.6, 1.8), spin: rand(0.6, 2) };
      case 'gulal':
        return { ...base, vx: rand(-8, 8), vy: rand(-6, 6), size: rand(70, 170), life: rand(7, 13) };
      default:
        return base;
    }
  };

  const explode = (x: number, y: number, count: number) => {
    const palette = [pick(colours), pick(colours)];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
      const speed = rand(60, 230);
      particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: rand(1.2, 2.4),
        colour: palette[i % 2],
        age: 0,
        life: rand(1.1, 1.9),
        rot: 0,
        spin: 0,
        phase: 0,
      });
    }
  };

  const splash = (x: number, y: number) => {
    const colour = pick(colours);
    particles.push({ ...spawn('gulal', true), x, y, colour, size: rand(90, 150), life: 6, vx: 0, vy: 0 });
    for (let i = 0; i < 46; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(40, 320);
      particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: rand(2, 5),
        colour,
        age: 0,
        life: rand(0.6, 1.4),
        rot: 0,
        spin: 0,
        phase: 1,
      });
    }
  };

  const launch = (x = rand(width * 0.15, width * 0.85), target = rand(height * 0.12, height * 0.42)) => {
    particles.push({
      kind: 'fireworks',
      x,
      y: height + 10,
      vx: rand(-20, 20),
      vy: -rand(420, 560),
      size: 2,
      colour: pick(colours),
      age: 0,
      life: 4,
      rot: 0,
      spin: 0,
      phase: 0,
      target,
    });
  };

  // Fill the screen at once, so the look is there from the first frame.
  for (const kind of kinds) {
    const count = Math.round((POPULATION[kind] ?? 0) * scale);
    for (let i = 0; i < count; i++) particles.push(spawn(kind, true));
  }

  const draw = (p: Particle, t: number) => {
    switch (p.kind) {
      case 'snow':
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'confetti':
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.rot * 1.7));
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = p.colour;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
        break;
      case 'petals': {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-p.size * 0.25, -p.size * 0.1, p.size * 0.45, p.size * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'coins': {
        const w = Math.abs(Math.cos(p.rot)) * p.size;
        ctx.globalAlpha = 0.95;
        const g = ctx.createLinearGradient(p.x - w, p.y - p.size, p.x + w, p.y + p.size);
        g.addColorStop(0, '#fff3b0');
        g.addColorStop(0.5, p.colour);
        g.addColorStop(1, '#b8860b');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, Math.max(0.8, w), p.size, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'sparks': {
        const fade = Math.min(1, p.age / 0.6, (p.life - p.age) / 1.5);
        ctx.globalAlpha = Math.max(0, fade) * (0.55 + 0.45 * Math.sin(t * 9 + p.phase));
        ctx.fillStyle = p.colour;
        ctx.shadowColor = p.colour;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        break;
      }
      case 'lanterns': {
        const s = p.size;
        ctx.globalAlpha = 0.9;
        const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, s * 2.4);
        glow.addColorStop(0, 'rgba(255,190,90,0.45)');
        glow.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(p.x - s * 2.4, p.y - s * 2.4, s * 4.8, s * 4.8);
        const body = ctx.createLinearGradient(p.x, p.y - s, p.x, p.y + s);
        body.addColorStop(0, '#ffcf70');
        body.addColorStop(1, '#ff8a3d');
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.moveTo(p.x - s * 0.45, p.y - s * 0.8);
        ctx.lineTo(p.x + s * 0.45, p.y - s * 0.8);
        ctx.quadraticCurveTo(p.x + s * 0.75, p.y + s * 0.2, p.x + s * 0.4, p.y + s * 0.8);
        ctx.lineTo(p.x - s * 0.4, p.y + s * 0.8);
        ctx.quadraticCurveTo(p.x - s * 0.75, p.y + s * 0.2, p.x - s * 0.45, p.y - s * 0.8);
        ctx.fill();
        break;
      }
      case 'kites': {
        const s = p.size;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(t * 1.3 + p.phase) * 0.18);
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.75, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.75, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.75, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = p.colour;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, s);
        for (let i = 1; i <= 5; i++) ctx.lineTo(Math.sin(t * 4 + i + p.phase) * 4, s + i * 6);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'stars': {
        ctx.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * p.spin + p.phase));
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'gulal': {
        const fade = Math.min(1, p.age / 1.5, (p.life - p.age) / 2.5);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        g.addColorStop(0, p.colour);
        g.addColorStop(1, 'transparent');
        ctx.globalAlpha = Math.max(0, fade) * 0.16;
        ctx.fillStyle = g;
        ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
        break;
      }
      case 'fireworks':
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff6d5';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'trail':
        ctx.globalAlpha = Math.max(0, 1 - p.age / p.life) * 0.6;
        ctx.fillStyle = p.colour;
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        break;
      case 'shoot': {
        const a = Math.max(0, 1 - p.age / p.life);
        ctx.globalAlpha = a;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.12, p.y - p.vy * 0.12);
        ctx.stroke();
        break;
      }
      case 'spark': {
        const a = Math.max(0, 1 - p.age / p.life);
        ctx.globalAlpha = p.phase ? a * 0.8 : a;
        ctx.fillStyle = p.colour;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.phase ? 1 : 0.6 + a * 0.6), 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
  };

  const frame = (now: number) => {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden) {
      last = now;
      return;
    }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';

    if (kinds.includes('fireworks')) {
      nextRocket -= dt * 1000;
      if (nextRocket <= 0) {
        launch();
        nextRocket = rand(1600, 3800) / Math.max(0.5, strength);
      }
    }
    if (kinds.includes('stars')) {
      nextShoot -= dt * 1000;
      if (nextShoot <= 0) {
        particles.push({
          kind: 'shoot',
          x: rand(width * 0.3, width),
          y: rand(0, height * 0.3),
          vx: -rand(420, 620),
          vy: rand(140, 220),
          size: 1,
          colour: '#fff',
          age: 0,
          life: 0.9,
          rot: 0,
          spin: 0,
          phase: 0,
        });
        nextShoot = rand(5000, 11000);
      }
    }
    // Keep each population topped up.
    for (const kind of kinds) {
      const want = Math.round((POPULATION[kind] ?? 0) * scale);
      let have = 0;
      for (const p of particles) if (p.kind === kind) have++;
      for (let i = have; i < want; i++) particles.push(spawn(kind, kind === 'stars' || kind === 'gulal'));
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      switch (p.kind) {
        case 'snow':
          p.x += (p.vx + Math.sin(t * 0.8 + p.phase) * 14) * dt;
          p.y += p.vy * dt;
          break;
        case 'confetti':
        case 'petals':
          p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 22) * dt;
          p.y += p.vy * dt;
          p.rot += p.spin * dt;
          break;
        case 'coins':
          p.y += p.vy * dt;
          p.rot += p.spin * dt;
          break;
        case 'sparks':
        case 'lanterns':
          p.x += Math.sin(t * 1.1 + p.phase) * 10 * dt;
          p.y += p.vy * dt;
          break;
        case 'kites':
          p.x += p.vx * dt;
          p.y += Math.sin(t * 0.9 + p.phase) * 10 * dt;
          break;
        case 'gulal':
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.size += 6 * dt;
          break;
        case 'fireworks':
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 140 * dt;
          if (Math.random() < 0.7) particles.push({ ...p, kind: 'trail', age: 0, life: 0.5, colour: '#ffd36e' });
          if (p.y <= (p.target ?? 0) || p.vy >= -40) {
            explode(p.x, p.y, Math.round(rand(48, 80)));
            p.age = p.life;
          }
          break;
        case 'spark':
          p.vx *= 1 - 1.4 * dt;
          p.vy = p.vy * (1 - 1.4 * dt) + (p.phase ? 220 : 90) * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          break;
        case 'shoot':
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          break;
      }
      const gone =
        p.age >= p.life || p.y > height + 40 || (p.kind === 'kites' && p.x > width + 80) || ((p.kind === 'sparks' || p.kind === 'lanterns') && p.y < -40);
      if (gone) {
        particles.splice(i, 1);
        continue;
      }
      draw(p, t);
    }
    ctx.globalAlpha = 1;
  };
  raf = requestAnimationFrame(frame);

  return {
    burst(x, y) {
      const rect = canvas.getBoundingClientRect();
      const px = x - rect.left;
      const py = y - rect.top;
      if (kinds.includes('gulal')) splash(px, py);
      else if (kinds.includes('fireworks')) launch(px, py);
      else explode(px, py, 36);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      ctx.clearRect(0, 0, width, height);
    },
  };
}
