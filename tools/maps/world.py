"""地上の地図（MAPS.world の rows と zoneRows）を作る道具。

使い方（リポジトリの一番上で）:
  python tools/maps/world.py            地図を作って、文字で表示する
  python tools/maps/world.py --png F    地図を色の付いた画像 F に書き出す（確かめる用）
  js/data.js への書き込みは tools/maps/maps.py --write で行う（人・宝箱の位置といっしょに）

形は乱数（種を固定）で作るので、同じ設定なら毎回同じ地図になる。
大陸を 3x3 の 9 つの地方に分ける。四隅は主人公たちの故郷（弱い）、辺はボスのいる地方、真ん中は魔王城の荒野（いちばん強い）。
門は無く、最初からどこへでも歩いて行ける。地方の境目は尾根か川で、道が横切るところだけ通れる。
町・ダンジョンの入口と道は POI・ROADS に手で書く。宝箱・人・魔物の位置は maps.py の WORLD_PLACES に書く。

地形の文字: '#' 山・崖（通れない） 'T' 木（通れない） '~' 水（通れない） '.' 地面 '=' 道 ':' 砂浜
地方の文字:
  c 潮風の海岸（北西）   m ガルナ山道（北）   s 白霜の雪原（北東）
  w 潮騒の磯（西）       d 黄昏の荒野（真ん中） e 凍てつく氷原（東）
  g エルダ草原（南西）   f 霧の深森（南）     n 夜霧の丘（南東）
"""
import argparse
import math
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
W, H = 60, 42
SEED = 7

GRID = ['cms', 'wde', 'gfn']


# 地方の境目の線（少し曲げる）
def b1(y):  # 西と真ん中の境（x）
    return 20 + round(1.3 * math.sin(y * 0.55 + 0.4) + 0.8 * math.sin(y * 0.21 + 1.3))


def b2(y):  # 真ん中と東の境（x）
    return 40 + round(1.3 * math.sin(y * 0.5 + 2.1) + 0.8 * math.sin(y * 0.19))


def h1(x):  # 北と真ん中の境（y）
    return 14 + round(1.2 * math.sin(x * 0.37 + 0.6) + 0.7 * math.sin(x * 0.13 + 2.0))


def h2(x):  # 真ん中と南の境（y）
    return 28 + round(1.2 * math.sin(x * 0.31 + 1.7) + 0.7 * math.sin(x * 0.17 + 0.5))


def zone_of(x, y):
    col = 0 if x < b1(y) else 1 if x < b2(y) else 2
    row = 0 if y < h1(x) else 1 if y < h2(x) else 2
    return GRID[row][col]


# ---------- なめらかな乱数（値ノイズ） ----------
class Noise:
    def __init__(self, seed, cell):
        self.r = random.Random(seed)
        self.cell = cell
        self.grid = {}

    def _v(self, ix, iy):
        k = (ix, iy)
        if k not in self.grid:
            self.grid[k] = self.r.random()
        return self.grid[k]

    def __call__(self, x, y):
        fx, fy = x / self.cell, y / self.cell
        ix, iy = math.floor(fx), math.floor(fy)
        tx, ty = fx - ix, fy - iy
        sx, sy = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
        a = self._v(ix, iy) + (self._v(ix + 1, iy) - self._v(ix, iy)) * sx
        b = self._v(ix, iy + 1) + (self._v(ix + 1, iy + 1) - self._v(ix, iy + 1)) * sx
        return a + (b - a) * sy


# ---------- 入口・道 ----------
# 入口（portal）の位置。ここは必ず道になる
POI = {
    'harbor_town': (8, 4),       # 北西の角: 港町セイラ
    'mine_town': (26, 5),        # 北: 鉱夫の町ガルナ
    'mine_b1': (35, 3),          # 北: 古坑道
    'snow_town': (51, 5),        # 北東の角: 雪の村リーヴェ
    'sea_cave_1': (4, 21),       # 西: 潮騒の洞窟
    'castle_1': (30, 21),        # 真ん中: 魔王城
    'ice_cave_1': (55, 21),      # 東: 氷穴
    'village': (7, 36),          # 南西の角: エルダ村
    'shrine': (31, 37),          # 南: 森の古祠
    'vespa': (51, 36),           # 南東の角: 隠れ里ヴェスパ
}
# 道（折れ線）。点を順につなぐ。地方の境目は、道が横切るところだけ通れる
ROADS = [
    # 南西 → 南 → 古祠
    [(7, 36), (7, 34), (13, 34), (27, 34), (27, 37), (31, 37)],
    # 南 → 南東 → ヴェスパ
    [(27, 34), (27, 32), (44, 32), (44, 34), (51, 34), (51, 36)],
    # 南西 → 西 → 洞窟
    [(13, 34), (13, 25), (9, 25), (9, 21), (4, 21)],
    # 西 → 北西 → 港町
    [(9, 21), (9, 12), (11, 12), (11, 8), (8, 8), (8, 4)],
    # 北西 → 北 → ガルナ、坑道
    [(11, 8), (22, 8), (22, 5), (26, 5)],
    [(22, 8), (31, 8), (31, 5), (35, 5), (35, 3)],
    # 北 → 北東 → リーヴェ
    [(31, 8), (45, 8), (45, 5), (51, 5)],
    # 北東 → 東 → 氷穴
    [(45, 8), (47, 8), (47, 17), (52, 17), (52, 21), (55, 21)],
    # 東 → 南東
    [(47, 17), (47, 29), (51, 29), (51, 34)],
    # 真ん中の魔王城へ: 西・東・南から
    [(9, 18), (24, 18), (24, 21), (30, 21)],
    [(47, 24), (36, 24), (36, 21), (30, 21)],
    [(33, 32), (33, 26), (30, 26), (30, 22)],
]
# 境目が川になる組（ほかは尾根）
RIVER_PAIRS = [{'g', 'f'}, {'c', 'w'}, {'f', 'n'}]


def polyline_cells(pts):
    cells = []
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        if x1 != x2 and y1 != y2:
            raise SystemExit(f'道は縦か横だけ: {(x1, y1)} -> {(x2, y2)}')
        dx = (x2 > x1) - (x2 < x1)
        dy = (y2 > y1) - (y2 < y1)
        x, y = x1, y1
        cells.append((x, y))
        while (x, y) != (x2, y2):
            x += dx
            y += dy
            cells.append((x, y))
    return cells


def border_kind(a, b):
    return '~' if {a, b} in RIVER_PAIRS else '#'


def build():
    rnd = random.Random(SEED)
    n_coast = Noise(SEED + 1, 6.0)
    n_fine = Noise(SEED + 2, 2.6)
    n_deco = Noise(SEED + 3, 3.2)
    n_ridge = Noise(SEED + 4, 2.0)

    zone = [[zone_of(x, y) for x in range(W)] for y in range(H)]
    g = [['.' for _ in range(W)] for _ in range(H)]

    # 1. 大陸の形: 中心からの角ばった楕円の距離 + ノイズ。外は海
    cx, cy = (W - 1) / 2, (H - 1) / 2
    for y in range(H):
        for x in range(W):
            ex = (x - cx) / (W / 2 - 0.5)
            ey = (y - cy) / (H / 2 - 0.5)
            d = (abs(ex) ** 5 + abs(ey) ** 5) ** (1 / 5)
            d += (n_coast(x, y) - 0.5) * 0.4 + (n_fine(x, y) - 0.5) * 0.14
            if d > 1.0 or x == 0 or y == 0 or x == W - 1 or y == H - 1:
                g[y][x] = '~'

    # 2. 地方の境目: 隣のマスが別の地方なら尾根（山）か川にする
    for y in range(H):
        for x in range(W):
            if g[y][x] == '~':
                continue
            z = zone[y][x]
            for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < W and 0 <= ny < H and zone[ny][nx] != z:
                    k = border_kind(z, zone[ny][nx])
                    # 東・南の側だけ描くと線が 1 本になる。尾根はノイズで所々 2 本に
                    if (dx, dy) in ((1, 0), (0, 1)) or (k == '#' and n_ridge(x, y) > 0.45):
                        g[y][x] = k

    # 3. 地方ごとの飾り（木・岩・池・砂浜）
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if g[y][x] != '.':
                continue
            z = zone[y][x]
            v = n_deco(x, y)
            f = n_fine(x * 1.7, y * 1.7)
            near_sea = any(g[y + dy][x + dx] == '~' and zone[y + dy][x + dx] == z and not on_border(zone, x + dx, y + dy)
                           for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                           if 0 <= x + dx < W and 0 <= y + dy < H)
            if z == 'g':
                if v > 0.72 and f > 0.45:
                    g[y][x] = 'T'
                elif near_sea and f > 0.35:
                    g[y][x] = ':'
            elif z == 'f':
                if v > 0.36 and f > 0.22:
                    g[y][x] = 'T'
                elif v < 0.16 and f < 0.5:
                    g[y][x] = '~'
            elif z == 'c':
                if near_sea:
                    g[y][x] = ':'
                elif v > 0.78 and f > 0.5:
                    g[y][x] = 'T'
                elif v < 0.18 and f > 0.6:
                    g[y][x] = '~'
            elif z == 'w':
                if near_sea and f > 0.25:
                    g[y][x] = ':'
                elif v > 0.62 and f > 0.4:
                    g[y][x] = '#'
                elif v < 0.22 and f > 0.5:
                    g[y][x] = '~'
            elif z == 'm':
                if (v > 0.56 and f > 0.3) or f > 0.82:
                    g[y][x] = '#'
                elif v < 0.2 and f > 0.6:
                    g[y][x] = 'T'
            elif z in 'se':
                if v > (0.68 if z == 's' else 0.6) and f > 0.42:
                    g[y][x] = 'T' if z == 's' else '#'
                elif v < 0.22 and f > 0.5:
                    g[y][x] = '#' if z == 's' else 'T'
                elif v < 0.3 and f < 0.25:
                    g[y][x] = '~'
            elif z == 'n':
                if v > 0.6 and f > 0.35:
                    g[y][x] = 'T'
                elif v < 0.2 and f > 0.55:
                    g[y][x] = '#'
                elif 0.3 < v < 0.36 and f < 0.3:
                    g[y][x] = '~'
            elif z == 'd':
                if (v > 0.6 and f > 0.38) or f > 0.85:
                    g[y][x] = '#'
                elif v < 0.24 and f > 0.45:
                    g[y][x] = '~'
                elif 0.45 < v < 0.5 and f > 0.7:
                    g[y][x] = 'T'

    # 4. 道。道の下は必ず地面にし、川を渡るところは橋（道）になる
    road_cells = set()
    for pts in ROADS:
        for (x, y) in polyline_cells(pts):
            g[y][x] = '='
            road_cells.add((x, y))
    for (x, y) in POI.values():
        g[y][x] = '='
    # 地方の境目で、隣どうしが両方歩けるところは塞ぎ直す（道が横切るところだけ通れる）
    for y in range(H):
        for x in range(W):
            for dx, dy in ((1, 0), (0, 1)):
                nx, ny = x + dx, y + dy
                if nx >= W or ny >= H or zone[y][x] == zone[ny][nx]:
                    continue
                if (x, y) in road_cells and (nx, ny) in road_cells:
                    continue
                if g[y][x] in '.=:' and g[ny][nx] in '.=:':
                    t = (nx, ny) if (x, y) in road_cells else (x, y)
                    g[t[1]][t[0]] = border_kind(zone[y][x], zone[ny][nx])
    # 道のすぐ横の細かい岩・木は少し減らして、歩ける所をつなげる
    for pts in ROADS:
        for (x, y) in polyline_cells(pts):
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if g[ny][nx] in 'T#' and not on_border(zone, nx, ny) and rnd.random() < 0.5:
                    g[ny][nx] = '.' if zone[ny][nx] not in 'cw' else ':'

    return g, zone


def on_border(zone, x, y):
    z = zone[y][x]
    for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H and zone[ny][nx] != z:
            return True
    return False


def walk(ch):
    return ch in '.=:'


def reach_from(g, start):
    seen = {start}
    st = [start]
    while st:
        x, y = st.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and walk(g[ny][nx]):
                seen.add((nx, ny))
                st.append((nx, ny))
    return seen


# ---------- 確かめる ----------
EXPECT_ZONE = {
    'harbor_town': 'c', 'mine_town': 'm', 'mine_b1': 'm', 'snow_town': 's', 'sea_cave_1': 'w',
    'castle_1': 'd', 'ice_cave_1': 'e', 'village': 'g', 'shrine': 'f', 'vespa': 'n',
}


def check(g, zone):
    """入口がそれぞれの地方にあり、村からすべての入口と地方へ歩いて行けるかを確かめる"""
    ok = True
    r = reach_from(g, POI['village'])
    for p, (x, y) in POI.items():
        if zone[y][x] != EXPECT_ZONE[p]:
            print(f'{p} {(x, y)} が地方 {EXPECT_ZONE[p]} の外（{zone[y][x]}）')
            ok = False
        if (x, y) not in r:
            print(f'{p} {(x, y)} に行けない')
            ok = False
    got = {zone[y][x] for (x, y) in r}
    if got != set('cmswdegfn'):
        print(f'行ける地方が足りない: {sorted(got)}')
        ok = False
    return ok


def fix_islands(g, zone):
    """道からつながっていない小さな歩ける所を、木か岩で埋める"""
    seen = reach_from(g, POI['village'])
    fill = {'c': 'T', 'g': 'T', 'f': 'T', 'm': '#', 's': 'T', 'd': '#', 'w': '#', 'e': '#', 'n': 'T'}
    for y in range(H):
        for x in range(W):
            if walk(g[y][x]) and (x, y) not in seen:
                g[y][x] = fill[zone[y][x]]


COLORS = {'#': (110, 96, 80), 'T': (40, 110, 60), '~': (40, 90, 160), '.': (120, 170, 90), '=': (190, 150, 90), ':': (225, 210, 160)}
ZTINT = {'c': (1, 1, 1), 'g': (1, 1, 1), 'f': (0.8, 0.9, 0.8), 'm': (0.95, 0.9, 0.85), 's': (1.5, 1.5, 1.7),
         'd': (0.7, 0.55, 0.65), 'w': (0.9, 0.95, 1.05), 'e': (1.35, 1.4, 1.6), 'n': (0.75, 0.7, 0.95)}


def to_png(g, zone, path):
    from PIL import Image, ImageDraw
    s = 12
    im = Image.new('RGB', (W * s, H * s))
    d = ImageDraw.Draw(im)
    for y in range(H):
        for x in range(W):
            c = COLORS[g[y][x]]
            t = ZTINT[zone[y][x]]
            c = tuple(min(255, int(v * k)) for v, k in zip(c, t))
            d.rectangle([x * s, y * s, x * s + s - 1, y * s + s - 1], fill=c)
    for (x, y) in POI.values():
        d.rectangle([x * s + 2, y * s + 2, x * s + s - 3, y * s + s - 3], fill=(250, 60, 60))
    im = im.resize((W * s * 2, H * s * 2), Image.NEAREST)
    im.save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--png')
    a = ap.parse_args()
    g, zone = build()
    fix_islands(g, zone)
    rows = [''.join(r) for r in g]
    zrows = [''.join(r) for r in zone]
    for r, z in zip(rows, zrows):
        print(r, ' ', z)
    ok = check(g, zone)
    if a.png:
        to_png(g, zone, a.png)
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
