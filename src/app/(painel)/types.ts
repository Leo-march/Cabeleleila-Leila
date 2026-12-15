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

export type AgendamentoCliente = {
  id: number;
  data: string;
  inicio: number;
  fim: number;
  status: StatusAgendamento;
  criadoEm: string;
  total: number;
  servicos: ServicoAgendado[];
};

export type ServicoDisponivel = {
  id: number;
  nome: string;
  preco: number;
  duracao_min: number;
};
