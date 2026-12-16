"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

export default function CadastroPage() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [fone, setFone] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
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
      <form
        onSubmit={cadastrar}
        className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-2xl border border-yellow-700/20 bg-[#E0CE00] p-6 text-slate-950 shadow-xl sm:p-8"
      >
        <header className="space-y-1 text-center">
          <h1 className="text-2xl font-bold">Crie sua conta</h1>
          <p className="text-sm text-slate-800">Preencha seus dados para se cadastrar.</p>
        </header>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          Nome
          <input
            autoComplete="name"
            required
            placeholder="Seu nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-base font-normal text-slate-950 placeholder:text-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          E-mail
          <input
            type="email"
            autoComplete="email"
            required
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-base font-normal text-slate-950 placeholder:text-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          />
        </label>

        <div className="flex flex-col gap-1 text-sm font-semibold">
          <label htmlFor="cadastro-senha">Senha</label>
          <span className="relative w-full">
            <input
              id="cadastro-senha"
              type={mostrarSenha ? "text" : "password"}
              autoComplete="new-password"
              required
              placeholder="Crie uma senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full rounded-lg border border-slate-400 bg-white px-3 py-2 pr-12 text-base font-normal text-slate-950 placeholder:text-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            />
            <button
              type="button"
              aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
              aria-pressed={mostrarSenha}
              onClick={() => setMostrarSenha((visivel) => !visivel)}
              className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-neutral-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
            >
              <Image
                src={mostrarSenha ? "/icons/eye-slash.svg" : "/icons/eye.svg"}
                alt=""
                width={18}
                height={18}
              />
            </button>
          </span>
        </div>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          Telefone
          <input
            type="tel"
            autoComplete="tel"
            required
            placeholder="(00) 00000-0000"
            value={fone}
            onChange={(e) => setFone(e.target.value)}
            className="w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-base font-normal text-slate-950 placeholder:text-slate-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          />
        </label>

        {erro && (
          <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
            {erro}
          </p>
        )}

        <button
          type="submit"
          className="min-h-11 rounded-lg bg-slate-950 px-4 py-2 font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
        >
          Cadastrar
        </button>

        <p className="text-center text-sm text-slate-900">
          Já tem conta?{" "}
          <Link
            href="/login"
            className="font-semibold underline decoration-slate-700 underline-offset-2 hover:decoration-2"
          >
            Entre aqui
          </Link>
        </p>
      </form>
    </main>
  );
}