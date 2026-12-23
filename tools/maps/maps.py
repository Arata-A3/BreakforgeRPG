"""場所の地図（js/data.js の MAPS）の形と、人・宝箱・魔物・出口の位置をまとめて書き換える道具。

使い方（リポジトリの一番上で）:
  python tools/maps/maps.py           形と位置を確かめるだけ（問題があれば表示する）
  python tools/maps/maps.py --write   確かめて、問題が無ければ js/data.js を書き換える

- 地上（world）の形は tools/maps/world.py が作る。人・宝箱などの位置は下の WORLD_PLACES に書く。
- 町とダンジョンは LAYOUTS に文字の絵で描く。絵の中の大文字が人・宝箱などの位置になる。
    P 出口  I 宿屋  S 店  N 話す人  R 仲間になる人  C 宝箱  F 焚き火  E 魔物  K 強敵  B ボス
  同じ文字が複数あるときは、上の行から、同じ行なら左から順に legend の id を当てる。
  P は道（=）、ほかは床（.）になる。
- 出口の行き先の位置（toX / toY）と、場所の入口（entry）は、相手の出口の隣のマスから自動で決める。
- 地名・台詞・宝箱の中身などは js/data.js に直接書く（この道具は位置しか変えない）。
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import world as worldgen  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'js' / 'data.js'
WALK = '.=:'
ENT_LETTERS = 'PISNRCFEKB'

# ---------- 町とダンジョン ----------
LAYOUTS = {
    'village': ([
        'TTTTT~~TTTTT',
        'TTT#..~~.#TT',
        'T#I...S..N#T',
        'T#........#T',
        'TT.R....C.TT',
        'T~~.......TT',
        'T~~...=...TT',
        'TTT...=..TTT',
        'TTTTTTPTTTTT',
    ], {'P': ['world'], 'I': ['inn_elder'], 'S': ['shop_smith'], 'N': ['village_chief'], 'R': ['join_aira'], 'C': ['v_chest_1']}),
    'vespa': ([
        'TTTTT##TTTTT',
        'TT#I..~..S#T',
        'T#....~~...T',
        'T#.N......NT',
        'TT...R..C.TT',
        'T~~.......TT',
        'T~~...=...#T',
        'TTT...=..TTT',
        'TTTTTTPTTTTT',
    ], {'P': ['world'], 'I': ['vespa_inn'], 'S': ['vespa_shop'], 'N': ['vespa_elder', 'vespa_watch'], 'R': ['join_luciel'], 'C': ['vs_chest_1']}),
    'mine_town': ([
        'TT###TT###TT',
        'T#I..#..S.#T',
        'T#........#T',
        'TT..N..~~.TT',
        'T#.....~~N#T',
        'T#C.......#T',
        'TT##..=..##T',
        'TTT#..=..#TT',
        'TTTT##P##TTT',
    ], {'P': ['world'], 'I': ['garna_inn'], 'S': ['garna_shop'], 'N': ['garna_foreman', 'garna_smith'], 'C': ['mt_chest_1']}),
    'harbor_town': ([
        '~~~~~~~~~~~~',
        '~~~:::::~~~~',
        'T~::::::::~T',
        'T#I..S..N.#T',
        'T#........#T',
        'TT.N....C.TT',
        'T#R.......#T',
        'TT##..=..##T',
        'TTTT##P##TTT',
    ], {'P': ['world'], 'I': ['sail_inn'], 'S': ['sail_shop'], 'N': ['sail_harbormaster', 'sail_fisher'], 'R': ['join_rosetta'], 'C': ['hs_chest_1']}),
    'snow_town': ([
        'TTTT###TTTTT',
        'TT#..I..#.TT',
        'T#S.......TT',
        'T#....~~..N#',
        'TT.N..~~...T',
        'T#.R.....C#T',
        'TT#..=...#TT',
        'TTT#.=..#TTT',
        'TTTTTP#TTTTT',
    ], {'P': ['world'], 'I': ['frost_inn'], 'S': ['frost_shop'], 'N': ['frost_hunter', 'frost_elder'], 'R': ['join_serena'], 'C': ['fs_chest_1']}),
    'shrine': ([
        'TTT#########TTT',
        'TT##...B...##TT',
        'T##..=====..##T',
        'T#C..=.#.=..C#T',
        'T##..=...=..##T',
        'TT#.#=#.#=#.#TT',
        'T~~..==K==..~~T',
        'T~~#...=...#~~T',
        'TT#..#.=.#..#TT',
        'T#F....=....C#T',
        'TT##...=...##TT',
        'TTT##..=..##TTT',
        'TTTTT##P##TTTTT',
    ], {'P': ['world'], 'B': ['s_boss'], 'C': ['s_chest_1', 's_chest_2', 's_chest_3'], 'K': ['s_e1'], 'F': ['s_camp_1']}),
    'mine_b1': ([
        '###############',
        '###...####..C##',
        '##..E..##..=..#',
        '#..##..=...=#.#',
        '#.##..==.#.=..#',
        '#C#..=#....=#.#',
        '##..==..K..==##',
        '#..=#....#..P.#',
        '#.=..##.#..#..#',
        '#.=.E...##.E.##',
        '##.=.#F......C#',
        '###.=.##..#####',
        '#####P#########',
    ], {'P': ['mine_b2', 'world'], 'C': ['b1_chest_1', 'b1_chest_2', 'b1_chest_3'], 'E': ['b1_e1', 'b1_e2', 'b1_e3'], 'K': ['b1_e4'], 'F': ['b1_camp_1']}),
    'mine_b2': ([
        '###############',
        '####...B...####',
        '###..=====..###',
        '##C..=.~.=..C##',
        '#...==~~~==...#',
        '#.#.=.~~~.=.#.#',
        '#...=..K..=...#',
        '##.E=.#.#.=E.##',
        '#~~.==...==.~~#',
        '#~~..#.=.#..C~#',
        '##.F...=...P.##',
        '###....=....###',
        '###############',
    ], {'P': ['mine_b1'], 'B': ['b2_boss'], 'C': ['b2_chest_1', 'b2_chest_2', 'b2_chest_3'], 'E': ['b2_e1', 'b2_e2'], 'K': ['b2_e3'], 'F': ['b2_camp_1']}),
    'sea_cave_1': ([
        '###############',
        '##~~~..##..C~##',
        '#~~...=...=..~#',
        '#C..==.~~.==..#',
        '##.=..~~~~..=.#',
        'P==.E..~~..E=.#',
        '#..~~.=..=.~~.#',
        '#.....=K.=....#',
        '##.~~.=..=..~~#',
        '#..~~..==..E.C#',
        '#F.....=....###',
        '##..~~.=..P.###',
        '###############',
    ], {'P': ['world', 'sea_cave_2'], 'C': ['sc1_chest_1', 'sc1_chest_2', 'sc1_chest_3'], 'E': ['sc1_e1', 'sc1_e2', 'sc1_e3'], 'K': ['sc1_e4'], 'F': ['sc1_camp_1']}),
    'sea_cave_2': ([
        '###############',
        '#~~~...B...~~~#',
        '#~~...===...~~#',
        '##C..=...=..###',
        '#~...=.~.=...~#',
        '#..#.==K==.#..#',
        '#.E..~...~..E.#',
        '#~~..~=.=~..~~#',
        '##..===.===..##',
        '#C...#...#...C#',
        '#~.F.......P.~#',
        '##~~..#.#..~~##',
        '###############',
    ], {'P': ['sea_cave_1'], 'B': ['sc2_boss'], 'C': ['sc2_chest_1', 'sc2_chest_2', 'sc2_chest_3'], 'E': ['sc2_e1', 'sc2_e2'], 'K': ['sc2_e3'], 'F': ['sc2_camp_1']}),
    'ice_cave_1': ([
        '################',
        '###..C###...####',
        '##...~~##.E...##',
        '#..=.~~..=..~~.#',
        '#.==...#.=..~~.#',
        '#.=.E..#.==...C#',
        '##=..###..=..###',
        '#..=....K.=....#',
        '#~~=.##...==.#.#',
        '#~~.=..E#..=...#',
        '##..=...#..=.P.#',
        '#F..==.....=..##',
        '###...=...C=.###',
        '######P#########',
    ], {'P': ['ice_cave_2', 'world'], 'C': ['ic1_chest_1', 'ic1_chest_2', 'ic1_chest_3'], 'E': ['ic1_e1', 'ic1_e2', 'ic1_e3'], 'K': ['ic1_e4'], 'F': ['ic1_camp_1']}),
    'ice_cave_2': ([
        '################',
        '#####..B..######',
        '###~~.===.~~####',
        '##C.~.=.=.~..C##',
        '#...==...==....#',
        '#.#.=.~~~.=.#..#',
        '#...=.~~~.=...E#',
        '##.E=..K..=.~~.#',
        '#~~.===.===.~~.#',
        '#~~..#...#.....#',
        '##.......#..C.##',
        '#F..==..P.....##',
        '###..##...##.###',
        '################',
    ], {'P': ['ice_cave_1'], 'B': ['ic2_boss'], 'C': ['ic2_chest_1', 'ic2_chest_2', 'ic2_chest_3'], 'E': ['ic2_e1', 'ic2_e2'], 'K': ['ic2_e3'], 'F': ['ic2_camp_1']}),
    'castle_1': ([
        '~~~##########~~~',
        '~~##C..#P#..C##~',
        '~##...==.==...##',
        '##..E.=...=....#',
        '#..##.=.#.=.##.#',
        '#.#...==K==..#.#',
        '#...#...=...#..#',
        '##.E..#.=.#..E.#',
        '~#....#.=.#...#~',
        '~##.F...=....C#~',
        '~~##..#.=.#.##~~',
        '~~~##...=...#~~~',
        '~~~~###.=.###~~~',
        '~~~~~~##P##~~~~~',
    ], {'P': ['castle_2', 'world'], 'C': ['cs1_chest_1', 'cs1_chest_2', 'cs1_chest_3'], 'E': ['cs1_e1', 'cs1_e2', 'cs1_e3'], 'K': ['cs1_e4'], 'F': ['cs1_camp_1']}),
    'castle_2': ([
        '################',
        '#####..BN.######',
        '####..===..#####',
        '###C..=.=..C####',
        '##...==.==...###',
        '#..#..=K=..#...#',
        '#.E#..=.=..#.E.#',
        '#...#.=.=.#....#',
        '##.....=.....C##',
        '#..##..=..##...#',
        '#.F#...=...#...#',
        '##....#=#....###',
        '####...P...#####',
        '################',
    ], {'P': ['castle_1'], 'B': ['cs2_boss'], 'N': ['cs2_kahou'], 'C': ['cs2_chest_1', 'cs2_chest_2', 'cs2_chest_3'], 'E': ['cs2_e1', 'cs2_e2'], 'K': ['cs2_e3'], 'F': ['cs2_camp_1']}),
}

# ---------- 地上の人・宝箱・焚き火・魔物 ----------
# 出口（portals）は world.py の POI から決まる。
# ここにはおおよその位置を書く。実際の位置は、その地方の中で近くの「歩けて、道でなく、ほかの物と重ならない」マスに寄せる
# （魔物は zone の地方、ほかは書いた位置の地方）
WORLD_PLACES = {
    # 南西 エルダ草原
    'm_e1': (4, 31), 'm_e2': (15, 37), 'm_e3': (17, 30), 'm_e4': (3, 39),
    'm_chest_1': (16, 40), 'm_chest_2': (2, 30), 'm_chest_3': (18, 38), 'm_camp_1': (9, 35),
    # 南 霧の深森
    'f_e1': (22, 31), 'f_e2': (35, 35), 'f_e3': (25, 39), 'f_e4': (36, 30),
    'f_chest_1': (23, 38), 'f_chest_2': (37, 39), 'f_chest_3': (34, 29), 'f_camp_1': (29, 35),
    'forest_peddler': (32, 35),
    # 南東 夜霧の丘
    'hl_e1': (45, 37), 'hl_e2': (56, 31), 'hl_e3': (57, 38),
    'hl_chest_1': (42, 39), 'hl_chest_2': (58, 30), 'hl_camp_1': (48, 33),
    # 北西 潮風の海岸
    'cc_e1': (5, 10), 'cc_e2': (15, 4), 'cc_e3': (16, 11),
    'cc_chest_1': (2, 12), 'cc_chest_2': (17, 2), 'cc_camp_1': (6, 7),
    # 北 ガルナ山道
    'mt_e1': (24, 3), 'mt_e2': (34, 10), 'mt_e3': (38, 2),
    'mtn_chest_1': (38, 4), 'mtn_chest_2': (23, 11), 'mtn_camp_1': (28, 9),
    # 北東 白霜の雪原
    'sf_e1': (55, 9), 'sf_e2': (43, 11), 'sf_e3': (57, 3),
    'sf_chest_1': (58, 12), 'sf_chest_2': (42, 3), 'sf_camp_1': (48, 7),
    # 西 潮騒の磯
    'c_e1': (3, 17), 'c_e2': (14, 22), 'c_e3': (15, 16),
    'cst_chest_1': (2, 26), 'cst_chest_2': (17, 26), 'cst_camp_1': (6, 19),
    # 東 凍てつく氷原
    'sn_e1': (50, 19), 'sn_e2': (56, 25), 'sn_e3': (57, 16), 'sn_e4': (43, 22),
    'sn_chest_1': (58, 26), 'sn_chest_2': (42, 16), 'sn_camp_1': (49, 22),
    # 真ん中 黄昏の荒野
    'dk_e1': (24, 16), 'dk_e2': (36, 17), 'dk_e3': (26, 25), 'dk_e4': (35, 26),
    'dk_chest_1': (22, 26), 'dk_chest_2': (38, 15), 'dk_camp_1': (32, 23),
    'dusk_smith': (28, 19), 'dusk_pilgrim': (33, 19),
    # 隠し蔵の入口の洞穴（地方ごとに1つ）
    'deep_cave_meadow': (12, 33), 'deep_cave_forest': (27, 31), 'deep_cave_hills': (54, 30), 'deep_cave_coast': (12, 6), 'deep_cave_mountain': (32, 4), 'deep_cave_snow': (50, 3), 'deep_cave_shore': (10, 20), 'deep_cave_icefield': (52, 21), 'deep_cave_dusk': (30, 20),
}


# ---------- 読み書き ----------
def load():
    s = DATA.read_text(encoding='utf-8')
    a = s.index('  const MAPS = ') + len('  const MAPS = ')
    b = s.index('\n  // 戦闘・成長')
    blk = s[a:b].rstrip()
    return s, a, b, json.loads(blk[:-1])


def dump(s, a, b, maps):
    out = json.dumps(maps, ensure_ascii=False, indent=2).replace('\n', '\n  ') + ';'
    DATA.write_text(s[:a] + out + s[b:], encoding='utf-8')


def ent_lists(m):
    return {'npcs': m['npcs'], 'chests': m['chests'], 'camps': m['camps'], 'enemies': m['enemies']}


def find_by_id(m, eid):
    for lst in ent_lists(m).values():
        for e in lst:
            if e['id'] == eid:
                return e
    return None


# ---------- 町とダンジョンに当てはめる ----------
def apply_layout(maps, mid, errors):
    rows_src, legend = LAYOUTS[mid]
    m = maps[mid]
    w = len(rows_src[0])
    if any(len(r) != w for r in rows_src):
        errors.append(f'{mid}: 行の長さがそろっていない ' + str([len(r) for r in rows_src]))
        return
    found = {k: [] for k in ENT_LETTERS}
    rows = []
    for y, r in enumerate(rows_src):
        out = ''
        for x, ch in enumerate(r):
            if ch in ENT_LETTERS:
                found[ch].append((x, y))
                out += '=' if ch == 'P' else '.'
            elif ch in '#T~.=:':
                out += ch
            else:
                errors.append(f'{mid}: 知らない文字 {ch!r} ({x},{y})')
                out += '#'
        rows.append(out)
    m['width'], m['height'], m['rows'] = w, len(rows), rows
    for k, cells in found.items():
        ids = legend.get(k, [])
        if len(ids) != len(cells):
            errors.append(f'{mid}: {k} の数が違う（絵 {len(cells)} / legend {len(ids)}）')
            continue
        for (x, y), eid in zip(cells, ids):
            if k == 'P':
                ps = [p for p in m['portals'] if p['toMap'] == eid]
                if len(ps) != 1:
                    errors.append(f'{mid}: 行き先 {eid} の出口が {len(ps)} 個')
                    continue
                ps[0]['x'], ps[0]['y'] = x, y
            else:
                e = find_by_id(m, eid)
                if not e:
                    errors.append(f'{mid}: {eid} が data.js に無い')
                    continue
                e['x'], e['y'] = x, y
    # 絵に無いもの
    for kind, lst in ent_lists(m).items():
        for e in lst:
            if not any(e['id'] in ids for ids in legend.values()):
                errors.append(f'{mid}: {e["id"]} の位置が絵に無い')


def apply_world(maps, errors):
    g, zone = worldgen.build()
    worldgen.fix_islands(g, zone)
    if not worldgen.check(g, zone):
        errors.append('world: 地方のつながりの確かめで問題がある')
    m = maps['world']
    m['rows'] = [''.join(r) for r in g]
    m['zoneRows'] = [''.join(r) for r in zone]
    m['width'], m['height'] = worldgen.W, worldgen.H
    for p in m['portals']:
        if p['toMap'] not in worldgen.POI:
            errors.append(f'world: {p["toMap"]} の入口が world.py の POI に無い')
            continue
        p['x'], p['y'] = worldgen.POI[p['toMap']]
    codes = {z['id']: z['code'] for z in m['zones']}
    # 入口とその隣は空けておく
    taken = set()
    for p in m['portals']:
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            taken.add((p['x'] + dx, p['y'] + dy))
    for kind, lst in ent_lists(m).items():
        for e in lst:
            if e['id'] not in WORLD_PLACES:
                errors.append(f'world: {e["id"]} の位置が WORLD_PLACES に無い')
                continue
            ax, ay = WORLD_PLACES[e['id']]
            want = codes[e['zone']] if e.get('zone') else zone[min(ay, worldgen.H - 1)][min(ax, worldgen.W - 1)]
            best = None
            for y in range(worldgen.H):
                for x in range(worldgen.W):
                    if zone[y][x] != want or g[y][x] not in '.:' or (x, y) in taken:
                        continue
                    d = abs(x - ax) + abs(y - ay)
                    if best is None or d < best[0]:
                        best = (d, x, y)
            if best is None or best[0] > 8:
                errors.append(f'world: {e["id"]} の近くに置けるマスが無い')
                continue
            e['x'], e['y'] = best[1], best[2]
            taken.add((e['x'], e['y']))
    for e in m['enemies']:
        if e.get('zone') and zone[e['y']][e['x']] != codes[e['zone']]:
            errors.append(f'world: {e["id"]} ({e["x"]},{e["y"]}) が地方 {e["zone"]} の外（{zone[e["y"]][e["x"]]}）')


# ---------- 出口の行き先と入口 ----------
def arrival(m, px, py):
    """出口 (px,py) の隣の、歩けて何も置いていないマス。道を優先する"""
    occupied = {(e['x'], e['y']) for lst in ent_lists(m).values() for e in lst} | {(p['x'], p['y']) for p in m['portals']}
    best = None
    for dx, dy in ((0, -1), (0, 1), (-1, 0), (1, 0)):
        x, y = px + dx, py + dy
        if not (0 <= x < m['width'] and 0 <= y < m['height']):
            continue
        ch = m['rows'][y][x]
        if ch not in WALK or (x, y) in occupied:
            continue
        score = 0 if ch == '=' else 1
        if best is None or score < best[0]:
            best = (score, x, y)
    return None if best is None else (best[1], best[2])


def link(maps, errors):
    for mid, m in maps.items():
        for p in m['portals']:
            t = maps.get(p['toMap'])
            if not t:
                errors.append(f'{mid}: 行き先 {p["toMap"]} が無い')
                continue
            back = [q for q in t['portals'] if q['toMap'] == mid]
            if len(back) != 1:
                errors.append(f'{p["toMap"]}: {mid} へ戻る出口が {len(back)} 個')
                continue
            a = arrival(t, back[0]['x'], back[0]['y'])
            if not a:
                errors.append(f'{p["toMap"]}: 出口 ({back[0]["x"]},{back[0]["y"]}) の隣に立てるマスが無い')
                continue
            p['toX'], p['toY'] = a
        if mid == 'world':
            # 地上の入口: 村から出たところ
            vp = maps['village']['portals'][0]
            m['entry'] = {'x': vp['toX'], 'y': vp['toY']}
        else:
            # 入口: 地上へ出る出口の隣（無ければ最初の出口の隣）
            ps = [p for p in m['portals'] if p['toMap'] == 'world'] or m['portals']
            a = arrival(m, ps[0]['x'], ps[0]['y'])
            if a:
                m['entry'] = {'x': a[0], 'y': a[1]}


# ---------- 確かめる ----------
def check(maps, errors):
    for mid, m in maps.items():
        rows = m['rows']
        W, H = m['width'], m['height']
        if len(rows) != H or any(len(r) != W for r in rows):
            errors.append(f'{mid}: 大きさが合わない')
            continue
        # 外周: 出口以外は通れない
        portal_cells = {(p['x'], p['y']) for p in m['portals']}
        for y in range(H):
            for x in range(W):
                if (x in (0, W - 1) or y in (0, H - 1)) and rows[y][x] in WALK and (x, y) not in portal_cells:
                    errors.append(f'{mid}: 外周 ({x},{y}) が歩ける')
        # 置いたものは歩けるマスの上、重ならない
        seen = {}
        allents = [(k, e) for k, lst in ent_lists(m).items() for e in lst] + [('portal', p) for p in m['portals']]
        for k, e in allents:
            xy = (e['x'], e['y'])
            name = e.get('id') or e.get('toMap')
            if not (0 <= xy[0] < W and 0 <= xy[1] < H) or rows[xy[1]][xy[0]] not in WALK:
                errors.append(f'{mid}: {name} {xy} が歩けないマスの上')
            if xy in seen:
                errors.append(f'{mid}: {name} と {seen[xy]} が同じ位置 {xy}')
            seen[xy] = name
        # 人は道の上に立たせない（道をふさがない）
        for n in m['npcs']:
            if rows[n['y']][n['x']] == '=':
                errors.append(f'{mid}: {n["id"]} ({n["x"]},{n["y"]}) が道の上にいる')
        # 入口から全部に行けるか（人のマスは通れない）
        npc_cells = {(n['x'], n['y']) for n in m['npcs']}
        start = (m['entry']['x'], m['entry']['y'])
        if mid == 'world':
            start = (maps['village']['portals'][0]['toX'], maps['village']['portals'][0]['toY'])
        reach = {start}
        st = [start]
        while st:
            x, y = st.pop()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in reach and rows[ny][nx] in WALK and (nx, ny) not in npc_cells:
                    reach.add((nx, ny))
                    st.append((nx, ny))
        for k, e in allents:
            xy = (e['x'], e['y'])
            near = [xy] + [(xy[0] + dx, xy[1] + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if not any(c in reach for c in near):
                errors.append(f'{mid}: {e.get("id") or e.get("toMap")} {xy} に行けない')
        # 歩けるのに行けないマス（閉じた小部屋）
        lost = [(x, y) for y in range(H) for x in range(W) if rows[y][x] in WALK and (x, y) not in reach and (x, y) not in npc_cells]
        if lost:
            errors.append(f'{mid}: 行けない床 {len(lost)} マス 例 {lost[:5]}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    a = ap.parse_args()
    s, ia, ib, maps = load()
    errors = []
    apply_world(maps, errors)
    for mid in LAYOUTS:
        apply_layout(maps, mid, errors)
    missing = [mid for mid in maps if mid != 'world' and mid not in LAYOUTS]
    for mid in missing:
        errors.append(f'{mid}: LAYOUTS に絵が無い')
    if not errors:
        link(maps, errors)
        check(maps, errors)
    for e in errors:
        print('NG', e)
    if errors:
        sys.exit(1)
    print('問題なし')
    if a.write:
        dump(s, ia, ib, maps)
        print('js/data.js を書き換えた')


if __name__ == '__main__':
    main()
