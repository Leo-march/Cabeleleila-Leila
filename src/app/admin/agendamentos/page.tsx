"use client";

import { useEffect, useState } from "react";
import AgendamentoCard from "./components/AgendamentoCard";
import type { Agendamento, AlteracaoAgendamento } from "./types";

type Feedback = { tipo: "erro" | "sucesso"; texto: string };

async function requisitar<T>(
  url: string,
  opcoes: RequestInit,
  erroPadrao: string
): Promise<T> {
  const resposta = await fetch(url, opcoes);
  const dados: unknown = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    const mensagem =
      typeof dados === "object" &&
      dados !== null &&
      "erro" in dados &&
      typeof dados.erro === "string"
        ? dados.erro
        : erroPadrao;
    throw new Error(mensagem);
  }

  return dados as T;
}

export default function AgendamentosPage() {
  const [agendamentos, setAgendamentos] = useState<Agendamento[] | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [recarregar, setRecarregar] = useState(0);
  const [buscaCliente, setBuscaCliente] = useState("");
  const [dataSelecionada, setDataSelecionada] = useState("");
  const [servicoSelecionado, setServicoSelecionado] = useState("todos");

  useEffect(() => {
    const controller = new AbortController();

    requisitar<Agendamento[]>(
      "/api/admin/agendamentos",
      { signal: controller.signal },
      "Não foi possível carregar os agendamentos."
    )
      .then(setAgendamentos)
      .catch((erro: unknown) => {
        if (!controller.signal.aborted) {
          setFeedback({
            tipo: "erro",
            texto:
              erro instanceof Error
                ? erro.message
                : "Não foi possível carregar os agendamentos.",
          });
        }
      });

    return () => controller.abort();
  }, [recarregar]);

  async function atualizarAgendamento(dados: AlteracaoAgendamento) {
    setSalvando(true);
    setFeedback(null);

    try {
      const resultado = await requisitar<{ mensagem?: string }>(
        "/api/admin/agendamentos",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dados),
        },
        "Não foi possível salvar a alteração."
      );
      setFeedback({
        tipo: "sucesso",
        texto: resultado.mensagem ?? "Alteração salva.",
      });
      setRecarregar((atual) => atual + 1);
    } catch (erro: unknown) {
      setFeedback({
        tipo: "erro",
        texto:
          erro instanceof Error
            ? erro.message
            : "Não foi possível salvar a alteração.",
      });
    } finally {
      setSalvando(false);
    }
  }

  function excluirAgendamento(id: number) {
    if (
      window.confirm(
        "Excluir este agendamento também o removerá do histórico do cliente. Deseja continuar?"
      )
    ) {
      atualizarAgendamento({ acao: "excluir", agendamentoId: id });
    }
  }

  const resumo = agendamentos
    ? [
        ["Total", agendamentos.length, "text-slate-900"],
        [
          "Pendentes",
          agendamentos.filter((item) => item.status === "pendente").length,
          "text-amber-800",
        ],
        [
          "Confirmados",
          agendamentos.filter((item) => item.status === "confirmado").length,
          "text-emerald-800",
        ],
      ]
    : [];
  const servicos = new Map<number, string>();
  for (const agendamento of agendamentos ?? []) {
    for (const servico of agendamento.servicos) {
      servicos.set(servico.id, servico.nome);
    }
  }

  const buscaNormalizada = buscaCliente.trim().toLocaleLowerCase("pt-BR");
  const buscaTelefone = buscaCliente.replace(/\D/g, "");
  const agendamentosFiltrados = (agendamentos ?? []).filter((agendamento) => {
    const nomeCombina = agendamento.cliente.nome
      .toLocaleLowerCase("pt-BR")
      .includes(buscaNormalizada);
    const telefoneCombina =
      buscaTelefone.length > 0 &&
      agendamento.cliente.telefone.replace(/\D/g, "").includes(buscaTelefone);
    const clienteCombina =
      buscaNormalizada.length === 0 || nomeCombina || telefoneCombina;
    const dataCombina =
      dataSelecionada.length === 0 || agendamento.data === dataSelecionada;
    const servicoCombina =
      servicoSelecionado === "todos" ||
      agendamento.servicos.some(
        (servico) => String(servico.id) === servicoSelecionado
      );
    return clienteCombina && dataCombina && servicoCombina;
  });

  function limparFiltros() {
    setBuscaCliente("");
    setDataSelecionada("");
    setServicoSelecionado("todos");
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-amber-800">
          Administração
        </p>
        <h1 className="text-3xl font-bold text-slate-900">Agendamentos</h1>
        <p className="text-slate-700">
          Consulte os horários, clientes e serviços agendados.
        </p>
      </header>

      {agendamentos && (
        <section
          aria-label="Resumo dos agendamentos"
          className="grid gap-3 sm:grid-cols-3"
        >
          {resumo.map(([titulo, quantidade, cor]) => (
            <div
              key={titulo}
              className="rounded-xl border border-slate-200 bg-white/95 p-4 shadow-sm"
            >
              <p className="text-sm text-slate-600">{titulo}</p>
              <p className={`mt-1 text-2xl font-bold ${cor}`}>{quantidade}</p>
            </div>
          ))}
        </section>
      )}

      {feedback && (
        <p
          role={feedback.tipo === "erro" ? "alert" : "status"}
          className={`rounded-xl border p-4 ${
            feedback.tipo === "erro"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {feedback.texto}
        </p>
      )}

      {agendamentos === null && !feedback && (
        <p role="status" className="rounded-xl bg-white/95 p-6 text-slate-700">
          Carregando agendamentos...
        </p>
      )}

      {agendamentos?.length === 0 && (
        <p className="rounded-xl bg-white/95 p-6 text-slate-700">
          Ainda não há agendamentos para exibir.
        </p>
      )}

      {agendamentos && (
        <section
          aria-label="Pesquisar agendamentos"
          className="grid gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-4"
        >
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-700">
            Buscar cliente por nome ou telefone
            <input
              type="search"
              value={buscaCliente}
              onChange={(evento) => setBuscaCliente(evento.target.value)}
              placeholder="Ex.: Ana ou telefone"
              className="min-w-0 rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Filtrar por data
            <input
              type="date"
              value={dataSelecionada}
              onChange={(evento) => setDataSelecionada(evento.target.value)}
              className="rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-700">
            Filtrar por serviço
            <select
              value={servicoSelecionado}
              onChange={(evento) => setServicoSelecionado(evento.target.value)}
              className="min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2"
            >
              <option value="todos">Todos os serviços</option>
              {Array.from(servicos.entries())
                .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"))
                .map(([id, nome]) => (
                  <option key={id} value={id}>
                    {nome}
                  </option>
                ))}
            </select>
          </label>
          <button
            type="button"
            onClick={limparFiltros}
            className="self-end rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Limpar filtros
          </button>
        </section>
      )}

      {agendamentos && agendamentos.length > 0 && (
        <section aria-label="Lista de agendamentos" className="space-y-4">
          <h2 className="font-semibold text-slate-900">
            Resultados ({agendamentosFiltrados.length})
          </h2>
          {agendamentosFiltrados.length === 0 ? (
            <p role="status" className="rounded-xl bg-white/95 p-5 text-slate-700">
              Nenhum agendamento corresponde aos filtros.
            </p>
          ) : (
            agendamentosFiltrados.map((agendamento) => (
              <AgendamentoCard
                key={agendamento.id}
                agendamento={agendamento}
                acaoEmAndamento={salvando}
                onConfirmar={(id) =>
                  atualizarAgendamento({ acao: "confirmar", agendamentoId: id })
                }
                onExcluir={excluirAgendamento}
                onAlterarServico={(agendamentoId, servicoId, statusServico) =>
                  atualizarAgendamento({
                    acao: "alterar-servico",
                    agendamentoId,
                    servicoId,
                    statusServico,
                  })
                }
              />
            ))
          )}
        </section>
      )}
    </main>
  );
}
