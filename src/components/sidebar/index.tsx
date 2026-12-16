"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LinkSideBar } from "./links";

export default function Sidebar({ links }: { links: LinkSideBar[] }) {
  const pathname = usePathname();
  const [encolhida, setEncolhida] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [erroSair, setErroSair] = useState(false);

  async function sair() {
    setSaindo(true);
    setErroSair(false);

    try {
      const resposta = await fetch("/api/logout", { method: "POST" });
      if (!resposta.ok) throw new Error("Falha ao encerrar sessão.");
      window.location.assign("/login");
    } catch {
      setErroSair(true);
      setSaindo(false);
    }
  }

  return (
    <aside
      className={`sticky top-0 flex h-screen shrink-0 flex-col bg-[#E0CE00] p-2 text-neutral-900 transition-[width] ${
        encolhida ? "w-14" : "w-14 sm:w-28"
      }`}
    >
      <button
        type="button"
        onClick={() => setEncolhida(!encolhida)}
        aria-label={encolhida ? "Expandir menu" : "Recolher menu"}
        className="mt-4 flex cursor-pointer justify-center rounded-lg py-2 hover:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
      >
        <Image
          src={encolhida ? "/icons/arrow-bar-right.svg" : "/icons/arrow-bar-left.svg"}
          alt=""
          width={30}
          height={30}
        />
      </button>

      <nav className="flex flex-1 flex-col justify-center">
        <ul className="flex flex-col gap-2">
          {links.map(({ href, label, icon }) => {
            const ativo = pathname === href;
            const esconder = encolhida && !ativo;

            return (
              <li key={href} className={esconder ? "hidden" : ""}>
                <Link
                  href={href}
                  aria-label={label}
                  aria-current={ativo ? "page" : undefined}
                  title={label}
                  className="flex flex-col items-center gap-1 rounded-lg py-3 text-sm hover:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 aria-[current=page]:bg-black/15 aria-[current=page]:font-semibold"
                >
                  <Image src={icon} alt="" width={24} height={24} />
                  <span className={encolhida ? "sr-only" : "hidden sm:inline"}>
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {erroSair && (
        <p role="alert" className="mb-1 text-center text-xs text-red-800">
          Não foi possível sair.
        </p>
      )}
      <button
        type="button"
        onClick={sair}
        disabled={saindo}
        aria-label={saindo ? "Encerrando sessão" : "Sair"}
        title="Sair"
        className="mb-4 flex cursor-pointer flex-col items-center gap-1 rounded-lg py-2 text-sm hover:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 disabled:cursor-wait disabled:opacity-60"
      >
        <Image src="/icons/box-arrow-right.svg" alt="" width={24} height={24} />
        <span className={encolhida ? "sr-only" : "hidden sm:inline"}>
          {saindo ? "Saindo..." : "Sair"}
        </span>
      </button>
    </aside>
  );
}