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
    servicos: { nome: string; preco: number; duracao: number }[];
};

export async function GET() {
    const sessao = await lerSessao();
    if (!sessao) return Response.json({ erro: "Faça login novamente" }, { status: 401 });

    const [linhas] = await db.query<RowDataPacket[]>(
        `SELECT a.id,
            DATE_FORMAT(a.data_hora, '%Y-%m-%d') AS data,
            HOUR(a.data_hora) * 60 + MINUTE(a.data_hora) AS inicio,
            a.status,
            DATE_FORMAT(a.criado_em, '%d/%m/%Y %H:%i') AS criado_em,
            s.nome, ags.preco, s.duracao_min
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
        agendamento.servicos.push({
            nome: linha.nome, preco: Number(linha.preco), duracao: Number(linha.duracao_min),
        });
        agendamento.total += Number(linha.preco);
        agendamento.fim += Number(linha.duracao_min);
    }

    return Response.json([...agendamentos.values()]);
}