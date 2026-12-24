# Changelog - 24-12-2026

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
