"""Make small AVIF copies of the photos in public/foto so phones download less.

Run after adding or replacing a photo:  python3 tools/photos.py
Needs Python 3 with Pillow 11.2 or newer (pip install pillow).
For each photo.jpg it writes photo-480.avif, photo-800.avif and photo-1200.avif
(never wider than the original). The build finds them on its own and lets each
browser pick the right size; the original JPEG stays as the fallback.
"""
from pathlib import Path
from PIL import Image, ImageOps

FOTO = Path(__file__).resolve().parent.parent / "public" / "foto"
WIDTHS = (480, 800, 1200)
QUALITY = 50  # AVIF quality: 50 looks clean on photos and keeps files small

for src in sorted(FOTO.glob("*.jpg")):
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        for w in WIDTHS:
            if w > im.width:
                continue
            out = FOTO / f"{src.stem}-{w}.avif"
            h = round(im.height * w / im.width)
            im.resize((w, h), Image.LANCZOS).save(out, "AVIF", quality=QUALITY, speed=4)
            print(f"{out.name}: {out.stat().st_size // 1024} KB")
