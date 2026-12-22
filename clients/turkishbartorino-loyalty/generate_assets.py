#!/usr/bin/env python3
"""
Generate all visual assets for the Turkish Bar Torino Loyalty Card:
1. Apple Wallet strip images (@1x, @2x, @3x) — both clean photo and with 5-stamp visual strip
2. Apple Wallet icons (@1x, @2x, @3x) and logo (@1x, @2x, @3x)
3. Google Wallet hero image (1032x336) and circular-safe logo (660x660)
4. Print-ready CR80 NFC VIP card (front & back, 1011x638 @ 300 DPI)
5. Web-ready preview hero photo copy
"""

import math
import os
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = "/workspaces/antigravitysandbox/clients/turkishbartorino-loyalty"
SRC_NIGHT = "/workspaces/antigravitysandbox/kit/public/foto/chiosco-sera.jpg"
SRC_DAY = "/workspaces/antigravitysandbox/kit/public/foto/chiosco-giorno.jpg"

WALLET_DIR = os.path.join(ROOT, "wallet-assets")
PRINT_DIR = os.path.join(ROOT, "print-card")
WEB_DIR = os.path.join(ROOT, "assets")

for d in (WALLET_DIR, PRINT_DIR, WEB_DIR):
    os.makedirs(d, exist_ok=True)

FONT_SERIF_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
FONT_SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
FONT_SANS_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# Brand palette sampled from Turkish Bar Torino twilight photo
BG_NAVY = (15, 22, 34)          # Deep evening sky
BG_CARD = (20, 29, 43)          # Card surface
GOLD = (242, 198, 109)          # Fairy lights warm gold
GOLD_DIM = (184, 146, 74)       # Muted gold accent
CREAM = (249, 245, 236)         # Warm cream text
MUTED = (167, 179, 196)         # Soft cool gray


def load_font(path, size):
    return ImageFont.truetype(path, size)


def cover_crop(img, target_w, target_h, focus_y=0.32):
    """Resize and crop image to cover (target_w, target_h) focusing around focus_y (0=top, 1=bottom)."""
    iw, ih = img.size
    target_ratio = target_w / target_h
    img_ratio = iw / ih

    if img_ratio > target_ratio:
        # Image wider than target -> fit height, crop width centered
        new_h = target_h
        new_w = int(round(iw * (target_h / ih)))
        resized = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
        left = (new_w - target_w) // 2
        return resized.crop((left, 0, left + target_w, target_h))
    else:
        # Image taller than target -> fit width, crop height around focus_y
        new_w = target_w
        new_h = int(round(ih * (target_w / iw)))
        resized = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
        max_top = new_h - target_h
        top = int(round(max_top * focus_y))
        top = max(0, min(max_top, top))
        return resized.crop((0, top, target_w, top + target_h))


def enhance_bar_photo(img):
    """Subtle warmth, contrast, and crispness boost for card printing/wallet display."""
    img = ImageEnhance.Contrast(img).enhance(1.08)
    img = ImageEnhance.Color(img).enhance(1.12)
    img = ImageEnhance.Sharpness(img).enhance(1.15)
    return img


def add_vertical_gradient(img, top_alpha=70, bottom_alpha=195, color=(12, 18, 28)):
    """Overlay a smooth top + bottom darkening gradient for crisp text contrast."""
    w, h = img.size
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = overlay.load()
    r, g, b = color
    for y in range(h):
        t = y / max(1, h - 1)
        if t < 0.28:
            # Top subtle shade
            a = int(top_alpha * (1.0 - t / 0.28) ** 1.4)
        elif t > 0.45:
            # Bottom smooth dark fade
            u = (t - 0.45) / 0.55
            a = int(bottom_alpha * (u ** 1.45))
        else:
            a = 0
        for x in range(w):
            px[x, y] = (r, g, b, a)
    return Image.alpha_composite(img.convert("RGBA"), overlay)


def draw_nfc_waves(draw, cx, cy, scale=1.0, color=GOLD, width=4):
    """Draw a clean contactless NFC waves icon."""
    for i, radius in enumerate([10, 19, 28]):
        r = int(radius * scale)
        bbox = [cx - r, cy - r, cx + r, cy + r]
        draw.arc(bbox, start=-50, end=50, fill=color, width=max(2, int(width * scale)))
    # Tiny dot on left
    dot_r = max(2, int(3.2 * scale))
    draw.ellipse([cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r], fill=color)


def draw_monogram_badge(size):
    """Create a refined circular-safe badge logo for Apple/Google Wallet."""
    img = Image.new("RGBA", (size, size), BG_NAVY + (255,))
    draw = ImageDraw.Draw(img)

    # Subtle radial glow behind center
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    for step in range(18, 0, -1):
        r = int(size * 0.46 * (step / 18))
        alpha = int(10 * (1 - step / 19) + 4)
        gdraw.ellipse([size // 2 - r, size // 2 - r, size // 2 + r, size // 2 + r],
                      fill=(242, 198, 109, alpha))
    img = Image.alpha_composite(img, glow)
    draw = ImageDraw.Draw(img)

    # Double gold concentric rings
    pad1 = int(size * 0.09)
    pad2 = int(size * 0.13)
    draw.ellipse([pad1, pad1, size - pad1, size - pad1], outline=GOLD, width=max(2, int(size * 0.018)))
    draw.ellipse([pad2, pad2, size - pad2, size - pad2], outline=GOLD_DIM, width=max(1, int(size * 0.008)))

    # Monogram "TB"
    f_mono = load_font(FONT_SERIF_BOLD, int(size * 0.34))
    text = "TB"
    tb = draw.textbbox((0, 0), text, font=f_mono)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    draw.text(((size - tw) / 2 - tb[0], size * 0.44 - th / 2 - tb[1]), text, font=f_mono, fill=CREAM)

    # Small "TORINO" subtitle
    if size >= 120:
        f_sub = load_font(FONT_SANS_BOLD, max(10, int(size * 0.072)))
        sub = "T O R I N O"
        sb = draw.textbbox((0, 0), sub, font=f_sub)
        sw, sh = sb[2] - sb[0], sb[3] - sb[1]
        draw.text(((size - sw) / 2 - sb[0], size * 0.69 - sh / 2 - sb[1]), sub, font=f_sub, fill=GOLD)

    return img


def draw_wallet_logo_wide(w, h):
    """Apple Wallet top-left logo image (max 160x50 @1x -> 480x150 @3x)."""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Small circular emblem on left
    badge_s = int(h * 0.78)
    badge = draw_monogram_badge(badge_s)
    # Mask badge to circle
    mask = Image.new("L", (badge_s, badge_s), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, badge_s - 1, badge_s - 1], fill=255)
    img.paste(badge, (0, (h - badge_s) // 2), mask)

    # Text to right
    tx = badge_s + int(h * 0.24)
    f_main = load_font(FONT_SERIF_BOLD, int(h * 0.34))
    f_sub = load_font(FONT_SANS_BOLD, int(h * 0.17))
    draw.text((tx, int(h * 0.17)), "TURKISH BAR", font=f_main, fill=CREAM)
    draw.text((tx, int(h * 0.60)), "TORINO · VIP CLUB", font=f_sub, fill=GOLD)
    return img


def draw_stamp_overlay(base_rgba, filled=3, total=5):
    """Draw 5 sleek circular drink-stamp slots along the bottom of the Wallet strip."""
    w, h = base_rgba.size
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Translucent pill bar at bottom
    bar_h = int(h * 0.34)
    bar_y = h - bar_h - int(h * 0.05)
    bar_x = int(w * 0.04)
    bar_w = w - 2 * bar_x
    draw.rounded_rectangle(
        [bar_x, bar_y, bar_x + bar_w, bar_y + bar_h],
        radius=bar_h // 2,
        fill=(12, 18, 28, 215),
        outline=(242, 198, 109, 155),
        width=max(2, int(h * 0.006)),
    )

    # 5 stamp circles
    slot_area_x = bar_x + int(bar_w * 0.04)
    slot_area_w = int(bar_w * 0.62)
    spacing = slot_area_w / total
    r = int(bar_h * 0.33)
    cy = bar_y + bar_h // 2

    f_num = load_font(FONT_SANS_BOLD, int(r * 1.0))
    for i in range(total):
        cx = int(slot_area_x + spacing * (i + 0.5))
        if i < filled:
            draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GOLD + (255,))
            pts = [
                (cx - int(r * 0.42), cy + int(r * 0.02)),
                (cx - int(r * 0.10), cy + int(r * 0.34)),
                (cx + int(r * 0.44), cy - int(r * 0.32)),
            ]
            draw.line(pts, fill=BG_NAVY + (255,), width=max(3, int(r * 0.22)), joint="curve")
        else:
            draw.ellipse([cx - r, cy - r, cx + r, cy + r],
                         fill=(28, 39, 58, 220),
                         outline=(242, 198, 109, 175),
                         width=max(2, int(r * 0.10)))
            lbl = "★" if i == total - 1 else str(i + 1)
            bb = draw.textbbox((0, 0), lbl, font=f_num)
            lw, lh = bb[2] - bb[0], bb[3] - bb[1]
            draw.text((cx - lw / 2 - bb[0], cy - lh / 2 - bb[1]), lbl,
                      font=f_num, fill=(GOLD if i == total - 1 else MUTED) + (255,))

    # Right side callout text
    rx = slot_area_x + slot_area_w + int(bar_w * 0.03)
    f_top = load_font(FONT_SANS_BOLD, int(bar_h * 0.24))
    f_bot = load_font(FONT_SANS, int(bar_h * 0.18))
    draw.text((rx, bar_y + int(bar_h * 0.21)), f"{filled} / {total} DRINK", font=f_top, fill=CREAM + (255,))
    draw.text((rx, bar_y + int(bar_h * 0.54)), "6° DRINK GRATIS", font=f_bot, fill=GOLD + (255,))
    return Image.alpha_composite(base_rgba, overlay)


def build_print_front(bar_photo):
    """Create 1011x638 (CR80 300 DPI) front NFC VIP card featuring the Turkish Bar night photo."""
    W, H = 1011, 638
    base = cover_crop(bar_photo, W, H, focus_y=0.36)
    base = enhance_bar_photo(base)

    # Rich vignette / bottom dark band for luxury contrast while keeping kiosk bright & clear
    img = add_vertical_gradient(base, top_alpha=110, bottom_alpha=230, color=(11, 16, 26))
    draw = ImageDraw.Draw(img)

    # Refined double hairline gold border inset
    m = 26
    draw.rounded_rectangle([m, m, W - m, H - m], radius=24, outline=(242, 198, 109, 170), width=2)

    # Top-left pill badge
    pill_x, pill_y = 52, 48
    f_pill = load_font(FONT_SANS_BOLD, 20)
    pill_text = "VIP LOYALTY CARD"
    pb = draw.textbbox((0, 0), pill_text, font=f_pill)
    pw = (pb[2] - pb[0]) + 34
    ph = 38
    draw.rounded_rectangle([pill_x, pill_y, pill_x + pw, pill_y + ph],
                           radius=19, fill=(15, 22, 34, 210), outline=GOLD, width=2)
    draw.text((pill_x + 17, pill_y + 8), pill_text, font=f_pill, fill=GOLD)

    # Top-right contactless NFC symbol
    draw_nfc_waves(draw, W - 78, 67, scale=1.05, color=GOLD, width=4)

    # Bottom typography block
    f_title = load_font(FONT_SERIF_BOLD, 54)
    f_sub = load_font(FONT_SANS_BOLD, 22)
    f_loc = load_font(FONT_SANS, 20)

    draw.text((54, H - 154), "TURKISH BAR", font=f_title, fill=CREAM)
    draw.text((56, H - 88), "TORINO  ·  PARCO BRACCINI", font=f_sub, fill=GOLD)
    draw.text((56, H - 56), "Via Osasco, 21a  ·  Tutti i giorni 08:00 – 22:00", font=f_loc, fill=(224, 230, 238))

    # Bottom-right reward seal (auto-sized with clean padding)
    f_r1 = load_font(FONT_SANS_BOLD, 21)
    f_r2 = load_font(FONT_SANS, 17)
    r1_txt = "5 DRINK = 1 GRATIS"
    r2_txt = "Club Aperitivo & Caffè"
    b1 = draw.textbbox((0, 0), r1_txt, font=f_r1)
    b2 = draw.textbbox((0, 0), r2_txt, font=f_r2)
    box_w = max(b1[2] - b1[0], b2[2] - b2[0]) + 44
    rx, ry = W - 52 - box_w, H - 122
    seal_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(seal_layer)
    sdraw.rounded_rectangle([rx, ry, W - 52, H - 48], radius=16,
                            fill=(15, 22, 34, 225), outline=GOLD + (255,), width=2)
    sdraw.text((rx + 22, ry + 13), r1_txt, font=f_r1, fill=GOLD + (255,))
    sdraw.text((rx + 22, ry + 42), r2_txt, font=f_r2, fill=CREAM + (255,))
    img = Image.alpha_composite(img, seal_layer)

    return img.convert("RGB")


def build_print_back():
    """Create 1011x638 (CR80 300 DPI) back of the NFC VIP card."""
    W, H = 1011, 638
    img = Image.new("RGBA", (W, H), BG_NAVY + (255,))
    draw = ImageDraw.Draw(img)

    # Soft golden corner glow
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    for step in range(20, 0, -1):
        r = int(280 * (step / 20))
        gdraw.ellipse([W - r, -r, W + r, r], fill=(242, 198, 109, 5))
        gdraw.ellipse([-r, H - r, r, H + r], fill=(242, 198, 109, 4))
    img = Image.alpha_composite(img, glow)
    draw = ImageDraw.Draw(img)

    # Outer gold hairline border
    m = 26
    draw.rounded_rectangle([m, m, W - m, H - m], radius=24, outline=(242, 198, 109, 150), width=2)

    # Left side: large clear NFC Tap target
    cx, cy = 235, H // 2 - 10
    for r, a in [(136, 45), (104, 85), (72, 150)]:
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(242, 198, 109, a), width=2)
    draw.ellipse([cx - 54, cy - 54, cx + 54, cy + 54], fill=(26, 37, 54, 255), outline=GOLD, width=3)
    draw_nfc_waves(draw, cx - 10, cy, scale=1.15, color=GOLD, width=4)

    f_tap = load_font(FONT_SANS_BOLD, 20)
    f_tap_sub = load_font(FONT_SANS, 17)
    t1 = "TOCCA QUI CON IL TELEFONO"
    tb = draw.textbbox((0, 0), t1, font=f_tap)
    draw.text((cx - (tb[2] - tb[0]) / 2, cy + 162), t1, font=f_tap, fill=GOLD)
    t2 = "Tap phone here · Nessuna app"
    tb2 = draw.textbbox((0, 0), t2, font=f_tap_sub)
    draw.text((cx - (tb2[2] - tb2[0]) / 2, cy + 195), t2, font=f_tap_sub, fill=MUTED)

    # Vertical gold divider
    draw.line([(450, 76), (450, H - 76)], fill=(242, 198, 109, 80), width=2)

    # Right side: Simple steps & bar details
    rx = 492
    f_head = load_font(FONT_SERIF_BOLD, 34)
    f_tag = load_font(FONT_SANS_BOLD, 19)
    f_step = load_font(FONT_SANS_BOLD, 22)
    f_desc = load_font(FONT_SANS, 19)

    draw.text((rx, 74), "CLUB APERITIVO", font=f_head, fill=CREAM)
    draw.text((rx, 120), "TURKISH BAR TORINO", font=f_tag, fill=GOLD)

    steps = [
        ("1. Tocca la card", "Accedi subito al Club e al Menu"),
        ("2. Raccogli 5 timbri", "Caffè, tè turco, birre, spritz o cocktail"),
        ("3. 6° drink gratis!", "Più avvisi esclusivi per l'Happy Hour"),
    ]
    sy = 188
    for title, desc in steps:
        draw.text((rx, sy), title, font=f_step, fill=CREAM)
        draw.text((rx, sy + 30), desc, font=f_desc, fill=MUTED)
        sy += 88

    # Footer info
    draw.line([(rx, H - 122), (W - 60, H - 122)], fill=(242, 198, 109, 60), width=1)
    f_foot = load_font(FONT_SANS, 18)
    f_url = load_font(FONT_SANS_BOLD, 20)
    draw.text((rx, H - 104), "Via Osasco, 21a (Parco Braccini) · Torino", font=f_foot, fill=CREAM)
    draw.text((rx, H - 74), "turkishbartorino.it  ·  +39 391 493 0306", font=f_url, fill=GOLD)

    return img.convert("RGB")


def main():
    bar_night = Image.open(SRC_NIGHT).convert("RGB")
    bar_day = Image.open(SRC_DAY).convert("RGB")

    # 1. Apple Wallet Strip Images (storeCard: 375x144 @1x, 750x288 @2x, 1125x432 @3x)
    # Focus near top (0.09) so the glowing "Turkish Bar" sign is completely unclipped + fairy lights shine!
    strip_3x_clean = add_vertical_gradient(
        enhance_bar_photo(cover_crop(bar_night, 1125, 432, focus_y=0.09)),
        top_alpha=25, bottom_alpha=125
    )
    strip_3x_stamped = draw_stamp_overlay(strip_3x_clean, filled=3, total=5)

    for suffix, (w, h) in [("@3x", (1125, 432)), ("@2x", (750, 288)), ("", (375, 144))]:
        strip_3x_clean.resize((w, h), Image.Resampling.LANCZOS).convert("RGB").save(
            os.path.join(WALLET_DIR, f"strip-clean{suffix}.png"), optimize=True
        )
        strip_3x_stamped.resize((w, h), Image.Resampling.LANCZOS).convert("RGB").save(
            os.path.join(WALLET_DIR, f"strip{suffix}.png"), optimize=True
        )

    # 2. Apple Wallet Icons (29x29 @1x, 58x58 @2x, 87x87 @3x) & Wide Logos (160x50 @1x, 320x100 @2x, 480x150 @3x)
    badge_big = draw_monogram_badge(660)
    badge_big.save(os.path.join(WALLET_DIR, "logo-google-wallet.png"), optimize=True)
    for suffix, s in [("@3x", 87), ("@2x", 58), ("", 29)]:
        badge_big.resize((s, s), Image.Resampling.LANCZOS).save(
            os.path.join(WALLET_DIR, f"icon{suffix}.png"), optimize=True
        )

    logo_3x = draw_wallet_logo_wide(480, 150)
    for suffix, (w, h) in [("@3x", (480, 150)), ("@2x", (320, 100)), ("", (160, 50))]:
        logo_3x.resize((w, h), Image.Resampling.LANCZOS).save(
            os.path.join(WALLET_DIR, f"logo{suffix}.png"), optimize=True
        )

    # 3. Google Wallet Hero Image (1032x336 recommended)
    hero_gw = add_vertical_gradient(
        enhance_bar_photo(cover_crop(bar_night, 1032, 336, focus_y=0.09)),
        top_alpha=20, bottom_alpha=105
    ).convert("RGB")
    hero_gw.save(os.path.join(WALLET_DIR, "hero-google-wallet.png"), optimize=True)

    # 4. Print-ready CR80 NFC VIP Card (Front & Back, 1011x638 @ 300 DPI)
    front_card = build_print_front(bar_night)
    back_card = build_print_back()
    front_card.save(os.path.join(PRINT_DIR, "turkish-bar-nfc-front.png"), dpi=(300, 300), optimize=True)
    back_card.save(os.path.join(PRINT_DIR, "turkish-bar-nfc-back.png"), dpi=(300, 300), optimize=True)

    # 5. Web assets for interactive preview & 3-button NFC page
    cover_crop(bar_night, 1200, 720, focus_y=0.25).save(
        os.path.join(WEB_DIR, "turkish-bar-night.jpg"), quality=88, optimize=True
    )
    cover_crop(bar_day, 1200, 720, focus_y=0.25).save(
        os.path.join(WEB_DIR, "turkish-bar-day.jpg"), quality=88, optimize=True
    )
    badge_big.resize((256, 256), Image.Resampling.LANCZOS).save(
        os.path.join(WEB_DIR, "badge.png"), optimize=True
    )

    print("Generated all Turkish Bar Torino loyalty assets successfully!")


if __name__ == "__main__":
    main()
