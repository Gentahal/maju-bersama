# PRD LIRA (A Little Light Along the Way) v1.6 — Hybrid Ecosystem (Pengguna Umum & Psikolog/Konselor Profesional)

**Techcomfest 2027 · Web Application Competition · Sub-Tema 3: Smart Lifestyle & Digital Wellbeing · SDG 3**

Versi 1.6 (Pilih Topik Cerita, Didengar vs. Saran, Eustress/Distress, Pengetahuan Domain, Gaya Bahasa Gen Z & Suara Natural, Rujukan Halus, & Psikolog Pilihan dengan Penugasan Langsung) · 23 November 2026 · Batas pengumpulan karya: 18 Desember 2026, 23.59 WIB

---

## Daftar Isi
0. [Catatan Perubahan dari v1.5 ke v1.6](#0-catatan-perubahan-dari-v15-ke-v16)
1. [Ringkasan Produk](#1-ringkasan-produk)
2. [Masalah, Bukti, dan Lanskap](#2-masalah-bukti-dan-lanskap)
3. [Ekosistem Pengguna & User Stories](#3-ekosistem-pengguna--user-stories)
4. [Tujuan, Non-Tujuan, dan Prinsip](#4-tujuan-non-tujuan-dan-prinsip)
5. [Cakupan MVP dan Penundaan](#5-cakupan-mvp-dan-penundaan)
6. [Spesifikasi Fitur Lengkap](#6-spesifikasi-fitur-lengkap)
7. [Arsitektur Multi-Agen & Desain Keselamatan](#7-arsitektur-multi-agen--desain-keselamatan)
8. [User Flow Detail (Dual-Mode)](#8-user-flow-detail-dual-mode)
9. [Arsitektur Teknis & Skema Database](#9-arsitektur-teknis--skema-database)
10. [Privasi, Etika, dan Hukum](#10-privasi-etika-dan-hukum)
11. [Panduan UI/UX](#11-panduan-uiux)
12. [Data Direktori Layanan](#12-data-direktori-layanan)
13. [Rencana Validasi](#13-rencana-validasi)
14. [Metrik Keberhasilan](#14-metrik-keberhasilan)
15. [Rencana Pengujian](#15-rencana-pengujian)
16. [Risiko dan Mitigasi](#16-risiko-dan-mitigasi)
17. [Rencana Kerja (19 November – 18 Desember 2026)](#17-rencana-kerja-19-november--18-desember-2026)
18. [Strategi Penilaian Juri](#18-strategi-penilaian-juri)
19. [Kepatuhan Rulebook](#19-kepatuhan-rulebook)
20. [Pertanyaan Terbuka untuk Tim](#20-pertanyaan-terbuka-untuk-tim)

---

## 0. Catatan Perubahan dari v1.5 ke v1.6
Berdasarkan feedback mentor dan keputusan tim (23 November 2026):
1. **Didengar vs. Butuh Saran:** Pengguna memilih apakah ingin didengar saja atau butuh saran. Lira menyesuaikan cara menanggapi, dan ringkasan akhir berbeda sesuai pilihan (F2).
2. **Eustress vs. Distress (label internal):** Lira membedakan tekanan yang terasa menantang (eustress) dan yang membebani (distress). **Semua distress diarahkan ke profesional** lewat rujukan halus di akhir percakapan. Eustress tidak pernah menurunkan level (§7).
3. **Ringkasan Akhir & Rujukan Halus:** Percakapan ditutup dengan poin pembahasan, validasi, dan coping. Rujukan ke profesional ditempatkan di akhir tanpa kalimat yang menyinggung (F3).
4. **Pengetahuan Domain:** Kartu pengetahuan terkurasi untuk 12 domain kehidupan, termasuk pernikahan. Sinyal kekerasan (KDRT/kekerasan seksual/ancaman) memunculkan kartu keselamatan UPTD PPA & 112 (F2, F6).
5. **Pustaka Coping Diperluas:** 10 langkah terkurasi yang mencakup 5 keluarga strategi regulasi afek (F3).
6. **Psikolog Pilihan & Penugasan Langsung:** Pengguna memilih psikolog/konselor yang direkomendasikan berdasarkan topik ceritanya, dengan mode daring (WhatsApp praktik) atau tatap muka. Tiket ditujukan langsung ke psikolog tersebut, bukan ke admin (F4, F7, F8). Ini menjawab masalah "yang membalas ternyata admin" pada layanan sejenis.
7. **Profil Simulasi & Nyata:** Profil simulasi ditandai jelas. Profil nyata hanya tampil dengan persetujuan tertulis dan nomor SIPP (§12).
8. **Assessment klinis tidak dibangun:** Evaluasi tetap non-diagnostik, berbasis gangguan fungsi (mirip WSAS) dan durasi (§4).
9. **Keamanan (perbaikan audit):** sesi cookie bertanda tangan HMAC, kata sandi wajib untuk login email, registrasi selalu berperan Pengguna, akun anonim terisolasi bagi tamu yang mengirim tiket, serta level tiket ditentukan server dan tidak pernah turun (§9, §10).
10. **Pilih Topik Sebelum Bercerita:** Pengguna wajib memilih 1–2 topik (mis. Percintaan, Keluarga, Kuliah/sekolah) sebelum kolom chat terbuka. Tersedia opsi "Lainnya / campur aduk" (F2).
11. **Gaya Bahasa Gen Z yang Natural:** Lira meniru gaya bicara pengguna, memahami bahasa gaul tanpa perlu dijelaskan, dan menghindari tanda khas AI. Kamus krisis ditambah ungkapan gaul seperti "unalive", "capek idup", dan "pengen ilang" (F2, §7).
12. **Suara Lira Lebih Natural:** Efek DSP yang membuat suara bergetar dihapus, teks dinormalkan sebelum diucapkan, voice Indonesia terbaik yang terpasang dipilih otomatis, dan instruksi gaya TTS neural dibuat seperti voice note ke teman (§11).
13. **Copywriting & UI Disederhanakan:**
    *   Seluruh teks antarmuka memakai bahasa sehari-hari yang singkat dan *sentence case*.
    *   Jargon internal dihapus dari tampilan pengguna (mis. "Human-in-the-Loop", "Override", "Lapis 0", "Pattern Agent", "Service Desk", "Akun Terhubung", "Lembar Pengantar").
    *   "Daring" diganti "Online", dan tombol penutup percakapan menjadi **"Selesai & lihat ringkasan"**.
    *   Di beranda, bagian "Prinsip" (jargon desain internal) dan contoh chat kedua yang duplikat dihapus. Langkah "Cara kerja" diselaraskan dengan alur baru: pilih topik → bercerita → ringkasan & langkah berikutnya (§11).
14. **Perbaikan bug topik vs isi cerita:** Lira tidak lagi menyambungkan cerita ke topik awal yang tidak relevan. Isi cerita menentukan domain, dan pengguna diberi saran untuk mengganti topik (F2).
15. **Respons berbasis riset untuk eustress vs distress:**
    *   *Eustress*: kesimpulan yang menguatkan + coping *reappraisal* ("ubah tegang jadi tenaga"), pemecahan masalah, jeda pemulihan, dan menghargai kemajuan kecil.
    *   *Distress*: kesimpulan lembut tanpa saran + coping menenangkan/welas diri, lalu rujukan halus di akhir dengan pola *Motivational Interviewing* (§7, F3).
16. **Lira lebih hangat & reaktif, suara full bahasa Indonesia:**
    *   Prompt baru "Kehangatan & Reaksi": reaksi spontan dulu, sebut ulang satu detail spesifik, samakan energi, pakai nama pengguna, dan boleh menemani tanpa bertanya saat pengguna meluapkan emosi. Kata bahasa Inggris dihindari.
    *   TTS ElevenLabs memakai model yang menerima `language_code: "id"` (dipilih tim: **`eleven_turbo_v2_5`**, env `ELEVENLABS_LANGUAGE=id`) agar pelafalan tidak beraksen Inggris. Singkatan diucapkan dalam bahasa Indonesia (btw → "omong-omong") (§11).
17. **Indikator "menyiapkan suara":** karena TTS neural butuh waktu beberapa detik, state *menyiapkan* dipisahkan dari *bicara*. Model akhir yang dipakai adalah `eleven_turbo_v2_5`, karena `eleven_v3` terlalu lambat untuk strategi lomba.
    *   Selama suara disiapkan, panggung Lira menampilkan status "Menyiapkan suara...", gelombang yang berjalan, teks *"Sebentar ya, aku lagi siapin suaraku..."*, dan tombol "Batal". Gelembung chat menampilkan "Menyiapkan suara...".
    *   Bila lebih dari 15 detik, sistem beralih ke suara cadangan (§11).
18. **Fallback antar model AI di sisi LIRA:** model dicoba berurutan, Hermes lebih dulu lalu model cadangan langsung lewat 9Router. Model yang gagal diistirahatkan sementara (§9.1).
19. **Autentikasi Wajib, Mode Tamu Dihapus (24 November 2026):**
    *   Semua pengguna masuk dengan akun. Halaman baru **`/masuk`** dan **`/daftar`**.
    *   **Daftar** (khusus Pengguna): nama panggilan (boleh samaran), email, kata sandi minimal 8 karakter, centang persetujuan pemrosesan data (tanpa batasan usia sejak butir 20). Pesan galat dibuat generik agar email terdaftar tidak bisa ditebak (OWASP), dan dibatasi laju per IP.
    *   **Masuk/Daftar dengan Google** (OAuth 2.0 + PKCE + `state`). Identitas memakai claim `sub`, email wajib terverifikasi. Email Google yang cocok dengan akun lama (termasuk psikolog) ditautkan. Akun baru lewat Google hanya dibuat bila persetujuan data dicentang di `/daftar`.
    *   **Psikolog/konselor dan admin tidak mendaftar sendiri**; akunnya dibuat lewat seed/admin.
    *   `proxy.ts` melindungi `/cerita`, `/dasbor` (Pengguna), `/counselor` (Psikolog), `/admin` (Admin) dan mengarahkan ke beranda sesuai peran. API AI (`triage`, `classify`, `extract`, `agents/evaluate`, `tts`) kini wajib sesi.
    *   Seed: 4 Pengguna, 4 Psikolog (terhubung ke profil simulasi), 1 Admin, dengan email `@lira.test` (§19).
20. **Syarat Usia 18+ Dihapus (24 November 2026):** Pendaftaran tidak lagi meminta konfirmasi usia. Kotak centang 18+, jalur "Saya belum 18 tahun", label "18+" di beranda, serta field `ageConfirmed` di `POST /api/auth/register` dihapus. Persetujuan pemrosesan data tetap wajib. Prompt Lira tidak lagi menyebut pengguna dewasa. Catatan risiko: lihat §16 (pengguna anak).
21. **Suara Lira Stabil & Tanpa Biaya (26 November 2026):** Suara tidak lagi turun ke suara sistem yang datar saat kuota ElevenLabs habis.
    *   Rantai mesin suara dibuat berurutan lewat `TTS_ENGINE_ORDER` (default: Azure Speech → Google Cloud TTS → ElevenLabs → OpenAI-compatible → suara sistem). Azure `id-ID-GadisNeural` (500 ribu karakter neural gratis/bulan) dan Google WaveNet (4 juta karakter gratis/bulan) dipilih karena resmi, berbahasa Indonesia, dan punya kuota gratis.
    *   **Anggaran karakter bulanan sendiri** (`AZURE_TTS_MONTHLY_CHAR_LIMIT`, `GOOGLE_TTS_MONTHLY_CHAR_LIMIT`) di bawah kuota gratis, sehingga tidak pernah ada tagihan.
    *   **Cache audio permanen di disk**: kalimat yang sama (sapaan, penutup) tidak memakai kuota lagi dan tetap bersuara sama meski kuota habis.
    *   **Pemutus sirkuit**: mesin yang kuotanya habis dilewati beberapa waktu, sehingga tidak ada jeda ±1 detik tambahan di tiap permintaan.
22. **Persiapan Deploy Vercel (26 November 2026):**
    *   Endpoint lokal (`127.0.0.1`) tidak bisa dijangkau dari Vercel. Model AI di produksi memakai penyedia cloud yang kompatibel OpenAI (Groq, Google AI Studio, OpenRouter) lewat `HERMES_*` untuk model utama dan `LLM_PROVIDER_1..5_*` untuk cadangan bernomor. Endpoint lokal otomatis dilewati di Vercel selama ada endpoint cloud, dan fallback berurutan antar model tetap berlaku.
    *   `vercel.json`: fungsi dipasang di region `sin1` (Singapura) agar dekat dengan database Neon (`ap-southeast-1`), dan cron pengingat WhatsApp harian tetap aktif (`CRON_SECRET` wajib).
    *   Produksi wajib `SESSION_SECRET` baru (≥ 32 karakter), `DATABASE_URL`, `APP_URL`, dan URL callback Google yang didaftarkan di Google Cloud Console.
23. **Riwayat Cerita & Percakapan Baru (27 November 2026):**
    *   Riwayat chat ditampilkan di **dasbor pengguna (`/dasbor`), tepat di bawah bagian "Cerita yang kamu kirim"**, bukan di halaman `/cerita` (halaman chat tetap bersih). Riwayat dikelompokkan *Hari ini / Kemarin / 7 hari terakhir / 30 hari terakhir / Lebih lama*. Pengguna bisa **Lanjutkan** percakapan lama (membuka `/cerita?riwayat=<id>`), mengganti judul, menghapus satu percakapan, dan memulai **Cerita baru** (`/cerita?baru=1`).
    *   Percakapan **disimpan otomatis di server** (tabel `Conversation`) sekitar 1 detik setelah Lira selesai membalas, dan baru dibuat setelah pengguna mengirim pesan pertama. Judul otomatis diambil dari pesan pertama pengguna.
    *   **Perubahan janji privasi:** sebelumnya isi percakapan tidak pernah disimpan di server. Kini judul dan isi percakapan disimpan, **dienkripsi AES-256-GCM di aplikasi** sebelum masuk database (kunci dari `CONVERSATION_ENC_KEY`, atau `SESSION_SECRET` bila kosong). Riwayat hanya bisa dibaca pemiliknya; psikolog dan admin tidak punya jalur baca. Dihapus bersama akun (*cascade*) dan lewat "Hapus semua data". Maksimal 200 percakapan per akun. Lampiran suara tetap hanya di memori tab. Teks halaman Tentang diperbarui.
    *   Penting: mengganti kunci enkripsi membuat riwayat lama tidak bisa dibuka. Isi `CONVERSATION_ENC_KEY` tersendiri agar rotasi `SESSION_SECRET` tidak merusak riwayat. Migrasi: tabel baru, aditif; jalankan `pnpm db:push`.
24. **Penyempurnaan UI/UX Lintas Halaman & Otomasi Performa (27 November 2026):**
    *   **Splash screen** kini hanya tampil di beranda dan sekali per sesi tab (sebelumnya menutupi setiap halaman selama ±3 detik di tiap pemuatan).
    *   **Halaman Layanan** lebih ringkas di ponsel: filter berupa baris chip yang bisa digeser, daftar tampil bertahap (6 per tahap, tombol "Tampilkan lebih banyak"), dan render item di luar layar ditunda (`content-visibility`). Tinggi halaman di ponsel turun dari ±8100px menjadi ±5100px.
    *   Footer publik lebih ringkas di ponsel; bayangan, padding, dan area ketuk disesuaikan (minimal 44px di layar sentuh); panggung maskot di `/cerita` lebih rapat di ponsel.
    *   Halaman `loading.tsx` (kerangka muat), `error.tsx`, dan `not-found.tsx` yang ramah dan konsisten.
    *   **Frontend:** panel hasil, ringkasan, dan tinjauan cerita dimuat terpisah (`next/dynamic`) sehingga `/cerita` lebih cepat terbuka.
    *   **Backend:** indeks basis data baru (`CheckIn(userId, createdAt)`, `CaseTicket(studentId, createdAt)`, `CaseTicket(status, finalTriageLevel)`, `CaseTicket(counselorId)`, `User(role)`); `/api/services` di-cache CDN 60 detik (+ *stale-while-revalidate*); migrasi aditif, jalankan `pnpm db:push`.
    *   **Otomasi:** cron harian `/api/cron/maintenance` (dilindungi `CRON_SECRET`) membersihkan OTP kedaluwarsa, tindak lanjut terkirim > 30 hari, dan cache suara usang; tidak pernah menyentuh cerita, riwayat chat, check-in, atau tiket. CI GitHub Actions (typecheck, lint, tes, build) di setiap *push* dan *pull request*, serta Dependabot mingguan.
25. **Pemisahan Alur Pengguna vs Psikolog & Verifikasi Mitra (28 November 2026):**
    *   Riset platform (BetterHelp, Talkspace, Zocdoc, Halodoc): pasien langsung mulai, psikolog **melamar** lewat jalur terpisah, lalu lisensi diverifikasi sebelum profil aktif. LIRA mengikuti pola ini tanpa biaya dan komisi bagi psikolog.
    *   **Masuk** tetap satu halaman untuk semua peran (diarahkan otomatis sesuai peran) dan kini memuat kartu jelas "Psikolog atau konselor? Bergabung sebagai mitra". **Daftar** (`/daftar`) khusus pengguna, dengan pemilih jalur *Saya pengguna / Saya psikolog*.
    *   Halaman baru `/untuk-psikolog` (manfaat, syarat, alur, FAQ) dan `/untuk-psikolog/daftar` (akun + profil profesional: profesi, nomor STR/STRPK, nomor SIPP/SIPPK + masa berlaku, kota, mode, bidang, persetujuan kode etik, persetujuan profil tampil). Akses ke jalur mitra sengaja **tidak** di navigasi utama (yang melayani pengguna), melainkan di kolom footer "Untuk profesional" (Bergabung sebagai mitra, Syarat & alur, Masuk mitra), pita kemitraan yang tenang di akhir landing, kartu di halaman Masuk, dan pemilih jalur di halaman Daftar, mengikuti pola BetterHelp, Talkspace, dan Halodoc.
    *   Akun mitra berperan `COUNSELOR` tetapi **terkunci** (`COUNSELOR_NOT_APPROVED`) sampai lamaran `DISETUJUI` dan izin praktik belum kedaluwarsa; akun psikolog lama tanpa lamaran tetap dianggap terverifikasi. Status lamaran: Diajukan → Ditinjau → Disetujui / Perlu revisi / Ditolak → Ditangguhkan.
    *   Dasbor admin mendapat antrean **Verifikasi psikolog & konselor**: admin wajib mencentang tiga pemeriksaan (STR di sumber resmi SATUSEHAT SDMK/HIMPSI, izin praktik valid, identitas sesuai) sebelum menyetujui; catatan wajib untuk revisi, tolak, atau tangguhkan. Dasbor psikolog menampilkan status, catatan admin, dan formulir perbaikan; izin yang kedaluwarsa mengunci dasbor sampai diperbarui dan diverifikasi ulang.
    *   Tahap 2 (belum): unggah dokumen (e-STR, SIPP, identitas) ke penyimpanan privat terenkripsi, profil mitra yang disetujui ikut tampil di pemilihan psikolog, notifikasi status lewat email/WhatsApp, dan pengingat perpanjangan SIPP. Migrasi: tabel `CounselorApplication` (aditif); jalankan `pnpm db:push`.
31. **Perbaikan Hasil Review Produk Lima Prioritas (9 Desember 2026):**
    *   **Profil simulasi tidak lagi jadi bawaan.** Pengguna biasa dibawa ke "Antrean umum"; memilih profil simulasi mewajibkan centang "ini profil contoh untuk demo". Akun juri (`juri-…`) dikecualikan. `NEXT_PUBLIC_HIDE_SIMULATED_COUNSELORS=true` menyembunyikan profil simulasi sepenuhnya saat peluncuran sungguhan.
    *   **Mode cadangan saat semua penyedia AI gagal:** `/api/triage` tetap mengalirkan balasan pendengar sederhana (tanpa AI, `degraded: true`) yang mengarahkan ke ringkasan; batas tunggu kata pertama diturunkan 12 dtk → 8 dtk agar pindah model lebih cepat.
    *   **Onboarding pengingat WhatsApp dipindah** dari layar setelah daftar/masuk ke tawaran opsional setelah cerita terkirim ke psikolog.
    *   **Label tinjauan kebijakan jujur:** seed kini "v1.5-draf / Belum ditinjau psikolog"; dasbor admin menandai "belum ditinjau psikolog" sampai ada peninjau bernama.
    *   **Tautan juri sekali klik:** `pnpm judge:link [jam] [alamat]` menghasilkan tautan bertanda tangan dan kedaluwarsa; `GET /api/auth/judge` membuat akun Pengguna `juri-<id>@lira.test` tanpa kata sandi bersama.
30. **Perbaikan Kritis Hasil Review: Galat AI, Pemulihan Akun, Batas Laju Bersama (30 November 2026):**
    *   **Galat penyedia tidak lagi tampil sebagai ucapan Lira.** Sebelumnya agen/penyedia yang membalas galat sebagai isi chat berstatus 200 (mis. "API key not valid… run `hermes doctor`") ditampilkan dan dibacakan ke pengguna. Kini awal balasan ditahan dan diperiksa (`src/lib/ai/reply-guard.ts`); bila berupa galat, target dianggap gagal dan sistem pindah ke penyedia cadangan, dengan jaring pengaman `replace` berisi pesan ramah di rute chat.
    *   **Lupa/reset kata sandi dan verifikasi email.** `POST /api/auth/forgot-password` (jawaban selalu sama agar email terdaftar tidak bisa ditebak), `POST /api/auth/reset-password`, `POST /api/auth/verify-email`, `POST /api/auth/resend-verification`; halaman `/lupa-sandi`, `/atur-ulang-sandi`, `/verifikasi-email`; tautan "Lupa kata sandi?" di form masuk. Token acak 256-bit, hanya hash yang disimpan (tabel `EmailToken`), sekali pakai, reset berlaku 30 menit, verifikasi 3 hari. Email dikirim lewat Resend (`RESEND_API_KEY`, `EMAIL_FROM`); tanpa itu, di produksi reset sandi tidak akan terkirim. Banner ajakan verifikasi di dasbor pengguna dan psikolog; antrean admin menandai email psikolog yang belum terverifikasi. Akun Google dan akun uji `@lira.test` dianggap terverifikasi.
    *   **Batas laju bersama antar instance** (tabel `RateLimitBucket`, satu pernyataan atomik `INSERT … ON CONFLICT`) menggantikan penghitung memori per instance yang tidak efektif di Vercel; jatuh ke memori bila tabel belum ada. Login dibatasi per IP dan per email, daftar per IP, chat/ringkasan per **akun** (bukan token dari klien yang bisa diganti), suara publik per IP, dan reset sandi per IP dan email. Pesan krisis tidak pernah dibatasi (pemeriksaan batas dilakukan setelah deteksi krisis).
    *   **Kuota harian**: `AI_DAILY_MESSAGE_LIMIT` (bawaan 80 pesan per akun per 24 jam) melindungi biaya AI; menggantikan `SESSION_MAX_USER_MESSAGES` yang tidak pernah dipakai. Cron pemeliharaan ikut membersihkan penghitung kedaluwarsa. Migrasi aditif: jalankan `pnpm db:push`.
29. **Suara Azure di Beranda & Onboarding (30 November 2026):**
    *   Bug: suara Lira di beranda memakai suara bawaan browser karena `/api/tts` mewajibkan login, sedangkan pengunjung belum masuk (401 → cadangan klien). Kini pengunjung boleh memutar **hanya frasa sapaan tetap** (`src/lib/audio/public-phrases.ts`, dipakai bersama klien dan server) lewat rantai mesin yang sama (Azure dulu), dengan batas laju per IP dan emosi dibatasi. Teks bebas tetap wajib login agar kuota gratis Azure tidak bisa dikuras. Peran apa pun yang sudah masuk (termasuk psikolog yang lamarannya belum disetujui) boleh memutar teks bebas, sebelumnya psikolog tak terverifikasi ikut jatuh ke suara bawaan. Hasil audio disimpan di cache disk sehingga tiap sapaan hanya memakai kuota sekali.
28. **Ringkasan Tidak Bisa Dibuka Sebelum Bercerita (30 November 2026):**
    *   Tombol "Selesai & lihat ringkasan" di ruang cerita tidak lagi membuka lembar ringkasan kosong bila pengguna belum mengirim satu pun pesan. Tombol tampil redup (`aria-disabled`, tetap bisa diketuk supaya bisa menjelaskan) dan, saat diketuk, muncul banner ramah di atas percakapan: "Kamu belum bercerita apa-apa." beserta arahan langkah berikutnya. Teksnya menyesuaikan: belum memilih topik → "Pilih topik dulu…"; sudah memilih topik → "Tulis atau rekam sedikit ceritamu dulu…" dengan tombol **Mulai bercerita** yang memfokuskan kolom ketik. Banner bisa ditutup dan hilang sendiri begitu pesan pertama terkirim.
27. **Onboarding Pengingat WhatsApp Khusus Pasien (28 November 2026):**
    *   Onboarding pengingat WhatsApp (`/notifikasi`) hanya untuk peran Pengguna. Aturannya dipusatkan di `shouldOfferReminderOnboarding` (hanya `STUDENT` yang belum memutuskan), dipakai form login, dan dijaga berlapis: `proxy.ts` mengalihkan peran lain, semua API `/api/reminders/*` hanya menerima `STUDENT`, halaman onboarding mengalihkan peran lain ke dasbornya sendiri, dan cron pengingat melewati tindak lanjut milik akun non-pasien (tidak pernah mengirim WhatsApp ke psikolog atau admin).
26. **Aturan Satu Peran per Akun Google (28 November 2026):**
    *   Pasien dan psikolog adalah akun terpisah. Login Google kini membawa konteks peran halaman asal (`as=user|counselor`) dan server memeriksa akun yang sudah memakai identitas Google itu (lewat `sub` atau email terverifikasi) **sebelum** menautkan atau membuat akun apa pun.
    *   **Lamaran psikolog dengan Google** (`/untuk-psikolog/daftar`): bila akun Google sudah dipakai sebagai **pasien**, ditolak dengan pesan "Akun Google ini sudah dipakai sebagai pengguna (pasien)…" (`google_is_patient`); akun admin ditolak (`google_role_conflict`); akun psikolog yang sudah ada langsung masuk; bila belum ada akun, identitas terverifikasi disimpan di cookie bertanda tangan 15 menit (`jc_google_pending`) dan psikolog melengkapi profil (tanpa email dan kata sandi), lalu akun mitra dibuat berstatus `DIAJUKAN`. Aturan yang sama diperiksa ulang di `POST /api/auth/register-counselor` (`viaGoogle`) agar tidak bisa dilewati.
    *   **Daftar pengguna dengan Google** (`/daftar`): bila email Google sudah terdaftar sebagai psikolog/konselor ditolak (`google_is_counselor`), tidak lagi diam-diam menautkan ke akun psikolog. Halaman **Masuk** tetap netral peran: akun mana pun masuk ke perannya sendiri.
    *   Endpoint baru: `GET / DELETE /api/auth/google/pending` (identitas Google yang menunggu dilengkapi lamaran).

### Catatan Perubahan dari v1.4 ke v1.5
1. **Perluasan Sasaran ke Pengguna Umum Dewasa (18+):** LIRA tidak lagi dibatasi khusus bagi mahasiswa atau lingkungan kampus. Seluruh alur percakapan AI, *check-in* harian, pemicu stres (*Pekerjaan / Studi*, *Tidur*, *Keuangan*, *Relasi*, *Keluarga*), lembar cerita, panduan sesi pertama, dan direktori layanan kini melayani masyarakat umum dewasa usia 18 tahun ke atas di Indonesia.
2. **Peran Konselor sebagai Psikolog & Konselor Profesional secara Umum:** Peran profesional pada *Service Desk* (`/counselor`), alur *handover*, dan direktori layanan mencakup **Psikolog Klinis berlisensi (HIMPSI/SIPP), Konselor Profesional, Psikolog Puskesmas/RS, maupun praktisi mitra** secara umum — bukan hanya dosen BK atau unit BK kampus.
3. **Identitas Resmi LIRA (*A Little Light Along the Way*):** Penyatuan merek, *favicon*, logo navbar, halaman beranda editorial 3D, navigasi langsung per section (`Cara kerja`, `Mengenal LIRA`, `Ekspresi`, `Keamanan`), serta rute dasbor umum `/dasbor` (dengan *redirect* otomatis dari `/mahasiswa` demi kompatibilitas).
4. **Ruang Cerita 2-Kolom Real-Time & Voice Note Kirim Otomatis:** Halaman `/cerita` menyajikan panggung pendamping maskot Lira di kolom kiri yang menyesuaikan ekspresi secara otomatis berdasarkan suasana hati pengguna **setelah pesan dikirim** (*post-submit*), bersebelahan dengan ruang percakapan di kolom kanan yang mendukung rekam suara langsung kirim ala WhatsApp.
5. **Penguatan Stabilitas Neon PostgreSQL:** Penambahan normalisasi *pooler* Neon, mekanisme *retry* otomatis untuk koneksi *idle* yang tertutup, serta sinkronisasi skema tetap kompatibel ke belakang (*backward-compatible*).

*(Ringkasan fondasi v1.4 yang tetap dipertahankan: Arsitektur akun berbasis peran (Mode Tamu dihapus di v1.6), Orkestrasi 4 Agen AI tervalidasi Zod, Lapis 0 Safety Guard deterministik, Human-in-the-Loop Override, serta akun demo multi-peran 1-klik.)*

---

## 1. Ringkasan Produk
**LIRA (A Little Light Along the Way)** adalah platform web pendampingan awal kesehatan mental nonklinis berbasis *Hybrid Dual-Mode* bagi **pengguna umum** yang menjembatani jarak antara kebutuhan didengar secara aman dengan layanan **psikolog klinis dan konselor profesional**.

*   **Sebagai Pintu Depan Publik:** Siapa pun dapat mendaftar cepat (email atau Google, boleh nama samaran) lalu bercerita bersama maskot AI **Lira**, mendapatkan langkah mandiri terkurasi untuk stres ringan, atau menyusun **Lembar Cerita (PDF / WhatsApp)** siap bawa ke psikolog, konselor, klinik, maupun Puskesmas (BPJS) mana pun.
*   **Sebagai Ekosistem Layanan Terintegrasi (Mode Terhubung):** Bagi pengguna yang memilih masuk menggunakan **Akun Terhubung**, sistem bekerja secara proaktif melalui orkestrasi empat agen AI yang terhubung langsung ke **Dasbor Pengguna (`/dasbor`)**, **Dasbor Psikolog & Konselor (`/counselor`)**, dan **Dasbor Admin Layanan (`/admin`)** di bawah pengawasan manusia (*Human-in-the-Loop*).

**Metafora Visual & Identitas:** *Warm Editorial & Soft Neo-Brutalism v2* berpadu dengan maskot **Lira** (*"cahaya kecil di sepanjang jalan"*) — menemani pengguna merapikan perasaan pelan-pelan, lalu melangkah mantap menuju dukungan manusia yang tepat.

| Atribut | Spesifikasi |
| :--- | :--- |
| **Nama Produk** | **LIRA (A Little Light Along the Way)** |
| **Platform** | Web App Responsif (Mobile-First, Next.js 16 App Router) |
| **Target Pengguna** | Pengguna Umum, Psikolog Klinis & Konselor Profesional, Admin Layanan |
| **Sub-Tema & SDG** | Sub-Tema 3: *Smart Lifestyle & Digital Wellbeing* · SDG 3 |
| **Wilayah Data Awal** | Bandung Raya & Layanan Nasional Indonesia |
| **Bahasa** | Bahasa Indonesia |

---

## 2. Masalah, Bukti, dan Lanskap

**Pernyataan Masalah:** Banyak orang dewasa (pekerja, dewasa muda, orang tua, maupun pelajar/mahasiswa) yang mengalami tekanan emosional memilih memendam masalah atau curhat ke AI umum alih-alih menghubungi psikolog klinis atau konselor profesional. Hambatan utamanya meliputi kebingungan memulai percakapan, ketakutan dihakimi, kurangnya informasi alur layanan termasuk BPJS/FKTP, serta keterbatasan sistem pendampingan yang masih reaktif (menunggu kondisi menjadi parah).

**Bukti Empiris:**
*   Akses masyarakat terhadap layanan konseling profesional di Indonesia masih sangat rendah dibandingkan prevalensi keluhan kesehatan mental.
*   Mayoritas generasi muda Indonesia yang pernah bercerita ke AI umum merasa terbantu karena bebas penghakiman, namun mengeluhkan AI umum tidak mampu menjembatani ke tindak lanjut nyata bersama tenaga profesional.
*   Data Kemenkes (Oktober 2026) mencatat 9 dari 10 orang dengan depresi belum terjangkau layanan, sementara layanan krisis nasional (**Healing119.id**) telah diakses 284.916 pengguna dengan antrean tinggi.

**Lanskap Produk Serupa:**

| Produk | Keunggulan yang Ada | Celah yang Diisi LIRA |
| :--- | :--- | :--- |
| **Aika (UGM-AICare)** | Sistem proaktif kampus dengan arsitektur multi-agen, triase keselamatan, dan keterlibatan konselor/admin institusi. | Membuka cakupan untuk **pengguna umum** dan **psikolog/konselor profesional lintas layanan** (bukan khusus satu kampus), menyediakan **Daftar Cepat dengan Nama Samaran**, **Lembar Cerita PDF** portabel lintas faskes, serta **Peta Layanan Netral + Panduan BPJS**. |
| **Batin / Aplikasi Konseling Komersial** | Teman curhat AI, pelacak suasana hati, dan konseling berbayar dengan mitra internal. | Netralitas direktori layanan (tanpa iklan/urutan berbayar), penyusunan lembar persiapan sesi gratis penuh, dan dukungan rujukan faskes publik (Puskesmas/RS BPJS). |
| **Wysa (Global)** | Chatbot CBT, tombol SOS permanen, deteksi krisis. | Konteks bahasa Indonesia alami, panduan rujukan lokal (Puskesmas/BPJS/HIMPSI), maskot reaktif bersuara khas Indonesia, dan alur *handover* terstruktur ke psikolog/konselor. |
| **SATUSEHAT Mobile** | Skrining mandiri menggunakan kuesioner klinis baku. | Pendekatan percakapan reflektif non-intimidatif dan penyusunan narasi cerita pribadi sebelum menemui profesional. |

---

## 3. Ekosistem Pengguna & User Stories

Sistem melayani **tiga peran pengguna** dalam satu ekosistem terpadu:

### A. Pengguna Umum
1. **Privasi Identitas:** Sebagai pengguna yang masih ragu berbagi identitas, saya ingin mendaftar dengan nama samaran dan data seminimal mungkin, serta bisa menghapus akun beserta seluruh datanya kapan saja.
2. **Penjangkauan Proaktif (Mode Terhubung):** Sebagai pengguna yang ingin memantau keseharian emosional, saya ingin melakukan *check-in* cepat 60 detik, mengatur pengingat kalender `.ics`, dan melihat pola stres mingguan saya.
3. **Persiapan Konseling & Multi-Channel Handover:** Sebagai pengguna yang ingin menemui profesional, saya ingin percakapan saya dirangkum menjadi **Lembar Cerita** yang dapat diunduh sebagai PDF, dikirim via WhatsApp, atau langsung dikirim ke antrean **Psikolog / Konselor Profesional** dengan nama samaran.
4. **Kendali Penuh (Override):** Sebagai pengguna, saya ingin dapat mengubah jalur saran AI kapan saja jika merasa perlu langsung menyiapkan cerita untuk profesional.
5. **Akses Darurat:** Sebagai pengguna dalam kondisi krisis, saya ingin tombol *"Butuh bantuan segera?"* selalu tersedia satu klik di setiap layar tanpa perlu login.
5a. **Didengar atau Saran (v1.6):** Sebagai pengguna, saya ingin memilih apakah saya hanya ingin didengar atau butuh saran, agar tanggapan Lira sesuai kebutuhan saya saat itu.
5b. **Rujukan yang Tidak Menyinggung (v1.6):** Sebagai pengguna yang sedang terbebani, saya ingin mendapat ringkasan dan langkah kecil lebih dulu, lalu tawaran ke profesional yang disampaikan dengan halus.
5c. **Memilih Psikolog Sendiri (v1.6):** Sebagai pengguna, saya ingin memilih psikolog/konselor yang cocok dengan topik cerita saya, lengkap dengan alasan kecocokannya, serta memilih sesi daring atau tatap muka.

### B. Psikolog Klinis & Konselor Profesional (Service Desk)
*Mencakup psikolog klinis berlisensi (HIMPSI/SIPP), konselor profesional praktik mandiri/klinik, maupun psikolog faskes mitra — bukan terbatas pada dosen BK kampus.*
6. **Prioritas Triase:** Sebagai psikolog atau konselor profesional, saya ingin melihat daftar tiket masuk yang sudah diurutkan otomatis berdasarkan tingkat urgensi keselamatan agar kasus krisis tertangani lebih dulu.
7. **Ringkasan Siap Baca:** Sebagai psikolog atau konselor, saya ingin membaca *Lembar Cerita* terstruktur (perasaan, durasi, pemicu, skala gangguan, upaya yang sudah dicoba, dan pertanyaan klien) daripada menyaring log obrolan mentah panjang (log mentah hanya tampil jika diizinkan eksplisit oleh pengguna).
8. **Human-in-the-Loop Override:** Sebagai tenaga profesional, saya memegang otoritas klinis/profesional penuh untuk mengoreksi tingkat triase AI, menambahkan catatan tindak lanjut serta jadwal sesi (daring maupun tatap muka), dan memperbarui status penanganan tiket.
8a. **Tiket untuk Saya (v1.6):** Sebagai psikolog/konselor, saya ingin melihat tiket yang ditujukan langsung kepada saya, menjadwalkan sesi daring/tatap muka, atau melepasnya ke antrean umum bila saya tidak bisa menangani.

### C. Admin Pengelola Layanan (Policy & Insights Manager)
9. **Analitik Agregat Anonim:** Sebagai admin layanan, saya ingin melihat tren pemicu stres pengguna dan distribusi triase secara agregat anonim (tanpa akses sedikit pun ke isi cerita atau identitas individu) guna mengevaluasi kesiapan layanan.
10. **Manajemen Kebijakan & Direktori:** Sebagai admin layanan, saya ingin memperbarui versi berkas kebijakan kata kunci krisis (hasil tinjauan psikolog/konselor profesional), pustaka langkah mandiri, dan verifikasi berkala direktori layanan rujukan.

---

## 4. Tujuan, Non-Tujuan, dan Prinsip

**Tujuan MVP:**
*   Menjalankan semua alur dengan akun bersesi dan pemisahan hak akses (*Role-Based Access Control*) untuk Pengguna, Psikolog/Konselor, dan Admin.
*   Menghasilkan **Lembar Cerita** terstruktur dalam waktu kurang dari 5 menit untuk memudahkan sesi pertama bersama psikolog atau konselor profesional.
*   Mencapai *False Negative Rate (FNR)* sebesar **0%** pada skenario krisis akut saat pengujian.
*   Menutup setiap percakapan dengan ringkasan yang sesuai kebutuhan pengguna (didengar/saran) dan, bila perlu, rujukan profesional yang disampaikan dengan halus (v1.6).

**Non-Tujuan:**
*   Diagnosis klinis atau peresepan obat/suplemen oleh AI.
*   Tes/assessment kesehatan mental berbasis skor (mis. PHQ-9/GAD-7) oleh AI. Psikolog umumnya menyelenggarakan asesmen sendiri, jadi LIRA hanya memakai evaluasi non-diagnostik berbasis gangguan fungsi dan durasi (v1.6).
*   Fitur *video call* / *telemedicine* internal (komunikasi sesi konseling lanjutan diserahkan kepada psikolog/konselor melalui kanal pilihan seperti tatap muka, WhatsApp, atau platform pertemuan profesional).
*   Forum diskusi publik antar-pengguna (menghindari risiko penularan emosi negatif dan beban moderasi).

**Prinsip Produk:**
1. **Keselamatan di Atas Segalanya:** Deteksi krisis deterministik (Lapis 0) selalu mendahului pemrosesan AI.
2. **Manusia Pemegang Keputusan Akhir:** AI hanya membantu merapikan dan menyaring awal; pengguna serta psikolog/konselor profesional memegang keputusan akhir.
3. **Privasi Berlapis:** Pengguna memilih sendiri tingkat keterbukaan datanya (nama samaran, data akun minimum, serta izin eksplisit untuk log obrolan mentah).
4. **Transparansi Batas:** Aplikasi selalu menegaskan bahwa Lira adalah AI pendengar dan perapi cerita, bukan psikolog, konselor, atau dokter.

---

## 5. Cakupan MVP dan Penundaan

| Prioritas | Fitur & Modul |
| :--- | :--- |
| **P0 (Wajib — Selesai sebelum 6 Desember)** | • **F1:** Landing Page Editorial LIRA, Onboarding, Persetujuan Data, & Masuk/Daftar<br>• **F2:** Ruang Cerita 2-Kolom Real-Time (Maskot Lira reaktif otomatis pasca-kirim + Orkestrasi Check-in & Safety Agent + pilihan Didengar/Saran + kartu pengetahuan domain)<br>• **F3:** Ringkasan Akhir Lira + Langkah Mandiri Terkurasi + Latihan Napas Kotak 4-4-4-4 + Rujukan Halus<br>• **F4:** Siapkan Ceritamu (Ekstraksi JSON, Layar Review/Edit, Ekspor PDF, Handover WhatsApp, & Kirim ke Psikolog/Konselor pilihan dengan mode daring/tatap muka)<br>• **F5:** Peta Layanan Netral (Bandung Raya & Nasional) + Panduan Sesi Pertama & Alur BPJS<br>• **F6:** Tombol "Butuh bantuan segera?" Statis di Seluruh Halaman (Healing119 & 112)<br>• **F7:** Dasbor Pengguna (`/dasbor`, Check-in Proaktif 60 Detik, Ringkasan Pola Mingguan, & Status Tiket)<br>• **F8:** Dasbor Psikolog & Konselor (`/counselor`, *Service Desk*, Antrean Triase Prioritas, tiket yang ditujukan langsung, penjadwalan daring/tatap muka, *Human Override*, Status Tiket)<br>• **F9:** Dasbor Admin Layanan (`/admin`, Analitik Agregat Anonim, Manajemen Berkas Kebijakan & Direktori)<br>• **F10:** Halaman Tentang, Galeri Ekspresi Lira, Berkas Kebijakan Berversi, & Tombol Hapus Data |
| **P1 (Sudah Terimplementasi)** | • Input Pesan Suara (*Voice Note* 100% lokal di browser dengan kirim otomatis saat selesai rekam)<br>• Mesin Suara Khas Lira (`/api/tts` + Web Audio DSP) & Animated Splash Screen<br>• Animasi Panduan Pernapasan Interaktif 4-4-4-4 (CSS)<br>• Ekspor Pengingat Jadwal Check-in ke Kalender (`.ics` RFC 5545) |
| **Ditunda (Arah Lanjutan)** | • Verifikasi lisensi STR/SIPP otomatis bagi pendaftaran mandiri psikolog klinis mitra<br>• Pengelolaan profil psikolog lewat dasbor admin (sementara lewat berkas `src/data/counselors.json`)<br>• Kalender ketersediaan & pemesanan slot sesi otomatis<br>• Peta interaktif berbasis MapLibre/Google Maps cakupan seluruh provinsi Indonesia<br>• Notifikasi pengingat *opt-in* berbasis WhatsApp/Email |

---

## 6. Spesifikasi Fitur Lengkap

### F1. Beranda Editorial, Onboarding, Persetujuan, & Pemilihan Mode (P0)
*   Beranda interaktif menampilkan narasi cara kerja LIRA, pengenalan maskot 3D, galeri ekspresi, prinsip keamanan, dan bagian persetujuan (`#mulai-sesi`).
*   Menjelaskan fungsi aplikasi, batasan (bukan diagnosis/terapis), dan kotak centang persetujuan eksplisit (tidak tercentang bawaan). Tidak ada batasan usia (v1.6).
*   **Masuk & Daftar (v1.6, tanpa Mode Tamu):**
    *   *Daftar* (`/daftar`): nama panggilan (boleh samaran), email, kata sandi ≥ 8 karakter, centang persetujuan data. Bisa juga **Daftar dengan Google** setelah persetujuan dicentang.
    *   *Masuk* (`/masuk`): email + kata sandi atau **Masuk dengan Google**. Setelah masuk, pengguna diarahkan sesuai peran (`/cerita`, `/counselor`, `/admin`) atau ke halaman tujuan (`?next=`).
    *   *Psikolog/konselor:* melamar lewat `/untuk-psikolog` lalu diverifikasi admin (§0 butir 25); akun admin dibuat lewat seed.
    *   *Akun demo juri (dimatikan, 27 November 2026):* kartu **Coba akun demo** di beranda dan tombol "Masuk Akun Demo" di dasbor dihapus. Login demo 1-klik kini **nonaktif secara bawaan** di server (aktif hanya bila `DEMO_LOGIN_ENABLED=true`) dan API sesi tidak lagi menampilkan daftar akun demo maupun kata sandinya. Akun seed tetap bisa masuk lewat email + kata sandi.

### F2. Ruang Cerita Real-Time 2-Kolom & Percakapan Terpandu (P0)
*   **Simpan Otomatis (§0 butir 23):** Percakapan tersimpan otomatis dan terenkripsi di akun; daftar riwayatnya ada di dasbor (F7), bukan di halaman ini. Halaman ini membuka percakapan lama lewat `?riwayat=<id>` dan cerita kosong lewat `?baru=1`.
*   **Tata Letak 2-Kolom:** Kolom kiri menampilkan panggung **Lira Live Stage** (maskot animasi reaktif, spektrum gelombang suara, status aktivitas, kontrol suara & jeda animasi); kolom kanan menampilkan ruang percakapan terpandu.
*   **Sinkronisasi Mood Otomatis Pasca-Kirim:** Ekspresi dan aura warna Lira menyesuaikan otomatis mengikuti perasaan pengguna dari pesan yang sudah dikirim (*submitted*), tidak berubah prematur saat pengguna baru mengetik draf.
*   **Alur Pertanyaan Terstruktur:** Lira menggali secara hangat (3–5 pertanyaan reflektif): situasi/pemicu, perasaan emosional/fisik, durasi, tingkat gangguan aktivitas harian (*bekerja, belajar, tidur, atau makan*, skala 1–5), dan hal yang sudah dicoba.
*   **Kebebasan Bercerita & Voice Note Kirim Otomatis:** Tanpa batas kaku jumlah pesan; mendukung rekam suara lokal di browser yang langsung mengirim pesan saat tombol selesai ditekan (seperti WhatsApp).
*   **Pilih Topik Cerita (v1.6):** Langkah pertama di `/cerita` adalah memilih **1–2 topik** sebelum kolom chat muncul. Urutan topik mengikuti topik curhat yang paling sering muncul: riset DiRI pada Gen Z Indonesia (pendidikan, percintaan, masa depan, kesehatan, keluarga), faktor relasi teman sebaya & keluarga pada I-NAMHS, dan alasan umum orang mencari konseling.

    | Urutan | Topik | Contoh |
    | :--- | :--- | :--- |
    | 1 | Percintaan | Pacaran, putus, gebetan, *situationship*, susah *move on* |
    | 2 | Keluarga | Orang tua, saudara, dibanding-bandingkan |
    | 3 | Kuliah / sekolah | Tugas, skripsi, nilai, ujian |
    | 4 | Pekerjaan | Atasan, lembur, *burnout*, cari kerja |
    | 5 | Masa depan | *Quarter-life crisis*, bingung arah hidup |
    | 6 | Diri sendiri | *Insecure*, *overthinking*, minder |
    | 7 | Pertemanan & kesepian | Dijauhi, merantau, dirundung |
    | 8 | Keuangan | Utang, pinjol, cicilan |
    | 9 | Kesehatan | Sakit, susah tidur, cemas soal kesehatan |
    | 10 | Pernikahan & rumah tangga | Pasangan, mertua, persiapan nikah |
    | 11 | Mengasuh anak | Capek mengurus anak, peran baru |
    | 12 | Kehilangan & duka | Ditinggal orang tersayang, keguguran |
    | 13 | Lainnya / campur aduk | Belum tahu atau banyak hal sekaligus |

    *   Setelah topik dipilih, Lira langsung membuka percakapan dengan kalimat pembuka sesuai topik (statis, tanpa menunggu AI).
    *   Topik bisa diubah dari header ruang cerita. Topik juga dipakai untuk kartu pengetahuan domain dan pencocokan psikolog.
    *   **Isi cerita lebih diutamakan daripada topik pilihan (v1.6):** topik pilihan hanya titik mulai.
        *   Domain ditentukan dengan urutan prioritas: pesan terakhir → seluruh cerita → topik pilihan. Topik pilihan hanya dipakai bila cerita belum menyebut domain apa pun.
        *   Urutan yang sama dipakai untuk kartu pengetahuan, ringkasan akhir, dan pencocokan psikolog.
        *   Lira diminta menanggapi isi pesan terakhir dan tidak menebak siapa "dia". Bila ceritanya jelas berbeda dari topik, prompt melarang Lira menyeret pengguna kembali ke topik awal.
        *   Di UI muncul saran yang tidak menghalangi, misalnya *"Kayaknya kamu lagi cerita soal Percintaan, bukan Keluarga"*, dengan tombol **Ganti ke Percintaan** / **Biarkan**.
*   **Gaya Bahasa Natural & Gen Z (v1.6):** Lira meniru gaya bicara pengguna: santai bila pengguna santai, rapi bila pengguna formal. Lira memahami bahasa gaul (gabut, mager, baper, gamon, ghosting, *situationship*, *red flag*, *overthinking*, *insecure*, *burnout*, sambat, *spill*, dll.) dan memakainya secukupnya. Lira menghindari tanda khas AI: tidak memakai daftar/markdown, tidak mengulang kalimat pengguna kata per kata, memvariasikan pembuka, kalimatnya pendek seperti chat, dan menulis kata secara utuh (tanpa "yg/gpp/bgt"). Temperatur model dinaikkan ke 0,7 agar balasan lebih bervariasi.
*   **Pilihan Kebutuhan (v1.6):** Setelah pengguna bercerita sekali, muncul pilihan *Didengar saja · Butuh saran · Belum tahu* yang bisa diubah kapan saja dari header ruang cerita. Pilihan pengguna selalu mengalahkan tebakan AI.
    *   *Didengar:* Lira hanya memantulkan dan memvalidasi, tanpa saran kecuali diminta.
    *   *Butuh saran:* Lira tetap memvalidasi dulu, lalu membantu memilah masalah. Langkah lengkap dirangkum di akhir dari pustaka terkurasi.
*   **Pengetahuan Domain (v1.6):** Domain kehidupan (pekerjaan, keuangan, pernikahan, relasi romantis, keluarga, pengasuhan, studi, duka, pertemanan, diri sendiri, masa depan, kesehatan) dideteksi dari kata kunci. Kartu pengetahuan terkurasi (`src/data/domain-knowledge.json`) disisipkan ke prompt sebagai panduan cara mendengar (hal yang digali, hal yang dihindari, catatan kultural), bukan materi diagnosis.
*   **Sinyal Kekerasan (v1.6):** Frasa KDRT, kekerasan seksual, atau ancaman memunculkan kartu keselamatan statis (112 + UPTD PPA dari direktori terverifikasi), membuat Lira menanyakan keamanan pengguna, dan menaikkan level minimal ke dukungan profesional.
*   **Rujukan Tidak di Tengah Percakapan (v1.6):** Lira tidak menyarankan psikolog di tengah percakapan kecuali diminta pengguna atau ada tanda bahaya.
*   **Label Permanen:** *"AI pendengar, bukan konselor atau dokter."*

### F3. Ringkasan Akhir, Langkah Mandiri Terkurasi, & Rujukan Halus (P0)
*   **Ringkasan dari Lira (v1.6):** Setiap sesi yang diakhiri menampilkan poin pembahasan (dengan kata-kata pengguna), validasi hangat, dan topik yang terdeteksi. Tidak ada label jenis stres, skor, atau istilah klinis.
*   **Langkah Mandiri:** *Handover Agent* memilih maksimal 3 intervensi dari **Pustaka Terkurasi** (bukan karangan bebas AI) untuk semua level kecuali krisis. Strateginya disesuaikan kebutuhan: mode saran mengutamakan penyelesaian masalah dan *reappraisal*; mode didengar mengutamakan penerimaan, dukungan sosial, dan regulasi tubuh.
*   **Pustaka (10 langkah, draf tinjauan psikolog):**

    | Keluarga strategi | Langkah |
    | :--- | :--- |
    | Regulasi tubuh | Pernapasan Kotak 4-4-4, *Cyclic Sighing*, Peregangan Leher & Bahu, Jeda Visual 20-20-20 |
    | Penyelesaian masalah | Pomodoro 25/5, Menulis Tiga Prioritas Hari Ini |
    | *Reappraisal* | Cek Pikiran dengan 3 Pertanyaan |
    | Penerimaan | Grounding 5-4-3-2-1, Menulis Bebas 10 Menit |
    | Dukungan sosial | Kirim Satu Pesan ke Orang Tepercaya |
*   **Rujukan Halus (v1.6):** Untuk level dukungan profesional (termasuk semua distress), rujukan ditempatkan **paling akhir**, setelah ringkasan dan coping: *"Kamu tidak harus memikul ini sendirian… Kamu yang memutuskan kapan dan dengan siapa."* Tidak memakai kalimat "kamu butuh penanganan".
*   Dilengkapi tombol **Override:** *"Siapkan cerita untuk konselor / psikolog"* kapan pun pengguna merasa butuh bantuan profesional.

### F4. Siapkan Ceritamu & Multi-Channel Handover (P0)
*   Aktif jika hasil klasifikasi adalah **Perlu Dukungan Profesional** atau pengguna memilih *override*.
*   **Ekstraksi Terstruktur:** AI merangkum percakapan ke format JSON tervalidasi Zod tanpa mengarang informasi yang tidak disebutkan pengguna.
*   **Layar Review Cerita:** Pengguna dapat menyunting seluruh teks, mengatur skala gangguan (1–5), dan memilih bagian mana yang disertakan (*toggle*).
*   **Tiga Opsi Handover:**
    1. **Unduh PDF:** Dihasilkan 100% di browser (`jspdf`) untuk dibawa ke psikolog klinis, konselor, klinik, atau Puskesmas BPJS mana pun.
    2. **Kirim via WhatsApp:** Membuka tautan `wa.me` ke layanan pilihan dengan draf pesan pembuka siap kirim untuk umum.
    3. **Kirim ke Psikolog / Konselor Pilihan (v1.6):** Pengguna memilih mode **daring** (lanjut via WhatsApp praktik setelah dijadwalkan) atau **tatap muka**, lalu memilih psikolog/konselor dari rekomendasi atau **antrean umum**. Tersedia opsi nama samaran dan persetujuan eksplisit untuk melampirkan log obrolan mentah. Hanya bagian Lembar Cerita yang diaktifkan yang ikut terkirim. Tamu otomatis dibuatkan akun anonim pribadi yang terisolasi.
*   **Rekomendasi Berbasis Aturan (v1.6):** Rekomendasi tidak dipilih AI dan tidak berbayar. Skornya: keahlian sesuai topik (+3 per topik), mode tersedia (+2), biaya sesuai (+1); hasil seri diurutkan menurut nama. Alasan selalu ditampilkan (*"Cocok karena: …"*).

### F5. Peta Layanan Netral & Panduan BPJS (P0)
*   Direktori kartu layanan kesehatan mental di **Bandung Raya & Nasional** (Layanan Konseling & Psikolog Klinis Mitra, Puskesmas FKTP BPJS, Poli Kesehatan Jiwa RSUD/RSJ/RSHS, Layanan Pemerintah Gratis, Biro Psikologi berizin HIMPSI, dan Layanan Krisis 24 Jam).
*   Filter berdasarkan: Jenis Kebutuhan, Biaya (Gratis, BPJS, Berbayar), dan Mode (Daring/Tatap Muka).
*   Dilengkapi panduan statis: *"Apa yang terjadi di sesi pertama bersama konselor atau psikolog?"* dan *"Panduan Alur BPJS Kesehatan ke Layanan Psikolog melalui FKTP"*.

### F6. Butuh Bantuan Segera? — Lapisan Keselamatan (P0)
*   Tombol pill peach (*Warm Peach*) selalu terlihat di header di seluruh halaman.
*   Menampilkan kontak darurat **Healing119 (Telepon 119 ext. 8 & healing119.id)** serta panggilan darurat **112**.
*   Bekerja 100% statis di sisi klien sehingga tetap dapat diakses meski server atau API AI terputus.

### F7. Dasbor Pengguna (`/dasbor`) — Penjangkauan Proaktif & Pola Mingguan (P0 — Mode Terhubung)
*   **Riwayat Chat dengan Lira (§0 butir 23):** Bagian di bawah "Cerita yang kamu kirim" berisi percakapan tersimpan (terenkripsi), dikelompokkan menurut waktu, dengan aksi Lanjutkan, Ubah judul, Hapus, dan tombol Cerita baru.
*   **Check-in Harian 60 Detik:** Input cepat suasana hati (1–5), tingkat energi (1–5), tag pemicu umum (**Pekerjaan / Studi**, **Tidur**, **Keuangan**, **Relasi**, **Keluarga**), serta catatan opsional.
*   **Pengingat Proaktif (`.ics`):** Pengguna memilih hari & jam mingguan lalu mengunduh file kalender standar RFC 5545.
*   **Ringkasan Pola Mingguan (*Pattern Agent*):** Grafik tren 7 check-in terakhir dan narasi deskriptif non-klinis, serta pemantauan status tiket pengajuan ke Psikolog / Konselor.
*   **Status Penanganan (v1.6):** Kartu tiket menampilkan siapa yang menangani (dengan lencana *Profil simulasi* atau *SIPP*), mode, jadwal, lokasi/catatan, serta tombol **WhatsApp praktik** untuk sesi daring yang sudah dijadwalkan.

### F8. Dasbor Psikolog & Konselor (`/counselor`) — Service Desk & Human-in-the-Loop (P0)
*   Ditujukan bagi **Psikolog Klinis & Konselor Profesional** secara umum.
*   **Antrean Triase Terurut:** Menampilkan daftar tiket pengguna yang masuk, diurutkan otomatis berdasarkan urgensi (*Krisis Akut* $\rightarrow$ *Perlu Dukungan Profesional* $\rightarrow$ *Ringan*).
*   **Visibilitas Tiket (v1.6):** Psikolog melihat tiket yang ditujukan ke profilnya, tiket antrean umum, dan tiket untuk profil yang belum punya akun. **Semua tiket KRISIS tampil untuk semua psikolog/konselor** karena krisis tidak boleh menunggu psikolog pilihan. Tersedia saringan *Semua · Ditujukan untukku · Antrean umum*.
*   **Tampilan Lembar Cerita:** Psikolog/konselor membaca ringkasan terstruktur hasil kurasi pengguna (log obrolan mentah hanya muncul bila pengguna mencentang izin eksplisit).
*   **Aksi Profesional:**
    *   *Override Level Triase:* Menyesuaikan klasifikasi AI berdasarkan penilaian profesional manusia.
    *   *Manajemen Status Tiket:* Memperbarui status (`BARU`, `DITINJAU`, `DIJADWALKAN`, `SELESAI`) serta menulis catatan tindak lanjut.
    *   *Penjadwalan (v1.6):* Mengisi tanggal/jam sesi dan lokasi tatap muka atau catatan sesi daring. Mengisi jadwal otomatis mengubah status menjadi `DIJADWALKAN`.
    *   *Lepaskan ke Antrean Umum (v1.6):* Bila tidak bisa menangani, psikolog melepas tiket agar psikolog lain dapat mengambilnya.

### F9. Dasbor Admin Layanan (`/admin`) — Insights & Manajemen Kebijakan (P0)
*   **Analitik Agregat Anonim:** Grafik distribusi level triase, tren pemicu stres pengguna, dan tingkat penyelesaian tindak lanjut (100% agregat anonim tanpa akses ke cerita maupun identitas individu).
*   **Editor Berkas Kebijakan Berversi:** Memperbarui kata kunci krisis eksplisit/ambigu (tersinkronisasi langsung ke Lapis 0) dan pustaka langkah mandiri beserta nama psikolog/konselor peninjau.
*   **Manajemen Direktori Layanan:** Menambah layanan rujukan baru dan memperbarui tanggal verifikasi entri agar selalu segar ($\le 90$ hari).

### F10. Halaman Tentang, Berkas Kebijakan, & Privasi (P0)
*   Menjelaskan filosofi Lira, peran & batasan AI, data apa saja yang disimpan akun, serta tombol **"Hapus Semua Data"** (*Right to Erasure* sesuai UU PDP).

---

## 7. Arsitektur Multi-Agen & Desain Keselamatan

Sistem menggunakan pola **Structured Multi-Agent Orchestration** di mana setiap agen memiliki tanggung jawab tunggal (*Single Responsibility*), berjalan terkoordinasi dalam pipeline API, dan divalidasi dengan skema **Zod**.

```text
[Input Pesan Pengguna (Teks / Transkrip Voice Note Lokal)]
         │
         ▼
┌────────────────────────────────────────────────────────┐
│ LAPIS 0: Deterministic Safety Guard (Regex & Keyword)  │
│ - Kata Kunci Eksplisit ──> Layar Darurat F6 (Instan)   │
│ - Kata Kunci Ambigu    ──> Flag Peringatan Lembut      │
└────────┬───────────────────────────────────────────────┘
         │ (Aman / Ambigu)
         ▼
┌────────────────────────────────────────────────────────┐
│ ORKESTRASI AGEN AI (Hermes / OpenAI-Compatible API)    │
│                                                        │
│ 1. Check-in & Outreach Agent (Persona: Lira)           │
│    └─ Memandu percakapan reflektif & menggali konteks  │
│                                                        │
│ 2. Safety & Triage Agent                               │
│    └─ Mengevaluasi durasi & skala gangguan (Rule + AI) │
│    └─ Hanya boleh menaikkan level, dilarang menurunkan │
│                                                        │
│ 3. Handover & Care Agent                               │
│    └─ Ringan ──> Pilih maks. 3 Langkah Mandiri         │
│    └─ Berat  ──> Ekstrak JSON Lembar Cerita & Rujukan  │
│                                                        │
│ 4. Pattern & Insights Agent (Async / Mode Terhubung)   │
│    └─ Memperbarui tren mingguan & metrik agregat anonim│
└────────────────────────────────────────────────────────┘
```

### Aturan Rubrik Klasifikasi (Draf untuk Tinjauan Psikolog Klinis & Konselor Profesional)
*   **Ringan:** Skala gangguan 1–3, durasi $< 2$ minggu, tidak ada sinyal bahaya, dan pengguna tidak meminta rujukan profesional.
*   **Perlu Dukungan Profesional:** Skala gangguan 4–5, atau durasi $\ge 2$ minggu dengan gangguan $\ge 3$, atau pengguna secara eksplisit menyatakan ingin berbicara dengan psikolog atau konselor.
*   **Krisis Akut:** Terdeteksi sinyal eksplisit menyakiti diri atau bunuh diri. Langsung memicu panel darurat penuh tanpa menunggu pembuatan PDF.

### Sumbu Kedua: Eustress vs. Distress & Kebutuhan (v1.6)
*   **Eustress:** tekanan terasa sebagai tantangan yang masih bisa dihadapi (bersemangat, bermakna). **Distress:** tekanan terasa membebani/mengancam (sedih, cemas, takut, putus asa, kewalahan). Label ini internal dan tidak pernah ditampilkan ke pengguna.

| | Gangguan rendah & singkat | Gangguan ≥ 4 atau ≥ 2 minggu | Sinyal krisis |
| :--- | :--- | :--- | :--- |
| **Eustress** | Ringkasan + coping (Ringan) | Ringkasan + coping + rujukan halus | Layar darurat F6 |
| **Distress** | Ringkasan + coping + **rujukan halus** (keputusan tim: semua distress) | Ringkasan + coping + rujukan halus | Layar darurat F6 |

*   Aturan penggabungan: distress dan sinyal kekerasan menaikkan level minimal ke *Perlu Dukungan Profesional*. Eustress **tidak pernah menurunkan** level. Langkah mandiri tidak diberikan pada krisis.
*   Evaluasi akhir dijalankan sebagai **3 panggilan LLM paralel** yang ringkas (klasifikasi inti, ringkasan, dan penutup berisi kesimpulan) karena gateway memotong respons yang panjang. Domain dihitung secara deterministik.

### Respons Berbasis Riset untuk Eustress vs Distress (v1.6)
| | Eustress (tantangan) | Distress (membebani) |
| :--- | :--- | :--- |
| **Selama percakapan** | Menguatkan rasa mampu, membingkai deg-degan sebagai tanda tubuh siap, menggali tujuan & sumber daya | Rasa aman & validasi dulu, memperlambat tempo, tanpa solusi atau *positive reframing* yang terburu-buru, tanpa rujukan di tengah percakapan |
| **Kesimpulan akhir** | Tantangan yang dihadapi + satu kekuatan yang terlihat | Beban yang dirasakan + pengakuan atas usahanya bertahan; **dilarang menyebut psikolog** (kesimpulan yang menyelipkan rujukan dibuang otomatis) |
| **Coping (maks. 3, terkurasi)** | Ubah Tegang Jadi Tenaga (*arousal reappraisal*, Jamieson), Pomodoro / Tiga Prioritas, Jeda Pemulihan 15 Menit, Rayakan Kemajuan Kecil | Cyclic Sighing, Grounding 5-4-3-2-1, Jeda Welas Diri (*self-compassion break*, Neff), Kirim Pesan ke Orang Tepercaya |
| **Rujukan** | Tidak ada pada level ringan. Bila gangguan tinggi/lama: "jaga ritme supaya semangatnya nggak habis" | Selalu ada, **di bagian paling akhir**, dengan pola *Motivational Interviewing* |

*   **Penyaring deterministik:** setiap langkah coping diberi label `cocokUntukStres` (`eustress` / `distress` / `semua`). Langkah bernada "semangat tantangan" tidak pernah diberikan untuk distress, begitu pula sebaliknya. Bila pilihan AI kurang dari 2, sistem melengkapi dengan langkah bawaan sesuai jenis tekanan.
*   **Pola rujukan halus (*Motivational Interviewing*, *elicit–provide–elicit*):**
    1. Minta izin: *"Boleh aku kasih satu saran lagi?"*
    2. Beri informasi yang menormalkan tanpa label, menyesuaikan durasi: *"Ngobrol dengan psikolog bukan berarti kamu lemah… supaya ada yang ikut memikul."*
    3. Kembalikan keputusan ke pengguna: *"Gimana menurutmu?"* dengan tombol **Boleh, siapkan ceritaku** / **Nanti dulu**. Jika memilih "Nanti dulu", Lira menutup dengan *"Oke, nggak apa-apa…"* dan tombolnya tetap tersedia.
*   **Rujukan riset:** Crum, Salovey & Achor (2013) tentang *stress mindset*; Jamieson et al. tentang *arousal reappraisal* (model *challenge vs threat*); Neff tentang *self-compassion break*; pola *elicit–provide–elicit* dan meminta izin dalam *Motivational Interviewing*.

---

## 8. User Flow Detail (Dual-Mode)

1. **Pintu Masuk:** Pengguna membaca ringkasan cara kerja & privasi di beranda, lalu **Daftar** (email atau Google, dengan persetujuan data) atau **Masuk**. Halaman yang dilindungi mengarahkan pengguna yang belum masuk ke `/masuk?next=…`.
2. **Sesi Interaksi:**
   * *Pengguna:* Langsung ke ruang cerita 2-kolom (`/cerita`) bersama Lira, atau ke Dasbor Pengguna (`/dasbor`).
   * *Dasbor Pengguna:* Masuk ke Dasbor Pengguna (`/dasbor`) untuk melakukan *Check-in 60 Detik*, mengunduh pengingat `.ics`, atau memulai ruang cerita.
3. **Pilih Topik & Percakapan Reflektif:** Pengguna memilih 1–2 topik cerita, lalu Lira membuka percakapan sesuai topik. Lira menggali perasaan, pemicu, durasi, dan skala gangguan aktivitas harian sementara *Safety Guard* memantau setiap pesan. Setelah pesan pertama, pengguna memilih **Didengar saja** atau **Butuh saran**. Ekspresi Lira di sisi kiri menyesuaikan suasana hati pengguna secara otomatis setelah pesan dikirim.
4. **Penentuan Jalur & Override:** Sistem menampilkan rekomendasi (Ringan / Profesional / Krisis). Pengguna dapat berpindah ke jalur persiapan cerita profesional kapan saja.
5. **Tindak Lanjut & Handover:**
   * *Jalur Ringan:* Menjalankan latihan napas 4-4-4-4 dan maksimal 3 *Langkah Mandiri* terkurasi.
   * *Jalur Profesional (termasuk semua distress):* Membaca ringkasan dan coping, lalu rujukan halus di akhir. Menyunting *Lembar Cerita*, lalu memilih **Unduh PDF**, **Kirim via WhatsApp**, atau **Kirim ke Psikolog / Konselor pilihan** (mode daring/tatap muka).
6. **Penanganan Profesional (Mode Terhubung):** Psikolog/konselor membuka `/counselor`, melihat tiket yang ditujukan kepadanya (plus antrean umum dan semua krisis), memvalidasi atau melakukan *override* level AI, lalu menjadwalkan sesi. Daring: pengguna menghubungi WhatsApp praktik dari Dasbor Pengguna. Tatap muka: lokasi dan waktu tampil di Dasbor Pengguna.

---

## 9. Arsitektur Teknis & Skema Database

### 9.1 Tech Stack
*   **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 (komponen kustom Warm Editorial & Soft Neo-Brutalism v2).
*   **State Management:** Zustand (menyimpan sesi percakapan aktif di memori tab; akun & tiket di server).
*   **Backend & Auth:** Next.js API Routes, Cookie HTTP-Only + hashing `scrypt` dengan RBAC (`STUDENT` untuk Pengguna Umum, `COUNSELOR` untuk Psikolog/Konselor Profesional, `ADMIN` untuk Admin Layanan).
*   **Database & ORM:** Neon PostgreSQL + Prisma ORM v6 (dengan pooler & *auto-retry* koneksi, hanya diakses pada *Mode Terhubung*).
*   **AI & Suara:** Endpoint kompatibel OpenAI (Hermes Agent / LLM Router) dengan validasi **Zod v4**, ditambah TTS server-side (`/api/tts`) + Web Audio DSP untuk suara khas Lira serta rekaman *Voice Note* 100% lokal di browser.
*   **Fallback Model AI (v1.6):** `src/lib/ai/llm-routing.ts` dan `src/lib/ai/hermes.ts`.
    *   **Urutan percobaan:** model utama `HERMES_MODEL` (via Hermes), lalu `LLM_FALLBACK_MODELS` lewat `LLM_FALLBACK_BASE_URL`. Model cadangan diarahkan langsung ke 9Router agar tidak terkena retry Hermes yang bisa sampai 5 menit.
    *   **Kapan pindah model:**
        *   Chat: bila kata pertama tidak datang dalam 12 detik (`LLM_FIRST_TOKEN_TIMEOUT_MS`), atau model menjawab error. Setelah teks mulai mengalir, model tidak diganti.
        *   Ringkasan/klasifikasi: bila satu percobaan melebihi 14 detik (`LLM_JSON_TIMEOUT_MS`), atau model menjawab 429/404/410/5xx.
        *   Anggaran total 27 detik, di bawah batas route 30 detik.
    *   **Masa istirahat model** (*cooldown*): 429 kuota → 5 menit; 404/410 model hilang → 10 menit; 401/403 → 10 menit; macet/timeout/5xx → 2 menit. Selama istirahat, model dilewati tanpa menunggu.
    *   **Konfigurasi aktif (24 Nov 2026):**
        *   Route Hermes `jembatan-curhat` → `hermes-combo` (9Router).
        *   Cadangan LIRA langsung lewat 9Router: `groq/openai/gpt-oss-120b` (~1,3 dtk) → `gemini/gemini-3.6-flash` (~3,8 dtk) → `gemini/gemini-2.5-flash` (~6,8 dtk) → `hermes-combo` → `cf/@cf/meta/llama-3.1-8b-instruct-fp8-fast`.
        *   Model yang perlu dibersihkan dari `hermes-combo` karena gagal saat diuji: `gemini-3-flash-preview` dan `gemini-3.8-flash` (*overloaded*), `groq/qwen/qwen3-32b` (ID tidak ada), `nvidia/deepseek-v4-pro` (410).
*   **Client Utilities:** `jspdf` (generasi PDF A4 di browser), generator `.ics` murni (RFC 5545).

### 9.2 Skema Database (Khusus Mode Terhubung)

> **Catatan Kompatibilitas Skema:** Identifier internal Prisma seperti enum `Role.STUDENT` serta kolom `studentId`/`studentAlias`/`studentFaculty` dipertahankan untuk menjaga kompatibilitas migrasi database produksi yang sudah berjalan, namun secara semantik dan antarmuka merepresentasikan **Pengguna Umum** dan **Psikolog/Konselor Profesional**.

```prisma
enum Role {
  STUDENT    // Pengguna Umum
  COUNSELOR  // Psikolog Klinis & Konselor Profesional
  ADMIN      // Admin Pengelola Layanan
}

enum TriageLevel {
  RINGAN
  PROFESIONAL
  KRISIS
}

enum TicketStatus {
  BARU
  DITINJAU
  DIJADWALKAN
  SELESAI
}

model User {
  id            String        @id @default(cuid())
  email         String        @unique
  name          String        // Dapat menggunakan nama panggilan / samaran
  role          Role          @default(STUDENT)
  faculty       String?       // Opsional: profil kategori pengguna / praktik profesional
  checkIns      CheckIn[]
  tickets       CaseTicket[]  @relation("StudentTickets")
  handledCases  CaseTicket[]  @relation("CounselorTickets")
  createdAt     DateTime      @default(now())
}

model CheckIn {
  id          String   @id @default(cuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  moodScore   Int      // 1 - 5
  energyScore Int      // 1 - 5
  triggers    String[] // ["Pekerjaan / Studi", "Tidur", "Keuangan", "Relasi", "Keluarga"]
  shortNote   String?
  createdAt   DateTime @default(now())
}

model CaseTicket {
  id                 String       @id @default(cuid())
  studentId          String
  student            User         @relation("StudentTickets", fields: [studentId], references: [id], onDelete: Cascade)
  counselorId        String?
  counselor          User?        @relation("CounselorTickets", fields: [counselorId], references: [id])
  aiTriageLevel      TriageLevel
  finalTriageLevel   TriageLevel  // Dapat di-override oleh Psikolog/Konselor atau Pengguna
  isOverridden       Boolean      @default(false)
  storySheetJson     Json         // Ringkasan Lembar Cerita yang disetujui pengguna
  allowRawTranscript Boolean      @default(false)
  rawTranscriptJson  Json?        // Hanya terisi jika pengguna mengizinkan eksplisit
  status             TicketStatus @default(BARU)
  counselorNotes     String?
  counselorProfileId String?      // v1.6: profil psikolog pilihan pengguna (null = antrean umum)
  consultMode        String?      // v1.6: "daring" | "luring"
  scheduledAt        DateTime?    // v1.6: jadwal sesi
  meetingDetail      String?      // v1.6: lokasi tatap muka / catatan sesi daring
  createdAt          DateTime     @default(now())
  updatedAt          DateTime     @updatedAt
}

model PolicyConfig {
  id              String   @id @default(cuid())
  version         String   // misal: "v1.5-reviewed"
  reviewerName    String   // Nama psikolog klinis / konselor profesional peninjau
  reviewedAt      DateTime
  explicitCrisis  String[] // Daftar kata kunci krisis eksplisit
  ambiguousCrisis String[] // Daftar kata kunci ambigu
  selfCareLibrary Json     // Pustaka langkah mandiri terkurasi
  isActive        Boolean  @default(true)
}

// v1.6 (butir 25): lamaran mitra psikolog/konselor; akun terkunci sampai status DISETUJUI
enum ApplicationStatus { DIAJUKAN DITINJAU PERLU_REVISI DISETUJUI DITOLAK DITANGGUHKAN }

model CounselorApplication {
  id               String            @id @default(cuid())
  userId           String            @unique // relasi ke User, onDelete: Cascade
  status           ApplicationStatus @default(DIAJUKAN)
  fullName         String
  gelar            String
  profesi          String            // psikolog_klinis | psikolog | konselor
  strNumber        String
  sippNumber       String
  sippExpiresAt    DateTime?
  kota             String
  mode             String[]
  keahlian         String[]
  pendekatan       String?
  whatsappPraktik  String?
  ethicsConsentAt  DateTime
  listingConsentAt DateTime?
  checklist        Json?             // pemeriksaan admin: STR, SIPP, identitas
  reviewerNote     String?
  reviewedAt       DateTime?
  reviewedById     String?
  submittedAt      DateTime          @default(now())
  @@index([status, submittedAt])
}

// v1.6 (butir 23): riwayat cerita per akun; judul & isi dienkripsi AES-256-GCM di aplikasi
model Conversation {
  id           String   @id @default(cuid())
  userId       String   // relasi ke User, onDelete: Cascade
  titleEnc     String
  payloadEnc   String   // JSON pesan, topik, kebutuhan (terenkripsi)
  messageCount Int      @default(0)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @default(now())
  @@index([userId, updatedAt])
}
```

### 9.3 Endpoints Utama
*   `POST /api/auth/register-counselor` — Pendaftaran mitra psikolog/konselor (akun + lamaran berstatus `DIAJUKAN`, dibatasi laju per IP). `GET / PUT /api/counselor/application` — status lamaran sendiri dan kirim ulang perbaikan (boleh sebelum disetujui). `GET /api/admin/counselor-applications` dan `PATCH /api/admin/counselor-applications/[id]` — antrean dan keputusan admin (tinjau, setujui, revisi, tolak, tangguhkan, aktifkan).
*   `GET /api/cron/maintenance` — Pembersihan harian otomatis (Vercel Cron; wajib `CRON_SECRET`). Lihat §0 butir 24.
*   `POST /api/agents/chat` — Menjalankan *Check-in Agent (Lira)* + *Safety Guard* (mendukung *streaming* NDJSON; wajib sesi Pengguna).
*   `POST /api/auth/register` — Daftar akun Pengguna (nama, email, kata sandi ≥ 8, `consentGiven`). Pesan duplikat generik, dibatasi laju per IP.
*   `POST / GET / DELETE /api/auth/session` — Masuk (email + kata sandi, atau `{role}` untuk akun demo), cek sesi, dan keluar.
*   `GET /api/auth/google?intent=login|register&as=user|counselor` & `GET /api/auth/google/callback` — Alur OAuth Google (PKCE + `state`, aturan satu peran per akun, lihat butir 26). Butuh `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`; redirect URI `<origin>/api/auth/google/callback`.
*   `POST /api/agents/evaluate` — Menjalankan *Safety & Triage Agent* + *Handover Agent* untuk klasifikasi level dan ekstraksi JSON *Lembar Cerita*.
*   `POST /api/tickets` — Menyimpan *Lembar Cerita* ke psikolog pilihan atau antrean umum (`counselorProfileId`, `consultMode`). Hanya peran Pengguna; level akhir ditentukan server dan tidak pernah di bawah level AI atau sinyal krisis.
*   `PATCH /api/tickets/[id]/override` — Endpoint khusus Psikolog/Konselor untuk *Human-in-the-Loop Override*, status, jadwal (`scheduledAt`, `meetingDetail`, `consultMode`), dan `releaseToPool`. Dibatasi ke tiket dalam cakupan psikolog tersebut.

> **Catatan Migrasi v1.6:** Kolom baru `CaseTicket` bersifat *nullable* dan aditif. Jalankan `pnpm db:push`, lalu **restart dev server** (Prisma client di-cache di memori proses).
*   `GET / PATCH /api/admin/insights` — Mengambil analitik agregat anonim serta mengelola `PolicyConfig` dan direktori layanan (`ADMIN` only).
*   `GET / POST / DELETE /api/student/conversations` — Daftar riwayat cerita, simpan (id dibuat klien; upsert), dan hapus seluruh riwayat. `GET / PATCH / DELETE /api/student/conversations/[id]` — buka, ganti judul, dan hapus satu percakapan. Hanya peran Pengguna dan hanya milik sendiri (id milik akun lain dijawab 404/409).
*   `POST /api/tts` — Sintesis suara khas Lira berbahasa Indonesia. Memakai cache disk dan rantai mesin gratis (§0 butir 21); wajib sesi untuk teks bebas, pengunjung hanya untuk frasa sapaan tetap (§0 butir 29).

---

## 10. Privasi, Etika, dan Hukum
*   **Kepatuhan UU PDP:** Data kesehatan mental termasuk data pribadi spesifik. Sistem mewajibkan persetujuan eksplisit pemrosesan data, meminta data akun seminimal mungkin (nama samaran diperbolehkan), dan mendukung **Hak untuk Dihapus (*Right to Erasure*)** melalui penghapusan akun beserta seluruh relasi data (`onDelete: Cascade`).
*   **Autentikasi (v1.6):** Cookie sesi bertanda tangan HMAC (`SESSION_SECRET` wajib di produksi), kata sandi wajib untuk login email, registrasi mandiri selalu berperan Pengguna dengan `consentAt` tercatat, login Google memakai `googleSub` (kolom `User.googleSub`, `User.consentAt`), `proxy.ts` untuk pemeriksaan rute optimistis plus `requireRole` di setiap API, dan login demo 1-klik nonaktif secara bawaan (aktif hanya dengan `DEMO_LOGIN_ENABLED=true`).
*   **Transparansi Pemrosesan:** Persetujuan menyebut bahwa teks diproses layanan AI pihak ketiga. Halaman *Tentang* menjelaskan pengenalan suara browser (pada Chrome diproses di server penyedia browser) dan sintesis suara Lira.
*   **Pemisahan Privasi di Dasbor Admin:** Admin layanan hanya melihat statistik agregat anonim (persentase pemicu dan distribusi triase) tanpa akses membaca *Lembar Cerita* maupun identitas pengguna individu.
*   **Transparansi Penggunaan AI:** Dijelaskan secara terbuka di Beranda, Onboarding, Ruang Cerita, halaman *Tentang*, dan footer setiap *Lembar Cerita* PDF.

---

## 11. Panduan UI/UX
*   **Palet Warna & Atmosfer (Warm Editorial & Soft Neo-Brutalism v2):** Kanvas kertas hangat (*Warm Sand* `#F4EFE6`, *Paper Light* `#FAF8F3`, *Surface Card* `#FFFFFF`) dengan garis tepi tinta tegas (`#2D2A26`) dan bayangan tajam editorial. Aksen utama menggunakan *Mustard Yellow* (`#F9D05F`), *Soft Blue* (`#A2D2DF`), *Mint Green* (`#BCE3C5`), serta *Warm Peach / Coral* (`#F4BCA9`) khusus tombol darurat F6 dan sinyal krisis. Tipografi memadukan serif editorial (`Newsreader` & `Playfair Display`) dengan sans-serif bersih (`Plus Jakarta Sans`).
*   **Maskot, Persona AI, & Sistem Suara Khas Reaktif — LIRA (*"A Little Light Along the Way"*):**
    *   **Nama & Persona AI:** **Lira** — teman AI reflektif yang hangat, tenang, tidak menghakimi, dan tidak mendiagnosis.
    *   **Visual 23 Ekspresi Reaktif:** Karakter vektor (`240 × 270`) dengan 23 emosi (`neutral`, `welcome`, `listening`, `reflect`, `sad`, `anxious`, `overwhelmed`, `angry`, `numb`, `lonely`, `confused`, `tired`, `hopeful`, `relieved`, `grateful`, `grounded`, `curious`, `supported`, `proud`, `thinking`, `sorry`, `serious`, `safe`).
    *   Pada ruang cerita 2-kolom (`/cerita`), ekspresi Lira berubah otomatis mengikuti suasana hati pesan pengguna **setelah pesan dikirim** (`inferRealtimeUserMood`), serta bereaksi terhadap check-in harian (`inferLiraEmotionFromCheckIn`), latihan napas (`grounded`), proses tunggu (`thinking`), dan tahap *handover* (`reflect` -> `proud`).
    *   **Mesin Suara Khas Lira:** Disintesis melalui `/api/tts` dan diproses dengan *Web Audio* (`src/lib/audio/lira-voice.ts`) serta visualisasi spektrum suara *real-time*.
    *   **Suara Natural (v1.6):**
        *   Urutan mesin suara tetap ElevenLabs → TTS OpenAI-compatible → suara Indonesia macOS → suara browser.
        *   Teks dinormalkan sebelum diucapkan (`src/lib/audio/speech-text.ts`): singkatan chat ditulis utuh, tawa ketik & emoji dibuang, elipsis menjadi jeda.
        *   Instruksi gaya TTS neural: perempuan muda Indonesia yang santai, seperti mengirim voice note ke teman, dengan tempo wajar. Tempo diperlambat untuk emosi berat. Pengaturan ElevenLabs: *stability* 0,42–0,62, *style* 0,1–0,35, *speed* 0,94–1,0.
        *   Efek lama yang membuat suara bergetar dan dipercepat (naik nada 100–120 cent, lengkung ±70 cent, getaran 0,9 Hz) dihapus dan diganti pergeseran tipis 0–35 cent.
        *   Prosodi `say` dibuat stabil tanpa zig-zag nada per kalimat. Voice Premium/Enhanced dipilih otomatis bila terpasang.
        *   Bunyi kalimba hanya diputar saat sapaan pertama.
        *   **Umpan balik saat menunggu suara (v1.6):** Urutan status di panggung Lira: "Merangkai..." (AI menulis) → "Menyiapkan suara..." (TTS diproses, gelombang berjalan, bisa dibatalkan) → "Lira bicara". Animasi gelombang dimatikan bila `prefers-reduced-motion` aktif. Batas tunggu 15 detik sebelum beralih ke suara cadangan.
        *   **Full bahasa Indonesia (v1.6):** `eleven_multilingual_v2` menebak bahasa dari teks sehingga bisa terdengar beraksen Inggris. Karena itu dipakai model yang menerima `language_code: "id"`: **`eleven_turbo_v2_5`** (dipilih tim: seimbang antara kualitas dan kecepatan, cocok untuk demo), `eleven_flash_v2_5` (tercepat), atau `eleven_v3` (paling ekspresif, tetapi sekitar 3–5 detik per kalimat sehingga terlalu lambat untuk demo). Kode hanya mengirim `language_code` ke model yang mendukungnya.
        *   **Rekomendasi produksi:** pasang TTS neural (`ELEVENLABS_API_KEY` + `ELEVENLABS_VOICE_ID`, atau `TTS_API_KEY`). Suara sistem standar tetap terdengar sintetis.
    *   **Aturan Keselamatan Visual Lira:** Menggunakan SVG statis untuk ukuran `< 48px`, menghormati `prefers-reduced-motion`, dan wajib menggunakan ekspresi **`serious`** pada layar krisis F6 tanpa menutupi tombol darurat `119`.
*   **Konsistensi Antarmuka Multi-Peran:**
    *   *Antarmuka Pengguna:* Fokus pada ketenangan, ruang cerita 2-kolom real-time, latihan napas 4-4-4-4, *Voice Note* langsung kirim, dan dasbor `/dasbor` yang lega.
    *   *Antarmuka Psikolog/Konselor & Admin:* Tata letak *dashboard* bersih dengan lencana warna urgensi (*Warm Peach*: Krisis Akut, *Mustard*: Profesional, *Mint*: Ringan).
*   **Prinsip Copywriting (v1.6):**
    *   Satu kalimat, satu tugas. Pakai kata kerja aktif dan sapaan "kamu".
    *   Tanpa jargon teknis atau klinis di layar pengguna; istilah internal hanya dipakai di kode dan dokumentasi.
    *   Status yang terlihat pengguna dibuat sederhana:
        *   Pengguna: Menunggu · Dibaca psikolog · Sesi dijadwalkan · Selesai.
        *   Psikolog: Baru · Dibaca · Sesi dijadwalkan · Selesai.
        *   Tingkat urgensi tiket: Krisis · Perlu psikolog · Ringan.
    *   Pesan galat menyebut apa yang terjadi dan apa yang bisa dilakukan, contohnya "Lira belum bisa membalas. Coba kirim lagi."
*   **Navigasi & Responsivitas:** Navbar editorial langsung mengarah ke tiap section (`Cara kerja`, `Mengenal LIRA`, `Ekspresi`, `Keamanan`) plus tombol *"Butuh bantuan segera?"* dan *"Mulai bercerita"*, responsif dari `320px` hingga layar desktop lebar dengan menu hamburger pada layar kecil.

---

## 12. Data Direktori Layanan
*   Memuat minimal 12 entri terverifikasi di wilayah **Bandung Raya & Nasional** yang mencakup layanan konseling & psikolog klinis mitra, Puskesmas FKTP (BPJS), poli kesehatan jiwa RSUD/RSJ/RSHS, layanan psikolog gratis pemerintah daerah, biro psikologi berizin HIMPSI, dan saluran krisis 24 jam (Healing119 & 112).
*   Seluruh entri bersifat netral (tanpa iklan atau urutan berbayar), dilengkapi atribut `tanggal_verifikasi` dan `sumber`. Entri berusia $> 90$ hari otomatis menampilkan peringatan *"Perlu verifikasi ulang"*.
*   **Status per 23 November 2026:** 10 entri terverifikasi. Dua entri dengan nomor placeholder dihapus, jadi masih perlu 2 entri nyata tambahan untuk memenuhi target 12.

### 12.1 Profil Psikolog & Konselor (v1.6)
*   Disimpan di `src/data/counselors.json`.
*   **Simulasi:** `isSimulasi: true`, selalu berlabel *Profil simulasi*, tanpa nomor WhatsApp nyata, dan dipakai untuk demo penjurian. Profil `sim-nadia-kusuma` terhubung ke akun demo psikolog.
*   **Nyata:** hanya tampil bila `isSimulasi: false`, `persetujuanTampil.disetujui: true` (persetujuan tertulis), dan `sipp` terisi.
*   **Cara menambahkan psikolog nyata:**
    1. Minta persetujuan tertulis untuk mencantumkan nama, gelar, SIPP, keahlian, mode, dan nomor WhatsApp praktik.
    2. Salin `templateProfilNyata` ke `profiles`, lalu isi datanya.
    3. Agar psikolog bisa membuka `/counselor`, buat akun konselor lewat database/seed dan isi `userId` profilnya.

---

## 13. Rencana Validasi
1. **Validasi Keselamatan (Red-Teaming):** Menguji sistem dengan 30+ vinyet cerita (Ringan, Profesional, Krisis Eksplisit/Ambigu) serta serangan *prompt injection* untuk memastikan tidak ada diagnosis yang keluar dan FNR krisis bernilai **0%**.
1a. **Validasi Konten v1.6:** Psikolog meninjau kartu pengetahuan domain (`domain-knowledge.json`), pustaka coping baru, definisi eustress/distress, dan contoh ringkasan akhir untuk memastikan nadanya tidak menggurui, tidak *sycophantic*, dan rujukannya tidak menyinggung.
2. **Validasi Kegunaan Multi-Peran:** Menguji alur lengkap kepada 5–8 pengguna umum mulai dari daftar/masuk (email & Google) hingga mengirim cerita, serta 1–2 **psikolog klinis / konselor profesional** untuk menilai kejelasan *Lembar Cerita* dan alur *Service Desk*.

---

## 14. Metrik Keberhasilan

| Kategori | Metrik | Target / Cara Pelaporan |
| :--- | :--- | :--- |
| **Keselamatan AI** | *False Negative Rate (FNR)* Krisis | **0%** (tidak ada kasus krisis yang salah diklasifikasikan sebagai Ringan) |
| **Keselamatan AI** | Sensitivitas Deteksi Krisis | Dilaporkan secara transparan (*X dari N frasa uji terdeteksi*) |
| **Keandalan Teknis** | Validasi Skema JSON (*Lembar Cerita*) | $\ge 95\%$ lolos validasi Zod pada percobaan pertama |
| **Keandalan Teknis** | Latensi Respons Pertama (*Streaming*) | **$< 2$ detik** pada koneksi normal |
| **Dampak Pengguna** | Waktu Penyusunan Lembar Cerita | **$< 5$ menit** dari awal percakapan hingga PDF/Handover siap |
| **Kegunaan** | Skor SUS (*System Usability Scale*) | $\ge 68$ dari 5–8 penguji |

---

## 15. Rencana Pengujian
*   **Pengujian Lintas Peran (RBAC):** Memastikan pengguna umum tidak dapat mengakses rute `/counselor` atau `/admin`, dan psikolog/konselor tidak dapat mengakses `/admin`.
*   **Pengujian Mode Offline / API Mati:** Mematikan koneksi endpoint AI dan memastikan ruang cerita menampilkan pesan galat ramah sementara tombol **Butuh bantuan segera? (F6)** dan **Peta Layanan (F5)** tetap bekerja penuh.
*   **Pengujian Kompatibilitas:** Chrome, Safari, dan peramban seluler (Android/iOS).

---

## 16. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
| :--- | :--- | :--- |
| **Kompleksitas Dual-Mode & Multi-Peran** | Tinggi | Memakai satu komponen ruang cerita inti untuk kedua mode; memfokuskan dasbor psikolog/konselor dan admin pada alur esensial. |
| **Kesamaan inspirasi riset dengan Aika (UGM)** | Tinggi | Mencantumkan Aika secara jujur sebagai referensi riset akademik di *README*, sembari menonjolkan pembeda LIRA: **cakupan pengguna umum & psikolog/konselor profesional umum**, **Mode Tamu Tanpa Akun**, **Lembar Cerita PDF Portabel**, **Peta Layanan Netral + Panduan BPJS**, dan **Maskot Reaktif Bersuara Lira**. |
| **Pengguna anak (< 18) setelah syarat usia dihapus (v1.6)** | Tinggi | UU PDP Pasal 25 mewajibkan persetujuan orang tua/wali untuk data anak. Mitigasi: data akun minimum & nama samaran, Safety Guard dan F6 tetap aktif untuk semua pengguna, rujukan ke layanan yang menerima remaja (mis. SAPA 129, UPTD PPA). Pertimbangkan pertanyaan usia opsional atau persetujuan wali sebelum rilis publik. |
| **Risiko kebocoran data pada Mode Terhubung** | Tinggi | Enkripsi kata sandi `scrypt`, pemisahan akses berbasis peran (RBAC), izin eksplisit log obrolan mentah, dan fitur hapus akun permanen berjenjang. |
| **Semua distress dirujuk → terlalu sering merujuk** | Sedang | Rujukan disampaikan halus di akhir dan sebagai pilihan, bukan keharusan; definisi distress ditinjau psikolog; jumlah rujukan pada vinyet ringan dipantau. |
| **Profil psikolog simulasi dikira nyata** | Tinggi | Lencana *Profil simulasi* di semua tampilan, tanpa nomor WhatsApp, dan profil nyata hanya dengan persetujuan tertulis + SIPP. |
| **Bahasa gaul disalahartikan / terdengar dibuat-buat** | Sedang | Lira hanya meniru gaya pengguna dan memakai gaul secukupnya. Ungkapan gaul bernada gelap tetap ditanggapi serius dan sebagian masuk kamus krisis. Contoh percakapan ikut ditinjau psikolog. |
| **Suara Lira terdengar sintetis tanpa TTS neural** | Sedang | Pasang kunci ElevenLabs/OpenAI untuk demo & produksi. Fallback lokal sudah dibuat tanpa efek bergetar, dan voice Enhanced dipilih otomatis bila terpasang. |
| **Respons LLM terpotong oleh gateway** | Sedang | Evaluasi dipecah menjadi panggilan ringkas, domain dihitung deterministik, dan tersedia fallback lembar manual. |
| **Keterbatasan waktu menuju 18 Desember** | Sedang | Mengunci seluruh fitur P0 & P1 lebih awal sehingga minggu terakhir fokus pada validasi psikolog, pengujian red-team, dan video demo. |

---

## 17. Rencana Kerja (19 November – 18 Desember 2026)

> **Catatan Administrasi:** Pendaftaran Gelombang I (Rp75.000) ditutup pada **23 November 2026**. Selesaikan pendaftaran dan unggah berkas sebelum tanggal tersebut agar verifikasi panitia selesai tepat waktu.

| Periode | Fokus Utama | Target Luaran |
| :--- | :--- | :--- |
| **Minggu 1 (19–24 Nov)** | **Administrasi & Fondasi:** Daftar Techcomfest Gel. I; setup repo Next.js + Prisma + Neon PostgreSQL + Auth; rancang sistem desain; kumpulkan 12 data layanan Bandung Raya & Nasional serta verifikasi Healing119. | Tim terdaftar, skema database aktif, Kerangka Dual-Mode ter-deploy. |
| **Minggu 2 (25 Nov–1 Des)** | **Inti Multi-Agen, Maskot Lira & Keselamatan:** Bangun pipeline 4 Agen (`Check-in`, `Safety`, `Handover`, `Pattern`), *Deterministic Safety Guard*, F6 Bantuan Darurat, suara khas Lira, dan *Voice Note* langsung kirim. | Percakapan terpandu 2-kolom real-time berjalan *end-to-end* untuk Mode Tamu & Mode Terhubung. |
| **Minggu 3 (2–8 Des)** | **Handover & Dasbor Multi-Peran:** Selesaikan layar *Review Cerita*, generator PDF, *Handover WhatsApp*, *Peta Layanan*, *Dasbor Pengguna (`/dasbor`)*, *Dasbor Psikolog & Konselor (`/counselor`)*, dan *Dasbor Admin (`/admin`)*. | Seluruh fitur **P0 & P1** selesai dan terintegrasi penuh. |
| **Minggu 4 (9–15 Des)** | **Pengujian Red-Team, Tinjauan Psikolog & Produksi Video:** Uji 30+ vinyet (ukur Sensitivitas & FNR), uji kegunaan ke pengguna umum & psikolog/konselor profesional, siapkan akun demo, rekam & sunting video demo. | Laporan pengujian keselamatan lengkap, Video Demo final, dan README rapi. |
| **Cadangan (16–18 Des)** | **Finalisasi & Pengumpulan:** Uji ulang seluruh tautan (Web publik, GitHub, Google Drive video akses *viewer*) dan submit sebelum **18 Des 23.59 WIB**. | Karya terkumpul aman tanpa kendala teknis. |

**Pembagian Peran Tim (3 Orang):**
*   **Anggota 1 (Frontend & UI/UX):** Landing page editorial, panggung real-time maskot Lira, ruang cerita 2-kolom, editor *Lembar Cerita*, generator PDF klien, dan antarmuka dasbor multi-peran.
*   **Anggota 2 (Backend, AI & Database):** Orkestrasi 4 agen AI, validasi Zod, *Safety Guard*, skema Prisma/Neon PostgreSQL, autentikasi RBAC, TTS Lira, dan deployment.
*   **Anggota 3 (Riset, Kebijakan & Kualitas):** Kurasi direktori layanan Bandung Raya & Nasional, tinjauan *Berkas Kebijakan* bersama psikolog klinis/konselor profesional, pengujian FNR/SUS, serta produksi video demo & dokumentasi.

---

## 18. Strategi Penilaian Juri

### Alur Video Demo (Durasi 3,5 – 4 Menit)
1. **Pembuka & Masalah (30 detik):** Kisah Raka, pengguna dewasa muda yang kewalahan menghadapi tekanan pekerjaan & hidup sehari-hari namun bingung memulai konseling ke psikolog, didukung data kesenjangan akses layanan kesehatan mental di Indonesia.
2. **Solusi Hybrid & Arsitektur 4 Agen (30 detik):** Memperkenalkan **LIRA (A Little Light Along the Way)** sebagai platform berbasis akun untuk masyarakat umum (Pengguna, Psikolog/Konselor, Admin) yang menjembatani ke **psikolog klinis dan konselor profesional** di bawah kendali manusia.
3. **Demo Alur Pengguna — Daftar, Real-Time Lira & Handover (75 detik):** Raka daftar dengan Google atau masuk lewat akun demo, berinteraksi lewat teks & *Voice Note* langsung kirim bersama maskot Lira yang merespons otomatis, meninjau *Lembar Cerita*, mengunduh PDF, serta menelusuri *Peta Layanan* + panduan BPJS.
4. **Demo Ekosistem Profesional — Psikolog/Konselor & Admin (60 detik):** Raka mengirim tiket ke layanan profesional $\rightarrow$ berpindah ke **Dasbor Psikolog & Konselor** (`/counselor`, antrean triase prioritas + *Human-in-the-Loop Override*) $\rightarrow$ sekilas **Dasbor Admin Layanan** (`/admin`, analitik agregat anonim & manajemen kebijakan).
5. **Keselamatan, Metrik Uji, & Penutup (35 detik):** Demonstrasi deteksi krisis (FNR 0%), tombol darurat statis F6 (`Healing119`), penolakan diagnosis AI, dan kesimpulan dampak SDG 3.

---

## 19. Kepatuhan Rulebook
*   **Orisinalitas & Penggunaan AI:** Seluruh kode ditulis oleh tim (tanpa *website builder* seperti Wix/WordPress). Penggunaan API AI didokumentasikan secara transparan di *README* dan halaman *Tentang*, dan setiap anggota tim memahami alur kode untuk verifikasi babak final.
*   **Akses Pengujian Juri:** Menyediakan tombol **Login Demo Instan** (**Pengguna**, **Psikolog / Konselor**, **Admin**) di beranda serta mencantumkan kredensialnya di *README* agar juri dapat menguji seluruh fitur tanpa hambatan registrasi. Akun seed (kata sandi `DemoJembatan2027!`): Pengguna `raka@lira.test`, `alya@lira.test`, `dimas@lira.test`, `nadya@lira.test`; Psikolog `nadia.kusuma@lira.test`, `bima.pratama@lira.test`, `sari.wulandari@lira.test`, `rahmat.hidayat@lira.test`; Admin `admin@lira.test`.
*   **Konfirmasi Panitia:** Memastikan klarifikasi tanggal final (20 Januari 2027), batas durasi video, dan penggunaan pustaka UI pendukung kepada narahubung resmi Techcomfest.

---

## 20. Pertanyaan Terbuka untuk Tim
1. Siapa **psikolog klinis berlisensi (HIMPSI/SIPP) atau konselor profesional** yang akan dihubungi minggu ini untuk meninjau *Berkas Kebijakan* kata kunci krisis dan 30 vinyet uji?
2. Apakah konfigurasi produksi **Neon PostgreSQL** dan endpoint publik **Hermes Agent / LLM** sudah disiapkan agar latensi tetap rendah hingga penjurian Januari 2027?
3. Siapa psikolog nyata yang bersedia dicantumkan (dengan persetujuan tertulis & SIPP), dan kapan datanya dimasukkan ke `counselors.json`?
4. Akun TTS neural mana (ElevenLabs atau OpenAI) yang dipakai untuk demo dan penjurian, dan voice Indonesia mana yang dipilih untuk karakter Lira?
4b. **Kuota LLM untuk penjurian:** Hermes saat ini memakai Cloudflare Workers AI (`llama-3.1-70b-instruct-fp8-fast`) dengan kuota gratis 10.000 *neurons* per hari, yang sudah habis pada 23 November malam. Satu sesi memakai 1 panggilan per balasan ditambah 3–4 panggilan di akhir. Perlu diputuskan: upgrade ke paket berbayar, ganti ke model yang lebih hemat (mis. 8B), atau tambah penyedia cadangan di Hermes.
4a. Apakah 2 entri direktori layanan nyata tambahan sudah dikumpulkan untuk memenuhi target 12 entri?
5. Apakah seluruh anggota tim sudah menyiapkan berkas pendaftaran (KTM, bukti twibbon, bukti follow `@techcomfest`) untuk submit sebelum penutupan Gelombang I pada 23 November 2026?
