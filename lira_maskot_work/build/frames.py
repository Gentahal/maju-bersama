#!/usr/bin/env python3
"""
Sample an animated LIRA SVG across its timeline by pinning animation-delay,
then assemble GIF/APNG/WebM. Deterministic — no reliance on wall-clock capture.
"""
import os, sys, subprocess, tempfile, shutil, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
VB_W, VB_H = 240, 270


def _html(svg, delay, scale, bg):
    s = svg.replace('width="240" height="270"', 'width="100%" height="100%"', 1)
    pin = ("* { animation-delay: %.3fs !important; "
           "animation-play-state: paused !important; }" % (-delay))
    return ("<!doctype html><html><head><meta charset='utf-8'><style>"
            "html,body{margin:0;padding:0;background:%s;}"
            "svg{display:block;width:100%%;height:100%%;}"
            "%s</style></head><body>%s</body></html>" % (bg or "transparent", pin, s))


def grab(svg, delay, png, scale=2.4, bg=None):
    html = _html(svg, delay, scale, bg)
    tmp = tempfile.NamedTemporaryFile("w", suffix=".html", delete=False)
    tmp.write(html); tmp.close()
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    "--force-device-scale-factor=1",
                    "--default-background-color=00000000",
                    f"--screenshot={png}",
                    f"--window-size={int(VB_W*scale)},{int(VB_H*scale)}",
                    "file://" + tmp.name],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.unlink(tmp.name)
    return png


def frames(svg, tmpdir, n=16, cycle=4.0, scale=2.4, bg=None):
    os.makedirs(tmpdir, exist_ok=True)
    out = []
    for i in range(n):
        t = cycle * i / n
        p = os.path.join(tmpdir, f"f{i:03d}.png")
        grab(svg, t, p, scale, bg)
        out.append(p)
    return out


def to_gif(paths, out, dur=90, bg=(244, 239, 230, 255), size=None):
    ims = []
    for p in paths:
        im = Image.open(p).convert("RGBA")
        if bg:
            base = Image.new("RGBA", im.size, bg)
            base.alpha_composite(im)
            im = base.convert("RGB")
        if size:
            im = im.resize(size, Image.LANCZOS)
        ims.append(im.convert("P", palette=Image.ADAPTIVE, colors=64))
    ims[0].save(out, save_all=True, append_images=ims[1:], duration=dur,
                loop=0, optimize=True, disposal=2)
    return out


if __name__ == "__main__":
    svg = open(sys.argv[1]).read()
    tmp = tempfile.mkdtemp()
    fs = frames(svg, tmp, n=int(sys.argv[3]) if len(sys.argv) > 3 else 12)
    print(len(fs), "frames")
