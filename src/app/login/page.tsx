"use client";

import Link from "next/link";
import { useState } from "react";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [erro, setErro] = useState("");

    async function fazerLogin(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault();
        setErro("");

        try {
            const resposta = await fetch("/api/login", {
                method: "GET",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, senha }),
            });

            if (!resposta.ok) {
                const dados = await resposta.json().catch(() => null);
                setErro(dados?.erro ?? "Não foi possível realizar o login. Tente mais tarde.");
                return;
            }

            window.location.href = "/home";
        } catch {
            setErro("Sem conexão com o servidor.");
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center p-4">
            <form onSubmit={fazerLogin} className="text-center bg-[#E0CE00] mx-auto flex w-[500px] max-w-full flex-col gap-3 p-6">
                <h1>Bem vindo a Cabeleleila Leila!</h1>
                <h1>Insira seus dados para fazer o Login!</h1>

                <input
                    placeholder="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-white rounded border p-2"
                />

                <input
                    placeholder="Senha"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    className="bg-white rounded border p-2"
                />

                {erro && <p className="text-red-600">{erro}</p>}

                <button type="submit" className="bg-black text-white rounded border p-2">Fazer Login</button>
                <p>Ou realize seu <Link href="/cadastro" className="text-blue-500 hover:underline">cadastro</Link> se ainda não tiver uma conta.</p>
            </form>
        </main>
    );
}