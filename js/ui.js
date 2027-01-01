/* ============================================================
   ONE ROOM DUNGEON — UI & Screen Renderer
   Renders Main Menu, Class Select, Last Campfire Hub,
   One Room Dungeon, Inventory, Blacksmith, Merchant, Shrine,
   Codex, Achievements, Statistics, Settings & Credits.
   ============================================================ */
window.ORD = window.ORD || {};

ORD.UI = (function () {
  const $ = id => document.getElementById(id);

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, s => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[s]));
  }

  function toast(msg, kind = 'info') {
    const root = $('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 3100);
  }

  let modalOnClose = null;

  function closeModal() {
    const mr = $('modal-root');
    const cb = modalOnClose;
    modalOnClose = null;
    mr.classList.add('hidden');
    mr.innerHTML = '';
    if (typeof cb === 'function') cb();
  }

  function openModal(title, bodyHtml, footerHtml = '', sizeClass = '', onClose = null) {
    const mr = $('modal-root');
    modalOnClose = typeof onClose === 'function' ? onClose : null;
    mr.innerHTML = `
      <div class="modal-box ${sizeClass}">
        <div class="modal-header">
          <div class="modal-title">${esc(title)}</div>
          <button class="modal-close" id="modal-close-btn" aria-label="Close">✕</button>
        </div>
        <div class="modal-body" id="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
      </div>`;
    mr.classList.remove('hidden');
    $('modal-close-btn').onclick = () => { ORD.Audio.play('click'); closeModal(); };
    mr.onclick = e => { if (e.target === mr) { ORD.Audio.play('click'); closeModal(); } };
  }

  function formatStatsLine(stats) {
    if (!stats) return '';
    const map = {
      atk: 'ATK', def: 'DEF', maxHp: 'HP', maxMp: 'MP',
      critChance: 'CRIT%', critDmg: 'CDMG%', speed: 'SPD', luck: 'LUCK',
    };
    return Object.entries(stats)
      .filter(([, v]) => v)
      .map(([k, v]) => `+${v} ${map[k] || k}`)
      .join(' · ');
  }

  function formatDiffLine(newStats, curStats) {
    const map = {
      atk: 'ATK', def: 'DEF', maxHp: 'HP', maxMp: 'MP',
      critChance: 'CRIT%', critDmg: 'CDMG%', speed: 'SPD', luck: 'LUCK',
    };
    const keys = [...new Set([...Object.keys(newStats || {}), ...Object.keys(curStats || {})])];
    const parts = keys
      .map(k => {
        const d = (newStats[k] || 0) - (curStats[k] || 0);
        if (!d) return null;
        const cls = d > 0 ? 'diff-pos' : 'diff-neg';
        return `<span class="${cls}">${d > 0 ? '+' : ''}${d} ${map[k] || k}</span>`;
      })
      .filter(Boolean);
    return parts.length ? parts.join(' · ') : '<span style="color:var(--text-dim);">No stat change</span>';
  }

  function mountPortrait(container, classId, size = 3) {
    if (!container) return;
    container.innerHTML = '';
    const sp = ORD.Sprites.getHeroSprite(classId, size);
    container.appendChild(sp.cloneNode(true));
    // Re-draw pixel content because cloneNode doesn't copy canvas pixels
    const c = container.firstChild;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sp, 0, 0);
  }

  function mountItemIcon(container, category, color) {
    if (!container) return;
    const sp = ORD.Sprites.getItemIcon(category, color, 2);
    const c = document.createElement('canvas');
    c.width = sp.width; c.height = sp.height;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sp, 0, 0);
    container.appendChild(c);
  }

  function updateTopbar() {
    const bar = $('topbar');
    const st = ORD.State;
    if (!st || ORD.Screen === 'menu') {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    const s = ORD.Systems.computePlayerStats(st);
    $('topbar-title').textContent = ORD.Screen === 'dungeon' && st.run ? st.run.room.name.toUpperCase() : 'THE LAST CAMPFIRE';
    $('top-level').textContent = st.player.level;
    $('top-gold').textContent = st.player.gold;
    $('top-hp').textContent = `${st.player.hp}/${s.maxHp}`;
    $('btn-mute-quick').textContent = st.settings.muted ? '✕' : '♪';
  }

  function applySettings() {
    const st = ORD.State;
    if (!st) return;
    document.body.classList.toggle('no-anim', !st.settings.animations || st.settings.reducedMotion);
  }

  /* ----------------------------------------------------------
     MAIN MENU
     ---------------------------------------------------------- */
  function renderMenu() {
    ORD.Screen = 'menu';
    updateTopbar();
    ORD.Audio.startAmbience('menu');
    const hasSave = ORD.Save.hasSave();
    const sc = $('screen-container');
    sc.innerHTML = `
      <section class="menu-screen">
        <canvas id="menu-bg-canvas" class="menu-bg-canvas"></canvas>
        <div class="menu-content">
          <div class="menu-emblem">◈</div>
          <h1 class="menu-title">ONE ROOM<br/>DUNGEON</h1>
          <p class="menu-tagline">One Room. Infinite Possibilities.</p>
          <div class="menu-buttons">
            <button id="menu-continue" class="pixel-btn primary block" ${hasSave ? '' : 'disabled'}>Continue</button>
            <button id="menu-new" class="pixel-btn gold block">Start New Game</button>
            <button id="menu-codex" class="pixel-btn block" ${hasSave ? '' : 'disabled'}>Dungeon Codex</button>
            <button id="menu-collection" class="pixel-btn block" ${hasSave ? '' : 'disabled'}>Collection</button>
            <button id="menu-settings" class="pixel-btn block">Settings</button>
            <button id="menu-credits" class="pixel-btn block">Credits</button>
          </div>
          <div class="menu-version">VERSION ${ORD.VERSION} · DARK FANTASY ROGUELIKE</div>
        </div>
      </section>`;
    ORD.Canvas.attach($('menu-bg-canvas'), 'menu');

    $('menu-continue').onclick = () => { ORD.Audio.unlock(); ORD.Audio.play('click'); ORD.Game.continueGame(); };
    $('menu-new').onclick = () => { ORD.Audio.unlock(); ORD.Audio.play('click'); showClassSelect(); };
    $('menu-codex').onclick = () => { ORD.Audio.unlock(); ORD.Audio.play('click'); ORD.Game.ensureStateLoaded(); showCodex('rooms'); };
    $('menu-collection').onclick = () => { ORD.Audio.unlock(); ORD.Audio.play('click'); ORD.Game.ensureStateLoaded(); showCodex('achievements'); };
    $('menu-settings').onclick = () => { ORD.Audio.unlock(); ORD.Audio.play('click'); showSettings(); };
    $('menu-credits').onclick = () => { ORD.Audio.unlock(); ORD.Audio.play('click'); showCredits(); };
  }

  /* ----------------------------------------------------------
     CLASS SELECTION
     ---------------------------------------------------------- */
  function showClassSelect() {
    let selected = 'warrior';
    const cards = Object.values(ORD.CLASSES).map(c => `
      <div class="class-card ${c.id === selected ? 'selected' : ''}" data-class="${c.id}">
        <div class="class-card-top">
          <div class="portrait-box" id="cls-port-${c.id}"></div>
          <div>
            <div class="class-name">${esc(c.name)}</div>
            <div style="font-size:15px;color:#E2C77E;">HP ${c.baseStats.maxHp} · ATK ${c.baseStats.atk} · DEF ${c.baseStats.def} · CRIT ${c.baseStats.critChance}%</div>
          </div>
        </div>
        <div class="class-desc">${esc(c.desc)}</div>
        <div class="class-passive">Passive — ${esc(c.passiveName)}: ${esc(c.passiveDesc)}</div>
      </div>`).join('');

    openModal(
      'CHOOSE YOUR CLASS',
      `<div style="margin-bottom:12px;">
         <label style="font-family:var(--font-pixel);font-size:8px;color:var(--gold-bright);display:block;margin-bottom:6px;">ADVENTURER NAME</label>
         <input id="new-hero-name" class="text-input" maxlength="18" value="Wanderer" placeholder="Enter your name" />
       </div>
       <div class="class-grid">${cards}</div>`,
      `<button class="pixel-btn" id="cls-cancel">Cancel</button>
       <button class="pixel-btn primary" id="cls-start">Enter The Campfire</button>`,
      'wide'
    );

    Object.values(ORD.CLASSES).forEach(c => mountPortrait($(`cls-port-${c.id}`), c.id, 3));
    document.querySelectorAll('.class-card').forEach(el => {
      el.onclick = () => {
        ORD.Audio.play('click');
        selected = el.dataset.class;
        document.querySelectorAll('.class-card').forEach(x => x.classList.toggle('selected', x === el));
      };
    });
    $('cls-cancel').onclick = () => { ORD.Audio.play('click'); closeModal(); };
    $('cls-start').onclick = () => {
      const name = $('new-hero-name').value || 'Wanderer';
      ORD.Audio.play('treasure');
      closeModal();
      ORD.Game.startNewGame(selected, name);
    };
  }

  /* ----------------------------------------------------------
     THE LAST CAMPFIRE (HUB)
     ---------------------------------------------------------- */
  function renderHub() {
    ORD.Screen = 'hub';
    const st = ORD.State;
    const p = st.player;
    const cls = ORD.CLASSES[p.classId];
    const s = ORD.Systems.computePlayerStats(st);
    p.hp = Math.min(p.hp, s.maxHp);
    p.mp = Math.min(p.mp, s.maxMp);
    updateTopbar();
    ORD.Audio.startAmbience('hub');

    const expPct = Math.min(100, Math.round((p.exp / p.expToNext) * 100));
    const hpPct = Math.min(100, Math.round((p.hp / s.maxHp) * 100));
    const mpPct = Math.min(100, Math.round((p.mp / s.maxMp) * 100));

    $('screen-container').innerHTML = `
      <div class="hub-layout">
        <div class="pixel-frame hub-canvas-card">
          <div class="hub-canvas-wrap">
            <canvas id="hub-canvas"></canvas>
            <div class="hub-banner-overlay">
              <div class="hub-badge">SAFE ZONE · THE LAST CAMPFIRE</div>
              <div class="hub-badge">RUNS: ${st.stats.totalRuns} · WINS: ${st.stats.successfulRuns}</div>
            </div>
          </div>
          <div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:0 4px;">
            <div style="font-size:18px;color:var(--text-muted);">
              ${p.campBlessing ? `<span style="color:var(--green-bright);">Shrine Blessing: ${esc(p.campBlessing.name)} (${esc(p.campBlessing.desc)})</span>` : 'Rest beside the embers. Every dungeon run holds exactly one room.'}
            </div>
            <button class="pixel-btn small" id="hub-rest">Rest & Heal (Free)</button>
          </div>
        </div>

        <div class="hub-right">
          <div class="pixel-frame pixel-frame-gold player-card">
            <div class="player-card-header">
              <div class="portrait-box" id="hub-portrait"></div>
              <div style="min-width:0;flex:1;">
                <div class="player-name">${esc(p.name)}</div>
                <div class="player-class-tag">Lv.${p.level} ${esc(cls.name)}</div>
                <div style="font-size:16px;color:var(--gold-bright);">◆ ${p.gold} Gold · Bag ${p.inventory.length}/${ORD.Systems.getBagCapacity(st)}</div>
              </div>
            </div>

            <div class="stat-bar-group">
              <div class="bar-row">
                <div class="bar-label-row"><span>HP</span><span>${p.hp} / ${s.maxHp}</span></div>
                <div class="pixel-bar"><div class="pixel-bar-fill hp" style="width:${hpPct}%"></div></div>
              </div>
              <div class="bar-row">
                <div class="bar-label-row"><span>MP</span><span>${p.mp} / ${s.maxMp}</span></div>
                <div class="pixel-bar"><div class="pixel-bar-fill mp" style="width:${mpPct}%"></div></div>
              </div>
              <div class="bar-row">
                <div class="bar-label-row"><span>EXP</span><span>${p.exp} / ${p.expToNext}</span></div>
                <div class="pixel-bar"><div class="pixel-bar-fill exp" style="width:${expPct}%"></div></div>
              </div>
            </div>

            <div class="mini-stats-grid">
              <div class="mini-stat"><span class="mini-stat-label">ATK</span><span class="mini-stat-val">${s.atk}</span></div>
              <div class="mini-stat"><span class="mini-stat-label">DEF</span><span class="mini-stat-val">${s.def}</span></div>
              <div class="mini-stat"><span class="mini-stat-label">CRIT</span><span class="mini-stat-val">${s.critChance}%</span></div>
              <div class="mini-stat"><span class="mini-stat-label">CDMG</span><span class="mini-stat-val">${s.critDmg}%</span></div>
              <div class="mini-stat"><span class="mini-stat-label">SPD</span><span class="mini-stat-val">${s.speed}</span></div>
              <div class="mini-stat"><span class="mini-stat-label">LUCK</span><span class="mini-stat-val">${s.luck}</span></div>
            </div>

            ${p.attrPoints > 0 ? `
              <div class="attr-alert">
                <span>+${p.attrPoints} Attribute Point${p.attrPoints > 1 ? 's' : ''} ready!</span>
                <button class="pixel-btn small gold" id="hub-spend-pts">Allocate</button>
              </div>` : ''}
          </div>

          <div class="hub-actions-grid">
            <button class="pixel-btn primary hub-enter-btn" id="hub-enter">⚔ Enter Dungeon (1 Room)</button>
            <button class="pixel-btn" id="hub-blacksmith">⚒ Blacksmith</button>
            <button class="pixel-btn" id="hub-merchant">⚗ Merchant</button>
            <button class="pixel-btn" id="hub-shrine">✦ Shrine</button>
            <button class="pixel-btn" id="hub-inventory">🎒 Inventory</button>
            <button class="pixel-btn" id="hub-skills">✧ Skills</button>
            <button class="pixel-btn" id="hub-codex">📖 Codex</button>
            <button class="pixel-btn" id="hub-collection">🏆 Collection</button>
            <button class="pixel-btn" id="hub-stats">📊 Statistics</button>
          </div>
        </div>
      </div>`;

    ORD.Canvas.setScene({ classId: p.classId, room: null, enemy: null, encounter: null });
    ORD.Canvas.attach($('hub-canvas'), 'hub');
    mountPortrait($('hub-portrait'), p.classId, 3);

    $('hub-enter').onclick = () => { ORD.Audio.play('boss'); ORD.Game.enterDungeon(); };
    $('hub-rest').onclick = () => {
      ORD.Audio.play('heal');
      p.hp = s.maxHp; p.mp = s.maxMp;
      ORD.Save.save(st);
      toast('You rest by the Last Campfire. HP & MP fully restored.', 'good');
      renderHub();
    };
    if ($('hub-spend-pts')) $('hub-spend-pts').onclick = () => { ORD.Audio.play('click'); showAttributeModal(); };
    $('hub-blacksmith').onclick = () => { ORD.Audio.play('click'); showBlacksmith(); };
    $('hub-merchant').onclick = () => { ORD.Audio.play('click'); showMerchant(); };
    $('hub-shrine').onclick = () => { ORD.Audio.play('click'); showShrine(); };
    $('hub-inventory').onclick = () => { ORD.Audio.play('click'); showInventory(); };
    $('hub-skills').onclick = () => { ORD.Audio.play('click'); showSkillsModal(); };
    $('hub-codex').onclick = () => { ORD.Audio.play('click'); showCodex('rooms'); };
    $('hub-collection').onclick = () => { ORD.Audio.play('click'); showCodex('achievements'); };
    $('hub-stats').onclick = () => { ORD.Audio.play('click'); showStatistics(); };
  }

  /* ----------------------------------------------------------
     ACTIVE DUNGEON / ONE ROOM SCREEN
     ---------------------------------------------------------- */
  function renderStatusBadges(statuses) {
    return Object.entries(statuses || {})
      .filter(([, turns]) => turns > 0)
      .map(([k, turns]) => `<span class="status-badge status-${k}">${k.toUpperCase()} ${turns}</span>`)
      .join('');
  }

  function renderDungeon() {
    ORD.Screen = 'dungeon';
    const st = ORD.State;
    const run = st.run;
    if (!run) return renderHub();
    const p = st.player;
    const s = ORD.Systems.computePlayerStats(st);
    const r = run.room;
    const enc = run.encounter;
    const enemy = run.enemy;
    updateTopbar();

    const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / s.maxHp) * 100)));
    const mpPct = Math.max(0, Math.min(100, Math.round((p.mp / s.maxMp) * 100)));
    const eHpPct = enemy ? Math.max(0, Math.min(100, Math.round((enemy.hp / enemy.maxHp) * 100))) : 0;

    let actionHtml = '';
    if (run.resolved) {
      actionHtml = `
        <div class="encounter-desc" style="color:var(--gold-bright);">
          Room encounter resolved! Choose your fate before the stone walls shift again.
        </div>
        <div class="action-grid" style="grid-template-columns:repeat(2,1fr);">
          <button class="pixel-btn primary" id="act-escape">Return to Campfire</button>
          <button class="pixel-btn danger" id="act-deeper" ${run.depthBonus >= 2 ? 'disabled' : ''}>Risk Deeper Inside (+Loot)</button>
        </div>
        <div style="margin-top:8px;font-size:16px;color:var(--text-muted);">
          Room Risk Level: ${run.depthBonus}/2 · Staying deeper summons a stronger guardian inside this same room.
        </div>`;
    } else if (enc.type === 'combat' && enemy && enemy.hp > 0) {
      actionHtml = `
        <div class="action-grid">
          <button class="pixel-btn primary" id="act-attack">⚔ Attack (1)</button>
          <button class="pixel-btn danger" id="act-heavy">💥 Heavy (2)</button>
          <button class="pixel-btn" id="act-defend">🛡 Defend (3)</button>
          <button class="pixel-btn gold" id="act-skill">✧ Skill (4)</button>
          <button class="pixel-btn" id="act-item">🧪 Item</button>
          <button class="pixel-btn" id="act-flee">↺ Flee</button>
        </div>`;
    } else if (enc.type === 'treasure') {
      actionHtml = `
        <div class="encounter-desc">An ornate chest rests upon the stone dais. ${esc(r.desc)}</div>
        <button class="pixel-btn gold block" id="act-open-chest">Open Treasure Chest</button>`;
    } else if (enc.type === 'trap') {
      const trap = enc.trap;
      actionHtml = `
        <div class="encounter-desc">${esc(trap.desc)}</div>
        <div class="choice-list">
          <button class="pixel-btn danger choice-btn" id="act-trap-disarm">Attempt to disarm (Uses Luck & Speed)</button>
          <button class="pixel-btn choice-btn" id="act-trap-brace">Brace & push through (Safer, less loot)</button>
        </div>`;
    } else if (enc.type === 'event') {
      const ev = enc.event;
      actionHtml = `
        <div class="encounter-desc"><strong style="color:var(--gold-bright);">${esc(ev.title)}</strong><br/>${esc(ev.text)}</div>
        <div class="choice-list">
          ${ev.choices.map((ch, idx) => `<button class="pixel-btn choice-btn" data-ev-idx="${idx}">${esc(ch.label)}</button>`).join('')}
        </div>`;
    } else if (enc.type === 'puzzle') {
      const pz = enc.puzzle;
      actionHtml = `
        <div class="encounter-desc"><strong style="color:var(--gold-bright);">${esc(pz.title)}</strong><br/>${esc(pz.prompt)}</div>
        <div class="choice-list">
          ${pz.options.map((op, idx) => `<button class="pixel-btn choice-btn" data-pz-idx="${idx}">${esc(op.label)}</button>`).join('')}
        </div>`;
    } else if (enc.type === 'special') {
      actionHtml = `
        <div class="encounter-desc"><strong style="color:var(--rarity-mythic);">${esc(enc.special.title)}</strong><br/>${esc(enc.special.desc)}</div>
        <button class="pixel-btn primary block" id="act-special">Resolve Special Room</button>`;
    }

    const logHtml = st.settings.showCombatLog ? `
      <div class="pixel-frame combat-log-card">
        <div class="panel-title"><span>COMBAT LOG</span><span>TURN ${run.turn}</span></div>
        <div class="combat-log" id="combat-log">
          ${run.log.map(entry => `<div class="log-entry log-${entry.kind}">${esc(entry.text)}</div>`).join('')}
        </div>
      </div>` : '';

    const needsCanvasAttach = !$('battle-canvas');
    if (needsCanvasAttach) {
      $('screen-container').innerHTML = `
        <div class="dungeon-layout">
          <div class="dungeon-main">
            <div class="pixel-frame room-header-bar" id="room-header-bar"></div>
            <div class="pixel-frame battle-canvas-card">
              <div class="battle-canvas-wrap" id="battle-canvas-wrap">
                <canvas id="battle-canvas"></canvas>
                <div id="enemy-hud-slot"></div>
              </div>
            </div>
            <div class="pixel-frame encounter-panel" id="encounter-panel"></div>
          </div>
          <aside class="dungeon-sidebar">
            <div class="pixel-frame player-card" id="dungeon-player-card"></div>
            <div id="dungeon-log-slot"></div>
          </aside>
        </div>`;
      ORD.Canvas.setScene({ room: r, enemy, encounter: enc, classId: p.classId, chestOpen: !!enc.opened });
      ORD.Canvas.attach($('battle-canvas'), 'dungeon');
    } else {
      ORD.Canvas.setScene({ room: r, enemy, encounter: enc, classId: p.classId, chestOpen: !!enc.opened });
    }

    $('room-header-bar').innerHTML = `
      <div class="room-title-group">
        <span class="room-name">${esc(r.name)}</span>
        <span class="rarity-badge rarity-${run.rarity.id}">${run.rarity.name}</span>
        ${run.isSecretBoss ? '<span class="mod-chip secret">★ SECRET ENCOUNTER</span>' : ''}
      </div>
      <div class="modifier-chips">
        ${run.blessing ? `<span class="mod-chip blessing" title="${esc(run.blessing.desc)}">✦ ${esc(run.blessing.name)}</span>` : ''}
        ${run.curse ? `<span class="mod-chip curse" title="${esc(run.curse.desc)}">☠ ${esc(run.curse.name)}</span>` : ''}
      </div>`;

    $('enemy-hud-slot').innerHTML = enemy && enemy.hp > 0 ? `
      <div class="enemy-hud-overlay">
        <div class="enemy-hud-top">
          <span class="enemy-name">${esc(enemy.name)}</span>
          <span class="enemy-tier">${enemy.tier.toUpperCase()}</span>
        </div>
        <div class="pixel-bar"><div class="pixel-bar-fill enemy-hp" style="width:${eHpPct}%"></div></div>
        <div class="bar-label-row" style="margin-top:2px;"><span>HP</span><span>${enemy.hp}/${enemy.maxHp}</span></div>
        <div class="enemy-intent">Next: ${enemy.intent ? esc(enemy.intent.label) : '...'}</div>
        <div class="status-row">${renderStatusBadges(enemy.statuses)}</div>
      </div>` : '';

    $('encounter-panel').innerHTML = actionHtml;

    $('dungeon-player-card').innerHTML = `
      <div class="panel-title"><span>${esc(p.name)} · LV.${p.level}</span><span>◆ ${p.gold}</span></div>
      <div class="stat-bar-group">
        <div class="bar-row">
          <div class="bar-label-row"><span>HP</span><span>${p.hp}/${s.maxHp}</span></div>
          <div class="pixel-bar"><div class="pixel-bar-fill hp" style="width:${hpPct}%"></div></div>
        </div>
        <div class="bar-row">
          <div class="bar-label-row"><span>MP</span><span>${p.mp}/${s.maxMp}</span></div>
          <div class="pixel-bar"><div class="pixel-bar-fill mp" style="width:${mpPct}%"></div></div>
        </div>
      </div>
      <div class="mini-stats-grid">
        <div class="mini-stat"><span class="mini-stat-label">ATK</span><span class="mini-stat-val">${s.atk}</span></div>
        <div class="mini-stat"><span class="mini-stat-label">DEF</span><span class="mini-stat-val">${s.def}</span></div>
        <div class="mini-stat"><span class="mini-stat-label">CRIT</span><span class="mini-stat-val">${s.critChance}%</span></div>
      </div>
      <div class="status-row" style="margin-top:8px;">
        ${run.playerDefending ? '<span class="status-badge status-shield">DEFENDING</span>' : ''}
        ${renderStatusBadges(run.playerStatuses)}
      </div>
      <div style="margin-top:8px;display:flex;gap:6px;">
        <button class="pixel-btn small block" id="side-inv">Inventory (I)</button>
      </div>`;

    $('dungeon-log-slot').innerHTML = logHtml;
    const logEl = $('combat-log');
    if (logEl) logEl.scrollTop = logEl.scrollHeight;

    // Bind actions
    if ($('side-inv')) $('side-inv').onclick = () => { ORD.Audio.play('click'); showInventory(true); };
    if ($('act-attack')) $('act-attack').onclick = () => ORD.Game.playerAction('attack');
    if ($('act-heavy')) $('act-heavy').onclick = () => ORD.Game.playerAction('heavy');
    if ($('act-defend')) $('act-defend').onclick = () => ORD.Game.playerAction('defend');
    if ($('act-skill')) $('act-skill').onclick = () => showSkillPicker();
    if ($('act-item')) $('act-item').onclick = () => showItemPicker();
    if ($('act-flee')) $('act-flee').onclick = () => ORD.Game.playerAction('flee');
    if ($('act-escape')) $('act-escape').onclick = () => ORD.Game.escapeRoom();
    if ($('act-deeper')) $('act-deeper').onclick = () => ORD.Game.riskDeeper();
    if ($('act-open-chest')) $('act-open-chest').onclick = () => ORD.Game.resolveTreasure();
    if ($('act-trap-disarm')) $('act-trap-disarm').onclick = () => ORD.Game.resolveTrap(true);
    if ($('act-trap-brace')) $('act-trap-brace').onclick = () => ORD.Game.resolveTrap(false);
    if ($('act-special')) $('act-special').onclick = () => ORD.Game.resolveSpecial();
    document.querySelectorAll('[data-ev-idx]').forEach(btn => {
      btn.onclick = () => ORD.Game.resolveEvent(Number(btn.dataset.evIdx));
    });
    document.querySelectorAll('[data-pz-idx]').forEach(btn => {
      btn.onclick = () => ORD.Game.resolvePuzzle(Number(btn.dataset.pzIdx));
    });
  }

  function triggerShake() {
    if (!ORD.State.settings.screenShake || ORD.State.settings.reducedMotion) return;
    const wrap = $('battle-canvas-wrap');
    if (!wrap) return;
    wrap.classList.remove('shake');
    void wrap.offsetWidth;
    wrap.classList.add('shake');
  }

  /* ----------------------------------------------------------
     COMBAT PICKERS
     ---------------------------------------------------------- */
  function showSkillPicker() {
    const st = ORD.State;
    const cls = ORD.CLASSES[st.player.classId];
    const html = cls.skills.map(sk => {
      const unlocked = st.player.level >= sk.unlockLv;
      const cd = st.run.cooldowns[sk.id] || 0;
      const lv = st.player.skillLevels[sk.id] || 1;
      const canUse = unlocked && cd === 0 && st.player.mp >= sk.mp;
      return `
        <div class="item-card border-${unlocked ? 'epic' : 'common'}" style="margin-bottom:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="color:var(--gold-bright);">${esc(sk.name)} (Lv.${lv})</strong>
            <span style="font-size:15px;color:#74D2FF;">${sk.mp} MP · CD ${sk.cd}</span>
          </div>
          <div class="item-desc">${esc(sk.desc)}</div>
          ${!unlocked ? `<div style="color:var(--red-bright);font-size:15px;">Unlocks at Level ${sk.unlockLv}</div>` : ''}
          ${cd > 0 ? `<div style="color:#F0A35E;font-size:15px;">Cooldown: ${cd} turn(s)</div>` : ''}
          <button class="pixel-btn small primary" data-use-skill="${sk.id}" ${canUse ? '' : 'disabled'}>Cast Skill</button>
        </div>`;
    }).join('');
    openModal('CLASS SKILLS', html, `<button class="pixel-btn" onclick="ORD.UI.closeModal()">Close</button>`, 'narrow');
    document.querySelectorAll('[data-use-skill]').forEach(btn => {
      btn.onclick = () => {
        closeModal();
        ORD.Game.playerUseSkill(btn.dataset.useSkill);
      };
    });
  }

  function showItemPicker() {
    const consumables = ORD.State.player.inventory.filter(i => i.kind === 'consumable');
    const html = consumables.length ? consumables.map(c => `
      <div class="item-card border-uncommon" style="margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;">
          <strong>${esc(c.name)} x${c.qty || 1}</strong>
        </div>
        <div class="item-desc">${esc(c.desc)}</div>
        <button class="pixel-btn small gold" data-use-item="${c.uid}">Use</button>
      </div>`).join('') : '<p style="color:var(--text-muted);">No consumables in your satchel.</p>';
    openModal('USE ITEM', html, `<button class="pixel-btn" onclick="ORD.UI.closeModal()">Close</button>`, 'narrow');
    document.querySelectorAll('[data-use-item]').forEach(btn => {
      btn.onclick = () => {
        closeModal();
        ORD.Game.playerUseItem(btn.dataset.useItem);
      };
    });
  }

  /* ----------------------------------------------------------
     INVENTORY MODAL (Equip, Unequip, Compare, Sell, Sort)
     ---------------------------------------------------------- */
  function showInventory(inCombat = false, sortBy = 'rarity') {
    const st = ORD.State;
    const p = st.player;
    const cap = ORD.Systems.getBagCapacity(st);
    const rarityOrder = { mythic: 6, legendary: 5, epic: 4, rare: 3, uncommon: 2, common: 1 };

    let items = [...p.inventory];
    if (sortBy === 'rarity') items.sort((a, b) => (rarityOrder[b.rarity] || 0) - (rarityOrder[a.rarity] || 0));
    else if (sortBy === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === 'type') items.sort((a, b) => (a.category || a.kind).localeCompare(b.category || b.kind));

    const slotsHtml = ORD.EQUIP_SLOTS.map(sl => {
      const it = p.equipped[sl.id];
      return `
        <div class="slot-row" data-unequip="${sl.id}" title="${it ? 'Click to unequip' : 'Empty slot'}">
          <span class="slot-label">${sl.label}</span>
          <span class="slot-item-name" style="color:${it ? it.rarityColor : 'var(--text-dim)'};">
            ${it ? `${esc(it.name)}${it.upgradeLevel ? ` +${it.upgradeLevel}` : ''}` : '— Empty —'}
          </span>
          ${it ? '<span style="font-size:13px;color:var(--text-muted);">✕</span>' : ''}
        </div>`;
    }).join('');

    const gridHtml = items.length ? items.map(it => {
      const isEq = it.kind === 'equipment';
      const rClass = isEq ? it.rarity : 'uncommon';
      const eqStats = isEq ? ORD.Systems.getItemEffectiveStats(it) : null;
      const curItem = isEq ? p.equipped[it.slot] : null;
      const curStats = curItem ? ORD.Systems.getItemEffectiveStats(curItem) : {};
      return `
        <div class="item-card border-${rClass}">
          <div class="item-card-head">
            <div class="item-icon-box" id="inv-icon-${it.uid}"></div>
            <div style="min-width:0;">
              <div class="item-name" style="color:${isEq ? it.rarityColor : '#7EE096'};">
                ${esc(it.name)}${it.upgradeLevel ? ` +${it.upgradeLevel}` : ''}${it.qty > 1 ? ` x${it.qty}` : ''}
              </div>
              <div style="font-size:13px;color:var(--text-muted);text-transform:uppercase;">${isEq ? `${it.rarity} ${it.category}` : 'Consumable'}</div>
            </div>
          </div>
          ${isEq ? `<div class="item-stats">${formatStatsLine(eqStats)}</div>` : ''}
          ${isEq ? `<div style="font-size:14px;border-top:1px dashed rgba(119,119,119,0.28);padding-top:3px;">vs Equipped: ${formatDiffLine(eqStats, curStats)}</div>` : ''}
          ${it.passive ? `<div class="item-passive">✦ ${esc(it.passive)}</div>` : ''}
          <div class="item-desc">${esc(it.desc)}</div>
          <div class="item-actions">
            ${isEq && !inCombat ? `<button class="pixel-btn small primary" data-eq="${it.uid}">Equip</button>` : ''}
            ${isEq ? `<button class="pixel-btn small" data-cmp="${it.uid}">Compare</button>` : ''}
            ${!isEq ? `<button class="pixel-btn small gold" data-use-inv="${it.uid}">Use</button>` : ''}
            ${!inCombat ? `<button class="pixel-btn small danger" data-sell="${it.uid}">Sell ${isEq ? it.sellValue : Math.round((it.cost || 10) * 0.5)}g</button>` : ''}
          </div>
        </div>`;
    }).join('') : '<p style="color:var(--text-muted);">Your satchel is empty.</p>';

    openModal(
      `INVENTORY (${p.inventory.length}/${cap})`,
      `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
         <div class="tabs-row" style="margin:0;">
           <button class="tab-btn ${sortBy === 'rarity' ? 'active' : ''}" data-sort="rarity">Sort: Rarity</button>
           <button class="tab-btn ${sortBy === 'name' ? 'active' : ''}" data-sort="name">Sort: Name</button>
           <button class="tab-btn ${sortBy === 'type' ? 'active' : ''}" data-sort="type">Sort: Type</button>
         </div>
         <div style="font-family:var(--font-pixel);font-size:9px;color:var(--gold-bright);">◆ ${p.gold} GOLD</div>
       </div>
       <div class="inv-layout">
         <div>
           <div class="panel-title">EQUIPPED GEAR</div>
           <div class="equip-slots">${slotsHtml}</div>
         </div>
         <div>
           <div class="panel-title">SATCHEL</div>
           <div class="item-grid">${gridHtml}</div>
         </div>
       </div>`,
      `<button class="pixel-btn" onclick="ORD.UI.closeModal()">Close</button>`,
      'wide'
    );

    items.forEach(it => mountItemIcon($(`inv-icon-${it.uid}`), it.kind === 'equipment' ? it.category : 'potion', it.rarityColor || '#5EC276'));
    document.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => showInventory(inCombat, b.dataset.sort));
    document.querySelectorAll('[data-unequip]').forEach(row => {
      row.onclick = () => {
        if (inCombat) return toast('Cannot change gear mid-combat!', 'bad');
        ORD.Game.unequipSlot(row.dataset.unequip);
        showInventory(inCombat, sortBy);
      };
    });
    document.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { ORD.Game.equipItem(b.dataset.eq); showInventory(inCombat, sortBy); });
    document.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { ORD.Game.sellItem(b.dataset.sell); showInventory(inCombat, sortBy); });
    document.querySelectorAll('[data-use-inv]').forEach(b => b.onclick = () => {
      const ok = ORD.Game.playerUseItem(b.dataset.useInv);
      if (inCombat && ok) closeModal(); else showInventory(inCombat, sortBy);
    });
    document.querySelectorAll('[data-cmp]').forEach(b => b.onclick = () => showCompareModal(b.dataset.cmp, inCombat, sortBy));
  }

  function showCompareModal(uid, inCombat, sortBy) {
    const p = ORD.State.player;
    const item = p.inventory.find(i => i.uid === uid);
    if (!item) return;
    const cur = p.equipped[item.slot];
    const ns = ORD.Systems.getItemEffectiveStats(item);
    const cs = cur ? ORD.Systems.getItemEffectiveStats(cur) : {};
    const keys = [...new Set([...Object.keys(ns), ...Object.keys(cs)])];
    const rows = keys.map(k => {
      const nv = ns[k] || 0, cv = cs[k] || 0, d = nv - cv;
      const cls = d > 0 ? 'diff-pos' : d < 0 ? 'diff-neg' : '';
      return `<div class="setting-row"><span style="text-transform:uppercase;">${k}</span><span>${cv} → ${nv} <strong class="${cls}">(${d >= 0 ? '+' : ''}${d})</strong></span></div>`;
    }).join('');
    openModal(
      'COMPARE EQUIPMENT',
      `<p style="margin-bottom:10px;"><strong style="color:${item.rarityColor};">${esc(item.name)}</strong> vs <strong style="color:${cur ? cur.rarityColor : 'var(--text-muted)'};">${cur ? esc(cur.name) : 'Empty Slot'}</strong></p>${rows || '<p>No stat changes.</p>'}`,
      `<button class="pixel-btn" id="cmp-back">Back</button>${!inCombat ? `<button class="pixel-btn primary" id="cmp-equip">Equip</button>` : ''}`,
      'narrow'
    );
    $('cmp-back').onclick = () => showInventory(inCombat, sortBy);
    if ($('cmp-equip')) $('cmp-equip').onclick = () => { ORD.Game.equipItem(uid); showInventory(inCombat, sortBy); };
  }

  /* ----------------------------------------------------------
     BLACKSMITH, MERCHANT, SHRINE, SKILLS, ATTRIBUTES
     ---------------------------------------------------------- */
  function showBlacksmith(tab = 'buy') {
    const st = ORD.State;
    ORD.Systems.refreshShops(st);
    const p = st.player;
    let body = `<div style="margin-bottom:10px;font-family:var(--font-pixel);font-size:10px;color:var(--gold-bright);">◆ ${p.gold} GOLD</div>
      <div class="tabs-row">
        <button class="tab-btn ${tab === 'buy' ? 'active' : ''}" id="bs-tab-buy">Buy Gear</button>
        <button class="tab-btn ${tab === 'upg' ? 'active' : ''}" id="bs-tab-upg">Upgrade Equipped</button>
      </div>`;

    if (tab === 'buy') {
      body += `<div class="item-grid">` + st.shopStock.blacksmith.map((it, i) => `
        <div class="item-card border-${it.rarity}">
          <div class="item-name" style="color:${it.rarityColor};">${esc(it.name)}</div>
          <div class="item-stats">${formatStatsLine(it.stats)}</div>
          ${it.passive ? `<div class="item-passive">✦ ${esc(it.passive)}</div>` : ''}
          <button class="pixel-btn small gold" data-bs-buy="${i}" ${p.gold >= it.buyPrice ? '' : 'disabled'}>Buy (${it.buyPrice}g)</button>
        </div>`).join('') + `</div>`;
      if (!st.shopStock.blacksmith.length) body += '<p style="color:var(--text-muted);">Stock sold out! Return after your next dungeon run.</p>';
    } else {
      body += ORD.EQUIP_SLOTS.map(sl => {
        const it = p.equipped[sl.id];
        if (!it) return '';
        const cost = 25 + (it.upgradeLevel || 0) * 28;
        const max = (it.upgradeLevel || 0) >= 10;
        return `<div class="setting-row">
          <div><strong style="color:${it.rarityColor};">${esc(it.name)} +${it.upgradeLevel || 0}</strong><br/><span style="font-size:15px;color:var(--text-muted);">${formatStatsLine(ORD.Systems.getItemEffectiveStats(it))}</span></div>
          <button class="pixel-btn small gold" data-bs-upg="${sl.id}" ${!max && p.gold >= cost ? '' : 'disabled'}>${max ? 'MAX' : `Upgrade (${cost}g)`}</button>
        </div>`;
      }).join('') || '<p>No equipped items.</p>';
    }

    openModal('BLACKSMITH FORGE', body, `<button class="pixel-btn" onclick="ORD.UI.closeModal()">Leave</button>`);
    $('bs-tab-buy').onclick = () => showBlacksmith('buy');
    $('bs-tab-upg').onclick = () => showBlacksmith('upg');
    document.querySelectorAll('[data-bs-buy]').forEach(b => b.onclick = () => { ORD.Game.buyBlacksmithItem(Number(b.dataset.bsBuy)); showBlacksmith('buy'); });
    document.querySelectorAll('[data-bs-upg]').forEach(b => b.onclick = () => { ORD.Game.upgradeEquipped(b.dataset.bsUpg); showBlacksmith('upg'); });
  }

  function showMerchant() {
    const st = ORD.State;
    ORD.Systems.refreshShops(st);
    const p = st.player;
    const myst = st.shopStock.mysteryItem;
    const body = `
      <div style="margin-bottom:10px;font-family:var(--font-pixel);font-size:10px;color:var(--gold-bright);">◆ ${p.gold} GOLD</div>
      <div class="item-grid">
        ${st.shopStock.merchant.map((c, i) => `
          <div class="item-card border-uncommon">
            <div class="item-name" style="color:#7EE096;">${esc(c.name)}</div>
            <div class="item-desc">${esc(c.desc)}</div>
            <button class="pixel-btn small gold" data-m-buy="${i}" ${p.gold >= c.cost ? '' : 'disabled'}>Buy (${c.cost}g)</button>
          </div>`).join('')}
        ${myst ? `
          <div class="item-card border-epic">
            <div class="item-name" style="color:#C77DFF;">Mystery Relic</div>
            <div class="item-desc">Guaranteed Uncommon or higher random gear!</div>
            <button class="pixel-btn small primary" id="m-buy-myst" ${p.gold >= myst.buyPrice ? '' : 'disabled'}>Buy (${myst.buyPrice}g)</button>
          </div>` : ''}
      </div>`;
    openModal('CAMPFIRE MERCHANT', body, `<button class="pixel-btn" onclick="ORD.UI.closeModal()">Leave</button>`);
    document.querySelectorAll('[data-m-buy]').forEach(b => b.onclick = () => { ORD.Game.buyConsumable(Number(b.dataset.mBuy)); showMerchant(); });
    if ($('m-buy-myst')) $('m-buy-myst').onclick = () => { ORD.Game.buyMysteryItem(); showMerchant(); };
  }

  function showShrine() {
    const st = ORD.State;
    const p = st.player;
    const pu = p.permanentUpgrades;
    const body = `
      <div style="margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div style="font-family:var(--font-pixel);font-size:10px;color:var(--gold-bright);">◆ ${p.gold} GOLD</div>
        <button class="pixel-btn small primary" id="shrine-bless" ${p.gold >= 30 ? '' : 'disabled'}>Pray for Blessing (30g)</button>
      </div>
      ${p.campBlessing ? `<div style="margin-bottom:12px;padding:8px;border:1px solid var(--green-bright);color:var(--green-bright);">Active Blessing: ${esc(p.campBlessing.name)} — ${esc(p.campBlessing.desc)}</div>` : ''}
      <div class="panel-title">PERMANENT CAMPFIRE UPGRADES</div>
      ${ORD.SHRINE_UPGRADES.map(u => {
        const rank = pu[u.id] || 0;
        const cost = u.baseCost + rank * 45;
        const maxed = rank >= u.maxRank;
        return `<div class="setting-row">
          <div><strong style="color:var(--gold-bright);">${esc(u.name)}</strong> <span style="color:var(--purple-bright);">(${rank}/${u.maxRank})</span><br/><span style="font-size:15px;color:var(--text-muted);">${esc(u.desc)}</span></div>
          <button class="pixel-btn small gold" data-shrine-u="${u.id}" ${!maxed && p.gold >= cost ? '' : 'disabled'}>${maxed ? 'MAX' : `${cost}g`}</button>
        </div>`;
      }).join('')}`;
    openModal('ANCIENT SHRINE', body, `<button class="pixel-btn" onclick="ORD.UI.closeModal()">Leave</button>`);
    $('shrine-bless').onclick = () => { ORD.Game.buyShrineBlessing(); showShrine(); };
    document.querySelectorAll('[data-shrine-u]').forEach(b => b.onclick = () => { ORD.Game.buyPermanentUpgrade(b.dataset.shrineU); showShrine(); });
  }

  function showSkillsModal() {
    const st = ORD.State;
    const p = st.player;
    const cls = ORD.CLASSES[p.classId];
    const body = `
      <p style="margin-bottom:10px;color:var(--purple-bright);">Class Passive — <strong>${esc(cls.passiveName)}</strong>: ${esc(cls.passiveDesc)}</p>
      <div style="margin-bottom:10px;font-family:var(--font-pixel);font-size:10px;color:var(--gold-bright);">◆ ${p.gold} GOLD</div>
      ${cls.skills.map(sk => {
        const lv = p.skillLevels[sk.id] || 1;
        const cost = 45 + lv * 35;
        const unlocked = p.level >= sk.unlockLv;
        return `<div class="setting-row">
          <div>
            <strong style="color:var(--gold-bright);">${esc(sk.name)} (Lv.${lv}/5)</strong> · <span style="color:#74D2FF;">${sk.mp} MP · CD ${sk.cd}</span><br/>
            <span style="font-size:15px;color:var(--text-muted);">${esc(sk.desc)}</span>
            ${!unlocked ? `<div style="color:var(--red-bright);font-size:14px;">Unlocks at Level ${sk.unlockLv}</div>` : ''}
          </div>
          <button class="pixel-btn small gold" data-sk-upg="${sk.id}" ${unlocked && lv < 5 && p.gold >= cost ? '' : 'disabled'}>${lv >= 5 ? 'MAX' : `Train (${cost}g)`}</button>
        </div>`;
      }).join('')}`;
    openModal('CLASS SKILLS', body, `<button class="pixel-btn" onclick="ORD.UI.closeModal()">Close</button>`);
    document.querySelectorAll('[data-sk-upg]').forEach(b => b.onclick = () => { ORD.Game.upgradeSkill(b.dataset.skUpg); showSkillsModal(); });
  }

  function showAttributeModal() {
    const p = ORD.State.player;
    const attrs = [
      { id: 'maxHp', label: 'Vitality (+12 Max HP)' },
      { id: 'maxMp', label: 'Arcana (+10 Max MP)' },
      { id: 'atk', label: 'Strength (+2 ATK)' },
      { id: 'def', label: 'Endurance (+2 DEF)' },
      { id: 'critChance', label: 'Precision (+2% Crit)' },
      { id: 'speed', label: 'Agility (+2 Speed)' },
      { id: 'luck', label: 'Fortune (+3 Luck)' },
    ];
    const body = `
      <p style="margin-bottom:10px;color:var(--gold-bright);">Unspent Attribute Points: <strong>${p.attrPoints}</strong></p>
      ${attrs.map(a => `
        <div class="setting-row">
          <span>${a.label} <span style="color:var(--text-muted);">(+${p.bonusStats[a.id] || 0})</span></span>
          <button class="pixel-btn small primary" data-attr="${a.id}" ${p.attrPoints > 0 ? '' : 'disabled'}>+1</button>
        </div>`).join('')}`;
    openModal('ATTRIBUTE POINTS', body, `<button class="pixel-btn" onclick="ORD.UI.closeModal();ORD.UI.renderHub();">Done</button>`, 'narrow');
    document.querySelectorAll('[data-attr]').forEach(b => b.onclick = () => { ORD.Game.spendAttrPoint(b.dataset.attr); showAttributeModal(); });
  }

  /* ----------------------------------------------------------
     CODEX, COLLECTION, ACHIEVEMENTS, STATS, SETTINGS, CREDITS
     ---------------------------------------------------------- */
  function showCodex(tab = 'rooms') {
    const st = ORD.State;
    if (!st) return;
    const tabs = [
      ['rooms', 'Rooms'], ['enemies', 'Enemies'], ['bosses', 'Bosses'],
      ['items', 'Equipment'], ['lore', 'Lore'], ['achievements', 'Achievements']
    ];
    let content = '';
    if (tab === 'rooms') {
      content = `<div class="codex-grid">` + ORD.ROOM_TYPES.map(r => {
        const found = st.codex.rooms.includes(r.id);
        return `<div class="codex-card ${found ? '' : 'locked'}">
          <div class="codex-card-title">${found ? esc(r.name) : '??? Undiscovered'}</div>
          <div style="font-size:15px;color:var(--text-muted);">${found ? esc(r.desc) : 'Enter more dungeon rooms to uncover.'}</div>
        </div>`;
      }).join('') + `</div>`;
    } else if (tab === 'enemies') {
      const list = ORD.ENEMIES.filter(e => e.tier !== 'boss');
      content = `<div class="codex-grid">` + list.map(e => {
        const found = st.codex.enemies.includes(e.id);
        return `<div class="codex-card ${found ? '' : 'locked'}">
          <div class="codex-card-title">${found ? esc(e.name) : '??? Unknown Foe'}</div>
          <div style="font-size:14px;color:var(--purple-bright);text-transform:uppercase;">${e.tier}</div>
          <div style="font-size:15px;color:var(--text-muted);">${found ? esc(e.desc) : 'Defeat or encounter this foe.'}</div>
        </div>`;
      }).join('') + `</div>`;
    } else if (tab === 'bosses') {
      const list = ORD.ENEMIES.filter(e => e.tier === 'boss');
      content = `<div class="codex-grid">` + list.map(e => {
        const found = st.codex.bosses.includes(e.id);
        return `<div class="codex-card ${found ? '' : 'locked'}">
          <div class="codex-card-title" style="color:${e.secret ? 'var(--rarity-mythic)' : 'var(--gold-bright)'};">${found ? esc(e.name) : (e.secret ? '??? Hidden Boss' : '??? Dungeon Boss')}</div>
          <div style="font-size:15px;color:var(--text-muted);">${found ? `${esc(e.desc)}<br/><em>${esc(e.mechanic)}</em>` : 'Survive a deep encounter to discover.'}</div>
        </div>`;
      }).join('') + `</div>`;
    } else if (tab === 'items') {
      content = `<div class="codex-grid">` + ORD.ITEM_TEMPLATES.map(it => {
        const found = st.codex.items.includes(it.id);
        return `<div class="codex-card ${found ? '' : 'locked'}">
          <div class="codex-card-title">${found ? esc(it.name) : '??? Relic'}</div>
          <div style="font-size:14px;color:var(--gold);text-transform:uppercase;">${it.category}</div>
          <div style="font-size:15px;color:var(--text-muted);">${found ? esc(it.desc) : 'Loot inside the One Room Dungeon.'}</div>
        </div>`;
      }).join('') + `</div>`;
    } else if (tab === 'lore') {
      content = ORD.LORE.map(l => {
        const found = st.codex.lore.includes(l.id);
        return `<div class="codex-card ${found ? '' : 'locked'}" style="margin-bottom:8px;">
          <div class="codex-card-title">${found ? esc(l.title) : '??? Torn Page'}</div>
          <div style="font-size:17px;color:var(--text-main);">${found ? esc(l.text) : 'Uncover secrets inside the dungeon.'}</div>
        </div>`;
      }).join('');
    } else if (tab === 'achievements') {
      content = `<p style="margin-bottom:10px;color:var(--gold-bright);">Unlocked: ${st.achievements.length} / ${ORD.ACHIEVEMENTS.length}</p>
        <div class="codex-grid">` + ORD.ACHIEVEMENTS.map(a => {
        const done = st.achievements.includes(a.id);
        return `<div class="codex-card ${done ? '' : 'locked'}" style="${done ? 'border-color:var(--gold);' : ''}">
          <div class="codex-card-title">${done ? '★ ' : '☆ '}${esc(a.secret && !done ? 'Secret Achievement' : a.name)}</div>
          <div style="font-size:15px;color:var(--text-muted);">${esc(a.secret && !done ? 'Discover this mystery through repeated runs.' : a.desc)}</div>
        </div>`;
      }).join('') + `</div>`;
    }

    openModal(
      'DUNGEON CODEX & COLLECTION',
      `<div class="tabs-row">${tabs.map(([id, label]) => `<button class="tab-btn ${tab === id ? 'active' : ''}" data-cx="${id}">${label}</button>`).join('')}</div>${content}`,
      `<button class="pixel-btn" onclick="ORD.UI.closeModal()">Close</button>`,
      'wide'
    );
    document.querySelectorAll('[data-cx]').forEach(b => b.onclick = () => showCodex(b.dataset.cx));
  }

  function showStatistics() {
    const st = ORD.State;
    const s = st.stats;
    const cards = [
      ['Total Runs', s.totalRuns],
      ['Successful Runs', s.successfulRuns],
      ['Failed Runs', s.failedRuns],
      ['Enemies Defeated', s.enemiesDefeated],
      ['Bosses Defeated', s.bossesDefeated],
      ['Total Gold Collected', s.goldCollected],
      ['Total Damage Dealt', s.damageDealt],
      ['Total Damage Taken', s.damageReceived],
      ['Rare Items Found', s.rareItemsFound],
      ['Rooms Discovered', `${st.codex.rooms.length}/${ORD.ROOM_TYPES.length}`],
      ['Highest Level', s.highestLevel],
      ['Achievements', `${st.achievements.length}/${ORD.ACHIEVEMENTS.length}`],
    ];
    openModal(
      'STATISTICS',
      `<div class="stats-grid">${cards.map(([l, v]) => `<div class="stat-box"><div class="stat-box-label">${l}</div><div class="stat-box-val">${v}</div></div>`).join('')}</div>`,
      `<button class="pixel-btn" onclick="ORD.UI.closeModal()">Close</button>`,
      'wide'
    );
  }

  function showSettings() {
    const s = ORD.State ? ORD.State.settings : ORD.Save.defaultSettings();
    const body = `
      <div class="settings-list">
        <div class="setting-row"><span>Master Volume</span><input type="range" min="0" max="1" step="0.05" id="set-master" value="${s.masterVolume}" /></div>
        <div class="setting-row"><span>Music Volume</span><input type="range" min="0" max="1" step="0.05" id="set-music" value="${s.musicVolume}" /></div>
        <div class="setting-row"><span>SFX Volume</span><input type="range" min="0" max="1" step="0.05" id="set-sfx" value="${s.sfxVolume}" /></div>
        <div class="setting-row"><span>Mute All Audio</span><input type="checkbox" id="set-mute" ${s.muted ? 'checked' : ''} /></div>
        <div class="setting-row"><span>Animations</span><input type="checkbox" id="set-anim" ${s.animations ? 'checked' : ''} /></div>
        <div class="setting-row"><span>Screen Shake</span><input type="checkbox" id="set-shake" ${s.screenShake ? 'checked' : ''} /></div>
        <div class="setting-row"><span>Damage Numbers</span><input type="checkbox" id="set-dmg" ${s.showDamageNumbers ? 'checked' : ''} /></div>
        <div class="setting-row"><span>Combat Log</span><input type="checkbox" id="set-log" ${s.showCombatLog ? 'checked' : ''} /></div>
        <div class="setting-row"><span>Reduced Motion</span><input type="checkbox" id="set-reduced" ${s.reducedMotion ? 'checked' : ''} /></div>
        <div class="setting-row"><span>Reset Save Data</span><button class="pixel-btn small danger" id="set-reset">Reset Save</button></div>
      </div>`;
    openModal('SETTINGS', body, `<button class="pixel-btn primary" id="set-done">Done</button>`, 'narrow');

    const sync = () => {
      if (!ORD.State) return;
      const t = ORD.State.settings;
      t.masterVolume = Number($('set-master').value);
      t.musicVolume = Number($('set-music').value);
      t.sfxVolume = Number($('set-sfx').value);
      t.muted = $('set-mute').checked;
      t.animations = $('set-anim').checked;
      t.screenShake = $('set-shake').checked;
      t.showDamageNumbers = $('set-dmg').checked;
      t.showCombatLog = $('set-log').checked;
      t.reducedMotion = $('set-reduced').checked;
      applySettings();
      updateTopbar();
      ORD.Save.save(ORD.State);
    };
    ['set-master','set-music','set-sfx','set-mute','set-anim','set-shake','set-dmg','set-log','set-reduced']
      .forEach(id => $(id).addEventListener('change', sync));
    $('set-done').onclick = () => { sync(); closeModal(); if (ORD.Screen === 'dungeon') renderDungeon(); };
    $('set-reset').onclick = () => {
      if (confirm('Permanently delete your saved progress and start over?')) {
        ORD.Save.clear();
        ORD.State = null;
        closeModal();
        toast('Save data cleared.', 'bad');
        renderMenu();
      }
    };
  }

  function showCredits() {
    openModal(
      'CREDITS',
      `<div style="text-align:center;line-height:1.8;">
         <div style="font-family:var(--font-pixel);font-size:13px;color:var(--gold-bright);margin-bottom:10px;">ONE ROOM DUNGEON v${ORD.VERSION}</div>
         <p>A Dark Fantasy Pixel-Art Roguelike built with pure HTML5, CSS3, JavaScript, Canvas API, and Web Audio synthesis.</p>
         <p style="margin-top:10px;color:var(--purple-bright);">Every room is unique. Every run is one room.</p>
         <p style="margin-top:14px;color:var(--text-muted);">No mandatory backend · Zero paid APIs · LocalStorage saves</p>
       </div>`,
      `<button class="pixel-btn primary" onclick="ORD.UI.closeModal()">Close</button>`,
      'narrow'
    );
  }

  return {
    toast, openModal, closeModal, updateTopbar, applySettings,
    renderMenu, renderHub, renderDungeon, triggerShake,
    showInventory, showCodex, showStatistics, showSettings, showCredits,
  };
})();
