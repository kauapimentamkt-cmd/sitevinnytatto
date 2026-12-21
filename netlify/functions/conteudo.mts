import type { Config } from "@netlify/functions"
import { db, guard, json, txt } from "../lib/core.mts"
import { DEFAULT_CONTENT } from "../lib/defaults.mts"

type Bloco = { texto: string; nota: string }
export type Conteudo = {
  numeros: { tatuagens: string; clientes: string }
  horarios: Bloco
  local: Bloco
  pagamento: Bloco
  email: string
  orcamento: { sinal: string; parcelamento: string; agenda: string }
  faq: { q: string; a: string }[]
}

const bloco = (b: any, d: Bloco): Bloco => ({ texto: txt(b?.texto ?? d.texto, 300), nota: txt(b?.nota ?? d.nota, 120) })

function clean(b: any): Conteudo {
  const d = DEFAULT_CONTENT as unknown as Conteudo
  return {
    numeros: { tatuagens: txt(b?.numeros?.tatuagens ?? d.numeros.tatuagens, 20), clientes: txt(b?.numeros?.clientes ?? d.numeros.clientes, 20) },
    horarios: bloco(b?.horarios, d.horarios),
    local: bloco(b?.local, d.local),
    pagamento: bloco(b?.pagamento, d.pagamento),
    email: txt(b?.email ?? d.email, 120),
    orcamento: {
      sinal: txt(b?.orcamento?.sinal ?? d.orcamento.sinal, 30),
      parcelamento: txt(b?.orcamento?.parcelamento ?? d.orcamento.parcelamento, 30),
      agenda: txt(b?.orcamento?.agenda ?? d.orcamento.agenda, 30),
    },
    faq: (Array.isArray(b?.faq) ? b.faq : d.faq)
      .slice(0, 40)
      .map((x: any) => ({ q: txt(x?.q, 200), a: txt(x?.a, 3000) }))
      .filter((x: { q: string }) => x.q),
  }
}

/* GET /api/conteudo — público · PUT /api/conteudo — painel */
export default async (req: Request) => {
  const s = db()
  if (req.method === "GET") {
    const saved = await s.get("conteudo", { type: "json" })
    return json(clean(saved ?? DEFAULT_CONTENT), 200, { "cache-control": "public, max-age=0, must-revalidate" })
  }
  const blocked = await guard(req)
  if (blocked) return blocked
  if (req.method === "PUT") {
    const b = await req.json().catch(() => null)
    if (!b) return json({ erro: "Pedido inválido." }, 400)
    const c = clean(b)
    await s.setJSON("conteudo", c)
    return json(c)
  }
  return json({ erro: "Método não permitido." }, 405)
}

export const config: Config = { path: "/api/conteudo" }
