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
  getSmtpConfig,
} from './feedback.js';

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

const app = express();
const PORT = process.env.PORT || 3001;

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

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
});

const MAX_CONCURRENT_CONVERSIONS = parseInt(process.env.MAX_CONCURRENT_CONVERSIONS || '3', 10);
let activeConversions = 0;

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
  for (const bin of candidates) {
    try {
      await new Promise((resolve, reject) => {
        execFile(bin, ['--version'], { timeout: 3000 }, (error, stdout) => {
          if (error) return reject(error);
          resolve(stdout);
        });
      });
      cachedLibreOfficeBinary = bin;
      return bin;
    } catch {
      // Continue checking next candidate
    }
  }
  return null;
}

app.get('/api/health', async (_req, res) => {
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
  inputFilename,
  outputFilename,
  format,
  inFilter,
  contentType,
  failureMessage,
  logLabel,
}) {
  return async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'Tidak ada berkas yang diunggah' });
    }

    const originalName = req.file.originalname || defaultName;
    if (!originalName.toLowerCase().endsWith(ext)) {
      return res.status(400).json({ error: extError });
    }

    if (!validateBuffer(req.file.buffer)) {
      return res.status(400).json({ error: invalidBufferError });
    }

    // Reserve slot secara sinkron sebelum await agar request paralel tidak lolos bersamaan
    if (activeConversions >= MAX_CONCURRENT_CONVERSIONS) {
      return res.status(503).json({
        error: 'Layanan konversi sedang sibuk. Silakan coba kembali dalam beberapa saat.',
      });
    }

    activeConversions++;
    let tempDir = null;

    try {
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

      await fs.writeFile(inputPath, req.file.buffer);

      const args = buildLibreOfficeArgs({ tempDir, inputPath, format, inFilter });
      await new Promise((resolve, reject) => {
        execFile(binary, args, { timeout: 45000 }, (error, stdout, stderr) => {
          if (error) {
            console.error('LibreOffice conversion failed:', stderr || error.message);
            return reject(new Error(failureMessage));
          }
          resolve(stdout);
        });
      });

      const outputBuffer = await fs.readFile(expectedOutputPath);
      const encodedFilename = encodeURIComponent(`${baseName}-converted.${format}`);

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${encodedFilename}"`);
      return res.send(outputBuffer);
    } catch (err) {
      console.error(`${logLabel} error:`, err);
      return res.status(500).json({ error: 'Terjadi kesalahan saat memproses konversi dokumen' });
    } finally {
      activeConversions = Math.max(0, activeConversions - 1);
      if (tempDir) {
        try {
          await fs.rm(tempDir, { recursive: true, force: true });
        } catch {
          // Ignore cleanup error
        }
      }
    }
  };
}

app.post(
  '/api/convert/word-to-pdf',
  upload.single('file'),
  createConversionHandler({
    ext: '.docx',
    defaultName: 'document.docx',
    extError: 'Format berkas harus berupa .docx',
    validateBuffer: isValidDocxBuffer,
    invalidBufferError: 'Format berkas rusak atau signature bukan dokumen DOCX yang valid',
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

app.use((err, _req, res, _next) => {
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
  app.listen(PORT, () => {
    console.log(`Andesa PDF Backend running on http://localhost:${PORT}`);
  });
}

export { app };
