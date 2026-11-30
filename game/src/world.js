// World terrain generation, harvestable resource nodes, and player-built structures
import { WORLD_WIDTH, WORLD_HEIGHT, TILE_SIZE, ITEM_TYPES } from './config.js';

export class World {
  constructor(rng) {
    this.rng = rng;
    this.trees = [];
    this.rocks = [];
    this.bushes = [];
    this.structures = [];
    this.droppedItems = [];

    this.generate();
  }

  generate() {
    this.trees = [];
    this.rocks = [];
    this.bushes = [];
    this.structures = [];
    this.droppedItems = [];

    // Procedural distribution of Pine Trees
    for (let i = 0; i < 70; i++) {
      const x = this.rng.range(100, WORLD_WIDTH - 100);
      const y = this.rng.range(100, WORLD_HEIGHT - 100);
      // Keep starting camp clearing open
      if (Math.hypot(x - 1200, y - 900) < 220) continue;

      this.trees.push({
        id: `tree_${i}`,
        x,
        y,
        hp: 40,
        maxHp: 40,
        height: this.rng.range(55, 80),
        trunkWidth: this.rng.range(8, 12),
        foliageRadius: this.rng.range(26, 38)
      });
    }

    // Procedural Granite Rocks & Iron Veins
    for (let i = 0; i < 45; i++) {
      const x = this.rng.range(120, WORLD_WIDTH - 120);
      const y = this.rng.range(120, WORLD_HEIGHT - 120);
      if (Math.hypot(x - 1200, y - 900) < 200) continue;

      const isIron = this.rng.boolean(0.25);
      this.rocks.push({
        id: `rock_${i}`,
        x,
        y,
        hp: isIron ? 60 : 35,
        maxHp: isIron ? 60 : 35,
        radius: this.rng.range(18, 28),
        isIron
      });
    }

    // Frost Berry Bushes
    for (let i = 0; i < 35; i++) {
      const x = this.rng.range(150, WORLD_WIDTH - 150);
      const y = this.rng.range(150, WORLD_HEIGHT - 150);
      this.bushes.push({
        id: `bush_${i}`,
        x,
        y,
        hasBerries: true,
        radius: 18
      });
    }
  }

  addStructure(type, x, y) {
    const struct = {
      id: `struct_${Date.now()}_${Math.random()}`,
      type,
      x,
      y,
      hp: type === ITEM_TYPES.WOOD_WALL ? 150 : type === ITEM_TYPES.SPIKED_BARRICADE ? 120 : 60,
      maxHp: type === ITEM_TYPES.WOOD_WALL ? 150 : type === ITEM_TYPES.SPIKED_BARRICADE ? 120 : 60,
      fuelTimer: type === ITEM_TYPES.CAMPFIRE ? 400 : 0
    };
    this.structures.push(struct);
    return struct;
  }

  dropItem(type, x, y, count = 1) {
    this.droppedItems.push({
      type,
      x,
      y,
      count,
      bounce: Math.random() * Math.PI * 2
    });
  }

  update(dt, player, particles, crafting, sound) {
    // Animate campfires & spawn embers
    for (const s of this.structures) {
      if (s.type === ITEM_TYPES.CAMPFIRE) {
        if (s.fuelTimer > 0) {
          s.fuelTimer -= dt;
          if (Math.random() < 0.35) {
            particles.spawnEmber(s.x + (Math.random() - 0.5) * 16, s.y - 8);
          }
        }
      }
    }

    // Pickup dropped items near player
    for (let i = this.droppedItems.length - 1; i >= 0; i--) {
      const item = this.droppedItems[i];
      item.bounce += dt * 4;
      const dist = Math.hypot(player.x - item.x, player.y - item.y);
      if (dist < 42) {
        // Collect!
        crafting.addItem(item.type, item.count);
        particles.addDamageText(`+${item.count} ${item.type.replace('_', ' ')}`, item.x, item.y - 12, '#55ff55');
        sound.playMine();
        this.droppedItems.splice(i, 1);
      }
    }
  }

  renderTerrain(ctx, camera, width, height) {
    // Base snowy tundra ground
    ctx.fillStyle = '#1c2430';
    ctx.fillRect(0, 0, width, height);

    // Subtle frost grid / tundra patches
    const startCol = Math.floor(camera.x / TILE_SIZE);
    const endCol = Math.ceil((camera.x + width) / TILE_SIZE);
    const startRow = Math.floor(camera.y / TILE_SIZE);
    const endRow = Math.ceil((camera.y + height) / TILE_SIZE);

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const tileX = c * TILE_SIZE - camera.x;
        const tileY = r * TILE_SIZE - camera.y;

        const val = ((c * 17) ^ (r * 31)) % 100;
        if (val < 18) {
          ctx.fillStyle = '#17202b'; // Dark glacial moraine
          ctx.fillRect(tileX, tileY, TILE_SIZE, TILE_SIZE);
        } else if (val > 84) {
          ctx.fillStyle = '#222d3d'; // Packed deep snow
          ctx.fillRect(tileX, tileY, TILE_SIZE, TILE_SIZE);
        }
      }
    }
  }

  renderEntities(ctx, camera) {
    // 1. Render Dropped Items
    for (const item of this.droppedItems) {
      const bounceOffset = Math.sin(item.bounce) * 3;
      ctx.save();
      ctx.translate(item.x, item.y + bounceOffset);

      if (item.type === ITEM_TYPES.WOOD) {
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(-8, -4, 16, 8);
      } else if (item.type === ITEM_TYPES.STONE) {
        ctx.fillStyle = '#8899aa';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.type === ITEM_TYPES.BERRIES) {
        ctx.fillStyle = '#ff2255';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#e8d4a2';
        ctx.fillRect(-6, -6, 12, 12);
      }
      ctx.restore();
    }

    // 2. Render Built Structures
    for (const s of this.structures) {
      ctx.save();
      ctx.translate(s.x, s.y);

      if (s.type === ITEM_TYPES.CAMPFIRE) {
        // Stone ring
        ctx.fillStyle = '#485563';
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 16, Math.sin(a) * 14, 5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crossed firewood logs
        ctx.strokeStyle = '#5a3821';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-10, -6);
        ctx.lineTo(10, 6);
        ctx.moveTo(-10, 6);
        ctx.lineTo(10, -6);
        ctx.stroke();

        // Flickering campfire flame
        ctx.shadowColor = '#ff8800';
        ctx.shadowBlur = 18;
        ctx.fillStyle = '#ff5500';
        ctx.beginPath();
        ctx.arc(0, -2, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffcc00';
        ctx.beginPath();
        ctx.arc(0, -3, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (s.type === ITEM_TYPES.WOOD_WALL) {
        // Sturdy timber wall
        ctx.fillStyle = '#4a2f18';
        ctx.strokeStyle = '#2b1a0c';
        ctx.lineWidth = 2;
        ctx.fillRect(-22, -10, 44, 20);
        ctx.strokeRect(-22, -10, 44, 20);

        // Vertical logs pattern
        ctx.beginPath();
        ctx.moveTo(-11, -10);
        ctx.lineTo(-11, 10);
        ctx.moveTo(0, -10);
        ctx.lineTo(0, 10);
        ctx.moveTo(11, -10);
        ctx.lineTo(11, 10);
        ctx.stroke();
      } else if (s.type === ITEM_TYPES.SPIKED_BARRICADE) {
        // Wood base
        ctx.fillStyle = '#3e2614';
        ctx.fillRect(-24, -8, 48, 16);

        // Dangerous sharpened pine stakes angled outward
        ctx.strokeStyle = '#a4784e';
        ctx.lineWidth = 3.5;
        for (let sx = -18; sx <= 18; sx += 9) {
          ctx.beginPath();
          ctx.moveTo(sx, 4);
          ctx.lineTo(sx * 1.2, -18);
          ctx.stroke();

          // Spikes tip bone caps
          ctx.fillStyle = '#ede0cf';
          ctx.beginPath();
          ctx.arc(sx * 1.2, -18, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (s.type === ITEM_TYPES.WOOD_CHEST) {
        // Wooden storage chest with iron clasps
        ctx.fillStyle = '#5c3a21';
        ctx.strokeStyle = '#1e130a';
        ctx.lineWidth = 2;
        ctx.fillRect(-16, -12, 32, 24);
        ctx.strokeRect(-16, -12, 32, 24);

        // Iron bands
        ctx.fillStyle = '#7a8b99';
        ctx.fillRect(-16, -2, 32, 4);
        ctx.fillRect(-3, -1, 6, 6);
      }
      ctx.restore();
    }

    // 3. Render Harvestable Rocks
    for (const rock of this.rocks) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.fillStyle = rock.isIron ? '#596775' : '#728191';
      ctx.strokeStyle = rock.isIron ? '#9ab0c7' : '#3f4b57';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.ellipse(0, 0, rock.radius, rock.radius * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (rock.isIron) {
        // Iron vein glint
        ctx.fillStyle = '#d48842';
        ctx.beginPath();
        ctx.moveTo(-6, -4);
        ctx.lineTo(2, 2);
        ctx.lineTo(-2, 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Render Frost Berry Bushes
    for (const bush of this.bushes) {
      ctx.save();
      ctx.translate(bush.x, bush.y);
      ctx.fillStyle = '#1e3828';
      ctx.beginPath();
      ctx.arc(0, 0, bush.radius, 0, Math.PI * 2);
      ctx.fill();

      // Bright red winter berries
      if (bush.hasBerries) {
        ctx.fillStyle = '#ff2a4b';
        ctx.shadowColor = '#ff2a4b';
        ctx.shadowBlur = 4;
        ctx.beginPath();
        ctx.arc(-6, -5, 3.5, 0, Math.PI * 2);
        ctx.arc(5, -4, 3.5, 0, Math.PI * 2);
        ctx.arc(-2, 6, 3.5, 0, Math.PI * 2);
        ctx.arc(6, 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    }

    // 5. Render Pine Trees (with snowy crown)
    for (const tree of this.trees) {
      ctx.save();
      ctx.translate(tree.x, tree.y);

      // Tree trunk shadow
      ctx.fillStyle = 'rgba(10, 15, 22, 0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 4, tree.foliageRadius * 0.9, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tree trunk
      ctx.fillStyle = '#3a2718';
      ctx.fillRect(-tree.trunkWidth / 2, -6, tree.trunkWidth, 12);

      // Deep green evergreen pine foliage layers
      const layers = [
        { y: -16, r: tree.foliageRadius, col: '#163124' },
        { y: -34, r: tree.foliageRadius * 0.8, col: '#1d3e2e' },
        { y: -50, r: tree.foliageRadius * 0.6, col: '#234a37' }
      ];

      for (const layer of layers) {
        ctx.fillStyle = layer.col;
        ctx.beginPath();
        ctx.moveTo(0, layer.y - 18);
        ctx.lineTo(layer.r, layer.y + 10);
        ctx.lineTo(-layer.r, layer.y + 10);
        ctx.closePath();
        ctx.fill();

        // Fresh snow frost cap on pine needles
        ctx.fillStyle = '#d8eefc';
        ctx.beginPath();
        ctx.moveTo(0, layer.y - 18);
        ctx.lineTo(layer.r * 0.6, layer.y - 2);
        ctx.lineTo(-layer.r * 0.6, layer.y - 2);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }
}
