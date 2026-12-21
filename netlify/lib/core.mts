import { getStore } from "@netlify/blobs"

/* Um único store para tudo do estúdio. Leitura forte: o painel vê na hora o que acabou de salvar. */
export const db = () => getStore({ name: "vinny", consistency: "strong" })

const enc = new TextEncoder()
const COOKIE = "vs_admin"
const WEEK = 60 * 60 * 24 * 7

const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0))

const secret = () => {
  const s = Netlify.env.get("SESSION_SECRET")
  if (!s || s.length < 32) throw new Error("SESSION_SECRET ausente ou curto (mínimo 32 caracteres)")
  return s
}
const hmacKey = () =>
  crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"])

/** Compara a senha sem vazar tempo: compara o HMAC das duas. */
export async function passwordOk(given: unknown) {
  const real = Netlify.env.get("ADMIN_PASSWORD")
  if (!real || typeof given !== "string" || !given) return false
  const k = await hmacKey()
  const [a, b] = await Promise.all([crypto.subtle.sign("HMAC", k, enc.encode(given)), crypto.subtle.sign("HMAC", k, enc.encode(real))])
  const x = new Uint8Array(a), y = new Uint8Array(b)
  let d = 0
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]
  return d === 0
}

export async function sessionCookie() {
  const payload = b64url(enc.encode(JSON.stringify({ exp: Date.now() + WEEK * 1000 })))
  const sig = b64url(await crypto.subtle.sign("HMAC", await hmacKey(), enc.encode(payload)))
  return `${COOKIE}=${payload}.${sig}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${WEEK}`
}
export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`

export async function isAdmin(req: Request) {
  const raw = (req.headers.get("cookie") || "").split(/;\s*/).find(c => c.startsWith(COOKIE + "="))
  if (!raw) return false
  const [payload, sig] = raw.slice(COOKIE.length + 1).split(".")
  if (!payload || !sig) return false
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(), fromB64url(sig), enc.encode(payload))
    if (!ok) return false
    const { exp } = JSON.parse(new TextDecoder().decode(fromB64url(payload)))
    return typeof exp === "number" && exp > Date.now()
  } catch {
    return false
  }
}

/**
 * Pedidos do painel que mudam dados precisam do cabeçalho X-VS-Admin.
 * Junto com o cookie SameSite=Strict, isso barra envios forjados por outros sites.
 */
export async function guard(req: Request) {
  if (!(await isAdmin(req))) return json({ erro: "Entre no painel de novo." }, 401)
  if (req.method !== "GET" && req.headers.get("x-vs-admin") !== "1") return json({ erro: "Pedido recusado." }, 403)
  return null
}

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { "cache-control": "no-store", ...headers } })

export const newId = () => Date.now().toString(36).padStart(9, "0") + "-" + crypto.randomUUID().slice(0, 8)

/** Texto limpo e com tamanho máximo. */
export const txt = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "")

export const IMG_TYPES = ["image/jpeg", "image/png", "image/webp"]
export const MAX_IMG = 4 * 1024 * 1024

/** Lista todos os registros JSON de um prefixo, do mais novo para o mais antigo. */
export async function listJSON<T>(prefix: string): Promise<T[]> {
  const s = db()
  const { blobs } = await s.list({ prefix })
  const rows = await Promise.all(blobs.map(b => s.get(b.key, { type: "json" })))
  return rows.filter(Boolean).reverse() as T[]
}
