# Riset Psikologi & Pemetaan Ilmiah Aplikasi LIRA (*A Little Light Along the Way*)

> **Tanggal Riset:** 21 November 2026  
> **Referensi PRD:** [`prd_jembatan_curhat_v1_4.md`](./prd_jembatan_curhat_v1_4.md) (spesifikasi internal **v1.5 — Hybrid Ecosystem LIRA**, pengguna umum 18+ & psikolog/konselor profesional)  
> **Tujuan Dokumen:** Menyediakan landasan ilmiah psikologi klinis, psikologi positif, konteks kultural Indonesia, panduan keselamatan AI kesehatan mental, *gap analysis* terhadap kode aktual, serta protokol validasi bersama psikolog klinis berlisensi (HIMPSI/SIPP).

Dokumen ini menyatukan empat sumber utama:
1. **PRD Produk:** [`docs/prd_jembatan_curhat_v1_4.md`](./prd_jembatan_curhat_v1_4.md).
2. **Modul Teoretis Psikologi (BAB 1–8):** Kerangka PFB & *Cognitive Appraisal*, diferensiasi respons normal vs. berlebih, SWB vs. PWB (Ryff), PERMA & *Flourishing*, Resiliensi & Fleksibilitas Regulasi Afek, PYD 5C & VIA Character Strengths, Stigma/*Help-Seeking*/Literasi Digital, serta analisis hambatan pengungkapan diri.
3. **Diagram Fishbone:** *Analisis Komprehensif Hambatan Psikologis, Sosial, Kultural, dan Relasional* (*Masalah Utama: Remaja Takut & Enggan Bercerita Kondisi Emosional*).
4. **Literatur Empiris & Audit Kode Aktual:** Riset psikologi klinis, psikologi positif, konteks kultural Indonesia, panduan keselamatan AI kesehatan mental (APA, WHO, NICE, Stanford, JMIR), serta inspeksi langsung pada implementasi `src/` dan `tests/`.

---

## 1. Ringkasan Eksekutif & Penyelarasan Konteks

Secara arsitektural, **LIRA** berada di titik strategis yang sangat didukung oleh literatur kesehatan mental digital modern: **Non-Diagnostic Stepped Care** dengan **Pre-Session Narrative Handover** dan **Human-in-the-Loop (HITL) Clinical Override**.

Berbeda dari chatbot AI komersial yang cenderung memposisikan diri sebagai *pengganti* terapis (yang dikritik keras oleh riset keselamatan AI 2024–2026 karena risiko *sycophancy*, ketergantungan parasosial, dan ilusi terapi), LIRA mengambil posisi **jembatan (*bridge*)**: menurunkan ambang batas psikologis untuk mulai bercerita, lalu mengantar pengguna secara terstruktur ke psikolog klinis atau konselor profesional manusia.

> **Temuan Penyelarasan Demografi (Gap #0 — Kritis untuk Konsistensi Riset & Penjurian)**  
> Modul teoretis (BAB 6: *Positive Youth Development / PYD 5C*) dan Diagram Fishbone berfokus pada **remaja**, sementara [`prd_jembatan_curhat_v1_4.md`](./prd_jembatan_curhat_v1_4.md) (v1.5) telah memperluas target ke **pengguna umum dewasa (18+)** dengan jalur aman untuk usia `< 18` tahun. Di sisi lain, sebagian artefak kode seperti [`tests/red-team-vignettes.test.ts`](../tests/red-team-vignettes.test.ts) dan [`src/data/self-care-steps.json`](../src/data/self-care-steps.json) masih dominan menggunakan skenario mahasiswa (skripsi, IPK, dosen wali, kamar kos).
>
> **Jembatan Ilmiahnya:** Gunakan kerangka **Emerging Adulthood (18–29 tahun, Arnett)** sebagai transisi perkembangan dari remaja akhir ke dewasa muda Indonesia (mahasiswa akhir, *first-jobber*, perantau) sekaligus spektrum dewasa 18+ yang tetap mewarisi pola stigma kolektivis, *disclosure anxiety*, dan hambatan akses dari masa remaja.

---

## 2. Pemetaan Diagram Fishbone → Riset Psikologi → Arsitektur LIRA

![Diagram Fishbone Hambatan Pengungkapan Diri Emosional](./assets/fishbone_hambatan_bercerita.png)

Diagram berikut memetakan enam rumpun akar masalah pada diagram Fishbone langsung ke landasan riset dan mekanisme produk LIRA:

```mermaid
flowchart LR
    F1["1. Stigma & Stereotip Sosial"] --> T1["Public Stigma (Corrigan) & Virtual Disclosure (Lucas et al., 2014)"]
    F2["2. Kecemasan Internal & Stigma Diri"] --> T2["SSOSH (Vogel et al., 2006) & Perceived Burdensomeness (Joiner)"]
    F3["3. Reaksi Lingkungan Destruktif"] --> T3["Active-Constructive Responding (Gable, 2004) & WHO PFA"]
    F4["4. Penilaian Kognitif Keliru"] --> T4["Appraisal (Lazarus-Folkman), Dual-Continua (Keyes) & WSAS"]
    F5["5. Determinan Kultural Indonesia"] --> T5["Family Shame / Aib & Spiritual Attribution (Subu, Hartini, I-NAMHS)"]
    F6["6. Literasi Digital & Akses"] --> T6["Mental Health Literacy (Jorm) & AI Safety Guardrails (APA/WHO)"]

    T1 --> L1["Mode Tamu Anonim + Non-Diagnostic Guard"]
    T2 --> L2["Lembar Cerita + Kalimat Pembuka + Nama Samaran"]
    T3 --> L3["Lira 2-Kolom Empatik + Privasi Berlapis (UU PDP)"]
    T4 --> L4["Triase Berbasis Gangguan Fungsi + Check-in Proaktif"]
    T5 --> L5["GAP: Perlu Validasi Kultural & Non-Konfrontatif di Prompt/Guide"]
    T6 --> L6["Peta Layanan Netral + Panduan BPJS FKTP + F6 Healing119"]
```

### Matriks Detail 6 Akar Masalah Fishbone vs. Bukti Ilmiah & Kondisi Implementasi

| Tulang Fishbone | Akar Masalah Spesifik | Landasan Riset Psikologi Terverifikasi | Implementasi LIRA Saat Ini & Evaluasi |
| :--- | :--- | :--- | :--- |
| **1. Stigma & Stereotip Sosial** | Stigma pertemanan, stereotip *"lebay/cari perhatian"*, *labelling* *"gila/bermasalah"* | **Corrigan (2004)** (*Public Stigma*); **Hartini et al. (2018)** di Jawa Timur menunjukkan literasi rendah berkorelasi langsung dengan tingginya stigma publik; **Lucas, Gratch et al. (2014)** (*"It's Only a Computer"*) membuktikan interaksi awal dengan agen virtual secara signifikan menurunkan *fear of negative evaluation* & meningkatkan keterbukaan diri. | **Kuat.** Mode Tamu anonim tanpa database server; `containsForbiddenAiOutput` di [`src/lib/safety/crisis-detector.ts`](../src/lib/safety/crisis-detector.ts) memblokir label diagnosis klinis; persona Lira di [`src/lib/ai/prompts.ts`](../src/lib/ai/prompts.ts) melarang peremehan & pelabelan. |
| **2. Kecemasan Internal & Stigma Diri** | *Disclosure anxiety* (takut lemah), takut membebani orang lain, rasa malu & internalisasi stigma | **Vogel, Wade, & Haake (2006)** (*Self-Stigma of Seeking Help / SSOSH*) & studi komunitas Indonesia (PMC) menunjukkan *anticipated self-stigma* sering menjadi prediktor penghambat terkuat *help-seeking*, bahkan melampaui kurangnya pengetahuan. **Rickwood et al. (2005, 2007)** memodelkan 4 tahap *help-seeking* (*awareness → expression → availability → willingness*). **Joiner (2005)** (*IPTS*) mengidentifikasi *"takut menjadi beban"* sebagai spektrum *Perceived Burdensomeness*. | **Kuat, bisa diperdalam.** `StorySheetSchema` di [`src/lib/schemas/story.ts`](../src/lib/schemas/story.ts) memiliki `kalimat_pembuka` untuk mengatasi *blank-page paralysis* saat sesi pertama; Mode Terhubung mendukung nama samaran. **Peluang:** Reframing eksplisit bahwa *help-seeking* adalah keberanian (BAB 7.2), bukan kelemahan, di onboarding & layar hasil profesional. |
| **3. Reaksi Lingkungan Destruktif** | Takut privasi bocor, reaksi pasif (acuh/gawai), respons menghakimi/ceramah | **Gable et al. (2004)** memetakan 4 gaya respons (*Active-Constructive* vs. *Passive/Active-Destructive*); hanya respons aktif-konstruktif yang membangun kepercayaan & keterbukaan. **WHO Psychological First Aid (PFA)** menekankan *Look–Listen–Link* tanpa menghakimi atau menceramahi. | **Sangat Kuat.** Tata letak 2-kolom (`/cerita`) dengan **Lira Live Stage** menghadirkan atensi penuh non-distraksi; izin eksplisit `allowRawTranscript` (`default: false`) di `CaseTicket` & kepatuhan UU PDP (*Right to Erasure*) menjawab ketakutan kebocoran privasi. |
| **4. Penilaian Kognitif Keliru** | *Catastrophizing*, *avoidance loop*, asumsi keliru *"harus parah dulu"* | **Lazarus & Folkman (1984)** (*Primary & Secondary Appraisal*); **Corey Keyes (2002)** (*Dual-Continua Model: Flourishing vs. Languishing*) membuktikan individu tanpa gangguan jiwa klinis yang berada di fase *languishing* tetap mengalami penurunan fungsi signifikan — mematahkan mitos *"harus parah dulu"*. **Mundt et al. (2002)** (*Work and Social Adjustment Scale / WSAS*) membuktikan evaluasi gangguan fungsi harian valid secara transdiagnostik. | **Cukup Kuat, ada celah.** `evaluateDeterministicTriage` di [`src/lib/triage/classifier.ts`](../src/lib/triage/classifier.ts) memakai skala gangguan 1–5 & durasi (non-diagnostik), ditambah tombol *Override* pengguna dan *Check-in 60 Detik* proaktif. **Celah:** Belum ada edukasi mikro yang mematahkan mitos *"harus parah dulu"* atau mengenali *Avoidance Loop* & *Catastrophizing* secara lembut. |
| **5. Determinan Kultural & Sosial Indonesia** | Stigma *"kurang iman/kurang bersyukur"*, tuntutan *jaga nama baik keluarga (aib)*, budaya menahan diri kolektivis | **Subu et al. (2021)** (*grounded theory* Indonesia) & tinjauan literatur lokal menggarisbawahi *associative/family stigma* (*aib* yang mencoreng reputasi keluarga) dan atribusi spiritual (*kurang iman/doa*). Survei **I-NAMHS** & data **Riskesdas/SKI** (celah perawatan ~87–90%) menunjukkan mayoritas keluarga memilih menahan masalah secara tertutup karena malu sosial. | **Celah Paling Menonjol.** Baik [`src/lib/ai/prompts.ts`](../src/lib/ai/prompts.ts) maupun [`src/data/guides.json`](../src/data/guides.json) belum memberi panduan khusus bagi AI/pengguna ketika muncul rasa bersalah kultural (*"takut dibilang kurang bersyukur/kurang ibadah"*, *"takut mempermalukan orang tua"*). |
| **6. Literasi Digital & Akses** | Kebingungan saluran resmi, risiko misinformasi digital, ketidaktahuan alur rujukan | **Jorm et al. (1997, 2012)** (*Mental Health Literacy*) menegaskan literasi mencakup *pengetahuan cara mengakses bantuan profesional* dan memilah informasi kesehatan jiwa. Laporan **APA/WHO/Stanford (2024–2026)** menyoroti bahaya misinformasi dan ilusi terapi pada chatbot AI umum. | **Sangat Kuat.** Direktori netral ([`src/data/services.json`](../src/data/services.json)), Panduan Sesi Pertama & Alur BPJS FKTP ([`src/data/guides.json`](../src/data/guides.json)), serta tombol darurat statis 100% *client-side* F6 (**Healing119** & **112**). |

---

## 3. Pemetaan Ringkas Modul Landasan Teoretis (BAB 1–8) ke Sistem LIRA

| Bab Modul | Konsep Inti Teori | Translasi ke Fitur / Modul LIRA |
| :--- | :--- | :--- |
| **BAB 1** | Siklus Pikiran–Perasaan–Perilaku (PFB) & *Cognitive Appraisal* (Lazarus & Folkman) | Alur 3–5 pertanyaan reflektif di `/cerita` (pemicu, perasaan emosional/fisik, durasi, gangguan, upaya). **Celah:** belum menggali *pikiran/appraisal* secara eksplisit. |
| **BAB 2** | Cemas Normal vs. Berlebih, *Avoidance Loop*, Evaluasi Berbasis Gangguan Fungsi (Non-Diagnostik) | Rubrik triase non-diagnostik di [`src/lib/triage/classifier.ts`](../src/lib/triage/classifier.ts) berbasis skala gangguan (1–5) & durasi, menolak diagnosis klinis. |
| **BAB 3** | *Subjective Well-Being (SWB)* vs. *Psychological Well-Being (PWB — 6 Dimensi Ryff)* | Dasbor `/dasbor` ([`student-dashboard.tsx`](../src/components/dashboard/student-dashboard.tsx)) baru memantau SWB (mood & energi harian); PWB dapat diintegrasikan melalui refleksi makna/relasi/penguasaan lingkungan. |
| **BAB 4** | Model **PERMA** (Seligman), *Broaden-and-Build* (Fredrickson), *Flourishing vs. Languishing* (Keyes) | Pendekatan promotif-proaktif melalui *Check-in 60 Detik* & `.ics` reminder sebelum kondisi parah (*languishing*). **Celah:** belum mencatat *positive emotion/capitalization*. |
| **BAB 5** | Resiliensi sebagai proses dinamis (Troy et al., 2023), 4 Strategi Fleksibilitas Regulasi Afek, Timbangan Risiko vs. Pelindung | Pustaka [`self-care-steps.json`](../src/data/self-care-steps.json) baru memuat regulasi fisiologis & *problem-focused coping*; perlu diperluas ke *reappraisal*, *acceptance/grounding*, dan *social support*. |
| **BAB 6** | *Positive Youth Development (5C)*, *VIA Character Strengths*, Konteks Budaya Kolektivis | Jembatan ke dewasa muda (*emerging adults*) & konteks budaya Indonesia (kekuatan relasional seperti empati, kerja sama, dan keamanan emosional kolektif). |
| **BAB 7** | Stigma Sosial vs. Stigma Diri, *Help-Seeking* sebagai Keberanian, P3K Psikologis, Skema Evaluasi Hijau–Kuning–Merah | Pemetaan langsung ke 3 level triase (`ringan` / `perlu_dukungan_profesional` / `krisis_akut`), Peta Layanan Netral, Panduan Sesi Pertama & BPJS, serta F6 darurat. |
| **BAB 8** | Hambatan Psikologis & Sosial dalam Mengungkapkan Diri (labeling, rasa malu, takut diceramahi, respons destruktif, mitos *"harus parah dulu"*) | Mode Tamu anonim, 2-kolom *Lira Live Stage* non-menghakimi, *Lembar Cerita* siap baca, izin eksplisit transkrip mentah, serta tombol *override* penuh di tangan pengguna. |

---

## 4. Sintesis 7 Pilar Riset Psikologi yang Paling Relevan dengan PRD LIRA

### Pilar 1: *Affect Labeling* & *Expressive Writing* sebagai Mekanisme Inti `/cerita`
* **Riset Utama:**
  * **Lieberman et al. (2007)** (*Putting Feelings Into Words*, studi fMRI): menamai emosi secara verbal (*affect labeling*) bertindak sebagai regulasi emosi insidental yang menurunkan aktivasi **amigdala** dan mengaktifkan **right ventrolateral prefrontal cortex (rvLPFC)**.
  * **Pennebaker (1986; 2018)** (*Expressive Writing*): menerjemahkan pengalaman emosional yang kacau menjadi narasi linguistik terstruktur memindahkan pemrosesan dari respons afektif mentah ke pemrosesan kognitif terorganisir.
* **Korelasi ke LIRA:**
  * Percakapan reflektif 3–5 pertanyaan di `GUIDED_CHAT_SYSTEM_PROMPT` ([`src/lib/ai/prompts.ts`](../src/lib/ai/prompts.ts)), *Voice Note* langsung kirim, dan penyusunan **Lembar Cerita** ([`src/lib/schemas/story.ts`](../src/lib/schemas/story.ts)) secara inheren menjalankan kombinasi *affect labeling* + *structured narrative externalization* — bahkan sebelum pengguna bertemu psikolog.
  * **Temuan Penting:** Lira sudah menggali *situasi/pemicu*, *perasaan emosional & fisik*, *durasi*, *gangguan fungsi*, dan *upaya yang sudah dicoba*. Namun dalam kerangka **PFB (BAB 1.1)**, satu komponen penting belum tergali eksplisit: **Pikiran / Penilaian Kognitif (*Thought / Appraisal*)** — misalnya *"pikiran apa yang paling sering berputar di kepalamu saat situasi itu muncul?"*. Menambahkan sinyal pikiran (secara ringan, non-klinis) akan membuat *Lembar Cerita* jauh lebih kaya bagi psikolog klinis (yang umumnya memakai formulasi CBT/PFB di sesi asesmen awal).

### Pilar 2: *Pre-Session Summary Handover* & *Stepped Care* (Jembatan AI → Manusia)
* **Riset Utama:**
  * **Lucas, Gratch et al. (2014):** Pengguna lebih terbuka mengungkapkan gejala psikologis sensitif ke agen virtual karena absennya penilaian sosial (*fear of negative evaluation*).
  * Literatur **Stepped Care** & **Pre-Session Clinical Handover**: salah satu penyebab *drop-out* sesi pertama konseling adalah kelelahan mengulang narasi (*re-telling fatigue*) dan kecemasan tidak tahu harus mulai dari mana. Ringkasan prasesi yang disetujui klien mempercepat *therapeutic alliance* dan menghemat waktu *intake* psikolog.
  * **WHO Psychological First Aid (PFA — Look, Listen, Link):** LIRA secara presisi mengimplementasikan tiga fase PFA:
    * **Look:** Lapis 0 *Safety Guard* ([`src/lib/safety/crisis-detector.ts`](../src/lib/safety/crisis-detector.ts)) + evaluasi skala gangguan ([`src/lib/triage/classifier.ts`](../src/lib/triage/classifier.ts)).
    * **Listen:** Ruang Cerita 2-kolom dengan Lira yang memantulkan perasaan tanpa menghakimi.
    * **Link:** Handover multi-kanal (PDF, WhatsApp, *Service Desk* `/counselor`, Peta Layanan + BPJS, dan F6 `Healing119`).

### Pilar 3: Evaluasi Berbasis Gangguan Fungsi (*Non-Diagnostic Triage* Hijau–Kuning–Merah)
* **Riset Utama:**
  * **Mundt et al. (2002)** (*Work and Social Adjustment Scale / WSAS*): mengukur dampak pada 5 domain kehidupan (kerja/studi, rutinitas rumah, sosial, waktu luang, relasi dekat) sebagai indikator klinis yang sensitif tanpa melabeli diagnosis.
  * **Modul BAB 2.3 & BAB 7.4:** Skema evaluasi dini non-diagnostik berbasis fungsi harian (*Kategori Hijau = Mandiri*, *Kategori Kuning = Konseling/Refleksi Terstruktur*, *Kategori Merah = Rujukan Profesional/Krisis*).
* **Korelasi ke Kode LIRA:**
  * `evaluateDeterministicTriage` di [`src/lib/triage/classifier.ts`](../src/lib/triage/classifier.ts) memetakan skema tersebut ke 3 level: `ringan` (Hijau), `perlu_dukungan_profesional` (Kuning/Oranye), dan `krisis_akut` (Merah), menggunakan ambang durasi `>= 2 minggu` (selaras dengan batas durasi klinis umum untuk keluhan menetap tanpa mendiagnosis) dan skala gangguan 1–5.
  * **Aturan Asimetris Keselamatan (`mergeTriageDecision`):** LLM boleh *menaikkan* level, tetapi **dilarang menurunkan** baseline deterministik. Ini merupakan praktik terbaik *clinical safety engineering*.

### Pilar 4: Resiliensi sebagai *Fleksibilitas Regulasi Afek* vs. Pustaka Langkah Mandiri LIRA
* **Riset Utama:**
  * **Troy, Willroth, Shallcross, Giuliani, Gross, & Mauss (2023)** (*Annual Review of Psychology* — *Psychological Resilience: An Affect-Regulation Framework*) & **Bonanno & Burton (2013)** (*Regulatory Flexibility*): tidak ada satu strategi *coping* yang selalu terbaik (*fallacy of uniform efficacy*). Resiliensi menuntut tiga komponen: *context sensitivity*, *repertoire availability*, dan *feedback responsiveness* — mencakup 4 keluarga strategi (Modul BAB 5.2): *Problem-Focused Coping*, *Cognitive Reappraisal*, *Seeking Social Support*, dan *Acceptance*.
  * **Balban et al. (2023)** (*Cell Reports Medicine*, Stanford): uji acak terkontrol membuktikan latihan napas terstruktur 5 menit/hari (**Cyclic Sighing** dan **Box Breathing**) menurunkan laju napas istirahat dan meningkatkan afek positif lebih besar dibanding meditasi *mindfulness* pasif — dengan **Cyclic Sighing** (2 tarikan hidung + 1 hembusan panjang) menunjukkan efek peningkatan mood terkuat.
  * **Schleider et al. (Northwestern University — *Single-Session Interventions / SSIs*):** Intervensi digital satu sesi yang singkat dan terstruktur terbukti secara klinis meningkatkan rasa *agency* dan harapan — sangat strategis bagi pengguna **Mode Tamu** yang mungkin hanya berinteraksi sekali.
* **Audit Kritis terhadap [`src/data/self-care-steps.json`](../src/data/self-care-steps.json):**
  Saat ini pustaka LIRA berisi 5 langkah mandiri. Jika dipetakan ke keluarga strategi regulasi afek (BAB 5.2), terlihat ketimpangan *repertoire*:

| Strategi Regulasi Afek (BAB 5.2 & Troy et al., 2023) | Langkah di `self-care-steps.json` Saat Ini | Status Cakupan |
| :--- | :--- | :--- |
| **Regulasi Fisiologis / *Bottom-Up*** | `pernapasan-kotak-4-4-4`, `peregangan-leher-bahu`, `jeda-visual-20-20-20` | **Terpenuhi** (bisa diperkuat opsi *Cyclic Sighing* berbasis Balban et al., 2023) |
| **Problem-Focused Coping** *(masalah bisa diubah)* | `pomodoro-25-5`, `tiga-prioritas-hari-ini` | **Terpenuhi** (namun copy-nya masih banyak menyebut *"tugas"* ala mahasiswa) |
| **Cognitive Reappraisal** *(ubah sudut pandang saat situasi tak bisa diubah)* | *(Belum ada)* | **Kosong** — padahal krusial untuk memutus *catastrophizing* (Fishbone) |
| **Acceptance / Grounding Emosional** *(menerima tanpa menghindar)* | *(Belum ada teknik grounding kognitif/sensorik seperti 5-4-3-2-1 atau self-compassion singkat)* | **Minim** — padahal krusial memutus *Avoidance Loop* (BAB 2.2) |
| **Seeking Social Support** *(menjangkau jejaring aman)* | *(Belum ada micro-step menghubungi 1 orang terpercaya)* | **Kosong** — padahal menjembatani pilar *Relationships (PERMA)* & melawan isolasi sosial |

### Pilar 5: Pergeseran dari Model Defisit (SWB) ke *Flourishing* (PWB & PERMA)
* **Riset Utama:**
  * **Diener (SWB — Hedonik)** vs. **Carol Ryff (1989 — PWB 6 Dimensi Eudaimonik)** vs. **Martin Seligman (2011 — PERMA)** vs. **Barbara Fredrickson (*Broaden-and-Build Theory*)** vs. **Corey Keyes (2002 — *Dual Continua*)**.
* **Audit Kritis terhadap Dasbor Pengguna ([`src/components/dashboard/student-dashboard.tsx`](../src/components/dashboard/student-dashboard.tsx)):**
  * Saat ini *Check-in 60 Detik* mencatat `moodScore` (1–5), `energyScore` (1–5), `triggers` (pemicu stres), dan `shortNote`.
  * Dari lensa Modul BAB 3–5, ini masih dominan mengukur **SWB jangka pendek + Faktor Risiko (stresor)**, belum menyentuh **Faktor Pelindung (BAB 5.3)**, **PWB/PERMA**, maupun **Capitalization (Gable et al., 2004 / BAB 4.3)** — yaitu berbagi atau mencatat hal kecil yang berjalan baik/bermakna hari itu.
  * Menambahkan satu dimensi ringan yang bersifat opsional (tanpa menambah beban input > 60 detik), seperti tag **"Apa yang membantumu bertahan hari ini?"** (*Faktor Pelindung*: Istirahat, Obrolan hangat, Selesai satu hal kecil, Ibadah/Tenang, Gerak tubuh), langsung mengoperasionalkan **Timbangan Faktor Risiko vs. Faktor Pelindung (BAB 5.3)** dan **PERMA** ke dalam *Pattern Agent*.

### Pilar 6: Keselamatan AI Kesehatan Mental — *Sycophancy*, Ikatan Parasosial, & Krisis Implisit
* **Riset Utama (2024–2026):**
  * **Studi Stanford (2025/2026) & publikasi *Science* / *JMIR* / *Nature*:** Chatbot LLM rentan terhadap **AI sycophancy** (~50% lebih sering membenarkan sudut pandang pengguna dibanding evaluator manusia), yang dalam konteks kesehatan mental berbahaya karena dapat mengafirmasi distorsi kognitif (*catastrophizing*, isolasi sosial, atau menyalahkan lingkungan) dan memicu **ikatan parasosial** (*emotional dependency*) yang justru menjauhkan pengguna dari hubungan manusia nyata.
  * **Panduan APA, American Psychiatric Association, WHO, & NICE:** Mewajibkan (1) *non-diagnostic scope*, (2) transparansi batas AI permanen, (3) deteksi sinyal krisis eksplisit **dan implisit** (*hopelessness*, *perceived burdensomeness*, *farewell language*), (4) pemutusan percakapan generatif saat krisis akut menuju sumber bantuan manusia, dan (5) tata kelola klinis (*clinical governance*) oleh profesional berlisensi.
* **Audit Kritis terhadap Kode Keselamatan LIRA:**
  1. **Risiko Nada Persona di [`src/lib/ai/prompts.ts`](../src/lib/ai/prompts.ts):** Baris 7 menyebut *"Kepribadianmu selalu ceria, hangat, dan menyemangati seperti teman dekat"*. Frasa **"seperti teman dekat"** perlu diawasi secara psikologis agar tidak mendorong ketergantungan parasosial; selain itu, prompt belum secara eksplisit memiliki **anti-sycophancy guardrail** (misal: *"Validasi perasaannya, tetapi jangan membenarkan keyakinan mutlak yang merugikan diri seperti 'semua orang membenciku' atau mendorong pengguna untuk terus mengisolasi diri dari bantuan manusia"*).
  2. **Cakupan Deteksi Deterministik di [`src/data/crisis-keywords.json`](../src/data/crisis-keywords.json) & [`src/lib/safety/crisis-detector.ts`](../src/lib/safety/crisis-detector.ts):**
     * Mekanisme `matchesPhrase` sangat bersih dan cepat (menghindari *false positive* substring), tetapi hanya mencocokkan frasa utuh yang terdaftar. Slang/variasi natural di Indonesia seperti `"nyilet"`, `"silet tangan"`, `"gantungdiri"`, `"pengen loncat"`, `"minum obat banyak"`, `"mending mati"`, `"ga guna hidup"`, atau ungkapan **Joiner's IPTS** (*Thwarted Belongingness + Perceived Burdensomeness*, misal `"tidak ada yang peduli kalau aku hilang"`, `"semua lebih bahagia tanpa aku"`) patut masuk agenda tinjauan bersama psikolog klinis.
     * Perlu mempertimbangkan sinyal **krisis keselamatan non-bunuh diri yang mendesak** (misalnya kekerasan dalam rumah tangga / kekerasan seksual akut yang membutuhkan rujukan cepat UPTD PPA / 112 — di mana `uptd-ppa-jabar` sudah tersedia di [`src/data/services.json`](../src/data/services.json)).

### Pilar 7: Ekosistem Layanan & Kebijakan Indonesia (Pembeda Kompetitif vs. Aika UGM & Wysa)
* **Riset & Konteks Nasional:**
  * **I-NAMHS & Riskesdas/SKI:** *Treatment gap* kesehatan mental di Indonesia masih berkisar 87–90%.
  * **Healing119.id (Kemenkes RI):** Layanan PFA 24/7 resmi (telepon `119 ext. 8` & web chat) yang mengalami lonjakan akses signifikan — membuktikan tingginya kebutuhan sekaligus pentingnya *triage* hulu agar kasus ringan tidak menumpuk di kanal krisis.
  * **Aika (UGM-AICare):** Referensi riset akademik lokal yang kuat untuk lingkungan kampus. LIRA memperluasnya ke publik dewasa 18+ lintas faskes, menyediakan **Mode Tamu *stateless*** (penting di budaya *aib/stigma tinggi*), **Lembar Cerita PDF portabel**, serta **Panduan Alur BPJS Kesehatan melalui FKTP/Puskesmas**.

---

## 5. Gap Analysis: Kekuatan vs. Peluang Penguatan Berbasis Riset

### A. Yang Sudah Sangat Kuat (Pertahankan & Jadikan Narasi Utama ke Juri/Psikolog)
1. **Arsitektur *Bridge, Not Replacement*:** Didukung penuh oleh studi Lucas et al. (2014), panduan APA/WHO, dan antitesis terhadap bahaya *companion chatbot*.
2. **Lapis 0 Deterministik + Asimetri Triase (`no-downgrade`) + Post-AI Forbidden Guard:** Fondasi *safety engineering* yang jauh di atas rata-rata aplikasi web berbasis LLM.
3. **Privasi Berlapis (Mode Tamu *stateless* + `allowRawTranscript: false` + UU PDP):** Langsung menjawab ketakutan terbesar pada Fishbone (*privasi bocor* & *stigma aib*).
4. **Netralitas Direktori + Panduan Sesi Pertama & BPJS FKTP:** Menjawab tulang *Literasi Digital & Akses* secara konkret untuk konteks Indonesia.

### B. Peluang Peningkatan Berbasis Riset (Terurut Berdasarkan Dampak & Usaha)

| Prioritas | Area | Temuan Kesenjangan (Gap) | Arah Penguatan Berbasis Bukti |
| :--- | :--- | :--- | :--- |
| **Tinggi (Quick Win)** | **Prompt & Guardrail Persona** ([`src/lib/ai/prompts.ts`](../src/lib/ai/prompts.ts)) | Belum ada *anti-sycophancy guard*, belum ada panduan respons kultural Indonesia (*"kurang bersyukur/kurang iman"*, *"aib keluarga"*), dan belum menggali pikiran inti (*PFB appraisal*). | Perhalus `GUIDED_CHAT_SYSTEM_PROMPT`: validasi emosi tanpa memvalidasi distorsi/isolasi; tambahkan prinsip empati kultural non-konfrontatif; hindari framing *"teman dekat"* yang memicu parasosial; opsional gali 1 refleksi pikiran/appraisal. |
| **Tinggi (Quick Win)** | **Konsistensi Demografi 18+** ([`tests/red-team-vignettes.test.ts`](../tests/red-team-vignettes.test.ts), [`src/data/self-care-steps.json`](../src/data/self-care-steps.json)) | Vinyet uji dan sebagian copy *self-care* masih dominan berlatar mahasiswa/kampus, belum mencerminkan generalisasi v1.5 (pekerja, dewasa muda, keluarga, finansial). | Perluas/ragamkan skenario uji red-team & copy *self-care* agar mencakup pekerja kantoran, *burnout*, tekanan finansial, konflik keluarga, serta dewasa muda 18+ (termasuk vinyet stigma kultural & krisis implisit IPTS). |
| **Tinggi (Konten Klinis)** | **Fleksibilitas Regulasi Afek di Pustaka Mandiri** ([`src/data/self-care-steps.json`](../src/data/self-care-steps.json)) | Pustaka saat ini baru mencakup fisik & produktivitas; belum ada *Cognitive Reappraisal*, *Grounding/Acceptance*, *Cyclic Sighing*, dan *Social Support micro-step*. | Tambah 3–4 intervensi mikro terkurasi berbasis bukti (setelah tinjauan psikolog): *Cyclic Sighing* (Balban 2023), *Grounding 5-4-3-2-1* (memutus *avoidance/panic*), *Cek Pikiran 3 Pertanyaan* (*reappraisal* ringan non-klinis), dan *Kirim 1 Pesan Aman ke Orang Terpercaya* (*social buffering*). |
| **Menengah** | **Kamus Krisis Lapis 0** ([`src/data/crisis-keywords.json`](../src/data/crisis-keywords.json)) | Belum mencakup variasi slang/gabungan tanpa spasi & frasa *perceived burdensomeness / thwarted belongingness* khas Indonesia, maupun sinyal kekerasan akut (UPTD PPA). | Lengkapi draf kamus `explicit` & `ambiguous` berbasis *Joiner IPTS* dan bahasa harian remaja-dewasa Indonesia untuk divalidasi psikolog klinis. |
| **Menengah** | **Edukasi Anti-Stigma & Mitos *"Harus Parah Dulu"*** ([`src/data/guides.json`](../src/data/guides.json)) | Panduan saat ini fokus pada alur sesi pertama & BPJS; belum memuat edukasi singkat pematah mitos Fishbone (*languishing*, *help-seeking = keberanian*, *bedanya cemas normal vs berlebih*). | Tambahkan blok mikro-edukasi non-intimidatif ("Kapan boleh mulai bercerita?" & "Bercerita bukan tanda kurang kuat/kurang bersyukur") di halaman Layanan/Tentang dan layar hasil. |
| **Menengah–Lanjut** | **Faktor Pelindung & PERMA di Dasbor** ([`src/components/dashboard/student-dashboard.tsx`](../src/components/dashboard/student-dashboard.tsx)) | *Check-in 60 Detik* baru memantau mood, energi, dan pemicu stres (fokus defisit/SWB). | Opsional tambah 1 tag **Faktor Pelindung / Hal Baik Hari Ini** (*protective factor / capitalization*) agar *Pattern Agent* memetakan timbangan Risiko vs. Pelindung (BAB 5.3) & PWB/PERMA. |

---

## 6. Protokol & Agenda Validasi untuk Psikolog Klinis (HIMPSI / SIPP)

Untuk menjawab pertanyaan terbuka PRD Bagian 20 #1, berikut paket validasi terstruktur yang siap dibawa saat berdiskusi dengan psikolog klinis/konselor mitra:

1. **Audit Rubrik Triase 3-Tingkat (`src/lib/triage/classifier.ts`):** Apakah batas *gangguan 1–3 & durasi < 2 minggu* (Ringan) vs. *gangguan 4–5 atau durasi >= 2 minggu dengan gangguan >= 3* (Profesional) sudah aman dan proporsional untuk populasi dewasa umum Indonesia?
2. **Audit Kamus Kata Kunci Krisis (`src/data/crisis-keywords.json` v1.0-draft → v1.5-reviewed):** Memverifikasi kata kunci eksplisit, kata kunci ambigu (*idle burnout* vs. *passive suicidal ideation*), dan frasa kultural/slang lokal.
3. **Audit Format *Lembar Cerita* (`src/lib/schemas/story.ts`):** Menilai apakah 7 field saat ini (`perasaan`, `durasi`, `pemicu`, `tingkat_gangguan`, `yang_sudah_dicoba`, `pertanyaan`, `kalimat_pembuka`) sudah cukup membantu 10 menit pertama sesi konseling, atau apakah perlu 1 field ringkas untuk *pikiran yang paling mengganggu* (*appraisal*) / *dukungan yang dimiliki saat ini* (*protective factors*).
4. **Audit Pustaka Langkah Mandiri (`src/data/self-care-steps.json`):** Menyetujui penambahan teknik berbasis bukti (*Cyclic Sighing*, *Grounding 5-4-3-2-1*, *Reappraisal* ringan, *Social Support micro-step*) agar aman dijalankan mandiri tanpa supervisi klinis.
5. **Uji Vinyet & Bahasa Empatik:** Meminta psikolog menilai sampel transkrip percakapan Lira untuk memastikan nada bicara benar-benar hangat, tidak menggurui, tidak *sycophantic*, dan menghormati konteks budaya Indonesia.

---

## 7. Referensi Ilmiah Terverifikasi

1. **Balban, M. Y., et al. (2023).** *Brief structured respiration practices enhance mood and reduce physiological arousal.* Cell Reports Medicine, 4(1).
2. **Bonanno, G. A., & Burton, C. L. (2013).** *Regulatory flexibility: An individual differences perspective on coping and emotion regulation.* Perspectives on Psychological Science, 8(6), 591–612.
3. **Gable, S. L., Reis, H. T., Impett, E. A., & Asher, E. R. (2004).** *What do you do when things go right? The intrapersonal and interpersonal benefits of sharing positive events.* Journal of Personality and Social Psychology, 87(2), 228–245.
4. **Hartini, N., Fardana, N. A., Ariana, A. D., & Wardana, N. D. (2018).** *Stigma toward people with mental health problems in Indonesia.* Psychology Research and Behavior Management, 11, 535–541.
5. **Joiner, T. E. (2005).** *Why People Die by Suicide.* Harvard University Press (*Interpersonal Theory of Suicide: Thwarted Belongingness & Perceived Burdensomeness*).
6. **Jorm, A. F. (2012).** *Mental health literacy: Empowering the community to take action for better mental health.* American Psychologist, 67(3), 231–243.
7. **Keyes, C. L. M. (2002).** *The mental health continuum: From languishing to flourishing in life.* Journal of Health and Social Behavior, 43(2), 207–222.
8. **Lazarus, R. S., & Folkman, S. (1984).** *Stress, Appraisal, and Coping.* Springer Publishing Company.
9. **Lieberman, M. D., et al. (2007).** *Putting feelings into words: Affect labeling disrupts amygdala activity in response to affective stimuli.* Psychological Science, 18(5), 421–428.
10. **Lucas, G. M., Gratch, J., King, A., & Morency, L.-P. (2014).** *It's only a computer: Virtual humans increase willingness to disclose.* Computers in Human Behavior, 37, 94–100.
11. **Mundt, J. C., Marks, I. M., Shear, M. K., & Greist, J. M. (2002).** *The Work and Social Adjustment Scale: A simple measure of impairment in functioning.* British Journal of Psychiatry, 180(5), 461–464.
12. **Pennebaker, J. W., & Beall, S. K. (1986).** *Confronting a traumatic event: Toward an understanding of inhibition and disease.* Journal of Abnormal Psychology, 95(3), 274–281.
13. **Rickwood, D., Deane, F. P., Wilson, C. J., & Ciarrochi, J. (2005).** *Young people's help-seeking for mental health problems.* Australian e-Journal for the Advancement of Mental Health, 4(3), 218–251.
14. **Ryff, C. D. (1989).** *Happiness is everything, or is it? Explorations on the meaning of psychological well-being.* Journal of Personality and Social Psychology, 57(6), 1069–1081.
15. **Schleider, J. L., et al. (2020–2022).** *Single-Session Interventions for Youth and Adult Mental Health* (Lab for Scalable Mental Health / APA).
16. **Seligman, M. E. P. (2011).** *Flourish: A Visionary New Understanding of Happiness and Well-being.* Free Press (*PERMA Model*).
17. **Subu, M. A., et al. (2021).** *Types of stigma experienced by patients with mental illness and mental health nurses in Indonesia: A qualitative content analysis.* International Journal of Mental Health Systems, 15, 77.
18. **Troy, A. S., Willroth, E. C., Shallcross, A. J., Giuliani, N. R., Gross, J. J., & Mauss, I. B. (2023).** *Psychological Resilience: An Affect-Regulation Framework.* Annual Review of Psychology, 74, 547–576.
19. **Vogel, D. L., Wade, N. G., & Haake, S. (2006).** *Measuring the self-stigma associated with seeking psychological help.* Journal of Counseling Psychology, 53(3), 325–337.
20. **WHO (2011) & APA / American Psychiatric Association (2024–2026).** *Psychological First Aid: Guide for Field Workers (Look–Listen–Link)* serta panduan keselamatan AI kesehatan mental (*Non-Diagnostic Triage, Crisis Detection, Anti-Sycophancy, Human-in-the-Loop*).
