import type { RowDataPacket } from "mysql2";
import { db } from "./db";
import { lerSessao } from "./session";

export async function exigirAdmin() {
    const sessao = await lerSessao();
    if (!sessao) return Response.json({ erro: "Faça login novamente" }, { status: 401 });
    const [linhas] = await db.query<RowDataPacket[]>(
        "SELECT papel FROM usuarios WHERE id = ?",
        [sessao.id]
    );
    const usuario = linhas[0];
    if (usuario == undefined ) return Response.json({ erro: "Usuário não encontrado" }, { status: 401 });
    if (usuario.papel !== "admin") return Response.json({ erro: "Acesso negado: Apenas administradores podem acessar esta função" }, { status: 403 });


return null;
}