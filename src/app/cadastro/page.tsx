"use client";

import Link from "next/link";
import { useState } from "react";

export default function CadastroPage() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [fone, setFone] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");

  async function cadastrar(e: React.SubmitEvent<HTMLFormElement>) {
  e.preventDefault(); 
  setErro("");       

  try {
    const resposta = await fetch("/api/cadastro", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome, email, telefone: fone, senha }),
    });

    if (!resposta.ok) {
      const dados = await resposta.json().catch(() => null);
      setErro(dados?.erro ?? "Não foi possível cadastrar. Tente mais tarde.");
      return;
    }

    window.location.href = "/login";
  } catch {
    setErro("Sem conexão com o servidor.");
  }
}

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={cadastrar} className="text-center bg-[#E0CE00] mx-auto flex w-[500px] max-w-full flex-col gap-3 p-6">
        <h1>Bem vindo a Cabeleleila Leila!</h1>
        <h1>Insira seus dados para realizar o Cadastro</h1>

      <input
        placeholder="Nome"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        className="bg-white rounded border p-2"
      />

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

      <input
        placeholder="Telefone"
        value={fone}
        onChange={(e) => setFone(e.target.value)}
        className="bg-white rounded border p-2"
      />


      {erro && <p className="text-red-600">{erro}</p>}

      <button type="submit" className="bg-black text-white rounded border p-2">Cadastrar</button>

      <p>Ou realize seu <Link href="/login" className="text-blue-500 hover:underline">login</Link> se já tiver uma conta.</p>
    </form>
    </main>
  );
}