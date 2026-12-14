"use client";

import { useEffect, useState } from "react";
import { DayPicker } from "react-day-picker";
import { ptBR } from "react-day-picker/locale";
import "react-day-picker/style.css";

type Servico = { id: number; nome: string; duracao_min: number };

// 780 -> "13:00"
function formatar(minutos: number) {
  const h = String(Math.floor(minutos / 60)).padStart(2, "0");
  const m = String(minutos % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export default function AgendamentosPage() {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [dia, setDia] = useState<Date | undefined>();
  const [escolhidos, setEscolhidos] = useState<number[]>([]);
  const [hora, setHora] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/servicos")
      .then((resposta) => resposta.json())
      .then((dados) => setServicos(dados));
  }, []);

  function alternar(id: number) {
    setHora(null); // a duração mudou: escolher o horário de novo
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
      if (momento > new Date()) horarios.push(inicio); // ignora o que já passou
    }
  }

  return (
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

            <div className="flex flex-wrap justify-center gap-2">
              {horarios.map((inicio) => (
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

            {hora !== null && <p>Horário escolhido: {formatar(hora)}</p>}
          </>
        )}
      </form>
    </div>
  );
}