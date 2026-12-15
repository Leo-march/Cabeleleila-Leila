import type { RowDataPacket } from "mysql2";
import { db } from "../../../../lib/db";
import { lerSessao } from "../../../../lib/session";

export async function GET() {
    const sessao = await lerSessao();
    if (!sessao) return Response.json({ erro: "Faça login novamente" }, { status: 401 });
}

    const [linhas] = await db.query<RowDataPacket[]>(
        `SELECT u.nome as nome, u.telefone as telefone, a.id, DATE_FORMAT(a.data_hora, '%Y-%m-%d') AS data, ags.preco, s.nome as servico, s.duracao_min, a.status, DATE_FORMAT(a.criado_em, '%d/%m/%Y %H:%i') AS criado_em
       FROM agendamentos a
       JOIN agendamento_servicos ags ON ags.agendamento_id = a.id
       JOIN usuarios u ON u.id = a.usuario_id
       JOIN servicos s ON s.id = ags.servico_id
      ORDER BY a.data_hora, s.id`,
    );