import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";

export async function criarSessao(id: number, papel: string) {
  if (!process.env.SESSION_SECRET) throw new Error("SESSION_SECRET não definido");
  const chave = new TextEncoder().encode(process.env.SESSION_SECRET);

  const token = await new SignJWT({ id, papel })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1d")
    .sign(chave);

  const loja = await cookies();
  loja.set("sessao", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 1,
  });
}
export async function lerSessao() {
  const salao = await cookies();
  const token = salao.get("sessao")?.value;
  if (!token || !process.env.SESSION_SECRET) return null;

  try {
    const chave = new TextEncoder().encode(process.env.SESSION_SECRET);
    const { payload } = await jwtVerify(token, chave, { algorithms: ["HS256"] });
    return { id: Number(payload.id), papel: String(payload.papel) };
  } catch {
    return null;
  }
}