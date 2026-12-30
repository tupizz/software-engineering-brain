#!/usr/bin/env python3
"""
Zero-cost local ink-to-RGBA layer splitter for hand-drawn sketchnote plates on
uniform warm-white drafting paper (#faf9f4).

Converts paper background cleanly into true alpha transparency (preserving
colored marker fills inside closed objects via flood-fill from image borders!),
then crops/masks requested spatial regions (polygons or bounding boxes) into
exact full-canvas 1344x756 transparent RGBA PNG layers ready for HyperFrames.
"""

import json
import os
import sys
from collections import deque
from PIL import Image, ImageDraw, ImageFilter


def paper_to_rgba(img_path: str, bg_threshold: int = 24) -> Image.Image:
    """
    Flood-fill from the outer border through warm-white paper pixels so paper
    OUTSIDE objects becomes 100% transparent, while white paper INSIDE closed
    drawn objects (notebook pages, cards, trays, laptop screen, vans) stays
    opaque warm-white! Anti-aliases edge halo pixels smoothly.
    """
    im = Image.open(img_path).convert("RGB")
    w, h = im.size
    px = im.load()

    # Sample background paper RGB from the 4 corners
    corners = [px[4, 4], px[w - 5, 4], px[4, h - 5], px[w - 5, h - 5]]
    bg_r = sum(c[0] for c in corners) // 4
    bg_g = sum(c[1] for c in corners) // 4
    bg_b = sum(c[2] for c in corners) // 4

    def is_paper(r, g, b, thresh=bg_threshold):
        return (
            abs(r - bg_r) <= thresh
            and abs(g - bg_g) <= thresh
            and abs(b - bg_b) <= thresh
        )

    # BFS flood-fill from all 4 borders to identify exterior paper pixels
    ext = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_paper(*px[x, y]):
                idx = y * w + x
                if not ext[idx]:
                    ext[idx] = 1
                    q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if is_paper(*px[x, y]):
                idx = y * w + x
                if not ext[idx]:
                    ext[idx] = 1
                    q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if not ext[nidx] and is_paper(*px[nx, ny]):
                    ext[nidx] = 1
                    q.append((nx, ny))

    # Build alpha channel: exterior paper = 0, interior objects = 255,
    # soft feather on 1-pixel anti-aliased fringe adjacent to exterior paper
    rgba = im.convert("RGBA")
    out = rgba.load()
    for y in range(h):
        row_off = y * w
        for x in range(w):
            if ext[row_off + x]:
                r, g, b, _ = out[x, y]
                out[x, y] = (r, g, b, 0)
            else:
                # Check if touching exterior paper for clean alpha anti-aliasing
                touch = False
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and ext[ny * w + nx]:
                        touch = True
                        break
                if touch:
                    r, g, b, _ = out[x, y]
                    dist = max(abs(r - bg_r), abs(g - bg_g), abs(b - bg_b))
                    if dist < 52:
                        alpha = int(min(255, max(0, (dist - 12) * 255 / 40)))
                        out[x, y] = (r, g, b, alpha)
    return rgba


def extract_layers(img_path: str, out_dir: str, regions: list, bg_threshold: int = 24):
    os.makedirs(out_dir, exist_ok=True)
    full_rgba = paper_to_rgba(img_path, bg_threshold=bg_threshold)
    w, h = full_rgba.size

    # Also save full transparent plate for reference
    results = []
    for region in regions:
        name = region["name"]
        mask = Image.new("L", (w, h), 0)
        draw = ImageDraw.Draw(mask)
        if "boxes" in region:
            for b in region["boxes"]:
                x0, y0, x1, y1 = [int(round(v)) for v in (b[0] * w, b[1] * h, b[2] * w, b[3] * h)]
                draw.rectangle([x0, y0, x1, y1], fill=255)
        if "poly" in region:
            pts = [(int(round(p[0] * w)), int(round(p[1] * h))) for p in region["poly"]]
            draw.polygon(pts, fill=255)
        if "excludeBoxes" in region:
            for b in region["excludeBoxes"]:
                x0, y0, x1, y1 = [int(round(v)) for v in (b[0] * w, b[1] * h, b[2] * w, b[3] * h)]
                draw.rectangle([x0, y0, x1, y1], fill=0)

        # Apply mask to alpha channel
        layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        layer.paste(full_rgba, (0, 0), mask)
        out_path = os.path.join(out_dir, f"{name}.png")
        layer.save(out_path, optimize=True)

        # Compute non-transparent bbox & stats
        bbox = layer.getbbox()
        results.append({"name": name, "path": out_path, "bbox": bbox})
        print(f"  [layer] {name}.png -> bbox={bbox}")

    # Create a quick visual contact sheet on light checkerboard to verify zero clipping!
    n = len(results)
    cols = 2 if n > 1 else 1
    rows = (n + cols - 1) // cols
    tw, th = 672, 378
    sheet = Image.new("RGB", (tw * cols, th * rows), (236, 239, 244))
    for i, r in enumerate(results):
        tile = Image.new("RGBA", (tw, th), (242, 244, 248, 255))
        tdraw = ImageDraw.Draw(tile)
        for yy in range(0, th, 20):
            for xx in range(0, tw, 20):
                if ((xx // 20) + (yy // 20)) % 2 == 0:
                    tdraw.rectangle([xx, yy, xx + 20, yy + 20], fill=(250, 249, 245, 255))
        im_l = Image.open(r["path"]).convert("RGBA").resize((tw, th), Image.Resampling.LANCZOS)
        tile.alpha_composite(im_l)
        tdraw.rectangle([8, 8, 260, 38], fill=(24, 24, 27, 210))
        tdraw.text((16, 16), r["name"], fill=(255, 255, 255, 255))
        sheet.paste(tile.convert("RGB"), ((i % cols) * tw, (i // cols) * th))
    sheet_path = os.path.join(out_dir, "_proof.jpg")
    sheet.save(sheet_path, quality=90)
    return sheet_path


if __name__ == "__main__":
    cfg_path = sys.argv[1]
    cfg = json.load(open(cfg_path, "r", encoding="utf-8"))
    for job in cfg["jobs"]:
        print(f"\n=== Splitting {job['src']} ===")
        sp = extract_layers(job["src"], job["outDir"], job["regions"], job.get("bgThreshold", 24))
        print(f"  proof -> {sp}")
