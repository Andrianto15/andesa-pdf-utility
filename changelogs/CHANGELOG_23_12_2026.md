# Changelog - 23-12-2026

## Versi 0.2.4

### Dokumentasi & Pengujian
- **Pembaruan `README.md`**:
  - Memperbarui daftar fitur menjadi 11 tools sesuai kondisi terbaru (`PDF ke JPG / PNG`, `Watermark & Nomor Halaman`, `Atur & Putar Halaman`, kompresi `lossless` + guard ukuran, multi-placement & upload JPG/PNG pada `Sign PDF`).
  - Menambahkan sorotan UX terbaru (Hash Routing `#/<tool-id>`, Dark Mode, worker PDF.js lokal 100% offline, dan indikator status engine hybrid live).
  - Memperbarui badge versi (`npm-v0.2.4`), jumlah test (`141 passed`), versi TypeScript (`6.x`), Vite (`8.x`), serta bagian Tech Stack.
  - Menambahkan panduan lengkap menjalankan service backend microservice (`server/`) menggunakan Docker Compose maupun lokal tanpa Docker (Node.js + LibreOffice), konfigurasi environment variable (`VITE_BACKEND_URL`, `PORT`, `CORS_ORIGIN`, `MAX_CONCURRENT_CONVERSIONS`, `LIBREOFFICE_PATH`), verifikasi `/api/health`, dan daftar endpoint API.
- **Pembaruan Unit Test (`tests/readme.test.ts`)**:
  - Menambahkan verifikasi dokumentasi fitur terbaru dan panduan setup/endpoint backend microservice.

## Versi 0.2.5

### Fitur Baru: Form Masukan Pengguna (SMTP Email)
- **Backend (`server/src/feedback.js`, `server/src/index.js`, `docker-compose.yml`)**:
  - Menambahkan dependency `nodemailer` di `server/` dan endpoint `POST /api/feedback` (JSON limit `16kb`).
  - Menambahkan validasi payload (`bug`, `feature`, `enhancement`, pesan 10-2000 karakter, nama max 100, email opsional valid), proteksi email header injection (`\r`/`\n`), honeypot `website`, dan rate limiter in-memory per IP (5 request / 15 menit).
  - Menambahkan email plain text dengan subject `[Andesa PDF][<Kategori>] Masukan Baru`, `replyTo` opsional, serta metadata konteks (`activeTool`, `appVersion`, `userAgent`).
  - Menambahkan env SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `FEEDBACK_TO_EMAIL`) di `docker-compose.yml` dan indikator `feedbackConfigured` pada `/api/health`.
- **Frontend (`src/utils/feedback.ts`, `src/components/feedbackModal.ts`, `src/components/header.ts`, `src/components/footer.ts`, `src/main.ts`)**:
  - Menambahkan modal masukan mobile-first (bottom-sheet di mobile, dialog terpusat di desktop) dengan dukungan dark/light mode, target sentuh minimal `44x44px`, penutupan via `Escape`/backdrop/tombol tutup, penghitung karakter real-time tanpa reset fokus, dan state loading/error yang jelas.
  - Menambahkan tombol trigger "Masukan" di header (`#btn-open-feedback`) dan footer (`#btn-open-feedback-footer`).
- **Pengujian & Dokumentasi (`tests/feedback.test.ts`, `docs/PRD.md`)**:
  - Menambahkan unit test Jest lengkap untuk validasi frontend/backend, pengiriman `submitFeedback`, UI aksesibilitas modal/header/footer, honeypot, rate limiter, format email, dan handler endpoint.
  - Memperbarui `docs/PRD.md` dengan spesifikasi fitur Form Masukan Pengguna dan endpoint `POST /api/feedback`.
