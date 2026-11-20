# -*- coding: utf-8 -*-
"""
LIRA — Mascot vector system
Warm Editorial & Soft Neo-Brutalism
Grid 240x270 · outline #2D2A26 · flat fills, no gradients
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

FCX, FCY, FR = 120, 116, 46
BODY_TOP, BODY_BOT = 156, 240
FOOT_Y = 245
STAR_Y = 192
HAND_L, HAND_R, HAND_Y = 98, 142, 196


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


def stroked(d, fill, w=SW, join="round"):
    return (f'<path d="{d}" fill="{fill}" stroke="{C["ink"]}" stroke-width="{w}" '
            f'stroke-linejoin="{join}"/>')


# ------------------------------------------------------------------ parts
def shadow(op=0.13, rx=56, cy=253):
    return f'<ellipse cx="120" cy="{cy}" rx="{rx}" ry="6.5" fill="{C["ink"]}" opacity="{op}"/>'


def ribbon_back(mood="calm", color="blue"):
    """Tails flowing out from behind the hips — the winding emotional journey."""
    col = C["blue"] if color == "blue" else C["peach"]
    if mood == "still":
        tails = [("M 72 212 C 58 222 44 227 31 227", 14),
                 ("M 168 212 C 182 222 196 227 209 227", 14)]
    elif mood == "flow":
        tails = [("M 72 214 C 54 230 34 238 17 233", 15),
                 ("M 168 214 C 187 226 206 218 214 202", 15)]
    else:
        tails = [("M 72 213 C 55 228 36 235 21 229", 15),
                 ("M 168 213 C 186 223 201 213 210 199", 15)]
    o = ""
    for d, w in tails:
        o += (f'<path d="{d}" fill="none" stroke="{C["ink"]}" stroke-width="{w+9}" '
              f'stroke-linecap="round"/>')
        o += (f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" '
              f'stroke-linecap="round"/>')
    return o


def sash(color="blue"):
    """Filled band wrapping the waist — reads as cloth, not a tube."""
    col = C["blue"] if color == "blue" else C["peach"]
    d = ("M 68 205 C 92 219 148 219 172 205 "
         "L 172 226 C 148 240 92 240 68 226 Z")
    return stroked(d, col)


def bow(color="blue", cx=172, cy=215):
    col = C["blue"] if color == "blue" else C["peach"]
    cold = C["blue_d"] if color == "blue" else C["peach_d"]
    o = ""
    o += stroked(f"M {cx} {cy} C {cx+10} {cy-17} {cx+28} {cy-22} {cx+32} {cy-11} "
                 f"C {cx+35} {cy-1} {cx+18} {cy+4} {cx} {cy} Z", col, 3.8)
    o += stroked(f"M {cx} {cy} C {cx+10} {cy+17} {cx+28} {cy+22} {cx+32} {cy+11} "
                 f"C {cx+35} {cy+1} {cx+18} {cy-4} {cx} {cy} Z", col, 3.8)
    o += (f'<circle cx="{cx}" cy="{cy}" r="10" fill="{cold}" '
          f'stroke="{C["ink"]}" stroke-width="3.8"/>')
    return o


def feet(dx=0):
    return (f'<ellipse cx="{95+dx}" cy="{FOOT_Y}" rx="19" ry="10" fill="{C["paper"]}" '
            f'stroke="{C["ink"]}" stroke-width="{SW}"/>'
            f'<ellipse cx="{145-dx}" cy="{FOOT_Y}" rx="19" ry="10" fill="{C["paper"]}" '
            f'stroke="{C["ink"]}" stroke-width="{SW}"/>'
            f'<path d="M {95+dx-6} {FOOT_Y+2} q 6 4 12 0" fill="none" stroke="{C["ink"]}" '
            f'stroke-width="2.2" stroke-linecap="round" opacity="0.4"/>'
            f'<path d="M {145-dx-6} {FOOT_Y+2} q 6 4 12 0" fill="none" stroke="{C["ink"]}" '
            f'stroke-width="2.2" stroke-linecap="round" opacity="0.4"/>')


def body():
    d = (f"M 120 {BODY_TOP} C 154 {BODY_TOP} 175 180 176 206 "
         f"C 177 230 152 {BODY_BOT} 120 {BODY_BOT} "
         f"C 88 {BODY_BOT} 63 230 64 206 C 65 180 86 {BODY_TOP} 120 {BODY_TOP} Z")
    sh = ("M 120 240 C 88 240 63 230 64 206 C 65 192 71 180 81 172 "
          "C 74 182 70 194 70 207 C 70 229 92 238 120 239 Z")
    return stroked(d, C["paper"]) + f'<path d="{sh}" fill="{C["cream_2"]}" opacity="0.85"/>'


def hood():
    bud = ("M 120 14 "
           "C 142 16 160 27 172 46 "
           "C 186 67 194 91 194 115 "
           "C 194 143 184 168 168 184 "
           "C 152 199 138 204 120 204 "
           "C 102 204 88 199 72 184 "
           "C 56 168 46 143 46 115 "
           "C 46 91 54 67 68 46 "
           "C 80 27 98 16 120 14 Z")
    o = stroked(bud, C["peach"])
    o += (f'<path d="M 72 184 C 88 199 102 204 120 204 C 138 204 152 199 168 184 '
          f'C 160 194 143 200 120 200 C 97 200 80 194 72 184 Z" fill="{C["peach_d"]}" opacity="0.65"/>')
    return o


def petals():
    L = ("M 90 66 C 71 77 58 98 57 124 C 56 149 67 169 86 178 "
         "C 94 181 101 176 99 168 C 88 154 82 136 82 118 C 82 100 85 84 94 70 Z")
    R = ("M 150 66 C 169 77 182 98 183 124 C 184 149 173 169 154 178 "
         "C 146 181 139 176 141 168 C 152 154 158 136 158 118 C 158 100 155 84 146 70 Z")
    o = ""
    for d in (L, R):
        o += stroked(d, C["peach_l"], 4.2)
    o += (f'<path d="M 90 72 C 80 89 76 105 76 123 C 76 141 81 156 90 166" fill="none" '
          f'stroke="{C["peach_d"]}" stroke-width="3.2" stroke-linecap="round" opacity="0.7"/>')
    o += (f'<path d="M 150 72 C 160 89 164 105 164 123 C 164 141 159 156 150 166" fill="none" '
          f'stroke="{C["peach_d"]}" stroke-width="3.2" stroke-linecap="round" opacity="0.7"/>')
    return o


def face():
    return (f'<circle cx="{FCX}" cy="{FCY}" r="{FR}" fill="{C["paper"]}" '
            f'stroke="{C["ink"]}" stroke-width="{SW}"/>')


def leaf(kind="bud"):
    stem = "M 130 30 C 137 18 148 10 161 7"
    o = (f'<path d="{stem}" fill="none" stroke="{C["ink"]}" stroke-width="10" stroke-linecap="round"/>'
         f'<path d="{stem}" fill="none" stroke="{C["mint"]}" stroke-width="3.6" stroke-linecap="round"/>')
    if kind == "two":
        b = ("M 160 8 C 175 -2 192 5 192 18 C 192 31 175 38 163 30 "
             "C 156 25 155 14 160 8 Z")
        o += stroked(b, C["mint"], 4.2)
        o += (f'<path d="M 162 12 C 171 15 181 18 187 18" fill="none" stroke="{C["ink"]}" '
              f'stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>')
        b2 = ("M 128 24 C 114 14 97 19 96 31 C 95 43 110 49 121 41 "
              "C 128 36 131 29 128 24 Z")
        o += stroked(b2, C["mint"], 4.2)
        o += (f'<path d="M 124 27 C 115 30 107 34 102 37" fill="none" stroke="{C["ink"]}" '
              f'stroke-width="2" stroke-linecap="round" opacity="0.4"/>')
    else:
        b = ("M 160 8 C 176 0 193 8 192 21 C 191 34 174 39 162 30 "
             "C 155 25 155 14 160 8 Z")
        o += stroked(b, C["mint"], 4.2)
        o += (f'<path d="M 163 12 C 172 15 182 19 188 20" fill="none" stroke="{C["ink"]}" '
              f'stroke-width="2.2" stroke-linecap="round" opacity="0.45"/>')
    return o


# ------------------------------------------------------------------ eyes
EL, ER = 98, 142


def _eye(cx, cy, rx=9, ry=11, look=0.0, shine=True):
    x = cx + look
    s = f'<ellipse cx="{x}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{C["ink"]}"/>'
    s += (f'<path d="M {x-rx*0.9} {cy+ry*0.18} A {rx*0.92} {ry*0.8} 0 0 0 '
          f'{x+rx*0.9} {cy+ry*0.18} Z" fill="{C["blue"]}" opacity="0.5"/>')
    if shine:
        s += f'<circle cx="{x-rx*0.33}" cy="{cy-ry*0.36}" r="{rx*0.36}" fill="#FFFFFF"/>'
        s += f'<circle cx="{x+rx*0.30}" cy="{cy+ry*0.30}" r="{rx*0.16}" fill="#FFFFFF" opacity="0.9"/>'
    return s


def _arc(cx, cy, w, up=True, sw=4.4):
    d = (f"M {cx-w} {cy+2.5} Q {cx} {cy-7.5} {cx+w} {cy+2.5}" if up
         else f"M {cx-w} {cy-2.5} Q {cx} {cy+7.5} {cx+w} {cy-2.5}")
    return f'<path d="{d}" fill="none" stroke="{C["ink"]}" stroke-width="{sw}" stroke-linecap="round"/>'


def _half(cx, cy, rx=9, ry=11, lid=True):
    s = (f'<path d="M {cx-rx} {cy} A {rx} {ry} 0 0 1 {cx+rx} {cy} Z" fill="{C["ink"]}"/>')
    if lid:
        s += (f'<path d="M {cx-rx-1.5} {cy} h {2*rx+3}" stroke="{C["ink"]}" stroke-width="4.2" '
              f'stroke-linecap="round" fill="none"/>')
    return s


def _squint(cx, cy, tilt=1):
    """Narrow angry eye: a lens shape tilted inward."""
    d = (f"M {cx-10} {cy+2} Q {cx} {cy-7} {cx+10} {cy-2*tilt} "
         f"Q {cx} {cy+6} {cx-10} {cy+2} Z")
    return f'<path d="{d}" fill="{C["ink"]}"/>'


def eyes(kind, cy=118):
    if kind == "open":
        return _eye(EL, cy) + _eye(ER, cy)
    if kind == "soft":
        return _eye(EL, cy, 8.4, 10.2) + _eye(ER, cy, 8.4, 10.2)
    if kind == "wide":
        return (_eye(EL, cy, 10.6, 13) + _eye(ER, cy, 10.6, 13)
                + f'<circle cx="{EL}" cy="{cy+1}" r="3.2" fill="#FFFFFF"/>'
                + f'<circle cx="{ER}" cy="{cy+1}" r="3.2" fill="#FFFFFF"/>')
    if kind == "blank":
        # no highlights at all — numbness / dissociation
        return _eye(EL, cy, 8.6, 10, shine=False) + _eye(ER, cy, 8.6, 10, shine=False)
    if kind == "happy":
        return _arc(EL, cy, 11, True) + _arc(ER, cy, 11, True)
    if kind == "happy_big":
        return _arc(EL, cy, 12.5, True, 5) + _arc(ER, cy, 12.5, True, 5)
    if kind == "sad_closed":
        return _arc(EL, cy, 11, False) + _arc(ER, cy, 11, False)
    if kind == "tired":
        return _half(EL, cy) + _half(ER, cy)
    if kind == "teary":
        return (_eye(EL, cy, 9.6, 11.8) + _eye(ER, cy, 9.6, 11.8)
                + f'<path d="M {EL-9} {cy+7} q 9 6 18 0" fill="none" stroke="{C["blue_d"]}" '
                  f'stroke-width="4.6" stroke-linecap="round"/>'
                + f'<path d="M {ER-9} {cy+7} q 9 6 18 0" fill="none" stroke="{C["blue_d"]}" '
                  f'stroke-width="4.6" stroke-linecap="round"/>')
    if kind == "angry":
        return _squint(EL, cy, 1) + _squint(ER, cy, -1)
    if kind == "sparkle":
        return (_eye(EL, cy) + _eye(ER, cy)
                + f'<path d="{sparkle_path(EL-2, cy-3, 6)}" fill="#FFFFFF"/>'
                + f'<path d="{sparkle_path(ER-2, cy-3, 6)}" fill="#FFFFFF"/>')
    if kind == "look":
        return _eye(EL, cy, 9, 11, -3.4) + _eye(ER, cy, 9, 11, -3.4)
    if kind == "look_up":
        return (_eye(EL, cy - 2.5, 9, 10.6) + _eye(ER, cy - 2.5, 9, 10.6))
    if kind == "down":
        return _eye(EL, cy + 1.5, 8.8, 9.4) + _eye(ER, cy + 1.5, 8.8, 9.4)
    if kind == "wink":
        return _eye(EL, cy) + _arc(ER, cy, 10, True)
    if kind == "asym":
        return _eye(EL, cy, 10.6, 13) + _eye(ER, cy, 7.4, 8.6)
    if kind == "squeeze":
        # both eyes shut tight (effort / holding back tears)
        d1 = f"M {EL-11} {cy-4} L {EL+2} {cy} L {EL-11} {cy+5}"
        d2 = f"M {ER+11} {cy-4} L {ER-2} {cy} L {ER+11} {cy+5}"
        st = f'fill="none" stroke="{C["ink"]}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"'
        return f'<path d="{d1}" {st}/><path d="{d2}" {st}/>'
    return ""


def brows(kind, cy=98):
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


def mouth(kind, cx=120, cy=142):
    st = f'fill="none" stroke="{C["ink"]}" stroke-width="3.8" stroke-linecap="round"'
    return {
        "smile":       f'<path d="M {cx-10} {cy-3} Q {cx} {cy+9} {cx+10} {cy-3}" {st}/>',
        "smile_small": f'<path d="M {cx-7} {cy} Q {cx} {cy+6} {cx+7} {cy}" {st}/>',
        "flat":        f'<path d="M {cx-8} {cy+1} Q {cx} {cy+2.6} {cx+8} {cy+1}" {st}/>',
        "frown":       f'<path d="M {cx-9} {cy+5} Q {cx} {cy-4} {cx+9} {cy+5}" {st}/>',
        "wavy":        f'<path d="M {cx-9} {cy+1} Q {cx-4.5} {cy-3.6} {cx} {cy+1} '
                       f'Q {cx+4.5} {cy+5.6} {cx+9} {cy+1}" {st}/>',
        "w":           f'<path d="M {cx-10} {cy-1} Q {cx-5} {cy+7.5} {cx} {cy} '
                       f'Q {cx+5} {cy+7.5} {cx+10} {cy-1}" {st}/>',
        "open":        f'<ellipse cx="{cx}" cy="{cy+3}" rx="6.4" ry="7.6" fill="{C["ink"]}"/>'
                       f'<ellipse cx="{cx}" cy="{cy+6.2}" rx="3.6" ry="3" fill="{C["blush"]}"/>',
        "o":           f'<ellipse cx="{cx}" cy="{cy+2}" rx="4.6" ry="5.4" fill="none" '
                       f'stroke="{C["ink"]}" stroke-width="3.6"/>',
        "tiny":        f'<path d="M {cx-3.5} {cy+1} Q {cx} {cy+4.2} {cx+3.5} {cy+1}" {st}/>',
        "smirk":       f'<path d="M {cx-8} {cy+3} Q {cx+1} {cy+8} {cx+9} {cy-2}" {st}/>',
        "pressed":     f'<path d="M {cx-8} {cy+1} L {cx+8} {cy+1}" {st}/>',
        "tremble":     f'<path d="M {cx-9} {cy} Q {cx-4.5} {cy-2.6} {cx} {cy} '
                       f'Q {cx+4.5} {cy+2.6} {cx+9} {cy}" {st}/>',
        "grit":        f'<path d="M {cx-9} {cy+2} L {cx-3} {cy-1} L {cx+3} {cy+2} '
                       f'L {cx+9} {cy-1}" {st}/>',
        "small_o":     f'<ellipse cx="{cx}" cy="{cy+2}" rx="3.4" ry="4" fill="{C["ink"]}"/>',
        "yawn":        f'<ellipse cx="{cx}" cy="{cy+3}" rx="6" ry="8.4" fill="{C["ink"]}"/>'
                       f'<ellipse cx="{cx}" cy="{cy+6.5}" rx="3.4" ry="3" fill="{C["blush"]}"/>',
        "hmm":         f'<path d="M {cx-7} {cy+2} Q {cx} {cy+5} {cx+7} {cy}" {st}/>',
    }.get(kind, "")


def blush(op=0.8, cy=133):
    return (f'<ellipse cx="81" cy="{cy}" rx="10.5" ry="7" fill="{C["blush"]}" opacity="{op}"/>'
            f'<ellipse cx="159" cy="{cy}" rx="10.5" ry="7" fill="{C["blush"]}" opacity="{op}"/>')


# ------------------------------------------------------------------ arms
ARM = {
    "rest":   [("M 78 184 C 68 196 68 212 76 222", (76, 222)),
               ("M 162 184 C 172 196 172 212 164 222", (164, 222))],
    "hold":   [("M 80 186 C 88 194 94 196 100 197", (HAND_L, HAND_Y)),
               ("M 160 186 C 152 194 146 196 140 197", (HAND_R, HAND_Y))],
    "chest":  [("M 82 184 C 90 191 96 193 101 195", (HAND_L, HAND_Y)),
               ("M 158 184 C 150 191 144 193 139 195", (HAND_R, HAND_Y))],
    "clasp":  [("M 84 190 C 92 200 102 202 108 200", (108, 200)),
               ("M 156 190 C 148 200 138 202 132 200", (132, 200))],
    "reach":  [("M 78 186 C 68 198 68 214 76 224", (76, 224)),
               ("M 160 180 C 176 176 190 166 196 154", (196, 154))],
    "up":     [("M 80 180 C 68 166 68 152 76 142", (76, 142)),
               ("M 160 180 C 172 166 172 152 164 142", (164, 142))],
    "up_one": [("M 78 186 C 68 198 68 214 76 224", (76, 224)),
               ("M 160 178 C 174 162 180 144 178 130", (178, 130))],
    "shy":    [("M 86 182 C 94 192 104 192 110 185", (110, 185)),
               ("M 154 182 C 146 192 136 192 130 185", (130, 185))],
    "open":   [("M 78 186 C 64 188 56 196 54 206", (54, 206)),
               ("M 162 186 C 176 188 184 196 186 206", (186, 206))],
    "hug":    [("M 82 184 C 92 197 104 199 110 195", (110, 195)),
               ("M 158 184 C 148 197 136 199 130 195", (130, 195))],
}


def arms(kind, w=15.0, grip=False):
    out = ""
    for d, (hx, hy) in ARM[kind]:
        out += (f'<path d="{d}" fill="none" stroke="{C["ink"]}" stroke-width="{w+9.2}" '
                f'stroke-linecap="round"/>')
        out += (f'<path d="{d}" fill="none" stroke="{C["paper"]}" stroke-width="{w}" '
                f'stroke-linecap="round"/>')
        out += (f'<circle cx="{hx}" cy="{hy}" r="{w/2+1.4}" fill="{C["paper"]}" '
                f'stroke="{C["ink"]}" stroke-width="4"/>')
        if grip:
            dx = 1 if hx > 120 else -1
            out += (f'<path d="M {hx+dx*5.2} {hy-4.6} q {dx*4.4} {4.6} 0 {9.4}" fill="none" '
                    f'stroke="{C["ink"]}" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>')
        else:
            out += (f'<path d="M {hx-3.4} {hy-1.6} q 3.6 -2.6 7 0.4" fill="none" '
                    f'stroke="{C["ink"]}" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>')
    return out


# ------------------------------------------------------------------ star
def star(cx=120, cy=STAR_Y, r=27, glow=False, on=True):
    if not on or r <= 0:
        return ""
    d = star_path(cx, cy, r, r * 0.45)
    s = ""
    if glow:
        s += f'<circle cx="{cx}" cy="{cy}" r="{r*1.7}" fill="{C["mustard"]}" opacity="0.22"/>'
    s += (f'<path d="{d}" fill="{C["ink"]}" stroke="{C["ink"]}" stroke-width="{r*0.30}" '
          f'stroke-linejoin="round"/>')
    s += (f'<path d="{d}" fill="{C["mustard"]}" stroke="{C["mustard"]}" stroke-width="{r*0.15}" '
          f'stroke-linejoin="round"/>')
    s += f'<path d="{sparkle_path(cx, cy, r*0.27)}" fill="#FFFFFF" opacity="0.95"/>'
    return s


# ------------------------------------------------------------------ extras
def extras(items):
    s = ""
    for it in items:
        k, x, y = it[0], it[1], it[2]
        sc = it[3] if len(it) > 3 else 1.0
        if k in ("tear", "sweat"):
            w, h = 8.5 * sc, 16 * sc
            s += (f'<path d="M {x} {y} c {w*0.65} {h*0.5} {w} {h*0.75} {w} {h} '
                  f'a {w} {w} 0 0 1 {-2*w} 0 c 0 {-h*0.25} {w*0.35} {-h*0.5} {w} {-h} Z" '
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
        elif k == "stress":
            # short radiating ticks — pressure / overload
            for ang, ln in ((-38, 9), (-90, 11), (-142, 9)):
                r1, r2 = 12 * sc, (12 + ln) * sc
                a = math.radians(ang)
                s += (f'<path d="M {x + r1*math.cos(a):.1f} {y + r1*math.sin(a):.1f} '
                      f'L {x + r2*math.cos(a):.1f} {y + r2*math.sin(a):.1f}" fill="none" '
                      f'stroke="{C["ink"]}" stroke-width="3" stroke-linecap="round"/>')
        elif k == "check":
            s += (f'<path d="M {x-7} {y} L {x-1} {y+6} L {x+9} {y-7}" fill="none" '
                  f'stroke="{C["mint_d"]}" stroke-width="4.6" stroke-linecap="round" '
                  f'stroke-linejoin="round"/>')
        elif k == "dots3":
            for i in range(3):
                s += (f'<circle cx="{x + i*11*sc}" cy="{y}" r="{3.4*sc}" fill="{C["ink"]}" '
                      f'opacity="{0.75 - i*0.18}"/>')
    return s


# ------------------------------------------------------------------ compose
def render(eyes_="open", brows_="neutral", mouth_="smile_small", blush_op=0.8,
           arm="hold", star_pos="chest", star_r=27, extras_=(), tilt=0.0,
           squash=1.0, shift=(0, 0), ribbon_mood="calm", ribbon_color="blue",
           glow=False, show_star=True, show_bow=True, show_sash=True,
           bg=None, shadow_op=0.13, aria="Lira, maskot pendamping", uid="lira"):
    sx, sy = shift
    aria = (aria.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace('"', "&quot;"))
    star_xy = {"chest": (120, STAR_Y), "low": (120, 216), "high": (180, 146),
               "side": (192, 186), "none": (120, STAR_Y)}[star_pos]
    sr = star_r if (show_star and star_pos != "none") else 0

    g = []
    g.append(shadow(shadow_op))
    g.append(f'<g id="{uid}-ribbon-back">' + ribbon_back(ribbon_mood, ribbon_color) + '</g>')
    g.append(feet())
    g.append(body())
    if show_sash:
        g.append(sash(ribbon_color))
    g.append(f'<g id="{uid}-hood">' + hood() + '</g>')
    g.append(face())
    g.append(f'<g id="{uid}-petals">' + petals() + '</g>')
    g.append(f'<g id="{uid}-leaf">' + leaf() + '</g>')
    g.append(blush(blush_op))
    g.append(f'<g id="{uid}-eyes">' + eyes(eyes_) + '</g>')
    if brows_ != "none":
        g.append(f'<g id="{uid}-brows">' + brows(brows_) + '</g>')
    g.append(f'<g id="{uid}-mouth">' + mouth(mouth_) + '</g>')
    if sr > 0:
        g.append(f'<g id="{uid}-star">' + star(star_xy[0], star_xy[1], sr, glow=glow) + '</g>')
    if show_bow:
        g.append(f'<g id="{uid}-bow">' + bow(ribbon_color) + '</g>')
    g.append(f'<g id="{uid}-arms">' + arms(arm, grip=(arm in ("hold", "chest", "hug"))) + '</g>')
    g.append(extras(extras_))

    tf = f"translate(120 252) rotate({tilt}) scale(1 {squash}) translate(-120 -252)"
    if (sx, sy) != (0, 0):
        tf = f"translate({sx} {sy}) " + tf
    body_g = (f'<g id="{uid}-char" transform="{tf}">'
              f'<g id="{uid}-body">' + "".join(g) + "</g></g>")
    bgrect = f'<rect width="240" height="270" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}" width="240" height="270" '
            f'role="img" aria-label="{aria}">{bgrect}{body_g}</svg>')
