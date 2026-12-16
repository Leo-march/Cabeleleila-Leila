import { cookies } from "next/headers";

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete("sessao");

  return Response.json({ mensagem: "Sessão encerrada" });
}
