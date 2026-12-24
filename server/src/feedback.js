import nodemailer from 'nodemailer';

export const FEEDBACK_CATEGORIES = ['bug', 'feature', 'enhancement', 'privacy', 'other'];

export const FEEDBACK_CATEGORY_LABELS = {
  bug: 'Bug',
  feature: 'Saran Fitur Baru',
  enhancement: 'Enhancement',
  privacy: 'Privasi & Keamanan',
  other: 'Lainnya',
};

export const FEEDBACK_LIMITS = {
  minMessage: 10,
  maxMessage: 2000,
  maxSubject: 120,
  maxName: 100,
  maxEmail: 254,
  maxTool: 64,
  maxVersion: 32,
  maxUserAgent: 200,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function hasHeaderInjection(value) {
  return typeof value === 'string' && /[\r\n]/.test(value);
}

function sanitizeContextValue(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, maxLength);
}

export function validateFeedbackPayload(body) {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Payload masukan tidak valid.' };
  }

  // Honeypot: bot mengisi field tersembunyi "website"
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return { ok: true, honeypot: true };
  }

  const category = typeof body.category === 'string' ? body.category.trim().toLowerCase() : '';
  if (!FEEDBACK_CATEGORIES.includes(category)) {
    return { ok: false, error: 'Kategori masukan tidak valid.' };
  }

  let subject = '';
  if (body.subject !== undefined && body.subject !== null) {
    if (typeof body.subject !== 'string') {
      return { ok: false, error: 'Format topik tidak valid.' };
    }
    if (hasHeaderInjection(body.subject)) {
      return { ok: false, error: 'Topik mengandung karakter baris baru yang tidak diizinkan.' };
    }
    subject = body.subject.trim();
    if (subject.length > FEEDBACK_LIMITS.maxSubject) {
      return { ok: false, error: `Topik maksimal ${FEEDBACK_LIMITS.maxSubject} karakter.` };
    }
  }

  if (typeof body.message !== 'string') {
    return { ok: false, error: 'Pesan masukan wajib diisi.' };
  }
  const message = body.message.trim();
  if (message.length < FEEDBACK_LIMITS.minMessage) {
    return {
      ok: false,
      error: `Pesan masukan minimal ${FEEDBACK_LIMITS.minMessage} karakter.`,
    };
  }
  if (message.length > FEEDBACK_LIMITS.maxMessage) {
    return {
      ok: false,
      error: `Pesan masukan maksimal ${FEEDBACK_LIMITS.maxMessage} karakter.`,
    };
  }

  let name = '';
  if (body.name !== undefined && body.name !== null) {
    if (typeof body.name !== 'string') {
      return { ok: false, error: 'Format nama tidak valid.' };
    }
    if (hasHeaderInjection(body.name)) {
      return { ok: false, error: 'Nama mengandung karakter baris baru yang tidak diizinkan.' };
    }
    name = body.name.trim();
    if (name.length > FEEDBACK_LIMITS.maxName) {
      return { ok: false, error: `Nama maksimal ${FEEDBACK_LIMITS.maxName} karakter.` };
    }
  }

  let email = '';
  if (body.email !== undefined && body.email !== null) {
    if (typeof body.email !== 'string') {
      return { ok: false, error: 'Format email tidak valid.' };
    }
    if (hasHeaderInjection(body.email)) {
      return { ok: false, error: 'Email mengandung karakter baris baru yang tidak diizinkan.' };
    }
    email = body.email.trim();
    if (email.length > 0) {
      if (email.length > FEEDBACK_LIMITS.maxEmail || !EMAIL_REGEX.test(email)) {
        return { ok: false, error: 'Format alamat email tidak valid.' };
      }
    }
  }

  const rawContext = body.context && typeof body.context === 'object' ? body.context : {};
  const context = {
    activeTool: sanitizeContextValue(rawContext.activeTool, FEEDBACK_LIMITS.maxTool) || 'home',
    appVersion: sanitizeContextValue(rawContext.appVersion, FEEDBACK_LIMITS.maxVersion) || '-',
    userAgent: sanitizeContextValue(rawContext.userAgent, FEEDBACK_LIMITS.maxUserAgent) || '-',
  };

  return {
    ok: true,
    honeypot: false,
    data: {
      category,
      subject,
      message,
      name,
      email,
      context,
    },
  };
}

// ponytail: in-memory rate limit per IP cukup untuk single-instance VPS; pindah ke Redis jika multi-replica.
export function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  maxRequests = 5,
  maxEntries = 10000,
} = {}) {
  const hits = new Map();

  function pruneExpired(windowStart) {
    for (const [entryKey, timestamps] of hits.entries()) {
      const active = timestamps.filter((ts) => ts > windowStart);
      if (active.length === 0) {
        hits.delete(entryKey);
      } else if (active.length !== timestamps.length) {
        hits.set(entryKey, active);
      }
    }
  }

  function check(ip, now = Date.now()) {
    const key = ip || 'unknown';
    const windowStart = now - windowMs;
    if (hits.size > 100) {
      pruneExpired(windowStart);
    }

    if (!hits.has(key) && hits.size >= maxEntries) {
      pruneExpired(windowStart);
      if (hits.size >= maxEntries) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey !== undefined) {
          hits.delete(oldestKey);
        }
      }
    }

    const recent = (hits.get(key) || []).filter((ts) => ts > windowStart);

    if (recent.length >= maxRequests) {
      const oldest = recent[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      hits.set(key, recent);
      return { allowed: false, retryAfterSeconds };
    }

    recent.push(now);
    hits.set(key, recent);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  function reset() {
    hits.clear();
  }

  return { check, reset, size: () => hits.size };
}

export function getSmtpConfig(env = process.env) {
  const host = (env.SMTP_HOST || '').trim();
  const user = (env.SMTP_USER || '').trim();
  const pass = (env.SMTP_PASS || '').trim();
  const to = (env.FEEDBACK_TO_EMAIL || '').trim();

  if (!host || !user || !pass || !to) {
    return null;
  }

  const port = parseInt(env.SMTP_PORT || '587', 10);
  const resolvedPort = Number.isFinite(port) && port > 0 ? port : 587;
  const secure =
    String(env.SMTP_SECURE || '').toLowerCase() === 'true' || resolvedPort === 465;
  const from = (env.SMTP_FROM || '').trim() || user;

  return {
    host,
    port: resolvedPort,
    secure,
    auth: { user, pass },
    from,
    to,
  };
}

export function formatFeedbackEmail(data, config, now = new Date()) {
  const categoryLabel = FEEDBACK_CATEGORY_LABELS[data.category] || 'Masukan';
  const subjectText = data.subject ? data.subject : 'Masukan Baru';
  const subject = `[Andesa PDF][${categoryLabel}] ${subjectText}`;
  const lines = [
    `Kategori     : ${categoryLabel}`,
    `Topik        : ${data.subject || '-'}`,
    `Nama         : ${data.name || 'Anonim'}`,
    `Email        : ${data.email || '-'}`,
    `Tool Aktif   : ${data.context?.activeTool || 'home'}`,
    `Versi App    : ${data.context?.appVersion || '-'}`,
    `Browser      : ${data.context?.userAgent || '-'}`,
    `Waktu        : ${now.toISOString()}`,
    '',
    'Pesan:',
    data.message,
  ];

  const mailOptions = {
    from: config.from,
    to: config.to,
    subject,
    text: lines.join('\n'),
  };

  if (data.email) {
    mailOptions.replyTo = data.email;
  }

  return mailOptions;
}

export function getClientIp(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function createFeedbackHandler({
  env = process.env,
  rateLimiter = createRateLimiter(),
  createTransport = nodemailer.createTransport,
} = {}) {
  return async function feedbackHandler(req, res) {
    const validation = validateFeedbackPayload(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    if (validation.honeypot) {
      return res.status(200).json({
        ok: true,
        message: 'Terima kasih! Masukan Anda telah diterima.',
      });
    }

    const clientIp = getClientIp(req);
    const limitResult = rateLimiter.check(clientIp);
    if (!limitResult.allowed) {
      res.setHeader('Retry-After', String(limitResult.retryAfterSeconds));
      return res.status(429).json({
        error: 'Terlalu banyak pengiriman masukan. Silakan coba lagi nanti.',
      });
    }

    const smtpConfig = getSmtpConfig(env);
    if (!smtpConfig) {
      return res.status(503).json({
        error: 'Layanan pengiriman masukan belum dikonfigurasi di server.',
      });
    }

    try {
      const transporter = createTransport({
        host: smtpConfig.host,
        port: smtpConfig.port,
        secure: smtpConfig.secure,
        auth: smtpConfig.auth,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      });

      const mailOptions = formatFeedbackEmail(validation.data, smtpConfig);
      await transporter.sendMail(mailOptions);

      return res.status(200).json({
        ok: true,
        message: 'Terima kasih! Masukan Anda berhasil dikirim.',
      });
    } catch (err) {
      console.error('API feedback error:', err);
      return res.status(502).json({
        error: 'Gagal mengirim masukan ke email tujuan. Silakan coba beberapa saat lagi.',
      });
    }
  };
}
