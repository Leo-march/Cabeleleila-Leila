import bcrypt from "bcryptjs";
import { db } from "../../../lib/db";

const erro = (mensagem: string, status: number) =>
    Response.json({ erro: mensagem }, { status });

export async function GET(request: Request) {
    const dados = await request.json().catch(() => null);
    const email = String(dados?.email ?? "").trim().toLowerCase();
    const senha = String(dados?.senha ?? "");

    if (!email.includes("@") || email.length > 150) return erro("E-mail inválido", 400);
    if (senha.length < 8 || Buffer.byteLength(senha) > 72) return erro("Senha inválida", 400);

    const senhaHash = await bcrypt.hash(senha, 12);

    try {
        await db.execute(
            "INSERT INTO usuarios (nome, email, telefone, senha_hash) VALUES (?, ?, ?, ?)",
            [nome, email, telefone, senhaHash]
        );
    } catch (e) {
        if ((e as { code?: string }).code === "ER_DUP_ENTRY") {
            return erro("E-mail já cadastrado", 409);
        }
        throw e;
    }

    return Response.json({ mensagem: "Login realizado" }, { status: 201 });
}