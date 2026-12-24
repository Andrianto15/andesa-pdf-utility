import { TOOLS_LIST } from '../tools';
import type { LegalPageId, ToolId } from '../types';

export const LEGAL_PAGE_IDS: readonly LegalPageId[] = [
  'kebijakan-privasi',
  'syarat-layanan',
  'kebijakan-cookie',
];

export function parseToolIdFromHash(hash: string): ToolId | null {
  if (!hash || typeof hash !== 'string') return null;
  const candidate = hash.replace(/^#\/?/, '').trim();
  if (!candidate) return null;
  return TOOLS_LIST.some((t) => t.id === candidate) ? (candidate as ToolId) : null;
}

export function formatToolHash(toolId: ToolId | null): string {
  return toolId ? `#/${toolId}` : '#/';
}

/**
 * Mem-parse hash URL untuk menentukan halaman legal yang aktif.
 *
 * @param hash - String hash dari `window.location.hash`.
 * @returns ID halaman legal yang valid, atau `null` jika tidak cocok.
 */
export function parseLegalPageFromHash(hash: string): LegalPageId | null {
  if (!hash || typeof hash !== 'string') return null;
  const candidate = hash.replace(/^#\/?/, '').trim();
  if (!candidate) return null;
  return LEGAL_PAGE_IDS.includes(candidate as LegalPageId)
    ? (candidate as LegalPageId)
    : null;
}

/**
 * Membentuk string hash URL untuk halaman legal tertentu.
 *
 * @param pageId - ID halaman legal tujuan.
 * @returns Hash URL dalam format `#/<pageId>`.
 */
export function formatLegalHash(pageId: LegalPageId): string {
  return `#/${pageId}`;
}
