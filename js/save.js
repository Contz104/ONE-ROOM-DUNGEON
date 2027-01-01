/* ============================================================
   ONE ROOM DUNGEON — Save & State Persistence System
   LocalStorage with version management, migration & safety guards.
   ============================================================ */
window.ORD = window.ORD || {};

ORD.Save = (function () {
  const KEY = 'one_room_dungeon_save_v1';
  const SAVE_VERSION = 1;

  function defaultSettings() {
    return {
      masterVolume: 0.7,
      musicVolume: 0.4,
      sfxVolume: 0.75,
      muted: false,
      animations: true,
      screenShake: true,
      showDamageNumbers: true,
      showCombatLog: true,
      reducedMotion: false,
    };
  }

  function defaultStats() {
    return {
      totalRuns: 0,
      successfulRuns: 0,
      failedRuns: 0,
      enemiesDefeated: 0,
      bossesDefeated: 0,
      treasureRooms: 0,
      goldCollected: 0,
      damageDealt: 0,
      damageReceived: 0,
      rareItemsFound: 0,
      highestLevel: 1,
    };
  }

  function defaultCodex() {
    return {
      rooms: [],
      enemies: [],
      bosses: [],
      items: [],
      lore: ['lore_1', 'lore_2'],
      secrets: [],
    };
  }

  function createNewState(classId, name) {
    const cls = ORD.CLASSES[classId] || ORD.CLASSES.warrior;
    const starterWeapon = ORD.Systems ? ORD.Systems.createItemFromTemplate('sword_rusty', 'common', 1) : null;
    const starterArmor = ORD.Systems ? ORD.Systems.createItemFromTemplate('armor_leather', 'common', 1) : null;
    const starterPotion = { ...ORD.CONSUMABLES.find(c => c.id === 'potion_small'), uid: 'pot_start_1', qty: 2 };

    const state = {
      version: SAVE_VERSION,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      player: {
        name: (name || 'Wanderer').trim().slice(0, 18) || 'Wanderer',
        classId: cls.id,
        level: 1,
        exp: 0,
        expToNext: 80,
        attrPoints: 0,
        bonusStats: { maxHp: 0, maxMp: 0, atk: 0, def: 0, critChance: 0, speed: 0, luck: 0 },
        hp: cls.baseStats.maxHp,
        mp: cls.baseStats.maxMp,
        gold: 60,
        bagCapacity: 18,
        skillLevels: Object.fromEntries(cls.skills.map(s => [s.id, 1])),
        equipped: {
          weapon: starterWeapon,
          offhand: null,
          helmet: null,
          armor: starterArmor,
          ring: null,
          amulet: null,
          artifact: null,
        },
        inventory: [starterPotion],
        materials: { emberShard: 0, voidDust: 0 },
        permanentUpgrades: {
          perm_hp: 0,
          perm_atk: 0,
          perm_def: 0,
          perm_luck: 0,
          perm_gold: 0,
          perm_bag: 0,
        },
        campBlessing: null,
      },
      achievements: [],
      codex: defaultCodex(),
      stats: defaultStats(),
      settings: defaultSettings(),
      shopStock: { blacksmith: [], merchant: [], refreshedAtRun: -1 },
      run: null,
    };

    if (starterWeapon) state.codex.items.push(starterWeapon.templateId);
    if (starterArmor) state.codex.items.push(starterArmor.templateId);
    return state;
  }

  function hasSave() {
    try {
      return !!localStorage.getItem(KEY);
    } catch {
      return false;
    }
  }

  function migrate(raw) {
    if (!raw || typeof raw !== 'object' || !raw.player) return null;
    raw.version = SAVE_VERSION;
    raw.settings = { ...defaultSettings(), ...(raw.settings || {}) };
    raw.stats = { ...defaultStats(), ...(raw.stats || {}) };
    raw.codex = { ...defaultCodex(), ...(raw.codex || {}) };
    raw.achievements = Array.isArray(raw.achievements) ? raw.achievements : [];
    raw.player.bonusStats = { maxHp: 0, maxMp: 0, atk: 0, def: 0, critChance: 0, speed: 0, luck: 0, ...(raw.player.bonusStats || {}) };
    raw.player.permanentUpgrades = { perm_hp: 0, perm_atk: 0, perm_def: 0, perm_luck: 0, perm_gold: 0, perm_bag: 0, ...(raw.player.permanentUpgrades || {}) };
    raw.player.equipped = { weapon: null, offhand: null, helmet: null, armor: null, ring: null, amulet: null, artifact: null, ...(raw.player.equipped || {}) };
    raw.player.inventory = Array.isArray(raw.player.inventory) ? raw.player.inventory : [];
    raw.shopStock = raw.shopStock || { blacksmith: [], merchant: [], refreshedAtRun: -1 };
    raw.run = null; // Never restore broken mid-frame run state; keep player safe at hub
    return raw;
  }

  function load() {
    try {
      const str = localStorage.getItem(KEY);
      if (!str) return null;
      return migrate(JSON.parse(str));
    } catch (e) {
      console.warn('Save load failed, guarding against corruption:', e);
      return null;
    }
  }

  function save(state) {
    if (!state) return false;
    try {
      const copy = { ...state, updatedAt: Date.now(), run: null };
      localStorage.setItem(KEY, JSON.stringify(copy));
      return true;
    } catch (e) {
      console.warn('Save failed:', e);
      return false;
    }
  }

  function clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }

  return { KEY, SAVE_VERSION, defaultSettings, createNewState, hasSave, load, save, clear };
})();
