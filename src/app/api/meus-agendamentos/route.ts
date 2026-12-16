import type { RowDataPacket } from "mysql2";
import { db } from "../../../lib/db";
import { lerSessao } from "../../../lib/session";

type Agendamento = {
    id: number;
    data: string;
    inicio: number;
    fim: number;
    status: string;
    criadoEm: string;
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

function dataHora(data: string, inicio: number) {
    const hora = String(Math.floor(inicio / 60)).padStart(2, "0");
    const minuto = String(inicio % 60).padStart(2, "0");
    return `${data} ${hora}:${minuto}:00`;
}

export async function GET() {
    const sessao = await lerSessao();
    if (!sessao) return Response.json({ erro: "Faça login novamente" }, { status: 401 });

    const [linhas] = await db.query<RowDataPacket[]>(
        `SELECT a.id,
            DATE_FORMAT(a.data_hora, '%Y-%m-%d') AS data,
            HOUR(a.data_hora) * 60 + MINUTE(a.data_hora) AS inicio,
            a.status,
            DATE_FORMAT(a.criado_em, '%d/%m/%Y %H:%i') AS criado_em,
            s.id AS servico_id, s.nome, ags.preco,
            s.duracao_min, ags.status AS servico_status
       FROM agendamentos a
       JOIN agendamento_servicos ags ON ags.agendamento_id = a.id
       JOIN servicos s ON s.id = ags.servico_id
      WHERE a.usuario_id = ?
      ORDER BY a.data_hora, s.id`,
        [sessao.id]
    );

    const agendamentos = new Map<number, Agendamento>();

    for (const linha of linhas) {
        if (!agendamentos.has(linha.id)) {
            agendamentos.set(linha.id, {
                id: linha.id, data: linha.data, inicio: Number(linha.inicio),
                fim: Number(linha.inicio), status: linha.status,
                criadoEm: linha.criado_em, total: 0, servicos: [],
            });
        }
        const agendamento = agendamentos.get(linha.id)!;
        const preco = Number(linha.preco);
        const precoCobrado = linha.servico_status === "desistiu"
            ? Math.round(preco * 50) / 100
            : preco;
        agendamento.servicos.push({
            id: Number(linha.servico_id),
            nome: linha.nome,
            preco,
            precoCobrado,
            duracao: Number(linha.duracao_min),
            status: linha.servico_status,
        });
        agendamento.total += precoCobrado;
        if (linha.servico_status !== "desistiu") {
            agendamento.fim += Number(linha.duracao_min);
        }
    }

    return Response.json([...agendamentos.values()]);
}

export async function PATCH(request: Request) {
    const sessao = await lerSessao();
    if (!sessao) return erro("Faça login novamente", 401);

    const dados = await request.json().catch(() => null);
    if (typeof dados !== "object" || dados === null) {
        return erro("Dados inválidos.", 400);
    }

    const corpo = dados as Record<string, unknown>;
    const agendamentoId = Number(corpo.agendamentoId);
    const data = String(corpo.data ?? "");
    const inicio = Number(corpo.inicio);
    const ids = Array.isArray(corpo.servicos) ? corpo.servicos.map(Number) : [];
    const dia = dataValida(data);

    if (!Number.isInteger(agendamentoId) || agendamentoId < 1) {
        return erro("Agendamento inválido.", 400);
    }

    if (corpo.acao === "cancelar") {
        const conexao = await db.getConnection();
        let transacaoAberta = false;
        try {
            await conexao.beginTransaction();
            transacaoAberta = true;

            const [agendamentos] = await conexao.execute<RowDataPacket[]>(
                `SELECT status, data_hora <= NOW() AS passou
                   FROM agendamentos
                  WHERE id = ? AND usuario_id = ?
                  FOR UPDATE`,
                [agendamentoId, sessao.id]
            );
            if (agendamentos.length === 0) {
                await conexao.rollback();
                transacaoAberta = false;
                return erro("Agendamento não encontrado.", 404);
            }
            if (
                agendamentos[0].status === "cancelado" ||
                agendamentos[0].status === "concluido"
            ) {
                await conexao.rollback();
                transacaoAberta = false;
                return erro("Este agendamento não pode ser cancelado.", 409);
            }
            if (Number(agendamentos[0].passou)) {
                await conexao.rollback();
                transacaoAberta = false;
                return erro("Agendamentos passados não podem ser cancelados.", 409);
            }

            const [servicos] = await conexao.execute<RowDataPacket[]>(
                `SELECT status
                   FROM agendamento_servicos
                  WHERE agendamento_id = ?
                  FOR UPDATE`,
                [agendamentoId]
            );
            if (
                servicos.length === 0 ||
                servicos.some((servico) => servico.status !== "pendente")
            ) {
                await conexao.rollback();
                transacaoAberta = false;
                return erro(
                    "Agendamentos com serviços já atualizados não podem ser cancelados.",
                    409
                );
            }

            await conexao.execute(
                `UPDATE agendamento_servicos
                    SET status = 'desistiu'
                  WHERE agendamento_id = ?`,
                [agendamentoId]
            );
            await conexao.execute(
                "UPDATE agendamentos SET status = 'cancelado' WHERE id = ?",
                [agendamentoId]
            );

            await conexao.commit();
            transacaoAberta = false;
            return Response.json({
                mensagem: "Agendamento cancelado. Será cobrado 50% de cada serviço.",
            });
        } catch (erroRecebido) {
            if (transacaoAberta) await conexao.rollback();
            throw erroRecebido;
        } finally {
            conexao.release();
        }
    }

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
    if (
        ids.length === 0 ||
        ids.some((id) => !Number.isInteger(id) || id < 1) ||
        new Set(ids).size !== ids.length
    ) {
        return erro("Escolha ao menos um serviço.", 400);
    }
    if (new Date(dataHora(data, inicio).replace(" ", "T")) <= new Date()) {
        return erro("Escolha um horário futuro.", 400);
    }

    const conexao = await db.getConnection();
    let transacaoAberta = false;
    try {
        await conexao.beginTransaction();
        transacaoAberta = true;

        const [agendamentos] = await conexao.execute<RowDataPacket[]>(
            `SELECT status,
                    data_hora >= DATE_ADD(NOW(), INTERVAL 2 DAY) AS pode_alterar
               FROM agendamentos
              WHERE id = ? AND usuario_id = ?
              FOR UPDATE`,
            [agendamentoId, sessao.id]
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
            return erro("Somente agendamentos ativos podem ser alterados.", 409);
        }
        if (!Number(agendamentos[0].pode_alterar)) {
            await conexao.rollback();
            return erro("As alterações só podem ser feitas com 48 horas de antecedência.", 409);
        }

        const [servicosAtuais] = await conexao.execute<RowDataPacket[]>(
            `SELECT servico_id, status
               FROM agendamento_servicos
              WHERE agendamento_id = ?
              FOR UPDATE`,
            [agendamentoId]
        );
        if (servicosAtuais.some((servico) => servico.status !== "pendente")) {
            await conexao.rollback();
            return erro("Este agendamento já possui serviços atualizados e não pode ser alterado.", 409);
        }
        const idsAtuais = new Set(
            servicosAtuais.map((servico) => Number(servico.servico_id))
        );

        const [todosServicos] = await conexao.query<RowDataPacket[]>(
            "SELECT id, preco, duracao_min FROM servicos FOR UPDATE"
        );
        const escolhidos = todosServicos.filter((servico) =>
            ids.includes(Number(servico.id))
        );
        if (escolhidos.length !== ids.length) {
            await conexao.rollback();
            return erro("Um ou mais serviços não existem.", 400);
        }

        const duracao = escolhidos.reduce(
            (soma, servico) => soma + Number(servico.duracao_min),
            0
        );
        const fim = inicio + duracao;
        const fechamento = (dia.getDay() === 6 ? 17 : 21) * 60;
        if (inicio < 13 * 60 || fim > fechamento) {
            await conexao.rollback();
            return erro("O horário termina fora do expediente.", 400);
        }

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
            [
                agendamentoId,
                data,
                dataHora(data, fim),
                dataHora(data, inicio),
            ]
        );
        if (conflitos.length > 0) {
            await conexao.rollback();
            return erro("Esse horário já está ocupado.", 409);
        }

        await conexao.execute(
            "UPDATE agendamentos SET data_hora = ? WHERE id = ?",
            [dataHora(data, inicio), agendamentoId]
        );
        for (const id of idsAtuais) {
            if (!ids.includes(id)) {
                await conexao.execute(
                    `DELETE FROM agendamento_servicos
                      WHERE agendamento_id = ? AND servico_id = ?`,
                    [agendamentoId, id]
                );
            }
        }
        for (const servico of escolhidos) {
            if (!idsAtuais.has(Number(servico.id))) {
                await conexao.execute(
                    `INSERT INTO agendamento_servicos
                        (agendamento_id, servico_id, preco, status)
                     VALUES (?, ?, ?, 'pendente')`,
                    [agendamentoId, servico.id, servico.preco]
                );
            }
        }

        await conexao.commit();
        transacaoAberta = false;
        return Response.json({ mensagem: "Agendamento alterado com sucesso." });
    } catch (erroRecebido) {
        if (transacaoAberta) await conexao.rollback();
        throw erroRecebido;
    } finally {
        conexao.release();
    }
}