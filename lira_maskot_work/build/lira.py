# -*- coding: utf-8 -*-
"""
LIRA — Mascot vector system
Warm Editorial & Soft Neo-Brutalism
Grid 240x270 · outline #2D2A26 · no gradients, solid shapes only
"""
import math

# ------------------------------------------------------------------ tokens
C = {
    "bg":        "#F4EFE6",
    "paper":     "#FAF8F3",
    "ink":       "#2D2A26",
    "ink_soft":  "#5C564E",
    "mustard":   "#F9D05F",
    "mustard_d": "#F3C440",
    "blue":      "#A2D2DF",
    "blue_d":    "#8EC7D6",
    "peach":     "#F4BCA9",
    "peach_d":   "#EEA993",
    "peach_l":   "#F9D6C8",
    "mint":      "#BCE3C5",
    "mint_d":    "#9FD3AC",
    "cream_2":   "#EFE4D2",
    "blush":     "#E9977E",
}

SW = 4.6
VB = "0 0 240 270"
FCX, FCY, FR = 120, 118, 46          # face circle


# ------------------------------------------------------------------ primitives
def star_path(cx, cy, ro, ri, points=5, rot=-90.0):
    pts = []
    for i in range(points * 2):
        r = ro if i % 2 == 0 else ri
        a = math.radians(rot + i * (180.0 / points))
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    d = "M %.2f %.2f" % pts[0]
    for p in pts[1:]:
        d += " L %.2f %.2f" % p
    return d + " Z"


def sparkle_path(cx, cy, r, waist=0.26):
    w = r * waist
    return (f"M {cx} {cy-r} C {cx+w} {cy-w} {cx+w} {cy-w} {cx+r} {cy} "
            f"C {cx+w} {cy+w} {cx+w} {cy+w} {cx} {cy+r} "
            f"C {cx-w} {cy+w} {cx-w} {cy+w} {cx-r} {cy} "
            f"C {cx-w} {cy-w} {cx-w} {cy-w} {cx} {cy-r} Z")


def stroked(d, fill, w=SW, join="round", cap=None):
    cap = f' stroke-linecap="{cap}"' if cap else ""
    return (f'<path d="{d}" fill="{fill}" stroke="{C["ink"]}" stroke-width="{w}" '
            f'stroke-linejoin="{join}"{cap}/>')


# ------------------------------------------------------------------ parts
def shadow(op=0.13, rx=54, cy=250):
    return f'<ellipse cx="120" cy="{cy}" rx="{rx}" ry="7" fill="{C["ink"]}" opacity="{op}"/>'


def ribbon_back(mood="calm", color="blue"):
    """Two flowing tails emerging from behind the body — the 'not always straight' journey."""
    col = C["blue"] if color == "blue" else C["peach"]
    if mood == "still":
        tails = [("M 70 214 C 56 222 42 226 30 226", 15),
                 ("M 170 214 C 184 222 198 226 210 226", 15)]
    elif mood == "flow":
        tails = [("M 70 216 C 54 230 34 236 18 232", 16),
                 ("M 170 216 C 188 224 206 216 214 202", 16)]
    else:
        tails = [("M 70 215 C 55 227 36 233 22 228", 16),
                 ("M 170 215 C 186 221 200 212 209 200", 16)]
    o = ""
    for d, w in tails:
        o += (f'<path d="{d}" fill="none" stroke="{C["ink"]}" stroke-width="{w+9}" '
              f'stroke-linecap="round"/>')
        o += (f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" '
              f'stroke-linecap="round"/>')
    return o


def ribbon_front(color="blue"):
    """Waist band + a bow tied at the right hip, protruding past the silhouette."""
    col = C["blue"] if color == "blue" else C["peach"]
    cold = C["blue_d"] if color == "blue" else C["peach_d"]
    band = "M 74 209 C 94 223 148 224 162 213"
    o = (f'<path d="{band}" fill="none" stroke="{C["ink"]}" stroke-width="26" stroke-linecap="round"/>')
    o += (f'<path d="{band}" fill="none" stroke="{col}" stroke-width="17" stroke-linecap="round"/>')
    # upper loop
    o += (f'<path d="M 170 210 C 180 194 197 188 202 198 C 207 209 190 216 170 210 Z" '
          f'fill="{col}" stroke="{C["ink"]}" stroke-width="3.8" stroke-linejoin="round"/>')
    # lower loop
    o += (f'<path d="M 170 210 C 180 227 197 233 202 223 C 207 212 190 205 170 210 Z" '
          f'fill="{col}" stroke="{C["ink"]}" stroke-width="3.8" stroke-linejoin="round"/>')
    # knot sits proud of the band end
    o += (f'<circle cx="170" cy="210" r="10" fill="{cold}" stroke="{C["ink"]}" stroke-width="3.8"/>')
    return o


def feet(dx=0, squash=1.0):
    return (f'<ellipse cx="{98+dx}" cy="240" rx="18.5" ry="{10.5*squash}" fill="{C["paper"]}" '
            f'stroke="{C["ink"]}" stroke-width="{SW}"/>'
            f'<ellipse cx="{142-dx}" cy="240" rx="18.5" ry="{10.5*squash}" fill="{C["paper"]}" '
            f'stroke="{C["ink"]}" stroke-width="{SW}"/>')


def body():
    d = ("M 120 158 C 154 158 176 180 177 207 C 178 232 152 246 120 246 "
         "C 88 246 62 232 63 207 C 64 180 86 158 120 158 Z")
    sh = ("M 120 246 C 88 246 62 232 63 207 C 64 192 71 179 82 171 "
          "C 74 181 70 193 70 206 C 70 229 92 242 120 243 Z")
    return (stroked(d, C["paper"]) +
            f'<path d="{sh}" fill="{C["cream_2"]}" opacity="0.85"/>')


def hood():
    """Flower-bud hood: bud silhouette + two petals wrapping the face."""
    bud = ("M 120 16 "
           "C 141 18 158 28 170 46 "
           "C 184 66 192 90 192 114 "
           "C 192 142 182 166 166 182 "
           "C 150 197 137 202 120 202 "
           "C 103 202 90 197 74 182 "
           "C 58 166 48 142 48 114 "
           "C 48 90 56 66 70 46 "
           "C 82 28 99 18 120 16 Z")
    o = stroked(bud, C["peach"])
    # inner shading along the bottom rim
    o += (f'<path d="M 74 182 C 90 197 103 202 120 202 C 137 202 150 197 166 182 '
          f'C 158 192 142 198 120 198 C 98 198 82 192 74 182 Z" fill="{C["peach_d"]}" opacity="0.7"/>')
    return o


def petals():
    """Two front petals overlapping the face edges — makes it read as a bud."""
    L = ("M 88 68 "
         "C 70 78 58 98 57 124 "
         "C 56 148 66 168 84 176 "
         "C 92 179 99 174 97 166 "
         "C 86 152 80 134 80 116 "
         "C 80 98 84 82 92 72 Z")
    R = ("M 152 68 "
         "C 170 78 182 98 183 124 "
         "C 184 148 174 168 156 176 "
         "C 148 179 141 174 143 166 "
         "C 154 152 160 134 160 116 "
         "C 160 98 156 82 148 72 Z")
    o = ""
    for d in (L, R):
        o += stroked(d, C["peach"])
    # petal crease lines
    o += (f'<path d="M 88 72 C 78 88 74 104 74 122 C 74 140 79 154 88 164" fill="none" '
          f'stroke="{C["peach_d"]}" stroke-width="3.4" stroke-linecap="round" opacity="0.85"/>')
    o += (f'<path d="M 152 72 C 162 88 166 104 166 122 C 166 140 161 154 152 164" fill="none" '
          f'stroke="{C["peach_d"]}" stroke-width="3.4" stroke-linecap="round" opacity="0.85"/>')
    return o


def face():
    return f'<circle cx="{FCX}" cy="{FCY}" r="{FR}" fill="{C["paper"]}" stroke="{C["ink"]}" stroke-width="{SW}"/>'


def leaf(kind="bud"):
    """Mint sprout at the crown."""
    stem = "M 132 24 C 138 14 148 8 160 6"
    if kind == "bud":
        blade = ("M 160 6 C 176 -2 192 6 191 19 C 190 31 174 36 162 28 "
                 "C 156 24 155 12 160 6 Z")
        vein = "M 162 9 C 172 13 182 18 188 19"
    elif kind == "two":
        blade = ("M 160 6 C 176 -2 192 6 191 19 C 190 31 174 36 162 28 "
                 "C 156 24 155 12 160 6 Z")
        vein = "M 162 9 C 172 13 182 18 188 19"
    else:
        blade = ("M 158 10 C 172 2 186 8 186 20 C 186 31 171 35 161 27 "
                 "C 155 22 154 15 158 10 Z")
        vein = "M 160 12 C 168 16 177 20 183 20"
    o = (f'<path d="{stem}" fill="none" stroke="{C["ink"]}" stroke-width="8.5" stroke-linecap="round"/>'
         f'<path d="{stem}" fill="none" stroke="{C["mint"]}" stroke-width="3" stroke-linecap="round"/>')
    o += stroked(blade, C["mint"], 4.2)
    o += (f'<path d="{vein}" fill="none" stroke="{C["ink"]}" stroke-width="2.2" '
          f'stroke-linecap="round" opacity="0.42"/>')
    if kind == "two":
        b2 = ("M 128 20 C 116 12 100 16 98 27 C 96 38 110 44 121 37 C 128 32 130 25 128 20 Z")
        o += stroked(b2, C["mint"], 4.2)
        o += (f'<path d="M 124 23 C 116 26 108 30 103 32" fill="none" stroke="{C["ink"]}" '
              f'stroke-width="2" stroke-linecap="round" opacity="0.4"/>')
    return o


# ------------------------------------------------------------------ eyes
def _eye(cx, cy, rx=9, ry=11, look=0.0):
    x = cx + look
    s = f'<ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{C["ink"]}"/>'
    s += (f'<path d="M {x-rx*0.9} {cy+ry*0.18} A {rx*0.92} {ry*0.8} 0 0 0 '
          f'{x+rx*0.9} {cy+ry*0.18} Z" fill="{C["blue"]}" opacity="0.5"/>')
    s += f'<circle cx="{x-rx*0.33}" cy="{cy-ry*0.36}" r="{rx*0.36}" fill="#FFFFFF"/>'
    s += f'<circle cx="{x+rx*0.30}" cy="{cy+ry*0.30}" r="{rx*0.16}" fill="#FFFFFF" opacity="0.9"/>'
    return s


def _arc(cx, cy, w, up=True, sw=4.4):
    if up:
        d = f"M {cx-w} {cy+2.5} Q {cx} {cy-7.5} {cx+w} {cy+2.5}"
    else:
        d = f"M {cx-w} {cy-2.5} Q {cx} {cy+7.5} {cx+w} {cy-2.5}"
    return f'<path d="{d}" fill="none" stroke="{C["ink"]}" stroke-width="{sw}" stroke-linecap="round"/>'


def _half(cx, cy, rx=9, ry=11, sw=0):
    """Upper half of the eye (half-lidded)."""
    x = cx
    s = (f'<path d="M {x-rx} {cy} A {rx} {ry} 0 0 1 {x+rx} {cy} Z" fill="{C["ink"]}"/>'
         f'<path d="M {x-rx-1} {cy} h {2*rx+2}" stroke="{C["ink"]}" stroke-width="3.6" '
         f'stroke-linecap="round" fill="none"/>')
    return s


EL, ER = 99, 141


def eyes(kind, cy=120):
    if kind == "open":
        return _eye(EL, cy) + _eye(ER, cy)
    if kind == "soft":
        return _eye(EL, cy, 8.4, 10.2) + _eye(ER, cy, 8.4, 10.2)
    if kind == "wide":
        s = _eye(EL, cy, 10.6, 13) + _eye(ER, cy, 10.6, 13)
        s += f'<circle cx="{EL}" cy="{cy+1}" r="3.2" fill="#FFFFFF"/>'
        s += f'<circle cx="{ER}" cy="{cy+1}" r="3.2" fill="#FFFFFF"/>'
        return s
    if kind == "happy":
        return _arc(EL, cy, 11, True) + _arc(ER, cy, 11, True)
    if kind == "sad_closed":
        return _arc(EL, cy, 11, False) + _arc(ER, cy, 11, False)
    if kind == "tired":
        return _half(EL, cy) + _half(ER, cy)
    if kind == "teary":
        s = _eye(EL, cy, 9.6, 11.8) + _eye(ER, cy, 9.6, 11.8)
        s += (f'<path d="M {EL-9} {cy+7} q 9 6 18 0" fill="none" stroke="{C["blue_d"]}" '
              f'stroke-width="4.6" stroke-linecap="round"/>')
        s += (f'<path d="M {ER-9} {cy+7} q 9 6 18 0" fill="none" stroke="{C["blue_d"]}" '
              f'stroke-width="4.6" stroke-linecap="round"/>')
        return s
    if kind == "angry":
        s = _eye(EL, cy, 8.8, 10.4) + _eye(ER, cy, 8.8, 10.4)
        s += (f'<path d="M {EL-11} {cy-15} L {EL+11} {cy-15} L {EL+11} {cy-1} Z" '
              f'fill="{C["paper"]}"/>')
        s += (f'<path d="M {ER-11} {cy-15} L {ER+11} {cy-15} L {ER-11} {cy-1} Z" '
              f'fill="{C["paper"]}"/>')
        return s
    if kind == "sparkle":
        s = _eye(EL, cy) + _eye(ER, cy)
        s += (f'<path d="{sparkle_path(EL-2, cy-3, 6)}" fill="#FFFFFF"/>'
              f'<path d="{sparkle_path(ER-2, cy-3, 6)}" fill="#FFFFFF"/>')
        return s
    if kind == "look":
        return _eye(EL, cy, 9, 11, -3.4) + _eye(ER, cy, 9, 11, -3.4)
    if kind == "down":
        return _eye(EL, cy + 1.5, 8.8, 9.4) + _eye(ER, cy + 1.5, 8.8, 9.4)
    return ""


def brows(kind, cy=100):
    cfg = {
        "neutral": (((EL-12, cy+3), (EL+11, cy+1)), ((ER-11, cy+1), (ER+12, cy+3))),
        "sad":     (((EL-12, cy+5), (EL+11, cy-6)), ((ER-11, cy-6), (ER+12, cy+5))),
        "angry":   (((EL-12, cy-5), (EL+11, cy+6)), ((ER-11, cy+6), (ER+12, cy-5))),
        "raised":  (((EL-12, cy-6), (EL+11, cy-9)), ((ER-11, cy-9), (ER+12, cy-6))),
        "flat":    (((EL-12, cy+4), (EL+11, cy+4)), ((ER-11, cy+4), (ER+12, cy+4))),
        "worried": (((EL-12, cy+2), (EL+11, cy-4)), ((ER-11, cy-4), (ER+12, cy+2))),
    }[kind]
    o = ""
    for (a, b) in cfg:
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 2.6
        o += (f'<path d="M {a[0]} {a[1]} Q {mx} {my} {b[0]} {b[1]}" fill="none" '
              f'stroke="{C["ink"]}" stroke-width="4" stroke-linecap="round"/>')
    return o


def mouth(kind, cx=120, cy=143):
    st = f'fill="none" stroke="{C["ink"]}" stroke-width="3.8" stroke-linecap="round"'
    if kind == "smile":
        return f'<path d="M {cx-10} {cy-3} Q {cx} {cy+9} {cx+10} {cy-3}" {st}/>'
    if kind == "smile_small":
        return f'<path d="M {cx-7} {cy} Q {cx} {cy+6} {cx+7} {cy}" {st}/>'
    if kind == "flat":
        return f'<path d="M {cx-8} {cy+1} Q {cx} {cy+2.6} {cx+8} {cy+1}" {st}/>'
    if kind == "frown":
        return f'<path d="M {cx-9} {cy+5} Q {cx} {cy-4} {cx+9} {cy+5}" {st}/>'
    if kind == "wavy":
        return (f'<path d="M {cx-9} {cy+1} Q {cx-4.5} {cy-3.6} {cx} {cy+1} '
                f'Q {cx+4.5} {cy+5.6} {cx+9} {cy+1}" {st}/>')
    if kind == "w":
        return (f'<path d="M {cx-10} {cy-1} Q {cx-5} {cy+7.5} {cx} {cy} '
                f'Q {cx+5} {cy+7.5} {cx+10} {cy-1}" {st}/>')
    if kind == "open":
        return (f'<ellipse cx="{cx}" cy="{cy+3}" rx="6.4" ry="7.6" fill="{C["ink"]}"/>'
                f'<ellipse cx="{cx}" cy="{cy+6.2}" rx="3.6" ry="3" fill="{C["blush"]}" opacity="0.95"/>')
    if kind == "o":
        return (f'<ellipse cx="{cx}" cy="{cy+2}" rx="4.6" ry="5.4" fill="none" '
                f'stroke="{C["ink"]}" stroke-width="3.6"/>')
    if kind == "tiny":
        return f'<path d="M {cx-3.5} {cy+1} Q {cx} {cy+4.2} {cx+3.5} {cy+1}" {st}/>'
    if kind == "smirk":
        return f'<path d="M {cx-8} {cy+3} Q {cx+1} {cy+8} {cx+9} {cy-2}" {st}/>'
    return ""


def blush(op=0.8, cy=134):
    return (f'<ellipse cx="82" cy="{cy}" rx="10.5" ry="7" fill="{C["blush"]}" opacity="{op}"/>'
            f'<ellipse cx="158" cy="{cy}" rx="10.5" ry="7" fill="{C["blush"]}" opacity="{op}"/>')


# ------------------------------------------------------------------ arms
ARM = {
    "rest":   [("M 78 190 C 68 202 68 216 76 224", (76, 224)),
               ("M 162 190 C 172 202 172 216 164 224", (164, 224))],
    "hold":   [("M 80 192 C 90 206 100 208 106 202", (106, 202)),
               ("M 160 192 C 150 206 140 208 134 202", (134, 202))],
    "clasp":  [("M 84 196 C 94 210 108 210 114 204", (114, 204)),
               ("M 156 196 C 146 210 132 210 126 204", (126, 204))],
    "chest":  [("M 84 190 C 94 202 106 202 112 196", (112, 196)),
               ("M 156 190 C 146 202 134 202 128 196", (128, 196))],
    "reach":  [("M 78 192 C 68 204 68 218 76 225", (76, 225)),
               ("M 160 186 C 176 182 190 172 196 160", (196, 160))],
    "up":     [("M 80 186 C 68 172 68 158 76 148", (76, 148)),
               ("M 160 186 C 172 172 172 158 164 148", (164, 148))],
    "up_one": [("M 78 192 C 68 204 68 218 76 225", (76, 225)),
               ("M 160 184 C 174 168 180 150 178 136", (178, 136))],
    "shy":    [("M 86 188 C 95 198 106 197 111 190", (111, 190)),
               ("M 154 188 C 145 198 134 197 129 190", (129, 190))],
    "open":   [("M 78 192 C 64 194 56 202 54 212", (54, 212)),
               ("M 162 192 C 176 194 184 202 186 212", (186, 212))],
    "hug":    [("M 82 190 C 94 204 108 204 114 197", (114, 197)),
               ("M 158 190 C 146 204 132 204 126 197", (126, 197))],
}


def arms(kind, w=15.0):
    out = ""
    for d, (hx, hy) in ARM[kind]:
        out += (f'<path d="{d}" fill="none" stroke="{C["ink"]}" stroke-width="{w+9.2}" '
                f'stroke-linecap="round"/>')
        out += (f'<path d="{d}" fill="none" stroke="{C["paper"]}" stroke-width="{w}" '
                f'stroke-linecap="round"/>')
        out += (f'<circle cx="{hx}" cy="{hy}" r="{w/2+1.6}" fill="{C["paper"]}" '
                f'stroke="{C["ink"]}" stroke-width="4"/>')
        # thumb crease
        out += (f'<path d="M {hx-3.4} {hy-1.6} q 3.6 -2.6 7 0.4" fill="none" '
                f'stroke="{C["ink"]}" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>')
    return out


# ------------------------------------------------------------------ star
def star(cx=120, cy=199, r=25, glow=False, on=True):
    if not on or r <= 0:
        return ""
    d = star_path(cx, cy, r, r * 0.45)
    s = ""
    if glow:
        s += f'<circle cx="{cx}" cy="{cy}" r="{r*1.75}" fill="{C["mustard"]}" opacity="0.22"/>'
    s += (f'<path d="{d}" fill="{C["ink"]}" stroke="{C["ink"]}" stroke-width="{r*0.30}" '
          f'stroke-linejoin="round"/>')
    s += (f'<path d="{d}" fill="{C["mustard"]}" stroke="{C["mustard"]}" stroke-width="{r*0.15}" '
          f'stroke-linejoin="round"/>')
    s += f'<path d="{sparkle_path(cx, cy, r*0.28)}" fill="#FFFFFF" opacity="0.95"/>'
    return s


# ------------------------------------------------------------------ extras
def extras(items):
    s = ""
    for it in items:
        k, x, y = it[0], it[1], it[2]
        sc = it[3] if len(it) > 3 else 1.0
        if k in ("tear", "sweat"):
            s += (f'<path d="M {x} {y} c 5.5*{sc} 8*{sc} 8.5*{sc} 12*{sc} 8.5*{sc} 16*{sc} '
                  f'a 8.5*{sc} 8.5*{sc} 0 0 1 -17*{sc} 0 c 0 -4*{sc} 3*{sc} -8*{sc} 8.5*{sc} -16*{sc} Z" '
                  f'fill="{C["blue"]}" stroke="{C["ink"]}" stroke-width="3"/>')
        elif k == "heart":
            s += (f'<path d="M {x} {y+9} C {x-15} {y-2} {x-9} {y-15} {x} {y-6} '
                  f'C {x+9} {y-15} {x+15} {y-2} {x} {y+9} Z" fill="{C["peach_d"]}" '
                  f'stroke="{C["ink"]}" stroke-width="3.2"/>')
        elif k == "spark":
            s += (f'<path d="{sparkle_path(x, y, 9*sc)}" fill="{C["mustard"]}" '
                  f'stroke="{C["ink"]}" stroke-width="2.4" stroke-linejoin="round"/>')
        elif k == "spark_sm":
            s += f'<path d="{sparkle_path(x, y, 5.5*sc)}" fill="{C["mustard"]}"/>'
        elif k == "z":
            s += (f'<text x="{x}" y="{y}" font-family="Plus Jakarta Sans,Helvetica,sans-serif" '
                  f'font-size="{17*sc}" font-weight="700" fill="{C["ink"]}" opacity="0.8">z</text>')
        elif k == "q":
            s += (f'<text x="{x}" y="{y}" font-family="Plus Jakarta Sans,Helvetica,sans-serif" '
                  f'font-size="{26*sc}" font-weight="700" fill="{C["ink"]}">?</text>')
        elif k == "dot":
            s += f'<circle cx="{x}" cy="{y}" r="{4.2*sc}" fill="{C["ink"]}" opacity="0.5"/>'
        elif k == "petal":
            s += (f'<path d="M {x} {y} C {x+13*sc} {y-7*sc} {x+18*sc} {y+5*sc} {x+6*sc} {y+10*sc} '
                  f'C {x-3*sc} {y+9*sc} {x-6*sc} {y+2*sc} {x} {y} Z" fill="{C["peach"]}" '
                  f'stroke="{C["ink"]}" stroke-width="2.8"/>')
    return s


# ------------------------------------------------------------------ compose
def render(eyes_="open", brows_="neutral", mouth_="smile_small", blush_op=0.8,
           arm="rest", star_pos="chest", star_r=25, extras_=(), tilt=0.0,
           squash=1.0, shift=(0, 0), ribbon_mood="calm", ribbon_color="blue",
           glow=False, show_star=True, bg=None, shadow_op=0.13,
           aria="Lira, maskot pendamping", uid="lira"):
    sx, sy = shift
    star_xy = {"chest": (120, 199), "low": (120, 220), "high": (178, 150),
               "side": (190, 190), "none": (120, 199)}[star_pos]
    sr = star_r if (show_star and star_pos != "none") else 0

    inner = []
    inner.append(shadow(shadow_op))
    inner.append(ribbon_back(ribbon_mood, ribbon_color))
    inner.append(feet())
    inner.append(body())
    inner.append(ribbon_front(ribbon_color))
    inner.append(hood())
    inner.append(face())
    inner.append(petals())
    inner.append(leaf())
    inner.append(blush(blush_op))
    inner.append(eyes(eyes_))
    if brows_ != "none":
        inner.append(brows(brows_))
    inner.append(mouth(mouth_))
    if sr > 0:
        inner.append(star(star_xy[0], star_xy[1], sr, glow=glow))
    inner.append(arms(arm))
    inner.append(extras(extras_))

    tf = f"translate(120 252) rotate({tilt}) scale(1 {squash}) translate(-120 -252)"
    if (sx, sy) != (0, 0):
        tf = f"translate({sx} {sy}) " + tf
    g = f'<g id="{uid}-char" transform="{tf}">' + "".join(inner) + "</g>"
    bgrect = f'<rect width="240" height="270" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}" width="240" height="270" '
            f'role="img" aria-label="{aria}">{bgrect}{g}</svg>')
