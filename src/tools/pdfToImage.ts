import JSZip from 'jszip';
import { readFileAsArrayBuffer } from '../utils/format';
import { loadPdf, renderPageToCanvas } from '../utils/pdf';

export interface PdfToImageOptions {
  format: 'jpeg' | 'png';
  quality?: number;
  scale?: number;
}

export interface PdfToImageResult {
  blob: Blob;
  filename: string;
  pageCount: number;
}

export interface PdfToImageDeps {
  loadPdfFn?: typeof loadPdf;
  renderPageFn?: typeof renderPageToCanvas;
}

export async function convertPdfToImages(
  file: File,
  options: PdfToImageOptions,
  onProgress?: (current: number, total: number) => void,
  deps: PdfToImageDeps = {}
): Promise<PdfToImageResult> {
  const format = options.format || 'jpeg';
  const quality = options.quality ?? 0.9;
  const scale = options.scale ?? 2.0;
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = format === 'png' ? 'png' : 'jpg';

  const loadPdfFn = deps.loadPdfFn || loadPdf;
  const renderPageFn = deps.renderPageFn || renderPageToCanvas;

  const buffer = await readFileAsArrayBuffer(file);
  const pdfDoc = await loadPdfFn(buffer);
  const numPages = pdfDoc.numPages;

  if (!numPages || numPages < 1) {
    throw new Error('Dokumen PDF tidak memiliki halaman');
  }

  const baseName = file.name.replace(/\.[^/.]+$/, '');

  const renderPageBlob = async (pageNum: number): Promise<Blob> => {
    const { canvas } = await renderPageFn(pdfDoc, pageNum, scale);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error(`Gagal merender halaman ${pageNum} ke gambar`));
        },
        mimeType,
        format === 'jpeg' ? quality : undefined
      );
    });
  };

  if (numPages === 1) {
    onProgress?.(1, 1);
    const pageBlob = await renderPageBlob(1);
    return {
      blob: pageBlob,
      filename: `${baseName}-page-1.${ext}`,
      pageCount: 1,
    };
  }

  const zip = new JSZip();
  for (let i = 1; i <= numPages; i++) {
    onProgress?.(i, numPages);
    const pageBlob = await renderPageBlob(i);
    zip.file(`${baseName}-page-${i}.${ext}`, pageBlob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return {
    blob: zipBlob,
    filename: `${baseName}-images.zip`,
    pageCount: numPages,
  };
}
