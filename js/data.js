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
    hunting_bow: {
      id: 'hunting_bow', name: '狩人の短弓', kind: 'bow', icon: 'bow',
      atk: 12, matk: 0, maxDur: 14, price: 260, shatterMult: 1.7,
      breakBonus: { spd: 2, atk: 2 },
      learnSkill: 'quick_shot', learnTrait: null,
      desc: '森の狩人が使い込んだ短い弓。引きが軽く、獲物より先に矢が届く。'
    },
    flint_dagger: {
      id: 'flint_dagger', name: '火打ちの短剣', kind: 'dagger', icon: 'dagger',
      atk: 8, matk: 5, maxDur: 10, price: 220, shatterMult: 1.8,
      breakBonus: { atk: 1, matk: 2, spd: 1 },
      learnSkill: 'spark_stab', learnTrait: null,
      desc: '火打ち石を削った刃。斬りつけるたびに小さな火花が散る。'
    },
    iron_longbow: {
      id: 'iron_longbow', name: '鉄張りの長弓', kind: 'bow', icon: 'bow',
      atk: 18, matk: 0, maxDur: 18, price: 620, shatterMult: 1.8,
      breakBonus: { atk: 3, spd: 2 },
      learnSkill: 'piercing_arrow', learnTrait: null,
      desc: '鉄の板で背を固めた長弓。坑道の鍛冶屋が、岩を射抜くために打った。'
    },
    glass_sword: {
      id: 'glass_sword', name: '硝子の剣', kind: 'sword', icon: 'sword',
      atk: 16, matk: 2, maxDur: 5, price: 480, shatterMult: 2.4,
      breakBonus: { atk: 3, maxHp: 4, spd: 1 },
      learnSkill: 'shard_rain', learnTrait: null,
      desc: '坑道の奥の砂から吹いた透明な剣。五度振れば砕けるが、その欠片が敵に降りそそぐ。'
    },
    rune_staff: {
      id: 'rune_staff', name: '刻印の杖', kind: 'staff', icon: 'staff',
      atk: 5, matk: 15, maxDur: 14, price: 600, shatterMult: 1.8,
      breakBonus: { matk: 3, maxMp: 3 },
      learnSkill: 'spark_storm', learnTrait: null,
      desc: '古い文字がびっしりと刻まれた杖。文字が一つずつ光り、最後には全部が弾ける。'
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
      desc: '魔王カホウが宝物庫の奥で磨き続けた家宝の剣。一度も振るわれたことがない。六度振るえば砕け、すべてを終わらせる一閃を残す。'
    },
    // 隠し蔵（クリア後）の番人と宝箱から出る武器。何度でも手に入る
    vault_blade: {
      id: 'vault_blade', name: '蔵守の大剣', kind: 'sword', icon: 'sword', vault: true, vaultLv: 30,
      atk: 72, matk: 10, maxDur: 14, price: 0, shatterMult: 2.8,
      breakBonus: { atk: 8, def: 5, maxHp: 30 },
      learnSkill: null, learnTrait: null,
      desc: '隠し蔵の番人が背負っていた、身の丈ほどの大剣。砕けるたびに、蔵を守り続けた体の頑丈さが移ってくる。'
    },
    vault_spear: {
      id: 'vault_spear', name: '千年蔵の槍', kind: 'spear', icon: 'spear', vault: true, vaultLv: 30,
      atk: 70, matk: 0, maxDur: 12, price: 0, shatterMult: 2.8,
      breakBonus: { atk: 7, spd: 4, maxHp: 24 },
      learnSkill: null, learnTrait: null,
      desc: '千年閉ざされていた蔵の奥に立てかけてあった槍。折れるたびに、鋭さと身の軽さが残る。'
    },
    vault_staff: {
      id: 'vault_staff', name: '目録の杖', kind: 'staff', icon: 'staff', vault: true, vaultLv: 30,
      atk: 20, matk: 66, maxDur: 14, price: 0, shatterMult: 2.8,
      breakBonus: { matk: 8, maxMp: 12, maxHp: 20 },
      learnSkill: null, learnTrait: null,
      desc: '蔵の品をすべて書き留めたという杖。割れると、書かれていた魔力の覚え書きが体に染みる。'
    },
    vault_bow: {
      id: 'vault_bow', name: '封蔵の長弓', kind: 'bow', icon: 'bow', vault: true, vaultLv: 30,
      atk: 68, matk: 0, maxDur: 14, price: 0, shatterMult: 2.8,
      breakBonus: { atk: 6, spd: 5, maxHp: 20 },
      learnSkill: null, learnTrait: null,
      desc: '蔵の封を守るために置かれた長弓。砕けると、遠くを射抜く目と足の速さが残る。'
    }
  };

  // 隠し蔵の武器のほかの段。蔵のレベルが vaultLv 以上で出る（Lv.30 の段は上の4本）
  [
    { tier: 1, lv: 1, pre: '古蔵の', where: '浅い所', shatter: 2.0, names: { sword: '小剣', spear: '短槍', staff: '木杖', bow: '短弓' },
      st: { sword: [14, 2, { atk: 2, maxHp: 6 }], spear: [13, 0, { atk: 2, spd: 1, maxHp: 4 }], staff: [5, 12, { matk: 2, maxMp: 4, maxHp: 4 }], bow: [13, 0, { atk: 1, spd: 2, maxHp: 4 }] } },
    { tier: 2, lv: 6, pre: '銀蔵の', where: '中ほど', shatter: 2.2, names: { sword: '剣', spear: '槍', staff: '杖', bow: '弓' },
      st: { sword: [24, 4, { atk: 3, def: 2, maxHp: 10 }], spear: [23, 0, { atk: 3, spd: 2, maxHp: 8 }], staff: [8, 21, { matk: 3, maxMp: 6, maxHp: 6 }], bow: [22, 0, { atk: 2, spd: 3, maxHp: 6 }] } },
    { tier: 3, lv: 12, pre: '金蔵の', where: '奥', shatter: 2.4, names: { sword: '剣', spear: '槍', staff: '杖', bow: '弓' },
      st: { sword: [38, 6, { atk: 5, def: 3, maxHp: 16 }], spear: [36, 0, { atk: 4, spd: 3, maxHp: 14 }], staff: [12, 34, { matk: 5, maxMp: 8, maxHp: 12 }], bow: [35, 0, { atk: 4, spd: 4, maxHp: 12 }] } },
    { tier: 4, lv: 19, pre: '秘蔵の', where: 'さらに奥', shatter: 2.6, names: { sword: '剣', spear: '槍', staff: '杖', bow: '弓' },
      st: { sword: [52, 8, { atk: 6, def: 4, maxHp: 22 }], spear: [50, 0, { atk: 6, spd: 3, maxHp: 18 }], staff: [16, 48, { matk: 6, maxMp: 10, maxHp: 16 }], bow: [49, 0, { atk: 5, spd: 4, maxHp: 16 }] } },
    { tier: 6, lv: 50, pre: '奥蔵の', where: 'いちばん深い所', shatter: 3.0, names: { sword: '神剣', spear: '神槍', staff: '神杖', bow: '神弓' },
      st: { sword: [96, 14, { atk: 10, def: 6, maxHp: 40 }], spear: [94, 0, { atk: 9, spd: 5, maxHp: 32 }], staff: [26, 90, { matk: 10, maxMp: 16, maxHp: 28 }], bow: [92, 0, { atk: 8, spd: 6, maxHp: 28 }] } }
  ].forEach((t) => {
    Object.keys(t.names).forEach((kind) => {
      const [atk, matk, breakBonus] = t.st[kind];
      const id = `vault_${kind}_${t.tier}`;
      const name = t.pre + t.names[kind];
      WEAPONS[id] = {
        id, name, kind, icon: kind, vault: true, vaultLv: t.lv,
        atk, matk, maxDur: 14, price: 0, shatterMult: t.shatter, breakBonus,
        learnSkill: null, learnTrait: null,
        desc: `隠し蔵の${t.where}に眠っていた${name}。砕けるたびに、蔵が蓄えてきた力が体に移ってくる。`
      };
    });
  });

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
    clear_herb: {
      id: 'clear_herb', name: '気付け草', price: 30,
      kind: 'cure', power: 0, icon: 'leaf',
      desc: '仲間1人の毒・眠り・麻痺・守り下げ・攻撃下げをすべて治す。戦いの中で使う。'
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
      desc: '素早く踏み込み、武器威力1.45倍の一撃を放つ。耐久を1使う。'
    },
    guard_stance: {
      id: 'guard_stance', name: '身構える', mp: 0, target: 'self', type: 'guard',
      guardMult: 0.45, usesDurability: false,
      desc: '次の手番まで防御態勢をとり、受けるダメージを半減する。'
    },
    helm_splitter: {
      id: 'helm_splitter', name: '兜割り', mp: 4, target: 'enemy', type: 'phys_pierce',
      power: 1.65, usesDurability: true, inflict: { status: 'def_down', chance: 0.5 },
      desc: '敵の防御を貫く重撃を叩き込む。ときどき守りを下げる。耐久を1使う。'
    },
    whirlwind: {
      id: 'whirlwind', name: '旋風斬り', mp: 6, target: 'all_enemies', type: 'phys',
      power: 1.15, usesDurability: true,
      desc: '武器を大きく振り回し、敵全体を攻撃する。耐久を1使う。'
    },
    pierce_thrust: {
      id: 'pierce_thrust', name: '貫き突き', mp: 4, target: 'enemy', type: 'phys_crit',
      power: 1.5, critBonus: 0.45, usesDurability: true,
      desc: '急所を突く一撃。高い確率で会心の一撃になる。耐久を1使う。'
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
      power: 1.6, flat: 16, usesDurability: false, cures: true,
      desc: '温かな光で味方1人のHPを大きく回復する。状態異常も治す。'
    },
    blessing: {
      id: 'blessing', name: '祝福', mp: 6, target: 'all_allies', type: 'buff',
      buffMult: 1.25, rounds: 3, usesDurability: false,
      desc: '味方全員の力と魔力を、3ラウンドの間25%上げる。'
    },
    crimson_flare: {
      id: 'crimson_flare', name: '紅蓮の火球', mp: 7, target: 'all_enemies', type: 'magic',
      power: 1.45, flat: 8, usesDurability: false,
      desc: '紅蓮の炎を呼び起こし、敵全体に魔法ダメージを与える。'
    },
    twin_fang: {
      id: 'twin_fang', name: '二連撃', mp: 4, target: 'enemy', type: 'phys_multi',
      hits: 2, power: 0.85, usesDurability: true, inflict: { status: 'poison', chance: 0.3 },
      desc: '目にも留まらぬ速さで2回連続攻撃を行う。ときどき毒を与える。耐久を1使う。'
    },
    aimed_shot: {
      id: 'aimed_shot', name: '精密射撃', mp: 4, target: 'enemy', type: 'phys_pierce',
      power: 1.75, usesDurability: true,
      desc: '狙いを澄ませて防御ごと貫く鋭い一撃を放つ。耐久を1使う。'
    },
    earth_breaker: {
      id: 'earth_breaker', name: '大地砕き', mp: 8, target: 'all_enemies', type: 'phys_pierce',
      power: 1.55, usesDurability: true,
      desc: '大地ごと敵全体を砕く古鍛冶の奥義。耐久を1使う。'
    },
    rock_crush: {
      id: 'rock_crush', name: '岩砕き', mp: 5, target: 'enemy', type: 'phys_pierce',
      power: 1.8, usesDurability: true, inflict: { status: 'def_down', chance: 0.4 },
      desc: '岩盤を割る要領で、硬い守りごと叩き砕く。ときどき守りを下げる。耐久を1使う。'
    },
    cross_slash: {
      id: 'cross_slash', name: '十字斬り', mp: 7, target: 'enemy', type: 'phys_multi',
      hits: 2, power: 1.0, usesDurability: true,
      desc: '縦と横に続けて斬りつける2回攻撃。耐久を1使う。'
    },
    thunder_chain: {
      id: 'thunder_chain', name: '連鎖雷', mp: 10, target: 'all_enemies', type: 'magic',
      power: 1.6, flat: 10, usesDurability: false, inflict: { status: 'paralysis', chance: 0.2 },
      desc: '敵から敵へ走る雷で、敵全体に魔法ダメージを与える。ときどき麻痺させる。'
    },
    revive_prayer: {
      id: 'revive_prayer', name: '蘇りの祈り', mp: 12, target: 'ally_dead', type: 'revive',
      ratio: 0.4, usesDurability: false,
      desc: '倒れた仲間1人を、最大HPの40%で立ち上がらせる。'
    },
    arrow_rain: {
      id: 'arrow_rain', name: '矢の雨', mp: 7, target: 'all_enemies', type: 'phys',
      power: 1.2, usesDurability: true,
      desc: '空へ放った矢が降り注ぎ、敵全体を攻撃する。耐久を1使う。'
    },
    // ---- 上位スキル（2つの武器の記憶を重ねて閃く） ----
    aegis_slash: {
      id: 'aegis_slash', name: '護剣一閃', mp: 6, target: 'enemy', type: 'phys_guard',
      power: 1.5, guardMult: 0.5, usesDurability: true, inflict: { status: 'atk_down', chance: 0.5 },
      desc: '斬りつけながら身を固め、次の手番まで受けるダメージを半減する。ときどき攻撃を下げる。耐久を1使う。'
    },
    rending_quake: {
      id: 'rending_quake', name: '断崖割り', mp: 9, target: 'enemy', type: 'phys_pierce',
      power: 2.6, usesDurability: true,
      desc: '崖ごと割るほどの渾身の一撃。守りを貫く。耐久を1使う。'
    },
    flame_lance: {
      id: 'flame_lance', name: '炎槍', mp: 8, target: 'enemy', type: 'hybrid',
      power: 1.3, usesDurability: true,
      desc: '炎をまとった突き。力と魔力の両方が威力になる。耐久を1使う。'
    },
    mercy_rain: {
      id: 'mercy_rain', name: '慈雨', mp: 9, target: 'all_allies', type: 'heal_all',
      power: 1.0, flat: 12, usesDurability: false, cures: true,
      desc: '柔らかな光の雨で、立っている味方全員のHPを回復する。状態異常も治す。'
    },
    shadow_volley: {
      id: 'shadow_volley', name: '影縫いの雨', mp: 7, target: 'enemy', type: 'phys_multi',
      hits: 3, power: 0.75, usesDurability: true, inflict: { status: 'paralysis', chance: 0.35 },
      desc: '短剣と矢を織り交ぜた3回攻撃。ときどき麻痺させる。耐久を1使う。'
    },
    core_breaker: {
      id: 'core_breaker', name: '芯砕き', mp: 10, target: 'enemy', type: 'phys_pierce',
      power: 2.3, critBonus: 0.15, usesDurability: true, inflict: { status: 'def_down', chance: 0.4 },
      desc: '鉱脈の芯を見抜くように急所を打ち砕く。守りを貫き、会心も出やすい。ときどき守りを下げる。耐久を1使う。'
    },
    wave_slash: {
      id: 'wave_slash', name: '波返し', mp: 8, target: 'all_enemies', type: 'phys',
      power: 1.25, usesDurability: true, inflict: { status: 'atk_down', chance: 0.3 },
      desc: '寄せて返す波のように、敵全体を斬り払う。ときどき攻撃を下げる。耐久を1使う。'
    },
    tide_thrust: {
      id: 'tide_thrust', name: '潮突き', mp: 7, target: 'enemy', type: 'phys_pierce',
      power: 2.0, usesDurability: true,
      desc: '引き潮の勢いで、守りを貫く鋭い突きを放つ。耐久を1使う。'
    },
    anchor_drop: {
      id: 'anchor_drop', name: '錨落とし', mp: 10, target: 'enemy', type: 'phys_pierce',
      power: 2.4, usesDurability: true,
      desc: '錨を落とすように振り下ろす、守りを貫く重い一撃。耐久を1使う。'
    },
    tidal_wave: {
      id: 'tidal_wave', name: '大波', mp: 12, target: 'all_enemies', type: 'magic',
      power: 1.8, flat: 14, usesDurability: false,
      desc: '大きな波を呼び、敵全体に魔法ダメージを与える。'
    },
    harpoon_volley: {
      id: 'harpoon_volley', name: '銛の連射', mp: 9, target: 'enemy', type: 'phys_multi',
      hits: 3, power: 0.85, usesDurability: true,
      desc: '小さな銛を続けざまに3回放つ。耐久を1使う。'
    },
    crushing_claw: {
      id: 'crushing_claw', name: '挟み砕き', mp: 12, target: 'enemy', type: 'phys_pierce',
      power: 2.8, critBonus: 0.2, usesDurability: true, inflict: { status: 'def_down', chance: 0.5 },
      desc: '大鋏で挟んで砕く。守りを貫き、会心も出やすい。ときどき守りを下げる。耐久を1使う。'
    },
    maelstrom: {
      id: 'maelstrom', name: '渦潮', mp: 14, target: 'all_enemies', type: 'phys_pierce',
      power: 1.5, usesDurability: true,
      desc: '刀と銛を渦のように振るい、守りを貫いて敵全体を巻き込む。耐久を1使う。'
    },
    // ---- 雪原・魔王城の技 ----
    frost_edge: {
      id: 'frost_edge', name: '霜月斬り', mp: 9, target: 'enemy', type: 'phys_crit',
      power: 1.9, critBonus: 0.3, usesDurability: true,
      desc: '冴えた月のような一太刀。会心の一撃になりやすい。耐久を1使う。'
    },
    icicle_lance: {
      id: 'icicle_lance', name: '氷柱突き', mp: 9, target: 'enemy', type: 'phys_pierce',
      power: 2.2, usesDurability: true,
      desc: '氷柱のように鋭く、守りを貫く突きを放つ。耐久を1使う。'
    },
    avalanche: {
      id: 'avalanche', name: '雪崩落とし', mp: 13, target: 'all_enemies', type: 'phys_pierce',
      power: 1.4, usesDurability: true,
      desc: '雪崩のように振り下ろし、守りを貫いて敵全体を叩く。耐久を1使う。'
    },
    blizzard: {
      id: 'blizzard', name: '吹雪', mp: 14, target: 'all_enemies', type: 'magic',
      power: 2.0, flat: 18, usesDurability: false, inflict: { status: 'sleep', chance: 0.2 },
      desc: '激しい吹雪を呼び、敵全体に魔法ダメージを与える。ときどき眠らせる。'
    },
    owl_volley: {
      id: 'owl_volley', name: '梟の三射', mp: 11, target: 'enemy', type: 'phys_multi',
      hits: 3, power: 0.95, usesDurability: true, inflict: { status: 'sleep', chance: 0.25 },
      desc: '音もなく三本の矢を続けて放つ。ときどき眠らせる。耐久を1使う。'
    },
    warm_hearth: {
      id: 'warm_hearth', name: '炉端の灯', mp: 15, target: 'all_allies', type: 'heal_all',
      power: 1.3, flat: 24, usesDurability: false, cures: true,
      desc: '炉の火のような温かな光で、立っている味方全員のHPを回復する。状態異常も治す。'
    },
    glacial_breath: {
      id: 'glacial_breath', name: '氷竜の息', mp: 16, target: 'all_enemies', type: 'hybrid',
      power: 1.05, usesDurability: true,
      desc: '竜の凍える息を吐く。力と魔力の両方が威力になり、敵全体に届く。耐久を1使う。'
    },
    eclipse_slash: {
      id: 'eclipse_slash', name: '月蝕斬り', mp: 15, target: 'all_enemies', type: 'hybrid',
      power: 1.0, usesDurability: true, inflict: { status: 'sleep', chance: 0.25 },
      desc: '光と影を一度に振るう。力と魔力の両方が威力になり、敵全体を斬る。ときどき眠らせる。耐久を1使う。'
    },
    abyss_thrust: {
      id: 'abyss_thrust', name: '深淵突き', mp: 13, target: 'enemy', type: 'phys_pierce',
      power: 2.6, critBonus: 0.15, usesDurability: true,
      desc: '底なしの闇のように深く突く。守りを貫き、会心も出やすい。耐久を1使う。'
    },
    ruin_crash: {
      id: 'ruin_crash', name: '滅砕', mp: 16, target: 'enemy', type: 'phys_pierce',
      power: 3.2, usesDurability: true,
      desc: '城門すら崩す、守りを貫く渾身の一撃。耐久を1使う。'
    },
    meteor: {
      id: 'meteor', name: '流星', mp: 19, target: 'all_enemies', type: 'magic',
      power: 2.3, flat: 26, usesDurability: false,
      desc: '星を降らせ、敵全体に大きな魔法ダメージを与える。'
    },
    shadow_storm: {
      id: 'shadow_storm', name: '影の驟雨', mp: 14, target: 'all_enemies', type: 'phys_multi',
      hits: 2, power: 0.8, usesDurability: true, inflict: { status: 'poison', chance: 0.3 },
      desc: '影の矢を降らせ、敵全体に2回ずつ攻撃する。ときどき毒を与える。耐久を1使う。'
    },
    oblivion: {
      id: 'oblivion', name: '終焉の一閃', mp: 22, target: 'all_enemies', type: 'phys_pierce',
      power: 2.0, usesDurability: true,
      desc: 'すべてを終わらせる一閃。守りを貫いて敵全体を斬る。耐久を1使う。'
    },
    frozen_cross: {
      id: 'frozen_cross', name: '凍十字', mp: 14, target: 'enemy', type: 'phys_multi',
      hits: 2, power: 1.35, critBonus: 0.1, usesDurability: true,
      desc: '剣と矛で十字に斬り裂く2回攻撃。会心も少し出やすい。耐久を1使う。'
    },
    quick_shot: {
      id: 'quick_shot', name: '早撃ち', mp: 2, target: 'enemy', type: 'phys_crit',
      power: 1.3, critBonus: 0.15, usesDurability: true,
      desc: '構える前に矢を放つ。武器威力1.3倍で、会心が出やすい。耐久を1使う。'
    },
    spark_stab: {
      id: 'spark_stab', name: '火花突き', mp: 3, target: 'enemy', type: 'hybrid',
      power: 1.2, usesDurability: true, inflict: { status: 'paralysis', chance: 0.3 },
      desc: '火花をまとった突き。力と魔力の両方が威力になる。ときどき麻痺させる。耐久を1使う。'
    },
    piercing_arrow: {
      id: 'piercing_arrow', name: '岩通し', mp: 6, target: 'enemy', type: 'phys_pierce',
      power: 1.85, usesDurability: true,
      desc: '岩も通す重い矢。敵の守りを貫く。耐久を1使う。'
    },
    shard_rain: {
      id: 'shard_rain', name: '玻璃の雨', mp: 5, target: 'all_enemies', type: 'phys',
      power: 1.1, critBonus: 0.1, usesDurability: true,
      desc: '刃の欠片を散らし、敵全体を斬る。会心も少し出やすい。耐久を1使う。'
    },
    spark_storm: {
      id: 'spark_storm', name: '刻印の嵐', mp: 9, target: 'all_enemies', type: 'magic',
      power: 1.5, flat: 10, usesDurability: false,
      desc: '刻印を弾けさせ、敵全体に魔法ダメージを与える。'
    },
    hawk_rain: {
      id: 'hawk_rain', name: '鷹の驟雨', mp: 10, target: 'all_enemies', type: 'phys_pierce',
      power: 1.15, usesDurability: true,
      desc: '空から射下ろす矢の雨。敵全体の守りを貫く。耐久を1使う。'
    },
    blaze_fang: {
      id: 'blaze_fang', name: '焔牙', mp: 8, target: 'enemy', type: 'hybrid',
      power: 1.65, critBonus: 0.1, usesDurability: true,
      desc: '短剣の火花と杖の炎を重ねた一撃。力と魔力の両方が大きな威力になる。耐久を1使う。'
    },
    frost_flare: {
      id: 'frost_flare', name: '氷炎', mp: 13, target: 'enemy', type: 'magic',
      power: 2.6, flat: 20, usesDurability: false,
      desc: '炎と氷を一度にぶつける。一体に大きな魔法ダメージを与える。'
    },
    timber_quake: {
      id: 'timber_quake', name: '大樹倒し', mp: 12, target: 'all_enemies', type: 'phys_pierce',
      power: 1.25, usesDurability: true,
      desc: '大木を倒すように斧を振り下ろし、敵全体の守りを貫く。耐久を1使う。'
    },
    riptide_lance: {
      id: 'riptide_lance', name: '引き潮の二段突き', mp: 9, target: 'enemy', type: 'phys_multi',
      hits: 2, power: 1.15, usesDurability: true,
      desc: '突いて引き、もう一度突く2回攻撃。耐久を1使う。'
    },
    arcane_tide: {
      id: 'arcane_tide', name: '刻印の大潮', mp: 16, target: 'all_enemies', type: 'magic',
      power: 2.1, flat: 20, usesDurability: false,
      desc: '刻印の光を大潮に乗せ、敵全体に大きな魔法ダメージを与える。'
    },
    twilight_lance: {
      id: 'twilight_lance', name: '黄昏の槍撃', mp: 16, target: 'enemy', type: 'hybrid',
      power: 1.8, usesDurability: true,
      desc: '剣の光と槍の闇を重ねた突き。力と魔力の両方が大きな威力になる。耐久を1使う。'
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
    },
    { id: 'c_hawk', weapons: ['yew_bow', 'iron_longbow'], skill: 'hawk_rain' },
    {
      id: 'c_keen', weapons: ['hunting_bow', 'snowowl_bow'],
      trait: { id: 'trait_keen', name: '鷹の目', desc: '会心の確率が10%上がる' }
    },
    {
      id: 'c_echo', weapons: ['glass_sword', 'crystal_dagger'],
      trait: { id: 'trait_echo', name: '残響', desc: '武器が砕けたとき、最大MPの20%を回復する' }
    },
    { id: 'c_blaze', weapons: ['flint_dagger', 'ember_rod'], skill: 'blaze_fang' },
    { id: 'c_frost_flare', weapons: ['oak_staff', 'aurora_staff'], skill: 'frost_flare' },
    { id: 'c_timber', weapons: ['woodcut_axe', 'glacier_axe'], skill: 'timber_quake' },
    { id: 'c_riptide', weapons: ['hunter_spear', 'coral_spear'], skill: 'riptide_lance' },
    { id: 'c_arcane', weapons: ['rune_staff', 'pearl_staff'], skill: 'arcane_tide' }
  ];

  // 主人公の候補の4人。最初に選んだ1人が主人公になり、ほかの3人はそれぞれの故郷で仲間になる
  // home: 故郷の町（始まる場所・倒れたときに戻る場所）/ recruitNpc: 故郷で仲間になるときに話しかける人
  const CHARACTER_DEFS = {
    hero: {
      id: 'hero', name: 'メグ', role: '村の少女', type: 'バランス',
      favKinds: ['sword', 'bow'],
      favDesc: '剣・弓。威力と破壊ボーナスが2倍',
      base: { maxHp: 36, maxMp: 14, atk: 8, matk: 6, def: 5, spd: 8 },
      growth: { maxHp: 6, maxMp: 2, atk: 2, matk: 2, def: 1, spd: 1 },
      startWeapon: 'rusty_sword',
      home: { mapId: 'village', label: 'エルダ村・炉端亭', area: '南西のエルダ村' },
      recruitNpc: 'join_aira',
      joinText: '南西の小さな村で、祖父の鍛冶場を手伝って育った少女。剣も弓もそつなく使いこなす。',
      pickText: '何でもそつなくこなす。剣と弓が得意。',
      opening: [
        'エルダ村の鍛冶場の火は、ここ何年も細るばかりだった。大陸じゅうの武器が、どこかへしまい込まれていくのだという。',
        'ある朝、祖父の金床の前で、メグの胸に「鍛冶の印」が浮かび上がった。武器を壊すほど強くなる、古い鍛冶の神の加護だ。',
        '同じ印を持つ者が、大陸の四隅に一人ずついる。大陸の真ん中、黄昏の荒野には、魔王カホウの城がそびえている。'
      ],
      ending: [
        '魔王カホウは家宝のかけらの前に崩れ落ち、大陸の真ん中に久しぶりの日差しが戻った。',
        '城にしまい込まれていた武器は大陸じゅうへ戻り、メグはエルダ村の鍛冶場に、ふたたび大きな火を入れた。',
        '祖父いわく「戻ってきた武器の修理だけで、あと十年は食っていける」。',
        '壊れた武器の記憶は、今も一行の中に生きている。'
      ]
    },
    luciel: {
      id: 'luciel', name: 'コナ', role: '魔族の姫', type: '攻撃',
      favKinds: ['spear', 'staff'],
      favDesc: '槍・杖。威力と破壊ボーナスが2倍',
      base: { maxHp: 34, maxMp: 18, atk: 11, matk: 11, def: 3, spd: 9 },
      growth: { maxHp: 6, maxMp: 3, atk: 3, matk: 3, def: 1, spd: 1 },
      startWeapon: 'hunter_spear',
      home: { mapId: 'vespa', label: '隠れ里ヴェスパ・夜鳴亭', area: '南東の隠れ里ヴェスパ' },
      recruitNpc: 'join_luciel',
      joinText: '南東の隠れ里で暮らす魔族の姫、コナ・ニスル。触れた物をよく粉にする。力も魔力も高いが、守りは薄い。兄カホウに王座を奪われた。',
      pickText: '力も魔力もいちばん高いが、守りが薄い。槍と杖が得意。',
      opening: [
        '兄カホウ・ニスルが王座を奪った夜、魔王城は黒い茨に閉ざされ、大陸の真ん中は黄昏に沈んだ。',
        '城を追われた妹のコナは、隠れ里ヴェスパで息をひそめてきた。兄がなぜ裏切ったのか、今もわからない。',
        'ある夜、その胸に「鍛冶の印」が浮かび上がった。武器を壊すほど強くなる、古い鍛冶の神の加護だ。触れた物をことごとく粉にしてきたこの手が、初めて役に立つ時が来た。'
      ],
      ending: [
        '魔王カホウは家宝のかけらの前に崩れ落ち、魔王城に朝の光が差し込んだ。',
        '「お前が王になれば、城の宝はすべて粉になる。だから、わたしが……」　兄の言葉に、コナは何も言い返せなかった。図星だったからだ。',
        'コナは王座に座り、最初の命令を出した。「宝物庫の鍵は、兄上が持っていてよい。ただし、武器は皆に貸し出すこと」',
        '壊れた武器の記憶は、今も一行の中に生きている。'
      ]
    },
    rosetta: {
      id: 'rosetta', name: 'サイハ', role: '女海賊のボス', type: '体力・力・速さ',
      favKinds: ['axe', 'dagger'],
      favDesc: '斧・短剣。威力と破壊ボーナスが2倍',
      base: { maxHp: 46, maxMp: 8, atk: 11, matk: 2, def: 5, spd: 11 },
      growth: { maxHp: 8, maxMp: 1, atk: 3, matk: 0, def: 1, spd: 2 },
      startWeapon: 'woodcut_axe',
      home: { mapId: 'harbor_town', label: '港町セイラ・かもめ亭', area: '北西の港町セイラ' },
      recruitNpc: 'join_rosetta',
      joinText: '北西の港町セイラを根城にする海賊団のボス。体力と力と速さに優れるが、魔法は苦手。船の舵輪を魔王に持ち去られた。',
      pickText: '体力・力・速さが高いが、魔法は苦手。斧と短剣が得意。',
      opening: [
        '魔王が城に閉じこもってから海は荒れ、サイハの船は港につながれたままだ。',
        '舵輪が無いのだ。あの夜、黒い影が「これは家宝にふさわしい」とつぶやき、船から外して持ち去った。',
        '怒りと退屈が限界に達したボスの胸に、ある朝「鍛冶の印」が浮かび上がった。「武器をぶっ壊すほど強くなる？　上等じゃないか」'
      ],
      ending: [
        '魔王カホウは家宝のかけらの前に崩れ落ち、荒れていた海は凪いだ。',
        'サイハは宝物庫から舵輪を取り返し、まだ誰も見たことのない海の向こうへ漕ぎ出していった。',
        'その舵輪は出航して三日目に、ボス自身の手でへし折られた。',
        '壊れた武器の記憶は、今も一行の中に生きている。'
      ]
    },
    serena: {
      id: 'serena', name: 'コパミ', role: '聖女', type: '回復・補助',
      favKinds: ['staff'],
      favDesc: '杖。魔法威力と破壊ボーナスが2倍',
      base: { maxHp: 30, maxMp: 24, atk: 4, matk: 10, def: 4, spd: 7 },
      growth: { maxHp: 5, maxMp: 4, atk: 1, matk: 3, def: 1, spd: 1 },
      startWeapon: 'oak_staff',
      startSkills: ['healing_light', 'blessing'],
      home: { mapId: 'snow_town', label: '雪の村リーヴェ・白樺亭', area: '北東の雪の村リーヴェ' },
      recruitNpc: 'join_serena',
      joinText: '北東の雪の村リーヴェの聖堂に仕える聖女。癒しの光と、仲間を強くする祝福を使う。祈るたびに、よく杖を折る。',
      pickText: '回復と、仲間を強くする祝福が使える。杖が得意。',
      opening: [
        '雪の村リーヴェの聖堂で祈っていたコパミは、黄昏に沈む大陸の夢を見た。',
        '夢の中で、鍛冶の神は告げた。「大陸の武器が、しまい込まれて泣いている。壊して、回せ」',
        '目を覚ますと、その手には「鍛冶の印」が浮かび、握っていた杖は木っ端微塵になっていた。'
      ],
      ending: [
        '魔王カホウは家宝のかけらの前に崩れ落ち、大陸に穏やかな光が戻った。',
        'コパミはリーヴェの聖堂へ帰り、旅で出会ったすべての人と、壊れたすべての武器のために祈った。',
        '祈りの最中に、また杖が折れた。',
        '壊れた武器の記憶は、今も一行の中に生きている。'
      ]
    }
  };
  // 前の版の仲間の id → 今の id（v0.36 で4人を入れ替えた）
  const OLD_CHAR_IDS = { gard: 'rosetta', lila: 'serena', seth: 'luciel' };

  const ENEMIES = {
    slime: {
      id: 'slime', name: '青スライム', art: 'slime',
      maxHp: 53, atk: 12, def: 1, spd: 5, exp: 14, gold: 20,
      dropWeapon: 'rusty_sword', dropRate: 0.28, dropItem: 'potion'
    },
    goblin: {
      id: 'goblin', name: '野良ゴブリン', art: 'goblin',
      maxHp: 68, atk: 17, def: 2, spd: 8, exp: 24, gold: 34,
      dropWeapon: 'thief_dagger', dropRate: 0.25, dropItem: 'potion'
    },
    wolf: {
      id: 'wolf', name: '霧森の狼', art: 'wolf',
      maxHp: 110, atk: 26, def: 3, spd: 12, exp: 34, gold: 43,
      dropWeapon: 'hunter_spear', dropRate: 0.22, dropItem: 'mana_drop'
    },
    wisp: {
      id: 'wisp', name: '古祠の鬼火', art: 'wisp',
      maxHp: 121, atk: 30, def: 5, spd: 10, exp: 43, gold: 59,
      dropWeapon: 'sunlight_staff', dropRate: 0.25, dropItem: 'mana_drop',
      move: { name: '惑わしの灯', status: 'sleep', rate: 0.25, power: 0 }
    },
    hobgoblin: {
      id: 'hobgoblin', name: '重装ゴブリン', art: 'goblin',
      maxHp: 200, atk: 35, def: 6, spd: 7, exp: 63, gold: 84,
      dropWeapon: 'guardian_blade', dropRate: 0.28, dropItem: 'hi_potion',
      move: { name: '盾打ち', status: 'def_down', rate: 0.25, power: 1.0 }
    },
    // 四隅の故郷のまわりの弱い魔物（v0.35）
    tide_slime: {
      id: 'tide_slime', name: '潮スライム', art: 'slime',
      maxHp: 53, atk: 12, def: 1, spd: 5, exp: 14, gold: 20,
      dropWeapon: 'thief_dagger', dropRate: 0.28, dropItem: 'potion'
    },
    beach_crab: {
      id: 'beach_crab', name: 'ハマガニ', art: 'crab',
      maxHp: 72, atk: 16, def: 3, spd: 6, exp: 24, gold: 34,
      dropWeapon: 'woodcut_axe', dropRate: 0.25, dropItem: 'potion'
    },
    snow_slime: {
      id: 'snow_slime', name: '雪スライム', art: 'slime',
      maxHp: 53, atk: 12, def: 1, spd: 5, exp: 14, gold: 20,
      dropWeapon: 'oak_staff', dropRate: 0.28, dropItem: 'potion'
    },
    frost_goblin: {
      id: 'frost_goblin', name: '霜ゴブリン', art: 'goblin',
      maxHp: 68, atk: 17, def: 2, spd: 8, exp: 24, gold: 34,
      dropWeapon: 'yew_bow', dropRate: 0.25, dropItem: 'mana_drop'
    },
    night_bat: {
      id: 'night_bat', name: '夜霧コウモリ', art: 'bat',
      maxHp: 50, atk: 13, def: 1, spd: 10, exp: 14, gold: 20,
      dropWeapon: null, dropRate: 0, dropItem: 'mana_drop',
      move: { name: '夜霧の羽音', status: 'sleep', rate: 0.2, power: 0 }
    },
    night_goblin: {
      id: 'night_goblin', name: '夜霧ゴブリン', art: 'goblin',
      maxHp: 68, atk: 17, def: 2, spd: 8, exp: 24, gold: 34,
      dropWeapon: 'hunter_spear', dropRate: 0.25, dropItem: 'potion'
    },
    boss_grana: {
      id: 'boss_grana', name: '錆びた巨像・グラナ', art: 'golem', isBoss: true,
      maxHp: 761, atk: 45, def: 8, spd: 6, exp: 294, gold: 613,
      dropWeapon: 'forge_hammer', dropRate: 1.0, dropItem: 'hi_potion',
      move: { name: '錆の拳', status: 'def_down', rate: 0.3, power: 1.15 },
      tactics: {
        rage: { at: 0.5, atkMult: 1.25, spdAdd: 0, line: '錆びた体の奥で、炉のような火がともった！' },
        charge: { rate: 0.3, name: '大地砕き', power: 1.6 }
      }
    },
    cave_bat: {
      id: 'cave_bat', name: '坑道コウモリ', art: 'bat',
      maxHp: 125, atk: 34, def: 4, spd: 16, exp: 58, gold: 61,
      dropWeapon: null, dropRate: 0, dropItem: 'mana_drop',
      move: { name: '超音波', status: 'sleep', rate: 0.25, power: 0 }
    },
    kobold: {
      id: 'kobold', name: '坑掘りコボルド', art: 'kobold',
      maxHp: 168, atk: 43, def: 8, spd: 9, exp: 71, gold: 85,
      dropWeapon: 'miner_pick', dropRate: 0.12, dropItem: 'potion',
      move: { name: '砂かけ', status: 'atk_down', rate: 0.25, power: 0.5 }
    },
    rock_lizard: {
      id: 'rock_lizard', name: '岩肌トカゲ', art: 'lizard',
      maxHp: 280, atk: 50, def: 12, spd: 7, exp: 106, gold: 114,
      dropWeapon: 'black_iron_sword', dropRate: 0.08, dropItem: 'hi_potion',
      move: { name: '毒の牙', status: 'poison', rate: 0.3, power: 1.0 }
    },
    ore_golem: {
      id: 'ore_golem', name: '鉱石ゴーレム', art: 'golem',
      maxHp: 842, atk: 70, def: 16, spd: 5, exp: 194, gold: 204,
      dropWeapon: 'mithril_bow', dropRate: 0.08, dropItem: 'hi_potion',
      move: { name: '岩落とし', status: 'def_down', rate: 0.25, power: 1.15 }
    },
    old_kobold: {
      id: 'old_kobold', name: '古参コボルド', art: 'kobold',
      maxHp: 380, atk: 66, def: 11, spd: 10, exp: 105, gold: 115,
      dropWeapon: 'miner_pick', dropRate: 0.12, dropItem: 'hi_potion',
      move: { name: 'つるはし振り', status: 'def_down', rate: 0.25, power: 1.1 }
    },
    dark_bat: {
      id: 'dark_bat', name: '闇コウモリ', art: 'bat',
      maxHp: 260, atk: 58, def: 6, spd: 17, exp: 85, gold: 80,
      dropWeapon: null, dropRate: 0, dropItem: 'mana_drop',
      move: { name: '吸血', status: 'poison', rate: 0.25, power: 0.9 }
    },
    boss_volg: {
      id: 'boss_volg', name: '黒鉄の大蛇・ヴォルグ', art: 'serpent', isBoss: true, actions: 2,
      maxHp: 1404, atk: 49, def: 12, spd: 11, exp: 630, gold: 900,
      dropWeapon: 'volg_fang', dropRate: 1.0, dropItem: null,
      move: { name: '猛毒の牙', status: 'poison', rate: 0.3, power: 1.0 },
      tactics: {
        rage: { at: 0.5, atkMult: 1.15, spdAdd: 4, line: 'ヴォルグの鱗が逆立ち、動きが速くなった！' },
        summon: { rate: 0.3, ids: ['rock_lizard', 'cave_bat'], count: 1, max: 2 }
      }
    },
    jelly: {
      id: 'jelly', name: '浮かびクラゲ', art: 'jelly',
      maxHp: 332, atk: 70, def: 10, spd: 12, exp: 125, gold: 95,
      dropWeapon: null, dropRate: 0, dropItem: 'mana_drop',
      move: { name: 'しびれ触手', status: 'paralysis', rate: 0.3, power: 0.8 }
    },
    fishman: {
      id: 'fishman', name: '磯の半魚人', art: 'fishman',
      maxHp: 578, atk: 91, def: 14, spd: 11, exp: 150, gold: 122,
      dropWeapon: 'coral_spear', dropRate: 0.1, dropItem: 'hi_potion'
    },
    ghost_sailor: {
      id: 'ghost_sailor', name: '彷徨う船乗り', art: 'wisp',
      maxHp: 520, atk: 95, def: 8, spd: 14, exp: 150, gold: 128,
      dropWeapon: 'cutlass', dropRate: 0.1, dropItem: 'potion',
      move: { name: '船乗りの子守歌', status: 'sleep', rate: 0.25, power: 0 }
    },
    abyss_fishman: {
      id: 'abyss_fishman', name: '深海の半魚人', art: 'fishman',
      maxHp: 760, atk: 108, def: 18, spd: 12, exp: 200, gold: 160,
      dropWeapon: 'coral_spear', dropRate: 0.1, dropItem: 'hi_potion',
      move: { name: '深海の槍', status: 'def_down', rate: 0.25, power: 1.1 }
    },
    drowned_captain: {
      id: 'drowned_captain', name: '沈んだ船長', art: 'wisp',
      maxHp: 700, atk: 112, def: 12, spd: 15, exp: 210, gold: 190,
      dropWeapon: 'cutlass', dropRate: 0.12, dropItem: 'hi_potion',
      move: { name: '呪いの号令', status: 'atk_down', rate: 0.25, power: 0.8 }
    },
    shell_knight: {
      id: 'shell_knight', name: '貝殻の騎士', art: 'crab',
      maxHp: 717, atk: 78, def: 26, spd: 6, exp: 205, gold: 168,
      dropWeapon: 'shell_dagger', dropRate: 0.08, dropItem: 'hi_potion',
      move: { name: '泡吹き', status: 'atk_down', rate: 0.25, power: 0.5 }
    },
    deep_eel: {
      id: 'deep_eel', name: '深みの大ウツボ', art: 'serpent',
      maxHp: 1411, atk: 107, def: 16, spd: 15, exp: 345, gold: 264,
      dropWeapon: 'harpoon_bow', dropRate: 0.08, dropItem: 'revive_leaf',
      move: { name: '電撃', status: 'paralysis', rate: 0.25, power: 1.0 }
    },
    boss_karkinos: {
      id: 'boss_karkinos', name: '大鋏の主・カルキノス', art: 'crab', isBoss: true, actions: 2,
      maxHp: 2405, atk: 66, def: 24, spd: 9, exp: 1405, gold: 1440,
      dropWeapon: 'karkinos_claw', dropRate: 1.0, dropItem: null,
      move: { name: '甲羅砕きの鋏', status: 'def_down', rate: 0.3, power: 1.15 },
      tactics: {
        charge: { rate: 0.25, name: '大鋏の断ち切り', power: 1.8 },
        heal: { at: 0.5, rate: 0.5, ratio: 0.12, max: 2, name: '甲羅にこもる' }
      }
    },
    // ---- 白霜の雪原・氷穴（目安 Lv.15〜19） ----
    snow_wolf: {
      id: 'snow_wolf', name: '雪原の白狼', art: 'wolf',
      maxHp: 799, atk: 111, def: 14, spd: 17, exp: 230, gold: 170,
      dropWeapon: 'snowowl_bow', dropRate: 0.08, dropItem: 'hi_potion'
    },
    frost_wisp: {
      id: 'frost_wisp', name: '氷の精', art: 'wisp',
      maxHp: 714, atk: 105, def: 12, spd: 15, exp: 215, gold: 175,
      dropWeapon: null, dropRate: 0, dropItem: 'mana_drop',
      move: { name: '凍える吐息', status: 'sleep', rate: 0.25, power: 0.6 }
    },
    yeti: {
      id: 'yeti', name: '雪男', art: 'yeti',
      maxHp: 1088, atk: 126, def: 20, spd: 8, exp: 275, gold: 200,
      dropWeapon: 'hearth_staff', dropRate: 0.08, dropItem: 'hi_potion',
      move: { name: '雄叫び', status: 'atk_down', rate: 0.2, power: 0, all: true }
    },
    ice_sentinel: {
      id: 'ice_sentinel', name: '氷像の番兵', art: 'golem',
      maxHp: 2000, atk: 125, def: 26, spd: 6, exp: 495, gold: 360,
      dropWeapon: 'frost_dagger', dropRate: 0.08, dropItem: 'revive_leaf',
      move: { name: '氷の槌', status: 'def_down', rate: 0.25, power: 1.1 }
    },
    frost_drake: {
      id: 'frost_drake', name: '若い氷竜', art: 'dragon',
      maxHp: 952, atk: 132, def: 22, spd: 13, exp: 300, gold: 230,
      dropWeapon: 'glacier_axe', dropRate: 0.08, dropItem: 'elixir',
      move: { name: '凍てつく息', status: 'paralysis', rate: 0.2, power: 0.55, all: true }
    },
    frost_giant: {
      id: 'frost_giant', name: '霜の巨人', art: 'yeti',
      maxHp: 2400, atk: 146, def: 24, spd: 7, exp: 570, gold: 420,
      dropWeapon: 'frost_dagger', dropRate: 0.08, dropItem: 'elixir'
    },
    boss_frosbel: {
      id: 'boss_frosbel', name: '氷牙の竜・フロスベル', art: 'dragon', isBoss: true, actions: 2,
      maxHp: 2755, atk: 54, def: 26, spd: 12, exp: 2600, gold: 2400,
      dropWeapon: 'frost_fang', dropRate: 1.0, dropItem: null,
      move: { name: '氷牙の息', status: 'paralysis', rate: 0.25, power: 0.7, all: true },
      tactics: {
        summon: { rate: 0.25, ids: ['frost_wisp', 'snow_wolf'], count: 2, max: 2 },
        charge: { rate: 0.25, name: '凍てつく大嵐', power: 1.3, all: true }
      }
    },
    // ---- 黄昏の荒野・魔王城（目安 Lv.20〜25） ----
    imp: {
      id: 'imp', name: '黄昏の小鬼', art: 'goblin',
      maxHp: 1020, atk: 133, def: 18, spd: 18, exp: 350, gold: 270,
      dropWeapon: null, dropRate: 0, dropItem: 'moon_drop',
      move: { name: '毒針', status: 'poison', rate: 0.3, power: 0.9 }
    },
    wraith: {
      id: 'wraith', name: '荒野の怨霊', art: 'wisp',
      maxHp: 1105, atk: 142, def: 16, spd: 16, exp: 370, gold: 290,
      dropWeapon: 'star_staff', dropRate: 0.06, dropItem: 'mana_drop',
      move: { name: '呪いのささやき', status: 'sleep', rate: 0.2, power: 0, all: true }
    },
    shade_knight: {
      id: 'shade_knight', name: '影の騎士', art: 'knight',
      maxHp: 1292, atk: 145, def: 30, spd: 10, exp: 390, gold: 280,
      dropWeapon: 'soul_dagger', dropRate: 0.08, dropItem: 'elixir',
      move: { name: '影縛り', status: 'atk_down', rate: 0.25, power: 0.9 }
    },
    gargoyle: {
      id: 'gargoyle', name: '城壁の魔像', art: 'golem',
      maxHp: 1530, atk: 151, def: 34, spd: 8, exp: 430, gold: 300,
      dropWeapon: 'ruin_axe', dropRate: 0.06, dropItem: 'hi_potion',
      move: { name: '石の爪', status: 'def_down', rate: 0.25, power: 1.1 }
    },
    abyss_captain: {
      id: 'abyss_captain', name: '深淵の騎士団長', art: 'knight',
      maxHp: 3520, atk: 149, def: 34, spd: 11, exp: 780, gold: 560,
      dropWeapon: 'abyss_lance', dropRate: 0.1, dropItem: 'revive_leaf',
      move: { name: '深淵の一撃', status: 'paralysis', rate: 0.25, power: 1.1 }
    },
    bone_dragon: {
      id: 'bone_dragon', name: '屍竜', art: 'dragon',
      maxHp: 4400, atk: 150, def: 30, spd: 12, exp: 910, gold: 650,
      dropWeapon: 'shadow_bow', dropRate: 0.1, dropItem: 'elixir',
      move: { name: '腐毒の息', status: 'poison', rate: 0.25, power: 0.6, all: true }
    },
    boss_noctis: {
      id: 'boss_noctis', name: '魔王カホウ', art: 'demon', isBoss: true, actions: 2,
      maxHp: 4800, atk: 75, def: 34, spd: 14, exp: 6500, gold: 6000,
      dropWeapon: 'demon_blade', dropRate: 1.0, dropItem: null,
      move: { name: '黄昏の重圧', status: 'def_down', rate: 0.25, power: 0.6, all: true },
      tactics: {
        rage: { at: 0.5, atkMult: 1.2, spdAdd: 3, line: '魔王カホウの影がふくれ上がった！' },
        charge: { rate: 0.25, name: '黄昏の終焉', power: 1.2, all: true, rageOnly: true },
        summon: { rate: 0.2, ids: ['imp', 'wraith', 'shade_knight'], count: 1, max: 2 },
        heal: { at: 0.35, rate: 0.5, ratio: 0.08, max: 1, name: '闇を吸う' }
      }
    }
  };

  const ENCOUNTER_GROUPS = {
    meadow_weak: ['slime', 'slime'],
    meadow_mix: ['slime', 'goblin'],
    meadow_strong: ['goblin', 'goblin'],
    coast_weak: ['tide_slime', 'tide_slime'],
    coast_mix: ['tide_slime', 'beach_crab'],
    coast_strong: ['beach_crab', 'beach_crab'],
    snowfield_weak: ['snow_slime', 'snow_slime'],
    snowfield_mix: ['snow_slime', 'frost_goblin'],
    snowfield_strong: ['frost_goblin', 'frost_goblin'],
    hills_weak: ['night_bat', 'night_bat'],
    hills_mix: ['night_bat', 'night_goblin'],
    hills_strong: ['night_goblin', 'night_goblin'],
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
    mine_deep_mix: ['old_kobold', 'rock_lizard', 'dark_bat'],
    mine_deep_bats: ['dark_bat', 'dark_bat', 'cave_bat'],
    mine_deep_golem: ['ore_golem', 'kobold', 'rock_lizard'],
    deep_mix2: ['abyss_fishman', 'ghost_sailor', 'jelly'],
    deep_ghost: ['drowned_captain', 'ghost_sailor', 'fishman'],
    deep_eel2: ['deep_eel', 'fishman', 'jelly'],
    ice1_wisp: ['frost_wisp', 'snow_wolf', 'snow_wolf'],
    ice1_yeti: ['yeti', 'frost_wisp', 'snow_wolf'],
    ice1_sentinel: ['ice_sentinel', 'snow_wolf'],
    ice2_drakes: ['frost_drake', 'frost_drake', 'frost_wisp'],
    ice2_mix: ['yeti', 'frost_drake', 'frost_wisp'],
    ice2_giant: ['frost_giant', 'frost_wisp', 'snow_wolf'],
    castle2_mix: ['gargoyle', 'wraith', 'shade_knight'],
    castle2_guard: ['gargoyle', 'shade_knight', 'imp'],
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
          "toX": 7,
          "toY": 35,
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
            "clear_herb",
            "mana_drop",
            "revive_leaf"
          ],
          "text": "「使い潰してナンボだ！　武器ってのは、しまっとくもんじゃねえ。壊れた分だけお前さん自身が強くなるのが、この世界の流儀さ。」"
        },
        {
          "id": "village_chief",
          "x": 9,
          "y": 2,
          "name": "村長バルド",
          "icon": "npc",
          "kind": "talk",
          "text": "「この大陸の真ん中、黄昏の荒野に魔王の城がある。近ごろ武器がとんと出回らんのは、魔王が大陸じゅうの宝を城にしまい込んでおるからだという噂じゃ。まずは東の霧森の古祠へ行ってみてはどうじゃ。巨像が、何やら大事そうに背負っておるらしい。」"
        },
        {
          "id": "join_aira",
          "x": 3,
          "y": 4,
          "name": "村の少女メグ",
          "icon": "npc",
          "kind": "recruit",
          "charId": "hero",
          "text": "「その印……わたしの胸にも浮かんだの。魔族のお姫さま？　怖くなんかないよ。……え、触った物がみんな粉になる？　だいじょうぶ、うちは鍛冶屋だから、また打てばいいもん！」",
          "textBy": {
            "luciel": "「その印……わたしの胸にも浮かんだの。魔族のお姫さま？　怖くなんかないよ。……え、触った物がみんな粉になる？　だいじょうぶ、うちは鍛冶屋だから、また打てばいいもん！」",
            "rosetta": "「海賊のボスが、こんな村に？　あ、その印！　わたしにもあるの。おじいちゃんの剣を持って、ついて行ってもいい？」",
            "serena": "「聖女さまが、わざわざこの村まで……！　わたしにも同じ印があるんです。一緒に連れて行ってください！」"
          }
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
      "height": 42,
      "recLevel": 1,
      "entry": {
        "x": 7,
        "y": 35
      },
      "rows": [
        "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
        "~:~~~~~~~~::::::~~~~~~~~~~~######.....####...........~~~~~~~",
        "~:~~~~~~:::....::::::#######...###.....##........T..~~~~~T~~",
        "~::~~~~~:............###..##....##.=...##..TTTT.TT..~##~##T~",
        "~:::::::=...........##...#.#....#..=..##....T...T..#.~~~~~T~",
        "~:......=...........##=====#...=====..##.....=======.~~~~~T~",
        "~:......=~:.....T..##.=#.###...=...#..##.~...=.....#.~~~~~T~",
        "~:......=::.......##..=..#.....=#......##~...=..##....~~~..~",
        "~:......========================================...........~",
        "~:.........=......#......#.###..........##....~=...........~",
        "~:.........=...~:.##......#########.....###.##.=T.......#.~~",
        "~:.:::::...=..:::..##.....########...#..###.~..=..........~~",
        "~:::~~~:.===~~~~...##...############.....##....=......##.~~~",
        "~::~~~~~~=~~...~~~~~#######..~~###......#######=##.....#~~~~",
        "~:::~~~..=........######........#####.######.##=.####.###~~~",
        "~~~~.....=......~:#######.....~....#######.....=....###~###~",
        "~:...~:..=.....:::######.~....~...#####........=......~~###~",
        "~~..:::~:=........###.#.........#.#####........======.~~~##~",
        "~~:...:::================.....#T#.##.####....~.=#...=.~~~##~",
        "~~:.....#=###....##.....=..##.#...##..#####....=....=.~~~##~",
        "~::......=.......##.#...=##...#.......##.##..T.=..#.=..~~~#~",
        "~:.~======:.......##....=============.##...#...=.##.====###~",
        "~::::..##=:..~:....##~~~...~~~=.....=..#...#...=........###~",
        "~..~:..#:=#.:::....###~#~~#~~~=.....=..##......=.......####~",
        "~::::....=..........#####~~~..=.....============......#####~",
        "~:.......=====:##....####~~~##=~~...~~.##......=...~..#####~",
        "~:.......####=:####.########T#====.....##.....#=.##########~",
        "~:....###...#=#####.########TT.##=##..#########=#.....#####~",
        "~:####.##....=#.######TTTTTTTTTT.=T###########T=T.....T..##~",
        "~#####.......=....####TTTTTTTTTTT=T.##########.=====#.T....~",
        "~:........T..=.....~TTTT...TTTTT.=...~T####TTTT....=..TT...~",
        "~:........T..=.....~...........T.=...~~......TTTTT.=..TT...~",
        "~.........T..=.....~....~~~==================..TTT.=.......~",
        "~.........T..=.....~~.~....=TT........~~..~.=......=..TTT..~",
        "~......=====================..TTTTT.TTT~~...========.TTTTT.~",
        "~:.....=.......T....~~~~...=.~.TTTTTTTTT~~.........=T~~~~~.~",
        "~T.....=.T..TTTT.....~TTTT.=...TTTTTTTTTT~T........=~~~~~~~~",
        "~T...................~TTTT.=====.TTTTTTTT~TT...~...~~~~~~~~~",
        "~.:...............::~TT~TTT..T.TTTTTTTTTT~TT.TT....~~~~~~~~~",
        "~~:::::........:~~~~~~~~TTTTTTTTTTTTTTTT~TTTTTT...~~~~~~~T~~",
        "~~~~~~:::::::T::~~~~~~~TTTTTTTTTTTTTTTTT~TTTTTT~~~~~~~~~~~~~",
        "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~"
      ],
      "zones": [
        {
          "id": "coast",
          "name": "潮風の海岸",
          "typeLabel": "海岸",
          "recLevel": 1,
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
          "recLevel": 1,
          "code": "s"
        },
        {
          "id": "shore",
          "name": "潮騒の磯",
          "typeLabel": "磯",
          "recLevel": 11,
          "code": "w"
        },
        {
          "id": "dusk",
          "name": "黄昏の荒野",
          "typeLabel": "荒野",
          "recLevel": 20,
          "code": "d"
        },
        {
          "id": "icefield",
          "name": "凍てつく氷原",
          "typeLabel": "氷原",
          "recLevel": 15,
          "code": "e"
        },
        {
          "id": "meadow",
          "name": "エルダ草原",
          "typeLabel": "草原",
          "recLevel": 1,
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
          "id": "hills",
          "name": "夜霧の丘",
          "typeLabel": "丘",
          "recLevel": 1,
          "code": "n"
        }
      ],
      "portals": [
        {
          "x": 7,
          "y": 36,
          "toMap": "village",
          "toX": 6,
          "toY": 7,
          "label": "はじまりの村 エルダへ"
        },
        {
          "x": 31,
          "y": 37,
          "toMap": "shrine",
          "toX": 7,
          "toY": 11,
          "label": "森の古祠へ"
        },
        {
          "x": 26,
          "y": 5,
          "toMap": "mine_town",
          "toX": 6,
          "toY": 7,
          "label": "鉱夫の町ガルナへ"
        },
        {
          "x": 35,
          "y": 3,
          "toMap": "mine_b1",
          "toX": 5,
          "toY": 11,
          "label": "古坑道へ"
        },
        {
          "x": 8,
          "y": 4,
          "toMap": "harbor_town",
          "toX": 6,
          "toY": 7,
          "label": "港町セイラへ"
        },
        {
          "x": 4,
          "y": 21,
          "toMap": "sea_cave_1",
          "toX": 1,
          "toY": 5,
          "label": "潮騒の洞窟へ"
        },
        {
          "x": 51,
          "y": 5,
          "toMap": "snow_town",
          "toX": 5,
          "toY": 7,
          "label": "雪の村 リーヴェへ"
        },
        {
          "x": 55,
          "y": 21,
          "toMap": "ice_cave_1",
          "toX": 6,
          "toY": 12,
          "label": "氷穴へ"
        },
        {
          "x": 30,
          "y": 21,
          "toMap": "castle_1",
          "toX": 8,
          "toY": 12,
          "label": "魔王城へ",
          "requiresBosses": [
            "s_boss",
            "b2_boss",
            "sc2_boss",
            "ic2_boss"
          ],
          "lockedText": "黒い茨が城門を固く閉ざしている。四方の地に巣くう主をすべて倒せば、茨もほどけるだろうか。"
        },
        {
          "x": 51,
          "y": 36,
          "toMap": "vespa",
          "toX": 6,
          "toY": 7,
          "label": "隠れ里 ヴェスパへ"
        }
      ],
      "npcs": [
        {
          "id": "forest_peddler",
          "x": 32,
          "y": 33,
          "name": "森の行商人",
          "icon": "bag",
          "kind": "shop",
          "stockWeapons": [
            "iron_sword",
            "berserk_axe",
            "knight_lance",
            "sunlight_staff",
            "ember_rod",
            "yew_bow",
            "hunting_bow",
            "flint_dagger"
          ],
          "stockItems": [
            "potion",
            "clear_herb",
            "hi_potion",
            "mana_drop",
            "revive_leaf"
          ],
          "text": "「おや、こんな霧の奥まで物好きな旅人だね。壊しがいのある武器を揃えてあるよ。」"
        },
        {
          "id": "dusk_smith",
          "x": 28,
          "y": 18,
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
            "clear_herb",
            "elixir",
            "mana_drop",
            "moon_drop",
            "revive_leaf"
          ],
          "text": "「こんな荒野まで来るとはな。魔王の城には、一度も使われてねえ武器が山ほど眠ってるそうだ。鍛冶屋として、こんなに腹の立つ話はねえ。壊しがいのある得物を持っていけ。」"
        },
        {
          "id": "dusk_pilgrim",
          "x": 33,
          "y": 19,
          "name": "荒野の巡礼者",
          "icon": "npc",
          "kind": "talk",
          "text": "「魔王の城を見に来たのか。ここでは誰もが、何かを失って立っている。わしは家宝の壺を、魔王に『預かる』と持っていかれた。……頼みを聞いてくれるなら、礼はしよう。」"
        },
        {
          "id": "deep_cave_meadow",
          "x": 12,
          "y": 33,
          "name": "古い洞穴",
          "icon": "npc",
          "chip": "cave_entrance",
          "kind": "deep",
          "text": "洞穴の奥から、隠し蔵へ続く細い道が延びている。目録があれば入れそうだ。"
        },
        {
          "id": "deep_cave_forest",
          "x": 27,
          "y": 31,
          "name": "古い洞穴",
          "icon": "npc",
          "chip": "cave_entrance",
          "kind": "deep",
          "text": "洞穴の奥から、隠し蔵へ続く細い道が延びている。目録があれば入れそうだ。"
        },
        {
          "id": "deep_cave_hills",
          "x": 53,
          "y": 30,
          "name": "古い洞穴",
          "icon": "npc",
          "chip": "cave_entrance",
          "kind": "deep",
          "text": "洞穴の奥から、隠し蔵へ続く細い道が延びている。目録があれば入れそうだ。"
        },
        {
          "id": "deep_cave_coast",
          "x": 12,
          "y": 6,
          "name": "古い洞穴",
          "icon": "npc",
          "chip": "cave_entrance",
          "kind": "deep",
          "text": "洞穴の奥から、隠し蔵へ続く細い道が延びている。目録があれば入れそうだ。"
        },
        {
          "id": "deep_cave_mountain",
          "x": 31,
          "y": 4,
          "name": "古い洞穴",
          "icon": "npc",
          "chip": "cave_entrance",
          "kind": "deep",
          "text": "洞穴の奥から、隠し蔵へ続く細い道が延びている。目録があれば入れそうだ。"
        },
        {
          "id": "deep_cave_snow",
          "x": 50,
          "y": 3,
          "name": "古い洞穴",
          "icon": "npc",
          "chip": "cave_entrance",
          "kind": "deep",
          "text": "洞穴の奥から、隠し蔵へ続く細い道が延びている。目録があれば入れそうだ。"
        },
        {
          "id": "deep_cave_shore",
          "x": 10,
          "y": 20,
          "name": "古い洞穴",
          "icon": "npc",
          "chip": "cave_entrance",
          "kind": "deep",
          "text": "洞穴の奥から、隠し蔵へ続く細い道が延びている。目録があれば入れそうだ。"
        },
        {
          "id": "deep_cave_icefield",
          "x": 51,
          "y": 21,
          "name": "古い洞穴",
          "icon": "npc",
          "chip": "cave_entrance",
          "kind": "deep",
          "text": "洞穴の奥から、隠し蔵へ続く細い道が延びている。目録があれば入れそうだ。"
        },
        {
          "id": "deep_cave_dusk",
          "x": 29,
          "y": 20,
          "name": "古い洞穴",
          "icon": "npc",
          "chip": "cave_entrance",
          "kind": "deep",
          "text": "洞穴の奥から、隠し蔵へ続く細い道が延びている。目録があれば入れそうだ。"
        }
      ],
      "chests": [
        {
          "id": "m_chest_1",
          "x": 15,
          "y": 40,
          "rewardType": "weapon",
          "rewardId": "guardian_blade",
          "label": "守人の盾剣"
        },
        {
          "id": "m_chest_2",
          "x": 2,
          "y": 30,
          "rewardType": "weapon",
          "rewardId": "sunlight_staff",
          "label": "木漏れ日の杖"
        },
        {
          "id": "m_chest_3",
          "x": 18,
          "y": 38,
          "rewardType": "gold",
          "amount": 65,
          "label": "65 G"
        },
        {
          "id": "f_chest_1",
          "x": 24,
          "y": 35,
          "rewardType": "weapon",
          "rewardId": "crystal_dagger",
          "label": "玻璃の短剣"
        },
        {
          "id": "f_chest_2",
          "x": 37,
          "y": 33,
          "rewardType": "weapon",
          "rewardId": "berserk_axe",
          "label": "荒くれの戦斧"
        },
        {
          "id": "f_chest_3",
          "x": 35,
          "y": 29,
          "rewardType": "item",
          "rewardId": "hi_potion",
          "qty": 2,
          "label": "上薬草の霊薬 x2"
        },
        {
          "id": "mtn_chest_1",
          "x": 38,
          "y": 3,
          "rewardType": "gold",
          "amount": 300,
          "label": "300 G"
        },
        {
          "id": "mtn_chest_2",
          "x": 23,
          "y": 11,
          "rewardType": "item",
          "rewardId": "hi_potion",
          "qty": 2,
          "label": "上薬草の霊薬 x2"
        },
        {
          "id": "cst_chest_1",
          "x": 2,
          "y": 26,
          "rewardType": "gold",
          "amount": 500,
          "label": "500 G"
        },
        {
          "id": "cst_chest_2",
          "x": 17,
          "y": 25,
          "rewardType": "item",
          "rewardId": "revive_leaf",
          "qty": 2,
          "label": "命の若葉 x2"
        },
        {
          "id": "sn_chest_1",
          "x": 53,
          "y": 25,
          "rewardType": "gold",
          "label": "800 G",
          "amount": 800
        },
        {
          "id": "sn_chest_2",
          "x": 42,
          "y": 16,
          "rewardType": "item",
          "label": "月露の大瓶 x2",
          "rewardId": "moon_drop",
          "qty": 2
        },
        {
          "id": "dk_chest_1",
          "x": 22,
          "y": 21,
          "rewardType": "gold",
          "label": "1200 G",
          "amount": 1200
        },
        {
          "id": "dk_chest_2",
          "x": 34,
          "y": 15,
          "rewardType": "item",
          "label": "霊樹の雫 x2",
          "rewardId": "elixir",
          "qty": 2
        },
        {
          "id": "cc_chest_1",
          "x": 2,
          "y": 12,
          "rewardType": "gold",
          "amount": 60,
          "label": "60 G"
        },
        {
          "id": "cc_chest_2",
          "x": 17,
          "y": 2,
          "rewardType": "weapon",
          "rewardId": "crystal_dagger",
          "label": "玻璃の短剣"
        },
        {
          "id": "sf_chest_1",
          "x": 57,
          "y": 11,
          "rewardType": "gold",
          "amount": 60,
          "label": "60 G"
        },
        {
          "id": "sf_chest_2",
          "x": 42,
          "y": 3,
          "rewardType": "weapon",
          "rewardId": "sunlight_staff",
          "label": "木漏れ日の杖"
        },
        {
          "id": "hl_chest_1",
          "x": 44,
          "y": 38,
          "rewardType": "gold",
          "amount": 60,
          "label": "60 G"
        },
        {
          "id": "hl_chest_2",
          "x": 58,
          "y": 30,
          "rewardType": "weapon",
          "rewardId": "knight_lance",
          "label": "古騎士の槍"
        }
      ],
      "camps": [
        {
          "id": "m_camp_1",
          "x": 9,
          "y": 35,
          "name": "草原の焚き火"
        },
        {
          "id": "f_camp_1",
          "x": 29,
          "y": 34,
          "name": "森の焚き火"
        },
        {
          "id": "mtn_camp_1",
          "x": 28,
          "y": 7,
          "name": "山道の焚き火"
        },
        {
          "id": "cst_camp_1",
          "x": 6,
          "y": 19,
          "name": "磯の焚き火"
        },
        {
          "id": "sn_camp_1",
          "x": 49,
          "y": 22,
          "name": "氷原の焚き火"
        },
        {
          "id": "dk_camp_1",
          "x": 32,
          "y": 23,
          "name": "荒野の焚き火"
        },
        {
          "id": "cc_camp_1",
          "x": 6,
          "y": 7,
          "name": "海岸の焚き火"
        },
        {
          "id": "sf_camp_1",
          "x": 48,
          "y": 6,
          "name": "雪原の焚き火"
        },
        {
          "id": "hl_camp_1",
          "x": 48,
          "y": 33,
          "name": "丘の焚き火"
        }
      ],
      "enemies": [
        {
          "id": "m_e1",
          "x": 4,
          "y": 31,
          "group": "meadow_weak",
          "label": "青スライム",
          "roam": true,
          "zone": "meadow"
        },
        {
          "id": "m_e2",
          "x": 15,
          "y": 37,
          "group": "meadow_mix",
          "label": "ゴブリン",
          "roam": true,
          "zone": "meadow"
        },
        {
          "id": "m_e3",
          "x": 17,
          "y": 30,
          "group": "meadow_strong",
          "label": "ゴブリンの群れ",
          "roam": false,
          "strong": true,
          "zone": "meadow"
        },
        {
          "id": "m_e4",
          "x": 3,
          "y": 39,
          "group": "meadow_weak",
          "label": "青スライム",
          "roam": true,
          "zone": "meadow"
        },
        {
          "id": "f_e1",
          "x": 22,
          "y": 31,
          "group": "forest_wolf",
          "label": "霧森の狼",
          "roam": true,
          "zone": "forest"
        },
        {
          "id": "f_e2",
          "x": 35,
          "y": 34,
          "group": "forest_wisp",
          "label": "鬼火と狼",
          "roam": true,
          "zone": "forest"
        },
        {
          "id": "f_e3",
          "x": 26,
          "y": 37,
          "group": "forest_heavy",
          "label": "重装ゴブリン隊",
          "roam": false,
          "strong": true,
          "zone": "forest"
        },
        {
          "id": "f_e4",
          "x": 36,
          "y": 30,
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
          "y": 9,
          "group": "mine_kobold",
          "label": "坑掘りコボルド",
          "roam": true,
          "zone": "mountain"
        },
        {
          "id": "mt_e3",
          "x": 38,
          "y": 2,
          "group": "mine_lizards",
          "label": "岩肌トカゲのつがい",
          "roam": false,
          "strong": true,
          "zone": "mountain"
        },
        {
          "id": "c_e1",
          "x": 3,
          "y": 17,
          "group": "sea_jelly",
          "label": "クラゲの群れ",
          "roam": true,
          "zone": "shore"
        },
        {
          "id": "c_e2",
          "x": 14,
          "y": 22,
          "group": "sea_fish",
          "label": "半魚人とクラゲ",
          "roam": true,
          "zone": "shore"
        },
        {
          "id": "c_e3",
          "x": 15,
          "y": 16,
          "group": "sea_shell",
          "label": "貝殻の騎士たち",
          "roam": false,
          "strong": true,
          "zone": "shore"
        },
        {
          "id": "sn_e1",
          "x": 50,
          "y": 19,
          "group": "snow_wolves",
          "label": "白狼の群れ",
          "roam": true,
          "zone": "icefield"
        },
        {
          "id": "sn_e2",
          "x": 54,
          "y": 23,
          "group": "snow_wisp",
          "label": "氷の精と白狼",
          "roam": true,
          "zone": "icefield"
        },
        {
          "id": "sn_e3",
          "x": 53,
          "y": 16,
          "group": "snow_sentinel",
          "label": "氷像の番兵",
          "roam": false,
          "strong": true,
          "zone": "icefield"
        },
        {
          "id": "sn_e4",
          "x": 42,
          "y": 22,
          "group": "snow_yeti",
          "label": "雪男と氷の精",
          "roam": true,
          "zone": "icefield"
        },
        {
          "id": "dk_e1",
          "x": 24,
          "y": 16,
          "group": "dusk_imps",
          "label": "小鬼の群れ",
          "roam": true,
          "zone": "dusk"
        },
        {
          "id": "dk_e2",
          "x": 36,
          "y": 18,
          "group": "dusk_wraith",
          "label": "怨霊と小鬼",
          "roam": true,
          "zone": "dusk"
        },
        {
          "id": "dk_e3",
          "x": 26,
          "y": 22,
          "group": "dusk_captain",
          "label": "深淵の騎士団長",
          "roam": false,
          "strong": true,
          "zone": "dusk"
        },
        {
          "id": "dk_e4",
          "x": 35,
          "y": 26,
          "group": "dusk_knights",
          "label": "影の騎士と怨霊",
          "roam": true,
          "zone": "dusk"
        },
        {
          "id": "cc_e1",
          "x": 5,
          "y": 10,
          "group": "coast_weak",
          "label": "潮スライム",
          "roam": true,
          "zone": "coast"
        },
        {
          "id": "cc_e2",
          "x": 15,
          "y": 4,
          "group": "coast_mix",
          "label": "潮スライムとハマガニ",
          "roam": true,
          "zone": "coast"
        },
        {
          "id": "cc_e3",
          "x": 16,
          "y": 11,
          "group": "coast_strong",
          "label": "ハマガニのつがい",
          "roam": false,
          "zone": "coast",
          "strong": true
        },
        {
          "id": "sf_e1",
          "x": 55,
          "y": 9,
          "group": "snowfield_weak",
          "label": "雪スライム",
          "roam": true,
          "zone": "snow"
        },
        {
          "id": "sf_e2",
          "x": 43,
          "y": 11,
          "group": "snowfield_mix",
          "label": "雪スライムと霜ゴブリン",
          "roam": true,
          "zone": "snow"
        },
        {
          "id": "sf_e3",
          "x": 57,
          "y": 7,
          "group": "snowfield_strong",
          "label": "霜ゴブリンの群れ",
          "roam": false,
          "zone": "snow",
          "strong": true
        },
        {
          "id": "hl_e1",
          "x": 45,
          "y": 37,
          "group": "hills_weak",
          "label": "夜霧コウモリ",
          "roam": true,
          "zone": "hills"
        },
        {
          "id": "hl_e2",
          "x": 56,
          "y": 31,
          "group": "hills_mix",
          "label": "夜霧コウモリとゴブリン",
          "roam": true,
          "zone": "hills"
        },
        {
          "id": "hl_e3",
          "x": 58,
          "y": 35,
          "group": "hills_strong",
          "label": "夜霧ゴブリンの群れ",
          "roam": false,
          "zone": "hills",
          "strong": true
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
        "ccccccccccccccccccccmmmmmmmddmmmmmmmmmmmmmssssssssssssssssss",
        "cccccccccwwwwwwwcccccmmmddddddddmmmmmmmmmsssssssssssssssssse",
        "cccccccwwwwwwwwwwwwwwdddddddddddddmmmmmmmseeeeeeeessssssseee",
        "wcccwwwwwwwwwwwwwwwwdddddddddddddddddmddeeeeeeeeeeeeeseeeeee",
        "wwwwwwwwwwwwwwwwwwwddddddddddddddddddddeeeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwwwwwwwwwwwddddddddddddddddddddeeeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwwwwwwwwwwddddddddddddddddddddeeeeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwwwwwwwwwwdddddddddddddddddddddeeeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwwwwwwwwwwdddddddddddddddddddddeeeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwwwwwwwwwwwddddddddddddddddddddeeeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwwwwwwwwwwwwddddddddddddddddddddeeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwwwwwwwwwwwwddddddddddddddddddddeeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwwwwwwwwwwwwwddddddddddddddddddddeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwwwwwwwwwwwwwwddddddddddddddddddeeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwwwwwwwwwwwwwdddddddfffdddddddddeeeeeeeeeeeeeeeeeeee",
        "wwwwwwwwwggggwwwwwwwwddddfffffffffdddddeeeeeeeeeennnnnneeeee",
        "wwwwwwgggggggggggwwwwdffffffffffffffdddeeeeeeennnnnnnnnnnnnn",
        "wwggggggggggggggggggffffffffffffffffffneeeennnnnnnnnnnnnnnnn",
        "ggggggggggggggggggggffffffffffffffffffnnnnnnnnnnnnnnnnnnnnnn",
        "ggggggggggggggggggggffffffffffffffffffnnnnnnnnnnnnnnnnnnnnnn",
        "ggggggggggggggggggggfffffffffffffffffffnnnnnnnnnnnnnnnnnnnnn",
        "ggggggggggggggggggggffffffffffffffffffffnnnnnnnnnnnnnnnnnnnn",
        "gggggggggggggggggggggfffffffffffffffffffnnnnnnnnnnnnnnnnnnnn",
        "gggggggggggggggggggggffffffffffffffffffffnnnnnnnnnnnnnnnnnnn",
        "ggggggggggggggggggggggffffffffffffffffffffnnnnnnnnnnnnnnnnnn",
        "ggggggggggggggggggggggffffffffffffffffffffnnnnnnnnnnnnnnnnnn",
        "gggggggggggggggggggggfffffffffffffffffffffnnnnnnnnnnnnnnnnnn",
        "ggggggggggggggggggggfffffffffffffffffffffnnnnnnnnnnnnnnnnnnn",
        "gggggggggggggggggggffffffffffffffffffffffnnnnnnnnnnnnnnnnnnn",
        "gggggggggggggggggggfffffffffffffffffffffnnnnnnnnnnnnnnnnnnnn"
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
          "toX": 30,
          "toY": 37,
          "label": "エルダ地方へ出る"
        }
      ],
      "npcs": [],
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
          "clearText": "巨像が崩れ落ちると、その背中から桐の箱が転がり出た。焼き印には「ニスル家 家宝 其の一 天地無用」。"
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
          "toX": 25,
          "toY": 5,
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
            "ember_rod",
            "iron_longbow",
            "glass_sword",
            "rune_staff"
          ],
          "stockItems": [
            "potion",
            "clear_herb",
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
          "text": "「北の古坑道の奥に、黒鉄を喰らう大蛇が棲みついちまった。掘った端から鉄を呑み込んじまうもんで、町は火が消えたようだ。奥は灯りが届かねえ、足元に気をつけな。」"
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
          "toX": 35,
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
          "group": "mine_deep_mix",
          "label": "古参コボルドとトカゲ",
          "roam": true
        },
        {
          "id": "b2_e2",
          "x": 11,
          "y": 7,
          "group": "mine_deep_bats",
          "label": "闇コウモリの群れ",
          "roam": true
        },
        {
          "id": "b2_e3",
          "x": 7,
          "y": 6,
          "group": "mine_deep_golem",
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
          "clearText": "大蛇が倒れると、その腹から黒鉄の武器がざらざらとこぼれ出た。どれも布で丁寧に包まれ、「家宝 其の二」の札が付いている。"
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
      "recLevel": 1,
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
          "toX": 8,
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
          "cost": 20,
          "text": "「潮風で冷えただろう。魚のスープと、波の音がよく聞こえる部屋があるよ。20Gだ。」"
        },
        {
          "id": "sail_shop",
          "x": 5,
          "y": 3,
          "name": "港の武具店",
          "icon": "anvil",
          "kind": "shop",
          "stockWeapons": [
            "rusty_sword",
            "iron_sword",
            "woodcut_axe",
            "hunter_spear",
            "oak_staff",
            "thief_dagger",
            "yew_bow",
            "cutlass",
            "coral_spear",
            "anchor_axe",
            "pearl_staff",
            "harpoon_bow",
            "black_iron_sword",
            "lantern_staff",
            "iron_longbow",
            "rune_staff"
          ],
          "stockItems": [
            "potion",
            "clear_herb",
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
          "text": "「南の潮騒の磯にある洞窟に、大鋏の主が棲みついてから船が出せないの。何かを大事そうに抱えて、ちっとも離さないそうよ。磯の魔物は手強いから、腕を上げてから行ってね。」"
        },
        {
          "id": "sail_fisher",
          "x": 3,
          "y": 5,
          "name": "老漁師ヨハン",
          "icon": "npc",
          "kind": "talk",
          "text": "「刀と銛、杖と弓……海の道具も、二つ使い切れば覚えることがあるらしい。わしの祖父がそう言っとった。」"
        },
        {
          "id": "join_rosetta",
          "x": 2,
          "y": 6,
          "name": "海賊サイハ",
          "icon": "npc",
          "kind": "recruit",
          "charId": "rosetta",
          "text": "「村の娘が一人で旅を？　気に入った！　あたしにも同じ印がある。斧でも短剣でもへし折ってやるから、連れて行きな！」",
          "textBy": {
            "hero": "「村の娘が一人で旅を？　気に入った！　あたしにも同じ印がある。斧でも短剣でもへし折ってやるから、連れて行きな！」",
            "luciel": "「魔族の姫さまとはね。……あんたの兄貴、うちの船の舵輪を『家宝にする』って持っていったんだよ。海賊と姫、悪くない組み合わせだ。取り返しに行こうじゃないか！」",
            "serena": "「聖女さまが海賊を誘うってのかい？　ハハッ、面白い。退屈してたところさ、ついて行くよ！」"
          }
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
          "toY": 21,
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
          "group": "deep_mix2",
          "label": "深海の半魚人と船乗り",
          "roam": true
        },
        {
          "id": "sc2_e2",
          "x": 12,
          "y": 6,
          "group": "deep_ghost",
          "label": "沈んだ船長と船乗り",
          "roam": true
        },
        {
          "id": "sc2_e3",
          "x": 7,
          "y": 5,
          "group": "deep_eel2",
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
          "clearText": "大鋏の主が崩れ落ちると、鋏に抱え込んでいた宝箱が開いた。中には船の錨と、「家宝 其の三 濡らすな」と書かれた札。洞窟に穏やかな潮騒が戻った。"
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
      "recLevel": 1,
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
          "toX": 50,
          "toY": 5,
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
          "cost": 20,
          "text": "「吹雪の中をよく来たね。薪はたっぷりあるよ。温かい寝床で休むなら20Gだ。」"
        },
        {
          "id": "frost_shop",
          "x": 2,
          "y": 2,
          "name": "雪国の武具店",
          "icon": "anvil",
          "kind": "shop",
          "stockWeapons": [
            "rusty_sword",
            "iron_sword",
            "woodcut_axe",
            "hunter_spear",
            "oak_staff",
            "thief_dagger",
            "yew_bow",
            "frost_sword",
            "ice_halberd",
            "glacier_axe",
            "aurora_staff",
            "snowowl_bow",
            "coral_spear",
            "pearl_staff",
            "hunting_bow",
            "glass_sword"
          ],
          "stockItems": [
            "potion",
            "clear_herb",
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
          "text": "「南の凍てつく氷原に、氷穴という洞窟がある。その最奥に氷牙の竜が眠っておる。竜は何かを冷やして守っておるらしい。氷原の魔物は強い。慌てずに力をつけるのじゃ。」"
        },
        {
          "id": "frost_hunter",
          "x": 10,
          "y": 3,
          "name": "狩人トーヴァ",
          "icon": "npc",
          "kind": "talk",
          "text": "「剣と矛、杖と弓。雪国の道具も、二つ使い切ると何か閃くらしいよ。祖父は、それで極光を見たって言ってた。」"
        },
        {
          "id": "join_serena",
          "x": 3,
          "y": 5,
          "name": "聖女コパミ",
          "icon": "npc",
          "kind": "recruit",
          "charId": "serena",
          "text": "「あなたにも印が……。夢で見た通りです。癒しと祝福の力で、あなたの旅を支えさせてください。……杖は、よく折れますけれど。」",
          "textBy": {
            "hero": "「あなたにも印が……。夢で見た通りです。癒しと祝福の力で、あなたの旅を支えさせてください。……杖は、よく折れますけれど。」",
            "luciel": "「魔族の姫……。いいえ、夢で見たのはあなたでした。聖女と魔族が手を取り合う日が来たのですね。お供します。」",
            "rosetta": "「海賊の方が、こんな雪の村まで。その印、わたしにもあります。どうか、皆さまの傷を癒させてください。」"
          }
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
          "toX": 54,
          "toY": 21,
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
          "group": "ice1_wisp",
          "label": "氷の精と白狼の群れ",
          "roam": true
        },
        {
          "id": "ic1_e2",
          "x": 4,
          "y": 5,
          "group": "ice1_yeti",
          "label": "雪男と氷の精と白狼",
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
          "group": "ice1_sentinel",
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
          "group": "ice2_drakes",
          "label": "若い氷竜の群れ",
          "roam": true
        },
        {
          "id": "ic2_e2",
          "x": 3,
          "y": 7,
          "group": "ice2_mix",
          "label": "雪男と氷竜と氷の精",
          "roam": true
        },
        {
          "id": "ic2_e3",
          "x": 7,
          "y": 7,
          "group": "ice2_giant",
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
          "clearText": "氷牙の竜が崩れ落ちると、氷穴に張りつめていた冷気がゆるんだ。奥の氷室には、凍らせた家宝がずらりと並んでいる。札には「其の四 要冷蔵」。"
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
          "toX": 30,
          "toY": 22,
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
      "npcs": [
        {
          "id": "cs2_kahou",
          "x": 8,
          "y": 1,
          "name": "宝物庫番 カホウ",
          "icon": "npc",
          "kind": "deep",
          "requiresEnding": true,
          "text": "「宝物庫の奥には、わしにも数え切れぬほどの隠し蔵がある。目録を持っていくがよい」"
        }
      ],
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
          "group": "castle2_mix",
          "label": "魔像と怨霊と影の騎士",
          "roam": true
        },
        {
          "id": "cs2_e2",
          "x": 13,
          "y": 6,
          "group": "castle2_guard",
          "label": "魔像と影の騎士と小鬼",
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
          "label": "魔王カホウ",
          "roam": false,
          "isBoss": true,
          "ending": true,
          "clearText": "「よせ、それは五百年ものの……！」　魔王カホウ・ニスルが掲げた家宝の盾が、粉々に砕け散った。玉座の間を覆っていた黄昏が、ばさりと落ちる。それは、宝物を日焼けから守るための、大きな日よけの幕だった。長い旅は、ここでひとつの終わりを迎えた。"
        }
      ]
    },
    "vespa": {
      "id": "vespa",
      "name": "隠れ里 ヴェスパ",
      "typeLabel": "里",
      "safe": true,
      "width": 12,
      "height": 9,
      "recLevel": 1,
      "entry": {
        "x": 6,
        "y": 7
      },
      "rows": [
        "TTTTT##TTTTT",
        "TT#...~...#T",
        "T#....~~...T",
        "T#.........T",
        "TT........TT",
        "T~~.......TT",
        "T~~...=...#T",
        "TTT...=..TTT",
        "TTTTTT=TTTTT"
      ],
      "portals": [
        {
          "x": 6,
          "y": 8,
          "toMap": "world",
          "toX": 51,
          "toY": 35,
          "label": "エルダ地方へ出る"
        }
      ],
      "npcs": [
        {
          "id": "vespa_inn",
          "x": 3,
          "y": 1,
          "name": "宿屋「夜鳴亭」",
          "icon": "inn",
          "kind": "inn",
          "cost": 15,
          "text": "「霧の夜はよく眠れるのさ。15Gで休んでいくかい？」"
        },
        {
          "id": "vespa_shop",
          "x": 9,
          "y": 1,
          "name": "里の武具屋",
          "icon": "anvil",
          "kind": "shop",
          "stockWeapons": [
            "rusty_sword",
            "iron_sword",
            "woodcut_axe",
            "hunter_spear",
            "oak_staff",
            "thief_dagger",
            "yew_bow",
            "knight_lance",
            "ember_rod",
            "crystal_dagger",
            "hunting_bow",
            "flint_dagger"
          ],
          "stockItems": [
            "potion",
            "clear_herb",
            "mana_drop",
            "revive_leaf"
          ],
          "text": "「人の町には売っていない品もあるよ。壊すつもりで使っておくれ。」"
        },
        {
          "id": "vespa_elder",
          "x": 3,
          "y": 3,
          "name": "里長ザイン",
          "icon": "npc",
          "kind": "talk",
          "text": "「カホウ様が魔王城を奪ってから、魔族の多くはこの里に隠れ住んでおる。皆は王座を狙った野心ゆえと言うが……あの方は昔から、拾った小石まで桐の箱にしまうお方でな。北の荒野の城には、四方のぬしを鎮めてから挑むがよい。」"
        },
        {
          "id": "vespa_watch",
          "x": 10,
          "y": 3,
          "name": "見張りのミラ",
          "icon": "npc",
          "kind": "talk",
          "text": "「西の霧の深森と、北の凍てつく氷原。森のほうが、まだ魔物が弱いよ。」"
        },
        {
          "id": "join_luciel",
          "x": 5,
          "y": 4,
          "name": "魔族の姫コナ",
          "icon": "npc",
          "kind": "recruit",
          "charId": "luciel",
          "text": "「人の娘が、この隠れ里まで来るとはな。……その印、わたしにもある。兄カホウを討つなら、この槍を貸そう。ただし、わたしの槍はよく折れる。覚悟しておけ。」",
          "textBy": {
            "hero": "「人の娘が、この隠れ里まで来るとはな。……その印、わたしにもある。兄カホウを討つなら、この槍を貸そう。ただし、わたしの槍はよく折れる。覚悟しておけ。」",
            "rosetta": "「海賊か。気に入らぬ連中と思っていたが、その印を持つなら話は別だ。兄を討つまで、手を組もう。」",
            "serena": "「聖女がわたしを誘うのか。……いいだろう。魔族と人が並んで歩けるか、確かめてみたい。」"
          }
        }
      ],
      "chests": [
        {
          "id": "vs_chest_1",
          "x": 8,
          "y": 4,
          "rewardType": "item",
          "rewardId": "mana_drop",
          "qty": 2,
          "label": "星露の小瓶 x2"
        }
      ],
      "camps": [],
      "enemies": []
    }
  };
  // 戦闘・成長の決まった数値（ゲーム本体と図鑑の両方がここを読む）
  const RULES = {
    memoryPace: 0.18,       // 推奨レベルの前提にしている、1 レベルあたりの武器の記憶（レベル何個分か）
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

  // 状態異常（戦いの中だけ。終わるとすべて治る）
  // rounds: 続くラウンドの数 / bossRounds: ボスにかかったとき / tag: 画面の短い表示
  const STATUSES = {
    poison: { id: 'poison', name: '毒', tag: '毒', rounds: 3, bossRounds: 3, desc: 'ラウンドの初めに HP が減る。味方は最大 HP の8%、魔物は5%。毒では倒れず、HP1 で止まる' },
    sleep: { id: 'sleep', name: '眠り', tag: '眠り', rounds: 2, bossRounds: 1, desc: '手番が来ても動けない。攻撃を受けると目を覚ます' },
    paralysis: { id: 'paralysis', name: '麻痺', tag: '麻痺', rounds: 3, bossRounds: 1, desc: '手番が来ても、半分の確率で体がしびれて動けない' },
    def_down: { id: 'def_down', name: '守り下げ', tag: '守↓', rounds: 3, bossRounds: 2, desc: '受けるダメージが1.25倍になる' },
    atk_down: { id: 'atk_down', name: '攻撃下げ', tag: '攻↓', rounds: 3, bossRounds: 2, desc: '与えるダメージが0.75倍になる' }
  };
  const STATUS_RULES = {
    foeHitChance: 0.6,   // 魔物の特別な攻撃で、状態異常にかかる確率
    bossChanceMult: 0.5, // ボスにかけるときの確率の倍率
    bossResist: 2,       // ボスは解けたあと、このラウンド数は同じものにかからない
    poisonAlly: 0.08,
    poisonFoe: 0.05,
    paralysisSkip: 0.5,
    defDownMult: 1.25,
    atkDownMult: 0.75
  };

  // サブクエスト: 町の人（giver）から受けて、達成したらその人に報告すると、ごほうびをもらえる
  // goal.kind: defeat = 受けたあとに、その印の魔物を倒す / chests = その宝箱を開ける（受ける前に開けた分も数える）
  const QUESTS = [
    { id: 'q_goblins', giver: 'village_chief', title: 'ゴブリンの群れを追い払え', text: '草原の東に居座るゴブリンの群れを倒してほしい。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'm_e3' }] }, reward: { gold: 150, item: 'hi_potion', qty: 2 } },
    { id: 'q_meadow_chests', giver: 'village_chief', title: '草原の忘れ物', text: '草原に、旅人が置いていった宝箱が3つあるらしい。全部見つけてきておくれ。',
      goal: { kind: 'chests', targets: [{ mapId: 'world', id: 'm_chest_1' }, { mapId: 'world', id: 'm_chest_2' }, { mapId: 'world', id: 'm_chest_3' }] }, reward: { weapon: 'iron_sword' } },
    { id: 'q_forest_guard', giver: 'village_chief', title: '森の重装隊', text: '霧の深森で、重装のゴブリン隊が道をふさいでいる。蹴散らしてくれんか。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'f_e3' }] }, reward: { gold: 300, item: 'revive_leaf', qty: 1 } },
    { id: 'q_lizards', giver: 'garna_foreman', title: '岩肌トカゲの駆除', text: '山道の東に、岩肌トカゲのつがいが巣を作った。運び屋が通れなくて困っとる。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'mt_e3' }] }, reward: { gold: 500 } },
    { id: 'q_mine_chests', giver: 'garna_foreman', title: '坑道の置き荷', text: '古坑道の上層に、逃げるときに置いてきた荷が3つある。拾ってきてくれ。',
      goal: { kind: 'chests', targets: [{ mapId: 'mine_b1', id: 'b1_chest_1' }, { mapId: 'mine_b1', id: 'b1_chest_2' }, { mapId: 'mine_b1', id: 'b1_chest_3' }] }, reward: { gold: 200, item: 'mana_drop', qty: 3 } },
    { id: 'q_golem', giver: 'garna_smith', title: '鉱石ゴーレムの鉱石', text: '坑道の最深部をうろつく鉱石ゴーレム。あれを倒せば、いい鉱石が手に入るんだがな。',
      goal: { kind: 'defeat', targets: [{ mapId: 'mine_b2', id: 'b2_e3' }] }, reward: { weapon: 'starsteel_spear' } },
    { id: 'q_shells', giver: 'sail_harbormaster', title: '磯の貝殻騎士', text: '南の潮騒の磯に、貝殻の騎士たちが居座っているの。漁師が網を干せなくて困ってるわ。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'c_e3' }] }, reward: { gold: 800 } },
    { id: 'q_sea_chests', giver: 'sail_harbormaster', title: '流れ着いた積み荷', text: '潮騒の洞窟の浅瀬に、沈んだ船の積み荷が流れ着いているはず。3つ全部、回収してきて。',
      goal: { kind: 'chests', targets: [{ mapId: 'sea_cave_1', id: 'sc1_chest_1' }, { mapId: 'sea_cave_1', id: 'sc1_chest_2' }, { mapId: 'sea_cave_1', id: 'sc1_chest_3' }] }, reward: { item: 'hi_potion', qty: 3 } },
    { id: 'q_eel', giver: 'sail_fisher', title: '深みの大ウツボ', text: '洞窟の深淵に、とんでもない大ウツボがおる。あいつを仕留めたら、わしの弓をやろう。',
      goal: { kind: 'defeat', targets: [{ mapId: 'sea_cave_2', id: 'sc2_e3' }] }, reward: { weapon: 'harpoon_bow' } },
    { id: 'q_sentinel', giver: 'frost_elder', title: '氷像の番兵', text: '南の氷原に、氷像の番兵が立っておる。村の狩人が近づけんのじゃ。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'sn_e3' }] }, reward: { gold: 1200 } },
    { id: 'q_snow_chests', giver: 'frost_elder', title: '雪に埋もれた箱', text: '氷原と氷穴に、吹雪で失くした村の箱がある。見つけてきてくれんか。',
      goal: { kind: 'chests', targets: [{ mapId: 'world', id: 'sn_chest_1' }, { mapId: 'world', id: 'sn_chest_2' }, { mapId: 'ice_cave_1', id: 'ic1_chest_2' }] }, reward: { item: 'elixir', qty: 2 } },
    { id: 'q_giant', giver: 'frost_hunter', title: '霜の巨人', text: '氷穴の最奥に、霜の巨人がいる。倒せたら、とっておきの杖をあげる。',
      goal: { kind: 'defeat', targets: [{ mapId: 'ice_cave_2', id: 'ic2_e3' }] }, reward: { weapon: 'aurora_staff' } },
    { id: 'q_captain', giver: 'dusk_pilgrim', title: '深淵の騎士団長', text: '荒野を、深淵の騎士団長が見回っている。あれを倒してくれ。',
      goal: { kind: 'defeat', targets: [{ mapId: 'world', id: 'dk_e3' }] }, reward: { gold: 2500 } },
    { id: 'q_castle_chests', giver: 'dusk_pilgrim', title: '城の宝物', text: '荒野と魔王城の城門に、魔王に「預かる」と持っていかれた宝がある。取り返してきてほしい。',
      goal: { kind: 'chests', targets: [{ mapId: 'world', id: 'dk_chest_1' }, { mapId: 'castle_1', id: 'cs1_chest_2' }, { mapId: 'castle_1', id: 'cs1_chest_3' }] }, reward: { item: 'elixir', qty: 3 } },
    { id: 'q_dragon', giver: 'dusk_pilgrim', title: '玉座の屍竜', text: '玉座の間には、屍竜が眠っている。……あれを鎮めてくれたら、この斧を託そう。',
      goal: { kind: 'defeat', targets: [{ mapId: 'castle_2', id: 'cs2_e3' }] }, reward: { weapon: 'ruin_axe' } }
  ];

  // 次の目的: 上から順に見て、まだ満たしていない最初のものを出す（{n} は残りの数）
  // recruit: 仲間が全員そろったか / bosses: その印のボスをすべて倒したか / visit: その場所に入ったことがあるか / boss: その印のボスを倒したか
  const OBJECTIVES = [
    { recruit: true, text: 'ほかの隅の町を訪ねて、旅の仲間を探そう。あと{n}人' },
    { bosses: ['s_boss', 'b2_boss', 'sc2_boss', 'ic2_boss'], text: '四方の地に巣くう主を倒そう。順番は自由。あと{n}体' },
    { visit: 'castle_1', text: '真ん中の黄昏の荒野にそびえる魔王城へ' },
    { visit: 'castle_2', text: '魔王城の奥、玉座の間へ' },
    { boss: 'cs2_boss', text: '玉座の間にいる魔王カホウを倒そう' },
    { deepNpc: 'cs2_kahou', text: '玉座の間のカホウから、隠し蔵の目録を受け取ろう' },
    { text: '隠し蔵の番人を倒して、より深い目録を集めよう' }
  ];

  // ---------- 物語の場面（v0.38） ----------
  // 行の形: 文字列は地の文。{ who, text } はせりふ（who が仲間の id なら顔と名前、ほかは who をそのまま名前として出す）
  // bossIntro: はじめてボスに挑むときの口上（react は一行にいる仲間だけ出す）
  // bossAfter: ボスを倒したあとの場面。lines → 一行にいる仲間の react → last の順に出す
  //   四方の主のあとには、茨がいくつほどけたかの一行を自動で足す
  // npcStages: 進み具合で変わる町の人の言葉。上から見て、条件を満たす最後のものを使う
  //   count: 四方の主を何体倒したか以上 / boss: その主を倒したか / ending: 魔王を倒したか
  // banter: 焚き火や宿で休んだときの掛け合い。who が全員一行にいて、count 以上なら、まだ見ていないものを上から1つ出す
  const REGION_BOSSES = ['s_boss', 'b2_boss', 'sc2_boss', 'ic2_boss'];
  const STORY = {
    bossIntro: {
      s_boss: {
        lines: [
          '古祠の奥で、苔むした巨像がゆっくりと立ち上がった。背中には、縄で幾重にもくくりつけた桐の箱。',
          { who: '錆びた巨像・グラナ', text: '「……テンチ……ムヨウ……」' },
          '巨像は、箱を傾けないよう、ものすごく慎重に身構えた。'
        ]
      },
      b2_boss: {
        lines: [
          '坑道の最深部。黒鉄の大蛇が、とぐろの中から鎌首をもたげた。腹は、呑み込んだ武器の形にごつごつと膨らんでいる。',
          { who: '黒鉄の大蛇・ヴォルグ', text: '「シャアァ……あるじの品は、ひとつ残らず、この腹におさめた……」' },
          '大蛇は、少し苦しそうだった。'
        ]
      },
      sc2_boss: {
        lines: [
          '深淵の底で、巨大な鋏がゆっくりと開いた。もう片方の鋏は、宝箱をしっかりと抱えたままだ。',
          { who: '大鋏の主・カルキノス', text: '「濡らすなと……言われておる……」' },
          'ここは、海の底の洞窟である。'
        ]
      },
      ic2_boss: {
        lines: [
          '氷穴の最奥。氷牙の竜が、凍てつく息を吐きながら目を開けた。背後の氷室には、霜をまとった箱がずらりと並んでいる。',
          { who: '氷牙の竜・フロスベル', text: '「去れ。この扉を開ければ、冷気が逃げる」' },
          '竜は、氷室の扉が半開きになっていないか、ちらりと振り返って確かめた。'
        ]
      },
      cs2_boss: {
        lines: [
          '玉座の間は、黄昏色の薄闇に沈んでいた。玉座の上で、魔王カホウ・ニスルがゆっくりと立ち上がる。',
          { who: '魔王カホウ', text: '「よくぞ来た、印を持つ者たちよ。そなたらが壊してきた武器の数、すべて聞き及んでおる」' },
          { who: '魔王カホウ', text: '「……許さぬ。武器とは、桐の箱に収め、年に一度、虫干しをするものである」' }
        ],
        react: {
          luciel: '「兄上。その虫干しのせいで、大陸じゅうの鍛冶場の火が消えかけたのだ」',
          rosetta: '「あたしの舵輪も、虫干ししてくれてるんだろうね」'
        }
      }
    },
    bossAfter: {
      s_boss: {
        lines: ['巨像が崩れ落ちると、その背中から桐の箱が転がり出た。焼き印には「ニスル家 家宝 其の一 天地無用」。'],
        react: {
          hero: '「これ、魔王の家の家宝？　……開けてみる？」',
          luciel: '「ニスル家の焼き印……兄上の字だ。あの人は昔から、箱の字だけは異様にうまい」',
          rosetta: '「天地無用ってのは、ひっくり返すなって意味だろ？　……今、思いっきり転がったけどな」',
          serena: '「中身が無事だとよいのですが……」'
        },
        last: ['箱を開けると、真綿にくるまれた、ただの丸い小石が一つ入っていた。']
      },
      b2_boss: {
        lines: ['大蛇が倒れると、その腹から黒鉄の武器がざらざらとこぼれ出た。どれも布で丁寧に包まれ、「家宝 其の二」の札が付いている。'],
        react: {
          hero: '「すごい、全部新品！　おじいちゃんが見たら泣いちゃうよ。……一度も使われてないなんて、って」',
          luciel: '「包み方に見覚えがある。兄上は、剣一本に布を七枚巻く」',
          rosetta: '「呑み込んでまで守るこたぁないだろうに。……使わないなら、あたしがもらうよ」',
          serena: '「この大蛇も、きっと苦しかったのでしょう。安らかに……」'
        },
        last: ['包みの一つに、走り書きの紙が挟まっていた。「使用禁止。眺めるのみ」']
      },
      sc2_boss: {
        lines: ['大鋏の主が崩れ落ちると、鋏に抱え込んでいた宝箱が開いた。中には船の錨と、「家宝 其の三 濡らすな」と書かれた札。洞窟に穏やかな潮騒が戻った。'],
        react: {
          hero: '「錨に『濡らすな』って……錨って、海に沈めるものだよね？」',
          luciel: '「兄上は、海が嫌いだった。物が錆びるからだ」',
          rosetta: '「こいつは港の共用の錨じゃないか。舵輪だけじゃなく、錨まで持っていきやがったのか」',
          serena: '「港の皆さんが、これでまた船を出せますね」'
        },
        last: ['錨は、一度も潮に浸かったことが無いかのように、ぴかぴかに磨かれていた。']
      },
      ic2_boss: {
        lines: ['氷牙の竜が崩れ落ちると、氷穴に張りつめていた冷気がゆるんだ。奥の氷室には、凍らせた家宝がずらりと並んでいる。札には「其の四 要冷蔵」。'],
        react: {
          hero: '「冷やさなきゃいけない家宝って、何だろう……」',
          luciel: '「……母上の作った、木苺の砂糖漬けだ。兄上は、一瓶も開けずに百年取っておいたのか」',
          rosetta: '「凍った肉に、凍った酒樽……ははっ、こりゃ家宝じゃなくて、ただの食料庫だ」',
          serena: '「冷気が逃げてしまいます。早く扉を閉めてさしあげないと」'
        },
        last: ['氷室の扉は、竜がいつも気にしていたとおり、少しだけ開いていた。']
      },
      cs2_boss: {
        lines: [
          { who: '魔王カホウ', text: '「よせ、それは五百年ものの……！」' },
          '魔王カホウ・ニスルが掲げた家宝の盾が、粉々に砕け散った。玉座の間を覆っていた黄昏が、ばさりと落ちる。',
          'それは、宝物を日焼けから守るための、大きな日よけの幕だった。',
          { who: '魔王カホウ', text: '「わたしは、ただ……守りたかったのだ。この城の宝も、大陸じゅうの宝も、壊されぬよう、ひとつ残らず」' }
        ],
        react: {
          hero: '「武器は使ってなんぼだって、おじいちゃんが言ってたよ。しまっておいたら、鉄が泣くんだって」',
          luciel: '「兄上。わたしは、触れた物を粉にする。……だが、粉にした物のことは、ひとつ残らず覚えている」',
          rosetta: '「で、あたしの舵輪はどこだい。日よけの下かい？」',
          serena: '「壊れた物も、きっと誰かの役に立ちます。わたしの折った杖も、焚きつけになりましたから」'
        },
        last: ['カホウが震える手で差し出した宝物庫の鍵は、ちゃんと桐の箱に収められていた。']
      }
    },
    npcStages: {
      village_chief: [
        { boss: 's_boss', text: '「古祠の巨像を倒したそうじゃな。……何？　箱の中身は小石じゃった？　ふむ、魔王という者は、よほど物を捨てられぬ性分らしいのう。」' },
        { count: 4, text: '「四方の主がすべて倒れたそうじゃな。荒野のほうから、何かを慌てて箱に詰める音が聞こえると、旅人が言うておった。」' },
        { ending: true, text: '「魔王城から武器が戻ってきて、村の鍛冶場がまた賑やかになった。……戻ってきた鍬には、なぜか一本ずつ桐の箱がついておった。」' }
      ],
      shop_smith: [
        { count: 2, text: '「近ごろ、壊れた武器を持ち込む客が増えた。いいことだ。武器が回り始めた証拠よ。」' },
        { ending: true, text: '「戻ってきた武器の手入れで、目が回る忙しさだ！　……どれも一度も使われてねえから、ほこりを払うだけなんだがな。」' }
      ],
      dusk_smith: [
        { ending: true, text: '「城の宝物庫を見せてもらった。一度も抜かれてねえ剣が千本。……鍛冶屋として、こんなに泣ける景色はねえ。」' }
      ],
      dusk_pilgrim: [
        { count: 4, text: '「茨がほどけたな。わしの壺も、あの城のどこかで桐の箱に入っておるのだろう。……壺を箱に入れたら、もう壺に何も入れられんではないか。」' },
        { ending: true, text: '「壺が戻ってきた。箱に入って、その箱がまた箱に入って、全部で七重じゃった。」' }
      ],
      garna_foreman: [
        { boss: 'b2_boss', text: '「大蛇を倒してくれたそうだな！　坑道に鉄の音が戻ってきた。……あの大蛇、腹の武器が重すぎて、ここ何年かは一歩も動けなかったらしい。」' },
        { ending: true, text: '「魔王城から返ってきたつるはしが、ぴかぴかすぎて使うのがもったいねえ。……いや、使うけどな。」' }
      ],
      garna_smith: [
        { count: 2, text: '「近ごろ、大陸のあちこちで武器の砕ける音がすると聞く。いい音だ。鍛冶屋にとっちゃ、商売繁盛の音さ。」' }
      ],
      sail_harbormaster: [
        { boss: 'sc2_boss', text: '「洞窟の主を倒してくれたのね！　これで船が出せるわ。……錨？　ええ、港の共用の錨よ。どうしてあんなにぴかぴかなのかしら。」' },
        { ending: true, text: '「魔王城から、港の船の舵輪がまとめて返ってきたの。どれも日焼けひとつ無かったわ。」' }
      ],
      sail_fisher: [
        { count: 3, text: '「近ごろ、海が穏やかになってきた。魔王の城のほうで、何かが少しずつほどけておるのかのう。」' }
      ],
      frost_elder: [
        { boss: 'ic2_boss', text: '「竜を倒してくれたか。氷穴の冷気がゆるんで、村が少し暖かくなった。……氷室の中身？　村の者で分けて食べたよ。百年ものの砂糖漬けは、なかなかの味じゃった。」' },
        { ending: true, text: '「春が来たよ。魔王城の日よけが落ちて、大陸じゅうに日が差すようになったからだそうじゃ。」' }
      ],
      frost_hunter: [
        { count: 1, text: '「雪原の向こうの荒野に、黒い茨が見えるだろう？　近ごろ、あれが少しずつ細くなってるんだ。」' },
        { count: 4, text: '「茨がすっかり消えたよ。……代わりに、城の窓という窓に、布団が干してあるのが見えた。」' }
      ],
      vespa_elder: [
        { count: 2, text: '「主が倒れるたびに、カホウ様の城のほうから悲鳴が聞こえるのじゃ。『ああ、其の二が』とな。」' },
        { count: 4, text: '「茨はすべてほどけた。カホウ様はきっと今ごろ、玉座の間で一人、宝の目録を読み返しておられる。」' },
        { ending: true, text: '「カホウ様は、城の宝物庫番になられたそうじゃ。毎日楽しそうに、貸し出し帳をつけておられる。」' }
      ],
      vespa_watch: [
        { ending: true, text: '「里の皆も城へ帰るって。わたしは残るよ。霧の夜は、よく眠れるから。」' }
      ]
    },
    banter: [
      { id: 'meg_kona', who: ['hero', 'luciel'], lines: [
        { who: 'hero', text: '「コナって、本当に触った物が粉になるの？」' },
        { who: 'luciel', text: '「ああ。子どものころ、城の宝物庫に入ったら、三日で半分が砂になった」' },
        { who: 'hero', text: '「……それで、お兄さんは宝をしまい込むようになったのかな」' },
        { who: 'luciel', text: '「……かもしれぬ。だが、あの壺はもとからひびが入っていた」' }
      ] },
      { id: 'meg_saiha', who: ['hero', 'rosetta'], lines: [
        { who: 'rosetta', text: '「メグ、あんたの剣の振り方、悪くないね。誰に習った？」' },
        { who: 'hero', text: '「おじいちゃん！　『剣は振らなきゃただの鉄』だって」' },
        { who: 'rosetta', text: '「いいじいさんだ。うちの船に乗せたいね」' },
        { who: 'hero', text: '「おじいちゃん、船酔いするよ」' }
      ] },
      { id: 'meg_kopami', who: ['hero', 'serena'], lines: [
        { who: 'serena', text: '「メグさん、焚き火の火加減がとてもお上手ですね」' },
        { who: 'hero', text: '「鍛冶屋の娘だもん。火は友だちだよ」' },
        { who: 'serena', text: '「わたしも、焚きつけなら毎日たくさん作っています」' },
        { who: 'hero', text: '「……それ、折れた杖だよね？」' }
      ] },
      { id: 'kona_saiha', who: ['luciel', 'rosetta'], lines: [
        { who: 'rosetta', text: '「魔族の姫さまってのは、もっとふんぞり返ってるもんだと思ってたよ」' },
        { who: 'luciel', text: '「ふんぞり返ると、玉座の肘掛けが粉になるのでな。控えている」' },
        { who: 'rosetta', text: '「……あたしは、船の舵輪をへし折ったことがある。三回」' },
        { who: 'luciel', text: '「気が合いそうだ」' }
      ] },
      { id: 'kona_kopami', who: ['luciel', 'serena'], lines: [
        { who: 'serena', text: '「コナさん、お兄さまを恨んでいらっしゃいますか」' },
        { who: 'luciel', text: '「……わからぬ。兄上は昔、わたしが粉にした木馬を、粉のまま瓶に詰めて取っておいた」' },
        { who: 'serena', text: '「まあ。大事にしてくださっていたのですね」' },
        { who: 'luciel', text: '「今も城のどこかにあるはずだ。ラベルには『コナ 三歳』と書いてある」' }
      ] },
      { id: 'saiha_kopami', who: ['rosetta', 'serena'], lines: [
        { who: 'rosetta', text: '「聖女さま、祈るたびに杖が折れるって本当かい」' },
        { who: 'serena', text: '「はい。神さまが『壊して、回せ』と仰ったので、つい力が入ってしまって」' },
        { who: 'rosetta', text: '「……あたしより力が強いんじゃないか」' },
        { who: 'serena', text: '「ふふ。腕相撲なら、聖堂でいちばんでした」' }
      ] },
      { id: 'meg_kona_2', who: ['hero', 'luciel'], count: 2, lines: [
        { who: 'hero', text: '「家宝の箱、どれも字がきれいだったね」' },
        { who: 'luciel', text: '「兄上は、毎朝一刻、箱の字を書く練習をしていた」' },
        { who: 'hero', text: '「その時間で、武器が一本打てるのに……」' },
        { who: 'luciel', text: '「打った武器も、箱に入れるのだ」' }
      ] },
      { id: 'kona_saiha_2', who: ['luciel', 'rosetta'], count: 2, lines: [
        { who: 'rosetta', text: '「なあ、あんたの兄貴、あたしの舵輪をどうするつもりだと思う？」' },
        { who: 'luciel', text: '「磨いて、布に包んで、箱に入れて、目録に書いて、二度と見ない」' },
        { who: 'rosetta', text: '「……どんな海賊より質が悪いね」' }
      ] },
      { id: 'meg_kopami_2', who: ['hero', 'serena'], count: 2, lines: [
        { who: 'serena', text: '「メグさん、旅が終わったら何をなさいますか」' },
        { who: 'hero', text: '「鍛冶場に戻って、みんなが壊した武器を打ち直すの。……コパミの杖、何本いる？」' },
        { who: 'serena', text: '「年に、三百本ほど」' },
        { who: 'hero', text: '「……おじいちゃんにも手伝ってもらう」' }
      ] },
      { id: 'meg_saiha_2', who: ['hero', 'rosetta'], count: 3, lines: [
        { who: 'rosetta', text: '「なあメグ、旅が終わったら、うちの船の鍛冶番にならないか」' },
        { who: 'hero', text: '「いいよ！　舵輪、何回折る予定？」' },
        { who: 'rosetta', text: '「月に一回」' },
        { who: 'hero', text: '「……じゃあ、予備を十個積んでおくね」' }
      ] },
      { id: 'kona_kopami_2', who: ['luciel', 'serena'], count: 3, lines: [
        { who: 'serena', text: '「コナさん、その手に祝福をかけてもいいですか。物を粉にしないための祈りです」' },
        { who: 'luciel', text: '「……頼む」' },
        'コパミが祈りを捧げると、コナではなく、コパミの杖が粉になった。',
        { who: 'serena', text: '「……今日は、相性が悪かったようです」' }
      ] },
      { id: 'all_four', who: ['hero', 'luciel', 'rosetta', 'serena'], count: 4, lines: [
        { who: 'hero', text: '「茨が全部ほどけたね。いよいよ魔王城だ」' },
        { who: 'rosetta', text: '「腕が鳴るよ。城の宝、片っ端から使い潰してやる」' },
        { who: 'serena', text: '「お兄さまとお話しできるといいですね、コナさん」' },
        { who: 'luciel', text: '「……ああ。話すのは、一発殴ってからだ」' }
      ] }
    ]
  };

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
    OLD_CHAR_IDS,
    ENEMIES,
    STATUSES,
    STATUS_RULES,
    ENCOUNTER_GROUPS,
    MAPS,
    REGION_BOSSES,
    STORY
  };
})();
