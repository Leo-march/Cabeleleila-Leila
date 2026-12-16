"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DayPicker } from "react-day-picker";
import { ptBR } from "react-day-picker/locale";
import "react-day-picker/style.css";
import {
    dataDoAgendamento,
    formatarHora as hora,
    formatarMoeda as dinheiro,
} from "../../../lib/formatacao";

type Agendamento = {
    id: number;
    data: string;
    inicio: number;
    fim: number;
    status: "pendente" | "confirmado" | "cancelado" | "concluido";
    criadoEm: string;
    total: number;
    servicos: {
        id: number;
        nome: string;
        preco: number;
        precoCobrado: number;
        duracao: number;
        status: "pendente" | "desistiu" | "concluido";
    }[];
};

const STATUS = {
    pendente: { texto: "Aguardando confirmação", classe: "bg-amber-100 text-amber-900" },
    confirmado: { texto: "Confirmado", classe: "bg-green-100 text-green-900" },
    cancelado: { texto: "Cancelado", classe: "bg-red-100 text-red-900" },
    concluido: { texto: "Concluído", classe: "bg-neutral-200 text-neutral-800" },
};

const paraData = (data: string) => new Date(`${data}T00:00`);
const chaveDoDia = (dia: Date) => dia.toLocaleDateString("en-CA");
const textoDoDia = (data: string) =>
    paraData(data).toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });

const estiloCalendario = {
    "--rdp-accent-color": "#000000",
    "--rdp-accent-background-color": "#f5f0b8",
    "--rdp-day-width": "clamp(2rem, 4.5vw, 5rem)",
    "--rdp-day-height": "clamp(2.75rem, 5.5vw, 5rem)",
    "--rdp-day_button-width": "clamp(2rem, 4.5vw, 4.5rem)",
    "--rdp-day_button-height": "clamp(2.5rem, 5vw, 4.5rem)",
    "--rdp-day_button-border-radius": "0.75rem",
    fontSize: "clamp(0.95rem, 1.4vw, 1.25rem)",
} as React.CSSProperties;

export default function CalendarioPage() {
    const router = useRouter();
    const [agendamentos, setAgendamentos] = useState<Agendamento[] | null>(null);
    const [erro, setErro] = useState(false);
    const [dia, setDia] = useState<Date | undefined>();
    const [abertoId, setAbertoId] = useState<number | null>(null);
    const [mensagemAcao, setMensagemAcao] = useState<{
        tipo: "erro" | "sucesso";
        texto: string;
    } | null>(null);
    const [cancelando, setCancelando] = useState(false);
    const [versao, setVersao] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        fetch("/api/meus-agendamentos", { signal: controller.signal })
            .then((resposta) => {
                if (resposta.status === 401) {
                    router.push("/login");
                    return null;
                }
                if (!resposta.ok) throw new Error("Falha ao carregar");
                return resposta.json();
            })
            .then((dados: Agendamento[] | null) => {
                if (dados) setAgendamentos(dados);
            })
            .catch(() => {
                if (!controller.signal.aborted) setErro(true);
            });

        return () => controller.abort();
    }, [router, versao]);

    if (erro) return <p>Não foi possível carregar seus agendamentos.</p>;
    if (agendamentos === null) return <p>Carregando...</p>;

    const porDia = new Map<string, Agendamento[]>();
    for (const agendamento of agendamentos) {
        const doDia = porDia.get(agendamento.data) ?? [];
        doDia.push(agendamento);
        porDia.set(agendamento.data, doDia);
    }

    const diasComAgendamento = [...porDia.keys()].map(paraData);

    const doDiaClicado = dia ? (porDia.get(chaveDoDia(dia)) ?? []) : [];
    const aberto = doDiaClicado.find((agendamento) => agendamento.id === abertoId) ?? null;
    const podeCancelar = Boolean(
        aberto &&
        aberto.status !== "cancelado" &&
        aberto.status !== "concluido" &&
        dataDoAgendamento(aberto).getTime() > Date.now() &&
        aberto.servicos.length > 0 &&
        aberto.servicos.every((servico) => servico.status === "pendente")
    );

    async function cancelarAgendamento(agendamento: Agendamento) {
        if (
            !window.confirm(
                "Cancelar este agendamento? Os serviços serão marcados como desistidos e será cobrado 50% do valor de cada serviço. Esta ação não pode ser desfeita."
            )
        ) {
            return;
        }

        setCancelando(true);
        setMensagemAcao(null);

        try {
            const resposta = await fetch("/api/meus-agendamentos", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    acao: "cancelar",
                    agendamentoId: agendamento.id,
                }),
            });
            const dados: unknown = await resposta.json().catch(() => null);

            if (!resposta.ok) {
                const mensagem =
                    typeof dados === "object" &&
                    dados !== null &&
                    "erro" in dados &&
                    typeof dados.erro === "string"
                        ? dados.erro
                        : "Não foi possível cancelar o agendamento.";
                throw new Error(mensagem);
            }

            setMensagemAcao({
                tipo: "sucesso",
                texto: "Agendamento cancelado.",
            });
            setVersao((atual) => atual + 1);
        } catch (erroRecebido: unknown) {
            setMensagemAcao({
                tipo: "erro",
                texto:
                    erroRecebido instanceof Error
                        ? erroRecebido.message
                        : "Não foi possível cancelar o agendamento.",
            });
        } finally {
            setCancelando(false);
        }
    }

    return (
        <main className="flex min-h-full flex-col gap-4 xl:flex-row">
            <section className="flex flex-1 flex-col items-center justify-center rounded bg-white/95 p-4 text-black">
                <h1 className="mb-2 text-xl font-semibold">Meu calendário</h1>

                <DayPicker
                    mode="single"
                    locale={ptBR}
                    selected={dia}
                    onSelect={(novoDia) => {
                        setDia(novoDia);
                        setAbertoId(null);
                    }}
                    modifiers={{ comAgendamento: diasComAgendamento }}
                    modifiersClassNames={{
                        comAgendamento:
                            "relative after:absolute after:bottom-1.5 after:left-1/2 after:size-2 after:-translate-x-1/2 after:rounded-full after:bg-black",
                    }}
                    style={estiloCalendario}
                />

                <p className="mt-2 flex items-center gap-2 text-sm">
                    <span aria-hidden className="inline-block size-2 rounded-full bg-black" />
                    Dia com agendamento
                </p>
            </section>

            <aside className="flex w-full flex-col justify-center rounded bg-[#E0CE00] p-5 text-black xl:w-[26rem] xl:shrink-0">
                {!dia && <p>Selecione um dia no calendário para ver seus agendamentos.</p>}

                {dia && !aberto && (
                    <>
                        <h2 className="text-lg font-semibold capitalize">{textoDoDia(chaveDoDia(dia))}</h2>

                        {doDiaClicado.length === 0 ? (
                            <div className="mt-4 flex flex-col items-start gap-3">
                                <p>Nenhum agendamento neste dia.</p>
                                <Link href="/agendamentos" className="rounded bg-black px-4 py-2 text-white">
                                    Agendar um horário
                                </Link>
                            </div>
                        ) : (
                            <ul className="mt-4 flex flex-col gap-3">
                                {doDiaClicado.map((agendamento) => (
                                    <li key={agendamento.id}>
                                        <button
                                            type="button"
                                            onClick={() => setAbertoId(agendamento.id)}
                                            className="flex w-full cursor-pointer flex-col gap-2 rounded bg-white p-3 text-left hover:bg-neutral-50"
                                        >
                                            <span className="flex items-center justify-between gap-2">
                                                <span className="font-semibold">
                                                    {hora(agendamento.inicio)} – {hora(agendamento.fim)}
                                                </span>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-xs ${STATUS[agendamento.status].classe}`}
                                                >
                                                    {STATUS[agendamento.status].texto}
                                                </span>
                                            </span>
                                            <span className="text-sm">
                                                {agendamento.servicos.map((servico) => servico.nome).join(", ")}
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </>
                )}

                {dia && aberto && (
                    <div className="flex flex-col gap-4">
                        <button
                            type="button"
                            onClick={() => setAbertoId(null)}
                            className="w-fit cursor-pointer text-sm underline"
                        >
                            ← Voltar para o dia
                        </button>

                        <div>
                            <h2 className="text-lg font-semibold capitalize">{textoDoDia(aberto.data)}</h2>
                            <p className="text-2xl font-bold">
                                {hora(aberto.inicio)} – {hora(aberto.fim)}
                            </p>
                            <p className="text-sm">Duração: {aberto.fim - aberto.inicio} min</p>
                        </div>

                        <p>
                            <span className={`rounded-full px-3 py-1 text-sm ${STATUS[aberto.status].classe}`}>
                                {STATUS[aberto.status].texto}
                            </span>
                        </p>

                        <div className="rounded bg-white p-3">
                            <h3 className="mb-2 font-semibold">Serviços</h3>
                            <ul className="flex flex-col gap-1">
                                {aberto.servicos.map((servico) => (
                                    <li key={servico.id} className="flex justify-between gap-2">
                                        <span>
                                            {servico.nome}
                                            <span className="text-sm text-neutral-600"> · {servico.duracao} min</span>
                                            {servico.status === "desistiu" && (
                                                <span className="text-sm text-neutral-600"> · Desistido</span>
                                            )}
                                        </span>
                                        <span>{dinheiro(servico.precoCobrado)}</span>
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-3 flex justify-between border-t pt-2 font-semibold">
                                <span>Total</span>
                                <span>{dinheiro(aberto.total)}</span>
                            </p>
                        </div>

                        {mensagemAcao && (
                            <p
                                role={mensagemAcao.tipo === "erro" ? "alert" : "status"}
                                className={
                                    mensagemAcao.tipo === "erro"
                                        ? "text-sm text-red-800"
                                        : "text-sm text-green-900"
                                }
                            >
                                {mensagemAcao.texto}
                            </p>
                        )}
                        {podeCancelar && aberto && (
                            <button
                                type="button"
                                disabled={cancelando}
                                onClick={() => cancelarAgendamento(aberto)}
                                className="w-full rounded-lg border border-red-300 bg-white px-4 py-2 font-semibold text-red-800 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {cancelando ? "Cancelando..." : "Cancelar agendamento"}
                            </button>
                        )}
                        {aberto &&
                            dataDoAgendamento(aberto).getTime() > Date.now() &&
                            aberto.servicos.some(
                                (servico) => servico.status !== "pendente"
                            ) && (
                                <p className="text-sm text-neutral-700">
                                    Este agendamento já possui serviços atualizados e não pode ser cancelado.
                                </p>
                            )}

                        <p className="text-sm">
                            Agendamento nº {aberto.id} · feito em {aberto.criadoEm}
                        </p>
                    </div>
                )}
            </aside>
        </main>
    );
}