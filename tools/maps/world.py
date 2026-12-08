"""地上の地図（MAPS.world の rows と zoneRows）を作る道具。

使い方（リポジトリの一番上で）:
  python tools/maps/world.py            地図を作って、文字で表示する
  python tools/maps/world.py --png F    地図を色の付いた画像 F に書き出す（確かめる用）
  js/data.js への書き込みは tools/maps/maps.py --write で行う（人・宝箱の位置といっしょに）

形は乱数（種を固定）で作るので、同じ設定なら毎回同じ地図になる。
町・ダンジョンの入口、門、道は POI・GATES・ROADS に手で書く。宝箱・人・魔物の位置は maps.py の WORLD_PLACES に書く。

地形の文字: '#' 山・崖（通れない） 'T' 木（通れない） '~' 水（通れない） '.' 地面 '=' 道 ':' 砂浜
地方の文字: c 潮風の海岸 / m ガルナ山道 / s 雪原 / g エルダ草原 / f 霧の深森 / d 魔王城の荒野
"""
import argparse
import math
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
W, H = 60, 30
SEED = 7

# 地方の境目の線（少し曲げる）
def b1(y):  # 西と真ん中の境（x）
    return 20 + round(1.3 * math.sin(y * 0.55 + 0.4) + 0.8 * math.sin(y * 0.21 + 1.3))

def b2(y):  # 真ん中と東の境（x）
    return 40 + round(1.3 * math.sin(y * 0.5 + 2.1) + 0.8 * math.sin(y * 0.19))

def hz(x):  # 北と南の境（y）
    return 15 + round(1.2 * math.sin(x * 0.37 + 0.6) + 0.7 * math.sin(x * 0.13 + 2.0))


def zone_of(x, y):
    north = y < hz(x)
    if x < b1(y):
        return 'c' if north else 'g'
    if x < b2(y):
        return 'm' if north else 'f'
    return 's' if north else 'd'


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


# ---------- 入口・門・道 ----------
# 入口（portal）の位置。ここは必ず道になる
POI = {
    'village': (6, 24),
    'shrine': (34, 18),
    'mine_town': (27, 6),
    'mine_b1': (36, 3),
    'harbor_town': (9, 4),
    'sea_cave_1': (4, 11),
    'snow_town': (47, 7),
    'ice_cave_1': (55, 3),
    'castle_1': (53, 25),
}
# 門（ボスを倒すと開く）。境目の尾根の上に置き、ここだけ通れる
GATES = {
    'gate_stone': (30, 14),     # 森 → 山道（古祠の巨像）
    'gate_rocks': (20, 7),      # 山道 → 海岸（坑道の大蛇）
    'gate_snow': (40, 9),       # 山道 → 雪原（洞窟の大鋏）
    'gate_dark': (47, 15),      # 雪原 → 荒野（氷の洞窟の主）
}
# 道（折れ線）。点を順につなぐ
ROADS = [
    # 草原: 村 → 東の橋 → 森
    [(6, 24), (6, 22), (12, 22), (12, 20), (17, 20), (17, 21), (24, 21)],
    [(12, 22), (12, 26), (15, 26)],
    # 森: 橋 → 古祠、森の中を北の石門へ
    [(24, 21), (24, 23), (29, 23), (29, 19), (34, 19), (34, 18)],
    [(29, 19), (30, 19), (30, 14)],
    # 山道: 石門 → 町 → 坑道
    [(30, 14), (30, 10), (27, 10), (27, 6)],
    [(30, 10), (33, 10), (33, 6), (36, 6), (36, 3)],
    # 山道 → 落石 → 海岸
    [(27, 8), (22, 8), (22, 7), (20, 7)],
    # 海岸: 落石 → 港町、港町 → 洞窟
    [(20, 7), (17, 7), (17, 8), (12, 8), (12, 5), (9, 5), (9, 4)],
    [(12, 8), (7, 8), (7, 11), (4, 11)],
    # 山道 → 吹雪の峠 → 雪原の村
    [(33, 10), (36, 10), (36, 9), (40, 9), (44, 9), (44, 8), (47, 8), (47, 7)],
    # 雪原: 村 → 氷の洞窟
    [(47, 8), (51, 8), (51, 5), (55, 5), (55, 3)],
    # 雪原 → 黒い門 → 荒野 → 魔王城
    [(44, 9), (44, 12), (47, 12), (47, 15), (47, 18), (50, 18), (50, 22), (53, 22), (53, 25)],
]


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


def build():
    rnd = random.Random(SEED)
    n_coast = Noise(SEED + 1, 6.0)
    n_fine = Noise(SEED + 2, 2.6)
    n_deco = Noise(SEED + 3, 3.2)
    n_ridge = Noise(SEED + 4, 2.0)

    zone = [[zone_of(x, y) for x in range(W)] for y in range(H)]
    g = [['.' for _ in range(W)] for _ in range(H)]

    # 1. 大陸の形: 中心からの楕円の距離 + ノイズ。外は海
    cx, cy = (W - 1) / 2, (H - 1) / 2
    for y in range(H):
        for x in range(W):
            ex = (x - cx) / (W / 2 - 0.5)
            ey = (y - cy) / (H / 2 - 0.5)
            d = (abs(ex) ** 3.4 + abs(ey) ** 3.4) ** (1 / 3.4)
            d += (n_coast(x, y) - 0.5) * 0.46 + (n_fine(x, y) - 0.5) * 0.16
            if d > 1.02 or x == 0 or y == 0 or x == W - 1 or y == H - 1:
                g[y][x] = '~'

    # 2. 地方の境目: 隣のマスが別の地方なら尾根（山）にする。草原と森の境は川
    def border_kind(a, b):
        pair = {a, b}
        if pair == {'g', 'f'}:
            return '~'
        if pair == {'c', 'g'}:
            return '~'
        return '#'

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
            near_sea = any(g[y + dy][x + dx] == '~' and zone[y + dy][x + dx] == z and not is_border_water(zone, x + dx, y + dy)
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
            elif z == 'm':
                if (v > 0.56 and f > 0.3) or f > 0.82:
                    g[y][x] = '#'
                elif v < 0.2 and f > 0.6:
                    g[y][x] = 'T'
            elif z == 's':
                if v > 0.68 and f > 0.42:
                    g[y][x] = 'T'
                elif v < 0.22 and f > 0.5:
                    g[y][x] = '#'
                elif v < 0.3 and f < 0.25:
                    g[y][x] = '~'
            elif z == 'd':
                if (v > 0.6 and f > 0.38) or f > 0.85:
                    g[y][x] = '#'
                elif v < 0.24 and f > 0.45:
                    g[y][x] = '~'
                elif 0.45 < v < 0.5 and f > 0.7:
                    g[y][x] = 'T'

    # 4. 道。道の下は必ず地面にし、川を渡るところは橋（道）になる
    for pts in ROADS:
        for (x, y) in polyline_cells(pts):
            g[y][x] = '='
    # 入口は道
    for (x, y) in POI.values():
        g[y][x] = '='
    # 門: 道が地方の境目を横切るところのうち、書いた位置にいちばん近いマスに置く
    road_cells = {c for pts in ROADS for c in polyline_cells(pts)}
    for gid, (gx, gy) in list(GATES.items()):
        best = None
        for (x, y) in road_cells:
            for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                nx, ny = x + dx, y + dy
                if (nx, ny) in road_cells and zone[ny][nx] != zone[y][x] and {zone[y][x], zone[ny][nx]} != {'g', 'f'}:
                    d = abs(x - gx) + abs(y - gy)
                    if best is None or d < best[0]:
                        best = (d, (x, y))
        if best is None:
            raise SystemExit(f'{gid}: 道が境目を横切るところが無い')
        GATES[gid] = best[1]
    # 道が地方の境目を横切ったところを塞ぎ直す（門と、草原と森の間の川の橋だけ通れる）
    gate_cells = set(GATES.values())
    for y in range(H):
        for x in range(W):
            for dx, dy in ((1, 0), (0, 1)):
                nx, ny = x + dx, y + dy
                if nx >= W or ny >= H or zone[y][x] == zone[ny][nx]:
                    continue
                k = border_kind(zone[y][x], zone[ny][nx])
                if {zone[y][x], zone[ny][nx]} == {'g', 'f'}:
                    continue
                if (x, y) in gate_cells or (nx, ny) in gate_cells:
                    continue
                if g[y][x] in '.=:' and g[ny][nx] in '.=:':
                    g[y][x] = k
    # 道のすぐ横の細かい岩・木は少し減らして、歩ける所をつなげる
    for pts in ROADS:
        for (x, y) in polyline_cells(pts):
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if g[ny][nx] in 'T#' and not on_border(zone, nx, ny) and rnd.random() < 0.5:
                    g[ny][nx] = '.' if zone[ny][nx] != 'c' else ':'

    return g, zone


def is_border_water(zone, x, y):
    return on_border(zone, x, y)


def on_border(zone, x, y):
    z = zone[y][x]
    for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < W and 0 <= ny < H and zone[ny][nx] != z:
            return True
    return False


# ---------- 確かめる ----------
def check(g, zone):
    """門を閉じたとき・開けたときに、行ける地方が順番どおりかを確かめる"""
    walk = lambda ch: ch in '.=:'
    gates = {v: k for k, v in GATES.items()}

    def reach(start, open_gates):
        seen = {start}
        st = [start]
        while st:
            x, y = st.pop()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < W and 0 <= ny < H) or (nx, ny) in seen or not walk(g[ny][nx]):
                    continue
                if (nx, ny) in gates and gates[(nx, ny)] not in open_gates:
                    continue
                seen.add((nx, ny))
                st.append((nx, ny))
        return seen

    order = [
        ([], {'g', 'f'}, ['village', 'shrine']),
        (['gate_stone'], {'g', 'f', 'm'}, ['mine_town', 'mine_b1']),
        (['gate_stone', 'gate_rocks'], {'g', 'f', 'm', 'c'}, ['harbor_town', 'sea_cave_1']),
        (['gate_stone', 'gate_rocks', 'gate_snow'], {'g', 'f', 'm', 'c', 's'}, ['snow_town', 'ice_cave_1']),
        (list(GATES), {'g', 'f', 'm', 'c', 's', 'd'}, ['castle_1']),
    ]
    ok = True
    for open_gates, zones, pois in order:
        r = reach(POI['village'], open_gates)
        got = {zone[y][x] for (x, y) in r if (x, y) not in GATES.values()}
        if got != zones:
            print(f'門 {open_gates} で行ける地方が違う: {sorted(got)} / 予定 {sorted(zones)}')
            ok = False
        for p in pois:
            if POI[p] not in r:
                print(f'{p} {POI[p]} に行けない（門 {open_gates}）')
                ok = False
    # 地方ごとに、歩けるマスが 1 つにつながっているか
    for z in 'cmsgfd':
        cells = [(x, y) for y in range(H) for x in range(W) if zone[y][x] == z and walk(g[y][x])]
        if not cells:
            continue
        r = reach(cells[0], list(GATES))
        lost = [c for c in cells if c not in r]
        if lost:
            print(f'地方 {z}: つながっていないマス {len(lost)} 個 例 {lost[:6]}')
            ok = False
    return ok


def fix_islands(g, zone):
    """道からつながっていない小さな歩ける所を、木か岩で埋める"""
    walk = lambda ch: ch in '.=:'
    start = POI['village']
    seen = {start}
    st = [start]
    while st:
        x, y = st.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and walk(g[ny][nx]):
                seen.add((nx, ny))
                st.append((nx, ny))
    fill = {'c': 'T', 'g': 'T', 'f': 'T', 'm': '#', 's': 'T', 'd': '#'}
    for y in range(H):
        for x in range(W):
            if walk(g[y][x]) and (x, y) not in seen:
                g[y][x] = fill[zone[y][x]]


COLORS = {'#': (110, 96, 80), 'T': (40, 110, 60), '~': (40, 90, 160), '.': (120, 170, 90), '=': (190, 150, 90), ':': (225, 210, 160)}
ZTINT = {'c': (1, 1, 1), 'g': (1, 1, 1), 'f': (0.8, 0.9, 0.8), 'm': (0.95, 0.9, 0.85), 's': (1.5, 1.5, 1.7), 'd': (0.7, 0.55, 0.65)}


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
    for (x, y) in GATES.values():
        d.rectangle([x * s + 2, y * s + 2, x * s + s - 3, y * s + s - 3], fill=(250, 220, 0))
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
