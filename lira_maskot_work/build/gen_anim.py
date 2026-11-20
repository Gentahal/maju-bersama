#!/usr/bin/env python3
"""Generate animated SVGs + GIFs + APNG for LIRA."""
import os, sys, subprocess, tempfile, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lira_v2 as L
import animate as A
from emotions import EMOTIONS, ORDER

ROOT = "/Users/harits/Downloads/lira_maskot_work/out"
SVG = os.path.join(ROOT, "svg")
ANIM = os.path.join(ROOT, "animated")
GIF = os.path.join(ROOT, "gif")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
VB_W, VB_H = 240, 270


def build_animated(key, preset=None, bg=None):
    p = EMOTIONS[key]
    kw = {k: v for k, v in p.items() if k not in ("label", "en", "id")}
    uid = "lira-" + key
    kw["uid"] = uid
    kw["aria"] = f"Lira — {p['label']}"
    svg = L.render(**kw)
    return A.apply(svg, preset or A.EMOTION_PRESET.get(key, "idle"), uid=uid)


def svg_to_frames(svg, outdir, scale=2.4, n=1):
    """Render the animated SVG to a single PNG (Chrome captures first frame)."""
    os.makedirs(outdir, exist_ok=True)
    s = svg.replace('width="240" height="270"', 'width="100%" height="100%"', 1)
    html = ("<!doctype html><html><head><meta charset='utf-8'><style>"
            "html,body{margin:0;padding:0;background:transparent;}"
            "svg{display:block;width:100%;height:100%;}"
            "</style></head><body>%s</body></html>" % s)
    tmp = tempfile.NamedTemporaryFile("w", suffix=".html", delete=False)
    tmp.write(html); tmp.close()
    png = os.path.join(outdir, "f.png")
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    "--force-device-scale-factor=1",
                    "--default-background-color=00000000",
                    f"--screenshot={png}",
                    f"--window-size={int(VB_W*scale)},{int(VB_H*scale)}",
                    "file://" + tmp.name],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.unlink(tmp.name)
    return png


def main():
    for d in (ANIM, GIF):
        os.makedirs(d, exist_ok=True)
    for k in ORDER:
        svg = build_animated(k)
        open(os.path.join(ANIM, f"lira-{k}.svg"), "w").write(svg)
    print("animated svgs:", len(ORDER))


if __name__ == "__main__":
    main()
