// High performance particle & visual effects engine
export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.footprints = [];
  }

  reset() {
    this.particles = [];
    this.texts = [];
    this.footprints = [];
  }

  spawnEmber(x, y, vx = 0, vy = 0) {
    this.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 30 + vx,
      vy: -Math.random() * 45 - 20 + vy,
      size: Math.random() * 3 + 1.5,
      color: Math.random() > 0.3 ? '#ff8822' : '#ffdd44',
      alpha: 1,
      life: Math.random() * 1.2 + 0.8,
      maxLife: 2.0,
      glow: true
    });
  }

  spawnSpark(x, y, count = 8, color = '#ffcc00') {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 120 + 40;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 2.5 + 1.2,
        color,
        alpha: 1,
        life: Math.random() * 0.4 + 0.2,
        maxLife: 0.6,
        glow: true
      });
    }
  }

  spawnBlood(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 80 + 20;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 3.5 + 1.5,
        color: Math.random() > 0.4 ? '#bb1122' : '#770011',
        alpha: 1,
        life: Math.random() * 0.5 + 0.3,
        maxLife: 0.8,
        glow: false
      });
    }
  }

  spawnSnow(x, y, count = 1) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 60,
        y: y + (Math.random() - 0.5) * 60,
        vx: -Math.random() * 25 - 15,
        vy: Math.random() * 30 + 25,
        size: Math.random() * 2 + 1,
        color: '#e0f4ff',
        alpha: Math.random() * 0.7 + 0.3,
        life: Math.random() * 2.5 + 1.5,
        maxLife: 4.0,
        glow: false
      });
    }
  }

  addDamageText(text, x, y, color = '#ff4444', isCrit = false) {
    this.texts.push({
      text,
      x,
      y,
      vx: (Math.random() - 0.5) * 20,
      vy: -40,
      color,
      isCrit,
      alpha: 1,
      life: 0.9,
      maxLife: 0.9
    });
  }

  addFootprint(x, y, angle) {
    this.footprints.push({
      x,
      y,
      angle,
      alpha: 0.6,
      life: 8.0,
      maxLife: 8.0
    });
    if (this.footprints.length > 100) this.footprints.shift();
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.life -= dt;
      t.alpha = Math.max(0, t.life / t.maxLife);
      if (t.life <= 0) {
        this.texts.splice(i, 1);
      }
    }

    for (let i = this.footprints.length - 1; i >= 0; i--) {
      const f = this.footprints[i];
      f.life -= dt;
      f.alpha = Math.max(0, (f.life / f.maxLife) * 0.6);
      if (f.life <= 0) {
        this.footprints.splice(i, 1);
      }
    }
  }

  renderWorld(ctx) {
    // Footprints
    for (const f of this.footprints) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.fillStyle = `rgba(180, 205, 225, ${f.alpha})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating texts
    for (const t of this.texts) {
      ctx.save();
      ctx.globalAlpha = t.alpha;
      ctx.font = t.isCrit ? 'bold 18px "Trebuchet MS", sans-serif' : 'bold 14px "Trebuchet MS", sans-serif';
      ctx.fillStyle = t.color;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.textAlign = 'center';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
