import puppeteer from 'puppeteer';
import ejs from 'ejs';
import path from 'path';

import { env } from '@/config/env';

// Renderiza um template EJS em HTML e o converte em PDF (base64) via Puppeteer.
export async function gerarPdfBase64(nomeTemplate: string, dados: Record<string, unknown>): Promise<string> {
  // Resolve o caminho do template em src/shared/templates.
  const caminhoTemplate = path.join(process.cwd(), 'src', 'shared', 'templates', `${nomeTemplate}.ejs`);

  const htmlRenderizado = await ejs.renderFile(caminhoTemplate, dados);

  // Imagens no PDF usam caminhos relativos (ex.: MINIO_PUBLIC_URL=/media); sem
  // base href o Puppeteer nao tem host para resolve-los ao renderizar a pagina isolada.
  const html = env.PDF_ASSET_BASE_URL
    ? String(htmlRenderizado).replace(/<head>/i, `<head><base href="${env.PDF_ASSET_BASE_URL}">`)
    : htmlRenderizado;

  // Browser headless; flags de sandbox necessarias em ambientes de container.
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });

  const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
  // Sempre fecha o browser para nao vazar processos.
  await browser.close();

  return Buffer.from(pdfBuffer).toString('base64');
}