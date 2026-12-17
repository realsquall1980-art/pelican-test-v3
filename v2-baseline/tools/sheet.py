#!/usr/bin/env python3
# 接触表拼图：sheet.py <帧目录> <帧数> <列数> <格宽> <标签用|分隔> <输出jpg>
import sys
from PIL import Image, ImageDraw

tmp, n, cols, cell, labels, out = sys.argv[1:7]
n, cols, cell = int(n), int(cols), int(cell)
labels = labels.split('|')
header = 34
rows = (n + cols - 1) // cols
W, H = cols * cell, rows * (cell + header) + header
sheet = Image.new('RGB', (W, H), (17, 17, 17))
dr = ImageDraw.Draw(sheet)
try:
    from PIL import ImageFont
    font = None
    for fp in ['/System/Library/Fonts/PingFang.ttc',
               '/System/Library/Fonts/STHeiti Medium.ttc',
               '/System/Library/Fonts/Hiragino Sans GB.ttc',
               '/System/Library/Fonts/Menlo.ttc']:
        try:
            font = ImageFont.truetype(fp, 17)
            break
        except Exception:
            continue
except Exception:
    font = None
for i in range(n):
    im = Image.open(f'{tmp}/s{i:02d}.jpg').convert('RGB').resize((cell, cell))
    x, y = (i % cols) * cell, header + (i // cols) * (cell + header)
    sheet.paste(im, (x, y))
    dr.rectangle([x, y - header, x + cell, y], fill=(14, 14, 14))
    dr.text((x + 8, y - header + 8), labels[i], fill=(255, 217, 122), font=font)
sheet.save(out, quality=90)
print(out)
