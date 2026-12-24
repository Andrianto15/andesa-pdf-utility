# Changelog - 24-12-2026

## Versi 0.2.6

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
