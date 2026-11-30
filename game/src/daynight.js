// Dynamic Day/Night Cycle and Radial 2D Lighting Engine
import { DAY_CYCLE } from './config.js';

export class DayNightCycle {
  constructor() {
    this.timeOfDay = 0.95; // 0.0 to 1.0 (0.28: Day, 0.75: Dusk, 0.95: Dread Night)
    this.dayCount = 3;
    this.timeSpeed = 1 / DAY_CYCLE.DAY_LENGTH;
    this.lightCanvas = null;
    this.lightCtx = null;
  }

  init(width, height) {
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = width;
    this.lightCanvas.height = height;
    this.lightCtx = this.lightCanvas.getContext('2d');
  }

  update(dt) {
    this.timeOfDay += this.timeSpeed * dt;
    if (this.timeOfDay >= 1.0) {
      this.timeOfDay -= 1.0;
      this.dayCount++;
    }
  }

  setTime(time, day = 3) {
    this.timeOfDay = time;
    this.dayCount = day;
  }

  getPhaseName() {
    if (this.timeOfDay >= DAY_CYCLE.DAWN_START && this.timeOfDay < DAY_CYCLE.DAY_START) return 'DAWN';
    if (this.timeOfDay >= DAY_CYCLE.DAY_START && this.timeOfDay < DAY_CYCLE.DUSK_START) return 'DAYLIGHT';
    if (this.timeOfDay >= DAY_CYCLE.DUSK_START && this.timeOfDay < DAY_CYCLE.NIGHT_START) return 'TWILIGHT DUSK';
    return 'DREAD NIGHT';
  }

  getClockString() {
    const totalMinutes = Math.floor(this.timeOfDay * 24 * 60);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const hStr = hours.toString().padStart(2, '0');
    const mStr = mins.toString().padStart(2, '0');
    return `DAY ${this.dayCount} - ${hStr}:${mStr} ${this.getPhaseName()}`;
  }

  getAmbientDarkness() {
    // 0 = Full bright daylight, 0.92 = Pitch black dread night
    if (this.timeOfDay >= DAY_CYCLE.DAY_START && this.timeOfDay < DAY_CYCLE.DUSK_START) {
      return 0.05;
    }
    if (this.timeOfDay >= DAY_CYCLE.NIGHT_START || this.timeOfDay < DAY_CYCLE.DAWN_START) {
      return 0.90;
    }
    if (this.timeOfDay >= DAY_CYCLE.DUSK_START && this.timeOfDay < DAY_CYCLE.NIGHT_START) {
      const p = (this.timeOfDay - DAY_CYCLE.DUSK_START) / (DAY_CYCLE.NIGHT_START - DAY_CYCLE.DUSK_START);
      return 0.05 + p * 0.85;
    }
    // Dawn
    const p = (this.timeOfDay - DAY_CYCLE.DAWN_START) / (DAY_CYCLE.DAY_START - DAY_CYCLE.DAWN_START);
    return 0.90 - p * 0.85;
  }

  getAmbientWarmth() {
    // Warm in day (65-75), freezing at night (5-15)
    const darkness = this.getAmbientDarkness();
    return Math.floor(75 - darkness * 65);
  }

  renderLightingMask(ctx, camera, width, height, lights) {
    if (!this.lightCanvas) this.init(width, height);
    if (this.lightCanvas.width !== width || this.lightCanvas.height !== height) {
      this.lightCanvas.width = width;
      this.lightCanvas.height = height;
    }

    const lCtx = this.lightCtx;
    const darkness = this.getAmbientDarkness();

    // Fill darkness mask with atmospheric cold deep navy/black
    lCtx.clearRect(0, 0, width, height);
    lCtx.fillStyle = `rgba(5, 7, 18, ${darkness})`;
    lCtx.fillRect(0, 0, width, height);

    // Punch radial holes with blend mode
    lCtx.save();
    lCtx.globalCompositeOperation = 'destination-out';

    for (const light of lights) {
      const screenX = light.x - camera.x;
      const screenY = light.y - camera.y;

      // Don't render lights off-screen
      if (screenX < -light.radius || screenX > width + light.radius || screenY < -light.radius || screenY > height + light.radius) {
        continue;
      }

      const flicker = Math.sin(Date.now() * 0.008 + light.seed) * (light.flicker || 0);
      const rad = Math.max(10, light.radius + flicker);

      const grad = lCtx.createRadialGradient(screenX, screenY, rad * 0.1, screenX, screenY, rad);
      grad.addColorStop(0, `rgba(0, 0, 0, ${light.intensity || 1})`);
      grad.addColorStop(0.5, `rgba(0, 0, 0, ${(light.intensity || 1) * 0.75})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      lCtx.fillStyle = grad;
      lCtx.beginPath();
      lCtx.arc(screenX, screenY, rad, 0, Math.PI * 2);
      lCtx.fill();
    }
    lCtx.restore();

    // Now draw light glow tints (golden fire warmth, red beast eyes, cyan frost)
    lCtx.save();
    lCtx.globalCompositeOperation = 'lighter';

    for (const light of lights) {
      if (!light.color) continue;
      const screenX = light.x - camera.x;
      const screenY = light.y - camera.y;
      const flicker = Math.sin(Date.now() * 0.008 + light.seed) * (light.flicker || 0);
      const rad = Math.max(10, (light.radius + flicker) * 0.85);

      const grad = lCtx.createRadialGradient(screenX, screenY, 0, screenX, screenY, rad);
      grad.addColorStop(0, light.color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      lCtx.fillStyle = grad;
      lCtx.beginPath();
      lCtx.arc(screenX, screenY, rad, 0, Math.PI * 2);
      lCtx.fill();
    }
    lCtx.restore();

    // Render darkness mask over the main world
    ctx.drawImage(this.lightCanvas, 0, 0);
  }
}
