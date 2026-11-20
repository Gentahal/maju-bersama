#!/usr/bin/env python3
"""Export PNG raster sets (1x/2x/3x/512) for all states + icons."""
import os, sys, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

ROOT = "/Users/harits/Downloads/lira_maskot_work/out"
SVG = os.path.join(ROOT, "svg")
ICON = os.path.join(ROOT, "icons")
PNG = os.path.join(ROOT, "png")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
VB_W, VB_H = 240, 270


def shoot(svg_text, out, w, h, bg=None):
    s = svg_text.replace('width="240" height="270"', 'width="100%" height="100%"', 1)
    html = ("<!doctype html><html><head><meta charset='utf-8'><style>"
            "html,body{margin:0;padding:0;background:%s;}"
            "svg{display:block;width:100%%;height:100%%;}"
            "</style></head><body>%s</body></html>" % (bg or "transparent", s))
    t = tempfile.NamedTemporaryFile("w", suffix=".html", delete=False)
    t.write(html); t.close()
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    "--force-device-scale-factor=1",
                    "--default-background-color=00000000",
                    f"--screenshot={out}", f"--window-size={w},{h}",
                    "file://" + t.name],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.unlink(t.name)
    return out


def main():
    from emotions import ORDER
    for sub in ("1x", "2x", "3x"):
        os.makedirs(os.path.join(PNG, sub), exist_ok=True)
    for k in ORDER:
        svg = open(os.path.join(SVG, f"lira-{k}.svg")).read()
        for sub, sc in (("1x", 1), ("2x", 2), ("3x", 3)):
            shoot(svg, os.path.join(PNG, sub, f"lira-{k}.png"),
                  int(VB_W * sc), int(VB_H * sc))
    # icons at 512 + 192 + 180
    for name in ("lira-icon", "lira-icon-mono", "lira-icon-round"):
        svg = open(os.path.join(ICON, name + ".svg")).read()
        for px in (512, 192, 180, 32):
            shoot(svg.replace('width="64" height="64"', 'width="100%" height="100%"', 1),
                  os.path.join(ICON, f"{name}-{px}.png"), px, px)
    print("raster export done")


if __name__ == "__main__":
    main()
