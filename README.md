# LIRA (A Little Light Along the Way)

> **Cahaya kecil di sepanjang jalan — ruang tenang untuk merapikan cerita dan menemukan psikolog atau konselor profesional yang tepat.**  
> Proyek Web Application Competition — Techcomfest 2027 (Sub-Tema 3: Smart Lifestyle & Digital Wellbeing · SDG 3).

**LIRA (A Little Light Along the Way)** adalah aplikasi web pendampingan awal kesehatan mental nonklinis berbasis **Next.js (App Router)** untuk **pengguna umum dewasa (18+)** yang membantu merapikan perasaan melalui percakapan terpandu bersama maskot AI **Lira**, menyusun **Lembar Cerita (PDF / WhatsApp)** langsung di perangkat tanpa akun, serta menghubungkan pengguna secara terstruktur ke **psikolog klinis dan konselor profesional** maupun **Peta Layanan** yang netral (Bandung Raya & Nasional).

---

## Cara Menjalankan Proyek

1. **Prasyarat**: Node.js 20+ (atau v22) dan `pnpm`.
2. **Pasang dependensi**:
   ```bash
   pnpm install
   ```
3. **Konfigurasi Hermes Agent & variabel lingkungan**:
   Salin `.env.example` menjadi `.env.local` dan sesuaikan koneksi **Hermes Agent** (open-source):
   ```bash
   cp .env.example .env.local
   ```
   Untuk menjalankan Hermes Agent API Server di komputer lokal:
   - Aktifkan API server pada `~/.hermes/.env` (`API_SERVER_ENABLED=true` dan `API_SERVER_KEY=...`).
   - Untuk menjaga privasi nonklinis dan kompatibilitas model upstream (PRD 9.2–9.3 & F7), nonaktifkan toolset pada permukaan API server (`platform_toolsets.api_server: []` pada `~/.hermes/config.yaml`) serta arahkan ke model berjendela konteks minimal 64K (mis. melalui `gateway.api_server.model_routes` jika memakai router seperti `9router`).
   - Jalankan/restart gateway: `hermes gateway` atau `hermes gateway restart` (secara bawaan aktif di `http://127.0.0.1:8642/v1`).
   > **Catatan Keamanan & Privasi (PRD 9.2–9.3):**  
   > - `HERMES_BASE_URL` dan `HERMES_API_KEY` hanya dibaca di sisi server (`src/lib/ai/hermes.ts`). Jangan pernah menambahkan prefix `NEXT_PUBLIC_`.  
   > - Route API tidak menulis log isi percakapan dan memanggil `/chat/completions` secara stateless (tanpa header sesi persisten).  
   > - Untuk deployment publik (seperti Vercel), `HERMES_BASE_URL` harus mengarah ke endpoint HTTPS publik yang dapat diakses dari server deploy.
4. **Seed database (opsional, untuk Mode Terhubung dengan Neon PostgreSQL)**:
   ```bash
   pnpm db:seed
   ```
5. **Jalankan mode pengembangan**:
   ```bash
   pnpm dev
   ```
6. **Jalankan pemeriksaan kualitas & pengujian**:
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm test
   pnpm build
   ```

---

## Arsitektur & Stack Teknis (PRD v1.5 Bagian 9 — Hybrid Ecosystem)

| Lapisan | Pilihan | Implementasi di Repositori |
| :--- | :--- | :--- |
| Framework | Next.js 16 (App Router) + React 19 + TypeScript | `src/app/` |
| Styling & Design System | Tailwind CSS v4 + **Warm Editorial & Soft Neo-Brutalism v2** (`Newsreader`, `Playfair Display`, `Plus Jakarta Sans`, komponen buatan sendiri tanpa UI kit) | `src/app/globals.css`, `src/app/layout.tsx`, `src/components/`, `docs/design_system_warm_editorial_soft_neo_brutalism.md` |
| State & Dual-Mode | Zustand (ephemeral in-memory untuk **Mode Tamu**) + Cookie HTTP-Only, Enkripsi Kata Sandi `scrypt`, Prisma Client (`@prisma/client` v6), & Penyimpanan Terhubung Neon PostgreSQL (**Mode Akun Terhubung**) | `src/store/session-store.ts`, `src/lib/auth/session.ts`, `src/lib/db/prisma.ts`, `src/lib/db/connected-store.ts`, `prisma/schema.prisma` |
| Suara, Maskot & Voice Note | Maskot **Lira** 23 emosi reaktif pasca-kirim, TTS khas Lira (`/api/tts` + Web Audio DSP), serta `MediaRecorder` + `SpeechRecognition` kirim otomatis (100% rekaman di sisi klien) | `src/components/mascot/lira-mascot.tsx`, `src/components/chat/lira-live-stage.tsx`, `src/lib/audio/`, `src/components/chat/voice-note-ui.tsx` |
| Multi-Agent AI | **Hermes Agent** (open-source, endpoint OpenAI-compatible `/v1/chat/completions` untuk 4 agen: *Guided Conversation*, *Safety & Triage*, *Handover & Care*, dan *Pattern & Insights*) | `src/lib/ai/hermes.ts`, `src/lib/ai/prompts.ts` |
| Validasi | Zod v4 (`z.toJSONSchema` + `safeParse`) | `src/lib/schemas/` |
| PDF, WhatsApp & Kalender | `jspdf` A4 + Tautan `wa.me` + Pengingat `.ics` RFC 5545 (100% dibuat di sisi klien) | `src/lib/pdf/story-sheet.ts`, `src/lib/calendar/ics.ts` |
| Keselamatan & Red-Teaming | Lapis 0 deteksi kata kunci deterministik (tersinkronisasi real-time dengan `PolicyConfig` Admin) + anti-prompt-injection + aturan klasifikasi searah + F6 statis + *Human-in-the-Loop Triage Override* + 30 vinyet uji (FNR = 0%) | `src/lib/safety/`, `src/lib/triage/`, `src/data/`, `tests/red-team-vignettes.test.ts` |

### Akun Demo 1-Klik & Kredensial Password untuk Pengujian Juri (PRD v1.5 Bagian 10 & 19)
Untuk mempermudah penilaian ekosistem 3 peran tanpa registrasi manual, gunakan tombol **1-Click Demo Login** di halaman Beranda (`/#mulai-sesi`), halaman Dasbor terkait, atau form login dengan kata sandi demo **`DemoJembatan2027!`** (terenkripsi dengan `scrypt` + *salt*):
- **Pengguna Umum (`STUDENT`)**: `Raka Putra` (`raka.putra@student.telkomuniversity.ac.id` · sandi: `DemoJembatan2027!`) — akses Dasbor Pengguna (`/dasbor`, juga mendukung redirect dari `/mahasiswa`), *check-in* harian 60 detik, tren 7 hari Mood vs Energi, pengingat `.ics`, dan pengiriman Lembar Cerita ke Psikolog / Konselor Profesional (dengan opsi izin melampirkan transkrip obrolan mentah).
- **Psikolog / Konselor Profesional (`COUNSELOR`)**: `Nadia Kusuma, M.Psi., Psikolog` (`nadia.psikolog@telkomuniversity.ac.id` · sandi: `DemoJembatan2027!`) — akses *Service Desk* Psikolog & Konselor (`/counselor`), antrean tiket berurutan urgensi (`KRISIS` -> `PROFESIONAL` -> `RINGAN`), tampilan *Lembar Cerita* (+ transkrip mentah hanya bila diizinkan pengguna), *Human-in-the-Loop Triage Level Override*, dan pembaruan status tiket.
- **Admin Layanan (`ADMIN`)**: `Admin Layanan LIRA` (`admin.kemahasiswaan@telkomuniversity.ac.id` · sandi: `DemoJembatan2027!`) — akses Dasbor Admin (`/admin`), analitik agregat 100% anonim (tanpa akses cerita individu), editor `PolicyConfig` berversi (kata kunci krisis & pustaka langkah mandiri yang langsung tersinkronisasi ke Lapis 0), form tambah layanan rujukan baru, dan pembaruan tanggal verifikasi direktori 12 layanan Bandung Raya & Nasional.

### API Route Handlers
- `POST /api/triage` & `POST /api/agents/chat` — Memeriksa sinyal krisis deterministik (Lapis 0, tersinkronisasi dengan `PolicyConfig` Admin) dan blokir *prompt injection* sebelum memanggil *Agent 1: Guided Conversation Agent (Lira)* (streaming NDJSON) dan pemeriksaan output pasca-AI.
- `POST /api/classify` & `POST /api/extract` — Evaluasi klasifikasi *Agent 2: Safety & Triage Agent* dan ekstraksi JSON Lembar Cerita *Agent 3: Handover & Care Agent* tervalidasi Zod.
- `POST /api/agents/evaluate` — Orkestrator gabungan Lapis 0 + *Agent 2 (Safety & Triage)* + *Agent 3 (Handover & Care)* dalam satu panggilan terstruktur.
- `GET / POST / PATCH / DELETE /api/auth/session` — Manajemen sesi *Mode Terhubung* (*1-Click Demo Login*, autentikasi email + password `scrypt`, *logout*, dan penghapusan akun & data berjenjang `?action=erase` sesuai **UU PDP**).
- `GET / POST / PATCH / DELETE /api/student/checkins` — Penyimpanan *check-in* harian 60 detik pengguna dan ringkasan tren 7 hari oleh *Agent 4: Pattern & Insights Agent*.
- `GET / POST / DELETE /api/tickets` — Pengiriman Lembar Cerita (+ opsi `allowRawTranscript`) dari pengguna ke *Service Desk* Psikolog & Konselor Profesional dan pengambilan daftar tiket sesuai peran RBAC.
- `PATCH / DELETE /api/tickets/[id]/override` — *Human-in-the-Loop Triage Level Override*, pembaruan status tiket (`BARU`, `DITINJAU`, `DIJADWALKAN`, `SELESAI`), dan catatan tindak lanjut (`COUNSELOR` only).
- `GET / PATCH /api/admin/insights` — Analitik agregat anonim dari *Agent 4*, pembaruan `PolicyConfig` berversi (kata kunci krisis & `selfCareLibrary`), penambahan entri layanan baru, dan verifikasi direktori layanan (`ADMIN` only).
- `GET /api/services` — Menyediakan daftar direktori layanan Bandung Raya & Nasional aktif yang dikelola melalui Dasbor Admin.
- `POST /api/tts` — Sintesis suara khas Lira berbahasa Indonesia.

### Atribusi & Referensi Akademik (PRD v1.5 Bagian 16)
Arsitektur ekosistem hibrida, pemisahan agen percakapan dan triase, serta desain analitik agregat anonim pada proyek ini terinspirasi dari riset sistem **Aika (UGM-AICare)** yang kemudian diperluas LIRA untuk masyarakat umum (18+) dan psikolog/konselor profesional lintas layanan:
> *Giga Hidjrika Aura Adkhy, dkk. (2025). "Aika: Designing and Evaluating an Agentic Mental Health Support System for University Students and Institutional Care." Universitas Gadjah Mada (arXiv:2511.10045v1).*

---

## Daftar Bagian yang Dibantu AI & Penanggung Jawab (PRD Bagian 17 & 19)

Isi nama penanggung jawab tim sebelum pengumpulan karya:

| Modul / Area | Penjelasan & Cakupan | Penanggung Jawab |
| :--- | :--- | :--- |
| Frontend & UI/UX (`src/components/`, `src/app/*/page.tsx`, `src/lib/audio/`) | Landing page editorial LIRA, Onboarding 18+, Ruang Cerita 2-kolom real-time, Voice Note kirim otomatis, Review Cerita, Peta Layanan, F6 `<dialog>` | _[Isi nama Anggota 1]_ |
| Backend, AI & Safety (`src/app/api/`, `src/lib/ai/`, `src/lib/safety/`, `src/lib/triage/`) | Integrasi Hermes Agent (OpenAI-compatible), prompt anti-diagnosis & anti-injection, klasifikasi berbasis aturan, Prisma/Neon PostgreSQL | _[Isi nama Anggota 2]_ |
| Data, Konten & PDF (`src/data/`, `src/lib/pdf/`, riset pengguna) | Verifikasi manual direktori layanan, tinjauan psikolog klinis/konselor profesional untuk daftar kata kunci krisis & rubrik | _[Isi nama Anggota 3]_ |

---

## Tautan Sumber Data Bukti & Verifikasi Terbuka (PRD Bagian 2, 12, 19–20)

- **Kemenkes RI — Healing119.id (9 Oktober 2026)**: _catat tautan rilis resmi Kemenkes yang sudah ditemukan tim di sini sebelum pengumpulan._
- **IPK Indonesia / HIMPSI (Juni 2025)**: _catat tautan data jumlah psikolog klinis terverifikasi & aktif di sini._
- **BPJS Kesehatan (Alur FKTP ke Psikolog)**: _verifikasi dokumen & alur resmi sebelum rilis._
- **Daftar Kata Kunci Krisis (`src/data/crisis-keywords.json`) & Rubrik Triage (`src/lib/triage/classifier.ts`)**: Status saat ini adalah **draf awal**; wajib ditinjau psikolog klinis / konselor profesional dan diisi metadata peninjaunya sebelum rilis publik.
- **Direktori Layanan (`src/data/services.json`)**: Memuat 12 entri Bandung Raya dan Nasional dengan atribut `tanggal_verifikasi`, `sumber`, serta dukungan pembaruan/penambahan entri melalui Dasbor Admin (`/admin`).
