jest.mock('dotenv', () => ({
  config: jest.fn(),
}));

describe('Configuração de Variáveis de Ambiente (env.ts)', () => {
  const envOriginal = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { NODE_ENV: 'test' };
  });

  afterAll(() => {
    process.env = envOriginal;
  });

  // 👇 Adicionamos o 'async' aqui
  it('deve carregar as variáveis de ambiente com sucesso aplicando defaults de teste', async () => {
    process.env.NODE_ENV = 'test';

    const { env } = await import('../../../src/config/env');

    expect(env.NODE_ENV).toBe('test');
    expect(env.JWT_SECRET_KEY).toBe('test-secret');
  });

  it('deve aplicar os defaults de producao (auto-provisionamento ligado, deploy nao-producao)', async () => {
    process.env.NODE_ENV = 'test';

    const { env } = await import('../../../src/config/env');

    expect(env.STORAGE_AUTO_PROVISION).toBe(true);
    expect(env.ANATOQUIZUP_PRODUCTION).toBe(false);
    expect(env.PDF_ASSET_BASE_URL).toBeUndefined();
  });

  it('deve interpretar STORAGE_AUTO_PROVISION=false e ANATOQUIZUP_PRODUCTION=true', async () => {
    process.env.NODE_ENV = 'test';
    process.env.STORAGE_AUTO_PROVISION = 'false';
    process.env.ANATOQUIZUP_PRODUCTION = 'true';
    process.env.PDF_ASSET_BASE_URL = 'http://web:8080';

    const { env } = await import('../../../src/config/env');

    expect(env.STORAGE_AUTO_PROVISION).toBe(false);
    expect(env.ANATOQUIZUP_PRODUCTION).toBe(true);
    expect(env.PDF_ASSET_BASE_URL).toBe('http://web:8080');
  });

  it('deve lançar erro se variáveis obrigatórias estiverem faltando no ambiente de produção', async () => {
    process.env.NODE_ENV = 'production';

    await expect(async () => {
      await import('../../../src/config/env');
    }).rejects.toThrow(/Invalid environment variables/);
  });
});