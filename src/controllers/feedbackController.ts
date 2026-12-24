import type { AppState } from './types';
import { showToast } from '../utils/format';
import {
  FEEDBACK_LIMITS,
  getDefaultSubjectForCategory,
  submitFeedback,
  validateFeedbackInput,
  type FeedbackCategory,
} from '../utils/feedback';

export function resetFeedbackForm(state: AppState): void {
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

export function openFeedbackModal(state: AppState, renderApp: () => void): void {
  state.feedback.isOpen = true;
  state.feedback.submitError = null;
  renderApp();
  document.getElementById('feedback-message')?.focus();
}

export function closeFeedbackModal(state: AppState, renderApp: () => void): void {
  if (state.feedback.isSubmitting) return;
  state.feedback.isOpen = false;
  state.feedback.submitError = null;
  renderApp();
}

export function bindFeedbackEvents(state: AppState, renderApp: () => void): void {
  document
    .getElementById('btn-open-feedback')
    ?.addEventListener('click', () => openFeedbackModal(state, renderApp));
  document
    .getElementById('btn-open-feedback-footer')
    ?.addEventListener('click', () => openFeedbackModal(state, renderApp));
  document
    .getElementById('btn-open-feedback-legal')
    ?.addEventListener('click', () => openFeedbackModal(state, renderApp));

  if (!state.feedback.isOpen) return;

  document
    .getElementById('btn-close-feedback')
    ?.addEventListener('click', () => closeFeedbackModal(state, renderApp));
  document
    .getElementById('btn-cancel-feedback')
    ?.addEventListener('click', () => closeFeedbackModal(state, renderApp));

  const backdrop = document.getElementById('feedback-modal-backdrop');
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      closeFeedbackModal(state, renderApp);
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
        appVersion: '0.2.7',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '-',
      },
    });

    if (result.ok) {
      resetFeedbackForm(state);
      renderApp();
      showToast(result.message || 'Terima kasih! Masukan Anda berhasil dikirim.', 'success');
    } else {
      state.feedback.isSubmitting = false;
      state.feedback.submitError = result.error || 'Gagal mengirim masukan. Silakan coba lagi.';
      renderApp();
    }
  });
}
