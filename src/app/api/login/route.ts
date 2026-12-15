import type {RowDataPacket} from "mysql2";
import bcrypt from "bcryptjs";
import { db } from "../../../lib/db";
import { criarSessao } from "../../../lib/session";

const erro = (mensagem: string, status: number) =>
    Response.json({ erro: mensagem }, { status });

export async function POST(request: Request) {
    const dados = await request.json().catch(() => null);
    const email = String(dados?.email ?? "").trim().toLowerCase();
    const senha = String(dados?.senha ?? "");

    if (!email || !senha) return erro("Preencha todos os campos", 400);

    const [usuarios] = await db.execute<RowDataPacket[]>(
        "SELECT id, papel, senha_hash FROM usuarios WHERE email = ?",
        [email]
    );
    const usuario = usuarios[0];

    if (!usuario || !await bcrypt.compare(senha, usuario.senha_hash)){
     return erro("E-mail ou senha inválidos", 401);
    }

    await criarSessao(usuario.id, usuario.papel);
    

    return Response.json({ mensagem: "Login realizado", papel: usuario.papel });
}