# -*- coding: utf-8 -*-
"""
LIRA — Animation system
CSS keyframes injected into the SVG, driven by named part groups.
Respects prefers-reduced-motion.
"""
import re

# ---------------------------------------------------------------- keyframes
K = {}

# gentle idle breathing — the baseline for every state
K["idle"] = """
@keyframes lira-breathe {
  0%,100% { transform: translateY(0) scaleY(1); }
  50%     { transform: translateY(-1.6px) scaleY(1.012); }
}
@keyframes lira-sway {
  0%,100% { transform: rotate(-1.4deg); }
  50%     { transform: rotate(1.4deg); }
}
@keyframes lira-blink {
  0%,92%,100% { transform: scaleY(1); }
  95%         { transform: scaleY(0.08); }
}
@keyframes lira-leaf-sway {
  0%,100% { transform: rotate(-3deg); }
  50%     { transform: rotate(3.5deg); }
}
@keyframes lira-ribbon-drift {
  0%,100% { transform: translate(0,0) rotate(0deg); }
  50%     { transform: translate(-1.5px,-1px) rotate(1.6deg); }
}
@keyframes lira-star-glow {
  0%,100% { opacity: 1; transform: scale(1); }
  50%     { opacity: 0.82; transform: scale(1.05); }
}
@keyframes lira-star-float {
  0%,100% { transform: translateY(0) rotate(0deg); }
  50%     { transform: translateY(-3px) rotate(2deg); }
}
"""

K["states"] = """
/* breathing variants */
@keyframes lira-breathe-slow {
  0%,100% { transform: translateY(0) scaleY(1); }
  50%     { transform: translateY(-1px) scaleY(1.008); }
}
@keyframes lira-breathe-fast {
  0%,100% { transform: translateY(0) scaleY(1); }
  50%     { transform: translateY(-2.2px) scaleY(1.02); }
}
@keyframes lira-tremble {
  0%,100% { transform: translate(0,0); }
  20%     { transform: translate(-0.7px,0.4px); }
  40%     { transform: translate(0.6px,-0.5px); }
  60%     { transform: translate(-0.5px,-0.3px); }
  80%     { transform: translate(0.5px,0.5px); }
}
@keyframes lira-slump {
  0%,100% { transform: translateY(0) scaleY(1); }
  50%     { transform: translateY(1.6px) scaleY(0.985); }
}
@keyframes lira-joy-bounce {
  0%,100% { transform: translateY(0) scaleY(1); }
  30%     { transform: translateY(-3.4px) scaleY(1.02); }
  55%     { transform: translateY(0.6px) scaleY(0.99); }
}
@keyframes lira-tear-fall {
  0%      { transform: translateY(0); opacity: 0; }
  12%     { opacity: 1; }
  80%     { transform: translateY(14px); opacity: 1; }
  100%    { transform: translateY(20px); opacity: 0; }
}
@keyframes lira-pulse-glow {
  0%,100% { opacity: 0.18; transform: scale(1); }
  50%     { opacity: 0.4;  transform: scale(1.12); }
}
@keyframes lira-twinkle {
  0%,100% { opacity: 0.35; transform: scale(0.85); }
  50%     { opacity: 1;    transform: scale(1.15); }
}
@keyframes lira-dots {
  0%,100% { opacity: 0.2; }
  50%     { opacity: 1; }
}
@keyframes lira-rise {
  0%   { transform: translateY(4px); opacity: 0; }
  30%  { opacity: 1; }
  100% { transform: translateY(-10px); opacity: 0; }
}
@keyframes lira-swing {
  0%,100% { transform: rotate(-5deg); }
  50%     { transform: rotate(5deg); }
}
@keyframes lira-shiver-arm {
  0%,100% { transform: rotate(0deg); }
  50%     { transform: rotate(2.5deg); }
}
"""

REDUCED = """
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; }
}
"""


def css(extra=""):
    return ("<style type=\"text/css\"><![CDATA[\n"
            + K["idle"] + K["states"] + extra + REDUCED
            + "\n]]></style>")


# ---------------------------------------------------------------- presets
# each: name -> dict(body, leaf, ribbon, star, eyes, extra_css, glow)
PRESETS = {
    "idle": dict(
        body="lira-breathe 4.2s ease-in-out infinite",
        leaf="lira-leaf-sway 4.6s ease-in-out infinite",
        ribbon="lira-ribbon-drift 6s ease-in-out infinite",
        star="lira-star-glow 3.6s ease-in-out infinite",
    ),
    "idle-slow": dict(
        body="lira-breathe-slow 6s ease-in-out infinite",
        leaf="lira-leaf-sway 7s ease-in-out infinite",
        ribbon="lira-ribbon-drift 9s ease-in-out infinite",
        star="lira-star-glow 5s ease-in-out infinite",
    ),
    "calm": dict(
        body="lira-breathe-slow 6.5s ease-in-out infinite",
        leaf="lira-leaf-sway 8s ease-in-out infinite",
        ribbon="lira-ribbon-drift 10s ease-in-out infinite",
        star="lira-star-glow 5.5s ease-in-out infinite",
    ),
    "anxious": dict(
        body="lira-breathe-fast 1.5s ease-in-out infinite, lira-tremble 0.32s linear infinite",
        leaf="lira-leaf-sway 1.8s ease-in-out infinite",
        ribbon="lira-shiver-arm 0.9s ease-in-out infinite",
        star="lira-star-glow 1.6s ease-in-out infinite",
    ),
    "sad": dict(
        body="lira-slump 5.5s ease-in-out infinite",
        leaf="lira-leaf-sway 8s ease-in-out infinite",
        ribbon="lira-ribbon-drift 11s ease-in-out infinite",
        star="lira-star-glow 6s ease-in-out infinite",
        extra=".lira-tear { animation: lira-tear-fall 3.4s ease-in infinite; }",
    ),
    "joy": dict(
        body="lira-joy-bounce 2.4s ease-in-out infinite",
        leaf="lira-leaf-sway 2.2s ease-in-out infinite",
        ribbon="lira-ribbon-drift 3s ease-in-out infinite",
        star="lira-star-float 2.6s ease-in-out infinite",
    ),
    "hopeful": dict(
        body="lira-breathe 3.4s ease-in-out infinite",
        leaf="lira-leaf-sway 3s ease-in-out infinite",
        ribbon="lira-ribbon-drift 4s ease-in-out infinite",
        star="lira-star-float 3s ease-in-out infinite",
        extra=".lira-glow { animation: lira-pulse-glow 3.2s ease-in-out infinite; }\n"
              ".lira-spark { animation: lira-twinkle 2.4s ease-in-out infinite; }",
    ),
    "thinking": dict(
        body="lira-breathe-slow 4.5s ease-in-out infinite",
        leaf="lira-leaf-sway 5s ease-in-out infinite",
        ribbon="lira-ribbon-drift 7s ease-in-out infinite",
        star="lira-star-glow 4s ease-in-out infinite",
        extra=".lira-dot { animation: lira-dots 1.4s ease-in-out infinite; }\n"
              ".lira-dot:nth-of-type(2) { animation-delay: .18s; }\n"
              ".lira-dot:nth-of-type(3) { animation-delay: .36s; }",
    ),
    "sleepy": dict(
        body="lira-breathe-slow 7s ease-in-out infinite",
        leaf="lira-leaf-sway 9s ease-in-out infinite",
        ribbon="lira-ribbon-drift 12s ease-in-out infinite",
        star="lira-star-glow 6s ease-in-out infinite",
        extra=".lira-z { animation: lira-rise 3.6s ease-out infinite; }\n"
              ".lira-z:nth-of-type(2) { animation-delay: 1.2s; }",
    ),
    "grounded": dict(
        body="lira-breathe-slow 8s ease-in-out infinite",
        leaf="lira-leaf-sway 10s ease-in-out infinite",
        ribbon="lira-ribbon-drift 13s ease-in-out infinite",
        star="lira-star-glow 7s ease-in-out infinite",
        extra=".lira-glow { animation: lira-pulse-glow 8s ease-in-out infinite; }",
    ),
    "static": dict(
        body="", leaf="", ribbon="", star="",
    ),
}


def apply(svg, preset="idle", uid="lira"):
    """Inject CSS + animation bindings into an SVG string."""
    p = PRESETS.get(preset, PRESETS["idle"])
    extra = p.get("extra", "")

    # scope generic class hooks
    style = css(extra)

    def anim(el_id, rule):
        return f"#{el_id} {{ {rule} }}" if rule else ""

    rules = []
    if p.get("body"):
        rules.append(f"#{uid}-body {{ animation: {p['body']}; "
                     f"transform-origin: 120px 250px; transform-box: view-box; }}")
    if p.get("leaf"):
        rules.append(f"#{uid}-leaf {{ animation: {p['leaf']}; "
                     f"transform-origin: 132px 30px; transform-box: view-box; }}")
    if p.get("ribbon"):
        rules.append(f"#{uid}-ribbon-back {{ animation: {p['ribbon']}; "
                     f"transform-origin: 120px 214px; transform-box: view-box; }}")
    if p.get("star"):
        rules.append(f"#{uid}-star {{ animation: {p['star']}; "
                     f"transform-origin: 120px 192px; transform-box: view-box; }}")

    # blink on open-eyed states
    rules.append(f"#{uid}-eyes {{ animation: lira-blink 5.5s ease-in-out infinite; "
                 f"transform-origin: 120px 118px; transform-box: view-box; }}")

    style = style.replace("]]></style>", "\n" + "\n".join(rules) + "\n]]></style>")

    # insert after the opening <svg ...> tag
    m = re.search(r"<svg[^>]*>", svg)
    if not m:
        return svg
    i = m.end()
    return svg[:i] + style + svg[i:]


# which preset fits which emotion
EMOTION_PRESET = {
    "neutral": "idle", "welcome": "joy", "listening": "calm", "reflect": "thinking",
    "sad": "sad", "anxious": "anxious", "overwhelmed": "anxious", "angry": "anxious",
    "numb": "idle-slow", "lonely": "idle-slow", "confused": "thinking", "tired": "sleepy",
    "hopeful": "hopeful", "relieved": "joy", "grateful": "calm", "grounded": "grounded",
    "curious": "hopeful", "supported": "calm", "proud": "joy",
    "thinking": "thinking", "sorry": "idle-slow", "serious": "idle-slow", "safe": "calm",
}
