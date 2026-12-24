import type { AppState } from './types';
import { showToast } from '../utils/format';
import { mergePdfs } from '../tools/merge';
import { splitPdf } from '../tools/split';
import { convertImagesToPdf } from '../tools/jpgToPdf';
import { applySignatureToPdf, type SignaturePlacement } from '../tools/sign';
import { convertPdfToMarkdown } from '../tools/pdfToMarkdown';
import { compressPdf } from '../tools/compress';
import { convertWordToPdf } from '../tools/wordToPdf';
import { convertPdfToWord } from '../tools/pdfToWord';
import { convertPdfToImages } from '../tools/pdfToImage';
import { applyWatermarkAndPageNumbers } from '../tools/watermark';
import { organizePdfPages } from '../tools/organize';

export async function executeToolAction(state: AppState, renderApp: () => void): Promise<void> {
  const tool = state.currentTool;
  if (!tool || state.files.length === 0) return;

  state.isProcessing = true;
  state.progressPercent = 10;
  state.progressText = 'Menyiapkan berkas...';
  renderApp();

  const updateProgress = (current: number, total: number) => {
    state.progressPercent = Math.min(95, Math.round((current / total) * 90) + 10);
    state.progressText = `Memproses halaman/bagian ${current} dari ${total}...`;

    const textEl = document.getElementById('progress-text');
    const percentEl = document.getElementById('progress-percent');
    const fillEl = document.getElementById('progress-bar-fill');

    if (textEl && percentEl && fillEl) {
      textEl.textContent = state.progressText;
      percentEl.textContent = `${state.progressPercent}%`;
      fillEl.style.width = `${state.progressPercent}%`;
      fillEl.parentElement?.setAttribute('aria-valuenow', String(state.progressPercent));
    } else {
      renderApp();
    }
  };

  try {
    const primaryFile = state.files[0].file;
    const baseName = primaryFile.name.replace(/\.[^/.]+$/, '');

    switch (tool.id) {
      case 'merge': {
        const blob = await mergePdfs(state.files, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `andesa-pdf-gabungan-${Date.now()}.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'split': {
        const selected = Array.from(state.splitSelectedPages).sort((a, b) => a - b);
        if (selected.length === 0) {
          throw new Error('Pilih minimal 1 halaman untuk diekstrak');
        }
        const { blob, filename } = await splitPdf(primaryFile, selected, state.splitMode, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = { filename, newSize: blob.size };
        break;
      }

      case 'organize': {
        const blob = await organizePdfPages(primaryFile, state.organizePages, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}-diatur.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'compress': {
        const res = await compressPdf(primaryFile, { level: state.compressLevel }, updateProgress);
        state.resultBlob = res.blob;
        state.resultDetails = {
          filename: `${baseName}-terkompresi.pdf`,
          originalSize: res.originalSize,
          newSize: res.newSize,
          keptOriginal: res.keptOriginal,
        };
        break;
      }

      case 'pdf-to-image': {
        const res = await convertPdfToImages(primaryFile, state.pdfToImageOptions, updateProgress);
        state.resultBlob = res.blob;
        state.resultDetails = {
          filename: res.filename,
          newSize: res.blob.size,
          pageCount: res.pageCount,
        };
        break;
      }

      case 'watermark': {
        const blob = await applyWatermarkAndPageNumbers(primaryFile, state.watermarkOptions, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}-watermark.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'jpg-to-pdf': {
        const blob = await convertImagesToPdf(state.files, state.jpgOptions, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `andesa-pdf-gambar-${Date.now()}.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'sign': {
        let placements: SignaturePlacement[] = [];
        if (state.signPlacements.length > 0) {
          placements = state.signPlacements;
        } else if (state.signatureDataUrl) {
          placements = [
            {
              pageIndex: state.signTargetPage,
              normX: state.signBoxNorm.x,
              normY: state.signBoxNorm.y,
              normWidth: state.signBoxNorm.w,
              normHeight: state.signBoxNorm.h,
              signatureDataUrl: state.signatureDataUrl,
            },
          ];
        } else {
          throw new Error('Silakan goreskan tanda tangan atau upload file PNG / JPG terlebih dahulu');
        }
        const blob = await applySignatureToPdf(primaryFile, placements);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}-tertandatangani.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'pdf-to-markdown': {
        const { markdown, pageCount, wordCount, charCount } = await convertPdfToMarkdown(
          primaryFile,
          updateProgress,
          state.markdownOptions
        );
        const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}.md`,
          markdownText: markdown,
          newSize: blob.size,
          pageCount,
          wordCount,
          charCount,
        };
        break;
      }

      case 'word-to-pdf': {
        const blob = await convertWordToPdf(primaryFile, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}-converted.pdf`,
          newSize: blob.size,
        };
        break;
      }

      case 'pdf-to-word': {
        const blob = await convertPdfToWord(primaryFile, updateProgress);
        state.resultBlob = blob;
        state.resultDetails = {
          filename: `${baseName}-converted.docx`,
          newSize: blob.size,
        };
        break;
      }
    }

    state.progressPercent = 100;
    state.progressText = 'Selesai!';
    showToast('Proses selesai dengan sukses!', 'success');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses dokumen';
    showToast(msg, 'error');
  } finally {
    state.isProcessing = false;
    renderApp();
  }
}
