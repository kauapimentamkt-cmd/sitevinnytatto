// Servidor local de teste: serve /public e roda as funções de netlify/functions
// com um Blobs local. Uso: node --experimental-strip-types scripts/dev-local.mjs
import { createServer } from "node:http"
import { readFile, stat, mkdir } from "node:fs/promises"
import { join, extname } from "node:path"
import { BlobsServer } from "@netlify/blobs/server"
import { setEnvironmentContext } from "@netlify/blobs"

const root = new URL("..", import.meta.url).pathname
const env = Object.fromEntries(
  (await readFile(join(root, ".env"), "utf8").catch(() => "")).split("\n").filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
)
globalThis.Netlify = { env: { get: k => env[k] ?? process.env[k], set: (k, v) => { env[k] = v; process.env[k] = v }, has: k => k in env || k in process.env, delete: k => { delete env[k]; delete process.env[k] } } }

const dir = join(root, ".netlify", "blobs-local")
await mkdir(dir, { recursive: true })
const blobs = new BlobsServer({ directory: dir, port: 8899, token: "local" })
await blobs.start()
setEnvironmentContext({ edgeURL: "http://localhost:8899", uncachedEdgeURL: "http://localhost:8899", siteID: "local", token: "local" })

const names = ["sessao", "orcamentos", "agenda", "portfolio", "conteudo"]
const routes = []
for (const n of names) {
  const m = await import(join(root, "netlify/functions", n + ".mts"))
  for (const p of [].concat(m.config.path)) routes.push({ pat: new URLPattern({ pathname: p }), fn: m.default })
}
const types = { ".html": "text/html; charset=utf-8", ".webp": "image/webp", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" }
const port = Number(process.env.PORT || 8888)

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`)
  try {
    for (const r of routes) {
      const m = r.pat.exec({ pathname: url.pathname })
      if (!m) continue
      const chunks = []
      for await (const c of req) chunks.push(c)
      const body = ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks)
      const request = new Request(url, { method: req.method, headers: req.headers, body })
      const out = await r.fn(request, { params: m.pathname.groups, ip: "127.0.0.1" })
      const h = {}
      out.headers.forEach((v, k) => (h[k] = v))
      res.writeHead(out.status, h)
      res.end(Buffer.from(await out.arrayBuffer()))
      return
    }
    let p = join(root, "public", decodeURIComponent(url.pathname))
    if ((await stat(p).catch(() => null))?.isDirectory()) p = join(p, "index.html")
    const data = await readFile(p)
    res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" })
    res.end(data)
  } catch (e) {
    if (e.code !== "ENOENT") console.error(e)
    res.writeHead(e.code === "ENOENT" ? 404 : 500)
    res.end(e.code === "ENOENT" ? "404" : "500")
  }
}).listen(port, () => console.log("http://localhost:" + port))
