"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AgendamentoCliente } from "../types";
import {
  dataDoAgendamento,
  formatarData,
  formatarHora,
  formatarMoeda,
} from "../../../lib/formatacao";

export default function HomePage() {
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

  const proximos = (agendamentos ?? [])
    .filter(
      (agendamento) =>
        agendamento.status !== "cancelado" &&
        agendamento.status !== "concluido" &&
        dataDoAgendamento(agendamento) >= new Date()
    )
    .sort(
      (a, b) =>
        dataDoAgendamento(a).getTime() - dataDoAgendamento(b).getTime()
    );
  const proximo = proximos[0];

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 text-slate-900">
      <header className="rounded-xl bg-[#E0CE00] p-6">
        <p className="text-sm font-semibold uppercase tracking-wide">
          Espaço do cliente
        </p>
        <h1 className="mt-2 text-3xl font-bold">Bem-vindo!</h1>
        <p className="mt-2">
          Aqui você pode acompanhar seus horários e cuidar dos seus agendamentos.
        </p>
      </header>

      <nav aria-label="Atalhos" className="grid gap-3 sm:grid-cols-3">
        <Link
          href="/agendamentos"
          className="rounded-xl bg-white p-5 font-semibold shadow-sm hover:bg-neutral-50"
        >
          Agendar ou alterar horário
        </Link>
        <Link
          href="/calendario"
          className="rounded-xl bg-white p-5 font-semibold shadow-sm hover:bg-neutral-50"
        >
          Ver meu calendário
        </Link>
        <Link
          href="/historico"
          className="rounded-xl bg-white p-5 font-semibold shadow-sm hover:bg-neutral-50"
        >
          Consultar histórico
        </Link>
      </nav>

      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold">Próximo agendamento</h2>
        {erro && (
          <p role="alert" className="mt-3 text-rose-700">
            Não foi possível carregar seus agendamentos.
          </p>
        )}
        {agendamentos === null && !erro && <p className="mt-3">Carregando...</p>}
        {agendamentos && !proximo && (
          <p className="mt-3">Você ainda não tem um próximo agendamento.</p>
        )}
        {proximo && (
          <div className="mt-3 space-y-1">
            <p>
              {formatarData(proximo.data)} às{" "}
              {formatarHora(proximo.inicio)}
            </p>
            <p>
              {proximo.servicos.map((servico) => servico.nome).join(", ")}
            </p>
            <p className="font-semibold">
              Total: {formatarMoeda(proximo.total)}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
