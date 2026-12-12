import { db } from "../../../lib/db";

export async function GET() {
  const [linhas] = await db.query("SELECT COUNT(*) AS total FROM usuarios");
  return Response.json(linhas);
}