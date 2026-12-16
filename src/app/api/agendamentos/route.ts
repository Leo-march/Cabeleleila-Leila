import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { db } from "../../../lib/db";
import { lerSessao } from "../../../lib/session";

const erro = (mensagem: string, status: number) =>
  Response.json({ erro: mensagem }, { status });

const dataHora = (data: string, min: number) =>
  `${data} ${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}:00`;

export async function GET(request: Request) {
  const data = new URL(request.url).searchParams.get("data") ?? "";
  const dia = new Date(`${data}T00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || dia.getDate() !== Number(data.slice(8))) {
    return erro("Data inválida", 400);
  }

  const [ocupados] = await db.execute<RowDataPacket[]>(
    `SELECT
       HOUR(a.data_hora) * 60 + MINUTE(a.data_hora) AS inicio,
       HOUR(a.data_hora) * 60 + MINUTE(a.data_hora) + SUM(s.duracao_min) AS fim
       FROM agendamentos a
       JOIN agendamento_servicos ags ON ags.agendamento_id = a.id
       JOIN servicos s ON s.id = ags.servico_id
      WHERE a.status <> 'cancelado'
        AND ags.status <> 'desistiu'
        AND DATE(a.data_hora) = ?
      GROUP BY a.id, a.data_hora`,
    [data]
  );

  return Response.json({
    ocupados: ocupados.map((agendamento) => ({
      inicio: Number(agendamento.inicio),
      fim: Number(agendamento.fim),
    })),
  });
}

export async function POST(request: Request) {
  const sessao = await lerSessao();
  if (!sessao) return erro("Faça login novamente", 401);

  const dados = await request.json().catch(() => null);
  const data = String(dados?.data ?? "");
  const inicio = Number(dados?.inicio);
  const ids: number[] = Array.isArray(dados?.servicos) ? dados.servicos.map(Number) : [];

  const dia = new Date(`${data}T00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || dia.getDate() !== Number(data.slice(8))) {
    return erro("Data inválida", 400);
  }
  if (dia.getDay() === 0) return erro("Não atendemos aos domingos", 400);
  if (!Number.isInteger(inicio) || inicio % 30 !== 0) return erro("Horário inválido", 400);
  if (ids.length === 0 || new Set(ids).size !== ids.length) return erro("Escolha os serviços", 400);
  if (new Date(dataHora(data, inicio).replace(" ", "T")) <= new Date()) {
    return erro("Esse horário já passou", 400);
  }

  const conexao = await db.getConnection();
  let transacaoAberta = false;
  try {
    await conexao.beginTransaction();
    transacaoAberta = true;

    const [todos] = await conexao.query<RowDataPacket[]>(
      "SELECT id, preco, duracao_min FROM servicos FOR UPDATE"
    );
    const escolhidos = todos.filter((s) => ids.includes(s.id));
    if (escolhidos.length !== ids.length) return erro("Serviço inexistente", 400);

    const duracao = escolhidos.reduce((soma, s) => soma + s.duracao_min, 0);
    const fim = inicio + duracao;
    const fecha = (dia.getDay() === 6 ? 17 : 21) * 60;
    if (inicio < 13 * 60 || fim > fecha) return erro("Fora do horário de atendimento", 400);

    const [conflitos] = await conexao.execute<RowDataPacket[]>(
      `SELECT a.id
         FROM agendamentos a
         JOIN agendamento_servicos ags ON ags.agendamento_id = a.id
         JOIN servicos s ON s.id = ags.servico_id
        WHERE a.status <> 'cancelado'
          AND ags.status <> 'desistiu'
          AND DATE(a.data_hora) = ?
        GROUP BY a.id, a.data_hora
       HAVING a.data_hora < ?
          AND DATE_ADD(a.data_hora, INTERVAL SUM(s.duracao_min) MINUTE) > ?`,
      [data, dataHora(data, fim), dataHora(data, inicio)]
    );
    if (conflitos.length > 0) return erro("Esse horário já está ocupado", 409);

    const [novo] = await conexao.execute<ResultSetHeader>(
      "INSERT INTO agendamentos (usuario_id, data_hora) VALUES (?, ?)",
      [sessao.id, dataHora(data, inicio)]
    );
    for (const s of escolhidos) {
      await conexao.execute(
        "INSERT INTO agendamento_servicos (agendamento_id, servico_id, preco) VALUES (?, ?, ?)",
        [novo.insertId, s.id, s.preco]
      );
    }

    await conexao.commit();
    transacaoAberta = false;
    return Response.json({ mensagem: "Agendamento realizado" }, { status: 201 });
  } finally {
    try {
      if (transacaoAberta) await conexao.rollback();
    } finally {
      conexao.release();
    }
  }
}