(function () {
  'use strict';

  const ICON_PATHS = {
    anvil: '<path d="M4 10h16l-2 4H6z"/><path d="M8 14v4h8v-4"/><path d="M5 19h14"/><path d="M12 4v3m-3-2l1.5 2M15 5l-1.5 2"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5c0-1 1.1-1.5 2.5-1.5s2.5.5 2.5 1.5-1.1 1.5-2.5 1.5-2.5.5-2.5 1.5 1.1 1.5 2.5 1.5 2.5-.5 2.5-1.5"/>',
    sliders: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3.5 18.5c0-2.5 2.5-4 5.5-4s5.5 1.5 5.5 4"/><circle cx="16.5" cy="9" r="2.3"/><path d="M15.5 14.8c2.2.3 4 1.6 4 3.7"/>',
    bag: '<path d="M6 9h12l1 11H5z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
    book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M8 4v16"/>',
    sword: '<path d="M19 5l-9 9M14 5h5v5"/><path d="M8 12l4 4M5 19l4-4"/>',
    leaf: '<path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14z"/><path d="M5 19l8-8"/>',
    spark: '<path d="M12 3l2.2 6.3L20.5 12l-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.2z"/>',
    wind: '<path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5"/><path d="M3 12h15a2.5 2.5 0 1 1-2.5 2.5"/><path d="M3 16h8"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
    axe: '<path d="M6 19L16 9"/><path d="M13 6c3-1 6 1 6 5-2 1-4 1-6-1z"/>',
    spear: '<path d="M5 19L18 6"/><path d="M14 5l5 1-1 5z"/>',
    staff: '<path d="M6 19L17 8"/><circle cx="18" cy="7" r="2.3"/>',
    dagger: '<path d="M7 17l9-9"/><path d="M11 6l3 3M5 19l2-2"/>',
    bow: '<path d="M7 4c6 4 6 12 0 16"/><path d="M7 4v16"/><path d="M5 12h13m-2-2l2 2-2 2"/>',
    hero: '<circle cx="12" cy="7" r="3"/><path d="M6 20v-4c0-2.5 2.7-4 6-4s6 1.5 6 4v4"/>',
    npc: '<circle cx="12" cy="7" r="2.8"/><path d="M7 19v-3c0-2 2.2-3.5 5-3.5s5 1.5 5 3.5v3"/>',
    chest: '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M4 13h16M12 11v4"/>',
    flame: '<path d="M12 3c3 3.5 5 6.3 5 9.5a5 5 0 1 1-10 0c0-2.5 1.5-4.5 3-6.5.5 1.5 1.5 2 2 2z"/>',
    door: '<path d="M6 20V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14"/><path d="M4 20h16"/><circle cx="15" cy="12" r="1"/>',
    tree: '<path d="M12 4l-6 8h4l-3 5h10l-3-5h4z"/><path d="M12 17v3"/>',
    mountain: '<path d="M3 19l6-11 4 6 3-4 5 9z"/>',
    wave: '<path d="M3 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
    skull: '<circle cx="12" cy="10" r="6"/><path d="M9 16v3h6v-3"/><circle cx="10" cy="10" r="1"/><circle cx="14" cy="10" r="1"/>',
    crown: '<path d="M4 17l2-9 6 4 6-4 2 9z"/><path d="M4 19h16"/>',
    inn: '<path d="M3 11l9-7 9 7"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
    brokenSword: '<path d="M4.5 19.5l3-3"/><path d="M5.5 14l4.5 4.5"/><path d="M8 16l5.5-5.5 1.5 1.5"/><path d="M16.5 8.5l3.5-3.5-.5 3-2 2"/><path d="M15 6.5l.8-1.8M18.5 11l1.8-.6"/>',
    pick: '<path d="M4 9c4-4.5 12-4.5 16 0"/><path d="M12 6.5V21"/>',
    horns: '<path d="M7 10c-2-1-3-3.5-2.5-6 1.5 1.5 3 2.5 4.5 3"/><path d="M17 10c2-1 3-3.5 2.5-6-1.5 1.5-3 2.5-4.5 3"/><circle cx="12" cy="13" r="5.5"/><circle cx="10" cy="12.5" r=".8"/><circle cx="14" cy="12.5" r=".8"/><path d="M10 16.5h4"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'
  };

  const ENEMY_ART = {
    slime: '<path d="M10 38c0-14 6-24 14-24s14 10 14 24c0 4-4 6-14 6s-14-2-14-6z"/><circle cx="19" cy="27" r="2"/><circle cx="29" cy="27" r="2"/>',
    goblin: '<path d="M14 18l-6-4 4 9"/><path d="M34 18l6-4-4 9"/><circle cx="24" cy="20" r="8"/><path d="M16 40c0-6 3.5-10 8-10s8 4 8 10"/><path d="M20 19h2M26 19h2M21 24h6"/>',
    wolf: '<path d="M12 36l4-16 4 5h8l4-5 4 16"/><path d="M16 26l-2 14M32 26l2 14"/><circle cx="20" cy="22" r="1.5"/><circle cx="28" cy="22" r="1.5"/><path d="M22 27h4l-2 3z"/>',
    wisp: '<path d="M24 6c8 8 12 15 12 22a12 12 0 1 1-24 0c0-6 3-11 7-16 1 3 3 5 5 5z"/><circle cx="20" cy="28" r="1.8"/><circle cx="28" cy="28" r="1.8"/>',
    golem: '<path d="M14 12h20l4 10-3 18H13L10 22z"/><path d="M18 20h12"/><path d="M17 30h14"/><path d="M8 22l-3 12M40 22l3 12"/>',
    bat: '<path d="M24 19c-3 0-5 2.5-5 5.5s2 5.5 5 5.5 5-2.5 5-5.5-2-5.5-5-5.5z"/><path d="M19 24c-4-6-9-7-14-4 3 1 4 4 4 7 3-2 6-2 10 0"/><path d="M29 24c4-6 9-7 14-4-3 1-4 4-4 7-3-2-6-2-10 0"/><path d="M21.5 19.5l-1.5-4M26.5 19.5l1.5-4"/><circle cx="22" cy="24" r="1"/><circle cx="26" cy="24" r="1"/>',
    lizard: '<path d="M6 31c4-6 10-9 18-9s12 2 15 5l5-1-3 6c-4 3-10 4-17 4-8 0-12 1-18-5z"/><path d="M14 33l-2 7M22 35l1 6M31 34l2 6"/><circle cx="36" cy="28" r="1.3"/><path d="M6 31l-3 4"/><path d="M18 24l2-3 2 3 2-3 2 3"/>',
    kobold: '<path d="M17 21l-4-8 6 4"/><path d="M31 21l4-8-6 4"/><path d="M17 22c0-5 3-8 7-8s7 3 7 8-3 7-7 7-7-2-7-7z"/><path d="M14 42c0-6 4-10 10-10s9 4 9 10"/><path d="M33 35l8-10"/><path d="M37 22c2 0 5 1 6 4"/><circle cx="21.5" cy="21" r="1.2"/><circle cx="26.5" cy="21" r="1.2"/>',
    serpent: '<path d="M10 42c0-8 10-8 10-16s-8-8-8-14c0-5 5-8 11-8s11 4 11 9c0 4-3 6-6 6"/><path d="M28 19c6 2 10 7 10 13 0 7-6 10-12 10H10"/><circle cx="19.5" cy="10" r="1.5"/><circle cx="26.5" cy="10" r="1.5"/><path d="M22 15l1 3.5 1-3.5"/><path d="M18 30l3 2M30 28l-2 3M24 38l1-3"/>',
    jelly: '<path d="M10 24c0-9 6-15 14-15s14 6 14 15c-3 2-6 2-9 0-2 2-8 2-10 0-3 2-6 2-9 0z"/><path d="M15 27c0 5-2 8 0 13M21 27c0 6 2 9 0 14M27 27c0 6-2 9 0 14M33 27c0 5 2 8 0 13"/><circle cx="20" cy="18" r="1.4"/><circle cx="28" cy="18" r="1.4"/>',
    fishman: '<path d="M16 20c0-6 4-10 9-10s8 4 8 9l5-4-1 7 4 2-6 2c-1 3-5 5-10 5-5 0-9-4-9-11z"/><circle cx="21" cy="17" r="1.5"/><path d="M19 23h6"/><path d="M14 44c0-7 4-12 11-12s10 5 10 12"/><path d="M36 30l6-6M40 22l4 4M38 26l4-4"/>',
    crab: '<path d="M12 30c0-6 5-10 12-10s12 4 12 10-5 8-12 8-12-2-12-8z"/><path d="M19 20l-2-5M29 20l2-5"/><circle cx="17" cy="14" r="1.6"/><circle cx="31" cy="14" r="1.6"/><path d="M12 28c-4-1-7-4-7-9 3 0 5 1 6 3 0-3 2-5 4-5 1 3 0 6-2 8"/><path d="M36 28c4-1 7-4 7-9-3 0-5 1-6 3 0-3-2-5-4-5-1 3 0 6 2 8"/><path d="M15 36l-4 5M20 38l-2 5M28 38l2 5M33 36l4 5"/>',
    yeti: '<path d="M15 20c0-8 4-13 9-13s9 5 9 13"/><path d="M15 20c-4 2-7 7-7 13l4 1 2-6"/><path d="M33 20c4 2 7 7 7 13l-4 1-2-6"/><path d="M14 26c0 9 3 16 10 16s10-7 10-16"/><path d="M18 42l-1 3M30 42l1 3"/><circle cx="20.5" cy="17" r="1.5"/><circle cx="27.5" cy="17" r="1.5"/><path d="M21 22h6"/><path d="M19 30l2 2 3-2 3 2 2-2"/>',
    dragon: '<path d="M12 40c2-8 6-14 12-16"/><path d="M24 24c-2-6 0-12 5-14l3-5 2 6c3 1 5 4 5 7l-5 1"/><circle cx="32" cy="13" r="1.4"/><path d="M24 24c5 1 9 5 10 11 1 5-2 8-7 8H12"/><path d="M20 28c-5-5-12-6-16-4 3 2 4 5 4 8 2-2 5-3 8-2"/><path d="M22 34l-2 9M29 35l1 8"/><path d="M36 42c4 0 7-2 8-5"/>',
    knight: '<path d="M17 16c0-5 3-9 7-9s7 4 7 9v5H17z"/><path d="M17 15h14"/><path d="M22 18h4"/><path d="M24 4v3"/><path d="M14 44l2-17c1-3 4-5 8-5s7 2 8 5l2 17"/><path d="M20 30h8M24 26v12"/><path d="M36 12l-2 26"/><path d="M33 33h6"/><path d="M10 24c0 8 2 12 5 14l1-12z"/>',
    demon: '<path d="M16 14c-3-2-5-6-4-10 2 2 4 4 7 5"/><path d="M32 14c3-2 5-6 4-10-2 2-4 4-7 5"/><path d="M16 17c0-5 4-8 8-8s8 3 8 8-3 9-8 9-8-4-8-9z"/><path d="M20 17l3 1M28 17l-3 1"/><path d="M21 22h6"/><path d="M10 44c0-10 6-16 14-16s14 6 14 16"/><path d="M10 30c-4-3-6-8-5-13 3 3 6 5 10 6"/><path d="M38 30c4-3 6-8 5-13-3 3-6 5-10 6"/><path d="M24 30v10M19 34l5 3 5-3"/>'
  };

  function iconSvg(name, cls = '') {
    const paths = ICON_PATHS[name] || ICON_PATHS.spark;
    return `<span class="svg-icon ${cls}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg></span>`;
  }

  function enemySvg(artKey) {
    const body = ENEMY_ART[artKey] || ENEMY_ART.slime;
    return `<svg class="enemy-art" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function hydrateIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => {
      const name = el.getAttribute('data-icon');
      const paths = ICON_PATHS[name] || ICON_PATHS.spark;
      el.classList.add('svg-icon');
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
    });
  }

  // 画像生成AIで描いた絵（js/sprites.js）。無いものは SVG で出す
  const SPR = window.BF_SPRITES || { chips: {}, enemies: {} };
  const chipPos = (i, n) => (n > 1 ? `${(i / (n - 1)) * 100}%` : '0%');
  if (SPR.url) {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--chip-url', `url("${new URL(SPR.url, document.baseURI).href}")`);
    rootStyle.setProperty('--chip-size', `${SPR.cols * 100}% ${SPR.rows * 100}%`);
    document.documentElement.classList.add('has-chips');
  }

  function hasChip(name) {
    return !!(SPR.url && SPR.chips[name]);
  }

  // 背景に重ねるときの位置（background-position の 1 つ分）
  function chipBgPos(name) {
    const [c, r] = SPR.chips[name];
    return `${chipPos(c, SPR.cols)} ${chipPos(r, SPR.rows)}`;
  }

  function chipStyle(name) {
    const [c, r] = SPR.chips[name];
    return `--sx:${chipPos(c, SPR.cols)};--sy:${chipPos(r, SPR.rows)}`;
  }

  // 16x16 ドットの絵。無ければ空の文字列
  function chipHtml(name, cls = '') {
    return hasChip(name) ? `<span class="chip ${cls}" style="${chipStyle(name)}" aria-hidden="true"></span>` : '';
  }

  function weaponIcon(w) {
    return chipHtml(`w_${w.id}`, 'chip-icon') || iconSvg(w.icon);
  }

  // 絵が無い道具は、データの icon（SVG）で出す
  function itemIcon(id) {
    const it = window.GameData && window.GameData.ITEMS && window.GameData.ITEMS[id];
    return chipHtml(`i_${id}`, 'chip-icon') || (it && it.icon ? iconSvg(it.icon, 'item-svg') : '');
  }

  // 魔物の絵: ドット絵（e_<id>）→ 画像生成AIの絵 → 線画 の順に使う
  function enemyArt(id, artKey) {
    if (hasChip('e_' + id)) {
      const boss = id.startsWith('boss_') ? ' enemy-boss' : '';
      return `<span class="chip enemy-art enemy-chip${boss}" style="${chipStyle('e_' + id)}" aria-hidden="true"></span>`;
    }
    const url = SPR.enemies && SPR.enemies[id];
    return url ? `<img class="enemy-art enemy-img" src="${url}" alt="" draggable="false">` : enemySvg(artKey);
  }

  window.Icons = { chipBgPos, iconSvg, enemySvg, hydrateIcons, hasChip, chipStyle, chipHtml, weaponIcon, itemIcon, enemyArt };
})();
