# ホーム画面のアイコンを作る（探傷器の画面：送信パルス T・きずのエコー F・底面エコー B と、70 % のゲート）
# 使い方: python -I -X utf8 tools/make_icons.py   （docs/icons に 4 つ書き出す）
import pathlib
from PIL import Image, ImageDraw, ImageFont

OUT = pathlib.Path(__file__).resolve().parent.parent / 'docs' / 'icons'
OUT.mkdir(parents=True, exist_ok=True)
BG, GRID, TRACE, GATE, INK = (8, 20, 15), (26, 51, 38), (200, 244, 60), (255, 107, 92), (228, 238, 232)
FONT = next((p for p in [r'C:\Windows\Fonts\segoeuib.ttf', r'C:\Windows\Fonts\arialbd.ttf'] if pathlib.Path(p).exists()), None)
S = 4  # 大きく描いて縮める（線のふちを滑らかに）


def scene(n):
    """n×n の図柄（背景は端まで）を返す"""
    W = 512 * S
    im = Image.new('RGB', (W, W), BG)
    d = ImageDraw.Draw(im)
    for i in range(1, 10):
        x = round(W * i / 10)
        d.line([(x, 0), (x, W)], fill=GRID, width=2 * S)
        d.line([(0, x), (W, x)], fill=GRID, width=2 * S)
    base = 438 * S

    def echo(cx, top, half):
        return [(cx - half * S, base), (cx - half * S * 0.35, base - (base - top) * 0.55), (cx, top),
                (cx + half * S * 0.35, base - (base - top) * 0.6), (cx + half * S, base)]
    pts = [(34 * S, base)] + echo(86 * S, 236 * S, 24) + [(208 * S, base)] + echo(262 * S, 252 * S, 22) \
        + [(372 * S, base)] + echo(418 * S, 262 * S, 24) + [(480 * S, base)]
    d.line(pts, fill=TRACE, width=13 * S, joint='curve')
    gy = 300 * S
    d.line([(214 * S, gy), (310 * S, gy)], fill=GATE, width=9 * S)
    d.line([(214 * S, gy - 16 * S), (214 * S, gy + 16 * S)], fill=GATE, width=7 * S)
    d.line([(310 * S, gy - 16 * S), (310 * S, gy + 16 * S)], fill=GATE, width=7 * S)
    f = ImageFont.truetype(FONT, 150 * S) if FONT else ImageFont.load_default()
    d.text((58 * S, 34 * S), 'UT1', font=f, fill=INK)
    return im.resize((n, n), Image.LANCZOS)


def maskable(n):
    """丸く切られても字と波が残るように、図柄を 72 % に縮めて真ん中に置く"""
    im = Image.new('RGB', (n, n), BG)
    k = round(n * 0.72)
    im.paste(scene(k), ((n - k) // 2, (n - k) // 2))
    return im


scene(512).save(OUT / 'icon-512.png', optimize=True)
scene(192).save(OUT / 'icon-192.png', optimize=True)
scene(180).save(OUT / 'apple-touch-icon.png', optimize=True)
maskable(512).save(OUT / 'icon-maskable-512.png', optimize=True)
for p in sorted(OUT.glob('*.png')):
    print(p.name, p.stat().st_size, 'バイト')
