#!/usr/bin/env python3
"""Export GIFs (+ APNG) for key LIRA states."""
import os, sys, tempfile, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import frames as F

ROOT = "/Users/harits/Downloads/lira_maskot_work/out"
ANIM = os.path.join(ROOT, "animated")
GIF = os.path.join(ROOT, "gif")

# state -> (frames, cycle seconds, frame duration ms)
PLAN = {
    "neutral":    (14, 4.2, 90),
    "welcome":    (14, 2.4, 80),
    "listening":  (12, 6.5, 110),
    "sad":        (14, 5.5, 100),
    "anxious":    (12, 1.5, 60),
    "hopeful":    (14, 3.4, 80),
    "thinking":   (10, 4.5, 110),
    "tired":      (10, 7.0, 140),
    "grounded":   (10, 8.0, 160),
    "proud":      (14, 2.4, 80),
    "supported":  (12, 6.5, 110),
    "serious":    (8, 6.0, 150),
}


def main():
    os.makedirs(GIF, exist_ok=True)
    for key, (n, cyc, dur) in PLAN.items():
        path = os.path.join(ANIM, f"lira-{key}.svg")
        if not os.path.exists(path):
            print("skip", key); continue
        svg = open(path).read()
        tmp = tempfile.mkdtemp()
        fs = F.frames(svg, tmp, n=n, cycle=cyc, scale=2.0,
                      bg=None)
        out = os.path.join(GIF, f"lira-{key}.gif")
        F.to_gif(fs, out, dur=dur, bg=(244, 239, 230, 255), size=(360, 405))
        print("gif", key, os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__":
    main()
