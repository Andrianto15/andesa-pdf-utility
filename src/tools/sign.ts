import { PDFDocument } from 'pdf-lib';
import { readFileAsArrayBuffer } from '../utils/format';

export interface SignaturePlacement {
  pageIndex: number; // 0-based
  normX: number; // 0 to 1 relative to page width
  normY: number; // 0 to 1 relative to page height from top
  normWidth: number; // 0 to 1
  normHeight: number; // 0 to 1
  signatureDataUrl: string; // PNG Data URL
}

export async function applySignatureToPdf(
  file: File,
  placements: SignaturePlacement[]
): Promise<Blob> {
  const buffer = await readFileAsArrayBuffer(file);
  const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  const totalPages = pdfDoc.getPageCount();
  const imageCache = new Map<string, Awaited<ReturnType<typeof pdfDoc.embedPng>>>();

  for (const placement of placements) {
    if (placement.pageIndex < 0 || placement.pageIndex >= totalPages) {
      throw new Error(`Indeks halaman tanda tangan (${placement.pageIndex + 1}) di luar batas dokumen`);
    }

    if (!placement.signatureDataUrl || !placement.signatureDataUrl.includes(',')) {
      throw new Error('Format data tanda tangan tidak valid');
    }

    const page = pdfDoc.getPage(placement.pageIndex);
    const pageWidth = page.getWidth();
    const pageHeight = page.getHeight();

    // Cache PDFImage agar tanda tangan yang sama tidak di-embed berulang kali
    let embeddedImage = imageCache.get(placement.signatureDataUrl);
    if (!embeddedImage) {
      const [header, base64Data] = placement.signatureDataUrl.split(',');
      const imageBytes = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
      const lowerHeader = header.toLowerCase();
      embeddedImage =
        lowerHeader.includes('image/jpeg') || lowerHeader.includes('image/jpg')
          ? await pdfDoc.embedJpg(imageBytes)
          : await pdfDoc.embedPng(imageBytes);
      imageCache.set(placement.signatureDataUrl, embeddedImage);
    }

    const pdfW = placement.normWidth * pageWidth;
    const pdfH = placement.normHeight * pageHeight;
    const pdfX = placement.normX * pageWidth;
    // PDF origin (0,0) is at bottom-left, web is top-left
    const pdfY = pageHeight - (placement.normY * pageHeight + pdfH);

    page.drawImage(embeddedImage, {
      x: pdfX,
      y: Math.max(0, pdfY),
      width: pdfW,
      height: pdfH,
    });
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes as any], { type: 'application/pdf' });
}
