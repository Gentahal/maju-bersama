# LIRA — Maskot & Sistem Animasi

**A Little Light Along the Way.**

Sistem maskot vektor + animasi untuk aplikasi **Lira**, dibangun ulang dari
`mockup.zip` agar patuh pada *Warm Editorial & Soft Neo-Brutalism Design System*
dan falsafah maskot di `FILOSOFI_LIRA.md`.

---

## 1. Yang berubah dari mockup awal

| Aspek | Mockup awal | Versi ini | Alasan |
|---|---|---|---|
| Warna tudung | Ungu / lavender | **Peach `#F4BCA9`** | `FILOSOFI_LIRA.md` §7: ungu bukan warna inti palet; peach adalah token resmi |
| Bintang | Kuning dengan highlight putih | **Mustard `#F9D05F`** | Token `mustard` = aksen utama, dipakai pada bintang-bintang Lira |
| Tunas daun | Hijau terang | **Mint `#BCE3C5`** | Token `mint` = aksen pertumbuhan |
| Pita | Biru tua / navy | **Soft blue `#A2D2DF`** | Token `soft-blue` = aksen informasi & refleksi, eksplisit untuk pita |
| Outline | Painterly, tanpa garis tegas | **Garis `#2D2A26`, 4.6px** | Aturan soft neo-brutalism: outline gelap terstruktur |
| Tekstur | Gradasi + shading lembut | **Isian rata, tanpa gradasi** | Larangan eksplisit: hindari gradasi 3D sintetis / glow |
| Format | PNG raster di dalam SVG | **SVG vektor murni** | Skalabel, bisa diwarnai via CSS, ringan |

Bentuk dasar dipertahankan: karakter *chibi* bertudung kuncup bunga, wajah bulat
krem, tunas daun di puncak, bintang di dada, pita yang mengalir, dan ekspresi
tenang.

---

## 2. Struktur file

```
out/
├── index.html              ← galeri interaktif (buka di browser)
├── README.md               ← dokumen ini
├── svg/                    ← 23 SVG statis
│   └── lira-<state>.svg
├── animated/               ← 23 SVG dengan animasi CSS tertanam
│   └── lira-<state>.svg
├── gif/                    ← 12 GIF siap chat / sosmed
│   └── lira-<state>.gif
├── png/
│   ├── 1x/  2x/  3x/       ← raster 240×270, 480×540, 720×810
└── icons/                  ← ikon aplikasi
    ├── lira-icon.svg            (penuh warna)
    ├── lira-icon-mono.svg       (satu warna)
    ├── lira-icon-round.svg      (badge bulat)
    ├── lira-lockup.svg          (ikon + wordmark)
    ├── favicon.svg
    └── *-512/192/180/32.png
```

---

## 3. Grid & anatomi

Kanvas **240 × 270**, `viewBox="0 0 240 270"`. Semua bagian memakai satu
ketebalan garis (`4.6px`) supaya konsisten di seluruh pose.

| Bagian | ID grup (untuk CSS/animasi) | Koordinat acuan |
|---|---|---|
| Seluruh karakter | `#lira-<state>-char` | transform tilt/squash |
| Badan (breathing) | `#lira-<state>-body` | origin `120,250` |
| Tudung kuncup | `#lira-<state>-hood` | pusat `120,116` |
| Kelopak depan | `#lira-<state>-petals` | kiri/kanan wajah |
| Tunas daun | `#lira-<state>-leaf` | origin `132,30` |
| Mata | `#lira-<state>-eyes` | origin `120,118` |
| Alis | `#lira-<state>-brows` | y ≈ 98 |
| Mulut | `#lira-<state>-mouth` | `120,142` |
| Bintang | `#lira-<state>-star` | origin `120,192` |
| Pita (ekor) | `#lira-<state>-ribbon-back` | origin `120,214` |
| Busur pita | `#lira-<state>-bow` | `172,215` |
| Lengan | `#lira-<state>-arms` | bahu y ≈ 186 |

Pemisahan `-char` (transform statis) dan `-body` (animasi) penting: kalau CSS
`animation` dipasang langsung ke `-char`, atribut `transform` akan tertimpa dan
kemiringan kepala hilang.

---

## 4. 23 keadaan emosi

Dikelompokkan sesuai peran dalam pengalaman produk (lihat `FILOSOFI_LIRA.md` §5).

### Inti & Peran
| State | Nama | Dipakai untuk |
|---|---|---|
| `neutral` | Netral | Baseline, ruang kosong |
| `welcome` | Menyambut | Onboarding, sapaan pertama |
| `listening` | Mendengar | Saat pengguna bercerita |
| `reflect` | Refleksi | Meninjau ringkasan cerita |

### Emosi Sulit
| State | Nama | Dipakai untuk |
|---|---|---|
| `sad` | Sedih | Validasi kesedihan, ada air mata |
| `anxious` | Cemas | Kecemasan, napas pendek, tremor |
| `overwhelmed` | Kewalahan | Beban berlebih, mata terpejam, garis stres |
| `angry` | Marah | Kemarahan sebagai energi yang sah |
| `numb` | Hampa | Mati rasa — mata tanpa kilau |
| `lonely` | Kesepian | Menarik diri, memeluk diri |
| `confused` | Bingung | Belum tahu mulai dari mana |
| `tired` | Lelah | Kelelahan, mata setengah, "z" |

### Pertumbuhan
| State | Nama | Dipakai untuk |
|---|---|---|
| `hopeful` | Berharap | Satu langkah kecil, bintang diangkat |
| `relieved` | Lega | Beban berkurang, menghela napas |
| `grateful` | Bersyukur | Rasa syukur, hati kecil |
| `grounded` | Membumi | Latihan napas 4-4-4-4 |
| `curious` | Ingin tahu | Menjelajah pilihan bantuan |
| `supported` | Didampingi | Merasa ditemani |
| `proud` | Bangga | Mengapresiasi usaha sendiri |

### Antarmuka
| State | Nama | Dipakai untuk |
|---|---|---|
| `thinking` | Memproses | Loading, titik animasi |
| `sorry` | Meminta maaf | Batas AI, jujur & rendah hati |
| `serious` | Serius | Konteks darurat — **tanpa** blush/ceria |
| `safe` | Aman | Status aman, centang mint |

**Catatan keselamatan:** `serious` dan `sorry` sengaja tanpa pipi merona dan
tanpa senyum. Maskot tidak boleh terlihat ceria di halaman krisis, dan tidak
boleh menutupi tombol bantuan darurat (`FILOSOFI_LIRA.md` §8).

---

## 5. Sistem animasi

Animasi ditulis sebagai CSS `@keyframes` **di dalam** file SVG, jadi cukup
`<img src="...">` — tidak perlu JavaScript.

### Preset

| Preset | Dipakai | Ciri |
|---|---|---|
| `idle` | neutral | napas 4.2s, kedip 5.5s |
| `calm` | listening, grateful, supported, safe | napas 6.5s, sangat tenang |
| `joy` | welcome, relieved, proud | bounce 2.4s |
| `anxious` | anxious, overwhelmed, angry | napas 1.5s + tremor 0.32s |
| `sad` | sad | slump 5.5s + air mata jatuh |
| `hopeful` | hopeful, curious | bintang melayang + sparkle |
| `thinking` | reflect, confused, thinking | titik berurutan |
| `sleepy` | tired | "z" naik |
| `grounded` | grounded | napas 8s (ritme latihan) |

### Keyframes yang tersedia
`lira-breathe`, `lira-breathe-slow`, `lira-breathe-fast`, `lira-sway`,
`lira-blink`, `lira-leaf-sway`, `lira-ribbon-drift`, `lira-star-glow`,
`lira-star-float`, `lira-tremble`, `lira-slump`, `lira-joy-bounce`,
`lira-tear-fall`, `lira-pulse-glow`, `lira-twinkle`, `lira-dots`, `lira-rise`,
`lira-swing`, `lira-shiver-arm`.

### Aksesibilitas
Setiap file animasi memuat:

```css
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; }
}
```

Sesuai `design_system` §Motion: transisi 150ms `cubic-bezier(0.2,0,0,1)`, dan
ritme napas 4-4-4-4 untuk latihan pernapasan (`grounded` memakai 8s = satu
siklus penuh).

---

## 6. Cara pakai

### Web — animasi (disarankan)
```html
<img src="animated/lira-listening.svg" alt="Lira mendengarkan" width="120">
```

### Web — statis (ikon, state beban-rendah)
```html
<img src="svg/lira-thinking.svg" alt="" width="48">
```

### Inline — kontrol penuh via CSS
Tempel isi SVG ke DOM, lalu:

```css
#lira-sad-eyes  { transform-origin: 120px 118px; }
#lira-sad-star  { animation: lira-star-glow 3s ease-in-out infinite; }
```

Karena ID memakai pola `lira-<state>-<part>`, beberapa maskot bisa hidup di satu
halaman tanpa bentrok.

### React
```jsx
import liraListening from './animated/lira-listening.svg';
export const Lira = ({ state = 'neutral', size = 120 }) => (
  <img src={require(`./animated/lira-${state}.svg`)} width={size} alt="" />
);
```

### Chat / media sosial
Pakai `gif/lira-<state>.gif` (360×405, latar krem).

### Ikon aplikasi
- `icons/lira-icon.svg` — header, kartu
- `icons/lira-icon-mono.svg` — favicon, mode gelap, cetak
- `icons/lira-icon-round.svg` — app icon / PWA
- `icons/lira-lockup.svg` — navbar dengan wordmark

---

## 7. Aturan pemakaian

**Lakukan**
- Jadikan Lira pendamping visual, bukan pusat perhatian setiap layar.
- Pakai versi statis untuk ukuran < 48px.
- Sesuaikan ekspresi dengan keseriusan konteks.
- Jaga rasio 240:270; jangan regangkan.

**Hindari**
- Menampilkan Lira seolah bisa mendiagnosis atau menjadi terapis.
- Ekspresi ceria di halaman krisis / bantuan darurat.
- Menutupi tombol darurat atau teks penting.
- Menambahkan glow neon, gradasi 3D, atau bayangan blur.
- Mengubah warna di luar token tanpa persetujuan sistem visual.

---

## 8. Token warna yang dipakai

| Token | Hex | Peran pada maskot |
|---|---|---|
| `paper` | `#FAF8F3` | Wajah, badan, kaki |
| `ink` | `#2D2A26` | Semua outline & mata |
| `peach` | `#F4BCA9` | Tudung, kelopak |
| `peach_d` | `#EEA993` | Bayangan tudung, hati |
| `mustard` | `#F9D05F` | Bintang |
| `mint` | `#BCE3C5` | Tunas daun, centang aman |
| `blue` | `#A2D2DF` | Pita, iris bawah, air mata |
| `blush` | `#E9977E` | Pipi |
| `cream_2` | `#EFE4D2` | Shading badan |

Tidak ada warna di luar palet `design_system_warm_editorial_soft_neo_brutalism.md`.

---

## 9. Regenerasi

```bash
cd build
python3 gen.py        # 23 SVG statis
python3 gen_anim.py   # 23 SVG animasi
python3 icons.py      # ikon & lockup
python3 export_png.py # raster 1x/2x/3x + ikon PNG
python3 gen_gif.py    # GIF
python3 site.py       # index.html
python3 sheet.py      # contact sheet
```

Sumber tunggal kebenaran: `build/lira_v2.py` (geometri) dan
`build/emotions.py` (pemetaan emosi). Untuk menambah state baru, tambahkan satu
entri ke `EMOTIONS` lalu jalankan ulang skrip di atas.

---

> Lira bukan cahaya yang menghapus semua kesulitan.
> Lira adalah cahaya kecil yang menemani seseorang melihat langkah berikutnya.
