/*
 * Nama File    : theme-init.js
 * Deskripsi    : Inisialisasi tema terang/gelap sebelum render agar tidak terjadi kedipan (FOUC) tanpa inline script.
 * Dibuat oleh  : Tim Andesa PDF
 * Tanggal      : 2026-12-24
 */

(function () {
  try {
    const saved = localStorage.getItem('andesa-theme');
    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
  } catch {
    document.documentElement.classList.add('light');
  }
})();
