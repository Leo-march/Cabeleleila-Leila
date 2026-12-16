import type { RowDataPacket } from "mysql2";
import { db } from "../../../lib/db";

export async function GET() {
  const [servicos] = await db.query<
    (RowDataPacket & { preco: number | string })[]
  >("SELECT * FROM servicos");
  return Response.json(
    servicos.map((servico) => ({
      ...servico,
      preco: Number(servico.preco),
    }))
  );
}