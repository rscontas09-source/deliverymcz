-- ============================================================================
-- O Pastelão Bebidas 24hrs: schema Supabase
-- Cole o arquivo inteiro no SQL Editor e rode. Pode rodar de novo sem perder dados.
-- Gerado por `npm run sql` (estrutura: supabase/_estrutura.sql, seed: src/data/catalogo.js)
-- ============================================================================

-- ---------- Tabelas ---------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  nome text,
  telefone text,
  papel text not null default 'cliente' check (papel in ('cliente','socio','admin')),
  criado_em timestamptz not null default now()
);

create table if not exists public.bairros_taxas (
  id text primary key,
  nome text not null,
  adicional numeric(10,2) not null default 0 check (adicional >= 0),
  ativo boolean not null default true,
  ordem int not null default 0
);

create table if not exists public.produtos (
  id text primary key,
  nome text not null,
  categorias text[] not null default '{}',
  marca text,
  volume_ml int check (volume_ml > 0),
  unidades int not null default 1 check (unidades > 0),
  preco numeric(10,2) not null check (preco > 0),
  preco_de numeric(10,2),
  promo_qtd int check (promo_qtd > 1),
  promo_preco numeric(10,2) check (promo_preco > 0),
  arte jsonb,
  imagem_url text,
  disponivel boolean not null default true,
  retornavel boolean not null default false,
  secoes text[] not null default '{}',
  upsell boolean not null default false,
  ordem int not null default 0
);

create table if not exists public.banners (
  id text primary key,
  titulo text not null,
  subtitulo text,
  categoria text,
  formato text not null default 'largo' check (formato in ('largo','quadrado')),
  produto_id text references public.produtos(id) on delete set null,
  cor text not null default '#FFC500',
  arte jsonb,
  imagem_url text,
  ativo boolean not null default true,
  ordem int not null default 0
);

-- para quem já tinha rodado a versão anterior
alter table public.banners add column if not exists formato text not null default 'largo' check (formato in ('largo','quadrado'));
alter table public.banners add column if not exists produto_id text references public.produtos(id) on delete set null;

-- Chaves liga/desliga da loja (Admin > Ajustes)
create table if not exists public.ajustes (
  id text primary key,
  ativo boolean not null default false
);
insert into public.ajustes (id, ativo) values ('pagamento_online', false) on conflict (id) do nothing;

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity (start with 1001),
  usuario_id uuid references auth.users(id) on delete set null,
  nome text not null,
  email text not null,
  telefone text not null,
  entrega text not null check (entrega in ('turbo','rapida')),
  bairro_id text references public.bairros_taxas(id),
  endereco jsonb,
  subtotal numeric(10,2) not null,
  taxa_entrega numeric(10,2) not null,
  desconto_entrega numeric(10,2) not null default 0,
  total numeric(10,2) not null check (total > 0),
  cupom text,
  pagamento text not null check (pagamento in ('mp_pix','mp_cartao','entrega_dinheiro','entrega_maquininha')),
  parcelas int not null default 1 check (parcelas between 1 and 12),
  troco_para numeric(10,2),
  pagamento_status text not null default 'pendente' check (pagamento_status in ('pendente','aprovado','recusado','estornado')),
  mp_payment_id text,
  status text not null default 'novo' check (status in ('novo','em_preparo','saiu_entrega','entregue','cancelado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists pedidos_criado_idx on public.pedidos (criado_em desc);
create index if not exists pedidos_usuario_idx on public.pedidos (usuario_id);
create index if not exists pedidos_telefone_idx on public.pedidos (telefone);

create table if not exists public.pedido_itens (
  id bigint generated always as identity primary key,
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  produto_id text references public.produtos(id) on delete set null,
  nome text not null,
  quantidade int not null check (quantidade > 0),
  preco_unitario numeric(10,2) not null,
  total numeric(10,2) not null
);
create index if not exists pedido_itens_pedido_idx on public.pedido_itens (pedido_id);

-- ---------- Papéis ----------------------------------------------------------
create or replace function public.eh_admin() returns boolean
language sql stable set search_path = '' as $$
  -- SHA-256 do e-mail do admin (o mesmo de ADMIN_HASH em src/config.js), para não expor o e-mail
  select coalesce(encode(sha256(convert_to(lower(auth.jwt() ->> 'email'), 'UTF8')), 'hex') = '56f24da73b852e9aa6dc1c5c7b61db723d1137b6868c5ee7d76c3da954c9b545', false)
$$;

create or replace function public.meu_papel() returns text
language sql stable security definer set search_path = '' as $$
  select case when public.eh_admin() then 'admin'
    else coalesce((select papel from public.perfis where id = auth.uid()), 'cliente') end
$$;

create or replace function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, email, papel)
  values (new.id, lower(coalesce(new.email, '')),
    case when encode(sha256(convert_to(lower(new.email), 'UTF8')), 'hex') = '56f24da73b852e9aa6dc1c5c7b61db723d1137b6868c5ee7d76c3da954c9b545' then 'admin' else 'cliente' end)
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert or update of email on auth.users
  for each row execute function public.criar_perfil();
-- usuários que já existiam antes deste script
insert into public.perfis (id, email, papel)
select id, lower(email), case when encode(sha256(convert_to(lower(email), 'UTF8')), 'hex') = '56f24da73b852e9aa6dc1c5c7b61db723d1137b6868c5ee7d76c3da954c9b545' then 'admin' else 'cliente' end
from auth.users where email is not null on conflict (id) do nothing;

-- Admin dá ou tira acesso de sócio. A pessoa precisa ter entrado no app uma vez.
create or replace function public.definir_socio(p_email text, p_ativo boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_admin() then raise exception 'Acesso negado'; end if;
  update public.perfis set papel = case when p_ativo then 'socio' else 'cliente' end
   where email = lower(trim(p_email)) and email <> '' and papel <> 'admin';
  if not found then raise exception 'Esse e-mail ainda não entrou no app'; end if;
end $$;

-- ---------- Cupom da 1ª compra ----------------------------------------------
-- Pedido online não pago "segura" o cupom só enquanto o pagamento pode ser concluído (40 min).
create or replace function public.cupom_disponivel() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and not exists (
    select 1 from public.pedidos
    where usuario_id = auth.uid() and status <> 'cancelado'
      and (pagamento not like 'mp_%' or pagamento_status in ('aprovado','estornado')
           or criado_em > now() - interval '40 minutes'))
$$;

-- ---------- Criar pedido ----------------------------------------------------
-- O app manda só ids e quantidades. Preço, frete, cupom e estoque são decididos aqui.
create or replace function public.criar_pedido(p jsonb) returns public.pedidos
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ped public.pedidos;
  v_item record;
  v_prod public.produtos;
  v_unit numeric(10,2);
  v_sub numeric(10,2) := 0;
  v_taxa numeric(10,2);
  v_desc numeric(10,2) := 0;
  v_adic numeric(10,2) := 0;
  v_entrega text := p ->> 'entrega';
  v_pag text := p ->> 'pagamento';
  v_troco numeric(10,2) := nullif(p ->> 'troco_para', '')::numeric;
  v_linhas jsonb := '[]';
  -- só dígitos, sem o 55 do Brasil
  v_tel text := regexp_replace(regexp_replace(coalesce(p ->> 'telefone', ''), '\D', '', 'g'), '^55(?=\d{10,11}$)', '');
begin
  if v_uid is null then raise exception 'Entre para finalizar a compra'; end if;
  -- evita que dois envios simultâneos usem o cupom duas vezes
  perform pg_advisory_xact_lock(hashtext(v_uid::text));
  perform pg_advisory_xact_lock(hashtext('tel' || v_tel));

  if length(trim(coalesce(p ->> 'nome', ''))) < 2 then raise exception 'Informe seu nome'; end if;
  if v_tel !~ '^[1-9]\d{9,10}$' then
    raise exception 'Informe um telefone com DDD'; end if;
  if v_entrega is null or v_entrega not in ('turbo','rapida') then raise exception 'Escolha a entrega'; end if;
  if v_pag in ('mp_pix','mp_cartao') and not exists (select 1 from public.ajustes where id = 'pagamento_online' and ativo) then
    raise exception 'Pagamento online indisponível no momento. Escolha pagar na entrega.'; end if;

  select adicional into v_adic from public.bairros_taxas where id = p ->> 'bairro_id' and ativo;
  if not found then raise exception 'Não entregamos nesse bairro no momento'; end if;
  if length(trim(coalesce(p #>> '{endereco,rua}', ''))) < 3 then raise exception 'Informe o endereço de entrega'; end if;
  v_taxa := case v_entrega when 'turbo' then 13.49 else 9.49 end + v_adic;

  for v_item in
    select x ->> 'produto_id' as id, sum((x ->> 'quantidade')::int)::int as qtd
    from jsonb_array_elements(coalesce(p -> 'itens', '[]')) x group by 1
  loop
    if v_item.qtd is null or v_item.qtd not between 1 and 200 then raise exception 'Quantidade inválida'; end if;
    select * into v_prod from public.produtos where id = v_item.id;
    if not found then raise exception 'Produto não encontrado'; end if;
    if not v_prod.disponivel then raise exception '% está indisponível no momento', v_prod.nome; end if;
    v_unit := case when v_prod.promo_qtd is not null and v_prod.promo_preco is not null
      and v_item.qtd >= v_prod.promo_qtd then v_prod.promo_preco else v_prod.preco end;
    v_sub := v_sub + v_unit * v_item.qtd;
    v_linhas := v_linhas || jsonb_build_object('id', v_prod.id, 'nome', v_prod.nome, 'qtd', v_item.qtd, 'unit', v_unit);
  end loop;
  if jsonb_array_length(v_linhas) = 0 then raise exception 'Sua sacola está vazia'; end if;

  -- cliente entra só com telefone, então o cupom vale por telefone e não só por aparelho
  if public.cupom_disponivel() and not exists (select 1 from public.pedidos where telefone = v_tel and status <> 'cancelado'
      and (pagamento not like 'mp_%' or pagamento_status in ('aprovado','estornado') or criado_em > now() - interval '40 minutes')) then
    v_desc := v_taxa;
  elsif (p ->> 'cupom')::boolean then
    raise exception 'CUPOM_USADO'; -- o app mostra o novo total antes de o cliente confirmar
  end if;
  -- freio para trote: ninguém confirma o telefone por código
  if (select count(*) from public.pedidos where telefone = v_tel and status = 'novo' and criado_em > now() - interval '1 hour') >= 5 then
    raise exception 'Você já tem vários pedidos em aberto. Aguarde a loja confirmar.'; end if;
  if v_pag <> 'entrega_dinheiro' then v_troco := null; end if;
  if v_troco is not null and v_troco < v_sub + v_taxa - v_desc then
    raise exception 'O troco precisa ser para um valor maior que o total'; end if;

  insert into public.pedidos (usuario_id, nome, email, telefone, entrega, bairro_id, endereco, subtotal,
    taxa_entrega, desconto_entrega, total, cupom, pagamento, parcelas, troco_para)
  values (v_uid, left(trim(p ->> 'nome'), 80), lower(coalesce(auth.jwt() ->> 'email', '')), v_tel, v_entrega,
    p ->> 'bairro_id', p -> 'endereco',
    v_sub, v_taxa, v_desc, v_sub + v_taxa - v_desc,
    case when v_desc > 0 then 'ENTREGA_GRATIS_1A' end, v_pag,
    case when v_pag = 'mp_cartao' then coalesce((p ->> 'parcelas')::int, 1) else 1 end, v_troco)
  returning * into v_ped;

  insert into public.pedido_itens (pedido_id, produto_id, nome, quantidade, preco_unitario, total)
  select v_ped.id, l ->> 'id', l ->> 'nome', (l ->> 'qtd')::int, (l ->> 'unit')::numeric,
    (l ->> 'unit')::numeric * (l ->> 'qtd')::int
  from jsonb_array_elements(v_linhas) l;
  return v_ped;
end $$;

-- Sócio vê números, nunca nome, telefone ou endereço de cliente.
create or replace function public.vendas_socio(p_desde timestamptz)
returns table (criado_em timestamptz, total numeric, pagamento text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.meu_papel() not in ('admin','socio') then raise exception 'Acesso negado'; end if;
  return query select x.criado_em, x.total, x.pagamento from public.pedidos x
    where x.criado_em >= p_desde and x.status <> 'cancelado'
      and (x.pagamento not like 'mp_%' or x.pagamento_status = 'aprovado')
    order by x.criado_em;
end $$;

create or replace function public.tocar_pedido() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  -- pagamento na entrega se confirma quando o pedido é entregue
  if new.status = 'entregue' and new.pagamento like 'entrega_%' then new.pagamento_status := 'aprovado'; end if;
  return new;
end $$;
drop trigger if exists ao_atualizar_pedido on public.pedidos;
create trigger ao_atualizar_pedido before update on public.pedidos for each row execute function public.tocar_pedido();

revoke execute on function public.criar_perfil() from public, anon, authenticated;
revoke execute on function public.criar_pedido(jsonb), public.definir_socio(text, boolean),
  public.vendas_socio(timestamptz) from public, anon;
grant execute on function public.criar_pedido(jsonb), public.definir_socio(text, boolean),
  public.vendas_socio(timestamptz) to authenticated;

-- ---------- RLS -------------------------------------------------------------
alter table public.perfis enable row level security;
alter table public.bairros_taxas enable row level security;
alter table public.produtos enable row level security;
alter table public.banners enable row level security;
alter table public.ajustes enable row level security;
alter table public.pedidos enable row level security;
alter table public.pedido_itens enable row level security;

grant select on public.produtos, public.bairros_taxas, public.banners, public.ajustes to anon, authenticated;
grant insert, update, delete on public.produtos, public.bairros_taxas, public.banners, public.ajustes to authenticated;
grant select on public.perfis, public.pedidos, public.pedido_itens to authenticated;
-- cliente edita só nome/telefone; "papel" nunca pela API
revoke insert, update, delete on public.perfis from anon, authenticated;
grant update (nome, telefone) on public.perfis to authenticated;
-- pedido só nasce por criar_pedido(); admin altera apenas andamento e pagamento
revoke insert, update, delete on public.pedidos, public.pedido_itens from anon, authenticated;
grant update (status, pagamento_status) on public.pedidos to authenticated;
-- a Edge Function usa a service_role
grant select, update on public.pedidos to service_role;

do $$ declare t text; begin
  foreach t in array array['produtos','bairros_taxas','banners','ajustes'] loop
    execute format('drop policy if exists "leitura publica" on public.%I', t);
    execute format('create policy "leitura publica" on public.%I for select using (true)', t);
    execute format('drop policy if exists "admin insere" on public.%I', t);
    execute format('create policy "admin insere" on public.%I for insert to authenticated with check (public.eh_admin())', t);
    execute format('drop policy if exists "admin altera" on public.%I', t);
    execute format('create policy "admin altera" on public.%I for update to authenticated using (public.eh_admin()) with check (public.eh_admin())', t);
    execute format('drop policy if exists "admin apaga" on public.%I', t);
    execute format('create policy "admin apaga" on public.%I for delete to authenticated using (public.eh_admin())', t);
  end loop;
end $$;

drop policy if exists "ver perfil" on public.perfis;
create policy "ver perfil" on public.perfis for select to authenticated using (id = auth.uid() or public.eh_admin());
drop policy if exists "editar o proprio perfil" on public.perfis;
create policy "editar o proprio perfil" on public.perfis for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "ver pedidos" on public.pedidos;
create policy "ver pedidos" on public.pedidos for select to authenticated using (usuario_id = auth.uid() or public.eh_admin());
drop policy if exists "admin atualiza pedidos" on public.pedidos;
create policy "admin atualiza pedidos" on public.pedidos for update to authenticated using (public.eh_admin()) with check (public.eh_admin());
drop policy if exists "ver itens" on public.pedido_itens;
create policy "ver itens" on public.pedido_itens for select to authenticated using (
  public.eh_admin() or exists (select 1 from public.pedidos x where x.id = pedido_id and x.usuario_id = auth.uid()));

-- ---------- Tempo real ------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['produtos','pedidos','bairros_taxas','ajustes'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------- Storage ---------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pastelao-assets', 'pastelao-assets', true, 5242880, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = true;

drop policy if exists "pastelao admin arquivos" on storage.objects;
create policy "pastelao admin arquivos" on storage.objects for all to authenticated
  using (bucket_id = 'pastelao-assets' and public.eh_admin())
  with check (bucket_id = 'pastelao-assets' and public.eh_admin());

-- entrada sem cadastro (Edge Function entrar-cliente): 30 por origem e 500 no total por hora
create table if not exists public.entradas (
  id bigint generated always as identity primary key,
  origem text not null,
  criado_em timestamptz not null default now()
);
create index if not exists entradas_criado_em on public.entradas (criado_em);
alter table public.entradas enable row level security;
revoke all on public.entradas from anon, authenticated;

create or replace function public.registrar_entrada(p_origem text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('registrar_entrada'));
  delete from public.entradas where criado_em < now() - interval '1 hour';
  if (select count(*) >= 500 or count(*) filter (where origem = p_origem) >= 30 from public.entradas) then
    return false;
  end if;
  insert into public.entradas (origem) values (p_origem);
  return true;
end $$;
revoke execute on function public.registrar_entrada(text) from public, anon, authenticated;
grant execute on function public.registrar_entrada(text) to service_role;
