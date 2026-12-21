import type { Config, Context } from "@netlify/functions"
import { db, guard, json, listJSON, newId, txt } from "../lib/core.mts"

export type Sessao = {
  id: string
  data: string // AAAA-MM-DD
  hora: string // HH:MM
  duracao: number // horas
  cliente: string
  telefone: string
  descricao: string
  sinalPago: boolean
  valor: string
  status: "marcada" | "concluida" | "cancelada"
  orcamentoId: string
}
const STATUS = ["marcada", "concluida", "cancelada"]
const DATA = /^\d{4}-\d{2}-\d{2}$/
const HORA = /^\d{2}:\d{2}$/

function apply(base: Sessao, b: Record<string, unknown>): Sessao | string {
  const o = { ...base }
  if (b.data !== undefined) o.data = txt(b.data, 10)
  if (b.hora !== undefined) o.hora = txt(b.hora, 5)
  if (b.duracao !== undefined) o.duracao = Math.max(0.5, Math.min(12, Number(b.duracao) || 1))
  if (b.cliente !== undefined) o.cliente = txt(b.cliente, 80)
  if (b.telefone !== undefined) o.telefone = txt(b.telefone, 30)
  if (b.descricao !== undefined) o.descricao = txt(b.descricao, 1000)
  if (b.sinalPago !== undefined) o.sinalPago = b.sinalPago === true
  if (b.valor !== undefined) o.valor = txt(b.valor, 30)
  if (b.status !== undefined && STATUS.includes(String(b.status))) o.status = b.status as Sessao["status"]
  if (b.orcamentoId !== undefined) o.orcamentoId = txt(b.orcamentoId, 40)
  if (!DATA.test(o.data)) return "Data inválida."
  if (!HORA.test(o.hora)) return "Horário inválido."
  if (!o.cliente) return "Escreva o nome do cliente."
  return o
}

/* Painel: GET/POST /api/agenda · PATCH/DELETE /api/agenda/:id */
export default async (req: Request, context: Context) => {
  const blocked = await guard(req)
  if (blocked) return blocked
  const { id } = context.params
  const s = db()

  if (!id && req.method === "GET") {
    const rows = await listJSON<Sessao>("agenda/")
    rows.sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora))
    return json(rows)
  }

  if (!id && req.method === "POST") {
    const b = await req.json().catch(() => ({}))
    const o = apply(
      { id: newId(), data: "", hora: "", duracao: 2, cliente: "", telefone: "", descricao: "", sinalPago: false, valor: "", status: "marcada", orcamentoId: "" },
      b,
    )
    if (typeof o === "string") return json({ erro: o }, 400)
    await s.setJSON(`agenda/${o.id}`, o)
    return json(o, 201)
  }

  if (!id) return json({ erro: "Método não permitido." }, 405)
  const key = `agenda/${id}`
  const cur = (await s.get(key, { type: "json" })) as Sessao | null
  if (!cur) return json({ erro: "Sessão não encontrada." }, 404)

  if (req.method === "PATCH") {
    const o = apply(cur, await req.json().catch(() => ({})))
    if (typeof o === "string") return json({ erro: o }, 400)
    await s.setJSON(key, o)
    return json(o)
  }
  if (req.method === "DELETE") {
    await s.delete(key)
    return json({ ok: true })
  }
  return json({ erro: "Método não permitido." }, 405)
}

export const config: Config = { path: ["/api/agenda", "/api/agenda/:id"] }
