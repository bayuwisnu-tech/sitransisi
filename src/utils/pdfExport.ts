import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';

function sanitizeFileName(raw: string): string {
  return (
    String(raw || 'Dokumen_SIJALAN')
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 90) || 'Dokumen_SIJALAN'
  );
}

/**
 * Langsung membuka dialog printer sistem / aplikasi printer dengan ukuran kertas A4 presisi
 * dan nama dokumen yang rapi.
 */
export function printDocumentDirect(options: {
  title: string;
  orientation?: 'portrait' | 'landscape';
}) {
  const orientation = options.orientation || 'portrait';
  const styleId = 'sijalan-dynamic-print-page';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@media print { @page { size: A4 ${orientation}; margin: 0; } }`;

  const prevTitle = document.title;
  const cleanTitle = sanitizeFileName(options.title);
  document.title = cleanTitle;

  const restoreTitle = () => {
    document.title = prevTitle;
    window.removeEventListener('afterprint', restoreTitle);
  };
  window.addEventListener('afterprint', restoreTitle);
  window.setTimeout(restoreTitle, 4000);

  window.print();
}

/**
 * Mengonversi semua lembar `.a4-page` di dalam container menjadi 1 file PDF A4 siap unduh.
 * Mendukung halaman Portrait (210x297mm) dan Landscape (297x210mm) secara otomatis.
 */
export async function saveContainerAsPdf(
  containerEl: HTMLElement | null,
  rawFileName: string
): Promise<boolean> {
  const fileName = sanitizeFileName(rawFileName);
  if (!containerEl) {
    printDocumentDirect({ title: fileName });
    return false;
  }

  const pages = Array.from(containerEl.querySelectorAll<HTMLElement>('.a4-page')).filter(
    (el) => el.offsetParent !== null
  );

  if (pages.length === 0) {
    printDocumentDirect({ title: fileName });
    return false;
  }

  try {
    let pdf: jsPDF | null = null;

    for (let i = 0; i < pages.length; i++) {
      const pageEl = pages[i];
      const isLandscape =
        pageEl.classList.contains('a4-page-landscape') ||
        pageEl.offsetWidth > pageEl.offsetHeight + 40;
      const orientation: 'landscape' | 'portrait' = isLandscape ? 'landscape' : 'portrait';
      const pageW = isLandscape ? 297 : 210;
      const pageH = isLandscape ? 210 : 297;

      const dataUrl = await toJpeg(pageEl, {
        quality: 0.94,
        pixelRatio: 2.1,
        backgroundColor: '#ffffff',
        cacheBust: true,
        filter: (node) => {
          if (node instanceof HTMLElement && node.classList.contains('no-print')) {
            return false;
          }
          return true;
        },
      });

      if (!pdf) {
        pdf = new jsPDF({
          orientation,
          unit: 'mm',
          format: 'a4',
          compress: true,
        });
      } else {
        pdf.addPage('a4', orientation);
      }

      const imgProps = pdf.getImageProperties(dataUrl);
      const ratio = imgProps.width / imgProps.height;
      let renderW = pageW;
      let renderH = renderW / ratio;
      if (renderH > pageH) {
        renderH = pageH;
        renderW = renderH * ratio;
      }
      const offsetX = (pageW - renderW) / 2;
      const offsetY = 0;
      pdf.addImage(dataUrl, 'JPEG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');
    }

    if (pdf) {
      pdf.save(`${fileName}.pdf`);
      return true;
    }
    return false;
  } catch (err) {
    console.warn('Direct PDF render fallback to print dialog:', err);
    const firstIsLandscape = pages[0]?.classList.contains('a4-page-landscape');
    printDocumentDirect({
      title: fileName,
      orientation: firstIsLandscape ? 'landscape' : 'portrait',
    });
    return false;
  }
}
