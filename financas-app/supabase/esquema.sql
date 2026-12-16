-- Darzan Finanças: as tabelas do app. Gerado por financas-app/ferramentas/gerar_sql.js (não edite à mão).
-- Rode no Supabase: SQL Editor → New query → cole tudo → Run. Pode rodar de novo sem perder nada.

-- cada linha é de um dono; só ele vê e mexe (Row Level Security)
create or replace function public.marcar_atualizado() returns trigger language plpgsql set search_path = '' as $$
begin new.atualizado_em = now(); return new; end $$;

-- EXTRATO
create table if not exists public.extrato (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data date,
  banco text,
  descricao text,
  grupo text,
  tipo text,
  valor numeric,
  categoria text,
  subcategoria text,
  status text,
  parcela text,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.extrato add column if not exists data date;
alter table public.extrato add column if not exists banco text;
alter table public.extrato add column if not exists descricao text;
alter table public.extrato add column if not exists grupo text;
alter table public.extrato add column if not exists tipo text;
alter table public.extrato add column if not exists valor numeric;
alter table public.extrato add column if not exists categoria text;
alter table public.extrato add column if not exists subcategoria text;
alter table public.extrato add column if not exists status text;
alter table public.extrato add column if not exists parcela text;
alter table public.extrato add column if not exists obs text;
create index if not exists extrato_user_id on public.extrato (user_id);
alter table public.extrato enable row level security;
drop policy if exists "so o dono" on public.extrato;
create policy "so o dono" on public.extrato for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.extrato from anon;
grant select, insert, update, delete on public.extrato to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.extrato drop constraint if exists extrato_id_seguro;
alter table public.extrato add constraint extrato_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.extrato;
create trigger marcar_atualizado before update on public.extrato for each row execute function public.marcar_atualizado();

-- CONTAS
create table if not exists public.contas (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  banco text,
  conta text,
  saldo_conferido numeric,
  data_da_conferencia date,
  para_que text,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.contas add column if not exists banco text;
alter table public.contas add column if not exists conta text;
alter table public.contas add column if not exists saldo_conferido numeric;
alter table public.contas add column if not exists data_da_conferencia date;
alter table public.contas add column if not exists para_que text;
alter table public.contas add column if not exists obs text;
create index if not exists contas_user_id on public.contas (user_id);
alter table public.contas enable row level security;
drop policy if exists "so o dono" on public.contas;
create policy "so o dono" on public.contas for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.contas from anon;
grant select, insert, update, delete on public.contas to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.contas drop constraint if exists contas_id_seguro;
alter table public.contas add constraint contas_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.contas;
create trigger marcar_atualizado before update on public.contas for each row execute function public.marcar_atualizado();

-- CARTOES
create table if not exists public.cartoes (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cartao text,
  limite numeric,
  fecha_dia numeric,
  vence_dia numeric,
  paga_pela_conta text,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.cartoes add column if not exists cartao text;
alter table public.cartoes add column if not exists limite numeric;
alter table public.cartoes add column if not exists fecha_dia numeric;
alter table public.cartoes add column if not exists vence_dia numeric;
alter table public.cartoes add column if not exists paga_pela_conta text;
alter table public.cartoes add column if not exists obs text;
create index if not exists cartoes_user_id on public.cartoes (user_id);
alter table public.cartoes enable row level security;
drop policy if exists "so o dono" on public.cartoes;
create policy "so o dono" on public.cartoes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.cartoes from anon;
grant select, insert, update, delete on public.cartoes to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.cartoes drop constraint if exists cartoes_id_seguro;
alter table public.cartoes add constraint cartoes_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.cartoes;
create trigger marcar_atualizado before update on public.cartoes for each row execute function public.marcar_atualizado();

-- PARCELADOS
create table if not exists public.parcelados (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data_da_compra date,
  descricao text,
  cartao text,
  valor_total numeric,
  parcelas numeric,
  valor_da_parcela numeric,
  primeira_parcela text,
  categoria text,
  subcategoria text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.parcelados add column if not exists data_da_compra date;
alter table public.parcelados add column if not exists descricao text;
alter table public.parcelados add column if not exists cartao text;
alter table public.parcelados add column if not exists valor_total numeric;
alter table public.parcelados add column if not exists parcelas numeric;
alter table public.parcelados add column if not exists valor_da_parcela numeric;
alter table public.parcelados add column if not exists primeira_parcela text;
alter table public.parcelados add column if not exists categoria text;
alter table public.parcelados add column if not exists subcategoria text;
create index if not exists parcelados_user_id on public.parcelados (user_id);
alter table public.parcelados enable row level security;
drop policy if exists "so o dono" on public.parcelados;
create policy "so o dono" on public.parcelados for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.parcelados from anon;
grant select, insert, update, delete on public.parcelados to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.parcelados drop constraint if exists parcelados_id_seguro;
alter table public.parcelados add constraint parcelados_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.parcelados;
create trigger marcar_atualizado before update on public.parcelados for each row execute function public.marcar_atualizado();

-- FIXAS
create table if not exists public.fixas (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  descricao text,
  valor numeric,
  dia numeric,
  banco text,
  tipo text,
  grupo text,
  categoria text,
  subcategoria text,
  ativa text,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.fixas add column if not exists descricao text;
alter table public.fixas add column if not exists valor numeric;
alter table public.fixas add column if not exists dia numeric;
alter table public.fixas add column if not exists banco text;
alter table public.fixas add column if not exists tipo text;
alter table public.fixas add column if not exists grupo text;
alter table public.fixas add column if not exists categoria text;
alter table public.fixas add column if not exists subcategoria text;
alter table public.fixas add column if not exists ativa text;
alter table public.fixas add column if not exists obs text;
create index if not exists fixas_user_id on public.fixas (user_id);
alter table public.fixas enable row level security;
drop policy if exists "so o dono" on public.fixas;
create policy "so o dono" on public.fixas for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.fixas from anon;
grant select, insert, update, delete on public.fixas to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.fixas drop constraint if exists fixas_id_seguro;
alter table public.fixas add constraint fixas_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.fixas;
create trigger marcar_atualizado before update on public.fixas for each row execute function public.marcar_atualizado();

-- EQUIPAMENTOS
create table if not exists public.equipamentos (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text,
  tipo text,
  valor numeric,
  data_da_compra date,
  como_pagou text,
  estado text,
  numero_de_serie text,
  obs text,
  foto text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.equipamentos add column if not exists nome text;
alter table public.equipamentos add column if not exists tipo text;
alter table public.equipamentos add column if not exists valor numeric;
alter table public.equipamentos add column if not exists data_da_compra date;
alter table public.equipamentos add column if not exists como_pagou text;
alter table public.equipamentos add column if not exists estado text;
alter table public.equipamentos add column if not exists numero_de_serie text;
alter table public.equipamentos add column if not exists obs text;
alter table public.equipamentos add column if not exists foto text;
create index if not exists equipamentos_user_id on public.equipamentos (user_id);
alter table public.equipamentos enable row level security;
drop policy if exists "so o dono" on public.equipamentos;
create policy "so o dono" on public.equipamentos for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.equipamentos from anon;
grant select, insert, update, delete on public.equipamentos to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.equipamentos drop constraint if exists equipamentos_id_seguro;
alter table public.equipamentos add constraint equipamentos_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.equipamentos;
create trigger marcar_atualizado before update on public.equipamentos for each row execute function public.marcar_atualizado();

-- TRABALHOS
create table if not exists public.trabalhos (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cliente text,
  tipo_de_evento text,
  data_do_evento date,
  local text,
  o_que_foi_fechado text,
  valor_total numeric,
  entrega date,
  etapa text,
  telefone text,
  contrato text,
  obs text,
  briefing text,
  entregas text,
  parcela_mensal numeric,
  dia_da_parcela numeric,
  crm text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.trabalhos add column if not exists cliente text;
alter table public.trabalhos add column if not exists tipo_de_evento text;
alter table public.trabalhos add column if not exists data_do_evento date;
alter table public.trabalhos add column if not exists local text;
alter table public.trabalhos add column if not exists o_que_foi_fechado text;
alter table public.trabalhos add column if not exists valor_total numeric;
alter table public.trabalhos add column if not exists entrega date;
alter table public.trabalhos add column if not exists etapa text;
alter table public.trabalhos add column if not exists telefone text;
alter table public.trabalhos add column if not exists contrato text;
alter table public.trabalhos add column if not exists obs text;
alter table public.trabalhos add column if not exists briefing text;
alter table public.trabalhos add column if not exists entregas text;
alter table public.trabalhos add column if not exists parcela_mensal numeric;
alter table public.trabalhos add column if not exists dia_da_parcela numeric;
alter table public.trabalhos add column if not exists crm text;
create index if not exists trabalhos_user_id on public.trabalhos (user_id);
alter table public.trabalhos enable row level security;
drop policy if exists "so o dono" on public.trabalhos;
create policy "so o dono" on public.trabalhos for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.trabalhos from anon;
grant select, insert, update, delete on public.trabalhos to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.trabalhos drop constraint if exists trabalhos_id_seguro;
alter table public.trabalhos add constraint trabalhos_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.trabalhos;
create trigger marcar_atualizado before update on public.trabalhos for each row execute function public.marcar_atualizado();

-- ANEXOS
create table if not exists public.anexos (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trabalho text,
  lancamento text,
  nome text,
  tipo text,
  data date,
  valor numeric,
  arquivo text,
  tamanho numeric,
  miniatura text,
  conteudo text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.anexos add column if not exists trabalho text;
alter table public.anexos add column if not exists lancamento text;
alter table public.anexos add column if not exists nome text;
alter table public.anexos add column if not exists tipo text;
alter table public.anexos add column if not exists data date;
alter table public.anexos add column if not exists valor numeric;
alter table public.anexos add column if not exists arquivo text;
alter table public.anexos add column if not exists tamanho numeric;
alter table public.anexos add column if not exists miniatura text;
alter table public.anexos add column if not exists conteudo text;
create index if not exists anexos_user_id on public.anexos (user_id);
alter table public.anexos enable row level security;
drop policy if exists "so o dono" on public.anexos;
create policy "so o dono" on public.anexos for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.anexos from anon;
grant select, insert, update, delete on public.anexos to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.anexos drop constraint if exists anexos_id_seguro;
alter table public.anexos add constraint anexos_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.anexos;
create trigger marcar_atualizado before update on public.anexos for each row execute function public.marcar_atualizado();

-- DIAS
create table if not exists public.dias (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data date,
  empresa text,
  descricao text,
  valor numeric,
  pagamento text,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.dias add column if not exists data date;
alter table public.dias add column if not exists empresa text;
alter table public.dias add column if not exists descricao text;
alter table public.dias add column if not exists valor numeric;
alter table public.dias add column if not exists pagamento text;
alter table public.dias add column if not exists obs text;
create index if not exists dias_user_id on public.dias (user_id);
alter table public.dias enable row level security;
drop policy if exists "so o dono" on public.dias;
create policy "so o dono" on public.dias for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.dias from anon;
grant select, insert, update, delete on public.dias to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.dias drop constraint if exists dias_id_seguro;
alter table public.dias add constraint dias_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.dias;
create trigger marcar_atualizado before update on public.dias for each row execute function public.marcar_atualizado();

-- HOLERITES
create table if not exists public.holerites (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  competencia text,
  empresa text,
  pagamento date,
  banco text,
  liquido numeric,
  dados text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.holerites add column if not exists competencia text;
alter table public.holerites add column if not exists empresa text;
alter table public.holerites add column if not exists pagamento date;
alter table public.holerites add column if not exists banco text;
alter table public.holerites add column if not exists liquido numeric;
alter table public.holerites add column if not exists dados text;
create index if not exists holerites_user_id on public.holerites (user_id);
alter table public.holerites enable row level security;
drop policy if exists "so o dono" on public.holerites;
create policy "so o dono" on public.holerites for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.holerites from anon;
grant select, insert, update, delete on public.holerites to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.holerites drop constraint if exists holerites_id_seguro;
alter table public.holerites add constraint holerites_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.holerites;
create trigger marcar_atualizado before update on public.holerites for each row execute function public.marcar_atualizado();

-- SALDOS
create table if not exists public.saldos (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data date,
  banco text,
  conta text,
  saldo numeric,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.saldos add column if not exists data date;
alter table public.saldos add column if not exists banco text;
alter table public.saldos add column if not exists conta text;
alter table public.saldos add column if not exists saldo numeric;
alter table public.saldos add column if not exists obs text;
create index if not exists saldos_user_id on public.saldos (user_id);
alter table public.saldos enable row level security;
drop policy if exists "so o dono" on public.saldos;
create policy "so o dono" on public.saldos for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.saldos from anon;
grant select, insert, update, delete on public.saldos to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.saldos drop constraint if exists saldos_id_seguro;
alter table public.saldos add constraint saldos_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.saldos;
create trigger marcar_atualizado before update on public.saldos for each row execute function public.marcar_atualizado();

-- TAREFAS
create table if not exists public.tarefas (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tarefa text,
  data date,
  valor numeric,
  tipo text,
  feita boolean not null default false,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.tarefas add column if not exists tarefa text;
alter table public.tarefas add column if not exists data date;
alter table public.tarefas add column if not exists valor numeric;
alter table public.tarefas add column if not exists tipo text;
alter table public.tarefas add column if not exists feita boolean not null default false;
alter table public.tarefas add column if not exists obs text;
create index if not exists tarefas_user_id on public.tarefas (user_id);
alter table public.tarefas enable row level security;
drop policy if exists "so o dono" on public.tarefas;
create policy "so o dono" on public.tarefas for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.tarefas from anon;
grant select, insert, update, delete on public.tarefas to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.tarefas drop constraint if exists tarefas_id_seguro;
alter table public.tarefas add constraint tarefas_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.tarefas;
create trigger marcar_atualizado before update on public.tarefas for each row execute function public.marcar_atualizado();

-- METAS
create table if not exists public.metas (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meta text,
  valor_alvo numeric,
  ja_guardado numeric,
  onde_esta text,
  prazo date,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.metas add column if not exists meta text;
alter table public.metas add column if not exists valor_alvo numeric;
alter table public.metas add column if not exists ja_guardado numeric;
alter table public.metas add column if not exists onde_esta text;
alter table public.metas add column if not exists prazo date;
alter table public.metas add column if not exists obs text;
create index if not exists metas_user_id on public.metas (user_id);
alter table public.metas enable row level security;
drop policy if exists "so o dono" on public.metas;
create policy "so o dono" on public.metas for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.metas from anon;
grant select, insert, update, delete on public.metas to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.metas drop constraint if exists metas_id_seguro;
alter table public.metas add constraint metas_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.metas;
create trigger marcar_atualizado before update on public.metas for each row execute function public.marcar_atualizado();

-- CATEGORIAS
create table if not exists public.categorias (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  categoria text,
  subcategoria text,
  grupo text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.categorias add column if not exists categoria text;
alter table public.categorias add column if not exists subcategoria text;
alter table public.categorias add column if not exists grupo text;
create index if not exists categorias_user_id on public.categorias (user_id);
alter table public.categorias enable row level security;
drop policy if exists "so o dono" on public.categorias;
create policy "so o dono" on public.categorias for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.categorias from anon;
grant select, insert, update, delete on public.categorias to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.categorias drop constraint if exists categorias_id_seguro;
alter table public.categorias add constraint categorias_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.categorias;
create trigger marcar_atualizado before update on public.categorias for each row execute function public.marcar_atualizado();

-- AVISOS
create table if not exists public.avisos (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  quando date,
  titulo text,
  corpo text,
  tipo text,
  enviado text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.avisos add column if not exists quando date;
alter table public.avisos add column if not exists titulo text;
alter table public.avisos add column if not exists corpo text;
alter table public.avisos add column if not exists tipo text;
alter table public.avisos add column if not exists enviado text;
create index if not exists avisos_user_id on public.avisos (user_id);
alter table public.avisos enable row level security;
drop policy if exists "so o dono" on public.avisos;
create policy "so o dono" on public.avisos for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.avisos from anon;
grant select, insert, update, delete on public.avisos to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.avisos drop constraint if exists avisos_id_seguro;
alter table public.avisos add constraint avisos_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.avisos;
create trigger marcar_atualizado before update on public.avisos for each row execute function public.marcar_atualizado();

-- APARELHOS
create table if not exists public.aparelhos (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text,
  endpoint text,
  p256dh text,
  auth text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.aparelhos add column if not exists nome text;
alter table public.aparelhos add column if not exists endpoint text;
alter table public.aparelhos add column if not exists p256dh text;
alter table public.aparelhos add column if not exists auth text;
create index if not exists aparelhos_user_id on public.aparelhos (user_id);
alter table public.aparelhos enable row level security;
drop policy if exists "so o dono" on public.aparelhos;
create policy "so o dono" on public.aparelhos for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.aparelhos from anon;
grant select, insert, update, delete on public.aparelhos to authenticated;
-- o id nunca tem caracteres que viram código na tela (defesa extra: o app também limpa tudo que mostra)
alter table public.aparelhos drop constraint if exists aparelhos_id_seguro;
alter table public.aparelhos add constraint aparelhos_id_seguro check (char_length(id) between 1 and 120 and id !~ '[<>"''\`&\\]');
drop trigger if exists marcar_atualizado on public.aparelhos;
create trigger marcar_atualizado before update on public.aparelhos for each row execute function public.marcar_atualizado();

-- arquivos: só "data:tipo;base64,..." (nada de link ou script escondido) e no máximo uns 9 MB de arquivo
alter table public.anexos drop constraint if exists anexos_conteudo_seguro;
alter table public.anexos add constraint anexos_conteudo_seguro check (conteudo is null or (char_length(conteudo) <= 12000000 and conteudo ~ '^data:[a-z]+/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$'));
-- miniatura do anexo: só um JPEG pequeno (para a lista de documentos; 04/12)
alter table public.anexos drop constraint if exists anexos_miniatura_check;
alter table public.anexos drop constraint if exists anexos_miniatura_segura;
alter table public.anexos add constraint anexos_miniatura_segura check (miniatura is null or miniatura = '' or (miniatura like 'data:image/jpeg;base64,%' and length(miniatura) < 120000));
alter table public.equipamentos drop constraint if exists equipamentos_foto_segura;
alter table public.equipamentos add constraint equipamentos_foto_segura check (foto is null or foto = '' or (char_length(foto) <= 2000000 and foto ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$'));

-- excluir um trabalho apaga junto os comprovantes e contratos dele (LGPD: não sobra documento de cliente esquecido)
create or replace function public.apagar_anexos_do_trabalho() returns trigger language plpgsql set search_path = '' as $$
begin delete from public.anexos where trabalho = old.id and user_id = old.user_id; return old; end $$;
drop trigger if exists apagar_anexos on public.trabalhos;
create trigger apagar_anexos after delete on public.trabalhos for each row execute function public.apagar_anexos_do_trabalho();

-- sinal de vida: o lembrete automático chama isto a cada poucos dias para o projeto não "dormir"
create table if not exists public.sinal_de_vida (id int primary key default 1, em timestamptz not null default now());
alter table public.sinal_de_vida enable row level security;
revoke all on public.sinal_de_vida from anon, authenticated;
create or replace function public.manter_ativo() returns timestamptz language sql security definer set search_path = '' as $$
  insert into public.sinal_de_vida (id, em) values (1, now()) on conflict (id) do update set em = now() returning em;
$$;
revoke all on function public.manter_ativo() from public;
grant execute on function public.manter_ativo() to anon, authenticated;

-- avisos: o GitHub (que só sabe o segredo dos avisos) pega o que mandar hoje e marca como enviado.
-- O segredo fica nos segredos do GitHub; aqui só a "impressão digital" dele (sha256), que é colocada à parte.
create table if not exists public.config_servidor (chave text primary key, valor text not null);
alter table public.config_servidor enable row level security;
revoke all on public.config_servidor from anon, authenticated;
create or replace function public.segredo_ok(p_segredo text) returns boolean language sql security definer set search_path = '' as $$
  select coalesce(encode(sha256(convert_to(coalesce(p_segredo, ''), 'UTF8')), 'hex') = (select valor from public.config_servidor where chave = 'avisos_hash'), false);
$$;
revoke all on function public.segredo_ok(text) from public, anon, authenticated;
create or replace function public.avisos_pendentes(p_segredo text, p_hoje date) returns json language plpgsql security definer set search_path = '' as $$
begin
  if not public.segredo_ok(p_segredo) then raise exception 'segredo dos avisos errado'; end if;
  return json_build_object(
    'avisos', (select coalesce(json_agg(a order by a.quando, a.id), '[]'::json) from (select id, user_id, quando, titulo, corpo, tipo from public.avisos where enviado is null and quando <= p_hoje and quando >= p_hoje - 2) a),
    'aparelhos', (select coalesce(json_agg(x), '[]'::json) from (select id, user_id, endpoint, p256dh, auth from public.aparelhos) x));
end $$;
create or replace function public.avisos_enviados(p_segredo text, p_ids text[]) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.segredo_ok(p_segredo) then raise exception 'segredo dos avisos errado'; end if;
  update public.avisos set enviado = to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI') where id = any(p_ids) and enviado is null;
  get diagnostics n = row_count; return n;
end $$;
create or replace function public.aparelho_sumiu(p_segredo text, p_id text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.segredo_ok(p_segredo) then raise exception 'segredo dos avisos errado'; end if;
  delete from public.aparelhos where id = p_id;
end $$;
revoke all on function public.avisos_pendentes(text, date) from public;
revoke all on function public.avisos_enviados(text, text[]) from public;
revoke all on function public.aparelho_sumiu(text, text) from public;
grant execute on function public.avisos_pendentes(text, date) to anon;
grant execute on function public.avisos_enviados(text, text[]) to anon;
grant execute on function public.aparelho_sumiu(text, text) to anon;

-- Acesso do Claude: o João cria uma chave no app (Sua conta → Acesso do Claude). Aqui fica só a impressão digital
-- dela (sha256). Com a chave, o Claude lê e corrige os dados do João direto; o João troca ou desliga quando quiser.
create table if not exists public.acesso_claude (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  hash text not null,
  ultimo_uso timestamptz,
  criado_em timestamptz not null default now()
);
alter table public.acesso_claude enable row level security;
drop policy if exists "so o dono" on public.acesso_claude;
create policy "so o dono" on public.acesso_claude for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.acesso_claude from anon;
grant select, insert, update, delete on public.acesso_claude to authenticated;

create or replace function public.claude_dono(p_chave text) returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  select user_id into u from public.acesso_claude where hash = encode(sha256(convert_to(coalesce(p_chave, ''), 'UTF8')), 'hex');
  if u is null then raise exception 'chave do Claude errada ou desligada'; end if;
  update public.acesso_claude set ultimo_uso = now() where user_id = u;
  return u;
end $$;
revoke all on function public.claude_dono(text) from public, anon, authenticated;

create or replace function public.claude_tabela_ok(p_tabela text) returns boolean language sql immutable set search_path = '' as $$
  select p_tabela = any (array['extrato', 'contas', 'cartoes', 'parcelados', 'fixas', 'equipamentos', 'trabalhos', 'anexos', 'dias', 'holerites', 'saldos', 'tarefas', 'metas', 'categorias', 'avisos']);
$$;
revoke all on function public.claude_tabela_ok(text) from public, anon, authenticated; -- só as funções do Claude usam (por dentro)

-- ler uma tabela inteira do dono da chave (sem o arquivo dos anexos, que é pesado)
create or replace function public.claude_ler(p_chave text, p_tabela text) returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := public.claude_dono(p_chave); r json;
begin
  if not public.claude_tabela_ok(p_tabela) then raise exception 'tabela não permitida: %', p_tabela; end if;
  execute format('select coalesce(json_agg(to_jsonb(t) - ''conteudo'' order by t.id), ''[]''::json) from (select * from public.%I where user_id = $1) t', p_tabela) into r using u;
  return r;
end $$;

-- gravar ou apagar linhas do dono da chave: [{"tabela": "extrato", "op": "salvar"|"apagar", "linha": {"id": ..., colunas...}}]
-- "salvar" só mexe nas colunas que vierem; linha nova é criada para o dono; linha de outra pessoa nunca é tocada
create or replace function public.claude_gravar(p_chave text, p_ops jsonb) returns json language plpgsql security definer set search_path = '' as $$
declare u uuid := public.claude_dono(p_chave); o jsonb; t text; l jsonb; cols text[]; c text; n int; feitos int := 0;
begin
  if jsonb_typeof(p_ops) <> 'array' or jsonb_array_length(p_ops) > 1000 then raise exception 'mande no máximo 1000 mudanças por vez'; end if;
  for o in select * from jsonb_array_elements(p_ops) loop
    t := o->>'tabela'; l := o->'linha';
    if not public.claude_tabela_ok(t) then raise exception 'tabela não permitida: %', t; end if;
    if t = 'avisos' and not (o->>'op' = 'salvar' and l->>'tipo' = 'banco' and left(coalesce(l->>'id', ''), 4) = 'VOF-') then raise exception 'a chave só grava avisos do banco (VOF-...); os outros avisos só o app agenda'; end if;
    if coalesce(l->>'id', '') = '' then raise exception 'linha sem id na tabela %', t; end if;
    if o->>'op' = 'apagar' then
      execute format('delete from public.%I where id = $1 and user_id = $2', t) using l->>'id', u;
    elsif o->>'op' = 'salvar' then
      select array_agg(k) into cols from jsonb_object_keys(l) k where k not in ('user_id', 'criado_em', 'atualizado_em');
      foreach c in array cols loop
        if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = c) then raise exception 'coluna % não existe em %', c, t; end if;
      end loop;
      execute format('insert into public.%I (user_id, %s) select $1, %s from jsonb_populate_record(null::public.%I, $2) on conflict (id) do %s',
        t, (select string_agg(format('%I', x), ', ') from unnest(cols) x), (select string_agg(format('%I', x), ', ') from unnest(cols) x), t,
        coalesce('update set ' || (select string_agg(format('%I = excluded.%I', x, x), ', ') from unnest(cols) x where x <> 'id') || format(' where public.%I.user_id = $1', t), 'nothing'))
        using u, l;
    else raise exception 'op desconhecida: %', o->>'op';
    end if;
    get diagnostics n = row_count; feitos := feitos + n;
  end loop;
  return json_build_object('ok', true, 'linhas', feitos);
end $$;
revoke all on function public.claude_ler(text, text) from public;
revoke all on function public.claude_gravar(text, jsonb) from public;
grant execute on function public.claude_ler(text, text) to anon, authenticated;
grant execute on function public.claude_gravar(text, jsonb) to anon, authenticated;

select 'Pronto! Tabelas criadas.' as resultado;
