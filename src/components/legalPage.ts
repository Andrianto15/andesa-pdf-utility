/**
 * Nama File    : legalPage.ts
 * Deskripsi    : Komponen dan konten terstruktur untuk halaman Kebijakan Privasi, Syarat Layanan, dan Kebijakan Cookie.
 * Dibuat oleh  : Andrianto Nur Iskandar
 * Tanggal      : 2026-12-24
 */

import type { LegalPageId } from '../types';
import { formatLegalHash } from '../utils/router';

interface LegalSection {
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

interface LegalDocument {
  id: LegalPageId;
  navLabel: string;
  title: string;
  summary: string;
  updatedAt: string;
  sections: LegalSection[];
}

const UPDATED_AT = '24 Desember 2026';

export const LEGAL_PAGES: Record<LegalPageId, LegalDocument> = {
  'kebijakan-privasi': {
    id: 'kebijakan-privasi',
    navLabel: 'Kebijakan Privasi',
    title: 'Kebijakan Privasi',
    summary:
      'Bagaimana Andesa PDF memproses dokumen di browser, menangani konversi Word di server, dan meneruskan pesan dari formulir masukan.',
    updatedAt: UPDATED_AT,
    sections: [
      {
        title: 'Pemrosesan Lokal di Browser',
        paragraphs: [
          '9 dari 11 alat di Andesa PDF memproses dokumen langsung di browser perangkat Anda tanpa mengunggah berkas ke server.',
        ],
        bullets: [
          'Gabungkan PDF (Merge), Pisahkan PDF (Split), Atur & Putar Halaman (Organize), Kompres PDF (Compress), JPG ke PDF, PDF ke Gambar, Watermark & Nomor Halaman, Tanda Tangan PDF (Sign), dan PDF ke Markdown berjalan lokal di browser.',
          'Pengembang tidak menerima atau menyimpan isi dokumen yang Anda proses secara lokal.',
        ],
      },
      {
        title: 'Pemrosesan Hybrid (Konversi Word)',
        paragraphs: [
          'Alat Word (.docx) ke PDF dan PDF ke Word (.docx) mengirim berkas ke server LibreOffice agar hasil tata letak lebih akurat.',
        ],
        bullets: [
          'Saat server aktif, server menerima unggahan maksimal 50MB dan memeriksa magic bytes (%PDF / ZIP) sebelum memproses berkas.',
          'Server menjalankan konversi di profil LibreOffice terisolasi lalu langsung menghapus berkas sementara setelah selesai.',
          'Jika server tidak tersedia, aplikasi otomatis memproses berkas secara lokal di browser.',
        ],
      },
      {
        title: 'Formulir Kirim Masukan',
        paragraphs: [
          'Formulir Kirim Masukan mengirim isi pesan dan info teknis dasar ke email pengembang agar laporan bisa ditindaklanjuti.',
        ],
        bullets: [
          'Data yang dikirim meliputi kategori, topik, isi pesan, serta nama dan alamat email apabila Anda mengisinya secara sukarela.',
          'Informasi teknis dasar yang disertakan: alat yang sedang aktif, versi aplikasi, dan user agent browser.',
          'Berkas PDF atau dokumen yang sedang Anda olah tidak pernah ikut terkirim melalui formulir ini.',
        ],
      },
      {
        title: 'Tanpa Akun & Tanpa Pelacakan Pihak Ketiga',
        paragraphs: [
          'Anda bisa memakai semua alat tanpa login atau membuat akun. Andesa PDF tidak memuat skrip analitik maupun iklan pihak ketiga.',
        ],
      },
    ],
  },
  'syarat-layanan': {
    id: 'syarat-layanan',
    navLabel: 'Syarat Layanan',
    title: 'Syarat Layanan',
    summary:
      'Aturan penggunaan Andesa PDF, batasan tanggung jawab, dan ketentuan lisensi MIT.',
    updatedAt: UPDATED_AT,
    sections: [
      {
        title: 'Akses & Penggunaan Gratis',
        paragraphs: [
          'Andesa PDF gratis dipakai tanpa akun dan tanpa batas kuota.',
        ],
      },
      {
        title: 'Lisensi Open-Source',
        paragraphs: [
          'Kode sumber Andesa PDF dirilis di bawah MIT License (© 2026 Andrianto Nur Iskandar). Anda diperbolehkan menggunakan, mempelajari, memodifikasi, dan mendistribusikan ulang kode sumber sesuai ketentuan lisensi MIT.',
        ],
      },
      {
        title: 'Tanggung Jawab Pengguna',
        paragraphs: [
          'Anda bertanggung jawab penuh atas dokumen yang Anda pilih untuk diproses dan mematuhi hukum yang berlaku di wilayah Anda.',
        ],
        bullets: [
          'Pastikan Anda memiliki hak atau izin sah atas setiap dokumen yang diolah melalui Andesa PDF.',
          'Simpan salinan cadangan (backup) dokumen penting sebelum melakukan kompresi, penggabungan, pemisahan, atau konversi.',
          'Dilarang menyalahgunakan layanan server konversi dengan pengiriman permintaan otomatis berlebihan (spam), percobaan eksploitasi, atau serangan Denial of Service (DoS).',
        ],
      },
      {
        title: 'Batasan Jaminan',
        paragraphs: [
          'Layanan ini disediakan apa adanya ("as-is") tanpa jaminan tersurat maupun tersirat, termasuk namun tidak terbatas pada kesesuaian untuk tujuan tertentu atau akurasi konversi 100% pada dokumen dengan tata letak kompleks. Pengembang tidak bertanggung jawab atas kerugian langsung maupun tidak langsung yang timbul dari penggunaan layanan.',
        ],
      },
    ],
  },
  'kebijakan-cookie': {
    id: 'kebijakan-cookie',
    navLabel: 'Kebijakan Cookie',
    title: 'Kebijakan Cookie',
    summary:
      'Informasi mengenai penggunaan cookie dan penyimpanan lokal browser (localStorage) di Andesa PDF.',
    updatedAt: UPDATED_AT,
    sections: [
      {
        title: 'Tanpa Cookie Pelacakan',
        paragraphs: [
          'Andesa PDF tidak memasang cookie pelacakan, analitik, atau iklan.',
        ],
      },
      {
        title: 'Penyimpanan Lokal Browser (localStorage)',
        paragraphs: [
          'Andesa PDF hanya menyimpan satu data di localStorage browser agar pilihan tema tetap tersimpan saat halaman dibuka lagi.',
        ],
        bullets: [
          'Kunci andesa-theme: menyimpan pilihan mode tampilan terang (light) atau gelap (dark).',
          'Nilai ini tidak dikirim ke server dan tidak digunakan untuk mengidentifikasi Anda.',
        ],
      },
      {
        title: 'Cara Menghapus Data Penyimpanan Lokal',
        paragraphs: [
          'Anda dapat menghapus preferensi tema kapan saja melalui pengaturan privasi atau Developer Tools di browser Anda dengan membersihkan data situs (localStorage / Site Data) untuk domain ini.',
        ],
      },
    ],
  },
};

const LEGAL_NAV_ORDER: readonly LegalPageId[] = [
  'kebijakan-privasi',
  'syarat-layanan',
  'kebijakan-cookie',
];

function renderLegalNav(activePageId: LegalPageId): string {
  return LEGAL_NAV_ORDER.map((id) => {
    const page = LEGAL_PAGES[id];
    const isActive = id === activePageId;
    const activeClasses = isActive
      ? 'bg-steelblue-600 text-white border-steelblue-600 shadow-xs'
      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white';

    return `
      <a
        href="${formatLegalHash(id)}"
        data-legal-link="${id}"
        ${isActive ? 'aria-current="page"' : ''}
        class="min-h-[44px] inline-flex items-center px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500 ${activeClasses}"
      >
        ${page.navLabel}
      </a>
    `;
  }).join('');
}

function renderLegalSection(section: LegalSection, index: number): string {
  const paragraphs = section.paragraphs
    .map(
      (text) =>
        `<p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${text}</p>`
    )
    .join('');

  const bullets = section.bullets
    ? `
      <ul class="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc list-inside leading-relaxed">
        ${section.bullets.map((item) => `<li>${item}</li>`).join('')}
      </ul>
    `
    : '';

  return `
    <section class="py-5 border-b border-slate-100 dark:border-slate-800 last:border-b-0 last:pb-0 first:pt-0">
      <h2 class="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
        ${index + 1}. ${section.title}
      </h2>
      <div class="space-y-2.5">
        ${paragraphs}
      </div>
      ${bullets}
    </section>
  `;
}

/**
 * Merender halaman legal (Kebijakan Privasi, Syarat Layanan, atau Kebijakan Cookie).
 *
 * @param pageId - ID halaman legal yang akan ditampilkan.
 * @returns String HTML untuk konten halaman legal.
 */
export function renderLegalPage(pageId: LegalPageId): string {
  const doc = LEGAL_PAGES[pageId];

  return `
    <section class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <button
          type="button"
          id="btn-back-to-home"
          class="inline-flex items-center self-start gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors text-xs sm:text-sm font-semibold cursor-pointer border border-slate-200/80 dark:border-slate-700 shadow-xs min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500"
        >
          <svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/></svg>
          <span>Kembali ke Katalog</span>
        </button>

        <nav aria-label="Navigasi dokumen legal" class="flex flex-wrap items-center gap-2">
          ${renderLegalNav(pageId)}
        </nav>
      </div>

      <div class="p-5 sm:p-7 rounded-3xl bg-white dark:bg-slate-800/90 border border-slate-200/90 dark:border-slate-700 mb-6 shadow-xs">
        <p class="text-xs font-semibold uppercase tracking-wider text-steelblue-700 dark:text-steelblue-300 mb-2">
          Dokumen Legal • Andesa PDF
        </p>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          ${doc.title}
        </h1>
        <p class="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed max-w-2xl">
          ${doc.summary}
        </p>
        <p class="text-xs text-slate-500 dark:text-slate-300 mt-3 font-medium">
          Terakhir diperbarui: ${doc.updatedAt}
        </p>
      </div>

      <article class="p-5 sm:p-7 rounded-3xl bg-white dark:bg-slate-800/90 border border-slate-200/90 dark:border-slate-700 shadow-xs">
        ${doc.sections.map((section, idx) => renderLegalSection(section, idx)).join('')}
      </article>

      <div class="mt-6 p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 class="text-sm font-bold text-slate-900 dark:text-slate-100">Ada pertanyaan mengenai kebijakan ini?</h2>
          <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            Kirim pertanyaan atau laporan terkait dokumen legal ini langsung ke pengembang.
          </p>
        </div>
        <button
          type="button"
          id="btn-open-feedback-legal"
          class="min-h-[44px] px-4 py-2 rounded-xl bg-steelblue-600 hover:bg-steelblue-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors flex-shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        >
          Kirim Pertanyaan
        </button>
      </div>
    </section>
  `;
}
