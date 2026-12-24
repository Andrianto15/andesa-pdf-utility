import {
  validateFeedbackInput,
  submitFeedback,
  type FeedbackPayload,
} from '../src/utils/feedback';
import { renderFeedbackModal, type FeedbackModalState } from '../src/components/feedbackModal';
import { renderHeader } from '../src/components/header';
import { renderFooter } from '../src/components/footer';
import {
  validateFeedbackPayload,
  createRateLimiter,
  formatFeedbackEmail,
  getSmtpConfig,
  createFeedbackHandler,
} from '../server/src/feedback.js';

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let jsonBody: unknown = null;

  return {
    setHeader(key: string, value: string) {
      headers[key] = value;
    },
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(body: unknown) {
      jsonBody = body;
      return this;
    },
    getStatus: () => statusCode,
    getBody: () => jsonBody as Record<string, unknown>,
    getHeaders: () => headers,
  };
}

describe('Feedback Feature - Frontend & Backend', () => {
  describe('Frontend validateFeedbackInput', () => {
    test('menerima masukan valid dengan atau tanpa nama/email', () => {
      const minimal = validateFeedbackInput({
        category: 'bug',
        message: 'Tombol gabung PDF tidak merespons di Safari.',
      });
      expect(minimal.valid).toBe(true);
      expect(minimal.errors).toEqual({});

      const full = validateFeedbackInput({
        category: 'enhancement',
        message: 'Tambahkan shortcut keyboard untuk pindah halaman.',
        name: 'Andrianto',
        email: 'user@example.com',
      });
      expect(full.valid).toBe(true);
    });

    test('menerima masukan valid dengan kategori baru dan topik spesifik', () => {
      const privacy = validateFeedbackInput({
        category: 'privacy',
        subject: 'Laporan celah keamanan',
        message: 'Saya menemukan potensi masalah keamanan pada header.',
      });
      expect(privacy.valid).toBe(true);

      const other = validateFeedbackInput({
        category: 'other',
        subject: 'Kolaborasi atau lisensi',
        message: 'Ingin menanyakan detail penggunaan lisensi MIT.',
      });
      expect(other.valid).toBe(true);
    });

    test('menolak topik terlalu panjang dan header injection newline', () => {
      const tooLongSubject = validateFeedbackInput({
        category: 'bug',
        subject: 'a'.repeat(121),
        message: 'Pesan cukup panjang untuk validasi.',
      });
      expect(tooLongSubject.valid).toBe(false);
      expect(tooLongSubject.errors.subject).toBeDefined();

      const injectedSubject = validateFeedbackInput({
        category: 'bug',
        subject: 'Konversi\r\nBcc: evil@example.com',
        message: 'Pesan cukup panjang untuk validasi.',
      });
      expect(injectedSubject.valid).toBe(false);
      expect(injectedSubject.errors.subject).toBeDefined();
    });

    test('menolak kategori invalid dan pesan terlalu pendek/panjang', () => {
      const badCat = validateFeedbackInput({
        category: 'spam',
        message: 'Pesan cukup panjang untuk validasi.',
      });
      expect(badCat.valid).toBe(false);
      expect(badCat.errors.category).toBeDefined();

      const tooShort = validateFeedbackInput({
        category: 'feature',
        message: 'pendek',
      });
      expect(tooShort.valid).toBe(false);
      expect(tooShort.errors.message).toBeDefined();

      const tooLong = validateFeedbackInput({
        category: 'feature',
        message: 'a'.repeat(2001),
      });
      expect(tooLong.valid).toBe(false);
      expect(tooLong.errors.message).toBeDefined();
    });

    test('menolak format email invalid dan header injection newline', () => {
      const badEmail = validateFeedbackInput({
        category: 'bug',
        message: 'Ada error saat kompres file besar.',
        email: 'bukan-email',
      });
      expect(badEmail.valid).toBe(false);
      expect(badEmail.errors.email).toBeDefined();

      const injectedName = validateFeedbackInput({
        category: 'bug',
        message: 'Ada error saat kompres file besar.',
        name: 'Attacker\r\nBcc: evil@example.com',
      });
      expect(injectedName.valid).toBe(false);
      expect(injectedName.errors.name).toBeDefined();

      const injectedEmail = validateFeedbackInput({
        category: 'bug',
        message: 'Ada error saat kompres file besar.',
        email: 'a@b.com\nBcc: evil@example.com',
      });
      expect(injectedEmail.valid).toBe(false);
      expect(injectedEmail.errors.email).toBeDefined();
    });
  });

  describe('Frontend submitFeedback', () => {
    const samplePayload: FeedbackPayload = {
      category: 'bug',
      message: 'Preview PDF tidak muncul di mode gelap.',
      name: 'Budi',
      email: 'budi@example.com',
      website: '',
      context: {
        activeTool: 'sign',
        appVersion: '0.2.4',
        userAgent: 'JestTest/1.0',
      },
    };

    test('mengirim POST JSON ke /api/feedback dan menangani sukses 200', async () => {
      let calledUrl = '';
      let calledInit: RequestInit | undefined;
      const mockFetch = (async (url: string | URL | Request, init?: RequestInit) => {
        calledUrl = String(url);
        calledInit = init;
        return new Response(
          JSON.stringify({ ok: true, message: 'Terima kasih! Masukan Anda berhasil dikirim.' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as typeof fetch;

      const result = await submitFeedback(samplePayload, {
        backendUrl: 'https://api.example.com/',
        fetchImpl: mockFetch,
      });

      expect(calledUrl).toBe('https://api.example.com/api/feedback');
      expect(calledInit?.method).toBe('POST');
      expect(JSON.parse(String(calledInit?.body))).toEqual(samplePayload);
      expect(result.ok).toBe(true);
      expect(result.message).toContain('berhasil dikirim');
    });

    test('menangani error HTTP (400/429/503) dan network error', async () => {
      const failFetch = (async () =>
        new Response(JSON.stringify({ error: 'Terlalu banyak pengiriman masukan.' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json' },
        })) as typeof fetch;

      const httpErr = await submitFeedback(samplePayload, {
        backendUrl: 'https://api.example.com',
        fetchImpl: failFetch,
      });
      expect(httpErr.ok).toBe(false);
      expect(httpErr.error).toContain('Terlalu banyak');

      const netErrFetch = (async () => {
        throw new Error('Network down');
      }) as typeof fetch;

      const netErr = await submitFeedback(samplePayload, {
        backendUrl: 'https://api.example.com',
        fetchImpl: netErrFetch,
      });
      expect(netErr.ok).toBe(false);
      expect(netErr.error).toContain('Tidak dapat menghubungi server');
    });
  });

  describe('Frontend UI Components (Header, Footer, FeedbackModal)', () => {
    const baseState: FeedbackModalState = {
      isOpen: true,
      category: 'bug',
      subject: 'Konversi gagal atau hasil rusak',
      message: '',
      name: '',
      email: '',
      website: '',
      isSubmitting: false,
      fieldErrors: {},
      submitError: null,
    };

    test('header dan footer memiliki tombol trigger dengan tap target minimal 44px', () => {
      const headerHtml = renderHeader();
      expect(headerHtml).toContain('id="btn-open-feedback"');
      expect(headerHtml).toContain('min-h-[44px]');
      expect(headerHtml).toContain('min-w-[44px]');
      expect(headerHtml).not.toContain('—');

      const footerHtml = renderFooter();
      expect(footerHtml).toContain('id="btn-open-feedback-footer"');
      expect(footerHtml).toContain('min-h-[44px]');
      expect(footerHtml).not.toContain('—');
    });

    test('modal kosong ketika isOpen false', () => {
      expect(renderFeedbackModal({ ...baseState, isOpen: false })).toBe('');
    });

    test('modal memenuhi aksesibilitas, 5 kategori, dropdown topik, FAQ, honeypot, dan bebas em dash', () => {
      const html = renderFeedbackModal({
        ...baseState,
        submitError: 'Server sedang sibuk.',
      });

      expect(html).toContain('role="dialog"');
      expect(html).toContain('aria-modal="true"');
      expect(html).toContain('aria-labelledby="feedback-modal-title"');
      expect(html).toContain('id="feedback-faq-details"');
      expect(html).toContain('Bantuan cepat &amp; info privasi');
      expect(html).toContain('Laporan Bug');
      expect(html).toContain('Saran Fitur');
      expect(html).toContain('Peningkatan');
      expect(html).toContain('Privasi &amp; Keamanan');
      expect(html).toContain('Lainnya');
      expect(html).toContain('for="feedback-subject"');
      expect(html).toContain('id="feedback-subject"');
      expect(html).toContain('Konversi gagal atau hasil rusak');
      expect(html).toContain('for="feedback-message"');
      expect(html).toContain('for="feedback-name"');
      expect(html).toContain('for="feedback-email"');
      expect(html).toContain('id="feedback-website"');
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain('role="alert"');
      expect(html).toContain('Server sedang sibuk.');
      expect(html).toContain('rounded-t-2xl sm:rounded-2xl');
      expect(html).not.toContain('—');

      const privacyHtml = renderFeedbackModal({
        ...baseState,
        category: 'privacy',
        subject: 'Laporan celah keamanan',
      });
      expect(privacyHtml).toContain('Pertanyaan privasi &amp; penyimpanan file');
      expect(privacyHtml).toContain('value="Laporan celah keamanan" selected');
    });
  });

  describe('Backend server/src/feedback.js', () => {
    test('validateFeedbackPayload menangani honeypot, validasi, header injection, dan sanitasi context', () => {
      const bot = validateFeedbackPayload({
        category: 'bug',
        message: 'Pesan dari bot otomatis',
        website: 'https://spam.example.com',
      });
      expect(bot).toEqual({ ok: true, honeypot: true });

      const valid = validateFeedbackPayload({
        category: 'feature',
        message: 'Mohon tambahkan fitur hapus metadata PDF.',
        name: 'Siti',
        email: 'siti@example.com',
        context: {
          activeTool: 'compress\r\ninjected',
          appVersion: '0.2.4',
          userAgent: 'Mozilla/5.0\nTest',
        },
      });
      expect(valid.ok).toBe(true);
      expect(valid.honeypot).toBe(false);
      expect(valid.data.context.activeTool).not.toContain('\n');
      expect(valid.data.context.userAgent).not.toContain('\n');

      const injected = validateFeedbackPayload({
        category: 'bug',
        message: 'Pesan cukup panjang untuk test',
        email: 'evil@example.com\r\nBcc: victim@example.com',
      });
      expect(injected.ok).toBe(false);

      const injectedSubject = validateFeedbackPayload({
        category: 'privacy',
        subject: 'Topik\r\nBcc: evil@example.com',
        message: 'Pesan cukup panjang untuk test',
      });
      expect(injectedSubject.ok).toBe(false);

      const longSubject = validateFeedbackPayload({
        category: 'other',
        subject: 'x'.repeat(121),
        message: 'Pesan cukup panjang untuk test',
      });
      expect(longSubject.ok).toBe(false);

      const withSubject = validateFeedbackPayload({
        category: 'privacy',
        subject: 'Laporan celah keamanan',
        message: 'Menemukan potensi celah di endpoint.',
      });
      expect(withSubject.ok).toBe(true);
      expect(withSubject.data.subject).toBe('Laporan celah keamanan');
    });

    test('createRateLimiter membatasi 5 request per window dan reset setelah window habis', () => {
      const limiter = createRateLimiter({ windowMs: 1000, maxRequests: 5 });
      const baseTime = 1_000_000;

      for (let i = 0; i < 5; i++) {
        expect(limiter.check('1.2.3.4', baseTime + i * 10).allowed).toBe(true);
      }

      const blocked = limiter.check('1.2.3.4', baseTime + 100);
      expect(blocked.allowed).toBe(false);
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

      // IP lain tetap diizinkan
      expect(limiter.check('5.6.7.8', baseTime + 100).allowed).toBe(true);

      // Setelah window lewat, IP lama diizinkan kembali
      expect(limiter.check('1.2.3.4', baseTime + 1200).allowed).toBe(true);
    });

    test('formatFeedbackEmail membuat plain text email dengan Reply-To opsional', () => {
      const config = {
        from: 'sender@example.com',
        to: 'owner@example.com',
      };
      const withEmail = formatFeedbackEmail(
        {
          category: 'bug',
          subject: 'Konversi gagal atau hasil rusak',
          message: 'Error saat split halaman.',
          name: 'Rian',
          email: 'rian@example.com',
          context: { activeTool: 'split', appVersion: '0.2.4', userAgent: 'Chrome' },
        },
        config,
        new Date('2026-12-23T07:00:00.000Z')
      );

      expect(withEmail.subject).toBe('[Andesa PDF][Bug] Konversi gagal atau hasil rusak');
      expect(withEmail.to).toBe('owner@example.com');
      expect(withEmail.from).toBe('sender@example.com');
      expect(withEmail.replyTo).toBe('rian@example.com');
      expect(withEmail.text).toContain('Topik        : Konversi gagal atau hasil rusak');
      expect(withEmail.text).toContain('Error saat split halaman.');
      expect(withEmail.html).toBeUndefined();

      const withoutEmail = formatFeedbackEmail(
        {
          category: 'enhancement',
          subject: '',
          message: 'Tambahkan mode compact.',
          name: '',
          email: '',
          context: { activeTool: 'home', appVersion: '0.2.4', userAgent: 'Firefox' },
        },
        config
      );
      expect(withoutEmail.subject).toBe('[Andesa PDF][Enhancement] Masukan Baru');
      expect(withoutEmail.text).toContain('Topik        : -');
      expect(withoutEmail.replyTo).toBeUndefined();
      expect(withoutEmail.text).toContain('Anonim');
    });

    test('getSmtpConfig mengembalikan null bila env belum lengkap', () => {
      expect(getSmtpConfig({})).toBeNull();
      const cfg = getSmtpConfig({
        SMTP_HOST: 'smtp.gmail.com',
        SMTP_PORT: '465',
        SMTP_USER: 'me@gmail.com',
        SMTP_PASS: 'app-password',
        FEEDBACK_TO_EMAIL: 'owner@example.com',
      });
      expect(cfg).not.toBeNull();
      expect(cfg?.secure).toBe(true);
      expect(cfg?.from).toBe('me@gmail.com');
    });

    test('createFeedbackHandler menangani sukses 200, honeypot 200 tanpa kirim, 400, 429, 503, dan 502', async () => {
      const sentMails: unknown[] = [];
      const mockCreateTransport = () => ({
        async sendMail(mail: unknown) {
          sentMails.push(mail);
          return { messageId: 'test-1' };
        },
      });
      const env = {
        SMTP_HOST: 'smtp.example.com',
        SMTP_PORT: '587',
        SMTP_USER: 'bot@example.com',
        SMTP_PASS: 'secret',
        FEEDBACK_TO_EMAIL: 'owner@example.com',
      };
      const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });
      const handler = createFeedbackHandler({
        env,
        rateLimiter: limiter,
        createTransport: mockCreateTransport,
      });

      const makeReq = (body: Record<string, unknown>, ip = '10.0.0.1') => ({
        body,
        ip,
        headers: {},
      });

      // Honeypot: 200 tanpa memanggil sendMail
      const resBot = createMockRes();
      await handler(
        makeReq({ category: 'bug', message: 'spam', website: 'http://bot.test' }),
        resBot
      );
      expect(resBot.getStatus()).toBe(200);
      expect(sentMails.length).toBe(0);

      // Invalid payload: 400
      const resBad = createMockRes();
      await handler(makeReq({ category: 'bug', message: 'pendek' }), resBad);
      expect(resBad.getStatus()).toBe(400);

      // Sukses kirim: 200
      const resOk1 = createMockRes();
      await handler(
        makeReq({
          category: 'bug',
          message: 'Tombol unduh tidak muncul setelah kompres.',
          email: 'user@example.com',
        }),
        resOk1
      );
      expect(resOk1.getStatus()).toBe(200);
      expect(sentMails.length).toBe(1);

      const resOk2 = createMockRes();
      await handler(
        makeReq({
          category: 'feature',
          message: 'Tambahkan fitur watermark gambar.',
        }),
        resOk2
      );
      expect(resOk2.getStatus()).toBe(200);
      expect(sentMails.length).toBe(2);

      // Request ke-3 kena rate limit: 429
      const resLimited = createMockRes();
      await handler(
        makeReq({
          category: 'enhancement',
          message: 'Percepat loading preview halaman.',
        }),
        resLimited
      );
      expect(resLimited.getStatus()).toBe(429);
      expect(resLimited.getHeaders()['Retry-After']).toBeDefined();

      // SMTP belum dikonfigurasi: 503
      const unconfiguredHandler = createFeedbackHandler({
        env: {},
        rateLimiter: createRateLimiter(),
        createTransport: mockCreateTransport,
      });
      const res503 = createMockRes();
      await unconfiguredHandler(
        makeReq({ category: 'bug', message: 'Tes tanpa env SMTP aktif.' }, '10.0.0.2'),
        res503
      );
      expect(res503.getStatus()).toBe(503);

      // SMTP error: 502
      const originalConsoleError = console.error;
      console.error = () => {};
      try {
        const failingHandler = createFeedbackHandler({
          env,
          rateLimiter: createRateLimiter(),
          createTransport: () => ({
            async sendMail() {
              throw new Error('SMTP connection refused');
            },
          }),
        });
        const res502 = createMockRes();
        await failingHandler(
          makeReq({ category: 'bug', message: 'Tes saat SMTP gagal terkirim.' }, '10.0.0.3'),
          res502
        );
        expect(res502.getStatus()).toBe(502);
      } finally {
        console.error = originalConsoleError;
      }
    });
  });
});
