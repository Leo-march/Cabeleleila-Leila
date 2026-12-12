"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/home", label: "Home", icon: "/icons/house-door.svg" },
  { href: "/agendamentos", label: "Agendar", icon: "/icons/alarm.svg" },
  { href: "/calendario", label: "Calendário", icon: "/icons/calendar-week.svg" },
  { href: "/historico", label: "Histórico", icon: "/icons/clock-history.svg" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [encolhida, setEncolhida] = useState(false);

  return (
    <aside
      className={`sticky top-0 flex h-screen shrink-0 flex-col bg-[#E0CE00] p-2 text-neutral-900 transition-[width] ${
        encolhida ? "w-14" : "w-28"
      }`}
    >
      <button
        type="button"
        onClick={() => setEncolhida(!encolhida)}
        aria-label={encolhida ? "Expandir menu" : "Recolher menu"}
        className="mt-4 flex cursor-pointer justify-center rounded-lg py-2 hover:bg-black/10"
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
                  aria-current={ativo ? "page" : undefined}
                  className="flex flex-col items-center gap-1 rounded-lg py-3 text-sm hover:bg-black/10 aria-[current=page]:bg-black/15 aria-[current=page]:font-semibold"
                >
                  <Image src={icon} alt="" width={24} height={24} />
                  <span className={encolhida ? "sr-only" : ""}>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}