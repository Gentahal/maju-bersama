---
name: "Jembatan Curhat Warm Editorial Design System"
description: "Sistem desain modern, hangat, dan editorial dengan gaya soft neo-brutalism untuk platform kesehatan mental dan pendengar curhat mahasiswa (Techcomfest 2027)."
---

# DESIGN.md — Jembatan Curhat (Warm Editorial & Soft Neo-Brutalism)

Sistem desain untuk web app **Jembatan Curhat** (Techcomfest 2027, Web Application Competition, Sub-Tema 3: Smart Lifestyle & Digital Wellbeing).
Terinspirasi dari estetika editorial modern (seperti Wellnessty): palet krem/beige hangat, tipografi serif klasik dipadu sans-serif modern, batas garis gelap terstruktur (soft neo-brutalism), dan kartu beraksen pastel lembut (mustard, soft blue, warm peach).

- Versi: 2.0 (18 November 2026)
- Status: Konseptual dan implementatif
- Arah visual: Hangat seperti kertas editorial buku berkualitas, ramah manusia (human-centric), tenang, bebas kesan 'AI slop' klinis yang kaku atau gradasi 3D sintetis.

## Overview

Jembatan Curhat dirancang sebagai **ruang aman, membumi, dan manusiawi**. Menghindari tampilan "AI generik klinis" (seperti latar biru tua monoton, neon glow, atau gradasi gelap dingin). Alih-alih demikian, antarmuka menggunakan:
1. **Latar Belakang Hangat**: Krem/beige (`#F4EFE6` / `#FAF8F3`) yang menenangkan pandangan mata mahasiswa.
2. **Tipografi Editorial**: Huruf Serif klasik (`Newsreader`, `Playfair Display`, serif berbobot medium/bold) untuk judul/heading yang elegan, dan Sans-serif (`Plus Jakarta Sans`) untuk teks tubuh (body text) yang sangat terbaca dengan spasi baris longgar.
3. **Soft Neo-Brutalism Bersih**: Border garis tipis gelap (`#2D2A26` atau `border-[#2D2A26]/80`), radius sudut sedang yang ramah (`rounded-xl` hingga `rounded-2xl`), dan shadow tegas minimalis tanpa blur kotor (`shadow-[3px_3px_0px_#2D2A26]`).
4. **Palet Aksen Pastel Ceria namun Lembut**:
   - Mustard Pastel (`#F9D05F`): Aksi utama dan penanda positif.
   - Sky/Soft Blue Pastel (`#A2D2DF`): Informasi, refleksi, edukasi, dan pendengar.
   - Peach/Coral Hangat (`#F4BCA9`): Bantuan darurat krisis dan perhatian khusus.
   - Mint/Sage Pastel (`#BCE3C5`): Status aman dan keberhasilan.

Prinsip utama:
1. **Aman sebelum indah**: Tombol krisis peach/coral 1-tap dapat diakses instan di semua layar.
2. **Satu langkah berikutnya selalu jelas**: Tepat satu aksi utama (mustard solid dengan border gelap) per layar.
3. **Jujur tentang batas**: Label permanen "Ini AI, bukan konselor" dan penafian etis selalu terlihat.
4. **Pengguna memegang kendali**: Fleksibilitas menyunting, menonaktifkan bagian lembar cerita, dan opsi pembersihan privasi instan.

## Colors

```yaml
colors:
  primary: "#F9D05F"
  on-primary: "#2D2A26"
  surface: "#FFFFFF"
  on-surface: "#2D2A26"
  background: "#F4EFE6"
  background-light: "#FAF8F3"
  text-primary: "#2D2A26"
  text-secondary: "#5C564E"
  text-muted: "#5C564E"
  border-dark: "#2D2A26"
  mustard: "#F9D05F"
  mustard-hover: "#F3C440"
  soft-blue: "#A2D2DF"
  soft-blue-hover: "#8EC7D6"
  warm-peach: "#F4BCA9"
  warm-peach-hover: "#EEA993"
  mint: "#BCE3C5"
  card-bg: "#FFFFFF"
  card-beige: "#FAF8F3"
  line: "#2D2A26"
  line-soft: "rgba(45, 42, 38, 0.15)"
  paper: "#FAF8F3"
  paper-text: "#2D2A26"
  paper-muted: "#6E675D"
  paper-accent: "#2D2A26"
```

## Typography

Kombinasi font: **Newsreader** & **Playfair Display** (Google Fonts) untuk judul/heading bertaraf editorial, serta **Plus Jakarta Sans** (Google Fonts) untuk teks tubuh, tombol, dan elemen data teknis.

```yaml
typography:
  display:
    fontFamily: "Newsreader"
    fontSize: 42px
    fontWeight: 600
    lineHeight: 50px
    letterSpacing: -0.5px
  display-mobile:
    fontFamily: "Newsreader"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.25px
  h1:
    fontFamily: "Newsreader"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: -0.25px
  h2:
    fontFamily: "Newsreader"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0px
  h3:
    fontFamily: "Newsreader"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 30px
    letterSpacing: 0px
  body:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  label:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  meta:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
```

## Layout & Spacing

Tata letak lapang, dermawan ruang putih (generous breathing room):
- Padding internal kartu luas: `p-6`, `p-8`
- Jarak antar seksi dan elemen: `gap-6`, `gap-8`
- Kontainer terpusat untuk readability:
  - Mobile: Max 680px (atau 720px)
  - Desktop: Max 1120px - 1200px (grid 12-kolom terstruktur)

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Shapes

- **Shapes**:
  - `sm`: 8px (input, chip internal)
  - `DEFAULT` / `md`: 16px (`rounded-xl` / `rounded-2xl` untuk tombol, kartu, input container)
  - `lg`: 24px (`rounded-2xl` / `rounded-3xl` untuk kontainer besar)
  - `full`: 9999px (pills, badges, tombol bantuan)
- **Borders & Shadow (Soft Neo-Brutalism)**:
  - Border tipis gelap: `border border-[#2D2A26]` (atau `border border-gray-900`)
  - Bayangan solid tegas tanpa blur: `shadow-[3px_3px_0px_#2D2A26]` atau `shadow-[4px_4px_0px_#2D2A26]`
  - Interaksi hover: Pergeseran posisi halus `hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#2D2A26]` atau transisi warna cerah.

```yaml
rounded:
  sm: 8px
  DEFAULT: 16px
  md: 16px
  lg: 24px
  full: 9999px
```

## Motion & Micro-interaction

- Transisi cepat dan responsif: 150ms cubic-bezier(0.2, 0, 0, 1)
- Latihan napas teratur dengan ritme 4-4-4-4 (16 detik lingkaran mengembang dan mengempis)
- Menghormati `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- Suara hangat, menenangkan, penuh empati, manusiawi ("kamu").
- Tanpa istilah klinis kaku atau penghakiman diagnosa.
- Transparan: "Ini AI pendengar, bukan konselor profesional".

## Components

- **Button** → `@components/button.html`: `button-primary` (mustard), `button-help` (peach), `button-secondary` (white/beige border gelap)
- **Card** → `@components/card.html`: `card-elevated`, `card-pastel`, `card-editorial`
- **Chip** → `@components/chip.html`: `chip-badge`, `chip-filter`
- **Input Field** → `@components/input-field.html`: `input-chat`, `input-text`
- **Modal** → `@components/modal.html`: `modal-crisis`, `modal-delete`
