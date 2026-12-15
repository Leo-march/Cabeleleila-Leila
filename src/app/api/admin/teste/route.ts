import { exigirAdmin } from "../../../../lib/admin";

export async function GET() {
  const recusa = await exigirAdmin();
  if (recusa) return recusa;

  return Response.json({ mensagem: "Acesso permitido" });
}