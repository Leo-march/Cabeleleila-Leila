"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AgendamentoCliente, ServicoDisponivel } from "../../types";
import {
  dataDoAgendamento,
  formatarData,
  formatarHora,
  formatarMoeda,
} from "../../../../lib/formatacao";

type Props = {
  servicos: ServicoDisponivel[];
};

function lerMensagem(dados: unknown) {
  if (typeof dados !== "object" || dados === null) return null;
  const mensagem = (dados as Record<string, unknown>).erro;
  return typeof mensagem === "string" ? mensagem : null;
}

export default function MeusAgendamentos({ servicos }: Props) {
  const [agendamentos, setAgendamentos] = useState<AgendamentoCliente[] | null>(
    null
  );
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [edicaoId, setEdicaoId] = useState<number | null>(null);
  const [data, setData] = useState("");
  const [hora, setHora] = useState("");
  const [servicosEscolhidos, setServicosEscolhidos] = useState<number[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/meus-agendamentos", { signal: controller.signal })
      .then(async (resposta) => {
        const dados: unknown = await resposta.json().catch(() => null);
        if (!resposta.ok) {
          throw new Error(
            lerMensagem(dados) ?? "Não foi possível carregar seus agendamentos."
          );
        }
        return dados as AgendamentoCliente[];
      })
      .then(setAgendamentos)
      .catch((erroRecebido) => {
        if (controller.signal.aborted) return;
        setErro(
          erroRecebido instanceof Error
            ? erroRecebido.message
            : "Não foi possível carregar seus agendamentos."
        );
      });

    return () => controller.abort();
  }, [versao]);

  function podeAlterar(agendamento: AgendamentoCliente) {
    if (
      agendamento.status === "cancelado" ||
      agendamento.status === "concluido" ||
      agendamento.servicos.some((servico) => servico.status !== "pendente")
    ) {
      return false;
    }

    return (
      dataDoAgendamento(agendamento).getTime() - Date.now() >=
      48 * 60 * 60 * 1000
    );
  }

  function iniciarEdicao(agendamento: AgendamentoCliente) {
    setEdicaoId(agendamento.id);
    setData(agendamento.data);
    setHora(formatarHora(agendamento.inicio));
    setServicosEscolhidos(agendamento.servicos.map((servico) => servico.id));
    setErro(null);
    setMensagem(null);
  }

  function alternarServico(id: number) {
    setServicosEscolhidos((atuais) =>
      atuais.includes(id)
        ? atuais.filter((servicoId) => servicoId !== id)
        : [...atuais, id]
    );
  }

  async function salvarEdicao(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setMensagem(null);

    if (servicosEscolhidos.length === 0) {
      setErro("Escolha ao menos um serviço.");
      return;
    }

    const [horas, minutos] = hora.split(":").map(Number);
    setSalvando(true);

    try {
      const resposta = await fetch("/api/meus-agendamentos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agendamentoId: edicaoId,
          data,
          inicio: horas * 60 + minutos,
          servicos: servicosEscolhidos,
        }),
      });
      const dados: unknown = await resposta.json().catch(() => null);

      if (!resposta.ok) {
        throw new Error(
          lerMensagem(dados) ?? "Não foi possível alterar o agendamento."
        );
      }

      setEdicaoId(null);
      setMensagem("Agendamento alterado com sucesso.");
      setVersao((atual) => atual + 1);
    } catch (erroRecebido) {
      setErro(
        erroRecebido instanceof Error
          ? erroRecebido.message
          : "Não foi possível alterar o agendamento."
      );
    } finally {
      setSalvando(false);
    }
  }

  const proximos = (agendamentos ?? []).filter((agendamento) => {
    return (
      agendamento.status !== "cancelado" &&
      agendamento.status !== "concluido" &&
      dataDoAgendamento(agendamento) >= new Date()
    );
  });

  return (
    <section className="mx-auto w-full max-w-4xl space-y-4 rounded-xl bg-white/95 p-5 text-black shadow-sm">
      <header className="space-y-2">
        <h2 className="text-xl font-bold">Meus próximos agendamentos</h2>
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          Você pode alterar a data, o horário e os serviços até 48 horas antes
          do agendamento. Para cancelar, abra o agendamento na aba{" "}
          <Link href="/calendario" className="font-semibold underline">
            Calendário
          </Link>
          .
        </p>
      </header>

      {erro && <p role="alert" className="text-sm text-rose-700">{erro}</p>}
      {mensagem && (
        <p role="status" className="text-sm text-emerald-800">{mensagem}</p>
      )}
      {agendamentos === null && !erro && <p>Carregando seus agendamentos...</p>}
      {agendamentos && proximos.length === 0 && (
        <p>Você ainda não tem próximos agendamentos.</p>
      )}

      <ul className="space-y-3">
        {proximos.map((agendamento) => (
          <li key={agendamento.id} className="rounded-lg border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">
                  {formatarData(agendamento.data)}{" "}
                  às {formatarHora(agendamento.inicio)}
                </h3>
                <p className="mt-1 text-sm">
                  {agendamento.servicos.map((servico) => servico.nome).join(", ")}
                </p>
                <p className="mt-1 text-sm font-medium">
                  Total: {formatarMoeda(agendamento.total)}
                </p>
              </div>

              {edicaoId !== agendamento.id && (
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  {podeAlterar(agendamento) ? (
                    <button
                      type="button"
                      disabled={salvando}
                      onClick={() => iniciarEdicao(agendamento)}
                      className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Alterar agendamento
                    </button>
                  ) : agendamento.servicos.some(
                      (servico) => servico.status !== "pendente"
                    ) ? (
                    <p className="max-w-xs text-sm text-neutral-600">
                      Este agendamento já possui serviços atualizados e não
                      pode ser alterado.
                    </p>
                  ) : (
                    <p className="max-w-xs text-sm text-neutral-600">
                      O prazo de alteração, que termina 48 horas antes, já
                      passou. Para alterar esse agendamento, entre em contato
                      diretamente com o salão. O cancelamento pode ser feito
                      pelo Calendário.
                    </p>
                  )}
                </div>
              )}
            </div>

            {edicaoId === agendamento.id && (
              <form
                onSubmit={salvarEdicao}
                className="mt-4 space-y-4 border-t pt-4"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Nova data
                    <input
                      type="date"
                      value={data}
                      onChange={(evento) => setData(evento.target.value)}
                      required
                      className="rounded border px-3 py-2"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Novo horário
                    <input
                      type="time"
                      step={1800}
                      value={hora}
                      onChange={(evento) => setHora(evento.target.value)}
                      required
                      className="rounded border px-3 py-2"
                    />
                  </label>
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold">Serviços</legend>
                  {servicos.map((servico) => (
                    <label key={servico.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={servicosEscolhidos.includes(servico.id)}
                        onChange={() => alternarServico(servico.id)}
                      />
                      <span>
                        {servico.nome} · {servico.duracao_min} min
                      </span>
                    </label>
                  ))}
                </fieldset>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={salvando}
                    className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {salvando ? "Salvando..." : "Salvar alterações"}
                  </button>
                  <button
                    type="button"
                    disabled={salvando}
                    onClick={() => setEdicaoId(null)}
                    className="rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
