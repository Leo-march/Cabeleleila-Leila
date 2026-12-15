export function dataDoAgendamento(agendamento: {
  data: string;
  inicio: number;
}) {
  const data = new Date(`${agendamento.data}T00:00:00`);
  data.setMinutes(agendamento.inicio);
  return data;
}

export function formatarData(data: string) {
  return new Date(`${data}T00:00:00`).toLocaleDateString("pt-BR");
}

export function formatarHora(minutos: number) {
  return `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(
    minutos % 60
  ).padStart(2, "0")}`;
}

export function formatarMoeda(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
