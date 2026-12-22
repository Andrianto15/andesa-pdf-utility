import { PDFDocument, degrees } from 'pdf-lib';
import { readFileAsArrayBuffer } from '../utils/format';

export type PageRotation = 0 | 90 | 180 | 270;

export interface PageOperation {
  pageIndex: number;
  rotation: PageRotation;
}

export async function organizePdfPages(
  file: File,
  operations: PageOperation[],
  onProgress?: (current: number, total: number) => void
): Promise<Blob> {
  if (!operations || operations.length === 0) {
    throw new Error('Pilih minimal 1 halaman yang tersisa untuk disimpan');
  }

  const buffer = await readFileAsArrayBuffer(file);
  const srcDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();

  for (const op of operations) {
    if (op.pageIndex < 0 || op.pageIndex >= totalPages) {
      throw new Error(`Indeks halaman (${op.pageIndex + 1}) di luar batas dokumen`);
    }
  }

  const outDoc = await PDFDocument.create();
  const totalOps = operations.length;

  for (let i = 0; i < totalOps; i++) {
    onProgress?.(i + 1, totalOps);
    const op = operations[i];
    const [copiedPage] = await outDoc.copyPages(srcDoc, [op.pageIndex]);
    const currentAngle = copiedPage.getRotation().angle;
    const nextAngle = (currentAngle + op.rotation) % 360;
    copiedPage.setRotation(degrees(nextAngle));
    outDoc.addPage(copiedPage);
  }

  const pdfBytes = await outDoc.save();
  return new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
}
