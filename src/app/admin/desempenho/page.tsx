"use client";

import { useEffect, useMemo, useState } from "react";
import type { Agendamento } from "../agendamentos/types";

type Periodo = "semana" | "mes" | "ano";
type ItemRanking = { nome: string; quantidade: number };

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const dataLegivel = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
});
const nomesDias = [
  "domingo",
  "segunda-feira",
  "terça-feira",
  "quarta-feira",
  "quinta-feira",
  "sexta-feira",
  "sábado",
];

function chaveData(data: Date) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function criarData(data: string) {
  const [ano, mes, dia] = data.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

function obterLimites(data: Date, periodo: Periodo) {
  const inicio = new Date(data.getFullYear(), data.getMonth(), data.getDate());
  const fim = new Date(inicio);

  if (periodo === "semana") {
    inicio.setDate(inicio.getDate() - ((inicio.getDay() + 6) % 7));
    fim.setTime(inicio.getTime());
    fim.setDate(fim.getDate() + 7);
  } else if (periodo === "mes") {
    inicio.setDate(1);
    fim.setTime(inicio.getTime());
    fim.setMonth(fim.getMonth() + 1);
  } else {
    inicio.setMonth(0, 1);
    fim.setTime(inicio.getTime());
    fim.setFullYear(fim.getFullYear() + 1);
  }

  return {
    inicio: chaveData(inicio),
    fim: chaveData(fim),
    dataInicio: inicio,
    dataFim: fim,
  };
}

function rotuloPeriodo(data: Date, periodo: Periodo) {
  if (periodo === "mes") {
    return new Intl.DateTimeFormat("pt-BR", {
      month: "long",
      year: "numeric",
    }).format(data);
  }
  if (periodo === "ano") return String(data.getFullYear());

  const { dataInicio, dataFim } = obterLimites(data, periodo);
  const ultimoDia = new Date(dataFim);
  ultimoDia.setDate(ultimoDia.getDate() - 1);
  return `${dataLegivel.format(dataInicio)} – ${dataLegivel.format(ultimoDia)}`;
}

function moverPeriodo(data: Date, periodo: Periodo, direcao: -1 | 1) {
  const novaData = new Date(data);
  if (periodo === "semana") novaData.setDate(novaData.getDate() + 7 * direcao);
  if (periodo === "mes") novaData.setMonth(novaData.getMonth() + direcao, 1);
  if (periodo === "ano") novaData.setFullYear(novaData.getFullYear() + direcao, 0, 1);
  return novaData;
}

function formatarHora(minutos: number) {
  const hora = String(Math.floor(minutos / 60)).padStart(2, "0");
  const minuto = String(minutos % 60).padStart(2, "0");
  return `${hora}:${minuto}`;
}

function somarValor(atual: number, proximo: number) {
  return Math.round((atual + proximo + Number.EPSILON) * 100) / 100;
}

function calcularIndicadores(agendamentos: Agendamento[], data: Date, periodo: Periodo) {
  const limites = obterLimites(data, periodo);
  const doPeriodo = agendamentos.filter(
    (agendamento) =>
      agendamento.data >= limites.inicio && agendamento.data < limites.fim
  );
  const servicos = doPeriodo.flatMap((agendamento) => agendamento.servicos);
  let receitaRealizada = 0;
  let receitaPrevista = 0;
  let desistencias = 0;
  const contagemServicos = new Map<number, ItemRanking>();
  const contagemDias = Array.from({ length: 7 }, (_, dia) => ({
    nome: nomesDias[(dia + 1) % 7],
    quantidade: 0,
  }));
  const contagemHorarios = new Map<number, number>();

  for (const servico of servicos) {
    if (servico.status === "desistiu") {
      desistencias += 1;
      receitaRealizada = somarValor(receitaRealizada, servico.precoCobrado);
    } else if (servico.status === "concluido") {
      receitaRealizada = somarValor(receitaRealizada, servico.precoCobrado);
    } else {
      receitaPrevista = somarValor(receitaPrevista, servico.preco);
    }

    const atual = contagemServicos.get(servico.id);
    contagemServicos.set(servico.id, {
      nome: servico.nome,
      quantidade: (atual?.quantidade ?? 0) + 1,
    });
  }

  for (const agendamento of doPeriodo) {
    const servicosAtivos = agendamento.servicos.filter(
      (servico) => servico.status !== "desistiu"
    );
    if (servicosAtivos.length === 0) continue;

    const dataAgendamento = criarData(agendamento.data);
    const indiceDia = (dataAgendamento.getDay() + 6) % 7;
    contagemDias[indiceDia].quantidade += 1;

    const duracao = servicosAtivos.reduce(
      (total, servico) => total + servico.duracao,
      0
    );
    for (let horario = agendamento.inicio; horario < agendamento.inicio + duracao; horario += 30) {
      contagemHorarios.set(horario, (contagemHorarios.get(horario) ?? 0) + 1);
    }
  }

  return {
    receitaRealizada,
    receitaPrevista,
    quantidadeServicos: servicos.length,
    desistencias,
    taxaDesistencia: servicos.length === 0 ? 0 : (desistencias / servicos.length) * 100,
    servicosMaisPedidos: Array.from(contagemServicos.values())
      .sort((a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, "pt-BR"))
      .slice(0, 5),
    diasMaisCheios: contagemDias,
    horariosMaisCheios: Array.from(contagemHorarios, ([horario, quantidade]) => ({
      nome: formatarHora(horario),
      quantidade,
    }))
      .sort((a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome))
      .slice(0, 5),
    totalAgendamentos: doPeriodo.filter((agendamento) =>
      agendamento.servicos.some((servico) => servico.status !== "desistiu")
    ).length,
  };
}

function CartaoIndicador({
  titulo,
  valor,
  detalhe,
  destaque = false,
}: {
  titulo: string;
  valor: string;
  detalhe: string;
  destaque?: boolean;
}) {
  return (
    <article
      className={`rounded-2xl border p-5 shadow-sm ${
        destaque
          ? "border-amber-300 bg-amber-100/90"
          : "border-slate-200 bg-white/95"
      }`}
    >
      <p className="text-sm font-medium text-slate-600">{titulo}</p>
      <p className="mt-2 text-2xl font-bold text-slate-950">{valor}</p>
      <p className="mt-1 text-sm text-slate-600">{detalhe}</p>
    </article>
  );
}

function ListaDeBarras({
  itens,
  vazia,
}: {
  itens: ItemRanking[];
  vazia: string;
}) {
  const maiorQuantidade = Math.max(...itens.map((item) => item.quantidade), 0);
  if (itens.length === 0) {
    return <p className="py-6 text-sm text-slate-600">{vazia}</p>;
  }

  return (
    <ol className="space-y-4">
      {itens.map((item) => (
        <li key={item.nome}>
          <div className="mb-1 flex justify-between gap-3 text-sm">
            <span className="font-medium text-slate-800">{item.nome}</span>
            <span className="shrink-0 text-slate-600">
              {item.quantidade} {item.quantidade === 1 ? "vez" : "vezes"}
            </span>
          </div>
          <div
            className="h-2.5 overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label={`${item.nome}: ${item.quantidade} vezes`}
          >
            <div
              className="h-full rounded-full bg-amber-500"
              style={{
                width: `${(item.quantidade / maiorQuantidade) * 100}%`,
              }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function DesempenhoPage() {
  const [agendamentos, setAgendamentos] = useState<Agendamento[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>("mes");
  const [dataReferencia, setDataReferencia] = useState<Date | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setDataReferencia(new Date());

    async function carregarAgendamentos() {
      try {
        const resposta = await fetch("/api/admin/agendamentos", {
          signal: controller.signal,
        });
        const dados: unknown = await resposta.json().catch(() => null);
        if (!resposta.ok) {
          const mensagem =
            typeof dados === "object" &&
            dados !== null &&
            "erro" in dados &&
            typeof dados.erro === "string"
              ? dados.erro
              : "Não foi possível carregar os dados de desempenho.";
          throw new Error(mensagem);
        }
        if (!Array.isArray(dados)) {
          throw new Error("A resposta de agendamentos está em formato inválido.");
        }
        setAgendamentos(dados as Agendamento[]);
      } catch (erroRecebido: unknown) {
        if (controller.signal.aborted) return;
        setErro(
          erroRecebido instanceof Error
            ? erroRecebido.message
            : "Não foi possível carregar os dados de desempenho."
        );
      }
    }

    carregarAgendamentos();
    return () => controller.abort();
  }, []);

  const indicadores = useMemo(
    () =>
      agendamentos && dataReferencia
        ? calcularIndicadores(agendamentos, dataReferencia, periodo)
        : null,
    [agendamentos, dataReferencia, periodo]
  );
  const maiorDia = Math.max(
    ...(indicadores?.diasMaisCheios.map((dia) => dia.quantidade) ?? [0]),
    1
  );

  return (
    <main className="mx-auto max-w-7xl space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-amber-800">
          Administração
        </p>
        <h1 className="text-3xl font-bold text-slate-900">Desempenho</h1>
        <p className="text-slate-700">
          Acompanhe receitas, serviços mais pedidos e a ocupação do salão.
        </p>
      </header>

      <section
        aria-label="Filtros de período"
        className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
      >
        <div
          className="inline-flex w-fit rounded-xl bg-slate-100 p-1"
          aria-label="Tipo de período"
        >
          {([
            ["mes", "Mês"],
            ["semana", "Semana"],
            ["ano", "Ano"],
          ] as const).map(([valor, rotulo]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={periodo === valor}
              onClick={() => setPeriodo(valor)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                periodo === valor
                  ? "bg-amber-300 text-slate-950 shadow-sm"
                  : "text-slate-600 hover:bg-white"
              }`}
            >
              {rotulo}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <button
            type="button"
            aria-label="Período anterior"
            onClick={() =>
              setDataReferencia((data) =>
                data ? moverPeriodo(data, periodo, -1) : data
              )
            }
            className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
          >
            ←
          </button>
          <p
            aria-live="polite"
            className="min-w-36 text-center font-semibold capitalize text-slate-900"
          >
            {dataReferencia
              ? rotuloPeriodo(dataReferencia, periodo)
              : "Carregando período..."}
          </p>
          <button
            type="button"
            aria-label="Próximo período"
            onClick={() =>
              setDataReferencia((data) =>
                data ? moverPeriodo(data, periodo, 1) : data
              )
            }
            className="rounded-lg border border-slate-300 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
          >
            →
          </button>
        </div>
      </section>

      {erro && (
        <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">
          {erro}
        </p>
      )}

      {agendamentos === null && !erro && (
        <p role="status" className="rounded-xl bg-white/95 p-6 text-slate-700">
          Carregando dados de desempenho...
        </p>
      )}

      {indicadores && (
        <>
          <section
            aria-label="Indicadores do período"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <CartaoIndicador
              titulo="Receita realizada"
              valor={moeda.format(indicadores.receitaRealizada)}
              detalhe="Serviços concluídos e desistências"
              destaque
            />
            <CartaoIndicador
              titulo="Receita prevista"
              valor={moeda.format(indicadores.receitaPrevista)}
              detalhe="Serviços pendentes"
            />
            <CartaoIndicador
              titulo="Serviços ativos"
              valor={String(indicadores.quantidadeServicos - indicadores.desistencias)}
              detalhe="Pedidos ativos no período"
            />
            <CartaoIndicador
              titulo="Taxa de desistência"
              valor={`${indicadores.taxaDesistencia.toLocaleString("pt-BR", {
                maximumFractionDigits: 1,
              })}%`}
              detalhe={`${indicadores.desistencias} de ${indicadores.quantidadeServicos} serviços`}
            />
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <article className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm">
              <div className="mb-5">
                <h2 className="text-lg font-bold text-slate-900">
                  Serviços mais pedidos
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Solicitações de serviço, inclusive as desistidas.
                </p>
              </div>
              <ListaDeBarras
                itens={indicadores.servicosMaisPedidos}
                vazia="Ainda não há serviços ativos neste período."
              />
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm">
              <div className="mb-5">
                <h2 className="text-lg font-bold text-slate-900">
                  Dias mais cheios
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Agendamentos com ao menos um serviço não desistido.
                </p>
              </div>
              <ol className="space-y-3">
                {indicadores.diasMaisCheios.map((dia) => (
                  <li
                    key={dia.nome}
                    className="grid grid-cols-[7rem_minmax(0,1fr)_2rem] items-center gap-3 text-sm"
                  >
                    <span className="capitalize text-slate-700">{dia.nome}</span>
                    <div
                      className="h-2.5 overflow-hidden rounded-full bg-slate-100"
                      role="img"
                      aria-label={`${dia.nome}: ${dia.quantidade} agendamentos`}
                    >
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{
                          width: `${(dia.quantidade / maiorDia) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-right font-medium text-slate-700">
                      {dia.quantidade}
                    </span>
                  </li>
                ))}
              </ol>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm lg:col-span-2">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Horários mais cheios
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Faixas de 30 minutos ocupadas por atendimentos ativos.
                  </p>
                </div>
                <p className="text-sm text-slate-600">
                  {indicadores.totalAgendamentos} agendamentos no período
                </p>
              </div>
              <ListaDeBarras
                itens={indicadores.horariosMaisCheios}
                vazia="Ainda não há atendimentos ativos neste período."
              />
            </article>
          </section>

          <p className="text-xs leading-relaxed text-slate-600">
            A receita realizada soma serviços concluídos e o valor cobrado por
            serviços desistidos. A prevista considera apenas serviços pendentes.
            Desistências entram no ranking de pedidos e na taxa, mas não na
            ocupação dos dias e horários.
          </p>
        </>
      )}
    </main>
  );
}
