import fs from 'fs';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import { compressPdf } from '../src/tools/compress';
import { applyWatermarkAndPageNumbers } from '../src/tools/watermark';
import { convertPdfToImages } from '../src/tools/pdfToImage';
import { renderToolWorkspace } from '../src/components/toolWorkspace';
import { TOOLS_LIST } from '../src/tools';
import type { UploadedFileItem } from '../src/types';

async function createSamplePdfFile(pageCount = 1, name = 'sample.pdf'): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([400, 600]);
    page.drawText(`Halaman ${i + 1}`, { x: 40, y: 500, size: 16 });
  }
  const bytes = await doc.save();
  return new File([bytes], name, { type: 'application/pdf' });
}

function createMockCanvas(label: string) {
  return {
    toBlob(callback: (blob: Blob | null) => void, mimeType?: string) {
      callback(new Blob([`mock-image-${label}`], { type: mimeType || 'image/jpeg' }));
    },
  } as unknown as HTMLCanvasElement;
}

describe('Quick Wins #1 Enhancements & New Tools', () => {
  const rootDir = process.cwd();

  describe('Offline PDF.js worker bundling & ObjectURL cleanup', () => {
    test('src/utils/pdf.ts bundles local pdf.worker.min.mjs without CDN and keeps isEvalSupported: false', () => {
      const content = fs.readFileSync(path.resolve(rootDir, 'src/utils/pdf.ts'), 'utf8');
      expect(content).toContain('pdfjs-dist/build/pdf.worker.min.mjs');
      expect(content).toContain('import.meta.url');
      expect(content).not.toContain('cdnjs.cloudflare.com');
      expect(content).toContain('isEvalSupported: false');
    });

    test('src/tools/jpgToPdf.ts revokes ObjectURL inside convertBlobToPngBuffer', () => {
      const content = fs.readFileSync(path.resolve(rootDir, 'src/tools/jpgToPdf.ts'), 'utf8');
      expect(content).toContain('const objectUrl = URL.createObjectURL(file)');
      expect(content).toContain('URL.revokeObjectURL(objectUrl)');
    });
  });

  describe('compressPdf lossless mode & size guard', () => {
    test('returns valid PDF in lossless mode and keeps original when output is not smaller', async () => {
      const file = await createSamplePdfFile(2, 'tiny.pdf');
      const result = await compressPdf(file, { level: 'lossless' });

      expect(result.blob.type).toBe('application/pdf');
      expect(result.originalSize).toBe(file.size);
      expect(result.newSize).toBeLessThanOrEqual(result.originalSize);
      if (result.keptOriginal) {
        expect(result.newSize).toBe(result.originalSize);
        expect(result.savingsPercent).toBe(0);
      }

      const outBytes = new Uint8Array(await result.blob.arrayBuffer());
      const outDoc = await PDFDocument.load(outBytes);
      expect(outDoc.getPageCount()).toBe(2);
    });

    test('keeps original file and marks keptOriginal true when compressed bytes >= original', async () => {
      const baseFile = await createSamplePdfFile(1, 'already-optimal.pdf');
      const baseDoc = await PDFDocument.load(await baseFile.arrayBuffer());
      const alreadyStreamed = await baseDoc.save({ useObjectStreams: true });
      const optimalFile = new File([alreadyStreamed], 'optimal.pdf', { type: 'application/pdf' });

      const result = await compressPdf(optimalFile, { level: 'lossless' });
      expect(result.keptOriginal).toBe(true);
      expect(result.newSize).toBe(optimalFile.size);
      expect(result.savingsPercent).toBe(0);
    });
  });

  describe('applyWatermarkAndPageNumbers', () => {
    test('throws error when both watermark text is empty and page numbers disabled', async () => {
      const file = await createSamplePdfFile(1);
      await expect(
        applyWatermarkAndPageNumbers(file, {
          text: '   ',
          opacity: 0.25,
          fontSize: 48,
          rotation: -45,
          color: 'gray',
          addPageNumbers: false,
          pageNumberPosition: 'bottom-center',
          pageNumberFormat: 'hal-of-total',
        })
      ).rejects.toThrow('Isi teks watermark atau aktifkan nomor halaman terlebih dahulu');
    });

    test('applies watermark text and page numbers while preserving page count', async () => {
      const file = await createSamplePdfFile(3, 'laporan.pdf');
      const blob = await applyWatermarkAndPageNumbers(file, {
        text: 'CONFIDENTIAL',
        opacity: 0.3,
        fontSize: 42,
        rotation: -45,
        color: 'red',
        addPageNumbers: true,
        pageNumberPosition: 'bottom-right',
        pageNumberFormat: 'hal-of-total',
      });

      expect(blob.type).toBe('application/pdf');
      const outDoc = await PDFDocument.load(await blob.arrayBuffer());
      expect(outDoc.getPageCount()).toBe(3);
    });

    test('supports page numbers only without watermark text', async () => {
      const file = await createSamplePdfFile(2, 'skripsi.pdf');
      const blob = await applyWatermarkAndPageNumbers(file, {
        text: '',
        opacity: 0.2,
        fontSize: 40,
        rotation: -45,
        color: 'gray',
        addPageNumbers: true,
        pageNumberPosition: 'top-right',
        pageNumberFormat: 'of-total',
      });

      const outDoc = await PDFDocument.load(await blob.arrayBuffer());
      expect(outDoc.getPageCount()).toBe(2);
    });
  });

  describe('convertPdfToImages', () => {
    test('returns single JPG/PNG blob when PDF has 1 page', async () => {
      const file = await createSamplePdfFile(1, 'nota.pdf');
      const resJpg = await convertPdfToImages(
        file,
        { format: 'jpeg', scale: 2, quality: 0.9 },
        undefined,
        {
          loadPdfFn: async () => ({ numPages: 1 }) as any,
          renderPageFn: async (_doc, page) => ({
            canvas: createMockCanvas(`${page}`),
            width: 800,
            height: 1200,
          }),
        }
      );

      expect(resJpg.filename).toBe('nota-page-1.jpg');
      expect(resJpg.pageCount).toBe(1);
      expect(resJpg.blob.type).toBe('image/jpeg');

      const resPng = await convertPdfToImages(
        file,
        { format: 'png', scale: 1.5 },
        undefined,
        {
          loadPdfFn: async () => ({ numPages: 1 }) as any,
          renderPageFn: async (_doc, page) => ({
            canvas: createMockCanvas(`${page}`),
            width: 600,
            height: 900,
          }),
        }
      );

      expect(resPng.filename).toBe('nota-page-1.png');
      expect(resPng.blob.type).toBe('image/png');
    });

    test('returns ZIP archive when PDF has multiple pages', async () => {
      const file = await createSamplePdfFile(3, 'presentasi.pdf');
      const progressCalls: Array<[number, number]> = [];
      const res = await convertPdfToImages(
        file,
        { format: 'png', scale: 2 },
        (current, total) => progressCalls.push([current, total]),
        {
          loadPdfFn: async () => ({ numPages: 3 }) as any,
          renderPageFn: async (_doc, page) => ({
            canvas: createMockCanvas(`${page}`),
            width: 800,
            height: 1200,
          }),
        }
      );

      expect(res.filename).toBe('presentasi-images.zip');
      expect(res.pageCount).toBe(3);
      expect(res.blob.size).toBeGreaterThan(0);
      expect(progressCalls).toEqual([
        [1, 3],
        [2, 3],
        [3, 3],
      ]);
    });
  });

  describe('Workspace UI, accessibility, and XSS escaping for new tools', () => {
    const maliciousItem: UploadedFileItem = {
      id: 'qw-1',
      file: new File(['dummy'], '<script>alert(1)</script>.pdf', { type: 'application/pdf' }),
      sizeFormatted: '20 KB',
      pageCount: 2,
    };

    test('pdf-to-image workspace escapes filename and follows select & touch-target rules', () => {
      const tool = TOOLS_LIST.find((t) => t.id === 'pdf-to-image')!;
      const html = renderToolWorkspace(tool, [maliciousItem], false, '', 0, null);

      expect(html).not.toContain('<script>alert(1)</script>.pdf');
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;.pdf');
      expect(html).toContain('for="pdf-img-format"');
      expect(html).toContain('for="pdf-img-scale"');
      expect(html).toContain('appearance-none');
      expect(html).toContain('min-h-[44px]');
      expect(html).not.toContain('text-slate-400');
    });

    test('watermark workspace escapes filename and follows select & touch-target rules', () => {
      const tool = TOOLS_LIST.find((t) => t.id === 'watermark')!;
      const html = renderToolWorkspace(tool, [maliciousItem], false, '', 0, null);

      expect(html).not.toContain('<script>alert(1)</script>.pdf');
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;.pdf');
      expect(html).toContain('for="wm-text"');
      expect(html).toContain('for="wm-color"');
      expect(html).toContain('for="wm-opacity"');
      expect(html).toContain('for="wm-page-pos"');
      expect(html).toContain('for="wm-page-format"');
      expect(html).toContain('appearance-none');
      expect(html).toContain('min-h-[44px]');
      expect(html).not.toContain('text-slate-400');
    });

    test('compress workspace includes lossless option and keptOriginal result notice', () => {
      const tool = TOOLS_LIST.find((t) => t.id === 'compress')!;
      const controlHtml = renderToolWorkspace(tool, [maliciousItem], false, '', 0, null);
      expect(controlHtml).toContain('value="lossless"');
      expect(controlHtml).toContain('Teks Tetap Utuh');

      const resultHtml = renderToolWorkspace(tool, [], false, '', 0, new Blob(['pdf']), {
        filename: 'doc.pdf',
        originalSize: 1000,
        newSize: 1000,
        keptOriginal: true,
      });
      expect(resultHtml).toContain('File asli dipertahankan');
    });
  });
});
