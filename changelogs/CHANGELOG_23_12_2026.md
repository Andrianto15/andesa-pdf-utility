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
