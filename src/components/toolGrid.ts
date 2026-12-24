import { TOOLS_LIST } from '../tools';
import type { ToolCategory, ToolInfo } from '../types';

export function getToolIconSvg(iconName: string): string {
  switch (iconName) {
    case 'merge':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2"/></svg>`;
    case 'split':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z"/></svg>`;
    case 'minimize-2':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 14h6m0 0v6m0-6L3 21m17-7h-6m0 0v6m0-6l7 7M4 10h6m0 0V4m0 6L3 3m17 7h-6m0 0V4m0 6l7-7"/></svg>`;
    case 'image':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2" ry="2" stroke-width="2"/><circle cx="9" cy="9" r="2" stroke-width="2"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m21 15-3.086-3.086a2 2 0 00-2.828 0L6 21"/></svg>`;
    case 'pen-tool':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>`;
    case 'file-text':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>`;
    case 'file-up':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>`;
    case 'file-down':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>`;
    case 'image-down':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.3 21H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10"/><circle cx="9" cy="9" r="2" stroke-width="2"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m21 15-3-3m3 3v6m0-6-3 3M3 17l5-5 4 4"/></svg>`;
    case 'stamp':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 20h14M6 16h12a1 1 0 001-1v-2a2 2 0 00-2-2h-2.5V8a2.5 2.5 0 00-5 0v3H7a2 2 0 00-2 2v2a1 1 0 001 1z"/></svg>`;
    case 'layers':
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>`;
    default:
      return `<svg class="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/></svg>`;
  }
}

export function renderToolGrid(activeCategory: ToolCategory = 'all'): string {
  const categories: Array<{ id: ToolCategory; label: string }> = [
    { id: 'all', label: 'Semua Alat' },
    { id: 'organize', label: 'Organisir' },
    { id: 'convert', label: 'Konversi' },
    { id: 'security', label: 'Tanda Tangan' },
    { id: 'optimize', label: 'Kompresi' },
  ];

  const filteredTools =
    activeCategory === 'all'
      ? TOOLS_LIST
      : TOOLS_LIST.filter((t) => t.category === activeCategory);

  return `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
      <h2 class="sr-only">Katalog Alat PDF</h2>
      <!-- Category Tabs (Mobile Scrollable) -->
      <div role="tablist" aria-label="Filter kategori alat" class="flex items-center justify-start sm:justify-center gap-2 mb-8 overflow-x-auto py-2 no-scrollbar">
        ${categories
          .map(
            (cat) => `
          <button
            role="tab"
            aria-selected="${activeCategory === cat.id}"
            aria-controls="tool-grid-list"
            data-category="${cat.id}"
            class="category-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap min-h-[44px] flex items-center justify-center ${
              activeCategory === cat.id
                ? 'bg-steelblue-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700 shadow-xs'
            }"
          >
            ${cat.label}
          </button>
        `
          )
          .join('')}
      </div>

      <!-- Tools Cards Grid -->
      <div id="tool-grid-list" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        ${filteredTools.map((tool) => renderSingleToolCard(tool)).join('')}
      </div>
    </section>
  `;
}

function renderSingleToolCard(tool: ToolInfo): string {
  return `
    <button
      type="button"
      aria-label="${tool.title}: ${tool.description}"
      data-tool-id="${tool.id}"
      class="tool-card group relative p-6 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200/90 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-md focus-visible:ring-2 focus-visible:ring-steelblue-500 focus:outline-none transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between shadow-xs text-left w-full"
    >
      <div>
        <!-- Top icon and badge -->
        <div class="flex items-start justify-between mb-4">
          <div class="w-12 h-12 rounded-xl ${tool.accentColor} shadow-xs flex items-center justify-center text-white group-hover:scale-102 transition-transform duration-200">
            ${getToolIconSvg(tool.icon)}
          </div>
          ${
            tool.badge
              ? `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.02em] bg-steelblue-50 dark:bg-steelblue-950 text-steelblue-700 dark:text-steelblue-300 border border-steelblue-200/80 dark:border-steelblue-800">${tool.badge}</span>`
              : ''
          }
        </div>

        <h3 class="text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-slate-950 dark:group-hover:text-white transition-colors mb-1.5">
          ${tool.title}
        </h3>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-300 leading-relaxed">
          ${tool.description}
        </p>
      </div>

      <div class="mt-6 pt-4 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs font-semibold text-steelblue-600 dark:text-steelblue-400 group-hover:text-steelblue-700 dark:group-hover:text-steelblue-300 w-full">
        <span>Buka Alat</span>
        <svg class="w-4 h-4 transform group-hover:translate-x-1 transition-transform" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
      </div>
    </button>
  `;
}
