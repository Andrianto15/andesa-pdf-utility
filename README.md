# Andesa PDF

[![App Version](https://img.shields.io/github/package-json/v/Andrianto15/andesa-pdf-utility?color=2563EB&label=app%20version&logo=github)](https://github.com/Andrianto15/andesa-pdf-utility)
[![NPM Version](https://img.shields.io/badge/npm-v0.2.4-CB3837?logo=npm&logoColor=white)](https://www.npmjs.com/package/andesa-pdf)
[![License: MIT](https://img.shields.io/github/license/Andrianto15/andesa-pdf-utility?color=16A34A)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-141%20passed-16A34A?logo=jest&logoColor=white)](tests)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/Andrianto15/andesa-pdf-utility/pulls)

Aplikasi web utilitas PDF _all-in-one_ yang **tanpa batas dan 100% free**. Pengolah dokumen lengkap, cepat, dan tanpa batasan kuota file.

---

## Fitur Utama (11 Tools)

1. **Gabungkan PDF (Merge PDF)**: Satukan beberapa file PDF menjadi satu dokumen utuh dengan urutan sesuai keinginan.
2. **Pisahkan PDF (Split PDF)**: Pilih dan ekstrak halaman tertentu berdasarkan rentang atau pisahkan menjadi arsip `.zip`.
3. **Kompres PDF (Compress PDF)**: Perkecil ukuran file dengan preset kualitas atau mode **lossless** berbasis `useObjectStreams` (teks tetap bisa diseleksi) serta guard ukuran otomatis agar file asli dipertahankan jika hasil tidak lebih kecil.
4. **Tanda Tangan PDF (Sign PDF)**: Buat tanda tangan via canvas interaktif atau unggah gambar PNG/JPG, lengkap dengan **multi-penempatan** lintas halaman dalam satu kali eksekusi.
5. **JPG / PNG / WEBP ke PDF**: Konversi gambar menjadi dokumen PDF rapi dengan opsi ukuran halaman dan margin.
6. **PDF ke JPG / PNG**: Ekspor halaman PDF ke format JPG atau PNG dengan pilihan resolusi (`1.5x`, `2x`, `3x`). Dokumen multi-halaman otomatis dikemas dalam `.zip`.
7. **PDF ke Markdown**: Ekstrak teks dan struktur dokumen PDF ke format Markdown (`.md`).
8. **Word (.docx) ke PDF**: Konversi dokumen Word (`.docx`) ke PDF secara presisi melalui backend LibreOffice dengan fallback otomatis di browser.
9. **PDF ke Word (.docx)**: Ubah isi PDF menjadi dokumen Word yang dapat diedit, lengkap dengan indikator status engine live.
10. **Watermark & Nomor Halaman**: Tambahkan teks watermark diagonal transparan dan penomoran halaman otomatis.
11. **Atur & Putar Halaman (Organize PDF)**: Ubah urutan, putar `90°`/`180°`/`270°`, dan hapus halaman secara visual per thumbnail.

### Peningkatan UX

- **Hash Routing (`#/<tool-id>`)**: Mendukung navigasi langsung ke setiap alat serta tombol Back/Forward browser.
- **Dark Mode**: Tampilan terang dan gelap yang responsif untuk mobile dan desktop.
- **Worker PDF.js Lokal (100% Offline)**: Worker dan cMap PDF.js di-bundle secara lokal tanpa ketergantungan CDN eksternal.
- **Indikator Engine Hybrid**: Status real-time pada alat `word-to-pdf` dan `pdf-to-word` (**Server Presisi (LibreOffice)** vs **Lokal Browser (Fallback Otomatis)**).

---

## Keamanan & Arsitektur Privasi

- **Sanitasi HTML & Pertahanan XSS**: Nama berkas pengguna, atribut ARIA, pratinjau Markdown, dan notifikasi toast disanitasi dengan `escapeHtml()` sebelum dirender ke DOM.
- **Content Security Policy (CSP)**: Meta tag CSP membatasi eksekusi skrip eksternal, font, dan koneksi HTTP/WebSocket.
- **PDF.js Aman & Lokal**: Menggunakan `isEvalSupported: false` dan bundling worker lokal tanpa fetch ke CDN pihak ketiga.
- **Isolasi Proses LibreOffice**: Backend mengisolasi profil pengguna per-request (`-env:UserInstallation`) dengan flag headless aman.
- **Validasi Magic Bytes**: Verifikasi signature ZIP (`PK\x03\x04`) untuk `.docx` dan `%PDF` untuk `.pdf` sebelum diproses.
- **Mitigasi DoS & CORS**: Pembatasan konkurensi (`MAX_CONCURRENT_CONVERSIONS`), batas unggah `50MB`, dan allowlist origin CORS.
- **Container Non-Root**: Dockerfile backend berjalan sebagai `USER node` (UID 1000).

---

## Keandalan & Fleksibilitas

- **Tanpa Batas Kuota**: Bebas mengolah dan mengonversi dokumen kapan saja secara gratis.
- **Engine Fleksibel**: Mendukung pemrosesan instan **client-side** di browser serta arsitektur hybrid microservice untuk konversi Word ↔ PDF berpresisi tinggi.
- **Tanpa Akun**: Tidak memerlukan registrasi, login, atau token API.

---

## Tech Stack

- **Frontend**: Vite 8, TypeScript 6, Tailwind CSS 4, Lucide Icons
- **PDF & Dokumen Processing**: `pdf-lib`, `pdfjs-dist` (worker lokal), `docx`, `docx-preview`, `html2canvas`, `jszip`
- **Backend Microservice**: Node.js 20+, Express, Multer, CORS, LibreOffice (`libreoffice-writer`, `libreoffice-draw`)
- **Testing & Linting**: Jest 30, `ts-jest`, ESLint 10

---

## Memulai Cepat (Frontend)

### Prasyarat

- Node.js (v18+)
- npm atau pnpm

### Instalasi & Menjalankan

1. Clone repositori:

   ```bash
   git clone https://github.com/Andrianto15/andesa-pdf-utility.git
   cd andesa-pdf
   ```

2. Pasang dependensi:

   ```bash
   npm install
   ```

3. Konfigurasi environment (opsional untuk menghubungkan ke backend microservice):

   ```bash
   cp .env.example .env
   ```

4. Jalankan server pengembangan lokal:

   ```bash
   npm run dev
   ```

5. Bangun dan pratinjau produksi:

   ```bash
   npm run build
   npm run preview
   ```

6. Jalankan unit test:

   ```bash
   npm test
   ```

7. Jalankan lint & autofix:

   ```bash
   npm run lint
   npm run lint:fix
   ```

---

## Menjalankan Service Backend (LibreOffice Microservice)

Service backend bersifat **opsional** dan digunakan untuk konversi presisi tinggi **Word (`.docx`) ↔ PDF** dengan LibreOffice. Jika backend tidak dijalankan, frontend otomatis beralih ke mode **Lokal Browser (Fallback Otomatis)**.

### Opsi 1: Docker Compose (Direkomendasikan)

Prasyarat: Docker dan Docker Compose.

```bash
# Build & jalankan container di background (port 3001)
docker compose up -d --build

# Cek log service
docker compose logs -f backend

# Hentikan service
docker compose down
```

Container `andesa-pdf-backend` sudah menyertakan LibreOffice (`libreoffice-writer`, `libreoffice-draw`) beserta font dasar dan berjalan sebagai non-root `USER node`.

### Opsi 2: Lokal tanpa Docker (Node.js + LibreOffice)

Prasyarat:

- Node.js v18+ (disarankan v20+)
- LibreOffice terpasang di sistem:
  - **macOS (Homebrew)**: `brew install --cask libreoffice`
  - **Ubuntu / Debian**: `sudo apt-get install -y libreoffice-writer libreoffice-draw`

Jalankan service:

```bash
cd server
npm install
npm start
```

Server berjalan di `http://localhost:3001`.

### Konfigurasi Environment

- **Frontend (`.env` di root proyek)**:
  - `VITE_BACKEND_URL` — URL endpoint backend microservice (default: `http://localhost:3001`).
- **Backend (environment variable opsional)**:
  - `PORT` — Port server backend (default: `3001`).
  - `CORS_ORIGIN` — Daftar origin yang diizinkan, dipisahkan koma (default: `http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000`).
  - `MAX_CONCURRENT_CONVERSIONS` — Batas maksimal konversi simultan (default: `3`).
  - `LIBREOFFICE_PATH` — Path kustom ke binary `soffice` jika tidak berada di lokasi standar.

### Verifikasi & Endpoint API

Cek status backend dan ketersediaan LibreOffice:

```bash
curl http://localhost:3001/api/health
```

Endpoint yang tersedia:

- `GET /api/health` — Status service dan path binary LibreOffice.
- `POST /api/convert/word-to-pdf` — Upload `multipart/form-data` dengan field `file` (`.docx`, maks `50MB`).
- `POST /api/convert/pdf-to-word` — Upload `multipart/form-data` dengan field `file` (`.pdf`, maks `50MB`).

---

## Lisensi

Proyek ini dilisensikan di bawah lisensi **[MIT License](LICENSE)** - Copyright (c) 2026 Andrianto Nur Iskandar.
