import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { execFile } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import {
  createFeedbackHandler,
  createRateLimiter,
  getClientIp,
  getSmtpConfig,
} from './feedback.js';

export const DOCX_ZIP_LIMITS = {
  maxEntries: 2000,
  maxUncompressedBytes: 200 * 1024 * 1024,
};

const MAX_UPLOAD_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const MAX_OUTPUT_FILE_SIZE = 100 * 1024 * 1024; // 100MB
const MAX_CENTRAL_DIR_BYTES = 16 * 1024 * 1024; // 16MB
const MAX_EOCD_SEARCH_BYTES = 65557; // 22 byte EOCD + max 65535 byte comment
const EOCD_SIGNATURE = 0x06054b50;
const CD_ENTRY_SIGNATURE = 0x02014b50;

export function isValidDocxBuffer(buffer) {
  if (!buffer || buffer.length < 4) return false;
  // ZIP signature: PK\x03\x04 or empty PK\x05\x06 or spanned PK\x07\x08
  return (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07)
  );
}

export function isValidPdfBuffer(buffer) {
  if (!buffer || buffer.length < 4) return false;
  // PDF signature: %PDF
  return buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46;
}

function findEocdOffset(buffer) {
  const minOffset = Math.max(0, buffer.length - MAX_EOCD_SEARCH_BYTES);
  for (let i = buffer.length - 22; i >= minOffset; i--) {
    if (buffer.readUInt32LE(i) === EOCD_SIGNATURE) {
      return i;
    }
  }
  return -1;
}

function validateCentralDirectory(cdBuffer, totalEntries, limits) {
  let offset = 0;
  let totalUncompressed = 0;
  let parsedEntries = 0;

  while (parsedEntries < totalEntries && offset + 46 <= cdBuffer.length) {
    if (cdBuffer.readUInt32LE(offset) !== CD_ENTRY_SIGNATURE) {
      return { ok: false, reason: 'Struktur arsip DOCX tidak valid.' };
    }

    const uncompressedSize = cdBuffer.readUInt32LE(offset + 24);
    if (uncompressedSize === 0xffffffff) {
      return { ok: false, reason: 'Arsip DOCX ZIP64 tidak diizinkan demi keamanan server.' };
    }

    totalUncompressed += uncompressedSize;
    if (totalUncompressed > limits.maxUncompressedBytes) {
      return { ok: false, reason: 'Ukuran isi terkompresi DOCX melebihi batas maksimal 200MB.' };
    }

    const fileNameLen = cdBuffer.readUInt16LE(offset + 28);
    const extraLen = cdBuffer.readUInt16LE(offset + 30);
    const commentLen = cdBuffer.readUInt16LE(offset + 32);
    offset += 46 + fileNameLen + extraLen + commentLen;
    parsedEntries++;
  }

  return { ok: true };
}

export function inspectZipBufferLimits(buffer, limits = DOCX_ZIP_LIMITS) {
  if (!buffer || buffer.length < 22) return { ok: true };

  const eocdOffset = findEocdOffset(buffer);
  if (eocdOffset === -1) return { ok: true };

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdSize = buffer.readUInt32LE(eocdOffset + 12);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (totalEntries === 0xffff || totalEntries > limits.maxEntries) {
    return { ok: false, reason: 'Jumlah entri dalam arsip DOCX melebihi batas aman.' };
  }
  if (cdSize > MAX_CENTRAL_DIR_BYTES || cdOffset + cdSize > buffer.length) {
    return { ok: false, reason: 'Metadata arsip DOCX tidak valid atau melebihi batas aman.' };
  }

  const cdBuffer = buffer.subarray(cdOffset, cdOffset + cdSize);
  return validateCentralDirectory(cdBuffer, totalEntries, limits);
}

export async function inspectZipFileLimits(filePath, limits = DOCX_ZIP_LIMITS) {
  let handle = null;
  try {
    handle = await fs.open(filePath, 'r');
    const stat = await handle.stat();
    if (stat.size < 22) return { ok: true };

    const tailSize = Math.min(stat.size, MAX_EOCD_SEARCH_BYTES);
    const tailBuffer = Buffer.allocUnsafe(tailSize);
    await handle.read(tailBuffer, 0, tailSize, stat.size - tailSize);

    const eocdOffset = findEocdOffset(tailBuffer);
    if (eocdOffset === -1) return { ok: true };

    const totalEntries = tailBuffer.readUInt16LE(eocdOffset + 10);
    const cdSize = tailBuffer.readUInt32LE(eocdOffset + 12);
    const cdOffset = tailBuffer.readUInt32LE(eocdOffset + 16);

    if (totalEntries === 0xffff || totalEntries > limits.maxEntries) {
      return { ok: false, reason: 'Jumlah entri dalam arsip DOCX melebihi batas aman.' };
    }
    if (cdSize > MAX_CENTRAL_DIR_BYTES || cdOffset + cdSize > stat.size) {
      return { ok: false, reason: 'Metadata arsip DOCX tidak valid atau melebihi batas aman.' };
    }

    const cdBuffer = Buffer.allocUnsafe(cdSize);
    await handle.read(cdBuffer, 0, cdSize, cdOffset);
    return validateCentralDirectory(cdBuffer, totalEntries, limits);
  } finally {
    if (handle) await handle.close();
  }
}

async function readFileHeader(filePath, byteCount = 4) {
  let handle = null;
  try {
    handle = await fs.open(filePath, 'r');
    const buffer = Buffer.allocUnsafe(byteCount);
    const { bytesRead } = await handle.read(buffer, 0, byteCount, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    if (handle) await handle.close();
  }
}

async function moveUploadedFile(srcPath, destPath) {
  try {
    await fs.rename(srcPath, destPath);
  } catch (err) {
    if (err?.code !== 'EXDEV') throw err;
    await fs.copyFile(srcPath, destPath);
    await fs.rm(srcPath, { force: true });
  }
}

export function buildSafeLibreOfficeEnv(tempDir, baseEnv = process.env) {
  const safeEnv = {
    PATH: baseEnv.PATH || '',
    HOME: tempDir,
    TMPDIR: tempDir,
    LANG: baseEnv.LANG || 'C.UTF-8',
  };
  if (process.platform === 'win32') {
    if (baseEnv.SYSTEMROOT) safeEnv.SYSTEMROOT = baseEnv.SYSTEMROOT;
    safeEnv.TEMP = tempDir;
    safeEnv.TMP = tempDir;
  }
  return safeEnv;
}

export function getAllowedCorsOrigins(envOrigin) {
  if (envOrigin) {
    return envOrigin.split(',').map((o) => o.trim()).filter(Boolean);
  }
  return [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
  ];
}

export function buildLibreOfficeArgs({ tempDir, inputPath, format, inFilter }) {
  const profileUri = `file://${path.join(tempDir, 'user_profile').replace(/\\/g, '/')}`;
  const args = [
    `-env:UserInstallation=${profileUri}`,
    '--headless',
    '--norestore',
    '--nofirststartwizard',
    '--nologo',
    '--nodefault',
  ];
  if (inFilter) {
    args.push(`--infilter=${inFilter}`);
  }
  args.push('--convert-to', format, '--outdir', tempDir, inputPath);
  return args;
}

export function createRateLimitMiddleware(limiter, errorMessage) {
  return (req, res, next) => {
    const limitResult = limiter.check(getClientIp(req));
    if (!limitResult.allowed) {
      res.setHeader('Retry-After', String(limitResult.retryAfterSeconds));
      return res.status(429).json({ error: errorMessage });
    }
    return next();
  };
}

const app = express();
const PORT = process.env.PORT || 3001;

app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

if (process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

const allowedOrigins = getAllowedCorsOrigins(process.env.CORS_ORIGIN);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Origin tidak diizinkan oleh kebijakan CORS'));
      }
    },
    credentials: true,
  })
);

const CONVERT_RATE_LIMIT_WINDOW_MS = parseInt(
  process.env.CONVERT_RATE_LIMIT_WINDOW_MS || String(15 * 60 * 1000),
  10
);
const CONVERT_RATE_LIMIT_MAX = parseInt(process.env.CONVERT_RATE_LIMIT_MAX || '20', 10);
const HEALTH_RATE_LIMIT_MAX = parseInt(process.env.HEALTH_RATE_LIMIT_MAX || '60', 10);

const conversionRateLimiter = createRateLimiter({
  windowMs: CONVERT_RATE_LIMIT_WINDOW_MS,
  maxRequests: CONVERT_RATE_LIMIT_MAX,
});
const healthRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: HEALTH_RATE_LIMIT_MAX,
});

export function resetConversionRateLimiter() {
  conversionRateLimiter.reset();
}

const conversionRateLimitMiddleware = createRateLimitMiddleware(
  conversionRateLimiter,
  'Terlalu banyak permintaan konversi. Silakan coba kembali beberapa saat lagi.'
);
const healthRateLimitMiddleware = createRateLimitMiddleware(
  healthRateLimiter,
  'Terlalu banyak permintaan pemeriksaan status. Silakan coba lagi nanti.'
);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, os.tmpdir()),
    filename: (_req, _file, cb) =>
      cb(null, `andesa-upload-${crypto.randomBytes(8).toString('hex')}`),
  }),
  limits: {
    fileSize: MAX_UPLOAD_FILE_SIZE,
    files: 1,
    fields: 5,
  },
});

const MAX_CONCURRENT_CONVERSIONS = parseInt(process.env.MAX_CONCURRENT_CONVERSIONS || '3', 10);
let activeConversions = 0;

export function getActiveConversions() {
  return activeConversions;
}

// Reservasi slot sebelum multer menerima body agar upload paralel tidak menghabiskan sumber daya
function reserveConversionSlotMiddleware(_req, res, next) {
  if (activeConversions >= MAX_CONCURRENT_CONVERSIONS) {
    return res.status(503).json({
      error: 'Layanan konversi sedang sibuk. Silakan coba kembali dalam beberapa saat.',
    });
  }

  activeConversions++;
  let released = false;
  const releaseSlot = () => {
    if (!released) {
      released = true;
      activeConversions = Math.max(0, activeConversions - 1);
    }
  };
  res.once('finish', releaseSlot);
  res.once('close', releaseSlot);
  return next();
}

function getLibreOfficeCandidates() {
  const candidates = [];
  if (process.env.LIBREOFFICE_PATH) {
    candidates.push(process.env.LIBREOFFICE_PATH);
  }
  candidates.push(
    'soffice',
    'libreoffice',
    '/usr/bin/soffice',
    '/usr/bin/libreoffice',
    '/usr/lib/libreoffice/program/soffice',
    '/Applications/LibreOffice.app/Contents/MacOS/soffice',
    '/opt/homebrew/bin/soffice'
  );
  return candidates;
}

let cachedLibreOfficeBinary = null;

export function resetLibreOfficeCache() {
  cachedLibreOfficeBinary = null;
}

async function findLibreOfficeBinary() {
  if (cachedLibreOfficeBinary) {
    return cachedLibreOfficeBinary;
  }

  const candidates = getLibreOfficeCandidates();
  const safeEnv = buildSafeLibreOfficeEnv(os.tmpdir());
  for (const bin of candidates) {
    try {
      await new Promise((resolve, reject) => {
        execFile(
          bin,
          ['--version'],
          { timeout: 3000, killSignal: 'SIGKILL', env: safeEnv, maxBuffer: 1024 * 1024 },
          (error, stdout) => {
            if (error) return reject(error);
            resolve(stdout);
          }
        );
      });
      cachedLibreOfficeBinary = bin;
      return bin;
    } catch {
      // Continue checking next candidate
    }
  }
  return null;
}

app.get('/api/health', healthRateLimitMiddleware, async (_req, res) => {
  const binary = await findLibreOfficeBinary();
  res.json({
    status: 'ok',
    service: 'andesa-pdf-backend',
    engine: binary ? 'libreoffice' : 'unavailable',
    libreofficePath: binary,
    feedbackConfigured: Boolean(getSmtpConfig()),
  });
});

app.post('/api/feedback', express.json({ limit: '16kb' }), createFeedbackHandler());

function createConversionHandler({
  ext,
  defaultName,
  extError,
  validateBuffer,
  invalidBufferError,
  validateZipLimits = false,
  inputFilename,
  outputFilename,
  format,
  inFilter,
  contentType,
  failureMessage,
  logLabel,
}) {
  return async (req, res) => {
    const uploadedFilePath = req.file?.path || null;
    let tempDir = null;

    try {
      if (!req.file || !uploadedFilePath) {
        return res.status(400).json({ error: 'Tidak ada berkas yang diunggah' });
      }

      const originalName = req.file.originalname || defaultName;
      if (!originalName.toLowerCase().endsWith(ext)) {
        return res.status(400).json({ error: extError });
      }

      const headerBuffer = await readFileHeader(uploadedFilePath, 4);
      if (!validateBuffer(headerBuffer)) {
        return res.status(400).json({ error: invalidBufferError });
      }

      if (validateZipLimits) {
        const zipCheck = await inspectZipFileLimits(uploadedFilePath);
        if (!zipCheck.ok) {
          return res.status(400).json({ error: zipCheck.reason });
        }
      }

      const binary = await findLibreOfficeBinary();
      if (!binary) {
        return res.status(503).json({
          error:
            'LibreOffice tidak tersedia di server. Silakan jalankan via Docker atau install LibreOffice.',
        });
      }

      const randomId = crypto.randomBytes(8).toString('hex');
      tempDir = path.join(os.tmpdir(), `andesa-pdf-${randomId}`);
      await fs.mkdir(tempDir, { recursive: true });

      const inputPath = path.join(tempDir, inputFilename);
      const baseName = path.parse(originalName).name;
      const expectedOutputPath = path.join(tempDir, outputFilename);

      await moveUploadedFile(uploadedFilePath, inputPath);

      const args = buildLibreOfficeArgs({ tempDir, inputPath, format, inFilter });
      const safeEnv = buildSafeLibreOfficeEnv(tempDir);
      await new Promise((resolve, reject) => {
        execFile(
          binary,
          args,
          { timeout: 45000, killSignal: 'SIGKILL', env: safeEnv, maxBuffer: 1024 * 1024 },
          (error, stdout, stderr) => {
            if (error) {
              console.error('LibreOffice conversion failed:', stderr || error.message);
              return reject(new Error(failureMessage));
            }
            resolve(stdout);
          }
        );
      });

      const outputStat = await fs.stat(expectedOutputPath);
      if (outputStat.size > MAX_OUTPUT_FILE_SIZE) {
        throw new Error('Ukuran hasil konversi melebihi batas maksimal 100MB');
      }

      const outputBuffer = await fs.readFile(expectedOutputPath);
      const encodedFilename = encodeURIComponent(`${baseName}-converted.${format}`);

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodedFilename}"`);
      return res.send(outputBuffer);
    } catch (err) {
      console.error(`${logLabel} error:`, err);
      return res.status(500).json({ error: 'Terjadi kesalahan saat memproses konversi dokumen' });
    } finally {
      if (tempDir) {
        try {
          await fs.rm(tempDir, { recursive: true, force: true });
        } catch {
          // Ignore cleanup error
        }
      }
      if (uploadedFilePath) {
        try {
          await fs.rm(uploadedFilePath, { force: true });
        } catch {
          // Ignore cleanup error
        }
      }
    }
  };
}

app.post(
  '/api/convert/word-to-pdf',
  conversionRateLimitMiddleware,
  reserveConversionSlotMiddleware,
  upload.single('file'),
  createConversionHandler({
    ext: '.docx',
    defaultName: 'document.docx',
    extError: 'Format berkas harus berupa .docx',
    validateBuffer: isValidDocxBuffer,
    invalidBufferError: 'Format berkas rusak atau signature bukan dokumen DOCX yang valid',
    validateZipLimits: true,
    inputFilename: 'input.docx',
    outputFilename: 'input.pdf',
    format: 'pdf',
    contentType: 'application/pdf',
    failureMessage: 'Gagal mengonversi dokumen Word ke PDF',
    logLabel: 'API word-to-pdf',
  })
);

app.post(
  '/api/convert/pdf-to-word',
  conversionRateLimitMiddleware,
  reserveConversionSlotMiddleware,
  upload.single('file'),
  createConversionHandler({
    ext: '.pdf',
    defaultName: 'document.pdf',
    extError: 'Format berkas harus berupa .pdf',
    validateBuffer: isValidPdfBuffer,
    invalidBufferError: 'Format berkas rusak atau signature bukan dokumen PDF yang valid',
    inputFilename: 'input.pdf',
    outputFilename: 'input.docx',
    format: 'docx',
    inFilter: 'writer_pdf_import',
    contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    failureMessage: 'Gagal mengonversi dokumen PDF ke Word',
    logLabel: 'API pdf-to-word',
  })
);

app.use((err, req, res, _next) => {
  if (req?.file?.path) {
    fs.rm(req.file.path, { force: true }).catch(() => {});
  }
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'Ukuran berkas melebihi batas maksimal 50MB.' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Ukuran payload melebihi batas maksimal.' });
  }
  if (err?.message === 'Origin tidak diizinkan oleh kebijakan CORS') {
    return res.status(403).json({ error: err.message });
  }
  console.error('Unhandled server error:', err);
  return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
});

if (process.env.NODE_ENV !== 'test') {
  const server = app.listen(PORT, () => {
    console.log(`Andesa PDF Backend running on http://localhost:${PORT}`);
  });
  server.headersTimeout = 15_000;
  server.requestTimeout = 90_000;
  server.keepAliveTimeout = 10_000;
}

export { app };
