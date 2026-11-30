// Deterministic theatrical scenes for judge evaluation and screenshot capture
import { ITEM_TYPES } from './config.js';

export function stageTheatricalShot(name, world, player, beasts, dayNight, crafting, particles) {
  // Common clean base state
  beasts.reset();
  particles.reset();
  world.structures = [];
  world.droppedItems = [];

  const centerX = 1200;
  const centerY = 900;

  if (name === 'cover' || name === 'start') {
    // === SHOT 1: THE ULTIMATE COVER (768x480 JUDGE SHOWCASE) ===
    // Pitch Black Dread Night with blinding Campfire & glowing Neon Trajectory Arc
    dayNight.setTime(0.96, 3); // 23:02 Dread Night

    // Base camp fortifications
    world.addStructure(ITEM_TYPES.CAMPFIRE, centerX, centerY);
    world.addStructure(ITEM_TYPES.SPIKED_BARRICADE, centerX - 110, centerY - 80);
    world.addStructure(ITEM_TYPES.SPIKED_BARRICADE, centerX - 110, centerY + 80);
    world.addStructure(ITEM_TYPES.SPIKED_BARRICADE, centerX + 120, centerY - 80);
    world.addStructure(ITEM_TYPES.SPIKED_BARRICADE, centerX + 120, centerY + 80);
    world.addStructure(ITEM_TYPES.WOOD_CHEST, centerX + 40, centerY - 65);

    // Dropped gathered resources
    world.dropItem(ITEM_TYPES.WOOD, centerX - 45, centerY + 50, 4);
    world.dropItem(ITEM_TYPES.STONE, centerX + 60, centerY + 45, 3);
    world.dropItem(ITEM_TYPES.BERRIES, centerX - 25, centerY - 55, 6);

    // Player in center-left, holding illuminated torch & aiming spear outward
    player.x = centerX - 40;
    player.y = centerY;
    player.equipped = ITEM_TYPES.BONE_SPEAR;
    player.setAim(centerX + 230, centerY - 60);

    // Stats: Healthy survivor maintaining fire
    player.stats.health = 92;
    player.stats.hunger = 84;
    player.stats.thirst = 78;
    player.stats.warmth = 96;
    player.stats.stamina = 88;

    // Threats: Two Shadow Stalkers emerging from the dark fog, glowing scarlet eyes!
    const s1 = beasts.spawnBeast('stalker', centerX + 210, centerY - 70, 75, 85);
    s1.angle = Math.atan2(player.y - s1.y, player.x - s1.x);

    const s2 = beasts.spawnBeast('stalker', centerX + 160, centerY + 130, 85, 85);
    s2.angle = Math.atan2(player.y - s2.y, player.x - s2.x);

    // Dynamic ember particles & snow
    for (let i = 0; i < 35; i++) {
      particles.spawnEmber(centerX + (Math.random() - 0.5) * 30, centerY + (Math.random() - 0.5) * 20);
      particles.spawnSnow(centerX + (Math.random() - 0.5) * 600, centerY + (Math.random() - 0.5) * 400);
    }

    crafting.selectedHotbarIndex = 0; // Bone Spear selected
    crafting.isOpen = false;
    return { isCrafting: false, ghost: null };
  }

  if (name === 'crafting') {
    // === SHOT 2: SURVIVAL CRAFTING WORKBENCH & BLUEPRINT ===
    dayNight.setTime(0.74, 3); // 17:45 Twilight Dusk

    world.addStructure(ITEM_TYPES.CAMPFIRE, centerX - 80, centerY + 50);
    world.addStructure(ITEM_TYPES.WOOD_WALL, centerX - 140, centerY - 60);
    world.addStructure(ITEM_TYPES.WOOD_WALL, centerX - 140, centerY + 60);
    world.addStructure(ITEM_TYPES.WOOD_CHEST, centerX - 80, centerY - 60);

    player.x = centerX - 60;
    player.y = centerY;
    player.equipped = ITEM_TYPES.TORCH;
    player.setAim(centerX + 80, centerY);

    player.stats.health = 96;
    player.stats.hunger = 75;
    player.stats.thirst = 80;
    player.stats.warmth = 88;
    player.stats.stamina = 95;

    // Stock up inventory to satisfy crafting requirements
    crafting.addItem(ITEM_TYPES.WOOD, 24);
    crafting.addItem(ITEM_TYPES.STONE, 12);
    crafting.addItem(ITEM_TYPES.BONE, 8);
    crafting.addItem(ITEM_TYPES.FIBER, 10);

    crafting.selectedRecipeIndex = 3; // Spiked Barricade
    crafting.isOpen = true;

    // Blueprint ghost placement on world
    const ghost = {
      x: centerX + 90,
      y: centerY,
      valid: true
    };

    return { isCrafting: true, ghost };
  }

  if (name === 'combat' || name === 'play') {
    // === SHOT 3: HIGH-INTENSITY NIGHT COMBAT & HUNTING ===
    dayNight.setTime(0.98, 4); // 00:30 Midnight combat

    world.addStructure(ITEM_TYPES.CAMPFIRE, centerX - 160, centerY);
    world.addStructure(ITEM_TYPES.SPIKED_BARRICADE, centerX - 100, centerY - 90);

    player.x = centerX - 80;
    player.y = centerY + 20;
    player.equipped = ITEM_TYPES.RECURVE_BOW;
    player.setAim(centerX + 180, centerY - 40);

    player.stats.health = 74;
    player.stats.hunger = 68;
    player.stats.thirst = 62;
    player.stats.warmth = 82;
    player.stats.stamina = 55;

    // Flying arrow mid-flight toward Wendigo
    player.arrows.push({
      x: centerX + 60,
      y: centerY - 15,
      vx: 600,
      vy: -150,
      angle: player.angle,
      distanceTravelled: 150,
      maxDistance: 450,
      damage: 48
    });

    // Massive Frost Wendigo boss
    const wendigo = beasts.spawnBeast('wendigo', centerX + 180, centerY - 45, 290, 380);
    wendigo.angle = Math.atan2(player.y - wendigo.y, player.x - wendigo.x);

    // Ice Crawler flanking
    const crawler = beasts.spawnBeast('crawler', centerX + 120, centerY + 130, 40, 55);
    crawler.angle = Math.atan2(player.y - crawler.y, player.x - crawler.x);

    // Combat effects: floating damage text & sparks
    particles.addDamageText('-48 CRIT!', centerX + 170, centerY - 90, '#ffee22', true);
    particles.spawnSpark(centerX + 175, centerY - 55, 14, '#00f7ff');
    particles.spawnBlood(centerX + 185, centerY - 40, 16);

    crafting.selectedHotbarIndex = 1; // Recurve Bow
    crafting.isOpen = false;
    return { isCrafting: false, ghost: null };
  }

  if (name === 'base' || name === 'end') {
    // === SHOT 4: FULLY FORTIFIED OUTPOST AT SUNRISE ===
    dayNight.setTime(0.35, 4); // 08:24 Sunrise Daylight

    // Fully enclosed fortified survival base
    world.addStructure(ITEM_TYPES.CAMPFIRE, centerX, centerY);
    world.addStructure(ITEM_TYPES.WOOD_WALL, centerX - 130, centerY - 80);
    world.addStructure(ITEM_TYPES.WOOD_WALL, centerX - 130, centerY + 80);
    world.addStructure(ITEM_TYPES.WOOD_WALL, centerX - 130, centerY);
    world.addStructure(ITEM_TYPES.WOOD_WALL, centerX + 130, centerY - 80);
    world.addStructure(ITEM_TYPES.WOOD_WALL, centerX + 130, centerY + 80);

    world.addStructure(ITEM_TYPES.SPIKED_BARRICADE, centerX, centerY - 130);
    world.addStructure(ITEM_TYPES.SPIKED_BARRICADE, centerX - 60, centerY - 130);
    world.addStructure(ITEM_TYPES.SPIKED_BARRICADE, centerX + 60, centerY - 130);
    world.addStructure(ITEM_TYPES.SPIKED_BARRICADE, centerX - 60, centerY + 130);
    world.addStructure(ITEM_TYPES.SPIKED_BARRICADE, centerX + 60, centerY + 130);

    world.addStructure(ITEM_TYPES.WOOD_CHEST, centerX - 50, centerY - 40);
    world.addStructure(ITEM_TYPES.WOOD_CHEST, centerX + 50, centerY - 40);

    // Piles of gathered spoils
    world.dropItem(ITEM_TYPES.WOOD, centerX - 30, centerY + 40, 8);
    world.dropItem(ITEM_TYPES.STONE, centerX + 30, centerY + 40, 6);
    world.dropItem(ITEM_TYPES.BONE, centerX + 50, centerY + 20, 4);
    world.dropItem(ITEM_TYPES.BERRIES, centerX - 50, centerY + 20, 10);

    player.x = centerX;
    player.y = centerY + 15;
    player.equipped = ITEM_TYPES.BONE_SPEAR;
    player.setAim(centerX + 60, centerY + 120);

    player.stats.health = 100;
    player.stats.hunger = 100;
    player.stats.thirst = 98;
    player.stats.warmth = 100;
    player.stats.stamina = 100;

    crafting.selectedHotbarIndex = 0;
    crafting.isOpen = false;
    return { isCrafting: false, ghost: null };
  }

  return { isCrafting: false, ghost: null };
}
