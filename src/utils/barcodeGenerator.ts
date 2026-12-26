import QRCode from 'qrcode';

export type BarcodeFormat = 'qr' | 'code128';

// Standard ISO/IEC 15417 Code 128 bar/space module widths (entries 0..106)
// Codes 0..105 each have 6 alternating bar/space widths summing to 11 modules; 106 (STOP) has 7 widths summing to 13 modules.
const CODE128_PATTERNS: readonly string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

const START_CODE_B = 104;
const STOP_CODE = 106;

function encodeCode128B(value: string): string[] {
  const sanitized = value.replace(/[^\x20-\x7E]/g, '') || 'ROHAL-SKU';
  const codes: number[] = [START_CODE_B];
  let checksum = START_CODE_B;

  for (let i = 0; i < sanitized.length; i++) {
    const charCode = sanitized.charCodeAt(i) - 32;
    codes.push(charCode);
    checksum += charCode * (i + 1);
  }

  codes.push(checksum % 103);
  codes.push(STOP_CODE);
  return codes.map((c) => CODE128_PATTERNS[c]);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateCode128BarcodeDataUrl(sku: string): string {
  const cleanSku = sku.trim();
  if (!cleanSku) return '';

  const patterns = encodeCode128B(cleanSku);
  const totalModules = patterns.reduce(
    (sum, pat) => sum + pat.split('').reduce((s, d) => s + Number(d), 0),
    0
  );

  const moduleWidth = 2;
  const quietZone = 18;
  const barHeight = 64;
  const topPad = 10;
  const textHeight = 22;
  const width = totalModules * moduleWidth + quietZone * 2;
  const height = topPad + barHeight + textHeight;

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#0f172a';
      let x = quietZone;
      for (const pat of patterns) {
        for (let i = 0; i < pat.length; i++) {
          const w = Number(pat[i]) * moduleWidth;
          if (i % 2 === 0) {
            ctx.fillRect(x, topPad, w, barHeight);
          }
          x += w;
        }
      }

      ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cleanSku, width / 2, topPad + barHeight + textHeight / 2 + 1);

      return canvas.toDataURL('image/png');
    }
  }

  // Pure SVG data URL generator when canvas is unavailable
  let rects = '';
  let x = quietZone;
  for (const pat of patterns) {
    for (let i = 0; i < pat.length; i++) {
      const w = Number(pat[i]) * moduleWidth;
      if (i % 2 === 0) {
        rects += `<rect x="${x}" y="${topPad}" width="${w}" height="${barHeight}" fill="#0f172a" />`;
      }
      x += w;
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#ffffff" />${rects}<text x="${width / 2}" y="${topPad + barHeight + 15}" text-anchor="middle" font-family="monospace" font-size="13" font-weight="bold" fill="#0f172a">${escapeXml(cleanSku)}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function generateSkuQrCodeDataUrl(sku: string): Promise<string> {
  const cleanSku = sku.trim();
  if (!cleanSku) return '';

  return QRCode.toDataURL(cleanSku, {
    width: 240,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

export async function generateProductBarcodeImage(
  sku: string,
  format: BarcodeFormat = 'qr'
): Promise<string> {
  const cleanSku = sku.trim();
  if (!cleanSku) return '';
  if (format === 'code128') {
    return generateCode128BarcodeDataUrl(cleanSku);
  }
  return generateSkuQrCodeDataUrl(cleanSku);
}

export function generateDefaultSku(brand?: string, category?: string): string {
  const brandCode = (brand || 'ROH')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4) || 'ROH';
  const catCode = (category || 'PRD')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 3) || 'PRD';
  const suffix = Date.now().toString(36).toUpperCase().slice(-4);
  return `ROH-${brandCode}-${catCode}-${suffix}`;
}

export function printProductBarcodeLabel(params: {
  sku: string;
  productName: string;
  priceText?: string;
  dataUrl: string;
  format: BarcodeFormat;
  storeName?: string;
}): void {
  if (typeof document === 'undefined' || !params.dataUrl) return;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  const safeName = escapeXml(params.productName || 'Rohal Catalog Item');
  const safeSku = escapeXml(params.sku);
  const safePrice = params.priceText ? escapeXml(params.priceText) : '';
  const safeUrl = params.dataUrl;

  const safeStoreName = escapeXml(params.storeName || 'Rohal Technologies Ltd');

  doc.open();
  doc.write(`<!DOCTYPE html>
<html>
<head>
  <title>SKU Label - ${safeSku}</title>
  <style>
    @page { margin: 8mm; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 16px;
      display: flex;
      justify-content: center;
      color: #0f172a;
      background: #ffffff;
    }
    .label {
      border: 1.5px dashed #94a3b8;
      border-radius: 10px;
      padding: 16px 20px;
      text-align: center;
      max-width: 320px;
      width: 100%;
    }
    .brand {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #0052cc;
      margin-bottom: 4px;
    }
    .title {
      font-size: 13px;
      font-weight: 700;
      margin: 0 0 6px;
      line-height: 1.3;
    }
    .price {
      font-size: 15px;
      font-weight: 900;
      margin: 0 0 10px;
    }
    .code-img {
      max-width: 100%;
      height: auto;
      display: block;
      margin: 0 auto 8px;
    }
    .sku {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      font-weight: 700;
      color: #334155;
    }
  </style>
</head>
<body>
  <div class="label">
    ${params.storeName !== '' ? `<div class="brand">${safeStoreName}</div>` : ''}
    <p class="title">${safeName}</p>
    ${safePrice ? `<p class="price">${safePrice}</p>` : ''}
    <img class="code-img" src="${safeUrl}" alt="Barcode for ${safeSku}" />
    <div class="sku">SKU: ${safeSku} (${params.format === 'code128' ? 'Code 128' : 'QR Code'})</div>
  </div>
</body>
</html>`);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
    }
  };

  const img = doc.querySelector('img');
  if (img && !img.complete) {
    img.onload = triggerPrint;
    img.onerror = triggerPrint;
  } else {
    setTimeout(triggerPrint, 120);
  }
}
