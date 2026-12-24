import type { AppState } from './types';
import { readFileAsArrayBuffer, readFileAsDataURL, showToast } from '../utils/format';
import { loadPdf, renderPageToCanvas } from '../utils/pdf';

export async function bindSignControls(state: AppState): Promise<void> {
  const fileItem = state.files[0];
  if (!fileItem) return;

  const canvas = document.getElementById('signature-pad-canvas') as HTMLCanvasElement | null;
  const hint = document.getElementById('sign-placeholder-hint');
  const overlayImg = document.getElementById('overlay-signature-img') as HTMLImageElement | null;
  const dragBox = document.getElementById('draggable-signature-box') as HTMLElement | null;
  const pdfCanvas = document.getElementById('sign-pdf-canvas') as HTMLCanvasElement | null;
  const pageSelect = document.getElementById('sign-page-select') as HTMLSelectElement | null;

  if (canvas) {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(2, 2);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = state.signPenColor;
    }

    let isDrawing = false;
    let hasDrawn = false;

    const startDraw = (x: number, y: number) => {
      if (!ctx) return;
      isDrawing = true;
      hasDrawn = true;
      hint?.classList.add('hidden');
      ctx.beginPath();
      ctx.moveTo(x, y);
    };

    const draw = (x: number, y: number) => {
      if (!isDrawing || !ctx) return;
      ctx.lineTo(x, y);
      ctx.stroke();
    };

    const stopDraw = () => {
      if (!isDrawing) return;
      isDrawing = false;
      if (hasDrawn && canvas) {
        state.signatureDataUrl = canvas.toDataURL('image/png');
        if (overlayImg) {
          overlayImg.src = state.signatureDataUrl;
          overlayImg.classList.remove('hidden');
        }
      }
    };

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Safe fallback
      }
      const r = canvas.getBoundingClientRect();
      startDraw(e.clientX - r.left, e.clientY - r.top);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isDrawing) return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      draw(e.clientX - r.left, e.clientY - r.top);
    });

    const finishDraw = (e: PointerEvent) => {
      if (isDrawing) {
        stopDraw();
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // Safe fallback
        }
      }
    };

    canvas.addEventListener('pointerup', finishDraw);
    canvas.addEventListener('pointercancel', finishDraw);
  }

  document.getElementById('btn-clear-signature')?.addEventListener('click', () => {
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      hint?.classList.remove('hidden');
      state.signatureDataUrl = null;
      if (overlayImg) {
        overlayImg.src = '';
        overlayImg.classList.add('hidden');
      }
    }
  });

  const setPenColor = (color: string) => {
    state.signPenColor = color;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.strokeStyle = color;
    }
  };
  document.getElementById('sign-color-black')?.addEventListener('click', () => setPenColor('#000000'));
  document.getElementById('sign-color-blue')?.addEventListener('click', () => setPenColor('#1d4ed8'));
  document.getElementById('sign-color-red')?.addEventListener('click', () => setPenColor('#dc2626'));

  const uploadPngInput = document.getElementById('sign-upload-png') as HTMLInputElement | null;
  uploadPngInput?.addEventListener('change', async () => {
    if (uploadPngInput.files && uploadPngInput.files[0]) {
      const url = await readFileAsDataURL(uploadPngInput.files[0]);
      state.signatureDataUrl = url;
      if (overlayImg) {
        overlayImg.src = url;
        overlayImg.classList.remove('hidden');
      }
      hint?.classList.add('hidden');
      showToast('Gambar tanda tangan dimuat', 'success');
    }
  });

  const renderSignPlacementsList = () => {
    const listEl = document.getElementById('sign-placements-list');
    if (!listEl) return;
    if (state.signPlacements.length === 0) {
      listEl.innerHTML =
        '<p class="text-[11px] text-slate-500 dark:text-slate-300">Belum ada daftar multi-TTD. Anda tetap bisa langsung klik Terapkan untuk 1 tanda tangan di halaman aktif.</p>';
      return;
    }

    listEl.innerHTML = state.signPlacements
      .map(
        (p, idx) => `
      <div role="listitem" class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs">
        <span class="font-medium text-slate-700 dark:text-slate-200">TTD #${idx + 1} • Halaman ${p.pageIndex + 1}</span>
        <button type="button" data-remove-sign="${idx}" aria-label="Hapus tanda tangan ${idx + 1}" class="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 font-semibold cursor-pointer min-h-[44px]">
          Hapus
        </button>
      </div>
    `
      )
      .join('');

    listEl.querySelectorAll('[data-remove-sign]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt((e.currentTarget as HTMLElement).dataset.removeSign || '-1', 10);
        if (idx >= 0) {
          state.signPlacements.splice(idx, 1);
          renderSignPlacementsList();
        }
      });
    });
  };

  renderSignPlacementsList();

  document.getElementById('btn-add-sign-placement')?.addEventListener('click', () => {
    if (!state.signatureDataUrl) {
      showToast('Silakan goreskan tanda tangan atau upload gambar terlebih dahulu', 'error');
      return;
    }
    state.signPlacements.push({
      pageIndex: state.signTargetPage,
      normX: state.signBoxNorm.x,
      normY: state.signBoxNorm.y,
      normWidth: state.signBoxNorm.w,
      normHeight: state.signBoxNorm.h,
      signatureDataUrl: state.signatureDataUrl,
    });
    renderSignPlacementsList();
    showToast(`TTD ditambahkan ke Halaman ${state.signTargetPage + 1}`, 'success');
  });

  let cachedSignPdfDoc: Awaited<ReturnType<typeof loadPdf>> | null = null;

  const loadPagePreview = async (pageIdx: number) => {
    try {
      if (!cachedSignPdfDoc) {
        const buffer = await readFileAsArrayBuffer(fileItem.file);
        cachedSignPdfDoc = await loadPdf(buffer);
        fileItem.pageCount = cachedSignPdfDoc.numPages;
      }
      const safePageIdx = Math.max(0, Math.min(pageIdx, cachedSignPdfDoc.numPages - 1));
      state.signTargetPage = safePageIdx;
      const { canvas: rendered, width, height } = await renderPageToCanvas(
        cachedSignPdfDoc,
        safePageIdx + 1,
        1.2
      );

      if (pdfCanvas && document.body.contains(pdfCanvas)) {
        pdfCanvas.width = width;
        pdfCanvas.height = height;
        const ctx = pdfCanvas.getContext('2d');
        ctx?.drawImage(rendered, 0, 0);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error tidak diketahui';
      showToast('Gagal memuat pratinjau halaman PDF: ' + msg, 'error');
    }
  };

  pageSelect?.addEventListener('change', () => {
    loadPagePreview(parseInt(pageSelect.value, 10));
  });

  loadPagePreview(state.signTargetPage);

  if (dragBox && pdfCanvas) {
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialLeft = 0;
    let initialTop = 0;

    dragBox.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('#sign-resize-handle')) return;
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      initialLeft = dragBox.offsetLeft;
      initialTop = dragBox.offsetTop;
      dragBox.setPointerCapture(e.pointerId);
    });

    dragBox.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const wrapper = document.getElementById('sign-preview-wrapper');
      if (!wrapper) return;

      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      const maxLeft = wrapper.clientWidth - dragBox.offsetWidth;
      const maxTop = wrapper.clientHeight - dragBox.offsetHeight;

      const newLeft = Math.max(0, Math.min(maxLeft, initialLeft + deltaX));
      const newTop = Math.max(0, Math.min(maxTop, initialTop + deltaY));

      dragBox.style.left = `${newLeft}px`;
      dragBox.style.top = `${newTop}px`;

      state.signBoxNorm.x = newLeft / wrapper.clientWidth;
      state.signBoxNorm.y = newTop / wrapper.clientHeight;
      state.signBoxNorm.w = dragBox.offsetWidth / wrapper.clientWidth;
      state.signBoxNorm.h = dragBox.offsetHeight / wrapper.clientHeight;
    });

    const stopDrag = () => {
      isDragging = false;
    };
    dragBox.addEventListener('pointerup', stopDrag);
    dragBox.addEventListener('pointercancel', stopDrag);

    const resizeHandle = document.getElementById('sign-resize-handle');
    if (resizeHandle) {
      let isResizing = false;
      let startResizeX = 0;
      let startResizeY = 0;
      let initialW = 0;
      let initialH = 0;

      resizeHandle.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        isResizing = true;
        startResizeX = e.clientX;
        startResizeY = e.clientY;
        initialW = dragBox.offsetWidth;
        initialH = dragBox.offsetHeight;
        resizeHandle.setPointerCapture(e.pointerId);
      });

      resizeHandle.addEventListener('pointermove', (e) => {
        if (!isResizing) return;
        const wrapper = document.getElementById('sign-preview-wrapper');
        if (!wrapper) return;

        const deltaX = e.clientX - startResizeX;
        const deltaY = e.clientY - startResizeY;

        const maxW = wrapper.clientWidth - dragBox.offsetLeft;
        const maxH = wrapper.clientHeight - dragBox.offsetTop;

        const newW = Math.max(48, Math.min(maxW, initialW + deltaX));
        const newH = Math.max(28, Math.min(maxH, initialH + deltaY));

        dragBox.style.width = `${newW}px`;
        dragBox.style.height = `${newH}px`;
        resizeHandle.setAttribute('aria-valuenow', String(Math.round(newW)));

        state.signBoxNorm.w = newW / wrapper.clientWidth;
        state.signBoxNorm.h = newH / wrapper.clientHeight;
      });

      const stopResize = (e: PointerEvent) => {
        if (isResizing) {
          isResizing = false;
          try {
            resizeHandle.releasePointerCapture(e.pointerId);
          } catch {
            // safe fallback
          }
        }
      };

      resizeHandle.addEventListener('pointerup', stopResize);
      resizeHandle.addEventListener('pointercancel', stopResize);

      resizeHandle.addEventListener('keydown', (e) => {
        const wrapper = document.getElementById('sign-preview-wrapper');
        if (!wrapper) return;
        let deltaW = 0;
        let deltaH = 0;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          deltaW = 10;
          deltaH = 6;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          deltaW = -10;
          deltaH = -6;
        }
        if (deltaW !== 0 || deltaH !== 0) {
          e.preventDefault();
          const newW = Math.max(
            48,
            Math.min(wrapper.clientWidth - dragBox.offsetLeft, dragBox.offsetWidth + deltaW)
          );
          const newH = Math.max(
            28,
            Math.min(wrapper.clientHeight - dragBox.offsetTop, dragBox.offsetHeight + deltaH)
          );
          dragBox.style.width = `${newW}px`;
          dragBox.style.height = `${newH}px`;
          resizeHandle.setAttribute('aria-valuenow', String(Math.round(newW)));

          state.signBoxNorm.w = newW / wrapper.clientWidth;
          state.signBoxNorm.h = newH / wrapper.clientHeight;
        }
      });
    }
  }
}
