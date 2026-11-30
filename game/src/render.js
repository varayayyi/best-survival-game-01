// Master Canvas 2D Renderer: HUD, Minimap Radar, Crafting Menu, and VFX
import { CANVAS_WIDTH, CANVAS_HEIGHT, ITEM_TYPES, RECIPES } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = { x: 0, y: 0 };
  }

  updateCamera(targetX, targetY) {
    this.camera.x = targetX - CANVAS_WIDTH / 2;
    this.camera.y = targetY - CANVAS_HEIGHT / 2;
  }

  render(world, player, beasts, dayNight, crafting, particles, isCraftingOpen = false, blueprintGhost = null) {
    const ctx = this.ctx;
    const cam = this.camera;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 1. World & Terrain
    world.renderTerrain(ctx, cam, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 2. Camera Translated World Objects
    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    // Entities & Built structures
    world.renderEntities(ctx, cam);

    // Particles (ground level & footprints)
    particles.renderWorld(ctx);

    // Nocturnal Frost Beasts
    for (const b of beasts.beasts) {
      beasts.renderBeast(ctx, b);
    }

    // Player Aiming Arc & Player Body
    player.renderTrajectoryArc(ctx);
    player.render(ctx);

    // Building Blueprint Ghost
    if (blueprintGhost) {
      this.renderBlueprintGhost(ctx, blueprintGhost);
    }

    ctx.restore();

    // 3. Dynamic Radial 2D Lighting Mask
    const lights = [];
    // Campfire lights
    for (const s of world.structures) {
      if (s.type === ITEM_TYPES.CAMPFIRE && s.fuelTimer > 0) {
        lights.push({
          x: s.x,
          y: s.y,
          radius: 260,
          intensity: 1.0,
          color: 'rgba(255, 120, 20, 0.28)',
          seed: s.x,
          flicker: 12
        });
      }
    }
    // Player Torch light or small body aura
    if (player.equipped === ITEM_TYPES.TORCH) {
      lights.push({
        x: player.x,
        y: player.y,
        radius: 200,
        intensity: 0.95,
        color: 'rgba(255, 150, 40, 0.25)',
        seed: 42,
        flicker: 10
      });
    } else {
      lights.push({
        x: player.x,
        y: player.y,
        radius: 75,
        intensity: 0.6,
        color: 'rgba(180, 210, 255, 0.08)',
        seed: 1,
        flicker: 2
      });
    }

    // Beast glowing eye lights
    for (const b of beasts.beasts) {
      lights.push({
        x: b.x,
        y: b.y,
        radius: b.type === 'wendigo' ? 90 : 45,
        intensity: 0.7,
        color: b.type === 'wendigo' ? 'rgba(0, 225, 255, 0.35)' : 'rgba(255, 20, 20, 0.35)',
        seed: b.x,
        flicker: 4
      });
    }

    dayNight.renderLightingMask(ctx, cam, CANVAS_WIDTH, CANVAS_HEIGHT, lights);

    // 4. Weather & Frost Screen Vignette
    this.renderVignette(ctx, player.stats);

    // 5. Survival HUD (Vitals, Radar, Clock, Hotbar)
    this.renderHUD(ctx, player.stats, dayNight, crafting, world, beasts, player);

    // 6. Crafting Workbench Overlay (if open or staged)
    if (isCraftingOpen || crafting.isOpen) {
      this.renderCraftingPanel(ctx, crafting, world);
    }
  }

  renderBlueprintGhost(ctx, ghost) {
    ctx.save();
    ctx.translate(ghost.x, ghost.y);

    const valid = ghost.valid !== false;
    ctx.strokeStyle = valid ? '#00ff66' : '#ff2222';
    ctx.fillStyle = valid ? 'rgba(0, 255, 100, 0.25)' : 'rgba(255, 30, 30, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);

    ctx.fillRect(-24, -12, 48, 24);
    ctx.strokeRect(-24, -12, 48, 24);

    // Center cross
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 8);
    ctx.stroke();

    ctx.restore();
  }

  renderVignette(ctx, stats) {
    // Frost Vignette around screen edges if freezing
    if (stats.warmth < 35) {
      const frostAlpha = Math.min(0.65, (35 - stats.warmth) / 35);
      const grad = ctx.createRadialGradient(
        CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.35,
        CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.65
      );
      grad.addColorStop(0, 'rgba(160, 220, 255, 0)');
      grad.addColorStop(1, `rgba(140, 205, 255, ${frostAlpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // Critical Health Vignette
    if (stats.health < 30) {
      const bloodAlpha = Math.min(0.55, (30 - stats.health) / 30);
      const grad = ctx.createRadialGradient(
        CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.35,
        CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.65
      );
      grad.addColorStop(0, 'rgba(255, 0, 0, 0)');
      grad.addColorStop(1, `rgba(180, 0, 0, ${bloodAlpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  }

  renderHUD(ctx, stats, dayNight, crafting, world, beasts, player) {
    // --- TOP-LEFT: SURVIVAL VITALS HUD ---
    const hudX = 24;
    let hudY = 24;
    const barW = 180;
    const barH = 14;

    ctx.save();
    // Glassmorphism HUD Backing
    ctx.fillStyle = 'rgba(12, 17, 26, 0.82)';
    ctx.strokeStyle = '#2b394e';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, hudX - 10, hudY - 10, barW + 85, 130, 8);
    ctx.fill();
    ctx.stroke();

    // 1. Health Bar
    this.drawStatBar(ctx, hudX, hudY, barW, barH, stats.health, 100, '#ff2244', '#770515', 'HP', '♥');
    hudY += 24;

    // 2. Hunger Bar
    this.drawStatBar(ctx, hudX, hudY, barW, barH, stats.hunger, 100, '#ff9900', '#774400', 'HUNGER', '🍖');
    hudY += 24;

    // 3. Thirst Bar
    this.drawStatBar(ctx, hudX, hudY, barW, barH, stats.thirst, 100, '#00ddff', '#005577', 'THIRST', '💧');
    hudY += 24;

    // 4. Warmth / Temp Bar
    const warmthCol = stats.warmth < 25 ? '#33aaff' : stats.warmth < 60 ? '#f0d040' : '#ff6600';
    this.drawStatBar(ctx, hudX, hudY, barW, barH, stats.warmth, 100, warmthCol, '#332211', 'WARMTH', '🌡');
    hudY += 24;

    // 5. Stamina Bar
    this.drawStatBar(ctx, hudX, hudY, barW, barH, stats.stamina, 100, '#22ee66', '#085520', 'STAMINA', '⚡');

    ctx.restore();

    // --- TOP-CENTER: DAY/NIGHT & WEATHER WIDGET ---
    ctx.save();
    const clockW = 320;
    const clockH = 38;
    const clockX = (CANVAS_WIDTH - clockW) / 2;
    const clockY = 20;

    ctx.fillStyle = 'rgba(12, 17, 26, 0.88)';
    ctx.strokeStyle = '#384860';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, clockX, clockY, clockW, clockH, 6);
    ctx.fill();
    ctx.stroke();

    // Clock text
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = dayNight.getPhaseName().includes('NIGHT') ? '#60b0ff' : '#ffe066';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dayNight.getClockString(), clockX + clockW / 2, clockY + clockH / 2);
    ctx.restore();

    // --- TOP-RIGHT: SURVIVAL RADAR / MINIMAP ---
    ctx.save();
    const radarRadius = 65;
    const radarCenterX = CANVAS_WIDTH - radarRadius - 25;
    const radarCenterY = radarRadius + 20;

    // Radar border & background
    ctx.fillStyle = 'rgba(10, 15, 24, 0.85)';
    ctx.strokeStyle = '#2d4059';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(radarCenterX, radarCenterY, radarRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Radar concentric rings & crosshairs
    ctx.strokeStyle = 'rgba(60, 90, 120, 0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(radarCenterX, radarCenterY, radarRadius * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(radarCenterX - radarRadius, radarCenterY);
    ctx.lineTo(radarCenterX + radarRadius, radarCenterY);
    ctx.moveTo(radarCenterX, radarCenterY - radarRadius);
    ctx.lineTo(radarCenterX, radarCenterY + radarRadius);
    ctx.stroke();

    // Compass directions
    ctx.font = 'bold 10px sans-serif';
    ctx.fillStyle = '#89a5c4';
    ctx.textAlign = 'center';
    ctx.fillText('N', radarCenterX, radarCenterY - radarRadius + 12);
    ctx.fillText('S', radarCenterX, radarCenterY + radarRadius - 4);
    ctx.fillText('W', radarCenterX - radarRadius + 8, radarCenterY + 4);
    ctx.fillText('E', radarCenterX + radarRadius - 8, radarCenterY + 4);

    // Radar blips scaling (1 world unit = 0.08 radar units)
    const scale = 0.09;

    // Campfires blip
    for (const s of world.structures) {
      if (s.type === ITEM_TYPES.CAMPFIRE) {
        const rx = (s.x - player.x) * scale;
        const ry = (s.y - player.y) * scale;
        if (Math.hypot(rx, ry) < radarRadius - 4) {
          ctx.fillStyle = '#ff8800';
          ctx.beginPath();
          ctx.arc(radarCenterX + rx, radarCenterY + ry, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Threat beast blips (pulsing glowing red)
    for (const b of beasts.beasts) {
      const rx = (b.x - player.x) * scale;
      const ry = (b.y - player.y) * scale;
      if (Math.hypot(rx, ry) < radarRadius - 4) {
        ctx.fillStyle = '#ff2222';
        ctx.shadowColor = '#ff2222';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(radarCenterX + rx, radarCenterY + ry, b.type === 'wendigo' ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // Player center needle
    ctx.fillStyle = '#00f7ff';
    ctx.beginPath();
    ctx.arc(radarCenterX, radarCenterY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#00f7ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(radarCenterX, radarCenterY);
    ctx.lineTo(radarCenterX + Math.cos(player.angle) * 10, radarCenterY + Math.sin(player.angle) * 10);
    ctx.stroke();

    ctx.restore();

    // --- BOTTOM-CENTER: 6-SLOT SURVIVAL HOTBAR ---
    ctx.save();
    const slotSize = 56;
    const slotGap = 8;
    const totalW = 6 * slotSize + 5 * slotGap;
    const hotbarX = (CANVAS_WIDTH - totalW) / 2;
    const hotbarY = CANVAS_HEIGHT - slotSize - 22;

    for (let i = 0; i < 6; i++) {
      const sx = hotbarX + i * (slotSize + slotGap);
      const isSelected = i === crafting.selectedHotbarIndex;
      const item = crafting.hotbar[i];

      // Slot border & background
      ctx.fillStyle = isSelected ? 'rgba(30, 48, 72, 0.92)' : 'rgba(14, 20, 30, 0.85)';
      ctx.strokeStyle = isSelected ? '#ffcc00' : '#334458';
      ctx.lineWidth = isSelected ? 3 : 1.5;
      this.roundRect(ctx, sx, hotbarY, slotSize, slotSize, 6);
      ctx.fill();
      ctx.stroke();

      // Number badge [1]-[6]
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = isSelected ? '#ffdd44' : '#7b8c9e';
      ctx.textAlign = 'left';
      ctx.fillText(`${i + 1}`, sx + 6, hotbarY + 14);

      // Item icon & count
      if (item) {
        this.renderHotbarItemIcon(ctx, item.type, sx + slotSize / 2, hotbarY + slotSize / 2 + 2);
        if (item.count > 1) {
          ctx.font = 'bold 12px sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'right';
          ctx.fillText(`x${item.count}`, sx + slotSize - 5, hotbarY + slotSize - 5);
        }
      }
    }
    ctx.restore();

    // --- BOTTOM-LEFT: CONTROLS CHEAT SHEET ---
    ctx.save();
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(210, 225, 245, 0.75)';
    ctx.textAlign = 'left';
    ctx.fillText('[WASD] Move   [SPACE] Dodge Roll   [L-CLICK] Attack/Place   [1-6] Hotbar   [C] Crafting', 24, CANVAS_HEIGHT - 22);
    ctx.restore();
  }

  drawStatBar(ctx, x, y, w, h, value, max, colMain, colBack, label, icon) {
    const ratio = Math.max(0, Math.min(1, value / max));

    // Label & Icon
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#e8f0f8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${icon} ${label}`, x, y + h / 2);

    const barStartX = x + 72;
    // Bar Background
    ctx.fillStyle = 'rgba(10, 14, 20, 0.9)';
    ctx.strokeStyle = '#2b3644';
    ctx.lineWidth = 1;
    this.roundRect(ctx, barStartX, y, w, h, 3);
    ctx.fill();
    ctx.stroke();

    // Bar Fill
    if (ratio > 0) {
      ctx.fillStyle = colMain;
      this.roundRect(ctx, barStartX + 1, y + 1, Math.max(3, (w - 2) * ratio), h - 2, 2);
      ctx.fill();
    }

    // Number text
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(value)}/${max}`, barStartX + w / 2, y + h / 2);
  }

  renderHotbarItemIcon(ctx, type, cx, cy) {
    ctx.save();
    if (type === ITEM_TYPES.BONE_SPEAR) {
      ctx.strokeStyle = '#d6cbba';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 14);
      ctx.lineTo(cx + 14, cy - 14);
      ctx.stroke();
      // Spearhead
      ctx.fillStyle = '#f5efe3';
      ctx.beginPath();
      ctx.moveTo(cx + 8, cy - 14);
      ctx.lineTo(cx + 17, cy - 17);
      ctx.lineTo(cx + 14, cy - 8);
      ctx.closePath();
      ctx.fill();
    } else if (type === ITEM_TYPES.RECURVE_BOW) {
      ctx.strokeStyle = '#996633';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.strokeStyle = '#cccccc';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx, cy + 14);
      ctx.stroke();
    } else if (type === ITEM_TYPES.TORCH) {
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(cx - 3, cy - 6, 6, 18);
      // Flame
      ctx.fillStyle = '#ff8800';
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffea00';
      ctx.beginPath();
      ctx.arc(cx, cy - 8, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === ITEM_TYPES.CAMPFIRE) {
      ctx.fillStyle = '#ff5500';
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#445566';
      ctx.beginPath();
      ctx.arc(cx - 8, cy + 8, 4, 0, Math.PI * 2);
      ctx.arc(cx + 8, cy + 8, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === ITEM_TYPES.SPIKED_BARRICADE) {
      ctx.fillStyle = '#654321';
      ctx.fillRect(cx - 14, cy + 4, 28, 6);
      ctx.strokeStyle = '#c2a07c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + 4);
      ctx.lineTo(cx - 12, cy - 10);
      ctx.moveTo(cx, cy + 4);
      ctx.lineTo(cx, cy - 12);
      ctx.moveTo(cx + 10, cy + 4);
      ctx.lineTo(cx + 12, cy - 10);
      ctx.stroke();
    } else if (type === ITEM_TYPES.BERRIES) {
      ctx.fillStyle = '#ff1144';
      ctx.beginPath();
      ctx.arc(cx - 4, cy + 2, 5, 0, Math.PI * 2);
      ctx.arc(cx + 5, cy + 2, 5, 0, Math.PI * 2);
      ctx.arc(cx, cy - 5, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderCraftingPanel(ctx, crafting, world) {
    const pW = 760;
    const pH = 480;
    const pX = (CANVAS_WIDTH - pW) / 2;
    const pY = (CANVAS_HEIGHT - pH) / 2 - 20;

    ctx.save();
    // Backdrop blur / dark tint
    ctx.fillStyle = 'rgba(5, 8, 14, 0.75)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Panel Window
    ctx.fillStyle = 'rgba(16, 23, 34, 0.95)';
    ctx.strokeStyle = '#3d526e';
    ctx.lineWidth = 2;
    this.roundRect(ctx, pX, pY, pW, pH, 10);
    ctx.fill();
    ctx.stroke();

    // Title Bar
    ctx.fillStyle = '#223246';
    this.roundRect(ctx, pX, pY, pW, 44, 10, true);
    ctx.fill();

    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText('SURVIVAL WORKBENCH & CRAFTING', pX + 22, pY + 28);

    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#9cb2cc';
    ctx.textAlign = 'right';
    ctx.fillText('[ESC / C] Close', pX + pW - 22, pY + 28);

    // Left Pane: Recipe List
    const listW = 340;
    const listX = pX + 20;
    const listY = pY + 58;

    for (let i = 0; i < RECIPES.length; i++) {
      const rec = RECIPES[i];
      const rY = listY + i * 40;
      const isSel = i === crafting.selectedRecipeIndex;
      const canCraft = crafting.canCraft(rec, true);

      ctx.fillStyle = isSel ? 'rgba(45, 68, 98, 0.9)' : 'rgba(20, 28, 40, 0.7)';
      ctx.strokeStyle = isSel ? '#ffcc00' : '#2d3b4e';
      ctx.lineWidth = isSel ? 2 : 1;
      this.roundRect(ctx, listX, rY, listW, 36, 5);
      ctx.fill();
      ctx.stroke();

      // Recipe Name
      ctx.font = isSel ? 'bold 13px sans-serif' : '13px sans-serif';
      ctx.fillStyle = canCraft ? '#ffffff' : '#778899';
      ctx.textAlign = 'left';
      ctx.fillText(rec.name, listX + 14, rY + 22);

      // Category Tag
      ctx.font = '10px sans-serif';
      ctx.fillStyle = isSel ? '#ffd700' : '#5f758e';
      ctx.textAlign = 'right';
      ctx.fillText(rec.category, listX + listW - 14, rY + 22);
    }

    // Right Pane: Selected Recipe Details
    const selRec = RECIPES[crafting.selectedRecipeIndex] || RECIPES[0];
    const detX = pX + 380;
    const detY = pY + 58;
    const detW = 360;

    // Item Header
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffdd44';
    ctx.textAlign = 'left';
    ctx.fillText(selRec.name, detX, detY + 24);

    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#9ab4cc';
    ctx.fillText(`Type: ${selRec.category}  |  Yields: ${selRec.count}x`, detX, detY + 48);

    // Description
    ctx.fillStyle = '#c5d8e8';
    ctx.font = '13px sans-serif';
    this.wrapText(ctx, selRec.desc, detX, detY + 80, detW, 20);

    // Required Materials Heading
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('REQUIRED INGREDIENTS:', detX, detY + 160);

    // Material Requirements list
    let matY = detY + 185;
    let allMet = true;
    for (const [reqType, reqCount] of Object.entries(selRec.requires)) {
      const curCount = crafting.inventory.get(reqType) || 0;
      const met = curCount >= reqCount;
      if (!met) allMet = false;

      ctx.font = '13px sans-serif';
      ctx.fillStyle = met ? '#44ff66' : '#ff5555';
      const cleanName = reqType.replace('_', ' ').toUpperCase();
      ctx.fillText(`${met ? '✓' : '✗'}  ${cleanName}: ${curCount} / ${reqCount}`, detX + 8, matY);
      matY += 24;
    }

    // Craft Action Button
    const btnW = 200;
    const btnH = 42;
    const btnX = detX + (detW - btnW) / 2;
    const btnY = pY + pH - 65;

    ctx.fillStyle = allMet ? '#1a7536' : '#33404d';
    ctx.strokeStyle = allMet ? '#44ee77' : '#556677';
    ctx.lineWidth = 2;
    this.roundRect(ctx, btnX, btnY, btnW, btnH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = allMet ? '#ffffff' : '#8899aa';
    ctx.textAlign = 'center';
    ctx.fillText(allMet ? 'CRAFT ITEM [E]' : 'LACKING MATERIALS', btnX + btnW / 2, btnY + btnH / 2 + 5);

    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r, topOnly = false) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    if (topOnly) {
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
    } else {
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    }
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && n > 0) {
        ctx.fillText(line, x, y);
        line = words[n] + ' ';
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, y);
  }
}
