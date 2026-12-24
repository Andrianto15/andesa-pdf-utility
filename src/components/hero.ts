export function renderHero(): string {
  return `
    <section class="relative pt-8 pb-6 sm:pt-14 sm:pb-10 text-center">
      <div class="max-w-4xl mx-auto px-4 sm:px-6">
        <h1 class="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 mb-4 leading-tight">
          Olah Dokumen PDF,<br class="hidden sm:inline"/>
          <span class="text-steelblue-600 dark:text-steelblue-400">Langsung di Browser</span>
        </h1>

        <p class="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-7 leading-relaxed">
          Gabungkan, pisahkan, kompres, tanda tangani, hingga konversi PDF ke Word, gambar, dan Markdown. 9 dari 11 alat berjalan lokal tanpa unggah ke server.
        </p>

        <!-- Feature pills -->
        <div class="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 text-xs font-medium text-slate-700 dark:text-slate-300">
          <div class="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 shadow-xs">
            <svg class="w-4 h-4 text-emerald-700 dark:text-emerald-400 flex-shrink-0" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
            <span>Proses Lokal di Browser</span>
          </div>
          <div class="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 shadow-xs">
            <svg class="w-4 h-4 text-emerald-700 dark:text-emerald-400 flex-shrink-0" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
            <span>Tanpa Akun</span>
          </div>
          <div class="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 shadow-xs">
            <svg class="w-4 h-4 text-emerald-700 dark:text-emerald-400 flex-shrink-0" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
            <span>Gratis Tanpa Kuota</span>
          </div>
        </div>
      </div>
    </section>
  `;
}
