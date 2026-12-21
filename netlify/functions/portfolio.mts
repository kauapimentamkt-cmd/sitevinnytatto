import type { Config, Context } from "@netlify/functions"
import { db, guard, IMG_TYPES, json, MAX_IMG, newId, txt } from "../lib/core.mts"

export type Trabalho = { id: string; estilo: string; local: string; ordem: number; criadoEm: string; v: number }

async function all() {
  const s = db()
  const { blobs } = await s.list({ prefix: "pf/" })
  const rows = (await Promise.all(blobs.map(b => s.get(b.key, { type: "json" })))).filter(Boolean) as Trabalho[]
  return rows.sort((a, b) => a.ordem - b.ordem || b.criadoEm.localeCompare(a.criadoEm))
}

/*
 * GET  /api/portfolio            — público: lista em ordem
 * GET  /api/portfolio/:id/foto   — público: a foto
 * POST /api/portfolio            — painel: nova foto (multipart)
 * PATCH /api/portfolio/:id       — painel: estilo, local ou foto nova
 * PUT  /api/portfolio            — painel: nova ordem { ids: [...] }
 * DELETE /api/portfolio/:id      — painel
 */
export default async (req: Request, context: Context) => {
  const { id } = context.params
  const path = new URL(req.url).pathname
  const s = db()

  if (!id && req.method === "GET") return json(await all(), 200, { "cache-control": "public, max-age=0, must-revalidate" })

  if (id && path.endsWith("/foto") && req.method === "GET") {
    const e = await s.getWithMetadata(`pf-foto/${id}`, { type: "stream" })
    if (!e) return new Response("Não encontrada", { status: 404 })
    // A URL leva ?v=<versão>, então a foto pode ficar em cache por muito tempo.
    return new Response(e.data, { headers: { "content-type": String(e.metadata.type || "image/jpeg"), "cache-control": "public, max-age=31536000, immutable" } })
  }

  const blocked = await guard(req)
  if (blocked) return blocked

  const foto = async (f: FormData) => {
    const p = f.get("foto")
    if (!(p instanceof File) || !p.size) return null
    if (!IMG_TYPES.includes(p.type) || p.size > MAX_IMG) throw new Error("Foto em formato ou tamanho inválido (JPG, PNG ou WebP até 4 MB).")
    return p
  }

  try {
    if (!id && req.method === "POST") {
      const f = await req.formData()
      const p = await foto(f)
      if (!p) return json({ erro: "Escolha uma foto." }, 400)
      const list = await all()
      const t: Trabalho = {
        id: newId(),
        estilo: txt(f.get("estilo"), 60),
        local: txt(f.get("local"), 60),
        ordem: list.length ? Math.min(...list.map(x => x.ordem)) - 1 : 0,
        criadoEm: new Date().toISOString(),
        v: 1,
      }
      await s.set(`pf-foto/${t.id}`, p, { metadata: { type: p.type } })
      await s.setJSON(`pf/${t.id}`, t)
      return json(t, 201)
    }

    if (!id && req.method === "PUT") {
      const { ids } = await req.json().catch(() => ({ ids: [] }))
      if (!Array.isArray(ids)) return json({ erro: "Ordem inválida." }, 400)
      const list = await all()
      const pos = new Map(ids.map((x: unknown, i: number) => [String(x), i]))
      await Promise.all(list.map(t => (pos.has(t.id) ? s.setJSON(`pf/${t.id}`, { ...t, ordem: pos.get(t.id) }) : null)))
      return json(await all())
    }

    if (!id) return json({ erro: "Método não permitido." }, 405)
    const key = `pf/${id}`
    const cur = (await s.get(key, { type: "json" })) as Trabalho | null
    if (!cur) return json({ erro: "Trabalho não encontrado." }, 404)

    if (req.method === "PATCH") {
      const f = await req.formData()
      if (f.has("estilo")) cur.estilo = txt(f.get("estilo"), 60)
      if (f.has("local")) cur.local = txt(f.get("local"), 60)
      const p = await foto(f)
      if (p) {
        await s.set(`pf-foto/${id}`, p, { metadata: { type: p.type } })
        cur.v = (cur.v || 1) + 1
      }
      await s.setJSON(key, cur)
      return json(cur)
    }

    if (req.method === "DELETE") {
      await Promise.all([s.delete(key), s.delete(`pf-foto/${id}`)])
      return json({ ok: true })
    }
  } catch (e) {
    return json({ erro: e instanceof Error ? e.message : "Erro ao salvar." }, 400)
  }
  return json({ erro: "Método não permitido." }, 405)
}

export const config: Config = { path: ["/api/portfolio", "/api/portfolio/:id", "/api/portfolio/:id/foto"] }
