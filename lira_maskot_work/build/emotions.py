# -*- coding: utf-8 -*-
"""
LIRA — Emotion & Pose Library
Each entry maps a psychological state to concrete vector parameters.
Grounded in FILOSOFI_LIRA: gentle, empathetic, reassuring, guiding, respectful.
"""

EMOTIONS = {
    # ---------------- core / brand states
    "neutral": dict(
        label="Netral", en="Neutral", id="Tenang, siap mendengar",
        eyes_="open", brows_="neutral", mouth_="smile_small",
        arm="rest", ribbon_mood="calm", star_pos="chest", star_r=26,
        blush_op=0.65, extras_=[("spark_sm", 196, 96, 0.8)],
    ),
    "welcome": dict(
        label="Menyambut", en="Welcome", id="Onboarding — menyapa pengguna",
        eyes_="happy_big", brows_="raised", mouth_="open",
        arm="open", ribbon_mood="flow", star_pos="chest", star_r=26,
        blush_op=0.95, tilt=-3.0,
        extras_=[("spark", 200, 84), ("spark_sm", 44, 106, 0.7)],
    ),
    "listening": dict(
        label="Mendengar", en="Listening", id="Menemani pengguna bercerita",
        eyes_="soft", brows_="worried", mouth_="tiny",
        arm="clasp", ribbon_mood="still", star_pos="chest", star_r=24,
        blush_op=0.6, tilt=4.0,
    ),
    "reflect": dict(
        label="Refleksi", en="Reflecting", id="Meninjau ringkasan cerita",
        eyes_="look_up", brows_="neutral", mouth_="hmm",
        arm="hold", ribbon_mood="calm", star_pos="low", star_r=22,
        blush_op=0.5, tilt=6.0, extras_=[("dot", 178, 74), ("dot", 190, 88, 0.8)],
    ),

    # ---------------- difficult emotions
    "sad": dict(
        label="Sedih", en="Sad", id="Kesedihan — divalidasi, tidak dihakimi",
        eyes_="teary", brows_="sad", mouth_="frown",
        arm="clasp", ribbon_mood="still", star_pos="chest", star_r=20,
        blush_op=0.45, tilt=5.0, squash=0.96,
        extras_=[("tear", 174, 130, 0.8), ("tear", 66, 134, 0.6)],
    ),
    "anxious": dict(
        label="Cemas", en="Anxious", id="Kecemasan — napas pendek, butuh jeda",
        eyes_="wide", brows_="worried", mouth_="tremble",
        arm="shy", ribbon_mood="flow", star_pos="chest", star_r=20,
        blush_op=0.75, tilt=-3.0, squash=0.98,
        extras_=[("sweat", 186, 88, 1.0), ("stress", 172, 62, 0.7), ("dot", 38, 118, 0.9)],
    ),
    "overwhelmed": dict(
        label="Kewalahan", en="Overwhelmed", id="Beban berlebih — ajak berhenti sejenak",
        eyes_="squeeze", brows_="sad", mouth_="pressed",
        arm="shy", ribbon_mood="still", star_pos="chest", star_r=12,
        blush_op=0.4, tilt=10.0, squash=0.91,
        extras_=[("stress", 170, 58, 1.1), ("stress", 196, 84, 0.8),
                 ("sweat", 178, 100, 0.8), ("dot", 32, 92, 0.9)],
    ),
    "angry": dict(
        label="Marah", en="Angry", id="Kemarahan — energi yang sah",
        eyes_="angry", brows_="angry", mouth_="grit",
        arm="clasp", ribbon_mood="flow", star_pos="chest", star_r=24,
        blush_op=1.0, tilt=0.0,
        extras_=[("spark", 40, 74, 0.75), ("spark", 200, 74, 0.75)],
    ),
    "numb": dict(
        label="Hampa", en="Numb", id="Mati rasa — tidak apa-apa belum bisa merasakan",
        eyes_="blank", brows_="flat", mouth_="pressed",
        arm="rest", ribbon_mood="still", star_pos="chest", star_r=14,
        blush_op=0.15, tilt=0.0, squash=0.98,
    ),
    "lonely": dict(
        label="Kesepian", en="Lonely", id="Kesepian — hadir tanpa menuntut",
        eyes_="look", brows_="sad", mouth_="tiny",
        arm="hug", ribbon_mood="still", star_pos="chest", star_r=14,
        blush_op=0.25, tilt=6.0, squash=0.93, shift=(-3, 2),
    ),
    "confused": dict(
        label="Bingung", en="Confused", id="Belum tahu harus mulai dari mana",
        eyes_="asym", brows_="raised", mouth_="wavy",
        arm="shy", ribbon_mood="calm", star_pos="chest", star_r=20,
        blush_op=0.7, tilt=-7.0,
        extras_=[("q", 186, 84, 1.1), ("dots3", 34, 118, 0.55)],
    ),
    "tired": dict(
        label="Lelah", en="Tired", id="Kelelahan — istirahat itu sah",
        eyes_="tired", brows_="flat", mouth_="yawn",
        arm="rest", ribbon_mood="still", star_pos="chest", star_r=16,
        blush_op=0.3, tilt=2.0, squash=0.92,
        extras_=[("z", 182, 70, 1.1), ("z", 197, 55, 0.75)],
    ),

    # ---------------- positive / growth states
    "hopeful": dict(
        label="Berharap", en="Hopeful", id="Harapan — satu langkah kecil",
        eyes_="sparkle", brows_="raised", mouth_="smile",
        arm="up_one", ribbon_mood="flow", star_pos="high", star_r=24,
        blush_op=0.9, tilt=-4.0, glow=True,
        extras_=[("spark", 44, 82), ("spark_sm", 198, 64, 0.8)],
    ),
    "relieved": dict(
        label="Lega", en="Relieved", id="Kelegaan — beban sedikit berkurang",
        eyes_="sad_closed", brows_="raised", mouth_="open",
        arm="open", ribbon_mood="flow", star_pos="chest", star_r=26,
        blush_op=0.95, tilt=-2.0, squash=0.98,
        extras_=[("spark", 42, 90, 0.9), ("sweat", 186, 96, 0.6)],
    ),
    "grateful": dict(
        label="Bersyukur", en="Grateful", id="Rasa syukur — hal kecil yang berarti",
        eyes_="happy", brows_="neutral", mouth_="smile",
        arm="chest", ribbon_mood="calm", star_pos="chest", star_r=26,
        blush_op=1.0, tilt=2.0,
        extras_=[("heart", 182, 80, 0.9)],
    ),
    "grounded": dict(
        label="Membumi", en="Grounded", id="Latihan napas & grounding",
        eyes_="sad_closed", brows_="none", mouth_="flat",
        arm="rest", ribbon_mood="still", star_pos="chest", star_r=24,
        blush_op=0.45, tilt=0.0, glow=True, squash=1.0,
        extras_=[("dot", 48, 196, 0.35), ("dot", 192, 196, 0.35)],
    ),
    "curious": dict(
        label="Ingin tahu", en="Curious", id="Menjelajah pilihan bantuan",
        eyes_="wide", brows_="raised", mouth_="small_o",
        arm="reach", ribbon_mood="flow", star_pos="side", star_r=22,
        blush_op=0.8, tilt=-5.0,
        extras_=[("spark_sm", 44, 98, 1.0), ("q", 204, 62, 0.8)],
    ),
    "supported": dict(
        label="Didampingi", en="Supported", id="Merasa ditemani — bukan sendiri",
        eyes_="happy", brows_="neutral", mouth_="smile_small",
        arm="hug", ribbon_mood="calm", star_pos="chest", star_r=24,
        blush_op=0.9, tilt=3.0, glow=True,
        extras_=[("heart", 184, 84, 0.75), ("heart", 60, 96, 0.5)],
    ),
    "proud": dict(
        label="Bangga", en="Proud", id="Mengapresiasi usaha sendiri",
        eyes_="wink", brows_="raised", mouth_="smirk",
        arm="chest", ribbon_mood="flow", star_pos="chest", star_r=29,
        blush_op=0.95, tilt=-3.0,
        extras_=[("spark", 42, 76), ("spark", 200, 76, 0.85)],
    ),

    # ---------------- interface / functional states
    "thinking": dict(
        label="Memproses", en="Thinking", id="Loading / memproses cerita",
        eyes_="look", brows_="worried", mouth_="hmm",
        arm="shy", ribbon_mood="still", star_pos="chest", star_r=18,
        blush_op=0.55, tilt=-3.0,
        extras_=[("dot", 172, 82), ("dot", 188, 82, 0.75), ("dot", 204, 82, 0.5)],
    ),
    "sorry": dict(
        label="Meminta maaf", en="Apologetic", id="Batas AI — jujur & rendah hati",
        eyes_="sad_closed", brows_="sad", mouth_="wavy",
        arm="clasp", ribbon_mood="still", star_pos="chest", star_r=18,
        blush_op=0.65, tilt=8.0, squash=0.96,
        extras_=[("sweat", 182, 94, 0.6)],
    ),
    "serious": dict(
        label="Serius", en="Serious", id="Konteks darurat — tanpa ekspresi ceria",
        eyes_="open", brows_="flat", mouth_="pressed",
        arm="rest", ribbon_mood="still", star_pos="chest", star_r=22,
        blush_op=0.0, tilt=0.0,
    ),
    "safe": dict(
        label="Aman", en="Safe", id="Status aman — privasi terjaga",
        eyes_="open", brows_="neutral", mouth_="smile_small",
        arm="rest", ribbon_mood="calm", star_pos="chest", star_r=24,
        blush_op=0.7, tilt=0.0,
        extras_=[("check", 196, 74, 0.9)],
    ),
}

ORDER = [
    "neutral", "welcome", "listening", "reflect",
    "sad", "anxious", "overwhelmed", "angry", "numb", "lonely", "confused", "tired",
    "hopeful", "relieved", "grateful", "grounded", "curious", "supported", "proud",
    "thinking", "sorry", "serious", "safe",
]

GROUPS = [
    ("Inti & Peran", ["neutral", "welcome", "listening", "reflect"]),
    ("Emosi Sulit", ["sad", "anxious", "overwhelmed", "angry", "numb", "lonely", "confused", "tired"]),
    ("Pertumbuhan", ["hopeful", "relieved", "grateful", "grounded", "curious", "supported", "proud"]),
    ("Antarmuka", ["thinking", "sorry", "serious", "safe"]),
]
