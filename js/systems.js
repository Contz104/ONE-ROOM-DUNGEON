/* ============================================================
   ONE ROOM DUNGEON — Core Procedural & Progression Systems
   ============================================================ */
window.ORD = window.ORD || {};

ORD.Systems = (function () {
  function rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function weightedPick(items, weightFn) {
    const total = items.reduce((s, x) => s + Math.max(0, weightFn(x)), 0);
    let r = Math.random() * total;
    for (const item of items) {
      r -= Math.max(0, weightFn(item));
      if (r <= 0) return item;
    }
    return items[items.length - 1];
  }

  function rollRarity(luckBonus = 0, minIndex = 0) {
    const pool = ORD.RARITIES.map((r, i) => {
      if (i < minIndex) return { r, w: 0 };
      const boost = i === 0 ? 1 : 1 + (luckBonus * 0.025 * i);
      return { r, w: r.weight * boost };
    });
    return weightedPick(pool, x => x.w).r;
  }

  function createItemFromTemplate(templateId, rarityId, level = 1) {
    const tpl = ORD.ITEM_TEMPLATES.find(t => t.id === templateId) || ORD.ITEM_TEMPLATES[0];
    const rar = ORD.RARITY_MAP[rarityId] || ORD.RARITIES[0];
    const levelMult = 1 + (level - 1) * 0.1;
    const stats = {};
    for (const [k, v] of Object.entries(tpl.stats || {})) {
      stats[k] = Math.max(1, Math.round(v * rar.mult * levelMult));
    }

    let name = tpl.name;
    let chosenAffix = null;
    if (rar.affixes >= 1) {
      chosenAffix = pick(ORD.AFFIXES);
      name = `${tpl.name} ${chosenAffix.name}`;
      for (const [k, v] of Object.entries(chosenAffix.stats)) {
        stats[k] = (stats[k] || 0) + Math.max(1, Math.round(v * (0.7 + rar.mult * 0.35)));
      }
    }
    for (let i = 1; i < rar.affixes; i++) {
      const extra = pick(ORD.AFFIXES);
      for (const [k, v] of Object.entries(extra.stats)) {
        stats[k] = (stats[k] || 0) + Math.max(1, Math.round(v * 0.6));
      }
    }

    const passive = tpl.passive || (rar.affixes >= 3 ? pick(ORD.PASSIVES) : null);
    const sellValue = Math.max(8, Math.round((14 + level * 6) * rar.mult * rar.mult));

    return {
      uid: uid('itm'),
      templateId: tpl.id,
      kind: 'equipment',
      name,
      category: tpl.category,
      slot: tpl.slot,
      rarity: rar.id,
      rarityColor: rar.color,
      stats,
      passive,
      desc: tpl.desc,
      upgradeLevel: 0,
      sellValue,
      secret: !!tpl.secret,
    };
  }

  function generateLoot(level, luck = 0, minRarityIdx = 0) {
    const nonSecret = ORD.ITEM_TEMPLATES.filter(t => !t.secret);
    const tpl = pick(nonSecret);
    const rar = rollRarity(luck, minRarityIdx);
    return createItemFromTemplate(tpl.id, rar.id, level);
  }

  function getItemEffectiveStats(item) {
    if (!item || !item.stats) return {};
    const mult = 1 + (item.upgradeLevel || 0) * 0.14;
    const out = {};
    for (const [k, v] of Object.entries(item.stats)) {
      out[k] = Math.round(v * mult);
    }
    return out;
  }

  function computePlayerStats(state) {
    const p = state.player;
    const cls = ORD.CLASSES[p.classId] || ORD.CLASSES.warrior;
    const lv = p.level - 1;
    const pu = p.permanentUpgrades || {};

    const s = {
      maxHp: cls.baseStats.maxHp + lv * 14 + (p.bonusStats.maxHp || 0) * 12 + (pu.perm_hp || 0) * 15,
      maxMp: cls.baseStats.maxMp + lv * 6 + (p.bonusStats.maxMp || 0) * 10,
      atk: cls.baseStats.atk + lv * 2.5 + (p.bonusStats.atk || 0) * 2 + (pu.perm_atk || 0) * 3,
      def: cls.baseStats.def + lv * 1.4 + (p.bonusStats.def || 0) * 2 + (pu.perm_def || 0) * 2,
      critChance: cls.baseStats.critChance + (p.bonusStats.critChance || 0) * 2,
      critDmg: cls.baseStats.critDmg,
      speed: cls.baseStats.speed + (p.bonusStats.speed || 0) * 2,
      luck: cls.baseStats.luck + (p.bonusStats.luck || 0) * 3 + (pu.perm_luck || 0) * 5,
      goldMult: 1 + (pu.perm_gold || 0) * 0.15,
      healMult: 1,
      enemyDmgMult: 1,
      regenPct: 0,
      lootBonus: 0,
      expMult: 1,
    };

    // Equipped gear
    for (const item of Object.values(p.equipped || {})) {
      if (!item) continue;
      const es = getItemEffectiveStats(item);
      for (const [k, v] of Object.entries(es)) {
        if (s[k] !== undefined) s[k] += v;
      }
      if (item.passive) {
        if (item.passive.includes('+10% Gold')) s.goldMult += 0.1;
        if (item.passive.includes('+30% Gold')) s.goldMult += 0.3;
        if (item.passive.includes('+15% EXP')) s.expMult += 0.15;
      }
    }

    // Class passive
    if (p.classId === 'warrior') s.maxHp = Math.round(s.maxHp * 1.15);
    if (p.classId === 'rogue') { s.critChance += 12; s.critDmg += 20; }

    // Active blessings / curses
    const mods = [];
    if (p.campBlessing) mods.push(p.campBlessing);
    if (state.run && state.run.blessing) mods.push(state.run.blessing);
    if (state.run && state.run.curse) mods.push(state.run.curse);

    let atkPct = 0, defPct = 0, hpPct = 0;
    for (const m of mods) {
      const a = m.apply || {};
      if (a.atkPct) atkPct += a.atkPct;
      if (a.defPct) defPct += a.defPct;
      if (a.hpPct) hpPct += a.hpPct;
      if (a.critChance) s.critChance += a.critChance;
      if (a.luck) s.luck += a.luck;
      if (a.goldMult) s.goldMult += a.goldMult;
      if (a.healMult) s.healMult += a.healMult;
      if (a.enemyDmgMult) s.enemyDmgMult += a.enemyDmgMult;
      if (a.regenPct) s.regenPct += a.regenPct;
      if (a.lootBonus) s.lootBonus += a.lootBonus;
    }

    s.maxHp = Math.max(30, Math.round(s.maxHp * (1 + hpPct)));
    s.atk = Math.max(5, Math.round(s.atk * (1 + atkPct)));
    s.def = Math.max(0, Math.round(s.def * (1 + defPct)));
    s.critChance = Math.max(1, Math.min(95, Math.round(s.critChance)));
    s.maxMp = Math.round(s.maxMp);
    s.goldMult = Math.max(0.3, s.goldMult);
    s.healMult = Math.max(0.3, s.healMult);
    return s;
  }

  function getBagCapacity(state) {
    return state.player.bagCapacity + (state.player.permanentUpgrades.perm_bag || 0) * 6;
  }

  function discover(state, category, id) {
    if (!id) return false;
    const arr = state.codex[category];
    if (!arr || arr.includes(id)) return false;
    arr.push(id);
    return true;
  }

  function unlockAchievement(state, id) {
    if (state.achievements.includes(id)) return null;
    const ach = ORD.ACHIEVEMENTS.find(a => a.id === id);
    if (!ach) return null;
    state.achievements.push(id);
    return ach;
  }

  function checkAchievements(state) {
    const unlocked = [];
    const st = state.stats;
    const tryUnlock = (id, cond) => {
      if (cond) {
        const a = unlockAchievement(state, id);
        if (a) unlocked.push(a);
      }
    };
    tryUnlock('first_descent', st.totalRuns >= 1);
    tryUnlock('first_victory', st.successfulRuns >= 1);
    tryUnlock('treasure_hunter', st.treasureRooms >= 5);
    tryUnlock('monster_slayer', st.enemiesDefeated >= 15);
    tryUnlock('boss_conqueror', st.bossesDefeated >= 1);
    tryUnlock('endless_adv', st.totalRuns >= 15);
    tryUnlock('rich_delver', st.goldCollected >= 1000);
    tryUnlock('void_walker', state.codex.rooms.includes('void_chamber'));
    tryUnlock('all_rooms', state.codex.rooms.length >= ORD.ROOM_TYPES.length);
    return unlocked;
  }

  function spawnEnemy(template, playerLevel, roomRarityMult) {
    const scale = 1 + (playerLevel - 1) * 0.16;
    const rScale = 0.92 + roomRarityMult * 0.14;
    const hp = Math.round(template.hp * scale * rScale);
    return {
      ...template,
      maxHp: hp,
      hp,
      atk: Math.round(template.atk * scale * rScale),
      def: Math.round(template.def * (1 + (playerLevel - 1) * 0.08)),
      exp: Math.round(template.exp * scale),
      goldMin: Math.round(template.gold[0] * scale * rScale),
      goldMax: Math.round(template.gold[1] * scale * rScale),
      statuses: {},
      phaseTriggered: false,
      intent: null,
    };
  }

  function rollEnemyIntent(enemy) {
    const r = Math.random();
    if (enemy.statuses.stun) {
      enemy.intent = { type: 'stunned', label: 'Stunned (Skips turn)' };
      return enemy.intent;
    }
    if (r < 0.52) {
      enemy.intent = { type: 'attack', label: `Attack (~${enemy.atk} dmg)` };
    } else if (r < 0.72) {
      enemy.intent = { type: 'heavy', label: `Heavy Strike (~${Math.round(enemy.atk * 1.45)} dmg)` };
    } else if (r < 0.85) {
      enemy.intent = { type: 'defend', label: 'Defensive Stance (+Shield)' };
    } else {
      enemy.intent = { type: 'skill', label: `${enemy.skill} (${enemy.skillType.toUpperCase()})` };
    }
    return enemy.intent;
  }

  // Generate EXACTLY ONE ROOM for a dungeon run
  function generateRoomRun(state) {
    const stats = computePlayerStats(state);
    const room = pick(ORD.ROOM_TYPES);
    const rarity = rollRarity(stats.luck * 0.8, 0);
    const rarityIndex = ORD.RARITIES.findIndex(r => r.id === rarity.id);

    // Weighted Encounter Types
    const encounterPool = [
      { id: 'combat',   w: 44 },
      { id: 'treasure', w: 16 },
      { id: 'event',    w: 15 },
      { id: 'trap',     w: 10 },
      { id: 'puzzle',   w: 9 },
      { id: 'special',  w: 6 },
    ];
    const encType = weightedPick(encounterPool, x => x.w).id;

    let blessing = null;
    let curse = null;
    if (rarityIndex >= 1 && Math.random() < 0.45) blessing = pick(ORD.BLESSINGS);
    if (rarityIndex >= 2 && Math.random() < 0.48) curse = pick(ORD.CURSES);

    const run = {
      room,
      rarity,
      rarityIndex,
      blessing,
      curse,
      encounter: null,
      enemy: null,
      resolved: false,
      depthBonus: 0, // Allows "Risk Deeper Inside Room" after clearing
      damageTaken: 0,
      turn: 1,
      playerStatuses: {},
      playerDefending: false,
      cooldowns: {},
      log: [],
    };

    if (encType === 'combat') {
      const secretBossRoll = rarity.id === 'mythic' && Math.random() < 0.45;
      let tpl;
      if (secretBossRoll) {
        tpl = ORD.ENEMIES.find(e => e.id === 'sovereign_of_ashes');
        run.isSecretBoss = true;
      } else {
        const tierRoll = Math.random();
        const bossChance = state.player.level >= 2 ? 0.14 + rarityIndex * 0.05 : 0.06;
        const eliteChance = 0.25 + rarityIndex * 0.06;
        if (tierRoll < bossChance) {
          tpl = pick(ORD.ENEMIES.filter(e => e.tier === 'boss' && !e.secret));
        } else if (tierRoll < bossChance + eliteChance) {
          tpl = pick(ORD.ENEMIES.filter(e => e.tier === 'elite'));
        } else {
          tpl = pick(ORD.ENEMIES.filter(e => e.tier === 'normal'));
        }
      }
      run.enemy = spawnEnemy(tpl, state.player.level, rarity.mult);
      rollEnemyIntent(run.enemy);
      run.encounter = { type: 'combat', title: tpl.name };
    } else if (encType === 'treasure') {
      run.encounter = { type: 'treasure', title: 'Hidden Treasure Vault', opened: false };
    } else if (encType === 'trap') {
      run.encounter = { type: 'trap', title: 'Dangerous Mechanism', trap: pick(ORD.TRAPS), triggered: false };
    } else if (encType === 'event') {
      run.encounter = { type: 'event', title: 'Strange Encounter', event: pick(ORD.EVENTS), done: false };
    } else if (encType === 'puzzle') {
      run.encounter = { type: 'puzzle', title: 'Ancient Puzzle', puzzle: pick(ORD.PUZZLES), solved: false };
    } else {
      const specials = [
        { id: 'double_treasure', title: 'Double Treasure!', desc: 'Two gilded chests shimmer inside the chamber.' },
        { id: 'cursed_room',     title: 'Cursed Chamber', desc: 'A heavy hex descends, yet promises richer gold.' },
        { id: 'random_blessing', title: 'Font of Grace', desc: 'A pale beam of light restores your spirit.' },
        { id: 'catastrophe',     title: 'Sudden Catastrophe', desc: 'Stones rain from above! Survive and claim salvage.' },
      ];
      run.encounter = { type: 'special', special: pick(specials), done: false };
    }

    return run;
  }

  function refreshShops(state) {
    if (state.shopStock.refreshedAtRun === state.stats.totalRuns && state.shopStock.blacksmith.length > 0) return;
    const lv = state.player.level;
    const bs = [];
    for (let i = 0; i < 4; i++) {
      const item = generateLoot(lv, 6, i === 3 ? 2 : 0);
      item.buyPrice = Math.max(25, item.sellValue * 3);
      bs.push(item);
    }
    const merch = ORD.CONSUMABLES.map(c => ({ ...c }));
    const mystery = generateLoot(lv, 12, 1);
    mystery.buyPrice = Math.max(40, mystery.sellValue * 2 + 20);
    state.shopStock = { blacksmith: bs, merchant: merch, mysteryItem: mystery, refreshedAtRun: state.stats.totalRuns };
  }

  return {
    rand, pick, uid, rollRarity, createItemFromTemplate, generateLoot,
    getItemEffectiveStats, computePlayerStats, getBagCapacity,
    discover, unlockAchievement, checkAchievements,
    spawnEnemy, rollEnemyIntent, generateRoomRun, refreshShops,
  };
})();
