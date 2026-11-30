import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Aluno de teste do E2E de integracao das missoes. O mesmo id e criado no seed E2E
 * do Usuario-Service e usado na fixture de login da Web; mudar aqui exige mudar la
 * tambem. Nenhum outro teste usa esse aluno.
 */
export const ALUNO_MISSOES_E2E = { id: "aluno-missoes" } as const;

/**
 * Apaga tudo o que o aluno de teste das missoes acumulou no Quiz-Service (respostas,
 * rodadas, missoes, XP, elo, conquistas e moedas), deixando-o como um aluno que nunca
 * jogou. Esses registros sao criados sob demanda na primeira resposta, por isso nao
 * ha nada a recriar. Idempotente: serve para restaurar o estado antes de cada execucao
 * do E2E. So mexe nesse aluno; os demais dados ficam como estao.
 */
export async function restaurarAlunoMissoesE2E() {
  const usuarioId = ALUNO_MISSOES_E2E.id;
  const doAluno = { usuarioId };
  const doPeriodoDoAluno = { periodo: { usuarioId } };

  await prisma.$transaction([
    // Moedas e itens (acertos rendem moedas; conquistas podem render itens).
    prisma.usoItem.deleteMany({ where: doAluno }),
    prisma.transacaoMoeda.deleteMany({ where: doAluno }),
    prisma.inventarioItem.deleteMany({ where: doAluno }),
    prisma.carteiraMoedas.deleteMany({ where: doAluno }),
    // XP e elo (as transacoes referenciam rodadas, missoes e o progresso).
    prisma.transacaoXp.deleteMany({ where: doAluno }),
    prisma.eventoElo.deleteMany({ where: doAluno }),
    prisma.notificacaoElo.deleteMany({ where: doAluno }),
    prisma.progressoXp.deleteMany({ where: doAluno }),
    // Conquistas.
    prisma.desbloqueioConquista.deleteMany({ where: doAluno }),
    prisma.conquistaUsuario.deleteMany({ where: doAluno }),
    // Missoes diarias e semanais.
    prisma.eventoMissao.deleteMany({ where: doPeriodoDoAluno }),
    prisma.missaoUsuario.deleteMany({ where: doPeriodoDoAluno }),
    prisma.periodoMissoes.deleteMany({ where: doAluno }),
    // Respostas e rodadas de quiz.
    prisma.resolucaoQuestao.deleteMany({ where: doAluno }),
    prisma.tentativaQuiz.deleteMany({ where: doAluno }),
  ]);

  console.log("Aluno de teste das missoes restaurado.");
}

// `npm run prisma:seed:e2e:missoes`: restaura so o aluno de teste das missoes (usado
// pelo E2E de integracao das missoes antes de cada execucao).
if (require.main === module) {
  restaurarAlunoMissoesE2E()
    .then(() => prisma.$disconnect())
    .catch(async (erro: unknown) => {
      console.error(erro);
      await prisma.$disconnect();
      process.exit(1);
    });
}
