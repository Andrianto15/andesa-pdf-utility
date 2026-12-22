import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { readFileAsArrayBuffer } from '../utils/format';

export type WatermarkColor = 'gray' | 'red' | 'blue' | 'black';
export type PageNumberPosition = 'bottom-center' | 'bottom-right' | 'top-right';
export type PageNumberFormat = 'number' | 'of-total' | 'hal-of-total';

export interface WatermarkOptions {
  text: string;
  opacity: number;
  fontSize: number;
  rotation: number;
  color: WatermarkColor;
  addPageNumbers: boolean;
  pageNumberPosition: PageNumberPosition;
  pageNumberFormat: PageNumberFormat;
}

const COLOR_MAP: Record<WatermarkColor, ReturnType<typeof rgb>> = {
  gray: rgb(0.45, 0.45, 0.45),
  red: rgb(0.8, 0.15, 0.15),
  blue: rgb(0.15, 0.35, 0.75),
  black: rgb(0.1, 0.1, 0.1),
};

export async function applyWatermarkAndPageNumbers(
  file: File,
  options: WatermarkOptions,
  onProgress?: (current: number, total: number) => void
): Promise<Blob> {
  const trimmedText = (options.text || '').trim();
  if (!trimmedText && !options.addPageNumbers) {
    throw new Error('Isi teks watermark atau aktifkan nomor halaman terlebih dahulu');
  }

  const buffer = await readFileAsArrayBuffer(file);
  const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const pages = pdfDoc.getPages();
  const total = pages.length;
  const opacity = Math.max(0.05, Math.min(1, options.opacity));
  const color = COLOR_MAP[options.color] || COLOR_MAP.gray;
  const fontSize = Math.max(8, Math.min(140, options.fontSize || 48));
  const rotationRad = ((options.rotation || 0) * Math.PI) / 180;
  const margin = 24;
  const pageNumSize = 10;

  for (let i = 0; i < total; i++) {
    onProgress?.(i + 1, total);
    const page = pages[i];
    const { width, height } = page.getSize();

    if (trimmedText) {
      const textWidth = fontBold.widthOfTextAtSize(trimmedText, fontSize);
      const textHeight = fontSize * 0.7;
      const cos = Math.cos(rotationRad);
      const sin = Math.sin(rotationRad);
      const centerX = width / 2;
      const centerY = height / 2;
      const x = centerX - (textWidth / 2) * cos + (textHeight / 2) * sin;
      const y = centerY - (textWidth / 2) * sin - (textHeight / 2) * cos;

      page.drawText(trimmedText, {
        x,
        y,
        size: fontSize,
        font: fontBold,
        color,
        opacity,
        rotate: degrees(options.rotation || 0),
      });
    }

    if (options.addPageNumbers) {
      const num = i + 1;
      let label = `${num}`;
      if (options.pageNumberFormat === 'of-total') {
        label = `${num} / ${total}`;
      } else if (options.pageNumberFormat === 'hal-of-total') {
        label = `Hal. ${num} dari ${total}`;
      }

      const labelWidth = fontRegular.widthOfTextAtSize(label, pageNumSize);
      let x = (width - labelWidth) / 2;
      let y = margin;

      if (options.pageNumberPosition === 'bottom-right') {
        x = Math.max(margin, width - margin - labelWidth);
        y = margin;
      } else if (options.pageNumberPosition === 'top-right') {
        x = Math.max(margin, width - margin - labelWidth);
        y = Math.max(margin, height - margin - pageNumSize);
      }

      page.drawText(label, {
        x,
        y,
        size: pageNumSize,
        font: fontRegular,
        color: rgb(0.25, 0.25, 0.25),
      });
    }
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes as any], { type: 'application/pdf' });
}
