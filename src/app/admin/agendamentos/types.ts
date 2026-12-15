export type StatusAgendamento =
  | "pendente"
  | "confirmado"
  | "cancelado"
  | "concluido";

export type StatusServico = "pendente" | "desistiu" | "concluido";

export type ServicoAgendado = {
  id: number;
  nome: string;
  preco: number;
  precoCobrado: number;
  duracao: number;
  status: StatusServico;
};

export type Agendamento = {
  id: number;
  data: string;
  inicio: number;
  fim: number;
  status: StatusAgendamento;
  criadoEm: string;
  cliente: { id: number; nome: string; telefone: string };
  total: number;
  servicos: ServicoAgendado[];
};

export type AlteracaoAgendamento =
  | { acao: "confirmar"; agendamentoId: number }
  | { acao: "excluir"; agendamentoId: number }
  | {
      acao: "alterar-servico";
      agendamentoId: number;
      servicoId: number;
      statusServico: StatusServico;
    };
