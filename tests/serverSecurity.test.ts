import fs from 'fs';
import http from 'node:http';
import os from 'node:os';
import path from 'path';
import JSZip from 'jszip';
import {
  app,
  isValidDocxBuffer,
  isValidPdfBuffer,
  getAllowedCorsOrigins,
  buildLibreOfficeArgs,
  buildSafeLibreOfficeEnv,
  prepareSafeLibreOfficeProfile,
  inspectZipBufferLimits,
  createRateLimitMiddleware,
  resetConversionRateLimiter,
  getActiveConversions,
} from '../server/src/index.js';
import { createRateLimiter } from '../server/src/feedback.js';

function withServer<T>(fn: (baseUrl: string) => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', async () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close();
        return reject(new Error('Failed to bind ephemeral port'));
      }
      const baseUrl = `http://127.0.0.1:${addr.port}`;
      try {
        const result = await fn(baseUrl);
        server.close(() => resolve(result));
      } catch (err) {
        server.close(() => reject(err));
      }
    });
  });
}

describe('Server Security Hardening & Isolation (Phase 2)', () => {
  const rootDir = process.cwd();

  beforeEach(() => {
    resetConversionRateLimiter();
  });

  afterEach(() => {
    resetConversionRateLimiter();
  });

  describe('File Signature / Magic Bytes Validation', () => {
    test('isValidDocxBuffer should validate ZIP PK headers and reject invalid buffers', () => {
      // Valid PK\x03\x04
      const validDocx = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
      expect(isValidDocxBuffer(validDocx)).toBe(true);

      // Invalid text/script buffer disguised as docx
      const fakeDocx = Buffer.from('<?xml version="1.0"?>');
      expect(isValidDocxBuffer(fakeDocx)).toBe(false);

      // Empty or truncated buffer
      expect(isValidDocxBuffer(Buffer.from([]))).toBe(false);
      expect(isValidDocxBuffer(null as unknown as Buffer)).toBe(false);
    });

    test('isValidPdfBuffer should validate %PDF headers and reject invalid buffers', () => {
      // Valid %PDF-
      const validPdf = Buffer.from('%PDF-1.7\n%...');
      expect(isValidPdfBuffer(validPdf)).toBe(true);

      // Invalid HTML or executable buffer disguised as pdf
      const fakePdf = Buffer.from('<html onload="alert(1)">');
      expect(isValidPdfBuffer(fakePdf)).toBe(false);

      // Empty or truncated buffer
      expect(isValidPdfBuffer(Buffer.from([]))).toBe(false);
      expect(isValidPdfBuffer(null as unknown as Buffer)).toBe(false);
    });
  });

  describe('LibreOffice Execution Isolation & Hardening Flags', () => {
    test('buildLibreOfficeArgs should isolate UserInstallation to temp directory and include safety flags', () => {
      const tempDir = '/tmp/andesa-pdf-test123';
      const inputPath = '/tmp/andesa-pdf-test123/input.docx';
      const args = buildLibreOfficeArgs({ tempDir, inputPath, format: 'pdf' });

      // Profile isolation
      expect(args.some((arg: string) => arg.startsWith('-env:UserInstallation='))).toBe(true);
      expect(args.some((arg: string) => arg.includes('/tmp/andesa-pdf-test123/user_profile'))).toBe(true);

      // Hardening safety flags
      expect(args).toContain('--headless');
      expect(args).toContain('--norestore');
      expect(args).toContain('--nofirststartwizard');
      expect(args).toContain('--nologo');
      expect(args).toContain('--nodefault');
      expect(args).toContain('--convert-to');
      expect(args).toContain('pdf');
      expect(args).toContain(inputPath);
    });

    test('buildLibreOfficeArgs should include infilter option when converting pdf to docx', () => {
      const tempDir = '/tmp/andesa-pdf-test456';
      const inputPath = '/tmp/andesa-pdf-test456/input.pdf';
      const args = buildLibreOfficeArgs({
        tempDir,
        inputPath,
        format: 'docx',
        inFilter: 'writer_pdf_import',
      });

      expect(args).toContain('--infilter=writer_pdf_import');
      expect(args).toContain('--convert-to');
      expect(args).toContain('docx');
    });

    test('buildSafeLibreOfficeEnv should strip secrets and keep minimal runtime variables', () => {
      const tempDir = '/tmp/andesa-safe-env';
      const env = buildSafeLibreOfficeEnv(tempDir, {
        PATH: '/usr/bin:/bin',
        LANG: 'id_ID.UTF-8',
        SMTP_PASS: 'super-secret',
        SMTP_USER: 'bot@example.com',
        FEEDBACK_TO_EMAIL: 'owner@example.com',
      });

      expect(env.PATH).toBe('/usr/bin:/bin');
      expect(env.HOME).toBe(tempDir);
      expect(env.TMPDIR).toBe(tempDir);
      expect(env.LANG).toBe('id_ID.UTF-8');
      expect(env.SMTP_PASS).toBeUndefined();
      expect(env.SMTP_USER).toBeUndefined();
      expect(env.FEEDBACK_TO_EMAIL).toBeUndefined();
    });
  });

  describe('Rate Limiter Cap & ZIP Bomb Protection', () => {
    test('createRateLimiter should enforce maxEntries cap under multi-IP flood', () => {
      const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 5, maxEntries: 3 });
      const now = 1_000_000;

      limiter.check('10.0.0.1', now);
      limiter.check('10.0.0.2', now + 1);
      limiter.check('10.0.0.3', now + 2);
      limiter.check('10.0.0.4', now + 3);
      limiter.check('10.0.0.5', now + 4);

      expect(limiter.size()).toBeLessThanOrEqual(3);
    });

    test('inspectZipBufferLimits should accept valid DOCX zip and reject oversized entry count or bytes', async () => {
      const zip = new JSZip();
      zip.file('word/document.xml', '<w:document>halo dunia</w:document>');
      zip.file('[Content_Types].xml', '<Types></Types>');
      const validBuf = await zip.generateAsync({ type: 'nodebuffer' });

      expect(inspectZipBufferLimits(validBuf)).toEqual({ ok: true });
      expect(inspectZipBufferLimits(validBuf, { maxEntries: 1, maxUncompressedBytes: 1024 }).ok).toBe(false);
      expect(inspectZipBufferLimits(validBuf, { maxEntries: 10, maxUncompressedBytes: 10 }).ok).toBe(false);
    });

    test('inspectZipBufferLimits should fail-closed on missing EOCD, truncated CD, and spoofed uncompressed size', async () => {
      expect(inspectZipBufferLimits(Buffer.from('PK\x03\x04short')).ok).toBe(false);
      expect(inspectZipBufferLimits(Buffer.alloc(64, 0x41)).ok).toBe(false);

      const zip = new JSZip();
      zip.file('word/document.xml', '<w:document>' + 'A'.repeat(2000) + '</w:document>');
      const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });

      // Truncate Central Directory by claiming more entries in EOCD
      const eocdPos = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
      const truncatedCd = Buffer.from(buf);
      truncatedCd.writeUInt16LE(5, eocdPos + 10);
      expect(inspectZipBufferLimits(truncatedCd).ok).toBe(false);

      // Spoof uncompressedSize in Central Directory to 10 bytes while actual inflated size is >2000 bytes
      const cdOffset = buf.readUInt32LE(eocdPos + 16);
      const spoofed = Buffer.from(buf);
      spoofed.writeUInt32LE(10, cdOffset + 24);
      expect(inspectZipBufferLimits(spoofed, { maxEntries: 10, maxUncompressedBytes: 500 }).ok).toBe(false);
    });

    test('inspectZipBufferLimits should reject external relationships, dangerous XML, and VBA macros', async () => {
      const extRelZip = new JSZip();
      extRelZip.file(
        'word/_rels/document.xml.rels',
        '<Relationships><Relationship Id="rId1" Target="http://169.254.169.254/latest/meta-data/" TargetMode="External"/></Relationships>'
      );
      expect(inspectZipBufferLimits(await extRelZip.generateAsync({ type: 'nodebuffer' })).ok).toBe(false);

      const altChunkZip = new JSZip();
      altChunkZip.file('word/document.xml', '<w:document><w:altChunk r:id="rId1"/></w:document>');
      expect(inspectZipBufferLimits(await altChunkZip.generateAsync({ type: 'nodebuffer' })).ok).toBe(false);

      const includeZip = new JSZip();
      includeZip.file('word/document.xml', '<w:document><w:instrText>INCLUDEPICTURE "file:///etc/passwd"</w:instrText></w:document>');
      expect(inspectZipBufferLimits(await includeZip.generateAsync({ type: 'nodebuffer' })).ok).toBe(false);

      const macroZip = new JSZip();
      macroZip.file('word/vbaProject.bin', Buffer.from([1, 2, 3, 4]));
      expect(inspectZipBufferLimits(await macroZip.generateAsync({ type: 'nodebuffer' })).ok).toBe(false);
    });

    test('prepareSafeLibreOfficeProfile should disable macros and external link updates', async () => {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'andesa-lo-prof-'));
      try {
        const regPath = await prepareSafeLibreOfficeProfile(tempDir);
        const xml = fs.readFileSync(regPath, 'utf8');
        expect(xml).toContain('MacroSecurityLevel');
        expect(xml).toContain('<value>3</value>');
        expect(xml).toContain('Link');
        expect(xml).toContain('<value>0</value>');
      } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    });

    test('createRateLimitMiddleware should respond with 429 and Retry-After when exceeded', () => {
      const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 1 });
      const middleware = createRateLimitMiddleware(limiter, 'Terlalu banyak permintaan.');
      const req = { ip: '192.0.2.1' };
      const headers: Record<string, string> = {};
      let statusCode = 200;
      let body: unknown = null;
      let nextCalled = 0;

      const res = {
        setHeader(k: string, v: string) {
          headers[k] = v;
        },
        status(code: number) {
          statusCode = code;
          return this;
        },
        json(payload: unknown) {
          body = payload;
          return this;
        },
      };

      middleware(req, res, () => {
        nextCalled++;
      });
      expect(nextCalled).toBe(1);

      middleware(req, res, () => {
        nextCalled++;
      });
      expect(nextCalled).toBe(1);
      expect(statusCode).toBe(429);
      expect(headers['Retry-After']).toBeDefined();
      expect((body as { error: string }).error).toBe('Terlalu banyak permintaan.');
    });
  });

  describe('HTTP Security Headers & Slot Cleanup', () => {
    test('server responses should include security headers, hide x-powered-by, and omit libreofficePath', async () => {
      await withServer(async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/health`, {
          headers: { Origin: 'http://localhost:5173' },
        });
        expect(res.headers.get('x-content-type-options')).toBe('nosniff');
        expect(res.headers.get('x-frame-options')).toBe('DENY');
        expect(res.headers.get('referrer-policy')).toBe('no-referrer');
        expect(res.headers.get('x-powered-by')).toBeNull();
        expect(res.headers.get('access-control-allow-credentials')).toBeNull();
        const body = (await res.json()) as Record<string, unknown>;
        expect(body.libreofficePath).toBeUndefined();
      });
    });

    test('server/package.json should pin multer to v2.x', () => {
      const pkgPath = path.resolve(rootDir, 'server/package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
        dependencies: Record<string, string>;
      };
      expect(pkg.dependencies.multer).toMatch(/^\^?2\./);
    });

    test('activeConversions slot should return to 0 after invalid conversion request', async () => {
      await withServer(async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/convert/word-to-pdf`, { method: 'POST' });
        expect(res.status).toBe(400);
      });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(getActiveConversions()).toBe(0);
    });
  });

  describe('CORS Origin Whitelisting', () => {
    test('getAllowedCorsOrigins should use standard localhost origins by default', () => {
      const origins = getAllowedCorsOrigins(undefined);
      expect(origins).toContain('http://localhost:5173');
      expect(origins).toContain('http://localhost:3000');
      expect(origins).not.toContain('*');
    });

    test('getAllowedCorsOrigins should parse comma-separated custom origins', () => {
      const origins = getAllowedCorsOrigins('https://andesa.id, https://pdf.andesa.id');
      expect(origins).toEqual(['https://andesa.id', 'https://pdf.andesa.id']);
    });
  });

  describe('Container & Static Hardening Configuration', () => {
    test('server/Dockerfile should run as non-root user node', () => {
      const dockerfilePath = path.resolve(rootDir, 'server/Dockerfile');
      const dockerfileContent = fs.readFileSync(dockerfilePath, 'utf8');

      expect(dockerfileContent).toContain('USER node');
      expect(dockerfileContent).toContain('chown -R node:node /app');
    });

    test('server/src/index.js should use diskStorage and SIGKILL timeout protection', () => {
      const serverIndexPath = path.resolve(rootDir, 'server/src/index.js');
      const content = fs.readFileSync(serverIndexPath, 'utf8');

      expect(content).toContain('multer.diskStorage');
      expect(content).not.toContain('multer.memoryStorage');
      expect(content).toContain("killSignal: 'SIGKILL'");
    });

    test('docker-compose.yml should enforce read_only, cap_drop, no-new-privileges, tmpfs, and resource limits', () => {
      const composePath = path.resolve(rootDir, 'docker-compose.yml');
      const composeContent = fs.readFileSync(composePath, 'utf8');

      expect(composeContent).toContain('read_only: true');
      expect(composeContent).toContain('cap_drop:');
      expect(composeContent).toContain('no-new-privileges:true');
      expect(composeContent).toContain('tmpfs:');
      expect(composeContent).toContain('mem_limit:');
      expect(composeContent).toContain('pids_limit:');
    });
  });
});
