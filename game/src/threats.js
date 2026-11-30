// Nocturnal Frost Beasts AI, combat states, and predatory behaviors
export class BeastManager {
  constructor() {
    this.beasts = [];
  }

  reset() {
    this.beasts = [];
  }

  spawnBeast(type, x, y, hp, maxHp) {
    const beast = {
      id: Math.random().toString(36).substring(2, 9),
      type, // 'stalker', 'crawler', 'wendigo'
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      hp: hp || (type === 'wendigo' ? 380 : type === 'stalker' ? 85 : 55),
      maxHp: maxHp || (type === 'wendigo' ? 380 : type === 'stalker' ? 85 : 55),
      speed: type === 'stalker' ? 140 : type === 'crawler' ? 165 : 85,
      state: 'stalk', // 'stalk', 'chase', 'pounce', 'recoil'
      attackCooldown: 0,
      isPouncing: false,
      pounceTimer: 0,
      eyeGlow: type === 'wendigo' ? '#00f0ff' : '#ff1a1a',
      radius: type === 'wendigo' ? 36 : type === 'stalker' ? 22 : 16,
      animTime: Math.random() * 10
    };
    this.beasts.push(beast);
    return beast;
  }

  update(dt, player, campfires, particles, sound) {
    for (let i = this.beasts.length - 1; i >= 0; i--) {
      const b = this.beasts[i];
      b.animTime += dt;
      if (b.attackCooldown > 0) b.attackCooldown -= dt;

      // Distance to player
      const dx = player.x - b.x;
      const dy = player.y - b.y;
      const dist = Math.hypot(dx, dy);

      // Facing angle
      b.angle = Math.atan2(dy, dx);

      // Check campfire repulsion (stalkers hesitate near bright fire)
      let nearCampfire = false;
      for (const fire of campfires) {
        const fDist = Math.hypot(fire.x - b.x, fire.y - b.y);
        if (fDist < 160 && b.type !== 'wendigo') {
          nearCampfire = true;
          // Repelled away from fire
          const awayAngle = Math.atan2(b.y - fire.y, b.x - fire.x);
          b.vx = Math.cos(awayAngle) * b.speed * 0.8;
          b.vy = Math.sin(awayAngle) * b.speed * 0.8;
          break;
        }
      }

      if (!nearCampfire) {
        if (b.isPouncing) {
          b.pounceTimer -= dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          // Damage check on player
          if (dist < b.radius + 18 && b.attackCooldown <= 0) {
            player.stats.health = Math.max(0, player.stats.health - (b.type === 'wendigo' ? 35 : 18));
            b.attackCooldown = 1.2;
            particles.spawnBlood(player.x, player.y, 12);
            particles.addDamageText(`-${b.type === 'wendigo' ? 35 : 18}`, player.x, player.y - 20, '#ff2222', true);
            sound.playHeartbeat();
          }

          if (b.pounceTimer <= 0) {
            b.isPouncing = false;
            b.state = 'stalk';
          }
        } else if (dist < 380) {
          // In range to chase or pounce
          if (dist < 180 && b.attackCooldown <= 0 && Math.random() < 0.04) {
            // Initiate pounce
            b.isPouncing = true;
            b.pounceTimer = 0.45;
            b.state = 'pounce';
            b.vx = Math.cos(b.angle) * b.speed * 2.2;
            b.vy = Math.sin(b.angle) * b.speed * 2.2;
            sound.playMonsterRoar();
          } else {
            // Normal pursuit
            b.state = 'chase';
            b.vx = Math.cos(b.angle) * b.speed;
            b.vy = Math.sin(b.angle) * b.speed;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
          }
        } else {
          // Idle stalk
          b.state = 'stalk';
          const wanderAngle = b.angle + Math.sin(b.animTime * 1.5) * 0.8;
          b.x += Math.cos(wanderAngle) * (b.speed * 0.35) * dt;
          b.y += Math.sin(wanderAngle) * (b.speed * 0.35) * dt;
        }
      } else {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
    }
  }

  damageBeast(beast, dmg, particles, sound, isCrit = false) {
    beast.hp -= dmg;
    particles.spawnBlood(beast.x, beast.y, 8);
    particles.addDamageText(`-${dmg}${isCrit ? ' CRIT!' : ''}`, beast.x, beast.y - 25, isCrit ? '#ffea00' : '#ffffff', isCrit);
    sound.playHitMonster();

    // Recoil knockback
    beast.x -= Math.cos(beast.angle) * 35;
    beast.y -= Math.sin(beast.angle) * 35;

    if (beast.hp <= 0) {
      // Beast defeated!
      const idx = this.beasts.indexOf(beast);
      if (idx !== -1) {
        this.beasts.splice(idx, 1);
        particles.spawnBlood(beast.x, beast.y, 25);
        return {
          loot: [
            { type: 'raw_meat', count: beast.type === 'wendigo' ? 4 : 2 },
            { type: 'bone', count: beast.type === 'wendigo' ? 5 : 2 }
          ]
        };
      }
    }
    return null;
  }

  renderBeast(ctx, b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    if (b.type === 'stalker') {
      // Shadow Stalker wolf body (sleek dark shadow with frost highlights)
      ctx.fillStyle = '#0f1118';
      ctx.strokeStyle = '#223044';
      ctx.lineWidth = 2;

      // Fur mane
      ctx.beginPath();
      ctx.ellipse(-4, 0, 24, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sharp head
      ctx.fillStyle = '#171b26';
      ctx.beginPath();
      ctx.moveTo(10, -9);
      ctx.lineTo(26, 0);
      ctx.lineTo(10, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wolf ears
      ctx.fillStyle = '#0a0d14';
      ctx.beginPath();
      ctx.moveTo(6, -11);
      ctx.lineTo(12, -20);
      ctx.lineTo(16, -9);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, 11);
      ctx.lineTo(12, 20);
      ctx.lineTo(16, 9);
      ctx.fill();

      // Glowing predatory red eyes (high contrast neon glow)
      ctx.shadowColor = '#ff0033';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ff1133';
      ctx.beginPath();
      ctx.arc(17, -5, 3, 0, Math.PI * 2);
      ctx.arc(17, 5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Sharp fangs
      ctx.fillStyle = '#f0f5ff';
      ctx.beginPath();
      ctx.moveTo(22, -3);
      ctx.lineTo(26, -5);
      ctx.lineTo(24, 0);
      ctx.lineTo(26, 5);
      ctx.lineTo(22, 3);
      ctx.fill();
    } else if (b.type === 'crawler') {
      // Ice Crawler frost arachnid
      ctx.fillStyle = '#13212c';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Frost crystal carapace
      ctx.fillStyle = '#5bd6ff';
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(4, 0);
      ctx.lineTo(-6, 6);
      ctx.fill();

      // Skittering legs
      ctx.strokeStyle = '#327088';
      ctx.lineWidth = 2.5;
      const legWave = Math.sin(b.animTime * 14) * 6;
      for (let side = -1; side <= 1; side += 2) {
        for (let l = -8; l <= 8; l += 8) {
          ctx.beginPath();
          ctx.moveTo(l, side * 10);
          ctx.lineTo(l + (side * legWave), side * 22);
          ctx.stroke();
        }
      }

      // Crawler cyan eyes
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(12, -4, 2.5, 0, Math.PI * 2);
      ctx.arc(12, 4, 2.5, 0, Math.PI * 2);
      ctx.arc(15, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (b.type === 'wendigo') {
      // Frost Wendigo titan
      ctx.fillStyle = '#080a10';
      ctx.strokeStyle = '#2a3b4f';
      ctx.lineWidth = 3;

      // Massive hunchback torso
      ctx.beginPath();
      ctx.ellipse(-10, 0, 36, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Antlers
      ctx.strokeStyle = '#a4c9e8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(10, -14);
      ctx.lineTo(24, -36);
      ctx.lineTo(16, -42);
      ctx.moveTo(22, -32);
      ctx.lineTo(34, -40);

      ctx.moveTo(10, 14);
      ctx.lineTo(24, 36);
      ctx.lineTo(16, 42);
      ctx.moveTo(22, 32);
      ctx.lineTo(34, 40);
      ctx.stroke();

      // Skull visage with neon cyan eye sockets
      ctx.fillStyle = '#dbe9f5';
      ctx.beginPath();
      ctx.ellipse(18, 0, 16, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = '#00e1ff';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#00f7ff';
      ctx.beginPath();
      ctx.arc(22, -6, 4, 0, Math.PI * 2);
      ctx.arc(22, 6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();

    // Render health bar over beast
    const barWidth = b.radius * 2 + 10;
    const barHeight = 4;
    const barX = b.x - barWidth / 2;
    const barY = b.y - b.radius - 14;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    const hpRatio = Math.max(0, b.hp / b.maxHp);
    ctx.fillStyle = b.type === 'wendigo' ? '#00e1ff' : '#ff2233';
    ctx.fillRect(barX, barY, barWidth * hpRatio, barHeight);
  }
}
