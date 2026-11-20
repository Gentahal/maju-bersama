# DESIGN.md — Jembatan Curhat

Sistem desain untuk web app **Jembatan Curhat** (Techcomfest 2027, Web Application Competition, Sub-Tema 3: Smart Lifestyle & Digital Wellbeing).
Dokumen ini turunan dari PRD v1.2 dan menjadi acuan tunggal untuk UI, animasi, teks antarmuka, aksesibilitas, dan PDF.

- Versi: 2.0 (19 November 2026 — implementasi beralih ke sistem desain **Warm Editorial & Soft Neo-Brutalism** pada `docs/design_system_warm_editorial_soft_neo_brutalism.md`; bagian 1–17 tetap dipertahankan sebagai arsip riset dan konvensi non-visual)
- Pemilik: Anggota 1 (Frontend dan UI/UX), ditinjau Anggota 3 (Konten)
- Status: usulan desain. Belum diuji ke pengguna. Semua angka kontras dihitung dengan rumus WCAG 2.x dan perlu dicek ulang dengan alat (misalnya WebAIM Contrast Checker) sebelum rilis.

---

## 1. Ringkasan desain dalam satu paragraf

Jembatan Curhat dirancang sebagai **ruang tenang di dasar laut**. Pengguna "menyelam" lewat percakapan: warna latar perlahan menggelap seiring pertanyaan terjawab, lalu naik kembali ke permukaan saat ia mendapat langkah berikutnya. Hanya satu hal yang dibuat mencolok, yaitu **perubahan kedalaman itu sendiri**. Selebihnya sengaja diam: satu keluarga huruf, kartu kaca yang datar tanpa bayangan tebal, satu warna aksi (amber), dan satu warna bantuan (coral) yang tidak dipakai untuk hal lain.

**Kalimat arah visual:** tenang seperti air dalam, hangat seperti lampu kapal, dan selalu menunjukkan jalan ke permukaan.

## 2. Dasar riset

Ringkasan temuan yang membentuk keputusan desain. Ini hasil pencarian web tim, bukan studi baru; sumber ada di bagian 17.

| Temuan | Keputusan desain |
|---|---|
| Desain kesehatan mental yang berorientasi trauma bertumpu pada keselamatan, kepercayaan, kendali pengguna, dan kolaborasi. | Pengguna selalu bisa berhenti, mengedit, memilih bagian yang dibagikan, dan menghapus semua data. Tidak ada langkah yang memaksa. |
| Pola gelap seperti streak, notifikasi yang membuat bersalah, dan check-in harian paksa merugikan pengguna dengan depresi. | Tidak ada gamifikasi, hitungan hari, notifikasi, atau bahasa yang membuat pengguna merasa tertinggal. |
| Fitur krisis harus dapat dijangkau cepat dari layar mana pun. Sumber yang kami baca menyebut maksimal dua ketukan. | Target kami lebih ketat: **satu ketukan** dari semua halaman (PRD F6). |
| Antarmuka AI di konteks sensitif sebaiknya menahan diri dari tampilan yang terlalu "manusiawi" agar pengguna tidak salah menilai sifat AI. | Label permanen "Ini AI, bukan konselor". AI tidak diberi nama, wajah, atau avatar manusia. |
| Plus Jakarta Sans dirancang oleh Tokotype (Indonesia), berlisensi SIL OFL 1.1, tersedia sebagai variable font berbobot 200–800, dan boleh dihosting sendiri. | Satu keluarga huruf: Plus Jakarta Sans, di-host sendiri. Sesuai PRD ("satu keluarga font") dan aturan aset rulebook. |

## 3. Prinsip desain

Setiap prinsip menunjuk prinsip produk di PRD.

1. **Aman sebelum indah.** Tidak ada efek yang boleh mengurangi keterbacaan, kontras, atau akses ke tombol bantuan. (PRD: aman lebih penting daripada pintar)
2. **Satu langkah berikutnya selalu jelas.** Tiap layar punya tepat satu aksi utama berwarna amber. (PRD: satu langkah berikutnya selalu jelas)
3. **Jujur tentang batas.** Label AI, penafian "bukan diagnosis", dan keterangan data selalu terlihat tanpa harus dicari. (PRD: jujur tentang batas)
4. **Pengguna memegang kendali.** Semua bisa diedit, dilewati, dihentikan, dan dihapus. (PRD: data milik pengguna)
5. **Pelan, bukan sepi.** Ritme antarmuka lambat dan lega, tetapi respons langsung terasa (indikator mengetik, streaming).
6. **Kata sebelum dekorasi.** Teks pendek, hangat, tanpa jargon klinis. Dekorasi dipotong bila tidak membantu pengguna memahami atau memilih.
7. **Satu momen berkesan.** Kedalaman adalah satu-satunya animasi yang berjalan tanpa dipicu pengguna. Sisanya menjawab aksi pengguna.

## 4. Konsep: Kedalaman dan Tali Selam

### 4.1 Skala kedalaman

Latar halaman memakai lima tingkat warna, dari permukaan ke dasar. Warna teks sudah diuji pada kelimanya.

| Token | Nama | Hex | Dipakai di |
|---|---|---|---|
| `--depth-0` | Permukaan | `#164C69` | Beranda, persetujuan, hasil, review cerita, peta layanan, panduan |
| `--depth-1` | Perairan dangkal | `#123F5A` | Awal percakapan |
| `--depth-2` | Tengah | `#0E3350` | Pertengahan percakapan |
| `--depth-3` | Dalam | `#0A2740` | Pertanyaan akhir |
| `--depth-4` | Dasar | `#071C30` | Pertanyaan terakhir dan jeda sebelum klasifikasi |

**Aturan pemetaan:** setelah pengguna menekan "Mulai Cerita" kedalaman pindah ke `depth-1`. Tiap pertanyaan terjawab menambah satu tingkat sampai `depth-4`. Saat hasil tampil dan di semua layar sesudahnya, latar naik ke `depth-0` ("naik ke permukaan"). Rumus: `depth = min(4, 1 + floor(3 * terjawab / totalPertanyaan))`.

### 4.2 Tali selam (indikator kemajuan)

Garis tipis vertikal di sisi kiri layar (desktop) atau horizontal di bawah header (mobile) dengan satu titik hangat (amber) yang turun mengikuti kemajuan percakapan.

- Garis: 2px, warna `--text-muted` pada opasitas 50%. Titik: 12px, `--amber`.
- Titik bergerak sesuai `depth`, bukan jam. Kemajuan tidak pernah mundur selama sesi.
- Bukan satu-satunya sumber informasi: teks tersembunyi untuk pembaca layar "Pertanyaan 2 dari 5" ada di `aria-live="polite"` dan di label garis (`role="progressbar"`, `aria-valuenow`, `aria-valuemax`).
- Saat hasil muncul, titik "naik" kembali ke atas bersama latar. Dengan *reduce motion*, titik dan latar berpindah tanpa transisi.

Mengapa ini memenuhi "Best Visual": kedalaman membawa informasi nyata (kemajuan dan rasa naik ke permukaan), bukan hiasan, dan hanya bergantung pada satu variabel CSS sehingga murah di kinerja.

## 5. Token warna

### 5.1 Palet inti

| Token | Hex | Peran |
|---|---|---|
| `--ink` | `#071C30` | Teks di atas amber, coral, dan teal; cincin fokus dalam |
| `--text-primary` | `#EEF6F9` | Teks utama |
| `--text-secondary` | `#C4D8E2` | Teks pendukung, label formulir |
| `--text-muted` | `#A9C0CD` | Metadata (tanggal verifikasi, bantuan kecil). Jangan dipakai di atas kartu kaca pada `depth-0` |
| `--amber` | `#F2B04A` | Aksi utama (satu per layar) dan titik tali selam |
| `--amber-hover` | `#FFC76B` | Hover dan fokus tombol amber |
| `--coral` | `#FF9A8B` | **Hanya** tombol dan panel bantuan |
| `--coral-pressed` | `#FF8272` | Status tekan tombol bantuan |
| `--teal` | `#6FDCC8` | Tautan, status aktif filter, indikator selesai |
| `--success` | `#8EE6A8` | Pesan berhasil |
| `--warning` | `#FFD27A` | Penanda "perlu dicek ulang" |
| `--danger` | `#FFB4A8` | Pesan galat dan konfirmasi hapus |
| `--glass` | `rgba(255,255,255,0.08)` | Latar kartu |
| `--glass-strong` | `rgba(255,255,255,0.12)` | Kartu terpilih, gelembung AI |
| `--line` | `rgba(238,246,249,0.18)` | Garis tepi kartu (dekoratif) |
| `--line-input` | `rgba(238,246,249,0.55)` | Garis tepi kolom isian dan toggle (≥3:1) |

**Aturan warna:** amber hanya untuk aksi utama dan titik tali selam. Coral tidak boleh dipakai untuk apa pun selain bantuan, supaya artinya tidak melemah. Merah murni tidak dipakai karena terasa menghakimi; galat memakai `--danger` yang lembut disertai ikon dan teks.

### 5.2 Hasil uji kontras

Dihitung dengan rumus WCAG 2.x. Target: teks ≥ 4,5:1, elemen non-teks ≥ 3:1.

| Pasangan | D0 | D1 | D2 | D3 | D4 |
|---|---|---|---|---|---|
| `text-primary` di atas latar | 8,44 | 10,18 | 11,93 | 13,93 | 15,75 |
| `text-secondary` di atas latar | 6,28 | 7,57 | 8,87 | 10,36 | 11,72 |
| `text-muted` di atas latar | 4,89 | 5,90 | 6,91 | 8,07 | 9,12 |
| `teal` di atas latar | 5,61 | 6,76 | 7,93 | 9,26 | 10,47 |
| `text-primary` di atas kartu kaca | 6,82 | 8,11 | 9,45 | 11,07 | 12,67 |
| `text-secondary` di atas kartu kaca | 5,07 | 6,03 | 7,03 | 8,23 | 9,43 |
| `text-muted` di atas kartu kaca | **3,95 (gagal)** | 4,70 | 5,47 | 6,41 | 7,34 |
| Tepi `--line-input` di atas kartu kaca | 3,05 | 3,40 | 3,72 | 4,12 | 4,46 |
| Tombol coral terhadap latar | 4,51 | 5,44 | 6,37 | 7,44 | 8,41 |
| Tombol amber terhadap latar | 4,88 | 5,88 | 6,89 | 8,05 | 9,10 |

Pasangan lain: `ink` di atas amber 9,10; `ink` di atas coral 8,41; `ink` di atas teal 10,47; `danger` ≥ 5,43 di semua tingkat; `success` ≥ 6,18; `warning` ≥ 6,49.

**Konsekuensi:** `text-muted` tidak boleh dipakai di atas kartu kaca pada `depth-0`. Di sana gunakan `text-secondary`.

### 5.3 Tema kertas (hanya untuk PDF Lembar Cerita)

| Token | Hex | Catatan |
|---|---|---|
| `--paper` | `#F3F8FA` | Latar dokumen cetak |
| `--paper-text` | `#0B2236` | Kontras 15,13:1 |
| `--paper-muted` | `#4A6577` | Kontras 5,74:1 |
| `--paper-accent` | `#164C69` | Judul dan garis pemisah |

Tema terang tidak disediakan untuk antarmuka (PRD: tema bawaan gelap). Ditunda ke versi berikutnya.

### 5.4 Implementasi (CSS variables)

```css
:root {
  --ink: #071C30;
  --text-primary: #EEF6F9;
  --text-secondary: #C4D8E2;
  --text-muted: #A9C0CD;

  --depth-0: #164C69;
  --depth-1: #123F5A;
  --depth-2: #0E3350;
  --depth-3: #0A2740;
  --depth-4: #071C30;
  --depth: var(--depth-0);           /* diubah lewat atribut data-depth */

  --amber: #F2B04A;  --amber-hover: #FFC76B;
  --coral: #FF9A8B;  --coral-pressed: #FF8272;
  --teal: #6FDCC8;
  --success: #8EE6A8; --warning: #FFD27A; --danger: #FFB4A8;

  --glass: rgba(255,255,255,0.08);
  --glass-strong: rgba(255,255,255,0.12);
  --line: rgba(238,246,249,0.18);
  --line-input: rgba(238,246,249,0.55);
}

[data-depth="0"] { --depth: var(--depth-0); }
[data-depth="1"] { --depth: var(--depth-1); }
[data-depth="2"] { --depth: var(--depth-2); }
[data-depth="3"] { --depth: var(--depth-3); }
[data-depth="4"] { --depth: var(--depth-4); }

body {
  background: var(--depth);
  color: var(--text-primary);
  transition: background-color 1200ms cubic-bezier(.22,.61,.36,1);
}
@media (prefers-reduced-motion: reduce) {
  body { transition: none; }
}
```

Kontrol kedalaman cukup satu atribut: `document.documentElement.dataset.depth = String(depth)` dari state Zustand.

## 6. Tipografi

**Satu keluarga:** Plus Jakarta Sans (variable, bobot 200–800, SIL OFL 1.1). Host sendiri lewat `@fontsource-variable/plus-jakarta-sans` atau berkas woff2 di repositori, hanya subset Latin. Simpan berkas lisensi OFL di repositori.

**Cadangan dan CLS:** gunakan font fallback dengan penyesuaian metrik agar tata letak tidak melompat saat font dimuat.

```css
@font-face {
  font-family: 'Jakarta Fallback';
  src: local('Arial');
  ascent-override: 103.8%;
  descent-override: 22.2%;
  line-gap-override: 0%;
  size-adjust: 103.36%;
}
:root {
  --font: 'Plus Jakarta Sans Variable', 'Jakarta Fallback', system-ui, sans-serif;
}
```

(Nilai penyesuaian diambil dari situs fontalternatives.com. Verifikasi dengan Lighthouse sebelum dipakai.)

### 6.1 Skala tipe

Ukuran isi tidak pernah di bawah 16px (PRD). Ukuran 14px hanya untuk metadata yang bukan instruksi.

| Token | Desktop / mobile | Tinggi baris | Bobot | Dipakai untuk |
|---|---|---|---|---|
| `display` | 40 / 32 px | 1,15 | 700 | Judul beranda |
| `h1` | 32 / 28 px | 1,2 | 700 | Judul halaman |
| `h2` | 24 / 22 px | 1,3 | 700 | Judul bagian |
| `h3` | 20 / 18 px | 1,35 | 600 | Judul kartu |
| `body-lg` | 18 px | 1,65 | 400 | Teks percakapan AI dan pengguna |
| `body` | 16 px | 1,6 | 400 | Teks umum |
| `label` | 16 px | 1,4 | 600 | Label tombol dan formulir |
| `meta` | 14 px | 1,5 | 400 | Tanggal verifikasi, keterangan kecil |

**Aturan:**

- Panjang baris maksimal 65 karakter (`max-width: 65ch`) untuk teks bacaan dan gelembung chat.
- Rata kiri untuk semua teks. Tidak ada teks rata tengah kecuali satu kalimat sapaan di beranda dan teks tombol.
- Tanpa huruf kapital semua untuk label. Kapitalisasi kalimat (sentence case) di seluruh antarmuka.
- Tanpa menonjolkan satu kata di judul dengan warna atau miring. Penekanan memakai struktur kalimat, bukan hiasan huruf.
- Spasi huruf normal. Judul besar boleh `letter-spacing: -0.01em`.
- Angka di tabel layanan dan skala 1–5 memakai `font-variant-numeric: tabular-nums`.
- `font-display: swap`.

## 7. Spasi, bentuk, dan kedalaman visual

**Satuan dasar 4px.** Skala spasi: 4, 8, 12, 16, 24, 32, 48, 64, 96.

**Radius sesuai hierarki, bukan satu angka untuk semua:**

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--r-sm` | 10 px | Kolom isian, chip filter, toggle |
| `--r-md` | 16 px | Gelembung chat, kartu layanan, tombol |
| `--r-lg` | 28 px | Panel, lembar bawah (bottom sheet), kartu hasil |
| `--r-full` | 999 px | Tombol bantuan, label AI, titik tali selam |

**Elevasi:** kartu tidak memakai bayangan. Pemisahan lewat `--glass`, garis `--line`, dan blur latar. Hanya lembar bawah dan dialog yang memakai bayangan berwarna navy: `0 24px 48px -16px rgba(2, 10, 18, 0.55)`.

**Kaca (glassmorphism ringan):** `background: var(--glass); backdrop-filter: blur(12px); border: 1px solid var(--line);`
Sediakan cadangan tanpa blur untuk perangkat lemah:

```css
@supports not (backdrop-filter: blur(1px)) {
  .glass { background: color-mix(in srgb, var(--depth) 82%, white 18%); }
}
@media (prefers-reduced-transparency: reduce) {
  .glass { backdrop-filter: none; background: color-mix(in srgb, var(--depth) 82%, white 18%); }
}
```

Batasi `backdrop-filter` maksimal pada 3 elemen yang tampil bersamaan untuk menjaga kinerja di ponsel murah.

**Ikon:** gambar sendiri sebagai SVG sederhana (garis 1,75px, ujung membulat, grid 24px) atau gunakan pustaka berlisensi bebas dan catat lisensinya. Rulebook menyatakan aset disediakan sendiri atau berlisensi; konfirmasi ke panitia bila memakai pustaka pihak ketiga. Maksimal sekitar 17 ikon: bantuan, kirim, mikrofon, rekam/berhenti, akhiri, sunting, unduh, salin, telepon, WhatsApp, lokasi, jam, filter, hapus, centang, peringatan, info.

---

## 8. Tata letak dan grid

**Mobile-first.** Titik henti: dasar 360px, `sm` 640px, `lg` 1024px. Tata letak harus tetap utuh pada lebar 320px dan zoom 200%.

| Konteks | Lebar isi maksimal | Padding sisi |
|---|---|---|
| Chat | 680 px, rata tengah | 16 / 24 px |
| Halaman isi (hasil, review, panduan) | 720 px | 16 / 24 / 32 px |
| Peta Layanan | 1040 px, 1 kolom (mobile), 2 kolom (≥ 1024) | 16 / 24 / 32 px |

**Header (sticky, 56 px):** logo di kiri, label "Ini AI, bukan konselor" di tengah-kiri (hanya di chat), tombol bantuan di kanan. Header memakai `padding-top: env(safe-area-inset-top)`.

**Perataan:** semua teks dan komponen rata kiri. Satu-satunya elemen yang rata tengah: lingkaran napas dan kartu krisis.

### Sketsa layar (mobile)

Beranda dan persetujuan:

```
┌────────────────────────────┐
│ ◯ Jembatan Curhat  [Butuh bantuan?]│
│                            │
│ Tidak apa-apa kalau belum  │
│ tahu mulai dari mana.      │
│                            │
│ Ceritakan pelan-pelan.     │
│ Kami bantu merapikannya    │
│ dan menunjukkan bantuan.   │
│ ┌ glass ───────────────┐   │
│ │ Yang dilakukan        │   │
│ │ Yang tidak dilakukan  │   │
│ │ Ke mana datamu pergi  │   │
│ └───────────────────────┘   │
│ ☐ Saya 18 tahun atau lebih  │
│ ☐ Saya paham dan setuju     │
│ [ Mulai cerita ]  (nonaktif)│
└────────────────────────────┘
```

Chat:

```
┌────────────────────────────┐
│ ◯  Ini AI, bukan konselor [Bantuan]│
│ ┊ ┌ AI ──────────────────┐ │
│ ┊ │ Halo. Ini AI pendengar│ │
│ ┊ └──────────────────────┘ │
│ ●        ┌ Kamu ─────────┐ │
│ ┊        │ ▶ ━━━━ 0:09   │ │
│ ┊        │ Aku capek...  │ │
│ ┊        └───────────────┘ │
│ ┊ Pesan 2 dari sekitar 12  │
│ ┌─ [Pesan suara / pratinjau] ─┐ │
│ ┌───────────────┐ [🎙] [➤] │
│ │ Tulis/rekam.. │          │
│ └───────────────┘          │
│ Akhiri sesi                │
└────────────────────────────┘
  ┊● = tali selam dan titik amber
```

Hasil dan langkah berikutnya (jalur profesional):

```
┌────────────────────────────┐
│ Bicara dengan profesional  │
│ bisa membantu.             │
│ ┌ glass ───────────────┐   │
│ │ Ringkasan satu kalimat│   │
│ └───────────────────────┘   │
│ [ Siapkan ceritamu ]        │
│ Lihat layanan yang cocok    │
└────────────────────────────┘
```

Review cerita (tiap bagian bisa diedit dan dimatikan):

```
┌────────────────────────────┐
│ Periksa ceritamu           │
│ ┌ Yang saya rasakan ───┐   │
│ │ [teks bisa diedit]    │   │
│ │ Sertakan di lembar [●]│   │
│ └───────────────────────┘   │
│ ┌ Sejak kapan ─────────┐   │
│ │ ...                   │   │
│ └───────────────────────┘   │
│ [ Lihat pratinjau ]         │
└────────────────────────────┘
```

Peta Layanan:

```
┌────────────────────────────┐
│ Layanan yang bisa dihubungi │
│ Kebutuhan: (Didengar)(Konsultasi)(Segera)│
│ Biaya: (Gratis)(BPJS)(Berbayar)          │
│ Mode: (Daring)(Luring)                   │
│ ┌ Nama layanan ─────────┐  │
│ │ Konselor kampus       │  │
│ │ Gratis   Luring       │  │
│ │ Jam: Sen–Jum 08.00–16.00│ │
│ │ [WhatsApp] [Telepon]  │  │
│ │ Terakhir dicek 12 Nov │  │
│ │ Laporkan data keliru  │  │
│ └───────────────────────┘  │
└────────────────────────────┘
```

## 9. Komponen

Semua komponen dibangun sendiri (rulebook melarang template). Primitif aksesibilitas tanpa gaya (misalnya Radix) belum tentu dianggap template; konfirmasi ke panitia bersama pertanyaan tentang pustaka komponen di PRD bagian 19.

### 9.1 Tombol

| Varian | Tampilan | Aturan |
|---|---|---|
| Utama | Latar `--amber`, teks `--ink`, radius `--r-md`, tinggi 48 px | Hanya satu per layar. Hover `--amber-hover` |
| Sekunder | Latar transparan, garis `--line-input` 1,5 px, teks `--text-primary` | Untuk aksi pendamping seperti "Lihat layanan" |
| Teks | Tanpa latar, teks `--teal`, garis bawah tetap terlihat | Aksi ringan seperti "Akhiri sesi" |
| Bahaya | Seperti sekunder dengan garis dan teks `--danger` | Hanya untuk "Hapus semua data", selalu dengan dialog konfirmasi |
| Bantuan | Latar `--coral`, teks `--ink`, bentuk pil `--r-full`, tinggi 44 px | Satu per halaman, lihat 9.2 |

Semua tombol: tinggi minimal 44 px, label berupa kata kerja ("Siapkan ceritamu", bukan "Lanjut"), status nonaktif memakai opasitas 45% dan `aria-disabled` (bukan hanya warna), tidak ada panah "→" di akhir label.

### 9.2 Tombol bantuan dan panel bantuan (F6)

- **Posisi:** di dalam header sticky, kanan atas, di semua halaman. Tidak melayang di atas isi sehingga tidak menutup kolom ketik atau tombol lain, dan tetap terlihat saat papan ketik muncul.
- **Label:** "Butuh bantuan sekarang?" dengan ikon. Pada lebar di bawah 480 px tampil sebagai ikon + "Bantuan", dengan `aria-label` penuh.
- **Panel (lembar bawah):** terbuka dengan satu ketukan, memerangkap fokus, bisa ditutup dengan Esc dan tombol "Tutup", mengembalikan fokus ke tombol pemicu. Isi: Healing119 (telepon, situs), saran menghubungi orang terdekat, layanan gawat darurat setempat.
- **Statis di sisi klien:** isi panel ditulis di kode klien, tidak dari API. Tetap berfungsi saat jaringan atau backend mati.
- **Layar krisis penuh (Krisis Akut):** latar `depth-0`, tanpa animasi apa pun, tanpa gelembung, satu kolom di tengah. Tombol utama berwarna coral. Selalu ada "Kembali ke percakapan" agar pengguna tidak merasa dikurung.

### 9.3 Chat

- **Gelembung AI:** rata kiri, latar `--glass-strong`, tanpa avatar atau nama manusia, `max-width: 65ch`, radius `--r-md` dengan sudut kiri-bawah 6 px.
- **Gelembung pengguna:** rata kanan, latar `rgba(111, 220, 200, 0.14)` dengan garis `rgba(111, 220, 200, 0.40)`, teks `--text-primary`. Verifikasi kontras saat implementasi. Amber tidak dipakai di sini karena dicadangkan untuk aksi.
- **Label AI:** chip pil "Ini AI, bukan konselor" tampil permanen di header chat.
- **Streaming:** teks muncul bertahap. Pembaca layar diberi pengumuman setelah satu gelembung selesai (`aria-busy="true"` selama streaming, `role="log"` pada daftar pesan, `aria-live="polite"`), tidak per token.
- **Indikator mengetik:** tiga titik 6 px berdenyut pelan (1,4 detik). Dengan *reduce motion* diganti teks statis "AI sedang menulis".
- **Kolom ketik:** textarea tumbuh otomatis sampai 5 baris, tombol kirim 48 × 48 px (`--amber`), `Enter` mengirim dan `Shift+Enter` baris baru (dengan pengecekan aman IME `isComposing`), diberi petunjuk. Penghitung lembut "Pesan 3 dari sekitar 12" sebagai `meta`, bukan peringatan.
- **Pesan suara (Voice Note, P1):**
  - **Tombol mikrofon:** tombol sekunder (`type="button"`, `48 × 48 px`, `aria-pressed`) di sebelah kiri tombol kirim. Saat aktif merekam, memakai garis tepi `--teal` dan latar `rgba(111, 220, 200, 0.22)` (`--amber` tetap eksklusif untuk tombol kirim & tali selam; `--coral` eksklusif untuk bantuan; merah murni tetap dilarang).
  - **Panel rekam aktif (`.voice-bar`):** tampil tepat di atas kolom ketik berisi titik indikator `--teal`, label "Merekam pesan suara", durasi `tnum` (`0:00 / 2:00`, `aria-live="off"` agar tidak membanjiri pembaca layar per detik), meter 5 batang level audio Web Audio, serta tombol "Batal" dan "Selesai rekam" (`≥ 44 px`).
  - **Pratinjau draf & sunting transkrip (`.voice-draft`):** setelah selesai rekam, menampilkan pemutar `<audio controls preload="metadata">`, tombol "Hapus rekaman", serta mengisikan hasil transkrip browser (`SpeechRecognition` `id-ID`) ke kolom ketik agar pengguna bebas meninjau atau menyunting sebelum dikirim. Bila pengenalan suara tidak tersedia atau kosong, tampil panduan singkat agar pengguna mengetikkan ringkasan isi suara supaya dapat diproses AI.
  - **Gelembung pesan suara:** di dalam `.bubble-user` memakai `<figure>` dengan `<figcaption>` ("Pesan suara · m:ss"), `<audio controls preload="metadata">`, dan paragraf transkrip terlihat di bawahnya (WCAG 1.2.1). Audio hanya hidup di memori tab (`blob:` URL) dan tidak pernah diunggah ke server.
- **Akhiri sesi:** tombol teks di bawah kolom ketik, selalu terlihat.

### 9.4 Kartu hasil triage

Tiga keluaran dengan gaya yang sama (tidak ada warna "tingkat keparahan"):

| Level | Judul kartu | Aksi utama |
|---|---|---|
| Ringan | Beberapa langkah kecil yang bisa dicoba sekarang | Mulai langkah pertama |
| Perlu Dukungan Profesional | Bicara dengan profesional bisa membantu | Siapkan ceritamu |
| Krisis Akut | Layar penuh (9.2) | Telepon Healing119 |

Kartu menampilkan ringkasan satu kalimat dari kata pengguna sendiri. Tidak ada skor, persentase, bilah keparahan, istilah klinis, atau warna merah-kuning-hijau.

### 9.5 Formulir

- **Kotak centang persetujuan:** kotak 24 px di dalam area sentuh 44 px, garis `--line-input`, tidak tercentang bawaan. Label di sebelahnya bisa diklik.
- **Toggle "Sertakan di lembar":** `role="switch"`, 52 × 32 px, status dinyatakan juga dengan teks "Disertakan" / "Tidak disertakan".
- **Kolom isian:** label selalu terlihat di atas kolom (bukan hanya placeholder), garis `--line-input`, fokus memakai cincin ganda (bagian 12).
- **Chip filter:** tombol dengan `aria-pressed`, aktif ditandai ikon centang dan garis `--teal`, bukan hanya warna.

### 9.6 Kartu layanan (F5)

Urutan isi: nama (`h3`), jenis, biaya dan mode sebagai chip, lokasi, jam layanan, tombol kontak (WhatsApp, Telepon), tanggal verifikasi, tautan "Laporkan data yang keliru".

- Entri dengan verifikasi lebih dari 90 hari menampilkan chip `--warning` "Perlu dicek ulang" dengan ikon.
- Urutan kartu ditentukan filter dan jarak, bukan biaya atau pemasang (rulebook melarang promosi).
- Tidak ada logo layanan, foto, atau bahasa ajakan seperti "terbaik" atau "pilih sekarang". Tampilan netral dan seragam untuk semua entri.
- Informasi meta ditulis pada baris terpisah (tanpa rangkaian titik tengah).

### 9.7 Status kosong, memuat, dan galat

- **Memuat:** kerangka kartu (skeleton) berdenyut lambat; tanpa animasi saat *reduce motion*.
- **Kosong:** menyatakan apa yang bisa dilakukan. Contoh: "Belum ada layanan yang cocok dengan filter ini. Coba lepas filter biaya."
- **Galat:** menyatakan apa yang terjadi dan apa yang bisa dilakukan, tanpa permintaan maaf berlebihan, selalu menyertakan jalan keluar (tombol "Coba lagi", tautan ke layanan dan bantuan). Pengguna tidak pernah dibiarkan di layar kosong (PRD 7.5).
- **Dialog konfirmasi hapus:** judul "Hapus semua data?", isi menyebut persis apa yang dihapus (riwayat chat, hasil ekstraksi, pengaturan), tombol "Hapus semua data" (bahaya) dan "Batal" (sekunder, fokus awal).

## 10. Gerak

Prinsip: gerak yang dipicu tindakan pengguna diperbolehkan; gerak yang berjalan sendiri dibatasi.

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.22, 0.61, 0.36, 1)` | Hampir semua transisi |
| `--dur-fast` | 140 ms | Hover, tekan, toggle |
| `--dur-base` | 240 ms | Gelembung chat muncul (fade), buka lembar bawah |
| `--dur-depth` | 1200 ms | Perubahan kedalaman latar dan titik tali selam |

**Satu-satunya gerak yang berjalan tanpa dipicu:** perubahan kedalaman setelah pengguna menjawab. Ia mengikuti aksi pengguna sehingga terasa sebagai respons.

**Gelembung latar (P1):** hanya di beranda dan layar hasil, maksimal 6, opasitas ≤ 0,10, naik perlahan 20–40 detik. Tidak tampil di chat dan layar krisis. Berhenti saat tab tidak aktif dan saat *reduce motion*.

**Lingkaran napas (P1):** latihan pernapasan kotak 4-4-4-4.

- Lingkaran berdiameter 200–240 px, garis `--teal`, mengembang dari skala 0,6 ke 1 selama tarik napas (4 detik), tahan (4), mengecil (4), tahan (4).
- Teks di dalam menyebut fase ("Tarik napas", "Tahan", "Buang napas") dan hitungan mundur, sehingga tidak bergantung pada gerak.
- Tombol "Mulai" dan "Berhenti". Tanpa suara dan tanpa getar otomatis.
- Dengan *reduce motion*: lingkaran tidak berubah ukuran, hanya teks fase dan hitungan.
- **Indikator pesan suara:** titik `--teal` berdenyut lembut (`1,6 detik`) dan 5 batang level audio bergerak hanya selama pengguna aktif merekam. Dengan *reduce motion*, animasi denyut dan transisi batang dinonaktifkan penuh.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

## 11. Suara dan teks antarmuka

**Suara:** hangat, pendek, tenang, tanpa menggurui. Memakai "kamu". Kalimat biasa (sentence case), kata kerja aktif, tidak ada seru berlebihan, tidak ada janji kesembuhan.

**Aturan:**

- Satu elemen teks, satu tugas.
- Nama aksi konsisten di seluruh alur ("Siapkan ceritamu" tetap bernama sama di tombol, judul halaman, dan pesan berhasil).
- Jangan menyebut cara kerja sistem; sebut apa yang bisa dilakukan pengguna.
- Galat tidak meminta maaf dan tidak samar: katakan apa yang terjadi dan apa yang bisa dilakukan.
- Selaraskan label PRD ke kapitalisasi kalimat: "Mulai cerita", "Akhiri sesi", "Hapus semua data", "Siapkan ceritamu".

**Kata yang dihindari:** depresi, gangguan, diagnosis (kecuali pada penafian "bukan diagnosis"), pasien, penderita, gejala, skor, sembuh, "harus", "jangan khawatir", "pasti baik-baik saja", "kamu pasti bisa". Tidak ada penghitung hari, "kamu belum...", atau kalimat yang membuat pengguna merasa tertinggal.

**Contoh teks inti:**

| Tempat | Teks |
|---|---|
| Judul beranda | Tidak apa-apa kalau belum tahu mulai dari mana. |
| Sub-judul | Ceritakan pelan-pelan. Jembatan Curhat membantu merapikan ceritamu dan menunjukkan bantuan yang cocok. |
| Persetujuan (usia) | Saya berusia 18 tahun atau lebih. |
| Persetujuan (data) | Saya paham ini AI, bukan konselor, dan teks saya diproses layanan AI pihak ketiga. |
| Tombol mulai | Mulai cerita |
| Sapaan AI | Halo. Ini AI pendengar, bukan konselor. Kamu bisa berhenti kapan saja. Apa yang sedang terjadi akhir-akhir ini? |
| Pengguna menolak menjawab | Tidak apa-apa. Kamu bisa lewati pertanyaan ini. |
| Hasil, jalur ringan | Beberapa langkah kecil yang bisa dicoba sekarang. |
| Hasil, jalur profesional | Bicara dengan profesional bisa membantu. Siapkan ceritamu supaya lebih mudah memulai. |
| Judul layar krisis | Kamu tidak harus melewati ini sendirian. |
| Isi layar krisis | Ada orang terlatih yang bisa diajak bicara sekarang. Hubungi Healing119 atau orang terdekat. Jika kamu dalam bahaya langsung, hubungi layanan gawat darurat setempat. |
| Tombol krisis | Telepon Healing119 (119 ekstensi 8) |
| Tombol kembali | Kembali ke percakapan |
| Galat koneksi | Koneksi ke AI terputus. Coba lagi, atau buka daftar layanan dan bantuan sekarang. |
| Galat JSON | Ringkasan belum bisa dibuat otomatis. Isi lembar ini sendiri, beberapa bagian sudah kami isi. |
| Izin mikrofon ditolak | Izin mikrofon ditolak browser. Aktifkan izin mikrofon di bilah alamat jika ingin merekam suara, atau lanjutkan dengan menulis. |
| Draf suara tanpa transkrip | Suara sudah terekam. Ketik ringkas apa yang kamu ceritakan di bawah agar bisa dibaca AI. |
| Layanan tidak ada | Belum ada layanan yang cocok dengan filter ini. Coba lepas filter biaya. |
| Hapus data, berhasil | Semua data di perangkat ini sudah dihapus. |
| Footer lembar | Dibuat oleh pengguna dengan bantuan alat bantu. Bukan hasil diagnosis. |

Nomor dan situs Healing119 pada teks di atas harus diverifikasi ke sumber resmi Kemenkes sebelum rilis dan sebelum video direkam (PRD F6).

## 12. Aksesibilitas

Target: WCAG 2.2 level AA, dengan beberapa ketentuan lebih ketat.

| Area | Aturan |
|---|---|
| Bahasa | `<html lang="id">`; bagian berbahasa lain diberi `lang` |
| Struktur | Satu `h1` per halaman, urutan judul tidak lompat, landmark `header`, `main`, `nav`; tautan "Lewati ke isi" di awal |
| Kontras | Teks ≥ 4,5:1, elemen non-teks ≥ 3:1 (bagian 5.2) |
| Fokus | Cincin ganda terlihat di semua elemen interaktif: `box-shadow: 0 0 0 2px #071C30, 0 0 0 4px #FFFFFF`. Cincin putih ≥ 9:1 terhadap latar; cincin dalam gelap menjaga keterlihatan di atas amber |
| Papan ketik | Semua fungsi bisa dipakai tanpa mouse. Esc menutup lembar dan dialog; fokus dikembalikan ke pemicu |
| Target sentuh | Minimal 44 × 44 px (di atas batas 24 px WCAG 2.2) dengan jarak antar target ≥ 8 px |
| Pembaca layar | Chat memakai `role="log"`; kemajuan memakai `role="progressbar"`; pengumuman dilakukan per gelembung selesai, bukan per token. Timer rekaman memakai `aria-live="off"`; transisi status suara memakai `role="status"` |
| Media & transkrip | Pemutar `<audio controls preload="metadata">` selalu disertai `<figcaption>` durasi dan transkrip teks terlihat (WCAG 1.2.1); tombol rekam memakai `aria-pressed` dan styling langsung dari `[aria-pressed="true"]` |
| Warna bukan satu-satunya penanda | Filter aktif, toggle, status "perlu dicek ulang", dan galat selalu disertai ikon atau teks |
| Gerak | `prefers-reduced-motion` dihormati penuh (bagian 10) |
| Kontras tinggi | Pada `prefers-contrast: more`, naikkan `--line` ke 0,40 dan `--glass` ke 0,14 |
| Mode paksa | Pada `forced-colors: active`, andalkan warna sistem dan garis tepi yang tegas |
| Perbesar teks | Isi tetap utuh pada zoom 200% dan lebar 320 px tanpa gulir mendatar |
| Papan ketik layar | Gunakan `visualViewport` agar kolom ketik dan header tetap terlihat saat papan ketik muncul |

**Uji yang disarankan:** NVDA atau VoiceOver untuk alur chat dan review, TalkBack di Android, uji papan ketik penuh, dan uji kontras ulang dengan alat.

## 13. Responsif dan kinerja

Kinerja masuk kriteria penilaian (Fungsionalitas dan Kinerja 30%). Target berikut adalah sasaran tim, bukan hasil pengukuran.

| Hal | Sasaran |
|---|---|
| Lighthouse (mobile) | Kinerja ≥ 90, Aksesibilitas ≥ 95 |
| LCP pada 4G | ≤ 2,5 detik |
| CLS | ≤ 0,1 |
| Font | Satu berkas variable woff2 subset Latin, di-preload, `font-display: swap` |
| Gambar | Tanpa gambar raster; semua ilustrasi dan ikon berupa SVG sederhana |
| PDF | Modul PDF dimuat lazy hanya saat pengguna membuka pratinjau |
| Efek | `backdrop-filter` maksimal 3 elemen sekaligus, cadangan tanpa blur (bagian 7) |
| Koneksi lambat | Uji pada 3G terlambat; semua aksi bantuan tetap bekerja tanpa API |

## 14. Desain PDF "Lembar Cerita"

PDF adalah satu-satunya keluaran yang dibawa pengguna keluar dari aplikasi, jadi ia memakai **tema kertas** (bagian 5.3), bukan tema gelap.

- **Format:** A4, margin 20 mm, satu halaman bila memungkinkan.
- **Huruf:** Plus Jakarta Sans disematkan. Gunakan berkas statis bobot 400, 600, dan 700 (react-pdf kurang andal dengan variable font; verifikasi saat implementasi). Isi 11 pt, judul bagian 13 pt, judul dokumen 20 pt.
- **Struktur (suara orang pertama, karena dibaca konselor):**
  1. Judul "Lembar Cerita" dengan tanggal dibuat.
  2. "Yang saya rasakan", dengan kata pengguna dalam blok berukir garis kiri `--paper-accent`.
  3. "Sejak kapan".
  4. "Pemicu yang saya sadari".
  5. "Seberapa mengganggu aktivitas saya": skala 1–5 sebagai lima titik terisi sebagian plus angkanya, dinilai sendiri.
  6. "Yang sudah saya coba".
  7. "Pertanyaan yang ingin saya ajukan".
  8. "Kalimat pembuka" dalam kotak tipis, misalnya "Aku bingung mulai dari mana, tapi...".
- **Footer di setiap halaman:** "Dibuat oleh pengguna dengan bantuan alat bantu. Bukan hasil diagnosis."
- **Aturan:** bagian yang dimatikan di layar review tidak dicetak sama sekali (tanpa judul kosong). Tanpa warna latar penuh, tetap terbaca dalam hitam-putih. Tanpa logo promosi atau nama layanan tertentu.

## 15. Pemetaan layar, kedalaman, dan fitur PRD

| Layar | Fitur PRD | Kedalaman | Catatan |
|---|---|---|---|
| Beranda dan persetujuan | F1 | 0 | Tombol mulai nonaktif sampai kedua kotak dicentang |
| Chat | F2 | 1 sampai 4 | Tali selam, label AI, dan input pesan suara (`MediaRecorder` + transkrip teredit) tampil |
| Hasil dan langkah berikutnya | F2, F3 | 0 | Satu aksi utama amber |
| Langkah mandiri dan napas | F3 | 0 | Lingkaran napas bersifat P1 |
| Review cerita dan pratinjau | F4 | 0 | Toggle per bagian |
| Peta Layanan dan panduan | F5 | 0 | Kartu netral, penanda usia data |
| Panel dan layar bantuan | F6 | 0 | Statis di klien, tanpa animasi di layar krisis |
| Pengaturan privasi | F7 | 0 | Dialog konfirmasi hapus |
| Tentang dan Batasan | — | 0 | Kebijakan AI untuk juri |

### Daftar periksa sebelum rilis

- [ ] Tombol bantuan terlihat dan bekerja di semua halaman dan ukuran layar, termasuk saat API dimatikan.
- [ ] Setiap layar hanya punya satu tombol amber.
- [ ] Tidak ada kata dari daftar hindari (bagian 11) di antarmuka.
- [ ] Kontras diuji ulang dengan alat pada lima tingkat kedalaman.
- [ ] Alur penuh bisa dilakukan hanya dengan papan ketik dan dengan pembaca layar.
- [ ] *Reduce motion* menonaktifkan perubahan kedalaman animatif, gelembung, dan lingkaran napas.
- [ ] PDF terbaca di A4 hitam-putih.
- [ ] Semua ikon, huruf, dan aset punya sumber dan lisensi tercatat di README.
- [ ] Nomor Healing119 dan semua kontak layanan terverifikasi.

## 16. Keputusan yang masih terbuka

1. Apakah pustaka primitif aksesibilitas tanpa gaya (misalnya Radix) dianggap "template" oleh panitia? (ditanyakan bersama definisi template)
2. Apakah gelembung latar masuk MVP? Saran: tidak, masuk P1 setelah semua fitur P0 stabil.
3. Apakah ilustrasi pembuka (misalnya garis laut sederhana di beranda) dibuat sendiri oleh tim? Saran: satu ilustrasi SVG ringan saja.
4. Apakah warna gelembung pengguna (teal tipis) cukup dibedakan dari gelembung AI pada uji dengan pengguna buta warna?
5. Apakah tema terang disediakan? Saran: ditunda.
6. Siapa yang meninjau teks antarmuka (bagian 11) bersama psikolog atau konselor?

## 17. Sumber riset

Pencarian web tim (16 November 2026). Periksa ulang sebelum dikutip di video atau presentasi.

- Prinsip desain berorientasi trauma dan pola gelap pada aplikasi kesehatan mental: ringkasan di boundev.ai (ux-design-for-mental-health-apps) dan definisi umum trauma-informed UX.
- Sembilan prinsip Chayn tentang keselamatan, kepercayaan, dan keterbukaan: newpublic.substack.com, "Understanding Online Trauma".
- Rossi, Huyskes, Jorgensen (2026), "Resisting Humanization: Ethical Front-End Design Choices in AI for Sensitive Contexts" (arXiv 2603.24853).
- Lee dan Koh (2026), kerangka desain berorientasi trauma, JMIR Human Factors 13:e94438.
- Plus Jakarta Sans: Tokotype, lisensi SIL OFL 1.1 (github.com/tokotype/PlusJakartaSans), tersedia sebagai variable font (fontsource.org) dan di Google Fonts.
- Standar: WCAG 2.2 (w3.org/TR/WCAG22) untuk kontras, ukuran target, dan fokus. Rasio kontras pada dokumen ini dihitung sendiri oleh tim dan perlu diverifikasi.

---

## 18. Pembaruan Sistem Desain v2.0 — Warm Editorial & Soft Neo-Brutalism (Terimplementasi)

Berdasarkan `docs/design_system_warm_editorial_soft_neo_brutalism.md`, tampilan visual aplikasi diperbarui dari tema gelap dasar laut v1.0 ke tema terang **Warm Editorial & Soft Neo-Brutalism** yang lebih hangat, ramah jurnal, dan mudah dibaca di ruang publik:

- **Palet Warna Inti (`src/app/globals.css`, `src/app/layout.tsx`)**:
  - Latar kanvas: `--bg: #F4EFE6` (Soft Warm Cream) dengan progresi kedalaman kertas hangat `--bg-depth` (`#F4EFE6` sampai `#E4D9C7` pada `data-depth="0..4"`).
  - Permukaan kartu & kertas: `--bg-light: #FAF8F3` (`card`, `paper`, `dialog.jc-sheet`) dan `--surface: #FFFFFF` (`panel`/`card-elevated`, bubble pengguna, input teks).
  - Tinta & garis struktural: `--text-primary` & `--border-dark: #2D2A26`, `--text-secondary: #5C564E`, garis tipis dalam kartu `--line-soft: rgba(45, 42, 38, 0.15)`.
  - Aksen pastel bertumpu teks gelap `#2D2A26` (kontras WCAG AA ≥ 8:1):
    - `--mustard: #F9D05F` (aksi utama `.btn-primary` / `.button-primary`, indikator aktif navigasi, titik tali selam, badge logo).
    - `--soft-blue: #A2D2DF` (gelembung AI `.bubble-ai`, lingkaran napas `.breath-ring`, badge AI `.chip-ai`, kartu pastel `.card-pastel`).
    - `--warm-peach: #F4BCA9` (**hanya** tombol & panel bantuan krisis F6 `.btn-help` / `.button-help` / `.status-note--crisis` / `.modal-crisis`, serta konfirmasi hapus `.btn-danger` / `.modal-delete`).
    - `--mint: #BCE3C5` (chip filter terpilih `.chip-filter[aria-pressed="true"]`, switch reduksi teraktif, status berhasil `.status-note--success`).
  - Status galat & tautan di atas permukaan terang menggunakan tinta kontras tinggi (`--danger-ink: #7D2114` di atas `--danger-bg: #FBE4DC`; `--link-ink: #1D5564`) agar tetap ≥ 4,5:1 dan tidak hanya mengandalkan warna pastel tipis.
- **Tipografi (`src/app/layout.tsx` via `next/font/google`)**:
  - Judul editorial (`.t-display`, `.t-h1`–`.t-h3`) memakai **Newsreader** dan kutipan/pembuka lembar cerita (`.paper-quote`) memakai **Playfair Display**.
  - Teks isi, label, input, dan metadata memakai **Plus Jakarta Sans** dengan ukuran `rem` dan *line-height* tanpa satuan.
- **Elevasi, Sudut, dan Gerak (`src/app/globals.css`)**:
  - Sudut membulat `8px` (`.btn`, input, badge kecil), `16px` (`.card`, `.input-chat`, `.paper`), `24px` (`.card-elevated`, `.panel`, `dialog.jc-sheet`), `9999px` (tombol bantuan, chip, tali selam).
  - Bayangan tegas soft neo-brutalism `3px 3px 0px #2D2A26` / `4px 4px 0px #2D2A26` (`6px 6px` pada `<dialog>`), pergeseran hover `-1px, -1px` (`150ms cubic-bezier(0.2, 0, 0, 1)`) yang hanya aktif pada `@media (prefers-reduced-motion: no-preference)`.
  - Dukungan `@media (forced-colors: active)` mematikan bayangan kotak dan menggantinya dengan garis tepi `CanvasText` serta warna sistem `Highlight`/`HighlightText`.
- **Lembar Cerita PDF (`src/lib/pdf/story-sheet.ts`)**: Palet tinta PDF diselaraskan ke Warm Editorial (`#2D2A26`, `#6E675D`, dan `#E0D7C7`).
- **Tata Letak Beranda Dua Kolom (`src/app/page.tsx`, `src/components/onboarding/consent-gate.tsx`, `src/components/layout/app-header.tsx`)**: Beranda desktop memakai grid 12 kolom (`lg:col-span-7` + `lg:col-span-5`) dengan pill informasi (`Tanpa Akun • Tanpa Jejak • Ramah Beban Pikiran`), tiga kartu pilar transparansi berlatar `#FFFFFF` (`Mendengar Netral`, `Bukan Konselor`, `Data Milikmu`), kartu persetujuan `#FAF8F3` (*Mulai Percakapan Tenang*), CTA utama mustard (*Mulai Cerita Sekarang*), tautan *Etika & Privasi* / *Direktori Layanan*, serta jalur aman `<18` yang tetap aktif.
- **Tata Letak Peta Layanan & Panduan (`src/components/directory/service-directory.tsx`)**: Menampilkan badge *Bantuan Terkurasi Tanpa Iklan*, bilah filter Soft Neo-Brutalism putih (Biaya, Tujuan, Mode dengan indikator aktif mustard `#F9D05F`), dua kartu panduan berdampingan (*Apa yang Terjadi di Sesi Pertama?* dan *Alur Rujukan BPJS Kesehatan*) dengan detail lipat `<details>`/`<summary>`, serta grid direktori layanan 1–3 kolom (`md:grid-cols-2 lg:grid-cols-3`) dengan lencana biaya/verifikasi, tombol kontak cepat (*Chat WhatsApp*, *Telepon Sekarang*, *Situs Resmi*), dan pelaporan lokal, tetap memakai `<AppHeader />` terpadu.
- **Tata Letak Review Cerita & Pratinjau PDF (`src/app/cerita/page.tsx`, `src/components/chat/guided-chat.tsx`, `src/components/chat/story-review.tsx`, `src/lib/pdf/story-sheet.ts`)**: Tahap `review_cerita` memakai grid 12 kolom berdampingan (`max-w-[1140px]`): kolom kiri (`lg:col-span-7`) berisi 7 kartu sunting bernomor dengan titik aksen warna, input `#FAF8F3`, switch sertakan/sembunyikan, aksi utama *Unduh Lembar PDF* + *Peta Layanan & BPJS*, refleksi opsional, dan kontrol hapus data; kolom kanan (`lg:col-span-5`) berupa panel sticky *Lembar Pengantar Cerita* dengan pratinjau kertas putih A4 yang tersinkronisasi langsung dengan dokumen PDF keluaran.
- **Tata Letak Langkah Mandiri & Latihan Napas (`src/components/chat/self-care-panel.tsx`, `src/components/chat/breathing-circle.tsx`)**: Menampilkan badge *Ruang Napas & Pengendalian Diri*, kartu putih Latihan Pernapasan Kotak 4-4-4-4 dengan transisi fase warna pastel (`#A2D2DF` -> `#F9D05F` -> `#BCE3C5` -> `#FAF8F3`) dan kontrol *Jeda/Lanjutkan* serta *Mulai Ulang*, maksimal 3 kartu langkah mandiri berikon pastel, serta tombol kartu penuh menuju penyusunan lembar cerita.
- **Indikator Loading & Umpan Balik Tunggu UX (`src/components/ui/loading-indicator.tsx`, `src/app/globals.css`, `src/components/chat/guided-chat.tsx`, `src/components/chat/professional-result-panel.tsx`, `src/components/chat/story-review.tsx`, `src/components/chat/voice-note-ui.tsx`, `src/lib/audio/use-voice-recorder.ts`)**: Seluruh proses tunggu asinkron (merangkai balasan chat, analisis/ekstraksi ringkasan cerita, pembuatan PDF A4 di klien, dan inisialisasi mikrofon) menampilkan `LoadingSpinner` dan/atau `LoadingStatusCard` dengan bilah progres animatif yang menghormati `prefers-reduced-motion` serta `forced-colors`.
- **Tata Letak Bantuan Darurat Krisis F6 (`src/components/safety/help-sheet.tsx`, `src/components/safety/crisis-banner.tsx`, `src/components/chat/guided-chat.tsx`)**: Dialog krisis global (`HelpSheet`) dan layar krisis terpusat (`stage === "krisis"`) menampilkan ikon hati `#F4BCA9`, pil `Bebas Pulsa & Resmi Nasional`, kartu putih berbayangan `6px 6px` berisi CTA telepon Healing119 (`119` ekstensi `8`), tautan web chat `healing119.id` serta layanan darurat umum `112`, dan kotak langkah awal menenangkan diri.
- **Responsivitas & Adaptasi Mobile di Seluruh Halaman (`src/app/globals.css`, `src/app/tentang/page.tsx`, `src/components/layout/app-header.tsx`, `src/components/onboarding/consent-gate.tsx`, `src/components/chat/*`, `src/components/directory/service-directory.tsx`, `src/components/privacy/*`, `src/components/safety/*`)**: Menambahkan padding `safe-area-inset-*`, menu navigasi **Hamburger** (`< 1024px`) di `<AppHeader />` dengan tombol bantuan krisis F6 yang tetap terlihat 1-ketukan di bar utama, skala tipografi `clamp()` dengan `text-wrap: balance` / `text-wrap: pretty`, ukuran font input `16px` (`text-base`) di mobile untuk mencegah zoom otomatis iOS Safari, kartu pilar horizontal ringkas pada layar `< 640px`, tautan lompat cepat menuju pratinjau A4 pada `StoryReview` mobile, dan tombol aksi selebar layar (`w-full sm:w-auto`) yang ramah jempol hingga lebar viewport `320px`.
- **Ekosistem Hibrida PRD v1.4 — Dual-Mode, Multi-Agent & 3 Dasbor Peran (`prisma/schema.prisma`, `src/lib/db/connected-store.ts`, `src/lib/auth/session.ts`, `src/lib/calendar/ics.ts`, `src/app/api/auth/session/route.ts`, `src/app/api/agents/chat/route.ts`, `src/app/api/agents/evaluate/route.ts`, `src/app/api/tickets/route.ts`, `src/app/api/tickets/[id]/override/route.ts`, `src/app/api/admin/insights/route.ts`, `src/app/api/student/checkins/route.ts`, `src/app/mahasiswa/page.tsx`, `src/app/counselor/page.tsx`, `src/app/admin/page.tsx`)**: Mengimplementasikan *Dual-Mode Onboarding* (**Mode Tamu Anonim** tanpa basis data dan **Mode Terhubung Akun Kampus** dengan *1-Click Demo Login* untuk `STUDENT`, `COUNSELOR`, dan `ADMIN`), *Multi-Channel Handover* di `StoryReview` (Unduh PDF A4, Kirim via WhatsApp `wa.me`, dan Kirim ke Konselor Kampus dengan opsi nama samaran), Dasbor Mahasiswa F7 (*check-in* harian 60 detik, grafik tren 7 hari Mood vs Energi, ringkasan naratif *Pattern Agent*, pengingat kalender `.ics`, dan pelacak status tiket), Dasbor Konselor F8 (*Service Desk* berurutan urgensi dengan *Human-in-the-Loop Triage Override* & catatan tindak lanjut), Dasbor Admin F9 (analitik agregat 100% anonim tanpa akses cerita individu, editor `PolicyConfig` berversi, dan pembaruan tanggal verifikasi direktori 12 layanan Bandung & Telkom University), serta penghapusan akun & data berjenjang sesuai **UU PDP** (*Right to Erasure*).
- **Integrasi Maskot & Logo Reaktif LIRA (`public/lira/`, `src/components/mascot/lira-mascot.tsx`, `src/components/layout/logo.tsx`, `src/app/layout.tsx`, `src/components/ui/loading-indicator.tsx`, `src/components/onboarding/consent-gate.tsx`, `src/components/chat/*`, `src/components/safety/help-sheet.tsx`, `src/components/directory/service-directory.tsx`, `src/components/dashboard/*`, `src/app/tentang/page.tsx`)**: Mengintegrasikan 23 keadaan emosi maskot vektor **Lira (*"A Little Light Along the Way"*)** secara reaktif di seluruh halaman aplikasi (logo navbar & favicon, onboarding `welcome` -> `safe`, ruang cerita reaktif `inferLiraEmotionFromText`, indikator tunggu `thinking`, latihan napas `grounded`, langkah mandiri `relieved`, hasil profesional `supported`, review cerita `reflect` -> `proud`, direktori layanan `curious`, *check-in* harian 60 detik reaktif `inferLiraEmotionFromCheckIn`, serta layar krisis F6 `serious` tanpa senyum/rona pipi sesuai aturan keselamatan).
- **Persona AI Lira, Mesin Suara Khas Non-Google & Animated Splash Screen (`src/lib/ai/prompts.ts`, `src/store/session-store.ts`, `src/app/api/tts/route.ts`, `src/lib/audio/lira-voice.ts`, `src/components/mascot/lira-mascot.tsx`, `src/components/layout/splash-screen.tsx`, `src/components/chat/guided-chat.tsx`, `src/components/onboarding/consent-gate.tsx`, `src/components/dashboard/student-dashboard.tsx`)**: Menetapkan nama resmi AI pendengar sebagai **Lira**, menghapus batas 12 giliran chat agar pengguna dapat bercerita tanpa tekanan sambil tetap menjaga deteksi keselamatan krisis setiap pesan, menambahkan sintesis suara khas Lira non-Google (`/api/tts` dengan vokalis `Damayanti` PCM 22.05kHz + *Web Audio Character Timbre DSP* `+70` s.d. `+165` cents & *harmonic chime* kalimba 23 emosi), membuat `<LiraMascot />` bereaksi terhadap amplitudo suara 60fps (`isSpeaking`, `speakingLevel`), serta menampilkan `<SplashScreen />` pembuka animatif bergaya *Warm Editorial & Soft Neo-Brutalism v2* dengan tombol sapaan suara Lira.
