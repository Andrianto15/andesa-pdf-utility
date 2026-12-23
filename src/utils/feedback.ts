import { getBackendUrl } from './config';

export type FeedbackCategory = 'bug' | 'feature' | 'enhancement';

export interface FeedbackCategoryOption {
  id: FeedbackCategory;
  label: string;
}

export const FEEDBACK_CATEGORY_OPTIONS: FeedbackCategoryOption[] = [
  { id: 'bug', label: 'Bug' },
  { id: 'feature', label: 'Saran Fitur Baru' },
  { id: 'enhancement', label: 'Enhancement' },
];

export const FEEDBACK_LIMITS = {
  minMessage: 10,
  maxMessage: 2000,
  maxName: 100,
  maxEmail: 254,
} as const;

export interface FeedbackContext {
  activeTool: string;
  appVersion: string;
  userAgent: string;
}

export interface FeedbackInput {
  category: FeedbackCategory | string;
  message: string;
  name?: string;
  email?: string;
  website?: string;
}

export interface FeedbackPayload {
  category: FeedbackCategory;
  message: string;
  name: string;
  email: string;
  website: string;
  context: FeedbackContext;
}

export interface FeedbackValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export interface FeedbackSubmitResult {
  ok: boolean;
  message?: string;
  error?: string;
}

const VALID_CATEGORIES = new Set<string>(FEEDBACK_CATEGORY_OPTIONS.map((c) => c.id));
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function hasHeaderInjection(value: string): boolean {
  return /[\r\n]/.test(value);
}

export function validateFeedbackInput(input: FeedbackInput): FeedbackValidationResult {
  const errors: Record<string, string> = {};

  if (!VALID_CATEGORIES.has(input.category)) {
    errors.category = 'Pilih salah satu kategori masukan.';
  }

  const trimmedMessage = (input.message || '').trim();
  if (trimmedMessage.length < FEEDBACK_LIMITS.minMessage) {
    errors.message = `Pesan minimal ${FEEDBACK_LIMITS.minMessage} karakter.`;
  } else if (trimmedMessage.length > FEEDBACK_LIMITS.maxMessage) {
    errors.message = `Pesan maksimal ${FEEDBACK_LIMITS.maxMessage} karakter.`;
  }

  const rawName = input.name || '';
  if (hasHeaderInjection(rawName)) {
    errors.name = 'Nama tidak boleh mengandung baris baru.';
  } else if (rawName.trim().length > FEEDBACK_LIMITS.maxName) {
    errors.name = `Nama maksimal ${FEEDBACK_LIMITS.maxName} karakter.`;
  }

  const rawEmail = input.email || '';
  if (hasHeaderInjection(rawEmail)) {
    errors.email = 'Email tidak boleh mengandung baris baru.';
  } else {
    const trimmedEmail = rawEmail.trim();
    if (trimmedEmail.length > 0) {
      if (trimmedEmail.length > FEEDBACK_LIMITS.maxEmail || !EMAIL_REGEX.test(trimmedEmail)) {
        errors.email = 'Masukkan alamat email yang valid.';
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export async function submitFeedback(
  payload: FeedbackPayload,
  options?: { backendUrl?: string; fetchImpl?: typeof fetch }
): Promise<FeedbackSubmitResult> {
  const baseUrl = getBackendUrl(options?.backendUrl).replace(/\/+$/, '');
  const fetchFn = options?.fetchImpl ?? fetch;

  try {
    const response = await fetchFn(`${baseUrl}/api/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    let body: { message?: string; error?: string } = {};
    try {
      body = (await response.json()) as { message?: string; error?: string };
    } catch {
      // Abaikan jika respons bukan JSON valid
    }

    if (!response.ok) {
      return {
        ok: false,
        error: body.error || 'Gagal mengirim masukan. Silakan coba lagi.',
      };
    }

    return {
      ok: true,
      message: body.message || 'Terima kasih! Masukan Anda berhasil dikirim.',
    };
  } catch {
    return {
      ok: false,
      error: 'Tidak dapat menghubungi server masukan. Pastikan koneksi aktif dan coba lagi.',
    };
  }
}
