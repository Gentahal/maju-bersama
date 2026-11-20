#!/usr/bin/env python3
"""Generate the full LIRA mascot SVG set + contact sheets."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lira_v2 as L
from emotions import EMOTIONS, ORDER, GROUPS
import render as R

ROOT = "/Users/harits/Downloads/lira_maskot_work/out"
SVG = os.path.join(ROOT, "svg")
PNG = os.path.join(ROOT, "png")


def ensure():
    for d in (SVG, PNG):
        os.makedirs(d, exist_ok=True)


def build_one(key):
    p = EMOTIONS[key]
    kw = {k: v for k, v in p.items() if k not in ("label", "en", "id")}
    kw["uid"] = "lira-" + key
    kw["aria"] = f"Lira — {p['label']} ({p['id']})"
    return L.render(**kw)


def main():
    ensure()
    for k in ORDER:
        svg = build_one(k)
        open(os.path.join(SVG, f"lira-{k}.svg"), "w").write(svg)
    print("wrote", len(ORDER), "svgs")


if __name__ == "__main__":
    main()
