import fs from 'fs';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';

/**
 * Stamp a light diagonal watermark (student identity) on every page.
 * Non-PDF files are returned unchanged.
 */
export async function applyPdfWatermark(
  sourcePath: string,
  watermarkText: string
): Promise<{ buffer: Buffer; contentType: string; isPdf: boolean }> {
  const raw = fs.readFileSync(sourcePath);
  const lower = sourcePath.toLowerCase();
  const isPdf = lower.endsWith('.pdf');
  if (!isPdf) {
    return { buffer: raw, contentType: 'application/octet-stream', isPdf: false };
  }

  const label = String(watermarkText || '').trim() || 'protected';
  try {
    const pdfDoc = await PDFDocument.load(raw, { ignoreEncryption: true });
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const pages = pdfDoc.getPages();
    for (const page of pages) {
      const { width, height } = page.getSize();
      const fontSize = Math.max(10, Math.min(width, height) * 0.035);
      const textWidth = font.widthOfTextAtSize(label, fontSize);
      page.drawText(label, {
        x: (width - textWidth) / 2,
        y: height / 2,
        size: fontSize,
        font,
        color: rgb(0.55, 0.55, 0.55),
        opacity: 0.18,
        rotate: degrees(-32),
      });
    }
    const out = await pdfDoc.save();
    return {
      buffer: Buffer.from(out),
      contentType: 'application/pdf',
      isPdf: true,
    };
  } catch {
    return { buffer: raw, contentType: 'application/pdf', isPdf: true };
  }
}
