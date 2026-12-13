import { db } from "../../../lib/db";

export async function GET() {
  const [servicos] = await db.query("SELECT * FROM servicos");
  return Response.json(servicos);
}