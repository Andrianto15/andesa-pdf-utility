import {
  FEEDBACK_CATEGORY_OPTIONS,
  FEEDBACK_LIMITS,
  type FeedbackCategory,
} from '../utils/feedback';
import { escapeHtml } from '../utils/format';

export interface FeedbackModalState {
  isOpen: boolean;
  category: FeedbackCategory;
  message: string;
  name: string;
  email: string;
  website: string;
  isSubmitting: boolean;
  fieldErrors: Record<string, string>;
  submitError: string | null;
}

export function renderFeedbackModal(state: FeedbackModalState): string {
  if (!state.isOpen) return '';

  const categoryButtons = FEEDBACK_CATEGORY_OPTIONS.map((option) => {
    const isSelected = state.category === option.id;
    const classes = isSelected
      ? 'bg-steelblue-600 text-white border-steelblue-600 shadow-xs'
      : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-steelblue-500 dark:hover:border-steelblue-400 hover:bg-steelblue-50/50 dark:hover:bg-slate-800';

    return `
      <button
        type="button"
        data-feedback-category="${option.id}"
        aria-pressed="${isSelected ? 'true' : 'false'}"
        ${state.isSubmitting ? 'disabled' : ''}
        class="min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500 ${
          state.isSubmitting ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
        } ${classes}"
      >
        ${escapeHtml(option.label)}
      </button>
    `;
  }).join('');

  const messageCount = state.message.length;

  return `
    <div
      id="feedback-modal-backdrop"
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60"
      role="presentation"
    >
      <div
        id="feedback-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-modal-title"
        class="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-slate-900 dark:text-slate-100"
      >
        <div class="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 id="feedback-modal-title" class="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Kirim Masukan
            </h2>
            <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-300 mt-1">
              Laporkan bug, ajukan fitur baru, atau saran peningkatan.
            </p>
          </div>
          <button
            type="button"
            id="btn-close-feedback"
            aria-label="Tutup form masukan"
            ${state.isSubmitting ? 'disabled' : ''}
            class="min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500 ${
              state.isSubmitting ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
            }"
          >
            <svg class="w-5 h-5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <form id="feedback-form" novalidate class="mt-4 space-y-4">
          <fieldset class="space-y-2">
            <legend class="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Kategori <span class="text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
            </legend>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              ${categoryButtons}
            </div>
            ${
              state.fieldErrors.category
                ? `<p class="text-xs text-rose-600 dark:text-rose-400 font-medium">${escapeHtml(state.fieldErrors.category)}</p>`
                : ''
            }
          </fieldset>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <label for="feedback-message" class="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Pesan <span class="text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
              </label>
              <span id="feedback-char-count" class="text-[11px] font-mono text-slate-500 dark:text-slate-300">
                ${messageCount}/${FEEDBACK_LIMITS.maxMessage}
              </span>
            </div>
            <textarea
              id="feedback-message"
              name="message"
              rows="4"
              maxlength="${FEEDBACK_LIMITS.maxMessage}"
              placeholder="Ceritakan detail bug, fitur yang diharapkan, atau saran perbaikan..."
              ${state.isSubmitting ? 'disabled' : ''}
              class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-steelblue-500/30 focus:border-steelblue-600 resize-y disabled:opacity-60 disabled:cursor-not-allowed"
            >${escapeHtml(state.message)}</textarea>
            ${
              state.fieldErrors.message
                ? `<p id="feedback-message-error" class="text-xs text-rose-600 dark:text-rose-400 font-medium">${escapeHtml(state.fieldErrors.message)}</p>`
                : ''
            }
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <label for="feedback-name" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Nama (opsional)
              </label>
              <input
                type="text"
                id="feedback-name"
                name="name"
                maxlength="${FEEDBACK_LIMITS.maxName}"
                value="${escapeHtml(state.name)}"
                placeholder="Nama Anda"
                ${state.isSubmitting ? 'disabled' : ''}
                class="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-steelblue-500/30 focus:border-steelblue-600 disabled:opacity-60 disabled:cursor-not-allowed"
              />
              ${
                state.fieldErrors.name
                  ? `<p class="text-xs text-rose-600 dark:text-rose-400 font-medium">${escapeHtml(state.fieldErrors.name)}</p>`
                  : ''
              }
            </div>

            <div class="space-y-1.5">
              <label for="feedback-email" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Email (opsional, untuk balasan)
              </label>
              <input
                type="email"
                id="feedback-email"
                name="email"
                maxlength="${FEEDBACK_LIMITS.maxEmail}"
                value="${escapeHtml(state.email)}"
                placeholder="nama@email.com"
                ${state.isSubmitting ? 'disabled' : ''}
                class="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-steelblue-500/30 focus:border-steelblue-600 disabled:opacity-60 disabled:cursor-not-allowed"
              />
              ${
                state.fieldErrors.email
                  ? `<p class="text-xs text-rose-600 dark:text-rose-400 font-medium">${escapeHtml(state.fieldErrors.email)}</p>`
                  : ''
              }
            </div>
          </div>

          <div class="hidden" aria-hidden="true">
            <label for="feedback-website">Website</label>
            <input
              type="text"
              id="feedback-website"
              name="website"
              tabindex="-1"
              autocomplete="off"
              value="${escapeHtml(state.website)}"
            />
          </div>

          ${
            state.submitError
              ? `
                <div
                  id="feedback-error-banner"
                  role="alert"
                  class="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  ${escapeHtml(state.submitError)}
                </div>
              `
              : ''
          }

          <div class="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2">
            <button
              type="button"
              id="btn-cancel-feedback"
              ${state.isSubmitting ? 'disabled' : ''}
              class="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500 ${
                state.isSubmitting ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
              }"
            >
              Batal
            </button>
            <button
              type="submit"
              id="btn-submit-feedback"
              ${state.isSubmitting ? 'disabled' : ''}
              class="min-h-[44px] px-5 py-2 rounded-xl bg-steelblue-600 hover:bg-steelblue-700 text-white text-sm font-semibold shadow-xs transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steelblue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                state.isSubmitting ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
              }"
            >
              ${
                state.isSubmitting
                  ? `<svg class="w-4 h-4 animate-spin" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path></svg><span>Mengirim...</span>`
                  : '<span>Kirim Masukan</span>'
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}
