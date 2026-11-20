#!/usr/bin/env python3
"""Build a contact sheet HTML of all emotions and render to PNG."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import subprocess
from emotions import EMOTIONS, GROUPS

ROOT = "/Users/harits/Downloads/lira_maskot_work/out"
SVG = os.path.join(ROOT, "svg")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

CELL_W = 210
COLS = 6


def sheet(groups, out_html, title="LIRA — Emotion Sheet"):
    rows = []
    for gname, keys in groups:
        cells = []
        for k in keys:
            p = EMOTIONS[k]
            cells.append(
                f'<div class="cell"><div class="art">'
                f'<img src="svg/lira-{k}.svg"></div>'
                f'<div class="lbl">{p["label"]}</div>'
                f'<div class="sub">{k}</div></div>'
            )
        rows.append(f'<div class="group"><h2>{gname}</h2>'
                    f'<div class="grid">{"".join(cells)}</div></div>')

    html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Newsreader:wght@600&family=Plus+Jakarta+Sans:wght@400;600&display=swap');
*{{box-sizing:border-box;}}
body{{margin:0;padding:44px;background:#F4EFE6;
  font-family:'Plus Jakarta Sans',sans-serif;color:#2D2A26;}}
h1{{font-family:'Newsreader',serif;font-size:34px;margin:0 0 6px;}}
.tag{{font-size:14px;color:#5C564E;margin-bottom:32px;}}
h2{{font-family:'Newsreader',serif;font-size:20px;margin:34px 0 14px;
  padding-bottom:6px;border-bottom:2px solid #2D2A26;}}
.grid{{display:grid;grid-template-columns:repeat({COLS},{CELL_W}px);gap:16px;}}
.cell{{background:#FAF8F3;border:2px solid #2D2A26;border-radius:16px;
  box-shadow:3px 3px 0 #2D2A26;padding:10px 8px 12px;text-align:center;}}
.art{{height:150px;display:flex;align-items:center;justify-content:center;}}
.art img{{max-height:150px;max-width:100%;}}
.lbl{{font-weight:600;font-size:13px;margin-top:6px;}}
.sub{{font-size:11px;color:#5C564E;}}
</style></head><body>
<h1>{title}</h1>
<div class="tag">Warm Editorial &amp; Soft Neo-Brutalism · 23 states · A Little Light Along the Way.</div>
{''.join(rows)}
</body></html>"""
    open(out_html, "w").write(html)
    return out_html


def shoot(html, png, w, h):
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    "--force-device-scale-factor=2",
                    f"--screenshot={png}", f"--window-size={w},{h}",
                    "file://" + html],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return png


if __name__ == "__main__":
    h = sheet(GROUPS, os.path.join(ROOT, "sheet.html"))
    print(shoot(h, os.path.join(ROOT, "sheet.png"), 1480, 2100))
