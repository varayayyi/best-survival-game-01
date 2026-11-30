// Game configuration and constants for DreadWild: Dark Frost Survival
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const TILE_SIZE = 48;
export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1800;

export const STEP = 1 / 60;

export const ITEM_TYPES = {
  WOOD: 'wood',
  STONE: 'stone',
  IRON: 'iron',
  BONE: 'bone',
  FIBER: 'fiber',
  BERRIES: 'berries',
  RAW_MEAT: 'raw_meat',
  COOKED_MEAT: 'cooked_meat',
  BANDAGE: 'bandage',
  TORCH: 'torch',
  STONE_AXE: 'stone_axe',
  BONE_SPEAR: 'bone_spear',
  RECURVE_BOW: 'recurve_bow',
  ARROWS: 'arrows',
  CAMPFIRE: 'campfire',
  WOOD_WALL: 'wood_wall',
  SPIKED_BARRICADE: 'spiked_barricade',
  WOOD_CHEST: 'wood_chest'
};

export const RECIPES = [
  {
    id: ITEM_TYPES.CAMPFIRE,
    name: 'Campfire',
    category: 'Survival',
    desc: 'Provides vital heat, dynamic light, and cooks raw meat.',
    requires: { [ITEM_TYPES.WOOD]: 5, [ITEM_TYPES.STONE]: 3 },
    yields: ITEM_TYPES.CAMPFIRE,
    count: 1,
    isStructure: true
  },
  {
    id: ITEM_TYPES.TORCH,
    name: 'Hand Torch',
    category: 'Survival',
    desc: 'Mobile warmth and illumination. Keeps lesser beasts at bay.',
    requires: { [ITEM_TYPES.WOOD]: 2, [ITEM_TYPES.FIBER]: 2 },
    yields: ITEM_TYPES.TORCH,
    count: 1,
    isStructure: false
  },
  {
    id: ITEM_TYPES.WOOD_WALL,
    name: 'Log Wall',
    category: 'Fortification',
    desc: 'Sturdy timber barricade to protect against nightly incursions.',
    requires: { [ITEM_TYPES.WOOD]: 4 },
    yields: ITEM_TYPES.WOOD_WALL,
    count: 1,
    isStructure: true
  },
  {
    id: ITEM_TYPES.SPIKED_BARRICADE,
    name: 'Spiked Barricade',
    category: 'Fortification',
    desc: 'Sharpened pine spikes that reflect damage and impale beasts.',
    requires: { [ITEM_TYPES.WOOD]: 6, [ITEM_TYPES.BONE]: 2 },
    yields: ITEM_TYPES.SPIKED_BARRICADE,
    count: 1,
    isStructure: true
  },
  {
    id: ITEM_TYPES.WOOD_CHEST,
    name: 'Storage Crate',
    category: 'Fortification',
    desc: 'Secure chest for hoarding wood, stone, meat, and ammo.',
    requires: { [ITEM_TYPES.WOOD]: 8 },
    yields: ITEM_TYPES.WOOD_CHEST,
    count: 1,
    isStructure: true
  },
  {
    id: ITEM_TYPES.BONE_SPEAR,
    name: 'Bone Spear',
    category: 'Weapons',
    desc: 'Long-reach thrust weapon with high piercing damage.',
    requires: { [ITEM_TYPES.WOOD]: 4, [ITEM_TYPES.BONE]: 3 },
    yields: ITEM_TYPES.BONE_SPEAR,
    count: 1,
    isStructure: false
  },
  {
    id: ITEM_TYPES.RECURVE_BOW,
    name: 'Recurve Bow',
    category: 'Weapons',
    desc: 'Deadly ranged bow with high accuracy and neon trajectory aim.',
    requires: { [ITEM_TYPES.WOOD]: 5, [ITEM_TYPES.FIBER]: 3 },
    yields: ITEM_TYPES.RECURVE_BOW,
    count: 1,
    isStructure: false
  },
  {
    id: ITEM_TYPES.ARROWS,
    name: 'Bone Arrows x5',
    category: 'Weapons',
    desc: 'Sharp ammunition for the recurve bow.',
    requires: { [ITEM_TYPES.WOOD]: 2, [ITEM_TYPES.BONE]: 1 },
    yields: ITEM_TYPES.ARROWS,
    count: 5,
    isStructure: false
  },
  {
    id: ITEM_TYPES.BANDAGE,
    name: 'Herbal Bandage',
    category: 'Consumables',
    desc: 'Stops bleeding and immediately restores 35 Health.',
    requires: { [ITEM_TYPES.FIBER]: 3, [ITEM_TYPES.BERRIES]: 1 },
    yields: ITEM_TYPES.BANDAGE,
    count: 1,
    isStructure: false
  },
  {
    id: ITEM_TYPES.COOKED_MEAT,
    name: 'Roast Venison',
    category: 'Consumables',
    desc: 'Savory roasted meat. Restores 45 Hunger and 15 Health.',
    requires: { [ITEM_TYPES.RAW_MEAT]: 1 },
    yields: ITEM_TYPES.COOKED_MEAT,
    count: 1,
    needsFire: true,
    isStructure: false
  }
];

export const PLAYER_CONFIG = {
  speed: 180,
  sprintSpeed: 280,
  rollSpeed: 380,
  rollDuration: 0.28,
  rollCooldown: 0.8,
  maxHealth: 100,
  maxHunger: 100,
  maxThirst: 100,
  maxWarmth: 100,
  maxStamina: 100,
  hungerRate: 1.1,
  thirstRate: 1.6,
  warmthColdRate: 4.8,
  staminaRegen: 22,
  sprintStaminaCost: 18,
  rollStaminaCost: 25,
  attackStaminaCost: 12
};

export const DAY_CYCLE = {
  DAY_LENGTH: 180, // 3 minutes full cycle
  DAWN_START: 0.18,
  DAY_START: 0.28,
  DUSK_START: 0.72,
  NIGHT_START: 0.82
};
