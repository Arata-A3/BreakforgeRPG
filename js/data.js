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
      atk: 5, matk: 0, maxDur: 10, price: 45, shatterMult: 1.7,
      breakBonus: { atk: 2, maxHp: 2 },
      learnSkill: null, learnTrait: null,
      desc: '誰かが旅の途中で手放した古びた剣。脆いが、握り心地だけは確かで基礎を思い出させてくれる。'
    },
    iron_sword: {
      id: 'iron_sword', name: '鉄の長剣', kind: 'sword', icon: 'sword',
      atk: 9, matk: 0, maxDur: 20, price: 130, shatterMult: 1.7,
      breakBonus: { atk: 2, maxHp: 4 },
      learnSkill: 'slash_gale', learnTrait: null,
      desc: '王道ともいえる鍛鉄の剣。使い切った先に、風を切る踏み込みの記憶が残る。'
    },
    guardian_blade: {
      id: 'guardian_blade', name: '守人の盾剣', kind: 'sword', icon: 'shield',
      atk: 7, matk: 0, maxDur: 16, price: 145, shatterMult: 1.6,
      breakBonus: { def: 2, maxHp: 6 },
      learnSkill: 'guard_stance', learnTrait: null,
      desc: '鍔が盾のように広い護衛用の剣。折れる瞬間まで主を守り抜き、身構える術を教える。'
    },
    woodcut_axe: {
      id: 'woodcut_axe', name: '木こりの大斧', kind: 'axe', icon: 'axe',
      atk: 11, matk: 0, maxDur: 12, price: 135, shatterMult: 1.85,
      breakBonus: { atk: 4 },
      learnSkill: 'helm_splitter', learnTrait: null,
      desc: '大木を倒すための無骨な刃。振るうたびに腕力がつき、鎧ごと叩き割る感覚が刻まれる。'
    },
    berserk_axe: {
      id: 'berserk_axe', name: '荒くれの戦斧', kind: 'axe', icon: 'axe',
      atk: 15, matk: 0, maxDur: 10, price: 270, shatterMult: 2.2,
      breakBonus: { atk: 4, spd: 2 },
      learnSkill: 'whirlwind', learnTrait: null,
      desc: '荒々しい弧を描く戦斧。砕け散る一撃が凄まじく、周囲を薙ぎ払う技を残す。'
    },
    hunter_spear: {
      id: 'hunter_spear', name: '狩人の長槍', kind: 'spear', icon: 'spear',
      atk: 9, matk: 0, maxDur: 18, price: 165, shatterMult: 1.75,
      breakBonus: { atk: 2, spd: 2 },
      learnSkill: 'pierce_thrust', learnTrait: null,
      desc: '獣の急所を射抜く細い穂先。間合いを見切る目と鋭い突きが身に付く。'
    },
    knight_lance: {
      id: 'knight_lance', name: '古騎士の槍', kind: 'spear', icon: 'spear',
      atk: 12, matk: 0, maxDur: 20, price: 315, shatterMult: 1.7,
      breakBonus: { def: 2, atk: 2, maxHp: 6 },
      learnSkill: 'iron_bulwark', learnTrait: null,
      desc: 'かつて森の関所を守った騎士の遺品。折れてなお仲間を護る陣形の記憶を伝える。'
    },
    oak_staff: {
      id: 'oak_staff', name: '楢の旅杖', kind: 'staff', icon: 'staff',
      atk: 4, matk: 7, maxDur: 14, price: 105, shatterMult: 1.6,
      breakBonus: { matk: 2, maxMp: 4 },
      learnSkill: 'fire_bolt', learnTrait: null,
      desc: '魔力の通りが良い老木の杖。枯れ折れるとき、小さな火花の呪文を心に灯す。'
    },
    sunlight_staff: {
      id: 'sunlight_staff', name: '木漏れ日の杖', kind: 'staff', icon: 'staff',
      atk: 3, matk: 8, maxDur: 12, price: 195, shatterMult: 1.6,
      breakBonus: { matk: 2, maxMp: 6 },
      learnSkill: 'healing_light', learnTrait: null,
      desc: '朝の露を含んだ白木の杖。砕ける代わりに、傷を癒す柔らかな祈りを授ける。'
    },
    ember_rod: {
      id: 'ember_rod', name: '火種の魔杖', kind: 'staff', icon: 'staff',
      atk: 4, matk: 12, maxDur: 10, price: 330, shatterMult: 1.9,
      breakBonus: { matk: 4, maxMp: 4 },
      learnSkill: 'crimson_flare', learnTrait: null,
      desc: '先端に消えない熾火を抱えた杖。尽きる瞬間の熱が、敵を焼く炎の術へと変わる。'
    },
    thief_dagger: {
      id: 'thief_dagger', name: '影縫いの短剣', kind: 'dagger', icon: 'dagger',
      atk: 6, matk: 0, maxDur: 10, price: 115, shatterMult: 1.75,
      breakBonus: { spd: 4 },
      learnSkill: 'twin_fang', learnTrait: null,
      desc: '軽く取り回しやすい暗器。素早い連撃の間合いを身体が覚える。'
    },
    crystal_dagger: {
      id: 'crystal_dagger', name: '玻璃の短剣', kind: 'dagger', icon: 'dagger',
      atk: 11, matk: 4, maxDur: 6, price: 0, shatterMult: 2.35,
      breakBonus: { atk: 2, matk: 2, spd: 2 },
      learnSkill: null,
      learnTrait: { id: 'trait_shatter', name: '砕撃の極み', desc: '砕撃のダメージがさらに25%増加' },
      desc: '透き通る鉱石から削り出された刃。三度振れば砕けるが、壊れる刹那の美しさが力を引き出す。'
    },
    yew_bow: {
      id: 'yew_bow', name: 'イチイの狩弓', kind: 'bow', icon: 'bow',
      atk: 9, matk: 0, maxDur: 16, price: 175, shatterMult: 1.7,
      breakBonus: { spd: 2, atk: 2 },
      learnSkill: 'aimed_shot', learnTrait: null,
      desc: 'しなやかな枝を張った弓。弦が切れる頃には、風を読む鋭さが宿る。'
    },
    forge_hammer: {
      id: 'forge_hammer', name: '古鍛冶の槌', kind: 'axe', icon: 'anvil',
      atk: 16, matk: 0, maxDur: 24, price: 0, shatterMult: 2.1,
      breakBonus: { atk: 4, def: 2, maxHp: 8 },
      learnSkill: 'earth_breaker',
      learnTrait: { id: 'trait_smith', name: '鍛冶の魂', desc: '武器を壊した際の能力上昇が追加で+1' },
      desc: '古代の鍛冶師が星鉄を打ったとされる槌。使い尽くした者へ、あらゆる武器の記憶を継ぐ力を与える。'
    },
    miner_pick: {
      id: 'miner_pick', name: '坑夫のつるはし', kind: 'axe', icon: 'pick',
      atk: 16, matk: 0, maxDur: 16, price: 360, shatterMult: 1.9,
      breakBonus: { atk: 4, def: 2 },
      learnSkill: 'rock_crush', learnTrait: null,
      desc: '岩盤を穿ち続けた重いつるはし。刃が欠けるたびに、硬いものの割り方を腕が覚えていく。'
    },
    black_iron_sword: {
      id: 'black_iron_sword', name: '黒鉄の剣', kind: 'sword', icon: 'sword',
      atk: 18, matk: 0, maxDur: 24, price: 540, shatterMult: 1.8,
      breakBonus: { atk: 4, maxHp: 8 },
      learnSkill: 'cross_slash', learnTrait: null,
      desc: 'ガルナの鉱石で鍛えた黒い刀身。重く粘り強いが、最後は澄んだ音を立てて折れる。'
    },
    starsteel_spear: {
      id: 'starsteel_spear', name: '星鉄の槍', kind: 'spear', icon: 'spear',
      atk: 19, matk: 0, maxDur: 20, price: 600, shatterMult: 1.8,
      breakBonus: { atk: 2, spd: 4 },
      learnSkill: null,
      learnTrait: { id: 'trait_first_strike', name: '先駆け', desc: '行動の順番を決めるとき、素早さが5高いものとして扱われる' },
      desc: '坑道の奥で見つかった星の欠片を穂先にした槍。折れる瞬間、誰よりも先に踏み出す感覚が残る。'
    },
    lantern_staff: {
      id: 'lantern_staff', name: '灯火の杖', kind: 'staff', icon: 'staff',
      atk: 5, matk: 17, maxDur: 16, price: 570, shatterMult: 1.8,
      breakBonus: { matk: 4, maxMp: 6 },
      learnSkill: 'thunder_chain', learnTrait: null,
      desc: '坑夫の道を照らしてきたランタン付きの杖。燃え尽きる光が、走る雷の術に変わる。'
    },
    prayer_staff: {
      id: 'prayer_staff', name: '祈りの錫杖', kind: 'staff', icon: 'staff',
      atk: 4, matk: 14, maxDur: 12, price: 0, shatterMult: 1.6,
      breakBonus: { matk: 2, maxMp: 8, maxHp: 4 },
      learnSkill: 'revive_prayer', learnTrait: null,
      desc: '落盤で倒れた坑夫たちを弔ってきた錫杖。鈴の音が、倒れた仲間を呼び戻す祈りを教える。'
    },
    mithril_bow: {
      id: 'mithril_bow', name: '魔銀の弓', kind: 'bow', icon: 'bow',
      atk: 20, matk: 3, maxDur: 18, price: 0, shatterMult: 1.9,
      breakBonus: { atk: 2, spd: 4 },
      learnSkill: 'arrow_rain', learnTrait: null,
      desc: '鉱石ゴーレムの胸に埋まっていた魔銀で張られた弓。めったに手に入らない。'
    },
    volg_fang: {
      id: 'volg_fang', name: '大蛇の黒牙', kind: 'dagger', icon: 'dagger',
      atk: 26, matk: 6, maxDur: 8, price: 0, shatterMult: 2.6,
      breakBonus: { atk: 4, spd: 4, maxHp: 10 },
      learnSkill: null,
      learnTrait: { id: 'trait_fang', name: '蛇の眼', desc: '会心の一撃が出る確率が15%上がる' },
      desc: '坑道の主の牙。四度振るえば砕けるが、その一瞬は何よりも鋭い。'
    },
    cutlass: {
      id: 'cutlass', name: '船乗りの曲刀', kind: 'sword', icon: 'sword',
      atk: 24, matk: 0, maxDur: 18, price: 780, shatterMult: 1.8,
      breakBonus: { atk: 4, spd: 2 },
      learnSkill: 'wave_slash', learnTrait: null,
      desc: '甲板で振るうために反りを深くした刀。折れるとき、寄せては返す波の太刀筋を残す。'
    },
    coral_spear: {
      id: 'coral_spear', name: '珊瑚の銛', kind: 'spear', icon: 'spear',
      atk: 26, matk: 0, maxDur: 20, price: 840, shatterMult: 1.8,
      breakBonus: { atk: 4, def: 2 },
      learnSkill: 'tide_thrust', learnTrait: null,
      desc: '赤い珊瑚を穂先にした漁師の銛。潮の満ち引きに合わせた突きが身に付く。'
    },
    anchor_axe: {
      id: 'anchor_axe', name: '錨の大斧', kind: 'axe', icon: 'axe',
      atk: 32, matk: 0, maxDur: 12, price: 900, shatterMult: 2.4,
      breakBonus: { atk: 6, maxHp: 10 },
      learnSkill: 'anchor_drop', learnTrait: null,
      desc: '古い錨を打ち直した大斧。重すぎてすぐ傷むが、砕ける一撃は船ごと沈めるほど。'
    },
    pearl_staff: {
      id: 'pearl_staff', name: '真珠の杖', kind: 'staff', icon: 'staff',
      atk: 6, matk: 24, maxDur: 16, price: 870, shatterMult: 1.8,
      breakBonus: { matk: 4, maxMp: 8 },
      learnSkill: 'tidal_wave', learnTrait: null,
      desc: '大粒の真珠をはめた杖。割れた真珠から、海そのものを呼ぶ術がこぼれ出る。'
    },
    harpoon_bow: {
      id: 'harpoon_bow', name: '銛打ちの弓', kind: 'bow', icon: 'bow',
      atk: 27, matk: 0, maxDur: 18, price: 810, shatterMult: 1.9,
      breakBonus: { atk: 2, spd: 4 },
      learnSkill: 'harpoon_volley', learnTrait: null,
      desc: '小さな銛を矢の代わりに放つ、港の狩人の弓。続けざまに放つ手さばきが残る。'
    },
    shell_dagger: {
      id: 'shell_dagger', name: '貝刃の短剣', kind: 'dagger', icon: 'dagger',
      atk: 22, matk: 6, maxDur: 10, price: 0, shatterMult: 2.3,
      breakBonus: { spd: 4, def: 2, maxHp: 6 },
      learnSkill: null,
      learnTrait: { id: 'trait_regen', name: '潮騒の息吹', desc: '戦闘中、毎ラウンドの初めにHPが最大の5%回復する' },
      desc: '貝殻の騎士が持っていた薄い刃。砕けると、波の音のような静かな力が体に満ちる。'
    },
    karkinos_claw: {
      id: 'karkinos_claw', name: '大鋏', kind: 'axe', icon: 'axe',
      atk: 38, matk: 0, maxDur: 10, price: 0, shatterMult: 2.6,
      breakBonus: { atk: 6, def: 4, maxHp: 12 },
      learnSkill: 'crushing_claw', learnTrait: null,
      desc: '洞窟の主の片方の鋏。握りにくいが、どんな殻も挟み砕く。'
    },
    // ---- 白霜の雪原 ----
    frost_sword: {
      id: 'frost_sword', name: '霜の剣', kind: 'sword', icon: 'sword',
      atk: 31, matk: 0, maxDur: 18, price: 1170, shatterMult: 1.8,
      breakBonus: { atk: 4, spd: 2 },
      learnSkill: 'frost_edge', learnTrait: null,
      desc: '刃に霜の模様が浮かぶ雪国の剣。砕けるとき、凍った月のように冴えた太刀筋を残す。'
    },
    ice_halberd: {
      id: 'ice_halberd', name: '氷柱の矛', kind: 'spear', icon: 'spear',
      atk: 34, matk: 0, maxDur: 20, price: 1260, shatterMult: 1.8,
      breakBonus: { atk: 4, def: 2 },
      learnSkill: 'icicle_lance', learnTrait: null,
      desc: '軒先の大つららを打ち固めた矛。折れた先から、守りを貫く鋭い突きが身に付く。'
    },
    glacier_axe: {
      id: 'glacier_axe', name: '氷河の大斧', kind: 'axe', icon: 'axe',
      atk: 42, matk: 0, maxDur: 12, price: 1350, shatterMult: 2.4,
      breakBonus: { atk: 6, maxHp: 12 },
      learnSkill: 'avalanche', learnTrait: null,
      desc: '氷河から切り出した青い刃の大斧。重く脆いが、砕ける一撃は雪崩のように全てを呑む。'
    },
    aurora_staff: {
      id: 'aurora_staff', name: '極光の杖', kind: 'staff', icon: 'staff',
      atk: 7, matk: 32, maxDur: 16, price: 1300, shatterMult: 1.8,
      breakBonus: { matk: 4, maxMp: 10 },
      learnSkill: 'blizzard', learnTrait: null,
      desc: '夜空の光の帯を閉じ込めたという杖。割れると、吹雪を呼ぶ術がこぼれ落ちる。'
    },
    snowowl_bow: {
      id: 'snowowl_bow', name: '雪梟の弓', kind: 'bow', icon: 'bow',
      atk: 35, matk: 0, maxDur: 18, price: 1220, shatterMult: 1.9,
      breakBonus: { atk: 2, spd: 4 },
      learnSkill: 'owl_volley', learnTrait: null,
      desc: '白い梟の羽根を矢羽にした弓。音もなく三本の矢を続けて放つ手さばきが残る。'
    },
    frost_dagger: {
      id: 'frost_dagger', name: '氷晶の短剣', kind: 'dagger', icon: 'dagger',
      atk: 30, matk: 8, maxDur: 10, price: 0, shatterMult: 2.3,
      breakBonus: { def: 4, maxHp: 10 },
      learnSkill: null,
      learnTrait: { id: 'trait_frostguard', name: '霜の衣', desc: '魔物から受けるダメージが4減る' },
      desc: '氷像の番兵の胸から欠け落ちた氷の結晶。砕けると、薄い霜が体を守るようになる。'
    },
    hearth_staff: {
      id: 'hearth_staff', name: '炉火の杖', kind: 'staff', icon: 'staff',
      atk: 6, matk: 28, maxDur: 14, price: 0, shatterMult: 1.7,
      breakBonus: { matk: 2, maxMp: 10, maxHp: 8 },
      learnSkill: 'warm_hearth', learnTrait: null,
      desc: '雪男が大事に抱えていた、火の消えない杖。燃え尽きると、仲間を温める灯の術が残る。'
    },
    frost_fang: {
      id: 'frost_fang', name: '氷竜の牙', kind: 'dagger', icon: 'dagger',
      atk: 40, matk: 14, maxDur: 8, price: 0, shatterMult: 2.6,
      breakBonus: { atk: 4, matk: 4, spd: 4, maxHp: 12 },
      learnSkill: 'glacial_breath', learnTrait: null,
      desc: '氷穴の主の牙。四度振るえば砕けるが、竜の吐く凍える息を覚えさせる。'
    },
    // ---- 黄昏の荒野・魔王城 ----
    dusk_blade: {
      id: 'dusk_blade', name: '黄昏の剣', kind: 'sword', icon: 'sword',
      atk: 40, matk: 10, maxDur: 18, price: 1740, shatterMult: 1.8,
      breakBonus: { atk: 4, matk: 2, spd: 2 },
      learnSkill: 'eclipse_slash', learnTrait: null,
      desc: '夕暮れの色に鍛えられた剣。砕ける瞬間、光と影を一度に振るう技を残す。'
    },
    abyss_lance: {
      id: 'abyss_lance', name: '深淵の槍', kind: 'spear', icon: 'spear',
      atk: 44, matk: 0, maxDur: 20, price: 1860, shatterMult: 1.8,
      breakBonus: { atk: 4, def: 4 },
      learnSkill: 'abyss_thrust', learnTrait: null,
      desc: '底の見えない黒い穂先の槍。折れた先から、どんな守りも突き抜ける感覚が残る。'
    },
    ruin_axe: {
      id: 'ruin_axe', name: '滅びの戦斧', kind: 'axe', icon: 'axe',
      atk: 54, matk: 0, maxDur: 10, price: 2010, shatterMult: 2.5,
      breakBonus: { atk: 6, maxHp: 16 },
      learnSkill: 'ruin_crash', learnTrait: null,
      desc: '滅んだ国の城門を割ったという戦斧。五度で砕けるが、その一撃は何もかもを崩す。'
    },
    star_staff: {
      id: 'star_staff', name: '星詠みの杖', kind: 'staff', icon: 'staff',
      atk: 8, matk: 40, maxDur: 16, price: 1950, shatterMult: 1.8,
      breakBonus: { matk: 6, maxMp: 10 },
      learnSkill: 'meteor', learnTrait: null,
      desc: '星の巡りを読むための杖。割れた先から、星を降らせる術がこぼれ出る。'
    },
    shadow_bow: {
      id: 'shadow_bow', name: '影喰いの弓', kind: 'bow', icon: 'bow',
      atk: 45, matk: 0, maxDur: 18, price: 1800, shatterMult: 1.9,
      breakBonus: { atk: 2, spd: 6 },
      learnSkill: 'shadow_storm', learnTrait: null,
      desc: '影を矢にして放つという黒い弓。砕けると、敵全体へ二度ずつ射かける手さばきが残る。'
    },
    soul_dagger: {
      id: 'soul_dagger', name: '魂喰らいの短剣', kind: 'dagger', icon: 'dagger',
      atk: 38, matk: 10, maxDur: 10, price: 0, shatterMult: 2.4,
      breakBonus: { atk: 4, spd: 4, maxHp: 10 },
      learnSkill: null,
      learnTrait: { id: 'trait_last_stand', name: '背水', desc: 'HPが最大の3割以下のとき、武器と技で与えるダメージが1.3倍になる' },
      desc: '影の騎士が隠し持っていた細い刃。砕けると、追い詰められるほど強くなる心が残る。'
    },
    demon_blade: {
      id: 'demon_blade', name: '魔王の剣', kind: 'sword', icon: 'sword',
      atk: 60, matk: 20, maxDur: 12, price: 0, shatterMult: 2.6,
      breakBonus: { atk: 6, matk: 4, def: 4, maxHp: 20 },
      learnSkill: 'oblivion', learnTrait: null,
      desc: '魔王が握っていた漆黒の剣。六度振るえば砕け、すべてを終わらせる一閃を残す。'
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
    },
    elixir: {
      id: 'elixir', name: '霊樹の雫', price: 270,
      kind: 'heal_hp', power: 160,
      desc: '仲間1人のHPを160回復する。'
    },
    moon_drop: {
      id: 'moon_drop', name: '月露の大瓶', price: 190,
      kind: 'heal_mp', power: 35,
      desc: '仲間1人のMPを35回復する。'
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
    },
    // ---- 雪原・魔王城の技 ----
    frost_edge: {
      id: 'frost_edge', name: '霜月斬り', mp: 9, target: 'enemy', type: 'phys_crit',
      power: 1.9, critBonus: 0.3, usesDurability: true,
      desc: '冴えた月のような一太刀。会心の一撃になりやすい（耐久-1）。'
    },
    icicle_lance: {
      id: 'icicle_lance', name: '氷柱突き', mp: 9, target: 'enemy', type: 'phys_pierce',
      power: 2.2, usesDurability: true,
      desc: '氷柱のように鋭く、守りを貫く突きを放つ（耐久-1）。'
    },
    avalanche: {
      id: 'avalanche', name: '雪崩落とし', mp: 13, target: 'all_enemies', type: 'phys_pierce',
      power: 1.4, usesDurability: true,
      desc: '雪崩のように振り下ろし、守りを貫いて敵全体を叩く（耐久-1）。'
    },
    blizzard: {
      id: 'blizzard', name: '吹雪', mp: 14, target: 'all_enemies', type: 'magic',
      power: 2.0, flat: 18, usesDurability: false,
      desc: '激しい吹雪を呼び、敵全体に魔法ダメージを与える。'
    },
    owl_volley: {
      id: 'owl_volley', name: '梟の三射', mp: 11, target: 'enemy', type: 'phys_multi',
      hits: 3, power: 0.95, usesDurability: true,
      desc: '音もなく三本の矢を続けて放つ（耐久-1）。'
    },
    warm_hearth: {
      id: 'warm_hearth', name: '炉端の灯', mp: 15, target: 'all_allies', type: 'heal_all',
      power: 1.3, flat: 24, usesDurability: false,
      desc: '炉の火のような温かな光で、立っている味方全員のHPを回復する。'
    },
    glacial_breath: {
      id: 'glacial_breath', name: '氷竜の息', mp: 16, target: 'all_enemies', type: 'hybrid',
      power: 1.05, usesDurability: true,
      desc: '竜の凍える息を吐く。力と魔力の両方が威力になり、敵全体に届く（耐久-1）。'
    },
    eclipse_slash: {
      id: 'eclipse_slash', name: '月蝕斬り', mp: 15, target: 'all_enemies', type: 'hybrid',
      power: 1.0, usesDurability: true,
      desc: '光と影を一度に振るう。力と魔力の両方が威力になり、敵全体を斬る（耐久-1）。'
    },
    abyss_thrust: {
      id: 'abyss_thrust', name: '深淵突き', mp: 13, target: 'enemy', type: 'phys_pierce',
      power: 2.6, critBonus: 0.15, usesDurability: true,
      desc: '底なしの闇のように深く突く。守りを貫き、会心も出やすい（耐久-1）。'
    },
    ruin_crash: {
      id: 'ruin_crash', name: '滅砕', mp: 16, target: 'enemy', type: 'phys_pierce',
      power: 3.2, usesDurability: true,
      desc: '城門すら崩す、守りを貫く渾身の一撃（耐久-1）。'
    },
    meteor: {
      id: 'meteor', name: '流星', mp: 19, target: 'all_enemies', type: 'magic',
      power: 2.3, flat: 26, usesDurability: false,
      desc: '星を降らせ、敵全体に大きな魔法ダメージを与える。'
    },
    shadow_storm: {
      id: 'shadow_storm', name: '影の驟雨', mp: 14, target: 'all_enemies', type: 'phys_multi',
      hits: 2, power: 0.8, usesDurability: true,
      desc: '影の矢を降らせ、敵全体に2回ずつ攻撃する（耐久-1）。'
    },
    oblivion: {
      id: 'oblivion', name: '終焉の一閃', mp: 22, target: 'all_enemies', type: 'phys_pierce',
      power: 2.0, usesDurability: true,
      desc: 'すべてを終わらせる一閃。守りを貫いて敵全体を斬る（耐久-1）。'
    },
    frozen_cross: {
      id: 'frozen_cross', name: '凍十字', mp: 14, target: 'enemy', type: 'phys_multi',
      hits: 2, power: 1.35, critBonus: 0.1, usesDurability: true,
      desc: '剣と矛で十字に斬り裂く2回攻撃。会心も少し出やすい（耐久-1）。'
    },
    twilight_lance: {
      id: 'twilight_lance', name: '黄昏の槍撃', mp: 16, target: 'enemy', type: 'hybrid',
      power: 1.8, usesDurability: true,
      desc: '剣の光と槍の闇を重ねた突き。力と魔力の両方が大きな威力になる（耐久-1）。'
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
    },
    { id: 'c_frozen_cross', weapons: ['frost_sword', 'ice_halberd'], skill: 'frozen_cross' },
    {
      id: 'c_aurora', weapons: ['aurora_staff', 'snowowl_bow'],
      trait: { id: 'trait_aurora', name: '極光', desc: '戦闘中、毎ラウンドの初めにHPが最大の3%、MPが1回復する' }
    },
    { id: 'c_twilight', weapons: ['dusk_blade', 'abyss_lance'], skill: 'twilight_lance' },
    {
      id: 'c_starfall', weapons: ['star_staff', 'shadow_bow'],
      trait: { id: 'trait_starfall', name: '星の加護', desc: '魔法の技で与えるダメージが15%上がる' }
    }
  ];

  const CHARACTER_DEFS = {
    hero: {
      id: 'hero', name: 'アイラ', role: '旅の剣士',
      favKinds: ['sword'],
      favDesc: '剣（威力・破壊ボーナス2倍）',
      base: { maxHp: 34, maxMp: 12, atk: 8, matk: 4, def: 4, spd: 8 },
      growth: { maxHp: 6, maxMp: 2, atk: 2, matk: 1, def: 1, spd: 1 },
      startWeapon: 'rusty_sword',
      joinText: '小さな鍛冶炉の残り火を胸に、未知の地へと旅立つ少女。'
    },
    gard: {
      id: 'gard', name: 'グレタ', role: '森番の重戦士',
      favKinds: ['axe', 'spear'],
      favDesc: '斧・槍（威力・破壊ボーナス2倍）',
      base: { maxHp: 44, maxMp: 8, atk: 11, matk: 2, def: 6, spd: 5 },
      growth: { maxHp: 8, maxMp: 1, atk: 3, matk: 0, def: 2, spd: 1 },
      startWeapon: 'woodcut_axe',
      joinText: 'かつて森を守っていた力自慢の女戦士。重い一撃と頑健な体が持ち味。'
    },
    lila: {
      id: 'lila', name: 'リラ', role: '森の魔導士',
      favKinds: ['staff'],
      favDesc: '杖（魔法威力・破壊ボーナス2倍）',
      base: { maxHp: 28, maxMp: 22, atk: 4, matk: 11, def: 3, spd: 7 },
      growth: { maxHp: 4, maxMp: 4, atk: 1, matk: 3, def: 1, spd: 1 },
      startWeapon: 'oak_staff',
      joinText: '霧の森で薬草と星詠みを研究する少女。だが斧を持たせても案外振るえる。'
    },
    seth: {
      id: 'seth', name: 'ネル', role: '遺跡の斥候',
      favKinds: ['dagger', 'bow'],
      favDesc: '短剣・弓（威力・破壊ボーナス2倍）',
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
    },
    // ---- 白霜の雪原・氷穴（目安 Lv.15〜19） ----
    snow_wolf: {
      id: 'snow_wolf', name: '雪原の白狼', art: 'wolf',
      maxHp: 470, atk: 74, def: 14, spd: 17, exp: 175, gold: 170,
      dropWeapon: 'snowowl_bow', dropRate: 0.08, dropItem: 'hi_potion'
    },
    frost_wisp: {
      id: 'frost_wisp', name: '氷の精', art: 'wisp',
      maxHp: 420, atk: 70, def: 12, spd: 15, exp: 165, gold: 175,
      dropWeapon: null, dropRate: 0, dropItem: 'mana_drop'
    },
    yeti: {
      id: 'yeti', name: '雪男', art: 'yeti',
      maxHp: 640, atk: 84, def: 20, spd: 8, exp: 210, gold: 200,
      dropWeapon: 'hearth_staff', dropRate: 0.08, dropItem: 'hi_potion'
    },
    ice_sentinel: {
      id: 'ice_sentinel', name: '氷像の番兵', art: 'golem',
      maxHp: 1250, atk: 100, def: 26, spd: 6, exp: 380, gold: 360,
      dropWeapon: 'frost_dagger', dropRate: 0.08, dropItem: 'revive_leaf'
    },
    frost_drake: {
      id: 'frost_drake', name: '若い氷竜', art: 'dragon',
      maxHp: 560, atk: 88, def: 22, spd: 13, exp: 230, gold: 230,
      dropWeapon: 'glacier_axe', dropRate: 0.08, dropItem: 'elixir'
    },
    frost_giant: {
      id: 'frost_giant', name: '霜の巨人', art: 'yeti',
      maxHp: 1500, atk: 108, def: 24, spd: 7, exp: 440, gold: 420,
      dropWeapon: 'frost_dagger', dropRate: 0.08, dropItem: 'elixir'
    },
    boss_frosbel: {
      id: 'boss_frosbel', name: '氷牙の竜・フロスベル', art: 'dragon', isBoss: true, actions: 2,
      maxHp: 2900, atk: 74, def: 26, spd: 12, exp: 2000, gold: 2400,
      dropWeapon: 'frost_fang', dropRate: 1.0, dropItem: null
    },
    // ---- 黄昏の荒野・魔王城（目安 Lv.20〜25） ----
    imp: {
      id: 'imp', name: '黄昏の小鬼', art: 'goblin',
      maxHp: 600, atk: 92, def: 18, spd: 18, exp: 270, gold: 270,
      dropWeapon: null, dropRate: 0, dropItem: 'moon_drop'
    },
    wraith: {
      id: 'wraith', name: '荒野の怨霊', art: 'wisp',
      maxHp: 650, atk: 98, def: 16, spd: 16, exp: 285, gold: 290,
      dropWeapon: 'star_staff', dropRate: 0.06, dropItem: 'mana_drop'
    },
    shade_knight: {
      id: 'shade_knight', name: '影の騎士', art: 'knight',
      maxHp: 760, atk: 100, def: 30, spd: 10, exp: 300, gold: 280,
      dropWeapon: 'soul_dagger', dropRate: 0.08, dropItem: 'elixir'
    },
    gargoyle: {
      id: 'gargoyle', name: '城壁の魔像', art: 'golem',
      maxHp: 900, atk: 104, def: 34, spd: 8, exp: 330, gold: 300,
      dropWeapon: 'ruin_axe', dropRate: 0.06, dropItem: 'hi_potion'
    },
    abyss_captain: {
      id: 'abyss_captain', name: '深淵の騎士団長', art: 'knight',
      maxHp: 2200, atk: 124, def: 34, spd: 11, exp: 600, gold: 560,
      dropWeapon: 'abyss_lance', dropRate: 0.1, dropItem: 'revive_leaf'
    },
    bone_dragon: {
      id: 'bone_dragon', name: '屍竜', art: 'dragon',
      maxHp: 2600, atk: 128, def: 30, spd: 12, exp: 700, gold: 650,
      dropWeapon: 'shadow_bow', dropRate: 0.1, dropItem: 'elixir'
    },
    boss_noctis: {
      id: 'boss_noctis', name: '魔王ノクス', art: 'demon', isBoss: true, actions: 2,
      maxHp: 4800, atk: 98, def: 34, spd: 14, exp: 5000, gold: 6000,
      dropWeapon: 'demon_blade', dropRate: 1.0, dropItem: null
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
    sea_boss: ['boss_karkinos'],
    snow_wolves: ['snow_wolf', 'snow_wolf'],
    snow_wisp: ['frost_wisp', 'snow_wolf'],
    snow_yeti: ['yeti', 'frost_wisp'],
    snow_sentinel: ['ice_sentinel', 'frost_wisp'],
    ice_mix: ['yeti', 'frost_drake'],
    ice_drakes: ['frost_drake', 'frost_drake'],
    ice_giant: ['frost_giant', 'frost_drake'],
    ice_boss: ['boss_frosbel'],
    dusk_imps: ['imp', 'imp', 'imp'],
    dusk_wraith: ['wraith', 'imp'],
    dusk_knights: ['shade_knight', 'wraith'],
    dusk_captain: ['abyss_captain', 'shade_knight'],
    castle_guard: ['gargoyle', 'shade_knight'],
    castle_mix: ['gargoyle', 'wraith', 'imp'],
    castle_dragon: ['bone_dragon', 'gargoyle'],
    castle_boss: ['boss_noctis']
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
      "width": 12,
      "height": 9,
      "recLevel": 1,
      "entry": {
        "x": 6,
        "y": 7
      },
      "rows": [
        "TTTTT~~TTTTT",
        "TTT#..~~.#TT",
        "T#........#T",
        "T#........#T",
        "TT........TT",
        "T~~.......TT",
        "T~~...=...TT",
        "TTT...=..TTT",
        "TTTTTT=TTTTT"
      ],
      "portals": [
        {
          "x": 6,
          "y": 8,
          "toMap": "world",
          "toX": 6,
          "toY": 23,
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
          "x": 6,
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
          "x": 9,
          "y": 2,
          "name": "村長バルド",
          "icon": "npc",
          "kind": "talk",
          "text": "「東の草原を越えた先の霧森に、古い祠がある。かつての鍛冶の記憶を封じた巨像が暴れておるそうじゃ。」"
        },
        {
          "id": "join_gard",
          "x": 3,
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
          "x": 8,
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
      "width": 60,
      "height": 30,
      "recLevel": 1,
      "entry": {
        "x": 6,
        "y": 23
      },
      "rows": [
        "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
        "~~~~~~~~~~::::::~~~~~##~.......##.###...##........TTTT~~~~~~",
        "~:~~~~~~~::....::::::##......##...###..##.........TTTTT~~#~~",
        "~:~~~~~~::...........#.#...##...###.=..#......T...TTTT~=~~~~",
        "~::::~~::=......T...#..#...##.#.....=.##.........TTT.~~=~~T~",
        "~:..::::.====...T...##.###.#........=.##.....T.....=====~~T~",
        "~:.......~:.=...T..###.###.=.....====.###~~..T..#~.=.~~~~~T~",
        "~:......:::.=....======....=.....=....#####..T.=.~.=..~~~TT~",
        "~:.....===========#...======...#.=......#...========~......~",
        "~:.....=..........##.......=.#.##=.#=========..............~",
        "~:.....=.......~:.##.......==========....##~=#..T........~~~",
        "~:.:====......:::..##.....##..=.#........##.=.........~~~~~~",
        "~:.:~~~:...........##....####.=.####.....#..====.......#T~~~",
        "~:.:~~~:.~~~~~~~....##..######=##.......#......=.......#~~~~",
        "~:.::::~~......~~~~~#######..#=###..#...#.#####=##.......~~~",
        "~:..~~~............~..##......=.###########T..#=.####.#~###~",
        "~~~~..............~.......~.TT=.TTTT######.....=..T.##~~###~",
        "~~................~.........TT=TTTTTTT##.......=#....#~~~##~",
        "~~...............~TT..TTT.....=...=.T##..###...====.#.~~~##~",
        "~~...............~TT.TTTT.TT.======.TT#..###..#.#.=~~.~~~##~",
        "~...........======~T...T.TTT.=.TTT.TTT#..###..####=.~.~~~~#~",
        "~:.......T..=....========...T=.TTTTTTT##.########.=....~~##~",
        "~:....=======......~....=...~=.TTTTTTTT#.######...====.....~",
        "~:.:::=:....=......~~...======.TTTTTTTT########..#...=.#...~",
        "~:.:~~=~.:..=.......~~T........TTTTTTTTT########.....=..#..~",
        "~:::~~~~~:..=......TT~T......T....~~~TT##########....=..#..~",
        "~~::~~~~~:..====.TTT~TT.T...TT....~~~TT##########.....#.#..~",
        "~~::~~~~~.:.........~TT.T..TTTTTT....T###########..~.....##~",
        "~::~~~~~~~::......::~TTTTTTTTTTTT.~~~~###########..~~....~~~",
        "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~"
      ],
      "zones": [
        {
          "id": "coast",
          "name": "潮風の海岸",
          "typeLabel": "海岸",
          "recLevel": 11,
          "code": "c"
        },
        {
          "id": "mountain",
          "name": "ガルナ山道",
          "typeLabel": "山道",
          "recLevel": 7,
          "code": "m"
        },
        {
          "id": "snow",
          "name": "白霜の雪原",
          "typeLabel": "雪原",
          "recLevel": 15,
          "code": "s"
        },
        {
          "id": "meadow",
          "name": "エルダ草原",
          "typeLabel": "草原",
          "recLevel": 2,
          "code": "g"
        },
        {
          "id": "forest",
          "name": "霧の深森",
          "typeLabel": "森",
          "recLevel": 4,
          "code": "f"
        },
        {
          "id": "dusk",
          "name": "黄昏の荒野",
          "typeLabel": "荒野",
          "recLevel": 20,
          "code": "d"
        }
      ],
      "portals": [
        {
          "x": 6,
          "y": 24,
          "toMap": "village",
          "toX": 6,
          "toY": 7,
          "label": "はじまりの村 エルダへ"
        },
        {
          "x": 34,
          "y": 18,
          "toMap": "shrine",
          "toX": 7,
          "toY": 11,
          "label": "森の古祠へ"
        },
        {
          "x": 27,
          "y": 6,
          "toMap": "mine_town",
          "toX": 6,
          "toY": 7,
          "label": "鉱夫の町ガルナへ"
        },
        {
          "x": 36,
          "y": 3,
          "toMap": "mine_b1",
          "toX": 5,
          "toY": 11,
          "label": "古坑道へ"
        },
        {
          "x": 9,
          "y": 4,
          "toMap": "harbor_town",
          "toX": 6,
          "toY": 7,
          "label": "港町セイラへ"
        },
        {
          "x": 4,
          "y": 11,
          "toMap": "sea_cave_1",
          "toX": 1,
          "toY": 5,
          "label": "潮騒の洞窟へ"
        },
        {
          "x": 47,
          "y": 7,
          "toMap": "snow_town",
          "toX": 5,
          "toY": 7,
          "label": "雪の村 リーヴェへ"
        },
        {
          "x": 55,
          "y": 3,
          "toMap": "ice_cave_1",
          "toX": 6,
          "toY": 12,
          "label": "氷穴へ"
        },
        {
          "x": 53,
          "y": 25,
          "toMap": "castle_1",
          "toX": 8,
          "toY": 12,
          "label": "魔王城へ"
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
          "lockedText": "古い石門が固く閉ざされている。森の古祠に眠る巨像と関わりがありそうだ。",
          "zone": "mountain"
        },
        {
          "id": "gate_rocks",
          "chip": "rockfall",
          "x": 19,
          "y": 7,
          "requiresBoss": "b2_boss",
          "label": "落石",
          "lockedText": "大きな落石が道をふさいでいる。奥から潮の香りがする。坑道の主が暴れたせいだろうか。",
          "zone": "coast"
        },
        {
          "id": "gate_snow",
          "chip": "snow_pass",
          "x": 40,
          "y": 9,
          "requiresBoss": "sc2_boss",
          "label": "吹雪の峠",
          "lockedText": "猛吹雪が峠道を閉ざしている。海が荒れ始めた頃から、季節外れの吹雪がやまないという。",
          "zone": "snow"
        },
        {
          "id": "gate_dark",
          "chip": "thorn_gate",
          "x": 47,
          "y": 15,
          "requiresBoss": "ic2_boss",
          "label": "黒い茨の門",
          "lockedText": "黒い茨が絡みついた門が固く閉じている。北の氷穴に眠る竜の冷気が、この封を守っているらしい。",
          "zone": "dusk"
        }
      ],
      "npcs": [
        {
          "id": "join_lila",
          "x": 25,
          "y": 21,
          "name": "魔導士リラ",
          "icon": "npc",
          "kind": "recruit",
          "charId": "lila",
          "text": "「森の魔力が乱れています…！古祠へ向かうなら、私の杖と回復の知識を貸します。」"
        },
        {
          "id": "forest_peddler",
          "x": 32,
          "y": 18,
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
        },
        {
          "id": "dusk_smith",
          "x": 49,
          "y": 17,
          "name": "流れの鍛冶師",
          "icon": "anvil",
          "kind": "shop",
          "stockWeapons": [
            "dusk_blade",
            "abyss_lance",
            "ruin_axe",
            "star_staff",
            "shadow_bow",
            "glacier_axe"
          ],
          "stockItems": [
            "hi_potion",
            "elixir",
            "mana_drop",
            "moon_drop",
            "revive_leaf"
          ],
          "text": "「こんな荒野まで来るとはな。魔王の城へ行くなら、壊しがいのある得物を持っていけ。」"
        },
        {
          "id": "dusk_pilgrim",
          "x": 46,
          "y": 17,
          "name": "荒野の巡礼者",
          "icon": "npc",
          "kind": "talk",
          "text": "「魔王の城を見に来たのか。ここでは誰もが、何かを失って立っている。……頼みを聞いてくれるなら、礼はしよう。」"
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
          "x": 2,
          "y": 17,
          "rewardType": "weapon",
          "rewardId": "sunlight_staff",
          "label": "木漏れ日の杖"
        },
        {
          "id": "m_chest_3",
          "x": 14,
          "y": 15,
          "rewardType": "gold",
          "amount": 65,
          "label": "65 G"
        },
        {
          "id": "f_chest_1",
          "x": 23,
          "y": 27,
          "rewardType": "weapon",
          "rewardId": "crystal_dagger",
          "label": "玻璃の短剣"
        },
        {
          "id": "f_chest_2",
          "x": 36,
          "y": 27,
          "rewardType": "weapon",
          "rewardId": "berserk_axe",
          "label": "荒くれの戦斧"
        },
        {
          "id": "f_chest_3",
          "x": 25,
          "y": 16,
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
          "x": 2,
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
        },
        {
          "id": "sn_chest_1",
          "x": 58,
          "y": 8,
          "rewardType": "gold",
          "label": "800 G",
          "amount": 800
        },
        {
          "id": "sn_chest_2",
          "x": 42,
          "y": 4,
          "rewardType": "item",
          "label": "月露の大瓶 x2",
          "rewardId": "moon_drop",
          "qty": 2
        },
        {
          "id": "dk_chest_1",
          "x": 58,
          "y": 24,
          "rewardType": "gold",
          "label": "1200 G",
          "amount": 1200
        },
        {
          "id": "dk_chest_2",
          "x": 56,
          "y": 27,
          "rewardType": "item",
          "label": "霊樹の雫 x2",
          "rewardId": "elixir",
          "qty": 2
        }
      ],
      "camps": [
        {
          "id": "m_camp_1",
          "x": 8,
          "y": 22,
          "name": "草原の焚き火"
        },
        {
          "id": "f_camp_1",
          "x": 26,
          "y": 25,
          "name": "森の焚き火"
        },
        {
          "id": "mtn_camp_1",
          "x": 28,
          "y": 9,
          "name": "山道の焚き火"
        },
        {
          "id": "cst_camp_1",
          "x": 5,
          "y": 7,
          "name": "浜辺の焚き火"
        },
        {
          "id": "sn_camp_1",
          "x": 46,
          "y": 10,
          "name": "雪原の焚き火"
        },
        {
          "id": "dk_camp_1",
          "x": 49,
          "y": 16,
          "name": "荒野の焚き火"
        }
      ],
      "enemies": [
        {
          "id": "m_e1",
          "x": 4,
          "y": 19,
          "group": "meadow_weak",
          "label": "青スライム",
          "roam": true,
          "zone": "meadow"
        },
        {
          "id": "m_e2",
          "x": 14,
          "y": 24,
          "group": "meadow_mix",
          "label": "ゴブリン",
          "roam": true,
          "zone": "meadow"
        },
        {
          "id": "m_e3",
          "x": 16,
          "y": 17,
          "group": "meadow_strong",
          "label": "ゴブリンの群れ",
          "roam": false,
          "strong": true,
          "zone": "meadow"
        },
        {
          "id": "m_e4",
          "x": 3,
          "y": 27,
          "group": "meadow_weak",
          "label": "青スライム",
          "roam": true,
          "zone": "meadow"
        },
        {
          "id": "f_e1",
          "x": 21,
          "y": 18,
          "group": "forest_wolf",
          "label": "霧森の狼",
          "roam": true,
          "zone": "forest"
        },
        {
          "id": "f_e2",
          "x": 30,
          "y": 25,
          "group": "forest_wisp",
          "label": "鬼火と狼",
          "roam": true,
          "zone": "forest"
        },
        {
          "id": "f_e3",
          "x": 25,
          "y": 26,
          "group": "forest_heavy",
          "label": "重装ゴブリン隊",
          "roam": false,
          "strong": true,
          "zone": "forest"
        },
        {
          "id": "f_e4",
          "x": 30,
          "y": 22,
          "group": "forest_wolf",
          "label": "霧森の狼",
          "roam": true,
          "zone": "forest"
        },
        {
          "id": "mt_e1",
          "x": 24,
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
          "x": 32,
          "y": 2,
          "group": "mine_lizards",
          "label": "岩肌トカゲのつがい",
          "roam": false,
          "strong": true,
          "zone": "mountain"
        },
        {
          "id": "c_e1",
          "x": 4,
          "y": 9,
          "group": "sea_jelly",
          "label": "クラゲの群れ",
          "roam": true,
          "zone": "coast"
        },
        {
          "id": "c_e2",
          "x": 14,
          "y": 6,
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
        },
        {
          "id": "sn_e1",
          "x": 50,
          "y": 11,
          "group": "snow_wolves",
          "label": "白狼の群れ",
          "roam": true,
          "zone": "snow"
        },
        {
          "id": "sn_e2",
          "x": 56,
          "y": 9,
          "group": "snow_wisp",
          "label": "氷の精と白狼",
          "roam": true,
          "zone": "snow"
        },
        {
          "id": "sn_e3",
          "x": 45,
          "y": 2,
          "group": "snow_sentinel",
          "label": "氷像の番兵",
          "roam": false,
          "strong": true,
          "zone": "snow"
        },
        {
          "id": "sn_e4",
          "x": 53,
          "y": 13,
          "group": "snow_yeti",
          "label": "雪男と氷の精",
          "roam": true,
          "zone": "snow"
        },
        {
          "id": "dk_e1",
          "x": 45,
          "y": 19,
          "group": "dusk_imps",
          "label": "小鬼の群れ",
          "roam": true,
          "zone": "dusk"
        },
        {
          "id": "dk_e2",
          "x": 56,
          "y": 22,
          "group": "dusk_wraith",
          "label": "怨霊と小鬼",
          "roam": true,
          "zone": "dusk"
        },
        {
          "id": "dk_e3",
          "x": 52,
          "y": 27,
          "group": "dusk_captain",
          "label": "深淵の騎士団長",
          "roam": false,
          "strong": true,
          "zone": "dusk"
        },
        {
          "id": "dk_e4",
          "x": 41,
          "y": 17,
          "group": "dusk_knights",
          "label": "影の騎士と怨霊",
          "roam": true,
          "zone": "dusk"
        }
      ],
      "zoneRows": [
        "cccccccccccccccccccccmmmmmmmmmmmmmmmmmmmmsssssssssssssssssss",
        "ccccccccccccccccccccccmmmmmmmmmmmmmmmmmmmsssssssssssssssssss",
        "ccccccccccccccccccccccmmmmmmmmmmmmmmmmmmssssssssssssssssssss",
        "ccccccccccccccccccccccmmmmmmmmmmmmmmmmmmssssssssssssssssssss",
        "cccccccccccccccccccccmmmmmmmmmmmmmmmmmmsssssssssssssssssssss",
        "cccccccccccccccccccccmmmmmmmmmmmmmmmmmmsssssssssssssssssssss",
        "ccccccccccccccccccccmmmmmmmmmmmmmmmmmmmmssssssssssssssssssss",
        "cccccccccccccccccccmmmmmmmmmmmmmmmmmmmmmssssssssssssssssssss",
        "cccccccccccccccccccmmmmmmmmmmmmmmmmmmmmmmsssssssssssssssssss",
        "cccccccccccccccccccmmmmmmmmmmmmmmmmmmmmmmsssssssssssssssssss",
        "cccccccccccccccccccmmmmmmmmmmmmmmmmmmmmmmmssssssssssssssssss",
        "ccccccccccccccccccccmmmmmmmmmmmmmmmmmmmmmmssssssssssssssssss",
        "ccccccccccccccccccccmmmmmmmmmmmmmmmmmmmmmmssssssssssssssssss",
        "cccccccccccccccccccccmmmmmmffmmmmmmmmmmmmsssssssssssssssssss",
        "cccccccccgggggggcccccmmmffffffffmmmmmmmmmssssssssssssssssssd",
        "cccccccgggggggggggggffffffffffffffmmmmmmssddddddddsssssssddd",
        "gcccgggggggggggggggffffffffffffffffffmfddddddddddddddsdddddd",
        "gggggggggggggggggggffffffffffffffffffffddddddddddddddddddddd",
        "ggggggggggggggggggffffffffffffffffffffdddddddddddddddddddddd",
        "ggggggggggggggggggfffffffffffffffffffffddddddddddddddddddddd",
        "ggggggggggggggggggfffffffffffffffffffffddddddddddddddddddddd",
        "gggggggggggggggggggffffffffffffffffffffddddddddddddddddddddd",
        "ggggggggggggggggggggffffffffffffffffffffdddddddddddddddddddd",
        "ggggggggggggggggggggffffffffffffffffffffdddddddddddddddddddd",
        "gggggggggggggggggggggffffffffffffffffffffddddddddddddddddddd",
        "ggggggggggggggggggggggffffffffffffffffffdddddddddddddddddddd",
        "gggggggggggggggggggggfffffffffffffffffffdddddddddddddddddddd",
        "gggggggggggggggggggggffffffffffffffffffddddddddddddddddddddd",
        "gggggggggggggggggggggffffffffffffffffffddddddddddddddddddddd",
        "ggggggggggggggggggggffffffffffffffffffdddddddddddddddddddddd"
      ]
    },
    "shrine": {
      "id": "shrine",
      "name": "森の古祠",
      "typeLabel": "遺跡",
      "safe": false,
      "width": 15,
      "height": 13,
      "rows": [
        "TTT#########TTT",
        "TT##.......##TT",
        "T##..=====..##T",
        "T#...=.#.=...#T",
        "T##..=...=..##T",
        "TT#.#=#.#=#.#TT",
        "T~~..==.==..~~T",
        "T~~#...=...#~~T",
        "TT#..#.=.#..#TT",
        "T#.....=.....#T",
        "TT##...=...##TT",
        "TTT##..=..##TTT",
        "TTTTT##=##TTTTT"
      ],
      "portals": [
        {
          "x": 7,
          "y": 12,
          "toMap": "world",
          "toX": 34,
          "toY": 19,
          "label": "エルダ地方へ出る"
        }
      ],
      "npcs": [
        {
          "id": "join_seth",
          "x": 11,
          "y": 8,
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
          "x": 2,
          "y": 3,
          "rewardType": "weapon",
          "rewardId": "ember_rod",
          "label": "火種の魔杖"
        },
        {
          "id": "s_chest_2",
          "x": 12,
          "y": 3,
          "rewardType": "weapon",
          "rewardId": "knight_lance",
          "label": "古騎士の槍"
        },
        {
          "id": "s_chest_3",
          "x": 12,
          "y": 9,
          "rewardType": "item",
          "rewardId": "revive_leaf",
          "qty": 2,
          "label": "命の若葉 x2"
        }
      ],
      "camps": [
        {
          "id": "s_camp_1",
          "x": 2,
          "y": 9,
          "name": "古祠の篝火"
        }
      ],
      "enemies": [
        {
          "id": "s_e1",
          "x": 7,
          "y": 6,
          "group": "shrine_guard",
          "label": "古祠の番兵",
          "roam": false,
          "strong": true
        },
        {
          "id": "s_boss",
          "x": 7,
          "y": 1,
          "group": "shrine_boss",
          "label": "錆びた巨像・グラナ",
          "roam": false,
          "isBoss": true,
          "clearText": "巨像が崩れ落ちると、遠くで石の扉が開く重い音が響いた。森の北の石門が開いたようだ。"
        }
      ],
      "recLevel": 6,
      "entry": {
        "x": 7,
        "y": 11
      }
    },
    "mine_town": {
      "id": "mine_town",
      "name": "鉱夫の町 ガルナ",
      "typeLabel": "町",
      "safe": true,
      "width": 12,
      "height": 9,
      "recLevel": 7,
      "entry": {
        "x": 6,
        "y": 7
      },
      "rows": [
        "TT###TT###TT",
        "T#...#....#T",
        "T#........#T",
        "TT.....~~.TT",
        "T#.....~~.#T",
        "T#........#T",
        "TT##..=..##T",
        "TTT#..=..#TT",
        "TTTT##=##TTT"
      ],
      "portals": [
        {
          "x": 6,
          "y": 8,
          "toMap": "world",
          "toX": 27,
          "toY": 7,
          "label": "エルダ地方へ出る"
        }
      ],
      "npcs": [
        {
          "id": "garna_inn",
          "x": 2,
          "y": 1,
          "name": "宿屋「坑灯亭」",
          "icon": "inn",
          "kind": "inn",
          "cost": 30,
          "text": "「坑道帰りかい？ 煤を落として、ゆっくり眠っていきな。30Gだよ。」"
        },
        {
          "id": "garna_shop",
          "x": 8,
          "y": 1,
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
          "x": 4,
          "y": 3,
          "name": "鉱夫長ドルン",
          "icon": "npc",
          "kind": "talk",
          "text": "「北の古坑道の奥に、黒鉄を喰らう大蛇が棲みついちまった。おかげで町は火が消えたようだ。奥は灯りが届かねえ、足元に気をつけな。」"
        },
        {
          "id": "garna_smith",
          "x": 9,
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
          "x": 2,
          "y": 5,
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
        "###...####...##",
        "##.....##..=..#",
        "#..##..=...=#.#",
        "#.##..==.#.=..#",
        "#.#..=#....=#.#",
        "##..==.....==##",
        "#..=#....#..=.#",
        "#.=..##.#..#..#",
        "#.=.....##...##",
        "##.=.#........#",
        "###.=.##..#####",
        "#####=#########"
      ],
      "portals": [
        {
          "x": 5,
          "y": 12,
          "toMap": "world",
          "toX": 36,
          "toY": 4,
          "label": "ガルナ山道へ出る"
        },
        {
          "x": 12,
          "y": 7,
          "toMap": "mine_b2",
          "toX": 11,
          "toY": 9,
          "label": "古坑道 最深部へ"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "b1_chest_1",
          "x": 12,
          "y": 1,
          "rewardType": "weapon",
          "rewardId": "prayer_staff",
          "label": "祈りの錫杖"
        },
        {
          "id": "b1_chest_2",
          "x": 1,
          "y": 5,
          "rewardType": "item",
          "rewardId": "mana_drop",
          "qty": 2,
          "label": "星露の小瓶 x2"
        },
        {
          "id": "b1_chest_3",
          "x": 13,
          "y": 10,
          "rewardType": "gold",
          "amount": 150,
          "label": "150 G"
        }
      ],
      "camps": [
        {
          "id": "b1_camp_1",
          "x": 6,
          "y": 10,
          "name": "坑夫の休み場"
        }
      ],
      "enemies": [
        {
          "id": "b1_e1",
          "x": 4,
          "y": 2,
          "group": "mine_bats",
          "label": "コウモリの群れ",
          "roam": true
        },
        {
          "id": "b1_e2",
          "x": 4,
          "y": 9,
          "group": "mine_kobold",
          "label": "坑掘りコボルド",
          "roam": true
        },
        {
          "id": "b1_e3",
          "x": 11,
          "y": 9,
          "group": "mine_kobold",
          "label": "坑掘りコボルド",
          "roam": true
        },
        {
          "id": "b1_e4",
          "x": 8,
          "y": 6,
          "group": "mine_lizards",
          "label": "岩肌トカゲのつがい",
          "roam": false,
          "strong": true
        }
      ],
      "recLevel": 7,
      "entry": {
        "x": 5,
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
        "####.......####",
        "###..=====..###",
        "##...=.~.=...##",
        "#...==~~~==...#",
        "#.#.=.~~~.=.#.#",
        "#...=.....=...#",
        "##..=.#.#.=..##",
        "#~~.==...==.~~#",
        "#~~..#.=.#...~#",
        "##.....=...=.##",
        "###....=....###",
        "###############"
      ],
      "portals": [
        {
          "x": 11,
          "y": 10,
          "toMap": "mine_b1",
          "toX": 12,
          "toY": 6,
          "label": "古坑道 上層へ戻る"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "b2_chest_1",
          "x": 2,
          "y": 3,
          "rewardType": "item",
          "rewardId": "hi_potion",
          "qty": 3,
          "label": "上薬草の霊薬 x3"
        },
        {
          "id": "b2_chest_2",
          "x": 12,
          "y": 3,
          "rewardType": "weapon",
          "rewardId": "starsteel_spear",
          "label": "星鉄の槍"
        },
        {
          "id": "b2_chest_3",
          "x": 12,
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
          "x": 3,
          "y": 10,
          "name": "坑道の灯り"
        }
      ],
      "enemies": [
        {
          "id": "b2_e1",
          "x": 3,
          "y": 7,
          "group": "mine_mix",
          "label": "コボルドとトカゲ",
          "roam": true
        },
        {
          "id": "b2_e2",
          "x": 11,
          "y": 7,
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
          "y": 1,
          "group": "mine_boss",
          "label": "黒鉄の大蛇・ヴォルグ",
          "roam": false,
          "isBoss": true,
          "clearText": "大蛇が倒れ、坑道に静けさが戻った。山道の西の落石も、大蛇が去って崩れたらしい。潮の香りの風が吹いてくる。"
        }
      ],
      "recLevel": 9,
      "entry": {
        "x": 11,
        "y": 9
      }
    },
    "harbor_town": {
      "id": "harbor_town",
      "name": "港町 セイラ",
      "typeLabel": "町",
      "safe": true,
      "width": 12,
      "height": 9,
      "recLevel": 11,
      "entry": {
        "x": 6,
        "y": 7
      },
      "rows": [
        "~~~~~~~~~~~~",
        "~~~:::::~~~~",
        "T~::::::::~T",
        "T#........#T",
        "T#........#T",
        "TT........TT",
        "T#........#T",
        "TT##..=..##T",
        "TTTT##=##TTT"
      ],
      "portals": [
        {
          "x": 6,
          "y": 8,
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
          "y": 3,
          "name": "宿屋「かもめ亭」",
          "icon": "inn",
          "kind": "inn",
          "cost": 45,
          "text": "「潮風で冷えただろう。魚のスープと、波の音がよく聞こえる部屋があるよ。45Gだ。」"
        },
        {
          "id": "sail_shop",
          "x": 5,
          "y": 3,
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
          "x": 8,
          "y": 3,
          "name": "港長マリエ",
          "icon": "npc",
          "kind": "talk",
          "text": "「東の潮騒の洞窟に、大鋏の主が棲みついてから船が出せないの。奥は暗くて、潮だまりには何かが潜んでいるわ。」"
        },
        {
          "id": "sail_fisher",
          "x": 3,
          "y": 5,
          "name": "老漁師ヨハン",
          "icon": "npc",
          "kind": "talk",
          "text": "「刀と銛、杖と弓……海の道具も、二つ使い切れば覚えることがあるらしい。わしの祖父がそう言っとった。」"
        }
      ],
      "chests": [
        {
          "id": "hs_chest_1",
          "x": 8,
          "y": 5,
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
        "##~~~..##...~##",
        "#~~...=...=..~#",
        "#...==.~~.==..#",
        "##.=..~~~~..=.#",
        "===....~~...=.#",
        "#..~~.=..=.~~.#",
        "#.....=..=....#",
        "##.~~.=..=..~~#",
        "#..~~..==.....#",
        "#......=....###",
        "##..~~.=..=.###",
        "###############"
      ],
      "portals": [
        {
          "x": 0,
          "y": 5,
          "toMap": "world",
          "toX": 5,
          "toY": 11,
          "label": "潮風の海岸へ出る"
        },
        {
          "x": 10,
          "y": 11,
          "toMap": "sea_cave_2",
          "toX": 11,
          "toY": 9,
          "label": "潮騒の洞窟 深淵へ"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "sc1_chest_1",
          "x": 11,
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
          "y": 10,
          "name": "潮だまりの焚き火"
        }
      ],
      "enemies": [
        {
          "id": "sc1_e1",
          "x": 4,
          "y": 5,
          "group": "sea_jelly",
          "label": "クラゲの群れ",
          "roam": true
        },
        {
          "id": "sc1_e2",
          "x": 11,
          "y": 5,
          "group": "sea_fish",
          "label": "半魚人とクラゲ",
          "roam": true
        },
        {
          "id": "sc1_e3",
          "x": 11,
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
        "#~~~.......~~~#",
        "#~~...===...~~#",
        "##...=...=..###",
        "#~...=.~.=...~#",
        "#..#.==.==.#..#",
        "#....~...~....#",
        "#~~..~=.=~..~~#",
        "##..===.===..##",
        "#....#...#....#",
        "#~.........=.~#",
        "##~~..#.#..~~##",
        "###############"
      ],
      "portals": [
        {
          "x": 11,
          "y": 10,
          "toMap": "sea_cave_1",
          "toX": 10,
          "toY": 10,
          "label": "潮騒の洞窟 浅瀬へ戻る"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "sc2_chest_1",
          "x": 2,
          "y": 3,
          "rewardType": "item",
          "rewardId": "revive_leaf",
          "qty": 2,
          "label": "命の若葉 x2"
        },
        {
          "id": "sc2_chest_2",
          "x": 1,
          "y": 9,
          "rewardType": "item",
          "rewardId": "hi_potion",
          "qty": 3,
          "label": "上薬草の霊薬 x3"
        },
        {
          "id": "sc2_chest_3",
          "x": 13,
          "y": 9,
          "rewardType": "gold",
          "amount": 600,
          "label": "600 G"
        }
      ],
      "camps": [
        {
          "id": "sc2_camp_1",
          "x": 3,
          "y": 10,
          "name": "洞窟の灯"
        }
      ],
      "enemies": [
        {
          "id": "sc2_e1",
          "x": 2,
          "y": 6,
          "group": "deep_mix",
          "label": "半魚人と船乗り",
          "roam": true
        },
        {
          "id": "sc2_e2",
          "x": 12,
          "y": 6,
          "group": "sea_ghost",
          "label": "彷徨う船乗り",
          "roam": true
        },
        {
          "id": "sc2_e3",
          "x": 7,
          "y": 5,
          "group": "deep_eel",
          "label": "深みの大ウツボ",
          "roam": false,
          "strong": true
        },
        {
          "id": "sc2_boss",
          "x": 7,
          "y": 1,
          "group": "sea_boss",
          "label": "大鋏の主・カルキノス",
          "roam": false,
          "isBoss": true,
          "clearText": "大鋏の主が崩れ落ち、洞窟に穏やかな潮騒が戻った。海が静まると、北東の峠を閉ざしていた季節外れの吹雪も、いつの間にかやんでいた。"
        }
      ],
      "recLevel": 13,
      "entry": {
        "x": 11,
        "y": 9
      }
    },
    "snow_town": {
      "id": "snow_town",
      "name": "雪の村 リーヴェ",
      "typeLabel": "村",
      "safe": true,
      "width": 12,
      "height": 9,
      "recLevel": 15,
      "entry": {
        "x": 5,
        "y": 7
      },
      "rows": [
        "TTTT###TTTTT",
        "TT#.....#.TT",
        "T#........TT",
        "T#....~~...#",
        "TT....~~...T",
        "T#........#T",
        "TT#..=...#TT",
        "TTT#.=..#TTT",
        "TTTTT=#TTTTT"
      ],
      "portals": [
        {
          "x": 5,
          "y": 8,
          "toMap": "world",
          "toX": 47,
          "toY": 8,
          "label": "エルダ地方へ出る"
        }
      ],
      "npcs": [
        {
          "id": "frost_inn",
          "x": 5,
          "y": 1,
          "name": "宿屋「白樺亭」",
          "icon": "inn",
          "kind": "inn",
          "cost": 60,
          "text": "「吹雪の中をよく来たね。薪はたっぷりあるよ。温かい寝床で休むなら60Gだ。」"
        },
        {
          "id": "frost_shop",
          "x": 2,
          "y": 2,
          "name": "雪国の武具店",
          "icon": "anvil",
          "kind": "shop",
          "stockWeapons": [
            "frost_sword",
            "ice_halberd",
            "glacier_axe",
            "aurora_staff",
            "snowowl_bow",
            "coral_spear",
            "pearl_staff"
          ],
          "stockItems": [
            "potion",
            "hi_potion",
            "elixir",
            "mana_drop",
            "moon_drop",
            "revive_leaf"
          ],
          "text": "「この寒さだ、鉄はすぐに脆くなる。だが壊れるほど強くなるあんたらには、かえって好都合だろう？」"
        },
        {
          "id": "frost_elder",
          "x": 3,
          "y": 4,
          "name": "村長オルガ",
          "icon": "npc",
          "kind": "talk",
          "text": "「北東の氷穴に、氷牙の竜が眠っておる。竜が目を覚ましてから、南の荒野の黒い門が開かなくなった。門の向こうには魔王の城があると伝わっておる。」"
        },
        {
          "id": "frost_hunter",
          "x": 10,
          "y": 3,
          "name": "狩人トーヴァ",
          "icon": "npc",
          "kind": "talk",
          "text": "「剣と矛、杖と弓。雪国の道具も、二つ使い切ると何か閃くらしいよ。祖父は、それで極光を見たって言ってた。」"
        }
      ],
      "chests": [
        {
          "id": "fs_chest_1",
          "x": 9,
          "y": 5,
          "rewardType": "item",
          "label": "霊樹の雫 x2",
          "rewardId": "elixir",
          "qty": 2
        }
      ],
      "camps": [],
      "enemies": []
    },
    "ice_cave_1": {
      "id": "ice_cave_1",
      "name": "氷穴 上層",
      "typeLabel": "洞窟",
      "safe": false,
      "width": 16,
      "height": 14,
      "recLevel": 16,
      "entry": {
        "x": 6,
        "y": 12
      },
      "rows": [
        "################",
        "###...###...####",
        "##...~~##.....##",
        "#..=.~~..=..~~.#",
        "#.==...#.=..~~.#",
        "#.=....#.==....#",
        "##=..###..=..###",
        "#..=......=....#",
        "#~~=.##...==.#.#",
        "#~~.=...#..=...#",
        "##..=...#..=.=.#",
        "#...==.....=..##",
        "###...=....=.###",
        "######=#########"
      ],
      "portals": [
        {
          "x": 6,
          "y": 13,
          "toMap": "world",
          "toX": 55,
          "toY": 4,
          "label": "白霜の雪原へ出る"
        },
        {
          "x": 13,
          "y": 10,
          "toMap": "ice_cave_2",
          "toX": 8,
          "toY": 10,
          "label": "氷穴 最奥へ"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "ic1_chest_1",
          "x": 5,
          "y": 1,
          "rewardType": "weapon",
          "label": "氷晶の短剣",
          "rewardId": "frost_dagger"
        },
        {
          "id": "ic1_chest_2",
          "x": 14,
          "y": 5,
          "rewardType": "item",
          "label": "月露の大瓶 x2",
          "rewardId": "moon_drop",
          "qty": 2
        },
        {
          "id": "ic1_chest_3",
          "x": 10,
          "y": 12,
          "rewardType": "gold",
          "label": "900 G",
          "amount": 900
        }
      ],
      "camps": [
        {
          "id": "ic1_camp_1",
          "x": 1,
          "y": 11,
          "name": "氷穴の焚き火"
        }
      ],
      "enemies": [
        {
          "id": "ic1_e1",
          "x": 10,
          "y": 2,
          "group": "snow_wisp",
          "label": "氷の精と白狼",
          "roam": true
        },
        {
          "id": "ic1_e2",
          "x": 4,
          "y": 5,
          "group": "snow_yeti",
          "label": "雪男と氷の精",
          "roam": true
        },
        {
          "id": "ic1_e3",
          "x": 7,
          "y": 9,
          "group": "ice_mix",
          "label": "雪男と若い氷竜",
          "roam": true
        },
        {
          "id": "ic1_e4",
          "x": 8,
          "y": 7,
          "group": "snow_sentinel",
          "label": "氷像の番兵",
          "roam": false,
          "strong": true
        }
      ]
    },
    "ice_cave_2": {
      "id": "ice_cave_2",
      "name": "氷穴 最奥",
      "typeLabel": "洞窟",
      "safe": false,
      "dark": true,
      "width": 16,
      "height": 14,
      "recLevel": 18,
      "entry": {
        "x": 8,
        "y": 10
      },
      "rows": [
        "################",
        "#####.....######",
        "###~~.===.~~####",
        "##..~.=.=.~...##",
        "#...==...==....#",
        "#.#.=.~~~.=.#..#",
        "#...=.~~~.=....#",
        "##..=.....=.~~.#",
        "#~~.===.===.~~.#",
        "#~~..#...#.....#",
        "##.......#....##",
        "#...==..=.....##",
        "###..##...##.###",
        "################"
      ],
      "portals": [
        {
          "x": 8,
          "y": 11,
          "toMap": "ice_cave_1",
          "toX": 13,
          "toY": 9,
          "label": "氷穴 上層へ戻る"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "ic2_chest_1",
          "x": 2,
          "y": 3,
          "rewardType": "item",
          "label": "命の若葉 x3",
          "rewardId": "revive_leaf",
          "qty": 3
        },
        {
          "id": "ic2_chest_2",
          "x": 13,
          "y": 3,
          "rewardType": "item",
          "label": "霊樹の雫 x2",
          "rewardId": "elixir",
          "qty": 2
        },
        {
          "id": "ic2_chest_3",
          "x": 12,
          "y": 10,
          "rewardType": "gold",
          "label": "1200 G",
          "amount": 1200
        }
      ],
      "camps": [
        {
          "id": "ic2_camp_1",
          "x": 1,
          "y": 11,
          "name": "凍えた灯"
        }
      ],
      "enemies": [
        {
          "id": "ic2_e1",
          "x": 14,
          "y": 6,
          "group": "ice_drakes",
          "label": "若い氷竜の群れ",
          "roam": true
        },
        {
          "id": "ic2_e2",
          "x": 3,
          "y": 7,
          "group": "ice_mix",
          "label": "雪男と若い氷竜",
          "roam": true
        },
        {
          "id": "ic2_e3",
          "x": 7,
          "y": 7,
          "group": "ice_giant",
          "label": "霜の巨人",
          "roam": false,
          "strong": true
        },
        {
          "id": "ic2_boss",
          "x": 7,
          "y": 1,
          "group": "ice_boss",
          "label": "氷牙の竜・フロスベル",
          "roam": false,
          "isBoss": true,
          "clearText": "氷牙の竜が崩れ落ちると、氷穴に張りつめていた冷気がゆるんだ。遠く南の荒野で、黒い茨のほどける音がした気がする。"
        }
      ]
    },
    "castle_1": {
      "id": "castle_1",
      "name": "魔王城 城門",
      "typeLabel": "城",
      "safe": false,
      "width": 16,
      "height": 14,
      "recLevel": 21,
      "entry": {
        "x": 8,
        "y": 12
      },
      "rows": [
        "~~~##########~~~",
        "~~##...#=#...##~",
        "~##...==.==...##",
        "##....=...=....#",
        "#..##.=.#.=.##.#",
        "#.#...==.==..#.#",
        "#...#...=...#..#",
        "##....#.=.#....#",
        "~#....#.=.#...#~",
        "~##.....=.....#~",
        "~~##..#.=.#.##~~",
        "~~~##...=...#~~~",
        "~~~~###.=.###~~~",
        "~~~~~~##=##~~~~~"
      ],
      "portals": [
        {
          "x": 8,
          "y": 13,
          "toMap": "world",
          "toX": 53,
          "toY": 24,
          "label": "黄昏の荒野へ出る"
        },
        {
          "x": 8,
          "y": 1,
          "toMap": "castle_2",
          "toX": 7,
          "toY": 11,
          "label": "魔王城 玉座の間へ"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "cs1_chest_1",
          "x": 4,
          "y": 1,
          "rewardType": "weapon",
          "label": "魂喰らいの短剣",
          "rewardId": "soul_dagger"
        },
        {
          "id": "cs1_chest_2",
          "x": 12,
          "y": 1,
          "rewardType": "item",
          "label": "霊樹の雫 x3",
          "rewardId": "elixir",
          "qty": 3
        },
        {
          "id": "cs1_chest_3",
          "x": 13,
          "y": 9,
          "rewardType": "gold",
          "label": "1500 G",
          "amount": 1500
        }
      ],
      "camps": [
        {
          "id": "cs1_camp_1",
          "x": 4,
          "y": 9,
          "name": "城門の焚き火"
        }
      ],
      "enemies": [
        {
          "id": "cs1_e1",
          "x": 4,
          "y": 3,
          "group": "castle_guard",
          "label": "魔像と影の騎士",
          "roam": true
        },
        {
          "id": "cs1_e2",
          "x": 3,
          "y": 7,
          "group": "dusk_knights",
          "label": "影の騎士と怨霊",
          "roam": true
        },
        {
          "id": "cs1_e3",
          "x": 13,
          "y": 7,
          "group": "castle_mix",
          "label": "魔像と怨霊と小鬼",
          "roam": true
        },
        {
          "id": "cs1_e4",
          "x": 8,
          "y": 5,
          "group": "dusk_captain",
          "label": "深淵の騎士団長",
          "roam": false,
          "strong": true
        }
      ]
    },
    "castle_2": {
      "id": "castle_2",
      "name": "魔王城 玉座の間",
      "typeLabel": "城",
      "safe": false,
      "dark": true,
      "width": 16,
      "height": 14,
      "recLevel": 23,
      "entry": {
        "x": 7,
        "y": 11
      },
      "rows": [
        "################",
        "#####.....######",
        "####..===..#####",
        "###...=.=...####",
        "##...==.==...###",
        "#..#..=.=..#...#",
        "#..#..=.=..#...#",
        "#...#.=.=.#....#",
        "##.....=......##",
        "#..##..=..##...#",
        "#..#...=...#...#",
        "##....#=#....###",
        "####...=...#####",
        "################"
      ],
      "portals": [
        {
          "x": 7,
          "y": 12,
          "toMap": "castle_1",
          "toX": 8,
          "toY": 2,
          "label": "魔王城 城門へ戻る"
        }
      ],
      "npcs": [],
      "chests": [
        {
          "id": "cs2_chest_1",
          "x": 3,
          "y": 3,
          "rewardType": "item",
          "label": "命の若葉 x3",
          "rewardId": "revive_leaf",
          "qty": 3
        },
        {
          "id": "cs2_chest_2",
          "x": 11,
          "y": 3,
          "rewardType": "item",
          "label": "月露の大瓶 x3",
          "rewardId": "moon_drop",
          "qty": 3
        },
        {
          "id": "cs2_chest_3",
          "x": 13,
          "y": 8,
          "rewardType": "gold",
          "label": "2000 G",
          "amount": 2000
        }
      ],
      "camps": [
        {
          "id": "cs2_camp_1",
          "x": 2,
          "y": 10,
          "name": "最後の灯"
        }
      ],
      "enemies": [
        {
          "id": "cs2_e1",
          "x": 2,
          "y": 6,
          "group": "castle_mix",
          "label": "魔像と怨霊と小鬼",
          "roam": true
        },
        {
          "id": "cs2_e2",
          "x": 13,
          "y": 6,
          "group": "castle_guard",
          "label": "魔像と影の騎士",
          "roam": true
        },
        {
          "id": "cs2_e3",
          "x": 7,
          "y": 5,
          "group": "castle_dragon",
          "label": "屍竜",
          "roam": false,
          "strong": true
        },
        {
          "id": "cs2_boss",
          "x": 7,
          "y": 1,
          "group": "castle_boss",
          "label": "魔王ノクス",
          "roam": false,
          "isBoss": true,
          "ending": true,
          "clearText": "魔王ノクスが崩れ落ち、城を覆っていた黄昏が晴れていく。長い旅は、ここでひとつの終わりを迎えた。"
        }
      ]
    }
  };
  // 戦闘・成長の決まった数値（ゲーム本体と図鑑の両方がここを読む）
  const RULES = {
    favMult: 2.0,           // 得意武器の威力と、壊したときの強化の倍率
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

  // サブクエスト: 町の人（giver）から受けて、達成したらその人に報告すると、ごほうびをもらえる
  // goal.kind: defeat = 受けたあとに、その印の魔物を倒す / chests = その宝箱を開ける（受ける前に開けた分も数える）
  const QUESTS = [
    { id: 'q_goblins', giver: 'village_chief', title: 'ゴブリンの群れを追い払え', text: '草原の北東に居座るゴブリンの群れを倒してほしい。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'm_e3' }] }, reward: { gold: 150, item: 'hi_potion', qty: 2 } },
    { id: 'q_meadow_chests', giver: 'village_chief', title: '草原の忘れ物', text: '草原に、旅人が置いていった宝箱が3つあるらしい。全部見つけてきておくれ。',
      goal: { kind: 'chests', targets: [{ mapId: 'world', id: 'm_chest_1' }, { mapId: 'world', id: 'm_chest_2' }, { mapId: 'world', id: 'm_chest_3' }] }, reward: { weapon: 'iron_sword' } },
    { id: 'q_forest_guard', giver: 'village_chief', title: '森の重装隊', text: '霧の深森で、重装のゴブリン隊が道をふさいでいる。蹴散らしてくれんか。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'f_e3' }] }, reward: { gold: 300, item: 'revive_leaf', qty: 1 } },
    { id: 'q_lizards', giver: 'garna_foreman', title: '岩肌トカゲの駆除', text: '山道の北に、岩肌トカゲのつがいが巣を作った。運び屋が通れなくて困っとる。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'mt_e3' }] }, reward: { gold: 500 } },
    { id: 'q_mine_chests', giver: 'garna_foreman', title: '坑道の置き荷', text: '古坑道の上層に、逃げるときに置いてきた荷が3つある。拾ってきてくれ。',
      goal: { kind: 'chests', targets: [{ mapId: 'mine_b1', id: 'b1_chest_1' }, { mapId: 'mine_b1', id: 'b1_chest_2' }, { mapId: 'mine_b1', id: 'b1_chest_3' }] }, reward: { gold: 200, item: 'mana_drop', qty: 3 } },
    { id: 'q_golem', giver: 'garna_smith', title: '鉱石ゴーレムの鉱石', text: '坑道の最深部をうろつく鉱石ゴーレム。あれを倒せば、いい鉱石が手に入るんだがな。',
      goal: { kind: 'defeat', targets: [{ mapId: 'mine_b2', id: 'b2_e3' }] }, reward: { weapon: 'starsteel_spear' } },
    { id: 'q_shells', giver: 'sail_harbormaster', title: '浜の貝殻騎士', text: '海岸の浜に、貝殻の騎士たちが居座っているの。漁師が網を干せなくて困ってるわ。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'c_e3' }] }, reward: { gold: 800 } },
    { id: 'q_sea_chests', giver: 'sail_harbormaster', title: '流れ着いた積み荷', text: '潮騒の洞窟の浅瀬に、沈んだ船の積み荷が流れ着いているはず。3つ全部、回収してきて。',
      goal: { kind: 'chests', targets: [{ mapId: 'sea_cave_1', id: 'sc1_chest_1' }, { mapId: 'sea_cave_1', id: 'sc1_chest_2' }, { mapId: 'sea_cave_1', id: 'sc1_chest_3' }] }, reward: { item: 'hi_potion', qty: 3 } },
    { id: 'q_eel', giver: 'sail_fisher', title: '深みの大ウツボ', text: '洞窟の深淵に、とんでもない大ウツボがおる。あいつを仕留めたら、わしの弓をやろう。',
      goal: { kind: 'defeat', targets: [{ mapId: 'sea_cave_2', id: 'sc2_e3' }] }, reward: { weapon: 'harpoon_bow' } },
    { id: 'q_sentinel', giver: 'frost_elder', title: '氷像の番兵', text: '雪原の北に、氷像の番兵が立っておる。村の狩人が近づけんのじゃ。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'sn_e3' }] }, reward: { gold: 1200 } },
    { id: 'q_snow_chests', giver: 'frost_elder', title: '雪に埋もれた箱', text: '雪原と氷穴に、吹雪で失くした村の箱がある。見つけてきてくれんか。',
      goal: { kind: 'chests', targets: [{ mapId: 'world', id: 'sn_chest_1' }, { mapId: 'world', id: 'sn_chest_2' }, { mapId: 'ice_cave_1', id: 'ic1_chest_2' }] }, reward: { item: 'elixir', qty: 2 } },
    { id: 'q_giant', giver: 'frost_hunter', title: '霜の巨人', text: '氷穴の最奥に、霜の巨人がいる。倒せたら、とっておきの杖をあげる。',
      goal: { kind: 'defeat', targets: [{ mapId: 'ice_cave_2', id: 'ic2_e3' }] }, reward: { weapon: 'aurora_staff' } },
    { id: 'q_captain', giver: 'dusk_pilgrim', title: '深淵の騎士団長', text: '荒野の南を、深淵の騎士団長が見回っている。あれを倒してくれ。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'dk_e3' }] }, reward: { gold: 2500 } },
    { id: 'q_castle_chests', giver: 'dusk_pilgrim', title: '城の宝物', text: '荒野と魔王城の城門に、奪われた宝がある。取り返してきてほしい。',
      goal: { kind: 'chests', targets: [{ mapId: 'world', id: 'dk_chest_1' }, { mapId: 'castle_1', id: 'cs1_chest_2' }, { mapId: 'castle_1', id: 'cs1_chest_3' }] }, reward: { item: 'elixir', qty: 3 } },
    { id: 'q_dragon', giver: 'dusk_pilgrim', title: '玉座の屍竜', text: '玉座の間には、屍竜が眠っている。……あれを鎮めてくれたら、この斧を託そう。',
      goal: { kind: 'defeat', targets: [{ mapId: 'castle_2', id: 'cs2_e3' }] }, reward: { weapon: 'ruin_axe' } }
  ];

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
    { zone: 'snow', text: '山道の東、吹雪のやんだ峠を越えて雪原へ' },
    { visit: 'snow_town', text: '雪原にある雪の村リーヴェへ' },
    { visit: 'ice_cave_1', text: '雪原の北東にある氷穴へ' },
    { visit: 'ice_cave_2', text: '氷穴の奥、凍てついた最奥へ' },
    { boss: 'ic2_boss', text: '氷穴の最奥にいる氷牙の竜を倒そう' },
    { zone: 'dusk', text: '雪原の南、黒い茨の門を抜けて黄昏の荒野へ' },
    { visit: 'castle_1', text: '荒野の南東にそびえる魔王城へ' },
    { visit: 'castle_2', text: '魔王城の奥、玉座の間へ' },
    { boss: 'cs2_boss', text: '玉座の間にいる魔王ノクスを倒そう' },
    { text: '武器を壊して、上位の記憶を集めよう' }
  ];

  // 地上の地図のその位置の地方（zoneRows の文字と zones の code で決める）。地方の無い地図は null
  function zoneAt(map, x, y) {
    if (!map || !map.zones || !map.zoneRows) return null;
    const row = map.zoneRows[y];
    const code = row && row[x];
    return (code && map.zones.find((z) => z.code === code)) || null;
  }

  window.GameData = {
    zoneAt,
    RULES,
    OBJECTIVES,
    QUESTS,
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
