export type LinkSideBar = {
  label: string;
  href: string;
  icon: string;
};

export const linksCliente: LinkSideBar[] = [
  { href: "/home", label: "Home", icon: "/icons/house-door.svg" },
  { href: "/agendamentos", label: "Agendar", icon: "/icons/alarm.svg" },
  { href: "/calendario", label: "Calendário", icon: "/icons/calendar-week.svg" },
  { href: "/historico", label: "Histórico", icon: "/icons/clock-history.svg" },
];

export const linksAdmin: LinkSideBar[] = [
  { href: "/admin/agendamentos", label: "Agendamentos", icon: "/icons/clipboard.svg" },
  { href: "/admin/calendario", label: "Calendário", icon: "/icons/calendar-week.svg" },
  { href: "/admin/desempenho", label: "Desempenho", icon: "/icons/graph-up.svg" },
];