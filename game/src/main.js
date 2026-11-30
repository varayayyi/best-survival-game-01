// Main Entrypoint for DreadWild: Dark Frost Survival
import { CANVAS_WIDTH, CANVAS_HEIGHT, STEP, ITEM_TYPES, RECIPES } from './config.js';
import { Rng } from './random.js';
import { sound } from './audio.js';
import { ParticleSystem } from './particles.js';
import { World } from './world.js';
import { Player } from './player.js';
import { BeastManager } from './threats.js';
import { DayNightCycle } from './daynight.js';
import { CraftingSystem } from './crafting.js';
import { Renderer } from './render.js';
import { InputManager } from './input.js';
import { stageTheatricalShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = parseInt(params.get('seed') || '42', 10);

const rng = new Rng(seed);
const particles = new ParticleSystem();
const world = new World(rng);
const player = new Player(1200, 900);
const beasts = new BeastManager();
const dayNight = new DayNightCycle();
const crafting = new CraftingSystem();
const renderer = new Renderer(canvas);
const input = new InputManager(canvas);

// Screen reader status element
const statusEl = document.getElementById('status');
function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

let isShotMode = false;
let stagedShot = null;

if (shotName) {
  isShotMode = true;
  stagedShot = stageTheatricalShot(shotName, world, player, beasts, dayNight, crafting, particles);
  renderer.updateCamera(player.x, player.y);
  renderer.render(world, player, beasts, dayNight, crafting, particles, stagedShot.isCrafting, stagedShot.ghost);
  announce(`Snapshot scene: ${shotName} loaded.`);
  document.body.setAttribute('data-ready', 'true');
} else {
  announce('DreadWild: Dark Frost Survival started. Use WASD to move, Space to dodge, Left Click to act.');
  requestAnimationFrame(gameLoop);
}

// Main game loop
let lastTime = performance.now();

function gameLoop(now) {
  if (isShotMode) return;
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  // --- INPUT PROCESSING ---
  input.updateMouseWorld(renderer.camera);
  player.setAim(input.mouseWorldX, input.mouseWorldY);

  // Hotbar 1-6
  for (let i = 1; i <= 6; i++) {
    if (input.consumePress(`Digit${i}`)) {
      crafting.selectedHotbarIndex = i - 1;
      const cur = crafting.getSelectedHotbarItem();
      if (cur) {
        player.equipped = cur.type;
      }
    }
  }

  // Toggle Crafting Menu (C or B)
  if (input.consumePress('KeyC') || input.consumePress('KeyB')) {
    crafting.isOpen = !crafting.isOpen;
    sound.playCraft();
  }

  // Toggle Mute (M)
  if (input.consumePress('KeyM')) {
    sound.toggleMute();
  }

  // Crafting menu navigation
  if (crafting.isOpen) {
    if (input.consumePress('ArrowUp')) {
      crafting.selectedRecipeIndex = (crafting.selectedRecipeIndex - 1 + RECIPES.length) % RECIPES.length;
    }
    if (input.consumePress('ArrowDown')) {
      crafting.selectedRecipeIndex = (crafting.selectedRecipeIndex + 1) % RECIPES.length;
    }
    if (input.consumePress('KeyE') || input.consumePress('Enter')) {
      const rec = RECIPES[crafting.selectedRecipeIndex];
      if (crafting.craft(rec, player.stats.nearFire)) {
        sound.playCraft();
        particles.addDamageText(`Crafted ${rec.name}!`, player.x, player.y - 30, '#00ff88');
      }
    }
  }

  // Dodge Roll (Space)
  const moveVec = input.getMovementVector();
  if (input.consumePress('Space')) {
    player.triggerRoll(moveVec.dx, moveVec.dy);
  }

  // Action / Attack / Place (Left Click)
  let blueprintGhost = null;
  const curItem = crafting.getSelectedHotbarItem();
  const isPlaceable = curItem && (curItem.type === ITEM_TYPES.CAMPFIRE || curItem.type === ITEM_TYPES.WOOD_WALL || curItem.type === ITEM_TYPES.SPIKED_BARRICADE || curItem.type === ITEM_TYPES.WOOD_CHEST);

  if (isPlaceable && !crafting.isOpen) {
    blueprintGhost = {
      x: Math.round(input.mouseWorldX / 24) * 24,
      y: Math.round(input.mouseWorldY / 24) * 24,
      valid: Math.hypot(input.mouseWorldX - player.x, input.mouseWorldY - player.y) < 180
    };

    if (input.isMouseDown && blueprintGhost.valid && input.consumePress('MouseLeft')) {
      world.addStructure(curItem.type, blueprintGhost.x, blueprintGhost.y);
      crafting.removeItem(curItem.type, 1);
      sound.playMine();
      particles.spawnSpark(blueprintGhost.x, blueprintGhost.y, 8, '#ffffff');
    }
  } else if (input.isMouseDown && !crafting.isOpen) {
    if (player.triggerAttack(sound)) {
      // Check melee or bow hit
      if (player.equipped === ITEM_TYPES.BONE_SPEAR) {
        // Melee thrust hitbox
        const thrustReach = 70;
        const hitX = player.x + Math.cos(player.angle) * thrustReach;
        const hitY = player.y + Math.sin(player.angle) * thrustReach;

        // Check hitting beasts
        for (const b of beasts.beasts) {
          if (Math.hypot(b.x - hitX, b.y - hitY) < b.radius + 28) {
            const reward = beasts.damageBeast(b, 35, particles, sound, Math.random() < 0.25);
            if (reward && reward.loot) {
              for (const l of reward.loot) world.dropItem(l.type, b.x, b.y, l.count);
            }
            break;
          }
        }

        // Check chopping trees / mining rocks
        for (const t of world.trees) {
          if (Math.hypot(t.x - hitX, t.y - hitY) < t.foliageRadius) {
            t.hp -= 20;
            particles.spawnSpark(t.x, t.y - 10, 6, '#8b5a2b');
            sound.playChop();
            if (t.hp <= 0) {
              world.dropItem(ITEM_TYPES.WOOD, t.x, t.y, 4);
              world.trees.splice(world.trees.indexOf(t), 1);
            }
            break;
          }
        }
      }
    }
  }

  // Check arrow collisions with beasts
  for (let aIdx = player.arrows.length - 1; aIdx >= 0; aIdx--) {
    const arr = player.arrows[aIdx];
    for (const b of beasts.beasts) {
      if (Math.hypot(b.x - arr.x, b.y - arr.y) < b.radius + 8) {
        const reward = beasts.damageBeast(b, arr.damage, particles, sound, true);
        if (reward && reward.loot) {
          for (const l of reward.loot) world.dropItem(l.type, b.x, b.y, l.count);
        }
        player.arrows.splice(aIdx, 1);
        break;
      }
    }
  }

  // --- ENVIRONMENT & STATUS UPDATES ---
  dayNight.update(dt);

  // Check near campfire
  let nearCampfire = false;
  const campfires = [];
  for (const s of world.structures) {
    if (s.type === ITEM_TYPES.CAMPFIRE && s.fuelTimer > 0) {
      campfires.push(s);
      if (Math.hypot(s.x - player.x, s.y - player.y) < 220) {
        nearCampfire = true;
      }
    }
  }

  const isHoldingTorch = player.equipped === ITEM_TYPES.TORCH;
  const isSprinting = input.isDown('ShiftLeft') || input.isDown('ShiftRight');

  player.update(dt, moveVec.dx, moveVec.dy, isSprinting, dayNight.getAmbientWarmth(), nearCampfire, isHoldingTorch, particles);
  world.update(dt, player, particles, crafting, sound);
  beasts.update(dt, player, campfires, particles, sound);
  particles.update(dt);

  // Spawning nocturnal beasts at night
  if (dayNight.getPhaseName() === 'DREAD NIGHT' && beasts.beasts.length < 5 && Math.random() < 0.008) {
    const spawnAngle = Math.random() * Math.PI * 2;
    const spawnDist = rng.range(420, 600);
    const type = rng.boolean(0.2) ? 'wendigo' : rng.boolean(0.4) ? 'crawler' : 'stalker';
    beasts.spawnBeast(type, player.x + Math.cos(spawnAngle) * spawnDist, player.y + Math.sin(spawnAngle) * spawnDist);
  }

  // --- RENDERING ---
  renderer.updateCamera(player.x, player.y);
  renderer.render(world, player, beasts, dayNight, crafting, particles, crafting.isOpen, blueprintGhost);

  input.clearFrame();
  requestAnimationFrame(gameLoop);
}
