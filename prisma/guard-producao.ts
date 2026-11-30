// Bloqueia seeds demonstrativos (apagam/recriam dados fake) de rodar em producao.
// O seed real de producao e o catalogo (seed-catalogo.ts), que e idempotente e nao chama isto.
export function impedirSeedDemonstrativoEmProducao(nomeSeed: string): void {
  if (process.env.ANATOQUIZUP_PRODUCTION === "true") {
    throw new Error(
      `Seed demonstrativo "${nomeSeed}" bloqueado: ANATOQUIZUP_PRODUCTION=true.`,
    );
  }
}
