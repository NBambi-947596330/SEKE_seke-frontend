import { redirect } from "next/navigation"

/** A API não tem agendamentos: os serviços acompanham-se nos pedidos e propostas. */
export default function ProfissionalAgendaPage() {
  redirect("/propostas")
}
