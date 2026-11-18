# Jembatan Curhat

> **Bukan teman curhat baru, melainkan jembatan dari curhat ke konselor.**  
> Proyek Web Application Competition — Techcomfest 2027 (Sub-Tema 3: Smart Lifestyle & Digital Wellbeing · SDG 3).

Jembatan Curhat adalah aplikasi web nonklinis berbasis **Next.js (App Router)** yang membantu mahasiswa usia 18+ mengenali perasaan mereka melalui percakapan terpandu, menyusun **Lembar Persiapan Cerita (PDF)** langsung di perangkat tanpa membuat akun, dan menelusuri **Peta Layanan** yang netral.

---

## Cara Menjalankan Proyek

1. **Prasyarat**: Node.js 20+ (atau v22) dan `pnpm`.
2. **Pasang dependensi**:
   ```bash
   pnpm install
   ```
3. **Konfigurasi variabel lingkungan**:
   Salin `.env.example` menjadi `.env.local` dan isi `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env.local
   ```
   > **Catatan Keamanan & Privasi (PRD 9.2–9.3):**  
   > - `GEMINI_API_KEY` hanya dibaca di sisi server (`src/lib/ai/gemini.ts`). Jangan pernah menambahkan prefix `NEXT_PUBLIC_`.  
   > - Route API tidak menulis log isi percakapan.  
   > - Set `GEMINI_API_TIER=paid` jika proyek Google Cloud telah mengaktifkan penagihan berbayar (Paid Tier melindungi prompt dari pelatihan model dan tinjauan manusia sesuai Syarat Layanan Google Gemini API), atau biarkan `free` agar layar persetujuan tetap transparan.
4. **Jalankan mode pengembangan**:
   ```bash
   pnpm dev
   ```
5. **Jalankan pemeriksaan kualitas & pengujian**:
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm test
   pnpm build
   ```

---

## Arsitektur & Stack Teknis (PRD Bagian 9)

| Lapisan | Pilihan | Implementasi di Repositori |
| :--- | :--- | :--- |
| Framework | Next.js 16 (App Router) + React 19 + TypeScript | `src/app/` |
| Styling | Tailwind CSS v4 (komponen buatan sendiri, tanpa template/UI kit) | `src/app/globals.css`, `src/components/` |
| State | Zustand (ephemeral in-memory, tanpa `persist`/database) | `src/store/session-store.ts` |
| AI | `@google/genai` (Google Gemini seri Flash via API Route) | `src/lib/ai/gemini.ts`, `src/lib/ai/prompts.ts` |
| Validasi | Zod v4 (`z.toJSONSchema` + `safeParse`) | `src/lib/schemas/` |
| PDF | `jspdf` (dibuat 100% di sisi klien, dimuat lazy via `import("jspdf")`) | `src/lib/pdf/story-sheet.ts` |
| Keselamatan | Deteksi kata kunci deterministik + aturan klasifikasi + F6 statis | `src/lib/safety/`, `src/lib/triage/`, `src/data/` |

### API Route Handlers
- `POST /api/triage` — Memeriksa sinyal krisis deterministik sebelum memanggil Gemini, lalu melakukan streaming NDJSON dan pemeriksaan output pasca-AI.
- `POST /api/classify` — Menentukan level dukungan berbasis aturan (`ringan`, `perlu_dukungan_profesional`, `krisis_akut`) dengan validasi Zod (1x percobaan ulang otomatis) dan batas bahwa AI hanya boleh menaikkan level, tidak pernah menurunkan.
- `POST /api/extract` — Mengekstrak percakapan ke JSON Lembar Cerita tervalidasi Zod (1x percobaan ulang otomatis, lalu fallback form manual terisi sebagian jika gagal).

---

## Daftar Bagian yang Dibantu AI & Penanggung Jawab (PRD Bagian 9.4)

Isi nama penanggung jawab tim sebelum pengumpulan karya:

| Modul / Area | Penjelasan & Cakupan | Penanggung Jawab |
| :--- | :--- | :--- |
| Frontend & UI/UX (`src/components/`, `src/app/*/page.tsx`) | Onboarding 18+, Chat Terpandu, Indikator Kedalaman, Review Cerita, Peta Layanan, F6 `<dialog>` | _[Isi nama Anggota 1]_ |
| Backend, AI & Safety (`src/app/api/`, `src/lib/ai/`, `src/lib/safety/`, `src/lib/triage/`) | Integrasi `@google/genai`, prompt anti-diagnosis & anti-injection, klasifikasi berbasis aturan | _[Isi nama Anggota 2]_ |
| Data, Konten & PDF (`src/data/`, `src/lib/pdf/`, riset pengguna) | Verifikasi manual direktori layanan, tinjauan psikolog daftar kata kunci krisis & rubrik | _[Isi nama Anggota 3]_ |

---

## Tautan Sumber Data Bukti & Verifikasi Terbuka (PRD Bagian 2, 12, 19–20)

- **Kemenkes RI — Healing119.id (9 Oktober 2026)**: _catat tautan rilis resmi Kemenkes yang sudah ditemukan tim di sini sebelum pengumpulan._
- **IPK Indonesia (Juni 2025)**: _catat tautan data jumlah psikolog klinis terverifikasi & aktif di sini._
- **BPJS Kesehatan (Alur FKTP ke Psikolog)**: _verifikasi dokumen & alur resmi sebelum rilis._
- **Daftar Kata Kunci Krisis (`src/data/crisis-keywords.json`) & Rubrik Triage (`src/lib/triage/classifier.ts`)**: Status saat ini adalah **draf awal**; wajib ditinjau psikolog/konselor dan diisi metadata peninjaunya sebelum rilis publik.
- **Direktori Layanan (`src/data/services.json`)**: Lengkapi 10+ entri Semarang & kampus dengan kontak terverifikasi manual (situs resmi/telepon langsung) tanpa data karangan.
