/**
 * Nama File    : legal.test.ts
 * Deskripsi    : Unit test untuk helper routing, tautan footer, dan komponen halaman legal.
 * Dibuat oleh  : Andrianto Nur Iskandar
 * Tanggal      : 2026-12-24
 */

import { renderFooter } from '../src/components/footer';
import { renderLegalPage } from '../src/components/legalPage';
import {
  formatLegalHash,
  LEGAL_PAGE_IDS,
  parseLegalPageFromHash,
} from '../src/utils/router';

describe('Legal Pages & Routing', () => {
  describe('Hash routing helpers untuk halaman legal', () => {
    test('parseLegalPageFromHash resolves valid legal page hashes and rejects invalid ones', () => {
      // Arrange & Act & Assert
      expect(parseLegalPageFromHash('#/kebijakan-privasi')).toBe('kebijakan-privasi');
      expect(parseLegalPageFromHash('#syarat-layanan')).toBe('syarat-layanan');
      expect(parseLegalPageFromHash('#/kebijakan-cookie')).toBe('kebijakan-cookie');
      expect(parseLegalPageFromHash('#/merge')).toBeNull();
      expect(parseLegalPageFromHash('#/')).toBeNull();
      expect(parseLegalPageFromHash('')).toBeNull();
      expect(parseLegalPageFromHash('#/halaman-tidak-ada')).toBeNull();
    });

    test('formatLegalHash formats legal page id into hash route', () => {
      expect(formatLegalHash('kebijakan-privasi')).toBe('#/kebijakan-privasi');
      expect(formatLegalHash('syarat-layanan')).toBe('#/syarat-layanan');
      expect(formatLegalHash('kebijakan-cookie')).toBe('#/kebijakan-cookie');
    });
  });

  describe('Footer legal navigation', () => {
    test('should_render_all_legal_links_with_accessible_tap_targets', () => {
      const footerHtml = renderFooter();

      expect(footerHtml).toContain('aria-label="Tautan legal"');
      for (const pageId of LEGAL_PAGE_IDS) {
        expect(footerHtml).toContain(`href="#/${pageId}"`);
        expect(footerHtml).toContain(`data-legal-link="${pageId}"`);
      }
      expect(footerHtml).toContain('Kebijakan Privasi');
      expect(footerHtml).toContain('Syarat Layanan');
      expect(footerHtml).toContain('Kebijakan Cookie');
      expect(footerHtml).toContain('min-h-[44px]');
      expect(footerHtml).not.toContain('text-slate-400');
      expect(footerHtml).not.toContain('—');
    });
  });

  describe('renderLegalPage component', () => {
    test('should_render_privacy_policy_with_accurate_architecture_details', () => {
      const html = renderLegalPage('kebijakan-privasi');

      expect(html).toContain('Kebijakan Privasi');
      expect(html).toContain('LibreOffice');
      expect(html).toContain('id="btn-back-to-home"');
      expect(html).toContain('id="btn-open-feedback-legal"');
      expect(html).toContain('aria-current="page"');
      expect(html).not.toContain('text-slate-400');
      expect(html).not.toContain('—');
    });

    test('should_render_terms_of_service_with_mit_license', () => {
      const html = renderLegalPage('syarat-layanan');

      expect(html).toContain('Syarat Layanan');
      expect(html).toContain('MIT');
      expect(html).toContain('id="btn-back-to-home"');
      expect(html).toContain('id="btn-open-feedback-legal"');
      expect(html).toContain('aria-current="page"');
      expect(html).not.toContain('text-slate-400');
      expect(html).not.toContain('—');
    });

    test('should_render_cookie_policy_with_andesa_theme_localstorage_key', () => {
      const html = renderLegalPage('kebijakan-cookie');

      expect(html).toContain('Kebijakan Cookie');
      expect(html).toContain('andesa-theme');
      expect(html).toContain('id="btn-back-to-home"');
      expect(html).toContain('id="btn-open-feedback-legal"');
      expect(html).toContain('aria-current="page"');
      expect(html).not.toContain('text-slate-400');
      expect(html).not.toContain('—');
    });
  });
});
