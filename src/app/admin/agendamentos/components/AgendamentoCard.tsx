import type {
  Agendamento,
  StatusAgendamento,
  StatusServico,
} from "../types";
import {
  formatarData,
  formatarHora,
  formatarMoeda,
} from "../../../../lib/formatacao";

type Props = {
  agendamento: Agendamento;
  acaoEmAndamento: boolean;
  onConfirmar: (id: number) => void;
  onExcluir: (id: number) => void;
  onAlterarServico: (
    agendamentoId: number,
    servicoId: number,
    status: StatusServico
  ) => void;
};

const nomesStatus: Record<StatusAgendamento | StatusServico, string> = {
  pendente: "Pendente",
  confirmado: "Confirmado",
  cancelado: "Cancelado",
  concluido: "Concluído",
  desistiu: "Desistido",
};

const coresStatus: Record<StatusAgendamento | StatusServico, string> = {
  pendente: "bg-amber-100 text-amber-800",
  confirmado: "bg-emerald-100 text-emerald-800",
  cancelado: "bg-rose-100 text-rose-800",
  concluido: "bg-sky-100 text-sky-800",
  desistiu: "bg-slate-200 text-slate-700",
};

function EtiquetaStatus({
  status,
}: {
  status: StatusAgendamento | StatusServico;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${coresStatus[status]}`}
    >
      {nomesStatus[status]}
    </span>
  );
}

export default function AgendamentoCard({
  agendamento,
  acaoEmAndamento,
  onConfirmar,
  onExcluir,
  onAlterarServico,
}: Props) {
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Agendamento #{agendamento.id}
            </h2>
            <EtiquetaStatus status={agendamento.status} />
          </div>
          <p className="font-medium text-slate-800">{agendamento.cliente.nome}</p>
          <p className="text-sm text-slate-600">{agendamento.cliente.telefone}</p>
        </div>

        <div className="sm:text-right">
          <p className="font-semibold text-slate-900">
            {formatarData(agendamento.data)}
          </p>
          <p className="text-slate-700">
            {formatarHora(agendamento.inicio)}–{formatarHora(agendamento.fim)}
          </p>
          <p className="mt-2 text-lg font-bold text-slate-900">
            {formatarMoeda(agendamento.total)}
          </p>
          {agendamento.status === "pendente" && (
            <button
              type="button"
              disabled={acaoEmAndamento}
              onClick={() => onConfirmar(agendamento.id)}
              className="mt-3 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Confirmar agendamento
            </button>
          )}
          <button
            type="button"
            disabled={acaoEmAndamento}
            onClick={() => onExcluir(agendamento.id)}
            className="mt-3 rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 sm:ml-2"
          >
            Excluir agendamento
          </button>
        </div>
      </div>

      <div className="space-y-3 p-5">
        <h3 className="text-sm font-semibold text-slate-700">Serviços</h3>
        <ul className="space-y-2">
          {agendamento.servicos.map((servico) => (
            <li
              key={`${agendamento.id}-${servico.id}`}
              className="flex flex-col gap-2 rounded-lg bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium text-slate-900">{servico.nome}</p>
                <p className="text-sm text-slate-600">
                  {servico.duracao} min ·{" "}
                  {servico.status === "desistiu" ? (
                    <>
                      <s>{formatarMoeda(servico.preco)}</s>{" "}
                      {formatarMoeda(servico.precoCobrado)} (50%)
                    </>
                  ) : (
                    formatarMoeda(servico.preco)
                  )}
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:items-end">
                <EtiquetaStatus status={servico.status} />
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  Status do serviço
                  <select
                    value={servico.status}
                    disabled={
                      acaoEmAndamento || agendamento.status === "concluido"
                    }
                    onChange={(evento) => {
                      const status = evento.target.value;
                      if (
                        status === "pendente" ||
                        status === "desistiu" ||
                        status === "concluido"
                      ) {
                        onAlterarServico(
                          agendamento.id,
                          servico.id,
                          status
                        );
                      }
                    }}
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 disabled:cursor-not-allowed disabled:bg-slate-100"
                  >
                    <option value="pendente">Pendente</option>
                    <option value="desistiu">Desistido</option>
                    <option value="concluido">Concluído</option>
                  </select>
                </label>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-xs text-slate-500">
          Criado em {agendamento.criadoEm}
        </p>
      </div>
    </article>
  );
}
