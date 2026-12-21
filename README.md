# Vinny Silva Tattoo

Site e painel de gestão do estúdio, hospedados na Netlify.

- `index.html` — site; `admin/index.html` — painel (precisa da Netlify para funcionar)
- `netlify/functions/` — API: login, pedidos de orçamento, agenda, portfólio e textos
- Dados e fotos ficam no Netlify Blobs (store `vinny`)

## Variáveis na Netlify (Project configuration → Environment variables)
- `ADMIN_PASSWORD` — senha do painel `/admin`
- `SESSION_SECRET` — texto aleatório com 32+ caracteres

## Testar localmente
Crie um `.env` com as duas variáveis e rode:

```
npm install
node --experimental-strip-types scripts/dev-local.mjs
```
