// 隠し蔵（クリア後の自動で作られるダンジョン）
// 目録（レベル・種・見た目・階の数）から、毎回同じ形の階を作る。魔物と宝箱の強さはレベルに合わせてどこまでも上がる。
(function () {
  'use strict';

  const { ENEMIES, WEAPONS } = window.GameData;

  // 同じ種からは同じ並びの数を出す乱数
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

  // 見た目ごとの、マスの絵・名前・出る魔物・番人の元になる魔物
  const THEMES = {
    cave: { tileset: 'cave', suffix: '坑蔵', pool: ['cave_bat', 'kobold', 'rock_lizard'], strong: ['ore_golem'], boss: 'boss_volg' },
    seacave: { tileset: 'seacave', suffix: '潮蔵', pool: ['jelly', 'fishman', 'ghost_sailor', 'shell_knight'], strong: ['deep_eel'], boss: 'boss_karkinos' },
    ice: { tileset: 'ice', suffix: '氷蔵', pool: ['snow_wolf', 'frost_wisp', 'yeti', 'frost_drake'], strong: ['ice_sentinel', 'frost_giant'], boss: 'boss_frosbel' },
    castle: { tileset: 'castle', suffix: '宝蔵', pool: ['imp', 'wraith', 'shade_knight', 'gargoyle'], strong: ['abyss_captain', 'bone_dragon'], boss: 'abyss_captain' },
    shrine: { tileset: 'shrine', suffix: '石蔵', pool: ['wolf', 'wisp', 'hobgoblin', 'goblin'], strong: ['hobgoblin'], boss: 'boss_grana' }
  };
  const THEME_IDS = Object.keys(THEMES);
  const ADJ = ['錆びた', '凍てつく', '沈んだ', '忘れられた', '埃まみれの', '黄昏の', '封じられた', '七重の', '眠れる', '名もなき', '崩れかけの', '灯りのない'];
  const VAULT_WEAPONS = ['vault_blade', 'vault_spear', 'vault_staff', 'vault_bow'];
  const BASE_LV = 23;

  // 新しい目録を作る（seed を渡さなければ、ばらばらに決める）
  function makeMap(uid, lv, seed) {
    const s = seed != null ? seed >>> 0 : Math.floor(Math.random() * 4294967296);
    const r = rng(s);
    const theme = pick(r, THEME_IDS);
    const name = pick(r, ADJ) + THEMES[theme].suffix;
    const floors = lv < 30 ? 3 : lv < 45 ? 4 : 5;
    return { uid, lv, seed: s, theme, name, floors, cleared: 0 };
  }

  // ---------- 強さ ----------
  const mean = (ids, k) => ids.reduce((s, id) => s + ENEMIES[id][k], 0) / ids.length;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // レベル lv の基準の強さ（Lv23 の魔王城の魔物くらいから、レベルに合わせて上がる）
  function baseStats(lv) {
    const r = Math.max(0.5, lv / BASE_LV);
    return {
      maxHp: 750 * Math.pow(r, 1.5), atk: 100 * r, def: 25 * r, spd: 12 * Math.sqrt(r),
      exp: 380 * Math.pow(r, 1.8), gold: 270 * Math.pow(r, 1.4)
    };
  }

  // 魔物 id をレベル lv の強さにする。番人は1体で戦うので、HPと報酬を大きくし、2回動く
  function foeStats(id, lv, themeId, guardian) {
    const b = baseStats(lv);
    if (guardian) {
      return {
        maxHp: Math.round(b.maxHp * 6), atk: Math.round(b.atk * 0.85), def: Math.round(b.def * 1.2),
        spd: Math.round(b.spd * 1.1), exp: Math.round(b.exp * 8), gold: Math.round(b.gold * 8), actions: 2
      };
    }
    const pool = (THEMES[themeId] || THEMES.castle).pool;
    const e = ENEMIES[id];
    const shape = (k, lo, hi) => clamp(e[k] / mean(pool, k), lo, hi);
    return {
      maxHp: Math.round(b.maxHp * shape('maxHp', 0.6, 3.5)),
      atk: Math.round(b.atk * shape('atk', 0.8, 1.35)),
      def: Math.round(b.def * shape('def', 0.5, 1.6)),
      spd: Math.round(b.spd * shape('spd', 0.6, 1.5)),
      exp: Math.round(b.exp * shape('exp', 0.6, 3)),
      gold: Math.round(b.gold * shape('gold', 0.6, 3)),
      actions: 1
    };
  }

  // ---------- 宝箱の中身 ----------
  const ITEM_LOOT = [['hi_potion', 3], ['elixir', 1], ['revive_leaf', 2], ['mana_drop', 2], ['moon_drop', 1]];
  function lootFor(r, lv, id) {
    const roll = r();
    if (roll < 0.4) {
      const amount = Math.round((lv * 40 * (0.8 + r() * 0.6)) / 10) * 10;
      return { id, rewardType: 'gold', amount, label: `${amount} G` };
    }
    if (roll < 0.8) {
      const [itemId, base] = pick(r, ITEM_LOOT);
      const qty = base + Math.floor(lv / 30);
      return { id, rewardType: 'item', rewardId: itemId, qty, label: `${window.GameData.ITEMS[itemId].name} x${qty}` };
    }
    const vaultRate = Math.min(0.6, 0.15 + (lv - 25) * 0.015);
    const late = Object.values(WEAPONS).filter((w) => !w.vault && w.price > 0 && w.atk + w.matk >= 40).map((w) => w.id);
    const wid = r() < vaultRate || !late.length ? pick(r, VAULT_WEAPONS) : pick(r, late);
    return { id, rewardType: 'weapon', rewardId: wid, label: WEAPONS[wid].name };
  }

  // 番人が落とす武器
  function guardianDrop(seed) {
    return pick(rng(seed ^ 0x5bd1e995), VAULT_WEAPONS);
  }

  // ---------- 階の形 ----------
  const W = 24;
  const H = 20;

  function carveRooms(r) {
    const grid = Array.from({ length: H }, () => Array(W).fill('#'));
    const rooms = [];
    for (let tries = 0; tries < 200 && rooms.length < 8; tries++) {
      const w = 3 + Math.floor(r() * 4);
      const h = 3 + Math.floor(r() * 3);
      const x = 1 + Math.floor(r() * (W - w - 2));
      const y = 1 + Math.floor(r() * (H - h - 2));
      const hit = rooms.some((o) => x - 1 <= o.x + o.w && o.x - 1 <= x + w && y - 1 <= o.y + o.h && o.y - 1 <= y + h);
      if (hit) continue;
      rooms.push({ x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
    }
    rooms.forEach((rm) => {
      for (let yy = rm.y; yy < rm.y + rm.h; yy++) for (let xx = rm.x; xx < rm.x + rm.w; xx++) grid[yy][xx] = '.';
    });
    // 部屋を順につなぐ（L字の通路）。ときどき輪になる道も足す
    const dig = (a, b) => {
      const horizFirst = r() < 0.5;
      let x = a.cx;
      let y = a.cy;
      const stepX = () => { while (x !== b.cx) { x += Math.sign(b.cx - x); grid[y][x] = '.'; } };
      const stepY = () => { while (y !== b.cy) { y += Math.sign(b.cy - y); grid[y][x] = '.'; } };
      if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
    };
    for (let i = 1; i < rooms.length; i++) dig(rooms[i - 1], rooms[i]);
    if (rooms.length > 3) dig(rooms[0], rooms[2 + Math.floor(r() * (rooms.length - 2))]);
    return { grid, rooms };
  }

  // 歩いて何歩か（届かないマスは Infinity）
  function distances(grid, sx, sy) {
    const d = Array.from({ length: H }, () => Array(W).fill(Infinity));
    d[sy][sx] = 0;
    const q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        if (grid[ny] && grid[ny][nx] === '.' && d[ny][nx] === Infinity) { d[ny][nx] = d[y][x] + 1; q.push([nx, ny]); }
      });
    }
    return d;
  }

  const groupLabel = (ids) => [...new Set(ids)].map((id) => ENEMIES[id].name).join('と');

  // 目録 m の floor 階を作る。返す map は MAPS.deep に入れる。groups は ENCOUNTER_GROUPS に足す
  // exit: 蔵から出たときに戻る場所 { mapId, x, y, label }
  function buildFloor(m, floor, exit) {
    const theme = THEMES[m.theme] || THEMES.castle;
    const lv = m.lv + (floor - 1);
    const r = rng((m.seed * 31 + floor * 7919) >>> 0);
    let made = carveRooms(r);
    // 部屋が少なすぎる形は作り直す（種から決まるので、何度やっても同じ形になる）
    for (let i = 0; i < 5 && made.rooms.length < 4; i++) made = carveRooms(r);
    const { grid, rooms } = made;
    const start = rooms[0];
    const dist = distances(grid, start.cx, start.cy);
    const far = rooms.slice(1).reduce((a, b) => (dist[b.cy][b.cx] > dist[a.cy][a.cx] ? b : a), rooms[1]);
    const last = floor >= m.floors;
    const used = new Set();
    const key = (x, y) => `${x},${y}`;
    const take = (x, y) => used.add(key(x, y));
    const entry = { x: start.cx, y: start.cy + 1 };
    take(start.cx, start.cy);
    take(entry.x, entry.y);

    const portals = [{
      x: start.cx, y: start.cy, toMap: exit.mapId, toX: exit.x, toY: exit.y,
      label: exit.label, chip: 'stairs_up', deepExit: true
    }];
    take(far.cx, far.cy);
    if (!last) {
      portals.push({ x: far.cx, y: far.cy, toMap: 'deep', toX: 0, toY: 0, label: `${floor + 1}階へ下りる`, chip: 'stairs_down', deepDown: true });
    }

    // まだ何も無い床のマス（入口から離れた所）
    const freeCells = [];
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        if (grid[y][x] === '.' && dist[y][x] >= 4 && dist[y][x] < Infinity) freeCells.push([x, y]);
      }
    }
    const takeFree = (inRoom) => {
      for (let i = 0; i < 60; i++) {
        const [x, y] = pick(r, freeCells);
        if (used.has(key(x, y))) continue;
        if (inRoom && !rooms.some((rm) => x >= rm.x && x < rm.x + rm.w && y >= rm.y && y < rm.y + rm.h)) continue;
        take(x, y);
        return [x, y];
      }
      return null;
    };

    const groups = {};
    const enemies = [];
    const count = 3 + floor + Math.floor(r() * 2);
    for (let i = 0; i < count; i++) {
      const at = takeFree(false);
      if (!at) break;
      const strong = floor >= 2 && i === 0 && r() < 0.7;
      const size = 2 + (r() < 0.25 + floor * 0.1 ? 1 : 0);
      const ids = strong ? [pick(r, theme.strong), pick(r, theme.pool)] : Array.from({ length: size }, () => pick(r, theme.pool));
      const gid = `dp_g${i}`;
      groups[gid] = ids;
      enemies.push({ id: `dp_e${i}`, x: at[0], y: at[1], group: gid, label: groupLabel(ids), roam: !strong, strong, level: lv, theme: m.theme });
    }
    if (last) {
      groups.dp_gb = [theme.boss];
      enemies.push({
        id: 'dp_boss', x: far.cx, y: far.cy, group: 'dp_gb', label: `${m.name}の番人`,
        roam: false, isBoss: true, guardian: true, level: lv, theme: m.theme
      });
    }

    const chests = [];
    const chestCount = 2 + Math.floor(r() * 2);
    for (let i = 0; i < chestCount; i++) {
      const at = takeFree(true);
      if (!at) break;
      chests.push({ ...lootFor(r, lv, `dp_${m.uid}_${floor}_c${i}`), x: at[0], y: at[1] });
    }

    const map = {
      id: 'deep', generated: true, tileset: theme.tileset,
      name: `${m.name} ${floor}階`, typeLabel: '隠し蔵', safe: false, dark: false,
      width: W, height: H, recLevel: lv, entry,
      rows: grid.map((row) => row.join('')),
      portals, npcs: [], chests, camps: [], enemies
    };
    return { map, groups };
  }

  window.Deep = { THEMES, VAULT_WEAPONS, makeMap, buildFloor, foeStats, guardianDrop };
})();
