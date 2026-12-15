"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AgendamentoCliente, StatusAgendamento } from "../types";
import {
  dataDoAgendamento,
  formatarData,
  formatarHora,
  formatarMoeda,
} from "../../../lib/formatacao";

const nomesStatus: Record<StatusAgendamento, string> = {
  pendente: "Aguardando confirmação",
  confirmado: "Confirmado",
  cancelado: "Cancelado",
  concluido: "Concluído",
};

export default function HistoricoPage() {
  const [agendamentos, setAgendamentos] = useState<AgendamentoCliente[] | null>(
    null
  );
  const [erro, setErro] = useState(false);

  useEffect(() => {
    fetch("/api/meus-agendamentos")
      .then((resposta) => {
        if (!resposta.ok) throw new Error("Falha ao carregar agendamentos");
        return resposta.json();
      })
      .then((dados: AgendamentoCliente[]) => setAgendamentos(dados))
      .catch(() => setErro(true));
  }, []);

  const historico = (agendamentos ?? [])
    .filter(
      (agendamento) =>
        agendamento.status === "cancelado" ||
        agendamento.status === "concluido" ||
        dataDoAgendamento(agendamento) < new Date()
    )
    .sort(
      (a, b) =>
        dataDoAgendamento(b).getTime() - dataDoAgendamento(a).getTime()
    );

  return (
    <main className="mx-auto max-w-5xl space-y-5 p-4 text-slate-900">
      <header>
        <h1 className="text-3xl font-bold">Histórico de agendamentos</h1>
        <p className="mt-2 text-slate-700">
          Veja os atendimentos anteriores e os agendamentos cancelados.
        </p>
      </header>

      {erro && (
        <p role="alert" className="rounded-lg bg-rose-50 p-4 text-rose-800">
          Não foi possível carregar seu histórico.
        </p>
      )}
      {agendamentos === null && !erro && (
        <p className="rounded-lg bg-white p-4">Carregando histórico...</p>
      )}
      {agendamentos && historico.length === 0 && (
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p>Você ainda não tem agendamentos no histórico.</p>
          <Link
            href="/agendamentos"
            className="mt-3 inline-block rounded-lg bg-black px-4 py-2 text-white"
          >
            Fazer um agendamento
          </Link>
        </div>
      )}

      <ul className="space-y-3">
        {historico.map((agendamento) => (
          <li
            key={agendamento.id}
            className="rounded-xl bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  {formatarData(agendamento.data)}{" "}
                  às {formatarHora(agendamento.inicio)}
                </h2>
                <p className="mt-1 text-sm">
                  {nomesStatus[agendamento.status]}
                </p>
              </div>
              <p className="font-semibold">
                Total: {formatarMoeda(agendamento.total)}
              </p>
            </div>
            <ul className="mt-3 list-disc pl-5 text-sm">
              {agendamento.servicos.map((servico) => (
                <li key={servico.id}>
                  {servico.nome}
                  {servico.status === "desistiu" &&
                    ` (desistido, ${formatarMoeda(servico.precoCobrado)})`}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </main>
  );
}
