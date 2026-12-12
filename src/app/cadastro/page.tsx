"use client";

import { useState } from "react";

export default function CadastroPage() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [fone, setFone] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");

  return (
    <form className="mx-auto flex max-w-sm flex-col gap-3 p-6">
      <h1>Criar conta</h1>

      <input
        placeholder="Nome"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        className="rounded border p-2"
      />

      {/* e-mail, telefone e senha: sua vez */}

      {erro && <p className="text-red-600">{erro}</p>}

      <button type="submit" className="rounded border p-2">Cadastrar</button>
    </form>
  );
}