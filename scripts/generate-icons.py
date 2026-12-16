"""Generate crisp supersampled 512x512 and 192x192 PNG PWA icons matching icon.svg."""
import math
from pathlib import Path
from PIL import Image, ImageDraw

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "icons"
OUT_DIR.mkdir(parents=True, exist_ok=True)

SCALE = 4
SIZE = 512 * SCALE

ROYAL_BLUE = (16, 36, 71, 255)       # #102447
GOLD = (234, 179, 8, 255)            # #EAB308
GOLD_LIGHT = (253, 224, 71, 255)     # #FDE047
GOLD_DARK = (202, 138, 4, 255)       # #CA8A04
IVORY = (255, 252, 244, 255)         # #FFFCF4
INK_LINE = (16, 36, 71, 130)
INK_LINE_SOFT = (16, 36, 71, 88)


def s(val: float) -> float:
    return val * SCALE


def draw_thick_polyline(
    draw: ImageDraw.ImageDraw,
    points: list[tuple[float, float]],
    color: tuple[int, int, int, int],
    width: float,
    round_caps: bool = True,
) -> None:
    w = int(round(width))
    draw.line(points, fill=color, width=w, joint="curve")
    if round_caps and points:
        r = width / 2.0
        for px, py in (points[0], points[-1]):
            draw.ellipse((px - r, py - r, px + r, py + r), fill=color)


def arch_points(cx: float, cy: float, radius: float, bottom_y: float, steps: int = 64) -> list[tuple[float, float]]:
    pts: list[tuple[float, float]] = [(s(cx - radius), s(bottom_y))]
    for i in range(steps + 1):
        theta = math.pi + (math.pi * i) / steps
        x = cx + radius * math.cos(theta)
        y = cy + radius * math.sin(theta)
        pts.append((s(x), s(y)))
    pts.append((s(cx + radius), s(bottom_y)))
    return pts


def main() -> None:
    img = Image.new("RGBA", (SIZE, SIZE), ROYAL_BLUE)

    # Soft radial center highlight
    glow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    cx, cy = int(s(256)), int(s(215))
    max_r = int(s(245))
    for step in range(40, 0, -1):
        frac = step / 40.0
        r = int(max_r * frac)
        alpha = int(46 * (1.0 - frac * frac))
        gdraw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(44, 90, 168, alpha))
    img = Image.alpha_composite(img, glow)

    # Translucent overlay layer (outer frame, inner arch, cross halo)
    soft = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(soft)
    sdraw.rounded_rectangle(
        (s(56), s(56), s(456), s(456)),
        radius=s(64),
        outline=(234, 179, 8, 74),
        width=int(s(4)),
    )
    draw_thick_polyline(
        sdraw,
        arch_points(256, 218, 108, 378),
        color=(253, 224, 71, 96),
        width=s(3.2),
    )
    sdraw.ellipse(
        (s(210), s(150), s(302), s(242)),
        outline=(253, 224, 71, 64),
        width=int(s(3)),
    )
    img = Image.alpha_composite(img, soft)

    # Opaque foreground artwork layer
    fg = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(fg)

    # Seamless outer sanctuary arch
    draw_thick_polyline(
        draw,
        arch_points(256, 218, 128, 386),
        color=GOLD,
        width=s(10),
    )

    # Radiant Cross
    draw.rounded_rectangle((s(242), s(136), s(270), s(300)), radius=s(10), fill=GOLD)
    draw.rounded_rectangle((s(192), s(182), s(320), s(210)), radius=s(10), fill=GOLD)
    draw.rounded_rectangle((s(246), s(140), s(266), s(292)), radius=s(6), fill=GOLD_LIGHT)
    draw.rounded_rectangle((s(196), s(186), s(316), s(206)), radius=s(6), fill=GOLD_LIGHT)

    # Open Scripture book pages at base
    left_page = [
        (s(156), s(312)),
        (s(206), s(301)),
        (s(256), s(320)),
        (s(256), s(386)),
        (s(206), s(367)),
        (s(156), s(378)),
    ]
    right_page = [
        (s(256), s(320)),
        (s(306), s(301)),
        (s(356), s(312)),
        (s(356), s(378)),
        (s(306), s(367)),
        (s(256), s(386)),
    ]
    draw.polygon(left_page, fill=IVORY)
    draw.polygon(right_page, fill=IVORY)
    draw_thick_polyline(draw, left_page + [left_page[0]], color=GOLD, width=s(5), round_caps=False)
    draw_thick_polyline(draw, right_page + [right_page[0]], color=GOLD, width=s(5), round_caps=False)
    draw.line((s(256), s(320), s(256), s(386)), fill=GOLD_DARK, width=int(s(4)))

    # Book text lines
    draw_thick_polyline(draw, [(s(176), s(330)), (s(236), s(336))], color=INK_LINE, width=s(5))
    draw_thick_polyline(draw, [(s(176), s(348)), (s(230), s(353))], color=INK_LINE_SOFT, width=s(5))
    draw_thick_polyline(draw, [(s(276), s(336)), (s(336), s(330))], color=INK_LINE, width=s(5))
    draw_thick_polyline(draw, [(s(282), s(353)), (s(336), s(348))], color=INK_LINE_SOFT, width=s(5))

    # Apex ornamental dots
    for cx_d, cy_d, rad, col in [
        (256, 70, 6, GOLD_LIGHT),
        (234, 74, 4, GOLD),
        (278, 74, 4, GOLD),
    ]:
        draw.ellipse(
            (s(cx_d - rad), s(cy_d - rad), s(cx_d + rad), s(cy_d + rad)),
            fill=col,
        )

    img = Image.alpha_composite(img, fg)

    img_512 = img.resize((512, 512), Image.Resampling.LANCZOS).convert("RGB")
    img_192 = img.resize((192, 192), Image.Resampling.LANCZOS).convert("RGB")

    img_512.save(OUT_DIR / "icon-512.png", format="PNG", optimize=True)
    img_192.save(OUT_DIR / "icon-192.png", format="PNG", optimize=True)
    print("Generated crisp icon-512.png and icon-192.png.")


if __name__ == "__main__":
    main()
