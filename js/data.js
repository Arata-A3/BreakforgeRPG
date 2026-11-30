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
      atk: 5, matk: 0, maxDur: 5, price: 30, shatterMult: 1.7,
      breakBonus: { atk: 1, maxHp: 1 },
      learnSkill: null, learnTrait: null,
      desc: '誰かが旅の途中で手放した古びた剣。脆いが、握り心地だけは確かで基礎を思い出させてくれる。'
    },
    iron_sword: {
      id: 'iron_sword', name: '鉄の長剣', kind: 'sword', icon: 'sword',
      atk: 9, matk: 0, maxDur: 10, price: 85, shatterMult: 1.7,
      breakBonus: { atk: 1, maxHp: 2 },
      learnSkill: 'slash_gale', learnTrait: null,
      desc: '王道ともいえる鍛鉄の剣。使い切った先に、風を切る踏み込みの記憶が残る。'
    },
    guardian_blade: {
      id: 'guardian_blade', name: '守人の盾剣', kind: 'sword', icon: 'shield',
      atk: 7, matk: 0, maxDur: 8, price: 95, shatterMult: 1.6,
      breakBonus: { def: 1, maxHp: 3 },
      learnSkill: 'guard_stance', learnTrait: null,
      desc: '鍔が盾のように広い護衛用の剣。折れる瞬間まで主を守り抜き、身構える術を教える。'
    },
    woodcut_axe: {
      id: 'woodcut_axe', name: '木こりの大斧', kind: 'axe', icon: 'axe',
      atk: 11, matk: 0, maxDur: 6, price: 90, shatterMult: 1.85,
      breakBonus: { atk: 2 },
      learnSkill: 'helm_splitter', learnTrait: null,
      desc: '大木を倒すための無骨な刃。振るうたびに腕力がつき、鎧ごと叩き割る感覚が刻まれる。'
    },
    berserk_axe: {
      id: 'berserk_axe', name: '荒くれの戦斧', kind: 'axe', icon: 'axe',
      atk: 15, matk: 0, maxDur: 5, price: 180, shatterMult: 2.2,
      breakBonus: { atk: 2, spd: 1 },
      learnSkill: 'whirlwind', learnTrait: null,
      desc: '荒々しい弧を描く戦斧。砕け散る一撃が凄まじく、周囲を薙ぎ払う技を残す。'
    },
    hunter_spear: {
      id: 'hunter_spear', name: '狩人の長槍', kind: 'spear', icon: 'spear',
      atk: 9, matk: 0, maxDur: 9, price: 110, shatterMult: 1.75,
      breakBonus: { atk: 1, spd: 1 },
      learnSkill: 'pierce_thrust', learnTrait: null,
      desc: '獣の急所を射抜く細い穂先。間合いを見切る目と鋭い突きが身に付く。'
    },
    knight_lance: {
      id: 'knight_lance', name: '古騎士の槍', kind: 'spear', icon: 'spear',
      atk: 12, matk: 0, maxDur: 10, price: 210, shatterMult: 1.7,
      breakBonus: { def: 1, atk: 1, maxHp: 3 },
      learnSkill: 'iron_bulwark', learnTrait: null,
      desc: 'かつて森の関所を守った騎士の遺品。折れてなお仲間を護る陣形の記憶を伝える。'
    },
    oak_staff: {
      id: 'oak_staff', name: '楢の旅杖', kind: 'staff', icon: 'staff',
      atk: 4, matk: 7, maxDur: 7, price: 70, shatterMult: 1.6,
      breakBonus: { matk: 1, maxMp: 2 },
      learnSkill: 'fire_bolt', learnTrait: null,
      desc: '魔力の通りが良い老木の杖。枯れ折れるとき、小さな火花の呪文を心に灯す。'
    },
    sunlight_staff: {
      id: 'sunlight_staff', name: '木漏れ日の杖', kind: 'staff', icon: 'staff',
      atk: 3, matk: 8, maxDur: 6, price: 130, shatterMult: 1.6,
      breakBonus: { matk: 1, maxMp: 3 },
      learnSkill: 'healing_light', learnTrait: null,
      desc: '朝の露を含んだ白木の杖。砕ける代わりに、傷を癒す柔らかな祈りを授ける。'
    },
    ember_rod: {
      id: 'ember_rod', name: '火種の魔杖', kind: 'staff', icon: 'staff',
      atk: 4, matk: 12, maxDur: 5, price: 220, shatterMult: 1.9,
      breakBonus: { matk: 2, maxMp: 2 },
      learnSkill: 'crimson_flare', learnTrait: null,
      desc: '先端に消えない熾火を抱えた杖。尽きる瞬間の熱が、敵を焼く炎の術へと変わる。'
    },
    thief_dagger: {
      id: 'thief_dagger', name: '影縫いの短剣', kind: 'dagger', icon: 'dagger',
      atk: 6, matk: 0, maxDur: 5, price: 75, shatterMult: 1.75,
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
      atk: 9, matk: 0, maxDur: 8, price: 115, shatterMult: 1.7,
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
    }
  };

  const ITEMS = {
    potion: {
      id: 'potion', name: '薬草の水薬', price: 25,
      kind: 'heal_hp', power: 28,
      desc: '仲間1人のHPを28回復する。'
    },
    hi_potion: {
      id: 'hi_potion', name: '上薬草の霊薬', price: 70,
      kind: 'heal_hp', power: 70,
      desc: '仲間1人のHPを70回復する。'
    },
    mana_drop: {
      id: 'mana_drop', name: '星露の小瓶', price: 45,
      kind: 'heal_mp', power: 15,
      desc: '仲間1人のMPを15回復する。'
    },
    revive_leaf: {
      id: 'revive_leaf', name: '命の若葉', price: 90,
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
    }
  };

  const CHARACTER_DEFS = {
    hero: {
      id: 'hero', name: 'アレン', role: '旅の剣士',
      favKinds: ['sword'],
      favDesc: '剣（威力・破壊ボーナス1.25倍）',
      base: { maxHp: 34, maxMp: 12, atk: 8, matk: 4, def: 4, spd: 8 },
      growth: { maxHp: 6, maxMp: 2, atk: 2, matk: 1, def: 1, spd: 1 },
      startWeapon: 'rusty_sword',
      joinText: '小さな鍛冶炉の残り火を胸に、未知の地へと旅立つ青年。'
    },
    gard: {
      id: 'gard', name: 'ガルド', role: '森番の重戦士',
      favKinds: ['axe', 'spear'],
      favDesc: '斧・槍（威力・破壊ボーナス1.25倍）',
      base: { maxHp: 44, maxMp: 8, atk: 11, matk: 2, def: 6, spd: 5 },
      growth: { maxHp: 8, maxMp: 1, atk: 3, matk: 0, def: 2, spd: 1 },
      startWeapon: 'woodcut_axe',
      joinText: 'かつて森を守っていた屈強な男。重い一撃と頑健な体が持ち味。'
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
      id: 'seth', name: 'セト', role: '遺跡の斥候',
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
      maxHp: 22, atk: 7, def: 1, spd: 5, exp: 8, gold: 12,
      dropWeapon: 'rusty_sword', dropRate: 0.28, dropItem: 'potion'
    },
    goblin: {
      id: 'goblin', name: '野良ゴブリン', art: 'goblin',
      maxHp: 32, atk: 11, def: 2, spd: 8, exp: 14, gold: 20,
      dropWeapon: 'thief_dagger', dropRate: 0.25, dropItem: 'potion'
    },
    wolf: {
      id: 'wolf', name: '霧森の狼', art: 'wolf',
      maxHp: 44, atk: 15, def: 3, spd: 12, exp: 22, gold: 28,
      dropWeapon: 'hunter_spear', dropRate: 0.22, dropItem: 'mana_drop'
    },
    wisp: {
      id: 'wisp', name: '古祠の鬼火', art: 'wisp',
      maxHp: 48, atk: 17, def: 5, spd: 10, exp: 28, gold: 38,
      dropWeapon: 'sunlight_staff', dropRate: 0.25, dropItem: 'mana_drop'
    },
    hobgoblin: {
      id: 'hobgoblin', name: '重装ゴブリン', art: 'goblin',
      maxHp: 64, atk: 20, def: 6, spd: 7, exp: 36, gold: 48,
      dropWeapon: 'guardian_blade', dropRate: 0.28, dropItem: 'hi_potion'
    },
    boss_grana: {
      id: 'boss_grana', name: '錆びた巨像・グラナ', art: 'golem', isBoss: true,
      maxHp: 195, atk: 26, def: 8, spd: 6, exp: 120, gold: 250,
      dropWeapon: 'forge_hammer', dropRate: 1.0, dropItem: 'hi_potion'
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
    shrine_boss: ['boss_grana', 'wisp']
  };

  // Map tile legend:
  // '#' wall/cliff, 'T' tree, '~' water, '.' grass/floor, '=' road
  const MAPS = {
    village: {
      id: 'village', name: 'はじまりの村 エルダ', typeLabel: '村', safe: true,
      width: 13, height: 11,
      rows: [
        '#############',
        '#..=======..#',
        '#..=.....=..#',
        '#..=...T.=..#',
        '#====...=====',
        '#..=.....=..#',
        '#..=..~..=..#',
        '#..=.....=..#',
        '#..=======..#',
        '#.....=.....#',
        '#############'
      ],
      portals: [
        { x: 12, y: 4, toMap: 'meadow', toX: 1, toY: 5, label: 'エルダ草原へ' }
      ],
      npcs: [
        {
          id: 'inn_elder', x: 3, y: 2, name: '宿屋「炉端亭」', icon: 'inn', kind: 'inn',
          cost: 15, text: '「旅人さん、温かいシチューと寝床を用意してあるよ。15Gで休んでいくかい？」'
        },
        {
          id: 'shop_smith', x: 9, y: 2, name: '鍛冶武器屋', icon: 'anvil', kind: 'shop',
          stockWeapons: ['rusty_sword', 'iron_sword', 'guardian_blade', 'woodcut_axe', 'hunter_spear', 'oak_staff', 'thief_dagger', 'yew_bow'],
          stockItems: ['potion', 'mana_drop', 'revive_leaf'],
          text: '「使い潰してナンボだ！壊れた分だけお前さん自身が強くなるのが、この世界の流儀さ。」'
        },
        {
          id: 'village_chief', x: 6, y: 2, name: '村長バルド', icon: 'npc', kind: 'talk',
          text: '「東の草原を越えた先の霧森に、古い祠がある。かつての鍛冶の記憶を封じた巨像が暴れておるそうじゃ。」'
        },
        {
          id: 'join_gard', x: 4, y: 7, name: '重戦士ガルド', icon: 'npc', kind: 'recruit',
          charId: 'gard',
          text: '「お前、武器を壊して強くなる『鍛冶の印』を持ってるのか？俺も連れて行け。斧でも槍でもへし折ってやる！」'
        }
      ],
      chests: [
        { id: 'v_chest_1', x: 2, y: 8, rewardType: 'item', rewardId: 'potion', qty: 2, label: '薬草の水薬 x2' }
      ],
      camps: [],
      enemies: []
    },

    meadow: {
      id: 'meadow', name: 'エルダ草原', typeLabel: '草原', safe: false,
      width: 15, height: 12,
      rows: [
        '###############',
        '#..T.......T..#',
        '#....===......#',
        '#...==.==..T..#',
        '#..==...==....#',
        '====.....======',
        '#..~.......=..#',
        '#..~~..T...=..#',
        '#.....===..=..#',
        '#..T..=.====..#',
        '#.....=.......#',
        '###############'
      ],
      portals: [
        { x: 0, y: 5, toMap: 'village', toX: 11, toY: 4, label: 'エルダ村へ戻る' },
        { x: 14, y: 5, toMap: 'forest', toX: 1, toY: 6, label: '霧の深森へ' }
      ],
      npcs: [],
      chests: [
        { id: 'm_chest_1', x: 7, y: 2, rewardType: 'weapon', rewardId: 'guardian_blade', label: '守人の盾剣' },
        { id: 'm_chest_2', x: 12, y: 10, rewardType: 'weapon', rewardId: 'sunlight_staff', label: '木漏れ日の杖' },
        { id: 'm_chest_3', x: 2, y: 10, rewardType: 'gold', amount: 65, label: '65 G' }
      ],
      camps: [
        { id: 'm_camp_1', x: 6, y: 8, name: '草原の焚き火' }
      ],
      enemies: [
        { id: 'm_e1', x: 4, y: 5, group: 'meadow_weak', label: '青スライム', roam: true },
        { id: 'm_e2', x: 9, y: 4, group: 'meadow_mix', label: 'ゴブリン', roam: true },
        { id: 'm_e3', x: 11, y: 8, group: 'meadow_strong', label: 'ゴブリンの群れ', roam: true }
      ]
    },

    forest: {
      id: 'forest', name: '霧の深森', typeLabel: '森', safe: false,
      width: 15, height: 13,
      rows: [
        '#######.#######',
        '#TT....=....TT#',
        '#T..T..=..T..T#',
        '#.....===.....#',
        '#..T..=.=..T..#',
        '#....==.==....#',
        '======...====.#',
        '#..T.......=..#',
        '#.....~~~..=..#',
        '#..T..~~~.==..#',
        '#........==...#',
        '#..T..........#',
        '###############'
      ],
      portals: [
        { x: 0, y: 6, toMap: 'meadow', toX: 13, toY: 5, label: 'エルダ草原へ戻る' },
        { x: 7, y: 0, toMap: 'shrine', toX: 6, toY: 11, label: '森の古祠へ' }
      ],
      npcs: [
        {
          id: 'join_lila', x: 3, y: 10, name: '魔導士リラ', icon: 'npc', kind: 'recruit',
          charId: 'lila',
          text: '「森の魔力が乱れています…！古祠へ向かうなら、私の杖と回復の知識を貸します。」'
        },
        {
          id: 'forest_peddler', x: 11, y: 10, name: '森の行商人', icon: 'bag', kind: 'shop',
          stockWeapons: ['iron_sword', 'berserk_axe', 'knight_lance', 'sunlight_staff', 'ember_rod', 'yew_bow'],
          stockItems: ['potion', 'hi_potion', 'mana_drop', 'revive_leaf'],
          text: '「おや、こんな霧の奥まで物好きな旅人だね。壊しがいのある武器を揃えてあるよ。」'
        }
      ],
      chests: [
        { id: 'f_chest_1', x: 12, y: 3, rewardType: 'weapon', rewardId: 'crystal_dagger', label: '玻璃の短剣' },
        { id: 'f_chest_2', x: 2, y: 3, rewardType: 'weapon', rewardId: 'berserk_axe', label: '荒くれの戦斧' },
        { id: 'f_chest_3', x: 13, y: 11, rewardType: 'item', rewardId: 'hi_potion', qty: 2, label: '上薬草の霊薬 x2' }
      ],
      camps: [
        { id: 'f_camp_1', x: 4, y: 10, name: '隠れ里の焚き火' }
      ],
      enemies: [
        { id: 'f_e1', x: 5, y: 6, group: 'forest_wolf', label: '霧森の狼', roam: true },
        { id: 'f_e2', x: 10, y: 5, group: 'forest_wisp', label: '鬼火と狼', roam: true },
        { id: 'f_e3', x: 7, y: 3, group: 'forest_heavy', label: '重装ゴブリン隊', roam: false }
      ]
    },

    shrine: {
      id: 'shrine', name: '森の古祠', typeLabel: '遺跡', safe: false,
      width: 13, height: 13,
      rows: [
        '#############',
        '#...=====...#',
        '#...=...=...#',
        '#.#.=.#...#.#',
        '#.#===#===#.#',
        '#...=.=.=...#',
        '###.=.#.#.###',
        '#...=...=...#',
        '#.#.=====.#.#',
        '#.#...=...#.#',
        '#.....=.....#',
        '#.....=.....#',
        '######.######'
      ],
      portals: [
        { x: 6, y: 12, toMap: 'forest', toX: 7, toY: 1, label: '霧の深森へ戻る' }
      ],
      npcs: [
        {
          id: 'join_seth', x: 4, y: 10, name: '斥候セト', icon: 'npc', kind: 'recruit',
          charId: 'seth',
          text: '「この先の祭壇に、古代の巨像が鎮座してる。お前さんたちの腕なら突破できそうだ。俺も手を貸すぜ。」'
        }
      ],
      chests: [
        { id: 's_chest_1', x: 1, y: 5, rewardType: 'weapon', rewardId: 'ember_rod', label: '火種の魔杖' },
        { id: 's_chest_2', x: 11, y: 5, rewardType: 'weapon', rewardId: 'knight_lance', label: '古騎士の槍' },
        { id: 's_chest_3', x: 1, y: 1, rewardType: 'item', rewardId: 'revive_leaf', qty: 2, label: '命の若葉 x2' }
      ],
      camps: [
        { id: 's_camp_1', x: 8, y: 10, name: '古祠の篝火' }
      ],
      enemies: [
        { id: 's_e1', x: 6, y: 7, group: 'shrine_guard', label: '古祠の番兵', roam: false },
        { id: 's_boss', x: 6, y: 2, group: 'shrine_boss', label: '錆びた巨像・グラナ', roam: false, isBoss: true }
      ]
    }
  };

  window.GameData = {
    KIND_LABELS,
    WEAPONS,
    ITEMS,
    SKILLS,
    CHARACTER_DEFS,
    ENEMIES,
    ENCOUNTER_GROUPS,
    MAPS
  };
})();
