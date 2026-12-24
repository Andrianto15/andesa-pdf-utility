import { getToolIconSvg } from './toolGrid';
import type { ToolInfo, UploadedFileItem } from '../types';
import { formatBytes, escapeHtml } from '../utils/format';

function isHybridServerTool(toolId: ToolInfo['id']): boolean {
  return toolId === 'word-to-pdf' || toolId === 'pdf-to-word';
}

export function renderToolWorkspace(
  tool: ToolInfo,
  files: UploadedFileItem[],
  isProcessing: boolean,
  progressText: string,
  progressPercent: number,
  resultBlob: Blob | null,
  resultDetails?: {
    filename: string;
    originalSize?: number;
    newSize?: number;
    keptOriginal?: boolean;
    markdownText?: string;
    pageCount?: number;
    wordCount?: number;
    charCount?: number;
  }
): string {
  return `
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <!-- Back Navigation Bar -->
      <div class="flex items-center justify-between mb-6">
        <button
          type="button"
          id="btn-back-to-home"
          class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors text-xs sm:text-sm font-semibold cursor-pointer border border-slate-200/80 dark:border-slate-700 shadow-xs min-h-[44px]"
        >
          <svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"/></svg>
          <span>Kembali ke Katalog</span>
        </button>

        <div class="flex items-center gap-2">
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400"></span>
          <span class="text-xs font-medium text-slate-600 dark:text-slate-300">${
            isHybridServerTool(tool.id) ? 'Engine Hybrid (Server / Browser)' : 'Proses Lokal di Browser'
          }</span>
        </div>
      </div>

      <!-- Tool Header Banner -->
      <div class="p-5 sm:p-7 rounded-3xl bg-white dark:bg-slate-800/90 border border-slate-200/90 dark:border-slate-700 mb-6 sm:mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-xs">
        <div class="flex items-center gap-4 sm:gap-5">
          <div class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl ${tool.accentColor} shadow-xs flex-shrink-0 flex items-center justify-center text-white">
            ${getToolIconSvg(tool.icon)}
          </div>
          <div>
            <div class="flex items-center gap-2.5">
              <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">${tool.title}</h1>
              ${tool.badge ? `<span class="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-steelblue-50 dark:bg-steelblue-950 text-steelblue-700 dark:text-steelblue-300 border border-steelblue-200/80 dark:border-steelblue-800">${tool.badge}</span>` : ''}
            </div>
            <p class="text-slate-500 dark:text-slate-300 text-xs sm:text-sm mt-1 max-w-xl leading-relaxed">${tool.description}</p>
          </div>
        </div>
      </div>

      <!-- Main Workspace Container -->
      ${
        resultBlob
          ? renderResultView(tool, resultBlob, resultDetails)
          : files.length === 0
          ? renderUploadDropzone(tool)
          : renderToolControlPanel(tool, files, isProcessing, progressText, progressPercent)
      }
    </section>
  `;
}

function renderUploadDropzone(tool: ToolInfo): string {
  return `
    <div
      id="dropzone"
      class="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-steelblue-500 dark:hover:border-steelblue-400 rounded-3xl p-8 sm:p-14 text-center bg-white dark:bg-slate-800/80 hover:bg-steelblue-50/[0.3] dark:hover:bg-slate-800/95 transition-all duration-300 cursor-pointer group shadow-xs"
    >
      <input
        type="file"
        id="file-input"
        class="hidden"
        accept="${tool.accept}"
        ${tool.multiple ? 'multiple' : ''}
        aria-label="Pilih berkas dokumen"
      />
      <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-steelblue-50 dark:bg-steelblue-950/60 border border-steelblue-100 dark:border-steelblue-800 text-steelblue-600 dark:text-steelblue-400 mx-auto flex items-center justify-center mb-5 group-hover:scale-105 group-hover:bg-steelblue-100/70 transition-all duration-300 shadow-xs">
        <svg class="w-8 h-8 sm:w-10 sm:h-10" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/></svg>
      </div>

      <h2 class="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 mb-1.5">
        Pilih atau Tarik File ke Sini
      </h2>
      <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-300 mb-6 max-w-md mx-auto">
        ${tool.multiple ? 'Dapat memilih beberapa file sekaligus.' : 'Pilih 1 file untuk diproses.'}
        Format didukung: <span class="text-steelblue-700 dark:text-steelblue-300 bg-steelblue-50 dark:bg-steelblue-950 px-2 py-0.5 rounded font-mono text-xs">${tool.accept}</span>
      </p>

      <button
        type="button"
        id="btn-browse"
        class="px-6 py-3 rounded-xl bg-steelblue-600 hover:bg-steelblue-700 text-white font-semibold text-xs sm:text-sm shadow-xs hover:shadow-sm transition-all cursor-pointer inline-flex items-center gap-2 min-h-[44px]"
      >
        <svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
        Pilih File dari Perangkat
      </button>

      <div class="mt-8 pt-5 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-slate-500 dark:text-slate-300">
        <span class="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
          <svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
          Tanpa Batas & Free
        </span>
        <span>•</span>
        <span>Maksimal 100MB per file</span>
        <span>•</span>
        <span>Tanpa Registrasi</span>
      </div>
    </div>
  `;
}

function renderToolControlPanel(
  tool: ToolInfo,
  files: UploadedFileItem[],
  isProcessing: boolean,
  progressText: string,
  progressPercent: number
): string {
  return `
    <div class="space-y-6">
      <!-- File Management / Configuration Card -->
      <div class="p-5 sm:p-7 rounded-3xl bg-white dark:bg-slate-800/90 border border-slate-200/90 dark:border-slate-700 shadow-xs">
        <div class="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-700/60 mb-6">
          <div class="flex items-center gap-2.5">
            <span class="w-2.5 h-2.5 rounded-full bg-steelblue-600"></span>
            <h2 class="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">Dokumen Siap Diproses (${files.length})</h2>
          </div>
          ${
            tool.multiple
              ? `
            <label class="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer border border-slate-200 dark:border-slate-600 transition-colors inline-flex items-center gap-1.5 min-h-[44px]">
              <svg class="w-3.5 h-3.5" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
              <span>Tambah File</span>
              <input type="file" id="file-add-more" class="hidden" accept="${tool.accept}" multiple aria-label="Tambah berkas dokumen tambahan" />
            </label>
          `
              : `
            <button type="button" id="btn-clear-files" class="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 font-semibold cursor-pointer min-h-[44px] px-2">Ganti File</button>
          `
          }
        </div>

        <!-- Tool Specific Interactive Body -->
        <div id="tool-custom-body" class="mb-6">
          ${renderSpecificToolControls(tool, files)}
        </div>

        <!-- Processing Progress Bar -->
        ${
          isProcessing
            ? `
          <div id="progress-container" role="status" aria-live="polite" class="mt-6 pt-5 border-t border-slate-100 dark:border-slate-700/60">
            <div class="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              <span class="flex items-center gap-2">
                <svg class="w-4 h-4 animate-spin text-steelblue-600 dark:text-steelblue-400" viewBox="0 0 24 24" fill="none"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                <span id="progress-text">${progressText || 'Sedang memproses...'}</span>
              </span>
              <span id="progress-percent">${progressPercent}%</span>
            </div>
            <div class="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2.5 overflow-hidden" role="progressbar" aria-valuenow="${progressPercent}" aria-valuemin="0" aria-valuemax="100" aria-label="Progres pemrosesan dokumen">
              <div id="progress-bar-fill" class="bg-steelblue-600 h-2.5 rounded-full transition-all duration-300" style="width: ${progressPercent}%"></div>
            </div>
          </div>
        `
            : ''
        }

        <!-- Action Button -->
        <div class="mt-6 pt-5 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-end gap-3 sm:gap-4">
          <button
            type="button"
            id="btn-reset-all"
            ${isProcessing ? 'disabled' : ''}
            class="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-50 min-h-[44px]"
          >
            Batal
          </button>
          <button
            type="button"
            id="btn-process-action"
            ${isProcessing ? 'disabled' : ''}
            class="px-6 sm:px-8 py-3 rounded-xl bg-steelblue-600 hover:bg-steelblue-700 text-white font-bold text-xs sm:text-sm shadow-xs hover:shadow-sm transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50 min-h-[44px]"
          >
            <span>${tool.actionText}</span>
            <svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderSpecificToolControls(tool: ToolInfo, files: UploadedFileItem[]): string {
  switch (tool.id) {
    case 'merge':
      return renderMergeControls(files);
    case 'split':
      return renderSplitControls(files[0]);
    case 'organize':
      return renderOrganizeControls(files[0]);
    case 'compress':
      return renderCompressControls(files[0]);
    case 'jpg-to-pdf':
      return renderJpgToPdfControls(files);
    case 'pdf-to-image':
      return renderPdfToImageControls(files[0]);
    case 'watermark':
      return renderWatermarkControls(files[0]);
    case 'sign':
      return renderSignControls(files[0]);
    case 'pdf-to-markdown':
      return renderPdfToMarkdownControls(files[0]);
    case 'word-to-pdf':
    case 'pdf-to-word':
      return renderHybridConversionControls(files[0]);
    default:
      return '';
  }
}

function renderMergeControls(files: UploadedFileItem[]): string {
  return `
    <div class="space-y-3" id="merge-file-list">
      <p class="text-xs text-slate-500 dark:text-slate-300 mb-2">Urutan file di bawah menentukan urutan halaman pada dokumen akhir.</p>
      ${files
        .map(
          (item, idx) => `
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 transition-colors" data-file-id="${item.id}">
          <div class="flex items-center gap-3 min-w-0">
            <span class="w-6 h-6 rounded-lg bg-steelblue-100 dark:bg-steelblue-950 text-steelblue-700 dark:text-steelblue-300 text-xs font-bold flex items-center justify-center flex-shrink-0">${idx + 1}</span>
            <div class="truncate">
              <p class="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(item.file.name)}</p>
              <p class="text-xs text-slate-500 dark:text-slate-300">${item.sizeFormatted}</p>
            </div>
          </div>
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <button type="button" data-move-up="${item.id}" aria-label="Geser ${escapeHtml(item.file.name)} ke atas" class="p-2 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-600 transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center" title="Geser ke Atas">
              <svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"/></svg>
            </button>
            <button type="button" data-move-down="${item.id}" aria-label="Geser ${escapeHtml(item.file.name)} ke bawah" class="p-2 rounded-lg bg-white dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-600 transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center" title="Geser ke Bawah">
              <svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </button>
            <button type="button" data-remove="${item.id}" aria-label="Hapus ${escapeHtml(item.file.name)}" class="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer border border-rose-200 dark:border-rose-800 min-h-[44px] min-w-[44px] flex items-center justify-center" title="Hapus">
              <svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

function renderSplitControls(file: UploadedFileItem): string {
  return `
    <div class="space-y-6">
      <div class="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
        <div>
          <h4 class="text-sm font-bold text-slate-900 dark:text-slate-100">${escapeHtml(file.file.name)}</h4>
          <p class="text-xs text-slate-500 dark:text-slate-300">${file.sizeFormatted} • ${file.pageCount || '?'} Halaman</p>
        </div>
      </div>

      <!-- Mode Split -->
      <div>
        <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Mode Output Ekstraksi</label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="p-4 rounded-xl border border-steelblue-500 bg-steelblue-50/50 dark:bg-steelblue-950/40 cursor-pointer flex items-start gap-3">
            <input type="radio" name="split-mode" value="single" checked class="mt-1" />
            <div>
              <p class="text-sm font-bold text-slate-900 dark:text-slate-100">Gabungkan Halaman Terpilih</p>
              <p class="text-xs text-slate-500 dark:text-slate-300">Semua halaman terpilih digabung menjadi 1 file PDF baru.</p>
            </div>
          </label>
          <label class="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer flex items-start gap-3">
            <input type="radio" name="split-mode" value="zip" class="mt-1" />
            <div>
              <p class="text-sm font-bold text-slate-900 dark:text-slate-100">Pecah Per Halaman (ZIP)</p>
              <p class="text-xs text-slate-500 dark:text-slate-300">Setiap halaman menjadi file PDF terpisah di dalam arsip ZIP.</p>
            </div>
          </label>
        </div>
      </div>

      <!-- Input Rentang Halaman -->
      <div>
        <label for="split-range-input" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
          Rentang Halaman (Contoh: <code class="text-steelblue-600 dark:text-steelblue-300 bg-steelblue-50 dark:bg-steelblue-950 px-1 py-0.5 rounded">1-3, 5</code>)
        </label>
        <input
          type="text"
          id="split-range-input"
          value="1"
          placeholder="Contoh: 1-3, 5"
          class="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500 focus:outline-none min-h-[44px]"
        />
        <p class="text-[11px] text-slate-500 dark:text-slate-300 mt-1">Kosongkan atau ketik "1-${file.pageCount || 1}" untuk memilih semua halaman.</p>
      </div>

      <!-- Thumbnails Grid -->
      <div>
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-xs font-bold text-slate-700 dark:text-slate-300 tracking-[0.02em]">Pilih Halaman Secara Visual</h3>
          <div class="flex items-center gap-2 text-xs">
            <button type="button" id="btn-select-all-pages" class="text-steelblue-600 dark:text-steelblue-400 hover:text-steelblue-700 dark:hover:text-steelblue-300 font-semibold cursor-pointer min-h-[44px] inline-flex items-center px-2 py-1 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors">Pilih Semua</button>
            <span class="text-slate-300 dark:text-slate-600">•</span>
            <button type="button" id="btn-clear-pages" class="text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100 font-semibold cursor-pointer min-h-[44px] inline-flex items-center px-2 py-1 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors">Reset</button>
          </div>
        </div>
        <div id="split-thumbnails-grid" class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-96 overflow-y-auto p-2 bg-slate-100 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700">
          <div class="col-span-full py-8 text-center text-xs text-slate-600 dark:text-slate-300">Memuat thumbnail halaman...</div>
        </div>
      </div>
    </div>
  `;
}

function renderCompressControls(file: UploadedFileItem): string {
  return `
    <div class="space-y-6">
      <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <div>
          <h4 class="text-sm font-bold text-slate-900 dark:text-slate-100">${escapeHtml(file.file.name)}</h4>
          <p class="text-xs text-slate-500 dark:text-slate-300">Ukuran Saat Ini: <span class="text-steelblue-600 dark:text-steelblue-400 font-semibold">${file.sizeFormatted}</span></p>
        </div>
        <span class="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">Siap Dikompres</span>
      </div>

      <div>
        <label class="block text-xs font-bold tracking-[0.02em] text-slate-600 dark:text-slate-300 mb-3">Pilih Level Kompresi</label>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label class="relative p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer flex flex-col justify-between transition-all group shadow-xs min-h-[44px]">
            <input type="radio" name="compress-level" value="lossless" class="absolute top-4 right-4" />
            <div>
              <span class="text-xs font-bold tracking-[0.02em] text-teal-700 dark:text-teal-400">Lossless</span>
              <h3 class="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">Teks Tetap Utuh</h3>
              <p class="text-xs text-slate-500 dark:text-slate-300 mt-2">Optimasi struktur objek tanpa rasterize gambar; teks tetap bisa diseleksi.</p>
            </div>
          </label>

          <label class="relative p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer flex flex-col justify-between transition-all group shadow-xs min-h-[44px]">
            <input type="radio" name="compress-level" value="extreme" class="absolute top-4 right-4" />
            <div>
              <span class="text-xs font-bold tracking-[0.02em] text-amber-700 dark:text-amber-400">Ekstrem</span>
              <h3 class="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">Ukuran Terkecil</h3>
              <p class="text-xs text-slate-500 dark:text-slate-300 mt-2">Prioritas ukuran file terkecil dengan kualitas gambar lebih rendah.</p>
            </div>
          </label>

          <label class="relative p-5 rounded-2xl border-2 border-steelblue-600 dark:border-steelblue-500 bg-steelblue-50/50 dark:bg-steelblue-950/40 cursor-pointer flex flex-col justify-between transition-all group shadow-sm min-h-[44px]">
            <input type="radio" name="compress-level" value="recommended" checked class="absolute top-4 right-4" />
            <div>
              <span class="text-xs font-bold tracking-[0.02em] text-steelblue-700 dark:text-steelblue-300">Rekomendasi</span>
              <h3 class="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">Kualitas Bagus</h3>
              <p class="text-xs text-slate-500 dark:text-slate-300 mt-2">Keseimbangan keterbacaan teks dan ukuran file.</p>
            </div>
          </label>

          <label class="relative p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer flex flex-col justify-between transition-all group shadow-xs min-h-[44px]">
            <input type="radio" name="compress-level" value="light" class="absolute top-4 right-4" />
            <div>
              <span class="text-xs font-bold tracking-[0.02em] text-emerald-700 dark:text-emerald-400">Ringan</span>
              <h3 class="text-base font-bold text-slate-900 dark:text-slate-100 mt-1">Kualitas Tinggi</h3>
              <p class="text-xs text-slate-500 dark:text-slate-300 mt-2">Penurunan ukuran moderat dengan kualitas visual nyaris identik.</p>
            </div>
          </label>
        </div>
      </div>
    </div>
  `;
}

function renderJpgToPdfControls(files: UploadedFileItem[]): string {
  return `
    <div class="space-y-6">
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label for="jpg-page-size" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Ukuran Halaman</label>
          <div class="relative w-full">
            <select id="jpg-page-size" class="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500/20 focus:outline-none cursor-pointer min-h-[44px] transition-colors">
              <option value="a4" selected>A4 (Standar)</option>
              <option value="letter">Letter</option>
              <option value="fit">Sesuai Ukuran Gambar</option>
            </select>
            <div class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500 dark:text-slate-300" aria-hidden="true">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
        </div>

        <div>
          <label for="jpg-orientation" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Orientasi</label>
          <div class="relative w-full">
            <select id="jpg-orientation" class="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500/20 focus:outline-none cursor-pointer min-h-[44px] transition-colors">
              <option value="auto" selected>Otomatis (Sesuai Gambar)</option>
              <option value="portrait">Tegak (Portrait)</option>
              <option value="landscape">Mendatar (Landscape)</option>
            </select>
            <div class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500 dark:text-slate-300" aria-hidden="true">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
        </div>

        <div>
          <label for="jpg-margin" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Margin Halaman</label>
          <div class="relative w-full">
            <select id="jpg-margin" class="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500/20 focus:outline-none cursor-pointer min-h-[44px] transition-colors">
              <option value="0" selected>Tanpa Margin</option>
              <option value="20">Kecil (20pt)</option>
              <option value="40">Sedang (40pt)</option>
            </select>
            <div class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500 dark:text-slate-300" aria-hidden="true">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
        </div>
      </div>

      <!-- Images Preview Grid -->
      <div>
        <p class="text-xs font-bold tracking-[0.02em] text-slate-600 dark:text-slate-300 mb-3">Daftar Gambar (${files.length})</p>
        <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-80 overflow-y-auto p-2 bg-slate-100 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700">
          ${files
            .map(
              (item, idx) => `
            <div class="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 aspect-square flex flex-col items-center justify-center shadow-xs">
              <img src="${item.previewUrl || ''}" alt="Pratinjau berkas gambar ${idx + 1}" class="w-full h-full object-cover" />
              <div class="absolute inset-0 bg-slate-900/60 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button type="button" data-remove-img="${item.id}" aria-label="Hapus gambar ${idx + 1}" class="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-lg bg-rose-600 text-white hover:bg-rose-500 transition-colors cursor-pointer" title="Hapus">
                  <svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                </button>
              </div>
              <span class="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/80 text-[10px] text-white font-mono">${idx + 1}</span>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderSignControls(file: UploadedFileItem): string {
  return `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 gap-3">
        <div>
          <h4 class="text-sm font-bold text-slate-900 dark:text-slate-100">${escapeHtml(file.file.name)}</h4>
          <p class="text-xs text-slate-500 dark:text-slate-300">${file.sizeFormatted} • ${file.pageCount || 1} Halaman</p>
        </div>
        <div class="flex items-center gap-2.5">
          <label for="sign-page-select" class="text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">Pilih Halaman Target:</label>
          <div class="relative inline-flex items-center">
            <select id="sign-page-select" class="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500 cursor-pointer min-h-[44px] transition-colors">
              ${Array.from({ length: file.pageCount || 1 }, (_, i) => `<option value="${i}">Halaman ${i + 1}</option>`).join('')}
            </select>
            <div class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500 dark:text-slate-300" aria-hidden="true">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Canvas Drawing Tool -->
        <div class="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-xs font-bold tracking-[0.02em] text-slate-700 dark:text-slate-300">Buat Tanda Tangan</h3>
              <div class="flex items-center gap-1">
                <button type="button" id="sign-color-black" aria-label="Pilih tinta hitam" class="w-11 h-11 rounded-full flex items-center justify-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors" title="Hitam">
                  <span class="w-6 h-6 rounded-full bg-black border-2 border-steelblue-600 block"></span>
                </button>
                <button type="button" id="sign-color-blue" aria-label="Pilih tinta biru" class="w-11 h-11 rounded-full flex items-center justify-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors" title="Biru">
                  <span class="w-6 h-6 rounded-full bg-blue-600 border border-slate-300 dark:border-slate-600 block"></span>
                </button>
                <button type="button" id="sign-color-red" aria-label="Pilih tinta merah" class="w-11 h-11 rounded-full flex items-center justify-center cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors" title="Merah">
                  <span class="w-6 h-6 rounded-full bg-rose-600 border border-slate-300 dark:border-slate-600 block"></span>
                </button>
              </div>
            </div>

            <!-- Signature Pad Canvas -->
            <div class="relative w-full h-44 bg-slate-50 dark:bg-slate-900 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-inner">
              <canvas id="signature-pad-canvas" class="w-full h-full cursor-crosshair"></canvas>
              <div id="sign-placeholder-hint" class="absolute inset-0 flex items-center justify-center text-slate-500 text-xs dark:text-slate-300 pointer-events-none">
                Goreskan tanda tangan di sini
              </div>
            </div>

            <div class="flex items-center justify-between mt-3">
              <button type="button" id="btn-clear-signature" class="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 font-semibold cursor-pointer min-h-[44px] flex items-center">Bersihkan Goresan</button>
              <label class="text-xs text-steelblue-600 dark:text-steelblue-400 hover:text-steelblue-700 dark:hover:text-steelblue-300 font-semibold cursor-pointer min-h-[44px] flex items-center">
                Upload PNG / JPG
                <input type="file" id="sign-upload-png" class="hidden" accept="image/png,image/jpeg" aria-label="Upload gambar tanda tangan format PNG atau JPG" />
              </label>
            </div>
          </div>

          <div class="mt-5 pt-3 border-t border-slate-100 dark:border-slate-700/60">
            <p class="text-xs text-slate-500 dark:text-slate-300">Atur posisi kotak tanda tangan di halaman PDF sebelum klik terapkan.</p>
          </div>
        </div>

        <!-- Interactive PDF Page Placement Preview -->
        <div class="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col items-center">
          <h3 class="text-xs font-bold tracking-[0.02em] text-slate-700 dark:text-slate-300 self-start mb-3">
            Preview & Posisikan Tanda Tangan
          </h3>
          <div id="sign-preview-wrapper" class="relative max-w-full overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm bg-white dark:bg-slate-900">
            <canvas id="sign-pdf-canvas" class="max-w-full block"></canvas>
            <!-- Draggable Signature Box Overlay -->
            <div
              id="draggable-signature-box"
              class="absolute top-10 left-10 w-36 h-20 border-2 border-steelblue-600 dark:border-steelblue-400 bg-steelblue-50/40 dark:bg-steelblue-950/40 cursor-move flex items-center justify-center select-none"
              style="touch-action: none;"
            >
              <img id="overlay-signature-img" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E" alt="Pratinjau tanda tangan" class="max-w-full max-h-full pointer-events-none hidden" />
              <div
                id="sign-resize-handle"
                role="slider"
                aria-label="Ubah ukuran tanda tangan"
                aria-valuemin="48"
                aria-valuemax="800"
                aria-valuenow="180"
                tabindex="0"
                class="absolute -bottom-3 -right-3 w-11 h-11 sm:w-8 sm:h-8 min-w-[36px] min-h-[36px] flex items-center justify-center cursor-se-resize touch-none select-none z-10"
                title="Tarik untuk mengubah ukuran tanda tangan"
              >
                <span class="w-3.5 h-3.5 rounded-full bg-steelblue-600 dark:bg-steelblue-400 border-2 border-white dark:border-slate-900 shadow-xs pointer-events-none"></span>
              </div>
            </div>
          </div>
          <p class="text-[11px] text-slate-500 dark:text-slate-300 mt-2">Tarik kotak tanda tangan untuk memindahkan posisinya di atas halaman.</p>
          <div class="w-full mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/60 space-y-3">
            <button
              type="button"
              id="btn-add-sign-placement"
              class="w-full px-4 py-2.5 rounded-xl bg-steelblue-50 dark:bg-steelblue-950/60 hover:bg-steelblue-100 dark:hover:bg-steelblue-900/60 text-steelblue-700 dark:text-steelblue-300 text-xs font-semibold border border-steelblue-200 dark:border-steelblue-800 transition-colors cursor-pointer min-h-[44px]"
            >
              + Tambah TTD ke Daftar (Multi-Halaman)
            </button>
            <div id="sign-placements-list" role="list" class="space-y-2"></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPdfToMarkdownControls(file: UploadedFileItem): string {
  return `
    <div class="space-y-4">
      <div class="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-steelblue-50 dark:bg-steelblue-950 text-steelblue-600 dark:text-steelblue-400 flex items-center justify-center flex-shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          </div>
          <div class="truncate">
            <h4 class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(file.file.name)}</h4>
            <p class="text-xs text-slate-500 dark:text-slate-300">${file.sizeFormatted} • Siap dikonversi</p>
          </div>
        </div>
        <span class="self-start sm:self-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">Siap</span>
      </div>

      <div class="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-xs">
        <h3 class="text-xs font-bold tracking-[0.02em] text-slate-700 dark:text-slate-300 mb-3">Opsi Optimasi Markdown</h3>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label class="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-steelblue-300 dark:hover:border-steelblue-500 transition-colors cursor-pointer min-h-[44px]">
            <input type="checkbox" id="md-opt-smart-paragraphs" class="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-steelblue-600 focus:ring-steelblue-500 cursor-pointer" checked />
            <div class="text-left">
              <span class="text-xs font-semibold text-slate-800 dark:text-slate-200 block">Gabungkan Paragraf</span>
              <span class="text-[11px] text-slate-500 dark:text-slate-300 block leading-tight">Sambung baris yang terputus & rapikan tanda hubung</span>
            </div>
          </label>

          <label class="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-steelblue-300 dark:hover:border-steelblue-500 transition-colors cursor-pointer min-h-[44px]">
            <input type="checkbox" id="md-opt-headings" class="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-steelblue-600 focus:ring-steelblue-500 cursor-pointer" checked />
            <div class="text-left">
              <span class="text-xs font-semibold text-slate-800 dark:text-slate-200 block">Deteksi Heading</span>
              <span class="text-[11px] text-slate-500 dark:text-slate-300 block leading-tight">Ubah font besar & tebal jadi #, ##, ###</span>
            </div>
          </label>

          <label class="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-steelblue-300 dark:hover:border-steelblue-500 transition-colors cursor-pointer min-h-[44px]">
            <input type="checkbox" id="md-opt-page-breaks" class="mt-0.5 rounded border-slate-300 dark:border-slate-600 text-steelblue-600 focus:ring-steelblue-500 cursor-pointer" checked />
            <div class="text-left">
              <span class="text-xs font-semibold text-slate-800 dark:text-slate-200 block">Pemisah Halaman</span>
              <span class="text-[11px] text-slate-500 dark:text-slate-300 block leading-tight">Sertakan pembatas (---) antar halaman</span>
            </div>
          </label>
        </div>
      </div>
    </div>
  `;
}

function renderPdfToImageControls(file: UploadedFileItem): string {
  return `
    <div class="space-y-6">
      <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <h4 class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(file.file.name)}</h4>
          <p class="text-xs text-slate-500 dark:text-slate-300">${file.sizeFormatted} • ${file.pageCount || '?'} Halaman</p>
        </div>
        <span class="px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 flex-shrink-0">Siap Ekspor</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="pdf-img-format" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Format Gambar Output</label>
          <div class="relative w-full">
            <select id="pdf-img-format" class="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500/20 focus:outline-none cursor-pointer min-h-[44px] transition-colors">
              <option value="jpeg" selected>JPG (Ukuran Ringan)</option>
              <option value="png">PNG (Kualitas Tanpa Lossy)</option>
            </select>
            <div class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500 dark:text-slate-300" aria-hidden="true">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
        </div>

        <div>
          <label for="pdf-img-scale" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Resolusi Render</label>
          <div class="relative w-full">
            <select id="pdf-img-scale" class="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500/20 focus:outline-none cursor-pointer min-h-[44px] transition-colors">
              <option value="1.5">Standar (1.5x)</option>
              <option value="2" selected>Tinggi (2x, Rekomendasi)</option>
              <option value="3">Sangat Tajam (3x)</option>
            </select>
            <div class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500 dark:text-slate-300" aria-hidden="true">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
        </div>
      </div>

      <p class="text-xs text-slate-500 dark:text-slate-300">Dokumen 1 halaman langsung diunduh sebagai file gambar; dokumen multi-halaman dikemas otomatis dalam arsip ZIP.</p>
    </div>
  `;
}

function renderWatermarkControls(file: UploadedFileItem): string {
  return `
    <div class="space-y-6">
      <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <h4 class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(file.file.name)}</h4>
          <p class="text-xs text-slate-500 dark:text-slate-300">${file.sizeFormatted} • ${file.pageCount || '?'} Halaman</p>
        </div>
        <span class="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex-shrink-0">Siap Diproses</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="sm:col-span-3">
          <label for="wm-text" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Teks Watermark (opsional jika nomor halaman aktif)</label>
          <input
            type="text"
            id="wm-text"
            value="CONFIDENTIAL"
            placeholder="Contoh: DRAFT, CONFIDENTIAL, ARSIP"
            class="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500/20 focus:outline-none min-h-[44px]"
          />
        </div>

        <div>
          <label for="wm-color" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Warna Teks</label>
          <div class="relative w-full">
            <select id="wm-color" class="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500/20 focus:outline-none cursor-pointer min-h-[44px] transition-colors">
              <option value="gray" selected>Abu-abu</option>
              <option value="red">Merah</option>
              <option value="blue">Biru</option>
              <option value="black">Hitam</option>
            </select>
            <div class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500 dark:text-slate-300" aria-hidden="true">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
        </div>

        <div>
          <label for="wm-opacity" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Transparansi</label>
          <div class="relative w-full">
            <select id="wm-opacity" class="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500/20 focus:outline-none cursor-pointer min-h-[44px] transition-colors">
              <option value="0.15">Halus (15%)</option>
              <option value="0.25" selected>Sedang (25%)</option>
              <option value="0.4">Tegas (40%)</option>
            </select>
            <div class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500 dark:text-slate-300" aria-hidden="true">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
        </div>

        <div class="flex items-end">
          <label class="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-steelblue-300 dark:hover:border-steelblue-500 cursor-pointer min-h-[44px] transition-colors">
            <input type="checkbox" id="wm-page-numbers" class="rounded border-slate-300 dark:border-slate-600 text-steelblue-600 focus:ring-steelblue-500 cursor-pointer" />
            <span class="text-xs font-semibold text-slate-800 dark:text-slate-200">Tambahkan Nomor Halaman</span>
          </label>
        </div>

        <div>
          <label for="wm-page-pos" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Posisi Nomor</label>
          <div class="relative w-full">
            <select id="wm-page-pos" class="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500/20 focus:outline-none cursor-pointer min-h-[44px] transition-colors">
              <option value="bottom-center" selected>Bawah Tengah</option>
              <option value="bottom-right">Bawah Kanan</option>
              <option value="top-right">Atas Kanan</option>
            </select>
            <div class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500 dark:text-slate-300" aria-hidden="true">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
        </div>

        <div class="sm:col-span-2">
          <label for="wm-page-format" class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Format Nomor Halaman</label>
          <div class="relative w-full">
            <select id="wm-page-format" class="w-full appearance-none pl-4 pr-10 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm focus:border-steelblue-600 focus:ring-2 focus:ring-steelblue-500/20 focus:outline-none cursor-pointer min-h-[44px] transition-colors">
              <option value="hal-of-total" selected>Hal. 1 dari N</option>
              <option value="of-total">1 / N</option>
              <option value="number">1, 2, 3...</option>
            </select>
            <div class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center text-slate-500 dark:text-slate-300" aria-hidden="true">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderOrganizeControls(file: UploadedFileItem): string {
  return `
    <div class="space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
        <div class="min-w-0">
          <h4 class="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(file.file.name)}</h4>
          <p class="text-xs text-slate-500 dark:text-slate-300">${file.sizeFormatted} • ${file.pageCount || '?'} Halaman</p>
        </div>
        <button
          type="button"
          id="btn-organize-reset"
          class="px-4 py-2 rounded-xl bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-600 transition-colors cursor-pointer min-h-[44px] flex-shrink-0"
        >
          Reset Urutan & Rotasi
        </button>
      </div>

      <p class="text-xs text-slate-500 dark:text-slate-300">Gunakan tombol pada setiap halaman untuk menggeser urutan, memutar 90°, atau menghapus halaman sebelum menyimpan.</p>

      <div id="organize-thumbnails-grid" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[32rem] overflow-y-auto p-3 bg-slate-100 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700">
        <div class="col-span-full py-8 text-center text-xs text-slate-600 dark:text-slate-300">Memuat thumbnail halaman...</div>
      </div>
    </div>
  `;
}

function renderHybridConversionControls(file: UploadedFileItem): string {
  return `
    <div class="space-y-4">
      <div class="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
        <div class="flex items-center gap-4 min-w-0">
          <div class="w-12 h-12 rounded-xl bg-steelblue-50 dark:bg-steelblue-950 text-steelblue-600 dark:text-steelblue-400 flex items-center justify-center shadow-xs flex-shrink-0">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          </div>
          <div class="min-w-0">
            <h4 class="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">${escapeHtml(file.file.name)}</h4>
            <p class="text-xs text-slate-500 dark:text-slate-300">${file.sizeFormatted} • Siap diproses</p>
          </div>
        </div>
        <span class="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex-shrink-0">Siap</span>
      </div>

      <div id="conversion-engine-status" role="status" aria-live="polite" class="px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2">
        <span class="w-2 h-2 rounded-full bg-slate-500 flex-shrink-0"></span>
        <span>Memeriksa status engine konversi...</span>
      </div>
    </div>
  `;
}

function renderResultView(
  tool: ToolInfo,
  _blob: Blob,
  details?: {
    filename: string;
    originalSize?: number;
    newSize?: number;
    keptOriginal?: boolean;
    markdownText?: string;
    pageCount?: number;
    wordCount?: number;
    charCount?: number;
  }
): string {
  const filename = details?.filename || 'dokumen-andesa.pdf';

  return `
    <div class="p-6 sm:p-10 rounded-3xl bg-white dark:bg-slate-800/95 border border-emerald-200 dark:border-emerald-800 text-center shadow-md relative overflow-hidden">
      <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 mx-auto flex items-center justify-center mb-5 shadow-xs">
        <svg class="w-8 h-8 sm:w-10 sm:h-10" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
      </div>

      <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 mb-2">Dokumen Berhasil Diproses!</h2>
      <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-300 mb-6">${
        isHybridServerTool(tool.id)
          ? 'File Anda siap diunduh.'
          : 'File Anda siap diunduh langsung dari peramban.'
      }</p>

      <!-- Details comparison if compression -->
      ${
        details?.originalSize && details?.newSize
          ? `
        <div class="inline-flex flex-col items-center gap-2 mb-6">
          <div class="inline-flex items-center gap-4 sm:gap-6 px-5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-sm">
            <div>
              <p class="text-[11px] text-slate-500 dark:text-slate-300 tracking-[0.02em] font-medium">Ukuran Awal</p>
              <p class="font-bold text-slate-700 dark:text-slate-300">${formatBytes(details.originalSize)}</p>
            </div>
            <svg class="w-4 h-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
            <div>
              <p class="text-[11px] text-slate-500 dark:text-slate-300 tracking-[0.02em] font-medium">Ukuran Baru</p>
              <p class="font-bold text-emerald-700 dark:text-emerald-400">${formatBytes(details.newSize)}</p>
            </div>
          </div>
          ${
            details.keptOriginal
              ? `<p role="status" class="px-3.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs font-medium text-amber-800 dark:text-amber-200">File asli dipertahankan karena hasil kompresi tidak lebih kecil dari ukuran awal.</p>`
              : ''
          }
        </div>
      `
          : ''
      }

      <!-- Markdown Preview Box if tool is pdf-to-markdown -->
      ${
        details?.markdownText
          ? `
        <div class="text-left mb-6 max-w-3xl mx-auto">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200 dark:border-slate-700">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-bold tracking-[0.02em] text-slate-600 dark:text-slate-300">Pratinjau Markdown</span>
              ${
                details.pageCount !== undefined
                  ? `<span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-medium">${details.pageCount} Halaman</span>`
                  : ''
              }
              ${
                details.wordCount !== undefined
                  ? `<span class="px-2 py-0.5 rounded-md bg-steelblue-50 dark:bg-steelblue-950 text-steelblue-700 dark:text-steelblue-300 text-[11px] font-medium">${details.wordCount} Kata</span>`
                  : ''
              }
              ${
                details.charCount !== undefined
                  ? `<span class="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-medium">${details.charCount} Karakter</span>`
                  : ''
              }
            </div>
            <button type="button" id="btn-copy-markdown" class="px-3 py-1.5 rounded-lg bg-steelblue-50 dark:bg-steelblue-950 hover:bg-steelblue-100 dark:hover:bg-steelblue-900 text-steelblue-700 dark:text-steelblue-300 text-xs font-semibold cursor-pointer border border-steelblue-200 dark:border-steelblue-800 transition-colors min-h-[44px] flex items-center justify-center">
              Salin ke Clipboard
            </button>
          </div>
          <pre class="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-800 dark:text-slate-200 max-h-64 overflow-y-auto whitespace-pre-wrap">${escapeHtml(details.markdownText || '')}</pre>
        </div>
      `
          : ''
      }

      <div class="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
        <button
          type="button"
          id="btn-download-result"
          class="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm sm:text-base shadow-md shadow-emerald-700/20 hover:shadow-emerald-700/30 transition-all cursor-pointer flex items-center justify-center gap-2 min-h-[44px]"
        >
          <svg class="w-5 h-5" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
          <span>Unduh ${escapeHtml(filename)}</span>
        </button>

        <button
          type="button"
          id="btn-process-another"
          class="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm transition-colors cursor-pointer border border-slate-200 dark:border-slate-600 min-h-[44px]"
        >
          Proses Dokumen Lain
        </button>
      </div>
    </div>
  `;
}
