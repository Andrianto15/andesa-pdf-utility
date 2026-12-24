import type { LegalPageId, ToolCategory, ToolInfo, UploadedFileItem } from '../types';
import type { FeedbackModalState } from '../components/feedbackModal';
import type { CompressionLevel } from '../tools/compress';
import type { ImageToPdfOptions } from '../tools/jpgToPdf';
import type { PdfToImageOptions } from '../tools/pdfToImage';
import type { WatermarkOptions } from '../tools/watermark';
import type { PageOperation } from '../tools/organize';
import type { SignaturePlacement } from '../tools/sign';

export const DEFAULT_SIGN_BOX_NORM = { x: 0.1, y: 0.7, w: 0.3, h: 0.15 };

export interface AppResultDetails {
  filename: string;
  originalSize?: number;
  newSize?: number;
  keptOriginal?: boolean;
  markdownText?: string;
  pageCount?: number;
  wordCount?: number;
  charCount?: number;
}

export interface AppState {
  currentTool: ToolInfo | null;
  currentLegalPage: LegalPageId | null;
  activeCategory: ToolCategory;
  files: UploadedFileItem[];
  isProcessing: boolean;
  progressText: string;
  progressPercent: number;
  resultBlob: Blob | null;
  resultDetails?: AppResultDetails;
  splitSelectedPages: Set<number>;
  splitMode: 'single' | 'zip';
  organizePages: PageOperation[];
  compressLevel: CompressionLevel;
  jpgOptions: ImageToPdfOptions;
  pdfToImageOptions: PdfToImageOptions;
  watermarkOptions: WatermarkOptions;
  signTargetPage: number;
  signPenColor: string;
  signBoxNorm: { x: number; y: number; w: number; h: number };
  signatureDataUrl: string | null;
  signPlacements: SignaturePlacement[];
  markdownOptions: {
    smartParagraphs: boolean;
    detectHeadings: boolean;
    includePageBreaks: boolean;
  };
  feedback: FeedbackModalState;
}
