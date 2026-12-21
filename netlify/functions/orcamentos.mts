import type { Config, Context } from "@netlify/functions"
import { db, guard, IMG_TYPES, json, listJSON, MAX_IMG, newId, txt } from "../lib/core.mts"

export type Orcamento = {
  id: string
  criadoEm: string
  nome: string
  telefone: string
  estilo: string
  local: string
  tamanho: number
  cor: string
  tipo: string
  ideia: string
  fotos: number
  status: "novo" | "respondido" | "agendado" | "arquivado"
  notas: string
}
const STATUS = ["novo", "respondido", "agendado", "arquivado"]

/*
 * POST /api/orcamentos           — público, vem do formulário do site (multipart, até 3 fotos)
 * GET  /api/orcamentos           — painel: lista
 * PATCH/DELETE /api/orcamentos/:id — painel
 * GET  /api/orcamentos/:id/foto/:n — painel: foto de referência
 */
export default async (req: Request, context: Context) => {
  const { id, n } = context.params
  const s = db()

  if (!id && req.method === "POST") {
    let f: FormData
    try {
      f = await req.formData()
    } catch {
      return json({ erro: "Pedido inválido." }, 400)
    }
    if (txt(f.get("site"))) return json({ ok: true }) // armadilha para robôs: campo invisível preenchido
    const nome = txt(f.get("nome"), 80)
    if (!nome) return json({ erro: "Escreva seu nome." }, 400)
    const fotos = f.getAll("foto").filter((x): x is File => x instanceof File && x.size > 0).slice(0, 3)
    for (const p of fotos) {
      if (!IMG_TYPES.includes(p.type) || p.size > MAX_IMG) return json({ erro: "Foto em formato ou tamanho inválido." }, 400)
    }
    const o: Orcamento = {
      id: newId(),
      criadoEm: new Date().toISOString(),
      nome,
      telefone: txt(f.get("telefone"), 30),
      estilo: txt(f.get("estilo"), 60),
      local: txt(f.get("local"), 60),
      tamanho: Math.max(0, Math.min(200, Number(f.get("tamanho")) || 0)),
      cor: txt(f.get("cor"), 40),
      tipo: txt(f.get("tipo"), 40),
      ideia: txt(f.get("ideia"), 2000),
      fotos: fotos.length,
      status: "novo",
      notas: "",
    }
    await Promise.all(fotos.map((p, i) => s.set(`orc-foto/${o.id}/${i}`, p, { metadata: { type: p.type } })))
    await s.setJSON(`orc/${o.id}`, o)
    return json({ ok: true, id: o.id }, 201)
  }

  const blocked = await guard(req)
  if (blocked) return blocked

  if (!id && req.method === "GET") return json(await listJSON<Orcamento>("orc/"))

  if (!id) return json({ erro: "Método não permitido." }, 405)
  const key = `orc/${id}`

  if (n !== undefined && req.method === "GET") {
    const e = await s.getWithMetadata(`orc-foto/${id}/${Number(n) || 0}`, { type: "stream" })
    if (!e) return new Response("Não encontrada", { status: 404 })
    return new Response(e.data, { headers: { "content-type": String(e.metadata.type || "image/jpeg"), "cache-control": "private, max-age=3600" } })
  }

  const cur = (await s.get(key, { type: "json" })) as Orcamento | null
  if (!cur) return json({ erro: "Pedido não encontrado." }, 404)

  if (req.method === "PATCH") {
    const b = await req.json().catch(() => ({}))
    if (b.status !== undefined && STATUS.includes(b.status)) cur.status = b.status
    if (b.notas !== undefined) cur.notas = txt(b.notas, 2000)
    await s.setJSON(key, cur)
    return json(cur)
  }

  if (req.method === "DELETE") {
    await Promise.all([s.delete(key), ...Array.from({ length: cur.fotos }, (_, i) => s.delete(`orc-foto/${id}/${i}`))])
    return json({ ok: true })
  }

  return json({ erro: "Método não permitido." }, 405)
}

export const config: Config = {
  path: ["/api/orcamentos", "/api/orcamentos/:id", "/api/orcamentos/:id/foto/:n"],
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
}
