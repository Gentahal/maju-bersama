<div align="center">

# LIRA — *A Little Light Along the Way*

**Cahaya kecil di sepanjang jalan: ruang tenang untuk merapikan cerita, lalu menemukan psikolog atau layanan yang tepat.**

[**▶ Buka produk langsung: my-lira.vercel.app**](https://my-lira.vercel.app/)

Techcomfest 2027 · Web Application Competition · Sub-Tema 3 *Smart Lifestyle & Digital Wellbeing* · SDG 3

![LIRA: halaman utama](docs/screenshots/01-landing-hero.webp)

</div>

---

## Daftar isi

1. [Ringkasan untuk juri](#1-ringkasan-untuk-juri)
2. [Masalah yang kami jawab](#2-masalah-yang-kami-jawab)
3. [Solusi: LIRA](#3-solusi-lira)
4. [Tur produk (dengan screenshot)](#4-tur-produk-dengan-screenshot)
5. [Keselamatan dan batas yang jujur](#5-keselamatan-dan-batas-yang-jujur)
6. [Privasi dan kendali pengguna](#6-privasi-dan-kendali-pengguna)
7. [Teknologi dan arsitektur](#7-teknologi-dan-arsitektur)
8. [Cara mencoba dan menjalankan](#8-cara-mencoba-dan-menjalankan)
9. [Status, batasan, dan rencana lanjutan](#9-status-batasan-dan-rencana-lanjutan)
10. [Atribusi, AI, dan tim](#10-atribusi-ai-dan-tim)

---

## 1. Ringkasan untuk juri

| | |
| :-- | :-- |
| **Produk** | Aplikasi web pendamping awal kesehatan mental **nonklinis** berbahasa Indonesia, dengan maskot AI bernama **Lira**. |
| **Untuk siapa** | Orang dewasa (18+) yang butuh tempat bercerita sebelum berani bertemu psikolog. |
| **Satu kalimat** | Lira mendengarkan, merangkum cerita menjadi **Lembar Cerita**, lalu membantu pengguna **memilih sendiri** langkah berikutnya: perawatan mandiri, layanan terdekat, atau kirim ke psikolog. |
| **Tiga peran** | Pengguna · Psikolog/Konselor mitra · Admin layanan, masing-masing punya dasbor sendiri. |
| **Yang membedakan** | Keselamatan ditangani **aturan deterministik sebelum AI**, ada **mode cadangan tanpa AI**, dan Lira **tidak mendiagnosis**. |
| **Coba sekarang** | **https://my-lira.vercel.app/** (halaman publik terbuka; lihat [bagian 8](#8-cara-mencoba-dan-menjalankan) untuk akun uji) |

> **Catatan transparansi screenshot.** Gambar halaman publik (bagian 4.1 dan 4.6) diambil langsung dari situs produksi `my-lira.vercel.app`. Gambar yang butuh akun (ruang cerita, Lembar Cerita, dasbor pengguna, psikolog, admin) diambil dari **build lokal yang sama dengan data contoh fiktif** (nama samaran seperti "Rani" dan "Dimas"), agar tidak ada data pengguna asli yang tampil. Profil psikolog di dasbor adalah **profil simulasi** dan ditandai demikian di antarmuka.

---

## 2. Masalah yang kami jawab

- **Banyak orang tidak tahu harus mulai dari mana.** Menceritakan masalah ke orang asing terasa berat, apalagi bila belum yakin masalahnya "cukup serius".
- **Sesi pertama sering terbuang** untuk menjelaskan ulang latar belakang, padahal waktu dan biaya terbatas.
- **Layanan sebenarnya ada, tetapi tersebar**: Healing119 (Kemenkes), puskesmas dengan BPJS, psikolog swasta, layanan krisis 24 jam. Orang awam sulit menyaringnya.
- **Chatbot umum berisiko**: bisa terdengar seperti mendiagnosis, tidak punya jalur krisis yang pasti, dan tidak terhubung ke manusia profesional.

## 3. Solusi: LIRA

```
Bercerita bersama Lira  →  Lembar Cerita (ringkasan yang bisa kamu ubah)  →  Kamu yang memilih:
                                                                              ├─ Perawatan mandiri (latihan napas, check-in)
                                                                              ├─ Peta layanan (puskesmas/BPJS, psikolog, krisis)
                                                                              └─ Kirim ke psikolog/konselor mitra
```

Tiga prinsip yang kami pegang di seluruh produk:

1. **Pengguna yang mengendalikan.** Setiap bagian Lembar Cerita bisa diubah atau disembunyikan sebelum dibagikan.
2. **Bukan pengganti profesional.** Lira tidak memberi diagnosis, label kondisi, atau janji sembuh.
3. **Keselamatan lebih dulu.** Sinyal krisis dicek dengan aturan yang pasti, bukan ditebak oleh model AI.

---

## 4. Tur produk (dengan screenshot)

### 4.1 Halaman utama: pesan yang jelas dalam satu layar

Pengunjung langsung paham produk ini apa, untuk siapa, dan ada tombol **Butuh bantuan segera?** di setiap halaman.

| Tiga langkah, tanpa formulir panjang | Kenalan dengan Lira |
| :-: | :-: |
| ![Cara kerja](docs/screenshots/02-cara-kerja.webp) | ![Mengenal Lira](docs/screenshots/03-mengenal-lira.webp) |
| **Ekspresi Lira** menyesuaikan suasana percakapan | **Filosofi nama:** *lirih* (suara lembut yang sulit diucapkan) + *arah* (langkah yang bisa dituju) |
| ![Ekspresi Lira](docs/screenshots/04-ekspresi-lira.webp) | ![Filosofi nama](docs/screenshots/06-filosofi-nama.webp) |

### 4.2 Ruang cerita: bercerita bersama Lira

Pengguna memilih cara bercerita (**voice note** atau **ketik**), lalu memilih topik yang paling dekat. Lira berbicara otomatis setelah topik dipilih dan punya mode **Dengerin / Seimbang / Solusi** sesuai kebutuhan pengguna hari itu.

| Awal ruang cerita | Pilih topik (1–2) |
| :-: | :-: |
| ![Ruang cerita awal](docs/screenshots/20-ruang-cerita-awal.webp) | ![Pilih topik](docs/screenshots/21-pilih-topik.webp) |

![Percakapan dengan Lira: ekspresi maskot mengikuti suasana](docs/screenshots/22-percakapan-dengan-lira.webp)

*Maskot berubah ekspresi mengikuti isi cerita (di sini "Terasa cemas"). Setiap balasan bisa didengarkan lewat tombol **Dengar Lira**.*

**Deteksi krisis.** Bila pesan memuat sinyal bahaya, Lira tidak melanjutkan seperti biasa. Panel bantuan segera langsung muncul dengan Healing119 (tekan 119 lalu 8), chat daring, dan 112.

![Panel bantuan saat terdeteksi sinyal krisis](docs/screenshots/23-deteksi-krisis.webp)

### 4.3 Lembar Cerita: ringkasan yang sepenuhnya dikendalikan pengguna

Setelah selesai bercerita, Lira menyusun **Lembar Cerita** 7 bagian (yang dirasakan, sejak kapan, pemicu, seberapa mengganggu, yang sudah dicoba, pertanyaan untuk psikolog, kalimat pembuka). Pengguna bisa **mengubah** atau **menyembunyikan** tiap bagian, dan pratinjau A4 di sebelah kanan ikut berubah. Hasilnya bisa diunduh sebagai **PDF** atau dikirim lewat **WhatsApp**.

![Lembar Cerita: ubah atau sembunyikan tiap bagian, pratinjau A4 di kanan](docs/screenshots/30-lembar-cerita.webp)

### 4.4 Kirim ke psikolog: pilihan ada di tangan pengguna

Pengguna memilih psikolog yang cocok (diurutkan berdasarkan kecocokan, **bukan iklan**) atau masuk **antrean umum**. Pengguna bisa memilih menyertakan isi percakapan lengkap, dan bisa memakai nama samaran. Setelah terkirim, muncul nomor tiket dan status yang bisa dipantau.

![Kirim ke psikolog dan konfirmasi tiket](docs/screenshots/33-cerita-terkirim.webp)

### 4.5 Dasbor pengguna: check-in 60 detik, tren, dan riwayat

| Check-in harian dan pola mingguan | Riwayat chat dan status cerita yang dikirim |
| :-: | :-: |
| ![Dasbor pengguna](docs/screenshots/40-dasbor-pasien.webp) | ![Riwayat dan status](docs/screenshots/41-riwayat-cerita.webp) |

- **Check-in** suasana hati dan energi dalam sekitar 60 detik, lengkap dengan tren 7 hari dan rangkuman pola.
- **Riwayat chat** tersimpan terenkripsi di akun. Percakapan yang belum diteruskan bisa dilanjutkan; yang sudah **diteruskan ke psikolog hanya bisa dilihat**.
- **Status tiket** (Menunggu → Dijadwalkan → Selesai) dan pengingat WhatsApp opsional ("Lira menanyakan kabarmu besok").

### 4.6 Peta layanan dan bantuan segera (publik, tanpa akun)

Daftar layanan terverifikasi untuk **Bandung Raya dan Nasional** (12 layanan: Healing119.id, 112, puskesmas BPJS, dan lainnya), dengan filter **tujuan**, **biaya**, dan **mode**. Setiap kartu menampilkan jam layanan dan tombol telepon langsung.

| Layanan | Bantuan segera |
| :-: | :-: |
| ![Peta layanan](docs/screenshots/08-layanan.webp) | ![Bantuan segera](docs/screenshots/14-bantuan-segera.webp) |

![Setelah bercerita, kamu punya pilihan](docs/screenshots/07-setelah-bercerita.webp)

### 4.7 Sisi psikolog dan konselor mitra

LIRA membuka jalur mitra bagi psikolog klinis, psikolog, dan konselor profesional. **Akun mitra baru tidak bisa membuka dasbor sebelum admin memverifikasi STR dan izin praktiknya.**

| Halaman "Untuk psikolog" | Pendaftaran mitra |
| :-: | :-: |
| ![Untuk psikolog](docs/screenshots/10-untuk-psikolog.webp) | ![Daftar mitra](docs/screenshots/11-daftar-mitra-psikolog.webp) |

**Dasbor psikolog:** antrean tiket berurutan **urgensi** (Krisis → Perlu psikolog → Ringan), Lembar Cerita lengkap, dan tiket krisis yang selalu tampil untuk semua psikolog.

![Dasbor psikolog: antrean dan Lembar Cerita](docs/screenshots/50-dasbor-psikolog.webp)

**Tindak lanjut:** psikolog dapat **mengubah tingkat urgensi** (keputusan akhir ada pada manusia, bukan AI), mengubah status, menjadwalkan sesi, dan memberi catatan untuk pengguna. Log obrolan mentah hanya terbuka bila pengguna mengizinkan.

![Detail tiket dan form tindak lanjut](docs/screenshots/51-detail-tiket-psikolog.webp)

### 4.8 Sisi admin: analitik anonim dan tata kelola

Admin **tidak bisa membaca cerita pengguna**. Yang terlihat hanya statistik agregat anonim, antrean verifikasi psikolog, editor kebijakan (kata kunci krisis dan langkah mandiri, berversi), dan direktori layanan.

| Ringkasan anonim dan verifikasi mitra | Kebijakan dan direktori layanan |
| :-: | :-: |
| ![Dasbor admin](docs/screenshots/60-dasbor-admin.webp) | ![Kebijakan dan layanan](docs/screenshots/61-admin-analitik-kebijakan.webp) |

### 4.9 Mobile-first

Seluruh alur dirancang untuk layar ponsel lebih dulu, lalu diperluas ke desktop.

| Beranda | Cara kerja | Layanan | Dasbor | Ruang cerita |
| :-: | :-: | :-: | :-: | :-: |
| <img src="docs/screenshots/m01-landing-mobile.webp" width="170" alt="Beranda mobile"> | <img src="docs/screenshots/m02-cara-kerja-mobile.webp" width="170" alt="Cara kerja mobile"> | <img src="docs/screenshots/m03-layanan-mobile.webp" width="170" alt="Layanan mobile"> | <img src="docs/screenshots/m04-dasbor-mobile.webp" width="170" alt="Dasbor mobile"> | <img src="docs/screenshots/m05-cerita-mobile.webp" width="170" alt="Ruang cerita mobile"> |

### 4.10 Akun dan keterbukaan

| Masuk | Daftar pengguna | Tentang dan privasi |
| :-: | :-: | :-: |
| ![Masuk](docs/screenshots/13-masuk.webp) | ![Daftar](docs/screenshots/12-daftar-pengguna.webp) | ![Tentang LIRA](docs/screenshots/09-tentang-privasi.webp) |

Fitur akun: pendaftaran email dengan verifikasi, **lupa/atur ulang kata sandi**, **login Google** (satu akun hanya satu peran), dan penghapusan akun beserta data.

---

## 5. Keselamatan dan batas yang jujur

![Apa yang bisa dan tidak bisa dilakukan Lira](docs/screenshots/05-keamanan.webp)

Berlapis, dan lapis terpenting **tidak bergantung pada AI**:

| Lapis | Cara kerja |
| :-- | :-- |
| **0. Deteksi krisis deterministik** | Setiap pesan dicek dengan daftar kata kunci (44 frasa jelas, 48 frasa yang perlu dicek konteksnya) **sebelum** model AI dipanggil. Bila cocok, panel bantuan segera muncul. |
| **1. Pagar balasan AI** | Balasan Lira diperiksa lagi: ditolak bila mengandung diagnosis, saran obat, atau janji sembuh. Ada pula pertahanan terhadap *prompt injection*. |
| **2. Mode cadangan tanpa AI** | Bila semua penyedia AI gagal atau lambat, pengguna tetap mendapat balasan hangat yang disusun tanpa AI, plus jalur ke layanan. Pengguna tidak pernah melihat layar error kosong. |
| **3. Manusia memutuskan** | Klasifikasi urgensi dari sistem bisa **diubah psikolog**. Perubahan itu tercatat dan terlihat di analitik admin. |
| **4. Pembatasan pemakaian** | Rate limit bersama dan kuota harian AI mencegah penyalahgunaan dan biaya tak terkendali. |
| **5. Uji merah (*red-team*)** | 30 vinyet uji keselamatan di `tests/red-team-vignettes.test.ts`, bagian dari 189 tes otomatis. |

**Yang kami akui terus terang:**

- **Daftar kata kunci krisis masih berstatus draf** (`draft_untuk_tinjauan_psikolog`) dan belum ditinjau psikolog klinis. Hal ini ditampilkan apa adanya di dasbor admin ("Belum ditinjau psikolog"). Tinjauan klinis adalah syarat sebelum rilis publik sungguhan.
- **Profil psikolog di direktori saat ini adalah profil simulasi** dan ditandai "Profil simulasi" di antarmuka, sampai mitra nyata terverifikasi bergabung.
- Lira **bukan psikolog**, tidak mendiagnosis, dan bukan layanan darurat.

---

## 6. Privasi dan kendali pengguna

- Riwayat chat dienkripsi di server; admin **tidak punya akses** ke isi cerita.
- Psikolog hanya melihat apa yang pengguna putuskan untuk dikirim. Transkrip mentah **hanya jika pengguna mencentang izin**.
- Nama samaran didukung saat mengirim cerita.
- Rekaman voice note tidak disimpan di server; yang diteruskan ke Lira hanya teks hasil transkripsi.
- Pengguna dapat menghapus percakapan atau seluruh akun beserta datanya (sejalan dengan semangat **UU PDP**).
- Analitik admin sepenuhnya **agregat dan anonim**.

---

## 7. Teknologi dan arsitektur

| Lapisan | Pilihan |
| :-- | :-- |
| Framework | **Next.js 16** (App Router, `proxy.ts`), React 19, TypeScript |
| Tampilan | Tailwind CSS v4, desain *Warm Editorial & Soft Neo-Brutalism* buatan sendiri (tanpa UI kit), maskot Lira dengan banyak ekspresi |
| Data | **Prisma 6 + Neon PostgreSQL** (mode terhubung); mode lokal berbasis berkas untuk pengembangan tanpa database |
| Sesi dan peran | Cookie HTTP-only bertanda tangan HMAC, peran `STUDENT` / `COUNSELOR` / `ADMIN`, kata sandi di-hash `scrypt` |
| AI | Hermes Agent (OpenAI-compatible) dengan rantai penyedia cadangan (9Router, Groq, Gemini); keluaran divalidasi **Zod v4** |
| Suara | TTS berurutan **ElevenLabs → Azure → cadangan lain**, beralih otomatis bila kredit habis; voice note dengan `MediaRecorder` + `SpeechRecognition` |
| Dokumen | PDF A4 dan tautan WhatsApp dibuat di sisi klien (`jspdf`), pengingat `.ics` |
| Email | Resend (verifikasi dan atur ulang sandi) |
| Hosting | **Vercel** |
| Kualitas | `typecheck`, `lint`, 189 tes (Vitest) termasuk vinyet *red-team*, CI di GitHub Actions |

**Alur data singkat**

```
Pesan pengguna ─► Lapis 0 (kata kunci krisis) ──ya──► Panel bantuan segera
                         │ tidak
                         ▼
                   Hermes/LLM (streaming) ─► Pagar balasan ─► Lira
                         │ gagal/lambat
                         ▼
                 Balasan cadangan tanpa AI

Lembar Cerita ─► (opsional) tiket ─► Antrean psikolog ─► Tindak lanjut ─► Status ke pengguna
                                   └► Agregat anonim ─► Dasbor admin
```

Struktur kode utama: `src/app/` (halaman dan API), `src/components/` (UI, chat, maskot), `src/lib/ai/`, `src/lib/safety/`, `src/lib/triage/`, `src/lib/audio/`, `src/lib/db/`, `src/data/` (kata kunci krisis, direktori layanan, profil), `tests/`, `docs/` (PRD dan sistem desain).

---

## 8. Cara mencoba dan menjalankan

### Untuk juri

1. Buka **https://my-lira.vercel.app/** dan jelajahi halaman publik (beranda, Layanan, Bantuan segera, Untuk psikolog) tanpa akun.
2. Untuk mencoba alur lengkap sebagai pengguna: **Daftar** dengan email apa pun, lalu **Mulai bercerita**.
3. Untuk melihat dasbor **psikolog** dan **admin** tanpa membuat akun sendiri, tim menyediakan **tautan masuk khusus juri** yang diberikan terpisah (bukan kredensial yang dipajang di repositori). Tautan itu membuat akun uji berperan sesuai kebutuhan penilaian.
4. Bila layanan AI sedang penuh, Lira otomatis beralih ke **mode cadangan** (lihat bagian 5), jadi alur tetap bisa diuji.

### Untuk pengembang

Prasyarat: Node.js 22 dan `pnpm`.

```bash
pnpm install
cp .env.example .env.local   # lalu isi sesuai kebutuhan
pnpm dev
```

Tanpa `DATABASE_URL`, aplikasi berjalan dalam **mode lokal** (data di folder `.data/`, tidak masuk Git) dengan akun contoh `@lira.test` yang dibuat otomatis, sehingga seluruh alur bisa dicoba tanpa database.

```bash
pnpm typecheck      # pemeriksaan tipe
pnpm lint
pnpm test           # 189 tes, termasuk vinyet red-team
pnpm build
pnpm db:seed        # opsional: isi database Neon
pnpm voice:check    # cek koneksi ElevenLabs (tidak mencetak kunci)
pnpm judge:link     # buat tautan masuk juri berbatas waktu
```

Kunci layanan (AI, TTS, email, database) hanya dibaca di sisi server dan **tidak pernah** memakai awalan `NEXT_PUBLIC_`. Lihat `.env.example` untuk daftar variabel.

---

## 9. Status, batasan, dan rencana lanjutan

**Sudah berjalan di produksi:** ruang cerita terpandu, Lembar Cerita (PDF/WhatsApp), pengiriman ke psikolog, dasbor tiga peran, check-in dan tren, riwayat terenkripsi, peta layanan, login Google dan email, mode cadangan AI, suara Lira.

**Batasan saat ini (apa adanya):**

| Batasan | Rencana |
| :-- | :-- |
| Kata kunci krisis belum ditinjau psikolog klinis | Tinjauan oleh psikolog mitra sebelum rilis publik, lalu isi metadata peninjau di dasbor admin |
| Profil psikolog masih simulasi | Onboarding mitra nyata lewat alur verifikasi STR/SIPP yang sudah tersedia |
| Evaluasi dampak belum ada data pengguna nyata | Uji coba terbatas dengan pengguna dan psikolog, ukur tingkat tindak lanjut dan kepuasan |
| Cakupan layanan baru Bandung Raya dan Nasional | Perluas direktori lewat editor layanan di dasbor admin |

---

## 10. Atribusi, AI, dan tim

**Referensi akademik.** Arsitektur ekosistem hibrida, pemisahan agen percakapan dan triase, serta analitik agregat anonim terinspirasi riset sistem **Aika (UGM-AICare)**, yang kami perluas untuk masyarakat umum (18+) dan psikolog/konselor lintas layanan:

> Giga Hidjrika Aura Adkhy, dkk. (2025). *"Aika: Designing and Evaluating an Agentic Mental Health Support System for University Students and Institutional Care."* Universitas Gadjah Mada (arXiv:2511.10045v1).

**Penggunaan AI dalam pengembangan.** Sebagian kode, pengujian, dan dokumen dibantu asisten AI dan ditinjau tim. Di dalam produk, AI dipakai untuk percakapan Lira dan penyusunan Lembar Cerita, dengan pagar keselamatan yang dijelaskan di atas.

**Sumber bukti dan verifikasi.** Direktori layanan (`src/data/services.json`) memuat tanggal verifikasi dan sumber tiap entri. Daftar kata kunci krisis (`src/data/crisis-keywords.json`) dan rubrik triase (`src/lib/triage/classifier.ts`) berstatus **draf** sampai ditinjau psikolog.

**Dokumen produk.** Spesifikasi lengkap ada di [`docs/prd_jembatan_curhat_v1_4.md`](docs/prd_jembatan_curhat_v1_4.md) dan sistem desain di `docs/design_system_warm_editorial_soft_neo_brutalism.md`.

| Modul / area | Cakupan | Penanggung jawab |
| :-- | :-- | :-- |
| Frontend dan UI/UX (`src/components/`, `src/app/*/page.tsx`, `src/lib/audio/`) | Landing, ruang cerita, Lembar Cerita, peta layanan, dasbor | _[Isi nama anggota 1]_ |
| Backend, AI, dan keselamatan (`src/app/api/`, `src/lib/ai/`, `src/lib/safety/`, `src/lib/triage/`) | Integrasi AI, pagar balasan, deteksi krisis, Prisma/Neon | _[Isi nama anggota 2]_ |
| Data, konten, dan riset (`src/data/`, `src/lib/pdf/`) | Direktori layanan, tinjauan klinis kata kunci, riset pengguna | _[Isi nama anggota 3]_ |

<div align="center">

**Terima kasih sudah meluangkan waktu untuk LIRA.**
[my-lira.vercel.app](https://my-lira.vercel.app/)

</div>
