"use client";

import { useEffect, useState } from "react";
import { DayPicker } from "react-day-picker";
import { ptBR } from "react-day-picker/locale";
import "react-day-picker/style.css";
import MeusAgendamentos from "./components/MeusAgendamentos";
import type { ServicoDisponivel } from "../types";
import {
  formatarHora as formatar,
  formatarMoeda,
} from "../../../lib/formatacao";

type Servico = ServicoDisponivel;
type PeriodoOcupado = { inicio: number; fim: number };

export default function AgendamentosPage() {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [erroServicos, setErroServicos] = useState<string | null>(null);
  const [carregandoServicos, setCarregandoServicos] = useState(true);
  const [dia, setDia] = useState<Date | undefined>();
  const [escolhidos, setEscolhidos] = useState<number[]>([]);
  const [hora, setHora] = useState<number | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [ocupados, setOcupados] = useState<PeriodoOcupado[] | null>(null);
  const [erroHorarios, setErroHorarios] = useState(false);
  const [atualizacaoHorarios, setAtualizacaoHorarios] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function carregarServicos() {
      try {
        const resposta = await fetch("/api/servicos", {
          signal: controller.signal,
        });
        if (!resposta.ok) {
          throw new Error("Não foi possível carregar os serviços.");
        }

        const dados: unknown = await resposta.json();
        if (!Array.isArray(dados)) {
          throw new Error("A resposta de serviços está em formato inválido.");
        }
        setServicos(dados as Servico[]);
      } catch (erroRecebido: unknown) {
        if (controller.signal.aborted) return;
        setErroServicos(
          erroRecebido instanceof Error
            ? erroRecebido.message
            : "Não foi possível carregar os serviços."
        );
      } finally {
        if (!controller.signal.aborted) setCarregandoServicos(false);
      }
    }

    carregarServicos();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!dia) {
      setOcupados(null);
      setErroHorarios(false);
      return;
    }

    const controller = new AbortController();
    setOcupados(null);
    setErroHorarios(false);

    const data = dia.toLocaleDateString("en-CA");
    fetch(`/api/agendamentos?data=${encodeURIComponent(data)}`, { signal: controller.signal })
      .then((resposta) => {
        if (!resposta.ok) throw new Error("Falha ao carregar horários");
        return resposta.json();
      })
      .then((dados: { ocupados: PeriodoOcupado[] }) => setOcupados(dados.ocupados))
      .catch(() => {
        if (!controller.signal.aborted) setErroHorarios(true);
      });

    return () => controller.abort();
  }, [dia, atualizacaoHorarios]);

  function alternar(id: number) {
    setHora(null);
    if (escolhidos.includes(id)) {
      setEscolhidos(escolhidos.filter((x) => x !== id));
    } else {
      setEscolhidos([...escolhidos, id]);
    }
  }

  const servicosSelecionados = servicos.filter((servico) =>
    escolhidos.includes(servico.id)
  );
  const duracao = servicosSelecionados.reduce(
    (soma, servico) => soma + servico.duracao_min,
    0
  );
  const valorTotal = servicosSelecionados.reduce(
    (soma, servico) => soma + servico.preco,
    0
  );

  const horarios: number[] = [];

  if (dia && duracao > 0) {
    const fecha = (dia.getDay() === 6 ? 17 : 21) * 60;

    for (let inicio = 13 * 60; inicio + duracao <= fecha; inicio += 30) {
      const momento = new Date(dia);
      momento.setHours(0, inicio, 0, 0);
      if (momento > new Date()) horarios.push(inicio);
    }
  }

  const horariosDisponiveis = ocupados
    ? horarios.filter(
        (inicio) =>
          !ocupados.some(
            (ocupado) => inicio < ocupado.fim && inicio + duracao > ocupado.inicio
          )
      )
    : [];

  async function confirmar() {
    if (!dia || hora === null) return;
    setMensagem("");
    setEnviando(true);

    try {
      const resposta = await fetch("/api/agendamentos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: dia.toLocaleDateString("en-CA"), 
          inicio: hora,
          servicos: escolhidos,
        }),
      });
      const dados = await resposta.json().catch(() => null);

      if (resposta.ok) {
        setMensagem("Agendamento realizado!");
        setHora(null);
        setAtualizacaoHorarios((atualizacao) => atualizacao + 1);
      } else {
        setMensagem(dados?.erro ?? "Não foi possível agendar.");
        if (resposta.status === 409) {
          setAtualizacaoHorarios((atualizacao) => atualizacao + 1);
        }
      }
    } catch {
      setMensagem("Sem conexão com o servidor.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="space-y-6 py-4">
      <div className="flex min-h-full items-center justify-center">
        <form className="mx-auto flex w-full max-w-[500px] flex-col items-center gap-4 rounded-2xl border border-yellow-700/20 bg-[#E0CE00] p-5 text-slate-950 shadow-lg sm:p-6">
          <h1 className="text-2xl font-bold">Escolha o dia</h1>
          {carregandoServicos && (
            <p role="status">Carregando serviços...</p>
          )}
          {erroServicos && (
            <p role="alert" className="text-red-700">
              {erroServicos}
            </p>
          )}

          <DayPicker
            mode="single"
            locale={ptBR}
            selected={dia}
            onSelect={(novoDia) => {
              setDia(novoDia);
              setHora(null);
              setOcupados(null);
              setErroHorarios(false);
            }}
            disabled={[{ before: new Date() }, { dayOfWeek: [0] }]}
            className="rounded-xl bg-white p-3 shadow-sm"
          />

          {dia && (
            <>
              <p className="font-semibold">
                Serviços para {dia.toLocaleDateString("pt-BR")}:
              </p>

              {servicos.map((servico) => (
                <label
                  key={servico.id}
                  className="flex w-full max-w-md cursor-pointer items-start gap-3 rounded-lg bg-white/70 p-3 text-left hover:bg-white"
                >
                  <input
                    type="checkbox"
                    checked={escolhidos.includes(servico.id)}
                    onChange={() => alternar(servico.id)}
                    className="mt-1 size-4 accent-slate-950"
                  />
                  <span className="flex flex-col text-left">
                    <span>{servico.nome}</span>
                    <span className="text-sm">
                      {servico.duracao_min} min · {formatarMoeda(servico.preco)}
                    </span>
                  </span>
                </label>
              ))}

              <div className="grid w-full max-w-md gap-1 rounded-lg bg-white/80 p-3 text-center text-sm font-medium sm:grid-cols-2">
                <p>Duração total: {duracao} min</p>
                <p>Valor estimado: {formatarMoeda(valorTotal)}</p>
              </div>

              {duracao > 0 && ocupados === null && !erroHorarios && (
                <p>Carregando horários...</p>
              )}
              {erroHorarios && <p>Não foi possível carregar os horários.</p>}

              <div className="flex flex-wrap justify-center gap-2">
                {horariosDisponiveis.map((inicio) => (
                  <button
                    key={inicio}
                    type="button"
                    onClick={() => setHora(inicio)}
                    className={`min-h-10 cursor-pointer rounded-lg border px-3 py-1 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
                      hora === inicio
                        ? "border-slate-950 bg-slate-950 text-white"
                        : "border-slate-400 bg-white hover:bg-slate-50"
                    }`}
                  >
                    {formatar(inicio)}
                  </button>
                ))}
              </div>
              {ocupados !== null &&
                horarios.length > 0 &&
                horariosDisponiveis.length === 0 && (
                  <p>Não há horários disponíveis.</p>
                )}

              {hora !== null && <p>Horário escolhido: {formatar(hora)}</p>}

              <button
                type="button"
                onClick={confirmar}
                disabled={hora === null || enviando}
                className="min-h-11 w-full max-w-md cursor-pointer rounded-lg bg-slate-950 px-4 py-2 font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {enviando ? "Salvando..." : "Confirmar agendamento"}
              </button>
              {mensagem && <p>{mensagem}</p>}
            </>
          )}
        </form>
      </div>
      <MeusAgendamentos servicos={servicos} />
    </main>
  );
}