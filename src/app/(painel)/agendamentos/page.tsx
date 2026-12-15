"use client";

import { useEffect, useState } from "react";
import { DayPicker } from "react-day-picker";
import { ptBR } from "react-day-picker/locale";
import "react-day-picker/style.css";
import MeusAgendamentos from "./components/MeusAgendamentos";
import type { ServicoDisponivel } from "../types";
import { formatarHora as formatar } from "../../../lib/formatacao";

type Servico = ServicoDisponivel;
type PeriodoOcupado = { inicio: number; fim: number };

export default function AgendamentosPage() {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [dia, setDia] = useState<Date | undefined>();
  const [escolhidos, setEscolhidos] = useState<number[]>([]);
  const [hora, setHora] = useState<number | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [ocupados, setOcupados] = useState<PeriodoOcupado[] | null>(null);
  const [erroHorarios, setErroHorarios] = useState(false);
  const [atualizacaoHorarios, setAtualizacaoHorarios] = useState(0);

  useEffect(() => {
    fetch("/api/servicos")
      .then((resposta) => resposta.json())
      .then((dados) => setServicos(dados));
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

  const duracao = servicos
    .filter((s) => escolhidos.includes(s.id))
    .reduce((soma, s) => soma + s.duracao_min, 0);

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
          data: dia.toLocaleDateString("en-CA"), // AAAA-MM-DD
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
    <div className="space-y-6 py-4">
      <div className="flex min-h-full items-center justify-center">
        <form className="mx-auto flex w-[500px] max-w-full flex-col items-center gap-3 bg-[#E0CE00] p-6 text-black">
          <h1>Escolha o dia</h1>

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
            className="rounded bg-white p-3"
          />

          {dia && (
            <>
              <p>Serviços para {dia.toLocaleDateString("pt-BR")}:</p>

              {servicos.map((servico) => (
                <label key={servico.id} className="flex gap-2">
                  <input
                    type="checkbox"
                    checked={escolhidos.includes(servico.id)}
                    onChange={() => alternar(servico.id)}
                  />
                  <span className="flex flex-col text-left">
                    <span>{servico.nome}</span>
                    <span className="text-sm">{servico.duracao_min} min</span>
                  </span>
                </label>
              ))}

              <p>Duração total: {duracao} min</p>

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
                    className={`cursor-pointer rounded border px-3 py-1 ${
                      hora === inicio ? "bg-black text-white" : "bg-white"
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
                className="cursor-pointer rounded bg-black px-4 py-2 text-white disabled:opacity-50"
              >
                {enviando ? "Salvando..." : "Confirmar agendamento"}
              </button>
              {mensagem && <p>{mensagem}</p>}
            </>
          )}
        </form>
      </div>
      <MeusAgendamentos servicos={servicos} />
    </div>
  );
}