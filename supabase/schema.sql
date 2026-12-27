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

-- ---------- Dados iniciais (não sobrescrevem o que você já editou) ----------
insert into public.bairros_taxas (id, nome, adicional, ativo, ordem) values
  ('ponta-verde', 'Ponta Verde', 0, true, 1),
  ('jatiuca', 'Jatiúca', 0, true, 2),
  ('pajucara', 'Pajuçara', 0, true, 3),
  ('poco', 'Poço', 0, true, 4),
  ('mangabeiras', 'Mangabeiras', 0, true, 5),
  ('cruz-das-almas', 'Cruz das Almas', 0, true, 6),
  ('jaragua', 'Jaraguá', 0, true, 7),
  ('centro', 'Centro', 0, true, 8),
  ('ponta-da-terra', 'Ponta da Terra', 0, true, 9)
on conflict (id) do nothing;

insert into public.produtos (id, nome, categorias, marca, volume_ml, unidades, preco, preco_de, promo_qtd, promo_preco, arte, imagem_url, disponivel, retornavel, secoes, upsell, ordem) values
  ('brahma-350-pack12', 'Brahma 350ml - Pack Econômico (12 unidades)', array['cerveja']::text[], 'Brahma', 350, 12, 45.49, null, null, null, '["pack","#A3161C","#C9A45C","BRAHMA"]'::jsonb, 'img/brahma-350-pack12.webp', true, false, array['packs']::text[], false, 1),
  ('brahma-473-pack12', 'Brahma 473ml - Pack Econômico (12 unidades)', array['cerveja']::text[], 'Brahma', 473, 12, 57.49, null, null, null, '["pack","#A3161C","#C9A45C","BRAHMA"]'::jsonb, null, true, false, array['packs']::text[], false, 2),
  ('skol-350-pack12', 'Skol 350ml - Pack Econômico (12 unidades)', array['cerveja']::text[], 'Skol', 350, 12, 44.29, null, null, null, '["pack","#F2C318","#B5122F","SKOL"]'::jsonb, 'img/skol-350-pack12.webp', true, false, array['packs']::text[], false, 3),
  ('antarctica-350-pack12', 'Antarctica 350ml - Pack Econômico (12 unidades)', array['cerveja']::text[], 'Antarctica', 350, 12, 43.99, null, null, null, '["pack","#2450A8","#E8EDF6","ANTARCTICA"]'::jsonb, 'img/antarctica-350-pack12.webp', true, false, array['packs']::text[], false, 4),
  ('original-300-ret', 'Original 300ml | Apenas o Líquido', array['cerveja']::text[], 'Original', 300, 1, 3.44, null, 19, 3.04, '["garrafinha","#8F4310","#F2D9A0","ORIGINAL"]'::jsonb, null, true, true, array['recomendados','retornaveis']::text[], false, 5),
  ('michelob-350', 'Michelob Ultra Lager 350ml', array['cerveja','zero-fit']::text[], 'Michelob Ultra', 350, 1, 5.69, null, 17, 5.19, '["lata","#E4E7EC","#1D2F7A","ULTRA"]'::jsonb, 'img/michelob-350.webp', true, false, array['recomendados']::text[], false, 6),
  ('stella-pure-330', 'Stella Pure Gold 330ml', array['cerveja','zero-fit']::text[], 'Stella Artois', 330, 1, 7.89, null, 17, 7.3, '["longneck","#1E7A35","#F3EBD3","STELLA"]'::jsonb, null, true, false, array['recomendados','novidades']::text[], false, 7),
  ('corona-cero-330', 'Corona Cero Sunbrew 330ml', array['cerveja','zero-fit']::text[], 'Corona', 330, 1, 7.99, null, 10, 7.39, '["longneck","#E9C846","#3E86CC","CERO"]'::jsonb, 'img/corona-cero-330.webp', true, false, array['novidades']::text[], false, 8),
  ('heineken-330', 'Heineken 330ml', array['cerveja']::text[], 'Heineken', 330, 1, 7.75, 7.99, null, null, '["longneck","#157A3A","#E9F3EA","HEINEKEN"]'::jsonb, 'img/heineken-330.webp', true, false, array['novidades']::text[], false, 9),
  ('spaten-355', 'Spaten 355ml', array['cerveja']::text[], 'Spaten', 355, 1, 6.49, null, 10, 6, '["longneck","#2E7D3E","#F1EEE2","SPATEN"]'::jsonb, 'img/spaten-355.webp', true, false, array['novidades','recomendados']::text[], false, 10),
  ('michelob-330', 'Michelob Ultra Lager 330ml', array['cerveja','zero-fit']::text[], 'Michelob Ultra', 330, 1, 6.99, null, 10, 6.47, '["longneck","#97521A","#F4F5F8","ULTRA"]'::jsonb, 'img/michelob-330.webp', true, false, array['novidades']::text[], false, 11),
  ('corona-330', 'Cerveja Corona Extra 330ml', array['cerveja']::text[], 'Corona', 330, 1, 7.39, null, 10, 6.79, '["longneck","#E3B62E","#16356F","CORONA"]'::jsonb, 'img/corona-330.webp', true, false, array['recomendados','novidades']::text[], false, 12),
  ('skol-300-ret', 'Skol 300ml | Apenas o Líquido', array['cerveja']::text[], 'Skol', 300, 1, 3.25, null, 21, 2.95, '["garrafinha","#A8641A","#F2C318","SKOL"]'::jsonb, null, true, true, array['retornaveis']::text[], false, 13),
  ('original-600-ret', 'Original 600ml | Apenas o Líquido', array['cerveja']::text[], 'Original', 600, 1, 8.49, null, null, null, '["garrafa","#8F4310","#F2D9A0","ORIGINAL"]'::jsonb, 'img/original-600-ret.webp', true, true, array['retornaveis']::text[], false, 14),
  ('skol-1l-ret', 'Skol 1L | Apenas o Líquido', array['cerveja']::text[], 'Skol', 1000, 1, 7.79, null, null, null, '["garrafa","#A8641A","#F2C318","SKOL"]'::jsonb, null, true, true, array['retornaveis']::text[], false, 15),
  ('budweiser-350', 'Budweiser 350ml', array['cerveja']::text[], 'Budweiser', 350, 1, 4.99, null, 12, 4.59, '["lata","#B5121B","#FFFFFF","BUD"]'::jsonb, null, true, false, array[]::text[], false, 16),
  ('heineken-zero-330', 'Heineken 0.0% 330ml', array['cerveja','zero-fit']::text[], 'Heineken', 330, 1, 7.99, null, null, null, '["longneck","#157A3A","#3F87D6","0.0"]'::jsonb, 'img/heineken-zero-330.webp', true, false, array['novidades']::text[], false, 17),
  ('redbull-250', 'Red Bull Energy Drink 250ml', array['refri-energ']::text[], 'Red Bull', 250, 1, 10.99, null, 4, 9.99, '["lata","#1F3F8F","#D5DBE6","RED BULL"]'::jsonb, 'img/redbull-250.webp', true, false, array['energeticos']::text[], true, 18),
  ('redbull-zero-250', 'Red Bull Sugarfree 250ml', array['refri-energ','zero-fit']::text[], 'Red Bull', 250, 1, 10.99, null, null, null, '["lata","#9CC4E4","#D5DBE6","RED BULL"]'::jsonb, 'img/redbull-zero-250.webp', true, false, array['energeticos']::text[], false, 19),
  ('monster-473', 'Monster Energy 473ml', array['refri-energ']::text[], 'Monster', 473, 1, 11.49, 12.49, null, null, '["lata","#1B1B1B","#7ED321","MONSTER"]'::jsonb, 'img/monster-473.webp', true, false, array['energeticos']::text[], false, 20),
  ('fusion-250', 'Fusion Energy Drink 250ml', array['refri-energ']::text[], 'Fusion', 250, 1, 6.99, null, null, null, '["lata","#C9A227","#1B1B1B","FUSION"]'::jsonb, null, true, false, array['energeticos']::text[], false, 21),
  ('h2oh-limoneto-350', 'H2OH Limoneto 350ml', array['refri-energ','zero-fit']::text[], 'H2OH', 350, 1, 3.59, null, null, null, '["lata","#A7DCC4","#1F4F9E","H2OH"]'::jsonb, null, true, false, array['refris']::text[], false, 22),
  ('guarana-zero-2l', 'Guaraná Antarctica Zero 2L', array['refri-energ','zero-fit']::text[], 'Antarctica', 2000, 1, 9.09, null, null, null, '["pet","#A8621A","#123B2A","GUARANÁ"]'::jsonb, 'img/guarana-zero-2l.webp', true, false, array['refris']::text[], true, 23),
  ('pepsi-black-2l', 'Pepsi Black 2L', array['refri-energ','zero-fit']::text[], 'Pepsi', 2000, 1, 8.99, null, 2, 8.79, '["pet","#3A0D12","#1D1D1B","PEPSI"]'::jsonb, 'img/pepsi-black-2l.webp', true, false, array['refris']::text[], false, 24),
  ('coca-2l', 'Coca-Cola Original 2L', array['refri-energ']::text[], 'Coca-Cola', 2000, 1, 12.99, null, null, null, '["pet","#3A1410","#D9141E","COCA"]'::jsonb, 'img/coca-2l.webp', true, false, array['refris']::text[], false, 25),
  ('suco-uva-1l', 'Suco de Uva Integral Orgânico Aurora 1L', array['refri-energ']::text[], 'Aurora', 1000, 1, 14.9, null, null, null, '["garrafa","#4B1745","#F0E6F2","UVA"]'::jsonb, 'img/suco-uva-1l.webp', true, false, array['refris']::text[], false, 26),
  ('combo-red-monster', 'Combo Whisky Red Label + 4 Monster Energy 473ml', array['destilados','ofertas']::text[], 'Johnnie Walker', null, 1, 139.9, null, null, null, '["destilado","#B9721B","#B5121B","COMBO"]'::jsonb, 'img/combo-red-monster.webp', true, false, array['recomendados','destilados']::text[], false, 27),
  ('chivas-12-750', 'Whisky Chivas Regal 12 anos 750ml', array['destilados']::text[], 'Chivas', 750, 1, 157.13, 174.59, null, null, '["destilado","#B9721B","#7C1420","WHISKY"]'::jsonb, 'img/chivas-12-750.webp', true, false, array['destilados']::text[], false, 28),
  ('absolut-1l', 'Vodka Absolut Original 1L', array['destilados']::text[], 'Absolut', 1000, 1, 113.66, 126.29, null, null, '["destilado","#DCE9F2","#1D4FA0","VODKA"]'::jsonb, 'img/absolut-1l.webp', true, false, array['destilados']::text[], false, 29),
  ('beefeater-750', 'Gin Beefeater London Dry 750ml', array['destilados']::text[], 'Beefeater', 750, 1, 117.89, 130.99, null, null, '["destilado","#E3F0EA","#C8102E","GIN"]'::jsonb, 'img/beefeater-750.webp', true, false, array['destilados']::text[], false, 30),
  ('smirnoff-998', 'Vodka Smirnoff 998ml', array['destilados']::text[], 'Smirnoff', 998, 1, 44.9, null, null, null, '["destilado","#EEF2F4","#B5121B","VODKA"]'::jsonb, 'img/smirnoff-998.webp', true, false, array['destilados']::text[], false, 31),
  ('cachaca-965', 'Cachaça Pitú 965ml', array['destilados']::text[], 'Pitú', 965, 1, 14.9, null, null, null, '["destilado","#E6EFEF","#C8102E","CACHAÇA"]'::jsonb, null, true, false, array[]::text[], false, 32),
  ('casillero-chard-750', 'Vinho Branco Chardonnay Casillero del Diablo 750ml', array['vinhos']::text[], 'Casillero del Diablo', 750, 1, 57.79, null, null, null, '["vinho","#C9C46A","#F7F4E8","BRANCO"]'::jsonb, null, true, false, array['vinhos']::text[], false, 33),
  ('felino-malbec-750', 'Vinho Tinto Malbec Felino 750ml', array['vinhos']::text[], 'Felino', 750, 1, 187.81, 197.69, null, null, '["vinho","#1F1418","#ECECEC","MALBEC"]'::jsonb, null, true, false, array['vinhos']::text[], false, 34),
  ('reservado-cab-750', 'Vinho Tinto Cabernet Sauvignon Reservado 750ml', array['vinhos']::text[], 'Concha y Toro', 750, 1, 47.42, 55.79, null, null, '["vinho","#3A0F1E","#F0E7D8","TINTO"]'::jsonb, null, true, false, array['vinhos']::text[], false, 35),
  ('beats-senses-269', 'Beats Senses 269ml', array['drinks']::text[], 'Beats', 269, 1, 5.99, null, 6, 5.49, '["lata","#16379B","#6FB7E9","BEATS"]'::jsonb, 'img/beats-senses-269.webp', true, false, array['drinks']::text[], false, 36),
  ('beats-red-269', 'Beats Red Mix 269ml', array['drinks']::text[], 'Beats', 269, 1, 5.99, null, 6, 5.49, '["lata","#B5122F","#F08A9B","BEATS"]'::jsonb, 'img/beats-red-269.webp', true, false, array['drinks']::text[], false, 37),
  ('smirnoff-ice-275', 'Smirnoff Ice 275ml', array['drinks']::text[], 'Smirnoff', 275, 1, 8.99, null, 6, 8.49, '["longneck","#E8EEF2","#C8102E","ICE"]'::jsonb, 'img/smirnoff-ice-275.webp', true, false, array['drinks']::text[], false, 38),
  ('brutal-fruit-275', 'Brutal Fruit Spritzer 275ml', array['drinks']::text[], 'Brutal Fruit', 275, 1, 8.49, null, null, null, '["longneck","#F29C92","#FFFFFF","BRUTAL"]'::jsonb, null, true, false, array['drinks']::text[], false, 39),
  ('chopp-brahma-30l', 'Chopp Brahma 30L + Chopeira Retornável', array['chopp']::text[], 'Brahma', 30000, 1, 489, null, null, null, '["chopeira","#B5121B","#FFFFFF","30L"]'::jsonb, 'img/chopp-brahma-30l.webp', true, false, array[]::text[], false, 40),
  ('chopp-brahma-50l', 'Chopp Brahma 50L + Chopeira Retornável', array['chopp']::text[], 'Brahma', 50000, 1, 749, null, null, null, '["chopeira","#B5121B","#FFFFFF","50L"]'::jsonb, 'img/chopp-brahma-50l.webp', true, false, array[]::text[], false, 41),
  ('lays-70', 'Lays Clássica 70g', array['salgadinhos']::text[], 'Lays', null, 1, 10.54, 11.09, null, null, '["saco","#F5C400","#C8102E","BATATA"]'::jsonb, 'img/lays-70.webp', true, false, array['snacks']::text[], true, 42),
  ('doritos-120', 'Doritos Queijo Nacho 120g', array['salgadinhos']::text[], 'Doritos', null, 1, 15.67, 16.49, null, null, '["saco","#A3161C","#F28C1B","NACHO"]'::jsonb, null, true, false, array['snacks']::text[], true, 43),
  ('doritos-75', 'Doritos Queijo Nacho 75g', array['salgadinhos']::text[], 'Doritos', null, 1, 10.44, 10.99, null, null, '["saco","#A3161C","#F28C1B","NACHO"]'::jsonb, 'img/doritos-75.webp', true, false, array['snacks']::text[], false, 44),
  ('amendoim-japones', 'Amendoim Japonês Elma Chips 145g', array['salgadinhos']::text[], 'Elma Chips', null, 1, 9.99, null, null, null, '["saco","#D9A300","#5A3A12","JAPONÊS"]'::jsonb, 'img/amendoim-japones.webp', true, false, array[]::text[], true, 45),
  ('carvao-3kg', 'Carvão Vegetal 3kg', array['churrasco']::text[], 'Carvão', null, 1, 21.9, null, null, null, '["carvao","#B48A5A","#1D1D1B","CARVÃO"]'::jsonb, 'img/carvao-3kg.webp', true, false, array[]::text[], false, 46),
  ('espetinho-carne', 'Espetinho de Carne (5 unidades)', array['churrasco']::text[], 'Churrasco', null, 1, 34.9, null, null, null, '["espeto","#8A4B1E","#5B2A12",""]'::jsonb, null, true, false, array[]::text[], false, 47),
  ('sal-grosso-1kg', 'Sal Grosso para Churrasco Cisne 1kg', array['churrasco','mercadinho']::text[], 'Cisne', null, 1, 5.49, null, null, null, '["saco","#E9EEF1","#2C7DB8","SAL"]'::jsonb, 'img/sal-grosso-1kg.webp', true, false, array[]::text[], false, 48),
  ('agua-indaia-500', 'Água Mineral Indaiá 500ml', array['aguas-gelo','zero-fit']::text[], 'Indaiá', 500, 1, 2.18, 2.29, null, null, '["agua","#D3E9F5","#E0661C","INDAIÁ"]'::jsonb, null, false, false, array[]::text[], true, 49),
  ('agua-minalba-510', 'Água Sem Gás Minalba 510ml', array['aguas-gelo','zero-fit']::text[], 'Minalba', 510, 1, 2.79, null, null, null, '["agua","#BFE3F5","#1673B8","MINALBA"]'::jsonb, 'img/agua-minalba-510.webp', false, false, array[]::text[], true, 50),
  ('gelo-3kg', 'Saco de Gelo em Cubos - 3kg', array['aguas-gelo','churrasco']::text[], 'Gelo', null, 1, 10.93, 12.49, null, null, '["gelo","#DDEBF3","#2C7DB8","GELO"]'::jsonb, 'img/gelo-3kg.webp', true, false, array[]::text[], true, 51),
  ('sacooler', 'Sacooler com gelo', array['aguas-gelo','conveniencia']::text[], 'O Pastelão', null, 1, 6.99, null, null, null, '["sacola","#FFC500","#1D1D1B","PASTELÃO"]'::jsonb, 'img/sacooler.webp', true, false, array[]::text[], false, 52),
  ('lacta-variedades', 'Chocolate Lacta Caixa de Variedades 250g', array['chocolates']::text[], 'Lacta', null, 1, 21.56, 22.69, null, null, '["caixa","#1D3F94","#FFFFFF","BOMBOM"]'::jsonb, 'img/lacta-variedades.webp', true, false, array['snacks']::text[], false, 53),
  ('bis-100', 'Bis Lacta ao Leite 100g', array['chocolates']::text[], 'Lacta', null, 1, 8.49, null, null, null, '["barra","#1D3F94","#FFFFFF","BIS"]'::jsonb, 'img/bis-100.webp', true, false, array['snacks']::text[], true, 54),
  ('pudim', 'Pudim de Leite Individual 120g', array['sobremesas']::text[], 'Casa', null, 1, 9.9, null, null, null, '["doce","#F3C46B","#8A3B12",""]'::jsonb, null, true, false, array[]::text[], false, 55),
  ('brownie', 'Brownie de Chocolate 80g', array['sobremesas','chocolates']::text[], 'Casa', null, 1, 8.9, null, null, null, '["doce","#5B2A12","#2E1408",""]'::jsonb, 'img/brownie.webp', true, false, array[]::text[], false, 56),
  ('kibon-flocos', 'Sorvete Kibon Flocos 1,5L', array['sorvetes']::text[], 'Kibon', null, 1, 29.9, null, null, null, '["pote","#C8202B","#F7E9CF","FLOCOS"]'::jsonb, 'img/kibon-flocos.webp', true, false, array[]::text[], false, 57),
  ('kibon-napolitano', 'Sorvete Kibon Napolitano 1,5L', array['sorvetes']::text[], 'Kibon', null, 1, 29.9, null, null, null, '["pote","#E58CA5","#F7E9CF","NAPOLIT."]'::jsonb, 'img/kibon-napolitano.webp', true, false, array[]::text[], false, 58),
  ('cafe-250', 'Café Melitta Extraforte 250g', array['mercadinho']::text[], 'Melitta', null, 1, 16.9, null, null, null, '["caixa","#7A1F16","#F3D9A5","CAFÉ"]'::jsonb, 'img/cafe-250.webp', true, false, array[]::text[], false, 59),
  ('leite-1l', 'Leite Integral Paulista 1L', array['mercadinho']::text[], 'Paulista', null, 1, 6.49, null, null, null, '["caixa","#2F7FE0","#FFFFFF","LEITE"]'::jsonb, 'img/leite-1l.webp', true, false, array[]::text[], false, 60),
  ('copo-300-50', 'Copo Descartável 300ml (50 unidades)', array['conveniencia']::text[], 'Descartáveis', null, 1, 8.99, null, null, null, '["copo","#D8DEE2","#FFFFFF",""]'::jsonb, 'img/copo-300-50.webp', true, false, array[]::text[], false, 61),
  ('guardanapo', 'Guardanapo de Papel (50 folhas)', array['conveniencia','mercadinho']::text[], 'Descartáveis', null, 1, 3.99, null, null, null, '["caixa","#EDEFF0","#7FB2D9","PAPEL"]'::jsonb, null, true, false, array[]::text[], false, 62)
on conflict (id) do nothing;

insert into public.banners (id, titulo, subtitulo, formato, categoria, produto_id, cor, arte, imagem_url, ativo, ordem) values
  ('pastelao', 'Bebida gelada em minutos', null, 'largo', 'cerveja', null, '#FFC500', null, 'img/banner-pastelao.webp', true, 1),
  ('cupom', 'Cupom entrega grátis na 1ª compra', null, 'largo', null, null, '#FFC500', null, 'img/banner-cupom.webp', true, 2),
  ('sacooler', 'Sacooler com gelo', null, 'largo', 'aguas-gelo', null, '#FFC500', null, 'img/banner-sacooler.webp', true, 3),
  ('verao', 'Fim de ano: verão tá on', null, 'largo', 'aguas-gelo', null, '#FFC500', null, 'img/banner-verao.webp', false, 4),
  ('p-combo', 'Combo pronto: whisky + 4 energéticos', null, 'quadrado', 'destilados', 'combo-red-monster', '#FFC500', null, 'img/promo-combo.webp', true, 5),
  ('p-destilados', 'Destilados 24h', null, 'quadrado', 'destilados', null, '#FFC500', null, 'img/promo-destilados.webp', true, 6),
  ('p-sacooler', 'Sacooler gelado', null, 'quadrado', 'aguas-gelo', 'sacooler', '#FFC500', null, 'img/promo-sacooler.webp', true, 7),
  ('p-turbo', 'Entrega Turbo em até 15 min', null, 'quadrado', 'cerveja', null, '#FFC500', null, 'img/promo-turbo.webp', true, 8)
on conflict (id) do nothing;
