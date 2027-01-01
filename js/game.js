/* ============================================================
   ONE ROOM DUNGEON — Main Game Controller & Combat Engine
   ============================================================ */
window.ORD = window.ORD || {};
ORD.State = null;
ORD.Screen = 'menu';

ORD.Game = (function () {
  function log(text, kind = 'system') {
    if (!ORD.State || !ORD.State.run) return;
    ORD.State.run.log.push({ text, kind });
    if (ORD.State.run.log.length > 60) ORD.State.run.log.shift();
  }

  function save() {
    if (ORD.State) ORD.Save.save(ORD.State);
  }

  function checkAchAndNotify() {
    const unlocked = ORD.Systems.checkAchievements(ORD.State);
    unlocked.forEach(a => {
      ORD.Audio.play(a.secret ? 'secret' : 'levelup');
      ORD.UI.toast(`Achievement Unlocked: ${a.name}!`, a.secret ? 'secret' : 'good');
    });
  }

  function ensureStateLoaded() {
    if (!ORD.State) {
      ORD.State = ORD.Save.load();
    }
  }

  function continueGame() {
    const loaded = ORD.Save.load();
    if (!loaded) {
      ORD.UI.toast('No valid save found. Start a new game!', 'bad');
      return;
    }
    ORD.State = loaded;
    ORD.UI.applySettings();
    ORD.UI.renderHub();
  }

  function startNewGame(classId, name) {
    ORD.State = ORD.Save.createNewState(classId, name);
    ORD.UI.applySettings();
    save();
    ORD.UI.toast(`Welcome to The Last Campfire, ${ORD.State.player.name}!`, 'good');
    ORD.UI.renderHub();
  }

  function grantExp(amount) {
    const p = ORD.State.player;
    const stats = ORD.Systems.computePlayerStats(ORD.State);
    const total = Math.max(1, Math.round(amount * stats.expMult));
    p.exp += total;
    log(`Gained +${total} EXP.`, 'loot');
    while (p.exp >= p.expToNext) {
      p.exp -= p.expToNext;
      p.level += 1;
      p.expToNext = Math.round(p.expToNext * 1.38);
      p.attrPoints += 2;
      const newStats = ORD.Systems.computePlayerStats(ORD.State);
      p.hp = newStats.maxHp;
      p.mp = newStats.maxMp;
      if (p.level > ORD.State.stats.highestLevel) ORD.State.stats.highestLevel = p.level;
      ORD.Audio.play('levelup');
      ORD.UI.toast(`LEVEL UP! You reached Level ${p.level} (+2 Attribute Points)!`, 'good');
      log(`★ LEVEL UP! Now Level ${p.level}.`, 'crit');
    }
  }

  function grantGold(rawAmount) {
    const stats = ORD.Systems.computePlayerStats(ORD.State);
    const amt = Math.max(1, Math.round(rawAmount * stats.goldMult));
    ORD.State.player.gold += amt;
    ORD.State.stats.goldCollected += amt;
    ORD.Audio.play('coin');
    log(`Found +${amt} Gold.`, 'loot');
    return amt;
  }

  function addItemToInventory(item) {
    const st = ORD.State;
    const p = st.player;
    if (item.kind === 'consumable') {
      const existing = p.inventory.find(i => i.kind === 'consumable' && i.id === item.id);
      if (existing) {
        existing.qty = (existing.qty || 1) + (item.qty || 1);
        return true;
      }
    }
    const cap = ORD.Systems.getBagCapacity(st);
    if (p.inventory.length >= cap) {
      const sold = item.sellValue || Math.round((item.cost || 10) * 0.5);
      p.gold += sold;
      log(`Bag full! Auto-sold ${item.name} for ${sold}g.`, 'warn');
      ORD.UI.toast(`Bag full — auto-sold ${item.name} (+${sold}g)`, 'bad');
      return false;
    }
    p.inventory.push(item);
    if (item.kind === 'equipment') {
      ORD.Systems.discover(st, 'items', item.templateId);
      if (['rare', 'epic', 'legendary', 'mythic'].includes(item.rarity)) st.stats.rareItemsFound++;
      if (['legendary', 'mythic'].includes(item.rarity)) {
        const ach = ORD.Systems.unlockAchievement(st, 'legend_collector');
        if (ach) ORD.UI.toast(`Achievement: ${ach.name}!`, 'good');
      }
      if (item.secret) {
        const ach = ORD.Systems.unlockAchievement(st, 'secret_collector');
        if (ach) ORD.UI.toast(`SECRET: ${ach.name}!`, 'secret');
      }
    }
    return true;
  }

  function addStatus(targetObj, name, turns) {
    if (!name || turns <= 0) return;
    targetObj[name] = Math.max(targetObj[name] || 0, turns);
  }

  /* ----------------------------------------------------------
     ENTER ONE ROOM DUNGEON
     ---------------------------------------------------------- */
  function enterDungeon() {
    const st = ORD.State;
    st.stats.totalRuns += 1;
    const run = ORD.Systems.generateRoomRun(st);
    st.run = run;
    ORD.Systems.discover(st, 'rooms', run.room.id);
    if (run.curse && run.curse.apply.startPoison) {
      addStatus(run.playerStatuses, 'poison', 3);
    }
    if (run.enemy) {
      ORD.Systems.discover(st, run.enemy.tier === 'boss' ? 'bosses' : 'enemies', run.enemy.id);
      if (run.enemy.tier === 'boss') {
        ORD.Audio.startAmbience('boss');
        ORD.Audio.play('boss');
      } else {
        ORD.Audio.startAmbience('dungeon');
      }
      log(`You entered ${run.room.name} (${run.rarity.name}) — ${run.enemy.name} awaits!`, 'system');
    } else {
      ORD.Audio.startAmbience('dungeon');
      log(`You entered ${run.room.name} (${run.rarity.name}).`, 'system');
    }
    if (run.blessing) log(`Blessing active: ${run.blessing.name} (${run.blessing.desc})`, 'loot');
    if (run.curse) log(`Curse active: ${run.curse.name} (${run.curse.desc})`, 'warn');
    checkAchAndNotify();
    save();
    ORD.UI.renderDungeon();
  }

  /* ----------------------------------------------------------
     TURN-BASED COMBAT ENGINE
     ---------------------------------------------------------- */
  function tickPlayerStartOfTurn() {
    const st = ORD.State;
    const run = st.run;
    const p = st.player;
    const stats = ORD.Systems.computePlayerStats(st);
    run.playerDefending = false;

    // Cooldowns
    for (const k of Object.keys(run.cooldowns)) {
      if (run.cooldowns[k] > 0) run.cooldowns[k]--;
    }

    // Class passive MP regen (Mage)
    if (p.classId === 'mage') p.mp = Math.min(stats.maxMp, p.mp + 4);
    else p.mp = Math.min(stats.maxMp, p.mp + 2);

    // Regen status or blessing
    let heal = 0;
    if (run.playerStatuses.regen) heal += Math.round(stats.maxHp * 0.08);
    if (stats.regenPct) heal += Math.round(stats.maxHp * stats.regenPct);
    if (heal > 0) {
      const h = Math.round(heal * stats.healMult);
      p.hp = Math.min(stats.maxHp, p.hp + h);
      log(`Regeneration restores +${h} HP.`, 'loot');
    }

    // Negative DoTs
    ['poison', 'burn', 'bleed'].forEach(stName => {
      if (run.playerStatuses[stName] > 0) {
        if (stName === 'burn' && p.equipped.artifact && p.equipped.artifact.templateId === 'art_crown_ash') return;
        const dmg = Math.max(2, Math.round(stats.maxHp * (stName === 'burn' ? 0.07 : 0.05)));
        p.hp = Math.max(0, p.hp - dmg);
        run.damageTaken += dmg;
        ORD.State.stats.damageReceived += dmg;
        ORD.Canvas.addFloater(`-${dmg}`, 'hero', '#FF7B54');
        log(`${stName.toUpperCase()} deals ${dmg} damage to you.`, 'enemy');
      }
    });

    // Decrement player statuses
    for (const k of Object.keys(run.playerStatuses)) {
      if (run.playerStatuses[k] > 0) run.playerStatuses[k]--;
    }
  }

  function tickEnemyStatuses() {
    const enemy = ORD.State.run.enemy;
    if (!enemy || enemy.hp <= 0) return false;
    ['poison', 'burn', 'bleed', 'curse'].forEach(stName => {
      if (enemy.statuses[stName] > 0) {
        const dmg = Math.max(3, Math.round(enemy.maxHp * (stName === 'burn' ? 0.07 : 0.055)));
        enemy.hp = Math.max(0, enemy.hp - dmg);
        ORD.State.stats.damageDealt += dmg;
        ORD.Canvas.addFloater(`-${dmg}`, 'enemy', '#7EE065');
        log(`${enemy.name} takes ${dmg} ${stName} damage.`, 'player');
      }
    });
    for (const k of Object.keys(enemy.statuses)) {
      if (k !== 'stun' && enemy.statuses[k] > 0) enemy.statuses[k]--;
    }
    return enemy.hp <= 0;
  }

  function calcDamage(rawAtk, targetDef, critChance, critDmg, ignoreDef = false) {
    const effDef = ignoreDef ? 0 : targetDef;
    const base = Math.max(2, rawAtk - effDef * 0.55) * (0.9 + Math.random() * 0.2);
    const isCrit = Math.random() * 100 < critChance;
    return { dmg: Math.max(1, Math.round(isCrit ? base * (critDmg / 100) : base)), isCrit };
  }

  function handleEnemyDefeated() {
    const st = ORD.State;
    const run = st.run;
    const e = run.enemy;
    st.stats.enemiesDefeated += 1;
    if (e.tier === 'boss') st.stats.bossesDefeated += 1;

    ORD.Audio.play('victory');
    ORD.Canvas.spawnBurst('enemy', '#E2C77E', 18);
    log(`★ ${e.name} defeated!`, 'crit');

    const gold = ORD.Systems.rand(e.goldMin, e.goldMax) * (run.depthBonus + 1);
    grantGold(gold);
    grantExp(e.exp * (run.depthBonus + 1));

    // Loot drop
    const stats = ORD.Systems.computePlayerStats(st);
    const dropChance = e.tier === 'boss' ? 1.0 : e.tier === 'elite' ? 0.85 : 0.55;
    if (Math.random() < dropChance) {
      let item;
      if (e.id === 'sovereign_of_ashes') {
        item = ORD.Systems.createItemFromTemplate('art_crown_ash', 'mythic', st.player.level);
        ORD.Systems.unlockAchievement(st, 'secret_keeper');
        ORD.UI.toast('SECRET ENDING UNLOCKED: The First Flame remembers you!', 'secret');
      } else {
        const minRar = e.tier === 'boss' ? 2 : e.tier === 'elite' ? 1 : 0;
        item = ORD.Systems.generateLoot(st.player.level, stats.luck + stats.lootBonus * 30, minRar);
      }
      addItemToInventory(item);
      log(`Looted: ${item.name} (${item.rarity})!`, 'loot');
      ORD.UI.toast(`Looted: ${item.name}`, 'good');
    }

    if (run.damageTaken === 0) {
      const a = ORD.Systems.unlockAchievement(st, 'untouchable');
      if (a) ORD.UI.toast(`Achievement: ${a.name}!`, 'good');
    }
    if (run.curse) {
      const a = ORD.Systems.unlockAchievement(st, 'cursed_survivor');
      if (a) ORD.UI.toast(`Achievement: ${a.name}!`, 'good');
    }

    // Secret lore chance
    if (Math.random() < 0.25) {
      const lockedLore = ORD.LORE.filter(l => !st.codex.lore.includes(l.id));
      if (lockedLore.length) {
        const picked = ORD.Systems.pick(lockedLore);
        ORD.Systems.discover(st, 'lore', picked.id);
        ORD.UI.toast(`Discovered Lore: ${picked.title}`, 'secret');
      }
    }

    run.resolved = true;
    checkAchAndNotify();
    save();
    ORD.UI.renderDungeon();
  }

  function handlePlayerDefeated() {
    const st = ORD.State;
    st.stats.failedRuns += 1;
    ORD.Audio.play('defeat');
    const loss = Math.min(st.player.gold, Math.round(st.player.gold * 0.2));
    st.player.gold -= loss;
    const stats = ORD.Systems.computePlayerStats(st);
    st.player.hp = Math.round(stats.maxHp * 0.6);
    st.player.mp = stats.maxMp;
    const roomName = st.run ? st.run.room.name : 'the dungeon';
    st.run = null;
    save();
    const goHub = () => {
      if (ORD.Screen !== 'hub') ORD.UI.renderHub();
    };
    ORD.UI.renderHub();
    ORD.UI.openModal(
      'FALLEN IN THE ROOM',
      `<p style="font-size:20px;color:#F59A9A;margin-bottom:10px;">You fell inside ${roomName}.</p>
       <p>The Last Campfire pulls your spirit back from the dark. You lose <strong>${loss} Gold</strong>, but keep your equipment, levels, and Codex discoveries.</p>`,
      `<button class="pixel-btn primary" id="defeat-ok">Wake at Campfire</button>`,
      'narrow',
      goHub
    );
    document.getElementById('defeat-ok').onclick = () => { ORD.UI.closeModal(); };
  }

  function enemyTurn() {
    const st = ORD.State;
    const run = st.run;
    const p = st.player;
    const e = run.enemy;
    if (!e || e.hp <= 0) return;

    if (tickEnemyStatuses()) return handleEnemyDefeated();

    // Boss mid-phase mechanic
    if (e.tier === 'boss' && !e.phaseTriggered && e.hp <= e.maxHp * 0.5) {
      e.phaseTriggered = true;
      addStatus(e.statuses, 'shield', 2);
      log(`⚠ ${e.name} enters Phase II — ${e.mechanic}`, 'warn');
    }

    if (e.statuses.stun > 0) {
      e.statuses.stun--;
      log(`${e.name} is stunned and skips its turn!`, 'player');
      ORD.Systems.rollEnemyIntent(e);
      run.turn++;
      tickPlayerStartOfTurn();
      if (p.hp <= 0) return handlePlayerDefeated();
      ORD.UI.renderDungeon();
      return;
    }

    const stats = ORD.Systems.computePlayerStats(st);
    const intent = e.intent || ORD.Systems.rollEnemyIntent(e);
    let rawAtk = e.atk * stats.enemyDmgMult;
    if (intent.type === 'defend') {
      addStatus(e.statuses, 'shield', 2);
      log(`${e.name} raises a defensive stance.`, 'enemy');
    } else {
      if (intent.type === 'heavy') rawAtk *= 1.45;
      if (intent.type === 'skill') rawAtk *= 1.25;
      let { dmg } = calcDamage(rawAtk, stats.def, e.skillType === 'crit' ? 28 : 8, 150);
      if (run.playerDefending || run.playerStatuses.shield) dmg = Math.max(1, Math.round(dmg * 0.52));
      if (p.classId === 'warrior' && p.hp <= stats.maxHp * 0.4) dmg = Math.round(dmg * 0.9);
      if (p.classId === 'paladin' && (run.playerDefending || run.playerStatuses.shield)) {
        p.hp = Math.min(stats.maxHp, p.hp + Math.round(stats.maxHp * 0.04));
      }

      p.hp = Math.max(0, p.hp - dmg);
      run.damageTaken += dmg;
      st.stats.damageReceived += dmg;
      ORD.Audio.play('hurt');
      ORD.Canvas.triggerEnemyAttack();
      ORD.Canvas.addFloater(`-${dmg}`, 'hero', '#FF4D6D');
      ORD.UI.triggerShake();
      log(`${e.name} uses ${intent.type === 'skill' ? e.skill : intent.type} for ${dmg} damage!`, 'enemy');

      if (intent.type === 'skill') {
        if (['poison', 'burn', 'bleed', 'curse', 'freeze'].includes(e.skillType)) {
          addStatus(run.playerStatuses, e.skillType, 3);
          log(`You are afflicted with ${e.skillType.toUpperCase()}!`, 'warn');
        } else if (e.skillType === 'drain') {
          const healAmt = Math.round(dmg * 0.45);
          e.hp = Math.min(e.maxHp, e.hp + healAmt);
          log(`${e.name} drains +${healAmt} HP!`, 'enemy');
        }
      }
    }

    if (p.hp <= 0) return handlePlayerDefeated();
    ORD.Systems.rollEnemyIntent(e);
    run.turn++;
    tickPlayerStartOfTurn();
    if (p.hp <= 0) return handlePlayerDefeated();
    ORD.UI.renderDungeon();
  }

  function playerAction(action) {
    const st = ORD.State;
    const run = st.run;
    const p = st.player;
    const e = run.enemy;
    if (!run || !e || e.hp <= 0) return;
    const stats = ORD.Systems.computePlayerStats(st);
    const atkMult = run.playerStatuses.rage ? 1.4 : 1.0;

    if (action === 'flee') {
      const chance = 0.55 + (stats.speed - 10) * 0.02;
      if (Math.random() < chance) {
        ORD.Audio.play('click');
        st.run = null;
        save();
        ORD.UI.toast('You escaped back to The Last Campfire.', 'info');
        ORD.UI.renderHub();
      } else {
        log('Failed to flee!', 'warn');
        enemyTurn();
      }
      return;
    }

    if (action === 'defend') {
      ORD.Audio.play('defend');
      run.playerDefending = true;
      p.mp = Math.min(stats.maxMp, p.mp + 6);
      log('You brace behind your guard (+6 MP, halve next hit).', 'player');
      return enemyTurn();
    }

    const mult = action === 'heavy' ? 1.5 : 1.0;
    const critMod = action === 'heavy' ? -4 : 0;
    let { dmg, isCrit } = calcDamage(stats.atk * mult * atkMult, e.def, stats.critChance + critMod, stats.critDmg);
    if (e.statuses.shield) dmg = Math.max(1, Math.round(dmg * 0.6));

    e.hp = Math.max(0, e.hp - dmg);
    st.stats.damageDealt += dmg;
    ORD.Audio.play(isCrit ? 'crit' : action === 'heavy' ? 'heavy' : 'attack');
    ORD.Canvas.triggerHeroAttack();
    ORD.Canvas.spawnBurst('enemy', isCrit ? '#FFE169' : '#D13A3A', isCrit ? 14 : 8);
    ORD.Canvas.addFloater(isCrit ? `CRIT ${dmg}!` : `-${dmg}`, 'enemy', isCrit ? '#FFE169' : '#FFFFFF');
    if (isCrit) ORD.UI.triggerShake();

    if (isCrit && p.equipped.artifact && p.equipped.artifact.templateId === 'art_heart') {
      p.hp = Math.min(stats.maxHp, p.hp + Math.max(1, Math.round(dmg * 0.08)));
    }
    log(`You strike for ${dmg} damage${isCrit ? ' (CRITICAL!)' : ''}!`, isCrit ? 'crit' : 'player');

    if (e.hp <= 0) return handleEnemyDefeated();
    enemyTurn();
  }

  function playerUseSkill(skillId) {
    const st = ORD.State;
    const run = st.run;
    const p = st.player;
    const cls = ORD.CLASSES[p.classId];
    const sk = cls.skills.find(s => s.id === skillId);
    if (!sk || p.mp < sk.mp || (run.cooldowns[skillId] || 0) > 0) return;

    const stats = ORD.Systems.computePlayerStats(st);
    const lvBonus = 1 + ((p.skillLevels[skillId] || 1) - 1) * 0.14;
    const mageBonus = p.classId === 'mage' ? 1.25 : 1.0;
    p.mp -= sk.mp;
    run.cooldowns[skillId] = sk.cd;
    ORD.Audio.play('skill');
    ORD.Canvas.triggerHeroCast();

    if (sk.type === 'heal') {
      const h = Math.round(stats.maxHp * sk.healPct * lvBonus * stats.healMult);
      p.hp = Math.min(stats.maxHp, p.hp + h);
      if (sk.status) addStatus(run.playerStatuses, sk.status, sk.statusTurns);
      ORD.Audio.play('heal');
      ORD.Canvas.addFloater(`+${h}`, 'hero', '#6EF2B6');
      log(`${sk.name} restores +${h} HP!`, 'loot');
    } else if (sk.type === 'buff') {
      addStatus(run.playerStatuses, sk.status, sk.statusTurns);
      if (sk.healPct) {
        const h = Math.round(stats.maxHp * sk.healPct * stats.healMult);
        p.hp = Math.min(stats.maxHp, p.hp + h);
      }
      log(`${sk.name} activated!`, 'system');
    } else {
      const e = run.enemy;
      let { dmg, isCrit } = calcDamage(
        stats.atk * sk.mult * lvBonus * mageBonus,
        e.def,
        stats.critChance + (sk.bonusCrit || 0),
        stats.critDmg,
        !!sk.ignoreDef
      );
      if (e.statuses.shield) dmg = Math.max(1, Math.round(dmg * 0.6));
      e.hp = Math.max(0, e.hp - dmg);
      st.stats.damageDealt += dmg;
      ORD.Canvas.addFloater(`${dmg}!`, 'enemy', '#C77DFF');
      ORD.Canvas.spawnBurst('enemy', '#9D4EDD', 14);
      log(`${sk.name} hits for ${dmg}${isCrit ? ' (CRIT!)' : ''}!`, isCrit ? 'crit' : 'player');
      if (sk.status) {
        addStatus(e.statuses, sk.status, sk.statusTurns);
        log(`${e.name} is afflicted with ${sk.status.toUpperCase()}!`, 'system');
      }
      if (sk.type === 'lifesteal') {
        const h = Math.max(2, Math.round(dmg * sk.healPct * stats.healMult));
        p.hp = Math.min(stats.maxHp, p.hp + h);
        ORD.Canvas.addFloater(`+${h}`, 'hero', '#6EF2B6');
      }
      if (e.hp <= 0) return handleEnemyDefeated();
    }
    enemyTurn();
  }

  function playerUseItem(uid) {
    const st = ORD.State;
    const p = st.player;
    const idx = p.inventory.findIndex(i => i.uid === uid && i.kind === 'consumable');
    if (idx === -1) return false;
    const item = p.inventory[idx];
    const stats = ORD.Systems.computePlayerStats(st);

    if (item.effect === 'heal') {
      const h = Math.round(item.value * stats.healMult);
      p.hp = Math.min(stats.maxHp, p.hp + h);
      ORD.Audio.play('heal');
      ORD.Canvas.addFloater(`+${h}`, 'hero', '#6EF2B6');
      log(`Used ${item.name} (+${h} HP).`, 'loot');
    } else if (item.effect === 'mana') {
      p.mp = Math.min(stats.maxMp, p.mp + item.value);
      ORD.Audio.play('skill');
      log(`Used ${item.name} (+${item.value} MP).`, 'loot');
    } else if (item.effect === 'buff' && st.run) {
      addStatus(st.run.playerStatuses, item.status, item.turns);
      ORD.Audio.play('skill');
      log(`Used ${item.name} (${item.status.toUpperCase()}).`, 'system');
    } else if (item.effect === 'cleanse' && st.run) {
      ['poison','burn','bleed','freeze','curse'].forEach(k => delete st.run.playerStatuses[k]);
      ORD.Audio.play('heal');
      log(`Used ${item.name} — negative statuses cleansed!`, 'loot');
    } else if (item.effect === 'damage' && st.run && st.run.enemy) {
      st.run.enemy.hp = Math.max(0, st.run.enemy.hp - item.value);
      if (item.status) addStatus(st.run.enemy.statuses, item.status, item.turns);
      ORD.Audio.play('heavy');
      ORD.Canvas.addFloater(`-${item.value}`, 'enemy', '#FF9F43');
      log(`Threw ${item.name} for ${item.value} damage!`, 'player');
    }

    if ((item.qty || 1) > 1) item.qty -= 1;
    else p.inventory.splice(idx, 1);

    if (st.run && st.run.enemy && st.run.enemy.hp <= 0) handleEnemyDefeated();
    else if (ORD.Screen === 'dungeon') ORD.UI.renderDungeon();
    else ORD.UI.updateTopbar();
    save();
    return true;
  }

  /* ----------------------------------------------------------
     NON-COMBAT ENCOUNTERS & ROOM ESCAPE
     ---------------------------------------------------------- */
  function resolveTreasure() {
    const st = ORD.State;
    const run = st.run;
    run.encounter.opened = true;
    st.stats.treasureRooms += 1;
    ORD.Audio.play('treasure');
    ORD.Canvas.spawnBurst('enemy', '#E2C77E', 18);
    const stats = ORD.Systems.computePlayerStats(st);
    grantGold(ORD.Systems.rand(28, 60) * (1 + run.rarityIndex * 0.35));
    grantExp(24 + run.rarityIndex * 10);
    const item = ORD.Systems.generateLoot(st.player.level, stats.luck + run.rarityIndex * 10, Math.min(2, Math.floor(run.rarityIndex / 2)));
    addItemToInventory(item);
    ORD.UI.toast(`Treasure: ${item.name}!`, 'good');
    log(`Opened chest and claimed ${item.name}!`, 'loot');
    run.resolved = true;
    checkAchAndNotify();
    save();
    ORD.UI.renderDungeon();
  }

  function resolveTrap(disarm) {
    const st = ORD.State;
    const run = st.run;
    const stats = ORD.Systems.computePlayerStats(st);
    const trap = run.encounter.trap;
    if (disarm && Math.random() < 0.45 + stats.luck * 0.015 + stats.speed * 0.01) {
      ORD.Audio.play('treasure');
      log(`You deftly disarmed ${trap.name}!`, 'loot');
      grantGold(ORD.Systems.rand(22, 42));
      grantExp(28);
    } else {
      ORD.Audio.play('trap');
      ORD.UI.triggerShake();
      const dmg = Math.round(stats.maxHp * (disarm ? trap.dmgPct : trap.dmgPct * 0.65));
      st.player.hp = Math.max(1, st.player.hp - dmg);
      ORD.Canvas.addFloater(`-${dmg}`, 'hero', '#FF4D6D');
      log(`${trap.name} hits you for ${dmg} damage!`, 'warn');
      grantGold(ORD.Systems.rand(10, 20));
    }
    run.resolved = true;
    save();
    ORD.UI.renderDungeon();
  }

  function resolveEvent(idx) {
    const st = ORD.State;
    const run = st.run;
    const ev = run.encounter.event;
    const ch = ev.choices[idx];
    const p = st.player;
    const stats = ORD.Systems.computePlayerStats(st);
    if (!ch) return;

    if (ch.action === 'buy_relic' && p.gold >= 40) {
      p.gold -= 40;
      const item = ORD.Systems.generateLoot(p.level, stats.luck + 20, 2);
      addItemToInventory(item);
      ORD.UI.toast(`Obtained ${item.name}!`, 'good');
      log(`Purchased ${item.name} from the Mysterious Merchant.`, 'loot');
    } else if (ch.action === 'blood_gold') {
      p.hp = Math.max(1, Math.round(p.hp * 0.8));
      grantGold(75);
    } else if (ch.action === 'take_supplies') {
      addItemToInventory({ ...ORD.CONSUMABLES[0], uid: ORD.Systems.uid('pot'), qty: 1 });
      grantGold(30);
    } else if (ch.action === 'comfort' || ch.action === 'pray') {
      p.hp = stats.maxHp;
      p.mp = stats.maxMp;
      run.blessing = ORD.Systems.pick(ORD.BLESSINGS);
      grantExp(35);
      ORD.Audio.play('heal');
      log(`Received ${run.blessing.name}!`, 'loot');
    } else if (ch.action === 'offer_gold' && p.gold >= 30) {
      p.gold -= 30;
      addItemToInventory(ORD.Systems.generateLoot(p.level, stats.luck + 14, 1));
    } else if (ch.action === 'shatter' || ch.action === 'open_cursed') {
      grantGold(80);
      run.curse = ORD.Systems.pick(ORD.CURSES);
      addItemToInventory(ORD.Systems.generateLoot(p.level, stats.luck + 25, 3));
      log(`Curse suffered: ${run.curse.name}!`, 'warn');
    } else if (ch.action === 'reach_portal') {
      if (Math.random() < 0.6) {
        addItemToInventory(ORD.Systems.generateLoot(p.level, stats.luck + 30, 2));
        ORD.Audio.play('treasure');
      } else {
        const dmg = Math.round(stats.maxHp * 0.18);
        p.hp = Math.max(1, p.hp - dmg);
        ORD.Audio.play('trap');
        log(`Void lashed out for ${dmg} damage!`, 'warn');
      }
    } else if (ch.action === 'challenge') {
      const tpl = ORD.Systems.pick(ORD.ENEMIES.filter(e => e.tier === 'elite'));
      run.enemy = ORD.Systems.spawnEnemy(tpl, p.level, run.rarity.mult);
      ORD.Systems.rollEnemyIntent(run.enemy);
      run.encounter = { type: 'combat', title: tpl.name };
      ORD.Systems.discover(st, 'enemies', tpl.id);
      log(`The entity reveals itself as ${tpl.name}!`, 'warn');
      ORD.UI.renderDungeon();
      return;
    } else if (ch.action === 'whisper') {
      run.blessing = ORD.Systems.pick(ORD.BLESSINGS);
      const locked = ORD.LORE.filter(l => !st.codex.lore.includes(l.id));
      if (locked.length) ORD.Systems.discover(st, 'lore', locked[0].id);
      log(`Received ${run.blessing.name} and a hidden memory.`, 'system');
    } else {
      grantGold(22);
      grantExp(18);
    }

    run.resolved = true;
    save();
    ORD.UI.renderDungeon();
  }

  function resolvePuzzle(idx) {
    const st = ORD.State;
    const run = st.run;
    const opt = run.encounter.puzzle.options[idx];
    if (opt && opt.correct) {
      ORD.Audio.play('treasure');
      grantGold(50);
      grantExp(40);
      const item = ORD.Systems.generateLoot(st.player.level, 18, 1);
      addItemToInventory(item);
      log(`Puzzle solved! Claimed ${item.name}.`, 'loot');
      ORD.UI.toast('Puzzle Solved!', 'good');
    } else {
      ORD.Audio.play('trap');
      const stats = ORD.Systems.computePlayerStats(st);
      const dmg = Math.round(stats.maxHp * 0.14);
      st.player.hp = Math.max(1, st.player.hp - dmg);
      log(`Wrong answer! Arcane backlash deals ${dmg} damage.`, 'warn');
      ORD.UI.toast('Wrong answer!', 'bad');
    }
    run.resolved = true;
    save();
    ORD.UI.renderDungeon();
  }

  function resolveSpecial() {
    const st = ORD.State;
    const run = st.run;
    const sp = run.encounter.special;
    if (sp.id === 'double_treasure') {
      grantGold(ORD.Systems.rand(65, 110));
      addItemToInventory(ORD.Systems.generateLoot(st.player.level, 15, 1));
      addItemToInventory(ORD.Systems.generateLoot(st.player.level, 20, 2));
      ORD.Audio.play('treasure');
    } else if (sp.id === 'cursed_room') {
      run.curse = ORD.Systems.pick(ORD.CURSES);
      grantGold(120);
      log(`Cursed Room yields 120g bonus, but inflicts ${run.curse.name}!`, 'warn');
    } else if (sp.id === 'random_blessing') {
      run.blessing = ORD.Systems.pick(ORD.BLESSINGS);
      const stats = ORD.Systems.computePlayerStats(st);
      st.player.hp = stats.maxHp;
      ORD.Audio.play('heal');
      log(`Font of Grace restores full HP and grants ${run.blessing.name}!`, 'loot');
    } else {
      const stats = ORD.Systems.computePlayerStats(st);
      const dmg = Math.round(stats.maxHp * 0.15);
      st.player.hp = Math.max(1, st.player.hp - dmg);
      grantGold(65);
      ORD.Audio.play('trap');
      log(`Falling stones deal ${dmg} dmg, uncovering 65g.`, 'warn');
    }
    run.resolved = true;
    save();
    ORD.UI.renderDungeon();
  }

  function escapeRoom() {
    const st = ORD.State;
    st.stats.successfulRuns += 1;
    st.run = null;
    checkAchAndNotify();
    save();
    ORD.UI.toast('Run complete! Returned safely to The Last Campfire.', 'good');
    ORD.UI.renderHub();
  }

  function riskDeeper() {
    const st = ORD.State;
    const run = st.run;
    run.depthBonus += 1;
    run.resolved = false;
    run.turn = 1;
    const tier = run.depthBonus >= 2 ? 'boss' : 'elite';
    const tpl = ORD.Systems.pick(ORD.ENEMIES.filter(e => e.tier === tier && !e.secret));
    run.enemy = ORD.Systems.spawnEnemy(tpl, st.player.level + run.depthBonus, run.rarity.mult * 1.15);
    ORD.Systems.rollEnemyIntent(run.enemy);
    run.encounter = { type: 'combat', title: tpl.name };
    ORD.Systems.discover(st, tier === 'boss' ? 'bosses' : 'enemies', tpl.id);
    if (tier === 'boss') { ORD.Audio.startAmbience('boss'); ORD.Audio.play('boss'); }
    log(`You step deeper into the chamber — ${tpl.name} emerges!`, 'warn');
    ORD.UI.renderDungeon();
  }

  /* ----------------------------------------------------------
     INVENTORY, SHOP & HUB ECONOMY ACTIONS
     ---------------------------------------------------------- */
  function equipItem(uid) {
    const p = ORD.State.player;
    const idx = p.inventory.findIndex(i => i.uid === uid && i.kind === 'equipment');
    if (idx === -1) return;
    const item = p.inventory.splice(idx, 1)[0];
    const prev = p.equipped[item.slot];
    if (prev) p.inventory.push(prev);
    p.equipped[item.slot] = item;
    ORD.Audio.play('click');
    save();
    ORD.UI.updateTopbar();
  }

  function unequipSlot(slot) {
    const p = ORD.State.player;
    const item = p.equipped[slot];
    if (!item) return;
    if (p.inventory.length >= ORD.Systems.getBagCapacity(ORD.State)) {
      return ORD.UI.toast('Inventory full!', 'bad');
    }
    p.inventory.push(item);
    p.equipped[slot] = null;
    ORD.Audio.play('click');
    save();
    ORD.UI.updateTopbar();
  }

  function sellItem(uid) {
    const p = ORD.State.player;
    const idx = p.inventory.findIndex(i => i.uid === uid);
    if (idx === -1) return;
    const item = p.inventory[idx];
    const val = item.kind === 'equipment' ? item.sellValue : Math.round((item.cost || 10) * 0.5);
    p.gold += val;
    if (item.kind === 'consumable' && (item.qty || 1) > 1) item.qty -= 1;
    else p.inventory.splice(idx, 1);
    ORD.Audio.play('coin');
    ORD.UI.toast(`Sold ${item.name} for ${val}g`, 'good');
    save();
    ORD.UI.updateTopbar();
  }

  function buyBlacksmithItem(index) {
    const st = ORD.State;
    const item = st.shopStock.blacksmith[index];
    if (!item || st.player.gold < item.buyPrice) return;
    st.player.gold -= item.buyPrice;
    st.shopStock.blacksmith.splice(index, 1);
    addItemToInventory(item);
    ORD.Audio.play('coin');
    ORD.UI.toast(`Purchased ${item.name}!`, 'good');
    save();
    ORD.UI.updateTopbar();
  }

  function upgradeEquipped(slot) {
    const p = ORD.State.player;
    const it = p.equipped[slot];
    if (!it || (it.upgradeLevel || 0) >= 10) return;
    const cost = 25 + (it.upgradeLevel || 0) * 28;
    if (p.gold < cost) return;
    p.gold -= cost;
    it.upgradeLevel = (it.upgradeLevel || 0) + 1;
    ORD.Audio.play('heavy');
    ORD.UI.toast(`${it.name} upgraded to +${it.upgradeLevel}!`, 'good');
    save();
    ORD.UI.updateTopbar();
  }

  function buyConsumable(index) {
    const st = ORD.State;
    const c = st.shopStock.merchant[index];
    if (!c || st.player.gold < c.cost) return;
    st.player.gold -= c.cost;
    addItemToInventory({ ...c, uid: ORD.Systems.uid('con'), qty: 1 });
    ORD.Audio.play('coin');
    ORD.UI.toast(`Bought ${c.name}!`, 'good');
    save();
    ORD.UI.updateTopbar();
  }

  function buyMysteryItem() {
    const st = ORD.State;
    const it = st.shopStock.mysteryItem;
    if (!it || st.player.gold < it.buyPrice) return;
    st.player.gold -= it.buyPrice;
    st.shopStock.mysteryItem = null;
    addItemToInventory(it);
    ORD.Audio.play('treasure');
    ORD.UI.toast(`Mystery Relic: ${it.name}!`, 'good');
    save();
    ORD.UI.updateTopbar();
  }

  function buyShrineBlessing() {
    const p = ORD.State.player;
    if (p.gold < 30) return;
    p.gold -= 30;
    p.campBlessing = ORD.Systems.pick(ORD.BLESSINGS);
    ORD.Audio.play('heal');
    ORD.UI.toast(`Blessed: ${p.campBlessing.name}!`, 'good');
    save();
    ORD.UI.updateTopbar();
  }

  function buyPermanentUpgrade(id) {
    const p = ORD.State.player;
    const u = ORD.SHRINE_UPGRADES.find(x => x.id === id);
    if (!u) return;
    const rank = p.permanentUpgrades[id] || 0;
    const cost = u.baseCost + rank * 45;
    if (rank >= u.maxRank || p.gold < cost) return;
    p.gold -= cost;
    p.permanentUpgrades[id] = rank + 1;
    ORD.Audio.play('levelup');
    ORD.UI.toast(`${u.name} increased to Rank ${rank + 1}!`, 'good');
    save();
    ORD.UI.updateTopbar();
  }

  function upgradeSkill(skillId) {
    const p = ORD.State.player;
    const lv = p.skillLevels[skillId] || 1;
    const cost = 45 + lv * 35;
    if (lv >= 5 || p.gold < cost) return;
    p.gold -= cost;
    p.skillLevels[skillId] = lv + 1;
    ORD.Audio.play('skill');
    ORD.UI.toast(`Skill trained to Level ${lv + 1}!`, 'good');
    save();
    ORD.UI.updateTopbar();
  }

  function spendAttrPoint(attr) {
    const p = ORD.State.player;
    if (p.attrPoints <= 0) return;
    p.attrPoints -= 1;
    p.bonusStats[attr] = (p.bonusStats[attr] || 0) + 1;
    const s = ORD.Systems.computePlayerStats(ORD.State);
    if (attr === 'maxHp') p.hp = Math.min(s.maxHp, p.hp + 12);
    ORD.Audio.play('click');
    save();
    ORD.UI.updateTopbar();
  }

  /* ----------------------------------------------------------
     BOOT & GLOBAL CONTROLS
     ---------------------------------------------------------- */
  function init() {
    document.getElementById('btn-mute-quick').onclick = () => {
      ORD.Audio.unlock();
      if (!ORD.State) return;
      ORD.State.settings.muted = !ORD.State.settings.muted;
      ORD.UI.updateTopbar();
      save();
    };
    document.getElementById('btn-save-quick').onclick = () => {
      if (save()) ORD.UI.toast('Game saved!', 'good');
    };
    document.getElementById('btn-settings-quick').onclick = () => ORD.UI.showSettings();
    document.getElementById('btn-menu-quick').onclick = () => {
      save();
      ORD.UI.renderMenu();
    };

    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'Escape') ORD.UI.closeModal();
      if (e.key.toLowerCase() === 'm' && ORD.State) {
        ORD.State.settings.muted = !ORD.State.settings.muted;
        ORD.UI.updateTopbar();
        save();
      }
      if (e.key.toLowerCase() === 'i' && ORD.State && ORD.Screen !== 'menu') {
        ORD.UI.showInventory(ORD.Screen === 'dungeon' && ORD.State.run && !ORD.State.run.resolved);
      }
      if (ORD.Screen === 'dungeon' && ORD.State && ORD.State.run && ORD.State.run.enemy && !ORD.State.run.resolved) {
        if (e.key === '1') playerAction('attack');
        if (e.key === '2') playerAction('heavy');
        if (e.key === '3') playerAction('defend');
        if (e.key === '4') document.getElementById('act-skill')?.click();
      }
    });

    ORD.UI.renderMenu();
  }

  return {
    init, ensureStateLoaded, continueGame, startNewGame, enterDungeon,
    playerAction, playerUseSkill, playerUseItem,
    resolveTreasure, resolveTrap, resolveEvent, resolvePuzzle, resolveSpecial,
    escapeRoom, riskDeeper,
    equipItem, unequipSlot, sellItem,
    buyBlacksmithItem, upgradeEquipped, buyConsumable, buyMysteryItem,
    buyShrineBlessing, buyPermanentUpgrade, upgradeSkill, spendAttrPoint,
  };
})();

document.addEventListener('DOMContentLoaded', () => ORD.Game.init());
