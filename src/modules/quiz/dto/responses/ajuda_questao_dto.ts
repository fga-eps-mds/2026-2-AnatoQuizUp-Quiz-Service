// Resposta do endpoint de ajuda: estatistica agregada (todos os alunos) e o saiba
// mais da questao, para o modal de ajuda exibido ANTES de responder.
// totalRespostas 0 -> percentuais null (nao ha base para calcular).
export type AjudaQuestaoDto = {
  questaoId: string;
  totalRespostas: number;
  percentualAcerto: number | null;
  percentualErro: number | null;
  saibaMais: string | null;
};
