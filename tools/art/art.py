"""画像生成AIで描いた絵を、ゲームで使う小さな画像にまとめる道具。

使い方（リポジトリの一番上で）:
  python tools/art/art.py prompts        tools/art/prompts.md に Gemini へ渡すプロンプトを書き出す
  python tools/art/art.py build          art/raw/<シートのid>.png を切り分け、tiles.py の地図のマスと印を足して、次のものを作る
                                           img/sprites.png   地形・印・武器と道具（32x32 ドット）をまとめた 1 枚
                                           （同じ名前の絵があれば、あとのシートで上書きする。描き直し用）
                                           img/enemies/*.webp 敵の絵
                                           js/sprites.js      ゲームが読む一覧
  python tools/art/art.py demo <フォルダ>  試し用の生成画像のかわりを <フォルダ> に作る（build --raw <フォルダ> で試す）

art/raw に無いシートは飛ばす。その絵はゲームでは今までの SVG のまま出る。
"""
import argparse
import hashlib
import io
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SHEETS = json.loads((Path(__file__).with_name('sheets.json')).read_text(encoding='utf-8'))
CELL = 32          # 地図のチップとアイコンのドットの数（縦横）
SPRITE_FIT = 28    # 印・アイコンは 2 ドットの余白を残して 28 ドットに収める
ATLAS_COLS = 16
PALETTE = 32       # シートごとの色の数
ENEMY_SIZE = 192   # 敵の絵の大きさ（px）


# ---------- プロンプト ----------

def sheet_prompt(sheet):
    st = SHEETS['styles']
    parts = [st[s] for s in sheet['style']]
    if sheet.get('note'):
        parts.append(sheet['note'])
    parts.append(st['background'].format(cols=sheet['cols'], rows=sheet['rows']))
    lines = [f'{i + 1}. {desc}' for i, (_, desc) in enumerate(sheet['cells'])]
    return (
        f"Create one image with aspect ratio {sheet['aspect']}. "
        + ' '.join(parts)
        + f"\n\nDraw these {len(sheet['cells'])} pictures:\n" + '\n'.join(lines)
    )


def cmd_prompts(_args):
    out = ['# Gemini に渡すプロンプト', '',
           '`python tools/art/art.py prompts` で sheets.json から作り直す。手で書き換えない。', '',
           '1 つずつ Gemini に貼って画像を作り、気に入ったものを `art/raw/<保存する名前>` に PNG で保存する。',
           '保存したら `python tools/art/art.py build` を動かす。', '']
    for sh in SHEETS['sheets']:
        out += [f"## {sh['title']}", '', f"保存する名前: `art/raw/{sh['id']}.png`", '',
                '```text', sheet_prompt(sh), '```', '']
    path = Path(__file__).with_name('prompts.md')
    path.write_text('\n'.join(out), encoding='utf-8')
    print(f'wrote {path.relative_to(ROOT)}')


# ---------- 切り分け ----------

def magenta_mask(rgb):
    """背景のマゼンタなら True。"""
    r, g, b = (rgb[..., i].astype(np.int16) for i in range(3))
    lo = np.minimum(r, b)
    return (lo > 120) & (g < lo * 0.6) & (np.abs(r - b) < 90)


def runs(profile, thresh):
    on = profile > thresh
    out, start = [], None
    for i, v in enumerate(on):
        if v and start is None:
            start = i
        elif not v and start is not None:
            out.append([start, i])
            start = None
    if start is not None:
        out.append([start, len(on)])
    return out


def split_axis(profile, count, length):
    """絵のある列（行）のかたまりを count 個に分ける。分けられなければ等分にする。"""
    rs = runs(profile, max(2, profile.max() * 0.01))
    while len(rs) > count:
        gaps = [rs[i + 1][0] - rs[i][1] for i in range(len(rs) - 1)]
        i = int(np.argmin(gaps))
        rs[i] = [rs[i][0], rs[i + 1][1]]
        del rs[i + 1]
    if len(rs) == count:
        sizes = [b - a for a, b in rs]
        if min(sizes) > max(sizes) * 0.35:
            # かたまりの間の真ん中で区切る
            cuts = [0] + [(rs[i][1] + rs[i + 1][0]) // 2 for i in range(count - 1)] + [length]
            return [(cuts[i], cuts[i + 1]) for i in range(count)]
    step = length / count
    return [(round(i * step), round((i + 1) * step)) for i in range(count)]


def find_cells(img, sheet):
    rgb = np.asarray(img.convert('RGB'))
    fg = ~magenta_mask(rgb)
    h, w = fg.shape
    if sheet['kind'] != 'tile':
        # マスの間に引かれた線（端から端まで続く細い線）を背景として扱う。印や敵の絵は横いっぱいには広がらない
        for axis, size in ((1, w), (0, h)):
            line = fg.sum(axis=axis) > size * 0.8
            line = np.convolve(line, np.ones(7), mode='same') > 0   # JPEG のにじみの分だけ太らせる
            if axis == 1:
                fg[line, :] = False
            else:
                fg[:, line] = False
    cols = split_axis(fg.sum(axis=0), sheet['cols'], w)
    rows = split_axis(fg.sum(axis=1), sheet['rows'], h)
    cells = []
    for r0, r1 in rows:
        for c0, c1 in cols:
            cells.append((c0, r0, c1, r1))
    return rgb, fg, cells


def bbox(mask):
    ys = np.where(mask.sum(axis=1) >= 2)[0]
    xs = np.where(mask.sum(axis=0) >= 2)[0]
    if len(xs) == 0 or len(ys) == 0:
        return None
    return xs[0], ys[0], xs[-1] + 1, ys[-1] + 1


def box_average(rgb, weight, size):
    """weight を重みにした平均の色で size x size に縮める。"""
    h, w = weight.shape
    out = np.zeros((size, size, 3), np.float64)
    cover = np.zeros((size, size), np.float64)
    ys = np.linspace(0, h, size + 1).round().astype(int)
    xs = np.linspace(0, w, size + 1).round().astype(int)
    for j in range(size):
        for i in range(size):
            wt = weight[ys[j]:max(ys[j + 1], ys[j] + 1), xs[i]:max(xs[i + 1], xs[i] + 1)]
            px = rgb[ys[j]:max(ys[j + 1], ys[j] + 1), xs[i]:max(xs[i + 1], xs[i] + 1)]
            s = wt.sum()
            cover[j, i] = wt.mean() if wt.size else 0
            if s > 0:
                out[j, i] = (px * wt[..., None]).sum(axis=(0, 1)) / s
    return out, cover


def flatten_light(col):
    """絵の中の大きな明るさのむら（真ん中だけ明るいなど）をならす。並べたときに模様が繰り返して見えないように。"""
    img = Image.fromarray(col.clip(0, 255).astype(np.uint8), 'RGB')
    blur = np.asarray(img.filter(ImageFilter.GaussianBlur(CELL / 10)), np.float64)
    return col - blur + col.reshape(-1, 3).mean(axis=0)


def cut_tile(rgb, fg, box):
    c0, r0, c1, r1 = box
    sub_fg = fg[r0:r1, c0:c1]
    bb = bbox(sub_fg)
    if bb is None:
        return None
    x0, y0, x1, y1 = bb
    part = rgb[r0 + y0:r0 + y1, c0 + x0:c0 + x1].astype(np.float64)
    wt = sub_fg[y0:y1, x0:x1].astype(np.float64)
    col, _ = box_average(part, wt + 1e-6, CELL)
    alpha = np.full((CELL, CELL), 255, np.uint8)
    return col, alpha


def cut_sprite(rgb, fg, box):
    c0, r0, c1, r1 = box
    sub_fg = fg[r0:r1, c0:c1]
    bb = bbox(sub_fg)
    if bb is None:
        return None
    x0, y0, x1, y1 = bb
    w, h = x1 - x0, y1 - y0
    side = max(w, h)
    # 正方形に広げる（横は真ん中、縦は下にそろえる）
    sq_rgb = np.zeros((side, side, 3), np.float64)
    sq_fg = np.zeros((side, side), np.float64)
    ox, oy = (side - w) // 2, side - h
    sq_rgb[oy:oy + h, ox:ox + w] = rgb[r0 + y0:r0 + y1, c0 + x0:c0 + x1]
    sq_fg[oy:oy + h, ox:ox + w] = sub_fg[y0:y1, x0:x1]
    # 縁の点はマゼンタと混ざって紫になっている。形（透明かどうか）は縁を少し削った形で決め、
    # 色はさらに紫がかった点を除いて平均する
    k = max(3, (side // SPRITE_FIT) // 2 * 2 + 1)
    shape = np.asarray(Image.fromarray((sq_fg * 255).astype(np.uint8), 'L').filter(ImageFilter.MinFilter(3))) > 0
    r, g, b = (sq_rgb[..., i] for i in range(3))
    pinkish = (np.minimum(r, b) > g + 45) & (np.abs(r - b) < 110)
    inner = np.asarray(Image.fromarray((shape * 255).astype(np.uint8), 'L').filter(ImageFilter.MinFilter(k))) > 0
    color_w = shape & ~(pinkish & ~inner)
    col, _ = box_average(sq_rgb, color_w.astype(np.float64) + shape * 1e-6, SPRITE_FIT)
    _, cover = box_average(sq_rgb, shape.astype(np.float64), SPRITE_FIT)
    pad = (CELL - SPRITE_FIT) // 2
    full = np.zeros((CELL, CELL, 3), np.float64)
    a = np.zeros((CELL, CELL), np.uint8)
    full[pad:pad + SPRITE_FIT, pad:pad + SPRITE_FIT] = col
    a[pad:pad + SPRITE_FIT, pad:pad + SPRITE_FIT] = np.where(cover >= 0.45, 255, 0)
    return full, a


def quantize_chips(chips):
    """シートの中の色をまとめて PALETTE 色に減らす（ドット絵の色をそろえる）。"""
    if not chips:
        return chips
    strip = np.concatenate([c for c, _ in chips], axis=1).clip(0, 255).astype(np.uint8)
    alpha = np.concatenate([a for _, a in chips], axis=1)
    # 透明な所の色が色数を食わないように、見えている色で埋める
    vis = strip[alpha > 0]
    if len(vis):
        strip = strip.copy()
        strip[alpha == 0] = vis[0]
    q = Image.fromarray(strip, 'RGB').quantize(colors=PALETTE, method=Image.Quantize.MEDIANCUT,
                                               dither=Image.Dither.NONE).convert('RGB')
    qa = np.asarray(q)
    return [(qa[:, i * CELL:(i + 1) * CELL], alpha[:, i * CELL:(i + 1) * CELL]) for i in range(len(chips))]


def cut_illust(rgb, fg, box):
    c0, r0, c1, r1 = box
    sub = rgb[r0:r1, c0:c1]
    mask = fg[r0:r1, c0:c1]
    # 小さなごみ（はみ出した隣の絵のかけら）より大きい、まとまった所だけを残す
    bb = bbox(mask)
    if bb is None:
        return None
    x0, y0, x1, y1 = bb
    sub = sub[y0:y1, x0:x1].copy()
    mask = mask[y0:y1, x0:x1]
    # 縁を 1px 削ってマゼンタのにじみを落とし、少しぼかしてなめらかにする
    m_img = Image.fromarray((mask * 255).astype(np.uint8), 'L').filter(ImageFilter.MinFilter(3))
    m_img = m_img.filter(ImageFilter.GaussianBlur(0.6))
    edge = np.asarray(m_img.filter(ImageFilter.MaxFilter(5))) > 0
    edge &= np.asarray(m_img.filter(ImageFilter.MinFilter(5))) < 255
    r, g, b = (sub[..., i].astype(np.int16) for i in range(3))
    spill = edge & (np.minimum(r, b) > g + 30)
    if spill.any():
        lum = (0.3 * r + 0.59 * g + 0.11 * b) * 0.8
        for i in range(3):
            ch = sub[..., i]
            ch[spill] = lum[spill].clip(0, 255).astype(np.uint8)
    rgba = np.dstack([sub, np.asarray(m_img)])
    h, w = mask.shape
    side = int(max(w, h) * 1.08)
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(Image.fromarray(rgba, 'RGBA'), ((side - w) // 2, (side - h) // 2))
    small = canvas.convert('RGBa').resize((ENEMY_SIZE, ENEMY_SIZE), Image.Resampling.LANCZOS).convert('RGBA')
    return small


def cmd_build(args):
    raw_dir = Path(args.raw) if args.raw else ROOT / 'art' / 'raw'
    img_dir = ROOT / 'img'
    enemy_dir = img_dir / 'enemies'
    chips = []          # (名前, 色, 透明度)
    enemies = {}
    for sh in SHEETS['sheets']:
        src = raw_dir / f"{sh['id']}.png"
        if not src.exists():
            print(f"skip {sh['id']}: {src} が無い")
            continue
        img = Image.open(src)
        rgb, fg, cells = find_cells(img, sh)
        made = []
        for (name, _), box in zip(sh['cells'], cells):
            if sh['kind'] == 'illust':
                pic = cut_illust(rgb, fg, box)
                if pic is None:
                    print(f'  {name}: 絵が見つからない')
                    continue
                enemy_dir.mkdir(parents=True, exist_ok=True)
                pic.save(enemy_dir / f'{name}.webp', 'WEBP', quality=84, method=6)
                enemies[name] = f'img/enemies/{name}.webp'
            else:
                cut = (cut_tile if sh['kind'] == 'tile' else cut_sprite)(rgb, fg, box)
                if cut is None:
                    print(f'  {name}: 絵が見つからない')
                    continue
                if sh.get('flatten'):
                    cut = (flatten_light(cut[0]), cut[1])
                made.append((name, cut))
        if made:
            q = quantize_chips([c for _, c in made])
            for (n, _), (col, a) in zip(made, q):
                chips = [c for c in chips if c[0] != n] + [(n, col, a)]
        print(f"ok   {sh['id']}: {len(made) if sh['kind'] != 'illust' else len([1 for n, _ in sh['cells'] if n in enemies])} 個")

    # 地図のマス・出口や門の印・人と魔物の印・宝箱は、手で決めたドット絵（tiles.py）を使う。画像生成AIの絵より優先する
    import numpy as _np
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import tiles as _tiles
    for n, im in _tiles.draw_all().items():
        arr = _np.asarray(im.convert('RGBA'))
        chips = [c for c in chips if c[0] != n] + [(n, arr[:, :, :3].astype(_np.float32), arr[:, :, 3].copy())]
    print(f'ok   tiles.py: {len(_tiles.TILES) + len(_tiles.MARKS) + len(_tiles.PEOPLE)} 個')

    # 使わなくなった敵の絵を消す
    if enemy_dir.exists():
        for f in enemy_dir.glob('*.webp'):
            if f.stem not in enemies:
                f.unlink()

    index = {}
    files = []
    sprite_url = None
    atlas_path = img_dir / 'sprites.png'
    if chips:
        rows = (len(chips) + ATLAS_COLS - 1) // ATLAS_COLS
        atlas = np.zeros((rows * CELL, ATLAS_COLS * CELL, 4), np.uint8)
        for i, (name, col, a) in enumerate(chips):
            cx, cy = i % ATLAS_COLS, i // ATLAS_COLS
            atlas[cy * CELL:(cy + 1) * CELL, cx * CELL:(cx + 1) * CELL, :3] = col.clip(0, 255).astype(np.uint8)
            atlas[cy * CELL:(cy + 1) * CELL, cx * CELL:(cx + 1) * CELL, 3] = a
            index[name] = [cx, cy]
        img_dir.mkdir(parents=True, exist_ok=True)
        buf = io.BytesIO()
        Image.fromarray(atlas, 'RGBA').save(buf, 'PNG', optimize=True)
        atlas_path.write_bytes(buf.getvalue())
        sprite_url = 'img/sprites.png?h=' + hashlib.sha1(buf.getvalue()).hexdigest()[:8]
        files.append(sprite_url)
        atlas_rows = rows
    else:
        atlas_rows = 0
        if atlas_path.exists():
            atlas_path.unlink()
    enemy_urls = {}
    for name, rel in sorted(enemies.items()):
        h = hashlib.sha1((ROOT / rel).read_bytes()).hexdigest()[:8]
        enemy_urls[name] = f'{rel}?h={h}'
        files.append(enemy_urls[name])

    data = {
        'cell': CELL, 'cols': ATLAS_COLS, 'rows': atlas_rows,
        'url': sprite_url, 'chips': index, 'enemies': enemy_urls, 'files': files,
    }
    js = ('// tools/art/art.py build で作るファイル。手で書き換えない。\n'
          '// ゲームの絵（地形・印・武器と道具・敵）の一覧。無いものは SVG で出る。\n'
          f'self.BF_SPRITES = {json.dumps(data, ensure_ascii=False, separators=(',', ':'))};\n')
    (ROOT / 'js' / 'sprites.js').write_text(js, encoding='utf-8')
    total = sum((ROOT / f.split('?')[0]).stat().st_size for f in files)
    print(f'wrote js/sprites.js: チップ {len(index)} 個、敵 {len(enemy_urls)} 体、合計 {total / 1024:.0f} KB')


# ---------- 試し用の画像 ----------

def cmd_demo(args):
    out = Path(args.dir)
    out.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(1)
    for sh in SHEETS['sheets']:
        cols, rows = sh['cols'], sh['rows']
        cw = 300
        gap = 40
        W, H = cols * cw + (cols + 1) * gap, rows * cw + (rows + 1) * gap
        img = Image.new('RGB', (W, H), (255, 0, 255))
        d = ImageDraw.Draw(img)
        for i, (name, _) in enumerate(sh['cells']):
            cx, cy = i % cols, i // cols
            x0, y0 = gap + cx * (cw + gap), gap + cy * (cw + gap)
            base = tuple(int(v) for v in rng.integers(30, 220, 3))
            if sh['kind'] == 'tile':
                blk = cw // 16
                for yy in range(16):
                    for xx in range(16):
                        jit = int(rng.integers(-25, 25))
                        c = tuple(max(0, min(255, v + jit)) for v in base)
                        d.rectangle([x0 + xx * blk, y0 + yy * blk, x0 + (xx + 1) * blk - 1, y0 + (yy + 1) * blk - 1], fill=c)
            elif sh['kind'] == 'sprite':
                d.ellipse([x0 + 50, y0 + 40, x0 + cw - 50, y0 + cw - 20], fill=(30, 20, 20))
                d.ellipse([x0 + 70, y0 + 60, x0 + cw - 70, y0 + cw - 40], fill=base)
            else:
                d.ellipse([x0 + 30, y0 + 50, x0 + cw - 30, y0 + cw - 30], fill=(20, 20, 30))
                d.ellipse([x0 + 40, y0 + 60, x0 + cw - 40, y0 + cw - 40], fill=base)
                d.ellipse([x0 + 100, y0 + 120, x0 + 130, y0 + 150], fill=(250, 250, 250))
        img.save(out / f"{sh['id']}.png")
    print(f'wrote demo sheets to {out}')


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest='cmd', required=True)
    sub.add_parser('prompts')
    b = sub.add_parser('build')
    b.add_argument('--raw')
    d = sub.add_parser('demo')
    d.add_argument('dir')
    args = p.parse_args()
    {'prompts': cmd_prompts, 'build': cmd_build, 'demo': cmd_demo}[args.cmd](args)


if __name__ == '__main__':
    main()
