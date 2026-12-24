import fs from 'fs';
import path from 'path';
import { renderHeader } from '../src/components/header';
import { renderFooter } from '../src/components/footer';
import { renderHero } from '../src/components/hero';

describe('Branding and Identity Verification (Andesa PDF)', () => {
  const rootDir = process.cwd();

  test('Header component should display Andesa PDF brand name and clean subtitle without repeated badges', () => {
    const headerHtml = renderHeader();
    expect(headerHtml).toContain('Andesa PDF');
    expect(headerHtml).toContain('Alat PDF di Browser');
    expect(headerHtml).not.toContain('Tanpa Batas');
    expect(headerHtml).not.toContain('Free');
    expect(headerHtml).not.toContain('DA-PDF');
    expect(headerHtml).not.toContain('Client-Side');
    expect(headerHtml).not.toContain('Zero Server');
  });

  test('Hero component should display concise browser-first copy and no zero-server claims', () => {
    const heroHtml = renderHero();
    expect(heroHtml).toContain('Olah Dokumen PDF');
    expect(heroHtml).toContain('Langsung di Browser');
    expect(heroHtml).toContain('Gratis Tanpa Kuota');
    expect(heroHtml).not.toContain('Tanpa Server Backend');
    expect(heroHtml).not.toContain('Tanpa Pernah Upload ke Server');
    expect(heroHtml).not.toContain('Privasi Dokumen Terjamin 100%');
    expect(heroHtml).not.toContain('100% Free & Bebas Biaya');
  });

  test('Footer component should display Andesa PDF brand name and copyright notice without duplicated hero badges', () => {
    const footerHtml = renderFooter();
    expect(footerHtml).toContain('Andesa PDF');
    expect(footerHtml).toContain('2026 Andrianto Nur Iskandar');
    expect(footerHtml).toContain('MIT License');
    expect(footerHtml).not.toContain('Tanpa Batas');
    expect(footerHtml).not.toContain('100% Free');
    expect(footerHtml).not.toContain('DA-PDF');
    expect(footerHtml).not.toContain('Client-Side');
    expect(footerHtml).not.toContain('Zero-Server');
  });

  test('index.html should have Andesa PDF title and description in consistent Indonesian', () => {
    const indexHtmlPath = path.resolve(rootDir, 'index.html');
    const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

    expect(indexHtml).toContain('<title>Andesa PDF - Alat PDF Gratis di Browser</title>');
    expect(indexHtml).toContain('11 alat PDF gratis di browser');
    expect(indexHtml).not.toContain('DA-PDF');
    expect(indexHtml).not.toContain('100% Client-Side');
    expect(indexHtml).not.toContain('Zero Server');
  });

  test('package.json should have package name andesa-pdf', () => {
    const pkgPath = path.resolve(rootDir, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

    expect(pkg.name).toBe('andesa-pdf');
  });

  test('PRD and README should consistently reference Andesa PDF', () => {
    const readmeContent = fs.readFileSync(path.resolve(rootDir, 'README.md'), 'utf8');
    const prdContent = fs.readFileSync(path.resolve(rootDir, 'docs/PRD.md'), 'utf8');

    expect(readmeContent).toContain('# Andesa PDF');
    expect(prdContent).toContain('## Andesa PDF');
  });
});
