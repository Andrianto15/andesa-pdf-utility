import './style.css';
import { TOOLS_LIST } from './tools';
import type { LegalPageId, ToolCategory, ToolId, ToolInfo, UploadedFileItem } from './types';
import {
  formatBytes,
  downloadBlob,
  showToast,
  readFileAsArrayBuffer,
  escapeHtml,
} from './utils/format';
import { loadPdf, renderPageThumbnail } from './utils/pdf';
import { renderHeader } from './components/header';
import { renderHero } from './components/hero';
import { renderToolGrid } from './components/toolGrid';
import { renderToolWorkspace } from './components/toolWorkspace';
import { renderFooter } from './components/footer';
import { renderLegalPage } from './components/legalPage';
import { renderFeedbackModal } from './components/feedbackModal';
import { getDefaultSubjectForCategory } from './utils/feedback';
import { parsePageRangeString } from './tools/split';
import type { CompressionLevel } from './tools/compress';
import { checkBackendHealth } from './tools/wordToPdf';
import type { WatermarkOptions } from './tools/watermark';
import type { PageRotation } from './tools/organize';
import {
  parseToolIdFromHash,
  formatToolHash,
  parseLegalPageFromHash,
  formatLegalHash,
} from './utils/router';
import { DEFAULT_SIGN_BOX_NORM, type AppState } from './controllers/types';
import { bindFeedbackEvents, closeFeedbackModal } from './controllers/feedbackController';
import { bindSignControls } from './controllers/signController';
import { executeToolAction } from './controllers/toolRunner';

const state: AppState = {
  currentTool: null,
  currentLegalPage: null,
  activeCategory: 'all',
  files: [],
  isProcessing: false,
  progressText: '',
  progressPercent: 0,
  resultBlob: null,
  splitSelectedPages: new Set([0]),
  splitMode: 'single',
  organizePages: [],
  compressLevel: 'recommended',
  jpgOptions: { pageSize: 'a4', orientation: 'auto', margin: 0 },
  pdfToImageOptions: { format: 'jpeg', quality: 0.9, scale: 2 },
  watermarkOptions: {
    text: 'CONFIDENTIAL',
    opacity: 0.25,
    fontSize: 48,
    rotation: -45,
    color: 'gray',
    addPageNumbers: false,
    pageNumberPosition: 'bottom-center',
    pageNumberFormat: 'hal-of-total',
  },
  signTargetPage: 0,
  signPenColor: '#000000',
  signBoxNorm: { ...DEFAULT_SIGN_BOX_NORM },
  signatureDataUrl: null,
  signPlacements: [],
  markdownOptions: {
    smartParagraphs: true,
    detectHeadings: true,
    includePageBreaks: true,
  },
  feedback: {
    isOpen: false,
    category: 'bug',
    subject: getDefaultSubjectForCategory('bug'),
    message: '',
    name: '',
    email: '',
    website: '',
    isSubmitting: false,
    fieldErrors: {},
    submitError: null,
  },
};

function renderApp(): void {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    ${renderHeader()}
    <main class="flex-grow">
      ${
        state.currentTool
          ? renderToolWorkspace(
              state.currentTool,
              state.files,
              state.isProcessing,
              state.progressText,
              state.progressPercent,
              state.resultBlob,
              state.resultDetails
            )
          : state.currentLegalPage
            ? renderLegalPage(state.currentLegalPage)
            : `
            ${renderHero()}
            ${renderToolGrid(state.activeCategory)}
          `
      }
    </main>
    ${renderFooter()}
    ${renderFeedbackModal(state.feedback)}
  `;

  bindEvents();
}

function bindEvents(): void {
  document.getElementById('nav-logo')?.addEventListener('click', (e) => {
    e.preventDefault();
    selectTool(null);
  });

  document.getElementById('btn-back-to-home')?.addEventListener('click', () => {
    selectTool(null);
  });

  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    const isDark = document.documentElement.classList.contains('dark');
    if (isDark) {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
      localStorage.setItem('andesa-theme', 'light');
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
      localStorage.setItem('andesa-theme', 'dark');
    }
    renderApp();
  });

  document.querySelectorAll('.category-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const target = e.currentTarget as HTMLElement;
      const cat = target.dataset.category as ToolCategory;
      if (cat) {
        state.activeCategory = cat;
        renderApp();
      }
    });
  });

  document.querySelectorAll('.tool-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      const target = e.currentTarget as HTMLElement;
      const toolId = target.dataset.toolId as ToolId;
      const tool = TOOLS_LIST.find((t) => t.id === toolId);
      if (tool) {
        selectTool(tool);
      }
    });
  });

  document.querySelectorAll<HTMLAnchorElement>('[data-legal-link]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const pageId = link.dataset.legalLink as LegalPageId | undefined;
      if (pageId) {
        e.preventDefault();
        selectLegalPage(pageId);
      }
    });
  });

  if (state.currentTool) {
    bindWorkspaceEvents();
  }

  bindFeedbackEvents(state, renderApp);
}

function revokeFilePreviews(files: UploadedFileItem[]): void {
  for (const item of files) {
    if (item.previewUrl) {
      try {
        URL.revokeObjectURL(item.previewUrl);
      } catch {
        // Safe fallback if URL.revokeObjectURL is unsupported
      }
    }
  }
}

function clearUploadedFiles(): void {
  revokeFilePreviews(state.files);
  state.files = [];
}

function removeUploadedFile(id: string | undefined): void {
  if (!id) return;
  const target = state.files.find((f) => f.id === id);
  if (target) {
    revokeFilePreviews([target]);
    state.files = state.files.filter((f) => f.id !== id);
  }
}

function resetSignState(): void {
  state.signTargetPage = 0;
  state.signBoxNorm = { ...DEFAULT_SIGN_BOX_NORM };
  state.signatureDataUrl = null;
  state.signPlacements = [];
}

function selectTool(tool: ToolInfo | null, syncHash = true): void {
  clearUploadedFiles();
  state.currentTool = tool;
  state.currentLegalPage = null;
  state.isProcessing = false;
  state.progressText = '';
  state.progressPercent = 0;
  state.resultBlob = null;
  state.resultDetails = undefined;
  state.splitSelectedPages = new Set([0]);
  state.organizePages = [];
  resetSignState();
  if (syncHash && typeof window !== 'undefined') {
    const targetHash = formatToolHash(tool?.id ?? null);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderApp();
}

function selectLegalPage(pageId: LegalPageId | null, syncHash = true): void {
  clearUploadedFiles();
  state.currentTool = null;
  state.currentLegalPage = pageId;
  state.isProcessing = false;
  state.progressText = '';
  state.progressPercent = 0;
  state.resultBlob = null;
  state.resultDetails = undefined;
  resetSignState();
  if (syncHash && typeof window !== 'undefined') {
    const targetHash = pageId ? formatLegalHash(pageId) : '#/';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderApp();
}

function bindWorkspaceEvents(): void {
  const tool = state.currentTool;
  if (!tool) return;

  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input') as HTMLInputElement | null;
  const btnBrowse = document.getElementById('btn-browse');
  const fileAddMore = document.getElementById('file-add-more') as HTMLInputElement | null;
  const btnClearFiles = document.getElementById('btn-clear-files');
  const btnResetAll = document.getElementById('btn-reset-all');

  btnBrowse?.addEventListener('click', () => fileInput?.click());
  dropzone?.addEventListener('click', (e) => {
    if (e.target !== btnBrowse) fileInput?.click();
  });

  if (dropzone) {
    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('drag-over');
    });
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      if (e.dataTransfer?.files) {
        handleIncomingFiles(Array.from(e.dataTransfer.files));
      }
    });
  }

  fileInput?.addEventListener('change', () => {
    if (fileInput.files) {
      handleIncomingFiles(Array.from(fileInput.files));
    }
  });

  fileAddMore?.addEventListener('change', () => {
    if (fileAddMore.files) {
      handleIncomingFiles(Array.from(fileAddMore.files), true);
    }
  });

  btnClearFiles?.addEventListener('click', () => {
    clearUploadedFiles();
    resetSignState();
    renderApp();
  });

  btnResetAll?.addEventListener('click', () => {
    clearUploadedFiles();
    resetSignState();
    renderApp();
  });

  document.getElementById('btn-process-action')?.addEventListener('click', () => {
    executeToolAction(state, renderApp);
  });

  document.getElementById('btn-download-result')?.addEventListener('click', () => {
    if (state.resultBlob && state.resultDetails) {
      downloadBlob(state.resultBlob, state.resultDetails.filename);
      showToast('Unduhan berkas dimulai!', 'success');
    }
  });

  document.getElementById('btn-copy-markdown')?.addEventListener('click', () => {
    if (state.resultDetails?.markdownText) {
      navigator.clipboard.writeText(state.resultDetails.markdownText);
      showToast('Markdown berhasil disalin ke clipboard!', 'success');
    }
  });

  document.getElementById('btn-process-another')?.addEventListener('click', () => {
    state.resultBlob = null;
    state.resultDetails = undefined;
    clearUploadedFiles();
    resetSignState();
    renderApp();
  });

  switch (tool.id) {
    case 'merge':
      bindMergeControls();
      break;
    case 'split':
      bindSplitControls();
      break;
    case 'organize':
      bindOrganizeControls();
      break;
    case 'compress':
      bindCompressControls();
      break;
    case 'jpg-to-pdf':
      bindJpgToPdfControls();
      break;
    case 'pdf-to-image':
      bindPdfToImageControls();
      break;
    case 'watermark':
      bindWatermarkControls();
      break;
    case 'sign':
      bindSignControls(state);
      break;
    case 'pdf-to-markdown':
      bindPdfToMarkdownControls();
      break;
    case 'word-to-pdf':
    case 'pdf-to-word':
      updateConversionEngineStatus();
      break;
  }
}

async function updateConversionEngineStatus(): Promise<void> {
  const statusEl = document.getElementById('conversion-engine-status');
  if (!statusEl) return;

  const health = await checkBackendHealth();
  if (!document.body.contains(statusEl)) return;

  if (health.available) {
    statusEl.className =
      'px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2';
    statusEl.innerHTML =
      '<span class="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 flex-shrink-0"></span><span>Engine aktif: <strong>Server Presisi (LibreOffice)</strong></span>';
  } else {
    statusEl.className =
      'px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs font-medium text-amber-800 dark:text-amber-200 flex items-center gap-2';
    statusEl.innerHTML =
      '<span class="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400 flex-shrink-0"></span><span>Engine aktif: <strong>Lokal Browser (Fallback Otomatis)</strong></span>';
  }
}

async function bindOrganizeControls(): Promise<void> {
  const fileItem = state.files[0];
  const grid = document.getElementById('organize-thumbnails-grid');
  if (!fileItem || !grid) return;

  let thumbUrls: string[] = [];
  let totalPages = 0;

  const renderGrid = () => {
    grid.innerHTML = '';
    if (state.organizePages.length === 0) {
      grid.innerHTML =
        '<div class="col-span-full py-8 text-center text-xs text-slate-500 dark:text-slate-300">Semua halaman dihapus. Klik Reset Urutan &amp; Rotasi untuk memulihkan.</div>';
      return;
    }

    state.organizePages.forEach((op, idx) => {
      const card = document.createElement('div');
      card.className =
        'rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 flex flex-col gap-2 shadow-xs';
      card.innerHTML = `
        <div class="w-full aspect-[3/4] rounded-lg bg-slate-50 dark:bg-slate-900 overflow-hidden flex items-center justify-center border border-slate-200 dark:border-slate-700">
          <img src="${thumbUrls[op.pageIndex] || ''}" alt="Halaman asli ${op.pageIndex + 1}" class="max-w-full max-h-full object-contain transition-transform duration-200" style="transform: rotate(${op.rotation}deg);" />
        </div>
        <div class="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200 px-0.5">
          <span>#${idx + 1} (Hal. ${op.pageIndex + 1})</span>
          <span class="text-slate-500 dark:text-slate-300 font-mono">${op.rotation}°</span>
        </div>
        <div class="grid grid-cols-4 gap-1">
          <button type="button" data-org-left="${idx}" ${idx === 0 ? 'disabled' : ''} aria-label="Geser halaman ${op.pageIndex + 1} ke kiri" class="min-h-[44px] min-w-[44px] rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-40 flex items-center justify-center cursor-pointer transition-colors" title="Geser kiri">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/></svg>
          </button>
          <button type="button" data-org-right="${idx}" ${idx === state.organizePages.length - 1 ? 'disabled' : ''} aria-label="Geser halaman ${op.pageIndex + 1} ke kanan" class="min-h-[44px] min-w-[44px] rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 disabled:opacity-40 flex items-center justify-center cursor-pointer transition-colors" title="Geser kanan">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
          </button>
          <button type="button" data-org-rotate="${idx}" aria-label="Putar halaman ${op.pageIndex + 1} sebesar 90 derajat" class="min-h-[44px] min-w-[44px] rounded-lg bg-steelblue-50 dark:bg-steelblue-950/60 hover:bg-steelblue-100 dark:hover:bg-steelblue-900/60 text-steelblue-700 dark:text-steelblue-300 flex items-center justify-center cursor-pointer transition-colors" title="Putar 90°">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
          </button>
          <button type="button" data-org-delete="${idx}" aria-label="Hapus halaman ${op.pageIndex + 1}" class="min-h-[44px] min-w-[44px] rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer transition-colors" title="Hapus">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      `;

      card.querySelector('[data-org-left]')?.addEventListener('click', () => {
        if (idx > 0) {
          const temp = state.organizePages[idx];
          state.organizePages[idx] = state.organizePages[idx - 1];
          state.organizePages[idx - 1] = temp;
          renderGrid();
        }
      });

      card.querySelector('[data-org-right]')?.addEventListener('click', () => {
        if (idx < state.organizePages.length - 1) {
          const temp = state.organizePages[idx];
          state.organizePages[idx] = state.organizePages[idx + 1];
          state.organizePages[idx + 1] = temp;
          renderGrid();
        }
      });

      card.querySelector('[data-org-rotate]')?.addEventListener('click', () => {
        const current = state.organizePages[idx].rotation;
        state.organizePages[idx].rotation = ((current + 90) % 360) as PageRotation;
        renderGrid();
      });

      card.querySelector('[data-org-delete]')?.addEventListener('click', () => {
        state.organizePages.splice(idx, 1);
        renderGrid();
      });

      grid.appendChild(card);
    });
  };

  document.getElementById('btn-organize-reset')?.addEventListener('click', () => {
    if (totalPages > 0) {
      state.organizePages = Array.from({ length: totalPages }, (_, i) => ({
        pageIndex: i,
        rotation: 0,
      }));
      renderGrid();
    }
  });

  try {
    const buffer = await readFileAsArrayBuffer(fileItem.file);
    const pdfDoc = await loadPdf(buffer);
    if (!document.body.contains(grid)) return;
    totalPages = pdfDoc.numPages;
    fileItem.pageCount = totalPages;

    thumbUrls = [];
    for (let i = 1; i <= totalPages; i++) {
      if (!document.body.contains(grid)) return;
      thumbUrls.push(await renderPageThumbnail(pdfDoc, i, 180));
    }

    if (!document.body.contains(grid)) return;
    if (state.organizePages.length === 0) {
      state.organizePages = Array.from({ length: totalPages }, (_, i) => ({
        pageIndex: i,
        rotation: 0,
      }));
    }

    renderGrid();
  } catch (err: unknown) {
    if (!document.body.contains(grid)) return;
    const msg = err instanceof Error ? err.message : 'Error tidak diketahui';
    grid.innerHTML = `<div class="col-span-full py-4 text-center text-xs text-rose-600 dark:text-rose-400">Gagal memuat halaman PDF: ${escapeHtml(msg)}</div>`;
  }
}

function bindPdfToImageControls(): void {
  const formatSelect = document.getElementById('pdf-img-format') as HTMLSelectElement | null;
  const scaleSelect = document.getElementById('pdf-img-scale') as HTMLSelectElement | null;

  if (formatSelect) {
    formatSelect.value = state.pdfToImageOptions.format;
    formatSelect.addEventListener('change', () => {
      state.pdfToImageOptions.format = formatSelect.value as 'jpeg' | 'png';
    });
  }
  if (scaleSelect) {
    scaleSelect.value = String(state.pdfToImageOptions.scale ?? 2);
    scaleSelect.addEventListener('change', () => {
      state.pdfToImageOptions.scale = parseFloat(scaleSelect.value);
    });
  }
}

function bindWatermarkControls(): void {
  const textInput = document.getElementById('wm-text') as HTMLInputElement | null;
  const colorSelect = document.getElementById('wm-color') as HTMLSelectElement | null;
  const opacitySelect = document.getElementById('wm-opacity') as HTMLSelectElement | null;
  const pageNumCheckbox = document.getElementById('wm-page-numbers') as HTMLInputElement | null;
  const posSelect = document.getElementById('wm-page-pos') as HTMLSelectElement | null;
  const formatSelect = document.getElementById('wm-page-format') as HTMLSelectElement | null;

  if (textInput) {
    textInput.value = state.watermarkOptions.text;
    textInput.addEventListener('input', () => {
      state.watermarkOptions.text = textInput.value;
    });
  }
  if (colorSelect) {
    colorSelect.value = state.watermarkOptions.color;
    colorSelect.addEventListener('change', () => {
      state.watermarkOptions.color = colorSelect.value as WatermarkOptions['color'];
    });
  }
  if (opacitySelect) {
    opacitySelect.value = String(state.watermarkOptions.opacity);
    opacitySelect.addEventListener('change', () => {
      state.watermarkOptions.opacity = parseFloat(opacitySelect.value);
    });
  }
  if (pageNumCheckbox) {
    pageNumCheckbox.checked = state.watermarkOptions.addPageNumbers;
    pageNumCheckbox.addEventListener('change', () => {
      state.watermarkOptions.addPageNumbers = pageNumCheckbox.checked;
    });
  }
  if (posSelect) {
    posSelect.value = state.watermarkOptions.pageNumberPosition;
    posSelect.addEventListener('change', () => {
      state.watermarkOptions.pageNumberPosition = posSelect.value as WatermarkOptions['pageNumberPosition'];
    });
  }
  if (formatSelect) {
    formatSelect.value = state.watermarkOptions.pageNumberFormat;
    formatSelect.addEventListener('change', () => {
      state.watermarkOptions.pageNumberFormat = formatSelect.value as WatermarkOptions['pageNumberFormat'];
    });
  }
}

function bindPdfToMarkdownControls(): void {
  const smartParagraphsEl = document.getElementById('md-opt-smart-paragraphs') as HTMLInputElement | null;
  const headingsEl = document.getElementById('md-opt-headings') as HTMLInputElement | null;
  const pageBreaksEl = document.getElementById('md-opt-page-breaks') as HTMLInputElement | null;

  if (smartParagraphsEl) {
    smartParagraphsEl.checked = state.markdownOptions.smartParagraphs;
    smartParagraphsEl.addEventListener('change', () => {
      state.markdownOptions.smartParagraphs = smartParagraphsEl.checked;
    });
  }
  if (headingsEl) {
    headingsEl.checked = state.markdownOptions.detectHeadings;
    headingsEl.addEventListener('change', () => {
      state.markdownOptions.detectHeadings = headingsEl.checked;
    });
  }
  if (pageBreaksEl) {
    pageBreaksEl.checked = state.markdownOptions.includePageBreaks;
    pageBreaksEl.addEventListener('change', () => {
      state.markdownOptions.includePageBreaks = pageBreaksEl.checked;
    });
  }
}

function bindMergeControls(): void {
  document.querySelectorAll('[data-move-up]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset.moveUp;
      const idx = state.files.findIndex((f) => f.id === id);
      if (idx > 0) {
        const temp = state.files[idx];
        state.files[idx] = state.files[idx - 1];
        state.files[idx - 1] = temp;
        renderApp();
      }
    });
  });

  document.querySelectorAll('[data-move-down]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset.moveDown;
      const idx = state.files.findIndex((f) => f.id === id);
      if (idx !== -1 && idx < state.files.length - 1) {
        const temp = state.files[idx];
        state.files[idx] = state.files[idx + 1];
        state.files[idx + 1] = temp;
        renderApp();
      }
    });
  });

  document.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset.remove;
      removeUploadedFile(id);
      renderApp();
    });
  });
}

async function bindSplitControls(): Promise<void> {
  const fileItem = state.files[0];
  if (!fileItem) return;

  const modeRadios = document.querySelectorAll('input[name="split-mode"]');
  modeRadios.forEach((r) => {
    r.addEventListener('change', (e) => {
      state.splitMode = (e.target as HTMLInputElement).value as 'single' | 'zip';
    });
  });

  const rangeInput = document.getElementById('split-range-input') as HTMLInputElement | null;
  rangeInput?.addEventListener('input', () => {
    const selected = parsePageRangeString(rangeInput.value, fileItem.pageCount || 1);
    state.splitSelectedPages = new Set(selected);
    updateSplitThumbnailCheckboxes();
  });

  document.getElementById('btn-select-all-pages')?.addEventListener('click', () => {
    const max = fileItem.pageCount || 1;
    state.splitSelectedPages = new Set(Array.from({ length: max }, (_, i) => i));
    if (rangeInput) rangeInput.value = `1-${max}`;
    updateSplitThumbnailCheckboxes();
  });

  document.getElementById('btn-clear-pages')?.addEventListener('click', () => {
    state.splitSelectedPages.clear();
    if (rangeInput) rangeInput.value = '';
    updateSplitThumbnailCheckboxes();
  });

  const grid = document.getElementById('split-thumbnails-grid');
  if (!grid) return;

  try {
    const buffer = await readFileAsArrayBuffer(fileItem.file);
    const pdfDoc = await loadPdf(buffer);
    if (!document.body.contains(grid)) return;
    const numPages = pdfDoc.numPages;
    fileItem.pageCount = numPages;

    grid.innerHTML = '';
    for (let i = 1; i <= numPages; i++) {
      if (!document.body.contains(grid)) return;
      const pageIdx = i - 1;
      const thumbUrl = await renderPageThumbnail(pdfDoc, i, 160);
      if (!document.body.contains(grid)) return;

      const card = document.createElement('button');
      const isChecked = state.splitSelectedPages.has(pageIdx);

      card.type = 'button';
      card.setAttribute('aria-pressed', String(isChecked));
      card.setAttribute('aria-label', `Pilih halaman ${i}`);
      card.className = `split-thumb-card relative rounded-xl border p-1 cursor-pointer transition-all text-left w-full focus-visible:ring-2 focus-visible:ring-steelblue-500 focus:outline-none ${
        isChecked
          ? 'border-steelblue-600 dark:border-steelblue-400 bg-steelblue-50 dark:bg-steelblue-950/60 shadow-xs'
          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800'
      }`;
      card.dataset.pageIndex = `${pageIdx}`;
      card.innerHTML = `
        <img src="${thumbUrl}" alt="Thumbnail halaman ${i}" class="w-full rounded-lg object-contain bg-white" />
        <div class="flex items-center justify-between mt-1 px-1 text-[11px]">
          <span class="font-bold text-slate-900 dark:text-slate-100">Hal. ${i}</span>
          <input type="checkbox" tabindex="-1" aria-hidden="true" ${isChecked ? 'checked' : ''} class="thumb-checkbox pointer-events-none" />
        </div>
      `;

      card.addEventListener('click', () => {
        if (state.splitSelectedPages.has(pageIdx)) {
          state.splitSelectedPages.delete(pageIdx);
        } else {
          state.splitSelectedPages.add(pageIdx);
        }
        if (rangeInput) {
          rangeInput.value = Array.from(state.splitSelectedPages)
            .sort((a, b) => a - b)
            .map((p) => p + 1)
            .join(', ');
        }
        updateSplitThumbnailCheckboxes();
      });

      grid.appendChild(card);
    }
  } catch (err: unknown) {
    if (!document.body.contains(grid)) return;
    const msg = err instanceof Error ? err.message : 'Error tidak diketahui';
    grid.innerHTML = `<div class="col-span-full py-4 text-center text-xs text-rose-700 dark:text-rose-400">Gagal render thumbnail: ${escapeHtml(msg)}</div>`;
  }
}

function updateSplitThumbnailCheckboxes(): void {
  document.querySelectorAll('.split-thumb-card').forEach((card) => {
    const el = card as HTMLElement;
    const pageIdx = parseInt(el.dataset.pageIndex || '-1', 10);
    const cb = el.querySelector('.thumb-checkbox') as HTMLInputElement | null;
    const isSelected = state.splitSelectedPages.has(pageIdx);

    if (cb) cb.checked = isSelected;
    el.setAttribute('aria-pressed', String(isSelected));
    if (isSelected) {
      el.classList.add(
        'border-steelblue-600',
        'dark:border-steelblue-400',
        'bg-steelblue-50',
        'dark:bg-steelblue-950/60',
        'shadow-xs'
      );
      el.classList.remove(
        'border-slate-300',
        'dark:border-slate-700',
        'bg-white',
        'dark:bg-slate-800'
      );
    } else {
      el.classList.remove(
        'border-steelblue-600',
        'dark:border-steelblue-400',
        'bg-steelblue-50',
        'dark:bg-steelblue-950/60',
        'shadow-xs'
      );
      el.classList.add(
        'border-slate-300',
        'dark:border-slate-700',
        'bg-white',
        'dark:bg-slate-800'
      );
    }
  });
}

function bindCompressControls(): void {
  document.querySelectorAll('input[name="compress-level"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      state.compressLevel = (e.target as HTMLInputElement).value as CompressionLevel;
    });
  });
}

function bindJpgToPdfControls(): void {
  const sizeSelect = document.getElementById('jpg-page-size') as HTMLSelectElement | null;
  const orientSelect = document.getElementById('jpg-orientation') as HTMLSelectElement | null;
  const marginSelect = document.getElementById('jpg-margin') as HTMLSelectElement | null;

  sizeSelect?.addEventListener('change', () => {
    state.jpgOptions.pageSize = sizeSelect.value as 'a4' | 'fit' | 'letter';
  });
  orientSelect?.addEventListener('change', () => {
    state.jpgOptions.orientation = orientSelect.value as 'portrait' | 'landscape' | 'auto';
  });
  marginSelect?.addEventListener('change', () => {
    state.jpgOptions.margin = parseInt(marginSelect.value, 10);
  });

  document.querySelectorAll('[data-remove-img]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const id = (e.currentTarget as HTMLElement).dataset.removeImg;
      removeUploadedFile(id);
      renderApp();
    });
  });
}

async function handleIncomingFiles(newFiles: File[], append = false): Promise<void> {
  const tool = state.currentTool;
  if (!tool) return;

  const validFiles = newFiles.filter((f) => {
    const ext = '.' + f.name.split('.').pop()?.toLowerCase();
    if (tool.id === 'jpg-to-pdf') {
      return ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);
    }
    if (tool.id === 'word-to-pdf') {
      return ext === '.docx';
    }
    return ext === '.pdf';
  });

  if (validFiles.length === 0) {
    showToast('Tipe berkas tidak didukung untuk alat ini', 'error');
    return;
  }

  const deferPdfParse = tool.id === 'split' || tool.id === 'organize';
  const items: UploadedFileItem[] = [];

  for (const f of validFiles) {
    let previewUrl: string | undefined;
    let pageCount: number | undefined;

    if (f.type.startsWith('image/')) {
      previewUrl = URL.createObjectURL(f);
    } else if (f.name.toLowerCase().endsWith('.pdf') && !deferPdfParse) {
      try {
        const buffer = await readFileAsArrayBuffer(f);
        const pdf = await loadPdf(buffer);
        pageCount = pdf.numPages;
      } catch {
        // Fallback jika tidak bisa render metadata awal
      }
    }

    items.push({
      id: Math.random().toString(36).substring(2, 9),
      file: f,
      previewUrl,
      pageCount,
      sizeFormatted: formatBytes(f.size),
    });
  }

  if (tool.multiple && append) {
    state.files = [...state.files, ...items];
  } else {
    revokeFilePreviews(state.files);
    state.files = tool.multiple ? items : [items[0]];
  }

  renderApp();
}

function initRouting(): void {
  if (typeof window === 'undefined') return;
  const initialId = parseToolIdFromHash(window.location.hash);
  const initialLegalId = initialId ? null : parseLegalPageFromHash(window.location.hash);
  if (initialId) {
    state.currentTool = TOOLS_LIST.find((t) => t.id === initialId) ?? null;
    state.currentLegalPage = null;
  } else if (initialLegalId) {
    state.currentTool = null;
    state.currentLegalPage = initialLegalId;
  }
  window.addEventListener('hashchange', () => {
    const nextToolId = parseToolIdFromHash(window.location.hash);
    if (nextToolId) {
      if (state.currentTool?.id !== nextToolId || state.currentLegalPage !== null) {
        const nextTool = TOOLS_LIST.find((t) => t.id === nextToolId) ?? null;
        selectTool(nextTool, false);
      }
      return;
    }

    const nextLegalId = parseLegalPageFromHash(window.location.hash);
    if (nextLegalId) {
      if (state.currentLegalPage !== nextLegalId || state.currentTool !== null) {
        selectLegalPage(nextLegalId, false);
      }
      return;
    }

    if (state.currentTool !== null || state.currentLegalPage !== null) {
      selectTool(null, false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.feedback.isOpen && !state.feedback.isSubmitting) {
      closeFeedbackModal(state, renderApp);
    }
  });
}

initRouting();
renderApp();
