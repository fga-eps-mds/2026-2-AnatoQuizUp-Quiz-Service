// O build empacota varios scripts de seed no mesmo esbuild --bundle. Um modulo
// importado por outro entry point fica flattenado no escopo do entry real, entao
// `require.main === module` fica true tambem dentro da copia importada -- o
// auto-run de um script dispara de novo (em paralelo) quando ele e so uma
// dependencia de outro (ex.: seed-catalogo.ts importado por seed.ts).
// process.argv[1] reflete o script que o node de fato recebeu, bundle ou nao.
export function ehEntrypointDireto(nomeBase: string): boolean {
  const executado = process.argv[1];

  if (!executado) {
    return false;
  }

  const nomeArquivo = executado.replace(/\\/g, "/").split("/").pop() ?? "";

  return nomeArquivo === `${nomeBase}.ts` || nomeArquivo === `${nomeBase}.js`;
}
