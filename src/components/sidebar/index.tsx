import Link from "next/link";

export default function Sidebar() {
    return (
        <aside className="w-1/8 min-h-screen bg-[#E0CE00] text-white p-4">
            <nav className="flex flex-col gap-2">
                <li><Link href="/home">Home</Link></li>
                <li><Link href="/agendamentos">Agendar</Link></li>
                <li><Link href="/calendario">Calendário</Link></li>
                <li><Link href="/historico">Histórico</Link></li>
            </nav>
        </aside>
    );
}