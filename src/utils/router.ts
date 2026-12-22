import { TOOLS_LIST } from '../tools';
import type { ToolId } from '../types';

export function parseToolIdFromHash(hash: string): ToolId | null {
  if (!hash || typeof hash !== 'string') return null;
  const candidate = hash.replace(/^#\/?/, '').trim();
  if (!candidate) return null;
  return TOOLS_LIST.some((t) => t.id === candidate) ? (candidate as ToolId) : null;
}

export function formatToolHash(toolId: ToolId | null): string {
  return toolId ? `#/${toolId}` : '#/';
}
