"""Generate a crisp 8-bit greyscale pixel portrait from Alex's studio headshot.

Outputs a clean integer-upscaled pixel-art PNG at public/alex-pixel-avatar.png
harmonised with the dark charcoal canvas (#0f1115).
"""

from pathlib import Path
from PIL import Image, ImageEnhance, ImageOps

WORKSPACE_ROOT = Path(__file__).resolve().parents[3]
SRC_PATH = WORKSPACE_ROOT / "Knowledge" / "Headshot Alex Fatuliaj.png"
OUT_PATH = Path(__file__).resolve().parents[1] / "public" / "alex-pixel-avatar.png"

GRID_SIZE = 44
OUTPUT_SIZE = 352  # Exact 8x integer upscale for razor-sharp pixel edges

# 9-level strictly monotonic monochrome charcoal-to-silver ramp (never pure #000 or #fff)
PALETTE = [
    (18, 20, 25),    # #121419
    (32, 36, 43),    # #20242b
    (48, 53, 63),    # #30353f
    (68, 74, 86),    # #444a56
    (92, 99, 113),   # #5c6371
    (116, 124, 139), # #747c8b
    (142, 150, 165), # #8e96a5
    (168, 176, 190), # #a8b0be
    (194, 201, 212), # #c2c9d4
]


def build_pixel_avatar(src: Path = SRC_PATH, dst: Path = OUT_PATH) -> Path:
    if not src.exists():
        raise FileNotFoundError(f"Source headshot not found: {src}")

    img = Image.open(src).convert("RGB")
    w, h = img.size

    # Crop tightly around head & collar so eyes, brows, hair, and beard read crisply
    side = int(min(w, h) * 0.78)
    left = (w - side) // 2
    top = int(h * 0.08)
    crop = img.crop((left, top, left + side, min(h, top + side)))

    # Convert to greyscale and enhance definition cleanly
    gray = ImageOps.grayscale(crop)
    gray = ImageEnhance.Contrast(gray).enhance(1.16)
    gray = ImageEnhance.Sharpness(gray).enhance(1.25)

    small = gray.resize((GRID_SIZE, GRID_SIZE), Image.Resampling.LANCZOS)

    out_small = Image.new("RGB", (GRID_SIZE, GRID_SIZE))
    src_px = small.load()
    dst_px = out_small.load()
    levels = len(PALETTE) - 1

    # Strictly monotonic quantisation (zero anti-aliasing halo around hair or shoulders)
    for y in range(GRID_SIZE):
        for x in range(GRID_SIZE):
            lum = src_px[x, y] / 255.0
            norm = max(0.0, min(1.0, (lum - 0.04) / 0.88))
            idx = int(round(norm * levels))
            idx = max(0, min(levels, idx))
            dst_px[x, y] = PALETTE[idx]

    final_img = out_small.resize((OUTPUT_SIZE, OUTPUT_SIZE), Image.Resampling.NEAREST)
    dst.parent.mkdir(parents=True, exist_ok=True)
    final_img.save(dst, format="PNG", optimize=True)
    return dst


if __name__ == "__main__":
    output = build_pixel_avatar()
    print(f"Generated 8-bit greyscale portrait: {output}")
