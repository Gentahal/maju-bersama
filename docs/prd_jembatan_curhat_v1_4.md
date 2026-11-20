# PRD Jembatan Curhat v1.4 (Hybrid Ecosystem)

**Techcomfest 2027 · Web Application Competition · Sub-Tema 3: Smart Lifestyle & Digital Wellbeing · SDG 3**

Versi 1.4 (Revisi Arsitektur Dual-Mode & Integrasi Sistem Multi-Agen) · 19 November 2026 · Batas pengumpulan karya: 18 Desember 2026, 23.59 WIB

---

## Daftar Isi
0. [Catatan Perubahan dari v1.3](#0-catatan-perubahan-dari-v13)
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

## 0. Catatan Perubahan dari v1.3
1. **Transformasi ke Arsitektur Dual-Mode (Hybrid):** Menggabungkan 100% fitur MVP awal (*Mode Tamu/Anonim* tanpa akun, *Lembar Cerita PDF*, *Peta Layanan*) dengan ekosistem layanan kampus terintegrasi ala Aika (*Mode Terhubung* dengan akun, *Service Desk* Konselor, dan *Admin Insights*).
2. **Implementasi Orkestrasi 4 Agen Terstruktur:** Mengadaptasi empat peran agen (Check-in & Outreach, Safety & Triage, Handover & Care, Pattern & Insights) yang berjalan di bawah pengawasan manusia (*Human-in-the-Loop*).
3. **Ekosistem Tiga Peran Pengguna:** Menambahkan alur dan antarmuka khusus untuk **Mahasiswa**, **Konselor/Psikolog**, dan **Admin Institusi**.
4. **Penjangkauan Proaktif (Proactive Outreach):** Penambahan mekanisme jadwal *check-in* rutin, pengingat kalender (`.ics`), dan pemantauan tren suasana hati mingguan bagi pengguna yang memilih masuk menggunakan akun.
5. **Skema Basis Data Hybrid:** Penambahan desain basis data relasional (PostgreSQL/Prisma) khusus untuk *Mode Terhubung*, sementara *Mode Tamu* tetap *stateless* di memori klien.
6. **Penyediaan Akun Demo Multi-Peran:** Penambahan protokol pembuatan akun *dummy* (Mahasiswa, Konselor, Admin) agar dewan juri dapat menguji seluruh siklus hidup sistem tanpa hambatan.

---

## 1. Ringkasan Produk
**Jembatan Curhat** adalah platform web kesehatan mental mahasiswa berbasis *Hybrid Dual-Mode* yang menjembatani kesenjangan antara kebutuhan dukungan emosional dan layanan konseling profesional. 

*   **Sebagai Pintu Depan Publik (Mode Tamu):** Siapa pun dapat bercerita secara anonim tanpa akun, mendapatkan langkah mandiri terkurasi untuk stres ringan, atau menyusun **Lembar Cerita (PDF)** siap bawa ke psikolog mana pun.
*   **Sebagai Ekosistem Layanan Kampus (Mode Terhubung):** Bagi mahasiswa yang masuk dengan akun institusi, sistem bekerja secara proaktif melalui orkestrasi empat agen AI yang terhubung langsung ke **Dasbor Konselor (Service Desk)** dan **Dasbor Admin (Policy & Macro Insights)** di bawah kendali manusia.

**Metafora Visual:** Pengguna "menyelam" ke perasaannya melalui percakapan reflektif, lalu "naik ke permukaan" bersama bantuan yang terstruktur—selaras dengan tema *Champions of the Deep*.

| Atribut | Spesifikasi |
| :--- | :--- |
| **Platform** | Web App Responsif (Mobile-First) |
| **Target Pengguna** | Mahasiswa (18+), Konselor Kampus, Admin Kemahasiswaan |
| **Sub-Tema & SDG** | Sub-Tema 3: *Smart Lifestyle & Digital Wellbeing* · SDG 3 |
| **Wilayah Data Awal** | Bandung dan sekitarnya (fokus lingkungan kampus Telkom University) |
| **Bahasa** | Bahasa Indonesia |

---

## 2. Masalah, Bukti, dan Lanskap

**Pernyataan Masalah:** Mahasiswa dengan tekanan emosional cenderung memendam masalah atau curhat ke AI umum daripada mengakses konselor terlatih. Hambatannya meliputi kebingungan memulai percakapan, rasa takut dihakimi, alur rujukan yang rumit, serta pendekatan layanan kampus yang masih bersifat reaktif (menunggu mahasiswa datang dalam kondisi parah).

**Bukti Empiris:**
*   Hanya 2,6% remaja dengan masalah kesehatan mental mengakses layanan konseling dalam 12 bulan terakhir (UGM).
*   59,4% Gen Z Indonesia pernah curhat ke AI karena merasa aman dari penghakiman, tetapi 70,2% mengeluhkan AI gagal memahami kedalaman emosi dan tidak memberikan tindak lanjut nyata.
*   Data Kemenkes (Oktober 2026) mencatat 9 dari 10 orang dengan depresi belum terjangkau layanan, sementara layanan krisis nasional (Healing119.id) telah diakses 284.916 pengguna dengan antrean tinggi.

**Lanskap Produk Serupa:**

| Produk | Keunggulan yang Ada | Celah yang Diisi Jembatan Curhat |
| :--- | :--- | :--- |
| **Aika (UGM-AICare)** | Sistem proaktif kampus dengan arsitektur multi-agen, triase keselamatan, dan keterlibatan konselor/admin institusi. | Menyediakan **Mode Tamu Tanpa Akun** bagi mahasiswa yang belum siap teridentifikasi, **Lembar Cerita PDF** portabel lintas faskes, serta **Peta Layanan Netral + Panduan BPJS** untuk kampus yang belum memiliki sistem terintegrasi. |
| **Batin (Indonesia)** | Teman curhat AI, pelacak suasana hati, dan konseling berbayar dengan mitra internal. | Netralitas direktori layanan (tidak menjual jasa), pembuatan lembar persiapan sesi, dan akses gratis penuh. |
| **Wysa (Global)** | Chatbot CBT, tombol SOS permanen, deteksi krisis. | Konteks bahasa Indonesia alami, panduan rujukan lokal (Puskesmas/BPJS), dan alur *handover* ke manusia. |
| **SATUSEHAT Mobile** | Skrining mandiri menggunakan kuesioner klinis baku. | Pendekatan percakapan reflektif non-intimidatif dan penyusunan narasi cerita untuk konselor. |

---

## 3. Ekosistem Pengguna & User Stories

Sistem melayani **tiga peran pengguna** dalam satu ekosistem terpadu:

### A. Mahasiswa (Pengguna Layanan)
1. **Anonimitas (Mode Tamu):** Sebagai mahasiswa yang ragu, saya ingin bercerita tanpa membuat akun agar data saya tidak tersimpan di server mana pun.
2. **Penjangkauan Proaktif (Mode Terhubung):** Sebagai mahasiswa yang ingin memantau kesehatan mental, saya ingin mengatur jadwal *check-in* rutin dan melihat pola stres mingguan saya.
3. **Persiapan Konseling & Handover:** Sebagai mahasiswa yang butuh bantuan profesional, saya ingin percakapan saya dirangkum menjadi **Lembar Cerita** yang dapat diunduh sebagai PDF, dikirim via WhatsApp, atau langsung diteruskan ke antrean Konselor Kampus.
4. **Kendali Penuh (Override):** Sebagai pengguna, saya ingin dapat mengubah jalur saran AI jika saya merasa hasilnya kurang sesuai dengan kondisi saya.
5. **Akses Darurat:** Sebagai pengguna dalam kondisi krisis, saya ingin tombol bantuan darurat yang selalu tersedia di setiap halaman tanpa login.

### B. Konselor / Psikolog (Service Desk)
6. **Prioritas Triase:** Sebagai konselor, saya ingin melihat daftar tiket masuk yang sudah diurutkan berdasarkan tingkat urgensi keselamatan agar kasus krisis tertangani lebih dulu.
7. **Ringkasan Siap Baca:** Sebagai konselor, saya ingin membaca *Lembar Cerita* terstruktur (pemicu, durasi, skala gangguan, pertanyaan mahasiswa) daripada membaca transkrip obrolan panjang.
8. **Human-in-the-Loop Override:** Sebagai profesional, saya ingin dapat mengoreksi tingkat triase AI, menambahkan catatan tindak lanjut (*follow-up*), dan mengubah status penanganan tiket.

### C. Admin Institusi (Policy & Insights Manager)
9. **Analitik Agregat Anonim:** Sebagai admin kemahasiswaan, saya ingin melihat tren pemicu stres mahasiswa secara agregat (tanpa membuka isi curhat individu) untuk merancang program preventif kampus.
10. **Manajemen Kebijakan & Direktori:** Sebagai admin, saya ingin dapat memperbarui versi rubrik kata kunci krisis, pustaka langkah mandiri, dan daftar layanan rujukan melalui antarmuka sistem.

---

## 4. Tujuan, Non-Tujuan, dan Prinsip

**Tujuan MVP:**
*   Menjalankan *Mode Tamu* secara *stateless* (tanpa penyimpanan server) dan *Mode Terhubung* secara persisten dengan pemisahan hak akses (*Role-Based Access Control*).
*   Menghasilkan **Lembar Cerita** terstruktur dalam waktu kurang dari 5 menit.
*   Mencapai *False Negative Rate (FNR)* sebesar 0% pada skenario krisis akut saat pengujian.

**Non-Tujuan:**
*   Diagnosis klinis atau peresepan obat oleh AI.
*   Fitur *video call* / *telemedicine* internal (komunikasi lanjutan diarahkan ke WhatsApp/tatap muka).
*   Forum diskusi publik antar-mahasiswa (menghindari risiko penularan emosi negatif dan beban moderasi).

**Prinsip Produk:**
1. **Keselamatan di Atas Segalanya:** Deteksi krisis deterministik mendahului pemrosesan AI.
2. **Manusia Pemegang Keputusan Akhir:** AI hanya membantu merapikan dan menyaring; mahasiswa dan konselor memegang kendali penuh atas tindakan lanjutan.
3. **Privasi Berlapis:** Pengguna memilih sendiri tingkat keterbukaan datanya (Tamu vs Terhubung).
4. **Transparansi Batas:** Aplikasi selalu menegaskan bahwa ia adalah alat bantu, bukan terapis.

---

## 5. Cakupan MVP dan Penundaan

| Prioritas | Fitur & Modul |
| :--- | :--- |
| **P0 (Wajib — Selesai sebelum 6 Desember)** | • **F1:** Onboarding, Persetujuan 18+, & Pemilihan Mode (Tamu vs Akun)<br>• **F2:** Percakapan Terpandu (Orkestrasi Check-in & Safety Agent) + Indikator Kedalaman<br>• **F3:** Langkah Mandiri Terkurasi (untuk level Ringan)<br>• **F4:** Siapkan Ceritamu (Ekstraksi JSON, Layar Review/Edit, Ekspor PDF, Handover WhatsApp, & Kirim ke Konselor)<br>• **F5:** Peta Layanan & Panduan BPJS<br>• **F6:** Tombol "Bantuan Sekarang" Statis (Healing119)<br>• **F7:** Dasbor Mahasiswa (Check-in Proaktif & Ringkasan Pola Mingguan)<br>• **F8:** Dasbor Konselor (*Service Desk*, Antrean Triase, *Override* Level, Status Tiket)<br>• **F9:** Dasbor Admin (Analitik Agregat Anonim, Manajemen Berkas Kebijakan & Direktori)<br>• **F10:** Halaman Tentang, Berkas Kebijakan Berversi, & Tombol Hapus Data |
| **P1 (Jika Waktu Tersedia)** | • Input Pesan Suara (*Voice Note* lokal dengan Web Speech API)<br>• Animasi Panduan Pernapasan Interaktif (CSS)<br>• Ekspor Pengingat Jadwal Check-in ke Kalender (`.ics`) |
| **Ditunda (Arah Lanjutan)** | • Integrasi SSO (Single Sign-On) resmi universitas<br>• Peta interaktif berbasis MapLibre/Google Maps<br>• Notifikasi *push* otomatis berbasis WhatsApp Bot |

---

## 6. Spesifikasi Fitur Lengkap

### F1. Onboarding, Persetujuan, & Pemilihan Mode (P0)
*   Menjelaskan fungsi aplikasi, batasan (bukan diagnosis/terapis), dan alur pemantauan AI.
*   Verifikasi usia 18+ dan kotak centang persetujuan eksplisit (tidak tercentang bawaan).
*   **Pemilihan Jalur Masuk:**
    *   *Lanjut sebagai Tamu (Anonim):* Masuk langsung ke sesi obrolan tanpa database.
    *   *Masuk dengan Akun (Mode Terhubung):* Login menggunakan email/password (disediakan tombol *1-Click Demo Login* untuk peran Mahasiswa, Konselor, dan Admin demi memudahkan penjurian).

### F2. Percakapan Terpandu & Indikator Kedalaman (P0)
*   **Alur Pertanyaan Terstruktur:** AI mengajukan 3–5 pertanyaan reflektif: apa yang terjadi, perasaan yang muncul, durasi (sejak kapan), tingkat gangguan aktivitas (skala 1–5), dan hal yang sudah dicoba.
*   **Visualisasi Metafora Laut:** Indikator kedalaman di sisi layar bergerak turun seiring pertanyaan terjawab, dan naik kembali ke permukaan saat hasil rekomendasi muncul.
*   **Kebebasan Bercerita Tanpa Batas Pesan:** Tidak ada batas kaku (*hard limit*) jumlah pesan per sesi. Pengguna bebas bercerita sesuai ritmenya dan dapat menekan tombol "Akhiri & Buat Ringkasan" kapan saja saat sudah merasa siap.
*   **Label Permanen:** *"Ini AI pendengar, bukan konselor atau dokter."*

### F3. Langkah Mandiri Terkurasi (P0)
*   Aktif jika hasil klasifikasi adalah **Ringan**.
*   *Handover Agent* memilih maksimal 3 intervensi dari **Pustaka Terkurasi** (bukan karangan bebas AI): Teknik 20-20-20, Pernapasan Kotak 4-4-4, Peregangan Leher & Bahu, Teknik Pomodoro 25/5, atau *Brain Dump* 3 Prioritas.
*   Dilengkapi tombol **Override:** *"Hasil ini kurang sesuai, saya ingin menyiapkan cerita untuk profesional."*

### F4. Siapkan Ceritamu & Multi-Channel Handover (P0)
*   Aktif jika hasil klasifikasi adalah **Perlu Dukungan Profesional** atau pengguna menekan tombol *override*.
*   **Ekstraksi Terstruktur:** AI merangkum percakapan ke format JSON dengan skema tetap tanpa mengarang informasi yang tidak disebutkan pengguna.
*   **Layar Review Cerita:** Pengguna dapat menyunting seluruh teks, mengatur skala gangguan (1–5), dan memilih bagian mana yang ingin disertakan (*toggle*).
*   **Tiga Opsi Handover:**
    1. **Unduh PDF:** Dihasilkan 100% di browser (`jspdf`) tanpa mengunggah dokumen ke server.
    2. **Kirim via WhatsApp:** Membuka tautan `wa.me` ke layanan pilihan dengan draf pesan pembuka siap kirim.
    3. **Kirim ke Konselor Kampus (Khusus Mode Terhubung):** Mengirimkan *Lembar Cerita* langsung ke antrean *Service Desk* Konselor dalam satu klik (dengan opsi menyamarkan nama asli menggunakan nama panggilan).

### F5. Peta Layanan & Panduan BPJS (P0)
*   Direktori kartu layanan kesehatan mental di Bandung (Konselor Kampus, Puskesmas dengan poli jiwa, Biro Psikologi, dan Layanan Krisis).
*   Filter berdasarkan: Jenis Kebutuhan, Biaya (Gratis, BPJS, Berbayar), dan Mode (Daring/Luring).
*   Dilengkapi modul edukasi statis: *"Apa yang terjadi di sesi konseling pertama?"* dan *"Panduan langkah demi langkah menggunakan BPJS ke FKTP"*.

### F6. Bantuan Sekarang — Lapisan Keselamatan (P0)
*   Tombol mengambang (*sticky*) berwarna coral lembut di seluruh halaman.
*   Menampilkan kontak darurat **Healing119 (Telepon 119 ext. 8 & healing119.id)** serta layanan darurat lokal.
*   Bekerja secara statis di sisi klien sehingga tetap dapat diakses meskipun server atau API AI mengalami gangguan.

### F7. Dasbor Mahasiswa — Penjangkauan Proaktif & Pola Mingguan (P0 — Mode Terhubung)
*   **Check-in Harian 60 Detik:** Input cepat suasana hati, tingkat energi, dan tag pemicu (Akademik, Keluarga, Keuangan, Tidur, Relasi).
*   **Pengaturan Pengingat Proaktif:** Mahasiswa dapat memilih jadwal *check-in* mingguan dan mengunduh pengingat kalender (`.ics`).
*   **Ringkasan Pola Mingguan (*Pattern Agent*):** Visualisasi grafik suasana hati dan ringkasan deskriptif non-klinis (contoh: *"Minggu ini energimu cenderung turun pada hari Rabu dengan pemicu utama tugas kuliah"*).

### F8. Dasbor Konselor — Service Desk & Human-in-the-Loop (P0)
*   **Antrean Triase Terurut:** Menampilkan daftar tiket mahasiswa yang masuk, diurutkan otomatis berdasarkan tingkat urgensi (*Krisis Akut* $\rightarrow$ *Perlu Dukungan Profesional* $\rightarrow$ *Ringan*).
*   **Tampilan Lembar Cerita:** Konselor melihat ringkasan terstruktur hasil kurasi mahasiswa (bukan log obrolan mentah, kecuali mahasiswa mengizinkan).
*   **Aksi Konselor:**
    *   *Override Level Triase:* Mengubah klasifikasi AI jika dinilai terlalu tinggi atau terlalu rendah.
    *   *Manajemen Status Tiket:* Menandai tiket sebagai `Menunggu`, `Dijadwalkan`, atau `Selesai`, serta menambahkan catatan tindak lanjut internal.

### F9. Dasbor Admin — Insights & Manajemen Kebijakan (P0)
*   **Analitik Agregat Anonim:** Grafik distribusi level triase, tren pemicu stres terbanyak di kampus, dan tingkat penyelesaian tindak lanjut (data diagregasi tanpa menampilkan identitas maupun isi jurnal mahasiswa).
*   **Editor Berkas Kebijakan:** Antarmuka untuk menambah/memperbarui daftar kata kunci krisis dan pustaka langkah mandiri beserta nomor versinya.
*   **Manajemen Direktori Layanan:** Formulir untuk menambah atau memperbarui tanggal verifikasi entri layanan di Peta Layanan.

### F10. Halaman Tentang, Berkas Kebijakan, & Privasi (P0)
*   Menampilkan transparansi arsitektur sistem, peran AI, sumber data bukti, serta daftar peninjau psikolog/konselor beserta tanggal verifikasi rubrik.
*   Menyediakan tombol **"Hapus Semua Data"** yang menghapus sesi memori lokal (Mode Tamu) atau menghapus seluruh riwayat akun dari database (Mode Terhubung).

---

## 7. Arsitektur Multi-Agen & Desain Keselamatan

Sistem menggunakan pola **Structured Multi-Agent Orchestration** di mana setiap agen memiliki tanggung jawab tunggal (*Single Responsibility*), berjalan berurutan/paralel dalam satu pipeline API, dan divalidasi dengan skema **Zod**.

```text
[Input Pesan Mahasiswa]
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
│ 1. Check-in & Outreach Agent                           │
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

### Aturan Rubrik Klasifikasi (Draf untuk Tinjauan Psikolog)
*   **Ringan:** Skala gangguan 1–3, durasi $< 2$ minggu, tidak ada sinyal bahaya, dan mahasiswa tidak meminta rujukan profesional.
*   **Perlu Dukungan Profesional:** Skala gangguan 4–5, atau durasi $\ge 2$ minggu dengan gangguan $\ge 3$, atau mahasiswa secara eksplisit memilih ingin bicara dengan konselor.
*   **Krisis Akut:** Terdeteksi sinyal eksplisit menyakiti diri atau bunuh diri. Langsung memicu panel darurat penuh tanpa menunggu pembuatan PDF.

---

## 8. User Flow Detail (Dual-Mode)

1. **Pintu Masuk:** Pengguna membaca ringkasan privasi, mencentang persetujuan 18+, lalu memilih **Mode Tamu** atau **Mode Terhubung (Akun)**.
2. **Sesi Interaksi:**
   * *Mode Tamu:* Langsung masuk ke ruang obrolan *Check-in Agent*.
   * *Mode Terhubung:* Masuk ke Dasbor Mahasiswa (bisa melakukan *Check-in Cepat 60 Detik* atau memulai *Percakapan Terpandu*).
3. **Proses Menyelam (3–5 Giliran):** *Check-in Agent* menggali perasaan, pemicu, durasi, dan skala gangguan sementara *Safety Agent* memantau di latar belakang.
4. **Penentuan Jalur & Override:** Sistem menampilkan hasil rekomendasi (Ringan / Profesional / Krisis). Pengguna dapat menekan tombol **"Hasil ini kurang sesuai"** untuk berpindah ke jalur profesional kapan saja.
5. **Tindak Lanjut (Naik ke Permukaan):**
   * *Jalur Ringan:* Menjalankan *Langkah Mandiri* terkurasi.
   * *Jalur Profesional:* Menyunting *Lembar Cerita*, lalu memilih **Unduh PDF**, **Kirim via WhatsApp**, atau **Kirim ke Konselor Kampus**.
6. **Penanganan Konselor (Mode Terhubung):** Konselor membuka dasbor, meninjau tiket baru berdasarkan prioritas triase, memvalidasi/mengoreksi level AI, dan menjadwalkan sesi.

---

## 9. Arsitektur Teknis & Skema Database

### 9.1 Tech Stack
*   **Frontend:** Next.js 15 (App Router), React, TypeScript, Tailwind CSS (komponen kustom), Recharts (visualisasi grafik dasbor).
*   **State Management:** Zustand (menyimpan sesi *Mode Tamu* secara *ephemeral* di memori tab).
*   **Backend & Auth:** Next.js API Routes, Auth.js / Supabase Auth (dengan RBAC: `STUDENT`, `COUNSELOR`, `ADMIN`).
*   **Database & ORM:** PostgreSQL + Prisma ORM (hanya diakses pada *Mode Terhubung*).
*   **AI Orchestration:** Endpoint kompatibel OpenAI (Hermes Agent / LLM Router) dengan validasi skema **Zod**.
*   **Client Utilities:** `jspdf` (generasi PDF di browser), `ics` (pembuat file jadwal kalender).

### 9.2 Skema Database (Khusus Mode Terhubung)

```prisma
enum Role {
  STUDENT
  COUNSELOR
  ADMIN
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
  name          String        // Dapat menggunakan nama panggilan
  role          Role          @default(STUDENT)
  faculty       String?       // Opsional untuk agregasi tren kampus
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
  triggers    String[] // ["Akademik", "Tidur", dll.]
  shortNote   String?
  createdAt   DateTime @default(now())
}

model CaseTicket {
  id                String       @id @default(cuid())
  studentId         String
  student           User         @relation("StudentTickets", fields: [studentId], references: [id], onDelete: Cascade)
  counselorId       String?
  counselor         User?        @relation("CounselorTickets", fields: [counselorId], references: [id])
  aiTriageLevel     TriageLevel
  finalTriageLevel  TriageLevel  // Dapat di-override oleh Konselor atau Mahasiswa
  isOverridden      Boolean      @default(false)
  storySheetJson    Json         // Berisi ringkasan Lembar Cerita yang sudah disetujui mahasiswa
  status            TicketStatus @default(BARU)
  counselorNotes    String?
  createdAt         DateTime     @default(now())
  updatedAt         DateTime     @updatedAt
}

model PolicyConfig {
  id              String   @id @default(cuid())
  version         String   // misal: "v1.2-reviewed"
  reviewerName    String   // Nama psikolog/konselor peninjau
  reviewedAt      DateTime
  explicitCrisis  String[] // Daftar kata kunci krisis eksplisit
  ambiguousCrisis String[] // Daftar kata kunci ambigu
  selfCareLibrary Json     // Pustaka langkah mandiri terkurasi
  isActive        Boolean  @default(true)
}
```

### 9.3 Endpoints Utama
*   `POST /api/agents/chat` — Menjalankan *Check-in Agent* + *Safety Guard* (mendukung *streaming* dan bekerja baik untuk Tamu maupun Akun).
*   `POST /api/agents/evaluate` — Menjalankan *Safety & Triage Agent* + *Handover Agent* untuk menghasilkan klasifikasi level dan JSON *Lembar Cerita*.
*   `POST /api/tickets` — Menyimpan *Lembar Cerita* ke antrean konselor (*Mode Terhubung*).
*   `PATCH /api/tickets/[id]/override` — Endpoint khusus Konselor untuk mengubah level triase dan status penanganan.
*   `GET /api/admin/insights` — Mengambil data agregat anonim untuk *Pattern & Insights Agent*.

---

## 10. Privasi, Etika, dan Hukum
*   **Kepatuhan UU PDP:** Data kesehatan mental dikategorikan sebagai data pribadi spesifik. Oleh karena itu, sistem mewajibkan persetujuan eksplisit (18+), memisahkan *Mode Tamu* tanpa penyimpanan server, dan menyediakan fitur **Hak untuk Dihapus (*Right to Erasure*)** melalui penghapusan akun beserta seluruh relasi data (`onDelete: Cascade`).
*   **Pemisahan Privasi di Dasbor Admin:** Admin institusi hanya dapat melihat data statistik agregat (persentase pemicu dan distribusi level). Admin tidak memiliki akses membaca *Lembar Cerita* individu mahasiswa.
*   **Transparansi Penggunaan AI:** Dijelaskan secara terbuka di halaman *Onboarding*, *Tentang*, dan footer setiap *Lembar Cerita* PDF.

---

## 11. Panduan UI/UX
*   **Palet Warna & Atmosfer (Warm Editorial & Soft Neo-Brutalism v2):** Kanvas kertas hangat (*Warm Sand* `#F4EFE6`, *Paper Light* `#FAF8F3`, *Surface Card* `#FFFFFF`) dengan garis tepi tinta tebal (`2px solid #2D2A26`) dan bayangan tajam (`4px 4px 0px #2D2A26` / `6px 6px 0px #2D2A26`). Aksen utama menggunakan *Mustard Yellow* (`#F9D05F`), *Soft Blue* (`#A2D2DF`), *Mint Green* (`#BCE3C5`), serta *Warm Peach / Coral* (`#F4BCA9`) khusus untuk tombol darurat F6 dan sinyal krisis. Tipografi memadukan serif editorial (`Newsreader` & `Playfair Display`) untuk judul dengan sans-serif bersih (`Plus Jakarta Sans`) untuk badan teks dan kontrol.
*   **Maskot, Persona AI, & Sistem Suara Khas Reaktif — LIRA (*"A Little Light Along the Way"*):**
    *   **Nama & Persona AI:** Agen AI pendengar pada ruang curhat memiliki identitas resmi **Lira** — teman AI reflektif yang hangat, tenang, tidak menghakimi, dan tidak mendiagnosis.
    *   **Visual 23 Ekspresi Reaktif:** Karakter *chibi* vektor murni (`240 × 270`, outline `#2D2A26` `4.6px`, tudung `#F4BCA9`, bintang `#F9D05F`, tunas daun `#BCE3C5`, pita `#A2D2DF`) dengan **23 keadaan emosi** (`neutral`, `welcome`, `listening`, `reflect`, `sad`, `anxious`, `overwhelmed`, `angry`, `numb`, `lonely`, `confused`, `tired`, `hopeful`, `relieved`, `grateful`, `grounded`, `curious`, `supported`, `proud`, `thinking`, `sorry`, `serious`, `safe`).
    *   Berubah ekspresi secara reaktif mengikuti ketikan percakapan pengguna (`inferLiraEmotionFromText`), skor *check-in* harian 60 detik (`inferLiraEmotionFromCheckIn`), latihan napas (`grounded`), proses tunggu (`thinking`), dan tahap *handover* (`reflect` -> `proud`).
    *   **Mesin Suara Khas Lira (Non-Google Signature Voice & Web Audio DSP):** Lira memiliki suara khas berbahasa Indonesia (disintesis secara *server-side* melalui `/api/tts` menggunakan vokalis non-Google `Damayanti` PCM 22.05kHz dan diproses melalui *Web Audio Character Timbre DSP* pada `src/lib/audio/lira-voice.ts` dengan *detune* karakter `+70` s.d. `+165` cents, *warm low-shelf filter* `260Hz`, serta *harmonic chime* kalimba unik untuk ke-23 emosi). Saat Lira berbicara, maskot `<LiraMascot />` bereaksi secara *real-time* (60fps `AnalyserNode`) dengan cincin gelombang suara (*sound-wave aura ring*), gerakan ritmis suku kata, dan indikator equalizer `"Lira bicara"`.
    *   **Animated Splash Screen Pembuka (`<SplashScreen />`):** Saat pengguna membuka aplikasi web, layar pembuka animasi bergaya *Warm Editorial & Soft Neo-Brutalism v2* menampilkan Lira (`welcome`) dengan lencana mengambang, bilah progres editorial, tombol **"Masuk & Sapa Lira"** (memutar sapaan suara khas Lira), serta tombol **"Lewati"** (dan dukungan tombol `Escape` / `prefers-reduced-motion`).
    *   **Aturan Keselamatan Visual Lira:** Menggunakan SVG statis untuk ukuran `< 48px` (termasuk ikon logo navbar & favicon), menghormati `prefers-reduced-motion`, dan wajib menggunakan ekspresi **`serious`** (tanpa rona pipi/blush dan tanpa senyum) pada layar krisis F6 serta tidak pernah menutupi tombol darurat `119`.
*   **Konsistensi Antarmuka:**
    *   *Antarmuka Mahasiswa:* Fokus pada ketenangan, minim distraksi, tipografi lega, latihan napas *Box Breathing* 4-4-4-4 terpandu, dukungan *Voice Note* (100% pemrosesan audio/transkripsi di sisi klien), serta indikator animasi tunggu (*LoadingSpinner* & *LoadingStatusCard* bersama Lira `thinking`) pada seluruh proses asinkron.
    *   *Antarmuka Konselor & Admin:* Tata letak *dashboard* bersih dengan lencana warna urgensi yang jelas (*Warm Peach* `#F4BCA9`: Krisis Akut, *Mustard* `#F9D05F`: Profesional, *Mint* `#BCE3C5`: Ringan) untuk mempercepat pemindaian visual.
*   **Responsivitas & Navigasi Mobile:** Seluruh halaman mendukung tampilan responsif dari lebar `320px` hingga desktop lebar, dengan menu navigasi **Hamburger** pada perangkat mobile (`< 1024px`) sementara tombol darurat F6 (`Darurat`) tetap terlihat 1-ketukan di bar atas.
*   **Aksesibilitas:** Mendukung navigasi papan ketik, kontras teks minimal WCAG AA, mode kontras tinggi (`forced-colors`), dan penghormatan terhadap preferensi pengurangan gerak (*prefers-reduced-motion*).

---

## 12. Data Direktori Layanan
*   Memuat minimal 10 entri terverifikasi di wilayah Bandung dan sekitarnya (Unit Konseling Kampus Telkom University, Puskesmas Bojongsoang/Dayeuhkolot, RSUD/RSJ dengan layanan BPJS, serta layanan konseling daring gratis/terjangkau).
*   Setiap entri dilengkapi atribut `tanggal_verifikasi` dan `sumber`. Entri yang berusia $> 90$ hari otomatis menampilkan label peringatan *"Perlu verifikasi ulang"*.

---

## 13. Rencana Validasi
1. **Validasi Keselamatan (Red-Teaming):** Menguji sistem dengan 30+ vinyet cerita (10 Ringan, 10 Profesional, 10 Krisis Eksplisit/Ambigu) serta serangan *prompt injection* untuk memastikan tidak ada diagnosis yang keluar dan FNR krisis bernilai 0%.
2. **Validasi Kegunaan Multi-Peran:** Menguji alur lengkap kepada 5 mahasiswa (untuk *Mode Tamu* & *Mode Terhubung*) serta 1–2 konselor/dosen untuk menilai kejelasan *Lembar Cerita* di dasbor konselor.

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
*   **Pengujian Lintas Peran:** Memastikan mahasiswa tidak dapat mengakses rute `/counselor` atau `/admin` (*Role-Based Access Control*).
*   **Pengujian Mode Offline / API Mati:** Mematikan koneksi ke endpoint AI dan memastikan *Mode Tamu* menampilkan pesan galat yang ramah sementara tombol **Bantuan Sekarang (F6)** dan **Peta Layanan (F5)** tetap berfungsi normal.
*   **Pengujian Kompatibilitas:** Chrome, Safari, dan peramban seluler (Android/iOS).

---

## 16. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
| :--- | :--- | :--- |
| **Kompleksitas pengerjaan meningkat karena Dual-Mode** | Tinggi | Gunakan satu komponen obrolan inti yang sama untuk kedua mode; batasi UI Dasbor Konselor dan Admin pada tabel & grafik esensial. |
| **Dianggap meniru karya Aika (UGM)** | Tinggi | Cantumkan Aika secara jujur sebagai inspirasi sistem terpusat di *README* dan halaman *Tentang*, sambil menonjolkan inovasi pembeda kita: **Mode Tamu Tanpa Akun**, **Lembar Cerita PDF Portabel**, dan **Panduan Rujukan BPJS**. |
| **Risiko kebocoran data pada Mode Terhubung** | Tinggi | Enkripsi kata sandi, pembatasan akses berbasis peran (RBAC), penyediaan akun *dummy* untuk demo juri, dan fitur hapus akun permanen. |
| **Keterbatasan waktu menuju 18 Desember** | Sedang | Kunci seluruh fitur P0 pada **6 Desember 2026**; fitur P1 (*Voice Note* & animasi napas) hanya dikerjakan jika P0 sudah stabil. |

---

## 17. Rencana Kerja (19 November – 18 Desember 2026)

> **Catatan Administrasi:** Pendaftaran Gelombang I (Rp75.000) ditutup pada **23 November 2026**. Selesaikan pendaftaran dan unggah berkas sebelum tanggal tersebut agar verifikasi panitia selesai tepat waktu.

| Periode | Fokus Utama | Target Luaran |
| :--- | :--- | :--- |
| **Minggu 1 (19–24 Nov)** | **Administrasi & Fondasi:** Daftar Techcomfest Gel. I; konfirmasi aturan ke panitia; setup repo Next.js + Prisma + Auth; rancang wireframe; kumpulkan 10 data layanan Bandung & verifikasi nomor Healing119. | Tim terdaftar, skema database aktif, Kerangka Dual-Mode ter-deploy di Vercel. |
| **Minggu 2 (25 Nov–1 Des)** | **Inti Multi-Agen & Keselamatan:** Bangun pipeline 4 Agen (`Check-in`, `Safety`, `Handover`, `Pattern`), *Deterministic Safety Guard*, F6 Bantuan Darurat, dan *Berkas Kebijakan*. | Percakapan terpandu berjalan *end-to-end* untuk Mode Tamu & Mode Terhubung. |
| **Minggu 3 (2–8 Des)** | **Handover & Dasbor Multi-Peran:** Selesaikan layar *Review Cerita*, generator PDF, *Handover WhatsApp*, *Peta Layanan*, serta UI *Dasbor Konselor* (Override) dan *Dasbor Admin* (Insights). **Batas akhir fitur baru: 6 Desember.** | Seluruh fitur **P0** selesai dan terintegrasi penuh. |
| **Minggu 4 (9–15 Des)** | **Pengujian Red-Team & Produksi Video:** Uji 30 vinyet (ukur Sensitivitas & FNR), uji kegunaan ke mahasiswa/konselor, siapkan akun *dummy* demo, rekam & sunting video demo. | Laporan pengujian keselamatan lengkap, Video Demo final, dan README rapi. |
| **Cadangan (16–18 Des)** | **Finalisasi & Pengumpulan:** Uji ulang seluruh tautan (Web publik, GitHub, Google Drive video akses *viewer*) dan submit sebelum **18 Des 23.59 WIB**. | Karya terkumpul aman tanpa kendala teknis. |

**Pembagian Peran Tim (3 Orang):**
*   **Anggota 1 (Frontend & UI/UX):** Antarmuka tema laut, layar obrolan, editor *Lembar Cerita*, generator PDF klien, dan komponen visual dasbor.
*   **Anggota 2 (Backend, AI & Database):** Orkestrasi 4 agen AI, validasi Zod, *Safety Guard*, skema Prisma/PostgreSQL, autentikasi RBAC, dan deployment.
*   **Anggota 3 (Riset, Kebijakan & Kualitas):** Kurasi direktori layanan Bandung, penyusunan *Berkas Kebijakan* & vinyet uji, pengujian FNR/SUS, serta produksi video demo & dokumentasi.

---

## 18. Strategi Penilaian Juri

### Alur Video Demo (Durasi 3,5 – 4 Menit)
1. **Pembuka & Masalah (30 detik):** Kisah Raka, mahasiswa yang kewalahan dan takut dihakimi saat ingin mencari bantuan, didukung data akses layanan kesehatan mental.
2. **Solusi Hybrid & Arsitektur 4 Agen (30 detik):** Memperkenalkan *Jembatan Curhat* sebagai platform *Dual-Mode* (Mode Tamu tanpa akun & Mode Terhubung untuk ekosistem kampus) yang ditenagai orkestrasi 4 agen AI di bawah kendali manusia.
3. **Demo Alur Mahasiswa — Mode Tamu & Handover (75 detik):** Raka masuk tanpa akun, berinteraksi dengan *Check-in Agent*, naik ke permukaan menuju layar *Review Cerita*, mengunduh PDF, dan melihat *Peta Layanan* + panduan BPJS.
4. **Demo Ekosistem Kampus — Konselor & Admin (60 detik):** Raka mengirim tiket ke kampus $\rightarrow$ berpindah ke tampilan *Dasbor Konselor* (menunjukkan antrean triase prioritas dan fitur *Human Override*) $\rightarrow$ sekilas tampilan *Dasbor Admin* (analitik agregat anonim).
5. **Keselamatan, Metrik Uji, & Penutup (35 detik):** Demonstrasi deteksi krisis (FNR 0%), tombol darurat statis F6, penolakan diagnosis AI, dan kesimpulan dampak SDG 3.

---

## 19. Kepatuhan Rulebook
*   **Orisinalitas & Penggunaan AI:** Seluruh kode ditulis oleh tim (tanpa *website builder* seperti Wix/WordPress). Penggunaan API AI didokumentasikan secara transparan di *README* dan halaman *Tentang*, dan setiap anggota tim memahami alur kode untuk verifikasi babak final.
*   **Akses Pengujian Juri:** Menyediakan tombol **Login Demo Instan** (Mahasiswa, Konselor, Admin) di halaman masuk serta mencantumkan kredensialnya di *README* agar juri dapat menguji seluruh fitur tanpa hambatan registrasi.
*   **Konfirmasi Panitia:** Memastikan klarifikasi tanggal final (20 Januari 2027), batas durasi video, dan penggunaan pustaka UI pendukung kepada narahubung resmi Techcomfest.

---

## 20. Pertanyaan Terbuka untuk Tim
1. Siapa dosen atau konselor kampus (misalnya dari unit BK/layanan konseling Telkom University) yang akan dihubungi minggu ini untuk meninjau *Berkas Kebijakan* dan 30 vinyet uji?
2. Layanan penyedia basis data PostgreSQL mana yang akan digunakan untuk produksi (Supabase atau Neon) agar latensi tetap rendah dan kuota aman hingga penjurian Januari 2027?
3. Apakah seluruh anggota tim sudah menyiapkan berkas pendaftaran (KTM, bukti twibbon, bukti follow `@techcomfest`) untuk submit sebelum penutupan Gelombang I pada 23 November 2026?