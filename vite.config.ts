import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';

function getBackendOrigin(backendUrl?: string): string | null {
  if (!backendUrl?.trim()) return null;
  try {
    return new URL(backendUrl.trim()).origin;
  } catch {
    return null;
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendOrigin = getBackendOrigin(env.VITE_BACKEND_URL);

  return {
    plugins: [
      tailwindcss(),
      {
        name: 'inject-backend-csp-origin',
        transformIndexHtml(html) {
          if (!backendOrigin || backendOrigin === 'http://localhost:3001') {
            return html;
          }
          return html.replace(
            "connect-src 'self' http://localhost:3001",
            `connect-src 'self' http://localhost:3001 ${backendOrigin}`
          );
        },
      },
    ],
    optimizeDeps: {
      include: ['pdf-lib', 'pdfjs-dist', 'jszip', 'docx'],
    },
  };
});
