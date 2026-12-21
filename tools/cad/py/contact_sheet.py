"""Lay labelled images on one titled sheet, with Pillow from the CAD environment.

Usage: contact_sheet.py <job.json>

job: {title, subtitle, columns, cell: [w, h], out, images: [{file, label}]}

Each image is scaled to fit its cell, keeping its proportions, with its label under it.
Prints {sheet: out}.
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

PAPER = (255, 255, 255)
INK = (20, 20, 20)
GREY = (110, 110, 110)
RULE = (200, 200, 200)


def font(size):
    return ImageFont.load_default(size=size)


def main():
    with open(sys.argv[1]) as f:
        job = json.load(f)
    cw, ch = job["cell"]
    cols = job["columns"]
    items = job["images"]
    if not items:
        raise SystemExit("contact_sheet.py: no images to lay out")
    pad, label_h, head_h = 16, 34, 90
    rows = (len(items) + cols - 1) // cols
    width = cols * (cw + 2 * pad)
    height = head_h + rows * (ch + label_h + 2 * pad)
    sheet = Image.new("RGB", (width, height), PAPER)
    draw = ImageDraw.Draw(sheet)
    draw.text((2 * pad, 30), job["title"], fill=INK, font=font(30), anchor="lm")
    draw.text((2 * pad, 66), job["subtitle"], fill=GREY, font=font(20), anchor="lm")
    for i, item in enumerate(items):
        img = Image.open(item["file"]).convert("RGB")
        img.thumbnail((cw, ch))
        col, row = i % cols, i // cols
        x = col * (cw + 2 * pad) + pad
        y = head_h + row * (ch + label_h + 2 * pad) + pad
        draw.rectangle([x - 1, y - 1, x + cw, y + ch], outline=RULE)
        sheet.paste(img, (x + (cw - img.width) // 2, y + (ch - img.height) // 2))
        draw.text((x + cw // 2, y + ch + label_h // 2 + 4), item["label"], fill=INK, font=font(20), anchor="mm")
    sheet.save(job["out"])
    print(json.dumps({"sheet": job["out"]}))


main()
