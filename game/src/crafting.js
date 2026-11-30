// Inventory management, crafting recipes, and building blueprints
import { RECIPES, ITEM_TYPES } from './config.js';

export class CraftingSystem {
  constructor() {
    this.inventory = new Map();
    this.hotbar = [
      { type: ITEM_TYPES.BONE_SPEAR, count: 1 },
      { type: ITEM_TYPES.RECURVE_BOW, count: 1 },
      { type: ITEM_TYPES.TORCH, count: 1 },
      { type: ITEM_TYPES.CAMPFIRE, count: 2 },
      { type: ITEM_TYPES.SPIKED_BARRICADE, count: 4 },
      { type: ITEM_TYPES.BERRIES, count: 12 }
    ];
    this.selectedHotbarIndex = 0;
    this.isOpen = false;
    this.selectedRecipeIndex = 3; // Default to Spiked Barricade
    this.buildMode = false;
    this.buildGhost = null;

    this.initStarterInventory();
  }

  initStarterInventory() {
    this.addItem(ITEM_TYPES.WOOD, 16);
    this.addItem(ITEM_TYPES.STONE, 8);
    this.addItem(ITEM_TYPES.BONE, 6);
    this.addItem(ITEM_TYPES.FIBER, 8);
    this.addItem(ITEM_TYPES.ARROWS, 25);
    this.addItem(ITEM_TYPES.RAW_MEAT, 3);
  }

  addItem(type, count = 1) {
    const cur = this.inventory.get(type) || 0;
    this.inventory.set(type, cur + count);

    // Sync hotbar if item exists there
    for (const slot of this.hotbar) {
      if (slot && slot.type === type) {
        slot.count += count;
        return;
      }
    }
  }

  hasItem(type, count = 1) {
    const cur = this.inventory.get(type) || 0;
    return cur >= count;
  }

  removeItem(type, count = 1) {
    const cur = this.inventory.get(type) || 0;
    if (cur < count) return false;
    const rem = cur - count;
    if (rem <= 0) {
      this.inventory.delete(type);
    } else {
      this.inventory.set(type, rem);
    }

    // Sync hotbar
    for (let i = 0; i < this.hotbar.length; i++) {
      const slot = this.hotbar[i];
      if (slot && slot.type === type) {
        slot.count = Math.max(0, slot.count - count);
        if (slot.count <= 0 && type !== ITEM_TYPES.BONE_SPEAR && type !== ITEM_TYPES.RECURVE_BOW && type !== ITEM_TYPES.TORCH) {
          this.hotbar[i] = null;
        }
      }
    }
    return true;
  }

  canCraft(recipe, nearFire = false) {
    if (recipe.needsFire && !nearFire) return false;
    for (const [reqType, reqCount] of Object.entries(recipe.requires)) {
      if (!this.hasItem(reqType, reqCount)) return false;
    }
    return true;
  }

  craft(recipe, nearFire = false) {
    if (!this.canCraft(recipe, nearFire)) return false;

    // Deduct ingredients
    for (const [reqType, reqCount] of Object.entries(recipe.requires)) {
      this.removeItem(reqType, reqCount);
    }

    // Give yielded item
    this.addItem(recipe.yields, recipe.count);

    // Put into hotbar if slot free
    let placed = false;
    for (const slot of this.hotbar) {
      if (slot && slot.type === recipe.yields) {
        placed = true;
        break;
      }
    }
    if (!placed) {
      for (let i = 0; i < this.hotbar.length; i++) {
        if (!this.hotbar[i]) {
          this.hotbar[i] = { type: recipe.yields, count: recipe.count };
          placed = true;
          break;
        }
      }
    }

    return true;
  }

  getSelectedHotbarItem() {
    return this.hotbar[this.selectedHotbarIndex] || null;
  }
}
