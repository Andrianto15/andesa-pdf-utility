import http from 'node:http';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { mergePdfs } from '../src/tools/merge';
import { splitPdf } from '../src/tools/split';
import { convertImagesToPdf } from '../src/tools/jpgToPdf';
import { compressPdf } from '../src/tools/compress';
import { convertPdfToWordClient } from '../src/tools/pdfToWord';
import { applySignatureToPdf } from '../src/tools/sign';
import { createRateLimiter, getClientIp } from '../server/src/feedback.js';
import { app } from '../server/src/index.js';
import type { UploadedFileItem } from '../src/types';

// PNG 1x1 transparan valid
const ONE_PX_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

async function createSamplePdfFile(pageCount = 1, name = 'sample.pdf'): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([400, 600]);
    page.drawText(`Halaman ${i + 1}`, { x: 40, y: 500, size: 16 });
  }
  const bytes = await doc.save();
  return new File([bytes], name, { type: 'application/pdf' });
}

function makeFileItem(file: File, id = 'f-1'): UploadedFileItem {
  return { id, file, sizeFormatted: `${file.size} Bytes` };
}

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

describe('Audit Fixes & Missing Core Tool Tests', () => {
  describe('mergePdfs', () => {
    test('should merge 2 PDFs and preserve total page count', async () => {
      const f1 = await createSamplePdfFile(2, 'a.pdf');
      const f2 = await createSamplePdfFile(3, 'b.pdf');
      const merged = await mergePdfs([makeFileItem(f1, '1'), makeFileItem(f2, '2')]);
      const outDoc = await PDFDocument.load(await merged.arrayBuffer());
      expect(outDoc.getPageCount()).toBe(5);
    });

    test('should reject when fewer than 2 files are provided', async () => {
      const f1 = await createSamplePdfFile(1, 'only.pdf');
      await expect(mergePdfs([makeFileItem(f1)])).rejects.toThrow(
        'Minimal butuh 2 file PDF untuk digabungkan'
      );
    });
  });

  describe('splitPdf', () => {
    test('should extract selected pages in single mode', async () => {
      const src = await createSamplePdfFile(4, 'book.pdf');
      const res = await splitPdf(src, [1, 3], 'single');
      expect(res.filename).toBe('book-extracted.pdf');
      const outDoc = await PDFDocument.load(await res.blob.arrayBuffer());
      expect(outDoc.getPageCount()).toBe(2);
    });

    test('should extract selected pages into a ZIP in zip mode', async () => {
      const src = await createSamplePdfFile(3, 'slides.pdf');
      const res = await splitPdf(src, [0, 2], 'zip');
      expect(res.filename).toBe('slides-split-pages.zip');
      const zip = await JSZip.loadAsync(await res.blob.arrayBuffer());
      const names = Object.keys(zip.files).sort();
      expect(names).toEqual(['slides-page-1.pdf', 'slides-page-3.pdf']);
    });
  });

  describe('convertImagesToPdf', () => {
    test('should convert PNG image into a valid PDF page', async () => {
      const pngBytes = Buffer.from(ONE_PX_PNG_BASE64, 'base64');
      const pngFile = new File([pngBytes], 'pixel.png', { type: 'image/png' });
      const blob = await convertImagesToPdf([makeFileItem(pngFile)], {
        pageSize: 'a4',
        orientation: 'auto',
        margin: 0,
      });
      const outDoc = await PDFDocument.load(await blob.arrayBuffer());
      expect(outDoc.getPageCount()).toBe(1);
    });

    test('should throw when image list is empty', async () => {
      await expect(
        convertImagesToPdf([], { pageSize: 'a4', orientation: 'auto', margin: 0 })
      ).rejects.toThrow('Pilih minimal 1 gambar');
    });
  });

  describe('compressPdf original fallback safety', () => {
    test('should return original file object with full size when keptOriginal is true', async () => {
      const base = await createSamplePdfFile(1, 'optimal.pdf');
      const doc = await PDFDocument.load(await base.arrayBuffer());
      const optimalBytes = await doc.save({ useObjectStreams: true });
      const optimalFile = new File([optimalBytes], 'optimal.pdf', { type: 'application/pdf' });

      const result = await compressPdf(optimalFile, { level: 'lossless' });
      expect(result.keptOriginal).toBe(true);
      expect(result.blob.size).toBe(optimalFile.size);
      expect(result.blob.size).toBeGreaterThan(0);
    });
  });

  describe('convertPdfToWordClient edge cases', () => {
    test('should not crash on TextMarkedContent items without transform and preserve first-line heading', async () => {
      const doc = await PDFDocument.create();
      const page = doc.addPage([400, 600]);
      page.drawText('JUDUL UTAMA', { x: 40, y: 550, size: 22 });
      page.drawText('Isi paragraf pertama dokumen.', { x: 40, y: 500, size: 11 });
      const bytes = await doc.save();
      const pdfFile = new File([bytes], 'heading.pdf', { type: 'application/pdf' });

      const blob = await convertPdfToWordClient(pdfFile);
      expect(blob.size).toBeGreaterThan(0);

      const zip = await JSZip.loadAsync(await blob.arrayBuffer());
      const xml = await zip.file('word/document.xml')!.async('string');
      expect(xml).toContain('JUDUL UTAMA');
      expect(xml).toContain('Isi paragraf pertama dokumen.');
      expect(xml).toContain('Heading2');
    });
  });

  describe('applySignatureToPdf multi-placement cache', () => {
    test('should reuse embedded image for repeated signatureDataUrl across pages', async () => {
      const src = await createSamplePdfFile(2, 'contract.pdf');
      const sigUrl = `data:image/png;base64,${ONE_PX_PNG_BASE64}`;
      const signed = await applySignatureToPdf(src, [
        {
          pageIndex: 0,
          normX: 0.1,
          normY: 0.7,
          normWidth: 0.2,
          normHeight: 0.1,
          signatureDataUrl: sigUrl,
        },
        {
          pageIndex: 1,
          normX: 0.1,
          normY: 0.7,
          normWidth: 0.2,
          normHeight: 0.1,
          signatureDataUrl: sigUrl,
        },
      ]);
      const outDoc = await PDFDocument.load(await signed.arrayBuffer());
      expect(outDoc.getPageCount()).toBe(2);
    });
  });

  describe('Backend feedback hardening', () => {
    test('getClientIp should ignore spoofed x-forwarded-for header', () => {
      const req = {
        headers: { 'x-forwarded-for': '9.9.9.9' },
        ip: '203.0.113.10',
      };
      expect(getClientIp(req)).toBe('203.0.113.10');
    });

    test('createRateLimiter should prune expired keys when map grows', () => {
      const limiter = createRateLimiter({ windowMs: 1000, maxRequests: 2 });
      const baseTime = 1_000_000;
      for (let i = 0; i < 105; i++) {
        limiter.check(`10.0.0.${i}`, baseTime);
      }
      expect(limiter.size()).toBe(105);

      limiter.check('10.0.1.1', baseTime + 5000);
      expect(limiter.size()).toBe(1);
    });
  });

  describe('Backend Express routes', () => {
    test('POST /api/feedback rejects JSON body larger than 16kb with 413', async () => {
      await withServer(async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: 'bug',
            message: 'a'.repeat(20_000),
          }),
        });
        expect(res.status).toBe(413);
      });
    });

    test('POST /api/convert/word-to-pdf validates missing file, extension, and magic bytes', async () => {
      await withServer(async (baseUrl) => {
        const noFile = await fetch(`${baseUrl}/api/convert/word-to-pdf`, { method: 'POST' });
        expect(noFile.status).toBe(400);

        const wrongExtForm = new FormData();
        wrongExtForm.append('file', new File(['hello'], 'notes.txt', { type: 'text/plain' }));
        const wrongExt = await fetch(`${baseUrl}/api/convert/word-to-pdf`, {
          method: 'POST',
          body: wrongExtForm,
        });
        expect(wrongExt.status).toBe(400);

        const fakeDocxForm = new FormData();
        fakeDocxForm.append(
          'file',
          new File(['not-a-zip'], 'fake.docx', {
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          })
        );
        const fakeDocx = await fetch(`${baseUrl}/api/convert/word-to-pdf`, {
          method: 'POST',
          body: fakeDocxForm,
        });
        expect(fakeDocx.status).toBe(400);
      });
    });

    test('POST /api/convert/pdf-to-word validates missing file, extension, and magic bytes', async () => {
      await withServer(async (baseUrl) => {
        const noFile = await fetch(`${baseUrl}/api/convert/pdf-to-word`, { method: 'POST' });
        expect(noFile.status).toBe(400);

        const wrongExtForm = new FormData();
        wrongExtForm.append('file', new File(['hello'], 'notes.txt', { type: 'text/plain' }));
        const wrongExt = await fetch(`${baseUrl}/api/convert/pdf-to-word`, {
          method: 'POST',
          body: wrongExtForm,
        });
        expect(wrongExt.status).toBe(400);

        const fakePdfForm = new FormData();
        fakePdfForm.append('file', new File(['<html></html>'], 'fake.pdf', { type: 'application/pdf' }));
        const fakePdf = await fetch(`${baseUrl}/api/convert/pdf-to-word`, {
          method: 'POST',
          body: fakePdfForm,
        });
        expect(fakePdf.status).toBe(400);
      });
    });
  });
});
