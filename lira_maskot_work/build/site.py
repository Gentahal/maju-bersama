#!/usr/bin/env python3
"""Build the interactive HTML preview / usage gallery for LIRA."""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emotions import EMOTIONS, GROUPS

ROOT = "/Users/harits/Downloads/lira_maskot_work/out"


def build():
    cards = []
    for gname, keys in GROUPS:
        inner = []
        for k in keys:
            p = EMOTIONS[k]
            inner.append(f"""
      <figure class="card">
        <div class="art"><img src="animated/lira-{k}.svg" alt="{p['label']}"></div>
        <figcaption>
          <span class="name">{p['label']}</span>
          <span class="en">{p['en']}</span>
          <span class="desc">{p['id']}</span>
        </figcaption>
      </figure>""")
        cards.append(f"""
  <section>
    <h2>{gname}</h2>
    <div class="grid">{''.join(inner)}</div>
  </section>""")

    html = f"""<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>LIRA — Maskot & Sistem Animasi</title>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
  :root {{
    --bg:#F4EFE6; --paper:#FAF8F3; --ink:#2D2A26; --ink2:#5C564E;
    --mustard:#F9D05F; --blue:#A2D2DF; --peach:#F4BCA9; --mint:#BCE3C5;
  }}
  *{{box-sizing:border-box;}}
  body{{margin:0;background:var(--bg);color:var(--ink);
    font-family:'Plus Jakarta Sans',system-ui,sans-serif;
    -webkit-font-smoothing:antialiased;}}
  header{{padding:64px 32px 40px;max-width:1180px;margin:0 auto;}}
  h1{{font-family:'Newsreader',serif;font-weight:600;font-size:52px;
    line-height:1.05;letter-spacing:-1px;margin:0 0 12px;}}
  .tagline{{font-family:'Newsreader',serif;font-style:italic;font-size:21px;
    color:var(--ink2);margin:0 0 22px;}}
  .meta{{display:flex;flex-wrap:wrap;gap:10px;}}
  .pill{{border:1.5px solid var(--ink);border-radius:999px;padding:6px 14px;
    font-size:13px;font-weight:600;background:var(--paper);
    box-shadow:2px 2px 0 var(--ink);}}
  .pill.m{{background:var(--mustard);}}
  .pill.b{{background:var(--blue);}}
  .pill.p{{background:var(--peach);}}
  .pill.g{{background:var(--mint);}}
  main{{max-width:1180px;margin:0 auto;padding:0 32px 90px;}}
  section{{margin-top:52px;}}
  h2{{font-family:'Newsreader',serif;font-size:26px;font-weight:600;
    margin:0 0 20px;padding-bottom:10px;border-bottom:2px solid var(--ink);}}
  .grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));
    gap:18px;}}
  .card{{margin:0;background:var(--paper);border:2px solid var(--ink);
    border-radius:16px;box-shadow:3px 3px 0 var(--ink);
    padding:14px 12px 16px;text-align:center;
    transition:transform .15s cubic-bezier(.2,0,0,1),box-shadow .15s;}}
  .card:hover{{transform:translate(-2px,-2px);box-shadow:5px 5px 0 var(--ink);}}
  .art{{height:170px;display:flex;align-items:center;justify-content:center;}}
  .art img{{max-height:170px;max-width:100%;}}
  figcaption{{display:flex;flex-direction:column;gap:3px;margin-top:8px;}}
  .name{{font-weight:700;font-size:14px;}}
  .en{{font-size:11px;color:var(--ink2);text-transform:uppercase;
    letter-spacing:.06em;}}
  .desc{{font-size:11.5px;color:var(--ink2);line-height:1.45;margin-top:3px;}}
  .note{{background:var(--paper);border:2px solid var(--ink);border-radius:16px;
    box-shadow:4px 4px 0 var(--ink);padding:24px 26px;margin-top:26px;}}
  .note h3{{font-family:'Newsreader',serif;font-size:20px;margin:0 0 10px;}}
  .note p,.note li{{font-size:14px;line-height:1.65;color:var(--ink2);}}
  .note ul{{margin:8px 0 0;padding-left:20px;}}
  code{{background:var(--bg);border:1px solid rgba(45,42,38,.25);
    border-radius:6px;padding:1px 6px;font-size:12.5px;}}
  footer{{border-top:2px solid var(--ink);margin-top:60px;padding:26px 32px 50px;
    max-width:1180px;margin-left:auto;margin-right:auto;
    font-size:13px;color:var(--ink2);}}
  @media (prefers-reduced-motion: reduce){{ *{{animation:none!important;}} }}
</style></head>
<body>
<header>
  <h1>LIRA</h1>
  <p class="tagline">A Little Light Along the Way.</p>
  <div class="meta">
    <span class="pill m">23 emosi</span>
    <span class="pill b">SVG + GIF</span>
    <span class="pill p">Warm Editorial</span>
    <span class="pill g">Soft Neo-Brutalism</span>
    <span class="pill">240 × 270 grid</span>
  </div>
</header>
<main>
{''.join(cards)}

  <div class="note">
    <h3>Cara pakai</h3>
    <ul>
      <li><strong>Web (animasi):</strong> <code>&lt;img src="animated/lira-listening.svg"&gt;</code> — animasi CSS sudah tertanam di dalam file.</li>
      <li><strong>Web (statis):</strong> <code>&lt;img src="svg/lira-listening.svg"&gt;</code> untuk ikon &amp; keadaan beban-rendah.</li>
      <li><strong>Chat / sosmed:</strong> pakai file di <code>gif/</code>.</li>
      <li><strong>Inline (bisa diwarnai via CSS):</strong> tempel isi SVG langsung ke DOM, lalu targetkan <code>#lira-&lt;state&gt;-eyes</code>, <code>-mouth</code>, <code>-star</code>, dst.</li>
    </ul>
  </div>

  <div class="note">
    <h3>Prinsip yang dijaga</h3>
    <ul>
      <li>Ungu pada konsep awal diganti <strong>peach</strong> agar sesuai token desain; mustard pada bintang, mint pada tunas, soft blue pada pita.</li>
      <li>Tanpa glow berat / gradasi 3D — hanya isian rata, outline gelap, dan bayangan solid.</li>
      <li><strong>Serius</strong> &amp; <strong>Meminta maaf</strong> sengaja tanpa ekspresi ceria untuk konteks darurat dan batas AI.</li>
      <li>Semua animasi menghormati <code>prefers-reduced-motion</code>.</li>
    </ul>
  </div>
</main>
<footer>
  Lira bukan cahaya yang menghapus semua kesulitan. Lira adalah cahaya kecil yang menemani seseorang melihat langkah berikutnya.
</footer>
</body></html>"""
    p = os.path.join(ROOT, "index.html")
    open(p, "w").write(html)
    return p


if __name__ == "__main__":
    print(build())
