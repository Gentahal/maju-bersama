# -*- coding: utf-8 -*-
"""Simplified LIRA marks for 16–48px: icon, favicon, mono, and app badge."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lira_v2 import C, star_path, sparkle_path

INK = C["ink"]


def _wrap(inner, vb="0 0 64 64", bg=None, size=64):
    b = f'<rect width="64" height="64" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" '
            f'width="{size}" height="{size}" role="img" aria-label="Lira">'
            f'{b}{inner}</svg>')


def icon(size=64, bg=None, sw=3.4):
    """Head-only mark: bud + face + leaf. Legible at 16px."""
    bud = ("M 32 6 C 41 7 48 12 52 20 C 56 28 57 37 54 45 "
           "C 51 53 43 58 32 58 C 21 58 13 53 10 45 "
           "C 7 37 8 28 12 20 C 16 12 23 7 32 6 Z")
    face = '<circle cx="32" cy="31" r="15.5" fill="%s" stroke="%s" stroke-width="%.1f"/>' % (
        C["paper"], INK, sw)
    # leaf grows OUT of the hood edge at ~ (45,13)
    stem = "M 45 13 C 47 9 49 7 52 6"
    leaf = ("M 52 6 C 57 2 63 4 63 10 C 63 16 56 19 51 13 "
            "C 48 10 49 8 52 6 Z")
    inner = (
        f'<path d="{bud}" fill="{C["peach"]}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>'
        + face
        # stem drawn UNDER the leaf but OVER the hood outline
        + f'<path d="{stem}" fill="none" stroke="{INK}" stroke-width="4.6" stroke-linecap="round"/>'
        + f'<path d="{stem}" fill="none" stroke="{C["mint"]}" stroke-width="1.9" stroke-linecap="round"/>'
        + f'<path d="{leaf}" fill="{C["mint"]}" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
        + f'<path d="M 54 8 C 56 10 59 12 61 13" fill="none" stroke="{INK}" '
          f'stroke-width="1.3" stroke-linecap="round" opacity="0.4"/>'
        # eyes (thick, no highlights — survives 16px)
        + f'<ellipse cx="26" cy="30" rx="3.6" ry="4.6" fill="{INK}"/>'
        + f'<ellipse cx="38" cy="30" rx="3.6" ry="4.6" fill="{INK}"/>'
        + f'<path d="M 28 38 Q 32 41.5 36 38" fill="none" stroke="{INK}" '
          f'stroke-width="2.4" stroke-linecap="round"/>'
    )
    return _wrap(inner, bg=bg, size=size)


def icon_mono(size=64, color=None, bg=None):
    """Single-colour silhouette for favicon / print."""
    col = color or INK
    bud = ("M 32 6 C 41 7 48 12 52 20 C 56 28 57 37 54 45 "
           "C 51 53 43 58 32 58 C 21 58 13 53 10 45 "
           "C 7 37 8 28 12 20 C 16 12 23 7 32 6 Z")
    # leaf separated from the hood by a paper-coloured gap so it reads as a sprout
    leaf = ("M 52 6 C 58 2 64 4 63 11 C 62 17 55 19 51 13 "
            "C 48 10 49 8 52 6 Z")
    stem = "M 45 13 C 47 9 49 7 52 6"
    inner = (f'<path d="{bud}" fill="{col}"/>'
             f'<path d="{stem}" fill="none" stroke="{C["paper"]}" stroke-width="3.6" stroke-linecap="round"/>'
             f'<path d="{stem}" fill="none" stroke="{col}" stroke-width="1.8" stroke-linecap="round"/>'
             f'<path d="{leaf}" fill="{col}" stroke="{C["paper"]}" stroke-width="2" stroke-linejoin="round"/>'
             f'<circle cx="32" cy="31" r="15.5" fill="{C["paper"]}"/>'
             f'<ellipse cx="26" cy="30" rx="3.6" ry="4.6" fill="{col}"/>'
             f'<ellipse cx="38" cy="30" rx="3.6" ry="4.6" fill="{col}"/>'
             f'<path d="M 28 38 Q 32 41.5 36 38" fill="none" stroke="{col}" '
             f'stroke-width="2.4" stroke-linecap="round"/>')
    return _wrap(inner, bg=bg, size=size)


def icon_round(size=64, bg=None):
    """Circular app icon with the mark inset."""
    inner = (f'<circle cx="32" cy="32" r="30" fill="{C["mustard"]}" stroke="{INK}" stroke-width="3"/>'
             f'<g transform="translate(32 33) scale(0.78) translate(-32 -32)">'
             + icon().split(">", 1)[1].rsplit("</svg>", 1)[0]
             + "</g>")
    return _wrap(inner, bg=bg, size=size)


def lockup(size=64):
    """Icon + wordmark row (for navbars)."""
    mark = icon().split(">", 1)[1].rsplit("</svg>", 1)[0]
    inner = (f'<g transform="translate(2 2) scale(0.92)">{mark}</g>'
             f'<text x="70" y="42" font-family="Newsreader,Georgia,serif" '
             f'font-size="26" font-weight="600" fill="{INK}">Lira</text>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 64" '
            f'width="160" height="64" role="img" aria-label="Lira">{inner}</svg>')


def favicon():
    return icon(size=32)


if __name__ == "__main__":
    out = "/Users/harits/Downloads/lira_maskot_work/out/icons"
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, "lira-icon.svg"), "w").write(icon())
    open(os.path.join(out, "lira-icon-mono.svg"), "w").write(icon_mono())
    open(os.path.join(out, "lira-icon-round.svg"), "w").write(icon_round())
    open(os.path.join(out, "lira-lockup.svg"), "w").write(lockup())
    open(os.path.join(out, "favicon.svg"), "w").write(favicon())
    print("icons written")
