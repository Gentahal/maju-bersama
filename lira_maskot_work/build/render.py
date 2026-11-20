#!/usr/bin/env python3
"""render.py — render SVG files to PNG at exact scale via Chrome + HTML wrapper."""
import os, subprocess, sys, tempfile

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
VB_W, VB_H = 240, 270


def render(svg_path, png_path, scale=3.0, bg=None):
    svg = open(svg_path).read()
    # strip fixed width/height so CSS controls size
    svg = svg.replace('width="240" height="270"', 'width="100%" height="100%"', 1)
    bgcss = bg or "transparent"
    html = (
        "<!doctype html><html><head><meta charset='utf-8'><style>"
        "html,body{margin:0;padding:0;background:%s;}"
        ".w{width:%dpx;height:%dpx;display:block;}"
        "svg{display:block;width:100%%;height:100%%;}"
        "</style></head><body><div class='w'>%s</div></body></html>"
        % (bgcss, int(VB_W * scale), int(VB_H * scale), svg)
    )
    tmp = tempfile.NamedTemporaryFile("w", suffix=".html", delete=False)
    tmp.write(html)
    tmp.close()
    os.makedirs(os.path.dirname(png_path) or ".", exist_ok=True)
    subprocess.run([
        CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
        "--force-device-scale-factor=1",
        "--default-background-color=00000000",
        "--screenshot=%s" % png_path,
        "--window-size=%d,%d" % (int(VB_W * scale), int(VB_H * scale)),
        "file://" + tmp.name,
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.unlink(tmp.name)
    return png_path


if __name__ == "__main__":
    src, dst = sys.argv[1], sys.argv[2]
    sc = float(sys.argv[3]) if len(sys.argv) > 3 else 3.0
    bg = sys.argv[4] if len(sys.argv) > 4 else None
    print(render(src, dst, sc, bg))
