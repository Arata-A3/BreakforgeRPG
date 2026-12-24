// 図鑑（武器・道具・魔物・技・上位の記憶・場所・仲間・戦いの仕組み）
// 出会った・手に入れたものは全部見せ、まだのものは名前を伏せて「どこで手に入るか・出会えるか」だけ見せる。
(function () {
  'use strict';

  const {
    RULES, KIND_LABELS, WEAPONS, ITEMS, SKILLS, COMBOS, CHARACTER_DEFS,
    ENEMIES, ENCOUNTER_GROUPS, MAPS, STATUSES, STATUS_RULES
  } = window.GameData;
  const { iconSvg, weaponIcon, itemIcon, enemyArt } = window.Icons;

  const TABS = [
    { id: 'weapons', label: '武器' },
    { id: 'items', label: '道具' },
    { id: 'monsters', label: '魔物' },
    { id: 'skills', label: '技' },
    { id: 'combos', label: '上位の記憶' },
    { id: 'places', label: '場所' },
    { id: 'party', label: '仲間' },
    { id: 'rules', label: '仕組み' }
  ];

  const STAT_NAMES = { maxHp: '最大HP', maxMp: '最大MP', atk: '力', matk: '魔力', def: '守り', spd: '素早さ' };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const pct = (r) => `${Math.round(r * 1000) / 10}%`;
  const mult = (x) => `${Math.round(x * 100) / 100}倍`;

  let game = null;
  let helpers = {};

  // ---------- 見つけたかどうか ----------
  const seenWeapon = (id) => game.codex.seenWeapons.includes(id);
  const seenItem = (id) => game.codex.seenItems.includes(id);
  const seenEnemy = (id) => game.codex.seenEnemies.includes(id);
  const knownSkill = (id) => game.party.some((m) => m.skills.includes(id));
  const visited = (mapId) => (game.revealed[mapId] || []).length > 0;
  const recruited = (charId) => !!game.flags.recruited[charId];

  const weaponName = (id) => (seenWeapon(id) ? WEAPONS[id].name : `未知の${KIND_LABELS[WEAPONS[id].kind]}`);
  const itemName = (id) => (seenItem(id) ? ITEMS[id].name : '未知の道具');
  const skillName = (id) => (knownSkill(id) ? SKILLS[id].name : '???');
  const mapName = (id) => MAPS[id].name;
  // 図鑑に出す場所（隠し蔵のように、その場で作る場所は除く）
  const realMaps = () => Object.values(MAPS).filter((m) => !m.generated);
  const inZone = (map, z, x, y) => { const at = window.GameData.zoneAt(map, x, y); return !!at && at.id === z.id; };
  // その位置の地名（地上の地図なら地方の名前）
  const placeName = (map, x, y) => {
    const z = window.GameData.zoneAt(map, x, y);
    return z ? z.name : map.name;
  };

  // ---------- データからの逆引き ----------
  // 魔物の出る場所: [{ mapId, label, strong, boss }]
  function enemyPlaces(enemyId) {
    const out = [];
    realMaps().forEach((map) => {
      map.enemies.forEach((sym) => {
        if ((ENCOUNTER_GROUPS[sym.group] || []).includes(enemyId)) {
          out.push({ mapId: map.id, place: placeName(map, sym.x, sym.y), label: symbolLabel(sym), strong: !!sym.strong, boss: !!sym.isBoss });
        }
      });
    });
    return out;
  }

  // マップの印の名前は、その群れのどれかに出会うまで伏せる
  function symbolLabel(sym) {
    return (ENCOUNTER_GROUPS[sym.group] || []).some(seenEnemy) ? sym.label : '???';
  }

  function enemyName(id) {
    if (seenEnemy(id)) return ENEMIES[id].name;
    const places = enemyPlaces(id);
    return places.length ? `${places[0].place}の未知の魔物` : '???';
  }

  // 道具を落とす確率（武器を落としたときは道具を落とさない）
  function itemDropChance(e) {
    if (!e.dropItem) return 0;
    return e.dropWeapon ? (1 - e.dropRate) * RULES.itemDropRate : RULES.itemDropRate;
  }

  // 武器・道具の手に入れ方
  function sources(kind, id) {
    const out = [];
    realMaps().forEach((map) => {
      map.npcs.filter((n) => n.kind === 'shop').forEach((shop) => {
        const stock = kind === 'weapon' ? shop.stockWeapons : shop.stockItems;
        if (stock.includes(id)) {
          const price = kind === 'weapon' ? WEAPONS[id].price : ITEMS[id].price;
          out.push(`${placeName(map, shop.x, shop.y)}「${shop.name}」で買う・${price} G`);
        }
      });
      map.chests.forEach((c) => {
        if (c.rewardType === kind && c.rewardId === id) {
          const opened = !!game.flags.chests[c.id];
          out.push(`${placeName(map, c.x, c.y)}の宝箱${c.qty ? ` ${c.qty}個` : ''}${opened ? ' <span class="pill">開けた</span>' : ''}`);
        }
      });
    });
    Object.values(ENEMIES).forEach((e) => {
      if (kind === 'weapon' && e.dropWeapon === id && e.dropRate > 0) {
        out.push(`${enemyName(e.id)}が ${pct(e.dropRate)} で落とす`);
      }
      if (kind === 'item' && e.dropItem === id) {
        const r = itemDropChance(e);
        if (r > 0) out.push(`${enemyName(e.id)}が ${pct(r)} で落とす`);
      }
    });
    if (kind === 'weapon' && WEAPONS[id].vault) out.push(`Lv.${WEAPONS[id].vaultLv} 以上の隠し蔵: 番人が必ずその段のどれか1本を落とす。宝箱からも出る`);
    Object.values(CHARACTER_DEFS).forEach((c) => {
      if (kind === 'weapon' && c.startWeapon === id) {
        out.push(`${recruited(c.id) ? c.name : '仲間'}が初めから持っている`);
      }
    });
    return out;
  }

  // 技の覚え方
  function skillOrigins(skillId) {
    const out = [];
    Object.values(WEAPONS).forEach((w) => {
      if (w.learnSkill === skillId) out.push(`${weaponName(w.id)}を初めて壊す`);
    });
    COMBOS.forEach((c) => {
      if (c.skill === skillId) out.push(`上位の記憶: ${c.weapons.map(weaponName).join(' と ')}を同じ者が壊す`);
    });
    return out;
  }

  // ---------- 部品 ----------
  const line = (label, text) => `<div class="cx-line"><span class="cx-key">${esc(label)}</span><span>${text}</span></div>`;
  const list = (items) => (items.length ? `<ul class="cx-list">${items.map((t) => `<li>${t}</li>`).join('')}</ul>` : '<span class="list-btn-sub">なし</span>');
  const count = (done, all) => `<div class="cx-count">見つけた数 ${done} / ${all}</div>`;
  const hiddenCard = (title, pillText, body) => `
    <div class="card cx-hidden">
      <div class="card-row"><strong>${title}</strong>${pillText ? `<span class="pill">${esc(pillText)}</span>` : ''}</div>
      ${body}
    </div>`;

  // ---------- 武器 ----------
  function renderWeapons() {
    const all = Object.values(WEAPONS);
    const cards = all.map((w) => {
      const src = sources('weapon', w.id);
      const broken = game.party.filter((m) => (m.brokenCounts[w.id] || 0) > 0);
      if (!seenWeapon(w.id) && broken.length === 0) {
        return hiddenCard(`???`, KIND_LABELS[w.kind], line('手に入れ方', list(src.map(esc))));
      }
      const bonus = Object.entries(w.breakBonus).map(([k, v]) => `${STAT_NAMES[k]}+${v}`).join(' / ');
      const learn = [
        w.learnSkill ? `技「${esc(SKILLS[w.learnSkill].name)}」` : '',
        w.learnTrait ? `特性「${esc(w.learnTrait.name)}」: ${esc(w.learnTrait.desc)}` : ''
      ].filter(Boolean).join('、') || 'なし';
      const counts = game.party.map((m) => `${esc(CHARACTER_DEFS[m.id].name)} ${m.brokenCounts[w.id] || 0}回`).join(' / ');
      const fans = Object.values(CHARACTER_DEFS).filter((c) => c.favKinds.includes(w.kind)).map((c) => (recruited(c.id) ? c.name : '???'));
      return `
        <div class="card">
          <div class="card-row">
            <strong>${weaponIcon(w)} ${esc(w.name)} <span class="pill">${KIND_LABELS[w.kind]}</span></strong>
            <span class="pill ${broken.length ? 'accent' : ''}">${broken.length ? '記憶刻済' : '未破壊'}</span>
          </div>
          <div class="list-btn-sub">${esc(w.desc)}</div>
          ${line('性能', `攻+${w.atk}${w.matk ? ` 魔+${w.matk}` : ''} / 耐久 ${w.maxDur} / 砕撃 ${mult(w.shatterMult)}`)}
          ${line('壊すたび', `${esc(bonus)}。得意武器なら${mult(RULES.favMult)}で、端数は切り上げ`)}
          ${helpers.memberGainRows ? line('仲間ごと', helpers.memberGainRows(w)) : ''}
          ${line('初めて壊す', learn)}
          ${line('得意な仲間', fans.length ? esc(fans.join('・')) : 'なし')}
          ${line('手に入れ方', list(src.map(esc)))}
          ${line('壊した回数', counts)}
        </div>`;
    }).join('');
    return count(all.filter((w) => seenWeapon(w.id)).length, all.length) + cards;
  }

  // ---------- 道具 ----------
  function renderItems() {
    const all = Object.values(ITEMS);
    const cards = all.map((it) => {
      const src = sources('item', it.id);
      if (!seenItem(it.id)) return hiddenCard('???', '道具', line('手に入れ方', list(src.map(esc))));
      return `
        <div class="card">
          <div class="card-row"><strong>${itemIcon(it.id)} ${esc(it.name)}</strong><span class="pill">所持 ${game.bag.items[it.id] || 0}</span></div>
          <div class="list-btn-sub">${esc(it.desc)}</div>
          ${line('使い方', it.kind === 'cure' ? '戦闘中だけ使える。1ターン使う' : '戦闘中は1ターン使う。探索中はバッグからいつでも使える')}
          ${line('手に入れ方', list(src.map(esc)))}
        </div>`;
    }).join('');
    return count(all.filter((it) => seenItem(it.id)).length, all.length) + cards;
  }

  // ---------- 魔物 ----------
  // ボスの戦い方の説明
  function tacticsLines(t) {
    const out = [];
    if (t.rage) out.push(`HP が${pct(t.rage.at)}を切ると本気になり、攻撃が${mult(t.rage.atkMult)}${t.rage.spdAdd ? '、素早さも上がる' : ''}`);
    if (t.charge) out.push(`力をためて、次のラウンドに${t.charge.name}を出す。威力${mult(t.charge.power)}${t.charge.all ? '、全員をねらう' : ''}${t.charge.rageOnly ? '。本気のときだけ' : ''}`);
    if (t.summon) out.push(`手下を呼ぶ。1回に${t.summon.count}体まで、1戦で${t.summon.max}回まで`);
    if (t.heal) out.push(`HP が${pct(t.heal.at)}を切ると、${t.heal.name}で最大 HP の${pct(t.heal.ratio)}を回復する。1戦で${t.heal.max}回まで`);
    return out;
  }

  function renderMonsters() {
    const all = Object.values(ENEMIES);
    const cards = all.map((e) => {
      const places = enemyPlaces(e.id);
      const placeHtml = list(places.map((p) => `${esc(p.place)}「${esc(p.label)}」${p.boss ? ' <span class="pill accent">ボス</span>' : p.strong ? ' <span class="pill">強敵</span>' : ''}`));
      if (!seenEnemy(e.id)) return hiddenCard('???', e.isBoss ? 'ボス' : '魔物', line('出る場所', placeHtml));
      const drops = [];
      if (e.dropWeapon && e.dropRate > 0) drops.push(`${esc(weaponName(e.dropWeapon))} ${pct(e.dropRate)}`);
      const ir = itemDropChance(e);
      if (ir > 0) drops.push(`${esc(itemName(e.dropItem))} ${pct(ir)}`);
      const tags = [e.isBoss ? 'ボス' : '', (e.actions || 1) > 1 ? `1ラウンドに${e.actions}回動く` : ''].filter(Boolean);
      return `
        <div class="card">
          <div class="cx-monster">
            <div class="cx-art">${enemyArt(e.id, e.art)}</div>
            <div class="cx-monster-main">
              <div class="card-row"><strong>${esc(e.name)}</strong>${tags.map((t) => `<span class="pill accent">${esc(t)}</span>`).join('')}</div>
              <div class="cx-stats">
                <span>HP ${e.maxHp}</span><span>攻撃 ${e.atk}</span><span>守り ${e.def}</span><span>素早さ ${e.spd}</span>
              </div>
              <div class="cx-stats"><span>EXP ${e.exp}</span><span>${e.gold} G</span></div>
            </div>
          </div>
          ${e.move ? line('特別な攻撃', esc(`${e.move.name}: ${STATUSES[e.move.status].name}にする${e.move.all ? '。全員をねらう' : ''}${e.move.power ? '' : '。ダメージは無い'}`)) : ''}
          ${e.tactics ? line('戦い方', list(tacticsLines(e.tactics).map(esc))) : ''}
          ${line('落とす物', list(drops))}
          ${line('出る場所', placeHtml)}
        </div>`;
    }).join('');
    return count(all.filter((e) => seenEnemy(e.id)).length, all.length)
      + '<p class="list-btn-sub">落とす物は、倒した魔物1体ごとの確率。武器を落とさなかったときだけ道具を落とす。</p>'
      + cards;
  }

  // ---------- 技 ----------
  const SKILL_TYPE_LABEL = {
    phys: '物理', phys_pierce: '物理・守りを貫く', phys_crit: '物理・会心しやすい', phys_multi: '物理・連続',
    phys_guard: '物理＋守り', hybrid: '物理＋魔法', magic: '魔法', heal: '回復', heal_all: '全体回復',
    revive: '蘇生', guard: '守り', party_guard: '味方全体の守り'
  };
  const TARGET_LABEL = { enemy: '敵1体', all_enemies: '敵全体', self: '自分', ally: '味方1人', ally_dead: '倒れた味方1人', all_allies: '味方全体' };

  function renderSkills() {
    const comboIds = new Set(COMBOS.filter((c) => c.skill).map((c) => c.skill));
    const ids = Object.keys(SKILLS).sort((a, b) => Number(comboIds.has(a)) - Number(comboIds.has(b)));
    const cards = ids.map((id) => {
      const sk = SKILLS[id];
      const origins = skillOrigins(id).map(esc);
      const tag = comboIds.has(id) ? '<span class="pill accent">上位</span>' : '';
      if (!knownSkill(id)) {
        return hiddenCard(`技「???」 ${tag}`, null, line('覚え方', list(origins)));
      }
      const who = game.party.filter((m) => m.skills.includes(id)).map((m) => CHARACTER_DEFS[m.id].name);
      const detail = [];
      if (sk.power && sk.type !== 'heal' && sk.type !== 'heal_all') detail.push(`威力 ${mult(sk.power)}`);
      if (sk.hits) detail.push(`${sk.hits}回攻撃`);
      if (sk.critBonus) detail.push(`会心率+${pct(sk.critBonus)}`);
      if (sk.guardMult) detail.push(`受けるダメージ ${pct(sk.guardMult)}`);
      if (sk.type === 'heal' || sk.type === 'heal_all') detail.push(`回復量 魔力×${sk.power}+${sk.flat}`);
      if (sk.inflict) detail.push(`${STATUSES[sk.inflict.status].name} ${pct(sk.inflict.chance)}`);
      if (sk.cures) detail.push('状態異常も治す');
      if (sk.ratio) detail.push(`最大HPの${pct(sk.ratio)}で起き上がる`);
      detail.push(sk.usesDurability ? '武器の耐久を1使う。残り1なら砕撃になる' : '武器の耐久は使わない');
      return `
        <div class="card">
          <div class="card-row"><strong>${esc(sk.name)} <span class="pill">MP ${sk.mp}</span> ${tag}</strong><span class="list-btn-sub">${esc(SKILL_TYPE_LABEL[sk.type] || '')} / ${esc(TARGET_LABEL[sk.target] || '')}</span></div>
          <div class="list-btn-sub">${esc(sk.desc)}</div>
          ${line('くわしく', esc(detail.join('、')))}
          ${line('覚え方', list(origins))}
          ${line('覚えている仲間', esc(who.join('・')))}
        </div>`;
    }).join('');
    return count(ids.filter(knownSkill).length, ids.length) + cards;
  }

  // ---------- 上位の記憶 ----------
  function renderCombos() {
    const metBy = (c) => game.party.filter((m) => c.weapons.every((w) => (m.brokenCounts[w] || 0) > 0));
    const cards = COMBOS.map((c) => {
      const who = metBy(c).map((m) => CHARACTER_DEFS[m.id].name);
      const reward = c.skill ? SKILLS[c.skill] : c.trait;
      const kind = c.skill ? '技' : '特性';
      const wNames = c.weapons.map((w) => esc(weaponName(w))).join(' と ');
      // それぞれの仲間が、組み合わせのどちらを壊したか
      const progress = game.party.map((m) => {
        const done = c.weapons.filter((w) => (m.brokenCounts[w] || 0) > 0).length;
        return `${esc(CHARACTER_DEFS[m.id].name)} ${done}/${c.weapons.length}`;
      }).join(' / ');
      if (who.length === 0) {
        return hiddenCard(`${kind}「???」`, '未習得', `
          <div class="list-btn-sub">${wNames} の記憶を、同じ者が重ねると閃く。</div>
          ${line('進み具合', progress)}`);
      }
      return `
        <div class="card">
          <div class="card-row"><strong>${kind}「${esc(reward.name)}」</strong><span class="pill accent">習得: ${esc(who.join('・'))}</span></div>
          <div class="list-btn-sub">${esc(reward.desc)}</div>
          ${line('組み合わせ', wNames)}
          ${line('進み具合', progress)}
        </div>`;
    }).join('');
    return count(COMBOS.filter((c) => metBy(c).length > 0).length, COMBOS.length)
      + '<p class="list-btn-sub">2本の武器を、同じ仲間がそれぞれ1回以上壊すと閃く。壊す順番は問わない。</p>'
      + cards;
  }

  // ---------- 場所 ----------
  // 地上の地図の地方を、ひとつの場所として扱う（その地方の中の人・宝箱・魔物・出口・門だけ）
  function zonePlace(map, z) {
    const f = (arr) => (arr || []).filter((e) => inZone(map, z, e.x, e.y));
    // 門は、開くと入れるようになる地方（zone）に入れる
    const gates = (map.gates || []).filter((gt) => (gt.zone ? gt.zone === z.id : inZone(map, z, gt.x, gt.y)));
    return { ...map, zone: z, name: z.name, typeLabel: z.typeLabel, safe: false, npcs: f(map.npcs), chests: f(map.chests), camps: f(map.camps), enemies: f(map.enemies), portals: f(map.portals), gates };
  }

  function placeVisited(p) {
    if (!p.zone) return visited(p.id);
    return (game.revealed[p.id] || []).some((k) => { const [x, y] = k.split(',').map(Number); return inZone(MAPS[p.id], p.zone, x, y); });
  }

  // ほかの場所からこの場所へ入る出入口と、この場所にある門
  function waysInto(place, all) {
    const out = [];
    realMaps().forEach((m) => m.portals.forEach((p) => {
      if (p.toMap !== place.id) return;
      if (place.zone && !inZone(MAPS[place.id], place.zone, p.toX, p.toY)) return;
      const locked = p.requiresBosses ? `。${p.requiresBosses.map((id) => esc(enemyName(bossEnemyOf(id)))).join('・')}をすべて倒すと開く` : '';
      out.push(`${esc(placeName(m, p.x, p.y))}から${locked}`);
    }));
    (place.gates || []).forEach((gt) => out.push(`「${esc(gt.label)}」を通る。${esc(enemyName(bossEnemyOf(gt.requiresBoss)))}を倒すと開く`));
    if (place.zone && out.length === 0) out.push('地上でつながっている');
    return out;
  }

  function renderPlaces() {
    const maps = realMaps().flatMap((m) => (m.zones ? m.zones.map((z) => zonePlace(m, z)) : [m]))
      .sort((a, b) => ((a.zone ? a.zone.recLevel : a.recLevel) || 1) - ((b.zone ? b.zone.recLevel : b.recLevel) || 1));
    const cards = maps.map((map) => {
      const wayText = waysInto(map, maps);
      const rec = (map.zone ? map.zone.recLevel : map.recLevel) || 1;
      if (!placeVisited(map)) {
        return hiddenCard(esc(map.name), map.typeLabel, line('推奨', `Lv.${rec}`) + line('行き方', list(wayText)));
      }
      const fac = [];
      map.npcs.forEach((n) => {
        if (n.kind === 'inn') fac.push(`${esc(n.name)}: 泊まると全回復し、全滅したときの戻り先になる。1泊 ${n.cost} G`);
        if (n.kind === 'shop') {
          const w = n.stockWeapons.map((id) => `${esc(WEAPONS[id].name)} ${WEAPONS[id].price} G`).join('、');
          const it = n.stockItems.map((id) => `${esc(ITEMS[id].name)} ${ITEMS[id].price} G`).join('、');
          fac.push(`${esc(n.name)}<div class="list-btn-sub">武器: ${w}</div><div class="list-btn-sub">道具: ${it}</div>`);
        }
        if (n.kind === 'recruit') fac.push(`${esc(n.name)}: 仲間になる${recruited(n.charId) ? ' <span class="pill">加入済み</span>' : ''}`);
        if (n.kind === 'talk') fac.push(`${esc(n.name)}: 話を聞ける`);
        if (n.kind === 'deep' && (!n.requiresEnding || game.flags.ending)) fac.push(`${esc(n.name)}: 目録を選んで隠し蔵に入れる`);
      });
      map.camps.forEach((c) => fac.push(`${esc(c.name)}: 触れると全回復し、全滅したときの戻り先になる。無料`));
      const foes = map.enemies.map((sym) => {
        const names = (ENCOUNTER_GROUPS[sym.group] || []).map((id) => esc(enemyName(id))).join('・');
        const tag = sym.isBoss ? ' <span class="pill accent">ボス</span>' : sym.strong ? ' <span class="pill">強敵</span>' : '';
        const beaten = sym.isBoss && game.flags.bosses[sym.id] ? ' <span class="pill">倒した</span>' : '';
        return `「${esc(symbolLabel(sym))}」${tag} ${names}${beaten}${sym.roam ? ' <span class="pill">うろつく</span>' : ''}`;
      });
      const chests = map.chests.map((c) => {
        const what = c.rewardType === 'weapon' ? weaponName(c.rewardId)
          : c.rewardType === 'item' ? `${itemName(c.rewardId)}${c.qty ? ` x${c.qty}` : ''}`
            : `${c.amount} G`;
        return `${esc(what)} ${game.flags.chests[c.id] ? '<span class="pill">開けた</span>' : '<span class="pill accent">まだ</span>'}`;
      });
      const exits = [...map.portals.map((p) => `${esc(p.label)}${(p.requiresBoss && !game.flags.bosses[p.requiresBoss]) || (p.requiresBosses && p.requiresBosses.some((id) => !game.flags.bosses[id])) ? ' <span class="pill">まだ開かない</span>' : ''}`),
        ...(map.gates || []).map((gt) => `${esc(gt.label)}${game.flags.bosses[gt.requiresBoss] ? ' <span class="pill">開いた</span>' : ' <span class="pill">まだ開かない</span>'}`)];
      const notes = [];
      if (map.safe) notes.push('魔物は出ない');
      if (map.dark) notes.push('灯りが届かず、見える範囲が狭い');
      return `
        <div class="card">
          <div class="card-row"><strong>${esc(map.name)}</strong><span class="pill">${esc(map.typeLabel)}</span></div>
          ${notes.length ? `<div class="list-btn-sub">${esc(notes.join('。'))}</div>` : ''}
          ${line('推奨', `Lv.${rec}`)}
          ${line('施設・人', list(fac))}
          ${map.enemies.length ? line('魔物', list(foes)) : ''}
          ${line('宝箱', list(chests))}
          ${line('出口', list(exits))}
        </div>`;
    }).join('');
    return count(maps.filter((m) => placeVisited(m)).length, maps.length)
      + '<p class="list-btn-sub">ボス以外の魔物は、宿屋や焚き火で休むと、すべての場所でよみがえる。</p>'
      + cards;
  }

  function bossEnemyOf(symbolId) {
    for (const map of realMaps()) {
      const sym = map.enemies.find((e) => e.id === symbolId);
      if (sym) return (ENCOUNTER_GROUPS[sym.group] || []).find((id) => ENEMIES[id].isBoss) || ENCOUNTER_GROUPS[sym.group][0];
    }
    return null;
  }

  // ---------- 仲間 ----------
  function renderParty() {
    const chars = Object.values(CHARACTER_DEFS);
    const cards = chars.map((c) => {
      let joinAt = '初めから一緒';
      realMaps().forEach((map) => map.npcs.forEach((n) => {
        if (n.kind === 'recruit' && n.charId === c.id) joinAt = `${placeName(map, n.x, n.y)}で仲間になる`;
      }));
      if (!recruited(c.id)) return hiddenCard('???', '仲間', line('出会える所', esc(joinAt)));
      const statRow = (src) => Object.keys(STAT_NAMES).map((k) => `<span>${STAT_NAMES[k]} ${src[k]}</span>`).join('');
      return `
        <div class="card">
          <div class="card-row"><strong>${esc(c.name)} <span class="pill">${esc(c.role)}</span></strong></div>
          <div class="list-btn-sub">${esc(c.joinText)}</div>
          ${line('得意武器', `${esc(c.favDesc)}。どの武器でも装備できる`)}
          ${line('はじめの武器', esc(WEAPONS[c.startWeapon].name))}
          ${line('Lv.1 の能力', `<div class="cx-stats">${statRow(c.base)}</div>`)}
          ${line('レベルごとに', `<div class="cx-stats">${statRow(c.growth)}</div>`)}
          ${line('加入', esc(joinAt))}
        </div>`;
    }).join('');
    return count(chars.filter((c) => recruited(c.id)).length, chars.length) + cards;
  }

  // ---------- 戦いの仕組み ----------
  function renderRules() {
    const sec = (title, items) => `<div class="card"><strong>${esc(title)}</strong>${list(items.map(esc))}</div>`;
    const shatterMults = Object.values(WEAPONS).map((w) => w.shatterMult);
    const shatterMin = Math.min(...shatterMults);
    const shatterMax = Math.max(...shatterMults);
    const expRows = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((lv) => `Lv.${lv}→${lv + 1}: ${lv * lv * 14 + lv * 10}`).join(' / ');
    return [
      sec('武器の耐久と砕撃', [
        'こうげきと、武器を使う技は、耐久を1使う。素手は耐久を使わない。',
        `耐久が残り1のときの一撃は「砕撃」になり、武器ごとに${mult(shatterMin)}〜${mult(shatterMax)}の倍率で威力が上がる。そのあと武器は砕ける。`,
        '連続攻撃の技では、砕撃になるのは最後の一撃だけ。敵全体を攻撃する技は一振りなので、全員に砕撃が乗る。',
        '特性「砕撃の極み」があると、砕撃の倍率がさらに1.25倍になる。'
      ]),
      sec('武器を壊したときの成長', [
        '壊した本人に、武器ごとの能力が永久に加わる。同じ武器を何度壊しても、そのたびに加わる。',
        `得意武器を壊すと、加わる量が${mult(RULES.favMult)}で、端数は切り上げ。特性「鍛冶の魂」があると、さらに+1。`,
        '技や特性を持つ武器は、その仲間が初めて壊したときに覚える。',
        '2本の武器の記憶を同じ仲間が重ねると、上位の技や特性を閃く。組み合わせは「上位の記憶」のタブで見られる。',
        '仲間の「強さ」は、レベルに武器の記憶の分を足したもの。記憶が多いほど、同じレベルでも強さが上がる。',
        '推奨レベルは、得意武器を4レベルに1本ほど砕いてきた仲間に合わせてある。推奨レベルの札の色は、仲間の強さと比べて決まる。'
      ]),
      sec('隠し蔵', [
        '地上の各地方にある古い洞穴から、目録を選んで隠し蔵に入れる。初めて調べた洞穴では、その地方に合った目録が1枚手に入る。',
        '目録ごとに形の決まった蔵に入れる。階を下りるほど魔物が強くなり、いちばん下の階に番人がいる。',
        '番人を倒すと、レベルの高い目録が手に入る。目録は魔物がときどき落とし、蔵の宝箱にも入っている。レベルに上限は無い。',
        '蔵の武器は蔵のレベルに合わせて強くなり、ここでしか手に入らない。',
        '目録は何度でも使える。蔵の外に出たり全滅したりすると、その回の探索は終わる。目録は残る。魔王を倒したあとは、玉座の間のカホウからも入れる。'
      ]),
      sec('ダメージの目安', [
        `物理: 攻撃力×技の倍率 − 敵の守り×${RULES.defFactor}。守りを貫く技は×${RULES.pierceDefFactor}`,
        `力と魔力の技: 攻撃力と魔力の和×倍率 − 敵の守り×${RULES.hybridDefFactor}`,
        `魔法: 魔力×倍率＋固定値 − 敵の守り×${RULES.magicDefFactor}`,
        `受けるダメージ: 敵の攻撃 − 自分の守り×${RULES.takenDefFactor}`,
        `会心: ${pct(RULES.critRate)}の確率で${mult(RULES.critMult)}。`,
        `得意武器を持つと、武器の攻撃力・魔力が${mult(RULES.favMult)}になる。素手の攻撃力は、力の${pct(RULES.unarmedRate)}。`
      ]),
      sec('行動の順番とコマンド', [
        '毎ラウンド、素早さの高い順に1人ずつ動く。順番には少しだけ揺らぎがある。',
        'バッグからの武器の持ち替えは、手番を使わない。道具を使うと手番を使う。',
        '「身構える」などの守りは、次の自分の手番まで続く。'
      ]),
      sec('状態異常', [
        ...Object.values(STATUSES).map((st) => `${st.name}: ${st.desc}。${st.rounds}ラウンド続く。`),
        `魔物の特別な攻撃を受けると、${pct(STATUS_RULES.foeHitChance)}の確率で状態異常にかかる。特別な攻撃は図鑑の魔物のタブで見られる。`,
        `ボスにも効くが、かかる確率は${mult(STATUS_RULES.bossChanceMult)}で、眠りと麻痺は1ラウンド、守り下げと攻撃下げは2ラウンドで解ける。解けたあと${STATUS_RULES.bossResist}ラウンドは、同じ状態異常にかからない。`,
        '治し方: 気付け草、または回復の技のうち「状態異常も治す」もの。倒れると治る。戦いが終わると、すべて治る。'
      ]),
      sec('ボスの戦い方', [
        'ボスには、本気になる・力をためて大技を出す・手下を呼ぶ・自分を癒す、の動きがある。ボスごとに使う動きが違い、魔物のタブで見られる。',
        '力をためたボスには「ため」の札が出る。次のラウンドに大技が来るので、身構えたり回復したりして備えよう。',
        '呼ばれた手下は、倒しても経験値・お金・落とし物が無い。同時に立っていられる魔物は3体まで。',
        '隠し蔵の番人も、元のボスと同じ戦い方をする。'
      ]),
      sec('逃げる・強敵・ボス', [
        `ふつうの魔物からは${pct(RULES.fleeRate)}の確率で逃げられる。失敗すると手番を使う。`,
        'マップで角のある印は強敵。強敵とボスからは逃げられない。逃げようとしても手番は使わない。',
        'ボスは一度倒すと、二度と出ない。ボスの中には1ラウンドに2回動くものもいる。'
      ]),
      sec('休む・全滅・セーブ', [
        '宿屋や焚き火で休むと、全員のHPとMPが全回復し、そこが全滅したときの戻り先になる。',
        `宿屋に泊まると、次の${RULES.innBattles}回の戦いで攻撃・魔力・守りが1割上がり、もらえる経験値とお金が${RULES.innRewardMult}倍になる。`,
        '休むと、ボス以外の魔物がすべての場所でよみがえる。武器を壊すための戦いを続けられる。',
        '全滅すると、最後に休んだ場所に戻され、所持金が半分になる。レベル・武器の記憶・技・バッグの中身・地図はそのまま残る。',
        '冒険は自動で記録される。戦闘中にページを読み込み直しても、戦闘の続きから始まる。'
      ]),
      sec('レベル', [
        '戦闘に勝つと、立っている仲間全員が同じ経験値をもらう。倒れていた仲間はもらえない。',
        'レベルが上がると、HPとMPが全回復する。',
        `次のレベルまでの経験値: ${expRows} …`
      ])
    ].join('');
  }

  const RENDERERS = {
    weapons: renderWeapons, items: renderItems, monsters: renderMonsters, skills: renderSkills,
    combos: renderCombos, places: renderPlaces, party: renderParty, rules: renderRules
  };

  // 図鑑の中身（タブの列＋選んだタブの中身）を返す
  function render(tab, state, helperFns = {}) {
    game = state;
    helpers = helperFns;
    const cur = RENDERERS[tab] ? tab : 'weapons';
    const tabs = TABS.map((t) => `<button type="button" class="tab-btn ${t.id === cur ? 'active' : ''}" data-cx-tab="${t.id}">${esc(t.label)}</button>`).join('');
    return `<div class="tab-row cx-tabs">${tabs}</div>${RENDERERS[cur]()}`;
  }

  window.Codex = { render, TABS };
})();
