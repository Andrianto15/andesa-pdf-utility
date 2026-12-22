# Changelog - 22-12-2026

## Versi 0.2.4

### Fitur Baru & Peningkatan (Quick Wins #1)
- **PDF ke JPG / PNG (`src/tools/pdfToImage.ts`)**:
  - Menambahkan modul konversi halaman PDF menjadi gambar JPG atau PNG dengan pilihan resolusi (`1.5x`, `2x`, `3x`).
  - Dokumen 1 halaman langsung diunduh sebagai file gambar; dokumen multi-halaman otomatis dikemas dalam arsip `.zip`.
- **Watermark & Nomor Halaman (`src/tools/watermark.ts`)**:
  - Menambahkan modul untuk membubuhkan teks watermark diagonal transparan (warna abu-abu, merah, biru, hitam; transparansi 15%/25%/40%) dan nomor halaman otomatis (posisi bawah tengah, bawah kanan, atas kanan; format `Hal. 1 dari N`, `1 / N`, `1, 2, 3...`).
- **Kompres PDF Lossless & Guard Ukuran (`src/tools/compress.ts`)**:
  - Menambahkan preset `lossless` berbasis `useObjectStreams: true` tanpa rasterize agar teks tetap dapat diseleksi.
  - Menambahkan guard `keptOriginal`: jika ukuran hasil kompresi tidak lebih kecil dari ukuran awal, file asli dipertahankan disertai notifikasi jelas di tampilan hasil.
- **Bundling Worker PDF.js Lokal (`src/utils/pdf.ts`)**:
  - Mengganti `workerSrc` dan `cMapUrl` dari CDN `cdnjs.cloudflare.com` menjadi worker lokal via `new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url)` agar aplikasi berjalan 100% offline. Tetap mempertahankan `isEvalSupported: false`.
- **Perbaikan Memory Leak (`src/tools/jpgToPdf.ts`)**:
  - Menambahkan pemanggilan `URL.revokeObjectURL(objectUrl)` pada `img.onload` dan `img.onerror` di `convertBlobToPngBuffer()`.
- **UI & Aksesibilitas**:
  - Mendaftarkan kedua alat baru pada `src/types/index.ts`, `src/tools/index.ts`, `src/components/toolGrid.ts`, `src/components/toolWorkspace.ts`, dan `src/main.ts` dengan kepatuhan target sentuh `min-h-[44px]`, `appearance-none` + ikon chevron kustom, sanitasi `escapeHtml()`, dark mode, dan tanpa kelas `text-slate-400`.
- **Pengujian & Dokumentasi**:
  - Memperbarui `tests/tools.test.ts` (10 tools) dan menambahkan `tests/quickWins.test.ts`.
  - Memperbarui `docs/PRD.md` dengan Modul 9, Modul 10, Compress lossless + guard ukuran, bundling worker lokal, dan cleanup ObjectURL.

### Core UX Upgrade #2
- **Hash Routing (`src/utils/router.ts`)**:
  - Sinkronisasi navigasi alat ke `#/<tool-id>` dan `#/` beserta listener `hashchange` agar tombol Back/Forward browser berfungsi.
- **Atur & Putar Halaman (`src/tools/organize.ts`)**:
  - Menambahkan modul ke-11 (`organize`) untuk reorder, rotate 90°/180°/270°, dan delete halaman secara visual per thumbnail dengan tombol kontrol 44x44px dan reset urutan.
- **Multi-Placement & Upload JPG di Sign PDF (`src/tools/sign.ts`, `src/main.ts`)**:
  - Mendukung embed tanda tangan format PNG dan JPEG (`embedJpg` / `embedPng`).
  - Menambahkan daftar multi-penempatan (`#btn-add-sign-placement`, `#sign-placements-list`) agar pengguna dapat membubuhkan beberapa tanda tangan lintas halaman dalam satu kali eksekusi.
- **Indikator Engine Konversi Hybrid (`src/components/toolWorkspace.ts`, `src/main.ts`)**:
  - Menampilkan status live engine (`#conversion-engine-status`) pada `word-to-pdf` dan `pdf-to-word`: **Server Presisi (LibreOffice)** atau **Lokal Browser (Fallback Otomatis)**.
- **Pengujian & Dokumentasi**:
  - Memperbarui `tests/tools.test.ts` (11 tools) dan menambahkan `tests/coreUx.test.ts`.
  - Memperbarui `docs/PRD.md` dengan Modul 11, Hash Routing, Multi-Placement Sign + JPG, dan Indikator Engine Hybrid.
