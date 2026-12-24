import { PDFDocument } from 'pdf-lib';
import { parseToolIdFromHash, formatToolHash } from '../src/utils/router';
import { organizePdfPages } from '../src/tools/organize';
import { applySignatureToPdf } from '../src/tools/sign';
import { renderToolWorkspace } from '../src/components/toolWorkspace';
import { TOOLS_LIST } from '../src/tools';
import type { UploadedFileItem } from '../src/types';

// 1x1 PNG transparent pixel
const SAMPLE_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

// 1x1 JPEG pixel
const SAMPLE_JPEG_DATA_URL =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';

async function createSamplePdfFile(pageCount = 3, name = 'sample.pdf'): Promise<File> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([400 + i * 20, 600]);
    page.drawText(`Halaman ${i + 1}`, { x: 40, y: 500, size: 16 });
  }
  const bytes = await doc.save();
  return new File([bytes], name, { type: 'application/pdf' });
}

describe('Core UX Upgrade #2', () => {
  describe('Hash routing helpers', () => {
    test('parseToolIdFromHash resolves valid tool hashes and rejects invalid ones', () => {
      expect(parseToolIdFromHash('#/merge')).toBe('merge');
      expect(parseToolIdFromHash('#organize')).toBe('organize');
      expect(parseToolIdFromHash('#/pdf-to-image')).toBe('pdf-to-image');
      expect(parseToolIdFromHash('#/')).toBeNull();
      expect(parseToolIdFromHash('')).toBeNull();
      expect(parseToolIdFromHash('#/unknown-tool')).toBeNull();
    });

    test('formatToolHash formats tool id or home hash', () => {
      expect(formatToolHash('merge')).toBe('#/merge');
      expect(formatToolHash('organize')).toBe('#/organize');
      expect(formatToolHash(null)).toBe('#/');
    });
  });

  describe('organizePdfPages', () => {
    test('reorders, rotates, and deletes pages accurately', async () => {
      const file = await createSamplePdfFile(3, 'doc.pdf');
      const progress: Array<[number, number]> = [];
      const blob = await organizePdfPages(
        file,
        [
          { pageIndex: 2, rotation: 90 },
          { pageIndex: 0, rotation: 180 },
        ],
        (current, total) => progress.push([current, total])
      );

      expect(blob.type).toBe('application/pdf');
      const outDoc = await PDFDocument.load(await blob.arrayBuffer());
      expect(outDoc.getPageCount()).toBe(2);
      expect(outDoc.getPage(0).getWidth()).toBe(440);
      expect(outDoc.getPage(0).getRotation().angle).toBe(90);
      expect(outDoc.getPage(1).getWidth()).toBe(400);
      expect(outDoc.getPage(1).getRotation().angle).toBe(180);
      expect(progress).toEqual([
        [1, 2],
        [2, 2],
      ]);
    });

    test('rejects empty operations list', async () => {
      const file = await createSamplePdfFile(2);
      await expect(organizePdfPages(file, [])).rejects.toThrow(
        'Pilih minimal 1 halaman yang tersisa untuk disimpan'
      );
    });

    test('rejects out-of-range page index', async () => {
      const file = await createSamplePdfFile(2);
      await expect(
        organizePdfPages(file, [{ pageIndex: 5, rotation: 0 }])
      ).rejects.toThrow('Indeks halaman (6) di luar batas dokumen');
    });
  });

  describe('applySignatureToPdf multi-placement & JPEG support', () => {
    test('applies multiple signatures across different pages including PNG and JPEG', async () => {
      const file = await createSamplePdfFile(2, 'kontrak.pdf');
      const blob = await applySignatureToPdf(file, [
        {
          pageIndex: 0,
          normX: 0.1,
          normY: 0.7,
          normWidth: 0.25,
          normHeight: 0.1,
          signatureDataUrl: SAMPLE_PNG_DATA_URL,
        },
        {
          pageIndex: 1,
          normX: 0.5,
          normY: 0.75,
          normWidth: 0.25,
          normHeight: 0.1,
          signatureDataUrl: SAMPLE_JPEG_DATA_URL,
        },
      ]);

      expect(blob.type).toBe('application/pdf');
      const outDoc = await PDFDocument.load(await blob.arrayBuffer());
      expect(outDoc.getPageCount()).toBe(2);
    });
  });

  describe('Workspace UI for Organize, Multi-Sign, and Engine Status', () => {
    const maliciousItem: UploadedFileItem = {
      id: 'ux-1',
      file: new File(['dummy'], '<img src=x onerror=alert(1)>.pdf', { type: 'application/pdf' }),
      sizeFormatted: '42 KB',
      pageCount: 3,
    };

    test('organize workspace escapes filenames and renders reset & grid containers', () => {
      const tool = TOOLS_LIST.find((t) => t.id === 'organize')!;
      const html = renderToolWorkspace(tool, [maliciousItem], false, '', 0, null);

      expect(html).not.toContain('<img src=x onerror=alert(1)>.pdf');
      expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;.pdf');
      expect(html).toContain('id="btn-organize-reset"');
      expect(html).toContain('id="organize-thumbnails-grid"');
      expect(html).toContain('min-h-[44px]');
      expect(html).not.toContain('text-slate-400');
    });

    test('sign workspace renders multi-placement controls and accepts PNG/JPG', () => {
      const tool = TOOLS_LIST.find((t) => t.id === 'sign')!;
      const html = renderToolWorkspace(tool, [maliciousItem], false, '', 0, null);

      expect(html).toContain('id="btn-add-sign-placement"');
      expect(html).toContain('id="sign-placements-list"');
      expect(html).toContain('accept="image/png,image/jpeg"');
      expect(html).toContain('Unggah PNG / JPG');
      expect(html).not.toContain('text-slate-400');
    });

    test('word-to-pdf and pdf-to-word workspaces render live engine status indicator', () => {
      const w2p = TOOLS_LIST.find((t) => t.id === 'word-to-pdf')!;
      const p2w = TOOLS_LIST.find((t) => t.id === 'pdf-to-word')!;

      for (const tool of [w2p, p2w]) {
        const html = renderToolWorkspace(tool, [maliciousItem], false, '', 0, null);
        expect(html).toContain('id="conversion-engine-status"');
        expect(html).toContain('role="status"');
        expect(html).toContain('aria-live="polite"');
        expect(html).toContain('Memeriksa status engine konversi...');
        expect(html).not.toContain('text-slate-400');
      }
    });
  });
});
