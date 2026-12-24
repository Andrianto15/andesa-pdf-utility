export function renderFooter(): string {
  return `
    <footer class="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-10 text-slate-500 dark:text-slate-300 text-xs transition-colors">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div class="flex flex-col sm:flex-row items-center gap-3">
            <div class="w-8 h-8 rounded-lg bg-steelblue-50 dark:bg-steelblue-950 text-steelblue-600 dark:text-steelblue-400 flex items-center justify-center flex-shrink-0">
              <svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
            </div>
            <div>
              <p class="font-bold text-slate-800 dark:text-slate-200">Andesa PDF - Toolkit PDF Tanpa Batas & Free</p>
              <p class="text-[11px] text-slate-500 dark:text-slate-300 mt-0.5">11 alat untuk menggabungkan, memisahkan, mengompres, menandatangani, dan mengonversi PDF langsung di browser.</p>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-slate-600 dark:text-slate-300 font-medium">
            <span class="text-emerald-700 dark:text-emerald-400">
              Tanpa Batas Kuota
            </span>
            <span>•</span>
            <span>Cepat & Presisi</span>
            <span>•</span>
            <span>100% Free</span>
          </div>
        </div>

        <div class="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-500 text-[11px] dark:text-slate-300 text-center sm:text-left">
          <p>&copy; 2026 Andrianto Nur Iskandar. All rights reserved.</p>
          <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <nav aria-label="Tautan legal" class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              <a
                href="#/kebijakan-privasi"
                data-legal-link="kebijakan-privasi"
                class="min-h-[44px] inline-flex items-center px-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500 rounded-lg"
              >
                Kebijakan Privasi
              </a>
              <a
                href="#/syarat-layanan"
                data-legal-link="syarat-layanan"
                class="min-h-[44px] inline-flex items-center px-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500 rounded-lg"
              >
                Syarat Layanan
              </a>
              <a
                href="#/kebijakan-cookie"
                data-legal-link="kebijakan-cookie"
                class="min-h-[44px] inline-flex items-center px-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500 rounded-lg"
              >
                Kebijakan Cookie
              </a>
            </nav>
            <button
              type="button"
              id="btn-open-feedback-footer"
              class="min-h-[44px] px-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-2 font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500 rounded-lg"
            >
              Kirim Masukan
            </button>
            <p>Dilisensikan di bawah <a href="https://opensource.org/licenses/MIT" target="_blank" rel="noreferrer" class="underline hover:text-slate-800 dark:hover:text-slate-200 transition-colors">MIT License</a>.</p>
          </div>
        </div>
      </div>
    </footer>
  `;
}
