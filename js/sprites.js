/* ============================================================
   ONE ROOM DUNGEON — Procedural Pixel-Art Sprite Renderer
   Generates crisp original pixel-art characters, monsters,
   bosses, props, and item icons using Canvas pixel grids.
   ============================================================ */
window.ORD = window.ORD || {};

ORD.Sprites = (function () {
  const cache = {};

  function createPixelCanvas(grid, palette, scale = 1) {
    const h = grid.length;
    const w = grid[0].length;
    const c = document.createElement('canvas');
    c.width = w * scale;
    c.height = h * scale;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let y = 0; y < h; y++) {
      const row = grid[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        const col = palette[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    return c;
  }

  // 16x16 Hero Class Grids
  const HERO_GRIDS = {
    warrior: [
      '......YYYY......',
      '.....YSSSSY.....',
      '.....SKSSKS.....',
      '.....SSSSSS.....',
      '....AABBBAAA....',
      '...ABBBBBBBBA...',
      '...ABBBBBBBBA.W.',
      '..DDBBBBBBBB.W..',
      '..DDBBYYYYBB.W..',
      '..DDBBBBBBBB.W..',
      '...BBBBBBBB.GW..',
      '....BB..BB..G...',
      '....BB..BB......',
      '...DDD..DDD.....',
      '...DDD..DDD.....',
      '................',
    ],
    rogue: [
      '.....PPPPPP.....',
      '....PPPPPPPP....',
      '....PPKSSKPP....',
      '....PPSSSSPP....',
      '.....GGGGGG.....',
      '....GGPPPPGG....',
      '...GGGPPPPGGG...',
      '...GG.PPPP.GG...',
      '....PPPPPPPP.W..',
      '....PPYYYYPPW...',
      '....PPPPPPPP....',
      '.....PP..PP.....',
      '.....PP..PP.....',
      '....KKK..KKK....',
      '....KKK..KKK....',
      '................',
    ],
    mage: [
      '.......PP.......',
      '......PPPP......',
      '.....PPPPPP.....',
      '....PPPPPPPP....',
      '....PPKSSKPP..G.',
      '....PPSSSSPP.GYG',
      '.....BBBBBB..G..',
      '....BBBBBBBB.W..',
      '...BBBBYYBBBBW..',
      '...BBBBBBBBBBW..',
      '....BBBBBBBB.W..',
      '....BBBBBBBB.W..',
      '....BBB..BBB.W..',
      '...KKK...KKK.W..',
      '................',
      '................',
    ],
    paladin: [
      '.....YYYYYY.....',
      '....YAAAAAAY....',
      '....AAKSSKAA....',
      '....AASSSSAA....',
      '..YYAABBBBAAYY..',
      '..YYAAYYYYAAYY..',
      '..YYAABBBBAA.W..',
      '..YYAAYYYYAA.W..',
      '...YAABBBBAA.W..',
      '....AABBBBAA.W..',
      '....AAYYYYAAGG..',
      '.....AA..AA..G..',
      '.....AA..AA.....',
      '....YYY..YYY....',
      '....YYY..YYY....',
      '................',
    ],
  };

  const HERO_PALETTES = {
    warrior: { Y: '#B89A55', S: '#E8C5A0', K: '#171717', A: '#9A9EA8', B: '#5E6673', D: '#3E2C1E', W: '#D8DEE9', G: '#B89A55' },
    rogue:   { P: '#2E263D', S: '#E2BA95', K: '#111111', G: '#498A54', Y: '#B89A55', W: '#B7E8C4' },
    mage:    { P: '#4E228F', B: '#2B1554', S: '#E8C9B0', K: '#111111', Y: '#E2C77E', G: '#9D4EDD', W: '#6E4C2E' },
    paladin: { Y: '#E2C77E', A: '#C9CED6', B: '#4B6B9E', S: '#E8C5A0', K: '#171717', W: '#F4F1DE', G: '#B89A55' },
  };

  // 16x16 Monster Archetypes
  const ENEMY_GRIDS = {
    skeleton: [
      '.....WWWWWW.....',
      '....WWWWWWWW....',
      '....WKWWWWKW....',
      '....WWWWWWWW....',
      '.....WWKKWW.....',
      '......WWWW......',
      '....WWWWWWWW....',
      '...WW.WWWW.WW...',
      '...W..WKKW..W...',
      '......WWWW..S...',
      '.....WW..WW.S...',
      '.....WW..WW.S...',
      '.....WW..WW.....',
      '....WW....WW....',
      '................',
      '................',
    ],
    goblin: [
      '................',
      '...GG.GGGG.GG...',
      '...GGGGGGGGGG...',
      '....GKGKKGKG....',
      '....GGGGGGGG....',
      '.....GGKKGG.....',
      '....DDDDDDDD....',
      '...DDGGGGGGDD...',
      '...DD.GGGG.DD.S.',
      '......GGGG..S...',
      '.....GG..GG.....',
      '.....DD..DD.....',
      '....DD....DD....',
      '................',
      '................',
      '................',
    ],
    spider: [
      '................',
      '................',
      '..K...MMMM...K..',
      '.K.K.MMMMMM.K.K.',
      '.K..MMEEMEMM..K.',
      '..KKMMMMMMMMKK..',
      '.K..MMMMMMMM..K.',
      'K..K.MMMMMM.K..K',
      'K.K...MMMM...K.K',
      '......M..M......',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    knight: [
      '.....AAAAAA.....',
      '....AAAAAAAA....',
      '....AKKKKKKA....',
      '....AAEEEEAA....',
      '...AAAAAAAAAA...',
      '..YYAAAAAAAAYY..',
      '..YYAAYYYYAAYY..',
      '..YYAAAAAAAA.W..',
      '...YAAAAAAAA.W..',
      '....AAAAAAAA.W..',
      '....AAYYYYAA.G..',
      '.....AA..AA..G..',
      '.....AA..AA.....',
      '....KKK..KKK....',
      '................',
      '................',
    ],
    slime: [
      '................',
      '................',
      '................',
      '................',
      '......GGGG......',
      '....GGGGGGGG....',
      '...GGWWGGGGGG...',
      '..GGWWGGGGGGGG..',
      '..GGGKGGGGKGGG..',
      '..GGGGGGGGGGGG..',
      '.GGGGGGGGGGGGGG.',
      '.GGGGDDDDDDGGGG.',
      '..DDDDDDDDDDDD..',
      '................',
      '................',
      '................',
    ],
    cultist: [
      '......PPPP......',
      '.....PPPPPP.....',
      '....PPPPPPPP....',
      '....PPKPPKPP....',
      '....PPEPPPEP....',
      '....PPPPPPPP....',
      '...PPYYYYYYPP...',
      '...PPPPPPPPPP.G.',
      '..PPPPPPPPPP..G.',
      '..PP.PPPPPP.P...',
      '.....PPPPPP.....',
      '....PPPPPPPP....',
      '....PPPPPPPP....',
      '...PPPPPPPPPP...',
      '................',
      '................',
    ],
    boss: [
      '..Y..Y.YY.Y..Y..',
      '..YYYYYYYYYYYY..',
      '...YYKKKKKKYY...',
      '...YYKKEEKKEY...',
      '...YYKKKKKKYY...',
      '..YYYYPPPPYYYY..',
      '.YYYPPPPPPPPYYY.',
      '.YYPPYYYYYYPPYY.',
      '.YYPPPPPPPPPPY.W',
      '..YPPPPPPPPPPY.W',
      '..PPPPPPPPPPPP.W',
      '...PPPP..PPPP..W',
      '...PPP....PPP..G',
      '..YYY......YYY..',
      '..YYY......YYY..',
      '................',
    ],
  };

  function getHeroSprite(classId, scale = 3) {
    const key = `hero_${classId}_${scale}`;
    if (cache[key]) return cache[key];
    const grid = HERO_GRIDS[classId] || HERO_GRIDS.warrior;
    const pal = HERO_PALETTES[classId] || HERO_PALETTES.warrior;
    const c = createPixelCanvas(grid, pal, scale);
    cache[key] = c;
    return c;
  }

  function getEnemySprite(enemyId, color, tier, scale = 3) {
    const key = `enemy_${enemyId}_${scale}`;
    if (cache[key]) return cache[key];

    let grid = ENEMY_GRIDS.skeleton;
    if (tier === 'boss') grid = ENEMY_GRIDS.boss;
    else if (enemyId.includes('goblin')) grid = ENEMY_GRIDS.goblin;
    else if (enemyId.includes('spider')) grid = ENEMY_GRIDS.spider;
    else if (enemyId.includes('knight') || enemyId.includes('guardian') || enemyId.includes('captain')) grid = ENEMY_GRIDS.knight;
    else if (enemyId.includes('slime')) grid = ENEMY_GRIDS.slime;
    else if (enemyId.includes('cultist') || enemyId.includes('sorcerer') || enemyId.includes('assassin') || enemyId.includes('shadow')) grid = ENEMY_GRIDS.cultist;

    const pal = {
      W: color || '#D8D2C5',
      K: '#120D14',
      S: '#C9CED6',
      G: color || '#5F9E4C',
      D: '#3B2C20',
      M: color || '#6E4C8C',
      E: tier === 'boss' ? '#FF4D6D' : '#FFE169',
      A: color || '#8E99A6',
      Y: '#B89A55',
      P: color || '#4E228F',
    };
    const finalScale = tier === 'boss' ? scale + 1 : scale;
    const c = createPixelCanvas(grid, pal, finalScale);
    cache[key] = c;
    return c;
  }

  // 12x12 Item Icons
  const ITEM_GRIDS = {
    sword:    ['.........WW.', '........WWW.', '.......WWW..', '......WWW...', '.....WWW....', '.Y..WWW.....', '..YYWW......', '...YY.......', '..G.YY......', '.G...Y......', '............', '............'],
    dagger:   ['............', '........WW..', '.......WWW..', '......WWW...', '.....WWW....', '....WW......', '...YY.......', '..G.Y.......', '............', '............', '............', '............'],
    axe:      ['.....WWW....', '....WWWWW...', '...WWWWWW...', '...WWGWWW...', '.....G......', '.....G......', '.....G......', '.....G......', '.....G......', '.....Y......', '............', '............'],
    staff:    ['........PP..', '.......PYYP.', '........PP..', '.......G....', '......G.....', '.....G......', '....G.......', '...G........', '..G.........', '.G..........', '............', '............'],
    shield:   ['..YYYYYYYY..', '.YGGGGGGGGY.', '.YGGYYYYGGY.', '.YGGGGGGGGY.', '.YGGYYYYGGY.', '..YGGGGGGY..', '..YGGGGGGY..', '...YGGGGY...', '....YGGY....', '.....YY.....', '............', '............'],
    helmet:   ['...YYYYYY...', '..YGGGGGGY..', '.YGGGGGGGGY.', '.YGGKGGKGGY.', '.YGGGGGGGGY.', '.YG.GGGG.GY.', '.Y...YY...Y.', '............', '............', '............', '............', '............'],
    armor:    ['..YY....YY..', '.YGGYYYYGGY.', '.YGGGGGGGGY.', '..GGGGGGGG..', '..GGYYYYGG..', '..GGGGGGGG..', '..GGGGGGGG..', '..GGG..GGG..', '..YY....YY..', '............', '............', '............'],
    ring:     ['............', '....YYYY....', '...YY..YY...', '..YY.PP.YY..', '..Y..PP..Y..', '..YY....YY..', '...YY..YY...', '....YYYY....', '............', '............', '............', '............'],
    amulet:   ['...Y....Y...', '....Y..Y....', '.....YY.....', '....PPPP....', '...PPYYPP...', '...PPYYPP...', '....PPPP....', '.....YY.....', '............', '............', '............', '............'],
    artifact: ['.....YY.....', '....YPPY....', '...YPPPPY...', '..YYPWWPYY..', '..YYPWWPYY..', '...YPPPPY...', '....YPPY....', '.....YY.....', '............', '............', '............', '............'],
    potion:   ['....YYYY....', '.....GG.....', '.....GG.....', '....GGGG....', '...GWWWWG...', '..GWWWWWWG..', '..GWWWWWWG..', '..GWWWWWWG..', '...GWWWWG...', '....GGGG....', '............', '............'],
  };

  function getItemIcon(category, rarityColor, scale = 2) {
    const key = `item_${category}_${rarityColor}_${scale}`;
    if (cache[key]) return cache[key];
    const grid = ITEM_GRIDS[category] || ITEM_GRIDS.artifact;
    const pal = {
      W: category === 'potion' ? (rarityColor || '#D13A3A') : '#E2E6EC',
      Y: '#B89A55',
      G: category === 'potion' ? '#8E99A6' : (rarityColor || '#777777'),
      P: rarityColor || '#9D4EDD',
      K: '#111111',
    };
    const c = createPixelCanvas(grid, pal, scale);
    cache[key] = c;
    return c;
  }

  return { getHeroSprite, getEnemySprite, getItemIcon };
})();
