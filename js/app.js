(function () {
  'use strict';

  const APP_VERSION = '0.54';
  const SAVE_VERSION = 4;

  const {
    RULES, OBJECTIVES, QUESTS, KIND_LABELS, WEAPONS, ITEMS, SKILLS, COMBOS, CHARACTER_DEFS,
    ENEMIES, ENCOUNTER_GROUPS, MAPS, zoneAt, OLD_CHAR_IDS, REGION_BOSSES, STORY, STATUSES, STATUS_RULES
  } = window.GameData;
  const { chipBgPos, iconSvg, hydrateIcons, hasChip, chipStyle, chipHtml, weaponIcon, itemIcon, enemyArt } = window.Icons;

  const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
  const COMBO_SKILL_IDS = new Set(COMBOS.filter((c) => c.skill).map((c) => c.skill));
  const comboTag = (skillId) => (COMBO_SKILL_IDS.has(skillId) ? ' <span class="pill accent">上位</span>' : '');

  let game = null;
  let battle = null;
  let resetting = false;
  // セーブが無いとき（はじめて遊ぶとき・最初からやり直したとき）は、主人公を選ぶ画面を出す
  let needsPick = false;
  let toastTimer = null;
  // ダイアログを開いた時刻と、開いた直後にタップを受け付けない長さ（ミリ秒）
  let modalOpenedAt = 0;
  // 自動テストでは window.__bfModalGuardMs で短くできる（ふだんは 400）
  const MODAL_TAP_GUARD = typeof window.__bfModalGuardMs === 'number' ? window.__bfModalGuardMs : 400;
  // 長押しで歩き続ける: 押している向きとタイマー
  let holdWalk = null;
  let suppressStepClickUntil = 0;
  const HOLD_FIRST_DELAY = 320;  // 押してから歩き続け始めるまで（ミリ秒）
  const HOLD_STEP_INTERVAL = 170; // 歩き続けるときの1歩の間隔（ミリ秒）

  const $ = (id) => document.getElementById(id);

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function makeMember(charId) {
    const def = CHARACTER_DEFS[charId];
    return {
      id: charId,
      lv: 1,
      exp: 0,
      hp: def.base.maxHp,
      mp: def.base.maxMp,
      weaponUid: null,
      bonus: { maxHp: 0, maxMp: 0, atk: 0, matk: 0, def: 0, spd: 0 },
      skills: [...(def.startSkills || [])],
      traits: [],
      brokenCounts: {}
    };
  }

  // 選んだ主人公（leaderId）で始める。主人公は故郷の町から旅を始める
  function makeDefaultGame(leaderId = 'hero') {
    if (!CHARACTER_DEFS[leaderId]) leaderId = 'hero';
    const cdef = CHARACTER_DEFS[leaderId];
    const lead = makeMember(leaderId);
    const startWep = cdef.startWeapon;
    lead.weaponUid = 1;
    const home = MAPS[cdef.home.mapId];
    const others = Object.values(CHARACTER_DEFS).filter((c) => c.id !== leaderId).map((c) => c.name).join('・');
    const g = {
      saveVersion: SAVE_VERSION,
      leaderId,
      settings: { holdWalk: true, questMarker: true, autoEquip: true, battleSpeed: 'normal', bgmVol: 0.3, seVol: 0.6 },
      pos: { mapId: home.id, x: home.entry.x, y: home.entry.y },
      respawn: { mapId: home.id, x: home.entry.x, y: home.entry.y, label: cdef.home.label },
      gold: 50,
      innBuff: 0,
      stepCount: 0,
      facing: 'down',
      party: [lead],
      bag: {
        nextUid: 2,
        weapons: [{ uid: 1, defId: startWep, dur: WEAPONS[startWep].maxDur }],
        items: { potion: 2 }
      },
      flags: { chests: {}, recruited: { [leaderId]: true }, bosses: {}, clearedArea1: false, camps: {}, scenes: {} },
      // クエスト: active = 受けたもの（倒した印など）/ done = 報告まで済んだもの / tracked = 目印を出すもの（'main' はメイン）
      quests: { active: {}, done: {}, tracked: 'main' },
      revealed: {},
      defeatedEnemies: {},
      codex: { seenWeapons: [startWep], seenItems: ['potion'], seenEnemies: [], brokenTotal: 0 },
      exploreLogs: [
        { text: `鍛冶の印を胸に、${cdef.name}の旅が始まった。`, cls: 'accent' },
        { text: `大陸の四隅の町に、同じ印を持つ${others}がいる。行き先は自由だ。`, cls: 'muted' }
      ],
      // 隠し蔵（クリア後）: 持っている目録・今入っている蔵（run）・踏破したいちばん深いレベル・初めの目録をもらったか
      deep: { maps: [], nextUid: 1, run: null, best: 0, found: [] },
      // 戦闘の途中の状態（再読み込みしたら続きから再開する）
      battle: null,
      // 最後に保存した版と時刻（版が上がったときに、上がる前のセーブを残すため）
      appVersion: APP_VERSION,
      savedAt: 0
    };
    return g;
  }

  // ---------- Save & Load ----------
  function serializeBattle() {
    return {
      sourceMapId: battle.sourceMapId,
      symbolId: battle.sourceSymbol.id,
      foes: battle.foes,
      selectedFoeIdx: battle.selectedFoeIdx,
      // 行動中の者を先頭に戻しておき、再開したらその者の手番から始める
      turnQueue: battle.current ? [battle.current, ...battle.turnQueue] : battle.turnQueue.slice(),
      guardState: battle.guardState,
      partyGuardMult: battle.partyGuardMult,
      endured: battle.endured,
      bless: battle.bless,
      ailments: battle.ailments,
      logs: battle.logs.slice(-12)
    };
  }

  function saveGame(showNotify = false) {
    if (resetting || !game) return;
    game.battle = battle ? serializeBattle() : null;
    // 出口・全滅・すぐ戻るなどで隠し蔵の外に出たら、その回の探索は終わり（目録は残る）
    if (game.deep && game.deep.run && game.pos.mapId !== 'deep') game.deep.run = null;
    game.appVersion = APP_VERSION;
    game.savedAt = Date.now();
    let ok = false;
    try {
      ok = window.SaveStore.save(JSON.stringify(game));
    } catch (err) {
      console.error(err);
    }
    if (showNotify) showToast(ok ? 'セーブしました' : 'セーブに失敗しました');
  }

  function sanitizeState() {
    if (!CHARACTER_DEFS[game.leaderId]) game.leaderId = 'hero';
    const oldSave = (Number(game.saveVersion) || 0) < 4;
    // v0.36 で仲間を入れ替えた。前の版の仲間は、新しい仲間に置き換えて育ち具合を引き継ぐ
    if (Array.isArray(game.party)) game.party.forEach((m) => { if (m && OLD_CHAR_IDS[m.id]) m.id = OLD_CHAR_IDS[m.id]; });
    if (game.flags && game.flags.recruited) {
      Object.keys(game.flags.recruited).forEach((id) => {
        if (OLD_CHAR_IDS[id]) { game.flags.recruited[OLD_CHAR_IDS[id]] = game.flags.recruited[id]; delete game.flags.recruited[id]; }
      });
    }
    if (oldSave) {
      // 地上の地図を作り直したので、前の版のセーブで地上にいたら故郷の村の入口から再開し、地上の見た所はやり直す
      const v = MAPS.village;
      const home = { mapId: 'village', x: v.entry.x, y: v.entry.y };
      if (!game.pos || game.pos.mapId === 'world' || !MAPS[game.pos.mapId]) game.pos = { ...home };
      if (!game.respawn || game.respawn.mapId === 'world' || !MAPS[game.respawn.mapId]) game.respawn = { ...home, label: CHARACTER_DEFS.hero.home.label };
      if (game.revealed) delete game.revealed.world;
      if (game.battle && game.battle.sourceMapId === 'world') game.battle = null;
    }
    const def = makeDefaultGame(game.leaderId);
    if (!game.settings || typeof game.settings !== 'object') game.settings = def.settings;
    // 画面の明るさの設定は v0.8 でなくした（色はゲーム独自の1種類）
    delete game.settings.theme;
    if (typeof game.settings.holdWalk !== 'boolean') game.settings.holdWalk = true;
    if (typeof game.settings.questMarker !== 'boolean') game.settings.questMarker = true;
    if (typeof game.settings.autoEquip !== 'boolean') game.settings.autoEquip = true;
    if (!['normal', 'fast'].includes(game.settings.battleSpeed)) game.settings.battleSpeed = 'normal';
    if (![0, 0.3, 0.6, 1].includes(game.settings.bgmVol)) game.settings.bgmVol = 0.3;
    if (![0, 0.3, 0.6, 1].includes(game.settings.seVol)) game.settings.seVol = 0.6;
    sanitizeDeep();
    game.pos = migratePos(game.pos, def.pos);
    game.respawn = { ...migratePos(game.respawn, def.respawn), label: (game.respawn && game.respawn.label) || def.respawn.label };
    if (!Number.isFinite(game.gold) || game.gold < 0) game.gold = 0;
    if (!['down', 'up', 'left', 'right'].includes(game.facing)) game.facing = 'down';
    if (!Array.isArray(game.party) || game.party.length === 0) game.party = def.party;
    if (!game.bag || typeof game.bag !== 'object') game.bag = def.bag;
    if (!Array.isArray(game.bag.weapons)) game.bag.weapons = [];
    if (!game.bag.items || typeof game.bag.items !== 'object') game.bag.items = {};
    if (!Number.isFinite(game.bag.nextUid)) game.bag.nextUid = 10;
    game.bag.weapons = game.bag.weapons.filter((w) => w && WEAPONS[w.defId]);
    // v0.34 で武器の耐久を2倍にした。前の版のセーブは、残りの耐久も2倍にする
    if ((Number(game.saveVersion) || 0) < 3) game.bag.weapons.forEach((w) => { w.dur = Math.min(WEAPONS[w.defId].maxDur, (Number(w.dur) || 1) * 2); });
    if (!game.flags) game.flags = def.flags;
    if (!game.flags.chests) game.flags.chests = {};
    if (!game.flags.recruited) game.flags.recruited = { [game.leaderId]: true };
    if (!game.flags.bosses) game.flags.bosses = {};
    if (!game.flags.camps || typeof game.flags.camps !== 'object') game.flags.camps = {};
    // 見た物語の場面（ボスの口上・休んだときの掛け合い）
    if (!game.flags.scenes || typeof game.flags.scenes !== 'object') game.flags.scenes = {};
    if (!game.quests || typeof game.quests !== 'object') game.quests = def.quests;
    if (!game.quests.active || typeof game.quests.active !== 'object') game.quests.active = {};
    if (!game.quests.done || typeof game.quests.done !== 'object') game.quests.done = {};
    Object.keys(game.quests.active).forEach((id) => {
      if (!QUEST_BY_ID[id]) delete game.quests.active[id];
      else if (!Array.isArray(game.quests.active[id].killed)) game.quests.active[id].killed = [];
    });
    if (game.quests.tracked !== 'main' && !game.quests.active[game.quests.tracked]) game.quests.tracked = 'main';
    if (!game.revealed) game.revealed = {};
    if (!game.defeatedEnemies) game.defeatedEnemies = {};
    if (!game.codex) game.codex = def.codex;
    if (!Array.isArray(game.codex.seenWeapons)) game.codex.seenWeapons = [];
    if (!Array.isArray(game.codex.seenItems)) {
      // 前の版のセーブ: 今持っている道具と、最初の水薬を手にしたことにする
      game.codex.seenItems = ['potion', ...Object.keys(game.bag.items).filter((id) => ITEMS[id])];
    }
    if (!Array.isArray(game.codex.seenEnemies)) {
      // 前の版のセーブ: 倒した敵とボスは出会ったことにする
      const seen = new Set();
      Object.values(MAPS).filter((m) => !m.generated).forEach((map) => map.enemies.forEach((sym) => {
        const beaten = (game.defeatedEnemies[map.id] && game.defeatedEnemies[map.id][sym.id]) || game.flags.bosses[sym.id];
        if (beaten) (ENCOUNTER_GROUPS[sym.group] || []).forEach((id) => seen.add(id));
      }));
      game.codex.seenEnemies = [...seen];
    }
    if (!Array.isArray(game.exploreLogs)) game.exploreLogs = def.exploreLogs;
    if (!game.battle || typeof game.battle !== 'object') game.battle = null;

    game.party = game.party.filter((m) => m && CHARACTER_DEFS[m.id]);
    if (game.party.length === 0) game.party = def.party;
    // 同じ仲間が2人いないようにする
    game.party = game.party.filter((m, i) => game.party.findIndex((o) => o.id === m.id) === i);
    game.party.forEach((m) => {
      m.bonus = { maxHp: 0, maxMp: 0, atk: 0, matk: 0, def: 0, spd: 0, ...(m.bonus || {}) };
      if (!Array.isArray(m.skills)) m.skills = [];
      if (!Array.isArray(m.traits)) m.traits = [];
      if (!m.brokenCounts) m.brokenCounts = {};
      if (m.weaponUid && !game.bag.weapons.some((w) => w.uid === m.weaponUid)) {
        m.weaponUid = null;
      }
      const st = getMemberStats(m);
      m.hp = Math.max(0, Math.min(st.maxHp, Number(m.hp) || 0));
      m.mp = Math.max(0, Math.min(st.maxMp, Number(m.mp) || 0));
      // 前の版で条件を満たしていた上位の記憶は、読み込んだときに習得させる
      const logs = [];
      learnCombos(m, logs);
      logs.forEach((l) => addExploreLog(l.text, l.cls));
    });
    game.saveVersion = SAVE_VERSION;
  }

  // 読み込み: 主の保存先 → 副の保存先 → 予備 の順に、読めるものを使う（js/save-store.js）
  async function loadGame() {
    game = makeDefaultGame();
    let res = { raw: null, source: 'none', corruptRaw: null };
    try { res = await window.SaveStore.load(); } catch (e) { console.error(e); }
    if (res.corruptRaw) window.SaveStore.keepCorrupt(res.corruptRaw);
    needsPick = !res.raw;
    if (res.raw) {
      try {
        applySaveRaw(res.raw);
        if (res.source !== 'main') {
          setTimeout(() => showToast('冒険の記録を予備から戻しました'), 60);
          saveGame();
        }
      } catch (err) {
        console.error(err);
        window.SaveStore.keepCorrupt(res.raw);
        game = makeDefaultGame();
        needsPick = true;
        setTimeout(() => showToast('冒険の記録を読み込めなかったため、最初から始めます'), 60);
      }
    } else if (res.corruptRaw) {
      setTimeout(() => showToast('冒険の記録を読み込めなかったため、最初から始めます'), 60);
    }
    revealAround(game.pos.mapId, game.pos.x, game.pos.y);
  }

  // セーブの文字列を今のゲームに入れる。版が上がっていたら、上がる前のセーブを別に残す
  function applySaveRaw(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid save');
    if (parsed.appVersion !== APP_VERSION) window.SaveStore.keepPreUpdate(raw);
    const def = makeDefaultGame();
    game = def;
    Object.keys(def).forEach((k) => {
      if (parsed[k] !== undefined) game[k] = parsed[k];
    });
    sanitizeState();
  }

  // ---------- Toast ----------
  // 画面下の通知。ダイアログはブラウザのいちばん手前の層（top layer）に出るので、
  // 通知もポップオーバーとして手前の層に出し、ダイアログの裏に隠れないようにする。
  // ポップオーバーが使えない古いブラウザでは、ダイアログが開いていればその中の下側に出す。
  function showToast(msg) {
    const el = $('toast');
    const dlg = $('modal-dialog');
    el.textContent = msg;
    el.hidden = false;
    if (typeof el.showPopover === 'function') {
      if (el.parentElement !== document.body) document.body.appendChild(el);
      el.classList.remove('in-dialog');
      try {
        // 出し直すと、あとから開いたダイアログよりも手前に来る
        if (el.matches(':popover-open')) el.hidePopover();
        el.showPopover();
      } catch (e) { /* 出せなくても文字は入っている */ }
    } else {
      const inDialog = !!(dlg && dlg.open);
      (inDialog ? dlg : document.body).appendChild(el);
      el.classList.toggle('in-dialog', inDialog);
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
      if (typeof el.hidePopover === 'function') { try { el.hidePopover(); } catch (e) { /* 先へ */ } }
    }, 2200);
  }

  // ---------- Stats & Weapons ----------
  function getEquippedWeapon(member) {
    if (!member.weaponUid) return null;
    return game.bag.weapons.find((w) => w.uid === member.weaponUid) || null;
  }

  function getWeaponOwner(uid) {
    return game.party.find((m) => m.weaponUid === uid) || null;
  }

  function isFavWeapon(member, wDef) {
    if (!wDef) return false;
    return CHARACTER_DEFS[member.id].favKinds.includes(wDef.kind);
  }

  function getMemberStats(member) {
    const cdef = CHARACTER_DEFS[member.id];
    const lvUp = Math.max(0, member.lv - 1);
    const b = member.bonus || {};
    const maxHp = cdef.base.maxHp + cdef.growth.maxHp * lvUp + (b.maxHp || 0);
    const maxMp = cdef.base.maxMp + cdef.growth.maxMp * lvUp + (b.maxMp || 0);
    const baseAtk = cdef.base.atk + cdef.growth.atk * lvUp + (b.atk || 0);
    const baseMatk = cdef.base.matk + cdef.growth.matk * lvUp + (b.matk || 0);
    const def = cdef.base.def + cdef.growth.def * lvUp + (b.def || 0);
    const spd = cdef.base.spd + cdef.growth.spd * lvUp + (b.spd || 0);

    const wInst = getEquippedWeapon(member);
    const wDef = wInst ? WEAPONS[wInst.defId] : null;
    const favMult = wDef && isFavWeapon(member, wDef) ? RULES.favMult : 1.0;

    // 素手でも戦える（力の一定割合）
    const totalAtk = wDef
      ? baseAtk + Math.ceil(wDef.atk * favMult)
      : Math.max(2, Math.floor(baseAtk * RULES.unarmedRate));
    const totalMatk = wDef
      ? baseMatk + Math.ceil(wDef.matk * favMult)
      : baseMatk;

    // 宿屋に泊まったあとの数戦は、攻撃・魔力・守りが少し上がる
    const inn = game && game.innBuff > 0 ? RULES.innStatMult : 1;
    // 戦闘中の祝福（味方全員の力と魔力が上がる）
    const bless = battle && battle.bless && battle.bless.rounds > 0 ? battle.bless.mult : 1;
    return {
      maxHp, maxMp, baseAtk, baseMatk, atk: Math.ceil(totalAtk * inn * bless), matk: Math.ceil(totalMatk * inn * bless),
      def: Math.ceil(def * inn), spd, wInst, wDef, favMult
    };
  }

  function addWeaponToBag(defId) {
    const wDef = WEAPONS[defId];
    if (!wDef) return null;
    const inst = { uid: game.bag.nextUid++, defId, dur: wDef.maxDur };
    game.bag.weapons.push(inst);
    if (!game.codex.seenWeapons.includes(defId)) {
      game.codex.seenWeapons.push(defId);
    }
    return inst;
  }

  function addItemToBag(itemId, qty = 1) {
    if (!ITEMS[itemId]) return;
    game.bag.items[itemId] = (game.bag.items[itemId] || 0) + qty;
    if (!game.codex.seenItems.includes(itemId)) game.codex.seenItems.push(itemId);
  }

  function nextLevelExp(lv) {
    return lv * lv * 14 + lv * 10;
  }

  function gainExpAndLevel(member, amount, logs) {
    member.exp += amount;
    let leveled = 0;
    while (member.exp >= nextLevelExp(member.lv)) {
      member.exp -= nextLevelExp(member.lv);
      member.lv += 1;
      leveled += 1;
    }
    if (leveled > 0) {
      const st = getMemberStats(member);
      member.hp = st.maxHp;
      member.mp = st.maxMp;
      logs.push({ text: `${CHARACTER_DEFS[member.id].name} は Lv.${member.lv} に上がった！`, cls: 'accent' });
    }
  }

  function breakEquippedWeapon(member, logs) {
    const wInst = getEquippedWeapon(member);
    if (!wInst) return;
    const wDef = WEAPONS[wInst.defId];
    const cdef = CHARACTER_DEFS[member.id];

    sfx('break');
    // Remove from bag & unequip
    game.bag.weapons = game.bag.weapons.filter((w) => w.uid !== wInst.uid);
    member.weaponUid = null;

    const powerBefore = memberPower(member);
    const gainedParts = [];
    breakGains(member, wDef).forEach(({ k, inc }) => {
      member.bonus[k] = (member.bonus[k] || 0) + inc;
      if (k === 'maxHp') member.hp = Math.min(getMemberStats(member).maxHp, member.hp + inc);
      if (k === 'maxMp') member.mp = Math.min(getMemberStats(member).maxMp, member.mp + inc);
      gainedParts.push(`${STAT_NAMES[k]}+${inc}`);
    });

    member.brokenCounts[wDef.id] = (member.brokenCounts[wDef.id] || 0) + 1;
    game.codex.brokenTotal += 1;

    logs.push({ text: `${wDef.name} が砕け散った！`, cls: 'danger' });
    logs.push({ text: `${cdef.name} に記憶が宿る。${gainedParts.join(' / ')}`, cls: 'accent' });
    if (memberPower(member) > powerBefore) logs.push({ text: `${cdef.name} の強さが Lv.${memberPower(member)} に上がった！`, cls: 'accent' });

    if (wDef.learnSkill && !member.skills.includes(wDef.learnSkill)) {
      member.skills.push(wDef.learnSkill);
      logs.push({ text: `${cdef.name} は 技「${SKILLS[wDef.learnSkill].name}」を習得した！`, cls: 'accent' });
    }
    if (wDef.learnTrait && !member.traits.some((t) => t.id === wDef.learnTrait.id)) {
      member.traits.push({ ...wDef.learnTrait });
      logs.push({ text: `${cdef.name} は 特性「${wDef.learnTrait.name}」を習得した！`, cls: 'accent' });
    }
    learnCombos(member, logs);

    if (hasTrait(member, 'trait_afterglow') && member.hp > 0) {
      const maxHp = getMemberStats(member).maxHp;
      const heal = Math.max(1, Math.round(maxHp * 0.2));
      member.hp = Math.min(maxHp, member.hp + heal);
      logs.push({ text: `残光が ${cdef.name} を包み、HPが ${heal} 回復した。`, cls: 'heal' });
    }
    // 残響: 武器が砕けたとき、MP が戻る
    if (hasTrait(member, 'trait_echo') && member.hp > 0) {
      const maxMp = getMemberStats(member).maxMp;
      const gain = Math.max(1, Math.round(maxMp * 0.2));
      member.mp = Math.min(maxMp, member.mp + gain);
      logs.push({ text: `砕けた音の残響で、${cdef.name} のMPが ${gain} 回復した。`, cls: 'heal' });
    }

    // 壊れたら次の武器を持つ（設定）: 同じ武器 → 同じ種類 → 得意な種類 の順に、誰も持っていないものを選ぶ
    if (game.settings.autoEquip) {
      const free = game.bag.weapons.filter((w) => !getWeaponOwner(w.uid));
      const pick = free.find((w) => w.defId === wDef.id)
        || free.find((w) => WEAPONS[w.defId].kind === wDef.kind)
        || free.find((w) => isFavWeapon(member, WEAPONS[w.defId]));
      if (pick) {
        member.weaponUid = pick.uid;
        logs.push({ text: `${cdef.name} は ${WEAPONS[pick.defId].name} に持ち替えた。`, cls: 'muted' });
      }
    }
  }

  const STAT_NAMES = { maxHp: '最大HP', maxMp: '最大MP', atk: '力', matk: '魔力', def: '守り', spd: '素早さ' };

  // この仲間がこの武器を壊したときに上がる量（得意武器の倍率・鍛冶の魂を含む）
  function breakGains(member, wDef) {
    const favMult = isFavWeapon(member, wDef) ? RULES.favMult : 1.0;
    const smithAdd = hasTrait(member, 'trait_smith') ? 1 : 0;
    return Object.entries(wDef.breakBonus).map(([k, val]) => ({ k, inc: Math.max(1, Math.ceil(val * favMult)) + smithAdd }));
  }

  // 上がる量を小さな札で並べる
  function gainChips(member, wDef) {
    return breakGains(member, wDef).map(({ k, inc }) => `<span class="gain-chip gain-${k}">${STAT_NAMES[k]}+${inc}</span>`).join('');
  }

  // 初めて壊すと覚える技・特性と、そろう上位の記憶（覚え済みかどうかも）
  function learnNotes(member, wDef) {
    const notes = [];
    if (wDef.learnSkill) {
      const done = member.skills.includes(wDef.learnSkill);
      notes.push(`<span class="learn-note ${done ? 'done' : ''}">技「${esc(SKILLS[wDef.learnSkill].name)}」${done ? '覚え済み' : 'を覚える'}</span>`);
    }
    if (wDef.learnTrait) {
      const done = hasTrait(member, wDef.learnTrait.id);
      notes.push(`<span class="learn-note ${done ? 'done' : ''}">特性「${esc(wDef.learnTrait.name)}」${done ? '覚え済み' : 'を覚える'}</span>`);
    }
    COMBOS.forEach((c) => {
      if (!c.weapons.includes(wDef.id) || isComboMet(member, c)) return;
      const others = c.weapons.filter((w) => w !== wDef.id);
      if (others.every((w) => (member.brokenCounts[w] || 0) > 0)) {
        notes.push('<span class="learn-note combo">上位の記憶がそろう</span>');
      }
    });
    return notes.join('');
  }

  // 仲間ごとに、得意かどうか・壊すと上がる能力・覚えるものを並べる（店・図鑑で使う。押せない表示用）
  function memberGainRows(wDef) {
    return `<div class="member-gain-list">${game.party.map((m) => `
      <div class="member-gain-row">
        <span class="eq-name">${esc(CHARACTER_DEFS[m.id].name)}${isFavWeapon(m, wDef) ? '<span class="fav-tag">得意</span>' : ''}</span>
        <span class="gain-row"><span class="gain-label">壊すと</span>${gainChips(m, wDef)}${learnNotes(m, wDef)}</span>
      </div>`).join('')}</div>`;
  }

  function favMembers(wDef) {
    return game.party.filter((m) => isFavWeapon(m, wDef));
  }

  // 耐久の目盛り（区切りの数 = 最大耐久）
  function durGaugeHtml(dur, maxDur) {
    const lastHit = dur === 1;
    return `<span class="dur-gauge ${lastHit ? 'last-hit' : durLevel(dur, maxDur)}" style="--segs:${maxDur}" role="meter" aria-label="耐久" aria-valuemin="0" aria-valuemax="${maxDur}" aria-valuenow="${dur}"><span class="dur-fill" style="width:${(dur / maxDur) * 100}%"></span></span>`;
  }

  function hasTrait(member, traitId) {
    return member.traits.some((t) => t.id === traitId);
  }

  function isComboMet(member, combo) {
    return combo.weapons.every((w) => (member.brokenCounts[w] || 0) > 0);
  }

  // 2つの武器の記憶が重なったら、上位の技・特性を習得する
  function learnCombos(member, logs) {
    const name = CHARACTER_DEFS[member.id].name;
    COMBOS.forEach((c) => {
      if (!isComboMet(member, c)) return;
      if (c.skill && !member.skills.includes(c.skill)) {
        member.skills.push(c.skill);
        logs.push({ text: `記憶が重なり、${name} は 上位技「${SKILLS[c.skill].name}」を閃いた！`, cls: 'accent' });
      }
      if (c.trait && !hasTrait(member, c.trait.id)) {
        member.traits.push({ ...c.trait });
        logs.push({ text: `記憶が重なり、${name} は 上位特性「${c.trait.name}」に目覚めた！`, cls: 'accent' });
      }
    });
  }

  // ---------- Map & Exploration ----------
  function addExploreLog(text, cls = '') {
    game.exploreLogs.push({ text, cls });
    if (game.exploreLogs.length > 30) game.exploreLogs.shift();
  }

  function isWalkableTile(ch) {
    return ch === '.' || ch === '=' || ch === ':';
  }

  function revealAround(mapId, cx, cy) {
    const map = MAPS[mapId];
    if (!map) return;
    if (!game.revealed[mapId]) game.revealed[mapId] = [];
    const set = new Set(game.revealed[mapId]);
    // 町など魔物の出ない小さな場所は、入ったら全部見える
    if (map.safe) {
      for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) set.add(`${x},${y}`);
      game.revealed[mapId] = [...set];
      return;
    }
    // 灯りの届かない場所（dark）は、見える範囲が狭い
    const reach = map.dark ? 2 : 3;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > reach) continue;
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && nx < map.width && ny >= 0 && ny < map.height) {
          set.add(`${nx},${ny}`);
        }
      }
    }
    game.revealed[mapId] = [...set];
  }

  function isEnemyAlive(mapId, enemySym) {
    if (enemySym.isBoss && game.flags.bosses[enemySym.id]) return false;
    const defMap = game.defeatedEnemies[mapId];
    return !(defMap && defMap[enemySym.id]);
  }

  function isPortalOpen(portal) {
    if (portal.requiresBosses) return portal.requiresBosses.every((id) => !!game.flags.bosses[id]);
    return !portal.requiresBoss || !!game.flags.bosses[portal.requiresBoss];
  }

  function getEnemyPos(enemySym) {
    // Dynamic roaming position stored in runtime state (reset on map change / reload)
    return enemySym._pos || { x: enemySym.x, y: enemySym.y };
  }

  function findEntityAt(map, x, y) {
    const gate = (map.gates || []).find((gt) => gt.x === x && gt.y === y && !isPortalOpen(gt));
    if (gate) return { kind: 'gate', data: gate };
    const portal = map.portals.find((p) => p.x === x && p.y === y);
    if (portal) return { kind: 'portal', data: portal };
    const npc = map.npcs.find((n) => n.x === x && n.y === y && !(n.kind === 'recruit' && game.flags.recruited[n.charId])
      && !(n.requiresEnding && !game.flags.ending));
    if (npc) return { kind: 'npc', data: npc };
    const chest = map.chests.find((c) => c.x === x && c.y === y && !game.flags.chests[c.id]);
    if (chest) return { kind: 'chest', data: chest };
    const camp = map.camps.find((c) => c.x === x && c.y === y);
    if (camp) return { kind: 'camp', data: camp };
    const enemy = map.enemies.find((e) => {
      if (!isEnemyAlive(map.id, e)) return false;
      const p = getEnemyPos(e);
      return p.x === x && p.y === y;
    });
    if (enemy) return { kind: 'enemy', data: enemy };
    return null;
  }

  function movePlayer(dx, dy) {
    if (battle || $('modal-dialog').open) return;
    const map = MAPS[game.pos.mapId];
    const nx = game.pos.x + dx;
    const ny = game.pos.y + dy;
    // 進もうとした向きを向く（進めなくても）
    game.facing = dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : 'right';
    if (nx < 0 || nx >= map.width || ny < 0 || ny >= map.height) { bumpAndRender(dx, dy); return; }

    const tileCh = map.rows[ny][nx];
    if (!isWalkableTile(tileCh)) {
      addExploreLog('その先は進めそうにない。', 'muted');
      bumpAndRender(dx, dy);
      return;
    }

    // Check blocking NPC or active chest/enemy on target
    const targetEnt = findEntityAt(map, nx, ny);
    if (targetEnt && (targetEnt.kind === 'gate' || (targetEnt.kind === 'portal' && !isPortalOpen(targetEnt.data)))) {
      addExploreLog(targetEnt.data.lockedText || '先へは進めないようだ。', 'muted');
      bumpAndRender(dx, dy);
      return;
    }
    if (targetEnt && targetEnt.kind === 'npc') {
      interactEntity(targetEnt);
      return;
    }
    if (targetEnt && targetEnt.kind === 'enemy') {
      game.pos.x = nx;
      game.pos.y = ny;
      revealAround(map.id, nx, ny);
      startBattle(targetEnt.data);
      return;
    }

    game.pos.x = nx;
    game.pos.y = ny;
    game.stepCount += 1;
    revealAround(map.id, nx, ny);

    if (targetEnt) {
      interactEntity(targetEnt);
      if (battle) return;
    } else if (game.stepCount % 2 === 0) {
      stepRoamingEnemies(map);
    }

    saveGame();
    renderExplore();
  }

  function stepRoamingEnemies(map) {
    const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    for (const e of map.enemies) {
      if (!e.roam || !isEnemyAlive(map.id, e)) continue;
      const cur = getEnemyPos(e);
      // Do not move if already adjacent to player? Actually chasing or random roam: random walk
      const shuffled = dirs.slice().sort(() => Math.random() - 0.5);
      for (const [dx, dy] of shuffled) {
        const tx = cur.x + dx;
        const ty = cur.y + dy;
        if (tx <= 0 || tx >= map.width - 1 || ty <= 0 || ty >= map.height - 1) continue;
        if (!isWalkableTile(map.rows[ty][tx])) continue;
        if (map.portals.some((p) => p.x === tx && p.y === ty)) continue;
        if ((map.gates || []).some((gt) => gt.x === tx && gt.y === ty)) continue;
        if (e.zone && !inZone(map, e.zone, tx, ty)) continue;
        if (map.npcs.some((n) => n.x === tx && n.y === ty)) continue;
        if (map.camps.some((c) => c.x === tx && c.y === ty)) continue;
        if (map.chests.some((c) => c.x === tx && c.y === ty)) continue;
        const occupied = map.enemies.some((o) => o !== e && isEnemyAlive(map.id, o) && getEnemyPos(o).x === tx && getEnemyPos(o).y === ty);
        if (occupied) continue;

        e._pos = { x: tx, y: ty };
        if (tx === game.pos.x && ty === game.pos.y) {
          startBattle(e);
          return;
        }
        break;
      }
    }
  }

  function inspectCurrentOrAdjacent() {
    if (battle || $('modal-dialog').open) return;
    const map = MAPS[game.pos.mapId];
    const offsets = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]];
    for (const [dx, dy] of offsets) {
      const ent = findEntityAt(map, game.pos.x + dx, game.pos.y + dy);
      if (ent) {
        interactEntity(ent);
        return;
      }
    }
    addExploreLog('周囲には特に変わったものは見当たらない。', 'muted');
    renderExplore();
  }

  function interactEntity(ent) {
    if (ent.kind === 'gate') {
      addExploreLog(ent.data.lockedText || '先へは進めないようだ。', 'muted');
      renderExplore();
      return;
    }
    if (ent.kind === 'portal') {
      const p = ent.data;
      if (!isPortalOpen(p)) {
        addExploreLog(p.lockedText || '先へは進めないようだ。', 'muted');
        renderExplore();
        return;
      }
      if (p.deepDown) { nextDeepFloor(); return; }
      game.pos = { mapId: p.toMap, x: p.toX, y: p.toY };
      // Reset roam positions on map entry
      MAPS[p.toMap].enemies.forEach((e) => { delete e._pos; });
      revealAround(p.toMap, p.toX, p.toY);
      addExploreLog(`${MAPS[p.toMap].name} に入った。`, 'accent');
      saveGame();
      renderExplore();
      return;
    }

    if (ent.kind === 'chest') {
      const c = ent.data;
      game.flags.chests[c.id] = true;
      if (c.rewardType === 'weapon') {
        addWeaponToBag(c.rewardId);
      } else if (c.rewardType === 'item') {
        addItemToBag(c.rewardId, c.qty || 1);
      } else if (c.rewardType === 'gold') {
        game.gold += c.amount;
      } else if (c.rewardType === 'deepMap') {
        const nm = addDeepMap(c.lv);
        if (!nm) addExploreLog(`目録が${DEEP_MAX_MAPS}枚あって、持ち帰れなかった。`, 'muted');
      }
      sfx('chest');
      addExploreLog(`宝箱を開けた！ ${c.label} を手に入れた！`, 'accent');
      questsOnChest(game.pos.mapId, c);
      showToast(`${c.label} を入手！`);
      saveGame();
      renderExplore();
      return;
    }

    if (ent.kind === 'camp') {
      const camp = ent.data;
      game.flags.camps[camp.id] = true;
      restParty(camp.name, true);
      return;
    }

    if (ent.kind === 'npc') {
      const npc = ent.data;
      if (npc.kind === 'talk') {
        addExploreLog(`${npc.name}: ${npcText(npc)}`);
        openTalkModal(npc);
      } else if (npc.kind === 'recruit') {
        openRecruitModal(npc);
      } else if (npc.kind === 'inn') {
        openInnModal(npc);
      } else if (npc.kind === 'shop') {
        openShopModal(npc);
      } else if (npc.kind === 'deep') {
        openDeepModal(npc);
      }
      renderExplore();
      return;
    }

    if (ent.kind === 'enemy') {
      startBattle(ent.data);
    }
  }

  function restParty(placeName, free = false) {
    game.party.forEach((m) => {
      const st = getMemberStats(m);
      m.hp = st.maxHp;
      m.mp = st.maxMp;
    });
    game.respawn = { mapId: game.pos.mapId, x: game.pos.x, y: game.pos.y, label: placeName };
    // Respawn non-boss enemies so players can always farm weapon breaks
    game.defeatedEnemies = {};
    Object.values(MAPS).forEach((m) => m.enemies.forEach((e) => { delete e._pos; }));
    sfx('rest');
    addExploreLog(`${placeName} で体を休めた。HPとMPが全回復した！`, 'heal');
    if (!free) showToast('全回復し、帰還拠点を記録しました');
    else showToast('焚き火で体力を回復しました');
    const talk = nextBanter();
    if (talk) game.flags.scenes['banter:' + talk.id] = true;
    saveGame();
    renderExplore();
    if (talk) openSceneModal(free ? '焚き火を囲んで' : '宿の夜', talk.lines, '休む');
  }

  // ---------- 隠し蔵 ----------
  // 地上の洞穴（と玉座の間のカホウ）で目録を選び、目録ごとに決まった形の蔵へ入る。いちばん下の番人を倒すと、より深い目録が手に入る
  const DEEP_MAX_MAPS = 30;
  const DEEP_KAHOU_LV = 25;
  const DEEP_DROP_RATE = 0.04;
  const DEEP_THEME_LABEL = { cave: '坑道', seacave: '海の洞窟', ice: '氷の洞窟', castle: '城', shrine: '古い祠' };

  function deepMapOf(uid) {
    return game.deep.maps.find((m) => m.uid === uid) || null;
  }

  function addDeepMap(lv) {
    if (game.deep.maps.length >= DEEP_MAX_MAPS) return null;
    const m = window.Deep.makeMap(game.deep.nextUid, Math.max(1, Math.round(lv)));
    game.deep.nextUid += 1;
    game.deep.maps.push(m);
    return m;
  }

  // その場所の推奨レベル（地上は地方ごと）
  function placeLevel(mapId, x, y) {
    const map = MAPS[mapId];
    if (!map) return 1;
    const z = zoneAt(map, x, y);
    return (z && z.recLevel) || map.recLevel || 1;
  }

  // ふつうの戦いで、ときどき目録を落とす
  function maybeDropDeepMap(mapId, sym, drops, logs) {
    if (Math.random() >= DEEP_DROP_RATE) return;
    const nm = addDeepMap(placeLevel(mapId, sym.x, sym.y) + 2 + Math.floor(Math.random() * 3));
    if (!nm) return;
    logs.push(`Lv.${nm.lv} の目録「${nm.name}」を拾った！ 地上の古い洞穴から入れる。`);
    drops.push(`目録「${nm.name}」`);
  }

  // 蔵から出たときに戻る場所が使えるか
  function validExit(e) {
    const map = e && MAPS[e.mapId];
    return !!(map && !map.generated && Number.isInteger(e.x) && Number.isInteger(e.y) && map.rows[e.y] && '.=:'.includes(map.rows[e.y][e.x] || '#'));
  }

  // セーブの隠し蔵を確かめる。蔵の中で終えていたら、その階を作り直す（作れなければ入った所か帰還拠点へ）
  function sanitizeDeep() {
    const d = game.deep && typeof game.deep === 'object' ? game.deep : {};
    const maps = (Array.isArray(d.maps) ? d.maps : []).filter((m) => m && Number.isFinite(m.lv) && Number.isFinite(m.seed)
      && window.Deep.THEMES[m.theme] && Number.isInteger(m.uid));
    maps.forEach((m) => {
      m.lv = Math.max(1, Math.round(m.lv));
      m.floors = Math.max(1, Math.min(9, Math.round(Number(m.floors) || 3)));
      m.cleared = Math.max(0, Math.round(Number(m.cleared) || 0));
      if (typeof m.name !== 'string') m.name = '名もなき蔵';
    });
    const found = Array.isArray(d.found) ? d.found.filter((id) => typeof id === 'string') : [];
    if (d.given && !found.includes('cs2_kahou')) found.push('cs2_kahou');
    game.deep = {
      maps,
      nextUid: Math.max(Number(d.nextUid) || 1, ...maps.map((m) => m.uid + 1)),
      run: d.run && typeof d.run === 'object' ? d.run : null,
      best: Math.max(0, Number(d.best) || 0),
      found
    };
    const run = game.deep.run;
    const m = run && deepMapOf(run.uid);
    if (run && m) {
      run.floor = Math.max(1, Math.min(m.floors, Math.round(Number(run.floor) || 1)));
      run.bossDown = !!run.bossDown;
      if (!validExit(run.exit)) run.exit = fallbackExit();
    } else {
      game.deep.run = null;
    }
    if (game.pos && game.pos.mapId === 'deep') {
      if (game.deep.run) buildDeepFloor();
      else {
        const e = fallbackExit();
        game.pos = { mapId: e.mapId, x: e.x, y: e.y };
      }
    } else {
      game.deep.run = null;
    }
  }

  // 戻る場所が分からないときは帰還拠点へ
  function fallbackExit() {
    const r = game.respawn;
    if (r && validExit(r)) return { mapId: r.mapId, x: r.x, y: r.y, label: `蔵を出て${MAPS[r.mapId].name}へ` };
    const map = MAPS.village;
    return { mapId: 'village', x: map.entry.x, y: map.entry.y, label: `蔵を出て${map.name}へ` };
  }

  // 今の階を作って MAPS.deep に入れる（種から作るので、読み込み直しても同じ形）
  function buildDeepFloor() {
    const run = game.deep.run;
    const m = run && deepMapOf(run.uid);
    if (!m) return false;
    const { map, groups } = window.Deep.buildFloor(m, run.floor, run.exit);
    Object.assign(ENCOUNTER_GROUPS, groups);
    MAPS.deep = map;
    MAP_TILESET.deep = map.tileset;
    if (run.bossDown) addGuardianExit(map);
    return true;
  }

  // 番人を倒したあと、番人のいたマスに出口を出す
  function addGuardianExit(map) {
    const b = map.enemies.find((e) => e.guardian);
    const e = game.deep.run && game.deep.run.exit;
    if (!b || !e || map.portals.some((p) => p.x === b.x && p.y === b.y)) return;
    map.portals.push({ x: b.x, y: b.y, toMap: e.mapId, toX: e.x, toY: e.y, label: e.label, chip: 'stairs_up', deepExit: true });
  }

  // 新しい階に入る: 見た所・倒した魔物・開けた宝箱を、その階の分だけ消す
  function arriveDeepFloor() {
    delete game.revealed.deep;
    delete game.defeatedEnemies.deep;
    Object.keys(game.flags.chests).forEach((k) => { if (k.startsWith('dp_')) delete game.flags.chests[k]; });
    buildDeepFloor();
    const map = MAPS.deep;
    map.enemies.forEach((e) => { delete e._pos; });
    game.pos = { mapId: 'deep', x: map.entry.x, y: map.entry.y };
    revealAround('deep', map.entry.x, map.entry.y);
    addExploreLog(`${map.name} に入った。推奨は Lv.${map.recLevel}。`, 'accent');
    saveGame();
    renderExplore();
  }

  function enterDeep(uid) {
    if (!deepMapOf(uid) || battle || game.pos.mapId === 'deep') return;
    const here = MAPS[game.pos.mapId];
    const exit = { mapId: game.pos.mapId, x: game.pos.x, y: game.pos.y, label: `蔵を出て${here.name}へ` };
    game.deep.run = { uid, floor: 1, bossDown: false, exit };
    arriveDeepFloor();
  }

  function nextDeepFloor() {
    const run = game.deep.run;
    const m = run && deepMapOf(run.uid);
    if (!m || run.floor >= m.floors) return;
    run.floor += 1;
    arriveDeepFloor();
  }

  // 番人を倒した: 踏破を数え、より深い目録を1枚くれる
  function onGuardianDown(logs) {
    const run = game.deep.run;
    const m = run && deepMapOf(run.uid);
    if (!m) return;
    run.bossDown = true;
    m.cleared += 1;
    game.deep.best = Math.max(game.deep.best, m.lv);
    if (MAPS.deep) addGuardianExit(MAPS.deep);
    const nm = addDeepMap(m.lv + 2 + Math.floor(Math.random() * 3));
    logs.push(nm ? `Lv.${nm.lv} の新しい目録「${nm.name}」を見つけた！` : `目録が${DEEP_MAX_MAPS}枚あって、新しい目録を持ち帰れなかった。いらない目録は洞穴で捨てられる。`);
    logs.push('番人のいた所に、蔵の出口が現れた。');
  }

  // 洞穴・カホウ: 目録を選んで隠し蔵に入る・いらない目録を捨てる。初めて来た所では目録を1枚くれる
  function openDeepModal(npc) {
    const d = game.deep;
    const kahou = npc.id === 'cs2_kahou';
    let gave = null;
    if (!d.found.includes(npc.id) || d.maps.length === 0) {
      gave = addDeepMap(kahou ? DEEP_KAHOU_LV : placeLevel(game.pos.mapId, npc.x, npc.y) + 2);
      if (!d.found.includes(npc.id)) d.found.push(npc.id);
      saveGame();
    }
    const maps = d.maps.slice().sort((a, b) => a.lv - b.lv || a.uid - b.uid);
    const rows = maps.map((m) => `
      <div class="card">
        <div class="card-row"><strong>${esc(m.name)}</strong><span class="rec-badge ${recClass(m.lv)}">Lv.${m.lv}</span></div>
        <div class="list-btn-sub">${esc(DEEP_THEME_LABEL[m.theme] || '')}・${m.floors}階まで${m.cleared ? `・踏破 ${m.cleared}回` : ''}</div>
        <div class="card-row">
          <button type="button" class="btn-sm primary" data-deep-go="${m.uid}">入る</button>
          <button type="button" class="btn-sm" data-deep-drop="${m.uid}">捨てる</button>
        </div>
      </div>`).join('');
    const lead = gave
      ? (kahou
        ? '「約束どおり、宝物庫の奥の隠し蔵を見せてやろう。まずはこの目録からだ。奥の番人を倒せば、もっと深い蔵の目録が見つかるはずじゃ」'
        : '洞穴の奥に、古い目録が落ちていた。書かれた道をたどれば、隠し蔵に入れそうだ。')
      : npc.text;
    openModal(npc.name, `
      <p>${esc(lead)}</p>
      ${gave ? `<p class="list-btn-sub">Lv.${gave.lv} の目録「${esc(gave.name)}」を手に入れた。</p>` : ''}
      <div class="list-btn-sub">目録を選んで隠し蔵に入る。いちばん下の階の番人を倒すと、レベルの高い目録が手に入る。目録は何度でも使え、どの洞穴からでも入れる。${d.best ? `踏破したいちばん深い蔵: Lv.${d.best}` : ''}</div>
      ${rows || '<p class="list-btn-sub">目録を持っていない。魔物がときどき落とす。</p>'}
    `, { fixedSize: true });
    $('modal-body').querySelectorAll('[data-deep-go]').forEach((b) => {
      b.onclick = () => { closeModal(); enterDeep(Number(b.dataset.deepGo)); };
    });
    $('modal-body').querySelectorAll('[data-deep-drop]').forEach((b) => {
      b.onclick = () => {
        if (!b.dataset.confirm) { b.dataset.confirm = '1'; b.textContent = '本当に捨てる'; return; }
        d.maps = d.maps.filter((m) => m.uid !== Number(b.dataset.deepDrop));
        saveGame();
        openDeepModal(npc);
      };
    });
  }

  // ---------- 長押しで歩く ----------
  // 1歩進めて、そのまま歩き続けてよいかを返す（人・宝箱・魔物・出口などに出会ったら止まる）
  function holdStep(dx, dy) {
    const before = { mapId: game.pos.mapId, x: game.pos.x, y: game.pos.y, lastLog: game.exploreLogs[game.exploreLogs.length - 1] };
    movePlayer(dx, dy);
    const moved = game.pos.x !== before.x || game.pos.y !== before.y;
    const quiet = game.exploreLogs[game.exploreLogs.length - 1] === before.lastLog;
    return moved && quiet && game.pos.mapId === before.mapId && !battle && !$('modal-dialog').open;
  }

  function startHoldWalk(dx, dy) {
    stopHoldWalk();
    // このあとに来る click では、もう1歩進めない
    suppressStepClickUntil = Infinity;
    if (!holdStep(dx, dy)) return;
    holdWalk = { dx, dy, timer: setTimeout(holdTick, HOLD_FIRST_DELAY) };
  }

  function holdTick() {
    if (!holdWalk) return;
    if (!holdStep(holdWalk.dx, holdWalk.dy)) {
      stopHoldWalk();
      return;
    }
    holdWalk.timer = setTimeout(holdTick, HOLD_STEP_INTERVAL);
  }

  function stopHoldWalk() {
    if (holdWalk) clearTimeout(holdWalk.timer);
    holdWalk = null;
    // 指を離した直後に来る click を捨てる（押した瞬間に1歩目を出しているため）
    if (suppressStepClickUntil === Infinity) suppressStepClickUntil = Date.now() + 400;
  }

  // ---------- 次の目的 ----------
  function currentObjectiveEntry() {
    const visited = (mapId) => (game.revealed[mapId] || []).length > 0;
    return OBJECTIVES.find((o) => {
      if (o.recruit) return game.party.length < Object.keys(CHARACTER_DEFS).length;
      if (o.bosses) return o.bosses.some((id) => !game.flags.bosses[id]);
      if (o.visit) return !visited(o.visit);
      if (o.zone) return !zoneVisited('world', o.zone);
      if (o.boss) return !game.flags.bosses[o.boss];
      if (o.deepNpc) return !game.deep.found.includes(o.deepNpc);
      return true;
    }) || null;
  }

  function currentObjective() {
    const next = currentObjectiveEntry();
    if (!next) return '';
    let n = 0;
    if (next.recruit) n = Object.keys(CHARACTER_DEFS).length - game.party.length;
    if (next.bosses) n = next.bosses.filter((id) => !game.flags.bosses[id]).length;
    return next.text.replace('{n}', n);
  }

  // ---------- クエスト（メインは次の目的、サブは町の人の依頼） ----------
  function questProgress(q) {
    const a = game.quests.active[q.id] || { killed: [] };
    const doneOne = (t) => (q.goal.kind === 'defeat' ? a.killed.includes(t.mapId + ':' + t.id) : !!game.flags.chests[t.id]);
    return { done: q.goal.targets.filter(doneOne).length, total: q.goal.targets.length, doneOne };
  }

  // offer = まだ受けていない / active = 受けた / ready = 達成して報告を待つ / done = 報告まで済んだ
  function questState(q) {
    if (game.quests.done[q.id]) return 'done';
    if (!game.quests.active[q.id]) return 'offer';
    const pr = questProgress(q);
    return pr.done >= pr.total ? 'ready' : 'active';
  }

  function findNpc(npcId) {
    for (const m of Object.values(MAPS)) {
      const n = m.npcs.find((nn) => nn.id === npcId);
      if (n) return { mapId: m.id, x: n.x, y: n.y, name: n.name, place: placeAt(m, n.x, n.y).name };
    }
    return null;
  }

  function findSymbol(mapId, id) {
    const m = MAPS[mapId];
    const e = m && [...m.enemies, ...m.chests].find((ee) => ee.id === id);
    return e ? { mapId, x: e.x, y: e.y, label: e.label } : null;
  }

  function questRewardText(q) {
    const r = q.reward;
    const parts = [];
    if (r.gold) parts.push(`${r.gold} G`);
    if (r.item) parts.push(`${ITEMS[r.item].name} x${r.qty || 1}`);
    if (r.weapon) parts.push(WEAPONS[r.weapon].name);
    return parts.join('、');
  }

  function questLine(q) {
    const st = questState(q);
    if (st === 'ready') return `${q.title}: ${findNpc(q.giver).name}に報告しよう`;
    const pr = questProgress(q);
    return `${q.title} ${pr.done}/${pr.total}`;
  }

  // 画面上の目的の行: 目印を付けたクエスト（メインなら次の目的）
  function trackedLine() {
    const tr = game.quests.tracked;
    if (tr && tr !== 'main' && game.quests.active[tr]) return 'サブ: ' + questLine(QUEST_BY_ID[tr]);
    return currentObjective();
  }

  function acceptQuest(q) {
    game.quests.active[q.id] = { killed: [] };
    game.quests.tracked = q.id;
    addExploreLog(`依頼「${q.title}」を引き受けた。`, 'accent');
    showToast(`依頼「${q.title}」を引き受けた`);
    saveGame();
  }

  function reportQuest(q) {
    const r = q.reward;
    if (r.gold) game.gold += r.gold;
    if (r.item) addItemToBag(r.item, r.qty || 1);
    if (r.weapon) addWeaponToBag(r.weapon);
    delete game.quests.active[q.id];
    game.quests.done[q.id] = true;
    if (game.quests.tracked === q.id) game.quests.tracked = 'main';
    addExploreLog(`依頼「${q.title}」を果たした！ ${questRewardText(q)} を受け取った。`, 'heal');
    showToast(`${questRewardText(q)} を受け取った！`);
    saveGame();
  }

  // 倒した・開けたで進んだクエストを知らせる（達成したら報告先も）
  function noteQuestStep(q, label, logs) {
    const pr = questProgress(q);
    logs.push(`依頼「${q.title}」: ${label} ${pr.done}/${pr.total}`);
    if (pr.done >= pr.total) {
      logs.push(`依頼「${q.title}」を達成した。${findNpc(q.giver).name}に報告しよう。`);
      showToast(`依頼「${q.title}」達成！`);
    }
  }

  function questsOnDefeat(mapId, sym, logs) {
    Object.keys(game.quests.active).forEach((qid) => {
      const q = QUEST_BY_ID[qid];
      if (q.goal.kind !== 'defeat' || !q.goal.targets.some((t) => t.mapId === mapId && t.id === sym.id)) return;
      const key = mapId + ':' + sym.id;
      const a = game.quests.active[qid];
      if (a.killed.includes(key)) return;
      a.killed.push(key);
      noteQuestStep(q, `${sym.label} を倒した`, logs);
    });
  }

  function questsOnChest(mapId, chest) {
    const logs = [];
    Object.keys(game.quests.active).forEach((qid) => {
      const q = QUEST_BY_ID[qid];
      if (q.goal.kind === 'chests' && q.goal.targets.some((t) => t.mapId === mapId && t.id === chest.id)) noteQuestStep(q, '宝箱を見つけた', logs);
    });
    logs.forEach((t) => addExploreLog(t, 'accent'));
  }

  // 目印を出す場所（null なら出さない）。別の場所なら mapId だけのこともある
  function questTarget() {
    if (!game.settings.questMarker) return null;
    const tr = game.quests.tracked;
    if (tr && tr !== 'main' && game.quests.active[tr]) {
      const q = QUEST_BY_ID[tr];
      if (questState(q) === 'ready') return findNpc(q.giver);
      const pr = questProgress(q);
      const t = q.goal.targets.find((tt) => !pr.doneOne(tt));
      return t ? findSymbol(t.mapId, t.id) : null;
    }
    const o = currentObjectiveEntry();
    if (!o) return null;
    const bossTarget = (id) => {
      const m = Object.values(MAPS).find((mm) => mm.enemies.some((e) => e.id === id));
      return m ? findSymbol(m.id, id) : null;
    };
    if (o.recruit) {
      // まだ仲間でない者の故郷のうち、地上の地図で近い町
      const here = game.pos.mapId === 'world' ? game.pos : null;
      const homes = Object.values(CHARACTER_DEFS).filter((c) => !game.party.some((m) => m.id === c.id)).map((c) => c.home.mapId);
      const dist = (id) => {
        const p = MAPS.world.portals.find((pp) => pp.toMap === id);
        return p && here ? Math.abs(p.x - here.x) + Math.abs(p.y - here.y) : 0;
      };
      homes.sort((a, b) => dist(a) - dist(b));
      return homes.length ? { mapId: homes[0] } : null;
    }
    if (o.bosses) {
      // 推奨レベルの低い順（並びの順）に、まだ倒していない主
      const id = o.bosses.find((b) => !game.flags.bosses[b]);
      return id ? bossTarget(id) : null;
    }
    if (o.boss) return bossTarget(o.boss);
    if (o.deepNpc) return findNpc(o.deepNpc);
    if (o.visit) return { mapId: o.visit };
    return null;
  }

  // 今いる場所から目的の場所へ行くには、どの出口を通ればよいか（出口のつながりをたどる）
  function nextPortalToward(fromId, toId) {
    const first = { [fromId]: null };
    const q = [fromId];
    while (q.length) {
      const m = q.shift();
      if (m === toId) return first[m];
      for (const p of MAPS[m].portals) {
        if (p.toMap in first || !MAPS[p.toMap]) continue;
        first[p.toMap] = m === fromId ? p : first[m];
        q.push(p.toMap);
      }
    }
    return null;
  }

  // この場所で目印を出すマス
  function markerPos() {
    const t = questTarget();
    if (!t) return null;
    if (t.mapId === game.pos.mapId) return Number.isInteger(t.x) ? { x: t.x, y: t.y } : null;
    const p = nextPortalToward(game.pos.mapId, t.mapId);
    return p ? { x: p.x, y: p.y } : null;
  }

  function questCardHtml(q, withGiverActions) {
    const st = questState(q);
    const pr = questProgress(q);
    const giver = findNpc(q.giver);
    const stLabel = { offer: '受けられる', active: `進行中 ${pr.done}/${pr.total}`, ready: '達成・報告待ち', done: '達成済み' }[st];
    let btns = '';
    if (withGiverActions && st === 'offer') btns += `<button type="button" class="btn-sm primary" data-q-accept="${q.id}">引き受ける</button>`;
    if (withGiverActions && st === 'ready') btns += `<button type="button" class="btn-sm primary" data-q-report="${q.id}">報告する</button>`;
    if ((st === 'active' || st === 'ready') && game.quests.tracked !== q.id) btns += `<button type="button" class="btn-sm" data-q-track="${q.id}">目印を付ける</button>`;
    if ((st === 'active' || st === 'ready') && game.quests.tracked === q.id) btns += '<span class="pill accent">目印を付けている</span>';
    return `<div class="card quest-card q-${st}">
      <div class="card-row"><strong>${esc(q.title)}</strong><span class="pill">${stLabel}</span></div>
      <div class="list-btn-sub">${esc(q.text)}</div>
      <div class="list-btn-sub">依頼人: ${esc(giver.place)}の${esc(giver.name)} ／ ごほうび: ${esc(questRewardText(q))}</div>
      ${btns ? `<div class="card-row quest-btns">${btns}</div>` : ''}
    </div>`;
  }

  function bindQuestButtons(reopen) {
    const body = $('modal-body');
    body.querySelectorAll('[data-q-accept]').forEach((b) => { b.onclick = () => { acceptQuest(QUEST_BY_ID[b.dataset.qAccept]); reopen(); renderExplore(); }; });
    body.querySelectorAll('[data-q-report]').forEach((b) => { b.onclick = () => { reportQuest(QUEST_BY_ID[b.dataset.qReport]); reopen(); renderExplore(); }; });
    body.querySelectorAll('[data-q-track]').forEach((b) => { b.onclick = () => { game.quests.tracked = b.dataset.qTrack; saveGame(); reopen(); renderExplore(); }; });
  }

  // 町の人と話す。依頼を持っていれば、受ける・報告するもここで
  function openTalkModal(npc) {
    const qs = QUESTS.filter((q) => q.giver === npc.id && questState(q) !== 'done');
    const doneN = QUESTS.filter((q) => q.giver === npc.id && questState(q) === 'done').length;
    const html = `<p>${esc(npcText(npc))}</p>`
      + (qs.length ? `<div class="list-btn-sub">依頼</div>${qs.map((q) => questCardHtml(q, true)).join('')}` : '')
      + (doneN ? `<div class="list-btn-sub">果たした依頼 ${doneN} 件</div>` : '');
    openInfoModal(npc.name, html);
    bindQuestButtons(() => openTalkModal(npc));
  }

  // クエストの一覧（目的の行を押すと開く）
  function openQuestModal() {
    if (battle) return;
    stopHoldWalk();
    stopAutoWalk();
    const main = currentObjective();
    const mine = QUESTS.filter((q) => ['active', 'ready'].includes(questState(q)));
    const offers = QUESTS.filter((q) => questState(q) === 'offer' && (game.revealed[findNpc(q.giver).mapId] || []).length > 0);
    const doneN = QUESTS.filter((q) => questState(q) === 'done').length;
    const html = `
      <div class="card">
        <strong>目的地の目印</strong>
        <div class="tab-row">
          <button type="button" class="tab-btn ${game.settings.questMarker ? 'active' : ''}" data-q-marker="on">出す</button>
          <button type="button" class="tab-btn ${game.settings.questMarker ? '' : 'active'}" data-q-marker="off">出さない</button>
        </div>
        <div class="list-btn-sub">目印を付けたクエストの行き先に、地図で旗を出す。見えている所の外なら、地図の端に向きを示す矢印を出す。</div>
      </div>
      <div class="card quest-card">
        <div class="card-row"><strong>メイン</strong>${game.quests.tracked === 'main' ? '<span class="pill accent">目印を付けている</span>' : '<button type="button" class="btn-sm" data-q-track="main">目印を付ける</button>'}</div>
        <div>${esc(main)}</div>
      </div>
      <div class="list-btn-sub">受けているサブクエスト ${mine.length} 件</div>
      ${mine.map((q) => questCardHtml(q, false)).join('') || '<div class="list-btn-sub">町の人と話すと、依頼を受けられる。</div>'}
      ${offers.length ? `<div class="list-btn-sub">まだ受けていない依頼 ${offers.length} 件</div>${offers.map((q) => questCardHtml(q, false)).join('')}` : ''}
      <div class="list-btn-sub">果たした依頼 ${doneN} / ${QUESTS.length}</div>
    `;
    openModal('クエスト', html, { fixedSize: true });
    bindQuestButtons(openQuestModal);
    $('modal-body').querySelectorAll('[data-q-marker]').forEach((b) => {
      b.onclick = () => { game.settings.questMarker = b.dataset.qMarker === 'on'; saveGame(); openQuestModal(); renderExplore(); };
    });
  }

  // ---------- 拠点へ戻る（行ったことのある町と、休んだ焚き火へ一瞬で） ----------
  function travelSpots() {
    const out = [];
    Object.values(MAPS).forEach((m) => {
      if (m.safe && (game.revealed[m.id] || []).length > 0) out.push({ key: 'town:' + m.id, name: m.name, sub: m.typeLabel, mapId: m.id, x: m.entry.x, y: m.entry.y, rec: m.recLevel || 1 });
      m.camps.forEach((c) => {
        if (!game.flags.camps[c.id]) return;
        const spot = [[0, 1], [0, -1], [-1, 0], [1, 0]].map(([dx, dy]) => [c.x + dx, c.y + dy])
          .find(([x, y]) => m.rows[y] && isWalkableTile(m.rows[y][x]) && !findEntityAt(m, x, y));
        if (spot) out.push({ key: 'camp:' + c.id, name: c.name, sub: placeAt(m, c.x, c.y).name, mapId: m.id, x: spot[0], y: spot[1], rec: placeAt(m, c.x, c.y).recLevel });
      });
    });
    return out.sort((a, b) => a.rec - b.rec);
  }

  function openTravelModal() {
    const spots = travelSpots();
    const list = spots.map((sp) => `
      <button type="button" class="list-btn" data-travel="${esc(sp.key)}">
        <span><strong>${esc(sp.name)}</strong> <span class="pill">${esc(sp.sub)}</span></span>
        <span class="rec-badge ${recClass(sp.rec)}">推奨 Lv.${sp.rec}</span>
      </button>`).join('');
    openModal('地図', `
      ${mapTabs('travel')}
      <div class="list-btn-sub">行ったことのある町と、休んだことのある焚き火へ、すぐに戻れる。</div>
      ${list || '<div class="list-btn-sub">まだ戻れる所が無い。町に入るか、焚き火で休むと増える。</div>'}
    `, { fixedSize: true });
    bindMapTabs();
    $('modal-body').querySelectorAll('[data-travel]').forEach((b) => {
      b.onclick = () => {
        const sp = spots.find((ss) => ss.key === b.dataset.travel);
        if (!sp || battle) return;
        game.pos = { mapId: sp.mapId, x: sp.x, y: sp.y };
        MAPS[sp.mapId].enemies.forEach((e) => { delete e._pos; });
        revealAround(sp.mapId, sp.x, sp.y);
        addExploreLog(`${sp.name} へ戻った。`, 'accent');
        saveGame();
        closeModal();
        renderExplore();
      };
    });
  }

  // ---------- 魔物の印を押したとき（戦うか避けるかを選ぶ） ----------
  function openEnemyInfo(sym, x, y) {
    const map = MAPS[game.pos.mapId];
    const ids = ENCOUNTER_GROUPS[sym.group] || [];
    const names = ids.map((id) => (game.codex.seenEnemies.includes(id) ? ENEMIES[id].name : '???')).join('・');
    const rec = placeAt(map, x, y).recLevel;
    const kind = sym.isBoss ? 'ボス。逃げられない' : sym.strong ? '強敵。逃げられない' : 'ふつうの魔物';
    const adj = Math.abs(x - game.pos.x) + Math.abs(y - game.pos.y) === 1;
    openModal(symbolLabelOf(sym), `
      <div class="card">
        <div class="card-row"><strong>${esc(kind)}</strong><span class="rec-badge ${recClass(rec)}">推奨 Lv.${rec}</span></div>
        <div class="list-btn-sub">${esc(names)}</div>
        <div class="list-btn-sub">仲間の強さ Lv.${partyPower()}${sym.roam ? '。うろついているので、近づくと向こうから来ることもある。' : '。その場から動かない。'}</div>
      </div>
      <div class="card-row">
        <button type="button" class="btn-sm primary" id="m-enemy-go">${adj ? '戦う' : '向かう'}</button>
        <button type="button" class="btn-sm" id="m-enemy-no">やめる</button>
      </div>
      ${partyPower() < rec && partyPower() < partyAvgLevel() ? '<div class="card list-btn-sub tip-card">武器は砕けるとき、持ち主に記憶を残して強くする。得意な武器ほど多く残る。店の得意武器を使い切ると、強さが上がる。</div>' : ''}
    `);
    $('m-enemy-no').onclick = closeModal;
    $('m-enemy-go').onclick = () => {
      closeModal();
      if (adj) movePlayer(x - game.pos.x, y - game.pos.y);
      else startAutoWalk(x, y);
    };
  }

  // 魔物の印の名前（まだ出会っていない群れは伏せる）
  function symbolLabelOf(sym) {
    const ids = ENCOUNTER_GROUPS[sym.group] || [];
    return ids.some((id) => game.codex.seenEnemies.includes(id)) || sym.isBoss ? sym.label : '魔物の気配';
  }

  // 「調べる」ボタンの文字: 目の前のものに合わせる
  function inspectLabel() {
    const map = MAPS[game.pos.mapId];
    for (const [dx, dy] of [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const ent = findEntityAt(map, game.pos.x + dx, game.pos.y + dy);
      if (!ent) continue;
      if (ent.kind === 'npc') return ent.data.kind === 'shop' ? '買う' : ent.data.kind === 'inn' ? '泊まる' : ent.data.chip ? '調べる' : '話す';
      if (ent.kind === 'chest') return '開ける';
      if (ent.kind === 'camp') return '休む';
      if (ent.kind === 'portal') return isPortalOpen(ent.data) ? (ent.data.toMap === 'world' || ent.data.deepExit ? '出る' : ent.data.deepDown ? '下りる' : '入る') : '調べる';
      if (ent.kind === 'enemy') return '戦う';
      return '調べる';
    }
    return '調べる';
  }

  // ---------- 全体地図 ----------
  function openMapModal(tab = 'here') {
    if (battle) return;
    stopHoldWalk();
    stopAutoWalk();
    if (tab === 'world') { openWorldMapModal(); return; }
    if (tab === 'travel') { openTravelModal(); return; }
    const map = MAPS[game.pos.mapId];
    const revealedSet = new Set(game.revealed[map.id] || []);
    const mk = markerPos();
    let cells = '';
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        const qm = mk && mk.x === x && mk.y === y ? `<span class="q-pin">${iconSvg('flag')}</span>` : '';
        if (!revealedSet.has(`${x},${y}`)) {
          cells += `<div class="tile fog">${qm}</div>`;
          continue;
        }
        const { tileCls, tileStyle, terrainIcon, entHtml, isHero } = tileParts(map, x, y);
        const canGo = !isHero && (isWalkableTile(map.rows[y][x]) || entHtml);
        cells += canGo
          ? `<button type="button" class="tile ${tileCls}" style="${tileStyle}" data-map-goto="${x},${y}" aria-label="ここへ歩く">${entHtml || terrainIcon}${qm}</button>`
          : `<div class="tile ${tileCls}${isHero ? ' hero-tile' : ''}" style="${tileStyle}">${entHtml || terrainIcon}${qm}</div>`;
      }
    }
    const legend = [
      ['hero', '', '一行'], ['npc', 'ent-npc', '人・施設'], ['door', 'ent-portal', '出口'], ['chest', 'ent-chest', '宝箱'],
      ['flame', 'ent-camp', '焚き火'], ['skull', 'ent-enemy', '魔物'], ['horns', 'ent-strong', '強敵'], ['crown', 'ent-boss', 'ボス']
    ].map(([icon, cls, label]) => `<span class="${cls}">${chipHtml(LEGEND_CHIPS[icon] || '', 'chip-icon') || iconSvg(icon)}<span class="map-legend-label">${label}</span></span>`).join('');
    openModal('地図', `
      ${mapTabs('here')}
      <div class="list-btn-sub">${esc(map.name)}。行きたいマスを押すと、そこまで歩きます。</div>
      <div class="full-map-wrap"><div class="full-map" style="grid-template-columns: repeat(${map.width}, var(--fm-cell)); --fm-cell: ${fullMapCell(map)}px">${cells}</div></div>
      <div class="map-legend full-map-legend">${legend}</div>
      <div class="card"><div class="card-row"><strong>次の目的</strong></div><div>${esc(currentObjective())}</div></div>
    `, { fixedSize: true });
    bindMapTabs();
    $('modal-body').querySelectorAll('[data-map-goto]').forEach((btn) => {
      btn.onclick = () => {
        const [x, y] = btn.dataset.mapGoto.split(',').map(Number);
        closeModal();
        startAutoWalk(x, y);
      };
    });
    // 今いるマスが見えるように動かす
    const hero = $('modal-body').querySelector('.full-map .hero-tile');
    if (hero) hero.scrollIntoView({ block: 'center', inline: 'center' });
  }

  // ---------- 地方（地上の地図の中の区分け）と推奨レベル ----------
  function zoneById(map, zoneId) {
    return (map.zones || []).find((z) => z.id === zoneId) || null;
  }

  function inZone(map, zoneId, x, y) {
    if (!zoneById(map, zoneId)) return true;
    const z = zoneAt(map, x, y);
    return !!z && z.id === zoneId;
  }

  // その位置の名前・種類・推奨レベル（地上なら地方、それ以外は場所そのもの）
  function placeAt(map, x, y) {
    const z = zoneAt(map, x, y);
    return z ? { name: z.name, typeLabel: z.typeLabel, recLevel: z.recLevel, zoneId: z.id }
      : { name: map.name, typeLabel: map.typeLabel, recLevel: map.recLevel || 1, zoneId: null };
  }

  function zoneVisited(mapId, zoneId) {
    const map = MAPS[mapId];
    return (game.revealed[mapId] || []).some((k) => { const [x, y] = k.split(',').map(Number); return inZone(map, zoneId, x, y) && !!zoneById(map, zoneId); });
  }

  // 武器の記憶で上がった能力が、レベルいくつ分にあたるか（HP・攻めの力・守りの平均）
  function memoryLevels(m) {
    const g = CHARACTER_DEFS[m.id].growth;
    const b = m.bonus || {};
    const main = g.matk > g.atk ? 'matk' : 'atk';
    return ['maxHp', main, 'def'].reduce((t, k) => t + (b[k] || 0) / Math.max(1, g[k]), 0) / 3;
  }

  // 強さ: レベルに武器の記憶の分を足したもの。推奨レベルは、得意武器を 4 レベルに 1 本ほど
  // 砕いてきた仲間で合わせてあるので、その分（memoryPace × (Lv-1)）を引いてレベルとそろえる
  function rawPower(m) {
    return m.lv + memoryLevels(m) - RULES.memoryPace * (m.lv - 1);
  }

  function memberPower(m) {
    return Math.max(1, Math.round(rawPower(m)));
  }

  function partyPower() {
    return Math.max(1, Math.round(game.party.reduce((t, m) => t + rawPower(m), 0) / Math.max(1, game.party.length)));
  }

  function partyAvgLevel() {
    return Math.round(game.party.reduce((s, m) => s + m.lv, 0) / Math.max(1, game.party.length));
  }

  // 推奨レベルの札: 仲間の強さが足りなければ黄、2以上足りなければ赤
  function recClass(recLevel) {
    const diff = partyPower() - recLevel;
    return diff >= 0 ? 'rec-ok' : diff >= -1 ? 'rec-near' : 'rec-low';
  }

  function renderRecBadge(el, recLevel) {
    if (!el) return;
    el.textContent = `推奨 Lv.${recLevel}`;
    el.className = 'rec-badge ' + recClass(recLevel);
    el.title = `仲間の強さ Lv.${partyPower()}`;
  }

  // なくなった場所（草原・森）のセーブは地上の地図の同じ地方へ。
  // 地図の形が変わって歩けない位置になったセーブは、近くの歩けるマスへ（地上なら同じ地方の中）。
  // 地図の外や見つからないときは、その場所の入口へ
  function migratePos(pos, fallback) {
    const OLD = { meadow: { mapId: 'world', x: 12, y: 23 }, forest: { mapId: 'world', x: 26, y: 20 } };
    if (!pos || typeof pos !== 'object') return { ...fallback };
    if (OLD[pos.mapId]) pos = { ...OLD[pos.mapId] };
    const map = MAPS[pos.mapId];
    if (!map) return { ...fallback };
    const canStand = (x, y) => map.rows[y] && isWalkableTile(map.rows[y][x]) && !findEntityAtStatic(map, x, y);
    if (!Number.isInteger(pos.x) || !Number.isInteger(pos.y) || pos.x < 0 || pos.y < 0 || pos.x >= map.width || pos.y >= map.height) {
      return { mapId: map.id, x: map.entry.x, y: map.entry.y };
    }
    if (canStand(pos.x, pos.y)) return { mapId: map.id, x: pos.x, y: pos.y };
    const zone = zoneAt(map, pos.x, pos.y);
    for (let d = 1; d <= 8; d++) {
      for (let dy = -d; dy <= d; dy++) {
        for (const dx of [-(d - Math.abs(dy)), d - Math.abs(dy)]) {
          const x = pos.x + dx;
          const y = pos.y + dy;
          if (x < 0 || y < 0 || x >= map.width || y >= map.height || !canStand(x, y)) continue;
          if (zone && zoneAt(map, x, y) !== zone) continue;
          if ((map.gates || []).some((gt) => gt.x === x && gt.y === y)) continue;
          return { mapId: map.id, x, y };
        }
      }
    }
    return { mapId: map.id, x: map.entry.x, y: map.entry.y };
  }

  // 人の上には立てない（セーブを直すときに使う。旗を見ない簡単な版）
  function findEntityAtStatic(map, x, y) {
    return map.npcs.some((n) => n.x === x && n.y === y);
  }

  // ---------- タップで行き先へ歩く ----------
  let autoWalk = null;
  const AUTO_STEP_INTERVAL = 140; // 自動で歩くときの1歩の間隔（ミリ秒）

  // 見えているマスだけを通って、行き先までの道を探す（人・宝箱・出口・魔物のマスは、行き先でなければ通らない）
  function findPath(map, from, to) {
    const revealed = new Set(game.revealed[map.id] || []);
    const key = (x, y) => x + ',' + y;
    const goal = key(to.x, to.y);
    const prev = new Map([[key(from.x, from.y), null]]);
    const q = [[from.x, from.y]];
    while (q.length) {
      const [x, y] = q.shift();
      if (key(x, y) === goal) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (prev.has(k) || !revealed.has(k) || !map.rows[ny] || !isWalkableTile(map.rows[ny][nx])) continue;
        if (k !== goal && findEntityAt(map, nx, ny)) continue;
        prev.set(k, [x, y]);
        q.push([nx, ny]);
      }
    }
    if (!prev.has(goal)) return null;
    const steps = [];
    let cur = [to.x, to.y];
    while (cur && key(cur[0], cur[1]) !== key(from.x, from.y)) {
      const p = prev.get(key(cur[0], cur[1]));
      steps.unshift([cur[0] - p[0], cur[1] - p[1]]);
      cur = p;
    }
    return steps;
  }

  function startAutoWalk(x, y) {
    stopAutoWalk();
    stopHoldWalk();
    if (battle || $('modal-dialog').open) return;
    const map = MAPS[game.pos.mapId];
    const steps = findPath(map, game.pos, { x, y });
    if (!steps || steps.length === 0) {
      showToast('そこへは行けないようだ');
      return;
    }
    autoWalk = { steps, timer: null, mapId: map.id };
    const tick = () => {
      if (!autoWalk) return;
      const [dx, dy] = autoWalk.steps.shift();
      const last = autoWalk.steps.length === 0;
      const ok = holdStep(dx, dy);
      if (!ok || last) { stopAutoWalk(); return; }
      autoWalk.timer = setTimeout(tick, AUTO_STEP_INTERVAL);
    };
    tick();
  }

  function stopAutoWalk() {
    if (autoWalk) clearTimeout(autoWalk.timer);
    autoWalk = null;
  }

  // ---------- 世界地図 ----------
  function mapTabs(cur) {
    return `<div class="tab-row sticky-tabs"><button type="button" class="tab-btn ${cur === 'here' ? 'active' : ''}" data-map-tab="here">この場所</button><button type="button" class="tab-btn ${cur === 'world' ? 'active' : ''}" data-map-tab="world">世界地図</button><button type="button" class="tab-btn ${cur === 'travel' ? 'active' : ''}" data-map-tab="travel">戻る</button></div>`;
  }

  function bindMapTabs() {
    $('modal-body').querySelectorAll('[data-map-tab]').forEach((btn) => {
      btn.onclick = () => { openMapModal(btn.dataset.mapTab); $('modal-body').scrollTop = 0; };
    });
  }

  // 全体地図のマスの大きさ: 大きな地図は小さく（横は中で動かせる）
  function fullMapCell(map) {
    return snapCell(map.width > 20 ? 18 : 26, 'round');
  }

  function openWorldMapModal() {
    const world = MAPS.world;
    const revealed = new Set(game.revealed.world || []);
    const here = game.pos.mapId === 'world' ? { x: game.pos.x, y: game.pos.y } : null;
    // 地上の縮図（見つけたマスだけ色を付ける）。町やダンジョンの入口と今いる所に印
    let cells = '';
    for (let y = 0; y < world.height; y++) {
      for (let x = 0; x < world.width; x++) {
        const ch = world.rows[y][x];
        if (!revealed.has(x + ',' + y)) { cells += '<i class="wm fog"></i>'; continue; }
        const portal = world.portals.find((p) => p.x === x && p.y === y);
        const gate = (world.gates || []).find((gt) => gt.x === x && gt.y === y);
        const cls = here && here.x === x && here.y === y ? 'me'
          : portal ? 'entrance' : gate ? (isPortalOpen(gate) ? 'road' : 'gate')
            : ch === '#' ? 'wall' : ch === 'T' ? 'tree' : ch === '~' ? 'water' : ch === '=' ? 'road' : ch === ':' ? 'sand' : 'floor';
        const ts = tilesetAt(world, x, y);
        cells += `<i class="wm ${cls}${ts ? ' ts-' + ts : ''}"></i>`;
      }
    }
    // 地方と場所の一覧（推奨レベル・行ったか・今いる所）
    const curPlace = placeAt(MAPS[game.pos.mapId], game.pos.x, game.pos.y);
    const visitedMap = (id) => (game.revealed[id] || []).length > 0;
    const entries = [
      ...world.zones.map((z) => ({ name: z.name, type: z.typeLabel, rec: z.recLevel, seen: zoneVisited('world', z.id), here: game.pos.mapId === 'world' && curPlace.zoneId === z.id })),
      ...Object.values(MAPS).filter((m) => m.id !== 'world' && !m.generated).map((m) => ({ name: m.name, type: m.typeLabel, rec: m.recLevel || 1, seen: visitedMap(m.id), here: game.pos.mapId === m.id }))
    ].sort((a, b) => a.rec - b.rec);
    const list = entries.map((e) => `
      <div class="wm-row ${e.here ? 'here' : ''}">
        <span class="wm-name">${e.seen ? esc(e.name) : '???'}<span class="pill">${esc(e.type)}</span>${e.here ? '<span class="pill accent">今ここ</span>' : ''}</span>
        <span class="rec-badge ${recClass(e.rec)}">推奨 Lv.${e.rec}</span>
      </div>`).join('');
    openModal('地図', `
      ${mapTabs('world')}
      <div class="list-btn-sub">エルダ地方の地上。行ったことのある所だけが見える。仲間の強さは Lv.${partyPower()}。</div>
      <div class="world-mini" style="grid-template-columns: repeat(${world.width}, 1fr)">${cells}</div>
      <div class="map-legend full-map-legend"><span><i class="wm-key me"></i><span class="map-legend-label">今いる所</span></span><span><i class="wm-key entrance"></i><span class="map-legend-label">町・ダンジョンの入口</span></span></div>
      <div class="card"><div class="card-row"><strong>地方と場所</strong><span class="list-btn-sub">推奨レベルの低い順</span></div>${list}
        <div class="list-btn-sub">推奨レベルより仲間の強さが低いと黄、2 以上低いと赤になる。強さはレベルに武器の記憶の分を足したもの。</div></div>
    `, { fixedSize: true });
    bindMapTabs();
  }

  // ---------- Battle System ----------
  function startBattle(enemySym) {
    // はじめて挑むボスは、戦う前に口上の場面を出す（閉じると戦いが始まる）
    const intro = enemySym.isBoss && STORY.bossIntro[enemySym.id];
    const introKey = 'intro:' + enemySym.id;
    if (intro && !game.flags.scenes[introKey]) {
      stopHoldWalk();
      renderExplore();
      openSceneModal(enemySym.label, withReacts(intro.lines, intro.react), '戦う', () => {
        game.flags.scenes[introKey] = true;
        startBattle(enemySym);
      });
      return;
    }
    const groupIds = ENCOUNTER_GROUPS[enemySym.group] || ['slime'];
    const foes = groupIds.map((id, idx) => {
      const edef = ENEMIES[id];
      const suffix = groupIds.filter((x) => x === id).length > 1 ? String.fromCharCode(65 + idx) : '';
      // 隠し蔵の魔物は、蔵のレベルに合わせた強さにする。番人は必ず蔵の武器を落とす
      const st = enemySym.level ? window.Deep.foeStats(id, enemySym.level, enemySym.theme, !!enemySym.guardian)
        : { maxHp: edef.maxHp, atk: edef.atk, def: edef.def, spd: edef.spd, exp: edef.exp, gold: edef.gold, actions: edef.actions || 1 };
      const guardian = !!enemySym.guardian;
      return {
        uid: idx,
        defId: id,
        name: guardian ? enemySym.label : edef.name + suffix,
        art: edef.art,
        isBoss: !!edef.isBoss || guardian,
        hp: st.maxHp,
        maxHp: st.maxHp,
        atk: st.atk,
        def: st.def,
        spd: st.spd,
        exp: st.exp,
        gold: st.gold,
        dropWeapon: guardian ? window.Deep.guardianDrop(enemySym.level) : edef.dropWeapon,
        dropRate: guardian ? 1 : edef.dropRate,
        dropItem: edef.dropItem,
        actions: st.actions
      };
    });

    groupIds.forEach((id) => {
      if (!game.codex.seenEnemies.includes(id)) game.codex.seenEnemies.push(id);
    });

    const openLog = enemySym.isBoss
      ? { text: `${enemySym.label} が立ちはだかった！`, cls: 'danger' }
      : enemySym.strong
        ? { text: `手強い気配…！ ${enemySym.label} が現れた！`, cls: 'danger' }
        : { text: `${enemySym.label} が現れた！`, cls: 'danger' };

    sfx('encounter');
    battle = makeBattleState({
      sourceMapId: game.pos.mapId,
      sourceSymbol: enemySym,
      foes,
      logs: [openLog]
    });
    showBattleView();
    nextBattleStep();
    saveGame();
  }

  function makeBattleState(parts) {
    return {
      sourceMapId: parts.sourceMapId,
      sourceSymbol: parts.sourceSymbol,
      foes: parts.foes,
      selectedFoeIdx: parts.selectedFoeIdx || 0,
      turnQueue: parts.turnQueue || [],
      current: null,       // 今手番の者（キューから取り出した項目）
      activeActor: null,
      guardState: parts.guardState || {},      // memberId -> mult
      partyGuardMult: parts.partyGuardMult || 1.0,
      endured: parts.endured || [],            // 不屈で耐えた者（戦闘ごとに1回）
      bless: parts.bless || null,              // 祝福 { mult, rounds }（rounds は残りのラウンド数）
      ailments: parts.ailments || {},          // 仲間の状態異常 memberId -> { 状態異常の id: 残りのラウンド数 }（魔物は foe.status）
      subMode: null,       // null | 'skill' | 'skill_ally' | 'bag' | 'item_ally'
      pendingSkill: null,
      pendingItem: null,
      logs: parts.logs || [],
      busy: false
    };
  }

  function showBattleView() {
    $('explore-view').hidden = true;
    $('battle-view').hidden = false;
    updateBgm();
  }

  // 保存してあった戦闘を続きから再開する。データが合わなければ捨てる
  function restoreBattle(data) {
    try {
      const map = MAPS[data.sourceMapId];
      const sym = map && map.enemies.find((e) => e.id === data.symbolId);
      const foes = Array.isArray(data.foes) ? data.foes : [];
      const valid = sym && foes.length > 0 && foes.every((f) => ENEMIES[f.defId] && Number.isFinite(f.hp))
        && aliveMembersOf(game.party).length > 0;
      if (!valid) {
        game.battle = null;
        return false;
      }
      foes.forEach((f) => {
        f.status = cleanAilmentMap(f.status);
        f.resist = cleanAilmentMap(f.resist);
      });
      const queue = Array.isArray(data.turnQueue)
        ? data.turnQueue.filter((t) => t && (t.side === 'ally' || t.side === 'foe'))
        : [];
      battle = makeBattleState({
        sourceMapId: data.sourceMapId,
        sourceSymbol: sym,
        foes,
        selectedFoeIdx: Number(data.selectedFoeIdx) || 0,
        turnQueue: queue,
        guardState: data.guardState && typeof data.guardState === 'object' ? data.guardState : {},
        partyGuardMult: Number(data.partyGuardMult) || 1.0,
        endured: Array.isArray(data.endured) ? data.endured : [],
        bless: data.bless && Number(data.bless.rounds) > 0 ? { mult: Number(data.bless.mult) || 1, rounds: Number(data.bless.rounds) } : null,
        ailments: cleanAilmentMap(data.ailments, true),
        logs: [...(Array.isArray(data.logs) ? data.logs : []), { text: '戦いの続きから再開した。', cls: 'muted' }]
      });
      showBattleView();
      nextBattleStep();
      return true;
    } catch (err) {
      console.error(err);
      battle = null;
      game.battle = null;
      return false;
    }
  }

  function aliveMembersOf(party) {
    return party.filter((m) => m.hp > 0);
  }

  function addBattleLog(text, cls = '') {
    if (!battle) return;
    battle.logs.push({ text, cls });
    if (cls === 'heal' && text.includes('回復')) sfx('heal');
    if (battle.logs.length > 40) battle.logs.shift();
  }

  function aliveFoes() {
    return battle.foes.filter((f) => f.hp > 0);
  }

  function aliveMembers() {
    return game.party.filter((m) => m.hp > 0);
  }

  // ---------- 状態異常（戦いの中だけ） ----------
  // 保存から戻した { 状態異常の id: 残りのラウンド数 } を、正しいものだけにする（nested は仲間ごとの入れ子）
  function cleanAilmentMap(raw, nested = false) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.entries(raw).forEach(([k, v]) => {
      if (nested) out[k] = cleanAilmentMap(v);
      else if (STATUSES[k] && Number(v) > 0) out[k] = Math.round(Number(v));
    });
    return out;
  }

  const isFoeUnit = (unit) => !!unit.defId;
  const unitName = (unit) => (isFoeUnit(unit) ? unit.name : CHARACTER_DEFS[unit.id].name);
  const unitMaxHp = (unit) => (isFoeUnit(unit) ? unit.maxHp : getMemberStats(unit).maxHp);

  function ailmentsOf(unit) {
    if (isFoeUnit(unit)) return unit.status || (unit.status = {});
    return battle.ailments[unit.id] || (battle.ailments[unit.id] = {});
  }

  function hasAilment(unit, key) {
    return !!(battle && unit && ailmentsOf(unit)[key] > 0);
  }

  function ailmentKeys(unit) {
    if (!battle || !unit) return [];
    const a = ailmentsOf(unit);
    return Object.keys(STATUSES).filter((k) => a[k] > 0);
  }

  // 状態異常の印: 色の丸に絵と残りの回数
  const AIL_ICON = {
    poison: '<path d="M12 3C12 3 5.5 10.5 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10.5 12 3 12 3z" fill="currentColor" stroke="none"/>',
    sleep: '<path d="M6 6h7l-7 8h7M15 12h4l-4 5h4"/>',
    paralysis: '<path d="M13 2L5 14h6l-2 8 10-13h-6l2-7z" fill="currentColor" stroke="none"/>',
    atk_down: '<path d="M5 19L15 9M12 6l6 6M14 4l6 6"/>',
    def_down: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/>',
    charge: '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="currentColor" stroke="none"/>',
    rage: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" fill="currentColor" stroke="none"/>'
  };
  const AIL_COLOR = { poison: '#9b5cf0', sleep: '#5b86e0', paralysis: '#e8b81c', atk_down: '#e0553f', def_down: '#e0553f', charge: '#f0a030', rage: '#c23b45' };
  const AIL_NAME = { charge: 'ため', rage: '本気' };
  function ailBadge(k, n) {
    const name = AIL_NAME[k] || STATUSES[k].name;
    return `<span class="ail-badge" style="--c:${AIL_COLOR[k]}" title="${esc(name)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AIL_ICON[k]}</svg>${k.endsWith('_down') ? '<i class="ail-arrow"></i>' : ''}${n ? `<b>${n}</b>` : ''}<span class="sr-only">${esc(name)}</span></span>`;
  }
  function ailmentTagsHtml(unit) {
    const a = ailmentsOf(unit);
    const tags = ailmentKeys(unit).map((k) => ailBadge(k, a[k]));
    // ボスの本気・ためている印
    if (isFoeUnit(unit) && unit.rage) tags.unshift(ailBadge('rage'));
    if (isFoeUnit(unit) && unit.charging) tags.unshift(ailBadge('charge'));
    if (tags.length === 0) return '';
    return `<span class="ail-tags">${tags.join('')}</span>`;
  }
  // かかっている間、体のまわりで動き続けるしるし（毒の泡・眠りの Z・麻痺のいなずま）
  function ailmentAuraHtml(unit) {
    return ailmentKeys(unit).filter((k) => STATUS_FX[k] && !k.endsWith('_down'))
      .map((k) => `<span class="ail-aura ail-aura-${k}" style="--c:${STATUS_FX[k][1]}"><i></i><i></i><i></i></span>`).join('');
  }


  const AIL_START = { poison: 'は毒におかされた！', sleep: 'は眠ってしまった！', paralysis: 'は体がしびれた！', def_down: 'の守りが下がった！', atk_down: 'の攻撃が下がった！' };
  const AIL_END = { poison: 'の毒が消えた。', sleep: 'は目を覚ました。', paralysis: 'のしびれが取れた。', def_down: 'の守りが元に戻った。', atk_down: 'の攻撃が元に戻った。' };

  // 状態異常をかける。ボスは確率が下がり、続く長さが短く、解けたあとしばらくは同じものにかからない
  function tryInflict(unit, key, chance) {
    if (!battle || !unit || unit.hp <= 0 || !STATUSES[key]) return false;
    const boss = isFoeUnit(unit) && unit.isBoss;
    if (boss) {
      if (unit.resist && unit.resist[key] > 0) {
        addBattleLog(`${unit.name} には${STATUSES[key].name}が効かない。まだ慣れている。`, 'muted');
        return false;
      }
      chance *= STATUS_RULES.bossChanceMult;
    }
    if (Math.random() >= chance) return false;
    let rounds = boss ? STATUSES[key].bossRounds : STATUSES[key].rounds;
    // このラウンドの手番がもう済んでいれば、次のラウンドから数える
    const actsLater = battle.turnQueue.some((t) => (isFoeUnit(unit) ? t.side === 'foe' && t.uid === unit.uid : t.side === 'ally' && t.id === unit.id));
    if (!actsLater) rounds += 1;
    const a = ailmentsOf(unit);
    a[key] = Math.max(a[key] || 0, rounds);
    fx(isFoeUnit(unit) ? { t: 'status', uid: unit.uid, key } : { t: 'status', id: unit.id, key });
    addBattleLog(`${unitName(unit)} ${AIL_START[key]}`, isFoeUnit(unit) ? 'accent' : 'danger');
    return true;
  }

  function cureAilments(unit) {
    const a = ailmentsOf(unit);
    const had = ailmentKeys(unit).length > 0;
    Object.keys(a).forEach((k) => delete a[k]);
    return had;
  }

  // 攻撃を受けると目を覚ます
  function wakeOnHit(unit) {
    if (unit.hp > 0 && hasAilment(unit, 'sleep')) {
      delete ailmentsOf(unit).sleep;
      addBattleLog(`${unitName(unit)} ${AIL_END.sleep}`, 'muted');
      if (isFoeUnit(unit) && unit.isBoss) (unit.resist || (unit.resist = {})).sleep = STATUS_RULES.bossResist;
    }
  }

  // 眠り・麻痺で動けないときは、その文を返す
  function blockedText(unit) {
    if (hasAilment(unit, 'sleep')) return `${unitName(unit)} は眠っている…`;
    if (hasAilment(unit, 'paralysis') && Math.random() < STATUS_RULES.paralysisSkip) return `${unitName(unit)} は体がしびれて動けない！`;
    return null;
  }

  // 攻撃下げ・守り下げによるダメージの倍率
  function ailmentDamageMult(attacker, defender) {
    return (hasAilment(attacker, 'atk_down') ? STATUS_RULES.atkDownMult : 1) * (hasAilment(defender, 'def_down') ? STATUS_RULES.defDownMult : 1);
  }

  // ラウンドの初め: 毒のダメージと、残りのラウンド数を減らす
  function tickAilments() {
    battle.foes.forEach((f) => {
      if (!f.resist) return;
      Object.keys(f.resist).forEach((k) => { if (--f.resist[k] <= 0) delete f.resist[k]; });
    });
    [...aliveMembers(), ...aliveFoes()].forEach((u) => {
      const a = ailmentsOf(u);
      if (a.poison > 0 && u.hp > 1) {
        const rate = isFoeUnit(u) ? STATUS_RULES.poisonFoe : STATUS_RULES.poisonAlly;
        const dmg = Math.min(u.hp - 1, Math.max(1, Math.round(unitMaxHp(u) * rate)));
        u.hp -= dmg;
        fx(isFoeUnit(u) ? { t: 'num', uid: u.uid, text: dmg, cls: 'poison' } : { t: 'num', id: u.id, text: dmg, cls: 'poison' });
        addBattleLog(`${unitName(u)} は毒で ${dmg} のダメージ！`, isFoeUnit(u) ? '' : 'danger');
      }
      Object.keys(a).forEach((k) => {
        a[k] -= 1;
        if (a[k] <= 0) {
          delete a[k];
          addBattleLog(`${unitName(u)} ${AIL_END[k]}`, 'muted');
          if (isFoeUnit(u) && u.isBoss) (u.resist || (u.resist = {}))[k] = STATUS_RULES.bossResist;
        }
      });
    });
  }

  function buildRoundQueue() {
    battle.partyGuardMult = 1.0;
    if (battle.bless) {
      battle.bless.rounds -= 1;
      if (battle.bless.rounds <= 0) {
        battle.bless = null;
        addBattleLog('祝福の光が消えた。', 'muted');
      }
    }
    tickAilments();
    // 前のラウンドに力をためたボスは、このラウンドで大技を出す
    battle.foes.forEach((f) => { if (f.charging === 'set') f.charging = 'ready'; });
    battle.autoRound = false;
    const actors = [];
    aliveMembers().forEach((m) => {
      const st = getMemberStats(m);
      if (hasTrait(m, 'trait_mana_spring') && m.mp < st.maxMp) {
        m.mp = Math.min(st.maxMp, m.mp + 2);
      }
      if (hasTrait(m, 'trait_regen') && m.hp < st.maxHp) {
        m.hp = Math.min(st.maxHp, m.hp + Math.max(1, Math.round(st.maxHp * 0.05)));
      }
      if (hasTrait(m, 'trait_aurora')) {
        m.hp = Math.min(st.maxHp, m.hp + Math.max(1, Math.round(st.maxHp * 0.03)));
        m.mp = Math.min(st.maxMp, m.mp + 1);
      }
      const spd = st.spd + (hasTrait(m, 'trait_first_strike') ? 5 : 0);
      actors.push({ side: 'ally', id: m.id, spd: spd + Math.random() * 2 });
    });
    aliveFoes().forEach((f) => {
      actors.push({ side: 'foe', uid: f.uid, spd: f.spd + Math.random() * 2 });
      // 1ラウンドに2回動く敵（大きなボスなど）は、遅めの順番にもう1回入る
      for (let i = 1; i < (f.actions || 1); i++) {
        actors.push({ side: 'foe', uid: f.uid, spd: f.spd - 6 * i + Math.random() * 2 });
      }
    });
    actors.sort((a, b) => b.spd - a.spd);
    battle.turnQueue = actors;
  }

  // 選んでいる魔物（selectedFoeIdx は uid。手下を呼ぶと並びの番号とずれる）
  function selectedFoe() {
    return battle.foes.find((f) => f.uid === battle.selectedFoeIdx);
  }

  function ensureValidSelectedFoe() {
    const current = selectedFoe();
    if (!current || current.hp <= 0) {
      const firstAlive = battle.foes.find((f) => f.hp > 0);
      battle.selectedFoeIdx = firstAlive ? firstAlive.uid : 0;
    }
  }

  function nextBattleStep() {
    if (!battle) return;
    if (aliveFoes().length === 0) {
      handleBattleVictory();
      return;
    }
    if (aliveMembers().length === 0) {
      handleBattleDefeat();
      return;
    }

    ensureValidSelectedFoe();
    if (battle.turnQueue.length === 0) {
      buildRoundQueue();
    }

    const next = battle.turnQueue.shift();
    battle.current = next;
    if (next.side === 'ally') {
      const m = game.party.find((p) => p.id === next.id);
      if (!m || m.hp <= 0) {
        nextBattleStep();
        return;
      }
      // Clear individual guard when their new turn arrives
      delete battle.guardState[m.id];
      // 眠り・麻痺で動けなければ、少し見せてから次へ
      const blocked = blockedText(m);
      if (blocked) {
        addBattleLog(blocked, 'muted');
        battle.activeActor = null;
        battle.current = null;
        battle.busy = true;
        renderBattle();
        setTimeout(() => { if (battle) nextBattleStep(); }, game.settings.battleSpeed === 'fast' ? 200 : 520);
        return;
      }
      battle.activeActor = m;
      battle.subMode = null;
      battle.busy = false;
      renderBattle();
      // 手番ごとに保存しておき、再読み込みで結果を引き直せないようにする
      saveGame();
      // 「全員こうげき」を押したラウンドは、残りの仲間も自動でこうげきする
      if (battle.autoRound) {
        setTimeout(() => { if (battle && battle.autoRound && battle.activeActor === m && !battle.busy) cmdAttack(); }, game.settings.battleSpeed === 'fast' ? 90 : 220);
      }
    } else {
      const foe = battle.foes.find((f) => f.uid === next.uid);
      if (!foe || foe.hp <= 0) {
        nextBattleStep();
        return;
      }
      battle.activeActor = null;
      battle.busy = true;
      renderBattle();
      setTimeout(() => executeFoeTurn(foe), game.settings.battleSpeed === 'fast' ? 70 : 220);
    }
  }

  function executeFoeTurn(foe) {
    if (!battle) return;
    const targets = aliveMembers();
    if (targets.length === 0) {
      handleBattleDefeat();
      return;
    }
    const blocked = blockedText(foe);
    if (blocked) {
      addBattleLog(blocked, 'muted');
      nextBattleStep();
      return;
    }
    if (runBossTactics(foe, targets)) return;
    // ときどき特別な攻撃（状態異常をかける）を使う
    const move = ENEMIES[foe.defId] && ENEMIES[foe.defId].move;
    if (move && Math.random() < move.rate) {
      executeFoeMove(foe, move, targets);
      return;
    }
    const target = targets[Math.floor(Math.random() * targets.length)];
    hitMember(foe, target, foeDamageTo(foe, target, 1), `${foe.name} の攻撃！ `);
    nextBattleStep();
  }

  // ---------- ボスの戦い方（data.js の ENEMIES の tactics） ----------
  const BOSS_FOE_CAP = 3; // 呼んだ手下を含めて、同時に立っていられる魔物の数

  // ボスの特別な動き。手番を使ったら true（nextBattleStep まで済ませる）
  function runBossTactics(foe, alive) {
    const t = ENEMIES[foe.defId] && ENEMIES[foe.defId].tactics;
    if (!t) return false;
    // HP が減ると本気になる（手番は使わない）
    if (t.rage && !foe.rage && foe.hp <= foe.maxHp * t.rage.at) {
      foe.rage = true;
      foe.atk = Math.round(foe.atk * t.rage.atkMult);
      foe.spd += t.rage.spdAdd || 0;
      addBattleLog(t.rage.line, 'danger');
      addBattleLog(`${foe.name} は本気になった！`, 'danger');
    }
    // 前のラウンドにためた大技を出す
    if (foe.charging === 'ready' && t.charge) {
      foe.charging = null;
      const c = t.charge;
      addBattleLog(`${foe.name} の${c.name}！`, 'danger');
      const targets = c.all ? alive : [alive[Math.floor(Math.random() * alive.length)]];
      targets.forEach((m) => { if (m.hp > 0) hitMember(foe, m, foeDamageTo(foe, m, c.power), ''); });
      nextBattleStep();
      return true;
    }
    // ためている間の、同じラウンドのもう一つの手番はふつうに動く
    if (foe.charging) return false;
    const h = t.heal;
    if (h && (foe.heals || 0) < h.max && foe.hp <= foe.maxHp * h.at && Math.random() < h.rate) {
      foe.heals = (foe.heals || 0) + 1;
      const v = Math.min(foe.maxHp - foe.hp, Math.round(foe.maxHp * h.ratio));
      foe.hp += v;
      fx({ t: 'heal', uid: foe.uid, val: v });
      addBattleLog(`${foe.name} は${h.name}。HP が ${v} 回復した！`, 'danger');
      nextBattleStep();
      return true;
    }
    const sm = t.summon;
    if (sm && (foe.summons || 0) < sm.max && aliveFoes().length < BOSS_FOE_CAP && Math.random() < sm.rate) {
      foe.summons = (foe.summons || 0) + 1;
      // 倒れた手下は場から下げる（手下は経験値もお金も持たない）
      battle.foes = battle.foes.filter((f) => !(f.summoned && f.hp <= 0));
      addBattleLog(`${foe.name} は手下を呼んだ！`, 'danger');
      const n = Math.min(sm.count, BOSS_FOE_CAP - aliveFoes().length);
      for (let i = 0; i < n; i++) {
        const f = makeSummon(sm.ids[Math.floor(Math.random() * sm.ids.length)]);
        battle.foes.push(f);
        addBattleLog(`${f.name} が現れた！`, 'danger');
      }
      nextBattleStep();
      return true;
    }
    if (t.charge && (!t.charge.rageOnly || foe.rage) && Math.random() < t.charge.rate) {
      foe.charging = 'set';
      addBattleLog(`${foe.name} は${t.charge.name}の構えに入った…！ 次の手番に備えよう。`, 'danger');
      nextBattleStep();
      return true;
    }
    return false;
  }

  // ボスが呼んだ手下。隠し蔵では蔵のレベルに合わせる。経験値・お金・落とし物は無い
  function makeSummon(id) {
    const edef = ENEMIES[id];
    const sym = battle.sourceSymbol;
    const st = sym.level ? window.Deep.foeStats(id, sym.level, sym.theme, false)
      : { maxHp: edef.maxHp, atk: edef.atk, def: edef.def, spd: edef.spd, actions: edef.actions || 1 };
    const uid = Math.max(...battle.foes.map((f) => f.uid)) + 1;
    if (!game.codex.seenEnemies.includes(id)) game.codex.seenEnemies.push(id);
    return {
      uid, defId: id, name: edef.name + String.fromCharCode(65 + (uid % 26)), art: edef.art, isBoss: false,
      hp: st.maxHp, maxHp: st.maxHp, atk: st.atk, def: st.def, spd: st.spd,
      exp: 0, gold: 0, dropWeapon: null, dropRate: 0, dropItem: null, actions: st.actions, summoned: true
    };
  }

  function executeFoeMove(foe, move, alive) {
    addBattleLog(`${foe.name} の${move.name}！`, 'danger');
    let targets = alive;
    if (!move.all) {
      // まだその状態異常にかかっていない仲間をねらう
      const fresh = alive.filter((m) => !hasAilment(m, move.status));
      const pool = fresh.length ? fresh : alive;
      targets = [pool[Math.floor(Math.random() * pool.length)]];
    }
    targets.forEach((t) => {
      if (move.power > 0) hitMember(foe, t, foeDamageTo(foe, t, move.power), '');
      if (t.hp > 0 && !tryInflict(t, move.status, STATUS_RULES.foeHitChance) && !(move.power > 0)) {
        addBattleLog(`${CHARACTER_DEFS[t.id].name} は平気だった。`, 'muted');
      }
    });
    nextBattleStep();
  }

  // 魔物の攻撃で仲間が受けるダメージ（power は攻撃の倍率）
  function foeDamageTo(foe, target, power) {
    const st = getMemberStats(target);
    let dmg = Math.max(1, Math.round(foe.atk * power) - Math.floor(st.def * RULES.takenDefFactor) + Math.floor(Math.random() * 3) - 1);
    if (hasAilment(foe, 'atk_down') || hasAilment(target, 'def_down')) {
      dmg = Math.max(1, Math.round(dmg * ailmentDamageMult(foe, target)));
    }

    // Passive guard trait
    if (hasTrait(target, 'trait_guard_aura')) {
      dmg = Math.max(1, dmg - 1);
    }
    if (hasTrait(target, 'trait_calm')) {
      dmg = Math.max(1, Math.round(dmg * 0.9));
    }
    if (hasTrait(target, 'trait_frostguard')) {
      dmg = Math.max(1, dmg - 4);
    }
    const gMult = battle.guardState[target.id] || 1.0;
    return Math.max(1, Math.round(dmg * gMult * battle.partyGuardMult));
  }

  // 仲間にダメージを与えて、倒れたか・不屈で耐えたか・目を覚ましたかを書く（label はログの頭）
  function hitMember(foe, target, dmg, label) {
    target.hp = Math.max(0, target.hp - dmg);
    sfx(target.hp === 0 ? 'down' : 'hurt');
    fx({ t: 'ally', id: target.id, dmg, heavy: !label });
    const cname = CHARACTER_DEFS[target.id].name;
    addBattleLog(`${label}${cname} に ${dmg} のダメージ！`);
    if (target.hp === 0 && hasTrait(target, 'trait_iron_will') && !battle.endured.includes(target.id)) {
      battle.endured.push(target.id);
      target.hp = 1;
      addBattleLog(`${cname} は不屈の心で踏みとどまった！`, 'accent');
    }
    if (target.hp === 0) {
      cureAilments(target);
      addBattleLog(`${cname} は力尽きた…！`, 'danger');
    } else {
      wakeOnHit(target);
    }
  }

  function calcPhysicalDamage(attacker, foe, mult = 1.0, opts = {}) {
    const st = getMemberStats(attacker);
    const wInst = st.wInst;
    const wDef = st.wDef;
    const isShatter = !!(wInst && wInst.dur === 1 && (opts.usesDurability !== false));

    const defFactor = opts.pierce ? RULES.pierceDefFactor : opts.hybrid ? RULES.hybridDefFactor : RULES.defFactor;
    // hybrid（炎槍など）は力と魔力の両方が威力になる
    const power = opts.hybrid ? st.atk + st.matk : st.atk;
    let raw = power * mult - foe.def * defFactor + Math.floor(Math.random() * 3);

    const critChance = RULES.critRate + (opts.critBonus || 0) + (hasTrait(attacker, 'trait_fang') ? 0.15 : 0) + (hasTrait(attacker, 'trait_keen') ? 0.1 : 0);
    const isCrit = Math.random() < critChance;
    if (isCrit) raw *= RULES.critMult;

    raw *= lastStandMult(attacker) * ailmentDamageMult(attacker, foe);

    if (isShatter) {
      let sMult = wDef.shatterMult || 1.7;
      if (hasTrait(attacker, 'trait_shatter')) {
        sMult *= 1.25;
      }
      raw *= sMult;
    }

    return {
      dmg: Math.max(1, Math.round(raw)),
      isCrit,
      isShatter
    };
  }

  // 背水: HPが最大の3割以下のとき、与えるダメージが上がる
  function lastStandMult(member) {
    return hasTrait(member, 'trait_last_stand') && member.hp <= getMemberStats(member).maxHp * 0.3 ? 1.3 : 1;
  }

  function consumeWeaponDurability(attacker) {
    const wInst = getEquippedWeapon(attacker);
    if (!wInst) return;
    wInst.dur -= 1;
    if (wInst.dur <= 0) {
      breakEquippedWeapon(attacker, battle.logs);
    }
  }

  // look: 演出の形（{ magic: 技の id }。無ければ手番の仲間の武器の種類）
  function applyDamageToFoe(foe, dmg, label, look = null) {
    foe.hp = Math.max(0, foe.hp - dmg);
    fx({ t: 'foe', uid: foe.uid, dmg, crit: label.includes('会心'), shatter: label.includes('砕撃'), down: foe.hp === 0, ...(look || weaponLook()) });
    sfx(label.includes('砕撃') ? 'shatter' : label.includes('会心') ? 'crit' : 'hit');
    addBattleLog(`${label}${foe.name} に ${dmg} のダメージ！`, label.includes('砕撃') ? 'accent' : '');
    if (foe.hp === 0) {
      addBattleLog(`${foe.name} を倒した！`, 'heal');
      // ボスが倒れると、呼ばれた手下は逃げていく
      if (ENEMIES[foe.defId].tactics) {
        const left = battle.foes.filter((f) => f.summoned && f.hp > 0);
        left.forEach((f) => { f.hp = 0; });
        if (left.length) addBattleLog('手下たちは逃げていった。', 'muted');
      }
    } else {
      wakeOnHit(foe);
    }
  }

  function cmdAttack() {
    if (!battle || battle.busy || !battle.activeActor) return;
    ensureValidSelectedFoe();
    const foe = selectedFoe();
    const actor = battle.activeActor;
    const st = getMemberStats(actor);
    const wLabel = st.wDef ? st.wDef.name : '素手';

    const res = calcPhysicalDamage(actor, foe, 1.0, { usesDurability: true });
    const prefix = res.isShatter
      ? `${CHARACTER_DEFS[actor.id].name} は${wLabel}で砕撃！ `
      : `${CHARACTER_DEFS[actor.id].name} は${wLabel}で攻撃！ ` + (res.isCrit ? '会心！ ' : '');

    applyDamageToFoe(foe, res.dmg, prefix);
    if (st.wInst) consumeWeaponDurability(actor);
    nextBattleStep();
  }

  function executeSkill(skillId, allyTargetId = null) {
    if (!battle || !battle.activeActor) return;
    const actor = battle.activeActor;
    const sk = SKILLS[skillId];
    if (!sk || actor.mp < sk.mp) return;

    // 対象の確認は MP を使う前に行う（回復で倒れた仲間が起き上がらないように）
    let allyTarget = null;
    if (sk.type === 'heal' || sk.type === 'revive') {
      allyTarget = game.party.find((p) => p.id === allyTargetId) || (sk.type === 'heal' ? actor : null);
      if (!allyTarget) return;
      if (sk.type === 'heal' && allyTarget.hp <= 0) {
        showToast('倒れた仲間には効きません');
        return;
      }
      if (sk.type === 'revive' && allyTarget.hp > 0) {
        showToast('倒れた仲間にだけ使えます');
        return;
      }
    }
    actor.mp -= sk.mp;

    const actorName = CHARACTER_DEFS[actor.id].name;
    const st = getMemberStats(actor);

    if (sk.type === 'guard') {
      battle.guardState[actor.id] = sk.guardMult;
      fx({ t: 'aura', ids: [actor.id], cls: 'guard' });
      addBattleLog(`${actorName} は ${sk.name} を発動し身を固めた！`, 'accent');
    } else if (sk.type === 'party_guard') {
      battle.partyGuardMult = Math.min(battle.partyGuardMult, sk.guardMult);
      fx({ t: 'aura', ids: aliveMembers().map((m) => m.id), cls: 'guard' });
      addBattleLog(`${actorName} は ${sk.name} で仲間全体を護った！`, 'accent');
    } else if (sk.type === 'buff') {
      battle.bless = { mult: sk.buffMult, rounds: sk.rounds };
      fx({ t: 'aura', ids: aliveMembers().map((m) => m.id), cls: 'buff' });
      addBattleLog(`${actorName} の ${sk.name}！ 仲間全員の力と魔力が上がった！`, 'accent');
    } else if (sk.type === 'heal') {
      const target = allyTarget;
      const tSt = getMemberStats(target);
      const healVal = Math.round(st.matk * sk.power + sk.flat);
      target.hp = Math.min(tSt.maxHp, target.hp + healVal);
      fx({ t: 'heal', id: target.id, val: healVal });
      addBattleLog(`${actorName} の ${sk.name}！ ${CHARACTER_DEFS[target.id].name} のHPが ${healVal} 回復！`, 'heal');
      if (sk.cures && cureAilments(target)) addBattleLog(`${CHARACTER_DEFS[target.id].name} の状態異常が治った。`, 'heal');
    } else if (sk.type === 'heal_all') {
      const healVal = Math.round(st.matk * sk.power + sk.flat);
      addBattleLog(`${actorName} の ${sk.name}！ 立っている仲間のHPが ${healVal} 回復！`, 'heal');
      let cured = false;
      aliveMembers().forEach((m) => {
        m.hp = Math.min(getMemberStats(m).maxHp, m.hp + healVal);
        fx({ t: 'heal', id: m.id, val: healVal });
        if (sk.cures && cureAilments(m)) cured = true;
      });
      if (cured) addBattleLog('仲間の状態異常が治った。', 'heal');
    } else if (sk.type === 'revive') {
      const target = allyTarget;
      const tSt = getMemberStats(target);
      target.hp = Math.max(1, Math.round(tSt.maxHp * sk.ratio));
      fx({ t: 'heal', id: target.id, val: target.hp });
      addBattleLog(`${actorName} の ${sk.name}！ ${CHARACTER_DEFS[target.id].name} が立ち上がった！`, 'heal');
    } else if (sk.type === 'magic') {
      const targets = sk.target === 'all_enemies' ? aliveFoes() : [selectedFoe()];
      addBattleLog(`${actorName} は ${sk.name} を唱えた！`, 'accent');
      targets.forEach((foe) => {
        if (!foe || foe.hp <= 0) return;
        const mult = (hasTrait(actor, 'trait_starfall') ? 1.15 : 1) * lastStandMult(actor) * ailmentDamageMult(actor, foe);
        const dmg = Math.max(1, Math.round((st.matk * sk.power + (sk.flat || 0) - foe.def * RULES.magicDefFactor + Math.random() * 3) * mult));
        applyDamageToFoe(foe, dmg, '', { magic: sk.id });
        if (sk.inflict) tryInflict(foe, sk.inflict.status, sk.inflict.chance);
      });
    } else {
      // Physical skills
      const targets = sk.target === 'all_enemies' ? aliveFoes() : [selectedFoe()];
      const hits = sk.hits || 1;
      const pierce = sk.type === 'phys_pierce';
      const hybrid = sk.type === 'hybrid';
      const critBonus = sk.critBonus || 0;
      const willShatter = !!(sk.usesDurability && st.wInst && st.wInst.dur === 1);
      addBattleLog(`${actorName} の ${sk.name}${willShatter ? '【砕撃】' : ''}！`, willShatter ? 'accent' : '');
      targets.forEach((foe) => {
        if (!foe || foe.hp <= 0) return;
        for (let h = 0; h < hits; h++) {
          if (foe.hp <= 0) break;
          // 連続攻撃で砕撃になるのは、武器が砕ける最後の一撃だけ
          const isLastHit = h === hits - 1;
          const res = calcPhysicalDamage(actor, foe, sk.power, {
            usesDurability: !!sk.usesDurability && isLastHit,
            pierce,
            hybrid,
            critBonus
          });
          const label = (res.isShatter ? '砕撃！ ' : '') + (res.isCrit ? '会心！ ' : '');
          applyDamageToFoe(foe, res.dmg, label);
        }
        if (sk.inflict) tryInflict(foe, sk.inflict.status, sk.inflict.chance);
      });
      if (sk.type === 'phys_guard') {
        battle.guardState[actor.id] = sk.guardMult;
        addBattleLog(`${actorName} は剣を盾にして身を固めた。`, 'muted');
      }
      if (sk.usesDurability && st.wInst) consumeWeaponDurability(actor);
    }

    nextBattleStep();
  }

  function useBagItem(itemId, allyTargetId) {
    const it = ITEMS[itemId];
    const target = game.party.find((p) => p.id === allyTargetId);
    if (!it || !target || (game.bag.items[itemId] || 0) <= 0) return false;

    const st = getMemberStats(target);
    const tName = CHARACTER_DEFS[target.id].name;

    if (it.kind === 'revive') {
      if (target.hp > 0) { showToast('戦闘不能の仲間にのみ使えます'); return false; }
      game.bag.items[itemId] -= 1;
      target.hp = Math.min(st.maxHp, it.power);
      fx({ t: 'heal', id: target.id, val: target.hp });
      const msg = `${it.name} で ${tName} が蘇生した！`;
      if (battle) addBattleLog(msg, 'heal'); else addExploreLog(msg, 'heal');
    } else if (it.kind === 'heal_hp') {
      if (target.hp <= 0) { showToast('倒れた仲間には効きません'); return false; }
      if (target.hp >= st.maxHp) { showToast('HPはすでに満タンです'); return false; }
      game.bag.items[itemId] -= 1;
      fx({ t: 'heal', id: target.id, val: Math.min(st.maxHp - target.hp, it.power) });
      target.hp = Math.min(st.maxHp, target.hp + it.power);
      const msg = `${it.name} を使い ${tName} のHPが回復した！`;
      if (battle) addBattleLog(msg, 'heal'); else addExploreLog(msg, 'heal');
    } else if (it.kind === 'heal_mp') {
      if (target.hp <= 0) { showToast('倒れた仲間には効きません'); return false; }
      if (target.mp >= st.maxMp) { showToast('MPはすでに満タンです'); return false; }
      game.bag.items[itemId] -= 1;
      fx({ t: 'heal', id: target.id, val: Math.min(st.maxMp - target.mp, it.power), mp: true });
      target.mp = Math.min(st.maxMp, target.mp + it.power);
      const msg = `${it.name} を使い ${tName} のMPが回復した！`;
      if (battle) addBattleLog(msg, 'heal'); else addExploreLog(msg, 'heal');
    } else if (it.kind === 'cure') {
      if (!battle) { showToast('状態異常は戦いが終わると治ります。戦いの中で使ってください'); return false; }
      if (target.hp <= 0) { showToast('倒れた仲間には効きません'); return false; }
      if (ailmentKeys(target).length === 0) { showToast(`${tName} は状態異常にかかっていません`); return false; }
      game.bag.items[itemId] -= 1;
      cureAilments(target);
      addBattleLog(`${it.name} を使い ${tName} の状態異常が治った！`, 'heal');
    } else {
      return false;
    }

    if (game.bag.items[itemId] <= 0) delete game.bag.items[itemId];
    return true;
  }

  function cmdFlee() {
    if (!battle || battle.busy) return;
    if (battle.sourceSymbol.isBoss || battle.sourceSymbol.strong) {
      addBattleLog(battle.sourceSymbol.isBoss
        ? '強大な敵の気配に阻まれ、逃げられない！'
        : '手強い相手に回り込まれていて、逃げられない！', 'danger');
      renderBattle();
      return;
    }
    if (Math.random() < RULES.fleeRate) {
      addExploreLog(`${battle.sourceSymbol.label} からうまく逃げ切った。`, 'muted');
      endBattle();
    } else {
      addBattleLog('回り込まれて逃げられなかった！', 'danger');
      nextBattleStep();
    }
  }

  function handleBattleVictory() {
    renderBattle();  // 倒した魔物の HP を 0 にして見せてから結果へ
    const rewardMult = game.innBuff > 0 ? RULES.innRewardMult : 1;
    const totalExp = Math.ceil(battle.foes.reduce((s, f) => s + f.exp, 0) * rewardMult);
    const totalGold = Math.ceil(battle.foes.reduce((s, f) => s + f.gold, 0) * rewardMult);
    game.gold += totalGold;

    const rewardLogs = [`戦闘に勝利！ ${totalExp} EXP と ${totalGold} G を獲得。`];
    const lvLogs = [];
    const before = Object.fromEntries(game.party.map((m) => [m.id, m.lv]));
    game.party.forEach((m) => {
      if (m.hp > 0) gainExpAndLevel(m, totalExp, lvLogs);
    });
    lvLogs.forEach((l) => rewardLogs.push(l.text));
    const drops = [];

    // Drops
    battle.foes.forEach((f) => {
      if (f.dropWeapon && Math.random() < f.dropRate) {
        addWeaponToBag(f.dropWeapon);
        rewardLogs.push(`${WEAPONS[f.dropWeapon].name} を拾った！`);
        drops.push(WEAPONS[f.dropWeapon].name);
      } else if (f.dropItem && Math.random() < RULES.itemDropRate) {
        addItemToBag(f.dropItem, 1);
        rewardLogs.push(`${ITEMS[f.dropItem].name} を拾った！`);
        drops.push(ITEMS[f.dropItem].name);
      }
    });

    // Mark enemy symbol defeated
    const mapId = battle.sourceMapId;
    const sym = battle.sourceSymbol;
    if (!game.defeatedEnemies[mapId]) game.defeatedEnemies[mapId] = {};
    game.defeatedEnemies[mapId][sym.id] = true;
    const questLogs = [];
    questsOnDefeat(mapId, sym, questLogs);
    if (sym.guardian) onGuardianDown(questLogs);
    else if (mapId !== 'deep' && !sym.isBoss) maybeDropDeepMap(mapId, sym, drops, rewardLogs);
    rewardLogs.push(...questLogs);

    const firstEnding = !!(sym.isBoss && sym.ending && !game.flags.ending);
    if (sym.isBoss && !sym.guardian) {
      game.flags.bosses[sym.id] = true;
      if (sym.id === 's_boss') game.flags.clearedArea1 = true;
      if (sym.clearText) rewardLogs.push(sym.clearText);
      if (REGION_BOSSES.includes(sym.id)) rewardLogs.push(thornText());
      if (sym.ending) game.flags.ending = true;
    }

    rewardLogs.forEach((t, i) => addExploreLog(t, i === 0 ? 'heal' : 'accent'));
    endBattle({
      kind: 'win', exp: totalExp, gold: totalGold, boosted: rewardMult > 1, drops, questLogs,
      members: game.party.map((m) => ({ id: m.id, lv: m.lv, up: m.lv - before[m.id], exp: m.exp, next: nextLevelExp(m.lv), down: m.hp <= 0 })),
      clearText: sym.isBoss ? sym.clearText || '' : '',
      scene: sym.isBoss && STORY.bossAfter[sym.id] ? sym.id : '',
      ending: firstEnding
    });
  }

  // ---------- 主人公を選ぶ（はじめて遊ぶとき） ----------
  // 選ばなかった3人は、それぞれの故郷の町で仲間になる
  const PICK_STATS = [['maxHp', 'HP'], ['maxMp', 'MP'], ['atk', '力'], ['matk', '魔力'], ['def', '守り'], ['spd', '速さ']];
  let pickSelected = 'hero';

  function openPickScreen() {
    const dlg = $('pick-dialog');
    const max = {};
    PICK_STATS.forEach(([k]) => { max[k] = Math.max(...Object.values(CHARACTER_DEFS).map((c) => c.base[k])); });
    const cards = Object.values(CHARACTER_DEFS).map((c) => `
      <button type="button" class="pick-card${c.id === pickSelected ? ' selected' : ''}" data-pick="${c.id}" aria-pressed="${c.id === pickSelected}">
        ${faceHtml(c.id, 'face pick-face')}
        <span class="pick-name">${esc(c.name)}</span>
        <span class="pick-role">${esc(c.role)}｜${esc(c.type)}</span>
      </button>`).join('');
    const c = CHARACTER_DEFS[pickSelected];
    const bars = PICK_STATS.map(([k, label]) => `
      <div class="pick-stat"><span>${label}</span><span class="pick-bar"><i style="width:${Math.round((c.base[k] / max[k]) * 100)}%"></i></span><span class="pick-num">${c.base[k]}</span></div>`).join('');
    $('pick-body').innerHTML = `
      <p class="pick-lead">鍛冶の印を持つ4人のうち、誰の旅を始めますか。選ばなかった3人は、それぞれの故郷で仲間になります。</p>
      <div class="pick-cards">${cards}</div>
      <div class="card pick-detail">
        <div class="card-row"><strong>${esc(c.name)}</strong><span class="list-btn-sub">${esc(c.role)}</span></div>
        <p>${esc(c.pickText)}</p>
        <div class="pick-stats">${bars}</div>
        <p class="list-btn-sub">得意: ${esc(c.favDesc)}<br>始まる場所: ${esc(c.home.area)}</p>
      </div>
      <button type="button" class="btn-sm primary pick-start" id="btn-pick-start">${esc(c.name)} で旅を始める</button>`;
    hydrateIcons($('pick-body'));
    $('pick-body').querySelectorAll('[data-pick]').forEach((b) => {
      b.onclick = () => { pickSelected = b.dataset.pick; openPickScreen(); };
    });
    $('btn-pick-start').onclick = () => startWithLeader(pickSelected);
    if (!dlg.open) {
      if (dlg.showModal) dlg.showModal();
      else dlg.setAttribute('open', '');
    }
  }

  function startWithLeader(leaderId) {
    const settings = game && game.settings;
    game = makeDefaultGame(leaderId);
    if (settings) game.settings = { ...game.settings, ...settings };
    needsPick = false;
    revealAround(game.pos.mapId, game.pos.x, game.pos.y);
    const dlg = $('pick-dialog');
    if (dlg.open) dlg.close();
    else dlg.removeAttribute('open');
    saveGame();
    renderExplore();
    const c = CHARACTER_DEFS[leaderId];
    openModal('旅のはじまり', `
      <div class="ending-text">${c.opening.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
      <p class="list-btn-sub">大陸の四隅の町は弱い魔物の地、真ん中に近いほど魔物は強くなります。どこへ行くのも自由です。</p>
      <div class="card-row"><button type="button" class="btn-sm primary" id="btn-opening-ok">旅立つ</button></div>
    `);
    $('btn-opening-ok').onclick = () => closeModal();
  }

  // ---------- 物語の場面 ----------
  // 四方の主を何体倒したか
  function regionBossCount() {
    return REGION_BOSSES.filter((id) => game.flags.bosses[id]).length;
  }

  // 主を倒したあとに出す、茨がいくつほどけたかの一行
  function thornText() {
    const left = REGION_BOSSES.length - regionBossCount();
    return left > 0
      ? `遠く真ん中の荒野で、魔王城を囲む黒い茨がひと筋ほどけた気がする。残りの主は ${left} 体。`
      : '遠く真ん中の荒野で、魔王城を囲む黒い茨が、すべてほどけ落ちた。魔王城への道が開いている。';
  }

  // 町の人の言葉。進み具合の条件を満たす最後の言葉を使う
  function npcText(npc) {
    let text = npc.text;
    (STORY.npcStages[npc.id] || []).forEach((st) => {
      const ok = (!st.count || regionBossCount() >= st.count)
        && (!st.boss || game.flags.bosses[st.boss])
        && (!st.ending || game.flags.ending);
      if (ok) text = st.text;
    });
    return text;
  }

  // 一行にいる仲間のせりふを、場面の行に足す
  function withReacts(lines, react) {
    const extra = react ? game.party.filter((m) => react[m.id]).map((m) => ({ who: m.id, text: react[m.id] })) : [];
    return [...lines, ...extra];
  }

  // 休んだときに出す、まだ見ていない掛け合い（無ければ null）
  function nextBanter() {
    const inParty = new Set(game.party.map((m) => m.id));
    const count = regionBossCount();
    return STORY.banter.find((b) => !game.flags.scenes['banter:' + b.id]
      && b.who.every((id) => inParty.has(id)) && count >= (b.count || 0)) || null;
  }

  function sceneLineHtml(line) {
    if (typeof line === 'string') return `<p class="scene-narr">${esc(line)}</p>`;
    const c = CHARACTER_DEFS[line.who];
    const name = c ? c.name : line.who;
    return `<div class="scene-line">${c ? faceHtml(c.id, 'face scene-face') : ''}<div><div class="scene-name">${esc(name)}</div><p>${esc(line.text)}</p></div></div>`;
  }

  // 物語の場面の窓。閉じ方（ボタン・Esc）にかかわらず、閉じたら onDone を呼ぶ
  function openSceneModal(title, lines, btnLabel = 'つづける', onDone = null) {
    openModal(title, `
      <div class="scene-text">${lines.map(sceneLineHtml).join('')}</div>
      <div class="card-row"><button type="button" class="btn-sm primary" id="btn-scene-ok">${esc(btnLabel)}</button></div>
    `);
    const dlg = $('modal-dialog');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      dlg.removeEventListener('close', onClose);
      if (onDone) onDone();
    };
    // 直前に閉じた別の窓の close が遅れて届くことがあるので、本当に閉じたときだけ受け取る
    const onClose = () => { if (!dlg.open) finish(); };
    dlg.addEventListener('close', onClose);
    $('btn-scene-ok').onclick = () => {
      closeModal();
      finish();
    };
  }

  // ボスを倒したあとの場面
  function openBossAfterScene(bossId, onDone) {
    const sc = STORY.bossAfter[bossId];
    const lines = [...withReacts(sc.lines, sc.react), ...(sc.last || [])];
    if (REGION_BOSSES.includes(bossId)) lines.push(thornText());
    openSceneModal('戦いのあとで', lines, 'つづける', onDone);
  }

  // 魔王を倒したあとの、旅の終わりの場面（閉じたらそのまま旅を続けられる）
  function openEndingModal() {
    const members = game.party.map((m) => {
      const c = CHARACTER_DEFS[m.id];
      const broken = Object.values(m.brokenCounts || {}).reduce((a, b) => a + b, 0);
      return `<div class="card"><div class="card-row"><strong>${esc(c.name)}</strong><span class="list-btn-sub">${esc(c.role)} Lv.${m.lv}</span></div><div class="list-btn-sub">壊した武器 ${broken} 本 / 覚えた技 ${m.skills.length} / 特性 ${m.traits.length}</div></div>`;
    }).join('');
    openModal('旅の終わり', `
      <div class="ending-title">黄昏の明けた空</div>
      <div class="ending-text">
        ${CHARACTER_DEFS[game.leaderId].ending.map((t) => `<p>${esc(t)}</p>`).join('')}
        <p>世界にはまだ、壊したことのない武器と、閃いていない上位の記憶が残っている。旅は、続けようと思えばいつまでも続けられる。</p>
      </div>
      <div class="ending-party">${members}</div>
      <p class="list-btn-sub">ここまで遊んでくれてありがとう。閉じると、このまま旅を続けられます。</p>
      <div class="card-row"><button type="button" class="btn-sm primary" id="btn-ending-close">旅を続ける</button></div>
    `);
    $('btn-ending-close').onclick = () => closeModal();
  }

  function handleBattleDefeat() {
    renderBattle();
    const lost = Math.floor(game.gold / 2);
    game.gold -= lost;
    game.pos = { mapId: game.respawn.mapId, x: game.respawn.x, y: game.respawn.y };
    game.party.forEach((m) => {
      const st = getMemberStats(m);
      m.hp = st.maxHp;
      m.mp = st.maxMp;
    });
    game.defeatedEnemies = {};
    Object.values(MAPS).forEach((m) => m.enemies.forEach((e) => { delete e._pos; }));
    revealAround(game.pos.mapId, game.pos.x, game.pos.y);

    addExploreLog(`全滅してしまった…。${game.respawn.label} に運ばれた。${lost} G 失った。`, 'danger');
    addExploreLog('武器を壊して刻んだ記憶とレベル、バッグの中身はすべて残っている。', 'accent');
    endBattle({ kind: 'lose', lost, place: game.respawn.label });
  }

  // 戦闘を終える。result があれば、少し間をおいて結果の画面を出し、閉じたら探索に戻る
  function endBattle(result = null) {
    battle = null;
    if (game.innBuff > 0) {
      game.innBuff -= 1;
      if (game.innBuff === 0) addExploreLog('宿屋で休んだ効き目が切れた。', 'muted');
    }
    saveGame();
    if (!result) { backToExplore(); return; }
    ['cmd-attack', 'cmd-skill', 'cmd-bag', 'cmd-flee', 'btn-all-attack'].forEach((id) => { $(id).disabled = true; });
    setTimeout(() => showBattleResult(result), 550);
  }

  function backToExplore() {
    const r = $('battle-result');
    if (r) r.hidden = true;
    $('battle-view').hidden = true;
    $('explore-view').hidden = false;
    renderExplore();
  }

  function showBattleResult(r) {
    let el = $('battle-result');
    if (!el) {
      el = document.createElement('div');
      el.id = 'battle-result';
      el.className = 'battle-result';
      $('battle-view').appendChild(el);
    }
    let body;
    sfx(r.kind === 'win' ? 'win' : 'lose');
    if (r.kind === 'win' && r.members.some((m) => m.up)) setTimeout(() => sfx('levelup'), 900);
    if (r.kind === 'win') {
      const rows = r.members.map((m) => {
        const c = CHARACTER_DEFS[m.id];
        const pct = Math.max(0, Math.min(100, Math.round((m.exp / m.next) * 100)));
        return `<div class="res-member${m.down ? ' down' : ''}">
          <span class="res-name">${esc(c.name)}</span>
          <span class="res-lv">Lv.${m.lv}${m.up ? ` <span class="res-up">LEVEL UP!</span>` : ''}</span>
          <span class="res-exp"><span class="res-exp-fill" style="width:${pct}%"></span></span>
          <span class="res-next">${m.down ? '倒れていた' : `次まで ${m.next - m.exp}`}</span>
        </div>`;
      }).join('');
      const extra = [...r.drops.map((d) => `${d} を拾った`), ...r.questLogs, ...(r.clearText && !r.scene ? [r.clearText] : [])]
        .map((t) => `<li>${esc(t)}</li>`).join('');
      body = `
        <div class="res-title win">勝利！</div>
        <div class="res-gain"><span>EXP <strong>+${r.exp}</strong></span><span>お金 <strong>+${r.gold} G</strong></span></div>
        ${r.boosted ? '<div class="res-note">宿屋の効き目で 1.5 倍</div>' : ''}
        <div class="res-members">${rows}</div>
        ${extra ? `<ul class="res-list">${extra}</ul>` : ''}`;
    } else {
      body = `
        <div class="res-title lose">全滅してしまった…</div>
        <p class="res-text">${esc(r.place)} に運ばれた。お金を ${r.lost} G 失った。</p>
        <p class="res-text">武器を壊して刻んだ記憶とレベル、バッグの中身はすべて残っている。</p>
        <p class="res-text">武器は砕けるとき、持ち主に記憶を残して強くする。得意な武器ほど多く残り、初めて砕くと技も覚える。</p>`;
    }
    el.innerHTML = `<div class="res-panel">${body}<button type="button" class="btn-sm primary res-ok" id="btn-result-ok">つづける</button></div>`;
    el.hidden = false;
    const ok = $('btn-result-ok');
    ok.focus();
    ok.onclick = () => {
      backToExplore();
      const after = () => { if (r.ending) openEndingModal(); };
      if (r.scene) openBossAfterScene(r.scene, after);
      else after();
    };
  }

  // ---------- Rendering ----------
  function renderHeader() {
    $('ui-gold').textContent = game.gold.toLocaleString();
  }

  function hpPct(hp, maxHp) {
    return maxHp > 0 ? Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100))) : 0;
  }

  // 残りが半分以下で黄色、4分の1以下で赤
  function hpLevel(hp, maxHp) {
    const p = hpPct(hp, maxHp);
    return p <= 25 ? 'hp-low' : p <= 50 ? 'hp-mid' : '';
  }

  // 耐久の残り: 3分の1以下で橙
  function durLevel(dur, maxDur) {
    return dur / maxDur <= 1 / 3 ? 'dur-low' : '';
  }

  // 仲間の顔（32x32 のドット絵）。絵が無ければ空の文字列
  function faceHtml(id, cls = 'face') {
    return chipHtml(`face_${id}`, cls);
  }

  function renderPartyStrip(container, activeMemberId = null, withFace = false) {
    let html = '';
    for (let i = 0; i < 4; i++) {
      const m = game.party[i];
      if (!m) {
        html += '<div class="member-card empty"><span>旅の仲間枠</span></div>';
        continue;
      }
      const cdef = CHARACTER_DEFS[m.id];
      const st = getMemberStats(m);
      const isActive = activeMemberId && activeMemberId === m.id;
      const cls = ['member-card', isActive ? 'active-turn' : '', m.hp <= 0 ? 'dead' : ''].filter(Boolean).join(' ');
      const wepLabel = st.wDef ? st.wDef.name : '素手';
      const lastHit = !!(st.wInst && st.wInst.dur === 1);
      // 耐久: 名前と数字の行の下に、最大耐久の数で区切った目盛り。残り1は赤く「砕撃可」
      const durNum = !st.wInst ? '<span class="dur-num muted">耐久なし</span>'
        : lastHit ? '<span class="dur-num shatter">砕撃可</span>'
          : `<span class="dur-num">耐久 ${st.wInst.dur}<small>/${st.wDef.maxDur}</small></span>`;
      const durGauge = st.wInst
        ? `<span class="dur-gauge ${lastHit ? 'last-hit' : durLevel(st.wInst.dur, st.wDef.maxDur)}" style="--segs:${st.wDef.maxDur}" role="meter" aria-label="耐久" aria-valuemin="0" aria-valuemax="${st.wDef.maxDur}" aria-valuenow="${st.wInst.dur}"><span class="dur-fill" style="width:${(st.wInst.dur / st.wDef.maxDur) * 100}%"></span></span>`
        : '<span class="dur-gauge none"></span>';

      const face = withFace ? faceHtml(m.id, 'face member-face') : '';
      html += `
        <div class="${cls}${face ? ' has-face' : ''}" data-member="${m.id}">
          ${battle && container.id === 'battle-party' && face ? `<span class="member-face face-wrap">${face}${ailmentAuraHtml(m)}${ailmentTagsHtml(m)}</span>` : face}
          ${battle && container.id === 'battle-party' && !face ? ailmentTagsHtml(m) : ''}
          <div class="member-top">
            <span class="member-name">${esc(cdef.name)}</span>
            <span class="member-lv">Lv.${m.lv}</span>
          </div>
          <div class="member-hp gauge-row ${hpLevel(m.hp, st.maxHp)}" role="meter" aria-label="HP" aria-valuemin="0" aria-valuemax="${st.maxHp}" aria-valuenow="${m.hp}">
            <span class="hp-label">HP</span>
            <span class="hp-bar"><span class="hp-fill" style="width:${hpPct(m.hp, st.maxHp)}%"></span></span>
            <span class="stat-hp">${m.hp}<small>/${st.maxHp}</small></span>
          </div>
          <div class="member-mp gauge-row" role="meter" aria-label="MP" aria-valuemin="0" aria-valuemax="${st.maxMp}" aria-valuenow="${m.mp}">
            <span class="mp-label">MP</span>
            <span class="hp-bar mp-bar"><span class="hp-fill mp-fill" style="width:${hpPct(m.mp, st.maxMp)}%"></span></span>
            <span class="stat-mp">${m.mp}<small>/${st.maxMp}</small></span>
          </div>
          <div class="member-weapon">
            <span class="wep-name">${esc(wepLabel)}</span>
            ${durNum}
          </div>
          ${durGauge}
        </div>
      `;
    }
    container.innerHTML = html;
  }

  // 1マス分の見た目（地形・人や物の印）。探索のマップと全体地図で使う
  // マスの絵（js/sprites.js）。場所ごとに床と壁の絵を変える。絵が無ければ色と SVG で出す
  // 地上は地方（zones の tileset）ごとに変える。絵がまだ無い組は、タイルの色（css の ts-*）で見分ける
  const MAP_TILESET = {
    village: 'town', mine_town: 'town', harbor_town: 'town', snow_town: 'snowtown', shrine: 'shrine',
    mine_b1: 'cave', mine_b2: 'cave', sea_cave_1: 'seacave', sea_cave_2: 'seacave',
    ice_cave_1: 'ice', ice_cave_2: 'ice', castle_1: 'castle', castle_2: 'castle', vespa: 'town'
  };
  const ZONE_TILESET = { snow: 'snow', icefield: 'snow', dusk: 'dusk' };
  const BASE_CHIPS = { '.': 'grass', '=': 'road', ':': 'sand', '~': 'water', T: 'tree', '#': 'mountain' };
  const TILESET_CHIPS = {
    town: { '.': 'town_floor', '#': 'town_wall' },
    snowtown: { '.': 'snow', '#': 'town_wall', T: 'snow_tree', '~': 'ice_water', '=': 'snow_road' },
    shrine: { '.': 'shrine_floor', '#': 'shrine_wall' },
    cave: { '.': 'cave_floor', '#': 'cave_wall' },
    seacave: { '.': 'seacave_floor', '#': 'seacave_wall', '~': 'seacave_water' },
    ice: { '.': 'ice_floor', '#': 'ice_wall', '~': 'ice_water', '=': 'ice_floor' },
    castle: { '.': 'castle_floor', '#': 'castle_wall', '~': 'dark_water', '=': 'castle_carpet' },
    snow: { '.': 'snow', '#': 'snow_mountain', T: 'snow_tree', '~': 'ice_water', '=': 'snow_road' },
    dusk: { '.': 'ash', '#': 'dark_rock', T: 'dead_tree', '~': 'dark_water', '=': 'dusk_road' }
  };
  const DUNGEON_DEPTH = { mine_b1: 1, mine_b2: 2, sea_cave_1: 1, sea_cave_2: 2, ice_cave_1: 1, ice_cave_2: 2, castle_1: 1, castle_2: 2 };
  const NPC_CHIPS = { inn: 'innkeeper', anvil: 'blacksmith', bag: 'merchant', npc: 'villager' };

  // その場所・その位置で使う絵の組（無ければ null = いつもの草原の絵）
  function tilesetAt(map, x, y) {
    if (MAP_TILESET[map.id]) return MAP_TILESET[map.id];
    const z = zoneAt(map, x, y);
    return (z && ZONE_TILESET[z.id]) || null;
  }

  function terrainChip(map, ch, x, y) {
    const set = tilesetAt(map, x, y);
    const special = set && TILESET_CHIPS[set][ch];
    if (special) return hasChip(special) ? special : null;
    let name = BASE_CHIPS[ch];
    if (name === 'grass' && ((x * 7 + y * 13 + x * y) % 9) === 0 && hasChip('grass_flowers')) name = 'grass_flowers';
    if (!name || !hasChip(name)) return null;
    // 同じ絵がはっきり並ばないよう、模様違いを混ぜる
    const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
    const v = h % 5 === 1 ? '_v1' : h % 5 === 3 ? '_v2' : '';
    return v && hasChip(name + v) ? name + v : name;
  }

  // マスに重ねる絵: 水辺の波打ち際、道や砂にかぶさる草（雪・灰）、壁の下の影、壁の正面
  const FRINGE_OF = { grass: 'fringe_grass', grass_flowers: 'fringe_grass', snow: 'fringe_snow', ash: 'fringe_ash' };
  function tileOverlays(map, ch, x, y) {
    const at = (xx, yy) => (map.rows[yy] ? map.rows[yy][xx] : undefined);
    const out = [];
    const dirs = [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]];
    if (ch === '~') {
      dirs.forEach(([d, dx, dy]) => { const n = at(x + dx, y + dy); if (n && n !== '~' && hasChip('shore_' + d)) out.push('shore_' + d); });
    }
    if (ch === '=' || ch === ':') {
      dirs.forEach(([d, dx, dy]) => {
        const n = at(x + dx, y + dy);
        if (n !== '.' && n !== 'T') return;
        const set = tilesetAt(map, x + dx, y + dy);
        // 木のマスも、その下の地面（草・雪・灰）として扱う
        const ground = n === 'T' ? ({ snow: 'snow', snowtown: 'snow', dusk: 'ash' }[set] || 'grass')
          : set ? TILESET_CHIPS[set]['.'] : 'grass';
        const f = FRINGE_OF[ground];
        if (f && hasChip(`${f}_${d}`)) out.push(`${f}_${d}`);
      });
    }
    // 影と壁の正面は、町やダンジョンの壁だけ（地上の山や岩は絵に形がある）
    if (MAP_TILESET[map.id]) {
      if (isWalkableTile(ch) && at(x, y - 1) === '#' && hasChip('shadow_n')) out.push('shadow_n');
      if (ch === '#' && isWalkableTile(at(x, y + 1) || '') && hasChip('wallface')) out.push('wallface');
    }
    return out;
  }

  function portalChip(map, p) {
    if (p.chip) return p.chip;
    if (p.toMap === 'world') return 'exit';
    const set = MAP_TILESET[p.toMap];
    if (set === 'town' || set === 'snowtown') return 'town_gate';
    if (set === 'shrine') return 'shrine_entrance';
    if (set === 'castle' && map.id === 'world') return hasChip('castle_gate') ? 'castle_gate' : 'shrine_entrance';
    if (map.id === 'world') return 'cave_entrance';
    return (DUNGEON_DEPTH[p.toMap] || 0) > (DUNGEON_DEPTH[map.id] || 0) ? 'stairs_down' : 'stairs_up';
  }

  const LEGEND_CHIPS = {
    hero: 'hero', npc: 'villager', door: 'exit', chest: 'chest', flame: 'campfire',
    skull: 'monster', horns: 'strong_monster', crown: 'boss_monster'
  };

  function tileParts(map, mx, my) {
    const ch = map.rows[my][mx];
    let tileCls = 'floor';
    let terrainIcon = '';
    if (ch === '#') { tileCls = 'wall'; terrainIcon = iconSvg('mountain'); }
    else if (ch === 'T') { tileCls = 'tree'; terrainIcon = iconSvg('tree'); }
    else if (ch === '~') { tileCls = 'water'; terrainIcon = iconSvg('wave'); }
    else if (ch === '=') { tileCls = 'road'; }
    else if (ch === ':') { tileCls = 'sand'; }
    const tChip = terrainChip(map, ch, mx, my);
    const tset = tilesetAt(map, mx, my);
    if (tset) tileCls += ' ts-' + tset;
    // 洞窟と城の中は、絵が無くても壁や水に印を出さない（色だけで見分ける。並ぶとうるさいため）
    if (!tChip && (tset === 'ice' || tset === 'castle')) terrainIcon = '';
    let tileStyle = '';
    if (tChip) {
      // 木や山は絵だけで分かるので暗くしない（暗い四角に見えるため）。壁などは少し暗くして床と見分ける
      tileCls += isWalkableTile(ch) || ch === 'T' || (ch === '#' && !MAP_TILESET[map.id]) ? ' chip-bg' : ' chip-bg blocked';
      const layers = [...tileOverlays(map, ch, mx, my), tChip];
      tileStyle = layers.length === 1 ? chipStyle(tChip)
        : `background-image:${layers.map(() => 'var(--chip-url)').join(',')};background-position:${layers.map(chipBgPos).join(',')};background-size:${layers.map(() => 'var(--chip-size)').join(',')}`;
      terrainIcon = '';
    }

    const isHero = mx === game.pos.x && my === game.pos.y;
    const ent = findEntityAt(map, mx, my);
    let entHtml = '';
    if (isHero) {
      // 向きで絵を変える（右向きは左向きの絵を左右反転）
      const f = game.facing || 'down';
      const base = hasChip(game.leaderId) ? game.leaderId : 'hero';
      const side = f === 'left' || f === 'right';
      const name = f === 'up' && hasChip(base + '_up') ? base + '_up' : side && hasChip(base + '_side') ? base + '_side' : base;
      const chip = chipHtml(name, name === base + '_side' && f === 'right' ? 'flip-x' : '');
      entHtml = `<span class="tile-entity hero-ent${chip ? ' has-chip' : ''}">${chip || iconSvg('hero')}</span>`;
    } else if (ent) {
      let eCls = 'ent-npc';
      let eIcon = 'npc';
      let eChip = null;
      if (ent.kind === 'gate') { eCls = 'ent-portal locked'; eIcon = 'lock'; eChip = ent.data.chip; }
      else if (ent.kind === 'portal') {
        const open = isPortalOpen(ent.data);
        eCls = open ? 'ent-portal' : 'ent-portal locked';
        eIcon = open ? 'door' : 'lock';
        if (open) eChip = portalChip(map, ent.data);
      }
      else if (ent.kind === 'chest') { eCls = 'ent-chest'; eIcon = 'chest'; eChip = 'chest'; }
      else if (ent.kind === 'camp') { eCls = 'ent-camp'; eIcon = 'flame'; eChip = 'campfire'; }
      else if (ent.kind === 'npc') {
        eIcon = ent.data.icon || 'npc';
        eChip = ent.data.chip || (ent.data.kind === 'recruit' ? ent.data.charId : NPC_CHIPS[eIcon]);
        if (ent.data.chip) { eCls = 'ent-portal'; eIcon = 'door'; }
      }
      else if (ent.kind === 'enemy') {
        eCls = ent.data.isBoss ? 'ent-boss' : ent.data.strong ? 'ent-strong' : 'ent-enemy';
        eIcon = ent.data.isBoss ? 'crown' : ent.data.strong ? 'horns' : 'skull';
        eChip = ent.data.isBoss ? 'boss_monster' : ent.data.strong ? 'strong_monster' : 'monster';
      }
      const chip = eChip ? chipHtml(eChip) : '';
      const symAttr = ent.kind === 'enemy' ? ` data-sym="${esc(ent.data.id)}"` : '';
      entHtml = `<span class="tile-entity ${eCls}${chip ? ' has-chip' : ''}"${symAttr}>${chip || iconSvg(eIcon)}</span>`;
    }
    return { tileCls, tileStyle, terrainIcon, entHtml, isHero };
  }

  // ドット絵をくっきり見せるため、マスの大きさを「画面の画素で 16 の倍数」に切り下げる。
  // 半端な倍率で拡げると、ドットの幅がそろわず荒く・チカチカして見える
  const PIXEL_STEP = 16;
  function snapCell(cssPx, mode = 'floor') {
    const dpr = window.devicePixelRatio || 1;
    const n = Math[mode]((cssPx * dpr) / PIXEL_STEP);
    return (Math.max(1, n) * PIXEL_STEP) / dpr;
  }

  // 地図の窓（#map-grid）の大きさを決める。CSS が決める本来のマスの大きさを測り、ドットがそろう大きさにする。
  // 窓は 9x7 マス分で、中の層（.map-layer）は外側 1 マスずつ広い 11x9 マス。層をずらして歩く動きを見せる
  let mapTile = 0;
  let mapTileKey = '';
  function snapMapTiles(force = false) {
    const grid = $('map-grid');
    if (!grid) return;
    const dpr = window.devicePixelRatio || 1;
    const key = `${window.innerWidth}x${window.innerHeight}@${dpr}`;
    if (force || !mapTile || key !== mapTileKey) {
      ['--tile', 'width', 'height', 'max-width'].forEach((k) => grid.style.removeProperty(k));
      grid.classList.remove('layered');
      const cs = getComputedStyle(grid);
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      const gap = parseFloat(cs.columnGap) || 0;
      const natural = (grid.clientWidth - padL - padR - gap * 8) / 9;
      if (!natural || natural < 4) return;
      if (document.documentElement.classList.contains('has-chips')) {
        // 少し大きくするだけで済むとき（地図全体で 12px まで）は切り上げ、それ以外は切り下げる
        const up = snapCell(natural, 'round');
        mapTile = up > natural && (up - natural) * 9 > 12 ? snapCell(natural) : up;
      } else {
        mapTile = Math.floor(natural);
      }
      mapTileKey = key;
    }
    // 窓の内側の余白は 0 にする（余白があると、外側のマスがそこから見えてしまう）
    grid.classList.add('layered');
    const cs = getComputedStyle(grid);
    const frameX = (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);
    const frameY = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    grid.style.setProperty('--tile', mapTile + 'px');
    grid.style.setProperty('width', (mapTile * 9 + frameX) + 'px');
    grid.style.setProperty('height', (mapTile * 7 + frameY) + 'px');
    grid.style.setProperty('max-width', 'none');
  }

  // 1 歩進んだら、層と主人公を 1 マス前の位置から今の位置へ滑らせる
  const STEP_MS = 130;
  let lastView = null;
  const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animateMapStep(mapId, startX, startY) {
    const prev = lastView;
    const map = MAPS[mapId];
    const foes = {};
    map.enemies.forEach((e) => { if (isEnemyAlive(mapId, e)) foes[e.id] = getEnemyPos(e); });
    lastView = { mapId, startX, startY, x: game.pos.x, y: game.pos.y, foes };
    const layer = $('map-grid').querySelector('.map-layer');
    if (!layer) return;
    // うろつく魔物も、1 マス動いたら前の位置から滑らせる
    if (prev && prev.mapId === mapId && !reduceMotion()) {
      layer.querySelectorAll('[data-sym]').forEach((el) => {
        const before = prev.foes && prev.foes[el.dataset.sym];
        const now = foes[el.dataset.sym];
        if (!before || !now) return;
        const fx = now.x - before.x;
        const fy = now.y - before.y;
        if (Math.abs(fx) + Math.abs(fy) !== 1) return;
        el.style.transition = 'none';
        el.style.transform = `translate(${-fx * mapTile}px, ${-fy * mapTile}px)`;
        void el.offsetWidth;
        el.style.transition = `transform ${STEP_MS}ms linear`;
        el.style.transform = '';
      });
    }
    if (pendingBump) {
      const hero = layer.querySelector('.hero-ent');
      if (hero && !reduceMotion()) {
        hero.style.setProperty('--bx', pendingBump.dx * mapTile * 0.3 + 'px');
        hero.style.setProperty('--by', pendingBump.dy * mapTile * 0.3 + 'px');
        hero.classList.add('bump');
      }
      pendingBump = null;
    }
    if (!prev || prev.mapId !== mapId || reduceMotion()) return;
    const dx = game.pos.x - prev.x;
    const dy = game.pos.y - prev.y;
    if (Math.abs(dx) + Math.abs(dy) !== 1) return;
    const hero = layer.querySelector('.hero-ent');
    const t = mapTile;
    layer.style.transition = 'none';
    layer.style.transform = `translate(${(startX - prev.startX) * t}px, ${(startY - prev.startY) * t}px)`;
    if (hero) {
      hero.style.transition = 'none';
      hero.style.transform = `translate(${-dx * t}px, ${-dy * t}px)`;
    }
    void layer.offsetWidth;
    layer.style.transition = `transform ${STEP_MS}ms linear`;
    layer.style.transform = '';
    if (hero) {
      hero.style.transition = `transform ${STEP_MS}ms linear`;
      hero.style.transform = '';
    }
  }

  // 進めない向きに押したとき、主人公が少し前に出て戻る（ぶつかった感じ）
  let pendingBump = null;
  function bumpAndRender(dx, dy) {
    pendingBump = { dx, dy };
    renderExplore();
  }

  window.addEventListener('resize', () => { if (game && !battle) snapMapTiles(true); });

  function renderExplore() {
    renderHeader();
    updateBgm();
    const map = MAPS[game.pos.mapId];
    const place = placeAt(map, game.pos.x, game.pos.y);
    $('ui-area-type').textContent = place.typeLabel;
    $('ui-area-name').textContent = place.name;
    renderRecBadge($('ui-area-rec'), place.recLevel);

    const revealedSet = new Set(game.revealed[map.id] || []);
    const walkableTotal = map.rows.reduce((sum, r) => sum + [...r].filter(isWalkableTile).length, 0);
    const revealedWalkable = [...revealedSet].filter((k) => {
      const [x, y] = k.split(',').map(Number);
      return map.rows[y] && isWalkableTile(map.rows[y][x]);
    }).length;
    const pct = walkableTotal > 0 ? Math.min(100, Math.round((revealedWalkable / walkableTotal) * 100)) : 100;
    $('ui-area-progress').textContent = `踏破 ${pct}%`;
    const innEl = $('ui-inn-buff');
    innEl.hidden = !(game.innBuff > 0);
    innEl.textContent = `宿の効き目 あと${game.innBuff}戦`;
    $('ui-objective').textContent = trackedLine();
    $('btn-inspect').textContent = inspectLabel();

    // 9x7 viewport centered on player
    const vw = 9, vh = 7;
    const startX = Math.max(0, Math.min(map.width - vw, game.pos.x - Math.floor(vw / 2)));
    const startY = Math.max(0, Math.min(map.height - vh, game.pos.y - Math.floor(vh / 2)));

    // 目的地の目印: 見えている所の中なら旗、外なら地図の端に向きを示す矢印
    const mk = markerPos();
    let mkTile = null;
    let mkHtml = '';
    if (mk && !(mk.x === game.pos.x && mk.y === game.pos.y)) {
      const inView = mk.x >= startX && mk.x < startX + vw && mk.y >= startY && mk.y < startY + vh;
      if (inView) {
        mkTile = `${mk.x},${mk.y}`;
        mkHtml = `<span class="q-pin" aria-label="目的地">${iconSvg('flag')}</span>`;
      } else {
        const ex = Math.max(startX, Math.min(startX + vw - 1, mk.x));
        const ey = Math.max(startY, Math.min(startY + vh - 1, mk.y));
        const deg = Math.round(Math.atan2(mk.y - game.pos.y, mk.x - game.pos.x) * 180 / Math.PI);
        mkTile = `${ex},${ey}`;
        mkHtml = `<span class="q-arrow" style="--rot:${deg}deg" aria-label="目的地の向き"></span>`;
      }
    }

    // 見えている 9x7 の外側にも 1 マスずつ描いておく（歩くときに滑らせて見せるため。ふだんは枠の外に隠れる）
    let gridHtml = '';
    for (let vy = -1; vy <= vh; vy++) {
      for (let vx = -1; vx <= vw; vx++) {
        const mx = startX + vx;
        const my = startY + vy;
        if (mx < 0 || my < 0 || mx >= map.width || my >= map.height) {
          gridHtml += '<div class="tile fog" aria-hidden="true"></div>';
          continue;
        }
        const key = `${mx},${my}`;
        const isRev = revealedSet.has(key);
        const outer = vx < 0 || vy < 0 || vx >= vw || vy >= vh;
        if (outer) {
          if (!isRev) { gridHtml += '<div class="tile fog" aria-hidden="true"></div>'; continue; }
          const o = tileParts(map, mx, my);
          gridHtml += `<div class="tile ${o.tileCls}" style="${o.tileStyle}" aria-hidden="true">${o.entHtml || o.terrainIcon}</div>`;
          continue;
        }
        const qm = key === mkTile ? mkHtml : '';
        if (!isRev) {
          gridHtml += `<div class="tile fog" aria-hidden="true">${qm}</div>`;
          continue;
        }
        const ch = map.rows[my][mx];
        const { tileCls, tileStyle, terrainIcon, entHtml } = tileParts(map, mx, my);
        const isHero = mx === game.pos.x && my === game.pos.y;
        const dist = Math.abs(mx - game.pos.x) + Math.abs(my - game.pos.y);
        const isAdj = dist === 1 && isWalkableTile(ch);

        const classes = ['tile', tileCls, isHero ? 'hero-tile' : '', isAdj ? 'adj' : ''].filter(Boolean).join(' ');
        if (isAdj) {
          const dx = mx - game.pos.x;
          const dy = my - game.pos.y;
          gridHtml += `<button type="button" class="${classes}" style="${tileStyle}" data-step="${dx},${dy}" aria-label="移動">${entHtml || terrainIcon}${qm}</button>`;
        } else if (!isHero && (isWalkableTile(ch) || entHtml)) {
          gridHtml += `<button type="button" class="${classes} goto" style="${tileStyle}" data-goto="${mx},${my}" aria-label="ここへ歩く">${entHtml || terrainIcon}${qm}</button>`;
        } else {
          gridHtml += `<div class="${classes}" style="${tileStyle}">${entHtml || terrainIcon}${qm}</div>`;
        }
      }
    }
    $('map-grid').innerHTML = `<div class="map-layer">${gridHtml}</div>`;
    snapMapTiles();
    animateMapStep(map.id, startX, startY);

    renderPartyStrip($('explore-party'));

    const logEl = $('explore-log');
    logEl.innerHTML = game.exploreLogs.slice(-6).map((l) => `<p class="log-line ${l.cls || ''}">${esc(l.text)}</p>`).join('');
    logEl.scrollTop = logEl.scrollHeight;
  }

  // 戦闘の背景: 戦っている場所の地形に合わせた空と地面
  // ---------- 戦闘の演出 ----------
  // 戦いの処理の中で fx() に積み、renderBattle で画面を描き直したあとに流す
  const fxQueue = [];
  function fx(ev) {
    if (battle) fxQueue.push(ev);
  }

  // 手番の仲間の武器から、当たったときの形を決める
  function weaponLook() {
    const actor = battle && battle.activeActor;
    const wDef = actor ? getMemberStats(actor).wDef : null;
    const kind = wDef ? wDef.kind : 'fist';
    return { look: { sword: 'slash', dagger: 'slash', axe: 'cleave', spear: 'thrust', bow: 'thrust', staff: 'blunt' }[kind] || 'blunt' };
  }

  // 魔法の光の色（技の id）
  const MAGIC_FX_COLOR = {
    fire_bolt: '#ff9a3c', crimson_flare: '#ff5a36', thunder_chain: '#ffe45c', spark_storm: '#ffd84a',
    tidal_wave: '#4fb4ff', arcane_tide: '#7fa8ff', blizzard: '#bfeaff', frost_flare: '#8ee8ff', meteor: '#c890ff'
  };
  const STATUS_FX = { poison: ['毒', '#b67cff'], sleep: ['眠り', '#8fb4ff'], paralysis: ['麻痺', '#ffe066'], def_down: ['守り↓', '#ff9a6a'], atk_down: ['攻撃↓', '#ff9a6a'] };

  function fxLayer() {
    let el = document.getElementById('fx-layer');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fx-layer';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  // 演出の速さ（戦闘の速さの設定に合わせる）
  const fxTime = (ms) => Math.round(ms * (game.settings.battleSpeed === 'fast' ? 0.65 : 1));

  function fxSpawn(cls, x, y, html = '') {
    const el = document.createElement('div');
    el.className = 'fx ' + cls;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.innerHTML = html;
    fxLayer().appendChild(el);
    return el;
  }

  function fxPlay(el, frames, ms, delay = 0, keep = false) {
    const a = el.animate(frames, { duration: fxTime(ms), delay: fxTime(delay), easing: 'ease-out', fill: 'both' });
    if (!keep) a.onfinish = () => el.remove();
    return a;
  }

  // 数字が跳ねて消える
  function fxNumber(rect, text, cls, delay, small = '') {
    const x = rect.left + rect.width / 2 + (Math.random() * 16 - 8);
    const y = rect.top + rect.height * 0.38;
    const el = fxSpawn('fx-num ' + cls, x, y, (small ? `<small>${small}</small>` : '') + esc(String(text)));
    fxPlay(el, [
      { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
      { transform: 'translate(-50%, -90%) scale(1.25)', opacity: 1, offset: 0.18 },
      { transform: 'translate(-50%, -100%) scale(1)', opacity: 1, offset: 0.65 },
      { transform: 'translate(-50%, -150%) scale(1)', opacity: 0 }
    ], 900, delay);
  }

  // 当たったところの光（look: slash / cleave / thrust / blunt / magic）
  function fxStrike(rect, ev, delay) {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * 0.4;
    const size = Math.min(rect.width, rect.height) * (ev.shatter ? 1.3 : 0.95);
    const color = ev.magic ? (MAGIC_FX_COLOR[ev.magic] || '#c9a8ff') : ev.shatter ? '#ffb84a' : ev.crit ? '#fff1a8' : '#ffffff';
    if (ev.magic) {
      const ring = fxSpawn('fx-ring', cx, cy);
      ring.style.setProperty('--c', color);
      ring.style.width = ring.style.height = size + 'px';
      fxPlay(ring, [{ transform: 'translate(-50%, -50%) scale(0.2)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1.1)', opacity: 0 }], 520, delay);
      for (let i = 0; i < 9; i++) {
        const ang = (Math.PI * 2 * i) / 9 + Math.random() * 0.4;
        const d = size * (0.4 + Math.random() * 0.25);
        const p = fxSpawn('fx-spark', cx, cy);
        p.style.setProperty('--c', color);
        fxPlay(p, [
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
          { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d}px)) scale(0.3)`, opacity: 0 }
        ], 560, delay);
      }
      return;
    }
    const look = ev.look || 'blunt';
    if (look === 'blunt') {
      const ring = fxSpawn('fx-ring thick', cx, cy);
      ring.style.setProperty('--c', color);
      ring.style.width = ring.style.height = size * 0.8 + 'px';
      fxPlay(ring, [{ transform: 'translate(-50%, -50%) scale(0.3)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 }], 360, delay);
      const star = fxSpawn('fx-star', cx, cy);
      star.style.setProperty('--c', color);
      star.style.width = star.style.height = size * 0.7 + 'px';
      fxPlay(star, [{ transform: 'translate(-50%, -50%) scale(0.4) rotate(0deg)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1.1) rotate(25deg)', opacity: 0 }], 300, delay);
      return;
    }
    // 斬る・突く: 細長い光の筋が走る
    const lines = look === 'thrust' ? [[0, 0]] : look === 'cleave' ? [[-38, 0]] : [[-35, 0]];
    if (ev.crit || ev.shatter) lines.push(look === 'thrust' ? [0, -0.18] : [35, 0]);
    lines.forEach(([deg, off], i) => {
      const el = fxSpawn('fx-slash' + (look === 'cleave' ? ' wide' : look === 'thrust' ? ' thin' : ''), cx, cy + off * size);
      el.style.setProperty('--c', color);
      el.style.width = size * 1.3 + 'px';
      const rot = look === 'thrust' ? -8 + i * 16 : deg;
      fxPlay(el, [
        { transform: `translate(-50%, -50%) rotate(${rot}deg) scaleX(0)`, transformOrigin: '0% 50%', opacity: 1 },
        { transform: `translate(-50%, -50%) rotate(${rot}deg) scaleX(1)`, transformOrigin: '0% 50%', opacity: 1, offset: 0.45 },
        { transform: `translate(-50%, -50%) rotate(${rot}deg) scaleX(1)`, transformOrigin: '100% 50%', opacity: 0 }
      ], 320, delay + i * 70);
    });
  }

  // 武器が砕けた: 画面が白く光り、かけらが飛ぶ
  function fxShatter(rect, delay) {
    const stage = document.querySelector('.battle-stage');
    if (stage) {
      const s = stage.getBoundingClientRect();
      const flash = fxSpawn('fx-flash', s.left, s.top);
      flash.style.width = s.width + 'px';
      flash.style.height = s.height + 'px';
      fxPlay(flash, [{ opacity: 0.85 }, { opacity: 0 }], 380, delay);
    }
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height * 0.4;
    for (let i = 0; i < 12; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.6;
      const d = 50 + Math.random() * 60;
      const p = fxSpawn('fx-shard', cx, cy);
      const rot = Math.random() * 540 - 270;
      fxPlay(p, [
        { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px), calc(-50% + ${Math.sin(ang) * d}px)) rotate(${rot * 0.6}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * d * 1.2}px), calc(-50% + ${Math.sin(ang) * d + 40}px)) rotate(${rot}deg)`, opacity: 0 }
      ], 750, delay);
    }
  }

  function fxShake(el, px, ms, delay = 0) {
    if (!el) return;
    el.animate([
      { transform: 'translateX(0)' }, { transform: `translateX(${-px}px)` }, { transform: `translateX(${px}px)` },
      { transform: `translateX(${-px * 0.6}px)` }, { transform: `translateX(${px * 0.4}px)` }, { transform: 'translateX(0)' }
    ], { duration: fxTime(ms), delay: fxTime(delay) });
  }

  // 状態異常にかかった: 色つきの縁取り文字と、状態ごとのしるしの動き
  function fxStatus(r, key, delay, calm) {
    const [label, color] = STATUS_FX[key] || [key, '#fff'];
    const cx = r.left + r.width / 2;
    const word = fxSpawn('fx-num fx-stword', cx, r.top + r.height * 0.2, esc(label));
    word.style.color = color;
    fxPlay(word, [
      { transform: 'translate(-50%, -50%) scale(1.8)', opacity: 0, letterSpacing: '0.5em' },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, letterSpacing: '0.08em', offset: 0.18 },
      { transform: 'translate(-50%, -60%) scale(1)', opacity: 1, letterSpacing: '0.08em', offset: 0.75 },
      { transform: 'translate(-50%, -80%) scale(1)', opacity: 0, letterSpacing: '0.08em' }
    ], 1100, delay);
    if (calm) return;
    // 状態ごとのしるし
    const n = key === 'sleep' ? 3 : key.endsWith('_down') ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const p = fxSpawn('fx-mark fx-' + (key.endsWith('_down') ? 'down' : key), 0, 0, key === 'sleep' ? 'Z' : '');
      p.style.setProperty('--c', color);
      let x0, y0, frames, ms = 900;
      if (key === 'poison') {
        x0 = r.left + r.width * (0.2 + Math.random() * 0.6); y0 = r.top + r.height * (0.55 + Math.random() * 0.3);
        const s = 0.6 + Math.random() * 0.7;
        frames = [{ transform: `translate(-50%, 0) scale(${s * 0.3})`, opacity: 0 }, { transform: `translate(-50%, -20px) scale(${s})`, opacity: 1, offset: 0.4 }, { transform: `translate(-50%, -44px) scale(${s * 1.4})`, opacity: 0 }];
      } else if (key === 'sleep') {
        x0 = r.left + r.width * 0.62; y0 = r.top + r.height * 0.3;
        frames = [{ transform: 'translate(0, 0) scale(0.5)', opacity: 0 }, { transform: `translate(${10 + i * 6}px, ${-14 - i * 10}px) scale(${0.8 + i * 0.25})`, opacity: 1, offset: 0.4 }, { transform: `translate(${18 + i * 10}px, ${-30 - i * 14}px) scale(${1 + i * 0.3})`, opacity: 0 }];
        ms = 1100;
      } else if (key === 'paralysis') {
        x0 = r.left + r.width * (0.15 + Math.random() * 0.7); y0 = r.top + r.height * (0.15 + Math.random() * 0.6);
        const rot = Math.random() * 60 - 30;
        frames = [{ transform: `translate(-50%, -50%) rotate(${rot}deg)`, opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.2, offset: 0.25 }, { opacity: 1, offset: 0.4 }, { opacity: 0.1, offset: 0.6 }, { transform: `translate(-50%, -50%) rotate(${rot}deg)`, opacity: 0 }];
        ms = 700;
      } else {
        x0 = r.left + r.width * (0.3 + i * 0.2); y0 = r.top + r.height * 0.25;
        frames = [{ transform: 'translate(-50%, -10px)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translate(-50%, 26px)', opacity: 0 }];
      }
      p.style.left = x0 + 'px';
      p.style.top = y0 + 'px';
      fxPlay(p, frames, ms, delay + i * (key === 'sleep' ? 180 : 70));
    }
  }

  // 積んである演出を流す（同じ相手への続けての当たりは少しずつずらす）
  function flushFx() {
    if (!fxQueue.length) return;
    const evs = fxQueue.splice(0);
    if (document.getElementById('battle-view').hidden) return;
    const calm = reduceMotion();
    const seen = {};
    evs.forEach((ev) => {
      const key = ev.uid != null ? 'f' + ev.uid : ev.id ? 'm' + ev.id : 'x';
      const delay = (seen[key] = (seen[key] ?? -1) + 1) * 170;
      const card = ev.uid != null ? document.querySelector(`#battle-enemies [data-foe="${ev.uid}"]`)
        : ev.id ? document.querySelector(`#battle-party [data-member="${ev.id}"]`) : null;
      if (ev.t === 'aura') {
        ev.ids.forEach((id, i) => {
          const c = document.querySelector(`#battle-party [data-member="${id}"]`);
          if (!c) return;
          const r = c.getBoundingClientRect();
          const el = fxSpawn('fx-aura ' + ev.cls, r.left, r.top);
          el.style.width = r.width + 'px';
          el.style.height = r.height + 'px';
          fxPlay(el, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], 700, i * 60);
        });
        return;
      }
      if (!card) return;
      const art = card.querySelector('.enemy-art') || card;
      const r = (ev.uid != null ? art : card).getBoundingClientRect();
      if (ev.t === 'foe') {
        if (!calm) fxStrike(r, ev, delay);
        if (ev.shatter && !calm) fxShatter(r, delay);
        fxNumber(r, ev.dmg, ev.shatter ? 'shatter' : ev.crit ? 'crit' : '', delay + 60, ev.shatter ? '砕撃' : ev.crit ? '会心' : '');
        if (!calm) {
          art.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(3) saturate(0)' }, { filter: 'brightness(1)' }], { duration: fxTime(220), delay: fxTime(delay) });
          fxShake(art, ev.shatter ? 10 : 5, 280, delay);
          if (ev.shatter) fxShake(document.querySelector('.battle-stage'), 8, 360, delay);
        }
        if (ev.down) {
          art.animate([
            { filter: 'brightness(1)', transform: 'scale(1)', opacity: 1 },
            { filter: 'brightness(4) saturate(0)', transform: 'scale(1.06)', opacity: 1, offset: 0.25 },
            { filter: 'brightness(4) saturate(0)', transform: 'scaleY(0.1) scaleX(1.2)', opacity: 0 }
          ], { duration: fxTime(calm ? 1 : 520), delay: fxTime(delay + 200), fill: 'forwards' });
        }
      } else if (ev.t === 'ally') {
        const el = fxSpawn('fx-hurt' + (ev.heavy ? ' heavy' : ''), r.left, r.top);
        el.style.width = r.width + 'px';
        el.style.height = r.height + 'px';
        fxPlay(el, [{ opacity: 0.9 }, { opacity: 0 }], 420, delay);
        if (!calm) {
          fxShake(el, 6, 300, delay);
          if (ev.heavy) fxShake(document.getElementById('battle-party'), 5, 320, delay);
        }
        fxNumber(r, ev.dmg, 'ally', delay + 40);
      } else if (ev.t === 'heal') {
        if (ev.val > 0) fxNumber(r, '+' + ev.val, ev.mp ? 'mp' : 'heal', delay);
        if (!calm) {
          for (let i = 0; i < 6; i++) {
            const p = fxSpawn('fx-spark heal', r.left + r.width * (0.15 + Math.random() * 0.7), r.top + r.height * (0.5 + Math.random() * 0.4));
            p.style.setProperty('--c', ev.mp ? '#8fb8ff' : '#7ff0a6');
            fxPlay(p, [{ transform: 'translate(-50%, 0) scale(1)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translate(-50%, -36px) scale(0.4)', opacity: 0 }], 700, delay + i * 50);
          }
        }
      } else if (ev.t === 'status') {
        fxStatus(r, ev.key, delay + 260, calm);
      } else if (ev.t === 'num') {
        fxNumber(r, ev.text, ev.cls, delay);
      }
    });
  }

  // 魔物の札: 顔ぶれが同じなら作り直さずに中身だけ書き換える（演出を途中で消さないため）
  function renderEnemyCards() {
    const box = $('battle-enemies');
    const key = battle.foes.map((f) => f.uid).join(',');
    const cardCls = (f) => ['enemy-card', f.uid === battle.selectedFoeIdx && f.hp > 0 ? 'selected' : '', f.hp <= 0 ? 'defeated' : ''].filter(Boolean).join(' ');
    if (box.dataset.key !== key || box.children.length !== battle.foes.length) {
      box.dataset.key = key;
      box.innerHTML = battle.foes.map((f) => `
        <button type="button" class="${cardCls(f)}" data-foe="${f.uid}">
          <span class="art-wrap">${enemyArt(f.defId, f.art)}<span class="aura-slot"></span></span>
          <span class="ail-slot"></span>
          <span class="enemy-name">${esc(f.name)}</span>
          <div class="enemy-hp-bar"><div class="enemy-hp-fill"></div></div>
          <span class="enemy-hp-text"></span>
        </button>
      `).join('');
    }
    battle.foes.forEach((f) => {
      const card = box.querySelector(`[data-foe="${f.uid}"]`);
      card.className = cardCls(f);
      // 中身が変わったときだけ書き換える（動き続けるしるしを途中から始め直さないため）
      const setHtml = (el, html) => { if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };
      setHtml(card.querySelector('.ail-slot'), f.hp > 0 ? ailmentTagsHtml(f) : '');
      setHtml(card.querySelector('.aura-slot'), f.hp > 0 ? ailmentAuraHtml(f) : '');
      card.querySelector('.enemy-hp-fill').style.width = Math.max(0, Math.round((f.hp / f.maxHp) * 100)) + '%';
      card.querySelector('.enemy-hp-text').textContent = `HP ${f.hp}/${f.maxHp}`;
    });
  }

  function battleBackdrop() {
    const map = MAPS[battle.sourceMapId] || MAPS.world;
    const set = MAP_TILESET[map.id];
    if (set) return { town: 'meadow', snowtown: 'snow', shrine: 'shrine', cave: 'cave', seacave: 'seacave', ice: 'ice', castle: 'castle' }[set] || 'meadow';
    const sym = battle.sourceSymbol;
    const z = zoneAt(map, sym.x, sym.y);
    return { forest: 'forest', mountain: 'mountain', coast: 'coast', shore: 'coast', snow: 'snow', icefield: 'snow', dusk: 'dusk', hills: 'hills' }[z && z.id] || 'meadow';
  }

  function renderBattle() {
    if (!battle) return;
    renderHeader();
    const stage = document.querySelector('.battle-stage');
    stage.className = 'battle-stage bg-' + battleBackdrop();
    stage.style.position = 'relative';

    if (battle.activeActor) {
      const m = battle.activeActor;
      const st = getMemberStats(m);
      const wTxt = st.wDef ? `${st.wDef.name} 耐久${st.wInst.dur}` : '素手';
      $('battle-turn-banner').textContent = `${CHARACTER_DEFS[m.id].name} の行動 ｜ ${wTxt}`;
    } else {
      $('battle-turn-banner').textContent = '魔物が動いている…';
    }

    renderEnemyCards();

    renderPartyStrip($('battle-party'), battle.activeActor ? battle.activeActor.id : null, true);

    const logEl = $('battle-log');
    logEl.innerHTML = battle.logs.slice(-8).map((l) => `<p class="log-line ${l.cls || ''}">${esc(l.text)}</p>`).join('');
    logEl.scrollTop = logEl.scrollHeight;

    const mainCmds = $('battle-main-cmds');
    const subPanel = $('battle-sub-panel');
    const canAct = !battle.busy && !!battle.activeActor;

    const subOpen = !!(canAct && battle.subMode);
    $('battle-view').classList.toggle('sub-open', subOpen);
    if (!canAct || !battle.subMode) {
      mainCmds.hidden = false;
      subPanel.hidden = true;
      ['cmd-attack', 'cmd-skill', 'cmd-bag', 'cmd-flee'].forEach((id) => {
        $(id).disabled = !canAct;
      });
      $('btn-all-attack').disabled = !canAct || !!battle.autoRound;
      const actor = battle.activeActor;
      if (actor) {
        const st = getMemberStats(actor);
        $('cmd-attack').querySelector('span:last-child').textContent =
          (st.wInst && st.wInst.dur === 1) ? '砕撃！' : 'こうげき';
      }
    } else {
      mainCmds.hidden = true;
      subPanel.hidden = false;
      renderBattleSubPanel();
    }
    flushFx();
  }

  function renderBattleSubPanel() {
    const sub = $('battle-sub-panel');
    const actor = battle.activeActor;
    if (!actor) return;

    if (battle.subMode === 'skill') {
      const list = actor.skills.map((sid) => {
        const sk = SKILLS[sid];
        const enough = actor.mp >= sk.mp;
        return `
          <button type="button" class="list-btn" data-use-skill="${sid}" ${enough ? '' : 'disabled'}>
            <div>
              <div><strong>${esc(sk.name)}</strong> <span class="pill">MP ${sk.mp}</span>${comboTag(sid)}</div>
              <div class="list-btn-sub">${esc(sk.desc)}</div>
            </div>
          </button>
        `;
      }).join('') || '<p class="muted">まだ習得した技がない。武器を壊して記憶を刻もう。</p>';

      sub.innerHTML = `
        <div class="sub-head"><span>わざ を選択・残り MP ${actor.mp}</span><button type="button" class="btn-sm" id="sub-back">戻る</button></div>
        <div class="sub-list">${list}</div>
      `;
    } else if (battle.subMode === 'skill_ally' || battle.subMode === 'item_ally') {
      const title = battle.subMode === 'skill_ally'
        ? `${SKILLS[battle.pendingSkill].name} の対象を選択`
        : `${ITEMS[battle.pendingItem].name} の対象を選択`;
      const pendingSk = battle.subMode === 'skill_ally' ? SKILLS[battle.pendingSkill] : null;
      const list = game.party.map((m) => {
        const st = getMemberStats(m);
        // 回復のわざは立っている仲間だけ、蘇りのわざは倒れた仲間だけを選べる
        const blocked = pendingSk && (pendingSk.type === 'revive' ? m.hp > 0 : m.hp <= 0);
        return `
          <button type="button" class="list-btn" data-target-ally="${m.id}" ${blocked ? 'disabled' : ''}>
            <span><strong>${esc(CHARACTER_DEFS[m.id].name)}</strong>${m.hp <= 0 ? ' <span class="pill">戦闘不能</span>' : ''}${ailmentKeys(m).map((k) => ' ' + ailBadge(k, ailmentsOf(m)[k])).join('')}</span>
            <span class="list-btn-sub">HP ${m.hp}/${st.maxHp} / MP ${m.mp}/${st.maxMp}</span>
          </button>
        `;
      }).join('');
      sub.innerHTML = `
        <div class="sub-head"><span>${esc(title)}</span><button type="button" class="btn-sm" id="sub-back">戻る</button></div>
        <div class="sub-list">${list}</div>
      `;
    } else if (battle.subMode === 'bag') {
      const weps = game.bag.weapons.map((w) => {
        const wDef = WEAPONS[w.defId];
        const owner = getWeaponOwner(w.uid);
        const isSelf = owner && owner.id === actor.id;
        const busyOther = owner && !isSelf;
        const fav = isFavWeapon(actor, wDef) ? ' <span class="fav-tag">得意</span>' : '';
        const state = isSelf ? '装備中' : busyOther ? `${CHARACTER_DEFS[owner.id].name}が装備中` : '持ち替えは手番を使わない';
        return `
          <button type="button" class="list-btn wep-btn" data-equip-uid="${w.uid}" ${busyOther || isSelf ? 'disabled' : ''}>
            <div class="wep-btn-main">
              <div class="wep-btn-head"><strong>${esc(wDef.name)}</strong>${fav}<span class="wep-stat">攻+${wDef.atk}${wDef.matk ? ` 魔+${wDef.matk}` : ''}</span><span class="dur-num">耐久 ${w.dur}<small>/${wDef.maxDur}</small></span></div>
              ${durGaugeHtml(w.dur, wDef.maxDur)}
              <div class="gain-row"><span class="gain-label">壊すと</span>${gainChips(actor, wDef)}${learnNotes(actor, wDef)}</div>
              <div class="list-btn-sub">${state}</div>
            </div>
          </button>
        `;
      }).join('');
      const unequipBtn = actor.weaponUid
        ? `<button type="button" class="list-btn" data-equip-uid="none"><span>素手にする</span></button>`
        : '';

      const items = Object.entries(game.bag.items).filter(([, q]) => q > 0).map(([id, q]) => {
        const it = ITEMS[id];
        return `
          <button type="button" class="list-btn" data-use-item="${id}">
            <div>
              <div><strong>${itemIcon(id)} ${esc(it.name)}</strong> <span class="pill">x${q}</span></div>
              <div class="list-btn-sub">${esc(it.desc)} 使うと1ターン消費。</div>
            </div>
          </button>
        `;
      }).join('');

      sub.innerHTML = `
        <div class="sub-head"><span>バッグ・武器の持ち替えはターンを使わない</span><button type="button" class="btn-sm" id="sub-back">戻る</button></div>
        <div class="sub-list">${unequipBtn}${weps}${items}</div>
      `;
    }
  }

  // ---------- Modals ----------
  // opts.fixedSize: タブで中身を切り替えるダイアログ。高さを固定し、切り替えても大きさが変わらない（ガタつかない）ようにする
  function openModal(title, html, opts = {}) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = html;
    hydrateIcons($('modal-body'));
    const dlg = $('modal-dialog');
    dlg.classList.toggle('fixed-size', !!opts.fixedSize);
    if (!dlg.open) {
      // 開いた直後のタップは受け付けない（連続タップで歩いていて話しかけたとき、次のタップで閉じてしまわないように）
      modalOpenedAt = Date.now();
      stopHoldWalk();
      if (dlg.showModal) dlg.showModal();
      else dlg.setAttribute('open', '');
    }
  }

  function modalJustOpened() {
    return Date.now() - modalOpenedAt < MODAL_TAP_GUARD;
  }

  function closeModal() {
    const dlg = $('modal-dialog');
    if (dlg.open) dlg.close();
    else dlg.removeAttribute('open');
  }

  function openInfoModal(title, bodyHtml) {
    openModal(title, `${bodyHtml}<button type="button" class="btn-sm primary" id="m-close-ok">閉じる</button>`);
    $('m-close-ok').onclick = closeModal;
  }

  function openRecruitModal(npc) {
    const cdef = CHARACTER_DEFS[npc.charId];
    const text = (npc.textBy && npc.textBy[game.leaderId]) || npc.text;
    const html = `
      <div class="card">
        <p>${esc(text)}</p>
        <p class="list-btn-sub">${esc(cdef.role)}の${esc(cdef.name)} ｜ 得意: ${esc(cdef.favDesc)}</p>
      </div>
      <div class="card-row">
        <button type="button" class="btn-sm primary" id="m-recruit-yes">仲間に迎える</button>
        <button type="button" class="btn-sm" id="m-recruit-no">あとにする</button>
      </div>
    `;
    openModal(npc.name, html);
    $('m-recruit-no').onclick = closeModal;
    $('m-recruit-yes').onclick = () => {
      if (game.party.length >= 4) {
        showToast('パーティーはいっぱいです');
        closeModal();
        return;
      }
      game.flags.recruited[npc.charId] = true;
      const newMember = makeMember(npc.charId);
      const startW = addWeaponToBag(cdef.startWeapon);
      if (startW) newMember.weaponUid = startW.uid;
      game.party.push(newMember);
      addExploreLog(`${cdef.name} が仲間になった！`, 'accent');
      showToast(`${cdef.name} が仲間に加わった！`);
      saveGame();
      closeModal();
      renderExplore();
    };
  }

  function openInnModal(npc) {
    const html = `
      <div class="card"><p>${esc(npcText(npc))}</p></div>
      <div class="card"><p>ぐっすり眠って、宿のごちそうも食べられる。HPとMPが全回復するうえ、次の${RULES.innBattles}回の戦いでは攻撃と守りが少し上がり、もらえる経験値とお金が${RULES.innRewardMult}倍になる。</p></div>
      <div class="card-row">
        <button type="button" class="btn-sm primary" id="m-inn-stay" ${game.gold < npc.cost ? 'disabled' : ''}>${npc.cost} G で泊まる</button>
        <button type="button" class="btn-sm" id="m-inn-no">やめる</button>
      </div>
    `;
    openModal(npc.name, html);
    $('m-inn-no').onclick = closeModal;
    $('m-inn-stay').onclick = () => {
      if (game.gold < npc.cost) return;
      game.gold -= npc.cost;
      game.innBuff = RULES.innBattles;
      closeModal();
      restParty(npc.name, false);
      addExploreLog(`よく休めて、ごちそうも食べた。次の${RULES.innBattles}回の戦いは調子がいい。`, 'accent');
      saveGame();
      renderExplore();
    };
  }

  function openShopModal(npc) {
    const renderShop = () => {
      const wepHtml = npc.stockWeapons.map((id) => {
        const w = WEAPONS[id];
        return `
          <div class="card">
            <div class="card-row">
              <strong>${weaponIcon(w)} ${esc(w.name)} <span class="pill">${KIND_LABELS[w.kind]}</span></strong>
              <button type="button" class="btn-sm primary" data-buy-wep="${id}" ${game.gold < w.price ? 'disabled' : ''}>${w.price} G</button>
            </div>
            <div class="wep-meta"><span class="wep-stat">攻+${w.atk}${w.matk ? ` 魔+${w.matk}` : ''}</span><span class="dur-num">耐久 ${w.maxDur}</span><span class="fav-line">得意: ${favMembers(w).length ? esc(favMembers(w).map((m) => CHARACTER_DEFS[m.id].name).join('・')) : '仲間の中にいない'}</span></div>
            ${memberGainRows(w)}
          </div>
        `;
      }).join('');
      const itemHtml = npc.stockItems.map((id) => {
        const it = ITEMS[id];
        return `
          <div class="card">
            <div class="card-row">
              <strong>${itemIcon(id)} ${esc(it.name)}</strong> <span class="pill">所持 ${game.bag.items[id] || 0} 個</span>
              <button type="button" class="btn-sm primary" data-buy-item="${id}" ${game.gold < it.price ? 'disabled' : ''}>${it.price} G</button>
            </div>
            <div class="list-btn-sub">${esc(it.desc)}</div>
          </div>
        `;
      }).join('');

      openModal(`${npc.name} ／ 所持金 ${game.gold} G`, `
        <div class="card"><p>${esc(npcText(npc))}</p></div>
        <strong>武器</strong>${wepHtml}
        <strong>道具</strong>${itemHtml}
      `);
      $('modal-body').querySelectorAll('[data-buy-wep]').forEach((btn) => {
        btn.onclick = () => {
          const w = WEAPONS[btn.dataset.buyWep];
          if (game.gold < w.price) return;
          game.gold -= w.price;
          addWeaponToBag(w.id);
          addExploreLog(`${w.name} を購入した。`, 'accent');
          showToast(`${w.name} をバッグに入れた`);
          saveGame();
          renderHeader();
          renderShop();
        };
      });
      $('modal-body').querySelectorAll('[data-buy-item]').forEach((btn) => {
        btn.onclick = () => {
          const it = ITEMS[btn.dataset.buyItem];
          if (game.gold < it.price) return;
          game.gold -= it.price;
          addItemToBag(it.id, 1);
          addExploreLog(`${it.name} を購入した。`, 'accent');
          showToast(`${it.name} を購入`);
          saveGame();
          renderHeader();
          renderShop();
        };
      });
    };
    renderShop();
  }

  // 能力の内訳: レベルで伸びた分・武器を壊して得た分・装備の分
  function statParts(member, key) {
    const cdef = CHARACTER_DEFS[member.id];
    const lvUp = Math.max(0, member.lv - 1);
    const st = getMemberStats(member);
    const grow = cdef.base[key] + cdef.growth[key] * lvUp;
    const mem = (member.bonus && member.bonus[key]) || 0;
    const total = st[key];
    let equip = 0;
    let factor = 1;
    if (key === 'atk' || key === 'matk') {
      equip = total - (grow + mem);
      // 素手の攻撃は力の一定割合なので、内訳もその割合で縮める
      if (equip < 0) { factor = total / Math.max(1, grow + mem); equip = 0; }
    }
    return { grow: grow * factor, mem: mem * factor, equip, total, unarmed: factor < 1 };
  }

  // 能力の棒は2つの組に分け、組ごとに同じ尺度で描く（HP・MP の組と、攻撃・魔力・守り・素早さの組）
  const STAT_GROUPS = [
    { label: 'HP・MP', rows: [['maxHp', '最大HP'], ['maxMp', '最大MP']] },
    { label: '攻撃・魔力・守り・素早さ', rows: [['atk', '攻撃'], ['matk', '魔力'], ['def', '守り'], ['spd', '素早さ']] }
  ];

  // 組の棒の端の値: 仲間の中で一番高い値を、10 の倍数に切り上げる（例: 55 → 60、9 → 10、80 → 80）
  function statGroupScale(rows) {
    const top = Math.max(1, ...game.party.flatMap((o) => rows.map(([key]) => statParts(o, key).total)));
    return Math.ceil(top / 10) * 10;
  }

  function statRowHtml(m, key, label, scale, tick) {
    const p = statParts(m, key);
    const w = (v) => `${Math.min(100, (v / scale) * 100)}%`;
    const detail = [`成長 ${Math.round(p.grow)}`, p.mem ? `記憶 +${Math.round(p.mem)}` : '', p.equip ? `装備 +${p.equip}` : '', p.unarmed ? '素手' : '']
      .filter(Boolean).join(' / ');
    return `
        <div class="stat-row">
          <span class="stat-name">${label}</span>
          <span class="stat-bar" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="${scale}" aria-valuenow="${p.total}" style="--tick:${(tick / scale) * 100}%">
            <i class="seg-grow" style="width:${w(p.grow)}"></i><i class="seg-mem" style="width:${w(p.mem)}"></i><i class="seg-equip" style="width:${w(p.equip)}"></i>
          </span>
          <span class="stat-val">${p.total}</span>
          <span class="stat-detail">${esc(detail)}</span>
        </div>`;
  }

  function openPartyModal(selectedId = game.party[0].id) {
    const tabs = game.party.map((m) =>
      `<button type="button" class="tab-btn ${m.id === selectedId ? 'active' : ''}" data-ptab="${m.id}">${faceHtml(m.id, 'face tab-face')}${esc(CHARACTER_DEFS[m.id].name)}</button>`
    ).join('');
    const m = game.party.find((p) => p.id === selectedId) || game.party[0];
    const cdef = CHARACTER_DEFS[m.id];
    const st = getMemberStats(m);
    const need = nextLevelExp(m.lv);
    const expPct = Math.max(0, Math.min(100, Math.round((m.exp / need) * 100)));

    // 能力の棒: 組ごとに同じ尺度。端の値は仲間の中で一番高い値を 10 の倍数に切り上げたもの
    const statBars = STAT_GROUPS.map((group) => {
      const scale = statGroupScale(group.rows);
      // 目盛りの縦線: 端が 100 までは 10 ごと、それより大きいときは端の 10 分の 1 ごと
      const tick = scale <= 100 ? 10 : scale / 10;
      const rowsHtml = group.rows.map(([key, label]) => statRowHtml(m, key, label, scale, tick)).join('');
      return `<div class="stat-group-head"><span>${esc(group.label)}</span><span>端 = ${scale}</span></div>${rowsHtml}`;
    }).join('');

    // 壊した武器の記録（多い順）
    const broken = Object.entries(m.brokenCounts).filter(([, c]) => c > 0).sort((x, y) => y[1] - x[1]);
    const maxBroken = Math.max(1, ...broken.map(([, c]) => c));
    const brokenHtml = broken.length
      ? broken.map(([id, c]) => `
          <div class="broken-row">
            <span class="broken-name">${esc(WEAPONS[id].name)}${isFavWeapon(m, WEAPONS[id]) ? '<span class="fav-tag">得意</span>' : ''}</span>
            <span class="broken-bar"><i style="width:${(c / maxBroken) * 100}%"></i></span>
            <span class="broken-count">${c}回</span>
          </div>`).join('')
      : '<div class="list-btn-sub">まだ武器を壊していない。使い切って壊すと、壊した本人の能力が上がる。</div>';
    const comboDone = COMBOS.filter((c) => isComboMet(m, c)).length;

    const weaponHtml = st.wDef
      ? `<div class="card-row"><strong>${weaponIcon(st.wDef)} ${esc(st.wDef.name)}${isFavWeapon(m, st.wDef) ? '<span class="fav-tag">得意</span>' : ''}</strong><span class="dur-num">耐久 ${st.wInst.dur}<small>/${st.wDef.maxDur}</small></span></div>
         ${durGaugeHtml(st.wInst.dur, st.wDef.maxDur)}
         <div class="gain-row"><span class="gain-label">壊すと</span>${gainChips(m, st.wDef)}${learnNotes(m, st.wDef)}</div>`
      : `<div class="list-btn-sub">素手。攻撃は力の${Math.round(RULES.unarmedRate * 100)}%で、耐久を使わない。バッグから武器を持たせられる。</div>`;

    const skillsHtml = m.skills.length
      ? m.skills.map((sid) => `<div class="card"><strong>${esc(SKILLS[sid].name)} <span class="pill">MP ${SKILLS[sid].mp}</span>${comboTag(sid)}</strong><div class="list-btn-sub">${esc(SKILLS[sid].desc)}</div></div>`).join('')
      : '<div class="card list-btn-sub">まだ技を覚えていない。技を持つ武器を使い切って壊すと覚える。</div>';
    const traitsHtml = m.traits.length
      ? m.traits.map((t) => `<div class="card"><strong>${esc(t.name)}</strong><div class="list-btn-sub">${esc(t.desc)}</div></div>`).join('')
      : '';

    const html = `
      <div class="tab-row sticky-tabs">${tabs}</div>
      <div class="card">
        <div class="status-head">
          ${faceHtml(m.id, 'face status-face')}
          <div class="status-head-text">
            <div class="card-row">
              <strong>${esc(cdef.name)} <span class="pill">${esc(cdef.role)}</span></strong>
              <span class="lv-big">Lv.${m.lv}<span class="power-pill">強さ ${memberPower(m)}</span></span>
            </div>
            <div class="list-btn-sub">${esc(cdef.joinText)}</div>
          </div>
        </div>
        <div class="gauge-row exp-row"><span class="exp-label">EXP</span><span class="hp-bar exp-bar"><span class="hp-fill exp-fill" style="width:${expPct}%"></span></span><span class="exp-num">あと ${Math.max(0, need - m.exp)}</span></div>
        <div class="gauge-row member-hp ${hpLevel(m.hp, st.maxHp)}"><span class="hp-label">HP</span><span class="hp-bar"><span class="hp-fill" style="width:${hpPct(m.hp, st.maxHp)}%"></span></span><span class="stat-hp">${m.hp}<small>/${st.maxHp}</small></span></div>
        <div class="gauge-row member-mp"><span class="mp-label">MP</span><span class="hp-bar mp-bar"><span class="hp-fill mp-fill" style="width:${hpPct(m.mp, st.maxMp)}%"></span></span><span class="stat-mp">${m.mp}<small>/${st.maxMp}</small></span></div>
      </div>
      <div class="card">
        <div class="card-row"><strong>能力</strong>
          <span class="stat-legend"><span><i class="seg-grow"></i>レベルで成長</span><span><i class="seg-mem"></i>武器の記憶</span><span><i class="seg-equip"></i>装備</span></span>
        </div>
        ${statBars}
        <div class="list-btn-sub">棒の端は、組ごとに仲間の中で一番高い値を 10 の倍数に切り上げた数。細い縦線は目盛り。</div>
      </div>
      <div class="card">
        <div class="card-row"><strong>装備</strong><span class="list-btn-sub">得意: ${esc(cdef.favDesc)}</span></div>
        ${weaponHtml}
      </div>
      <div class="card">
        <div class="card-row"><strong>武器の記憶</strong><span class="list-btn-sub">壊した数 ${broken.reduce((t, [, c]) => t + c, 0)} 本 / 上位の記憶 ${comboDone}/${COMBOS.length}</span></div>
        ${brokenHtml}
        <div class="list-btn-sub">記憶が多いほど、強さがレベルより上がる。推奨レベルは仲間の強さと比べる。</div>
      </div>
      <strong>覚えた技</strong>
      ${skillsHtml}
      ${traitsHtml ? `<strong>覚えた特性</strong>${traitsHtml}` : ''}
    `;
    openModal('仲間', html, { fixedSize: true });
    $('modal-body').querySelectorAll('[data-ptab]').forEach((btn) => {
      btn.onclick = () => {
        openPartyModal(btn.dataset.ptab);
        $('modal-body').scrollTop = 0;
      };
    });
  }

  function openBagModal(tab = 'weapons') {
    const renderBag = () => {
      let content = '';
      if (tab === 'weapons') {
        if (game.bag.weapons.length === 0) {
          content = '<div class="card list-btn-sub">バッグに武器はありません。素手でも戦えます。</div>';
        } else {
          content = game.bag.weapons.map((w) => {
            const wDef = WEAPONS[w.defId];
            const owner = getWeaponOwner(w.uid);
            const favs = favMembers(wDef).map((m) => CHARACTER_DEFS[m.id].name);
            const rows = game.party.map((m) => {
              const isCur = m.weaponUid === w.uid;
              const fav = isFavWeapon(m, wDef);
              return `
                <button type="button" class="member-eq-row ${isCur ? 'current' : ''}" data-eq-char="${m.id}" data-eq-uid="${w.uid}" aria-pressed="${isCur}">
                  <span class="eq-name">${esc(CHARACTER_DEFS[m.id].name)}${fav ? '<span class="fav-tag">得意</span>' : ''}</span>
                  <span class="gain-row"><span class="gain-label">壊すと</span>${gainChips(m, wDef)}${learnNotes(m, wDef)}</span>
                  <span class="eq-state">${isCur ? '装備中' : '装備する'}</span>
                </button>`;
            }).join('');
            return `
              <div class="card wep-card">
                <div class="card-row">
                  <strong>${weaponIcon(wDef)} ${esc(wDef.name)} <span class="pill">${KIND_LABELS[wDef.kind]}</span></strong>
                  <span class="list-btn-sub">${owner ? `${CHARACTER_DEFS[owner.id].name}が装備` : '未装備'}</span>
                </div>
                <div class="wep-meta"><span class="wep-stat">攻+${wDef.atk}${wDef.matk ? ` 魔+${wDef.matk}` : ''}</span><span class="dur-num">耐久 ${w.dur}<small>/${wDef.maxDur}</small></span><span class="fav-line">得意: ${favs.length ? esc(favs.join('・')) : '仲間の中にいない'}</span></div>
                ${durGaugeHtml(w.dur, wDef.maxDur)}
                <div class="member-eq-list">${rows}</div>
              </div>
            `;
          }).join('');
        }
      } else {
        const entries = Object.entries(game.bag.items).filter(([, q]) => q > 0);
        if (entries.length === 0) {
          content = '<div class="card list-btn-sub">道具はありません。</div>';
        } else {
          content = entries.map(([id, q]) => {
            const it = ITEMS[id];
            const useBtns = game.party.map((m) =>
              `<button type="button" class="btn-sm" data-bag-item="${id}" data-bag-target="${m.id}">${esc(CHARACTER_DEFS[m.id].name)}</button>`
            ).join('');
            return `
              <div class="card">
                <div class="card-row"><strong>${itemIcon(id)} ${esc(it.name)} x${q}</strong></div>
                <div class="list-btn-sub">${esc(it.desc)}</div>
                <div class="tab-row">${useBtns}</div>
              </div>
            `;
          }).join('');
        }
      }

      openModal('共有バッグ', `
        <div class="tab-row sticky-tabs">
          <button type="button" class="tab-btn ${tab === 'weapons' ? 'active' : ''}" id="btab-w">武器 ${game.bag.weapons.length} 本</button>
          <button type="button" class="tab-btn ${tab === 'items' ? 'active' : ''}" id="btab-i">道具</button>
        </div>
        ${content}
      `, { fixedSize: true });
      $('btab-w').onclick = () => { openBagModal('weapons'); $('modal-body').scrollTop = 0; };
      $('btab-i').onclick = () => { openBagModal('items'); $('modal-body').scrollTop = 0; };
      $('modal-body').querySelectorAll('[data-eq-uid]').forEach((btn) => {
        btn.onclick = () => {
          const uid = Number(btn.dataset.eqUid);
          const charId = btn.dataset.eqChar;
          const member = game.party.find((m) => m.id === charId);
          if (!member) return;
          if (member.weaponUid === uid) {
            member.weaponUid = null;
          } else {
            game.party.forEach((other) => { if (other.weaponUid === uid) other.weaponUid = null; });
            member.weaponUid = uid;
          }
          saveGame();
          renderExplore();
          renderBag();
        };
      });
      $('modal-body').querySelectorAll('[data-bag-item]').forEach((btn) => {
        btn.onclick = () => {
          if (useBagItem(btn.dataset.bagItem, btn.dataset.bagTarget)) {
            saveGame();
            renderExplore();
            renderBag();
          }
        };
      });
    };
    renderBag();
  }

  // 図鑑（中身は js/codex.js）。タブを切り替えても、同じダイアログの中で描き直す
  function openCodexModal(tab = 'weapons') {
    openModal(`図鑑 ／ 壊した武器 ${game.codex.brokenTotal} 本`, window.Codex.render(tab, game, { memberGainRows }), { fixedSize: true });
    $('modal-body').scrollTop = 0;
    $('modal-body').querySelectorAll('[data-cx-tab]').forEach((btn) => {
      btn.onclick = () => openCodexModal(btn.dataset.cxTab);
    });
  }

  const VOL_OPTS = [[0, '消す'], [0.3, '小'], [0.6, '中'], [1, '大']];

  // ---------- 音 ----------
  function sfx(name) {
    if (window.Sound) window.Sound.play(name);
  }

  function applySoundSettings() {
    if (window.Sound) window.Sound.setVolume(game.settings.bgmVol, game.settings.seVol);
  }

  // 今の場面に合う音楽（戦闘・ボス・場所の種類・地上の地方）
  function bgmForScene() {
    if (battle) return battle.sourceSymbol && battle.sourceSymbol.isBoss ? 'boss' : 'battle';
    const map = MAPS[game.pos.mapId];
    if (!map) return 'field';
    const z = zoneAt(map, game.pos.x, game.pos.y);
    if (z) return ['snow', 'icefield'].includes(z.id) ? 'snow' : z.id === 'dusk' ? 'dusk' : 'field';
    if (map.typeLabel === '城') return 'castle';
    if (map.dark) return 'dark';
    if (['村', '町', '里'].includes(map.typeLabel)) return 'town';
    return 'dungeon';
  }

  function updateBgm() {
    if (window.Sound) window.Sound.bgm(bgmForScene());
  }

  function openSettingsModal() {
    const toggle = (key, title, desc, opts = [[true, 'オン'], [false, 'オフ']]) => `
      <div class="card">
        <strong>${title}</strong>
        <div class="tab-row">${opts.map(([v, label]) => `<button type="button" class="tab-btn ${game.settings[key] === v ? 'active' : ''}" data-set-key="${key}" data-set-val='${JSON.stringify(v)}'${key === 'holdWalk' ? ` data-set-hold="${v ? 'on' : 'off'}"` : ''}>${label}</button>`).join('')}</div>
        <div class="list-btn-sub">${desc}</div>
      </div>`;
    const html = `
      ${toggle('holdWalk', '移動ボタンやマスの長押しで歩き続ける', '押している間は歩き続け、人・宝箱・魔物・出口などに出会ったら止まる。')}
      ${toggle('questMarker', '目的地の目印', '目印を付けたクエストの行き先に、地図で旗と矢印を出す。', [[true, '出す'], [false, '出さない']])}
      ${toggle('autoEquip', '武器が壊れたら次の武器を持つ', '同じ武器 → 同じ種類 → 得意な種類の順に、誰も持っていない武器をバッグから持つ。')}
      ${toggle('battleSpeed', '戦闘の速さ', '魔物が動く間の待ち時間。', [['normal', 'ふつう'], ['fast', '速い']])}
      ${toggle('bgmVol', '音楽の大きさ', '場所や戦闘に合わせた音楽。', VOL_OPTS)}
      ${toggle('seVol', '効果音の大きさ', '攻撃・砕撃・武器が壊れたとき・レベルが上がったときなどの音。', VOL_OPTS)}
      <div class="card">
        <strong>冒険の記録</strong>
        <div class="list-btn-sub">記録は自動で保存し、予備も残しています。ブラウザのデータを消すときや、別の端末で続けるときは、先に書き出しておいてください。</div>
        <div class="settings-grid">
          <button type="button" class="btn-sm primary" id="m-save-now">今すぐセーブ</button>
          <button type="button" class="btn-sm" id="m-export-file">ファイルに書き出す</button>
          <button type="button" class="btn-sm" id="m-export-copy">セーブコードをコピー</button>
          <button type="button" class="btn-sm" id="m-import">書き出した記録を読み込む</button>
        </div>
      </div>
      <div class="card">
        <strong>最初からやり直す</strong>
        <div class="card-row">
          <button type="button" class="btn-sm danger" id="m-reset-all">冒険の記録を消して最初から</button>
        </div>
      </div>
    `;
    openModal('設定', html);
    $('modal-body').querySelectorAll('[data-set-key]').forEach((btn) => {
      btn.onclick = () => {
        game.settings[btn.dataset.setKey] = JSON.parse(btn.dataset.setVal);
        applySoundSettings();
        if (btn.dataset.setKey === 'seVol') sfx('chest');
        saveGame();
        openSettingsModal();
        renderExplore();
      };
    });
    $('m-save-now').onclick = () => saveGame(true);
    $('m-export-file').onclick = exportSaveFile;
    $('m-export-copy').onclick = copySaveCode;
    $('m-import').onclick = openImportModal;
    $('m-reset-all').onclick = async () => {
      if (!confirm('冒険の記録をすべて削除して最初から始めますか？ 書き出したファイルは消えません。')) return;
      resetting = true;
      await window.SaveStore.clearAll();
      location.reload();
    };
  }

  // ---------- Event Binding ----------
  function bindEvents() {
    // 移動: クリックで1歩。長押しで歩き続ける設定のときは、押した瞬間に1歩目を出し、押している間は歩き続ける
    const dirOf = (el) => (el.dataset.dir || el.dataset.step).split(',').map(Number);
    const onStepClick = (el) => {
      stopAutoWalk();
      if (Date.now() < suppressStepClickUntil) return;
      const [dx, dy] = dirOf(el);
      movePlayer(dx, dy);
    };
    const onStepPointerDown = (e, el) => {
      if (!game.settings.holdWalk || e.button !== 0) return;
      const [dx, dy] = dirOf(el);
      startHoldWalk(dx, dy);
    };
    document.querySelectorAll('.dpad-btn[data-dir]').forEach((btn) => {
      btn.addEventListener('click', () => onStepClick(btn));
      btn.addEventListener('pointerdown', (e) => onStepPointerDown(e, btn));
    });
    // 魔物の印のマスを押したら、戦う前に説明を出す（移動ボタンで踏み込んだときは、そのまま戦う）
    const enemyAt = (x, y) => {
      const ent = findEntityAt(MAPS[game.pos.mapId], x, y);
      return ent && ent.kind === 'enemy' ? ent.data : null;
    };
    $('map-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-step]');
      if (btn) {
        stopAutoWalk();
        const [dx, dy] = dirOf(btn);
        const sym = enemyAt(game.pos.x + dx, game.pos.y + dy);
        if (sym && Date.now() >= suppressStepClickUntil) { openEnemyInfo(sym, game.pos.x + dx, game.pos.y + dy); return; }
        onStepClick(btn);
        return;
      }
      const go = e.target.closest('[data-goto]');
      if (go) {
        const [x, y] = go.dataset.goto.split(',').map(Number);
        const sym = enemyAt(x, y);
        if (sym) { stopAutoWalk(); openEnemyInfo(sym, x, y); return; }
        startAutoWalk(x, y);
      }
    });
    $('btn-quest').addEventListener('click', openQuestModal);
    $('map-grid').addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('[data-step]');
      if (btn) onStepPointerDown(e, btn);
    });
    ['pointerup', 'pointercancel', 'blur'].forEach((type) => window.addEventListener(type, stopHoldWalk));
    document.addEventListener('visibilitychange', stopHoldWalk);
    // 長押しで出るメニュー（文字の選択・右クリックメニュー）を出さない
    [document.querySelector('.dpad'), $('map-grid')].forEach((el) => el.addEventListener('contextmenu', (e) => e.preventDefault()));

    $('btn-map').addEventListener('click', openMapModal);

    $('btn-inspect').addEventListener('click', inspectCurrentOrAdjacent);
    $('btn-menu-party').addEventListener('click', () => openPartyModal());
    $('btn-menu-bag').addEventListener('click', () => openBagModal());
    $('btn-menu-codex').addEventListener('click', () => openCodexModal());
    $('btn-settings').addEventListener('click', () => openSettingsModal());
    $('modal-close').addEventListener('click', closeModal);
    // 主人公を選ぶ画面は、選ぶまで閉じない
    $('pick-dialog').addEventListener('cancel', (e) => e.preventDefault());
    // 開いた直後のタップは、ダイアログの中でも外でも受け付けない（先に捕まえて止める）
    ['pointerdown', 'pointerup', 'click'].forEach((type) => {
      $('modal-dialog').addEventListener(type, (e) => {
        if (modalJustOpened()) { e.preventDefault(); e.stopPropagation(); }
      }, true);
    });
    $('modal-dialog').addEventListener('click', (e) => { if (e.target === $('modal-dialog')) closeModal(); });

    // Battle events
    $('battle-enemies').addEventListener('click', (e) => {
      const card = e.target.closest('[data-foe]');
      if (!card || !battle) return;
      const uid = Number(card.dataset.foe);
      const foe = battle.foes.find((f) => f.uid === uid);
      if (foe && foe.hp > 0) {
        battle.selectedFoeIdx = uid;
        renderBattle();
      }
    });

    $('cmd-attack').addEventListener('click', cmdAttack);
    $('btn-all-attack').addEventListener('click', () => {
      if (!battle || battle.busy || !battle.activeActor) return;
      battle.autoRound = true;
      cmdAttack();
    });
    $('cmd-skill').addEventListener('click', () => {
      if (!battle || battle.busy || !battle.activeActor) return;
      battle.subMode = 'skill';
      renderBattle();
    });
    $('cmd-bag').addEventListener('click', () => {
      if (!battle || battle.busy || !battle.activeActor) return;
      battle.subMode = 'bag';
      renderBattle();
    });
    $('cmd-flee').addEventListener('click', cmdFlee);

    $('battle-sub-panel').addEventListener('click', (e) => {
      if (!battle || !battle.activeActor) return;
      if (e.target.closest('#sub-back')) {
        battle.subMode = null;
        renderBattle();
        return;
      }
      const skBtn = e.target.closest('[data-use-skill]');
      if (skBtn) {
        const sid = skBtn.dataset.useSkill;
        const sk = SKILLS[sid];
        if (sk.target === 'ally_dead' && !game.party.some((m) => m.hp <= 0)) {
          showToast('倒れている仲間はいません');
          return;
        }
        if (sk.target === 'ally' || sk.target === 'ally_dead') {
          battle.pendingSkill = sid;
          battle.subMode = 'skill_ally';
          renderBattle();
        } else {
          executeSkill(sid);
        }
        return;
      }
      const eqBtn = e.target.closest('[data-equip-uid]');
      if (eqBtn) {
        const val = eqBtn.dataset.equipUid;
        battle.activeActor.weaponUid = val === 'none' ? null : Number(val);
        const wDef = getEquippedWeapon(battle.activeActor) ? WEAPONS[getEquippedWeapon(battle.activeActor).defId] : null;
        addBattleLog(`${CHARACTER_DEFS[battle.activeActor.id].name} は ${wDef ? wDef.name : '素手'} に持ち替えた！`, 'muted');
        battle.subMode = null;
        renderBattle();
        return;
      }
      const itemBtn = e.target.closest('[data-use-item]');
      if (itemBtn) {
        battle.pendingItem = itemBtn.dataset.useItem;
        battle.subMode = 'item_ally';
        renderBattle();
        return;
      }
      const allyBtn = e.target.closest('[data-target-ally]');
      if (allyBtn) {
        const tid = allyBtn.dataset.targetAlly;
        if (battle.subMode === 'skill_ally') {
          executeSkill(battle.pendingSkill, tid);
        } else if (battle.subMode === 'item_ally') {
          if (useBagItem(battle.pendingItem, tid)) {
            nextBattleStep();
          }
        }
      }
    });

    // Keyboard & Space guard
    window.addEventListener('keydown', (e) => {
      const typing = e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName);
      if (typing) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (document.activeElement && document.activeElement !== document.body) {
          document.activeElement.blur();
        }
        return;
      }
      if (battle || $('modal-dialog').open) return;
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); movePlayer(0, -1); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); movePlayer(0, 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); movePlayer(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); movePlayer(1, 0); }
      else if (e.key === 'Enter') { e.preventDefault(); inspectCurrentOrAdjacent(); }
      else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); openMapModal(); }
    });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space') e.preventDefault(); });

    setInterval(() => saveGame(), 10000);
    window.addEventListener('beforeunload', () => saveGame());
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
  }

  // ---------- セーブの書き出し・読み込み ----------
  function currentSaveCode() {
    saveGame();
    return window.SaveStore.toCode(JSON.stringify(game));
  }

  function exportSaveFile() {
    const code = currentSaveCode();
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
    const blob = new Blob([code], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `BreakforgeRPG-セーブ-${stamp}.txt`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    showToast('冒険の記録をファイルに書き出しました');
  }

  async function copySaveCode() {
    const code = currentSaveCode();
    try {
      await navigator.clipboard.writeText(code);
      showToast('セーブコードをコピーしました');
    } catch (e) {
      // コピーできない環境では、選んでコピーできるように見せる
      openModal('セーブコード', `
        <div class="list-btn-sub">下の文字を全部選んでコピーし、メモなどに残してください。</div>
        <textarea class="save-code" readonly>${esc(code)}</textarea>`);
    }
  }

  function openImportModal() {
    openModal('冒険の記録を読み込む', `
      <div class="card">
        <div>書き出したファイルを選ぶか、セーブコードを貼り付けてください。</div>
        <div class="list-btn-sub">読み込むと、今の冒険はその記録に置き換わります。</div>
      </div>
      <label class="btn-sm file-pick">ファイルを選ぶ<input type="file" id="m-import-file" accept=".txt,text/plain" hidden></label>
      <textarea class="save-code" id="m-import-text" placeholder="BFRPG1: で始まるセーブコード"></textarea>
      <div class="card-row">
        <button type="button" class="btn-sm primary" id="m-import-go">読み込む</button>
        <button type="button" class="btn-sm" id="m-import-back">戻る</button>
      </div>`);
    $('m-import-back').onclick = openSettingsModal;
    $('m-import-file').onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) $('m-import-text').value = await file.text();
    };
    $('m-import-go').onclick = () => {
      const raw = window.SaveStore.fromCode($('m-import-text').value);
      if (!raw) { showToast('セーブコードを読めませんでした'); return; }
      if (!confirm('今の冒険を、読み込んだ記録に置き換えますか？')) return;
      const backup = JSON.stringify(game);
      try {
        battle = null;
        applySaveRaw(raw);
        saveGame();
        resetting = true;
        location.reload();
      } catch (err) {
        console.error(err);
        applySaveRaw(backup);
        showToast('読み込めませんでした。今の冒険はそのままです');
      }
    };
  }

  async function init() {
    hydrateIcons(document);
    await loadGame();
    applySoundSettings();
    window.SaveStore.requestPersist();
    const verBtn = $('btn-version');
    verBtn.textContent = 'v' + APP_VERSION;
    if (window.VersionHistory) {
      window.VersionHistory.attach(verBtn, 'version.json');
    }
    bindEvents();
    renderExplore();
    if (game.battle) restoreBattle(game.battle);
    if (needsPick) openPickScreen();
    // 読み込みで直した所（前の版の場所の移し替えなど）を、すぐ保存に反映する（戦闘を戻したあとに保存する）
    saveGame();
    registerServiceWorker();
  }

  // オフラインで遊べるようにする（ファイルを直接開いたときは使えないので登録しない）
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn(err));
  }

  init().catch((err) => console.error(err));
})();
