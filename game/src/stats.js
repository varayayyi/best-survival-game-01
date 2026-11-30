// Vital survival statistics, status debuffs, and environmental interactions
import { PLAYER_CONFIG } from './config.js';

export class SurvivalStats {
  constructor() {
    this.reset();
  }

  reset() {
    this.health = PLAYER_CONFIG.maxHealth;
    this.hunger = PLAYER_CONFIG.maxHunger;
    this.thirst = PLAYER_CONFIG.maxThirst;
    this.warmth = PLAYER_CONFIG.maxWarmth;
    this.stamina = PLAYER_CONFIG.maxStamina;

    this.isFreezing = false;
    this.isStarving = false;
    this.isDehydrated = false;
    this.isBleeding = false;
    this.nearFire = false;
    this.holdingTorch = false;
    this.ambientTemp = 20; // Celsius equivalent
  }

  update(dt, isSprinting, isMoving, ambientWarmth, nearFire, holdingTorch) {
    this.nearFire = nearFire;
    this.holdingTorch = holdingTorch;

    // Hunger drain
    const hungerMult = isSprinting ? 2.2 : isMoving ? 1.4 : 1.0;
    this.hunger = Math.max(0, this.hunger - PLAYER_CONFIG.hungerRate * hungerMult * dt);

    // Thirst drain
    const thirstMult = isSprinting ? 2.5 : isMoving ? 1.5 : 1.0;
    this.thirst = Math.max(0, this.thirst - PLAYER_CONFIG.thirstRate * thirstMult * dt);

    // Warmth dynamics: affected by ambient temperature (day vs night), fires, torches
    let heatSourceBonus = 0;
    if (nearFire) heatSourceBonus += 45;
    if (holdingTorch) heatSourceBonus += 22;

    const targetWarmth = Math.min(100, Math.max(0, ambientWarmth + heatSourceBonus));
    if (this.warmth < targetWarmth) {
      this.warmth = Math.min(100, this.warmth + 18 * dt);
    } else {
      const coldDrain = nearFire ? 0 : holdingTorch ? 2.0 : PLAYER_CONFIG.warmthColdRate;
      this.warmth = Math.max(0, this.warmth - coldDrain * dt);
    }

    // Stamina regeneration or drain
    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - PLAYER_CONFIG.sprintStaminaCost * dt);
    } else {
      const regenRate = this.thirst < 15 ? PLAYER_CONFIG.staminaRegen * 0.3 : PLAYER_CONFIG.staminaRegen;
      this.stamina = Math.min(PLAYER_CONFIG.maxStamina, this.stamina + regenRate * dt);
    }

    // Status flags
    this.isFreezing = this.warmth < 15;
    this.isStarving = this.hunger < 10;
    this.isDehydrated = this.thirst < 10;

    // Health damage from harsh environmental conditions
    if (this.isFreezing) {
      this.health = Math.max(0, this.health - 4.5 * dt);
    }
    if (this.isStarving) {
      this.health = Math.max(0, this.health - 3.0 * dt);
    }
    if (this.isDehydrated) {
      this.health = Math.max(0, this.health - 2.5 * dt);
    }

    // Natural healing when warm and well fed
    if (this.hunger > 75 && this.thirst > 60 && this.warmth > 60 && this.health < PLAYER_CONFIG.maxHealth) {
      this.health = Math.min(PLAYER_CONFIG.maxHealth, this.health + 2.0 * dt);
    }
  }

  consumeItem(type) {
    if (type === 'berries') {
      this.hunger = Math.min(100, this.hunger + 14);
      this.thirst = Math.min(100, this.thirst + 18);
      return true;
    }
    if (type === 'raw_meat') {
      this.hunger = Math.min(100, this.hunger + 25);
      this.health = Math.max(0, this.health - 8); // Raw meat parasite danger!
      return true;
    }
    if (type === 'cooked_meat') {
      this.hunger = Math.min(100, this.hunger + 55);
      this.health = Math.min(100, this.health + 20);
      return true;
    }
    if (type === 'bandage') {
      this.health = Math.min(100, this.health + 40);
      this.isBleeding = false;
      return true;
    }
    return false;
  }
}
