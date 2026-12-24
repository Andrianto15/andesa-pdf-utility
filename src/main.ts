import './style.css';
import { TOOLS_LIST } from './tools';
import type { ToolCategory, ToolId, ToolInfo, UploadedFileItem } from './types';
import { formatBytes, downloadBlob, readFileAsDataURL, showToast, readFileAsArrayBuffer, escapeHtml } from './utils/format';
import { loadPdf, renderPageThumbnail, renderPageToCanvas } from './utils/pdf';
import { renderHeader } from './components/header';
import { renderHero } from './components/hero';
import { renderToolGrid } from './components/toolGrid';
import { renderToolWorkspace } from './components/toolWorkspace';
import { renderFooter } from './components/footer';
import { renderFeedbackModal, type FeedbackModalState } from './components/feedbackModal';
import {
  FEEDBACK_LIMITS,
  getDefaultSubjectForCategory,
  submitFeedback,
  validateFeedbackInput,
  type FeedbackCategory,
} from './utils/feedback';

// Import tool handlers
import { mergePdfs } from './tools/merge';
import { splitPdf, parsePageRangeString } from './tools/split';
import { convertImagesToPdf, type ImageToPdfOptions } from './tools/jpgToPdf';
import { applySignatureToPdf, type SignaturePlacement } from './tools/sign';
import { convertPdfToMarkdown } from './tools/pdfToMarkdown';
import { compressPdf, type CompressionLevel } from './tools/compress';
import { convertWordToPdf, checkBackendHealth } from './tools/wordToPdf';
import { convertPdfToWord } from './tools/pdfToWord';
import { convertPdfToImages, type PdfToImageOptions } from './tools/pdfToImage';
import { applyWatermarkAndPageNumbers, type WatermarkOptions } from './tools/watermark';
import { organizePdfPages, type PageOperation, type PageRotation } from './tools/organize';
import { parseToolIdFromHash, formatToolHash } from './utils/router';

// Application State
interface AppState {
  currentTool: ToolInfo | null;
  activeCategory: ToolCategory;
  files: UploadedFileItem[];
  isProcessing: boolean;
  progressText: string;
  progressPercent: number;
  resultBlob: Blob | null;
  resultDetails?: {
    filename: string;
    originalSize?: number;
    newSize?: number;
    keptOriginal?: boolean;
    markdownText?: string;
    pageCount?: number;
    wordCount?: number;
    charCount?: number;
  };
  // Tool-specific sub-states
  splitSelectedPages: Set<number>;
  splitMode: 'single' | 'zip';
  organizePages: PageOperation[];
  compressLevel: CompressionLevel;
  jpgOptions: ImageToPdfOptions;
  pdfToImageOptions: PdfToImageOptions;
  watermarkOptions: WatermarkOptions;
  signTargetPage: number;
  signPenColor: string;
  signBoxNorm: { x: number; y: number; w: number; h: number };
  signatureDataUrl: string | null;
  signPlacements: SignaturePlacement[];
  markdownOptions: {
    smartParagraphs: boolean;
    detectHeadings: boolean;
    includePageBreaks: boolean;
  };
  feedback: FeedbackModalState;
}

const state: AppState = {
  currentTool: null,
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
  signBoxNorm: { x: 0.1, y: 0.7, w: 0.3, h: 0.15 },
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

// Render Orchestrator
function renderApp(): void {
  const app = document.getElementById('app');
  if (!app) return;

  const html = `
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
          : `
            ${renderHero()}
            ${renderToolGrid(state.activeCategory)}
          `
      }
    </main>
    ${renderFooter()}
    ${renderFeedbackModal(state.feedback)}
  `;

  app.innerHTML = html;
  bindEvents();
}

// Event Bindings
function bindEvents(): void {
  // Navigation Logo & Home Button
  document.getElementById('nav-logo')?.addEventListener('click', (e) => {
    e.preventDefault();
    selectTool(null);
  });

  document.getElementById('btn-back-to-home')?.addEventListener('click', () => {
    selectTool(null);
  });

  // Theme Toggle Button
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

  // Category Tabs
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

  // Tool Card Click Activation (native <button> handles Enter/Space natively)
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

  if (state.currentTool) {
    bindWorkspaceEvents();
  }

  bindFeedbackEvents();
}

function resetFeedbackForm(): void {
  state.feedback = {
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
  };
}

function openFeedbackModal(): void {
  state.feedback.isOpen = true;
  state.feedback.submitError = null;
  renderApp();
  document.getElementById('feedback-message')?.focus();
}

function closeFeedbackModal(): void {
  if (state.feedback.isSubmitting) return;
  state.feedback.isOpen = false;
  state.feedback.submitError = null;
  renderApp();
}

function bindFeedbackEvents(): void {
  document.getElementById('btn-open-feedback')?.addEventListener('click', openFeedbackModal);
  document.getElementById('btn-open-feedback-footer')?.addEventListener('click', openFeedbackModal);

  if (!state.feedback.isOpen) return;

  document.getElementById('btn-close-feedback')?.addEventListener('click', closeFeedbackModal);
  document.getElementById('btn-cancel-feedback')?.addEventListener('click', closeFeedbackModal);

  const backdrop = document.getElementById('feedback-modal-backdrop');
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      closeFeedbackModal();
    }
  });

  document.querySelectorAll<HTMLButtonElement>('[data-feedback-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.feedback.isSubmitting) return;
      const category = btn.dataset.feedbackCategory as FeedbackCategory | undefined;
      if (category && category !== state.feedback.category) {
        state.feedback.category = category;
        state.feedback.subject = getDefaultSubjectForCategory(category);
        delete state.feedback.fieldErrors.category;
        delete state.feedback.fieldErrors.subject;
        renderApp();
      }
    });
  });

  const subjectSelect = document.getElementById('feedback-subject') as HTMLSelectElement | null;
  subjectSelect?.addEventListener('change', () => {
    state.feedback.subject = subjectSelect.value;
    delete state.feedback.fieldErrors.subject;
  });

  const messageInput = document.getElementById('feedback-message') as HTMLTextAreaElement | null;
  const charCount = document.getElementById('feedback-char-count');
  messageInput?.addEventListener('input', () => {
    state.feedback.message = messageInput.value;
    if (charCount) {
      charCount.textContent = `${messageInput.value.length}/${FEEDBACK_LIMITS.maxMessage}`;
    }
  });

  const nameInput = document.getElementById('feedback-name') as HTMLInputElement | null;
  nameInput?.addEventListener('input', () => {
    state.feedback.name = nameInput.value;
  });

  const emailInput = document.getElementById('feedback-email') as HTMLInputElement | null;
  emailInput?.addEventListener('input', () => {
    state.feedback.email = emailInput.value;
  });

  const websiteInput = document.getElementById('feedback-website') as HTMLInputElement | null;
  websiteInput?.addEventListener('input', () => {
    state.feedback.website = websiteInput.value;
  });

  document.getElementById('feedback-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (state.feedback.isSubmitting) return;

    const validation = validateFeedbackInput({
      category: state.feedback.category,
      subject: state.feedback.subject,
      message: state.feedback.message,
      name: state.feedback.name,
      email: state.feedback.email,
      website: state.feedback.website,
    });

    if (!validation.valid) {
      state.feedback.fieldErrors = validation.errors;
      state.feedback.submitError = null;
      renderApp();
      return;
    }

    state.feedback.fieldErrors = {};
    state.feedback.submitError = null;
    state.feedback.isSubmitting = true;
    renderApp();

    const result = await submitFeedback({
      category: state.feedback.category,
      subject: state.feedback.subject.trim(),
      message: state.feedback.message.trim(),
      name: state.feedback.name.trim(),
      email: state.feedback.email.trim(),
      website: state.feedback.website,
      context: {
        activeTool: state.currentTool?.id || 'home',
        appVersion: '0.2.6',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '-',
      },
    });

    if (result.ok) {
      resetFeedbackForm();
      renderApp();
      showToast(result.message || 'Terima kasih! Masukan Anda berhasil dikirim.', 'success');
    } else {
      state.feedback.isSubmitting = false;
      state.feedback.submitError = result.error || 'Gagal mengirim masukan. Silakan coba lagi.';
      renderApp();
    }
  });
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

function selectTool(tool: ToolInfo | null, syncHash = true): void {
  clearUploadedFiles();
  state.currentTool = tool;
  state.isProcessing = false;
  state.progressText = '';
  state.progressPercent = 0;
  state.resultBlob = null;
  state.resultDetails = undefined;
  state.splitSelectedPages = new Set([0]);
  state.organizePages = [];
  state.signatureDataUrl = null;
  state.signPlacements = [];
  if (syncHash && typeof window !== 'undefined') {
    const targetHash = formatToolHash(tool?.id ?? null);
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

  // File Upload Handlers (Dropzone & Browse)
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
    renderApp();
  });

  btnResetAll?.addEventListener('click', () => {
    clearUploadedFiles();
    renderApp();
  });

  // Action Run Button
  document.getElementById('btn-process-action')?.addEventListener('click', () => {
    executeToolAction();
  });

  // Result View Buttons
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
    renderApp();
  });

  // Specific Tool Controls
  if (tool.id === 'merge') {
    bindMergeControls();
  } else if (tool.id === 'split') {
    bindSplitControls();
  } else if (tool.id === 'organize') {
    bindOrganizeControls();
  } else if (tool.id === 'compress') {
    bindCompressControls();
  } else if (tool.id === 'jpg-to-pdf') {
    bindJpgToPdfControls();
  } else if (tool.id === 'pdf-to-image') {
    bindPdfToImageControls();
  } else if (tool.id === 'watermark') {
    bindWatermarkControls();
  } else if (tool.id === 'sign') {
    bindSignControls();
  } else if (tool.id === 'pdf-to-markdown') {
    bindPdfToMarkdownControls();
  } else if (tool.id === 'word-to-pdf' || tool.id === 'pdf-to-word') {
    updateConversionEngineStatus();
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
    totalPages = pdfDoc.numPages;
    fileItem.pageCount = totalPages;

    thumbUrls = [];
    for (let i = 1; i <= totalPages; i++) {
      thumbUrls.push(await renderPageThumbnail(pdfDoc, i, 180));
    }

    if (state.organizePages.length === 0) {
      state.organizePages = Array.from({ length: totalPages }, (_, i) => ({
        pageIndex: i,
        rotation: 0,
      }));
    }

    renderGrid();
  } catch (err: any) {
    grid.innerHTML = `<div class="col-span-full py-4 text-center text-xs text-rose-600 dark:text-rose-400">Gagal memuat halaman PDF: ${escapeHtml(err?.message || 'Error tidak diketahui')}</div>`;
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

// Merge Handlers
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

// Split Handlers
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

  // Render Thumbnails in Background
  const grid = document.getElementById('split-thumbnails-grid');
  if (grid) {
    try {
      const buffer = await readFileAsArrayBuffer(fileItem.file);
      const pdfDoc = await loadPdf(buffer);
      const numPages = pdfDoc.numPages;
      fileItem.pageCount = numPages;

      grid.innerHTML = '';
      for (let i = 1; i <= numPages; i++) {
        const pageIdx = i - 1;
        const thumbUrl = await renderPageThumbnail(pdfDoc, i, 160);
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
    } catch (err: any) {
      grid.innerHTML = `<div class="col-span-full py-4 text-center text-xs text-rose-700 dark:text-rose-400">Gagal render thumbnail: ${escapeHtml(err?.message || 'Error tidak diketahui')}</div>`;
    }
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
      el.classList.add('border-steelblue-600', 'dark:border-steelblue-400', 'bg-steelblue-50', 'dark:bg-steelblue-950/60', 'shadow-xs');
      el.classList.remove('border-slate-300', 'dark:border-slate-700', 'bg-white', 'dark:bg-slate-800');
    } else {
      el.classList.remove('border-steelblue-600', 'dark:border-steelblue-400', 'bg-steelblue-50', 'dark:bg-steelblue-950/60', 'shadow-xs');
      el.classList.add('border-slate-300', 'dark:border-slate-700', 'bg-white', 'dark:bg-slate-800');
    }
  });
}

// Compress Handlers
function bindCompressControls(): void {
  document.querySelectorAll('input[name="compress-level"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      state.compressLevel = (e.target as HTMLInputElement).value as CompressionLevel;
    });
  });
}

// JPG Handlers
function bindJpgToPdfControls(): void {
  const sizeSelect = document.getElementById('jpg-page-size') as HTMLSelectElement | null;
  const orientSelect = document.getElementById('jpg-orientation') as HTMLSelectElement | null;
  const marginSelect = document.getElementById('jpg-margin') as HTMLSelectElement | null;

  sizeSelect?.addEventListener('change', () => {
    state.jpgOptions.pageSize = sizeSelect.value as any;
  });
  orientSelect?.addEventListener('change', () => {
    state.jpgOptions.orientation = orientSelect.value as any;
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

// Sign Handlers
async function bindSignControls(): Promise<void> {
  const fileItem = state.files[0];
  if (!fileItem) return;

  const canvas = document.getElementById('signature-pad-canvas') as HTMLCanvasElement | null;
  const hint = document.getElementById('sign-placeholder-hint');
  const overlayImg = document.getElementById('overlay-signature-img') as HTMLImageElement | null;
  const dragBox = document.getElementById('draggable-signature-box') as HTMLElement | null;
  const pdfCanvas = document.getElementById('sign-pdf-canvas') as HTMLCanvasElement | null;
  const pageSelect = document.getElementById('sign-page-select') as HTMLSelectElement | null;

  // Signature Pad Drawing Canvas Logic
  if (canvas) {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(2, 2);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = state.signPenColor;
    }

    let isDrawing = false;
    let hasDrawn = false;

    const startDraw = (x: number, y: number) => {
      if (!ctx) return;
      isDrawing = true;
      hasDrawn = true;
      hint?.classList.add('hidden');
      ctx.beginPath();
      ctx.moveTo(x, y);
    };

    const draw = (x: number, y: number) => {
      if (!isDrawing || !ctx) return;
      ctx.lineTo(x, y);
      ctx.stroke();
    };

    const stopDraw = () => {
      if (!isDrawing) return;
      isDrawing = false;
      if (hasDrawn && canvas) {
        state.signatureDataUrl = canvas.toDataURL('image/png');
        if (overlayImg) {
          overlayImg.src = state.signatureDataUrl;
          overlayImg.classList.remove('hidden');
        }
      }
    };

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Safe fallback
      }
      const r = canvas.getBoundingClientRect();
      startDraw(e.clientX - r.left, e.clientY - r.top);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isDrawing) return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      draw(e.clientX - r.left, e.clientY - r.top);
    });

    const finishDraw = (e: PointerEvent) => {
      if (isDrawing) {
        stopDraw();
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // Safe fallback
        }
      }
    };

    canvas.addEventListener('pointerup', finishDraw);
    canvas.addEventListener('pointercancel', finishDraw);
  }

  // Clear Signature
  document.getElementById('btn-clear-signature')?.addEventListener('click', () => {
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      hint?.classList.remove('hidden');
      state.signatureDataUrl = null;
      if (overlayImg) {
        overlayImg.src = '';
        overlayImg.classList.add('hidden');
      }
    }
  });

  // Color selection
  const setPenColor = (color: string) => {
    state.signPenColor = color;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.strokeStyle = color;
    }
  };
  document.getElementById('sign-color-black')?.addEventListener('click', () => setPenColor('#000000'));
  document.getElementById('sign-color-blue')?.addEventListener('click', () => setPenColor('#1d4ed8'));
  document.getElementById('sign-color-red')?.addEventListener('click', () => setPenColor('#dc2626'));

  // Upload PNG/JPG Signature
  const uploadPngInput = document.getElementById('sign-upload-png') as HTMLInputElement | null;
  uploadPngInput?.addEventListener('change', async () => {
    if (uploadPngInput.files && uploadPngInput.files[0]) {
      const url = await readFileAsDataURL(uploadPngInput.files[0]);
      state.signatureDataUrl = url;
      if (overlayImg) {
        overlayImg.src = url;
        overlayImg.classList.remove('hidden');
      }
      hint?.classList.add('hidden');
      showToast('Gambar tanda tangan dimuat', 'success');
    }
  });

  // Multi-Placement Signature List
  const renderSignPlacementsList = () => {
    const listEl = document.getElementById('sign-placements-list');
    if (!listEl) return;
    if (state.signPlacements.length === 0) {
      listEl.innerHTML =
        '<p class="text-[11px] text-slate-500 dark:text-slate-300">Belum ada daftar multi-TTD. Anda tetap bisa langsung klik Terapkan untuk 1 tanda tangan di halaman aktif.</p>';
      return;
    }

    listEl.innerHTML = state.signPlacements
      .map(
        (p, idx) => `
      <div role="listitem" class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs">
        <span class="font-medium text-slate-700 dark:text-slate-200">TTD #${idx + 1} • Halaman ${p.pageIndex + 1}</span>
        <button type="button" data-remove-sign="${idx}" aria-label="Hapus tanda tangan ${idx + 1}" class="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 font-semibold cursor-pointer min-h-[44px]">
          Hapus
        </button>
      </div>
    `
      )
      .join('');

    listEl.querySelectorAll('[data-remove-sign]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt((e.currentTarget as HTMLElement).dataset.removeSign || '-1', 10);
        if (idx >= 0) {
          state.signPlacements.splice(idx, 1);
          renderSignPlacementsList();
        }
      });
    });
  };

  renderSignPlacementsList();

  document.getElementById('btn-add-sign-placement')?.addEventListener('click', () => {
    if (!state.signatureDataUrl) {
      showToast('Silakan goreskan tanda tangan atau upload gambar terlebih dahulu', 'error');
      return;
    }
    state.signPlacements.push({
      pageIndex: state.signTargetPage,
      normX: state.signBoxNorm.x,
      normY: state.signBoxNorm.y,
      normWidth: state.signBoxNorm.w,
      normHeight: state.signBoxNorm.h,
      signatureDataUrl: state.signatureDataUrl,
    });
    renderSignPlacementsList();
    showToast(`TTD ditambahkan ke Halaman ${state.signTargetPage + 1}`, 'success');
  });

  // Cache parsed PDFDocument for preview
  let cachedSignPdfDoc: Awaited<ReturnType<typeof loadPdf>> | null = null;

  // Render PDF Target Page on Preview Canvas
  const loadPagePreview = async (pageIdx: number) => {
    state.signTargetPage = pageIdx;
    try {
      if (!cachedSignPdfDoc) {
        const buffer = await readFileAsArrayBuffer(fileItem.file);
        cachedSignPdfDoc = await loadPdf(buffer);
        fileItem.pageCount = cachedSignPdfDoc.numPages;
      }
      const { canvas: rendered, width, height } = await renderPageToCanvas(cachedSignPdfDoc, pageIdx + 1, 1.2);

      if (pdfCanvas) {
        pdfCanvas.width = width;
        pdfCanvas.height = height;
        const ctx = pdfCanvas.getContext('2d');
        ctx?.drawImage(rendered, 0, 0);
      }
    } catch (err: any) {
      showToast('Gagal memuat pratinjau halaman PDF: ' + err.message, 'error');
    }
  };

  pageSelect?.addEventListener('change', () => {
    loadPagePreview(parseInt(pageSelect.value, 10));
  });

  loadPagePreview(state.signTargetPage);

  // Draggable Box Logic
  if (dragBox && pdfCanvas) {
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;

    dragBox.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('#sign-resize-handle')) return;
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      initialLeft = dragBox.offsetLeft;
      initialTop = dragBox.offsetTop;
      dragBox.setPointerCapture(e.pointerId);
    });

    dragBox.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const wrapper = document.getElementById('sign-preview-wrapper');
      if (!wrapper) return;

      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      const maxLeft = wrapper.clientWidth - dragBox.offsetWidth;
      const maxTop = wrapper.clientHeight - dragBox.offsetHeight;

      const newLeft = Math.max(0, Math.min(maxLeft, initialLeft + deltaX));
      const newTop = Math.max(0, Math.min(maxTop, initialTop + deltaY));

      dragBox.style.left = `${newLeft}px`;
      dragBox.style.top = `${newTop}px`;

      // Update Normalized Coordinates
      state.signBoxNorm.x = newLeft / wrapper.clientWidth;
      state.signBoxNorm.y = newTop / wrapper.clientHeight;
      state.signBoxNorm.w = dragBox.offsetWidth / wrapper.clientWidth;
      state.signBoxNorm.h = dragBox.offsetHeight / wrapper.clientHeight;
    });

    const stopDrag = () => {
      isDragging = false;
    };
    dragBox.addEventListener('pointerup', stopDrag);
    dragBox.addEventListener('pointercancel', stopDrag);

    // Resizable Signature Box Logic
    const resizeHandle = document.getElementById('sign-resize-handle');
    if (resizeHandle) {
      let isResizing = false;
      let startResizeX = 0;
      let startResizeY = 0;
      let initialW = 0;
      let initialH = 0;

      resizeHandle.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        isResizing = true;
        startResizeX = e.clientX;
        startResizeY = e.clientY;
        initialW = dragBox.offsetWidth;
        initialH = dragBox.offsetHeight;
        resizeHandle.setPointerCapture(e.pointerId);
      });

      resizeHandle.addEventListener('pointermove', (e) => {
        if (!isResizing) return;
        const wrapper = document.getElementById('sign-preview-wrapper');
        if (!wrapper) return;

        const deltaX = e.clientX - startResizeX;
        const deltaY = e.clientY - startResizeY;

        const maxW = wrapper.clientWidth - dragBox.offsetLeft;
        const maxH = wrapper.clientHeight - dragBox.offsetTop;

        const newW = Math.max(48, Math.min(maxW, initialW + deltaX));
        const newH = Math.max(28, Math.min(maxH, initialH + deltaY));

        dragBox.style.width = `${newW}px`;
        dragBox.style.height = `${newH}px`;
        resizeHandle.setAttribute('aria-valuenow', String(Math.round(newW)));

        state.signBoxNorm.w = newW / wrapper.clientWidth;
        state.signBoxNorm.h = newH / wrapper.clientHeight;
      });

      const stopResize = (e: PointerEvent) => {
        if (isResizing) {
          isResizing = false;
          try {
            resizeHandle.releasePointerCapture(e.pointerId);
          } catch {
            // safe fallback
          }
        }
      };

      resizeHandle.addEventListener('pointerup', stopResize);
      resizeHandle.addEventListener('pointercancel', stopResize);

      // Keyboard arrow keys resize
      resizeHandle.addEventListener('keydown', (e) => {
        const wrapper = document.getElementById('sign-preview-wrapper');
        if (!wrapper) return;
        let deltaW = 0;
        let deltaH = 0;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          deltaW = 10;
          deltaH = 6;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          deltaW = -10;
          deltaH = -6;
        }
        if (deltaW !== 0 || deltaH !== 0) {
          e.preventDefault();
          const newW = Math.max(48, Math.min(wrapper.clientWidth - dragBox.offsetLeft, dragBox.offsetWidth + deltaW));
          const newH = Math.max(28, Math.min(wrapper.clientHeight - dragBox.offsetTop, dragBox.offsetHeight + deltaH));
          dragBox.style.width = `${newW}px`;
          dragBox.style.height = `${newH}px`;
          resizeHandle.setAttribute('aria-valuenow', String(Math.round(newW)));

          state.signBoxNorm.w = newW / wrapper.clientWidth;
          state.signBoxNorm.h = newH / wrapper.clientHeight;
        }
      });
    }
  }
}

// File Incoming Handler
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

  const items: UploadedFileItem[] = [];

  for (const f of validFiles) {
    let previewUrl: string | undefined;
    let pageCount: number | undefined;

    if (f.type.startsWith('image/')) {
      previewUrl = URL.createObjectURL(f);
    } else if (f.name.toLowerCase().endsWith('.pdf')) {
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

// Execution Pipeline
async function executeToolAction(): Promise<void> {
  const tool = state.currentTool;
  if (!tool || state.files.length === 0) return;

  state.isProcessing = true;
  state.progressPercent = 10;
  state.progressText = 'Menyiapkan berkas...';
  renderApp();

  const updateProgress = (current: number, total: number) => {
    state.progressPercent = Math.min(95, Math.round((current / total) * 90) + 10);
    state.progressText = `Memproses halaman/bagian ${current} dari ${total}...`;

    const textEl = document.getElementById('progress-text');
    const percentEl = document.getElementById('progress-percent');
    const fillEl = document.getElementById('progress-bar-fill');

    if (textEl && percentEl && fillEl) {
      textEl.textContent = state.progressText;
      percentEl.textContent = `${state.progressPercent}%`;
      fillEl.style.width = `${state.progressPercent}%`;
      fillEl.parentElement?.setAttribute('aria-valuenow', String(state.progressPercent));
    } else {
      renderApp();
    }
  };

  try {
    const primaryFile = state.files[0].file;
    const baseName = primaryFile.name.replace(/\.[^/.]+$/, '');

    switch (tool.id) {
      case 'merge': {
        const blob = await mergePdfs(state.files, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `andesa-pdf-gabungan-${Date.now()}.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'split': {
        const selected = Array.from(state.splitSelectedPages).sort((a, b) => a - b);
        if (selected.length === 0) {
          throw new Error('Pilih minimal 1 halaman untuk diekstrak');
        }
        const { blob, filename } = await splitPdf(primaryFile, selected, state.splitMode, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = { filename, newSize: blob.size };
        break;
      }

      case 'organize': {
        const blob = await organizePdfPages(primaryFile, state.organizePages, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}-diatur.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'compress': {
        const res = await compressPdf(primaryFile, { level: state.compressLevel }, updateProgress);
        state.resultBlob = res.blob;
        state.resultDetails = {
          filename: `${baseName}-terkompresi.pdf`,
          originalSize: res.originalSize,
          newSize: res.newSize,
          keptOriginal: res.keptOriginal,
        };
        break;
      }

      case 'pdf-to-image': {
        const res = await convertPdfToImages(primaryFile, state.pdfToImageOptions, updateProgress);
        state.resultBlob = res.blob;
        state.resultDetails = {
          filename: res.filename,
          newSize: res.blob.size,
          pageCount: res.pageCount,
        };
        break;
      }

      case 'watermark': {
        const blob = await applyWatermarkAndPageNumbers(primaryFile, state.watermarkOptions, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}-watermark.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'jpg-to-pdf': {
        const blob = await convertImagesToPdf(state.files, state.jpgOptions, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `andesa-pdf-gambar-${Date.now()}.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'sign': {
        let placements: SignaturePlacement[] = [];
        if (state.signPlacements.length > 0) {
          placements = state.signPlacements;
        } else if (state.signatureDataUrl) {
          placements = [
            {
              pageIndex: state.signTargetPage,
              normX: state.signBoxNorm.x,
              normY: state.signBoxNorm.y,
              normWidth: state.signBoxNorm.w,
              normHeight: state.signBoxNorm.h,
              signatureDataUrl: state.signatureDataUrl,
            },
          ];
        } else {
          throw new Error('Silakan goreskan tanda tangan atau upload file PNG / JPG terlebih dahulu');
        }
        const blob = await applySignatureToPdf(primaryFile, placements);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}-tertandatangani.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'pdf-to-markdown': {
        const { markdown, pageCount, wordCount, charCount } = await convertPdfToMarkdown(
          primaryFile,
          updateProgress,
          state.markdownOptions
        );
        const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}.md`,
          markdownText: markdown,
          newSize: blob.size,
          pageCount,
          wordCount,
          charCount,
        };
        break;
      }

      case 'word-to-pdf': {
        const blob = await convertWordToPdf(primaryFile, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}-converted.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'pdf-to-word': {
        const blob = await convertPdfToWord(primaryFile, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}-converted.docx`,
          newSize: blob.size,
        };
        break;
      }
    }

    state.progressPercent = 100;
    state.progressText = 'Selesai!';
    showToast('Proses selesai dengan sukses!', 'success');
  } catch (err: any) {
    showToast(err.message || 'Terjadi kesalahan saat memproses dokumen', 'error');
  } finally {
    state.isProcessing = false;
    renderApp();
  }
}

function initRouting(): void {
  if (typeof window === 'undefined') return;
  const initialId = parseToolIdFromHash(window.location.hash);
  if (initialId) {
    state.currentTool = TOOLS_LIST.find((t) => t.id === initialId) ?? null;
  }
  window.addEventListener('hashchange', () => {
    const nextId = parseToolIdFromHash(window.location.hash);
    if ((state.currentTool?.id ?? null) !== nextId) {
      const nextTool = nextId ? (TOOLS_LIST.find((t) => t.id === nextId) ?? null) : null;
      selectTool(nextTool, false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.feedback.isOpen && !state.feedback.isSubmitting) {
      closeFeedbackModal();
    }
  });
}

// Initial Launch
initRouting();
renderApp();
