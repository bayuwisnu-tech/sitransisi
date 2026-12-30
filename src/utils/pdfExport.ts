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

const SHEET_SELECTOR = '.a4-page, .a4-page-landscape, .a4-flow-page';

/**
 * Langsung membuka dialog printer sistem / aplikasi printer dengan ukuran kertas A4 presisi
 * menggunakan iframe terisolasi (fallback otomatis ke window.print() bila diblokir).
 */
export function printDocumentDirect(options: {
  title: string;
  orientation?: 'portrait' | 'landscape';
  containerEl?: HTMLElement | null;
}) {
  const orientation = options.orientation || 'portrait';
  const cleanTitle = sanitizeFileName(options.title);

  // Set global dynamic @page rule for fallback window.print()
  const styleId = 'sijalan-dynamic-print-page';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@media print { @page { size: A4 ${orientation}; margin: 0; } }`;

  const fallbackWindowPrint = () => {
    const prevTitle = document.title;
    document.title = cleanTitle;
    const restoreTitle = () => {
      document.title = prevTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    window.setTimeout(restoreTitle, 4000);
    window.focus();
    window.print();
  };

  if (!options.containerEl) {
    fallbackWindowPrint();
    return;
  }

  try {
    // Collect active stylesheets so Tailwind & paper classes render identically inside iframe
    const headNodes = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style')
    )
      .map((node) => node.outerHTML)
      .join('\n');

    const clone = options.containerEl.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('.no-print').forEach((el) => el.remove());

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      iframe.remove();
      fallbackWindowPrint();
      return;
    }

    doc.open();
    doc.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <base href="${window.location.origin}/" />
  <title>${cleanTitle}</title>
  ${headNodes}
  <style>
    @page { size: A4 ${orientation}; margin: 0; }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .a4-page, .a4-page-landscape, .a4-flow-page {
      margin: 0 !important;
      border: none !important;
      box-shadow: none !important;
      break-after: page;
      page-break-after: always;
    }
    .a4-page:last-child, .a4-page-landscape:last-child, .a4-flow-page:last-child {
      break-after: auto !important;
      page-break-after: auto !important;
    }
  </style>
</head>
<body>${clone.innerHTML}</body>
</html>`);
    doc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        fallbackWindowPrint();
      } finally {
        window.setTimeout(() => {
          iframe.remove();
        }, 3000);
      }
    };

    const imgs = Array.from(doc.querySelectorAll('img'));
    if (imgs.length === 0) {
      window.setTimeout(triggerPrint, 120);
    } else {
      let done = false;
      const runOnce = () => {
        if (done) return;
        done = true;
        window.setTimeout(triggerPrint, 120);
      };
      Promise.all(
        imgs.map(
          (img) =>
            img.complete
              ? Promise.resolve()
              : new Promise<void>((resolve) => {
                  img.onload = () => resolve();
                  img.onerror = () => resolve();
                })
        )
      ).then(runOnce);
      window.setTimeout(runOnce, 1500);
    }
  } catch {
    fallbackWindowPrint();
  }
}

/**
 * Mengonversi semua lembar A4 (.a4-page, .a4-page-landscape, .a4-flow-page)
 * di dalam container menjadi 1 file PDF A4 siap unduh.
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

  const pages = Array.from(containerEl.querySelectorAll<HTMLElement>(SHEET_SELECTOR)).filter(
    (el) => el.offsetParent !== null
  );

  if (pages.length === 0) {
    printDocumentDirect({ title: fileName, containerEl });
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
        pixelRatio: 2.0,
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
      containerEl,
    });
    return false;
  }
}
