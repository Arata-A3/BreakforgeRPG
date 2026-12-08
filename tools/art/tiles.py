"""地図のマスと、出口・焚き火・門の印を、手で決めたドット絵として描く。

art.py build がこれを呼び、画像生成AIの地形の絵より優先して img/sprites.png に入れる。
16x16 ドットで描き、2 倍（32x32）にして渡す。見やすさのための決まり:
  - 歩ける地面は明るく、模様は少なく大きく（1 ドットの点を散らさない。チカチカの元になる）
  - 通れないマス（木・岩・壁・水）は、形と濃い縁取りではっきり分かるようにする
  - 色は地方ごとに鮮やかに変える
単体で動かすと、全部の絵を並べた確かめ用の画像を書き出す:
  python tools/art/tiles.py 画像.png
"""
import sys
from PIL import Image

N = 16


class Pic:
    def __init__(self, base=None):
        self.im = Image.new('RGBA', (N, N), (0, 0, 0, 0) if base is None else base + (255,))

    def px(self, x, y, c):
        if 0 <= x < N and 0 <= y < N:
            self.im.putpixel((x % N, y % N), c + (255,) if len(c) == 3 else c)

    def wpx(self, x, y, c):
        """端でつながる（地面の模様用）"""
        self.im.putpixel((x % N, y % N), c + (255,))

    def rect(self, x, y, w, h, c):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.px(xx, yy, c)

    def hline(self, x, y, w, c):
        self.rect(x, y, w, 1, c)

    def vline(self, x, y, h, c):
        self.rect(x, y, 1, h, c)

    def disc(self, cx, cy, r, c):
        for y in range(N):
            for x in range(N):
                if (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r:
                    self.px(x, y, c)

    def get(self, x, y):
        return self.im.getpixel((x, y))

    def outline(self, c):
        """透明でないマスの外側を 1 ドットの縁で囲む（印用）"""
        src = self.im.copy()
        for y in range(N):
            for x in range(N):
                if src.getpixel((x, y))[3]:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < N and 0 <= ny < N and src.getpixel((nx, ny))[3]:
                        self.px(x, y, c)
                        break


def lighten(c, k):
    return tuple(min(255, int(v + (255 - v) * k)) for v in c)


def darken(c, k):
    return tuple(int(v * (1 - k)) for v in c)


# ---------- 地面（模様は大きく少なく） ----------
def tufts(p, col, spots):
    for x, y in spots:
        p.wpx(x, y, col)
        p.wpx(x + 2, y, col)
        p.wpx(x + 1, y - 1, col)


GRASS = (104, 172, 84)
GRASS_D = (78, 140, 76)      # 影は少し青寄り
GRASS_L = (140, 196, 98)     # 明るい所は少し黄寄り


def patch(p, cx, cy, rx, ry, col):
    """やわらかい色むら（端でつながる）"""
    for y in range(-ry, ry + 1):
        for x in range(-rx, rx + 1):
            if (x / (rx + 0.5)) ** 2 + (y / (ry + 0.5)) ** 2 <= 1:
                p.wpx(cx + x, cy + y, col)


GRASS_SPOTS = [
    ([(3, 4, 3, 2), (12, 12, 2, 2)], [(2, 4), (10, 9), (5, 13)], (12, 3)),
    ([(10, 3, 3, 2), (4, 12, 3, 2)], [(4, 8), (12, 13), (8, 2)], (2, 11)),
    ([(7, 8, 4, 2)], [(2, 2), (12, 6), (9, 13)], (13, 10)),
]


def grass(base=GRASS, v=0):
    p = Pic(base)
    patches, tuft_spots, light = GRASS_SPOTS[v]
    for cx, cy, rx, ry in patches:
        patch(p, cx, cy, rx, ry, lighten(base, 0.08))
    tufts(p, GRASS_D, tuft_spots)
    p.wpx(light[0], light[1], GRASS_L)
    p.wpx(light[0] + 1, light[1], GRASS_L)
    return p


def grass_flowers():
    p = grass()
    for (x, y), c in (((4, 6), (255, 128, 172)), ((11, 12), (255, 236, 120))):
        p.px(x, y - 1, c)
        p.px(x - 1, y, c)
        p.px(x + 1, y, c)
        p.px(x, y + 1, c)
        p.px(x, y, (255, 250, 230))
    return p


def pebbles(base, spots, dark=0.14, light=0.25):
    p = Pic(base)
    for x, y in spots:
        p.wpx(x, y, darken(base, dark))
        p.wpx(x + 1, y, darken(base, dark))
        p.wpx(x, y - 1, lighten(base, light))
    return p


ROAD = (214, 180, 126)


def road(v=0):
    spots = [[(3, 5), (11, 3), (8, 12)], [(6, 2), (12, 9), (2, 12)], [(9, 6), (3, 10)]][v]
    p = pebbles(ROAD, spots, 0.12, 0.18)
    patch(p, [8, 4, 12][v], [8, 6, 12][v], 3, 2, darken(ROAD, 0.04))
    return p


def sand():
    p = Pic((236, 214, 160))
    for x, y in ((3, 4), (12, 7), (6, 12)):
        p.wpx(x, y, (228, 202, 130))
        p.wpx(x + 1, y, (228, 202, 130))
    return p


def water(base=(62, 128, 196), wave=(132, 190, 236)):
    p = Pic(base)
    for x, y in ((2, 4), (9, 10)):
        p.wpx(x, y, wave)
        p.wpx(x + 1, y - 1, wave)
        p.wpx(x + 2, y - 1, wave)
        p.wpx(x + 3, y, wave)
    p.wpx(12, 3, lighten(base, 0.15))
    p.wpx(5, 13, lighten(base, 0.15))
    return p


def slabs(base, line, size=8, offset=True):
    """大きな石畳。目地だけを引く"""
    p = Pic(base)
    for y in range(N):
        for x in range(N):
            row = y // size
            sx = (x + (size // 2 if offset and row % 2 else 0)) % size
            if y % size == size - 1 or sx == size - 1:
                p.wpx(x, y, line)
    # 石の左上に明るい縁
    for y in range(N):
        for x in range(N):
            row = y // size
            sx = (x + (size // 2 if offset and row % 2 else 0)) % size
            if (y % size == 0 and sx != size - 1) or (sx == 0 and y % size != size - 1):
                p.wpx(x, y, lighten(base, 0.18))
    return p


def bricks(base, mortar, h=4, w=8):
    p = Pic(base)
    for y in range(N):
        for x in range(N):
            row = y // h
            sx = (x + (w // 2 if row % 2 else 0)) % w
            if y % h == h - 1 or sx == w - 1:
                p.wpx(x, y, mortar)
            elif y % h == 0:
                p.wpx(x, y, lighten(base, 0.2))
    return p


def town_wall():
    """町の建物の壁。濃いレンガに、上の縁と下の影を付けて、明るい石畳の床と見分ける"""
    p = bricks((170, 78, 48), (96, 42, 28))
    p.hline(0, 0, N, (210, 112, 70))
    p.hline(0, N - 1, N, (70, 30, 22))
    p.hline(0, N - 2, N, (110, 50, 32))
    return p


def blocks(base, line, hi, size=8):
    p = slabs(base, line, size)
    for y in range(N):
        for x in range(N):
            if p.get(x, y)[:3] == lighten(base, 0.18):
                p.wpx(x, y, hi)
    return p


def rocks(base, dark, light, spots):
    """暗い岩肌。大きな丸い岩を数個"""
    p = Pic(base)
    for cx, cy, r in spots:
        for y in range(-r - 1, r + 2):
            for x in range(-r - 1, r + 2):
                d = (x + 0.5) ** 2 + (y + 0.5) ** 2
                if d <= r * r:
                    p.wpx(cx + x, cy + y, light if (x + y) < -r // 2 else darken(base, -0.0) if d < (r - 1) ** 2 else dark)
    return p


# ---------- 通れないもの（ふち取りで形をはっきり） ----------
def tree(ground):
    p = ground
    p.disc(8, 13.2, 5.2, darken(p.get(1, 1)[:3], 0.18))     # 影
    p.rect(7, 11, 2, 4, (122, 80, 46))                          # 幹
    p.disc(8, 7.2, 6.4, (28, 88, 50))                           # 縁
    p.disc(8, 7.2, 5.4, (50, 152, 76))
    p.disc(6.6, 5.6, 3.0, (92, 196, 100))                       # 明るい所
    p.disc(5.8, 4.8, 1.2, (150, 226, 130))
    return p


def pine(ground, green=(44, 132, 94), edge=(22, 78, 58), snow=(246, 252, 255)):
    p = ground
    p.disc(8, 14, 4.5, darken(p.get(1, 1)[:3], 0.12))
    p.rect(7, 12, 2, 3, (110, 74, 50))
    for top, half in ((1, 3), (4, 5), (7, 7)):
        for i in range(5):
            w = min(half, 1 + i)
            y = top + i
            p.hline(8 - w, y, 2 * w, edge)
            if w > 1:
                p.hline(9 - w, y, 2 * w - 2, green)
        p.hline(8 - min(half, 2), top + 1, 2 * min(half, 2), snow)
    return p


def peak(ground, rock=(152, 134, 118), shade=(112, 98, 88), edge=(62, 52, 46), cap=(246, 248, 252)):
    p = ground
    for cx, top, base_y, half in ((5, 4, 15, 5), (11, 2, 15, 6)):
        for y in range(top, base_y + 1):
            w = int((y - top) * half / (base_y - top)) + 1
            for x in range(cx - w, cx + w + 1):
                c = shade if x > cx else rock
                if x in (cx - w, cx + w) or y == base_y:
                    c = edge
                p.px(x, y, c)
        for y in range(top, top + 4):
            w = int((y - top) * half / (base_y - top)) + 1
            lo, hi = cx - w + 1, cx + w - 1
            if y == top + 3:
                lo, hi = lo + 1, hi - 1   # 雪の下の端をぎざぎざに
            for x in range(lo, hi + 1):
                if y < top + 3 or x % 2 == 0:
                    p.px(x, y, cap)
        p.px(cx, top - 1, edge)
        p.px(cx, top, cap)
    return p


def dead_tree(ground):
    p = ground
    c = (64, 44, 58)
    p.disc(8, 14, 4, darken(p.get(1, 1)[:3], 0.15))
    p.rect(7, 6, 2, 9, c)
    for x, y in ((6, 6), (5, 5), (4, 4), (4, 3), (9, 7), (10, 6), (11, 5), (12, 4), (12, 3), (8, 5), (8, 4), (9, 3), (9, 2), (3, 4), (13, 4)):
        p.px(x, y, c)
    return p


def crystals(base, light, white):
    p = Pic(base)
    for cx, cy, h in ((4, 12, 6), (11, 9, 7), (8, 15, 4)):
        for i in range(h):
            w = 1 if i < 2 else 2
            p.rect(cx - w // 2, cy - i, w, 1, light)
        p.px(cx, cy - h + 1, white)
        p.px(cx - 1, cy - h + 3, white)
    return p


def castle_carpet():
    p = slabs((112, 104, 140), (90, 82, 118))
    p.rect(3, 0, 10, N, (206, 58, 76))
    p.vline(3, 0, N, (244, 198, 92))
    p.vline(12, 0, N, (244, 198, 92))
    p.vline(5, 0, N, (176, 44, 62))
    p.vline(10, 0, N, (176, 44, 62))
    return p


def ice_water():
    p = water((92, 184, 236), (176, 226, 252))
    p.rect(2, 9, 4, 2, (230, 248, 255))
    p.rect(10, 3, 3, 2, (230, 248, 255))
    return p


def ice_floor():
    p = Pic((200, 236, 250))
    for x, y in ((2, 3), (3, 4), (4, 4), (5, 5), (11, 9), (12, 10), (12, 11), (13, 12)):
        p.wpx(x, y, (150, 206, 236))
    p.wpx(9, 3, (240, 252, 255))
    p.wpx(10, 3, (240, 252, 255))
    return p


def snow():
    p = Pic((240, 248, 255))
    for x, y in ((3, 5), (11, 11)):
        p.wpx(x, y, (212, 228, 244))
        p.wpx(x + 1, y, (212, 228, 244))
        p.wpx(x + 2, y, (212, 228, 244))
    p.wpx(10, 3, (255, 255, 255))
    return p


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
    for y, a in ((0, 96), (1, 70), (2, 44), (3, 20)):
        p.hline(0, y, N, (16, 18, 40, a))
    return p


def wallface():
    """壁の下側を正面の面にする（下にあるマスが歩けるとき）"""
    p = Pic()
    p.hline(0, 9, N, (255, 255, 255, 46))
    for y in range(10, N):
        p.hline(0, y, N, (10, 8, 24, 70 + (y - 10) * 10))
    return p


def shore_n():
    """水の上の縁: 白い波打ち際と、浅瀬の明るさ"""
    p = Pic()
    for x in range(N):
        d = 1 + ((x * 5) % 7 > 3)
        for y in range(d):
            p.px(x, y, (236, 248, 255, 210))
        p.px(x, d, (180, 222, 250, 120))
        p.px(x, d + 1, (180, 222, 250, 60))
    return p


def fringe_n(col, dark):
    """道や砂の上に、隣の地面（草・雪・灰）がかぶさる縁"""
    p = Pic()
    depth = [2, 3, 1, 2, 2, 3, 2, 1, 2, 3, 2, 2, 1, 2, 3, 2]
    for x, d in enumerate(depth):
        for y in range(d):
            p.px(x, y, col + (255,))
        p.px(x, d, dark + (150,))
    return p


def overlays():
    out = {}
    dirs = ['n', 'e', 's', 'w']
    for i, d in enumerate(dirs):
        out['shore_' + d] = lambda i=i: rot(shore_n(), i)
        out['fringe_grass_' + d] = lambda i=i: rot(fringe_n(GRASS, GRASS_D), i)
        out['fringe_snow_' + d] = lambda i=i: rot(fringe_n((240, 248, 255), (200, 216, 232)), i)
        out['fringe_ash_' + d] = lambda i=i: rot(fringe_n((156, 136, 168), (120, 102, 134)), i)
    out['shadow_n'] = shadow_n
    out['wallface'] = wallface
    return out


TILES = {
    'grass': grass,
    'grass_v1': lambda: grass(v=1),
    'grass_v2': lambda: grass(v=2),
    'road_v1': lambda: road(1),
    'road_v2': lambda: road(2),
    'grass_flowers': grass_flowers,
    'road': road,
    'sand': sand,
    'water': water,
    'tree': lambda: tree(grass()),
    'mountain': lambda: peak(grass(), (150, 136, 128), (112, 102, 104), (58, 50, 56)),
    'town_floor': lambda: slabs((240, 230, 206), (222, 208, 180)),
    'town_wall': town_wall,
    'shrine_floor': lambda: slabs((176, 202, 142), (140, 168, 112)),
    'shrine_wall': lambda: blocks((84, 114, 82), (50, 72, 52), (112, 146, 100)),
    'cave_floor': lambda: pebbles((218, 164, 106), [(3, 5), (11, 3), (8, 12)]),
    'cave_wall': lambda: rocks((70, 56, 52), (46, 36, 34), (104, 86, 76), [(4, 4, 3), (12, 9, 4), (5, 13, 2)]),
    'seacave_floor': lambda: pebbles((168, 210, 224), [(4, 5), (12, 11)], 0.12, 0.3),
    'seacave_wall': lambda: rocks((34, 84, 98), (20, 56, 68), (60, 118, 130), [(4, 4, 3), (12, 9, 4), (5, 13, 2)]),
    'seacave_water': lambda: water((42, 124, 170), (100, 190, 222)),
    'snow': snow,
    'snow_road': lambda: pebbles((218, 204, 182), [(3, 5), (11, 10)], 0.1, 0.3),
    'snow_tree': lambda: pine(snow()),
    'snow_mountain': lambda: peak(snow(), (138, 148, 166), (108, 116, 134), (62, 70, 88)),
    'ice_water': ice_water,
    'ice_floor': ice_floor,
    'ice_wall': lambda: crystals((40, 88, 136), (110, 190, 238), (220, 246, 255)),
    'ash': lambda: pebbles((156, 136, 168), [(3, 5), (11, 3), (8, 12)], 0.14, 0.18),
    'dusk_road': lambda: pebbles((190, 146, 108), [(3, 5), (11, 10)]),
    'dead_tree': lambda: dead_tree(pebbles((156, 136, 168), [(3, 5)])),
    'dark_rock': lambda: rocks((58, 44, 72), (36, 26, 48), (122, 96, 156), [(4, 4, 3), (12, 9, 4), (5, 13, 2)]),
    'dark_water': lambda: water((92, 56, 154), (170, 132, 232)),
    'castle_floor': lambda: slabs((112, 104, 140), (90, 82, 118)),
    'castle_wall': lambda: blocks((58, 50, 76), (36, 30, 50), (88, 78, 110)),
    'castle_carpet': castle_carpet,
}


# ---------- 印（背景は透明。濃い縁で、どの地面の上でも見える） ----------
EDGE = (30, 24, 36)


def campfire():
    p = Pic()
    p.rect(3, 12, 10, 2, (130, 82, 46))
    p.rect(4, 11, 8, 1, (160, 104, 60))
    for y, (x, w) in enumerate([(7, 2), (6, 4), (5, 6), (5, 6), (4, 8), (4, 8), (5, 6)]):
        p.hline(x, 4 + y, w, (255, 120, 40))
    for y, (x, w) in enumerate([(7, 2), (7, 2), (6, 4), (6, 4)]):
        p.hline(x, 7 + y, w, (255, 214, 80))
    p.outline(EDGE)
    return p


def arch(fill, door, roof=None):
    p = Pic()
    p.rect(2, 5, 12, 10, fill)
    p.rect(5, 8, 6, 7, door)
    p.rect(6, 7, 4, 1, door)
    if roof:
        for i in range(4):
            p.hline(1 + i, 4 - i, 14 - 2 * i, roof)
    p.outline(EDGE)
    return p


def stairs(down):
    p = Pic()
    p.rect(2, 2, 12, 12, (88, 80, 96))
    for i in range(4):
        c = darken((200, 190, 200), 0.18 * (i if down else 3 - i))
        p.rect(3, 3 + i * 3, 10, 2, c)
    p.outline(EDGE)
    return p


def signpost():
    p = Pic()
    p.rect(7, 5, 2, 10, (130, 86, 50))
    p.rect(2, 3, 11, 4, (214, 168, 96))
    p.px(13, 4, (214, 168, 96))
    p.px(13, 5, (214, 168, 96))
    p.px(14, 4, (214, 168, 96))
    p.hline(4, 4, 6, (150, 104, 60))
    p.outline(EDGE)
    return p


def cave_entrance():
    p = Pic()
    p.disc(8, 10, 7, (128, 112, 100))
    p.disc(8, 11, 4.6, (24, 18, 22))
    p.rect(0, 15, 16, 1, (0, 0, 0, 0))
    p.outline(EDGE)
    return p


def stone_gate():
    p = arch((160, 156, 150), (70, 64, 70))
    return p


def rockfall():
    p = Pic()
    for cx, cy, r in ((5, 10, 4), (11, 11, 4), (8, 6, 3.5)):
        p.disc(cx, cy, r, (140, 124, 108))
        p.disc(cx - 1, cy - 1, r - 2, (180, 164, 146))
    p.outline(EDGE)
    return p


def snow_pass():
    p = Pic()
    for cx, cy, r in ((5, 11, 4.5), (11, 11, 4.5), (8, 7, 4)):
        p.disc(cx, cy, r, (214, 230, 246))
        p.disc(cx - 1, cy - 1, r - 2, (250, 252, 255))
    for x, y in ((2, 2), (13, 3), (6, 1)):
        p.px(x, y, (255, 255, 255))
    p.outline((60, 84, 120))
    return p


def thorn_gate():
    p = arch((96, 84, 104), (40, 30, 46))
    for x, y in ((3, 6), (4, 7), (5, 6), (6, 7), (10, 7), (11, 6), (12, 7), (2, 9), (13, 10), (3, 12), (12, 13), (4, 10), (11, 11)):
        p.px(x, y, (30, 20, 30))
    for x, y in ((5, 5), (11, 8), (3, 11)):
        p.px(x, y, (170, 40, 70))
    return p


def castle_gate():
    p = Pic()
    p.rect(1, 4, 3, 11, (84, 74, 104))
    p.rect(12, 4, 3, 11, (84, 74, 104))
    p.rect(1, 3, 1, 1, (84, 74, 104))
    p.rect(3, 3, 1, 1, (84, 74, 104))
    p.rect(12, 3, 1, 1, (84, 74, 104))
    p.rect(14, 3, 1, 1, (84, 74, 104))
    p.rect(4, 6, 8, 9, (66, 58, 84))
    p.rect(6, 9, 4, 6, (30, 20, 34))
    p.rect(7, 8, 2, 1, (30, 20, 34))
    p.px(2, 6, (255, 180, 80))
    p.px(13, 6, (255, 180, 80))
    p.outline(EDGE)
    return p


MARKS = {
    'campfire': campfire,
    'town_gate': lambda: arch((222, 186, 128), (120, 76, 44), (196, 80, 60)),
    'cave_entrance': cave_entrance,
    'shrine_entrance': lambda: arch((172, 196, 150), (52, 70, 54)),
    'stairs_down': lambda: stairs(True),
    'stairs_up': lambda: stairs(False),
    'exit': signpost,
    'stone_gate': stone_gate,
    'rockfall': rockfall,
    'snow_pass': snow_pass,
    'thorn_gate': thorn_gate,
    'castle_gate': castle_gate,
}


# ---------- 人・魔物・宝箱（前の絵の色と特徴を残し、16x16 でくっきり描く） ----------
OUT = (34, 24, 30)
SKIN = ((255, 216, 178), (232, 176, 140))
EYE = (40, 30, 50)


def body(p, cloth, cloth2, boots, skin=SKIN, eye=EYE):
    """ちびキャラ: 大きな頭（3..12）に、光の入った 2x2 の目・頬の赤み・小さな口。体は小さく"""
    s1, s2 = skin
    p.rect(5, 10, 6, 3, cloth)                # 胴
    p.rect(8, 10, 3, 3, cloth2)
    p.rect(4, 10, 1, 2, cloth)                # 腕
    p.rect(11, 10, 1, 2, cloth2)
    p.px(4, 12, s1)
    p.px(11, 12, s2)
    p.rect(6, 13, 2, 2, boots)                # 足
    p.rect(8, 13, 2, 2, darken(boots, 0.2))
    p.rect(4, 4, 8, 5, s1)                    # 顔（あごは丸く）
    p.rect(5, 9, 6, 1, s1)
    p.rect(11, 5, 1, 4, s2)
    for ex in (5, 9):                         # 目
        p.rect(ex, 6, 2, 2, eye)
        p.px(ex, 6, (255, 255, 255))
        p.px(ex + 1, 7, lighten(eye, 0.35))
    p.px(4, 8, (255, 158, 168))               # 頬
    p.px(11, 8, (255, 158, 168))
    p.px(7, 9, (214, 106, 110))               # 口
    p.px(8, 9, (214, 106, 110))


def hair_short(p, h, h2):
    p.rect(4, 1, 8, 1, h)
    p.rect(3, 2, 10, 3, h)
    p.rect(9, 2, 4, 2, h2)
    p.rect(3, 5, 1, 4, h)                     # もみあげ
    p.rect(12, 5, 1, 4, h2)
    for x in (4, 5, 7, 10, 11):               # 前髪のぎざぎざ
        p.px(x, 5, h if x < 9 else h2)
    p.px(5, 2, lighten(h, 0.35))              # 髪のつや
    p.px(6, 2, lighten(h, 0.35))
    p.px(7, 3, lighten(h, 0.2))


def hair_long(p, h, h2, down=12):
    hair_short(p, h, h2)
    p.rect(2, 4, 2, down - 3, h)
    p.rect(12, 4, 2, down - 3, h2)


def figure(pal, hair='short', extra=None):
    p = Pic()
    if extra and extra.get('back'):
        extra['back'](p)
    body(p, pal['cloth'], pal['cloth2'], pal['boots'])
    h, h2 = pal['hair'], pal.get('hair2', darken(pal['hair'], 0.25))
    if hair == 'short':
        hair_short(p, h, h2)
    elif hair == 'long':
        hair_long(p, h, h2)
    elif hair == 'braids':
        hair_short(p, h, h2)
        for x in (2, 13):
            for y in range(6, 13):
                p.px(x, y, h if y % 2 else h2)
        p.px(2, 13, (90, 150, 90))
        p.px(13, 13, (90, 150, 90))
        p.rect(4, 0, 8, 2, (70, 140, 86))     # 緑の帽子
        p.rect(3, 1, 10, 1, (52, 112, 66))
    elif hair == 'buns':
        hair_short(p, h, h2)
        p.disc(3.5, 1.5, 1.8, h2)
        p.disc(12.5, 1.5, 1.8, h2)
    elif hair == 'hood':
        p.rect(4, 0, 8, 2, h)
        p.rect(3, 1, 10, 4, h)
        p.rect(9, 1, 4, 3, h2)
        p.rect(2, 3, 2, 8, h)
        p.rect(12, 3, 2, 8, h2)
        for x in (4, 6, 10, 11):
            p.px(x, 5, h)
    if extra and extra.get('front'):
        extra['front'](p)
    p.outline(OUT)
    return p


def sword(p):
    p.rect(14, 3, 1, 7, (220, 230, 240))
    p.px(14, 2, (255, 255, 255))
    p.rect(13, 10, 3, 1, (200, 160, 60))
    p.px(14, 11, (120, 80, 50))


def axe(p):
    p.rect(14, 5, 1, 8, (130, 86, 52))
    p.rect(13, 3, 2, 3, (190, 200, 210))
    p.px(15, 3, (190, 200, 210))
    p.px(15, 4, (190, 200, 210))
    p.px(13, 3, (240, 246, 250))


def staff(p):
    p.rect(1, 4, 1, 11, (140, 94, 56))
    p.disc(1.5, 3, 1.6, (120, 230, 150))
    p.px(1, 2, (230, 255, 230))


def dagger(p):
    p.rect(13, 8, 1, 3, (220, 230, 240))
    p.px(13, 7, (255, 255, 255))
    p.rect(12, 11, 3, 1, (90, 90, 100))
    p.px(14, 12, (90, 90, 100))


def ladle(p):
    p.rect(14, 6, 1, 6, (200, 200, 210))
    p.rect(13, 4, 3, 2, (200, 200, 210))


def hammer(p):
    p.rect(14, 6, 1, 7, (130, 86, 52))
    p.rect(13, 3, 3, 3, (150, 156, 166))


def apron(color):
    return lambda p: p.rect(5, 11, 6, 2, color)


def hat(p):
    p.rect(2, 2, 12, 1, (120, 78, 46))
    p.rect(4, 0, 8, 2, (150, 100, 60))


def backpack(p):
    p.rect(12, 8, 3, 5, (150, 100, 56))
    p.px(13, 9, (200, 150, 90))


def slime(body_c, hi, eye=(255, 230, 120)):
    p = Pic()
    for y, (x, w) in enumerate([(6, 4), (4, 8), (3, 10), (2, 12), (2, 12), (1, 14), (1, 14), (1, 14), (2, 12)]):
        p.hline(x, 6 + y, w, body_c)
    p.rect(4, 8, 2, 1, hi)
    p.px(4, 9, hi)
    for ex in (5, 9):                         # まるい目
        p.rect(ex, 10, 2, 2, eye)
        p.px(ex, 10, (255, 255, 255))
    p.px(7, 12, darken(body_c, 0.4))          # 口
    p.px(8, 12, darken(body_c, 0.4))
    p.px(4, 12, lighten(body_c, 0.35))        # 頬
    p.px(11, 12, lighten(body_c, 0.35))
    p.outline(OUT)
    return p


def horned():
    p = Pic()
    c, c2 = (150, 44, 40), (110, 30, 30)
    p.rect(4, 4, 8, 7, c)
    p.rect(9, 4, 3, 7, c2)
    p.rect(3, 11, 10, 3, c)
    p.rect(9, 11, 4, 3, c2)
    p.rect(4, 14, 2, 1, c2)
    p.rect(10, 14, 2, 1, c2)
    for x, y in ((3, 3), (2, 2), (2, 1), (12, 3), (13, 2), (13, 1)):
        p.px(x, y, (240, 220, 190))
    p.rect(5, 7, 2, 1, (255, 200, 60))
    p.rect(9, 7, 2, 1, (255, 200, 60))
    p.outline(OUT)
    return p


def crowned():
    p = Pic()
    c, c2 = (44, 40, 60), (28, 26, 40)
    p.rect(4, 5, 8, 6, c)
    p.rect(9, 5, 3, 6, c2)
    p.rect(2, 11, 12, 4, c)
    p.rect(9, 11, 5, 4, c2)
    p.rect(4, 3, 8, 2, (240, 196, 60))
    for x in (4, 7, 8, 11):
        p.px(x, 2, (240, 196, 60))
    p.px(7, 3, (220, 60, 80))
    p.rect(5, 7, 2, 1, (255, 70, 70))
    p.rect(9, 7, 2, 1, (255, 70, 70))
    p.outline(OUT)
    return p


def chest():
    p = Pic()
    wood, wood2, metal = (196, 120, 58), (150, 86, 40), (250, 206, 90)
    p.rect(2, 5, 12, 4, wood)
    p.rect(2, 5, 12, 1, lighten(wood, 0.25))
    p.rect(2, 9, 12, 5, wood2)
    p.rect(2, 8, 12, 1, darken(wood2, 0.3))
    p.rect(4, 5, 1, 9, metal)
    p.rect(11, 5, 1, 9, metal)
    p.rect(7, 8, 2, 3, metal)
    p.px(7, 9, OUT)
    p.outline(OUT)
    return p


PEOPLE = {
    'hero': lambda: figure({'hair': (178, 40, 60), 'cloth': (72, 150, 110), 'cloth2': (52, 116, 86), 'boots': (110, 70, 46)}, 'short', {'front': sword}),
    'gard': lambda: figure({'hair': (236, 120, 50), 'cloth': (64, 132, 80), 'cloth2': (46, 100, 60), 'boots': (100, 70, 46)}, 'braids', {'front': axe}),
    'lila': lambda: figure({'hair': (232, 234, 240), 'hair2': (184, 190, 204), 'cloth': (238, 240, 232), 'cloth2': (150, 200, 150), 'boots': (120, 150, 110)}, 'long', {'back': staff}),
    'seth': lambda: figure({'hair': (52, 46, 66), 'hair2': (34, 30, 46), 'cloth': (56, 52, 72), 'cloth2': (38, 34, 52), 'boots': (40, 36, 50)}, 'hood', {'front': dagger}),
    'villager': lambda: figure({'hair': (140, 92, 56), 'cloth': (196, 150, 104), 'cloth2': (164, 118, 80), 'boots': (110, 76, 50)}, 'long'),
    'innkeeper': lambda: figure({'hair': (214, 130, 70), 'cloth': (170, 110, 150), 'cloth2': (136, 84, 120), 'boots': (110, 76, 50)}, 'buns', {'front': lambda p: (apron((250, 250, 244))(p), ladle(p))}),
    'blacksmith': lambda: figure({'hair': (170, 80, 48), 'cloth': (120, 84, 60), 'cloth2': (92, 62, 44), 'boots': (70, 52, 40)}, 'short', {'front': lambda p: (apron((90, 62, 44))(p), hammer(p))}),
    'merchant': lambda: figure({'hair': (196, 70, 60), 'cloth': (220, 170, 80), 'cloth2': (184, 136, 60), 'boots': (110, 76, 50)}, 'short', {'back': backpack, 'front': hat}),
    'monster': lambda: slime((70, 60, 140), (120, 110, 200)),
    'strong_monster': horned,
    'boss_monster': crowned,
    'chest': chest,
}


def draw_all():
    """名前 → 32x32 の RGBA 画像"""
    out = {}
    for name, fn in {**TILES, **overlays(), **MARKS, **PEOPLE}.items():
        out[name] = fn().im.resize((N * 2, N * 2), Image.NEAREST)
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
        if n in MARKS or n in PEOPLE:
            bg = Image.new('RGBA', im.size, (118, 200, 86, 255))
            bg.alpha_composite(im)
            im = bg
        sheet.paste(im.resize((32 * s, 32 * s), Image.NEAREST), ((i % cols) * 34 * s, (i // cols) * 34 * s))
    sheet.save(path)


if __name__ == '__main__':
    preview(sys.argv[1] if len(sys.argv) > 1 else 'tiles_preview.png')
