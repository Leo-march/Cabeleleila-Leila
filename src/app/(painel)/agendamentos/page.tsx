"use client";

import { useEffect, useState } from "react";

type Servico = { id: number; nome: string };

export default function AgendamentosPage() {
  const [servicos, setServicos] = useState<Servico[]>([]);

  useEffect(() => {
    fetch("/api/servicos")
      .then((resposta) => resposta.json())
      .then((dados) => setServicos(dados));
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form className="text-center bg-[#E0CE00] mx-auto flex w-[500px] max-w-full flex-col gap-3 p-6">

      <button type="submit" className="bg-black text-white rounded border p-2">Agendar</button>

    </form>
    </main>
  );
}