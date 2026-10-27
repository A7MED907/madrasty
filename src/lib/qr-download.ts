import QRCode from 'qrcode';

/**
 * Downloads a high-resolution PNG QR code client-side without heavy deps
 */
export async function downloadQrPng(classCode: string, origin?: string): Promise<void> {
  const baseUrl = origin || (typeof window !== 'undefined' ? window.location.origin : '');
  const url = `${baseUrl}/?c=${encodeURIComponent(classCode)}`;
  const dataUrl = await QRCode.toDataURL(url, {
    width: 1024,
    margin: 2,
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `QR-${classCode}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Downloads a clean A4 PDF with only the QR centered and the class code in small bold text below.
 * Vector-based, zero extra dependencies, razor-sharp print quality.
 */
export function downloadQrPdf(classCode: string, origin?: string): void {
  const baseUrl = origin || (typeof window !== 'undefined' ? window.location.origin : '');
  const url = `${baseUrl}/?c=${encodeURIComponent(classCode)}`;
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const qrBoxSize = 260; // points (~9.17 cm)
  const cellSize = qrBoxSize / size;
  const pageWidth = 595.28; // A4 width in points
  const pageHeight = 841.89; // A4 height in points
  const startX = (pageWidth - qrBoxSize) / 2;
  const startY = (pageHeight - qrBoxSize) / 2 + 25;

  let stream = '0 0 0 rg\n';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (qr.modules.get(r, c)) {
        const x = (startX + c * cellSize).toFixed(2);
        const y = (startY + (size - 1 - r) * cellSize).toFixed(2);
        const s = (cellSize + 0.05).toFixed(2);
        stream += `${x} ${y} ${s} ${s} re f\n`;
      }
    }
  }

  // Draw clean class code in small bold text below QR
  const textY = (startY - 40).toFixed(2);
  const approxTextWidth = classCode.length * 11;
  const textX = ((pageWidth - approxTextWidth) / 2).toFixed(2);
  stream += `BT /F1 20 Tf ${textX} ${textY} Td (${classCode}) Tj ET\n`;

  const streamLen = new TextEncoder().encode(stream).length;

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n`,
    `4 0 obj\n<< /Length ${streamLen} >>\nstream\n${stream}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  const encoder = new TextEncoder();
  for (let i = 0; i < objects.length; i++) {
    offsets.push(encoder.encode(pdf).length);
    pdf += objects[i];
  }
  const xrefOffset = encoder.encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 0; i < offsets.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = `QR-${classCode}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
}
