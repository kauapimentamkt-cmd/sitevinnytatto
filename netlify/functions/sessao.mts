import type { Config } from "@netlify/functions"
import { clearCookie, isAdmin, json, passwordOk, sessionCookie } from "../lib/core.mts"

/* /api/login (POST senha) · /api/logout (POST) · /api/me (GET) */
export default async (req: Request) => {
  const path = new URL(req.url).pathname

  if (path === "/api/me") return json({ admin: await isAdmin(req) })

  if (path === "/api/logout" && req.method === "POST") return json({ ok: true }, 200, { "set-cookie": clearCookie() })

  if (path === "/api/login" && req.method === "POST") {
    let senha: unknown
    try {
      senha = (await req.json()).senha
    } catch {
      return json({ erro: "Pedido inválido." }, 400)
    }
    if (!(await passwordOk(senha))) {
      await new Promise(r => setTimeout(r, 600))
      return json({ erro: "Senha incorreta." }, 401)
    }
    return json({ ok: true }, 200, { "set-cookie": await sessionCookie() })
  }

  return json({ erro: "Não encontrado." }, 404)
}

export const config: Config = {
  path: ["/api/login", "/api/logout", "/api/me"],
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
}
