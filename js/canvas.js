/* ============================================================
   ONE ROOM DUNGEON — Animated Pixel-Art Canvas Renderer
   Renders: Main Menu background, Last Campfire hub, and
   the One Room Dungeon battleground with FX & damage numbers.
   ============================================================ */
window.ORD = window.ORD || {};

ORD.Canvas = (function () {
  let rafId = null;
  let mode = 'none'; // 'menu' | 'hub' | 'dungeon'
  let canvasEl = null;
  let ctx = null;
  let t = 0;

  let particles = [];
  let floaters = [];
  let heroAnim = { offsetX: 0, flash: 0, castGlow: 0 };
  let enemyAnim = { offsetX: 0, flash: 0 };
  let currentRoom = null;
  let currentEnemy = null;
  let currentEncounter = null;
  let currentClassId = 'warrior';
  let chestOpen = false;

  function initParticles(count, kind) {
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        s: 1 + Math.random() * 2.5,
        vy: kind === 'snow' || kind === 'blood' ? 0.04 + Math.random() * 0.06 : -(0.02 + Math.random() * 0.05),
        vx: (Math.random() - 0.5) * 0.03,
        a: 0.25 + Math.random() * 0.65,
      });
    }
  }

  function attach(el, newMode) {
    stop();
    canvasEl = el;
    if (!canvasEl) return;
    ctx = canvasEl.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    mode = newMode;
    floaters = [];
    initParticles(newMode === 'hub' ? 32 : 28, currentRoom ? currentRoom.particle : 'ember');
    const loop = () => {
      t += 0.016;
      resizeIfNeeded();
      render();
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    mode = 'none';
  }

  function resizeIfNeeded() {
    if (!canvasEl) return;
    const rect = canvasEl.getBoundingClientRect();
    const targetW = Math.max(240, Math.floor(rect.width));
    const targetH = Math.max(150, Math.floor(rect.height));
    if (canvasEl.width !== targetW || canvasEl.height !== targetH) {
      canvasEl.width = targetW;
      canvasEl.height = targetH;
      if (ctx) ctx.imageSmoothingEnabled = false;
    }
  }

  function setScene(opts) {
    if (opts.room !== undefined) {
      currentRoom = opts.room;
      initParticles(28, currentRoom ? currentRoom.particle : 'dust');
    }
    if (opts.enemy !== undefined) currentEnemy = opts.enemy;
    if (opts.encounter !== undefined) currentEncounter = opts.encounter;
    if (opts.classId !== undefined) currentClassId = opts.classId;
    if (opts.chestOpen !== undefined) chestOpen = opts.chestOpen;
  }

  function triggerHeroAttack() {
    heroAnim.offsetX = 28;
    enemyAnim.flash = 1.0;
  }
  function triggerHeroCast() {
    heroAnim.castGlow = 1.0;
    enemyAnim.flash = 0.8;
  }
  function triggerEnemyAttack() {
    enemyAnim.offsetX = -28;
    heroAnim.flash = 1.0;
  }

  function addFloater(text, side, color) {
    if (ORD.State && ORD.State.settings && !ORD.State.settings.showDamageNumbers) return;
    floaters.push({
      text,
      x: side === 'hero' ? 0.27 : side === 'enemy' ? 0.72 : 0.5,
      y: 0.42 + (Math.random() - 0.5) * 0.08,
      vy: -0.22,
      life: 1.2,
      color: color || '#FFE169',
    });
  }

  function spawnBurst(side, color, count = 12) {
    const cx = side === 'hero' ? 0.27 : side === 'enemy' ? 0.72 : 0.5;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: cx,
        y: 0.55,
        s: 2 + Math.random() * 3,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.05 - Math.random() * 0.25,
        a: 1,
        color,
        burst: true,
        life: 0.65,
      });
    }
  }

  function drawParticles(w, h, defaultColor) {
    const animOn = !ORD.State || !ORD.State.settings || (ORD.State.settings.animations && !ORD.State.settings.reducedMotion);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (animOn) {
        p.x += p.vx * 0.016;
        p.y += p.vy * 0.016;
      }
      if (p.burst) {
        p.life -= 0.016;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color || defaultColor;
        ctx.fillRect(p.x * w, p.y * h, p.s, p.s);
        continue;
      }
      if (p.y < -0.05) p.y = 1.05;
      if (p.y > 1.05) p.y = -0.05;
      if (p.x < 0) p.x = 1;
      if (p.x > 1) p.x = 0;
      ctx.globalAlpha = p.a * (0.65 + 0.35 * Math.sin(t * 3 + i));
      ctx.fillStyle = p.color || defaultColor;
      ctx.fillRect(Math.floor(p.x * w), Math.floor(p.y * h), Math.ceil(p.s), Math.ceil(p.s));
    }
    ctx.globalAlpha = 1;
  }

  function drawStoneWall(w, h, wallColor, floorColor, accent) {
    const horizon = Math.floor(h * 0.56);
    // Wall
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, w, horizon);

    // Brick rows
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    const bh = 22;
    for (let y = 0; y < horizon; y += bh) {
      ctx.fillRect(0, y, w, 2);
      const offset = ((y / bh) % 2) * 24;
      for (let x = offset; x < w; x += 48) {
        ctx.fillRect(x, y, 2, bh);
      }
    }

    // Center Archway
    const aw = Math.min(180, w * 0.32);
    const ah = horizon * 0.78;
    const ax = (w - aw) / 2;
    const ay = horizon - ah;
    ctx.fillStyle = '#09070C';
    ctx.fillRect(ax, ay + 16, aw, ah - 16);
    ctx.beginPath();
    ctx.arc(w / 2, ay + 24, aw / 2, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 3;
    ctx.strokeRect(ax - 3, ay + 16, aw + 6, ah - 16);
    ctx.globalAlpha = 1;

    // Floor
    ctx.fillStyle = floorColor;
    ctx.fillRect(0, horizon, w, h - horizon);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    for (let y = horizon; y < h; y += 20) {
      ctx.fillRect(0, y, w, 2);
      const step = 44 + ((y - horizon) * 0.25);
      for (let x = 0; x < w; x += step) {
        ctx.fillRect(x, y, 2, 20);
      }
    }

    // Wall sconces / flickering torches
    const torchPositions = [w * 0.14, w * 0.86];
    const flicker = 0.85 + Math.sin(t * 9) * 0.15;
    torchPositions.forEach(tx => {
      const ty = horizon * 0.45;
      const grad = ctx.createRadialGradient(tx, ty, 4, tx, ty, 90 * flicker);
      grad.addColorStop(0, accent + '66');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(tx - 100, ty - 100, 200, 200);

      ctx.fillStyle = '#3B2C20';
      ctx.fillRect(tx - 3, ty, 6, 18);
      ctx.fillStyle = '#FF9F43';
      ctx.fillRect(tx - 4, ty - 9 * flicker, 8, 9 * flicker);
      ctx.fillStyle = '#FFE169';
      ctx.fillRect(tx - 2, ty - 6 * flicker, 4, 5 * flicker);
    });
  }

  function renderMenu(w, h) {
    drawStoneWall(w, h, '#191424', '#0F0C14', '#7A3EC9');
    const grad = ctx.createRadialGradient(w / 2, h * 0.48, 20, w / 2, h * 0.48, w * 0.55);
    grad.addColorStop(0, 'rgba(122, 62, 201, 0.24)');
    grad.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    drawParticles(w, h, '#B89A55');
  }

  function renderHub(w, h) {
    // Starry night sky
    ctx.fillStyle = '#09080E';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      const sx = ((i * 73) % 100) / 100 * w;
      const sy = ((i * 41) % 52) / 100 * h;
      const twinkle = 0.4 + 0.6 * Math.sin(t * 2.5 + i);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = i % 5 === 0 ? '#E2C77E' : '#CFC7DB';
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    // Distant dungeon silhouette
    const horizon = h * 0.58;
    ctx.fillStyle = '#15121C';
    ctx.fillRect(0, horizon - 55, w, 55);
    // Arch gate
    ctx.fillStyle = '#08060B';
    ctx.fillRect(w * 0.42, horizon - 46, w * 0.16, 46);

    // Campfire ground
    ctx.fillStyle = '#17151A';
    ctx.fillRect(0, horizon, w, h - horizon);

    const cx = w * 0.5;
    const cy = h * 0.72;
    const flicker = 0.9 + Math.sin(t * 11) * 0.1;

    // Warm campfire radial glow
    const glow = ctx.createRadialGradient(cx, cy - 10, 6, cx, cy - 10, Math.min(w, h) * 0.48 * flicker);
    glow.addColorStop(0, 'rgba(255, 166, 61, 0.5)');
    glow.addColorStop(0.5, 'rgba(184, 100, 35, 0.18)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Logs & stones
    ctx.fillStyle = '#4A311E';
    ctx.fillRect(cx - 18, cy + 4, 36, 7);
    ctx.fillStyle = '#5D4029';
    ctx.fillRect(cx - 14, cy + 1, 28, 6);
    ctx.fillStyle = '#555555';
    [-22, -12, 0, 12, 20].forEach(ox => ctx.fillRect(cx + ox - 3, cy + 9, 7, 5));

    // Animated pixel fire
    ctx.fillStyle = '#D14B24';
    ctx.fillRect(cx - 11, cy - 16 * flicker, 22, 20 * flicker);
    ctx.fillStyle = '#FF9F43';
    ctx.fillRect(cx - 7, cy - 22 * flicker, 14, 24 * flicker);
    ctx.fillStyle = '#FFE169';
    ctx.fillRect(cx - 4, cy - 13 * flicker, 8, 13 * flicker);

    // Hero resting beside campfire
    const hero = ORD.Sprites.getHeroSprite(currentClassId, 3);
    const bob = Math.round(Math.sin(t * 3) * 2);
    ctx.drawImage(hero, Math.floor(cx - 95), Math.floor(cy - 34 + bob));

    // NPC silhouettes (Anvil left, Shrine right)
    ctx.fillStyle = '#3B3545';
    ctx.fillRect(w * 0.16, cy - 6, 26, 14);
    ctx.fillRect(w * 0.16 + 6, cy - 14, 14, 8);
    ctx.fillStyle = '#9D4EDD';
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 4);
    ctx.fillRect(w * 0.80, cy - 30, 18, 38);
    ctx.fillStyle = '#E2C77E';
    ctx.fillRect(w * 0.80 + 5, cy - 24, 8, 8);
    ctx.globalAlpha = 1;

    drawParticles(w, h, '#FFB547');
  }

  function drawChest(cx, cy, open) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(cx - 28, cy + 16, 56, 8);
    ctx.fillStyle = '#5E3A1C';
    ctx.fillRect(cx - 24, cy - 8, 48, 26);
    ctx.fillStyle = '#B89A55';
    ctx.fillRect(cx - 24, cy - 8, 48, 5);
    ctx.fillRect(cx - 24, cy + 13, 48, 5);
    ctx.fillRect(cx - 4, cy - 4, 8, 10);
    if (open) {
      ctx.fillStyle = '#FFE169';
      ctx.globalAlpha = 0.4 + 0.25 * Math.sin(t * 6);
      ctx.fillRect(cx - 18, cy - 22, 36, 16);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#3D2512';
      ctx.fillRect(cx - 24, cy - 22, 48, 10);
    }
  }

  function renderDungeon(w, h) {
    const r = currentRoom || ORD.ROOM_TYPES[0];
    drawStoneWall(w, h, r.wall, r.floor, r.accent);

    // Decay animations
    heroAnim.offsetX *= 0.82;
    enemyAnim.offsetX *= 0.82;
    heroAnim.flash = Math.max(0, heroAnim.flash - 0.08);
    enemyAnim.flash = Math.max(0, enemyAnim.flash - 0.08);
    heroAnim.castGlow = Math.max(0, heroAnim.castGlow - 0.05);

    const floorY = Math.floor(h * 0.72);
    const bob = Math.round(Math.sin(t * 3.5) * 2.5);

    // Ground shadows
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(w * 0.26, floorY + 18, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hero
    const heroSprite = ORD.Sprites.getHeroSprite(currentClassId, Math.max(2, Math.floor(Math.min(w, h) / 95)));
    const hx = Math.floor(w * 0.26 - heroSprite.width / 2 + heroAnim.offsetX);
    const hy = Math.floor(floorY - heroSprite.height + 16 + bob);

    if (heroAnim.castGlow > 0.05) {
      ctx.globalAlpha = heroAnim.castGlow * 0.6;
      ctx.fillStyle = '#9D4EDD';
      ctx.beginPath();
      ctx.arc(hx + heroSprite.width / 2, hy + heroSprite.height / 2, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(heroSprite, hx, hy);
    if (heroAnim.flash > 0.2) {
      ctx.globalAlpha = heroAnim.flash * 0.6;
      ctx.fillStyle = '#D13A3A';
      ctx.fillRect(hx, hy, heroSprite.width, heroSprite.height);
      ctx.globalAlpha = 1;
    }

    // Encounter Subject on right side
    if (currentEnemy && currentEnemy.hp > 0) {
      const eScale = Math.max(2, Math.floor(Math.min(w, h) / 95));
      const eSprite = ORD.Sprites.getEnemySprite(currentEnemy.id, currentEnemy.color, currentEnemy.tier, eScale);
      const ex = Math.floor(w * 0.72 - eSprite.width / 2 + enemyAnim.offsetX);
      const ey = Math.floor(floorY - eSprite.height + 16 - bob);

      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(w * 0.72, floorY + 18, currentEnemy.tier === 'boss' ? 46 : 30, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(eSprite, ex, ey);
      if (enemyAnim.flash > 0.2) {
        ctx.globalAlpha = enemyAnim.flash * 0.65;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(ex, ey, eSprite.width, eSprite.height);
        ctx.globalAlpha = 1;
      }
    } else if (currentEncounter && currentEncounter.type === 'treasure') {
      drawChest(Math.floor(w * 0.72), floorY - 4, chestOpen);
    } else if (currentEncounter && currentEncounter.type === 'trap') {
      const tx = Math.floor(w * 0.72);
      ctx.fillStyle = '#8B2020';
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 7);
      ctx.fillRect(tx - 32, floorY + 2, 64, 16);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#C9CED6';
      for (let i = -24; i <= 24; i += 12) {
        ctx.beginPath();
        ctx.moveTo(tx + i - 4, floorY + 10);
        ctx.lineTo(tx + i, floorY - 12);
        ctx.lineTo(tx + i + 4, floorY + 10);
        ctx.fill();
      }
    } else if (currentEncounter && (currentEncounter.type === 'event' || currentEncounter.type === 'puzzle' || currentEncounter.type === 'special')) {
      const px = Math.floor(w * 0.72);
      const pulse = 0.7 + 0.3 * Math.sin(t * 5);
      ctx.fillStyle = r.accent;
      ctx.globalAlpha = 0.35 * pulse;
      ctx.beginPath();
      ctx.arc(px, floorY - 22, 34 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#E2C77E';
      ctx.fillRect(px - 10, floorY - 36, 20, 20);
      ctx.fillStyle = '#30105E';
      ctx.fillRect(px - 6, floorY - 32, 12, 12);
    }

    const pColor = r.particle === 'snow' ? '#D6F0FF'
      : r.particle === 'blood' ? '#C73232'
      : r.particle === 'gold' ? '#E2C77E'
      : r.particle === 'ember' ? '#FF9F43'
      : r.particle === 'spore' ? '#7EE065'
      : r.particle === 'void' ? '#E63963'
      : '#A99FC2';
    drawParticles(w, h, pColor);

    // Floating Damage Numbers
    ctx.font = 'bold 16px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.y += f.vy * 0.016;
      f.life -= 0.016;
      if (f.life <= 0) {
        floaters.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = '#000000';
      ctx.fillText(f.text, f.x * w + 2, f.y * h + 2);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x * w, f.y * h);
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    if (!canvasEl || !ctx) return;
    const w = canvasEl.width;
    const h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);
    if (mode === 'menu') renderMenu(w, h);
    else if (mode === 'hub') renderHub(w, h);
    else if (mode === 'dungeon') renderDungeon(w, h);
  }

  return { attach, stop, setScene, triggerHeroAttack, triggerHeroCast, triggerEnemyAttack, addFloater, spawnBurst };
})();
