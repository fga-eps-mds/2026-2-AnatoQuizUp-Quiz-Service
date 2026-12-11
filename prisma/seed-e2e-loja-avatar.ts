import { FonteMoeda, OrigemItemInventario, PrismaClient, TipoItemLoja } from "@prisma/client";

import { removerItensLegados } from "../src/modules/loja/itens-legados";
import { desconectarCatalogo, sincronizarCatalogo } from "./seed-catalogo";
import { impedirSeedDemonstrativoEmProducao } from "./guard-producao";
import { ehEntrypointDireto } from "./entrypoint.util";

const prisma = new PrismaClient();

/**
 * Alunos de teste dos E2E de loja e avatar (E2E.04). Os mesmos ids sao criados no
 * seed E2E do Usuario-Service e usados nas fixtures de login da Web; mudar aqui
 * exige mudar la tambem.
 */
export const ALUNOS_LOJA_AVATAR_E2E = {
  // Compra itens: saldo alto e nenhum item de avatar.
  comSaldo: { id: "aluno-loja-saldo", saldo: 5000 },
  // Tenta comprar sem saldo.
  semSaldo: { id: "aluno-loja-sem-saldo", saldo: 0 },
  // Ja possui um item de cada tipo de avatar e um fundo equipado.
  comItens: {
    id: "aluno-avatar-itens",
    saldo: 1000,
    itens: ["trancas", "chapeu-cowboy", "luva-goleiro", "bota-coturno"],
    fundoEquipado: "fundo-azul-noturno",
  },
  // Comprou um item legado e recebe o reembolso quando ele sai da loja.
  comItemLegado: { id: "aluno-loja-legado", saldo: 40, itemLegado: "icone-coruja", precoItemLegado: 60 },
} as const;

const IDS_ALUNOS = Object.values(ALUNOS_LOJA_AVATAR_E2E).map((aluno) => aluno.id);

/** Registra a compra de um item (transacao + inventario), como a loja faz. */
async function registrarCompra(usuarioId: string, codigo: string, equipado = false) {
  const item = await prisma.itemLoja.findUniqueOrThrow({ where: { codigo } });
  await prisma.transacaoMoeda.create({
    data: {
      usuarioId,
      itemLojaId: item.id,
      quantidade: -item.precoMoedas,
      quantidadeItem: 1,
      fonte: FonteMoeda.COMPRA_ITEM,
    },
  });
  await prisma.inventarioItem.create({
    data: { usuarioId, itemLojaId: item.id, origem: OrigemItemInventario.COMPRA, equipado },
  });
}

/**
 * Recria o estado dos alunos de teste da loja e do avatar, sem mexer nos demais
 * dados. Idempotente: serve tanto para o seed inicial quanto para restaurar o
 * estado entre cenarios E2E. Supoe o catalogo atual ja sincronizado.
 */
export async function semearLojaAvatarE2E() {
  impedirSeedDemonstrativoEmProducao("seed-e2e-loja-avatar.ts");

  // 1. Limpa so os dados dos alunos de teste.
  await prisma.usoItem.deleteMany({ where: { usuarioId: { in: IDS_ALUNOS } } });
  await prisma.transacaoMoeda.deleteMany({ where: { usuarioId: { in: IDS_ALUNOS } } });
  await prisma.inventarioItem.deleteMany({ where: { usuarioId: { in: IDS_ALUNOS } } });
  await prisma.carteiraMoedas.deleteMany({ where: { usuarioId: { in: IDS_ALUNOS } } });

  // 2. Carteiras.
  for (const aluno of Object.values(ALUNOS_LOJA_AVATAR_E2E)) {
    await prisma.carteiraMoedas.create({ data: { usuarioId: aluno.id, saldo: aluno.saldo } });
  }

  // 3. Aluno com itens: um de cada tipo de avatar e um fundo equipado.
  const { comItens } = ALUNOS_LOJA_AVATAR_E2E;
  for (const codigo of comItens.itens) {
    await registrarCompra(comItens.id, codigo);
  }
  await registrarCompra(comItens.id, comItens.fundoEquipado, true);

  // 4. Aluno com item legado: reativa o item, registra a compra e roda a mesma
  // remocao de itens legados do deploy, que devolve o ATP gasto.
  const { comItemLegado } = ALUNOS_LOJA_AVATAR_E2E;
  await prisma.itemLoja.upsert({
    where: { codigo: comItemLegado.itemLegado },
    update: { ativo: true, disponivelNaLoja: true, excluidoEm: null },
    create: {
      codigo: comItemLegado.itemLegado,
      nome: "Coruja",
      descricao: "Item legado usado no teste de reembolso.",
      tipo: TipoItemLoja.ICONE_PERFIL,
      precoMoedas: comItemLegado.precoItemLegado,
    },
  });
  await registrarCompra(comItemLegado.id, comItemLegado.itemLegado, true);
  const remocao = await removerItensLegados(prisma);

  console.log(
    `Alunos de teste da loja e do avatar prontos (${IDS_ALUNOS.length}); ` +
      `${remocao.moedasReembolsadas} ATP reembolsados pelo item legado.`,
  );
}

export const desconectarSeedLojaAvatarE2E = () => prisma.$disconnect();

// `npm run prisma:seed:e2e:loja-avatar`: restaura so os alunos de teste da loja e
// do avatar (usado pelos E2E entre cenarios), garantindo o catalogo atual antes.
if (ehEntrypointDireto("seed-e2e-loja-avatar")) {
  sincronizarCatalogo()
    .then(semearLojaAvatarE2E)
    .then(async () => {
      await desconectarSeedLojaAvatarE2E();
      await desconectarCatalogo();
    })
    .catch(async (erro: unknown) => {
      console.error(erro);
      await desconectarSeedLojaAvatarE2E();
      await desconectarCatalogo();
      process.exit(1);
    });
}
