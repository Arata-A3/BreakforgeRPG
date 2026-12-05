(function () {
  'use strict';

  const KIND_LABELS = {
    sword: '剣',
    axe: '斧',
    spear: '槍',
    staff: '杖',
    dagger: '短剣',
    bow: '弓'
  };

  const WEAPONS = {
    rusty_sword: {
      id: 'rusty_sword', name: '錆びた旅剣', kind: 'sword', icon: 'sword',
      atk: 5, matk: 0, maxDur: 5, price: 45, shatterMult: 1.7,
      breakBonus: { atk: 1, maxHp: 1 },
      learnSkill: null, learnTrait: null,
      desc: '誰かが旅の途中で手放した古びた剣。脆いが、握り心地だけは確かで基礎を思い出させてくれる。'
    },
    iron_sword: {
      id: 'iron_sword', name: '鉄の長剣', kind: 'sword', icon: 'sword',
      atk: 9, matk: 0, maxDur: 10, price: 130, shatterMult: 1.7,
      breakBonus: { atk: 1, maxHp: 2 },
      learnSkill: 'slash_gale', learnTrait: null,
      desc: '王道ともいえる鍛鉄の剣。使い切った先に、風を切る踏み込みの記憶が残る。'
    },
    guardian_blade: {
      id: 'guardian_blade', name: '守人の盾剣', kind: 'sword', icon: 'shield',
      atk: 7, matk: 0, maxDur: 8, price: 145, shatterMult: 1.6,
      breakBonus: { def: 1, maxHp: 3 },
      learnSkill: 'guard_stance', learnTrait: null,
      desc: '鍔が盾のように広い護衛用の剣。折れる瞬間まで主を守り抜き、身構える術を教える。'
    },
    woodcut_axe: {
      id: 'woodcut_axe', name: '木こりの大斧', kind: 'axe', icon: 'axe',
      atk: 11, matk: 0, maxDur: 6, price: 135, shatterMult: 1.85,
      breakBonus: { atk: 2 },
      learnSkill: 'helm_splitter', learnTrait: null,
      desc: '大木を倒すための無骨な刃。振るうたびに腕力がつき、鎧ごと叩き割る感覚が刻まれる。'
    },
    berserk_axe: {
      id: 'berserk_axe', name: '荒くれの戦斧', kind: 'axe', icon: 'axe',
      atk: 15, matk: 0, maxDur: 5, price: 270, shatterMult: 2.2,
      breakBonus: { atk: 2, spd: 1 },
      learnSkill: 'whirlwind', learnTrait: null,
      desc: '荒々しい弧を描く戦斧。砕け散る一撃が凄まじく、周囲を薙ぎ払う技を残す。'
    },
    hunter_spear: {
      id: 'hunter_spear', name: '狩人の長槍', kind: 'spear', icon: 'spear',
      atk: 9, matk: 0, maxDur: 9, price: 165, shatterMult: 1.75,
      breakBonus: { atk: 1, spd: 1 },
      learnSkill: 'pierce_thrust', learnTrait: null,
      desc: '獣の急所を射抜く細い穂先。間合いを見切る目と鋭い突きが身に付く。'
    },
    knight_lance: {
      id: 'knight_lance', name: '古騎士の槍', kind: 'spear', icon: 'spear',
      atk: 12, matk: 0, maxDur: 10, price: 315, shatterMult: 1.7,
      breakBonus: { def: 1, atk: 1, maxHp: 3 },
      learnSkill: 'iron_bulwark', learnTrait: null,
      desc: 'かつて森の関所を守った騎士の遺品。折れてなお仲間を護る陣形の記憶を伝える。'
    },
    oak_staff: {
      id: 'oak_staff', name: '楢の旅杖', kind: 'staff', icon: 'staff',
      atk: 4, matk: 7, maxDur: 7, price: 105, shatterMult: 1.6,
      breakBonus: { matk: 1, maxMp: 2 },
      learnSkill: 'fire_bolt', learnTrait: null,
      desc: '魔力の通りが良い老木の杖。枯れ折れるとき、小さな火花の呪文を心に灯す。'
    },
    sunlight_staff: {
      id: 'sunlight_staff', name: '木漏れ日の杖', kind: 'staff', icon: 'staff',
      atk: 3, matk: 8, maxDur: 6, price: 195, shatterMult: 1.6,
      breakBonus: { matk: 1, maxMp: 3 },
      learnSkill: 'healing_light', learnTrait: null,
      desc: '朝の露を含んだ白木の杖。砕ける代わりに、傷を癒す柔らかな祈りを授ける。'
    },
    ember_rod: {
      id: 'ember_rod', name: '火種の魔杖', kind: 'staff', icon: 'staff',
      atk: 4, matk: 12, maxDur: 5, price: 330, shatterMult: 1.9,
      breakBonus: { matk: 2, maxMp: 2 },
      learnSkill: 'crimson_flare', learnTrait: null,
      desc: '先端に消えない熾火を抱えた杖。尽きる瞬間の熱が、敵を焼く炎の術へと変わる。'
    },
    thief_dagger: {
      id: 'thief_dagger', name: '影縫いの短剣', kind: 'dagger', icon: 'dagger',
      atk: 6, matk: 0, maxDur: 5, price: 115, shatterMult: 1.75,
      breakBonus: { spd: 2 },
      learnSkill: 'twin_fang', learnTrait: null,
      desc: '軽く取り回しやすい暗器。素早い連撃の間合いを身体が覚える。'
    },
    crystal_dagger: {
      id: 'crystal_dagger', name: '玻璃の短剣', kind: 'dagger', icon: 'dagger',
      atk: 11, matk: 4, maxDur: 3, price: 0, shatterMult: 2.35,
      breakBonus: { atk: 1, matk: 1, spd: 1 },
      learnSkill: null,
      learnTrait: { id: 'trait_shatter', name: '砕撃の極み', desc: '砕撃のダメージがさらに25%増加' },
      desc: '透き通る鉱石から削り出された刃。三度振れば砕けるが、壊れる刹那の美しさが力を引き出す。'
    },
    yew_bow: {
      id: 'yew_bow', name: 'イチイの狩弓', kind: 'bow', icon: 'bow',
      atk: 9, matk: 0, maxDur: 8, price: 175, shatterMult: 1.7,
      breakBonus: { spd: 1, atk: 1 },
      learnSkill: 'aimed_shot', learnTrait: null,
      desc: 'しなやかな枝を張った弓。弦が切れる頃には、風を読む鋭さが宿る。'
    },
    forge_hammer: {
      id: 'forge_hammer', name: '古鍛冶の槌', kind: 'axe', icon: 'anvil',
      atk: 16, matk: 0, maxDur: 12, price: 0, shatterMult: 2.1,
      breakBonus: { atk: 2, def: 1, maxHp: 4 },
      learnSkill: 'earth_breaker',
      learnTrait: { id: 'trait_smith', name: '鍛冶の魂', desc: '武器を壊した際の能力上昇が追加で+1' },
      desc: '古代の鍛冶師が星鉄を打ったとされる槌。使い尽くした者へ、あらゆる武器の記憶を継ぐ力を与える。'
    },
    miner_pick: {
      id: 'miner_pick', name: '坑夫のつるはし', kind: 'axe', icon: 'pick',
      atk: 16, matk: 0, maxDur: 8, price: 360, shatterMult: 1.9,
      breakBonus: { atk: 2, def: 1 },
      learnSkill: 'rock_crush', learnTrait: null,
      desc: '岩盤を穿ち続けた重いつるはし。刃が欠けるたびに、硬いものの割り方を腕が覚えていく。'
    },
    black_iron_sword: {
      id: 'black_iron_sword', name: '黒鉄の剣', kind: 'sword', icon: 'sword',
      atk: 18, matk: 0, maxDur: 12, price: 540, shatterMult: 1.8,
      breakBonus: { atk: 2, maxHp: 4 },
      learnSkill: 'cross_slash', learnTrait: null,
      desc: 'ガルナの鉱石で鍛えた黒い刀身。重く粘り強いが、最後は澄んだ音を立てて折れる。'
    },
    starsteel_spear: {
      id: 'starsteel_spear', name: '星鉄の槍', kind: 'spear', icon: 'spear',
      atk: 19, matk: 0, maxDur: 10, price: 600, shatterMult: 1.8,
      breakBonus: { atk: 1, spd: 2 },
      learnSkill: null,
      learnTrait: { id: 'trait_first_strike', name: '先駆け', desc: '行動の順番を決めるとき、素早さが5高いものとして扱われる' },
      desc: '坑道の奥で見つかった星の欠片を穂先にした槍。折れる瞬間、誰よりも先に踏み出す感覚が残る。'
    },
    lantern_staff: {
      id: 'lantern_staff', name: '灯火の杖', kind: 'staff', icon: 'staff',
      atk: 5, matk: 17, maxDur: 8, price: 570, shatterMult: 1.8,
      breakBonus: { matk: 2, maxMp: 3 },
      learnSkill: 'thunder_chain', learnTrait: null,
      desc: '坑夫の道を照らしてきたランタン付きの杖。燃え尽きる光が、走る雷の術に変わる。'
    },
    prayer_staff: {
      id: 'prayer_staff', name: '祈りの錫杖', kind: 'staff', icon: 'staff',
      atk: 4, matk: 14, maxDur: 6, price: 0, shatterMult: 1.6,
      breakBonus: { matk: 1, maxMp: 4, maxHp: 2 },
      learnSkill: 'revive_prayer', learnTrait: null,
      desc: '落盤で倒れた坑夫たちを弔ってきた錫杖。鈴の音が、倒れた仲間を呼び戻す祈りを教える。'
    },
    mithril_bow: {
      id: 'mithril_bow', name: '魔銀の弓', kind: 'bow', icon: 'bow',
      atk: 20, matk: 3, maxDur: 9, price: 0, shatterMult: 1.9,
      breakBonus: { atk: 1, spd: 2 },
      learnSkill: 'arrow_rain', learnTrait: null,
      desc: '鉱石ゴーレムの胸に埋まっていた魔銀で張られた弓。めったに手に入らない。'
    },
    volg_fang: {
      id: 'volg_fang', name: '大蛇の黒牙', kind: 'dagger', icon: 'dagger',
      atk: 26, matk: 6, maxDur: 4, price: 0, shatterMult: 2.6,
      breakBonus: { atk: 2, spd: 2, maxHp: 5 },
      learnSkill: null,
      learnTrait: { id: 'trait_fang', name: '蛇の眼', desc: '会心の一撃が出る確率が15%上がる' },
      desc: '坑道の主の牙。四度振るえば砕けるが、その一瞬は何よりも鋭い。'
    },
    cutlass: {
      id: 'cutlass', name: '船乗りの曲刀', kind: 'sword', icon: 'sword',
      atk: 24, matk: 0, maxDur: 9, price: 780, shatterMult: 1.8,
      breakBonus: { atk: 2, spd: 1 },
      learnSkill: 'wave_slash', learnTrait: null,
      desc: '甲板で振るうために反りを深くした刀。折れるとき、寄せては返す波の太刀筋を残す。'
    },
    coral_spear: {
      id: 'coral_spear', name: '珊瑚の銛', kind: 'spear', icon: 'spear',
      atk: 26, matk: 0, maxDur: 10, price: 840, shatterMult: 1.8,
      breakBonus: { atk: 2, def: 1 },
      learnSkill: 'tide_thrust', learnTrait: null,
      desc: '赤い珊瑚を穂先にした漁師の銛。潮の満ち引きに合わせた突きが身に付く。'
    },
    anchor_axe: {
      id: 'anchor_axe', name: '錨の大斧', kind: 'axe', icon: 'axe',
      atk: 32, matk: 0, maxDur: 6, price: 900, shatterMult: 2.4,
      breakBonus: { atk: 3, maxHp: 5 },
      learnSkill: 'anchor_drop', learnTrait: null,
      desc: '古い錨を打ち直した大斧。重すぎてすぐ傷むが、砕ける一撃は船ごと沈めるほど。'
    },
    pearl_staff: {
      id: 'pearl_staff', name: '真珠の杖', kind: 'staff', icon: 'staff',
      atk: 6, matk: 24, maxDur: 8, price: 870, shatterMult: 1.8,
      breakBonus: { matk: 2, maxMp: 4 },
      learnSkill: 'tidal_wave', learnTrait: null,
      desc: '大粒の真珠をはめた杖。割れた真珠から、海そのものを呼ぶ術がこぼれ出る。'
    },
    harpoon_bow: {
      id: 'harpoon_bow', name: '銛打ちの弓', kind: 'bow', icon: 'bow',
      atk: 27, matk: 0, maxDur: 9, price: 810, shatterMult: 1.9,
      breakBonus: { atk: 1, spd: 2 },
      learnSkill: 'harpoon_volley', learnTrait: null,
      desc: '小さな銛を矢の代わりに放つ、港の狩人の弓。続けざまに放つ手さばきが残る。'
    },
    shell_dagger: {
      id: 'shell_dagger', name: '貝刃の短剣', kind: 'dagger', icon: 'dagger',
      atk: 22, matk: 6, maxDur: 5, price: 0, shatterMult: 2.3,
      breakBonus: { spd: 2, def: 1, maxHp: 3 },
      learnSkill: null,
      learnTrait: { id: 'trait_regen', name: '潮騒の息吹', desc: '戦闘中、毎ラウンドの初めにHPが最大の5%回復する' },
      desc: '貝殻の騎士が持っていた薄い刃。砕けると、波の音のような静かな力が体に満ちる。'
    },
    karkinos_claw: {
      id: 'karkinos_claw', name: '大鋏', kind: 'axe', icon: 'axe',
      atk: 38, matk: 0, maxDur: 5, price: 0, shatterMult: 2.6,
      breakBonus: { atk: 3, def: 2, maxHp: 6 },
      learnSkill: 'crushing_claw', learnTrait: null,
      desc: '洞窟の主の片方の鋏。握りにくいが、どんな殻も挟み砕く。'
    }
  };

  const ITEMS = {
    potion: {
      id: 'potion', name: '薬草の水薬', price: 40,
      kind: 'heal_hp', power: 28,
      desc: '仲間1人のHPを28回復する。'
    },
    hi_potion: {
      id: 'hi_potion', name: '上薬草の霊薬', price: 105,
      kind: 'heal_hp', power: 70,
      desc: '仲間1人のHPを70回復する。'
    },
    mana_drop: {
      id: 'mana_drop', name: '星露の小瓶', price: 70,
      kind: 'heal_mp', power: 15,
      desc: '仲間1人のMPを15回復する。'
    },
    revive_leaf: {
      id: 'revive_leaf', name: '命の若葉', price: 135,
      kind: 'revive', power: 30,
      desc: '倒れた仲間1人をHP30で蘇生する。'
    }
  };

  const SKILLS = {
    slash_gale: {
      id: 'slash_gale', name: '疾風斬り', mp: 3, target: 'enemy', type: 'phys',
      power: 1.45, usesDurability: true,
      desc: '素早く踏み込み、武器威力1.45倍の一撃を放つ（耐久-1）。'
    },
    guard_stance: {
      id: 'guard_stance', name: '身構える', mp: 0, target: 'self', type: 'guard',
      guardMult: 0.45, usesDurability: false,
      desc: '次の手番まで防御態勢をとり、受けるダメージを半減する。'
    },
    helm_splitter: {
      id: 'helm_splitter', name: '兜割り', mp: 4, target: 'enemy', type: 'phys_pierce',
      power: 1.65, usesDurability: true,
      desc: '敵の防御を貫く重撃を叩き込む（耐久-1）。'
    },
    whirlwind: {
      id: 'whirlwind', name: '旋風斬り', mp: 6, target: 'all_enemies', type: 'phys',
      power: 1.15, usesDurability: true,
      desc: '武器を大きく振り回し、敵全体を攻撃する（耐久-1）。'
    },
    pierce_thrust: {
      id: 'pierce_thrust', name: '貫き突き', mp: 4, target: 'enemy', type: 'phys_crit',
      power: 1.5, critBonus: 0.45, usesDurability: true,
      desc: '急所を突く一撃。高い確率で会心の一撃になる（耐久-1）。'
    },
    iron_bulwark: {
      id: 'iron_bulwark', name: '鉄壁の構え', mp: 5, target: 'all_allies', type: 'party_guard',
      guardMult: 0.6, usesDurability: false,
      desc: '次のラウンド終了まで味方全体の被ダメージを40%軽減する。'
    },
    fire_bolt: {
      id: 'fire_bolt', name: '火の矢', mp: 3, target: 'enemy', type: 'magic',
      power: 1.55, flat: 6, usesDurability: false,
      desc: '小さな炎の矢を放ち、魔力に応じた魔法ダメージを与える。'
    },
    healing_light: {
      id: 'healing_light', name: '癒しの光', mp: 4, target: 'ally', type: 'heal',
      power: 1.6, flat: 16, usesDurability: false,
      desc: '温かな光で味方1人のHPを大きく回復する。'
    },
    crimson_flare: {
      id: 'crimson_flare', name: '紅蓮の火球', mp: 7, target: 'all_enemies', type: 'magic',
      power: 1.45, flat: 8, usesDurability: false,
      desc: '紅蓮の炎を呼び起こし、敵全体に魔法ダメージを与える。'
    },
    twin_fang: {
      id: 'twin_fang', name: '二連撃', mp: 4, target: 'enemy', type: 'phys_multi',
      hits: 2, power: 0.85, usesDurability: true,
      desc: '目にも留まらぬ速さで2回連続攻撃を行う（耐久-1）。'
    },
    aimed_shot: {
      id: 'aimed_shot', name: '精密射撃', mp: 4, target: 'enemy', type: 'phys_pierce',
      power: 1.75, usesDurability: true,
      desc: '狙いを澄ませて防御ごと貫く鋭い一撃を放つ（耐久-1）。'
    },
    earth_breaker: {
      id: 'earth_breaker', name: '大地砕き', mp: 8, target: 'all_enemies', type: 'phys_pierce',
      power: 1.55, usesDurability: true,
      desc: '大地ごと敵全体を砕く古鍛冶の奥義（耐久-1）。'
    },
    rock_crush: {
      id: 'rock_crush', name: '岩砕き', mp: 5, target: 'enemy', type: 'phys_pierce',
      power: 1.8, usesDurability: true,
      desc: '岩盤を割る要領で、硬い守りごと叩き砕く（耐久-1）。'
    },
    cross_slash: {
      id: 'cross_slash', name: '十字斬り', mp: 7, target: 'enemy', type: 'phys_multi',
      hits: 2, power: 1.0, usesDurability: true,
      desc: '縦と横に続けて斬りつける2回攻撃（耐久-1）。'
    },
    thunder_chain: {
      id: 'thunder_chain', name: '連鎖雷', mp: 10, target: 'all_enemies', type: 'magic',
      power: 1.6, flat: 10, usesDurability: false,
      desc: '敵から敵へ走る雷で、敵全体に魔法ダメージを与える。'
    },
    revive_prayer: {
      id: 'revive_prayer', name: '蘇りの祈り', mp: 12, target: 'ally_dead', type: 'revive',
      ratio: 0.4, usesDurability: false,
      desc: '倒れた仲間1人を、最大HPの40%で立ち上がらせる。'
    },
    arrow_rain: {
      id: 'arrow_rain', name: '矢の雨', mp: 7, target: 'all_enemies', type: 'phys',
      power: 1.2, usesDurability: true,
      desc: '空へ放った矢が降り注ぎ、敵全体を攻撃する（耐久-1）。'
    },
    // ---- 上位スキル（2つの武器の記憶を重ねて閃く） ----
    aegis_slash: {
      id: 'aegis_slash', name: '護剣一閃', mp: 6, target: 'enemy', type: 'phys_guard',
      power: 1.5, guardMult: 0.5, usesDurability: true,
      desc: '斬りつけながら身を固め、次の手番まで受けるダメージを半減する（耐久-1）。'
    },
    rending_quake: {
      id: 'rending_quake', name: '断崖割り', mp: 9, target: 'enemy', type: 'phys_pierce',
      power: 2.6, usesDurability: true,
      desc: '崖ごと割るほどの渾身の一撃。守りを貫く（耐久-1）。'
    },
    flame_lance: {
      id: 'flame_lance', name: '炎槍', mp: 8, target: 'enemy', type: 'hybrid',
      power: 1.3, usesDurability: true,
      desc: '炎をまとった突き。力と魔力の両方が威力になる（耐久-1）。'
    },
    mercy_rain: {
      id: 'mercy_rain', name: '慈雨', mp: 9, target: 'all_allies', type: 'heal_all',
      power: 1.0, flat: 12, usesDurability: false,
      desc: '柔らかな光の雨で、立っている味方全員のHPを回復する。'
    },
    shadow_volley: {
      id: 'shadow_volley', name: '影縫いの雨', mp: 7, target: 'enemy', type: 'phys_multi',
      hits: 3, power: 0.75, usesDurability: true,
      desc: '短剣と矢を織り交ぜた3回攻撃（耐久-1）。'
    },
    core_breaker: {
      id: 'core_breaker', name: '芯砕き', mp: 10, target: 'enemy', type: 'phys_pierce',
      power: 2.3, critBonus: 0.15, usesDurability: true,
      desc: '鉱脈の芯を見抜くように急所を打ち砕く。守りを貫き、会心も出やすい（耐久-1）。'
    },
    wave_slash: {
      id: 'wave_slash', name: '波返し', mp: 8, target: 'all_enemies', type: 'phys',
      power: 1.25, usesDurability: true,
      desc: '寄せて返す波のように、敵全体を斬り払う（耐久-1）。'
    },
    tide_thrust: {
      id: 'tide_thrust', name: '潮突き', mp: 7, target: 'enemy', type: 'phys_pierce',
      power: 2.0, usesDurability: true,
      desc: '引き潮の勢いで、守りを貫く鋭い突きを放つ（耐久-1）。'
    },
    anchor_drop: {
      id: 'anchor_drop', name: '錨落とし', mp: 10, target: 'enemy', type: 'phys_pierce',
      power: 2.4, usesDurability: true,
      desc: '錨を落とすように振り下ろす、守りを貫く重い一撃（耐久-1）。'
    },
    tidal_wave: {
      id: 'tidal_wave', name: '大波', mp: 12, target: 'all_enemies', type: 'magic',
      power: 1.8, flat: 14, usesDurability: false,
      desc: '大きな波を呼び、敵全体に魔法ダメージを与える。'
    },
    harpoon_volley: {
      id: 'harpoon_volley', name: '銛の連射', mp: 9, target: 'enemy', type: 'phys_multi',
      hits: 3, power: 0.85, usesDurability: true,
      desc: '小さな銛を続けざまに3回放つ（耐久-1）。'
    },
    crushing_claw: {
      id: 'crushing_claw', name: '挟み砕き', mp: 12, target: 'enemy', type: 'phys_pierce',
      power: 2.8, critBonus: 0.2, usesDurability: true,
      desc: '大鋏で挟んで砕く。守りを貫き、会心も出やすい（耐久-1）。'
    },
    maelstrom: {
      id: 'maelstrom', name: '渦潮', mp: 14, target: 'all_enemies', type: 'phys_pierce',
      power: 1.5, usesDurability: true,
      desc: '刀と銛を渦のように振るい、守りを貫いて敵全体を巻き込む（耐久-1）。'
    }
  };

  // 上位の記憶: 同じキャラクターが両方の武器を1回以上壊すと閃く
  const COMBOS = [
    { id: 'c_aegis', weapons: ['iron_sword', 'guardian_blade'], skill: 'aegis_slash' },
    { id: 'c_quake', weapons: ['woodcut_axe', 'berserk_axe'], skill: 'rending_quake' },
    { id: 'c_flame', weapons: ['hunter_spear', 'ember_rod'], skill: 'flame_lance' },
    { id: 'c_mercy', weapons: ['oak_staff', 'sunlight_staff'], skill: 'mercy_rain' },
    { id: 'c_volley', weapons: ['thief_dagger', 'yew_bow'], skill: 'shadow_volley' },
    { id: 'c_core', weapons: ['miner_pick', 'black_iron_sword'], skill: 'core_breaker' },
    {
      id: 'c_iron_will', weapons: ['rusty_sword', 'knight_lance'],
      trait: { id: 'trait_iron_will', name: '不屈', desc: '戦闘ごとに1回、倒れるほどの攻撃をHP1で耐える' }
    },
    {
      id: 'c_afterglow', weapons: ['crystal_dagger', 'forge_hammer'],
      trait: { id: 'trait_afterglow', name: '残光', desc: '武器が砕けたとき、最大HPの20%を回復する' }
    },
    {
      id: 'c_mana_spring', weapons: ['lantern_staff', 'prayer_staff'],
      trait: { id: 'trait_mana_spring', name: '魔泉', desc: '戦闘中、毎ラウンドの初めにMPが2回復する' }
    },
    { id: 'c_maelstrom', weapons: ['cutlass', 'coral_spear'], skill: 'maelstrom' },
    {
      id: 'c_calm', weapons: ['pearl_staff', 'harpoon_bow'],
      trait: { id: 'trait_calm', name: '凪', desc: '魔物から受けるダメージが10%減る' }
    }
  ];

  const CHARACTER_DEFS = {
    hero: {
      id: 'hero', name: 'アイラ', role: '旅の剣士',
      favKinds: ['sword'],
      favDesc: '剣（威力・破壊ボーナス1.25倍）',
      base: { maxHp: 34, maxMp: 12, atk: 8, matk: 4, def: 4, spd: 8 },
      growth: { maxHp: 6, maxMp: 2, atk: 2, matk: 1, def: 1, spd: 1 },
      startWeapon: 'rusty_sword',
      joinText: '小さな鍛冶炉の残り火を胸に、未知の地へと旅立つ少女。'
    },
    gard: {
      id: 'gard', name: 'グレタ', role: '森番の重戦士',
      favKinds: ['axe', 'spear'],
      favDesc: '斧・槍（威力・破壊ボーナス1.25倍）',
      base: { maxHp: 44, maxMp: 8, atk: 11, matk: 2, def: 6, spd: 5 },
      growth: { maxHp: 8, maxMp: 1, atk: 3, matk: 0, def: 2, spd: 1 },
      startWeapon: 'woodcut_axe',
      joinText: 'かつて森を守っていた力自慢の女戦士。重い一撃と頑健な体が持ち味。'
    },
    lila: {
      id: 'lila', name: 'リラ', role: '森の魔導士',
      favKinds: ['staff'],
      favDesc: '杖（魔法威力・破壊ボーナス1.25倍）',
      base: { maxHp: 28, maxMp: 22, atk: 4, matk: 11, def: 3, spd: 7 },
      growth: { maxHp: 4, maxMp: 4, atk: 1, matk: 3, def: 1, spd: 1 },
      startWeapon: 'oak_staff',
      joinText: '霧の森で薬草と星詠みを研究する少女。だが斧を持たせても案外振るえる。'
    },
    seth: {
      id: 'seth', name: 'ネル', role: '遺跡の斥候',
      favKinds: ['dagger', 'bow'],
      favDesc: '短剣・弓（威力・破壊ボーナス1.25倍）',
      base: { maxHp: 32, maxMp: 14, atk: 9, matk: 5, def: 4, spd: 12 },
      growth: { maxHp: 5, maxMp: 2, atk: 2, matk: 1, def: 1, spd: 2 },
      startWeapon: 'thief_dagger',
      joinText: '古祠の仕掛けを追っていた俊足の斥候。誰よりも早く動いて機先を制す。'
    }
  };

  const ENEMIES = {
    slime: {
      id: 'slime', name: '青スライム', art: 'slime',
      maxHp: 53, atk: 12, def: 1, spd: 5, exp: 14, gold: 20,
      dropWeapon: 'rusty_sword', dropRate: 0.28, dropItem: 'potion'
    },
    goblin: {
      id: 'goblin', name: '野良ゴブリン', art: 'goblin',
      maxHp: 77, atk: 19, def: 2, spd: 8, exp: 24, gold: 34,
      dropWeapon: 'thief_dagger', dropRate: 0.25, dropItem: 'potion'
    },
    wolf: {
      id: 'wolf', name: '霧森の狼', art: 'wolf',
      maxHp: 92, atk: 23, def: 3, spd: 12, exp: 34, gold: 43,
      dropWeapon: 'hunter_spear', dropRate: 0.22, dropItem: 'mana_drop'
    },
    wisp: {
      id: 'wisp', name: '古祠の鬼火', art: 'wisp',
      maxHp: 101, atk: 26, def: 5, spd: 10, exp: 43, gold: 59,
      dropWeapon: 'sunlight_staff', dropRate: 0.25, dropItem: 'mana_drop'
    },
    hobgoblin: {
      id: 'hobgoblin', name: '重装ゴブリン', art: 'goblin',
      maxHp: 160, atk: 30, def: 6, spd: 7, exp: 63, gold: 84,
      dropWeapon: 'guardian_blade', dropRate: 0.28, dropItem: 'hi_potion'
    },
    boss_grana: {
      id: 'boss_grana', name: '錆びた巨像・グラナ', art: 'golem', isBoss: true,
      maxHp: 761, atk: 45, def: 8, spd: 6, exp: 294, gold: 613,
      dropWeapon: 'forge_hammer', dropRate: 1.0, dropItem: 'hi_potion'
    },
    cave_bat: {
      id: 'cave_bat', name: '坑道コウモリ', art: 'bat',
      maxHp: 125, atk: 37, def: 4, spd: 16, exp: 58, gold: 61,
      dropWeapon: null, dropRate: 0, dropItem: 'mana_drop'
    },
    kobold: {
      id: 'kobold', name: '坑掘りコボルド', art: 'kobold',
      maxHp: 168, atk: 43, def: 8, spd: 9, exp: 71, gold: 85,
      dropWeapon: 'miner_pick', dropRate: 0.12, dropItem: 'potion'
    },
    rock_lizard: {
      id: 'rock_lizard', name: '岩肌トカゲ', art: 'lizard',
      maxHp: 280, atk: 50, def: 12, spd: 7, exp: 106, gold: 114,
      dropWeapon: 'black_iron_sword', dropRate: 0.08, dropItem: 'hi_potion'
    },
    ore_golem: {
      id: 'ore_golem', name: '鉱石ゴーレム', art: 'golem',
      maxHp: 561, atk: 64, def: 16, spd: 5, exp: 194, gold: 204,
      dropWeapon: 'mithril_bow', dropRate: 0.08, dropItem: 'hi_potion'
    },
    boss_volg: {
      id: 'boss_volg', name: '黒鉄の大蛇・ヴォルグ', art: 'serpent', isBoss: true, actions: 2,
      maxHp: 1040, atk: 43, def: 12, spd: 11, exp: 630, gold: 900,
      dropWeapon: 'volg_fang', dropRate: 1.0, dropItem: null
    },
    jelly: {
      id: 'jelly', name: '浮かびクラゲ', art: 'jelly',
      maxHp: 255, atk: 54, def: 10, spd: 12, exp: 95, gold: 95,
      dropWeapon: null, dropRate: 0, dropItem: 'mana_drop'
    },
    fishman: {
      id: 'fishman', name: '磯の半魚人', art: 'fishman',
      maxHp: 340, atk: 65, def: 14, spd: 11, exp: 115, gold: 122,
      dropWeapon: 'coral_spear', dropRate: 0.1, dropItem: 'hi_potion'
    },
    ghost_sailor: {
      id: 'ghost_sailor', name: '彷徨う船乗り', art: 'wisp',
      maxHp: 306, atk: 68, def: 8, spd: 14, exp: 115, gold: 128,
      dropWeapon: 'cutlass', dropRate: 0.1, dropItem: 'potion'
    },
    shell_knight: {
      id: 'shell_knight', name: '貝殻の騎士', art: 'crab',
      maxHp: 448, atk: 62, def: 26, spd: 6, exp: 156, gold: 168,
      dropWeapon: 'shell_dagger', dropRate: 0.08, dropItem: 'hi_potion'
    },
    deep_eel: {
      id: 'deep_eel', name: '深みの大ウツボ', art: 'serpent',
      maxHp: 882, atk: 82, def: 16, spd: 15, exp: 264, gold: 264,
      dropWeapon: 'harpoon_bow', dropRate: 0.08, dropItem: 'revive_leaf'
    },
    boss_karkinos: {
      id: 'boss_karkinos', name: '大鋏の主・カルキノス', art: 'crab', isBoss: true, actions: 2,
      maxHp: 1850, atk: 55, def: 24, spd: 9, exp: 1080, gold: 1440,
      dropWeapon: 'karkinos_claw', dropRate: 1.0, dropItem: null
    }
  };

  const ENCOUNTER_GROUPS = {
    meadow_weak: ['slime', 'slime'],
    meadow_mix: ['slime', 'goblin'],
    meadow_strong: ['goblin', 'goblin'],
    forest_wolf: ['wolf', 'goblin'],
    forest_wisp: ['wisp', 'wolf'],
    forest_heavy: ['hobgoblin', 'wisp'],
    shrine_guard: ['hobgoblin', 'hobgoblin'],
    shrine_boss: ['boss_grana', 'wisp'],
    mine_bats: ['cave_bat', 'cave_bat', 'cave_bat'],
    mine_kobold: ['kobold', 'cave_bat'],
    mine_lizards: ['rock_lizard', 'rock_lizard'],
    mine_mix: ['kobold', 'rock_lizard'],
    mine_golem: ['ore_golem', 'kobold'],
    mine_boss: ['boss_volg'],
    sea_jelly: ['jelly', 'jelly', 'jelly'],
    sea_fish: ['fishman', 'jelly'],
    sea_ghost: ['ghost_sailor', 'fishman'],
    sea_shell: ['shell_knight', 'shell_knight'],
    deep_mix: ['fishman', 'ghost_sailor'],
    deep_eel: ['deep_eel', 'jelly'],
    sea_boss: ['boss_karkinos']
  };

  // Map tile legend:
  // '#' wall/cliff, 'T' tree, '~' water, '.' grass/floor, '=' road
  // 場所の地図。world は地方をつなぐ地上の地図（zones で地方に分ける。gates はボスを倒すと開く門）
  const MAPS = {
    "village": {
      "id": "village",
      "name": "はじまりの村 エルダ",
      "typeLabel": "村",
      "safe": true,
      "width": 9,
      "height": 7,
      "recLevel": 1,
      "entry": {
        "x": 4,
        "y": 5
      },
      "rows": [
        "#########",
        "#.......#",
        "#.......#",
        "#.......#",
        "#.......#",
        "#.......#",
        "####=####"
      ],
      "portals": [
        {
          "x": 4,
          "y": 6,
          "toMap": "world",
          "toX": 4,
          "toY": 25,
          "label": "エルダ地方へ出る"
        }
      ],
      "npcs": [
        {
          "id": "inn_elder",
          "x": 2,
          "y": 2,
          "name": "宿屋「炉端亭」",
          "icon": "inn",
          "kind": "inn",
          "cost": 15,
          "text": "「旅人さん、温かいシチューと寝床を用意してあるよ。15Gで休んでいくかい？」"
        },
        {
          "id": "shop_smith",
          "x": 4,
          "y": 2,
          "name": "鍛冶武器屋",
          "icon": "anvil",
          "kind": "shop",
          "stockWeapons": [
            "rusty_sword",
            "iron_sword",
            "guardian_blade",
            "woodcut_axe",
            "hunter_spear",
            "oak_staff",
            "thief_dagger",
            "yew_bow"
          ],
          "stockItems": [
            "potion",
            "mana_drop",
            "revive_leaf"
          ],
          "text": "「使い潰してナンボだ！壊れた分だけお前さん自身が強くなるのが、この世界の流儀さ。」"
        },
        {
          "id": "village_chief",
          "x": 6,
          "y": 2,
          "name": "村長バルド",
          "icon": "npc",
          "kind": "talk",
          "text": "「東の草原を越えた先の霧森に、古い祠がある。かつての鍛冶の記憶を封じた巨像が暴れておるそうじゃ。」"
        },
        {
          "id": "join_gard",
          "x": 2,
          "y": 4,
          "name": "重戦士グレタ",
          "icon": "npc",
          "kind": "recruit",
          "charId": "gard",
          "text": "「あんた、武器を壊して強くなる『鍛冶の印』を持ってるのかい？あたしも連れて行きな。斧でも槍でもへし折ってやるよ！」"
        }
      ],
      "chests": [
        {
          "id": "v_chest_1",
          "x": 6,
          "y": 4,
          "rewardType": "item",
          "rewardId": "potion",
          "qty": 2,
          "label": "薬草の水薬 x2"
        }
      ],
      "camps": [],
      "enemies": []
    },
    "world": {
      "id": "world",
      "name": "エルダ地方",
      "typeLabel": "野",
      "safe": false,
      "width": 40,
      "height": 30,
      "recLevel": 1,
      "entry": {
        "x": 4,
        "y": 25
      },
      "rows": [
        "########################################",
        "#~~~~~~~~=~~~~~~~~~##....#........#....#",
        "#~~~~~~~~=~~~~~~~~~##......#........#..#",
        "#::::::::::::::::::##........#........##",
        "#::::::::=:::~~~:::##.#........#....=..#",
        "#::::::::=:::~~~:T:##...#.=......#..=..#",
        "#::T....:=:::::::::##.....=....~~~.#=..#",
        "#::...T.:=:::::::::##.....=.#..~~~..=#.#",
        "#::.....:==================...#.....=..#",
        "#::::::::=::T....::##..#..=.....#...=..#",
        "#::::::::=::...T.::##....#===========..#",
        "#::=======::.....::##......#..=.....#..#",
        "#::=T:::::::.....::##........#=.......##",
        "#::::::T:::::::::::###########=#########",
        "#::::::::::::::::::###########=#########",
        "#~~~~~~~~~~~~~~~~~~~##########=#########",
        "##############################=#########",
        "#................T.....TT..T..=T...TT=.#",
        "#.T.................T..TT...TT=.T=====.#",
        "#.........T.===================..=T..T.#",
        "#...........=.....T..TT...=T..T..=T...T#",
        "#..T.....~~~=.......T..T..=T...TT=.T..T#",
        "#........~~~=.......T...TT========..TT.#",
        "#...=========......T.T..TT=..TT..T..TT.#",
        "#...=.......=.........TT..=.~~~...TT..T#",
        "#...=.......=.........TT..=T~~~T..TT...#",
        "#...=.......=.......TT..T.=TT...TT..T..#",
        "#....T......=====...TT=====..T..TT...TT#",
        "#............T........T..TT...TT..T..TT#",
        "########################################"
      ],
      "zones": [
        {
          "id": "coast",
          "name": "潮風の海岸",
          "typeLabel": "海岸",
          "rect": [
            1,
            1,
            19,
            14
          ],
          "recLevel": 11
        },
        {
          "id": "mountain",
          "name": "ガルナ山道",
          "typeLabel": "山道",
          "rect": [
            20,
            1,
            38,
            14
          ],
          "recLevel": 7
        },
        {
          "id": "meadow",
          "name": "エルダ草原",
          "typeLabel": "草原",
          "rect": [
            1,
            17,
            19,
            28
          ],
          "recLevel": 2
        },
        {
          "id": "forest",
          "name": "霧の深森",
          "typeLabel": "森",
          "rect": [
            20,
            15,
            38,
            28
          ],
          "recLevel": 4
        }
      ],
      "portals": [
        {
          "x": 4,
          "y": 26,
          "toMap": "village",
          "toX": 4,
          "toY": 5,
          "label": "はじまりの村 エルダへ"
        },
        {
          "x": 37,
          "y": 17,
          "toMap": "shrine",
          "toX": 6,
          "toY": 11,
          "label": "森の古祠へ"
        },
        {
          "x": 26,
          "y": 5,
          "toMap": "mine_town",
          "toX": 4,
          "toY": 5,
          "label": "鉱夫の町ガルナへ"
        },
        {
          "x": 36,
          "y": 4,
          "toMap": "mine_b1",
          "toX": 7,
          "toY": 11,
          "label": "古坑道へ"
        },
        {
          "x": 9,
          "y": 4,
          "toMap": "harbor_town",
          "toX": 4,
          "toY": 5,
          "label": "港町セイラへ"
        },
        {
          "x": 3,
          "y": 12,
          "toMap": "sea_cave_1",
          "toX": 1,
          "toY": 5,
          "label": "潮騒の洞窟へ"
        }
      ],
      "gates": [
        {
          "id": "gate_stone",
          "chip": "stone_gate",
          "x": 30,
          "y": 14,
          "requiresBoss": "s_boss",
          "label": "封印の石門",
          "lockedText": "古い石門が固く閉ざされている。森の古祠に眠る巨像と関わりがありそうだ。"
        },
        {
          "id": "gate_rocks",
          "chip": "rockfall",
          "x": 20,
          "y": 8,
          "requiresBoss": "b2_boss",
          "label": "落石",
          "lockedText": "大きな落石が道をふさいでいる。奥から潮の香りがする。坑道の主が暴れたせいだろうか。"
        }
      ],
      "npcs": [
        {
          "id": "join_lila",
          "x": 21,
          "y": 18,
          "name": "魔導士リラ",
          "icon": "npc",
          "kind": "recruit",
          "charId": "lila",
          "text": "「森の魔力が乱れています…！古祠へ向かうなら、私の杖と回復の知識を貸します。」"
        },
        {
          "id": "forest_peddler",
          "x": 34,
          "y": 21,
          "name": "森の行商人",
          "icon": "bag",
          "kind": "shop",
          "stockWeapons": [
            "iron_sword",
            "berserk_axe",
            "knight_lance",
            "sunlight_staff",
            "ember_rod",
            "yew_bow"
          ],
          "stockItems": [
            "potion",
            "hi_potion",
            "mana_drop",
            "revive_leaf"
          ],
          "text": "「おや、こんな霧の奥まで物好きな旅人だね。壊しがいのある武器を揃えてあるよ。」"
        }
      ],
      "chests": [
        {
          "id": "m_chest_1",
          "x": 16,
          "y": 27,
          "rewardType": "weapon",
          "rewardId": "guardian_blade",
          "label": "守人の盾剣"
        },
        {
          "id": "m_chest_2",
          "x": 1,
          "y": 17,
          "rewardType": "weapon",
          "rewardId": "sunlight_staff",
          "label": "木漏れ日の杖"
        },
        {
          "id": "m_chest_3",
          "x": 18,
          "y": 28,
          "rewardType": "gold",
          "amount": 65,
          "label": "65 G"
        },
        {
          "id": "f_chest_1",
          "x": 22,
          "y": 27,
          "rewardType": "weapon",
          "rewardId": "crystal_dagger",
          "label": "玻璃の短剣"
        },
        {
          "id": "f_chest_2",
          "x": 38,
          "y": 19,
          "rewardType": "weapon",
          "rewardId": "berserk_axe",
          "label": "荒くれの戦斧"
        },
        {
          "id": "f_chest_3",
          "x": 21,
          "y": 17,
          "rewardType": "item",
          "rewardId": "hi_potion",
          "qty": 2,
          "label": "上薬草の霊薬 x2"
        },
        {
          "id": "mtn_chest_1",
          "x": 38,
          "y": 1,
          "rewardType": "gold",
          "amount": 300,
          "label": "300 G"
        },
        {
          "id": "mtn_chest_2",
          "x": 22,
          "y": 12,
          "rewardType": "item",
          "rewardId": "hi_potion",
          "qty": 2,
          "label": "上薬草の霊薬 x2"
        },
        {
          "id": "cst_chest_1",
          "x": 1,
          "y": 13,
          "rewardType": "gold",
          "amount": 500,
          "label": "500 G"
        },
        {
          "id": "cst_chest_2",
          "x": 17,
          "y": 13,
          "rewardType": "item",
          "rewardId": "revive_leaf",
          "qty": 2,
          "label": "命の若葉 x2"
        }
      ],
      "camps": [
        {
          "id": "m_camp_1",
          "x": 6,
          "y": 24,
          "name": "草原の焚き火"
        },
        {
          "id": "f_camp_1",
          "x": 26,
          "y": 26,
          "name": "森の焚き火"
        },
        {
          "id": "mtn_camp_1",
          "x": 27,
          "y": 10,
          "name": "山道の焚き火"
        },
        {
          "id": "cst_camp_1",
          "x": 5,
          "y": 7,
          "name": "浜辺の焚き火"
        }
      ],
      "enemies": [
        {
          "id": "m_e1",
          "x": 6,
          "y": 20,
          "group": "meadow_weak",
          "label": "青スライム",
          "roam": true,
          "zone": "meadow"
        },
        {
          "id": "m_e2",
          "x": 14,
          "y": 25,
          "group": "meadow_mix",
          "label": "ゴブリン",
          "roam": true,
          "zone": "meadow"
        },
        {
          "id": "m_e3",
          "x": 17,
          "y": 18,
          "group": "meadow_strong",
          "label": "ゴブリンの群れ",
          "roam": false,
          "strong": true,
          "zone": "meadow"
        },
        {
          "id": "m_e4",
          "x": 3,
          "y": 28,
          "group": "meadow_weak",
          "label": "青スライム",
          "roam": true,
          "zone": "meadow"
        },
        {
          "id": "f_e1",
          "x": 22,
          "y": 19,
          "group": "forest_wolf",
          "label": "霧森の狼",
          "roam": true,
          "zone": "forest"
        },
        {
          "id": "f_e2",
          "x": 35,
          "y": 23,
          "group": "forest_wisp",
          "label": "鬼火と狼",
          "roam": true,
          "zone": "forest"
        },
        {
          "id": "f_e3",
          "x": 24,
          "y": 25,
          "group": "forest_heavy",
          "label": "重装ゴブリン隊",
          "roam": false,
          "strong": true,
          "zone": "forest"
        },
        {
          "id": "f_e4",
          "x": 28,
          "y": 27,
          "group": "forest_wolf",
          "label": "霧森の狼",
          "roam": true,
          "zone": "forest"
        },
        {
          "id": "mt_e1",
          "x": 23,
          "y": 3,
          "group": "mine_bats",
          "label": "コウモリの群れ",
          "roam": true,
          "zone": "mountain"
        },
        {
          "id": "mt_e2",
          "x": 34,
          "y": 8,
          "group": "mine_kobold",
          "label": "坑掘りコボルド",
          "roam": true,
          "zone": "mountain"
        },
        {
          "id": "mt_e3",
          "x": 28,
          "y": 2,
          "group": "mine_lizards",
          "label": "岩肌トカゲのつがい",
          "roam": false,
          "strong": true,
          "zone": "mountain"
        },
        {
          "id": "c_e1",
          "x": 5,
          "y": 10,
          "group": "sea_jelly",
          "label": "クラゲの群れ",
          "roam": true,
          "zone": "coast"
        },
        {
          "id": "c_e2",
          "x": 14,
          "y": 7,
          "group": "sea_fish",
          "label": "半魚人とクラゲ",
          "roam": true,
          "zone": "coast"
        },
        {
          "id": "c_e3",
          "x": 15,
          "y": 11,
          "group": "sea_shell",
          "label": "貝殻の騎士たち",
          "roam": false,
          "strong": true,
          "zone": "coast"
        }
      ]
    },
    "shrine": {
      "id": "shrine",
      "name": "森の古祠",
      "typeLabel": "遺跡",
      "safe": false,
      "width": 13,
      "height": 13,
      "rows": [
        "#############",
        "#...=====...#",
        "#...=...=...#",
        "#.#.=.#...#.#",
        "#.#===#===#.#",
        "#...=.=.=...#",
        "###.=.#.#.###",
        "#...=...=...#",
        "#.#.=====.#.#",
        "#.#...=...#.#",
        "#.....=.....#",
        "#.....=.....#",
        "######.######"
      ],
      "portals": [
        {
          "x": 6,
          "y": 12,
          "toMap": "world",
          "toX": 37,
          "toY": 18,
          "label": "エルダ地方へ出る"
        }
      ],
      "npcs": [
        {
          "id": "join_seth",
          "x": 4,
          "y": 10,
          "name": "斥候ネル",
          "icon": "npc",
          "kind": "recruit",
          "charId": "seth",
          "text": "「この先の祭壇に、古代の巨像が鎮座してる。あなたたちの腕なら突破できそう。わたしも手を貸すよ。」"
        }
      ],
      "chests": [
        {
          "id": "s_chest_1",
          "x": 1,
          "y": 5,
          "rewardType": "weapon",
          "rewardId": "ember_rod",
          "label": "火種の魔杖"
        },
        {
          "id": "s_chest_2",
          "x": 11,
          "y": 5,
          "rewardType": "weapon",
          "rewardId": "knight_lance",
          "label": "古騎士の槍"
        },
        {
          "id": "s_chest_3",
          "x": 1,
          "y": 1,
          "rewardType": "item",
          "rewardId": "revive_leaf",
          "qty": 2,
          "label": "命の若葉 x2"
        }
      ],
      "camps": [
        {
          "id": "s_camp_1",
          "x": 8,
          "y": 10,
          "name": "古祠の篝火"
        }
      ],
      "enemies": [
        {
          "id": "s_e1",
          "x": 6,
          "y": 7,
          "group": "shrine_guard",
          "label": "古祠の番兵",
          "roam": false,
          "strong": true
        },
        {
          "id": "s_boss",
          "x": 6,
          "y": 2,
          "group": "shrine_boss",
          "label": "錆びた巨像・グラナ",
          "roam": false,
          "isBoss": true,
          "clearText": "巨像が崩れ落ちると、遠くで石の扉が開く重い音が響いた。森の北の石門が開いたようだ。"
        }
      ],
      "recLevel": 6,
      "entry": {
        "x": 6,
        "y": 11
      }
    },
    "mine_town": {
      "id": "mine_town",
      "name": "鉱夫の町 ガルナ",
      "typeLabel": "町",
      "safe": true,
      "width": 9,
      "height": 7,
      "recLevel": 7,
      "entry": {
        "x": 4,
        "y": 5
      },
      "rows": [
        "#########",
        "#.......#",
        "#.......#",
        "#.......#",
        "#.......#",
        "#.......#",
        "####=####"
      ],
      "portals": [
        {
          "x": 4,
          "y": 6,
          "toMap": "world",
          "toX": 26,
          "toY": 6,
          "label": "エルダ地方へ出る"
        }
      ],
      "npcs": [
        {
          "id": "garna_inn",
          "x": 2,
          "y": 2,
          "name": "宿屋「坑灯亭」",
          "icon": "inn",
          "kind": "inn",
          "cost": 30,
          "text": "「坑道帰りかい？ 煤を落として、ゆっくり眠っていきな。30Gだよ。」"
        },
        {
          "id": "garna_shop",
          "x": 4,
          "y": 2,
          "name": "ガルナ武具店",
          "icon": "anvil",
          "kind": "shop",
          "stockWeapons": [
            "miner_pick",
            "black_iron_sword",
            "starsteel_spear",
            "lantern_staff",
            "berserk_axe",
            "knight_lance",
            "ember_rod"
          ],
          "stockItems": [
            "potion",
            "hi_potion",
            "mana_drop",
            "revive_leaf"
          ],
          "text": "「ここの鉱石で打った武器は重いが粘る。もっとも、どうせお前さんは壊すんだろう？」"
        },
        {
          "id": "garna_foreman",
          "x": 6,
          "y": 2,
          "name": "鉱夫長ドルン",
          "icon": "npc",
          "kind": "talk",
          "text": "「北の古坑道の奥に、黒鉄を喰らう大蛇が棲みついちまった。おかげで町は火が消えたようだ。奥は灯りが届かねえ、足元に気をつけな。」"
        },
        {
          "id": "garna_smith",
          "x": 2,
          "y": 4,
          "name": "老鍛冶ハガネ",
          "icon": "npc",
          "kind": "talk",
          "text": "「武器の記憶ってのは重なるもんでな。剣と盾剣、斧と斧、槍と火の杖……性質の違う二本を同じ手で壊し切ったとき、ひとつ上の技が閃くことがある。記憶帳をよく見ておけ。」"
        }
      ],
      "chests": [
        {
          "id": "mt_chest_1",
          "x": 6,
          "y": 4,
          "rewardType": "gold",
          "amount": 120,
          "label": "120 G"
        }
      ],
      "camps": [],
      "enemies": []
    },
    "mine_b1": {
      "id": "mine_b1",
      "name": "古坑道 上層",
      "typeLabel": "坑道",
      "safe": false,
      "width": 15,
      "height": 13,
      "rows": [
        "###############",
        "#...#.....#...#",
        "#.=.#.===.#.=.#",
        "#.=...=.=...=.#",
        "#.=####.####=.#",
        "#.=....=....=.#",
        "#.####.=.####.#",
        "#......=......#",
        "#.##.#####.##.#",
        "#.#...=.=...#.#",
        "#...#.=.=.#...#",
        "#.....=.=.....#",
        "#######=#######"
      ],
      "portals": [
        {
          "x": 7,
          "y": 12,
          "toMap": "world",
          "toX": 36,
          "toY": 5,
          "label": "ガルナ山道へ出る"
        },
        {
          "x": 13,
          "y": 1,
          "toMap": "mine_b2",
          "toX": 2,
          "toY": 11,
          "label": "古坑道 最深部へ"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "b1_chest_1",
          "x": 1,
          "y": 1,
          "rewardType": "weapon",
          "rewardId": "prayer_staff",
          "label": "祈りの錫杖"
        },
        {
          "id": "b1_chest_2",
          "x": 5,
          "y": 1,
          "rewardType": "item",
          "rewardId": "mana_drop",
          "qty": 2,
          "label": "星露の小瓶 x2"
        },
        {
          "id": "b1_chest_3",
          "x": 13,
          "y": 9,
          "rewardType": "gold",
          "amount": 150,
          "label": "150 G"
        }
      ],
      "camps": [
        {
          "id": "b1_camp_1",
          "x": 1,
          "y": 11,
          "name": "坑夫の休み場"
        }
      ],
      "enemies": [
        {
          "id": "b1_e1",
          "x": 7,
          "y": 9,
          "group": "mine_bats",
          "label": "コウモリの群れ",
          "roam": true
        },
        {
          "id": "b1_e2",
          "x": 3,
          "y": 5,
          "group": "mine_kobold",
          "label": "坑掘りコボルド",
          "roam": true
        },
        {
          "id": "b1_e3",
          "x": 11,
          "y": 5,
          "group": "mine_kobold",
          "label": "坑掘りコボルド",
          "roam": true
        },
        {
          "id": "b1_e4",
          "x": 7,
          "y": 3,
          "group": "mine_lizards",
          "label": "岩肌トカゲのつがい",
          "roam": false,
          "strong": true
        }
      ],
      "recLevel": 7,
      "entry": {
        "x": 7,
        "y": 11
      }
    },
    "mine_b2": {
      "id": "mine_b2",
      "name": "古坑道 最深部",
      "typeLabel": "坑道",
      "safe": false,
      "dark": true,
      "width": 15,
      "height": 13,
      "rows": [
        "###############",
        "#.....===.....#",
        "#.....===.....#",
        "#..#...=...#..#",
        "#..#.......#..#",
        "###.##.=.##.###",
        "#......=......#",
        "#.~~~..=..~~~.#",
        "#.~~~..=..~~~.#",
        "#......=......#",
        "#.###.===.###.#",
        "#.....=.=.....#",
        "###############"
      ],
      "portals": [
        {
          "x": 1,
          "y": 11,
          "toMap": "mine_b1",
          "toX": 13,
          "toY": 2,
          "label": "古坑道 上層へ戻る"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "b2_chest_1",
          "x": 1,
          "y": 1,
          "rewardType": "item",
          "rewardId": "hi_potion",
          "qty": 3,
          "label": "上薬草の霊薬 x3"
        },
        {
          "id": "b2_chest_2",
          "x": 13,
          "y": 1,
          "rewardType": "weapon",
          "rewardId": "starsteel_spear",
          "label": "星鉄の槍"
        },
        {
          "id": "b2_chest_3",
          "x": 1,
          "y": 9,
          "rewardType": "item",
          "rewardId": "revive_leaf",
          "qty": 2,
          "label": "命の若葉 x2"
        }
      ],
      "camps": [
        {
          "id": "b2_camp_1",
          "x": 13,
          "y": 11,
          "name": "坑道の灯り"
        }
      ],
      "enemies": [
        {
          "id": "b2_e1",
          "x": 4,
          "y": 9,
          "group": "mine_mix",
          "label": "コボルドとトカゲ",
          "roam": true
        },
        {
          "id": "b2_e2",
          "x": 11,
          "y": 6,
          "group": "mine_bats",
          "label": "コウモリの群れ",
          "roam": true
        },
        {
          "id": "b2_e3",
          "x": 7,
          "y": 6,
          "group": "mine_golem",
          "label": "鉱石ゴーレム",
          "roam": false,
          "strong": true
        },
        {
          "id": "b2_boss",
          "x": 7,
          "y": 2,
          "group": "mine_boss",
          "label": "黒鉄の大蛇・ヴォルグ",
          "roam": false,
          "isBoss": true,
          "clearText": "大蛇が倒れ、坑道に静けさが戻った。山道の西の落石も、大蛇が去って崩れたらしい。潮の香りの風が吹いてくる。"
        }
      ],
      "recLevel": 9,
      "entry": {
        "x": 2,
        "y": 11
      }
    },
    "harbor_town": {
      "id": "harbor_town",
      "name": "港町 セイラ",
      "typeLabel": "町",
      "safe": true,
      "width": 9,
      "height": 7,
      "recLevel": 11,
      "entry": {
        "x": 4,
        "y": 5
      },
      "rows": [
        "#########",
        "#.......#",
        "#.......#",
        "#.......#",
        "#.......#",
        "#.......#",
        "####=####"
      ],
      "portals": [
        {
          "x": 4,
          "y": 6,
          "toMap": "world",
          "toX": 9,
          "toY": 5,
          "label": "エルダ地方へ出る"
        }
      ],
      "npcs": [
        {
          "id": "sail_inn",
          "x": 2,
          "y": 2,
          "name": "宿屋「かもめ亭」",
          "icon": "inn",
          "kind": "inn",
          "cost": 45,
          "text": "「潮風で冷えただろう。魚のスープと、波の音がよく聞こえる部屋があるよ。45Gだ。」"
        },
        {
          "id": "sail_shop",
          "x": 4,
          "y": 2,
          "name": "港の武具店",
          "icon": "anvil",
          "kind": "shop",
          "stockWeapons": [
            "cutlass",
            "coral_spear",
            "anchor_axe",
            "pearl_staff",
            "harpoon_bow",
            "black_iron_sword",
            "lantern_staff"
          ],
          "stockItems": [
            "potion",
            "hi_potion",
            "mana_drop",
            "revive_leaf"
          ],
          "text": "「船乗りの道具は潮に強いが、壊れるときは一瞬さ。それがあんたらの流儀なんだろう？」"
        },
        {
          "id": "sail_harbormaster",
          "x": 6,
          "y": 2,
          "name": "港長マリエ",
          "icon": "npc",
          "kind": "talk",
          "text": "「東の潮騒の洞窟に、大鋏の主が棲みついてから船が出せないの。奥は暗くて、潮だまりには何かが潜んでいるわ。」"
        },
        {
          "id": "sail_fisher",
          "x": 2,
          "y": 4,
          "name": "老漁師ヨハン",
          "icon": "npc",
          "kind": "talk",
          "text": "「刀と銛、杖と弓……海の道具も、二つ使い切れば覚えることがあるらしい。わしの祖父がそう言っとった。」"
        }
      ],
      "chests": [
        {
          "id": "hs_chest_1",
          "x": 6,
          "y": 4,
          "rewardType": "item",
          "rewardId": "hi_potion",
          "qty": 2,
          "label": "上薬草の霊薬 x2"
        }
      ],
      "camps": [],
      "enemies": []
    },
    "sea_cave_1": {
      "id": "sea_cave_1",
      "name": "潮騒の洞窟 浅瀬",
      "typeLabel": "洞窟",
      "safe": false,
      "width": 15,
      "height": 13,
      "rows": [
        "###############",
        "#~~~..#...#..~#",
        "#~~...=.=.=...#",
        "#....==.=.==..#",
        "#.~~.=..=..=.~#",
        "=..=====.====.#",
        "#..~~...=...~~#",
        "#.....===.....#",
        "#.~~..=.=..~~.#",
        "#.....=.=.....#",
        "#..#..===..#..#",
        "#...........=.#",
        "############=##"
      ],
      "portals": [
        {
          "x": 0,
          "y": 5,
          "toMap": "world",
          "toX": 3,
          "toY": 11,
          "label": "潮風の海岸へ出る"
        },
        {
          "x": 12,
          "y": 12,
          "toMap": "sea_cave_2",
          "toX": 12,
          "toY": 11,
          "label": "潮騒の洞窟 深淵へ"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "sc1_chest_1",
          "x": 12,
          "y": 1,
          "rewardType": "weapon",
          "rewardId": "shell_dagger",
          "label": "貝刃の短剣"
        },
        {
          "id": "sc1_chest_2",
          "x": 1,
          "y": 3,
          "rewardType": "item",
          "rewardId": "mana_drop",
          "qty": 3,
          "label": "星露の小瓶 x3"
        },
        {
          "id": "sc1_chest_3",
          "x": 13,
          "y": 9,
          "rewardType": "gold",
          "amount": 400,
          "label": "400 G"
        }
      ],
      "camps": [
        {
          "id": "sc1_camp_1",
          "x": 1,
          "y": 11,
          "name": "潮だまりの焚き火"
        }
      ],
      "enemies": [
        {
          "id": "sc1_e1",
          "x": 3,
          "y": 9,
          "group": "sea_jelly",
          "label": "クラゲの群れ",
          "roam": true
        },
        {
          "id": "sc1_e2",
          "x": 9,
          "y": 3,
          "group": "sea_fish",
          "label": "半魚人とクラゲ",
          "roam": true
        },
        {
          "id": "sc1_e3",
          "x": 10,
          "y": 9,
          "group": "sea_ghost",
          "label": "彷徨う船乗り",
          "roam": true
        },
        {
          "id": "sc1_e4",
          "x": 7,
          "y": 7,
          "group": "sea_shell",
          "label": "貝殻の騎士たち",
          "roam": false,
          "strong": true
        }
      ],
      "recLevel": 11,
      "entry": {
        "x": 1,
        "y": 5
      }
    },
    "sea_cave_2": {
      "id": "sea_cave_2",
      "name": "潮騒の洞窟 深淵",
      "typeLabel": "洞窟",
      "safe": false,
      "dark": true,
      "width": 15,
      "height": 13,
      "rows": [
        "###############",
        "#~~~..===..~~~#",
        "#~~...===...~~#",
        "#~....=.=....~#",
        "#..#..=.=..#..#",
        "#..#.==.==.#..#",
        "#....=...=....#",
        "#~~..=...=..~~#",
        "#~~..=====..~~#",
        "#.....=.=.....#",
        "#.###.=.=.###.#",
        "#.....=.=.....#",
        "############=##"
      ],
      "portals": [
        {
          "x": 12,
          "y": 12,
          "toMap": "sea_cave_1",
          "toX": 12,
          "toY": 11,
          "label": "潮騒の洞窟 浅瀬へ戻る"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "sc2_chest_1",
          "x": 1,
          "y": 9,
          "rewardType": "item",
          "rewardId": "revive_leaf",
          "qty": 2,
          "label": "命の若葉 x2"
        },
        {
          "id": "sc2_chest_2",
          "x": 13,
          "y": 9,
          "rewardType": "item",
          "rewardId": "hi_potion",
          "qty": 3,
          "label": "上薬草の霊薬 x3"
        },
        {
          "id": "sc2_chest_3",
          "x": 5,
          "y": 1,
          "rewardType": "gold",
          "amount": 600,
          "label": "600 G"
        }
      ],
      "camps": [
        {
          "id": "sc2_camp_1",
          "x": 1,
          "y": 11,
          "name": "洞窟の灯"
        }
      ],
      "enemies": [
        {
          "id": "sc2_e1",
          "x": 3,
          "y": 6,
          "group": "deep_mix",
          "label": "半魚人と船乗り",
          "roam": true
        },
        {
          "id": "sc2_e2",
          "x": 11,
          "y": 6,
          "group": "sea_ghost",
          "label": "彷徨う船乗り",
          "roam": true
        },
        {
          "id": "sc2_e3",
          "x": 7,
          "y": 6,
          "group": "deep_eel",
          "label": "深みの大ウツボ",
          "roam": false,
          "strong": true
        },
        {
          "id": "sc2_boss",
          "x": 7,
          "y": 2,
          "group": "sea_boss",
          "label": "大鋏の主・カルキノス",
          "roam": false,
          "isBoss": true,
          "clearText": "大鋏の主が崩れ落ち、洞窟に穏やかな潮騒が戻った。港から、ふたたび船が出せるだろう。この先の旅路は、まだ霧の向こうにある。"
        }
      ],
      "recLevel": 13,
      "entry": {
        "x": 12,
        "y": 11
      }
    }
  };

  // 戦闘・成長の決まった数値（ゲーム本体と図鑑の両方がここを読む）
  const RULES = {
    favMult: 1.25,          // 得意武器の威力と、壊したときの強化の倍率
    unarmedRate: 0.8,       // 素手の攻撃力（力に対する割合）
    critRate: 0.08,         // 会心の確率
    critMult: 1.5,          // 会心の倍率
    fleeRate: 0.65,         // 逃げられる確率
    itemDropRate: 0.28,     // 武器を落とさなかったとき、道具を落とす確率
    defFactor: 0.45,        // 物理攻撃で敵の守りが効く割合
    pierceDefFactor: 0.15,  // 守りを貫く技
    hybridDefFactor: 0.3,   // 力と魔力の技
    magicDefFactor: 0.25,   // 魔法
    takenDefFactor: 0.55,   // 敵の攻撃で、こちらの守りが効く割合
    innBattles: 5,          // 宿屋に泊まったあと、効果が続く戦闘の回数
    innStatMult: 1.1,       // 宿屋の効果: 攻撃・魔力・守りの倍率
    innRewardMult: 1.5      // 宿屋の効果: 経験値とお金の倍率
  };

  // 次の目的: 上から順に見て、まだ満たしていない最初のものを出す
  // visit: その場所に入ったことがあるか / boss: その印のボスを倒したか
  const OBJECTIVES = [
    { zone: 'meadow', text: '村を出て、エルダ草原を歩いてみよう' },
    { zone: 'forest', text: '草原を東へ抜けて、霧の深森へ' },
    { visit: 'shrine', text: '霧の深森の北東にある古祠を目指そう' },
    { boss: 's_boss', text: '古祠の奥にいる巨像を倒そう' },
    { zone: 'mountain', text: '森の北の石門を抜けて、ガルナ山道へ' },
    { visit: 'mine_town', text: '山道にある鉱夫の町ガルナへ' },
    { visit: 'mine_b1', text: '山道の東にある古坑道へ入ろう' },
    { visit: 'mine_b2', text: '古坑道の奥へ進もう' },
    { boss: 'b2_boss', text: '最深部にいる黒鉄の大蛇を倒そう' },
    { zone: 'coast', text: '山道の西の落石の跡を抜けて、海岸へ' },
    { visit: 'harbor_town', text: '海岸にある港町セイラへ' },
    { visit: 'sea_cave_1', text: '海岸の南西にある潮騒の洞窟へ' },
    { visit: 'sea_cave_2', text: '洞窟の奥、灯りの届かない深淵へ' },
    { boss: 'sc2_boss', text: '深淵にいる大鋏の主を倒そう' },
    { text: '武器を壊して、上位の記憶を集めよう' }
  ];

  window.GameData = {
    RULES,
    OBJECTIVES,
    KIND_LABELS,
    WEAPONS,
    ITEMS,
    SKILLS,
    COMBOS,
    CHARACTER_DEFS,
    ENEMIES,
    ENCOUNTER_GROUPS,
    MAPS
  };
})();
