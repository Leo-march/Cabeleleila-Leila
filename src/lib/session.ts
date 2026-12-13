import { SignJWT } from "jose";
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