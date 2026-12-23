"""Puts the demo's frames (node store/shots/run.js demo) together: python store/shots/gif.py <frames folder>"""
import json, pathlib, sys
from PIL import Image

src = pathlib.Path(sys.argv[1])
out = pathlib.Path(__file__).resolve().parents[2] / 'assets' / 'demo.gif'
meta = json.loads((src / 'frames.json').read_text())
size = (960, 638)
frames = [Image.open(src / f).convert('RGB').resize(size, Image.LANCZOS) for f, _ in meta]
# One palette for all frames, from a few that differ the most, so that still parts stay byte for byte the same.
picks = [frames[i] for i in (0, len(frames) // 2, -3, -2, -1)]
sheet = Image.new('RGB', (size[0], size[1] * len(picks)))
for i, p in enumerate(picks):
    sheet.paste(p, (0, i * size[1]))
# (plus the interface's own colours, exactly: small spots of colour would lose out)
OWN = ['3ea6ff', 'ffb74d', 'ffd59a', '64b5f6', '2ecc71', 'ff3b4e', 'ff8983', 'ffffff', 'f1f1f1', '0f0f0f', 'a9b1d6', '8790b8', '8ee6b0', 'ffd27a', 'aaaaaa', '1c1c1c', 'cccccc', '7f7f7f', '1f5380', '806b4d']
colours = sheet.quantize(230, method=Image.Quantize.MEDIANCUT).getpalette()[:230 * 3] + [int(c[i:i + 2], 16) for c in OWN for i in (0, 2, 4)]
palette = Image.new('P', (1, 1))
palette.putpalette(colours + colours[:3] * (256 - len(colours) // 3))
frames = [f.quantize(palette=palette, dither=Image.Dither.NONE) for f in frames]
frames[0].save(out, save_all=True, append_images=frames[1:], duration=[ms for _, ms in meta], loop=0, optimize=False, disposal=1)
print(out, round(out.stat().st_size / 1024), 'KB,', len(frames), 'frames')
