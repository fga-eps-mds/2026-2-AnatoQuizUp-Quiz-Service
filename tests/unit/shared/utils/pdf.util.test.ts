jest.mock('puppeteer', () => ({
  launch: jest.fn(),
}));

jest.mock('@/config/env', () => ({ env: {} as { PDF_ASSET_BASE_URL?: string } }));

import { gerarPdfBase64 } from '../../../../src/shared/utils/pdf.util';
import puppeteer from 'puppeteer';
import ejs from 'ejs';
import fs from 'fs';
import { env } from '@/config/env';

jest.mock('ejs');
jest.mock('fs');

describe('PDF Utility', () => {
  afterEach(() => {
    delete (env as { PDF_ASSET_BASE_URL?: string }).PDF_ASSET_BASE_URL;
  });

  it('deve gerar e retornar o PDF em formato base64', async () => {
    (fs.readFileSync as jest.Mock).mockReturnValue('<html>template falso</html>');
    (ejs.render as jest.Mock).mockReturnValue('<html>html renderizado</html>');

    const mockPdfBuffer = Buffer.from('conteudo-falso-do-pdf');
    const mockPage = {
      setContent: jest.fn().mockResolvedValue(undefined),
      pdf: jest.fn().mockResolvedValue(mockPdfBuffer),
    };
    const mockBrowser = {
      newPage: jest.fn().mockResolvedValue(mockPage),
      close: jest.fn().mockResolvedValue(undefined),
    };

    (puppeteer.launch as jest.Mock).mockResolvedValue(mockBrowser);

    const dadosFalsos = { lista: { nome: 'Teste' } };
    const resultado = await gerarPdfBase64('prova', dadosFalsos);

    expect(resultado).toBe(mockPdfBuffer.toString('base64'));
  });

  it('deve injetar a base href quando PDF_ASSET_BASE_URL estiver configurada', async () => {
    (env as { PDF_ASSET_BASE_URL?: string }).PDF_ASSET_BASE_URL = 'http://web:8080';
    (ejs.renderFile as jest.Mock).mockResolvedValue('<html><head><title>t</title></head><body></body></html>');

    const mockPage = {
      setContent: jest.fn().mockResolvedValue(undefined),
      pdf: jest.fn().mockResolvedValue(Buffer.from('pdf')),
    };
    const mockBrowser = {
      newPage: jest.fn().mockResolvedValue(mockPage),
      close: jest.fn().mockResolvedValue(undefined),
    };
    (puppeteer.launch as jest.Mock).mockResolvedValue(mockBrowser);

    await gerarPdfBase64('prova', {});

    expect(mockPage.setContent).toHaveBeenCalledWith(
      expect.stringContaining('<head><base href="http://web:8080">'),
      expect.anything(),
    );
  });

  it('nao deve injetar base href quando PDF_ASSET_BASE_URL nao estiver configurada', async () => {
    (ejs.renderFile as jest.Mock).mockResolvedValue('<html><head><title>t</title></head><body></body></html>');

    const mockPage = {
      setContent: jest.fn().mockResolvedValue(undefined),
      pdf: jest.fn().mockResolvedValue(Buffer.from('pdf')),
    };
    const mockBrowser = {
      newPage: jest.fn().mockResolvedValue(mockPage),
      close: jest.fn().mockResolvedValue(undefined),
    };
    (puppeteer.launch as jest.Mock).mockResolvedValue(mockBrowser);

    await gerarPdfBase64('prova', {});

    expect(mockPage.setContent).toHaveBeenCalledWith(
      '<html><head><title>t</title></head><body></body></html>',
      expect.anything(),
    );
  });
});
