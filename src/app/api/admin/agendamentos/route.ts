import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { db } from "../../../../lib/db";
import { exigirAdmin } from "../../../../lib/admin";

type Agendamento = {
    id: number;
    data: string;
    inicio: number;
    fim: number;
    status: string;
    criadoEm: string;
    cliente: { id: number; nome: string; telefone: string };
    total: number;
    servicos: {
        id: number;
        nome: string;
        preco: number;
        precoCobrado: number;
        duracao: number;
        status: string;
    }[];
};

const erro = (mensagem: string, status: number) =>
    Response.json({ erro: mensagem }, { status });

function dataValida(data: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return null;

    const [ano, mes, dia] = data.split("-").map(Number);
    const dataLocal = new Date(ano, mes - 1, dia);
    if (
        dataLocal.getFullYear() !== ano ||
        dataLocal.getMonth() !== mes - 1 ||
        dataLocal.getDate() !== dia
    ) {
        return null;
    }

    return dataLocal;
}

function montarDataHora(data: string, inicio: number) {
    const hora = String(Math.floor(inicio / 60)).padStart(2, "0");
    const minuto = String(inicio % 60).padStart(2, "0");
    return `${data} ${hora}:${minuto}:00`;
}

export async function GET() {
    const recusa = await exigirAdmin();
    if (recusa) return recusa;

    const [linhas] = await db.query<RowDataPacket[]>(
        `SELECT a.id,
            u.id AS cliente_id,
            DATE_FORMAT(a.data_hora, '%Y-%m-%d') AS data,
            HOUR(a.data_hora) * 60 + MINUTE(a.data_hora) AS inicio,
            a.status,
            DATE_FORMAT(a.criado_em, '%d/%m/%Y %H:%i') AS criado_em,
            u.nome AS cliente_nome, u.telefone AS cliente_telefone,
            s.id AS servico_id, s.nome, ags.preco, s.duracao_min,
            ags.status AS servico_status
       FROM agendamentos a
       JOIN usuarios u ON u.id = a.usuario_id
       JOIN agendamento_servicos ags ON ags.agendamento_id = a.id
       JOIN servicos s ON s.id = ags.servico_id
      ORDER BY a.data_hora, a.id, s.id`
    );

    const agendamentos = new Map<number, Agendamento>();

    for (const linha of linhas) {
        if (!agendamentos.has(linha.id)) {
            agendamentos.set(linha.id, {
                id: linha.id, data: linha.data, inicio: Number(linha.inicio),
                fim: Number(linha.inicio), status: linha.status, criadoEm: linha.criado_em,
                cliente: {
                    id: Number(linha.cliente_id),
                    nome: linha.cliente_nome,
                    telefone: linha.cliente_telefone,
                },
                total: 0, servicos: [],
            });
        }
        const agendamento = agendamentos.get(linha.id)!;
        const preco = Number(linha.preco);
        const precoCobrado = linha.servico_status === "desistiu"
            ? Math.round(preco * 50) / 100
            : preco;

        agendamento.servicos.push({
            id: Number(linha.servico_id), nome: linha.nome, preco, precoCobrado,
            duracao: Number(linha.duracao_min), status: linha.servico_status,
        });
        agendamento.total += precoCobrado;
        if (linha.servico_status !== "desistiu") {
            agendamento.fim += Number(linha.duracao_min);
        }
    }

    return Response.json([...agendamentos.values()]);
}

export async function PATCH(request: Request) {
    const recusa = await exigirAdmin();
    if (recusa) return recusa;

    let dados: unknown;
    try {
        dados = await request.json();
    } catch {
        return erro("O corpo da solicitação não contém JSON válido.", 400);
    }

    if (typeof dados !== "object" || dados === null) {
        return erro("Dados inválidos.", 400);
    }

    const corpo = dados as Record<string, unknown>;
    const agendamentoId = Number(corpo.agendamentoId);
    if (!Number.isInteger(agendamentoId) || agendamentoId < 1) {
        return erro("Agendamento inválido.", 400);
    }

    if (corpo.acao === "excluir") {
        const conexao = await db.getConnection();
        try {
            await conexao.beginTransaction();

            const [agendamentos] = await conexao.execute<RowDataPacket[]>(
                "SELECT id FROM agendamentos WHERE id = ? FOR UPDATE",
                [agendamentoId]
            );
            if (agendamentos.length === 0) {
                await conexao.rollback();
                return erro("Agendamento não encontrado.", 404);
            }

            await conexao.execute(
                "DELETE FROM agendamento_servicos WHERE agendamento_id = ?",
                [agendamentoId]
            );
            await conexao.execute(
                "DELETE FROM agendamentos WHERE id = ?",
                [agendamentoId]
            );

            await conexao.commit();
            return Response.json({ mensagem: "Agendamento excluído." });
        } catch (erroRecebido) {
            await conexao.rollback();
            throw erroRecebido;
        } finally {
            conexao.release();
        }
    }

    if (corpo.acao === "confirmar") {
        const [resultado] = await db.execute<ResultSetHeader>(
            "UPDATE agendamentos SET status = 'confirmado' WHERE id = ? AND status = 'pendente'",
            [agendamentoId]
        );

        if (resultado.affectedRows === 0) {
            const [linhas] = await db.execute<RowDataPacket[]>(
                "SELECT status FROM agendamentos WHERE id = ?",
                [agendamentoId]
            );
            if (linhas.length === 0) return erro("Agendamento não encontrado.", 404);
            return erro("Somente agendamentos pendentes podem ser confirmados.", 409);
        }

        return Response.json({ mensagem: "Agendamento confirmado." });
    }

    if (corpo.acao === "alterar-servico") {
        const servicoId = Number(corpo.servicoId);
        const statusServico = corpo.statusServico;

        if (!Number.isInteger(servicoId) || servicoId < 1) {
            return erro("Serviço inválido.", 400);
        }
        if (
            statusServico !== "pendente" &&
            statusServico !== "desistiu" &&
            statusServico !== "concluido"
        ) {
            return erro("Status de serviço inválido.", 400);
        }

        const conexao = await db.getConnection();
        try {
            await conexao.beginTransaction();

            const [agendamentos] = await conexao.execute<RowDataPacket[]>(
                "SELECT status FROM agendamentos WHERE id = ? FOR UPDATE",
                [agendamentoId]
            );
            if (agendamentos.length === 0) {
                await conexao.rollback();
                return erro("Agendamento não encontrado.", 404);
            }
            if (agendamentos[0].status === "concluido") {
                await conexao.rollback();
                return erro("Não é possível alterar um agendamento concluído.", 409);
            }

            const [servicos] = await conexao.execute<RowDataPacket[]>(
                `SELECT servico_id, status
                   FROM agendamento_servicos
                  WHERE agendamento_id = ?
                  FOR UPDATE`,
                [agendamentoId]
            );
            const servicoExiste = servicos.some(
                (servico) => Number(servico.servico_id) === servicoId
            );
            if (!servicoExiste) {
                await conexao.rollback();
                return erro("Serviço não encontrado neste agendamento.", 404);
            }

            await conexao.execute(
                `UPDATE agendamento_servicos
                    SET status = ?
                  WHERE agendamento_id = ? AND servico_id = ?`,
                [statusServico, agendamentoId, servicoId]
            );

            const servicosAtualizados = servicos.map((servico) => ({
                ...servico,
                status:
                    Number(servico.servico_id) === servicoId
                        ? statusServico
                        : servico.status,
            }));
            const todosDesistiram = servicosAtualizados.every(
                (servico) => servico.status === "desistiu"
            );
            const todosFinalizados = servicosAtualizados.every(
                (servico) => servico.status !== "pendente"
            );
            const algumConcluido = servicosAtualizados.some(
                (servico) => servico.status === "concluido"
            );
            let statusAgendamento = String(agendamentos[0].status);

            if (todosDesistiram) {
                statusAgendamento = "cancelado";
            } else if (todosFinalizados && algumConcluido) {
                statusAgendamento = "concluido";
            } else if (statusAgendamento === "cancelado") {
                statusAgendamento = "pendente";
            }

            if (statusAgendamento !== agendamentos[0].status) {
                await conexao.execute(
                    "UPDATE agendamentos SET status = ? WHERE id = ?",
                    [statusAgendamento, agendamentoId]
                );
            }

            await conexao.commit();
            return Response.json({
                mensagem: "Status do serviço atualizado.",
                statusAgendamento,
            });
        } catch (erroRecebido) {
            await conexao.rollback();
            throw erroRecebido;
        } finally {
            conexao.release();
        }
    }

    if (corpo.acao === "remarcar") {
        const data = String(corpo.data ?? "");
        const inicio = Number(corpo.inicio);
        const dia = dataValida(data);

        if (!dia) return erro("Data inválida.", 400);
        if (dia.getDay() === 0) return erro("Não atendemos aos domingos.", 400);
        if (
            !Number.isInteger(inicio) ||
            inicio % 30 !== 0 ||
            inicio < 13 * 60 ||
            inicio >= 21 * 60
        ) {
            return erro("Horário inválido.", 400);
        }
        if (new Date(montarDataHora(data, inicio).replace(" ", "T")) <= new Date()) {
            return erro("Escolha um horário futuro.", 400);
        }

        const conexao = await db.getConnection();
        try {
            await conexao.beginTransaction();

            const [agendamentos] = await conexao.execute<RowDataPacket[]>(
                "SELECT status FROM agendamentos WHERE id = ? FOR UPDATE",
                [agendamentoId]
            );
            if (agendamentos.length === 0) {
                await conexao.rollback();
                return erro("Agendamento não encontrado.", 404);
            }
            if (
                agendamentos[0].status === "cancelado" ||
                agendamentos[0].status === "concluido"
            ) {
                await conexao.rollback();
                return erro("Somente agendamentos ativos podem ser remarcados.", 409);
            }

            const [duracoes] = await conexao.execute<RowDataPacket[]>(
                `SELECT SUM(s.duracao_min) AS duracao
                   FROM agendamento_servicos ags
                   JOIN servicos s ON s.id = ags.servico_id
                  WHERE ags.agendamento_id = ? AND ags.status <> 'desistiu'`,
                [agendamentoId]
            );
            const duracao = Number(duracoes[0]?.duracao ?? 0);
            if (duracao <= 0) {
                await conexao.rollback();
                return erro("O agendamento não tem serviços ativos para remarcar.", 409);
            }

            const fechamento = (dia.getDay() === 6 ? 17 : 21) * 60;
            if (inicio + duracao > fechamento) {
                await conexao.rollback();
                return erro("Esse horário termina depois do fechamento.", 400);
            }

            const dataHoraInicio = montarDataHora(data, inicio);
            const dataHoraFim = montarDataHora(data, inicio + duracao);
            const [conflitos] = await conexao.execute<RowDataPacket[]>(
                `SELECT a.id
                   FROM agendamentos a
                   JOIN agendamento_servicos ags
                     ON ags.agendamento_id = a.id AND ags.status <> 'desistiu'
                   JOIN servicos s ON s.id = ags.servico_id
                  WHERE a.id <> ? AND a.status <> 'cancelado'
                    AND DATE(a.data_hora) = ?
                  GROUP BY a.id, a.data_hora
                 HAVING a.data_hora < ?
                    AND DATE_ADD(
                          a.data_hora,
                          INTERVAL SUM(s.duracao_min) MINUTE
                        ) > ?`,
                [agendamentoId, data, dataHoraFim, dataHoraInicio]
            );
            if (conflitos.length > 0) {
                await conexao.rollback();
                return erro("Esse horário já está ocupado.", 409);
            }

            await conexao.execute(
                "UPDATE agendamentos SET data_hora = ? WHERE id = ?",
                [dataHoraInicio, agendamentoId]
            );
            await conexao.commit();
            return Response.json({ mensagem: "Agendamento remarcado." });
        } catch (erroRecebido) {
            await conexao.rollback();
            throw erroRecebido;
        } finally {
            conexao.release();
        }
    }

    return erro("Ação inválida.", 400);
}