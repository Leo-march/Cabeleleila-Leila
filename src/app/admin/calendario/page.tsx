"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { DayPicker } from "react-day-picker";
import { ptBR } from "react-day-picker/locale";
import "react-day-picker/style.css";
import { formatarData, formatarHora } from "../../../lib/formatacao";
import type { Agendamento } from "../agendamentos/types";

const estiloMiniCalendario = {
  "--rdp-day-width": "clamp(1rem, 4vw, 2rem)",
  "--rdp-day-height": "clamp(1.5rem, 4vw, 2rem)",
  "--rdp-day_button-width": "var(--rdp-day-width)",
  "--rdp-day_button-height": "var(--rdp-day-height)",
  "--rdp-nav_button-width": "clamp(1.25rem, 4vw, 2rem)",
  "--rdp-nav_button-height": "clamp(1.25rem, 4vw, 2rem)",
  "--rdp-nav-height": "2.25rem",
  fontSize: "clamp(0.7rem, 1.8vw, 0.875rem)",
} as CSSProperties;

function dataDeHoje() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function dataDaTela(data: Date) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function dataDoCalendario(data: string) {
  const [ano, mes, dia] = data.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

function statusLegivel(status: string) {
  const nomes: Record<string, string> = {
    pendente: "Pendente",
    confirmado: "Confirmado",
    cancelado: "Cancelado",
    concluido: "Concluído",
    desistiu: "Desistido",
  };
  return nomes[status] ?? status;
}

function mensagemDaResposta(dados: unknown, padrao: string) {
  if (
    typeof dados === "object" &&
    dados !== null &&
    "erro" in dados &&
    typeof dados.erro === "string"
  ) {
    return dados.erro;
  }
  if (
    typeof dados === "object" &&
    dados !== null &&
    "mensagem" in dados &&
    typeof dados.mensagem === "string"
  ) {
    return dados.mensagem;
  }
  return padrao;
}

function segundaDaSemana(data: string) {
  const dia = dataDoCalendario(data);
  const diasDesdeSegunda = (dia.getDay() + 6) % 7;
  dia.setDate(dia.getDate() - diasDesdeSegunda);
  return dataDaTela(dia);
}

function domingoDaSemana(segunda: string) {
  const dia = dataDoCalendario(segunda);
  dia.setDate(dia.getDate() + 6);
  return dataDaTela(dia);
}

function CartaoAgendamento({
  agendamento,
  aoSalvar,
}: {
  agendamento: Agendamento;
  aoSalvar: () => void;
}) {
  const [data, setData] = useState(agendamento.data);
  const [hora, setHora] = useState(formatarHora(agendamento.inicio));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const bloqueado =
    agendamento.status === "cancelado" || agendamento.status === "concluido";

  async function salvarHorario(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setSalvando(true);
    setErro(null);
    setMensagem(null);

    const [horaEscolhida, minutoEscolhido] = hora.split(":").map(Number);
    const inicio = horaEscolhida * 60 + minutoEscolhido;

    try {
      const resposta = await fetch("/api/admin/agendamentos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          acao: "remarcar",
          agendamentoId: agendamento.id,
          data,
          inicio,
        }),
      });
      const dados: unknown = await resposta.json().catch(() => null);

      if (!resposta.ok) {
        throw new Error(
          mensagemDaResposta(dados, "Não foi possível remarcar o agendamento.")
        );
      }

      setMensagem(mensagemDaResposta(dados, "Horário atualizado."));
      aoSalvar();
    } catch (erroRecebido) {
      setErro(
        erroRecebido instanceof Error
          ? erroRecebido.message
          : "Não foi possível remarcar o agendamento."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <article className="rounded-xl border border-slate-200 bg-white/95 p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            {formatarHora(agendamento.inicio)} · {agendamento.cliente.nome}
          </h3>
          <p className="text-sm text-slate-600">{agendamento.cliente.telefone}</p>
        </div>
        <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          {statusLegivel(agendamento.status)}
        </span>
      </div>

      <ul className="my-4 space-y-1 text-sm text-slate-700">
        {agendamento.servicos.map((servico) => (
          <li key={`${agendamento.id}-${servico.id}`}>
            {servico.nome} · {servico.duracao} min
            {servico.status === "desistiu" ? " · desistido" : ""}
          </li>
        ))}
      </ul>

      <form onSubmit={salvarHorario} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Data
          <input
            type="date"
            required
            min={dataDeHoje()}
            value={data}
            disabled={bloqueado || salvando}
            onChange={(evento) => setData(evento.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Horário de início
          <input
            type="time"
            required
            min="13:00"
            max="20:30"
            step={1800}
            value={hora}
            disabled={bloqueado || salvando}
            onChange={(evento) => setHora(evento.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={bloqueado || salvando}
          className="self-end rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {salvando ? "Salvando..." : "Salvar horário"}
        </button>
      </form>

      {bloqueado && (
        <p className="mt-3 text-sm text-slate-500">
          Agendamentos cancelados ou concluídos não podem ser remarcados.
        </p>
      )}
      {erro && <p role="alert" className="mt-3 text-sm text-rose-700">{erro}</p>}
      {mensagem && (
        <p role="status" className="mt-3 text-sm text-emerald-700">{mensagem}</p>
      )}
    </article>
  );
}

export default function CalendarioPage() {
  const [agendamentos, setAgendamentos] = useState<Agendamento[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [diaSelecionado, setDiaSelecionado] = useState<Date | undefined>();
  const [clienteBusca, setClienteBusca] = useState("");
  const [servicoSelecionado, setServicoSelecionado] = useState("todos");
  const [recarregar, setRecarregar] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function carregarAgendamentos() {
      try {
        const resposta = await fetch("/api/admin/agendamentos", {
          signal: controller.signal,
        });
        if (!resposta.ok) {
          const dados: unknown = await resposta.json().catch(() => null);
          throw new Error(
            mensagemDaResposta(dados, "Não foi possível carregar o calendário.")
          );
        }

        const dados: Agendamento[] = await resposta.json();
        setAgendamentos(dados);
      } catch (erroRecebido) {
        if (controller.signal.aborted) return;
        setErro(
          erroRecebido instanceof Error
            ? erroRecebido.message
            : "Não foi possível carregar o calendário."
        );
      }
    }

    carregarAgendamentos();
    return () => controller.abort();
  }, [recarregar]);

  const servicos = new Map<number, string>();
  for (const agendamento of agendamentos ?? []) {
    for (const servico of agendamento.servicos) {
      servicos.set(servico.id, servico.nome);
    }
  }

  const hoje = dataDeHoje();
  const gruposDaSemana = new Map<string, Agendamento[]>();
  for (const agendamento of agendamentos ?? []) {
    const temServicoAtivo = agendamento.servicos.some(
      (servico) => servico.status !== "desistiu"
    );
    if (
      agendamento.data < hoje ||
      agendamento.status === "cancelado" ||
      agendamento.status === "concluido" ||
      !temServicoAtivo
    ) {
      continue;
    }

    const segunda = segundaDaSemana(agendamento.data);
    const chave = `${agendamento.cliente.id}-${segunda}`;
    const grupo = gruposDaSemana.get(chave) ?? [];
    grupo.push(agendamento);
    gruposDaSemana.set(chave, grupo);
  }

  const sugestoes = Array.from(gruposDaSemana.values()).filter(
    (grupo) => grupo.length > 1
  );

  const dataFiltrada = diaSelecionado ? dataDaTela(diaSelecionado) : null;
  const busca = clienteBusca.trim().toLocaleLowerCase("pt-BR");
  const agendamentosFiltrados = (agendamentos ?? []).filter((agendamento) => {
    const combinaCliente =
      busca.length === 0 ||
      agendamento.cliente.nome.toLocaleLowerCase("pt-BR").includes(busca) ||
      agendamento.cliente.telefone.includes(busca);
    const combinaServico =
      servicoSelecionado === "todos" ||
      agendamento.servicos.some(
        (servico) => String(servico.id) === servicoSelecionado
      );
    const combinaData = dataFiltrada === null || agendamento.data === dataFiltrada;
    return combinaCliente && combinaServico && combinaData;
  });

  return (
    <main className="mx-auto max-w-6xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-amber-800">
          Administração
        </p>
        <h1 className="text-3xl font-bold text-slate-900">Calendário</h1>
        <p className="text-slate-700">
          Consulte, filtre e ajuste os horários dos agendamentos.
        </p>
      </header>

      {erro && (
        <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">
          {erro}
        </p>
      )}

      {agendamentos === null && !erro && (
        <p role="status" className="rounded-xl bg-white/95 p-6 text-slate-700">
          Carregando calendário...
        </p>
      )}

      {agendamentos && (
        <>
          {sugestoes.length > 0 && (
            <section
              aria-label="Sugestões para unificar serviços"
              className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/95 p-5"
            >
              <h2 className="text-lg font-bold text-amber-950">
                Sugestões de unificação
              </h2>
              <p className="text-sm text-amber-900">
                Estes clientes têm mais de um agendamento ativo na mesma semana.
                Os horários não foram unificados.
                Entre em contato com o cliente para combinar os horários antes de alterar os agendamentos.
              </p>
              {sugestoes.map((grupo) => {
                const segunda = segundaDaSemana(grupo[0].data);
                const domingo = domingoDaSemana(segunda);
                return (
                  <div
                    key={`${grupo[0].cliente.id}-${segunda}`}
                    className="rounded-lg bg-white p-4"
                  >
                    <p className="font-semibold text-slate-900">
                      {grupo[0].cliente.nome} · semana de {formatarData(segunda)} a{" "}
                      {formatarData(domingo)}
                    </p>
                    <ul className="mt-2 space-y-1 text-sm text-slate-700">
                      {grupo.map((agendamento) => (
                        <li key={agendamento.id}>
                          {formatarData(agendamento.data)} —{" "}
                          {agendamento.servicos
                            .filter((servico) => servico.status !== "desistiu")
                            .map((servico) => servico.nome)
                            .join(", ")}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </section>
          )}

          <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            <aside className="h-fit space-y-3 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-sm">
              <h2 className="font-semibold text-slate-900">Escolher dia</h2>
              <DayPicker
                mode="single"
                locale={ptBR}
                selected={diaSelecionado}
                onSelect={setDiaSelecionado}
                className="mx-auto"
                style={estiloMiniCalendario}
              />
              <button
                type="button"
                onClick={() => setDiaSelecionado(undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Mostrar todos os dias
              </button>
            </aside>

            <section className="space-y-4">
              <div className="grid gap-3 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-sm sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                  Buscar cliente por nome ou telefone
                  <input
                    type="search"
                    value={clienteBusca}
                    onChange={(evento) => setClienteBusca(evento.target.value)}
                    placeholder="Ex.: Ana ou telefone"
                    className="rounded-md border border-slate-300 px-3 py-2"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                  Filtrar por serviço
                  <select
                    value={servicoSelecionado}
                    onChange={(evento) => setServicoSelecionado(evento.target.value)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-2"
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
              </div>

              <h2 className="font-semibold text-slate-900">
                {dataFiltrada ? `Agendamentos de ${formatarData(dataFiltrada)}` : "Todos os agendamentos"}
                <span className="ml-2 text-sm font-normal text-slate-600">
                  ({agendamentosFiltrados.length})
                </span>
              </h2>

              {agendamentosFiltrados.length === 0 && (
                <p className="rounded-xl bg-white/95 p-5 text-slate-700">
                  Não há agendamentos que correspondam a esses filtros.
                </p>
              )}

              {agendamentosFiltrados.map((agendamento) => (
                <CartaoAgendamento
                  key={agendamento.id}
                  agendamento={agendamento}
                  aoSalvar={() => setRecarregar((valor) => valor + 1)}
                />
              ))}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
