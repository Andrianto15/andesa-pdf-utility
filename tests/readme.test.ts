import fs from 'fs';
import path from 'path';

describe('README Verification', () => {
  const rootDir = process.cwd();
  const readmePath = path.resolve(rootDir, 'README.md');

  test('README.md file must exist in repository root', () => {
    expect(fs.existsSync(readmePath)).toBe(true);
  });

  test('README.md should include core project details and privacy highlights', () => {
    const readmeContent = fs.readFileSync(readmePath, 'utf8');

    expect(readmeContent).toContain('Andesa PDF');
    expect(readmeContent.toLowerCase()).toContain('client-side');
    expect(readmeContent).toContain('MIT');
  });

  test('README.md should document essential developer scripts', () => {
    const readmeContent = fs.readFileSync(readmePath, 'utf8');

    expect(readmeContent).toContain('npm run dev');
    expect(readmeContent).toContain('npm run build');
    expect(readmeContent).toContain('npm test');
    expect(readmeContent).toContain('npm run lint');
  });

  test('README.md should include GitHub status badges', () => {
    const readmeContent = fs.readFileSync(readmePath, 'utf8');

    expect(readmeContent).toMatch(/img\.shields\.io\/github\/package-json\/v\/Andrianto15\/andesa-pdf-utility/);
    expect(readmeContent).toMatch(/img\.shields\.io.*npm/i);
    expect(readmeContent).toMatch(/img\.shields\.io\/github\/license\/Andrianto15\/andesa-pdf-utility/);
    expect(readmeContent).toMatch(/img\.shields\.io.*jest/i);
    expect(readmeContent).toMatch(/img\.shields\.io.*typescript/i);
  });

  test('README.md should document latest v0.2.4 tools and features', () => {
    const readmeContent = fs.readFileSync(readmePath, 'utf8');

    expect(readmeContent).toContain('PDF ke JPG / PNG');
    expect(readmeContent).toContain('Watermark');
    expect(readmeContent).toContain('Atur & Putar Halaman');
    expect(readmeContent.toLowerCase()).toContain('lossless');
  });

  test('README.md should document backend microservice setup and endpoints', () => {
    const readmeContent = fs.readFileSync(readmePath, 'utf8');

    expect(readmeContent).toContain('docker compose');
    expect(readmeContent).toContain('cd server');
    expect(readmeContent).toContain('/api/health');
    expect(readmeContent).toContain('VITE_BACKEND_URL');
    expect(readmeContent).toContain('3001');
  });
});
