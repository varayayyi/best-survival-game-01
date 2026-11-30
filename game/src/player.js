// Player state, equipment rendering, dodge mechanics, and combat trajectories
import { PLAYER_CONFIG, ITEM_TYPES } from './config.js';
import { SurvivalStats } from './stats.js';

export class Player {
  constructor(x = 1200, y = 900) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 18;
    this.angle = 0;
    this.aimX = x + 150;
    this.aimY = y;

    this.stats = new SurvivalStats();

    this.isRolling = false;
    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.rollDirX = 0;
    this.rollDirY = 0;

    this.isAttacking = false;
    this.attackTimer = 0;
    this.attackDuration = 0.25;

    this.equipped = ITEM_TYPES.BONE_SPEAR;
    this.arrows = [];
  }

  reset(x = 1200, y = 900) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.stats.reset();
    this.isRolling = false;
    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.arrows = [];
  }

  setAim(aimX, aimY) {
    this.aimX = aimX;
    this.aimY = aimY;
    this.angle = Math.atan2(aimY - this.y, aimX - this.x);
  }

  triggerRoll(moveX, moveY) {
    if (this.isRolling || this.rollCooldown > 0 || this.stats.stamina < PLAYER_CONFIG.rollStaminaCost) return false;

    let dirX = moveX;
    let dirY = moveY;
    if (dirX === 0 && dirY === 0) {
      dirX = Math.cos(this.angle);
      dirY = Math.sin(this.angle);
    } else {
      const len = Math.hypot(dirX, dirY);
      dirX /= len;
      dirY /= len;
    }

    this.isRolling = true;
    this.rollTimer = PLAYER_CONFIG.rollDuration;
    this.rollCooldown = PLAYER_CONFIG.rollCooldown;
    this.rollDirX = dirX;
    this.rollDirY = dirY;
    this.stats.stamina -= PLAYER_CONFIG.rollStaminaCost;
    return true;
  }

  triggerAttack(sound) {
    if (this.isAttacking || this.isRolling) return false;
    if (this.stats.stamina < PLAYER_CONFIG.attackStaminaCost) return false;

    this.isAttacking = true;
    this.attackTimer = this.attackDuration;
    this.stats.stamina -= PLAYER_CONFIG.attackStaminaCost;

    if (this.equipped === ITEM_TYPES.BONE_SPEAR) {
      sound.playSpearThrust();
    } else if (this.equipped === ITEM_TYPES.RECURVE_BOW) {
      sound.playBowShoot();
      this.fireArrow();
    } else {
      sound.playChop();
    }
    return true;
  }

  fireArrow() {
    const speed = 650;
    this.arrows.push({
      x: this.x + Math.cos(this.angle) * 22,
      y: this.y + Math.sin(this.angle) * 22,
      vx: Math.cos(this.angle) * speed,
      vy: Math.sin(this.angle) * speed,
      angle: this.angle,
      distanceTravelled: 0,
      maxDistance: 480,
      damage: 48
    });
  }

  update(dt, inputMoveX, inputMoveY, isSprinting, ambientWarmth, nearFire, holdingTorch, particles) {
    if (this.rollCooldown > 0) this.rollCooldown -= dt;

    if (this.isRolling) {
      this.rollTimer -= dt;
      this.x += this.rollDirX * PLAYER_CONFIG.rollSpeed * dt;
      this.y += this.rollDirY * PLAYER_CONFIG.rollSpeed * dt;
      particles.spawnSnow(this.x, this.y, 1);
      if (this.rollTimer <= 0) {
        this.isRolling = false;
      }
    } else {
      const speed = isSprinting ? PLAYER_CONFIG.sprintSpeed : PLAYER_CONFIG.speed;
      const isMoving = inputMoveX !== 0 || inputMoveY !== 0;

      if (isMoving) {
        const len = Math.hypot(inputMoveX, inputMoveY);
        const normX = inputMoveX / len;
        const normY = inputMoveY / len;
        this.x += normX * speed * dt;
        this.y += normY * speed * dt;

        if (Math.random() < 0.15) {
          particles.addFootprint(this.x, this.y, Math.atan2(normY, normX));
        }
      }

      this.stats.update(dt, isSprinting, isMoving, ambientWarmth, nearFire, holdingTorch);
    }

    if (this.isAttacking) {
      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.isAttacking = false;
      }
    }

    // Update arrows
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const arr = this.arrows[i];
      const step = Math.hypot(arr.vx, arr.vy) * dt;
      arr.x += arr.vx * dt;
      arr.y += arr.vy * dt;
      arr.distanceTravelled += step;
      if (arr.distanceTravelled >= arr.maxDistance) {
        this.arrows.splice(i, 1);
      }
    }
  }

  renderTrajectoryArc(ctx) {
    if (this.equipped !== ITEM_TYPES.BONE_SPEAR && this.equipped !== ITEM_TYPES.RECURVE_BOW) return;

    ctx.save();
    const startX = this.x + Math.cos(this.angle) * 20;
    const startY = this.y + Math.sin(this.angle) * 20;
    const targetDist = Math.hypot(this.aimX - startX, this.aimY - startY);
    const maxRange = this.equipped === ITEM_TYPES.RECURVE_BOW ? 420 : 180;
    const effectiveDist = Math.min(maxRange, targetDist);

    const endX = startX + Math.cos(this.angle) * effectiveDist;
    const endY = startY + Math.sin(this.angle) * effectiveDist;

    // Glowing neon aim arc
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = this.equipped === ITEM_TYPES.RECURVE_BOW ? '#00f7ff' : '#ffe100';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Crosshair target circle
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(endX, endY, 8, 0, Math.PI * 2);
    ctx.stroke();

    // Reticle pips
    ctx.beginPath();
    ctx.moveTo(endX - 12, endY);
    ctx.lineTo(endX - 4, endY);
    ctx.moveTo(endX + 4, endY);
    ctx.lineTo(endX + 12, endY);
    ctx.moveTo(endX, endY - 12);
    ctx.lineTo(endX, endY - 4);
    ctx.moveTo(endX, endY + 4);
    ctx.lineTo(endX, endY + 12);
    ctx.stroke();

    ctx.restore();
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Roll blur
    if (this.isRolling) {
      ctx.fillStyle = 'rgba(100, 150, 200, 0.4)';
      ctx.beginPath();
      ctx.arc(-this.rollDirX * 12, -this.rollDirY * 12, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(this.angle);

    // Winter survivor fur cloak
    ctx.fillStyle = '#2c3e50';
    ctx.beginPath();
    ctx.ellipse(-6, 0, 18, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fur collar
    ctx.fillStyle = '#687b8c';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Survivor Head & Hood
    ctx.fillStyle = '#1e2832';
    ctx.beginPath();
    ctx.arc(4, 0, 9, 0, Math.PI * 2);
    ctx.fill();

    // Face / goggles
    ctx.fillStyle = '#e6af82';
    ctx.beginPath();
    ctx.arc(7, 0, 5, -Math.PI / 2, Math.PI / 2);
    ctx.fill();

    // Hands and Weapon
    ctx.fillStyle = '#4a3b32'; // Leather gloves
    ctx.beginPath();
    ctx.arc(12, -9, 4, 0, Math.PI * 2);
    ctx.arc(12, 9, 4, 0, Math.PI * 2);
    ctx.fill();

    // Render Equipped Weapon
    if (this.equipped === ITEM_TYPES.TORCH) {
      // Wooden torch shaft
      ctx.strokeStyle = '#5a3d28';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(10, 8);
      ctx.lineTo(24, 14);
      ctx.stroke();

      // Blazing flame on torch head
      ctx.fillStyle = '#ff8800';
      ctx.shadowColor = '#ffaa00';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(26, 15, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffee44';
      ctx.beginPath();
      ctx.arc(26, 15, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (this.equipped === ITEM_TYPES.BONE_SPEAR) {
      // Long Bone Spear
      ctx.strokeStyle = '#6e5138';
      ctx.lineWidth = 3.5;
      const thrustOffset = this.isAttacking ? 16 : 0;

      ctx.beginPath();
      ctx.moveTo(-6 + thrustOffset, 10);
      ctx.lineTo(36 + thrustOffset, 10);
      ctx.stroke();

      // Sharp bone spearhead with neon glow accent
      ctx.fillStyle = '#f0ebe1';
      ctx.shadowColor = '#ffe100';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(36 + thrustOffset, 6);
      ctx.lineTo(50 + thrustOffset, 10);
      ctx.lineTo(36 + thrustOffset, 14);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (this.equipped === ITEM_TYPES.RECURVE_BOW) {
      // Recurve Bow curved arc
      ctx.strokeStyle = '#7c4c28';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(18, 0, 18, -Math.PI / 3, Math.PI / 3);
      ctx.stroke();

      // Bowstring
      ctx.strokeStyle = '#cccccc';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(18 + Math.cos(-Math.PI / 3) * 18, Math.sin(-Math.PI / 3) * 18);
      ctx.lineTo(10, 0); // Drawn back string
      ctx.lineTo(18 + Math.cos(Math.PI / 3) * 18, Math.sin(Math.PI / 3) * 18);
      ctx.stroke();

      // Nocked arrow
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#00f7ff';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(32, 0);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    ctx.restore();

    // Render flying arrows
    for (const arr of this.arrows) {
      ctx.save();
      ctx.translate(arr.x, arr.y);
      ctx.rotate(arr.angle);

      // Neon trail
      ctx.shadowColor = '#00f7ff';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#00f7ff';
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();

      // Arrow head
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(12, -3);
      ctx.lineTo(18, 0);
      ctx.lineTo(12, 3);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }
}
