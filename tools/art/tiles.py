"""地図のマス・重ねる絵・人と魔物の印・小物を、手で決めた 32x32 のドット絵として描く。

art.py build がこれを呼び、画像生成AIの絵より優先して img/sprites.png に入れる。
画面では 1 マスが画素の 16 の倍数の大きさになるので、スマホでは 1 ドットが 2x2 画素でくっきり見える。
見やすさのための決まり:
  - 歩ける地面は明るく、模様は大きく少なく（1 ドットの点を散らさない。チカチカの元になる）
  - 通れないもの（木・岩・壁・水）は、形と濃い縁取り・影で分かるようにする
  - 影は青紫寄り、明るい所は黄寄りにして、色を落ち着かせる
  - 人は頭を大きく、光の入った大きな目・頬の赤み・髪のつやで可愛く
単体で動かすと、全部の絵を並べた確かめ用の画像を書き出す:
  python tools/art/tiles.py 画像.png
"""
import math
import sys
from PIL import Image

N = 32
INK = (38, 26, 34)


class Pic:
    def __init__(self, base=None, size=N):
        self.n = size
        self.im = Image.new('RGBA', (size, size), (0, 0, 0, 0) if base is None else base + (255,))

    def px(self, x, y, c):
        if 0 <= x < self.n and 0 <= y < self.n:
            self.im.putpixel((x, y), c + (255,) if len(c) == 3 else c)

    def wpx(self, x, y, c):
        """端でつながる（地面の模様用）"""
        self.im.putpixel((x % self.n, y % self.n), c + (255,) if len(c) == 3 else c)

    def rect(self, x, y, w, h, c):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.px(xx, yy, c)

    def wrect(self, x, y, w, h, c):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.wpx(xx, yy, c)

    def hline(self, x, y, w, c):
        self.rect(x, y, w, 1, c)

    def vline(self, x, y, h, c):
        self.rect(x, y, 1, h, c)

    def disc(self, cx, cy, r, c):
        for y in range(self.n):
            for x in range(self.n):
                if (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r:
                    self.px(x, y, c)

    def get(self, x, y):
        return self.im.getpixel((x % self.n, y % self.n))

    def outline(self, c):
        """はっきりした（ほぼ不透明な）所の外側を 1 ドットの縁で囲む（印用）"""
        src = self.im.copy()
        for y in range(self.n):
            for x in range(self.n):
                if src.getpixel((x, y))[3] >= 200:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < self.n and 0 <= ny < self.n and src.getpixel((nx, ny))[3] >= 200:
                        self.px(x, y, c)
                        break


def lighten(c, k):
    return tuple(min(255, int(v + (255 - v) * k)) for v in c[:3])


def darken(c, k):
    return tuple(max(0, int(v * (1 - k))) for v in c[:3])


def blend(p, x, y, c, a):
    """半透明に重ねる（光や影）"""
    if not (0 <= x < p.n and 0 <= y < p.n):
        return
    r, g, b, al = p.im.getpixel((x, y))
    if al == 0:
        p.im.putpixel((x, y), c + (int(255 * a),))
        return
    p.im.putpixel((x, y), (int(r + (c[0] - r) * a), int(g + (c[1] - g) * a), int(b + (c[2] - b) * a), al))


def ell(p, cx, cy, rx, ry, c, a=None, wrap=False):
    for y in range(p.n):
        for x in range(p.n):
            for ox in ((-p.n, 0, p.n) if wrap else (0,)):
                for oy in ((-p.n, 0, p.n) if wrap else (0,)):
                    if ((x + ox + 0.5 - cx) / rx) ** 2 + ((y + oy + 0.5 - cy) / ry) ** 2 <= 1:
                        if a is None:
                            p.px(x, y, c)
                        else:
                            blend(p, x, y, c, a)


def ball(p, cx, cy, r, mid, light, dark):
    """左上から光の当たる丸いもの"""
    for y in range(p.n):
        for x in range(p.n):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            if dx * dx + dy * dy <= r * r:
                k = (dx + dy) / r
                p.px(x, y, light if k < -0.55 else dark if k > 0.45 else mid)


def ground_shadow(p, cx, cy, rx, ry):
    ell(p, cx, cy, rx, ry, (20, 16, 40), 0.28)


# ---------- 地面（大きくやわらかな色むら + 少しの形） ----------
def ground(base, patches=(), light=None, dark=None):
    p = Pic(base)
    for cx, cy, rx, ry, k in patches:
        ell(p, cx, cy, rx, ry, lighten(base, k) if k > 0 else darken(base, -k), wrap=True)
    return p


def blade(p, x, y, c, tip):
    """草の葉 1 本（3 ドットの山）"""
    p.wpx(x, y, c)
    p.wpx(x + 1, y - 1, c)
    p.wpx(x + 2, y, c)
    p.wpx(x + 1, y - 2, tip)


GRASS = (104, 170, 84)
GRASS_D = (74, 134, 78)
GRASS_L = (146, 198, 100)
GRASS_SETS = [
    ([(8, 9, 7, 4, 0.07), (24, 25, 6, 4, -0.05)], [(4, 6), (20, 4), (12, 20), (26, 16), (6, 27)]),
    ([(22, 8, 7, 4, 0.07), (8, 24, 7, 4, -0.05)], [(10, 4), (25, 11), (3, 15), (17, 22), (28, 28)]),
    ([(16, 16, 9, 4, 0.06)], [(5, 10), (20, 7), (11, 26), (27, 22), (14, 15)]),
]


def grass(v=0, base=GRASS, dk=GRASS_D, lt=GRASS_L):
    patches, blades = GRASS_SETS[v]
    p = ground(base, patches)
    for i, (x, y) in enumerate(blades):
        blade(p, x, y, dk, dk if i % 2 else lt)
    return p


def flowers():
    p = grass(2)
    for (x, y), c in (((8, 12), (255, 132, 170)), ((23, 24), (255, 226, 110)), ((25, 6), (236, 236, 255))):
        for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            p.px(x + dx, y + dy, c)
        p.px(x, y, (255, 246, 200))
        p.px(x, y + 2, GRASS_D)
    return p


def pebble(p, x, y, base):
    p.wrect(x, y, 3, 2, darken(base, 0.13))
    p.wpx(x, y, lighten(base, 0.22))
    p.wpx(x + 1, y, lighten(base, 0.12))
    p.wrect(x, y + 2, 3, 1, darken(base, 0.22))


ROAD = (214, 180, 126)


def road(v=0, base=ROAD):
    sets = [[(6, 8), (22, 5), (14, 22), (27, 25)], [(11, 4), (25, 17), (4, 24)], [(18, 10), (6, 18), (24, 27)]]
    p = ground(base, [((8, 20, 24)[v], (10, 26, 18)[v], 8, 4, -0.04)])
    for x, y in sets[v]:
        pebble(p, x, y, base)
    return p


def sand():
    base = (236, 214, 160)
    p = ground(base, [(10, 10, 8, 3, 0.06)])
    for x, y in ((4, 20), (18, 8), (22, 26)):           # 風の模様
        for i in range(6):
            p.wpx(x + i, y + (1 if i in (0, 5) else 0), darken(base, 0.08))
    return p


def water(base=(62, 128, 196), wave=(140, 196, 238), deep=None):
    deep = deep or darken(base, 0.12)
    p = ground(base, [(22, 22, 9, 5, -0.10), (6, 8, 6, 3, -0.06)])
    for x, y in ((3, 7), (17, 15), (8, 25)):
        for i, dy in enumerate((1, 0, 0, 0, 1)):
            p.wpx(x + i, y + dy, wave)
        p.wpx(x + 5, y + 2, lighten(base, 0.12))
    return p


def cobbles(base, joint, size=8):
    """石畳。石ごとに少し色を変え、角を丸く"""
    p = Pic(joint)
    shades = [0.0, 0.05, -0.04, 0.03, -0.02, 0.06, -0.05, 0.02]
    for r in range(N // size):
        off = size // 2 if r % 2 else 0
        for c in range(N // size + 1):
            x0, y0 = c * size - off, r * size
            col = lighten(base, shades[(r * 3 + c) % 8]) if shades[(r * 3 + c) % 8] >= 0 else darken(base, -shades[(r * 3 + c) % 8])
            for y in range(y0 + 1, y0 + size - 1):
                for x in range(x0 + 1, x0 + size - 1):
                    corner = (x in (x0 + 1, x0 + size - 2)) and (y in (y0 + 1, y0 + size - 2))
                    if not corner:
                        p.wpx(x, y, col)
            p.wpx(x0 + 2, y0 + 2, lighten(col, 0.2))
            p.wpx(x0 + 3, y0 + 2, lighten(col, 0.12))
    return p


def bricks(base, mortar, h=6, w=12):
    p = Pic(mortar)
    shades = [0.0, 0.07, -0.06, 0.04, -0.03]
    for r in range(N // h + 1):
        off = w // 2 if r % 2 else 0
        for c in range(N // w + 2):
            x0, y0 = c * w - off, r * h
            k = shades[(r * 2 + c) % 5]
            col = lighten(base, k) if k >= 0 else darken(base, -k)
            for y in range(y0, y0 + h - 1):
                for x in range(x0, x0 + w - 1):
                    if 0 <= y < N:
                        p.wpx(x, y, col)
            if 0 <= y0 < N:
                p.wrect(x0, y0, w - 1, 1, lighten(col, 0.18))
    return p


def blocks(base, line, hi, size=16):
    p = cobbles(base, line, size)
    return p


def rocks(base, dark, light, spots, ore=None):
    p = Pic(darken(base, 0.1))
    for cx, cy, r in spots:
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                ball(p, cx + ox, cy + oy, r, base, light, dark)
    if ore:
        for x, y in ((9, 21), (24, 8)):
            p.px(x, y, ore)
            p.px(x + 1, y, lighten(ore, 0.4))
    return p


def crystals(base, light, white):
    p = Pic(base)
    for cx, cy, h in ((8, 26, 12), (22, 20, 15), (15, 31, 8), (28, 30, 6)):
        for i in range(h):
            w = 1 if i < 3 else 2 if i < 7 else 3
            p.rect(cx - w // 2, cy - i, w, 1, light)
        p.px(cx, cy - h + 1, white)
        p.px(cx - 1, cy - h + 5, white)
        p.vline(cx + 1, cy - h + 6, h - 7, darken(light, 0.2))
    return p


# ---------- 木・山（通れない。絵の形で分かる） ----------
def tree(g):
    p = g
    ell(p, 16, 27, 11, 4, (20, 30, 40), 0.3)
    p.rect(14, 21, 4, 7, (118, 78, 48))
    p.vline(14, 21, 7, (150, 104, 66))
    blobs = [(16, 9, 8), (9, 14, 6.5), (23, 14, 6.5), (16, 17, 7)]
    for cx, cy, r in blobs:
        p.disc(cx, cy, r + 1, (28, 84, 52))
    for cx, cy, r in blobs:
        ball(p, cx, cy, r, (54, 146, 76), (96, 190, 98), (40, 112, 64))
    for x, y in ((12, 6), (13, 5), (8, 12), (19, 7)):
        p.px(x, y, (156, 222, 130))
    return p


def pine(g, green=(44, 128, 92), edge=(22, 74, 56), snow=(246, 252, 255)):
    p = g
    ell(p, 16, 28, 9, 3, (20, 30, 50), 0.25)
    p.rect(14, 24, 4, 5, (110, 74, 50))
    for top, half in ((2, 5), (8, 8), (14, 11)):
        for i in range(10):
            w = min(half, 1 + i)
            y = top + i
            p.hline(16 - w, y, 2 * w, edge)
            if w > 1:
                p.hline(17 - w, y, 2 * w - 2, green)
                p.hline(17 - w, y, max(1, w - 2), lighten(green, 0.18))
        p.hline(16 - min(half, 3), top + 2, 2 * min(half, 3), snow)
        p.hline(16 - min(half, 2), top + 1, 2 * min(half, 2), snow)
    return p


def peak(g, rock=(150, 136, 128), shade=(110, 100, 104), edge=(58, 50, 56), cap=(246, 248, 252)):
    p = g
    for cx, top, base_y, half in ((10, 8, 30, 10), (22, 3, 30, 11)):
        for y in range(top, base_y + 1):
            w = int((y - top) * half / (base_y - top)) + 1
            for x in range(cx - w, cx + w + 1):
                c = shade if x > cx + (y % 5 == 0) else rock
                if x in (cx - w, cx + w) or y == base_y:
                    c = edge
                p.px(x, y, c)
        for y in range(top, top + 7):
            w = int((y - top) * half / (base_y - top))
            for x in range(cx - w + 1, cx + w):
                if y < top + 5 or (x + y) % 2 == 0:
                    p.px(x, y, cap)
        p.px(cx, top - 1, edge)
        p.px(cx, top, cap)
    return p


def dead_tree(g):
    p = g
    c, c2 = (64, 44, 58), (92, 66, 80)
    ell(p, 16, 28, 9, 3, (20, 14, 30), 0.3)
    p.rect(14, 12, 4, 17, c)
    p.vline(14, 12, 17, c2)
    for pts in (((13, 13), (11, 11), (9, 9), (8, 7), (7, 5)), ((18, 14), (20, 12), (22, 10), (24, 8), (25, 6)),
                ((16, 11), (16, 9), (17, 7), (17, 5), (18, 3)), ((9, 9), (6, 9), (4, 8)), ((22, 10), (25, 11), (27, 10))):
        for x, y in pts:
            p.rect(x, y, 2, 2, c)
    return p


def castle_carpet():
    p = cobbles((112, 104, 140), (86, 78, 112), 16)
    p.rect(6, 0, 20, N, (196, 54, 72))
    p.rect(6, 0, 2, N, (240, 196, 92))
    p.rect(24, 0, 2, N, (240, 196, 92))
    p.vline(10, 0, N, (172, 42, 60))
    p.vline(21, 0, N, (172, 42, 60))
    for y in range(4, N, 8):
        p.rect(15, y, 2, 2, (240, 196, 92))
    return p


def ice_water():
    p = water((92, 180, 232), (186, 230, 252))
    p.rect(4, 18, 8, 4, (226, 246, 255))
    p.hline(4, 18, 8, (255, 255, 255))
    p.rect(20, 5, 6, 3, (226, 246, 255))
    p.hline(20, 5, 6, (255, 255, 255))
    return p


def ice_floor():
    base = (200, 234, 248)
    p = ground(base, [(10, 10, 9, 5, 0.12), (24, 24, 7, 4, -0.04)])
    for x, y in ((4, 6), (5, 7), (6, 7), (7, 8), (8, 10), (22, 20), (23, 21), (24, 21), (25, 23)):
        p.wpx(x, y, (150, 204, 234))
    return p


def snow():
    base = (238, 246, 252)
    p = ground(base, [(9, 10, 8, 4, 0.5), (24, 24, 8, 3, -0.05)])
    for x, y in ((6, 22), (21, 8)):
        for i in range(5):
            p.wpx(x + i, y, (214, 228, 242))
    return p


def town_wall():
    return bricks((168, 78, 50), (98, 44, 30))


TILES = {
    'grass': grass,
    'grass_v1': lambda: grass(1),
    'grass_v2': lambda: grass(2),
    'grass_flowers': flowers,
    'road': road,
    'road_v1': lambda: road(1),
    'road_v2': lambda: road(2),
    'sand': sand,
    'water': water,
    'tree': lambda: tree(grass()),
    'mountain': lambda: peak(grass()),
    'town_floor': lambda: cobbles((236, 226, 202), (212, 198, 172), 16),
    'town_wall': town_wall,
    'shrine_floor': lambda: cobbles((172, 198, 142), (136, 164, 110), 16),
    'shrine_wall': lambda: cobbles((84, 114, 82), (48, 70, 50), 16),
    'cave_floor': lambda: road(0, (212, 158, 104)),
    'cave_wall': lambda: rocks((80, 64, 58), (44, 34, 34), (118, 98, 86), [(7, 7, 7), (23, 16, 9), (8, 25, 6), (28, 30, 5)], (255, 170, 60)),
    'seacave_floor': lambda: road(1, (168, 206, 218)),
    'seacave_wall': lambda: rocks((38, 88, 100), (20, 54, 66), (66, 124, 136), [(7, 7, 7), (23, 16, 9), (8, 25, 6), (28, 30, 5)]),
    'seacave_water': lambda: water((42, 120, 164), (104, 188, 220)),
    'snow': snow,
    'snow_road': lambda: road(2, (216, 204, 184)),
    'snow_tree': lambda: pine(snow()),
    'snow_mountain': lambda: peak(snow(), (138, 148, 166), (106, 114, 134), (62, 70, 88)),
    'ice_water': ice_water,
    'ice_floor': ice_floor,
    'ice_wall': lambda: crystals((40, 86, 134), (112, 190, 236), (222, 246, 255)),
    'ash': lambda: road(0, (154, 136, 166)),
    'dusk_road': lambda: road(1, (188, 146, 110)),
    'dead_tree': lambda: dead_tree(road(2, (154, 136, 166))),
    'dark_rock': lambda: rocks((60, 46, 76), (34, 24, 46), (124, 98, 158), [(7, 7, 7), (23, 16, 9), (8, 25, 6), (28, 30, 5)]),
    'dark_water': lambda: water((90, 56, 150), (172, 136, 232)),
    'castle_floor': lambda: cobbles((112, 104, 140), (86, 78, 112), 16),
    'castle_wall': lambda: cobbles((60, 52, 78), (34, 28, 48), 16),
    'castle_carpet': castle_carpet,
}


# ---------- 重ねる絵（境目・影・壁の正面）。透明の地に描き、マスの上に重ねる ----------
def rot(p, k):
    """上向き（n）の絵を回して e / s / w を作る"""
    im = p.im
    for _ in range(k):
        im = im.transpose(Image.Transpose.ROTATE_270)
    q = Pic()
    q.im = im
    return q


def shadow_n():
    p = Pic()
    for y, a in ((0, 100), (1, 84), (2, 66), (3, 50), (4, 34), (5, 20), (6, 10)):
        p.hline(0, y, N, (16, 18, 44, a))
    return p


def wallface():
    """壁の下側を正面の面にする（下にあるマスが歩けるとき）"""
    p = Pic()
    p.hline(0, 18, N, (255, 255, 255, 50))
    for y in range(19, N):
        p.hline(0, y, N, (12, 8, 28, 64 + (y - 19) * 7))
    return p


def shore_n():
    """水の上の縁: 白い波打ち際と、浅瀬の明るさ"""
    p = Pic()
    for x in range(N):
        d = 2 + ((x // 3) % 3 == 1) - ((x // 5) % 4 == 2)
        for y in range(d):
            p.px(x, y, (236, 248, 255, 220))
        for k, a in ((0, 130), (1, 80), (2, 40)):
            p.px(x, d + k, (186, 226, 252, a))
    return p


def fringe_n(col, dark):
    """道や砂の上に、隣の地面（草・雪・灰）がかぶさる縁"""
    p = Pic()
    depth = [3, 4, 5, 4, 3, 3, 4, 2, 3, 4, 5, 5, 4, 3, 2, 3, 4, 4, 3, 2, 3, 5, 4, 3, 3, 4, 3, 2, 3, 4, 5, 4]
    for x, d in enumerate(depth):
        for y in range(d):
            p.px(x, y, col + (255,))
        p.px(x, d, dark + (170,))
        if d > 3 and x % 3 == 0:
            p.px(x, d - 1, dark + (255,))
    return p


def overlays():
    out = {}
    for i, d in enumerate(['n', 'e', 's', 'w']):
        out['shore_' + d] = lambda i=i: rot(shore_n(), i)
        out['fringe_grass_' + d] = lambda i=i: rot(fringe_n(GRASS, GRASS_D), i)
        out['fringe_snow_' + d] = lambda i=i: rot(fringe_n((238, 246, 252), (196, 214, 232)), i)
        out['fringe_ash_' + d] = lambda i=i: rot(fringe_n((154, 136, 166), (118, 100, 132)), i)
    out['shadow_n'] = shadow_n
    out['wallface'] = wallface
    return out


# ---------- 人（ちびキャラ。頭を大きく、目を大きく） ----------
SKIN = ((255, 218, 182), (236, 180, 146))


def face_and_body(p, pal):
    """頭（髪を含めて上から 20 ドット）を大きく、体は小さく"""
    s1, s2 = pal.get('skin', SKIN)
    cloth, cloth2, boots = pal['cloth'], pal['cloth2'], pal['boots']
    eye = pal.get('eye', (60, 44, 90))
    ell(p, 16, 30.5, 8, 1.6, (20, 16, 40), 0.3)          # 足元の影
    # 体
    p.rect(11, 21, 10, 5, cloth)
    p.rect(17, 21, 4, 5, cloth2)
    p.hline(11, 21, 10, lighten(cloth, 0.15))
    p.rect(9, 21, 2, 4, cloth)                          # 腕
    p.rect(21, 21, 2, 4, cloth2)
    p.rect(9, 25, 2, 1, s1)                             # 手
    p.rect(21, 25, 2, 1, s2)
    p.rect(12, 26, 3, 2, darken(cloth2, 0.3))           # 足
    p.rect(17, 26, 3, 2, darken(cloth2, 0.35))
    p.rect(12, 28, 3, 2, boots)
    p.rect(17, 28, 3, 2, darken(boots, 0.2))
    # 顔（あごは丸く）
    p.rect(9, 9, 14, 10, s1)
    p.rect(10, 19, 12, 1, s1)
    p.rect(12, 20, 8, 1, s1)
    p.rect(21, 10, 2, 9, s2)
    # 目（3x4。上にまつげ、左上に白い光）
    for ex in (11, 18):
        p.hline(ex - (1 if ex == 11 else 0), 13, 4, darken(eye, 0.6))
        p.rect(ex, 14, 3, 3, eye)
        p.rect(ex, 16, 3, 1, darken(eye, 0.35))
        p.px(ex, 14, (255, 255, 255))
        p.px(ex + 1, 14, lighten(eye, 0.55))
        p.px(ex + 2, 15, lighten(eye, 0.3))
    # 頬・口
    p.rect(9, 17, 2, 1, (255, 150, 164))
    p.rect(21, 17, 2, 1, (255, 150, 164))
    p.rect(15, 18, 2, 1, (206, 100, 108))


def hair_top(p, h, h2):
    """頭の上・前髪（目にかからない）・もみあげ"""
    for y in range(1, 11):
        for x in range(6, 26):
            if ((x + 0.5 - 16) / 10) ** 2 + ((y + 0.5 - 9) / 8) ** 2 <= 1:
                p.px(x, y, h if x < 19 else h2)
    for x, d in ((9, 2), (10, 1), (11, 2), (12, 1), (14, 2), (15, 1), (17, 2), (18, 1), (20, 2), (21, 1), (22, 2)):
        for y in range(11, 11 + d):
            p.px(x, y, h if x < 19 else h2)
    p.rect(7, 10, 2, 8, h)                              # もみあげ
    p.rect(23, 10, 2, 8, h2)
    for x, y in ((10, 4), (11, 4), (12, 4), (13, 3), (9, 5), (10, 5), (14, 3)):   # つや
        p.px(x, y, lighten(h, 0.4))


def figure(pal, style='short', front=None, back=None):
    p = Pic()
    h = pal['hair']
    h2 = pal.get('hair2', darken(h, 0.25))
    if style == 'long':
        p.rect(5, 9, 4, 17, h)
        p.rect(23, 9, 4, 17, h2)
    if style == 'braids':
        for x in (5, 25):
            for y in range(12, 27):
                p.rect(x, y, 3, 1, h if (y // 2) % 2 else h2)
        p.rect(5, 27, 3, 2, (96, 160, 96))
        p.rect(25, 27, 3, 2, (96, 160, 96))
    if back:
        back(p)
    face_and_body(p, pal)
    if style == 'hood':
        for y in range(0, 12):
            for x in range(4, 28):
                if ((x + 0.5 - 16) / 12) ** 2 + ((y + 0.5 - 10) / 10) ** 2 <= 1:
                    p.px(x, y, h if x < 19 else h2)
        p.rect(5, 10, 4, 13, h)
        p.rect(23, 10, 4, 13, h2)
        p.hline(9, 11, 14, darken(h, 0.45))
        for x in (10, 13, 16, 19, 21):
            p.px(x, 12, darken(h, 0.45))
        p.px(11, 3, lighten(h, 0.3))
        p.px(12, 3, lighten(h, 0.3))
        p.px(10, 4, lighten(h, 0.3))
    else:
        hair_top(p, h, h2)
    if style == 'buns':
        ball(p, 7, 3, 4, h, lighten(h, 0.3), h2)
        ball(p, 25, 3, 4, h2, lighten(h2, 0.2), darken(h2, 0.2))
    if style == 'braids':
        p.rect(9, 0, 14, 4, (72, 140, 86))              # 緑の帽子
        p.rect(6, 3, 20, 2, (54, 112, 68))
        p.hline(10, 0, 8, (110, 180, 120))
    if front:
        front(p)
    p.outline(INK)
    return p


def sword(p):
    p.rect(26, 6, 2, 15, (216, 226, 238))
    p.vline(26, 6, 15, (250, 252, 255))
    p.px(26, 5, (255, 255, 255))
    p.rect(24, 21, 6, 2, (212, 168, 64))
    p.rect(26, 23, 2, 3, (120, 80, 50))


def axe(p):
    p.rect(26, 7, 2, 19, (134, 88, 54))
    ball(p, 26, 7, 5, (188, 198, 210), (236, 242, 250), (132, 142, 156))
    p.rect(24, 6, 4, 3, (120, 80, 50))


def staff(p):
    p.rect(3, 8, 2, 22, (140, 94, 56))
    p.vline(3, 8, 22, (176, 126, 82))
    ball(p, 4, 6, 3.4, (120, 226, 150), (210, 255, 220), (70, 170, 110))


def dagger(p):
    p.rect(24, 17, 2, 7, (216, 226, 238))
    p.vline(24, 17, 7, (250, 252, 255))
    p.rect(22, 24, 6, 1, (96, 96, 110))
    p.rect(24, 25, 2, 2, (70, 60, 70))


def spear(p):
    p.rect(26, 4, 2, 24, (140, 96, 58))
    p.vline(26, 4, 24, (178, 128, 84))
    p.rect(26, 0, 2, 4, (216, 226, 238))
    p.px(25, 3, (196, 206, 220))
    p.px(28, 3, (196, 206, 220))
    p.px(26, 0, (255, 255, 255))
    p.rect(25, 9, 4, 1, (150, 60, 140))


def holy_staff(p):
    p.rect(3, 8, 2, 22, (214, 178, 92))
    p.vline(3, 8, 22, (246, 222, 140))
    ball(p, 4, 6, 3.4, (250, 246, 220), (255, 255, 255), (220, 196, 120))


def horns(p):
    """魔族の角（頭の両側に、上へ反る）"""
    for x, y in ((8, 3), (7, 2), (7, 1), (6, 0)):
        p.rect(x, y, 2, 1, (88, 70, 104))
    for x, y in ((22, 3), (23, 2), (23, 1), (24, 0)):
        p.rect(x, y, 2, 1, (64, 50, 78))
    p.px(7, 1, (150, 128, 170))


def tricorn(p):
    """海賊の三角帽（金の縁）"""
    p.rect(3, 6, 26, 3, (46, 40, 52))
    p.rect(8, 0, 16, 6, (56, 48, 62))
    p.hline(3, 6, 26, (226, 186, 72))
    p.px(3, 5, (46, 40, 52))
    p.px(28, 5, (46, 40, 52))
    p.rect(14, 2, 4, 3, (236, 232, 220))
    p.px(15, 3, (46, 40, 52))


def circlet(p):
    """聖女の額の金の輪と青い石"""
    p.hline(8, 9, 16, (240, 202, 86))
    p.rect(15, 8, 2, 2, (90, 160, 240))
    p.px(15, 8, (200, 230, 255))


def ladle(p):
    p.rect(26, 10, 2, 14, (196, 198, 210))
    ell(p, 27, 9, 3, 2.4, (214, 216, 226))


def hammer(p):
    p.rect(26, 11, 2, 15, (134, 88, 54))
    p.rect(23, 6, 8, 5, (150, 156, 168))
    p.hline(23, 6, 8, (196, 202, 212))


def apron(color):
    def f(p):
        p.rect(12, 22, 8, 4, color)
        p.hline(12, 22, 8, lighten(color, 0.3))
    return f


def hat(p):
    p.rect(4, 7, 24, 2, (114, 74, 44))
    p.rect(9, 0, 14, 7, (150, 100, 62))
    p.hline(9, 5, 14, (96, 60, 36))
    p.hline(10, 0, 8, (184, 132, 86))


def backpack(p):
    p.rect(22, 15, 6, 10, (150, 100, 56))
    p.hline(22, 15, 6, (196, 146, 92))
    p.rect(23, 19, 4, 2, (120, 78, 44))


def slime32():
    p = Pic()
    body_c, hi = (82, 72, 160), (140, 130, 220)
    ell(p, 16, 29, 13, 2.5, (20, 16, 40), 0.3)
    ell(p, 16, 21, 14, 9, body_c)
    ell(p, 16, 14, 8, 6, body_c)
    ell(p, 10, 14, 3, 2, hi)
    p.px(8, 16, hi)
    for ex in (10, 19):                                 # 目
        p.rect(ex, 18, 4, 5, (255, 232, 130))
        p.rect(ex + 1, 19, 2, 3, (60, 40, 30))
        p.px(ex + 1, 19, (255, 255, 255))
    p.rect(15, 24, 3, 1, darken(body_c, 0.4))
    p.rect(7, 22, 2, 1, lighten(body_c, 0.35))
    p.rect(24, 22, 2, 1, lighten(body_c, 0.35))
    p.outline(INK)
    return p


def horned32():
    p = Pic()
    c, c2, c3 = (164, 50, 46), (118, 32, 32), (200, 80, 70)
    ell(p, 16, 30, 11, 2, (20, 16, 40), 0.3)
    ell(p, 16, 13, 9, 8, c)
    p.rect(8, 18, 16, 10, c)
    p.rect(18, 18, 6, 10, c2)
    ell(p, 12, 10, 3, 2, c3)
    for pts in (((8, 7), (6, 5), (5, 3), (5, 1)), ((24, 7), (26, 5), (27, 3), (27, 1))):
        for x, y in pts:
            p.rect(x, y, 2, 2, (240, 222, 192))
    for ex in (11, 18):
        p.rect(ex, 12, 4, 3, (255, 206, 70))
        p.rect(ex + 1, 13, 2, 1, (90, 30, 20))
    p.rect(13, 17, 6, 1, (90, 24, 24))
    p.px(14, 18, (255, 255, 255))
    p.px(17, 18, (255, 255, 255))
    p.rect(9, 28, 5, 2, c2)
    p.rect(18, 28, 5, 2, c2)
    p.outline(INK)
    return p


def crowned32():
    p = Pic()
    c, c2 = (48, 42, 66), (30, 26, 44)
    ell(p, 16, 30, 12, 2, (20, 16, 40), 0.3)
    ell(p, 16, 14, 9, 8, c)
    p.rect(5, 20, 22, 10, c)
    p.rect(17, 20, 10, 10, c2)
    for x in range(5, 27):                              # マントの裾
        if x % 4 == 0:
            p.px(x, 29, (0, 0, 0, 0))
    p.rect(8, 5, 16, 4, (244, 198, 62))
    for x in (8, 12, 15, 16, 19, 23):
        p.rect(x, 2, 1, 3, (244, 198, 62))  # 王冠のとげ
    p.hline(8, 5, 16, (255, 236, 150))
    p.rect(15, 6, 2, 2, (220, 50, 80))
    for ex in (11, 18):
        p.rect(ex, 13, 3, 2, (255, 70, 70))
        p.px(ex, 13, (255, 200, 200))
    p.outline(INK)
    return p


# 主人公になれる4人の色（地図の前・後ろ・横向きと顔で同じ色を使う）
HERO_PAL = {'hair': (186, 40, 64), 'cloth': (72, 150, 110), 'cloth2': (50, 114, 84), 'boots': (110, 70, 46), 'eye': (70, 120, 90)}
LUCIEL_PAL = {'hair': (210, 200, 238), 'hair2': (156, 140, 200), 'cloth': (92, 54, 124), 'cloth2': (62, 36, 86), 'boots': (44, 34, 56), 'eye': (220, 64, 92)}
ROSETTA_PAL = {'hair': (176, 62, 40), 'hair2': (128, 40, 28), 'cloth': (186, 46, 54), 'cloth2': (132, 30, 40), 'boots': (62, 44, 36), 'eye': (56, 112, 156)}
SERENA_PAL = {'hair': (246, 210, 104), 'hair2': (206, 162, 62), 'cloth': (244, 244, 250), 'cloth2': (196, 206, 230), 'boots': (206, 194, 160), 'eye': (76, 128, 214)}


PEOPLE = {
    'hero': lambda: figure({'hair': (186, 40, 64), 'cloth': (72, 150, 110), 'cloth2': (50, 114, 84), 'boots': (110, 70, 46), 'eye': (70, 120, 90)}, 'short', front=sword),
    'luciel': lambda: figure(LUCIEL_PAL, 'long', front=lambda p: (horns(p), spear(p))),
    'rosetta': lambda: figure(ROSETTA_PAL, 'long', front=lambda p: (tricorn(p), axe(p))),
    'serena': lambda: figure(SERENA_PAL, 'long', back=holy_staff, front=circlet),
    'villager': lambda: figure({'hair': (142, 94, 58), 'cloth': (198, 152, 106), 'cloth2': (166, 120, 82), 'boots': (110, 76, 50)}, 'long'),
    'innkeeper': lambda: figure({'hair': (216, 132, 72), 'cloth': (172, 112, 152), 'cloth2': (138, 86, 122), 'boots': (110, 76, 50)}, 'buns', front=lambda p: (apron((250, 250, 244))(p), ladle(p))),
    'blacksmith': lambda: figure({'hair': (172, 82, 50), 'cloth': (122, 86, 62), 'cloth2': (94, 64, 46), 'boots': (70, 52, 40)}, 'short', front=lambda p: (apron((92, 64, 46))(p), hammer(p))),
    'merchant': lambda: figure({'hair': (198, 72, 62), 'cloth': (222, 172, 82), 'cloth2': (186, 138, 62), 'boots': (110, 76, 50)}, 'short', back=backpack, front=hat),
    'monster': slime32,
    'strong_monster': horned32,
    'boss_monster': crowned32,
}


# ---------- 小物（宝箱・焚き火・入口・門など） ----------
M = N


def P32():
    return Pic(size=M)


def chest32():
    p = P32()
    ground_shadow(p, 16, 28, 13, 3)
    lid, lid_d, body_c, body_d = (214, 138, 66), (170, 100, 46), (186, 112, 52), (132, 76, 36)
    gold, gold_l, gold_d = (240, 190, 70), (255, 234, 150), (186, 132, 40)
    # ふた（上が丸い）
    for y, (x0, x1) in zip(range(7, 15), [(8, 23), (6, 25), (5, 26), (4, 27), (4, 27), (4, 27), (4, 27), (4, 27)]):
        p.hline(x0, y, x1 - x0 + 1, lid if y < 11 else lid_d)
    p.hline(8, 8, 12, lighten(lid, 0.3))
    p.rect(4, 15, 24, 2, gold_d)
    p.hline(4, 15, 24, gold)
    # 箱
    p.rect(4, 17, 24, 10, body_c)
    for y in (20, 23):
        p.hline(5, y, 22, body_d)
    p.rect(4, 25, 24, 2, body_d)
    # 金具
    for x in (7, 23):
        p.rect(x, 7 if x == 7 else 7, 2, 20, gold)
        p.vline(x, 8, 18, gold_l)
        p.vline(x + 1, 8, 18, gold_d)
    p.rect(13, 13, 6, 7, gold)
    p.hline(13, 13, 6, gold_l)
    p.rect(15, 16, 2, 2, INK)
    p.px(15, 18, INK)
    p.outline(INK)
    return p


def flame_tongue(cx, top, bot, w, lean=0.0):
    """しずく形の炎の舌。(x, y) -> 中に入るか"""
    def f(x, y):
        if y < top or y > bot:
            return False
        t = (y - top) / (bot - top)                       # 0 が先、1 が根元
        half = w * math.sin(min(1, t * 1.15) * math.pi / 2) ** 1.4 * (1 - max(0, t - 0.8) * 1.5)
        return abs(x + 0.5 - (cx + lean * (1 - t) ** 2)) <= half
    return f


def campfire32():
    """少し上から見下ろした石のかまど。輪の中で薪が燃えている"""
    p = P32()
    stone = ((128, 120, 120), (178, 172, 170), (84, 78, 84))
    ell(p, 16, 20, 15, 11, (255, 170, 70), 0.22)          # ほのかな光
    ring = [(16 + 11.5 * math.cos(a), 21 + 6.5 * math.sin(a))
            for a in (math.pi * 2 * i / 9 + 0.17 for i in range(9))]
    for x, y in sorted(ring, key=lambda q: q[1]):         # 奥の石
        if y < 21:
            ball(p, x, y, 2.6, *stone)
    ell(p, 16, 21, 9.5, 5, (62, 46, 48))                    # 灰の穴
    ell(p, 16, 22, 6, 3, (150, 60, 36))                   # おき火
    for x, y in ((12, 22), (19, 21), (15, 23)):
        p.px(x, y, (255, 150, 60))
    for i in range(12):                                   # 交差した薪
        p.rect(9 + i, 18 + i // 3, 2, 2, (122, 76, 44))
        p.rect(21 - i, 18 + i // 3, 2, 2, (148, 94, 54))
    p.rect(9, 18, 2, 2, (232, 196, 140))
    p.rect(21, 18, 2, 2, (232, 196, 140))

    def fill(fs, col):
        for y in range(N):
            for x in range(N):
                if any(f(x, y) for f in fs):
                    p.px(x, y, col)
    fill([flame_tongue(16, 5, 22, 4), flame_tongue(13, 10, 22, 2.4, -1), flame_tongue(19, 8, 22, 2.4, 0.5)], (214, 64, 38))
    fill([flame_tongue(16, 9, 22, 2.8), flame_tongue(14, 14, 22, 1.5), flame_tongue(18, 12, 22, 1.5)], (255, 140, 44))
    fill([flame_tongue(16, 14, 22, 1.7)], (255, 214, 96))
    p.px(16, 18, (255, 250, 220))
    for x, y in ((10, 6), (22, 4)):                       # 火の粉
        p.px(x, y, (255, 200, 90))
    for x, y in sorted(ring, key=lambda q: q[1]):         # 手前の石（炎の根元を隠す）
        if y >= 21:
            ball(p, x, y, 2.6, *stone)
    p.outline(INK)
    return p


def village_gate32():
    p = P32()
    ground_shadow(p, 16, 29, 14, 2)
    wood, wood_l, wood_d = (164, 108, 62), (204, 148, 92), (110, 70, 40)
    roof, roof_l, roof_d = (190, 70, 56), (230, 110, 86), (136, 44, 38)
    for x in (5, 24):                                     # 柱
        p.rect(x, 9, 4, 20, wood)
        p.vline(x, 9, 20, wood_l)
        p.vline(x + 3, 9, 20, wood_d)
    p.rect(3, 9, 26, 3, wood)                             # 梁
    p.hline(3, 9, 26, wood_l)
    p.hline(3, 11, 26, wood_d)
    for y in range(1, 9):                                 # 屋根
        w = 4 + (y - 1) * 2
        p.hline(16 - w // 2 - 2, y, w + 4, roof)
        p.px(16 - w // 2 - 2, y, roof_l)
        p.px(16 + w // 2 + 1, y, roof_d)
    for y in (3, 5, 7):
        p.hline(16 - (y + 2), y, 2 * (y + 2), roof_d)
    p.rect(11, 13, 10, 6, (226, 196, 140))                # 看板
    p.hline(11, 13, 10, (246, 224, 176))
    p.vline(13, 12, 1, wood_d)
    p.vline(18, 12, 1, wood_d)
    p.hline(13, 15, 6, (150, 104, 60))
    p.hline(13, 17, 4, (150, 104, 60))
    p.outline(INK)
    return p


def cave32():
    p = P32()
    ball(p, 16, 22, 15, (138, 122, 108), (176, 160, 142), (98, 84, 76))
    ell(p, 16, 25, 8.5, 9, (18, 12, 20))
    ell(p, 16, 27, 6, 6, (6, 4, 10))
    for cx, cy, r in ((5, 27, 3.5), (27, 27, 3.5), (9, 12, 2.5), (24, 13, 2.2)):
        ball(p, cx, cy, r, (124, 110, 98), (168, 152, 136), (86, 74, 68))
    p.rect(0, 30, M, 2, (0, 0, 0, 0))
    p.outline(INK)
    return p


def shrine32():
    p = P32()
    ground_shadow(p, 16, 29, 14, 2)
    st, st_l, st_d, moss = (170, 176, 160), (206, 212, 196), (118, 124, 112), (96, 150, 90)
    for x in (5, 23):
        p.rect(x, 8, 5, 21, st)
        p.vline(x, 8, 21, st_l)
        p.vline(x + 4, 8, 21, st_d)
        for y in (12, 18, 24):
            p.hline(x, y, 5, st_d)
    p.rect(2, 4, 28, 4, st)
    p.hline(2, 4, 28, st_l)
    p.hline(2, 7, 28, st_d)
    p.rect(10, 9, 13, 20, (34, 46, 40))
    p.rect(12, 11, 9, 18, (20, 28, 26))
    for x, y in ((3, 4), (4, 4), (8, 5), (25, 4), (26, 5), (6, 14), (24, 20), (9, 27)):
        p.px(x, y, moss)
    p.outline(INK)
    return p


def stairs32(down):
    p = P32()
    p.rect(3, 3, 26, 26, (92, 86, 104))
    p.hline(3, 3, 26, (130, 124, 140))
    for i in range(5):
        k = i / 4
        c = darken((214, 206, 218), 0.75 * (k if down else 1 - k))
        y = 6 + i * 4
        inset = i if down else 4 - i
        p.rect(6 + inset, y, 20 - inset * 2, 3, c)
        p.hline(6 + inset, y, 20 - inset * 2, lighten(c, 0.25))
    p.outline(INK)
    return p


def sign32():
    p = P32()
    ground_shadow(p, 16, 29, 7, 2)
    p.rect(14, 12, 4, 17, (132, 88, 52))
    p.vline(14, 12, 17, (170, 120, 76))
    board, board_l, board_d = (220, 176, 108), (244, 210, 150), (170, 124, 70)
    p.rect(3, 5, 22, 8, board)
    p.hline(3, 5, 22, board_l)
    p.hline(3, 12, 22, board_d)
    for i in range(4):                                     # 矢印の先
        p.vline(25 + i, 5 + i, 8 - 2 * i, board if i < 3 else board_d)
    for x in (6, 21):
        p.px(x, 8, (90, 60, 40))
    p.hline(8, 8, 10, board_d)
    p.hline(8, 10, 7, board_d)
    for x, y in ((11, 28), (12, 27), (19, 28), (20, 27)):
        p.px(x, y, (90, 150, 70))
    p.outline(INK)
    return p


def stone_gate32():
    p = P32()
    ground_shadow(p, 16, 29, 14, 2)
    st, st_l, st_d = (150, 146, 140), (192, 188, 180), (100, 96, 92)
    p.rect(3, 6, 26, 23, st)
    p.hline(3, 6, 26, st_l)
    for y in range(4):
        p.hline(5 + y, 5 - y, 22 - 2 * y, st)
    p.rect(8, 10, 16, 19, (96, 90, 92))
    p.vline(16, 10, 19, (60, 56, 60))
    ell(p, 16, 18, 4, 4, (170, 150, 90))
    ell(p, 16, 18, 2.4, 2.4, (120, 96, 50))
    for y in (14, 22):
        p.hline(3, y, 5, st_d)
        p.hline(24, y, 5, st_d)
    p.outline(INK)
    return p


def rockfall32():
    p = P32()
    ground_shadow(p, 16, 28, 15, 3)
    for cx, cy, r in ((9, 22, 7), (22, 22, 7.5), (15, 13, 6.5), (25, 13, 3.5), (5, 14, 3)):
        ball(p, cx, cy, r, (140, 124, 110), (184, 168, 150), (96, 84, 76))
    p.outline(INK)
    return p


def snow_pass32():
    p = P32()
    for cx, cy, r in ((9, 22, 8), (23, 22, 8), (16, 13, 7.5)):
        ball(p, cx, cy, r, (222, 234, 246), (252, 254, 255), (176, 196, 220))
    for x, y in ((3, 4), (27, 6), (12, 2), (21, 2), (6, 9)):
        p.px(x, y, (255, 255, 255))
        p.px(x + 1, y + 1, (200, 220, 240))
    p.outline((62, 84, 118))
    return p


def thorn_gate32():
    p = stone_gate32()
    vine = (36, 24, 34)
    for i in range(24):
        x = 4 + i
        y = 9 + int(3 * ((i * 7) % 5) / 4)
        p.px(x, y, vine)
        p.px(x, 26 - (i * 3) % 5, vine)
    for x, y in ((8, 14), (9, 15), (10, 16), (22, 13), (21, 14), (20, 15), (12, 22), (19, 21)):
        p.px(x, y, vine)
    for x, y in ((7, 10), (24, 11), (13, 25), (20, 24), (16, 9)):
        p.px(x, y, (200, 50, 80))
    return p


def castle_gate32():
    p = P32()
    ground_shadow(p, 16, 30, 15, 2)
    wall, wall_l, wall_d = (78, 68, 98), (106, 94, 128), (52, 44, 68)
    for x in (2, 23):                                     # 塔
        p.rect(x, 9, 7, 21, wall)
        p.vline(x, 9, 21, wall_l)
        p.vline(x + 6, 9, 21, wall_d)
        for y in range(6):
            p.hline(x + 3 - y // 2, 3 + y, 1 + (y // 2) * 2, (60, 40, 80))
        p.rect(x + 2, 14, 3, 3, (255, 176, 80))
    p.rect(9, 13, 14, 17, wall)
    for x in range(9, 23, 3):
        p.rect(x, 11, 2, 2, wall)
    p.rect(12, 18, 8, 12, (24, 16, 30))
    for x in range(13, 20, 2):
        p.vline(x, 18, 12, (90, 80, 96))
    p.hline(12, 22, 8, (90, 80, 96))
    p.hline(12, 26, 8, (90, 80, 96))
    p.outline(INK)
    return p


MARKS32 = {
    'chest': chest32,
    'campfire': campfire32,
    'town_gate': village_gate32,
    'cave_entrance': cave32,
    'shrine_entrance': shrine32,
    'stairs_down': lambda: stairs32(True),
    'stairs_up': lambda: stairs32(False),
    'exit': sign32,
    'stone_gate': stone_gate32,
    'rockfall': rockfall32,
    'snow_pass': snow_pass32,
    'thorn_gate': thorn_gate32,
    'castle_gate': castle_gate32,
}


# ---------- 戦闘の魔物（32x32。形は 16 種、魔物ごとに色を変える） ----------
def pal(main, eye=(255, 220, 90)):
    return {'m': main, 'l': lighten(main, 0.3), 'd': darken(main, 0.32), 'dd': darken(main, 0.55), 'e': eye}


def eyes(p, pts, c, w=2, h=2):
    for x, y in pts:
        p.rect(x, y, w, h, c)
        p.px(x, y, (255, 255, 255))


def f_slime(c):
    p = Pic()
    ell(p, 16, 30, 13, 2, (20, 16, 40), 0.3)
    ell(p, 16, 21, 14, 9, c['m'])
    ell(p, 16, 14, 8, 6, c['m'])
    ell(p, 19, 24, 9, 5, c['d'])
    ell(p, 16, 21, 12, 7, c['m'])
    ell(p, 10, 14, 3, 2, c['l'])
    p.px(8, 17, c['l'])
    for ex in (10, 19):
        p.rect(ex, 18, 4, 5, (250, 250, 255))
        p.rect(ex + 1, 19, 2, 3, (40, 30, 50))
        p.px(ex + 1, 19, (255, 255, 255))
    p.rect(14, 25, 4, 1, c['dd'])
    p.outline(INK)
    return p


def f_goblin(c):
    p = Pic()
    ell(p, 16, 30, 10, 2, (20, 16, 40), 0.3)
    p.rect(11, 18, 10, 8, (120, 90, 60))                 # 服
    p.rect(17, 18, 4, 8, (92, 68, 46))
    p.rect(12, 26, 3, 4, c['d'])
    p.rect(17, 26, 3, 4, c['dd'])
    p.rect(8, 18, 3, 6, c['m'])
    p.rect(21, 18, 3, 6, c['d'])
    ell(p, 16, 11, 7, 7, c['m'])
    ell(p, 19, 13, 4, 5, c['d'])
    for side in (-1, 1):                                  # とがった耳
        for i in range(6):
            p.rect(16 + side * (7 + i), 9 + i // 2, 1, 3 - i // 3, c['m'] if side < 0 else c['d'])
    eyes(p, ((12, 10), (18, 10)), c['e'])
    p.rect(13, 15, 6, 1, c['dd'])
    p.px(14, 16, (250, 250, 240))
    p.px(17, 16, (250, 250, 240))
    p.rect(24, 10, 3, 14, (130, 88, 54))                 # こん棒
    ball(p, 25, 9, 3, (150, 104, 66), (190, 144, 100), (110, 72, 44))
    p.outline(INK)
    return p


def f_wolf(c):
    p = Pic()
    ell(p, 16, 30, 13, 2, (20, 16, 40), 0.3)
    ell(p, 18, 18, 10, 6, c['m'])
    ell(p, 20, 21, 8, 3, c['d'])
    for x in (10, 14, 21, 25):                            # 足
        p.rect(x, 22, 3, 7, c['m'] if x < 18 else c['d'])
    for i in range(7):                                    # しっぽ
        p.rect(27 + i // 3, 13 - i, 3, 2, c['m'])
    ell(p, 9, 13, 6, 5, c['m'])                           # 頭
    p.rect(1, 13, 6, 4, c['m'])                           # 口先
    p.rect(1, 16, 6, 1, c['d'])
    p.rect(0, 13, 2, 2, (30, 24, 30))
    for x in (6, 11):                                     # 耳
        p.rect(x, 5, 3, 4, c['m'])
        p.px(x + 1, 6, c['d'])
    eyes(p, ((8, 11),), c['e'])
    p.px(4, 17, (250, 250, 240))
    p.rect(12, 12, 8, 3, c['l'])
    p.outline(INK)
    return p


def f_wisp(c):
    p = Pic()
    for y in range(2, 30):                                # 炎の形
        t = (y - 2) / 27
        w = int(1 + 11 * (t ** 0.6) * (1.25 - t * 0.6))
        p.hline(16 - w + (2 if y < 10 else 0), y, w * 2 - (2 if y < 10 else 0), c['m'])
    for y in range(8, 28):
        t = (y - 8) / 20
        w = int(1 + 6 * (t ** 0.7) * (1.2 - t * 0.5))
        p.hline(16 - w, y, w * 2, c['l'])
    for x in (4, 9, 24, 28):
        p.rect(x, 28 - (x % 3), 2, 2, c['m'])
    eyes(p, ((11, 17), (18, 17)), (40, 30, 60), 3, 3)
    p.rect(14, 23, 4, 2, (40, 30, 60))
    p.outline(darken(c['m'], 0.6))
    return p


def f_golem(c):
    p = Pic()
    ell(p, 16, 30, 14, 2, (20, 16, 40), 0.3)
    p.rect(8, 11, 16, 13, c['m'])                         # 胴
    p.rect(17, 11, 7, 13, c['d'])
    p.hline(8, 11, 16, c['l'])
    p.rect(2, 12, 6, 12, c['m'])                          # 腕
    p.rect(24, 12, 6, 12, c['d'])
    p.rect(1, 22, 7, 5, c['l'])
    p.rect(24, 22, 7, 5, c['m'])
    p.rect(10, 24, 5, 6, c['m'])                          # 足
    p.rect(17, 24, 5, 6, c['d'])
    p.rect(11, 3, 10, 8, c['m'])                          # 頭
    p.rect(17, 3, 4, 8, c['d'])
    p.hline(11, 3, 10, c['l'])
    p.rect(12, 6, 3, 2, c['e'])
    p.rect(17, 6, 3, 2, c['e'])
    for x, y in ((12, 15), (13, 16), (14, 17), (20, 19), (19, 20), (10, 20)):   # ひび
        p.px(x, y, c['dd'])
    ell(p, 16, 17, 2.5, 2.5, c['e'])                       # 胸の核
    p.outline(INK)
    return p


def f_bat(c):
    p = Pic()
    ell(p, 16, 16, 5, 6, c['m'])
    ell(p, 17, 18, 3, 4, c['d'])
    for side in (-1, 1):                                  # 翼
        for i in range(12):
            x = 16 + side * (5 + i)
            top = 10 + abs(i - 4) // 2
            bot = 18 + (i % 4 == 3) * 3 - i // 3
            p.rect(x, top, 1, max(1, bot - top), c['m'] if side < 0 else c['d'])
    p.rect(12, 9, 2, 3, c['m'])
    p.rect(18, 9, 2, 3, c['m'])
    eyes(p, ((13, 14), (17, 14)), c['e'])
    p.px(14, 19, (250, 250, 240))
    p.px(17, 19, (250, 250, 240))
    p.outline(INK)
    return p


def f_lizard(c):
    p = Pic()
    ell(p, 16, 29, 14, 2, (20, 16, 40), 0.3)
    ell(p, 17, 21, 10, 5, c['m'])
    ell(p, 19, 23, 8, 3, c['d'])
    for i in range(8):                                    # しっぽ
        p.rect(26 + i // 2, 21 - i // 2, 3, 2, c['m'])
    ell(p, 6, 19, 6, 4, c['m'])                           # 頭
    p.rect(0, 20, 5, 2, c['d'])
    eyes(p, ((5, 17),), c['e'])
    for x in (9, 13, 20, 24):
        p.rect(x, 24, 3, 5, c['d'])
    for x in range(10, 26, 3):                            # 背中のとげ
        p.rect(x, 14, 2, 2, c['l'])
        p.px(x, 13, c['l'])
    p.outline(INK)
    return p


def f_kobold(c):
    p = f_goblin(c)
    for x, y in ((7, 4), (8, 3), (24, 4), (23, 3)):
        p.px(x, y, c['l'])
    return p


def f_serpent(c):
    p = Pic()
    ell(p, 16, 30, 13, 2, (20, 16, 40), 0.3)
    for i in range(40):                                   # とぐろ
        import math
        a = i / 40 * 3.6
        x = 16 + math.cos(a * 1.7) * (11 - i * 0.12)
        y = 28 - i * 0.45
        ell(p, x, y, 4, 3.2, c['m'] if i % 6 else c['l'])
    ell(p, 20, 8, 6, 5, c['m'])                           # 頭
    ell(p, 22, 10, 4, 3, c['d'])
    eyes(p, ((17, 6), (22, 6)), c['e'])
    p.rect(19, 12, 5, 1, c['dd'])
    p.px(19, 13, (250, 250, 240))
    p.px(23, 13, (250, 250, 240))
    p.outline(INK)
    return p


def f_jelly(c):
    p = Pic()
    ell(p, 16, 11, 12, 9, c['m'])
    p.rect(4, 11, 25, 4, c['m'])
    ell(p, 12, 7, 5, 3, c['l'])
    for x in (6, 11, 16, 21, 26):                         # 足
        for y in range(15, 30):
            p.px(x + ((y // 3) % 2), y, c['d'] if y % 4 else c['m'])
    eyes(p, ((11, 10), (19, 10)), (60, 40, 90))
    p.outline(darken(c['m'], 0.6))
    return p


def f_fishman(c):
    p = Pic()
    ell(p, 16, 30, 10, 2, (20, 16, 40), 0.3)
    p.rect(11, 16, 10, 10, c['m'])
    p.rect(17, 16, 4, 10, c['d'])
    p.rect(12, 18, 8, 6, c['l'])
    p.rect(12, 26, 3, 4, c['d'])
    p.rect(17, 26, 3, 4, c['dd'])
    ell(p, 16, 10, 7, 6, c['m'])
    for x in range(10, 23, 2):                            # 頭のひれ
        p.rect(x, 2 + (x % 4) // 2, 1, 4, c['l'])
    eyes(p, ((11, 8), (19, 8)), c['e'], 3, 3)
    p.rect(13, 14, 6, 1, c['dd'])
    p.rect(25, 2, 1, 26, (180, 170, 140))                 # 三つ又
    for x in (23, 25, 27):
        p.rect(x, 1, 1, 4, (210, 200, 170))
    p.hline(23, 4, 5, (210, 200, 170))
    p.rect(21, 17, 4, 3, c['m'])
    p.outline(INK)
    return p


def f_crab(c):
    p = Pic()
    ell(p, 16, 30, 14, 2, (20, 16, 40), 0.3)
    ell(p, 16, 20, 11, 7, c['m'])
    ell(p, 18, 23, 9, 4, c['d'])
    ell(p, 13, 17, 5, 2, c['l'])
    for side in (-1, 1):                                  # はさみ
        cx = 16 + side * 12
        ball(p, cx, 9, 5, c['m'], c['l'], c['d'])
        p.rect(cx - 1 + side, 6, 2, 3, (0, 0, 0, 0))
        p.rect(16 + side * 9, 13, 3, 4, c['m'])
    for x in (6, 10, 21, 25):
        p.rect(x, 25, 2, 5, c['d'])
    for x in (12, 19):
        p.rect(x, 9, 1, 5, c['d'])
        p.rect(x - 1, 7, 3, 3, (250, 250, 240))
        p.px(x, 8, (30, 20, 30))
    p.outline(INK)
    return p


def f_yeti(c):
    p = Pic()
    ell(p, 16, 30, 14, 2, (20, 16, 40), 0.3)
    ell(p, 16, 18, 11, 11, c['m'])
    ell(p, 19, 21, 7, 7, c['d'])
    p.rect(2, 13, 6, 14, c['m'])
    p.rect(24, 13, 6, 14, c['d'])
    for x in range(4, 29, 3):                             # 毛のふち
        p.px(x, 7 + (x % 2), c['l'])
    ell(p, 16, 12, 6, 5, (120, 170, 220))                 # 顔
    eyes(p, ((12, 10), (18, 10)), (40, 40, 60))
    p.rect(13, 15, 6, 2, (60, 40, 60))
    p.px(14, 15, (250, 250, 240))
    p.px(17, 15, (250, 250, 240))
    p.outline(INK)
    return p


def f_dragon(c):
    p = Pic()
    ell(p, 16, 30, 14, 2, (20, 16, 40), 0.3)
    for side in (-1, 1):                                  # 翼
        for i in range(11):
            x = 16 + side * (4 + i)
            p.rect(x, 4 + i // 2, 1, 14 - i, c['d'] if side > 0 else c['m'])
            if i % 3 == 0:
                p.rect(x, 4 + i // 2, 1, 1, c['l'])
    ell(p, 16, 21, 8, 7, c['m'])                          # 胴
    ell(p, 16, 23, 5, 5, c['l'])
    p.rect(9, 26, 4, 4, c['d'])
    p.rect(19, 26, 4, 4, c['d'])
    ell(p, 16, 9, 5, 5, c['m'])                           # 頭
    p.rect(13, 12, 6, 3, c['m'])
    for x in (12, 19):
        p.rect(x, 2, 1, 4, c['l'])
    eyes(p, ((13, 8), (17, 8)), c['e'])
    p.px(14, 14, (250, 250, 240))
    p.px(17, 14, (250, 250, 240))
    p.outline(INK)
    return p


def f_knight(c):
    p = Pic()
    ell(p, 16, 30, 11, 2, (20, 16, 40), 0.3)
    p.rect(10, 15, 12, 11, c['m'])
    p.rect(17, 15, 5, 11, c['d'])
    p.hline(10, 15, 12, c['l'])
    p.rect(11, 26, 4, 4, c['d'])
    p.rect(17, 26, 4, 4, c['dd'])
    ball(p, 16, 9, 6.5, c['m'], c['l'], c['d'])           # かぶと
    p.rect(11, 9, 10, 2, (20, 14, 24))
    p.rect(12, 9, 2, 1, c['e'])
    p.rect(18, 9, 2, 1, c['e'])
    p.rect(15, 1, 2, 3, (200, 50, 70))                    # 羽根飾り
    p.rect(2, 14, 8, 11, c['d'])                          # 盾
    p.rect(3, 15, 6, 9, c['m'])
    p.rect(5, 17, 2, 5, (230, 190, 80))
    p.rect(25, 3, 2, 20, (200, 210, 224))                 # 剣
    p.vline(25, 3, 20, (240, 246, 252))
    p.rect(23, 22, 6, 2, (200, 160, 60))
    p.outline(INK)
    return p


def f_demon(c):
    p = Pic()
    ell(p, 16, 30, 14, 2, (20, 16, 40), 0.3)
    for y in range(14, 31):                               # マント
        w = 6 + (y - 14) * 0.6
        p.hline(int(16 - w), y, int(w * 2), c['d'] if y % 5 else c['dd'])
    p.rect(11, 15, 10, 12, c['m'])
    p.rect(14, 15, 4, 12, (200, 170, 80))
    ell(p, 16, 10, 5.5, 6, (190, 170, 200))               # 顔
    p.rect(11, 4, 10, 3, c['dd'])
    for pts in (((11, 6), (9, 4), (8, 2), (7, 0)), ((20, 6), (22, 4), (23, 2), (24, 0))):
        for x, y in pts:
            p.rect(x, y, 2, 2, (230, 214, 190))
    eyes(p, ((12, 9), (18, 9)), (255, 60, 80))
    p.rect(14, 14, 4, 1, c['dd'])
    p.rect(26, 6, 2, 20, (40, 30, 50))                    # 黒い剣
    p.vline(26, 6, 20, (110, 90, 130))
    p.outline(INK)
    return p


SHAPES = {'slime': f_slime, 'goblin': f_goblin, 'wolf': f_wolf, 'wisp': f_wisp, 'golem': f_golem, 'bat': f_bat,
          'lizard': f_lizard, 'kobold': f_kobold, 'serpent': f_serpent, 'jelly': f_jelly, 'fishman': f_fishman,
          'crab': f_crab, 'yeti': f_yeti, 'dragon': f_dragon, 'knight': f_knight, 'demon': f_demon}

# 魔物ごとの形と色（js/data.js の ENEMIES の id）
ENEMY_LOOKS = {
    'slime': ('slime', (84, 140, 228)),
    'goblin': ('goblin', (116, 176, 82)),
    'wolf': ('wolf', (150, 152, 166), (255, 210, 80)),
    'wisp': ('wisp', (120, 204, 255)),
    'hobgoblin': ('goblin', (92, 140, 74)),
    'boss_grana': ('golem', (170, 112, 78), (120, 240, 220)),
    'cave_bat': ('bat', (100, 76, 124), (255, 90, 90)),
    'kobold': ('kobold', (176, 124, 82)),
    'rock_lizard': ('lizard', (168, 132, 96)),
    'ore_golem': ('golem', (104, 96, 92), (255, 160, 60)),
    'old_kobold': ('kobold', (120, 92, 70), (255, 120, 60)),
    'dark_bat': ('bat', (48, 40, 66), (120, 255, 160)),
    'abyss_fishman': ('fishman', (52, 92, 130), (120, 255, 230)),
    'drowned_captain': ('wisp', (128, 168, 150), (255, 200, 80)),
    'boss_volg': ('serpent', (66, 66, 80), (255, 210, 60)),
    'jelly': ('jelly', (184, 172, 244)),
    'fishman': ('fishman', (88, 152, 142)),
    'ghost_sailor': ('wisp', (176, 214, 204)),
    'shell_knight': ('crab', (204, 132, 96)),
    'deep_eel': ('serpent', (62, 116, 118), (255, 240, 120)),
    'boss_karkinos': ('crab', (206, 74, 62)),
    'snow_wolf': ('wolf', (226, 234, 244), (90, 170, 255)),
    'frost_wisp': ('wisp', (196, 238, 255)),
    'yeti': ('yeti', (238, 242, 250)),
    'ice_sentinel': ('golem', (150, 208, 240), (255, 255, 255)),
    'frost_drake': ('dragon', (150, 204, 242), (255, 230, 100)),
    'frost_giant': ('yeti', (156, 194, 232)),
    'boss_frosbel': ('dragon', (96, 160, 232), (255, 255, 200)),
    'imp': ('goblin', (206, 112, 72), (255, 240, 120)),
    'wraith': ('wisp', (160, 116, 200)),
    'shade_knight': ('knight', (72, 66, 96), (190, 120, 255)),
    'gargoyle': ('golem', (122, 118, 134), (255, 90, 90)),
    'abyss_captain': ('knight', (118, 42, 54), (255, 200, 80)),
    'bone_dragon': ('dragon', (220, 214, 196), (170, 110, 255)),
    'boss_noctis': ('demon', (86, 52, 118)),
    'tide_slime': ('slime', (70, 190, 200)),
    'beach_crab': ('crab', (232, 120, 84)),
    'snow_slime': ('slime', (214, 232, 250), (90, 150, 240)),
    'frost_goblin': ('goblin', (140, 186, 214)),
    'night_bat': ('bat', (70, 62, 120), (255, 220, 90)),
    'night_goblin': ('goblin', (96, 92, 150), (255, 140, 200)),
}


def enemy_pics():
    out = {}
    for eid, look in ENEMY_LOOKS.items():
        shape, main = look[0], look[1]
        c = pal(main, look[2]) if len(look) > 2 else pal(main)
        out['e_' + eid] = lambda shape=shape, c=c: SHAPES[shape](c)
    return out


# ---------- 主人公の後ろ姿と横向き（左向き。右向きは画面で左右反転） ----------
# 背中の武器（後ろ姿）: 左上から右下へ斜めに背負う
def back_weapon(p, kind):
    if kind == 'staff':
        for i in range(22):
            x, y = 6 + i // 3, 4 + i
            p.rect(x, y, 2, 2, (214, 178, 92))
        ball(p, 6, 4, 3, (250, 246, 220), (255, 255, 255), (220, 196, 120))
        return
    for i in range(24 if kind == 'spear' else 22):
        x, y = 25 - i // 2 - i // 4, (0 if kind == 'spear' else 2) + i
        tip = (i < 4) if kind == 'sword' else (i >= 20)
        if kind == 'sword':
            c = (120, 80, 50) if i < 4 else (216, 226, 238)
        elif kind == 'spear':
            c = (216, 226, 238) if i < 3 else (140, 96, 58)
        else:
            c = (134, 88, 54)
        p.rect(x, y, 2, 2, c)
    if kind == 'sword':
        p.rect(22, 5, 5, 1, (212, 168, 64))
    if kind == 'axe':
        ball(p, 25, 4, 4, (188, 198, 210), (236, 242, 250), (132, 142, 156))


def hero_back(pal=HERO_PAL, weapon='sword', long_hair=False, acc=None):
    p = Pic()
    back_weapon(p, weapon)
    face_and_body(p, pal)
    h, h2 = pal['hair'], pal.get('hair2', darken(pal['hair'], 0.25))
    for y in range(1, 21):
        for x in range(5, 27):
            if ((x + 0.5 - 16) / 10) ** 2 + ((y + 0.5 - 10.5) / 10) ** 2 <= 1:
                p.px(x, y, h if x < 19 else h2)
    if long_hair:                                          # 背中に垂れる長い髪
        p.rect(8, 18, 16, 7, h)
        p.rect(19, 18, 5, 7, h2)
        for x in range(8, 24, 3):
            p.px(x, 25, h if x < 19 else h2)
    for x, y in ((12, 4), (13, 4), (14, 3), (11, 5), (12, 5), (15, 3), (13, 9), (19, 12)):
        p.px(x, y, lighten(h, 0.35) if y < 8 else darken(h, 0.2))
    if acc:
        acc(p)
    p.outline(INK)
    return p


# 横向きで前の手に持つ武器
def side_weapon(p, kind):
    if kind == 'sword':
        p.rect(6, 7, 2, 15, (216, 226, 238))
        p.vline(6, 7, 15, (250, 252, 255))
        p.rect(4, 21, 6, 2, (212, 168, 64))
        p.rect(6, 23, 2, 3, (120, 80, 50))
    elif kind == 'spear':
        p.rect(6, 4, 2, 24, (140, 96, 58))
        p.rect(6, 0, 2, 4, (216, 226, 238))
        p.px(5, 3, (196, 206, 220))
        p.px(8, 3, (196, 206, 220))
    elif kind == 'axe':
        p.rect(6, 8, 2, 18, (134, 88, 54))
        ball(p, 5, 8, 4, (188, 198, 210), (236, 242, 250), (132, 142, 156))
    elif kind == 'staff':
        p.rect(6, 7, 2, 21, (214, 178, 92))
        ball(p, 7, 5, 3, (250, 246, 220), (255, 255, 255), (220, 196, 120))


def hero_side(pal=HERO_PAL, weapon='sword', long_hair=False, acc=None):
    p = Pic()
    s1, s2 = SKIN
    h, h2 = pal['hair'], pal.get('hair2', darken(pal['hair'], 0.25))
    eye = pal['eye']
    ell(p, 16, 30.5, 7, 1.6, (20, 16, 40), 0.3)
    p.rect(12, 21, 8, 5, pal['cloth'])                   # 体
    p.rect(17, 21, 3, 5, pal['cloth2'])
    p.hline(12, 21, 8, lighten(pal['cloth'], 0.15))
    p.rect(16, 26, 3, 2, darken(pal['cloth2'], 0.35))     # 後ろの足
    p.rect(16, 28, 3, 2, darken(pal['boots'], 0.2))
    p.rect(11, 26, 3, 2, darken(pal['cloth2'], 0.3))      # 前の足
    p.rect(10, 28, 4, 2, pal['boots'])
    if long_hair:                                         # 背中に垂れる長い髪
        p.rect(18, 14, 6, 11, h2)
        p.rect(18, 14, 3, 11, h)
    p.rect(9, 9, 13, 10, s1)                              # 顔（左を向く）
    p.rect(10, 19, 10, 1, s1)
    p.rect(12, 20, 7, 1, s1)
    p.px(8, 14, s1)                                       # 鼻
    p.hline(9, 13, 4, darken(eye, 0.6))                   # 目
    p.rect(10, 14, 3, 3, eye)
    p.rect(10, 16, 3, 1, darken(eye, 0.35))
    p.px(10, 14, (255, 255, 255))
    p.px(11, 14, lighten(eye, 0.55))
    p.rect(13, 17, 2, 1, (255, 150, 164))                 # 頬
    p.px(9, 18, (206, 100, 108))                          # 口
    for y in range(1, 20):                                # 髪（上と後ろ）
        for x in range(7, 27):
            inside = ((x + 0.5 - 17) / 10) ** 2 + ((y + 0.5 - 9) / 8) ** 2 <= 1
            back = x >= 17 and y <= 19 and ((x + 0.5 - 18) / 8) ** 2 + ((y + 0.5 - 12) / 8) ** 2 <= 1
            if (inside and y <= 11) or back:
                p.px(x, y, h if x < 21 else h2)
    for x, d in ((9, 2), (10, 1), (11, 2), (13, 1), (14, 2)):   # 前髪
        for y in range(11, 11 + d):
            p.px(x, y, h)
    p.rect(17, 13, 2, 1, s2)                              # 耳
    for x, y in ((12, 3), (13, 3), (14, 2), (11, 4), (12, 4)):
        p.px(x, y, lighten(h, 0.4))
    p.rect(10, 21, 3, 4, pal['cloth'])                    # 前の腕と武器
    p.rect(10, 24, 2, 2, s1)
    side_weapon(p, weapon)
    if acc:
        acc(p)
    p.outline(INK)
    return p


def side_horns(p):
    for x, y in ((14, 2), (13, 1), (13, 0)):
        p.rect(x, y, 2, 1, (88, 70, 104))
    for x, y in ((20, 2), (21, 1), (22, 0)):
        p.rect(x, y, 2, 1, (64, 50, 78))


def side_tricorn(p):
    p.rect(5, 6, 22, 3, (46, 40, 52))
    p.rect(10, 0, 14, 6, (56, 48, 62))
    p.hline(5, 6, 22, (226, 186, 72))
    p.px(5, 5, (46, 40, 52))


def side_circlet(p):
    p.hline(8, 9, 10, (240, 202, 86))
    p.rect(9, 8, 2, 2, (90, 160, 240))


# 主人公になれる4人の、後ろ姿と横向き（チップ名は <id>_up / <id>_side。アイラだけ hero_up / hero_side）
HERO_VIEWS = {
    'hero_up': lambda: hero_back(),
    'hero_side': lambda: hero_side(),
    'luciel_up': lambda: hero_back(LUCIEL_PAL, 'spear', True, horns),
    'luciel_side': lambda: hero_side(LUCIEL_PAL, 'spear', True, side_horns),
    'rosetta_up': lambda: hero_back(ROSETTA_PAL, 'axe', True, tricorn),
    'rosetta_side': lambda: hero_side(ROSETTA_PAL, 'axe', True, side_tricorn),
    'serena_up': lambda: hero_back(SERENA_PAL, 'staff', True),
    'serena_side': lambda: hero_side(SERENA_PAL, 'staff', True, side_circlet),
}


# ---------- 仲間の顔（32x32 の大写し。仲間の欄と戦闘の画面に出す） ----------
def portrait(pal, style, acc=None):
    p = Pic()
    s1, s2 = SKIN
    h = pal['hair']
    h2 = pal.get('hair2', darken(h, 0.25))
    eye = pal.get('eye', (60, 44, 90))
    cloth = pal['cloth']
    if style in ('long', 'hood'):                         # 後ろ髪・フード
        p.rect(3, 10, 26, 22, h if style == 'long' else h)
        p.rect(19, 10, 10, 22, h2)
    if style == 'braids':
        for x in (2, 27):
            for y in range(14, 32):
                p.rect(x, y, 3, 1, h if (y // 2) % 2 else h2)
    p.rect(6, 28, 20, 4, cloth)                           # 肩
    p.rect(18, 28, 8, 4, darken(cloth, 0.2))
    p.rect(13, 26, 6, 3, s2)                              # 首
    for y in range(8, 28):                                # 顔
        for x in range(5, 27):
            if ((x + 0.5 - 16) / 10.5) ** 2 + ((y + 0.5 - 17) / 10.5) ** 2 <= 1:
                p.px(x, y, s1 if x < 22 else s2)
    for ex in (8, 19):                                    # 目（4x5）
        p.hline(ex - (1 if ex == 8 else 0), 15, 5, darken(eye, 0.6))
        p.rect(ex, 16, 4, 4, eye)
        p.rect(ex, 19, 4, 1, darken(eye, 0.35))
        p.rect(ex, 16, 2, 1, (255, 255, 255))
        p.px(ex, 17, (255, 255, 255))
        p.px(ex + 2, 18, lighten(eye, 0.45))
    p.rect(6, 21, 3, 1, (255, 150, 164))                  # 頬
    p.rect(23, 21, 3, 1, (255, 150, 164))
    p.rect(15, 23, 3, 1, (206, 100, 108))                 # 口
    if style == 'hood':
        for y in range(0, 15):
            for x in range(2, 30):
                if ((x + 0.5 - 16) / 14) ** 2 + ((y + 0.5 - 13) / 12) ** 2 <= 1:
                    p.px(x, y, h if x < 20 else h2)
        p.hline(6, 13, 20, darken(h, 0.45))
        for x in (8, 12, 17, 22):
            p.px(x, 14, darken(h, 0.45))
    else:
        for y in range(0, 14):                            # 髪の上
            for x in range(2, 30):
                if ((x + 0.5 - 16) / 13) ** 2 + ((y + 0.5 - 12) / 11) ** 2 <= 1:
                    p.px(x, y, h if x < 20 else h2)
        for x, d in ((5, 3), (6, 2), (8, 3), (10, 1), (12, 2), (14, 3), (16, 1), (18, 2), (20, 3), (22, 1), (24, 2), (26, 3)):
            for y in range(13, 13 + d):
                p.px(x, y, h if x < 20 else h2)
        p.rect(3, 12, 3, 10, h)                           # もみあげ
        p.rect(26, 12, 3, 10, h2)
        for x, y in ((8, 4), (9, 4), (10, 3), (11, 3), (12, 3), (7, 5), (8, 5)):   # つや
            p.px(x, y, lighten(h, 0.4))
    if style == 'braids':
        p.rect(7, 0, 18, 4, (72, 140, 86))                # 緑の帽子
        p.rect(3, 3, 26, 2, (54, 112, 68))
        p.hline(8, 0, 9, (110, 180, 120))
    if acc:
        acc(p)
    p.outline(INK)
    return p


def face_horns(p):
    for x, y in ((5, 5), (4, 4), (4, 3), (3, 2), (3, 1), (2, 0)):
        p.rect(x, y, 2, 1, (88, 70, 104))
    for x, y in ((25, 5), (26, 4), (26, 3), (27, 2), (27, 1), (28, 0)):
        p.rect(x, y, 2, 1, (64, 50, 78))
    p.px(3, 1, (150, 128, 170))


def face_tricorn(p):
    p.rect(0, 6, 32, 3, (46, 40, 52))
    p.rect(5, 0, 22, 6, (56, 48, 62))
    p.hline(0, 6, 32, (226, 186, 72))
    p.rect(14, 1, 4, 4, (236, 232, 220))
    p.px(15, 2, (46, 40, 52))
    p.px(16, 3, (46, 40, 52))


def face_circlet(p):
    p.hline(4, 11, 24, (240, 202, 86))
    p.rect(15, 10, 2, 3, (90, 160, 240))
    p.px(15, 10, (200, 230, 255))


PORTRAITS = {
    'face_hero': lambda: portrait({'hair': (186, 40, 64), 'cloth': (72, 150, 110), 'eye': (70, 120, 90)}, 'short'),
    'face_luciel': lambda: portrait(LUCIEL_PAL, 'long', face_horns),
    'face_rosetta': lambda: portrait(ROSETTA_PAL, 'long', face_tricorn),
    'face_serena': lambda: portrait(SERENA_PAL, 'long', face_circlet),
}


def draw_all():
    """名前 → 32x32 の RGBA 画像"""
    out = {}
    for name, fn in {**TILES, **overlays(), **PEOPLE, **HERO_VIEWS, **PORTRAITS, **MARKS32, **enemy_pics()}.items():
        im = fn().im
        assert im.size == (N, N), name
        out[name] = im
    return out


def preview(path):
    pics = draw_all()
    names = list(pics)
    cols = 8
    rows = (len(names) + cols - 1) // cols
    s = 4
    sheet = Image.new('RGBA', (cols * 34 * s, rows * 34 * s), (24, 32, 40, 255))
    for i, n in enumerate(names):
        im = pics[n]
        if n in PEOPLE or n in MARKS32 or n.startswith(('shore', 'fringe', 'shadow', 'wallface', 'e_', 'hero', 'face_')):
            bg = Image.new('RGBA', im.size, (104, 170, 84, 255) if not n.startswith('shore') else (62, 128, 196, 255))
            if n.startswith('fringe'):
                bg = Image.new('RGBA', im.size, (214, 180, 126, 255))
            bg.alpha_composite(im)
            im = bg
        sheet.paste(im.resize((32 * s, 32 * s), Image.NEAREST), ((i % cols) * 34 * s, (i // cols) * 34 * s))
    sheet.save(path)


if __name__ == '__main__':
    preview(sys.argv[1] if len(sys.argv) > 1 else 'tiles_preview.png')
