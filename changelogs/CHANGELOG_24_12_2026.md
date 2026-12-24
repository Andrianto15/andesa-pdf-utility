# Changelog - 24-12-2026

## Versi 0.2.6

### Fitur Halaman Legal & Perbaikan Copywriting
- **Routing & Tipe (`src/types/index.ts`, `src/utils/router.ts`, `src/controllers/types.ts`, `src/main.ts`)**:
  - Menambahkan tipe `LegalPageId` serta helper `LEGAL_PAGE_IDS`, `parseLegalPageFromHash()`, dan `formatLegalHash()` untuk rute `#/kebijakan-privasi`, `#/syarat-layanan`, dan `#/kebijakan-cookie`.
  - Menambahkan state `currentLegalPage`, fungsi `selectLegalPage()`, dan sinkronisasi event `hashchange` agar tautan langsung serta tombol Back/Forward browser berfungsi.
- **Komponen Halaman Legal & Footer (`src/components/legalPage.ts`, `src/components/footer.ts`, `src/controllers/feedbackController.ts`)**:
  - Menambahkan `renderLegalPage()` untuk Kebijakan Privasi, Syarat Layanan, dan Kebijakan Cookie mengikuti tema light/dark Andesa PDF, navigasi tab antar dokumen (`aria-current="page"`), dan tombol `#btn-open-feedback-legal` (`Kirim Pertanyaan`) ke modal masukan.
  - Menambahkan `<nav aria-label="Tautan legal">` pada footer dengan target sentuh minimum `44px`.
  - Memperbaiki copywriting hasil audit `antislop-copywriting` pada halaman legal (kalimat aktif, hapus vague quantifier/jargon/duplikasi/filler) dan memperjelas subteks footer.
- **Pengujian (`tests/legal.test.ts`)**:
  - Menambahkan unit test untuk helper routing legal, tautan footer, dan render ketiga halaman legal (`25 test suites, 176 tests passed`).

### Perbaikan Audit Kualitas Kode, Keamanan & Performa
- **Integritas Data Kompresi & Buffer Worker (`src/tools/compress.ts`, `src/utils/pdf.ts`)**:
  - Mengembalikan objek `file` asli saat `keptOriginal: true` agar fallback kompresi tidak menghasilkan PDF 0 byte ketika `ArrayBuffer` di-detach oleh Web Worker.
  - Menyalin input dengan `new Uint8Array(data).slice()` pada `loadPdf()` agar buffer pemanggil tetap aman.
- **Keamanan & Keandalan Backend (`server/src/index.js`, `server/src/feedback.js`)**:
  - Menghapus `app.use(express.json())` global supaya batas `16kb` di `POST /api/feedback` benar-benar aktif, dan menambahkan middleware error terpusat (`413` untuk payload/berkas kebesaran, `403` untuk CORS).
  - Mencegah race condition dan slot leak `activeConversions` dengan reservasi slot sinkron sebelum `await`, cleanup di `finally`, dukungan opt-in `TRUST_PROXY`, serta cache `findLibreOfficeBinary()` (plus `resetLibreOfficeCache()`).
  - Menyatukan route `word-to-pdf` dan `pdf-to-word` ke satu factory `createConversionHandler()`.
  - Memperkuat rate limiter feedback: `getClientIp()` mengabaikan header `x-forwarded-for` mentah dan `createRateLimiter()` memangkas entri kadaluarsa saat `hits.size > 100`.
- **Konversi, Tanda Tangan & CSP (`src/tools/wordToPdf.ts`, `src/tools/pdfToWord.ts`, `src/tools/sign.ts`, `index.html`, `vite.config.ts`)**:
  - Mengekstrak helper bersama `convertDocumentViaServer()` untuk menghindari duplikasi fetch antar konverter.
  - Memfilter item `TextMarkedContent` tanpa `transform` pada `convertPdfToWordClient()` serta mengevaluasi deteksi heading pada baris pertama halaman (`lastY === null`).
  - Menambahkan cache `PDFImage` per `signatureDataUrl` pada `applySignatureToPdf()` agar tanda tangan berulang tidak di-embed ulang.
  - Menghapus `https://cdnjs.cloudflare.com` dari CSP `index.html` dan menginjeksikan origin `VITE_BACKEND_URL` ke `connect-src` lewat plugin Vite.
- **Modularisasi Frontend & Pembersihan (`src/main.ts`, `src/controllers/*`, `src/types/index.ts`, `package.json`, `README.md`)**:
  - Memecah `src/main.ts` ke `src/controllers/{types,feedbackController,signController,toolRunner}.ts`.
  - Mereset `signTargetPage` dan `signBoxNorm` saat ganti alat/file, melewati parsing `loadPdf()` ganda untuk `split`/`organize`, dan membatalkan loop render thumbnail bila elemen `grid` sudah dilepas dari DOM.
  - Menghapus dependensi tak terpakai (`lucide`, `@types/html2canvas`, `tsx`), file mati (`src/counter.ts`, `src/self_check.mjs`), aset template tak terpakai (`src/assets/*`, `public/{favicon,icons}.svg`), interface `ProgressState`, dan klaim Lucide Icons di `README.md`.
- **Pengujian (`tests/auditFixes.test.ts`, `tests/optimization.test.ts`)**:
  - Menambahkan test untuk `mergePdfs`, `splitPdf` (single & zip), `convertImagesToPdf`, fallback `compressPdf`, `convertPdfToWordClient`, cache `applySignatureToPdf`, `getClientIp`, pruning `createRateLimiter`, dan route HTTP Express (`413` & `400`).
  - Memperbarui `tests/optimization.test.ts` agar mengikuti struktur controller baru (`24 test suites, 170 tests passed`).

### Perbaikan Audit Antislop, Aksesibilitas & Konsistensi Visual
- **Kontras WCAG AA (`src/main.ts`, `src/components/toolWorkspace.ts`, `src/components/footer.ts`, `src/components/hero.ts`)**:
  - Memperbaiki kontras kartu thumbnail Split (`split-thumb-card`) di light/dark mode (`text-slate-900 dark:text-slate-100`).
  - Menaikkan kontras warna teks/tombol ke `emerald-700`, `amber-700`, dan `slate-600` di atas `bg-slate-100`.
- **Aksesibilitas & Semantik (`src/style.css`, `src/components/toolGrid.ts`, `src/components/toolWorkspace.ts`, `src/components/feedbackModal.ts`, `src/components/header.ts`, `src/main.ts`)**:
  - Mengubah kartu alat (`.tool-card`) dan `.split-thumb-card` menjadi native `<button type="button">` serta menghapus listener `keydown` duplikat.
  - Menambahkan aturan base terpusat `cursor: pointer` dan `cursor: not-allowed` di `@layer base`.
  - Menambahkan `aria-hidden="true"` pada SVG dekoratif dan merapikan hierarki heading (`<h1>` -> `<h2>` -> `<h3>`).
  - Memperkuat focus ring pada `#split-range-input` dan `feedbackModal.ts`, menaikkan target sentuh ke minimum `44px`, dan memastikan tombol hapus gambar dapat diakses di mobile maupun keyboard.
- **Pembersihan Visual & Kejujuran Klaim (`DESIGN.md`, `src/tools/index.ts`, `src/components/hero.ts`, `src/components/header.ts`, `src/components/footer.ts`, `src/components/toolWorkspace.ts`)**:
  - Menghapus glow orb hero, eyebrow pill redundan, dot status dekoratif, `animate-pulse`, emoji `💡`, dan estimasi persentase kompresi tanpa sumber.
  - Membedakan status engine `Engine Hybrid (Server / Browser)` untuk `word-to-pdf` / `pdf-to-word` vs `Proses Lokal di Browser` untuk alat lainnya.
  - Menyelaraskan palet `accentColor` seluruh kartu alat ke Steel Blue, Sky, dan Slate serta menambahkan deklarasi `Dial: ENERGY 1 / RHYTHM 2 / MOTION 1` di `DESIGN.md`.
- **Pengujian (`tests/hardening.test.ts`)**:
  - Memperbarui assertion kartu alat agar sesuai native `<button type="button">` (`23 test suites, 156 tests passed`).

## Versi 0.2.5

### Penyempurnaan Fitur: Hubungi Kami & Masukan
- **Frontend (`src/utils/feedback.ts`, `src/components/feedbackModal.ts`, `src/main.ts`)**:
  - Memperluas kategori dari 3 menjadi 5 (`Bug`, `Saran Fitur Baru`, `Enhancement`, `Privasi & Keamanan`, `Lainnya`).
  - Menambahkan dropdown `Topik Spesifik` (`#feedback-subject`) yang opsinya berubah otomatis sesuai kategori terpilih melalui peta `FEEDBACK_SUBJECT_OPTIONS` dan helper `getDefaultSubjectForCategory`.
  - Menambahkan panel ringkas bantuan cepat & info privasi (`<details id="feedback-faq-details">`) sebelum form dan memperbarui judul modal menjadi `Hubungi Kami & Masukan`.
  - Menambahkan validasi `subject` opsional (maks 120 karakter dan proteksi header injection `\r`/`\n`).
  - Menyertakan `subject` pada state modal, reset otomatis saat ganti kategori/reset form, serta payload pengiriman `submitFeedback`.
- **Backend (`server/src/feedback.js`)**:
  - Memperluas dukungan kategori dengan `privacy` (`Privasi & Keamanan`) dan `other` (`Lainnya`).
  - Menambahkan validasi `subject` opsional (backward-compatible, maks 120 karakter, anti header injection).
  - Memperbarui format subject email menjadi `[Andesa PDF][<Kategori>] <Topik>` (fallback `Masukan Baru` jika kosong) dan menambahkan baris `Topik` pada isi email plain-text.
- **Pengujian (`tests/feedback.test.ts`)**:
  - Menambahkan unit test untuk kategori baru, validasi `subject`, format email dengan/tanpa `subject`, dan render modal (`23 test suites, 156 tests passed`).
