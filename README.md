# Vinny Silva Tattoo — site e painel

Site estático (GitHub Pages) com um painel de gestão em `/admin/`, ligado a um projeto Supabase.

- Site: https://kauapimentamkt-cmd.github.io/sitevinnytatto/
- Painel: https://kauapimentamkt-cmd.github.io/sitevinnytatto/admin/

O painel cuida de quatro coisas:

- pedidos de orçamento que chegam pelo formulário do site, com as fotos de referência;
- agenda de sessões;
- portfólio, com fotos, ordem, estilo e local;
- textos e infos do site, como números, horários, local, pagamento, e-mail, orçamento e dúvidas.

Enquanto o Supabase não estiver configurado, o site mostra o conteúdo fixo da página e o painel avisa "Painel ainda não ligado". O WhatsApp do orçamento funciona sempre.

## Ligar o Supabase (uma vez)

1. Crie um projeto em supabase.com.
2. Abra **SQL Editor**, cole todo o arquivo `supabase/setup.sql` e clique em **Run**. Isso cria as tabelas, as regras de acesso e as pastas de fotos. Pode rodar de novo sem perder nada.
3. Em **Authentication → URL Configuration**:
   - **Site URL**: `https://kauapimentamkt-cmd.github.io/sitevinnytatto/admin/`
   - **Redirect URLs**: adicione o mesmo endereço.
   - Em **Authentication → Sign In / Providers → Email**, deixe **"Confirm email" ligado**. É ele que garante que só o dono do e-mail cria a conta do painel.
4. Em **Project Settings → API**, copie a **Project URL** e a chave **publishable** (ou **anon public**). Coloque as duas em `supabase-config.js`. Essas duas podem ficar públicas. Nunca coloque a chave `service_role` / `secret` no site.
5. O Vinny abre `/admin/`, cria o login com o e-mail dele (vinny.ink.s23@gmail.com) e confirma pelo link que chega no e-mail. Só esse e-mail vira dono do painel; depois disso o cadastro fecha sozinho. Para trocar o e-mail do dono, edite a função `email_do_dono` em `supabase/setup.sql` e rode de novo.

## Segurança

- Visitantes só conseguem **enviar** pedidos, sem ler nenhum. Só podem subir até 3 fotos para um pedido criado nos últimos 30 minutos.
- Um freio no banco recusa mais de 20 pedidos em 10 minutos, contra robôs. O formulário também tem um campo escondido que pega robôs.
- O site não grava cookies. O painel guarda só o login, no próprio navegador.
- Só a conta dona lê os pedidos, mexe na agenda e edita o portfólio e os textos. Qualquer outra conta criada não tem acesso a nada.
- As fotos de referência ficam numa pasta privada. O painel abre essas fotos com links temporários.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html` | O site |
| `admin/index.html` | O painel |
| `supabase-config.js` | Endereço e chave pública do Supabase |
| `supabase/setup.sql` | Banco, regras de acesso e pastas de fotos |
| `vendor/supabase.js` | Biblioteca supabase-js 2.121.0 |
| `maq4/` | Quadros da animação da máquina |
