/* ============================================================
   ONE ROOM DUNGEON — Complete Game Databases
   ============================================================ */
window.ORD = window.ORD || {};

ORD.VERSION = '1.0.0';

ORD.RARITIES = [
  { id: 'common',    name: 'Common',    color: '#9B9B9B', mult: 1.0,  weight: 50, affixes: 0 },
  { id: 'uncommon',  name: 'Uncommon',  color: '#59B368', mult: 1.25, weight: 28, affixes: 1 },
  { id: 'rare',      name: 'Rare',      color: '#4B8BE8', mult: 1.55, weight: 13, affixes: 2 },
  { id: 'epic',      name: 'Epic',      color: '#9D4EDD', mult: 1.95, weight: 6,  affixes: 3 },
  { id: 'legendary', name: 'Legendary', color: '#E6A93B', mult: 2.45, weight: 2.4, affixes: 4 },
  { id: 'mythic',    name: 'Mythic',    color: '#E63963', mult: 3.1,  weight: 0.6, affixes: 5 },
];

ORD.RARITY_MAP = Object.fromEntries(ORD.RARITIES.map(r => [r.id, r]));

ORD.CLASSES = {
  warrior: {
    id: 'warrior',
    name: 'Warrior',
    color: '#C76D24',
    desc: 'Hardened frontline fighter with high vitality and steady strikes.',
    passiveName: 'Iron Resolve',
    passiveDesc: '+15% Max HP and take 10% less damage when below 40% HP.',
    baseStats: { maxHp: 130, maxMp: 35, atk: 14, def: 8, critChance: 10, critDmg: 155, speed: 10, luck: 8 },
    skills: [
      { id: 'power_strike', name: 'Power Strike', mp: 8,  cd: 2, unlockLv: 1, type: 'damage', mult: 1.75, desc: 'A crushing blow dealing 175% ATK damage.' },
      { id: 'shield_bash',  name: 'Shield Bash',  mp: 10, cd: 3, unlockLv: 1, type: 'stun',   mult: 1.25, status: 'stun', statusTurns: 1, desc: 'Deal 125% ATK damage and Stun the foe for 1 turn.' },
      { id: 'berserker_rage', name: 'Berserker Rage', mp: 14, cd: 4, unlockLv: 2, type: 'buff', status: 'rage', statusTurns: 3, desc: 'Enter a rage for 3 turns (+40% ATK, -15% DEF).' },
    ],
  },
  rogue: {
    id: 'rogue',
    name: 'Rogue',
    color: '#59B368',
    desc: 'Swift shadow striker who relies on lethal crits and venom.',
    passiveName: 'Lethal Precision',
    passiveDesc: '+12% Critical Chance and +20% Critical Damage.',
    baseStats: { maxHp: 95, maxMp: 45, atk: 15, def: 5, critChance: 24, critDmg: 195, speed: 17, luck: 14 },
    skills: [
      { id: 'shadow_strike', name: 'Shadow Strike', mp: 9,  cd: 2, unlockLv: 1, type: 'damage', mult: 1.6, bonusCrit: 30, desc: 'Strike from darkness (160% ATK, +30% Crit Chance).' },
      { id: 'poison_blade',  name: 'Poison Blade',  mp: 10, cd: 3, unlockLv: 1, type: 'dot',    mult: 1.2, status: 'poison', statusTurns: 4, desc: 'Coat weapon in venom: 120% ATK + Poison (4 turns).' },
      { id: 'evasion',       name: 'Evasion',       mp: 12, cd: 4, unlockLv: 2, type: 'buff',   status: 'shield', statusTurns: 2, healPct: 0.15, desc: 'Slip into shadow: gain Shield (2 turns) & recover 15% HP.' },
    ],
  },
  mage: {
    id: 'mage',
    name: 'Mage',
    color: '#7A3EC9',
    desc: 'Master of forbidden arcana and devastating elemental bursts.',
    passiveName: 'Arcane Surge',
    passiveDesc: '+25% Skill damage and recover +4 MP every combat turn.',
    baseStats: { maxHp: 85, maxMp: 75, atk: 13, def: 4, critChance: 14, critDmg: 170, speed: 12, luck: 12 },
    skills: [
      { id: 'fireball',     name: 'Fireball',     mp: 12, cd: 2, unlockLv: 1, type: 'dot',    mult: 1.65, status: 'burn', statusTurns: 3, desc: 'Hurl flame: 165% ATK + Burn (3 turns).' },
      { id: 'arcane_blast', name: 'Arcane Blast', mp: 14, cd: 2, unlockLv: 1, type: 'damage', mult: 1.95, ignoreDef: true, desc: 'Pure magic piercing armor for 195% ATK.' },
      { id: 'void_pulse',   name: 'Void Pulse',   mp: 20, cd: 4, unlockLv: 2, type: 'dot',    mult: 2.1,  status: 'curse', statusTurns: 3, desc: 'Unleash the void: 210% ATK + Curse (3 turns).' },
    ],
  },
  paladin: {
    id: 'paladin',
    name: 'Paladin',
    color: '#E2C77E',
    desc: 'Sworn protector wielding radiant steel and restorative prayers.',
    passiveName: 'Sanctified Ward',
    passiveDesc: 'Regenerate 4% Max HP every turn while defending or shielded.',
    baseStats: { maxHp: 118, maxMp: 55, atk: 12, def: 10, critChance: 9, critDmg: 150, speed: 9, luck: 11 },
    skills: [
      { id: 'holy_strike',   name: 'Holy Strike',   mp: 10, cd: 2, unlockLv: 1, type: 'lifesteal', mult: 1.55, healPct: 0.25, desc: 'Smite for 155% ATK and heal 25% of damage dealt.' },
      { id: 'divine_shield', name: 'Divine Shield', mp: 12, cd: 3, unlockLv: 1, type: 'buff', status: 'shield', statusTurns: 3, desc: 'Invoke golden light: reduce incoming damage for 3 turns.' },
      { id: 'restoration',   name: 'Restoration',   mp: 16, cd: 4, unlockLv: 2, type: 'heal', healPct: 0.42, status: 'regen', statusTurns: 3, desc: 'Restore 42% Max HP and grant Regeneration (3 turns).' },
    ],
  },
};

ORD.ROOM_TYPES = [
  { id: 'abandoned_crypt',   name: 'Abandoned Crypt',   wall: '#2B2830', floor: '#1C1A20', accent: '#7A3EC9', particle: 'dust',   prop: 'tomb',   desc: 'Shattered sarcophagi line cold corridors thick with funeral ash.' },
  { id: 'forgotten_temple',  name: 'Forgotten Temple',  wall: '#342C22', floor: '#221C16', accent: '#B89A55', particle: 'gold',   prop: 'pillar', desc: 'Weathered gold mosaics still gleam beneath choking dust.' },
  { id: 'cursed_library',    name: 'Cursed Library',    wall: '#271E2E', floor: '#19141E', accent: '#9D4EDD', particle: 'rune',   prop: 'books',  desc: 'Whispering tomes drift between rotting oak shelves.' },
  { id: 'ancient_prison',    name: 'Ancient Prison',    wall: '#25262A', floor: '#17181B', accent: '#777777', particle: 'dust',   prop: 'cage',   desc: 'Rusted shackles sway gently though no wind blows.' },
  { id: 'demon_chamber',     name: 'Demon Chamber',     wall: '#381618', floor: '#200D0E', accent: '#D13A3A', particle: 'ember',  prop: 'altar',  desc: 'Sulfur and crimson light pour from cracks in the basalt floor.' },
  { id: 'frozen_sanctuary',  name: 'Frozen Sanctuary',  wall: '#1E2C38', floor: '#141E26', accent: '#74D2FF', particle: 'snow',   prop: 'crystal',desc: 'A timeless frost seals ancient prayers inside jagged ice.' },
  { id: 'blood_altar',       name: 'Blood Altar',       wall: '#301018', floor: '#1B0A0F', accent: '#8B2020', particle: 'blood',  prop: 'altar',  desc: 'Runic channels converge upon a stained obsidian slab.' },
  { id: 'royal_treasury',    name: 'Royal Treasury',    wall: '#332A18', floor: '#1F1A10', accent: '#E2C77E', particle: 'gold',   prop: 'chest',  desc: 'Gilded coffers glisten beneath watching stone gargoyles.' },
  { id: 'haunted_battlefield', name: 'Haunted Battlefield', wall: '#232428', floor: '#191A18', accent: '#5EC276', particle: 'ghost', prop: 'sword', desc: 'Broken banners and pale wisps haunt the sunken stone yard.' },
  { id: 'corrupted_garden',  name: 'Corrupted Garden',  wall: '#1D2920', floor: '#141C16', accent: '#7EE065', particle: 'spore',  prop: 'vine',   desc: 'Thorns pulse with violet sap across cracked marble tiles.' },
  { id: 'underground_lab',   name: 'Underground Laboratory', wall: '#20262B', floor: '#13181C', accent: '#3BA3A3', particle: 'spore', prop: 'flask', desc: 'Shattered glass vials glow faintly beside brass coils.' },
  { id: 'void_chamber',      name: 'Void Chamber',      wall: '#1C0D2E', floor: '#0D0617', accent: '#E63963', particle: 'void',   prop: 'portal', desc: 'Stars fracture beyond the walls where memory begins to fail.' },
];

ORD.ENEMIES = [
  // Normal (8)
  { id: 'skeleton',      name: 'Skeleton',       tier: 'normal', hp: 48,  atk: 9,  def: 3, exp: 26, gold: [12, 22], color: '#D8D2C5', skill: 'Bone Rattle',   skillType: 'heavy',  desc: 'Animated bones bound by stubborn funerary magic.' },
  { id: 'goblin',        name: 'Goblin',         tier: 'normal', hp: 40,  atk: 11, def: 2, exp: 24, gold: [14, 28], color: '#5F9E4C', skill: 'Cheap Shot',    skillType: 'bleed',  desc: 'A grinning scavenger with a jagged knife and no honor.' },
  { id: 'cave_spider',   name: 'Cave Spider',    tier: 'normal', hp: 44,  atk: 10, def: 3, exp: 27, gold: [10, 20], color: '#6E4C8C', skill: 'Venom Fang',    skillType: 'poison', desc: 'Hunts in damp shadows, dripping emerald toxin.' },
  { id: 'lost_knight',   name: 'Lost Knight',    tier: 'normal', hp: 66,  atk: 12, def: 6, exp: 36, gold: [18, 30], color: '#8E99A6', skill: 'Iron Guard',    skillType: 'defend', desc: 'Still stands watch over a throne turned to dust.' },
  { id: 'cursed_cultist',name: 'Cursed Cultist', tier: 'normal', hp: 50,  atk: 13, def: 3, exp: 32, gold: [16, 28], color: '#9D4EDD', skill: 'Hex Bolt',      skillType: 'curse',  desc: 'Mutters broken vows to a god sleeping beneath stone.' },
  { id: 'slime',         name: 'Slime',          tier: 'normal', hp: 54,  atk: 8,  def: 4, exp: 22, gold: [10, 18], color: '#45B8A0', skill: 'Acid Splash',   skillType: 'poison', desc: 'A quivering mass that devours rusted iron and flesh.' },
  { id: 'shadow_beast',  name: 'Shadow Beast',   tier: 'normal', hp: 58,  atk: 14, def: 4, exp: 35, gold: [16, 28], color: '#4B286D', skill: 'Night Rend',    skillType: 'bleed',  desc: 'Formed from candlelight cast too far from the flame.' },
  { id: 'undead_archer', name: 'Undead Archer',  tier: 'normal', hp: 46,  atk: 13, def: 3, exp: 30, gold: [15, 25], color: '#B8A98A', skill: 'Ember Arrow',   skillType: 'burn',   desc: 'Its bowstring sings with grave-cold certainty.' },

  // Elite (5)
  { id: 'skeleton_captain', name: 'Skeleton Captain', tier: 'elite', hp: 105, atk: 18, def: 8, exp: 72, gold: [35, 60], color: '#E2C77E', skill: 'War Cleave',     skillType: 'heavy',  desc: 'Wears a cracked golden helm and commands silent ranks.' },
  { id: 'blood_knight',     name: 'Blood Knight',     tier: 'elite', hp: 118, atk: 20, def: 9, exp: 84, gold: [40, 70], color: '#B82E2E', skill: 'Crimson Sip',    skillType: 'drain',  desc: 'Armor steeped in old oaths and fresher blood.' },
  { id: 'void_assassin',    name: 'Void Assassin',    tier: 'elite', hp: 92,  atk: 23, def: 6, exp: 80, gold: [42, 68], color: '#8F3CD9', skill: 'Blink Stab',     skillType: 'crit',   desc: 'Moves between heartbeats where light refuses to travel.' },
  { id: 'cursed_guardian',  name: 'Cursed Guardian',  tier: 'elite', hp: 135, atk: 17, def: 12,exp: 86, gold: [38, 65], color: '#5E7C8F', skill: 'Stone Bastion',  skillType: 'defend', desc: 'A colossus welded from tomb slabs and weeping iron.' },
  { id: 'abyssal_sorcerer', name: 'Abyssal Sorcerer', tier: 'elite', hp: 98,  atk: 22, def: 6, exp: 85, gold: [44, 72], color: '#D9468F', skill: 'Abyss Flame',    skillType: 'burn',   desc: 'Channels violet fire pulled straight from the rift.' },

  // Bosses (5)
  { id: 'hollow_king',       name: 'The Hollow King',      tier: 'boss', hp: 230, atk: 25, def: 10, exp: 180, gold: [95, 150],  color: '#E2C77E', skill: 'Crown of Ruin',    skillType: 'curse',  mechanic: 'Regenerates a dark shield at 50% HP.', desc: 'A monarch whose kingdom vanished, leaving only his hunger.' },
  { id: 'mother_of_spiders', name: 'Mother of Spiders',    tier: 'boss', hp: 210, atk: 26, def: 8,  exp: 175, gold: [90, 145],  color: '#9D4EDD', skill: 'Brood Venom',      skillType: 'poison', mechanic: 'Stacks crippling venom with every bite.', desc: 'Ancient weaver whose silk binds the bones of trespassers.' },
  { id: 'forgotten_paladin', name: 'The Forgotten Paladin',tier: 'boss', hp: 255, atk: 24, def: 13, exp: 195, gold: [100, 160], color: '#8BB9FF', skill: 'Fallen Judgment',  skillType: 'stun',   mechanic: 'Calls divine wards to halve damage and heal.', desc: 'Once guarded the Last Campfire; now tests all who pass.' },
  { id: 'crimson_executioner',name:'Crimson Executioner',  tier: 'boss', hp: 240, atk: 30, def: 9,  exp: 205, gold: [110, 170], color: '#D13A3A', skill: 'Guillotine Arc',   skillType: 'bleed',  mechanic: 'Deals lethal bleed damage as HP drops.', desc: 'Drags an axe notched by a thousand unfinished sentences.' },
  { id: 'void_devourer',     name: 'The Void Devourer',    tier: 'boss', hp: 270, atk: 28, def: 11, exp: 230, gold: [130, 200], color: '#E63963', skill: 'Event Horizon',    skillType: 'curse',  mechanic: 'Alternates between freezing gaze and void drains.', desc: 'A living tear in the single room that holds all worlds.' },

  // Secret Boss (1)
  { id: 'sovereign_of_ashes', name: 'Sovereign of Ashes',  tier: 'boss', secret: true, hp: 330, atk: 34, def: 14, exp: 400, gold: [220, 320], color: '#FF9F43', skill: 'Ember Sovereign', skillType: 'burn', mechanic: 'Burns the room itself; drops the Crown of the First Flame.', desc: 'The hidden keeper who lit the Last Campfire at the beginning of time.' },
];

ORD.EQUIP_SLOTS = [
  { id: 'weapon',   label: 'Weapon' },
  { id: 'offhand',  label: 'Shield' },
  { id: 'helmet',   label: 'Helmet' },
  { id: 'armor',    label: 'Armor' },
  { id: 'ring',     label: 'Ring' },
  { id: 'amulet',   label: 'Amulet' },
  { id: 'artifact', label: 'Artifact' },
];

ORD.ITEM_TEMPLATES = [
  // Weapons
  { id: 'sword_rusty',   name: 'Rusty Sword',       category: 'sword',    slot: 'weapon', stats: { atk: 4 }, desc: 'Pitted steel, yet it still bites.' },
  { id: 'sword_iron',    name: 'Iron Longsword',    category: 'sword',    slot: 'weapon', stats: { atk: 8, critChance: 2 }, desc: 'Balanced blade of a forgotten guard.' },
  { id: 'sword_gilded',  name: 'Gilded Claymore',   category: 'sword',    slot: 'weapon', stats: { atk: 13, maxHp: 12 }, desc: 'Heavy gold inlays hum with old vows.' },
  { id: 'dagger_dirk',   name: 'Shadow Dirk',       category: 'dagger',   slot: 'weapon', stats: { atk: 6, critChance: 8, speed: 3 }, desc: 'Drinks light before it drinks blood.' },
  { id: 'dagger_fang',   name: 'Viper Fang',        category: 'dagger',   slot: 'weapon', stats: { atk: 10, critChance: 10, critDmg: 20 }, desc: 'Curved needle etched in emerald.' },
  { id: 'axe_cleaver',   name: 'Bone Cleaver',      category: 'axe',      slot: 'weapon', stats: { atk: 12, critDmg: 15 }, desc: 'Built to shatter shield walls and ribs.' },
  { id: 'axe_crimson',   name: 'Executioner Axe',   category: 'axe',      slot: 'weapon', stats: { atk: 17, maxHp: 10 }, desc: 'Too heavy for mortals, yet you lift it.' },
  { id: 'staff_oak',     name: 'Ashen Staff',       category: 'staff',    slot: 'weapon', stats: { atk: 7, maxMp: 18 }, desc: 'Charred wood crackling with static.' },
  { id: 'staff_void',    name: 'Void Scepter',      category: 'staff',    slot: 'weapon', stats: { atk: 14, maxMp: 30, critChance: 5 }, desc: 'A sliver of midnight set in brass.' },
  // Offhand / Shields
  { id: 'shield_wood',   name: 'Buckler',           category: 'shield',   slot: 'offhand', stats: { def: 3, maxHp: 8 }, desc: 'Small iron-rimmed oak shield.' },
  { id: 'shield_tower',  name: 'Crypt Tower Shield',category: 'shield',   slot: 'offhand', stats: { def: 7, maxHp: 22 }, desc: 'Wide enough to hide behind eternity.' },
  { id: 'shield_aegis',  name: 'Sanctified Aegis',  category: 'shield',   slot: 'offhand', stats: { def: 10, maxHp: 30, maxMp: 10 }, desc: 'Warm to the touch even in the dark.' },
  // Helmets
  { id: 'helm_hood',     name: 'Weathered Hood',    category: 'helmet',   slot: 'helmet', stats: { def: 2, speed: 2 }, desc: 'Shields the brow from ash and eyes.' },
  { id: 'helm_iron',     name: 'Iron Greathelm',    category: 'helmet',   slot: 'helmet', stats: { def: 5, maxHp: 14 }, desc: 'Echoes with every breath you take.' },
  { id: 'helm_crown',    name: 'Hollow Crown',      category: 'helmet',   slot: 'helmet', stats: { def: 6, atk: 5, critChance: 5 }, desc: 'A band of pale gold and dread.' },
  // Armor
  { id: 'armor_leather', name: 'Worn Leather Armor',category: 'armor',    slot: 'armor', stats: { def: 3, maxHp: 10 }, desc: 'Cracked hide patched with waxed twine.' },
  { id: 'armor_chain',   name: 'Rusted Mail',       category: 'armor',    slot: 'armor', stats: { def: 7, maxHp: 24 }, desc: 'Rattles softly in quiet crypts.' },
  { id: 'armor_plate',   name: 'Obsidian Plate',    category: 'armor',    slot: 'armor', stats: { def: 12, maxHp: 40 }, desc: 'Forged from cooling cavern glass.' },
  { id: 'armor_robe',    name: 'Mystic Vestments',  category: 'armor',    slot: 'armor', stats: { def: 4, maxMp: 28, luck: 4 }, desc: 'Woven with silver sigils.' },
  // Rings
  { id: 'ring_copper',   name: 'Copper Band',       category: 'ring',     slot: 'ring', stats: { luck: 4, atk: 2 }, desc: 'A miner’s lucky keepsake.' },
  { id: 'ring_ruby',     name: 'Blood Ruby Ring',   category: 'ring',     slot: 'ring', stats: { atk: 5, critDmg: 18 }, desc: 'Pulses when enemies bleed.' },
  { id: 'ring_sapphire', name: 'Astral Signet',     category: 'ring',     slot: 'ring', stats: { maxMp: 20, critChance: 6 }, desc: 'Cool glass trapping a tiny star.' },
  // Amulets
  { id: 'amulet_bone',   name: 'Carved Bone Charm', category: 'amulet',   slot: 'amulet', stats: { maxHp: 18, def: 2 }, desc: 'Rattles gently near traps.' },
  { id: 'amulet_gold',   name: 'Sunfire Locket',    category: 'amulet',   slot: 'amulet', stats: { maxHp: 25, atk: 4, luck: 6 }, desc: 'Contains embers from the Campfire.' },
  // Artifacts
  { id: 'art_hourglass', name: 'Cracked Hourglass', category: 'artifact', slot: 'artifact', stats: { speed: 6, luck: 8, critChance: 5 }, passive: '+15% EXP gained', desc: 'Sand falls upward when danger nears.' },
  { id: 'art_heart',     name: 'Void Heart',        category: 'artifact', slot: 'artifact', stats: { atk: 9, maxHp: 35, critDmg: 25 }, passive: 'Lifesteal 8% on crits', desc: 'A silent stone that still beats.' },
  { id: 'art_crown_ash', name: 'Crown of the First Flame', category: 'artifact', slot: 'artifact', secret: true, stats: { atk: 16, def: 10, maxHp: 60, luck: 15, critChance: 12 }, passive: '+30% Gold & Burn immune', desc: 'Relic of the Sovereign of Ashes.' },
];

ORD.CONSUMABLES = [
  { id: 'potion_small', name: 'Small Healing Potion', kind: 'consumable', cost: 22, effect: 'heal', value: 45, desc: 'Restores 45 HP.' },
  { id: 'potion_large', name: 'Greater Healing Potion', kind: 'consumable', cost: 55, effect: 'heal', value: 110, desc: 'Restores 110 HP.' },
  { id: 'potion_mana',  name: 'Mystic Mana Vial',     kind: 'consumable', cost: 30, effect: 'mana', value: 40, desc: 'Restores 40 MP.' },
  { id: 'elixir_fury',  name: 'Elixir of Fury',       kind: 'consumable', cost: 45, effect: 'buff', status: 'rage', turns: 3, desc: 'Grants Rage (+40% ATK) for 3 turns.' },
  { id: 'elixir_ward',  name: 'Elixir of Iron',       kind: 'consumable', cost: 45, effect: 'buff', status: 'shield', turns: 3, desc: 'Grants Shield for 3 turns.' },
  { id: 'antidote',     name: 'Purifying Herb',       kind: 'consumable', cost: 25, effect: 'cleanse', desc: 'Cures Poison, Burn, Bleed, Freeze & Curse.' },
  { id: 'bomb_ember',   name: 'Ember Flask',          kind: 'consumable', cost: 40, effect: 'damage', value: 48, status: 'burn', turns: 2, desc: 'Deals 48 fire damage and inflicts Burn.' },
];

ORD.AFFIXES = [
  { name: 'of Power',     stats: { atk: 4 } },
  { name: 'of Iron',      stats: { def: 3 } },
  { name: 'of Vitality',  stats: { maxHp: 22 } },
  { name: 'of Arcana',    stats: { maxMp: 16 } },
  { name: 'of Precision', stats: { critChance: 5 } },
  { name: 'of Ruin',      stats: { critDmg: 20 } },
  { name: 'of Haste',     stats: { speed: 4 } },
  { name: 'of Fortune',   stats: { luck: 6 } },
];

ORD.PASSIVES = [
  'Leech 5% HP on hit',
  '+10% Gold from rooms',
  '+8% Skill power',
  'Start combat shielded',
  '+10% Crit vs bosses',
  'Regen 3 HP per turn',
];

ORD.BLESSINGS = [
  { id: 'b_atk',    name: 'Blessing of Steel',   desc: '+22% Attack',        apply: { atkPct: 0.22 } },
  { id: 'b_def',    name: 'Blessing of Stone',   desc: '+25% Defense',       apply: { defPct: 0.25 } },
  { id: 'b_crit',   name: 'Blessing of Eyes',    desc: '+15% Crit Chance',   apply: { critChance: 15 } },
  { id: 'b_luck',   name: 'Blessing of Fortune', desc: '+18 Luck & Rare Loot', apply: { luck: 18, lootBonus: 0.25 } },
  { id: 'b_regen',  name: 'Blessing of Life',    desc: 'Regen 6% HP per turn', apply: { regenPct: 0.06 } },
  { id: 'b_gold',   name: 'Blessing of Gold',    desc: '+45% Gold rewards',  apply: { goldMult: 0.45 } },
  { id: 'b_loot',   name: 'Blessing of Relics',  desc: '+35% Rare Loot chance', apply: { lootBonus: 0.35 } },
];

ORD.CURSES = [
  { id: 'c_hp',     name: 'Curse of Frailty',    desc: '-18% Max HP',         apply: { hpPct: -0.18 } },
  { id: 'c_enemy',  name: 'Curse of Wrath',      desc: 'Enemies deal +22% dmg', apply: { enemyDmgMult: 0.22 } },
  { id: 'c_heal',   name: 'Curse of Ash',        desc: '-30% Healing received', apply: { healMult: -0.3 } },
  { id: 'c_poison', name: 'Poisoned Room',       desc: 'Poisoned on room entry', apply: { startPoison: true } },
  { id: 'c_gear',   name: 'Cursed Equipment',    desc: '-15% Defense',        apply: { defPct: -0.15 } },
  { id: 'c_gold',   name: 'Curse of Greed',      desc: '-30% Gold rewards',   apply: { goldMult: -0.3 } },
];

ORD.SHRINE_UPGRADES = [
  { id: 'perm_hp',   name: 'Campfire Vitality', desc: '+15 Max HP per rank',     baseCost: 50,  maxRank: 8 },
  { id: 'perm_atk',  name: 'Ember Edge',        desc: '+3 ATK per rank',         baseCost: 60,  maxRank: 8 },
  { id: 'perm_def',  name: 'Stone Bulwark',     desc: '+2 DEF per rank',         baseCost: 55,  maxRank: 8 },
  { id: 'perm_luck', name: 'Golden Omen',       desc: '+5 Luck per rank',        baseCost: 65,  maxRank: 6 },
  { id: 'perm_gold', name: 'Merchant Favor',    desc: '+15% Gold per rank',      baseCost: 70,  maxRank: 5 },
  { id: 'perm_bag',  name: 'Satchel Expansion', desc: '+6 Inventory slots/rank', baseCost: 80,  maxRank: 5 },
];

ORD.EVENTS = [
  {
    id: 'mysterious_merchant',
    title: 'Mysterious Merchant',
    text: 'A cloaked figure crouches beside a lantern of violet glass. "One trade before the room swallows us both."',
    choices: [
      { label: 'Pay 40g for a rare relic box', action: 'buy_relic' },
      { label: 'Trade 20% HP for 75 Gold', action: 'blood_gold' },
      { label: 'Walk away carefully', action: 'leave' },
    ],
  },
  {
    id: 'forgotten_adventurer',
    title: 'Forgotten Adventurer',
    text: 'A dying delver presses a leather satchel toward you. "Take it... I could not leave this room."',
    choices: [
      { label: 'Claim their supplies (Potion + Gold)', action: 'take_supplies' },
      { label: 'Comfort them in their final moment (+EXP & Blessing)', action: 'comfort' },
    ],
  },
  {
    id: 'ancient_statue',
    title: 'Ancient Statue',
    text: 'A kneeling angel of cracked marble weeps silver dust. Its palms are empty.',
    choices: [
      { label: 'Pray for salvation (Full Heal + Blessing)', action: 'pray' },
      { label: 'Offer 30g to awaken its aura (+Random Gear)', action: 'offer_gold' },
      { label: 'Shatter the statue (Huge Gold, risk Curse)', action: 'shatter' },
    ],
  },
  {
    id: 'mysterious_portal',
    title: 'Mysterious Portal',
    text: 'A tear in the dark hums softly. Faintly, you hear embers crackling somewhere far away.',
    choices: [
      { label: 'Reach inside (High risk: Rare Loot or Damage)', action: 'reach_portal' },
      { label: 'Step back and study the runes (+EXP)', action: 'study_portal' },
    ],
  },
  {
    id: 'cursed_treasure',
    title: 'Cursed Treasure',
    text: 'A golden chest sits unguarded inside a chalk circle. Its lid breathes like lungs.',
    choices: [
      { label: 'Break the seal and open it (Epic Loot + Curse)', action: 'open_cursed' },
      { label: 'Take only the loose coins (Safe Gold)', action: 'take_loose' },
    ],
  },
  {
    id: 'unknown_entity',
    title: 'Unknown Entity',
    text: 'Eyes open along the stone wall. "Speak a tribute, wanderer of one room."',
    choices: [
      { label: 'Whisper a secret (Random Blessing or Secret Clue)', action: 'whisper' },
      { label: 'Challenge it immediately (Elite Fight)', action: 'challenge' },
    ],
  },
];

ORD.TRAPS = [
  { id: 'poison_trap', name: 'Poison Dart Trap', desc: 'Hidden brass nozzles hiss emerald venom across the floor!', status: 'poison', dmgPct: 0.14 },
  { id: 'magic_trap',  name: 'Arcane Rune Trap', desc: 'A glowing sigil detonates beneath your boots in violet fire!', status: 'burn', dmgPct: 0.16 },
  { id: 'cursed_floor',name: 'Cursed Floor',     desc: 'Pale hands claw at your ankles, draining warmth and hope!', status: 'curse', dmgPct: 0.12 },
  { id: 'ancient_mech',name: 'Ancient Mechanism',desc: 'A pendulum blade drops from the rafters with a deafening clang!', status: 'bleed', dmgPct: 0.18 },
];

ORD.PUZZLES = [
  {
    id: 'symbols',
    title: 'Ancient Symbols',
    prompt: 'Three carvings glow faintly: "What always runs, yet never walks; has a bed, yet never sleeps?"',
    options: [
      { label: 'A River', correct: true },
      { label: 'A Shadow', correct: false },
      { label: 'A Flame', correct: false },
    ],
  },
  {
    id: 'switches',
    title: 'Magical Switches',
    prompt: 'Three levers stand before a sealed vault: Crimson, Obsidian, and Gold. The plaque reads: "Bow to what survives the ash."',
    options: [
      { label: 'Pull Gold', correct: true },
      { label: 'Pull Crimson', correct: false },
      { label: 'Pull Obsidian', correct: false },
    ],
  },
  {
    id: 'runes',
    title: 'Rune Sequence',
    prompt: 'Complete the engraved sequence: ☽ → ☾ → ☀ → ?',
    options: [
      { label: '★ (Star)', correct: true },
      { label: '☠ (Skull)', correct: false },
      { label: '⚔ (Blade)', correct: false },
    ],
  },
];

ORD.ACHIEVEMENTS = [
  { id: 'first_descent',  name: 'First Descent',       desc: 'Enter a dungeon room for the first time.', secret: false },
  { id: 'first_victory',  name: 'First Victory',       desc: 'Clear your first dungeon room.', secret: false },
  { id: 'treasure_hunter',name: 'Treasure Hunter',     desc: 'Open 5 treasure rooms.', secret: false },
  { id: 'monster_slayer', name: 'Monster Slayer',      desc: 'Defeat 15 enemies.', secret: false },
  { id: 'boss_conqueror', name: 'Boss Conqueror',      desc: 'Defeat a dungeon boss.', secret: false },
  { id: 'legend_collector',name:'Legendary Collector', desc: 'Discover a Legendary or Mythic item.', secret: false },
  { id: 'cursed_survivor',name: 'Cursed Survivor',     desc: 'Win a room while under a Curse.', secret: false },
  { id: 'untouchable',    name: 'Untouchable',         desc: 'Win a combat encounter taking zero damage.', secret: false },
  { id: 'endless_adv',    name: 'Endless Adventurer',  desc: 'Complete 15 total dungeon runs.', secret: false },
  { id: 'void_walker',    name: 'Void Walker',         desc: 'Enter the Void Chamber.', secret: false },
  { id: 'rich_delver',    name: 'Gilded Hoarder',      desc: 'Collect 1,000 total gold.', secret: false },
  { id: 'secret_keeper',  name: 'Ashen Sovereign',     desc: 'Defeat the hidden Sovereign of Ashes.', secret: true },
  { id: 'secret_collector',name:'First Flame Bearer',  desc: 'Claim the Crown of the First Flame.', secret: true },
  { id: 'all_rooms',      name: 'Cartographer of One', desc: 'Discover all 12 room types.', secret: true },
];

ORD.LORE = [
  { id: 'lore_1', title: 'The Single Room', text: 'Long ago, architects forged an impossible hall that folds every corridor into one chamber. Each time the doors shut, the room forgets what it used to be.' },
  { id: 'lore_2', title: 'The Last Campfire', text: 'Outside the stone arch sits a fire that neither rain nor darkness can smother. Travelers wake here with ash on their boots and gold in their palms.' },
  { id: 'lore_3', title: 'The Hollow King', text: 'He offered his entire kingdom for one more hour of rule. The room granted him eternity—within four walls.' },
  { id: 'lore_4', title: 'Whispered Seal', text: 'If you hear embers humming inside a Mythic room, do not flee. The Sovereign of Ashes still watches from behind the dark.' },
  { id: 'lore_5', title: 'The Void Bargain', text: 'Every relic pulled from the dungeon remembers a previous owner. Some relics are still searching for them.' },
];
