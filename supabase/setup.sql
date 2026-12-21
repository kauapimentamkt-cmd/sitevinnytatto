-- =====================================================================
-- Vinny Silva Tattoo · banco do painel /admin
-- Cole tudo no Supabase: SQL Editor → New query → Run.
-- Pode rodar de novo sem perder dados.
-- =====================================================================

-- ---------- quem pode mexer no painel ----------
create table if not exists public.perfis (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  email     text not null,
  dono      boolean not null default false,
  criado_em timestamptz not null default now()
);
-- Só existe um dono.
create unique index if not exists perfis_um_dono on public.perfis (dono) where dono;
alter table public.perfis enable row level security;

create or replace function public.e_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where user_id = (select auth.uid()));
$$;

-- O painel pergunta isso para saber se mostra "Criar conta".
create or replace function public.cadastro_aberto() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.perfis);
$$;

-- Só estes e-mails podem virar donos do painel. Deixe "Confirm email" ligado no Supabase,
-- senão alguém poderia criar a conta com o e-mail do Vinny antes dele.
create or replace function public.email_do_dono(e text) returns boolean
language sql immutable set search_path = '' as $$
  select lower(trim(coalesce(e, ''))) = any (array['vinny.ink.s23@gmail.com']);
$$;
revoke all on function public.email_do_dono(text) from public, anon, authenticated;

-- A primeira conta com o e-mail do dono vira dona do painel. Qualquer outra conta não ganha acesso.
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(7311);
  if public.email_do_dono(new.email) and not exists (select 1 from public.perfis) then
    insert into public.perfis (user_id, email, dono) values (new.id, coalesce(new.email, ''), true);
  end if;
  return new;
end;
$$;
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.novo_usuario();

revoke all on function public.novo_usuario() from public, anon, authenticated;
grant execute on function public.e_admin() to anon, authenticated;
grant execute on function public.cadastro_aberto() to anon, authenticated;

drop policy if exists "dono vê o próprio perfil" on public.perfis;
create policy "dono vê o próprio perfil" on public.perfis for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- pedidos de orçamento ----------
create table if not exists public.orcamentos (
  id        uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  nome      text not null check (char_length(nome) between 1 and 80),
  telefone  text not null default '' check (char_length(telefone) <= 30),
  estilo    text not null default '' check (char_length(estilo) <= 60),
  local     text not null default '' check (char_length(local) <= 60),
  tamanho   int  not null default 0 check (tamanho between 0 and 200),
  cor       text not null default '' check (char_length(cor) <= 40),
  tipo      text not null default '' check (char_length(tipo) <= 40),
  ideia     text not null default '' check (char_length(ideia) <= 2000),
  fotos     int  not null default 0 check (fotos between 0 and 3),
  status    text not null default 'novo' check (status in ('novo','respondido','agendado','arquivado')),
  notas     text not null default '' check (char_length(notas) <= 2000)
);
alter table public.orcamentos enable row level security;
grant insert on public.orcamentos to anon;

drop policy if exists "site envia pedido" on public.orcamentos;
create policy "site envia pedido" on public.orcamentos for insert to anon, authenticated
  with check (status = 'novo' and notas = '' and criado_em > now() - interval '1 minute');
drop policy if exists "painel lê pedidos" on public.orcamentos;
create policy "painel lê pedidos" on public.orcamentos for select to authenticated using ((select public.e_admin()));
drop policy if exists "painel edita pedidos" on public.orcamentos;
create policy "painel edita pedidos" on public.orcamentos for update to authenticated using ((select public.e_admin())) with check ((select public.e_admin()));
drop policy if exists "painel apaga pedidos" on public.orcamentos;
create policy "painel apaga pedidos" on public.orcamentos for delete to authenticated using ((select public.e_admin()));

-- O site só pode subir foto para um pedido que acabou de ser criado.
create or replace function public.pedido_recente(pid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.orcamentos
    where id::text = pid and criado_em > now() - interval '30 minutes'
  );
$$;
grant execute on function public.pedido_recente(text) to anon, authenticated;

-- No máximo 3 fotos por pedido.
create or replace function public.cabe_foto(pid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(*) from storage.objects where bucket_id = 'referencias' and (storage.foldername(name))[1] = pid) < 3;
$$;
grant execute on function public.cabe_foto(text) to anon, authenticated;

-- Freio contra robô: no máximo 20 pedidos novos a cada 10 minutos.
create or replace function public.freio_pedidos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.orcamentos where criado_em > now() - interval '10 minutes') >= 20 then
    raise exception 'muitos pedidos seguidos, tente de novo em alguns minutos';
  end if;
  return new;
end;
$$;
revoke all on function public.freio_pedidos() from public, anon, authenticated;
drop trigger if exists freio_pedidos on public.orcamentos;
create trigger freio_pedidos before insert on public.orcamentos
  for each row execute function public.freio_pedidos();

-- ---------- agenda ----------
create table if not exists public.agenda (
  id           uuid primary key default gen_random_uuid(),
  criado_em    timestamptz not null default now(),
  data         date not null,
  hora         time not null,
  duracao      numeric(3,1) not null default 2 check (duracao between 0.5 and 12),
  cliente      text not null check (char_length(cliente) between 1 and 80),
  telefone     text not null default '' check (char_length(telefone) <= 30),
  descricao    text not null default '' check (char_length(descricao) <= 1000),
  sinal_pago   boolean not null default false,
  valor        text not null default '' check (char_length(valor) <= 30),
  status       text not null default 'marcada' check (status in ('marcada','concluida','cancelada')),
  orcamento_id uuid references public.orcamentos(id) on delete set null
);
alter table public.agenda enable row level security;
drop policy if exists "painel cuida da agenda" on public.agenda;
create policy "painel cuida da agenda" on public.agenda for all to authenticated
  using ((select public.e_admin())) with check ((select public.e_admin()));

-- ---------- portfólio ----------
create table if not exists public.portfolio (
  id        uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  foto      text not null,
  estilo    text not null default '' check (char_length(estilo) <= 60),
  local     text not null default '' check (char_length(local) <= 60),
  ordem     int  not null default 0
);
alter table public.portfolio enable row level security;
grant select on public.portfolio to anon;
drop policy if exists "todos veem o portfólio" on public.portfolio;
create policy "todos veem o portfólio" on public.portfolio for select to anon, authenticated using (true);
drop policy if exists "painel cuida do portfólio" on public.portfolio;
create policy "painel cuida do portfólio" on public.portfolio for all to authenticated
  using ((select public.e_admin())) with check ((select public.e_admin()));

-- ---------- textos do site ----------
create table if not exists public.conteudo (
  id            int primary key default 1 check (id = 1),
  dados         jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table public.conteudo enable row level security;
grant select on public.conteudo to anon;
drop policy if exists "todos leem os textos" on public.conteudo;
create policy "todos leem os textos" on public.conteudo for select to anon, authenticated using (true);
drop policy if exists "painel edita os textos" on public.conteudo;
create policy "painel edita os textos" on public.conteudo for all to authenticated
  using ((select public.e_admin())) with check ((select public.e_admin()));

insert into public.conteudo (id, dados) values (1, '{"numeros": {"tatuagens": "3.000+", "clientes": "98%"}, "horarios": {"texto": "Segunda a sexta, 9h30 às 20h\nSábado, 8h às 11h30", "nota": "Somente com hora marcada"}, "local": {"texto": "Angra dos Reis, RJ", "nota": "Estacionamento no comércio local"}, "pagamento": {"texto": "Pix, cartão de crédito,\ndébito e dinheiro", "nota": "Em até 6x sem juros"}, "email": "vinny.ink.s23@gmail.com", "orcamento": {"sinal": "R$ 100", "parcelamento": "Até 6x", "agenda": "Janeiro"}, "faq": [{"q": "Dói muito?", "a": "Com as técnicas que uso, a tatuagem incomoda mais do que dói. Os lugares mais sensíveis costumam ser os pés, a costela, a região da clavícula e os dedos."}, {"q": "Vocês usam anestesia?", "a": "Não. Anestesia só pode ser aplicada por profissional de saúde, em ambiente hospitalar, e o uso em tatuagem é proibido pela Anvisa."}, {"q": "Como me preparar para a sessão?", "a": "- Coma antes e, em sessões longas, leve um lanche.\n- Beba bastante água no dia anterior.\n- Hidrate a pele com o creme que você já usa nos 3 dias antes.\n- Durma bem e não beba álcool no dia anterior nem no dia da sessão.\n- Vá com roupa confortável, que deixe o local livre."}, {"q": "Como cuidar da tatuagem depois?", "a": "- Mantenha o filme protetor nas primeiras 4 a 6 horas.\n- Lave com sabonete neutro desde o primeiro dia e mantenha o local fresco e limpo.\n- Use Cicaplast a partir do 7º dia.\n- Não coce nem arranque as casquinhas.\n- Evite frituras e comidas remosas nos primeiros 7 dias.\n- Sol, piscina, mar, rio e cachoeira: evite por 10 a 15 dias. Academia, por 3 dias. Sauna, por 20 dias. Bronzeamento, até cicatrizar por completo."}, {"q": "Quanto tempo leva para cicatrizar?", "a": "De 15 a 25 dias. Se precisar de retoque, ele não é cobrado dentro de 15 a 20 dias."}, {"q": "Posso tatuar gripado, grávida ou tomando remédio?", "a": "Gripado não é recomendado. Grávida não é permitido. Tomando remédio, só com autorização médica."}, {"q": "Vocês fazem desenho a partir de uma foto da internet?", "a": "Sim, a foto entra como referência para criar a sua arte. Artes feitas por inteligência artificial precisam de ajustes para funcionar bem na pele."}, {"q": "Cobrem tatuagem antiga ou mal feita?", "a": "Sim, a partir de uma avaliação pessoalmente."}, {"q": "Fazem tatuagem pequena?", "a": "Fazemos de todos os tamanhos, dentro do limite que a arte escolhida permite."}, {"q": "Dá para dividir uma tatuagem grande em várias sessões?", "a": "É o mais recomendado. Para fazer tudo em um único dia, é cobrado um valor extra pela extensão do trabalho."}, {"q": "Como funcionam o sinal e a remarcação?", "a": "O sinal de R$ 100 reserva a data e é descontado do valor final. Ele não é devolvido em caso de desistência, mas dá para remarcar sem perder o sinal até 1 dia antes. A tolerância de atraso é de 20 minutos. Se faltar sem avisar, entre em contato depois explicando o motivo."}, {"q": "Quando recebo o desenho?", "a": "No dia anterior à sessão, com quantas alterações forem necessárias."}, {"q": "Atende menor de idade? Posso levar acompanhante?", "a": "Não atendemos menores de idade, mesmo com autorização dos pais. Você pode levar um acompanhante."}, {"q": "Tem vale-presente?", "a": "Sim. Chame no WhatsApp para montar o seu."}]}'::jsonb)
on conflict (id) do nothing;

-- ---------- fotos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('portfolio',   'portfolio',   true,  5242880, array['image/jpeg','image/png','image/webp']),
  ('referencias', 'referencias', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "painel envia fotos do portfólio" on storage.objects;
create policy "painel envia fotos do portfólio" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and (select public.e_admin()));
drop policy if exists "painel troca fotos do portfólio" on storage.objects;
create policy "painel troca fotos do portfólio" on storage.objects for update to authenticated
  using (bucket_id = 'portfolio' and (select public.e_admin()));
drop policy if exists "painel apaga fotos" on storage.objects;
create policy "painel apaga fotos" on storage.objects for delete to authenticated
  using (bucket_id in ('portfolio','referencias') and (select public.e_admin()));
drop policy if exists "painel vê fotos do portfólio" on storage.objects;
create policy "painel vê fotos do portfólio" on storage.objects for select to authenticated
  using (bucket_id = 'portfolio' and (select public.e_admin()));
drop policy if exists "painel vê referências" on storage.objects;
create policy "painel vê referências" on storage.objects for select to authenticated
  using (bucket_id = 'referencias' and (select public.e_admin()));
drop policy if exists "site envia referência" on storage.objects;
create policy "site envia referência" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'referencias' and public.pedido_recente((storage.foldername(name))[1]) and public.cabe_foto((storage.foldername(name))[1]));

-- ---------- permissões das tabelas (as regras acima decidem o que cada um vê) ----------
grant usage on schema public to anon, authenticated;
grant insert on public.orcamentos to anon;
grant select on public.portfolio, public.conteudo to anon;
grant select, insert, update, delete on public.orcamentos, public.agenda, public.portfolio, public.conteudo to authenticated;
grant select on public.perfis to authenticated;
revoke all on public.perfis from anon;
revoke all on public.agenda from anon;
revoke select, update, delete on public.orcamentos from anon;
revoke insert, update, delete on public.portfolio, public.conteudo from anon;
