# Product Requirements Document (PRD)

## Andesa PDF (Toolkit PDF Tanpa Batas & Free)

---

### 1. Executive Summary

Andesa PDF adalah web application suite utilitas PDF all-in-one yang beroperasi **tanpa batas dan 100% free** tanpa batasan kuota penggunaan, tanpa paywall, dan tanpa registrasi akun.

Aplikasi mengadopsi arsitektur hybrid modern: modul manipulasi dasar (merging, splitting, compression, signing, JPG-to-PDF, Markdown) diproses instan langsung di peramban pengguna, sementara modul konversi dokumen tingkat lanjut (Word ke PDF dan PDF ke Word) didukung oleh integrasi backend microservice converter dengan fallback mulus ke engine lokal browser.

Aplikasi dibangun dengan stack **Vite + TypeScript + Tailwind CSS** menggunakan **Light Theme** modern, berlisensi **MIT License** (Open Source), mengedepankan performa tinggi, UI mobile-first yang responsif, serta kenyamanan pemrosesan berkas tanpa batasan.

---

### 2. Problem Statement

1. **Privasi & Keamanan Data**: Layanan umum (iLovePDF, SmallPDF) mewajibkan pengguna mengunggah dokumen ke server cloud mereka. Dokumen sensitif berisiko mengalami kebocoran data atau melanggar regulasi privasi perusahaan (NDA/GDPR).
2. **Paywall & Batasan Kuota**: Layanan komersial membatasi jumlah operasi per hari atau ukuran file untuk pengguna gratis.
3. **Ketergantungan Bandwidth**: Mengunggah dan mengunduh ulang file berukuran besar menghabiskan kuota data dan lambat pada jaringan internet tidak stabil.

---

### 3. Goals & Objectives

| Tujuan                        | Target                                                            |
| ----------------------------- | ----------------------------------------------------------------- |
| **Tanpa Batas Kuota & Biaya** | 100% free tanpa kuota harian atau paywall tersembunyi             |
| **Hybrid Conversion Engine**  | Konversi dokumen presisi tinggi via backend dengan fallback lokal |
| **Comprehensive MVP Toolkit** | 8 modul utama siap pakai di peluncuran perdana                    |
| **Blazing Fast Execution**    | Operasi standar (merge/split/jpg-to-pdf) selesai < 2 detik        |
| **Zero Friction**             | Tidak ada login, tidak ada database, langsung drag-and-drop       |

---

### 4. User Personas

1. **Corporate / Legal Professional (Budi, 34)**:
   - _Kebutuhan_: Menggabungkan kontrak dan menandatangani dokumen NDA.
   - _Pain Point_: Dilarang mengunggah file ke situs pihak ketiga oleh aturan compliance IT kantor.
2. **Mahasiswa / Akademisi (Siti, 21)**:
   - _Kebutuhan_: Memisahkan bab jurnal, kompres tugas PDF agar muat di portal kampus, convert materi ke Markdown.
   - _Pain Point_: Kuota harian habis di situs web komersial berbayar.
3. **Pekerja Lepas / Freelancer (Rian, 28)**:
   - _Kebutuhan_: Mengubah invoice JPG ke PDF, memberi tanda tangan digital instan di mana saja.
   - _Pain Point_: Malas instal software desktop berat seperti Adobe Acrobat.

---

### 5. Scope

#### In-Scope (MVP)

- **Modul 1: Merge PDF** (Gabung banyak PDF, atur urutan halaman).
- **Modul 2: Split PDF** (Ekstrak rentang halaman spesifik atau pecah per halaman).
- **Modul 3: JPG/PNG to PDF** (Konversi gambar ke PDF dengan pengaturan ukuran halaman & margin).
- **Modul 4: Sign / TTD PDF** (Gambar tanda tangan, atur posisi, ukuran, dan halaman target).
- **Modul 5: PDF to Markdown** (Ekstrak struktur teks, heading, dan paragraf ke format Markdown).
- **Modul 6: Kompresi PDF** (Canvas downsampling & stream optimization dengan opsi level kualitas).
- **Modul 7: Word (.docx) to PDF** (Parsing client-side via rendering canvas/DOM ke PDF).
- **Modul 8: PDF to Word (.docx)** (Ekstrak teks terstruktur ke dokumen docx lokal).
- **Modul 9: PDF ke JPG / PNG** (Ekspor halaman PDF ke gambar JPG/PNG; langsung file gambar untuk 1 halaman, arsip ZIP untuk multi-halaman).
- **Modul 10: Watermark & Nomor Halaman** (Bubuhkan teks watermark diagonal transparan dan penomoran halaman otomatis).
- **Modul 11: Atur & Putar Halaman (Organize PDF)** (Ubah urutan, putar 90°/180°/270°, dan hapus halaman secara visual).
- **Dashboard UI**: Katalog alat modular, hash routing (`#/tool`), dark/light theme, drag-and-drop zone, dan modal form masukan pengguna (`Bug`, `Saran Fitur Baru`, `Enhancement`).

#### Out-of-Scope (Fase Lanjutan)

- Optical Character Recognition (OCR) multi-bahasa berbasis Tesseract WASM berat (direncanakan v1.1).
- PDF Password Decryption / Encryption canggih (AES-256 permission manipulation).
- Kolaborasi multi-user realtime.

---

### 6. User Stories & Acceptance Criteria

#### US-01: Merge PDF

- **Cerita**: Sebagai pengguna, saya ingin menggabungkan beberapa file PDF menjadi satu file urut agar dokumen tersusun rapi.
- **Kriteria Penerimaan**:
  - Pengguna dapat memilih 2 atau lebih file PDF via drag-and-drop atau file picker.
  - Pengguna dapat mengubah urutan file secara visual (drag-to-reorder thumbnail).
  - File hasil gabungan terunduh secara instan dengan penamaan kustom.

#### US-02: Split PDF

- **Cerita**: Sebagai pengguna, saya ingin memisahkan halaman tertentu dari file PDF agar hanya menyimpan bagian yang relevan.
- **Kriteria Penerimaan**:
  - Menampilkan thumbnail semua halaman PDF.
  - Pengguna dapat memasukkan format rentang halaman (misal `1-3, 5, 8-10`) atau klik thumbnail untuk memilih.
  - Menghasilkan 1 file PDF hasil ekstraksi atau file `.zip` berisi halaman terpisah.

#### US-03: JPG / PNG to PDF

- **Cerita**: Sebagai pengguna, saya ingin mengubah foto dokumen/nota menjadi file PDF.
- **Kriteria Penerimaan**:
  - Menerima format `.jpg`, `.jpeg`, `.png`, `.webp`.
  - Pilihan orientasi (Portrait / Landscape) dan ukuran kertas (A4 / Fit to Image).
  - Pilihan margin (Tanpa margin, Small, Big).

#### US-04: TTD / E-Signature PDF

- **Cerita**: Sebagai pengguna, saya ingin membubuhkan tanda tangan langsung ke dokumen PDF.
- **Kriteria Penerimaan**:
  - Kanvas tanda tangan halus (mouse/touch support) dengan opsi hapus/reset.
  - Alternatif upload file gambar tanda tangan transparan (PNG) maupun gambar JPG/JPEG.
  - Mendukung multi-tanda tangan lintas halaman dalam satu kali eksekusi (`signPlacements`).
  - Tanda tangan dapat di-drag, di-resize, dan diposisikan presisi di atas preview halaman PDF.
  - Tanda tangan di-render permanen (flattened) ke file PDF output.

#### US-05: PDF to Markdown

- **Cerita**: Sebagai pengguna, saya ingin mengekstrak teks dari PDF ke Markdown untuk catatan atau prompt AI dengan struktur heading, paragraf, dan daftar yang rapi.
- **Kriteria Penerimaan**:
  - Ekstrak teks halaman per halaman menggunakan `pdfjs-dist` dengan pengurutan spasial koordinat (top-to-bottom, left-to-right).
  - Rekonstruksi struktur heading hierarkis (`#`, `##`, `###`) otomatis berdasarkan analisis ukuran font dominan dokumen dan bobot font (bold).
  - Smart paragraph joining: menyambung kalimat bersambung tanpa hard line breaks dan de-hyphenation kata yang terpotong (`-`), dengan tetap memisahkan paragraf pada jarak baris vertikal.
  - Normalisasi list item: konversi simbol bullet (`•`, `●`, `▪`, dll.) menjadi format `- item` dan penataan nomor teratur.
  - Deteksi monospace code block (```).
  - Kontrol konfigurasi konversi: Toggle Gabungkan Paragraf Cerdas, Deteksi Heading, dan Pemisah Halaman (`---`).
  - Indikator statistik ekstraksi (jumlah halaman, kata, karakter), tombol Salin ke Clipboard, dan Unduh berkas `.md`.

#### US-06: Kompresi PDF

- **Cerita**: Sebagai pengguna, saya ingin memperkecil ukuran file PDF agar dapat diunggah ke portal lowongan atau email.
- **Kriteria Penerimaan**:
  - Preset kompresi: Lossless (optimasi objek `useObjectStreams: true` tanpa rasterize sehingga teks tetap bisa diseleksi), Ekstrem (kualitas gambar rendah), Sedang (rekomendasi), Ringan (kualitas tinggi).
  - Guard ukuran file (`keptOriginal`): apabila ukuran hasil kompresi tidak lebih kecil dari file awal (`newSize >= originalSize`), sistem mempertahankan file asli dan menampilkan notifikasi jelas pada halaman hasil.
  - Menampilkan estimasi ukuran awal vs ukuran akhir.
  - Menggunakan Web Worker agar browser tidak mengalami freeze selama proses rendering canvas.

#### US-07: Word (.docx) to PDF

- **Cerita**: Sebagai pengguna, saya ingin mengubah file Word menjadi PDF langsung dengan tata letak, tabel, dan format visual yang 100% presisi mendekati Microsoft Word asli.
- **Kriteria Penerimaan**:
  - Menerima file format `.docx`.
  - **Arsitektur Hybrid**:
    - **Server Microservice Engine (Utama)**: Mengirimkan dokumen ke backend Node.js Express (`server/`) yang menjalankan engine **LibreOffice Headless** (`soffice`) dalam Docker container (`docker-compose.yml`) untuk konversi 99% presisi tinggi dengan render tabel, border, kolom, font asli, dan tanda tangan resmi.
    - **Browser Client-Side Engine (Fallback Otomatis)**: Jika backend offline atau tidak tersedia, sistem otomatis beralih ke rendering lokal browser menggunakan pipeline `docx-preview` + `html2canvas` (2x DPI) + vertical page slicing `pdf-lib` tanpa mengalami crash atau teks bertumpuk.
  - Resolusi tajam dan output berkas PDF standar A4 (595.28 x 841.89 pt).

#### US-08: PDF to Word (.docx)

- **Cerita**: Sebagai pengguna, saya ingin mengonversi dokumen PDF menjadi file Word (.docx) yang dapat diedit dengan format, tata letak, dan struktur dokumen yang tetap utuh dan presisi.
- **Kriteria Penerimaan**:
  - Menerima file input `.pdf`.
  - **Arsitektur Hybrid**:
    - **Server Microservice Engine (Utama)**: Mengirimkan berkas PDF ke backend Node.js Express (`server/`) yang menjalankan LibreOffice Headless dengan filter import `writer_pdf_import` (`--headless --infilter=writer_pdf_import --convert-to docx`) dalam Docker container (`docker-compose.yml`) untuk rekonstruksi visual dokumen berpresisi tinggi (tabel, paragraf, font, dan format asli).
    - **Browser Client-Side Engine (Fallback Otomatis)**: Jika backend offline atau tidak terjangkau, aplikasi otomatis beralih ke ekstraksi teks lokal di browser menggunakan `pdfjs-dist` dan pembuatan berkas `.docx` melalui pustaka `docx`.
  - File `.docx` hasil konversi dapat diedit di Microsoft Word, Google Docs, dan LibreOffice Writer.

#### US-09: PDF ke JPG / PNG

- **Cerita**: Sebagai pengguna, saya ingin mengekspor halaman PDF menjadi gambar JPG atau PNG agar mudah dibagikan atau disisipkan ke presentasi.
- **Kriteria Penerimaan**:
  - Menerima file input `.pdf`.
  - Opsi format output (`JPG` / `PNG`) dan resolusi render (`1.5x`, `2x`, `3x`).
  - Dokumen 1 halaman langsung diunduh sebagai berkas gambar; dokumen multi-halaman dikemas otomatis dalam arsip `.zip`.

#### US-10: Watermark & Nomor Halaman

- **Cerita**: Sebagai pengguna, saya ingin menambahkan watermark teks diagonal dan nomor halaman ke dokumen PDF sebelum dibagikan.
- **Kriteria Penerimaan**:
  - Menerima file input `.pdf`.
  - Mendukung teks watermark kustom (pilihan warna & transparansi) yang dirender diagonal tepat di tengah setiap halaman.
  - Mendukung toggle nomor halaman otomatis dengan pilihan posisi (`Bawah Tengah`, `Bawah Kanan`, `Atas Kanan`) dan format (`Hal. 1 dari N`, `1 / N`, `1, 2, 3...`).
  - Validasi menolak eksekusi apabila teks watermark kosong dan nomor halaman tidak diaktifkan.

#### US-11: Atur & Putar Halaman (Organize PDF)

- **Cerita**: Sebagai pengguna, saya ingin mengatur ulang urutan, memutar orientasi, dan menghapus halaman PDF tertentu secara visual sebelum menyimpan.
- **Kriteria Penerimaan**:
  - Menampilkan thumbnail semua halaman dengan tombol Geser Kiri, Geser Kanan, Putar 90°, dan Hapus (`min-h-[44px] min-w-[44px]`).
  - Tombol Reset Urutan & Rotasi untuk mengembalikan dokumen ke susunan awal.
  - Validasi menolak penyimpanan apabila seluruh halaman dihapus atau indeks di luar batas dokumen.

#### Navigasi Hash Routing & Indikator Engine Hybrid

- **Hash Routing (`src/utils/router.ts`)**: URL disinkronkan ke `#/<tool-id>` atau `#/` agar tombol Back/Forward browser dan bookmark alat berfungsi penuh.
- **Indikator Engine Hybrid (`#conversion-engine-status`)**: Modul `word-to-pdf` dan `pdf-to-word` menampilkan status real-time apakah konversi memakai **Server Presisi (LibreOffice)** atau **Lokal Browser (Fallback Otomatis)**.

---

### 7. Technical Considerations & Architecture

```mermaid
graph TD
    UI[Frontend UI - Vite + React/TS + Tailwind]
    WW[Web Worker Engine]

    subgraph Client Memory [Browser Execution Sandbox]
        PDFLIB[pdf-lib: Merge, Split, Sign, Structure, PDF Generation]
        PDFJS[pdfjs-dist: Render, Thumbnail, Text Extraction]
        CANVAS[HTML5 Canvas: Compression, Stamp, Sign Pad]
        DOCXTOOL[docx & docx-preview: Word Conversion]
        H2C[html2canvas: High-Fidelity DOM-to-Canvas Rasterization]
    end

    subgraph Backend Microservice [Optional Docker Engine - Port 3001]
        EXPRESS[Express.js REST API]
        SOFFICE[LibreOffice Headless Engine]
    end

    UI -->|Offload Heavy Task| WW
    WW --> PDFLIB
    WW --> PDFJS
    WW --> CANVAS
    WW --> DOCXTOOL
    DOCXTOOL --> H2C
    H2C --> PDFLIB

    UI -.->|Word to PDF Server Mode| EXPRESS
    UI -.->|PDF to Word Server Mode| EXPRESS
    EXPRESS --> SOFFICE
    SOFFICE -->|High-Fidelity PDF / DOCX Stream| UI

    PDFLIB -->|Blob / ObjectURL| UI
    CANVAS -->|Blob / ObjectURL| UI
    DOCXTOOL -->|Blob / ObjectURL| UI
```

#### Library & Backend Selection

1. **`server/` (Node.js Express + LibreOffice Microservice)**: Endpoint `POST /api/convert/word-to-pdf` dan `POST /api/convert/pdf-to-word` untuk memproses konversi dokumen DOCX dan PDF dengan engine native LibreOffice headless di dalam Docker (`Dockerfile` & `docker-compose.yml`).
2. **`pdf-lib`**: Manipulasi struktur PDF (merge, split, embed image, draw text, page packaging). Ringan (~300KB), bebas ketergantungan native.
3. **`pdfjs-dist`**: Render halaman PDF ke `<canvas>` untuk thumbnail, preview visual, dan ekstraksi teks untuk PDF-to-Markdown.
4. **`docx` & `docx-preview`**: Parsing `.docx` ke DOM dan pembuatan dokumen Word client-side.
5. **`html2canvas`**: Render struktur visual DOM dari `docx-preview` ke canvas resolusi tinggi (2x DPI) untuk fallback lokal Word to PDF.
6. **HTML5 Canvas API**: Signature pad, image downsampling untuk kompresi raster, dan vertical page slicing.
7. **Web Workers API**: Menjalankan konversi berat di background thread untuk menjaga UI tetap 60fps.

#### Memory Management & Runtime Performance Optimization

- **Pelepasan Blob Object URL (`URL.revokeObjectURL`)**: Implementasi fungsi `revokeFilePreviews()` dan `clearUploadedFiles()` yang memanggil `URL.revokeObjectURL(url)` secara proaktif setiap kali berkas dihapus tunggal, berkas diganti, alat beralih, atau alur kerja di-reset untuk mengeliminasi memory leak pada sesi pemrosesan dokumen besar/banyak. Pembersihan `URL.revokeObjectURL` juga diterapkan pada helper `convertBlobToPngBuffer()` di `src/tools/jpgToPdf.ts`.
- **Bundling Worker PDF.js Lokal (100% Offline)**: `src/utils/pdf.ts` membundel `pdfjs-dist/build/pdf.worker.min.mjs` secara lokal melalui `new URL(..., import.meta.url)` tanpa ketergantungan pada CDN `cdnjs.cloudflare.com` (termasuk penghapusan `cMapUrl` eksternal), sambil tetap menjaga `isEvalSupported: false`.
- **Eliminasi DOM Thrashing pada Progress Tracker**: Pelacakan progres konversi/pemrosesan (`updateProgress`) memperbarui node DOM secara langsung (`#progress-text`, `#progress-percent`, `#progress-bar-fill`) tanpa membongkar ulang seluruh `app.innerHTML` via `renderApp()`. Ini menjaga stabilitas frame 60fps dan mencegah layout thrashing.
- **Pointer Event Capture pada Signature Pad Canvas**: Menggantikan listener mouse dan touch terpisah di `window` dengan Pointer Events terpadu (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) langsung di elemen `<canvas>` menggunakan `setPointerCapture(e.pointerId)`. Mencegah penumpukan listener global di window dan mendukung input stylus, mouse, dan touch secara terisolasi.
- **Batasan Rekomendasi Ukuran File**: Hingga 50MB per file untuk menjaga stabilitas RAM browser mobile/desktop.

#### Environment Configuration & Deployment

- **Frontend Environment Variables (`.env`)**:
  - `VITE_BACKEND_URL`: URL endpoint microservice konversi LibreOffice (default lokal: `http://localhost:3001`).
  - Berkas contoh: `.env.example`. Berkas `.env` dan `.env.*` diabaikan oleh Git untuk keamanan kredensial.
- **Hierarki Resolusi URL Backend (`src/utils/config.ts`)**:
  1. Parameter opsi pemanggilan fungsi eksplisit (`options.backendUrl`).
  2. Vite build/runtime environment variable (`import.meta.env.VITE_BACKEND_URL`).
  3. Injeksi variabel global window (`window.__ANDESA_BACKEND_URL__`).
  4. Node.js environment variable (`process.env.VITE_BACKEND_URL`) untuk pengujian unit Jest.
  5. Fallback lokal default (`http://localhost:3001`).
- **Verifikasi & Pengujian**:
  - Validasi menyeluruh pada modul `tests/config.test.ts`.

#### Frontend Security & XSS Defense (Phase 1)

- **HTML Entity Sanitization (`escapeHtml`)**:
  - Implementasi utilitas `escapeHtml()` di `src/utils/format.ts` untuk memfilter karakter rentan (`&`, `<`, `>`, `"`, `'`).
  - Seluruh nama berkas pengguna (`item.file.name`, `file.file.name`, `filename`) dan atribut ARIA disanitasi sebelum diinterpolasi ke template HTML `src/components/toolWorkspace.ts`.
  - Konten pratinjau teks Markdown hasil konversi PDF di dalam elemen `<pre>` disanitasi secara ketat untuk mencegah injeksi tag HTML atau eksekusi skrip berbahaya.
  - Pesan notifikasi toast (`showToast`) dan pesan galat render thumbnail di-escape sebelum dirender ke DOM.
- **Content Security Policy (CSP)**:
  - Penetapan meta tag CSP ketat di `index.html` dengan pembatasan domain skrip, Google Fonts, CDNJS PDF.js worker, `object-src 'none'`, dan pembatasan koneksi WebSocket/HTTP.
- **Verifikasi & Pengujian**:
  - Validasi ketahanan XSS dan CSP melalui test suite `tests/security.test.ts`.

#### Backend Microservice Security & Isolation (Phase 2)

- **LibreOffice Execution Isolation & Hardening Flags**:
  - Setiap proses konversi mengisolasi direktori profil pengguna melalui argumen `-env:UserInstallation=file://${tempDir}/user_profile` untuk mencegah bentrok lock file dan state collision saat eksekusi konkuren.
  - Parameter keamanan ketat: `--headless`, `--norestore`, `--nofirststartwizard`, `--nologo`, `--nodefault` untuk menonaktifkan wizard grafis, recovery cache, dan interaksi interaktif.
- **Validasi Magic Bytes / File Signatures**:
  - Memverifikasi byte header berkas sebelum diproses ke disk: berkas DOCX divalidasi memiliki ZIP signature (`PK\x03\x04`), dan berkas PDF divalidasi memiliki signature `%PDF`. Menolak berkas palsu/disguised payload dengan status HTTP 400.
- **CORS Whitelisting**:
  - Konfigurasi CORS dengan whitelist asal terverifikasi (`CORS_ORIGIN` atau localhost dev ports `5173`/`3000`), menolak wildcard unauthenticated intranet scan.
- **Proteksi DoS & Pembatas Konkurensi**:
  - Pengendali semaphore konkurensi (`MAX_CONCURRENT_CONVERSIONS`, default 3) mengembalikan HTTP 503 saat server sedang memproses kapasitas penuh, mencegah lonjakan CPU/RAM exhaustion akibat spam proses `soffice`.
- **Sanitasi Error Output**:
  - Output stderr dan path internal sistem disanitasi; respons 500 mengembalikan pesan kesalahan generik yang aman tanpa membocorkan trace internal.
- **Container Non-Root User**:
  - Dockerfile microservice backend dikonfigurasi untuk berjalan di bawah `USER node` non-root UID 1000 dengan kepemilikan direktori `/app` yang terkontrol.
- **Verifikasi & Pengujian**:
  - Validasi menyeluruh pada test suite `tests/serverSecurity.test.ts`.

#### Input Boundary Validation & PDF.js Safety Hardening (Phase 3)

- **PDF.js Dynamic Evaluation Prevention**:
  - Konfigurasi `isEvalSupported: false` pada `loadPdf()` di `src/utils/pdf.ts` untuk mematikan evaluasi fungsi dinamis / `eval()` saat parsing dokumen font PDF.
- **Validasi Batas Rentang Halaman Dokumen (`parsePageRangeString`)**:
  - Validasi ketat terhadap input non-string, string kosong, `NaN`, serta batasan non-positif/non-finit `maxPages` untuk mencegah memory allocation loop dan pengecualian runtime pada modul Split PDF.
- **Validasi Data URL & Batas Halaman Tanda Tangan (`applySignatureToPdf`)**:
  - Pengecekan integritas payload Base64 data URL tanda tangan dan validasi batas indeks halaman target terhadap total halaman PDF (`0 <= pageIndex < totalPages`).
- **Verifikasi & Pengujian**:
  - Validasi menyeluruh pada modul pengujian `tests/security.test.ts`.

---

### 8. Design & UX Requirements

- **Design Style**: Modern Light Theme, clean card layout, antislop-ui standard (tanpa elemen mengambang berlebih, kontras tinggi WCAG AA).
- **Color Palette**: Light Slate (`#f8fafc` background, `#ffffff` card surface, `#e2e8f0` border) dengan teks kontras `#0f172a` dan warna utama Steel Blue (`#4682b4` / hover `#36648b`) serta aksen Sky Glow (`#0ea5e9`). Indikator privasi hijau emerald (`#059669`).
- **Mobile-First Responsive & Adaptive Layout**:
  - Dukungan layar notch mobile dan perangkat tepi melengkung melalui `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />` serta safe area insets CSS `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`, `env(safe-area-inset-left)`, `env(safe-area-inset-right)`.
  - Adaptasi pointer kasar/sentuh (`@media (pointer: coarse)`): memperbesar ukuran sentuh elemen interaktif seperti handle resize tanda tangan dan tombol aksi menjadi minimum 44x44px.
  - Arsitektur tema adaptif: fondasi CSS variables (`--bg-main`, `--bg-card`, `--border-card`, `--text-main`, `--text-muted`) terintegrasi dengan `@media (prefers-color-scheme: dark)` dan kelas `.dark` untuk mendukung sistem mode gelap tanpa merusak tema terang default.
- **Accessibility & Hardening (WCAG 2.1 AA Compliance)**:
  - Dukungan navigasi keyboard penuh: elemen interaktif (kartu alat, tab kategori, handle slider kontrol) dilengkapi `role`, `tabindex="0"`, event handler `Enter`/`Space`/Arrow keys, dan visual focus ring kontras tinggi (`:focus-visible`).
  - Semantik ARIA: `role="tablist"` dan `role="tab"` dengan `aria-selected` untuk filter kategori; `aria-label` deskriptif untuk tombol swatch warna, input file tersembunyi, dan kontrol aksi berkas.
  - Keterhubungan eksplisit form kontrol `<label for="...">` dengan `id` input/select.
  - Atribut teks alternatif (`alt`) untuk seluruh elemen gambar dan pratinjau thumbnail halaman.
  - Dukungan sensitivitas gerakan (`@media (prefers-reduced-motion: reduce)`): otomatis meredam animasi loop dan pulse untuk kenyamanan pengguna dengan gangguan vestibular.
  - Interactive signature resizing: kontrol handle resize tanda tangan dengan target sentuh mobile-friendly minimum 44px dan dukungan gesture pointer serta keyboard.
- **Testing Framework**: Unit test suite berbasis **Jest** dan `ts-jest` di folder `tests/` mencakup pengujian unit test fungsional, keterpenuhan aksesibilitas (`tests/hardening.test.ts`), optimasi memori (`tests/optimization.test.ts`), dan adaptasi responsif (`tests/adapt.test.ts`).
- **Drag-and-Drop Zone**: Indikator visual jelas saat file di-drag masuk.
- **Thumbnail Page Reorder**: Drag-and-drop interaktif untuk mengatur urutan halaman.

---

### 9. Success Metrics

| Metrik                                  | Target                  | Metode Pengukuran                     |
| --------------------------------------- | ----------------------- | ------------------------------------- |
| **Local Processing Time (Merge/Split)** | < 2 detik (file < 20MB) | Performance API (console timer)       |
| **Network Requests**                    | 0 file data upload      | Audit via Chrome DevTools Network Tab |
| **Crash Rate / OOM**                    | < 1% pada file standar  | Error Boundary catching               |
| **Lighthouse Performance Score**        | >= 90                   | Google Lighthouse Audit               |

---

### 10. Risks & Mitigations

| Risiko                                  | Dampak                                      | Mitigasi                                                          |
| --------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------- |
| **Format Word tidak 100% akurat**       | Hasil konversi Word <-> PDF bergeser        | Berikan live preview sebelum download dan disclaimer visual jelas |
| **Out-of-Memory (OOM) pada file besar** | Tab browser crash                           | Peringatan kapasitas file (>50MB) + batch processing per halaman  |
| **Browser Safari/Mobile canvas limits** | Kegagalan kompresi pada PDF ratusan halaman | Chunked canvas processing dan pelepasan memori bertahap           |

---

### 11. Timeline & Phasing

- **Milestone 1 (Fondasi & Core PDF)**: Setup Vite + TS + Tailwind, integrasi `pdf-lib` untuk Merge, Split, dan JPG-to-PDF.
- **Milestone 2 (Anotasi & Teks)**: Signature Pad (TTD) dan PDF to Markdown (via `pdfjs-dist`).
- **Milestone 3 (Heavy Processing)**: Kompresi via Canvas Worker, Word to PDF, dan PDF to Word.
- **Milestone 4 (UI Polish & Testing)**: Responsive design, drag-drop reordering, audit zero-leakage, dan build optimasi.

---

### 12. Licensing & Distribution Policy

- **Lisensi**: **MIT License**.
- **Pemegang Hak Cipta**: Copyright (c) 2026 Andrianto Nur Iskandar.
- **Ketentuan Lisensi**:
  - Proyek bersifat open source bebas biaya.
  - Penggunaan pribadi, edukasi, maupun komersial diperbolehkan tanpa batasan royalti.
  - Modifikasi kode, bundling ke produk lain, dan distribusi ulang diizinkan selama menyertakan pemberitahuan hak cipta asli (_copyright notice_) dan teks lisensi MIT.
  - Perangkat lunak disediakan tanpa jaminan apa pun (_AS IS_).

---

### 13. Project Documentation

- **README.md**: Dokumentasi esensial untuk developer dan pengguna, mencakup ikhtisar ringkas fitur, garansi privasi client-side, panduan setup lokal (`npm run dev`, `npm run build`, `npm test`, `npm run lint`, `npm run lint:fix`), serta tautan lisensi.
  - **Status Badges**: Dilengkapi status badges resmi dari Shields.io untuk GitHub display:
    - _App Version_: Dynamic sync via `img.shields.io/github/package-json/v/Andrianto15/andesa-pdf-utility`.
    - _NPM Version_: Custom badge terstruktur `img.shields.io/badge/npm-v0.1.3-CB3837?logo=npm` terhubung ke direktori npm `andesa-pdf`.
    - _License_: MIT badge dari GitHub repository metadata.
    - _Test Suite_: Status kelulusan test suite Jest.
    - _Tech Stack_: Badge ekosistem Node.js, TypeScript, Vite, dan Tailwind CSS.
    - _Community_: Badge `PRs welcome`.
- **PRD.md**: Spesifikasi fungsional, arsitektur teknis, kriteria penerimaan, dan acuan implementasi mendalam.

---

### 14. Code Quality & Linting Standards

- **Linter Engine**: ESLint flat config (`eslint.config.js`) terintegrasi dengan `@eslint/js` dan `typescript-eslint`.
- **Eksekusi Skrip**:
  - `npm run lint`: Memvalidasi seluruh file TypeScript/JavaScript terhadap aturan kode dan standar type safety.
  - `npm run lint:fix` / `npm run fix:lint`: Menjalankan autofix otomatis untuk masalah format dan linting yang dapat diperbaiki.
- **Kebijakan Kualitas**: Seluruh commit wajib lolos linting tanpa error sebelum dilakukan build produksi dan perilisan.

---

### 15. Branding & Identity Standards

- **Nama Aplikasi Resmi**: **Andesa PDF**.
- **Slug Package**: `andesa-pdf` (`package.json`, `package-lock.json`).
- **Tagline & Nilai Utama**: Tanpa Batas & Free (Bebas Biaya, Tanpa Batasan Kuota).
- **Komponen Identitas UI**:
  - Header: Menampilkan teks `Andesa PDF` dengan badge `Tanpa Batas`, subjudul `Tanpa Batas • Bebas Biaya • 100% Free`, dan pill `Tanpa Batas & Free`.
  - Footer: Menampilkan label `Andesa PDF - Toolkit PDF Tanpa Batas & Free`, indikator `Tanpa Batas Kuota`, serta pemberitahuan hak cipta `© 2026 Andrianto Nur Iskandar. All rights reserved.` dan tautan lisensi MIT.
  - Hero: Menampilkan `Toolkit PDF Lengkap Tanpa Batas & 100% Free` dan `Tanpa Batas dan Bebas Biaya`.
  - Halaman Web (`index.html`): Title tag `Andesa PDF - Utilitas PDF Tanpa Batas & Free` dan meta description yang selaras.
  - Nama Berkas Output: File PDF hasil ekspor menggunakan prefix default `andesa-pdf-*.pdf`.
- **Verifikasi Unit Test**: Suite pengujian `tests/branding.test.ts` memverifikasi konsistensi nama merek, branding Tanpa Batas & Free, dan copyright footer pada package.json, index.html, dan komponen UI.

---

### 16. Design System & Design Tokens (Impeccable Document Standard)

- **Creative North Star**: _"The Precision Document Lab"_ (utilitarian, private, tactile, focused).
- **Spesifikasi DESIGN.md**:
  - Berada di root repository (`DESIGN.md`) sesuai standar formal Impeccable / Stitch.
  - Memiliki header YAML frontmatter berisi token mesin: `name`, `description`, `colors`, `typography` (termasuk `mono: JetBrains Mono`, `micro: 11px`, `nano: 10px`, dan `document: Helvetica/Courier New`), `rounded`, `spacing`, `components`.
  - Mengikuti 8 seksi kanonikal secara berurutan: Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Components, Do's and Don'ts.
- **Sidecar Ekstensi (.impeccable/design.json)**:
  - Format `schemaVersion: 2` menyimpan metadata ekstensi (`colorMeta` dengan tonal ramps, `typographyMeta` lengkap dengan skala `mono/micro/nano`, `shadows`, `motion`, `breakpoints`), komponen HTML/CSS terisolasi, dan narasi panduan (_northStar, rules, dos, donts_).
- **Arsitektur Token CSS**:
  - `src/style.css` mengintegrasikan blok `@theme` Tailwind CSS v4 yang memetakan variabel semantik (`--color-bg-main`, `--color-bg-card`, `--color-border-card`, `--color-text-main`, `--color-text-muted`) ke CSS custom properties `:root` dan `.dark`.
- **Verifikasi Unit Test**:
  - Suite pengujian `tests/designSystem.test.ts` memverifikasi eksistensi dan validitas token YAML `DESIGN.md`, kepatuhan 8 bagian kanonikal, validitas skema JSON `.impeccable/design.json`, serta token `@theme` di `src/style.css`.

---

### 17. Quieter Design & Visual Noise Reduction Standards (Impeccable Quieter)

- **Eliminasi Gradien Teks AI Klise**:
  - Judul hero menggunakan tipografi solid dengan kontras tinggi (`text-indigo-600` dan `text-slate-900`), menyingkirkan pemotongan teks gradien multi-warna (`bg-clip-text text-transparent`).
- **Dominasi Netral & Single Accent (Aturan 10%)**:
  - Ikon kartu alat dan workspace dialihkan dari gradien warna-warni jenuh (`from-*-500 to-*-600`) menjadi warna solid/tonal fungsional yang terdefinisi rapi (`bg-indigo-600`, `bg-sky-600`, `bg-amber-600`, `bg-rose-600`, dll.).
- **Reduksi Noise Visual & Animasi**:
  - Mengganti dekorasi blur blob jenuh di latar belakang hero dengan ambient tint monokrom yang tenang (`bg-slate-200/25 blur-[80px]`).
  - Menghapus animasi kedip konstan (`animate-pulse`) pada indikator status header.
  - Memperhalus bayangan kartu alat dari glow neon berwarna (`shadow-indigo-500/10`) menjadi bayangan netral alami (`hover:shadow-md`).
- **Verifikasi Unit Test**:
  - Suite pengujian `tests/quieter.test.ts` memverifikasi ketiadaan teks gradien klise, ketiadaan animasi pulse status, penggunaan warna solid pada registry alat, serta ketiadaan blur blob jenuh.

---

### 18. Contrast Polish & Visual Quality Standards (Impeccable Polish)

- **Kepatuhan Rasio Kontras WCAG AA (≥ 4.5:1)**:
  - Mengeliminasi teks redup `text-slate-400` pada seluruh komponen aplikasi (footer copyright, teks lisensi MIT, serta hint placeholder kanvas tanda tangan) dan meningkatkannya menjadi `text-slate-500` dengan rasio kontras 4.6:1 terhadap latar putih.
- **Interaktivitas & State Aksesibel**:
  - Mempertegas warna hover link lisensi footer dari `hover:text-slate-600` menjadi `hover:text-slate-800` untuk transisi visual yang tajam dan jelas.
- **Verifikasi Unit Test**:
  - Suite pengujian `tests/polish.test.ts` memverifikasi footer dan seluruh file komponen di `src/components/` tidak menggunakan kelas kontras rendah `text-slate-400`.

---

### 19. Card Heading & Palette Polish Standards (Impeccable Polish P3)

- **Otoritas Tipografi Judul Kartu**:
  - Judul kartu alat menggunakan `group-hover:text-slate-950` alih-alih warna indigo aksen, mengeliminasi peringatan palette detector dan memusatkan aksen warna secara eksklusif pada tombol CTA bawah ("Buka Alat").
- **Formalisasi Token Border & Hover**:
  - Mendaftarkan warna hover batas kontainer `#cbd5e1` (`neutral-border-hover`) dan hover thumb scrollbar `#94a3b8` (`neutral-muted-hover`) serta radius `xs: 4px` ke dalam token `DESIGN.md`.

---

### 20. Dark Mode System & Accessibility Hardening (Impeccable Audit P1 Resolution)

- **Sistem Tema Gelap Responsif & Toggle Persisten**:
  - Implementasi tombol toggle tema interaktif pada header (`#btn-theme-toggle`) dengan ikon matahari/bulan adaptif dan target sentuh ramah seluler minimal 44px (`min-h-[44px] min-w-[44px]`).
  - Sinkronisasi state tema via `localStorage.getItem('andesa-theme')` dengan script inisialisasi inline pada `index.html` untuk mengeliminasi FOUC (_Flash of Unstyled Content_).
  - Integrasi direktif `@custom-variant dark (&:where(.dark, .dark *));` di `src/style.css` pada Tailwind CSS v4 untuk mengesampingkan perilaku default media query `@media (prefers-color-scheme: dark)` agar utilitas `dark:*` sepenuhnya dikendalikan oleh hierarki kelas `.dark` pada dokumen, memastikan peralihan ke mode terang berfungsi dengan sempurna ketika preferensi sistem operasi pengguna berada pada dark mode.
  - Styling utilitas tema gelap komprehensif (`dark:`) pada seluruh komponen UI (`header.ts`, `hero.ts`, `toolGrid.ts`, `toolWorkspace.ts`, `footer.ts`), kontainer glassmorphism (`.glass-panel`, `.glass-card`), serta scrollbar kustom di `src/style.css`.
  - Memastikan rasio kontras tinggi (>11:1) pada tema gelap dengan token `dark:text-slate-300` dan `dark:text-slate-100`.
- **Aksesibilitas Reduced Motion Terarah (Non-Destructive Reduced Motion)**:
  - Menggantikan aturan destruktif `0.01ms` blanket kill pada `@media (prefers-reduced-motion: reduce)` dengan transisi non-moving terarah: durasi `0.15s`, `transform: none`, sambil mempertahankan pembatasan durasi `0.01ms` untuk animasi berputar `.animate-spin` demi kenyamanan vestibular pengguna.
- **Semantik Aksesibilitas Header & Toast**:
  - Menambahkan accessible `aria-label="Lihat kode sumber Andesa PDF di GitHub"` pada ikon link GitHub di komponen header.
  - Memastikan kontainer notifikasi toast (`#toast-container`) dilengkapi atribut `role="status"` dan `aria-live="polite"` untuk pembaca layar (screen reader).
- **Verifikasi Unit Test**:
  - Suite pengujian `tests/theme.test.ts` dan `tests/hardening.test.ts` memverifikasi fungsionalitas toggle tema, persistensi tema, kelas dark mode di seluruh antarmuka komponen, aturan transisi reduced motion terarah, direktif `@custom-variant dark`, dan aksesibilitas label link.

---

### 21. Mobile Controls & Interaction Optimization (Impeccable Audit P2 Resolution)

- **Standarisasi Ukuran Target Sentuh Mobile (WCAG 2.5.5 ≥ 44x44px)**:
  - Tombol kontrol manipulasi urutan file merge (`data-move-up`, `data-move-down`, `data-remove`) ditingkatkan dari 36x36px menjadi minimal 44x44px (`min-h-[44px] min-w-[44px]`).
  - Swatch pemilih warna tinta tanda tangan (`sign-color-black`, `sign-color-blue`, `sign-color-red`) dilengkapi pembungkus target sentuh 44x44px (`w-11 h-11 flex items-center justify-center`) menjaga dot visual tetap presisi 24x24px namun mudah ditekan pada layar sentuh.
  - Tombol aksi kecil seperti pemilih semua halaman (`#btn-select-all-pages`), reset halaman (`#btn-clear-pages`), pembersih goresan tanda tangan (`#btn-clear-signature`), dan tombol salin markdown (`#btn-copy-markdown`) distandarkan dengan batas sentuh minimal `min-h-[44px]`.
- **Live Regions & Atribut ARIA Lengkap pada Kontainer Progres**:
  - Menambahkan semantik `role="status"` dan `aria-live="polite"` pada `#progress-container` agar pembaruan progres pemrosesan dokumen terbaca secara dinamis oleh screen reader.
  - Menambahkan `role="progressbar"`, `aria-valuemin="0"`, `aria-valuemax="100"`, dan `aria-valuenow` dinamis pada elemen bar progres dokumen.
- **Kelengkapan Atribut ARIA Slider Resizer Tanda Tangan**:
  - Handle pengubah ukuran tanda tangan (`#sign-resize-handle`) dilengkapi `aria-valuemin="48"`, `aria-valuemax="800"`, dan `aria-valuenow="180"`.
  - Nilai `aria-valuenow` disinkronkan secara realtime saat pengguna mengubah ukuran menggunakan gestur pointer maupun tombol panah keyboard.
- **Optimasi Caching Pratinjau Dokumen Tanda Tangan**:
  - Menambahkan caching instans `PDFDocumentProxy` pada state pratinjau workspace tanda tangan (`cachedSignPdfDoc`), mengeliminasi overhead membaca ulang file via `readFileAsArrayBuffer` dan `loadPdf` setiap kali pengguna berganti halaman pratinjau.
- **Verifikasi Unit Test**:
  - Suite pengujian `tests/hardening.test.ts` memverifikasi kelengkapan atribut ARIA slider, live status progres, dan target sentuh 44px mobile. Total 18 test suite (96 tests) lulus 100%.

---

### 22. Typography & Antipattern Elimination (Impeccable Audit P3 Resolution)

- **Migrasi Tipografi ke Public Sans**:
  - Mengeliminasi font klise AI generic (`Plus Jakarta Sans`) yang terdeteksi sebagai overused antipattern pada scan mekanikal.
  - Mengadopsi font open-source `Public Sans` yang dirancang khusus untuk utilitas dokumen, formulir digital, dan keterbacaan presisi tinggi dengan lining numerals tabular.
  - Memperbarui deklarasi font pada Google Fonts di `index.html`, token `@theme` dan body di `src/style.css`, serta spesifikasi tipografi `DESIGN.md`.
- **Harmonisasi Palet Warna & Nol Advisory**:
  - Mendaftarkan warna dark mode tambahan (`dark-muted-thumb: #334155`, `dark-muted-hover: #475569`, `dark-drag-bg: #274057`, `black: #000000`) ke dalam `DESIGN.md`.
  - Mencapai **0 antipattern, 0 defects, dan 0 advisory warnings** pada mechanical scan `impeccable detect`.
- **Verifikasi Unit Test**:
  - Suite pengujian `tests/designSystem.test.ts` memverifikasi pengadopsian `Public Sans` di seluruh codebase serta ketiadaan font klise. Total 18 test suite (97 tests) lulus 100%.

---

### 23. Final Production Polish & Quality Gate (Impeccable Polish)

- **Audit Kualitas Komprehensif Antarmuka**:
  - Memverifikasi rasio kontras teks di seluruh tema (WCAG AA ≥ 4.5:1 untuk teks biasa, ≥ 3:1 untuk teks besar) dan mengonfirmasi ketiadaan kelas redup tidak standar.
  - Memastikan fokus navigasi keyboard yang jelas pada kartu alat (`focus-visible:ring-2`, `focus-visible:ring-steelblue-500`) dan tombol header (`min-h-[44px] min-w-[44px]`).
  - Mengonfirmasi seluruh interaksi sentuh pada perangkat mobile memenuhi standar kenyamanan target sentuh minimal 44x44px.
  - Memvalidasi kepatuhan 100% terhadap creative north star _"The Precision Document Lab"_ tanpa font klise AI dan tanpa advisory warna tak terdaftar.
- **Verifikasi Unit Test**:
  - Suite pengujian `tests/polish.test.ts` memverifikasi keterbacaan kontras, ketiadaan kelas teks buram, serta state fokus keyboard interaktif. Total 18 test suite (98 tests) lulus 100%.

---

### 24. Standardisasi Form Select Controls & Dropdown Arrow Alignment

- **Eliminasi Arrow Mepet pada Dropdown Native**:
  - Menghilangkan rendering panah native bawaan browser yang mepet ke tepi kanan border pada modul PSD ESign (`sign-page-select`) dan konversi JPG to PDF (`jpg-page-size`, `jpg-orientation`, `jpg-margin`).
  - Menerapkan utilitas `appearance-none` secara konsisten pada semua elemen `<select>`.
- **Integrasi Custom Chevron Down & Spasi Proporsional**:
  - Membungkus elemen `<select>` dengan kontainer `relative` dan menyematkan ikon SVG Chevron Down kustom yang diposisikan secara absolut (`right-2.5` / `right-3.5`, `top-1/2 -translate-y-1/2`).
  - Menerapkan padding internal kanan yang lega (`pr-8` pada kontrol ringkas, `pr-10` pada kontrol ukuran penuh) sehingga teks opsi tidak pernah tumpang tindih dengan ikon panah.
  - Mengonfigurasi event bypass `pointer-events-none` dan `aria-hidden="true"` pada ikon chevron agar interaksi klik dan assistive technology tetap terarah penuh ke elemen `<select>`.
- **Kepatuhan Aksesibilitas & Kontras Warna**:
  - Menggunakan palet kontras tinggi `text-slate-500 dark:text-slate-300` untuk ikon chevron tanpa menggunakan kelas redup tak standar.
  - Menyediakan efek fokus interaktif `focus:ring-2 focus:ring-steelblue-500/20 focus:border-steelblue-600` yang seragam pada tema terang maupun gelap.
- **Verifikasi Unit Test**:
  - Suite pengujian `tests/hardening.test.ts` memverifikasi keberadaan kelas `appearance-none`, padding kanan proporsional, serta penempatan ikon chevron pada seluruh kontrol select. Total 18 test suite (98 tests) lulus 100%.

---

### 25. Form Masukan Pengguna (Email via SMTP Backend)

- **Cerita**: Sebagai pengguna, saya ingin mengirim masukan berupa laporan bug, saran fitur baru, atau enhancement tanpa meninggalkan tool PDF yang sedang dipakai agar pengembang dapat menerima masukan langsung melalui email.
- **Kriteria Penerimaan**:
  - Tombol akses "Masukan" tersedia di header (`#btn-open-feedback`) dan footer (`#btn-open-feedback-footer`) dengan target sentuh minimal `44x44px`.
  - Modal mobile-first (`bottom-sheet` di mobile, dialog terpusat di desktop), mendukung tema terang dan gelap, serta dapat ditutup lewat tombol tutup, tombol batal, klik backdrop, atau tombol keyboard `Escape`.
  - Field form: Kategori wajib (`Bug`, `Saran Fitur Baru`, `Enhancement`), Pesan wajib (10-2000 karakter dengan penghitung karakter langsung), Nama opsional (maksimal 100 karakter), Email opsional (maksimal 254 karakter, dipasang sebagai `Reply-To`), serta metadata konteks otomatis (`activeTool`, `appVersion`, `userAgent`).
  - Status loading menonaktifkan input dan tombol kirim; jika terjadi error, pesan tampil di dalam modal tanpa menghapus ketikan pengguna.
- **Backend & Keamanan (`POST /api/feedback`)**:
  - Mengirim email plain text melalui `nodemailer` dengan konfigurasi environment variable `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (opsional), dan `FEEDBACK_TO_EMAIL` pada `docker-compose.yml`.
  - Dilengkapi validasi whitelist kategori, panjang field, format email, pencegahan email header injection (menolak `\r`/`\n`), sanitasi metadata konteks, proteksi honeypot (`website`), pembatasan payload JSON `16kb`, dan rate limiting in-memory per IP (maksimal 5 request per 15 menit).
  - Mengembalikan status `503` yang rapi bila variabel SMTP belum dikonfigurasi, `429` saat melewati batas kirim, dan `502` bila pengiriman SMTP gagal.
- **Verifikasi Unit Test**:
  - Suite pengujian `tests/feedback.test.ts` menguji validasi frontend, pengiriman `submitFeedback`, aksesibilitas dan markup komponen modal/header/footer, validasi backend, honeypot, rate limiter, format email plain text, dan handler `POST /api/feedback`.
