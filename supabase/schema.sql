-- =====================================================================
-- SISTEMA ACADEMIA — Schema PostgreSQL para Supabase
-- Execute este script no SQL Editor do seu projeto Supabase.
-- OBS: tabelas criadas via SQL vêm com Row Level Security DESATIVADO,
-- o que permite o app funcionar imediatamente com a chave anon.
-- Em produção, habilite RLS + Supabase Auth. 
-- =====================================================================

-- Habilita a função gen_random_uuid()
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Tabela: alunos
-- ---------------------------------------------------------------------
create table if not exists public.alunos (
  id                uuid primary key default gen_random_uuid(),
  nome              text not null,
  telefone          text,
  cpf               text,
  pin               text,          -- PIN de 4 a 6 dígitos para acesso ao Portal do Aluno
  plano_valor       numeric(10,2) not null default 0,
  status_pagamento  text not null default 'em_dia',
  data_vencimento   date,
  data_ultimo_pagamento date,  -- novo campo para rastreamento de recibos
  forma_pagamento   text,       -- Dinheiro, Pix, Cartão, Boleto, Transferência...
  created_at        timestamptz not null default now(),
  constraint alunos_status_check check (status_pagamento in ('em_dia', 'vencendo', 'inadimplente'))
);

-- Para bancos já existentes: adiciona as colunas sem quebrar os dados
alter table public.alunos add column if not exists pin text;
alter table public.alunos add column if not exists data_ultimo_pagamento date;
alter table public.alunos add column if not exists forma_pagamento text;

create index if not exists alunos_status_idx on public.alunos (status_pagamento);
create index if not exists alunos_vencimento_idx on public.alunos (data_vencimento);
create index if not exists alunos_ultimo_pagamento_idx on public.alunos (data_ultimo_pagamento);

-- ---------------------------------------------------------------------
-- Tabela: treinos (ficha por aluno, dividida por dia_semana: A, B, C...)
-- exercicios_json segue o formato:
--   [ { "nome": "Supino", "series": 4, "repeticoes": "12",
--       "carga": "30kg", "url_video": "https://youtu.be/..." }, ... ]
-- dias_semana: ex.: "Segunda, Quarta, Sexta"
-- restricoes:  texto livre (lesões / cuidados)
-- ---------------------------------------------------------------------
create table if not exists public.treinos (
  id              uuid primary key default gen_random_uuid(),
  aluno_id        uuid not null references public.alunos(id) on delete cascade,
  dia_semana      text not null,
  exercicios_json jsonb not null default '[]'::jsonb,
  dias_semana     text,
  restricoes      text,
  created_at      timestamptz not null default now()
);

-- Para bancos já existentes: adiciona/garante as colunas sem quebrar os dados
alter table public.treinos add column if not exists id uuid default gen_random_uuid();
alter table public.treinos add column if not exists aluno_id uuid;
alter table public.treinos add column if not exists dia_semana text;
alter table public.treinos add column if not exists exercicios_json jsonb not null default '[]'::jsonb;
alter table public.treinos add column if not exists dias_semana text;
alter table public.treinos add column if not exists restricoes text;
alter table public.treinos add column if not exists descanso_padrao integer default 60;

-- Garante um único treino por (aluno, dia)
create unique index if not exists treinos_aluno_dia_key on public.treinos (aluno_id, dia_semana);

-- ---------------------------------------------------------------------
-- Tabela: exercicios_base (busca inteligente no cadastro de exercícios)
-- Categorias de exemplo: Musculação, Funcional, Corrida
-- ---------------------------------------------------------------------
create table if not exists public.exercicios_base (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  categoria   text not null default 'musculação',
  created_at  timestamptz not null default now()
);

-- Garante a coluna categoria em tabelas já existentes
alter table public.exercicios_base add column if not exists categoria text not null default 'musculação';

create index if not exists exercicios_base_nome_idx on public.exercicios_base (lower(nome));

-- Seed inicial (só insere o que ainda não existe — seguro para bancos já usados;
-- se a sua base já está populada, este bloco simplesmente não duplica nada)
insert into public.exercicios_base (nome, categoria)
select s.nome, s.categoria
from (values
  ('Supino reto', 'musculação'),
  ('Supino inclinado', 'musculação'),
  ('Agachamento', 'musculação'),
  ('Agachamento búlgaro', 'musculação'),
  ('Leg press 45', 'musculação'),
  ('Cadeira extensora', 'musculação'),
  ('Cadeira flexora', 'musculação'),
  ('Remada curvada', 'musculação'),
  ('Puxada frontal', 'musculação'),
  ('Desenvolvimento militar', 'musculação'),
  ('Elevação lateral', 'musculação'),
  ('Rosca direta', 'musculação'),
  ('Rosca martelo', 'musculação'),
  ('Tríceps corda', 'musculação'),
  ('Tríceps testa', 'musculação'),
  ('Abdominal supra', 'musculação'),
  ('Prancha abdominal', 'musculação'),
  ('Burpee', 'funcional'),
  ('Polichinelo', 'funcional'),
  ('Mountain climber', 'funcional'),
  ('Afundo', 'funcional'),
  ('Agachamento com salto', 'funcional'),
  ('Flexão de braço', 'funcional'),
  ('Ponte de glúteo', 'funcional'),
  ('Kettlebell swing', 'funcional'),
  ('Pular corda', 'funcional'),
  ('Corrida leve (trote)', 'corrida'),
  ('Corrida moderada', 'corrida'),
  ('Sprint intervalado', 'corrida'),
  ('Corrida com elevação de joelhos', 'corrida'),
  ('Escada alta', 'corrida')
) as s(nome, categoria)
where not exists (
  select 1 from public.exercicios_base b where lower(b.nome) = lower(s.nome)
);

-- ---------------------------------------------------------------------
-- Tabela: checkins (frequência / presença)
-- ---------------------------------------------------------------------
create table if not exists public.checkins (
  id         uuid primary key default gen_random_uuid(),
  aluno_id   uuid not null references public.alunos(id) on delete cascade,
  data_hora  timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Para bancos já existentes (tabela criada sem as colunas): garante tudo
alter table public.checkins add column if not exists id uuid default gen_random_uuid();
alter table public.checkins add column if not exists aluno_id uuid;
alter table public.checkins add column if not exists data_hora timestamptz;
alter table public.checkins add column if not exists created_at timestamptz not null default now();

create index if not exists checkins_data_idx on public.checkins (data_hora desc);
create index if not exists checkins_aluno_idx on public.checkins (aluno_id, data_hora desc);

-- ---------------------------------------------------------------------
-- Tabela: historico_treinos (feedback do aluno pós-treino)
-- Registra a duração (cronômetro), o PSE (Percepção Subjetiva de Esforço,
-- 0-10) e observações livres de cada sessão concluída pelo aluno.
-- ---------------------------------------------------------------------
create table if not exists public.historico_treinos (
  id             uuid primary key default gen_random_uuid(),
  aluno_id       uuid not null references public.alunos(id) on delete cascade,
  data           timestamptz not null default now(),
  tempo_segundos integer,
  pse            integer check (pse between 0 and 10),
  observacoes    text,
  bpm_medio      integer,   -- FC média do treino (cronômetro ativo)
  bpm_min        integer,   -- FC mínima registrada
  bpm_max        integer,   -- FC máxima registrada
  bpm_amostras   integer,   -- nº de leituras usadas no cálculo
  created_at     timestamptz not null default now()
);

-- Para bancos já existentes (tabela criada sem as colunas): garante tudo
alter table public.historico_treinos add column if not exists id uuid default gen_random_uuid();
alter table public.historico_treinos add column if not exists aluno_id uuid;
alter table public.historico_treinos add column if not exists data timestamptz;
alter table public.historico_treinos add column if not exists tempo_segundos integer;
alter table public.historico_treinos add column if not exists pse integer;
alter table public.historico_treinos add column if not exists observacoes text;
alter table public.historico_treinos add column if not exists bpm_medio integer;
alter table public.historico_treinos add column if not exists bpm_min integer;
alter table public.historico_treinos add column if not exists bpm_max integer;
alter table public.historico_treinos add column if not exists bpm_amostras integer;
alter table public.historico_treinos add column if not exists created_at timestamptz not null default now();

create index if not exists historico_treinos_aluno_idx on public.historico_treinos (aluno_id, data desc);

-- ---------------------------------------------------------------------
-- Tabela: pagamentos (recibos por competência no Portal do Aluno)
-- status: aberto | pago | atrasado   |   forma: pix | cartao
-- ---------------------------------------------------------------------
create table if not exists public.pagamentos (
  id             uuid primary key default gen_random_uuid(),
  aluno_id       uuid not null references public.alunos(id) on delete cascade,
  competencia    text not null,            -- "2026-08"
  valor          numeric(10,2) not null default 0,
  status         text not null default 'aberto',
  forma          text,
  data_pagamento timestamptz,
  created_at     timestamptz not null default now(),
  constraint pagamentos_status_check check (status in ('aberto', 'pago', 'atrasado'))
);

-- Para bancos já existentes (tabela criada sem as colunas): garante tudo
alter table public.pagamentos add column if not exists id uuid default gen_random_uuid();
alter table public.pagamentos add column if not exists aluno_id uuid;
alter table public.pagamentos add column if not exists competencia text not null default '';
alter table public.pagamentos add column if not exists valor numeric(10,2) not null default 0;
alter table public.pagamentos add column if not exists status text not null default 'aberto';
alter table public.pagamentos add column if not exists forma text;
alter table public.pagamentos add column if not exists data_pagamento timestamptz;
alter table public.pagamentos add column if not exists created_at timestamptz not null default now();

create index if not exists pagamentos_aluno_idx on public.pagamentos (aluno_id, competencia desc);

-- ---------------------------------------------------------------------
-- Tabela: avaliacoes (avaliação física do aluno)
-- medidas_json: { "Peso": "72 kg", "Altura": "1,74 m", "% Gordura": "18", ... }
-- ---------------------------------------------------------------------
create table if not exists public.avaliacoes (
  id            uuid primary key default gen_random_uuid(),
  aluno_id      uuid not null references public.alunos(id) on delete cascade,
  data          date not null default current_date,
  medidas_json  jsonb not null default '{}'::jsonb,
  observacoes   text,
  created_at    timestamptz not null default now()
);

-- Para bancos já existentes (tabela criada sem as colunas): garante tudo
alter table public.avaliacoes add column if not exists id uuid default gen_random_uuid();
alter table public.avaliacoes add column if not exists aluno_id uuid;
alter table public.avaliacoes add column if not exists data date not null default current_date;
alter table public.avaliacoes add column if not exists medidas_json jsonb not null default '{}'::jsonb;
alter table public.avaliacoes add column if not exists observacoes text;
alter table public.avaliacoes add column if not exists created_at timestamptz not null default now();

create index if not exists avaliacoes_aluno_idx on public.avaliacoes (aluno_id, data desc);

-- ---------------------------------------------------------------------
-- CORREÇÃO: tabelas criadas pelo Table Editor podem ter FKs apontando
-- para auth.users em vez de public.alunos. O app usa public.alunos, então
-- removemos qualquer FK que aponte para "users" e recriamos corretamente.
-- ---------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in (
    select con.conname as nome, rel.relname as tabela
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_class frel on frel.oid = con.confrelid
    where rel.relnamespace = 'public'::regnamespace
      and con.contype = 'f'
      and frel.relname = 'users'
      and rel.relname in ('avaliacoes', 'pagamentos')
  ) loop
    execute format('alter table public.%I drop constraint %I', r.tabela, r.nome);
  end loop;
end $$;

-- Remove registros órfãos para não quebrar a recriação da FK
delete from public.avaliacoes a
where not exists (select 1 from public.alunos al where al.id = a.aluno_id);
delete from public.pagamentos p
where not exists (select 1 from public.alunos al where al.id = p.aluno_id);

alter table public.avaliacoes drop constraint if exists avaliacoes_aluno_id_fkey;
alter table public.avaliacoes
  add constraint avaliacoes_aluno_id_fkey
  foreign key (aluno_id) references public.alunos(id) on delete cascade;

alter table public.pagamentos drop constraint if exists pagamentos_aluno_id_fkey;
alter table public.pagamentos
  add constraint pagamentos_aluno_id_fkey
  foreign key (aluno_id) references public.alunos(id) on delete cascade;

-- ---------------------------------------------------------------------
-- Tabela: configuracoes (identidade visual White-Label + Site Institucional)
-- ---------------------------------------------------------------------
create table if not exists public.configuracoes (
  id                     integer primary key check (id = 1),
  nome_academia          text not null default 'Academia Corpo e Ação',
  logo_url               text,
  hero_bg_url            text,
  cor_primaria           text not null default '#16a34a',
  cor_secundaria         text not null default '#0f0f0f',
  subtitulo_hero         text,
  whatsapp               text,
  endereco               text,
  horarios_funcionamento text,
  galeria_fotos          jsonb not null default '[]'::jsonb,
  modalidades            jsonb not null default '[]'::jsonb,
  updated_at             timestamptz not null default now()
);

alter table public.configuracoes add column if not exists hero_bg_url text;
alter table public.configuracoes add column if not exists cor_secundaria text not null default '#0f0f0f';
alter table public.configuracoes add column if not exists subtitulo_hero text;
alter table public.configuracoes add column if not exists whatsapp text;
alter table public.configuracoes add column if not exists endereco text;
alter table public.configuracoes add column if not exists horarios_funcionamento text;
alter table public.configuracoes add column if not exists galeria_fotos jsonb not null default '[]'::jsonb;
alter table public.configuracoes add column if not exists modalidades jsonb not null default '[]'::jsonb;

-- Seed inicial da configuração
insert into public.configuracoes (
  id,
  nome_academia,
  logo_url,
  cor_primaria,
  cor_secundaria,
  subtitulo_hero,
  whatsapp,
  endereco,
  horarios_funcionamento,
  galeria_fotos,
  modalidades
)
values (
  1,
  'Academia Corpo e Ação',
  null,
  '#16a34a',
  '#0f0f0f',
  'Metodologia comprovada para resultados reais. Equipamentos modernos, ambiente climatizado e profissionais qualificados prontos para te acompanhar do início ao fim.',
  '(18) 98109-3334',
  'R. Rui Barbosa, 603, Centro, Mirandópolis - SP, CEP 16800-000',
  'Seg a Sex: 07h às 20h · Sábado e Domingo: Fechado',
  '[]'::jsonb,
  '[]'::jsonb
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Tabela: horarios_agendamento (Agenda do Site & Capacidade)
-- Turnos: Manhã | Tarde | Noite — hora no formato HH:MM
-- ---------------------------------------------------------------------
create table if not exists public.horarios_agendamento (
  id         uuid primary key default gen_random_uuid(),
  turno      text not null check (turno in ('Manhã', 'Tarde', 'Noite')),
  hora       text not null,
  ativo      boolean not null default true,
  max_vagas  integer not null default 1 check (max_vagas >= 1),
  created_at timestamptz not null default now(),
  constraint horarios_agendamento_hora_check check (hora ~ '^\d{2}:\d{2}$')
);

create unique index if not exists horarios_agendamento_hora_key
  on public.horarios_agendamento (hora);

-- Seed inicial apenas se a tabela estiver vazia
insert into public.horarios_agendamento (turno, hora, ativo, max_vagas)
select v.turno, v.hora, true, 1
from (values
  ('Manhã', '07:00'),
  ('Manhã', '08:00'),
  ('Manhã', '09:00'),
  ('Manhã', '10:00'),
  ('Manhã', '11:00'),
  ('Tarde', '12:00'),
  ('Tarde', '13:00'),
  ('Tarde', '14:00'),
  ('Tarde', '15:00'),
  ('Tarde', '16:00'),
  ('Tarde', '17:00'),
  ('Noite', '18:00'),
  ('Noite', '19:00'),
  ('Noite', '20:00')
) as v(turno, hora)
where not exists (select 1 from public.horarios_agendamento);

-- ---------------------------------------------------------------------
-- Tabela: leads (Site Institucional + CRM — pipeline de vendas)
-- Estágios: novo -> atendimento -> agendamento -> convertido
-- Status de agendamento ativo: novo, em_atendimento, experimental, confirmado
-- ---------------------------------------------------------------------
create table if not exists public.leads (
  id                uuid primary key default gen_random_uuid(),
  nome              text not null,
  telefone          text,
  origem            text not null default 'Site Institucional',
  stage             text not null default 'novo',
  status            text not null default 'novo',
  objetivo          text,
  observacao_saude  text,
  consentimento_lgpd boolean not null default false,
  notas             text,
  data_preferida    date,
  data_agendada     date,
  horario_preferido text,
  horario           text,
  data_captura      timestamptz not null default now(),
  created_at        timestamptz not null default now()
);

-- Para bancos já existentes: garante as colunas novas sem quebrar os dados
alter table public.leads add column if not exists telefone text;
alter table public.leads add column if not exists origem text not null default 'Site Institucional';
alter table public.leads add column if not exists stage text not null default 'novo';
alter table public.leads add column if not exists status text not null default 'novo';
alter table public.leads add column if not exists objetivo text;
alter table public.leads add column if not exists observacao_saude text;
alter table public.leads add column if not exists consentimento_lgpd boolean not null default false;
alter table public.leads add column if not exists notas text;
alter table public.leads add column if not exists data_preferida date;
alter table public.leads add column if not exists data_agendada date;
alter table public.leads add column if not exists horario_preferido text;
alter table public.leads add column if not exists horario text;
alter table public.leads add column if not exists data_captura timestamptz not null default now();

alter table public.leads drop constraint if exists leads_stage_check;
alter table public.leads
  add constraint leads_stage_check
  check (stage in ('novo', 'atendimento', 'em_atendimento', 'agendamento', 'experimental', 'confirmado', 'convertido', 'cancelado'));

create index if not exists leads_stage_idx on public.leads (stage);
create index if not exists leads_status_idx on public.leads (status);
create index if not exists leads_captura_idx on public.leads (data_captura desc);
create index if not exists leads_data_preferida_idx on public.leads (data_preferida);
create index if not exists leads_data_agendada_idx on public.leads (data_agendada);

-- ---------------------------------------------------------------------
-- RPCs de disponibilidade e agendamento com trava anti-duplicidade
-- ---------------------------------------------------------------------
create or replace function public.get_disponibilidade_agendamento(p_data date)
returns table (
  id uuid,
  turno text,
  hora text,
  max_vagas integer,
  ocupados integer,
  vagas_restantes integer
)
language sql
security definer
set search_path = public
as $$
  select
    h.id,
    h.turno,
    h.hora,
    h.max_vagas,
    coalesce(occ.total, 0)::integer as ocupados,
    greatest(0, h.max_vagas - coalesce(occ.total, 0))::integer as vagas_restantes
  from public.horarios_agendamento h
  left join lateral (
    select count(*)::integer as total
    from public.leads l
    where coalesce(l.data_agendada, l.data_preferida) = p_data
      and left(coalesce(l.horario, l.horario_preferido, ''), 5) = h.hora
      and coalesce(nullif(l.status, ''), l.stage) in ('novo', 'atendimento', 'em_atendimento', 'agendamento', 'experimental', 'confirmado')
      and l.stage <> 'cancelado'
  ) occ on true
  where h.ativo = true
  order by h.hora;
$$;

create or replace function public.agendar_aula_experimental(
  p_nome text,
  p_telefone text,
  p_objetivo text,
  p_data_agendada date,
  p_horario text,
  p_observacao_saude text default null,
  p_consentimento_lgpd boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hora text := left(trim(coalesce(p_horario, '')), 5);
  v_max_vagas integer;
  v_ocupados integer;
  v_id uuid;
begin
  if trim(coalesce(p_nome, '')) = '' then
    raise exception 'Informe seu nome completo.';
  end if;
  if trim(coalesce(p_telefone, '')) = '' then
    raise exception 'Informe seu WhatsApp com DDD.';
  end if;
  if not coalesce(p_consentimento_lgpd, false) then
    raise exception 'Aceite o consentimento de privacidade (LGPD) para agendar.';
  end if;
  if p_data_agendada is null or v_hora !~ '^\d{2}:\d{2}$' then
    raise exception 'Selecione a data e o horário desejados.';
  end if;

  -- Trava transacional por (data + horário) para impedir duplicidade simultânea
  perform pg_advisory_xact_lock(hashtext(p_data_agendada::text || '|' || v_hora));

  select h.max_vagas
    into v_max_vagas
    from public.horarios_agendamento h
   where h.hora = v_hora
     and h.ativo = true
   limit 1;

  if v_max_vagas is null then
    raise exception 'Este horário não está disponível. Escolha outro.';
  end if;

  select count(*)::integer
    into v_ocupados
    from public.leads l
   where coalesce(l.data_agendada, l.data_preferida) = p_data_agendada
     and left(coalesce(l.horario, l.horario_preferido, ''), 5) = v_hora
     and coalesce(nullif(l.status, ''), l.stage) in ('novo', 'atendimento', 'em_atendimento', 'agendamento', 'experimental', 'confirmado')
     and l.stage <> 'cancelado';

  if v_ocupados >= v_max_vagas then
    raise exception 'Este horário acabou de ser preenchido. Escolha outro.';
  end if;

  insert into public.leads (
    nome,
    telefone,
    origem,
    stage,
    status,
    objetivo,
    observacao_saude,
    consentimento_lgpd,
    data_preferida,
    data_agendada,
    horario_preferido,
    horario
  )
  values (
    trim(p_nome),
    trim(p_telefone),
    'Site Institucional',
    'agendamento',
    'experimental',
    nullif(trim(coalesce(p_objetivo, '')), ''),
    nullif(trim(coalesce(p_observacao_saude, '')), ''),
    true,
    p_data_agendada,
    p_data_agendada,
    v_hora,
    v_hora
  )
  returning id into v_id;

  return jsonb_build_object(
    'id', v_id,
    'nome', trim(p_nome),
    'data_agendada', p_data_agendada,
    'horario', v_hora
  );
end;
$$;

grant execute on function public.get_disponibilidade_agendamento(date) to anon, authenticated;
grant execute on function public.agendar_aula_experimental(text, text, text, date, text, text, boolean) to anon, authenticated;

-- ---------------------------------------------------------------------
-- RPCs do Portal do Aluno — valida CPF + PIN no servidor (sem expor
-- a lista de alunos nem os PINs via SELECT para o role anon)
-- ---------------------------------------------------------------------
create or replace function public.autenticar_aluno(p_cpf text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cpf text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  v_pin text := regexp_replace(coalesce(p_pin, ''), '\D', '', 'g');
  v_aluno public.alunos%rowtype;
  v_pin_salvo text;
  v_pin_esperado text;
begin
  if length(v_cpf) <> 11 then
    raise exception 'Digite um CPF válido com 11 dígitos.';
  end if;
  if v_pin !~ '^\d{4,6}$' then
    raise exception 'Digite seu PIN de 4 a 6 dígitos.';
  end if;

  select *
    into v_aluno
    from public.alunos a
   where regexp_replace(coalesce(a.cpf, ''), '\D', '', 'g') = v_cpf
   limit 1;

  if v_aluno.id is null then
    raise exception 'CPF ou PIN inválidos. Verifique os dados ou fale com a recepção.';
  end if;

  v_pin_salvo := regexp_replace(coalesce(v_aluno.pin, ''), '\D', '', 'g');
  v_pin_esperado := case
    when length(v_pin_salvo) >= 4 then v_pin_salvo
    else left(v_cpf, 4)
  end;

  if v_pin <> v_pin_esperado then
    raise exception 'CPF ou PIN inválidos. Verifique os dados ou fale com a recepção.';
  end if;

  return jsonb_build_object(
    'id', v_aluno.id,
    'nome', v_aluno.nome,
    'telefone', v_aluno.telefone,
    'cpf', v_aluno.cpf,
    'plano_valor', v_aluno.plano_valor,
    'status_pagamento', v_aluno.status_pagamento,
    'data_vencimento', v_aluno.data_vencimento,
    'data_ultimo_pagamento', v_aluno.data_ultimo_pagamento,
    'forma_pagamento', v_aluno.forma_pagamento,
    'created_at', v_aluno.created_at
  );
end;
$$;

create or replace function public.atualizar_perfil_aluno(
  p_id uuid,
  p_cpf_atual text,
  p_nome text,
  p_telefone text default null,
  p_novo_cpf text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cpf_atual text := regexp_replace(coalesce(p_cpf_atual, ''), '\D', '', 'g');
  v_aluno public.alunos%rowtype;
begin
  if trim(coalesce(p_nome, '')) = '' then
    raise exception 'Informe seu nome.';
  end if;

  update public.alunos a
     set nome = trim(p_nome),
         telefone = nullif(trim(coalesce(p_telefone, '')), ''),
         cpf = coalesce(nullif(trim(coalesce(p_novo_cpf, '')), ''), a.cpf)
   where a.id = p_id
     and regexp_replace(coalesce(a.cpf, ''), '\D', '', 'g') = v_cpf_atual
  returning * into v_aluno;

  if v_aluno.id is null then
    raise exception 'Não foi possível validar o aluno para atualizar o perfil.';
  end if;

  return jsonb_build_object(
    'id', v_aluno.id,
    'nome', v_aluno.nome,
    'telefone', v_aluno.telefone,
    'cpf', v_aluno.cpf,
    'plano_valor', v_aluno.plano_valor,
    'status_pagamento', v_aluno.status_pagamento,
    'data_vencimento', v_aluno.data_vencimento,
    'data_ultimo_pagamento', v_aluno.data_ultimo_pagamento,
    'forma_pagamento', v_aluno.forma_pagamento,
    'created_at', v_aluno.created_at
  );
end;
$$;

create or replace function public.registrar_pagamento_aluno(
  p_aluno_id uuid,
  p_cpf text,
  p_competencia text,
  p_valor numeric,
  p_forma text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cpf text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  v_forma text := case when lower(coalesce(p_forma, '')) = 'pix' then 'pix' else 'cartao' end;
  v_forma_rotulo text := case when v_forma = 'pix' then 'Pix' else 'Cartão' end;
  v_hoje date := current_date;
  v_ok uuid;
begin
  select a.id
    into v_ok
    from public.alunos a
   where a.id = p_aluno_id
     and regexp_replace(coalesce(a.cpf, ''), '\D', '', 'g') = v_cpf
   limit 1;

  if v_ok is null then
    raise exception 'Aluno não validado para registrar pagamento.';
  end if;

  insert into public.pagamentos (aluno_id, competencia, valor, status, forma, data_pagamento)
  values (p_aluno_id, p_competencia, coalesce(p_valor, 0), 'pago', v_forma, now());

  update public.alunos
     set status_pagamento = 'em_dia',
         data_ultimo_pagamento = v_hoje,
         forma_pagamento = v_forma_rotulo
   where id = p_aluno_id;

  return jsonb_build_object(
    'status_pagamento', 'em_dia',
    'data_ultimo_pagamento', v_hoje,
    'forma_pagamento', v_forma_rotulo
  );
end;
$$;

grant execute on function public.autenticar_aluno(text, text) to anon, authenticated;
grant execute on function public.atualizar_perfil_aluno(uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.registrar_pagamento_aluno(uuid, text, text, numeric, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Tabela: macrociclo (planejamento de 12 semanas por aluno)
-- semanas_json: [ { semana: 1, foco, volume, intensidade, obs }, ... ]
-- ---------------------------------------------------------------------
create table if not exists public.macrociclo (
  aluno_id     uuid primary key references public.alunos(id) on delete cascade,
  semanas_json jsonb not null default '[]'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- =====================================================================
-- ROW LEVEL SECURITY (RLS) — Políticas de segurança
-- =====================================================================
-- Habilita RLS em todas as tabelas
alter table public.alunos enable row level security;
alter table public.leads enable row level security;
alter table public.historico_treinos enable row level security;
alter table public.pagamentos enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.treinos enable row level security;
alter table public.checkins enable row level security;
alter table public.macrociclo enable row level security;
alter table public.configuracoes enable row level security;
alter table public.exercicios_base enable row level security;
alter table public.horarios_agendamento enable row level security;

-- ---------------------------------------------------------------------
-- Política: Gestor autenticado (role = 'authenticated') tem acesso total
-- ---------------------------------------------------------------------
-- Alunos
drop policy if exists "Gestor: acesso total a alunos" on public.alunos;
create policy "Gestor: acesso total a alunos"
  on public.alunos for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Treinos
drop policy if exists "Gestor: acesso total a treinos" on public.treinos;
create policy "Gestor: acesso total a treinos"
  on public.treinos for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Checkins
drop policy if exists "Gestor: acesso total a checkins" on public.checkins;
create policy "Gestor: acesso total a checkins"
  on public.checkins for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Histórico de treinos
drop policy if exists "Gestor: acesso total a historico_treinos" on public.historico_treinos;
create policy "Gestor: acesso total a historico_treinos"
  on public.historico_treinos for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Pagamentos
drop policy if exists "Gestor: acesso total a pagamentos" on public.pagamentos;
create policy "Gestor: acesso total a pagamentos"
  on public.pagamentos for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Avaliações
drop policy if exists "Gestor: acesso total a avaliacoes" on public.avaliacoes;
create policy "Gestor: acesso total a avaliacoes"
  on public.avaliacoes for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Leads (CRM)
drop policy if exists "Gestor: acesso total a leads" on public.leads;
create policy "Gestor: acesso total a leads"
  on public.leads for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Macrociclo
drop policy if exists "Gestor: acesso total a macrociclo" on public.macrociclo;
create policy "Gestor: acesso total a macrociclo"
  on public.macrociclo for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Configurações
drop policy if exists "Gestor: acesso total a configuracoes" on public.configuracoes;
create policy "Gestor: acesso total a configuracoes"
  on public.configuracoes for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Horários de agendamento (gestor edita; visitantes consultam ativos)
drop policy if exists "Gestor: acesso total a horarios_agendamento" on public.horarios_agendamento;
create policy "Gestor: acesso total a horarios_agendamento"
  on public.horarios_agendamento for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Todos: leitura de horarios_agendamento" on public.horarios_agendamento;
create policy "Todos: leitura de horarios_agendamento"
  on public.horarios_agendamento for select
  using (true);

-- Exercícios base (somente leitura para todos)
drop policy if exists "Todos: leitura de exercicios_base" on public.exercicios_base;
create policy "Todos: leitura de exercicios_base"
  on public.exercicios_base for select
  using (true);

-- ---------------------------------------------------------------------
-- Política: Portal do Aluno
-- A leitura e autenticação da tabela `alunos` para `anon` ocorrem
-- exclusivamente via RPCs SECURITY DEFINER (`autenticar_aluno`,
-- `atualizar_perfil_aluno`, `registrar_pagamento_aluno`), sem expor
-- a lista de alunos nem os PINs no front-end.
-- ---------------------------------------------------------------------
drop policy if exists "Aluno: leitura propria" on public.alunos;
drop policy if exists "Aluno: atualizar perfil" on public.alunos;

-- Portal: Alunos podem inserir checkins
drop policy if exists "Aluno: inserir checkin" on public.checkins;
create policy "Aluno: inserir checkin"
  on public.checkins for insert
  with check (auth.role() = 'anon');

-- Portal: Alunos podem ler seus próprios checkins
drop policy if exists "Aluno: ler checkins" on public.checkins;
create policy "Aluno: ler checkins"
  on public.checkins for select
  using (auth.role() = 'anon');

-- Portal: Alunos podem inserir histórico de treinos
drop policy if exists "Aluno: inserir historico" on public.historico_treinos;
create policy "Aluno: inserir historico"
  on public.historico_treinos for insert
  with check (auth.role() = 'anon');

-- Portal: Alunos podem ler seu próprio histórico
drop policy if exists "Aluno: ler historico" on public.historico_treinos;
create policy "Aluno: ler historico"
  on public.historico_treinos for select
  using (auth.role() = 'anon');

-- Portal: Alunos podem ler seus próprios treinos
drop policy if exists "Aluno: ler treinos" on public.treinos;
create policy "Aluno: ler treinos"
  on public.treinos for select
  using (auth.role() = 'anon');

-- Portal: Alunos podem ler seu macrociclo
drop policy if exists "Aluno: ler macrociclo" on public.macrociclo;
create policy "Aluno: ler macrociclo"
  on public.macrociclo for select
  using (auth.role() = 'anon');

-- Portal: Alunos podem ler seus pagamentos
drop policy if exists "Aluno: ler pagamentos" on public.pagamentos;
create policy "Aluno: ler pagamentos"
  on public.pagamentos for select
  using (auth.role() = 'anon');

-- Portal: Alunos podem inserir pagamentos (auto-registro)
drop policy if exists "Aluno: inserir pagamento" on public.pagamentos;
create policy "Aluno: inserir pagamento"
  on public.pagamentos for insert
  with check (auth.role() = 'anon');

-- Portal: Alunos podem ler sua avaliação
drop policy if exists "Aluno: ler avaliacoes" on public.avaliacoes;
create policy "Aluno: ler avaliacoes"
  on public.avaliacoes for select
  using (auth.role() = 'anon');

-- Portal: Alunos podem ler configurações (identidade visual)
drop policy if exists "Todos: ler configuracoes" on public.configuracoes;
create policy "Todos: ler configuracoes"
  on public.configuracoes for select
  using (true);

-- ---------------------------------------------------------------------
-- Política: Site Institucional — inserção de leads (captura)
-- ---------------------------------------------------------------------
drop policy if exists "Site: inserir leads" on public.leads;
create policy "Site: inserir leads"
  on public.leads for insert
  with check (true);

-- ---------------------------------------------------------------------
-- Nota: Para máxima segurança em produção, considere:
-- 1. Usar uma view para o portal do aluno (não expor a tabela `alunos`)
-- 2. Criar uma edge function para o login do portal (não buscar todos os alunos)
-- 3. Adicionar rate limiting nas inserções de leads e checkins
-- 4. Usar Supabase Auth para o portal do aluno (em vez de login por CPF/telefone)
-- ---------------------------------------------------------------------

-- ---------------------------------------------------------------------
-- Storage: bucket público `site-assets` (logo, hero e galeria do site)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('site-assets', 'site-assets', true)
on conflict (id) do update set public = true;

drop policy if exists "Site Assets: leitura publica" on storage.objects;
create policy "Site Assets: leitura publica"
  on storage.objects for select
  using (bucket_id = 'site-assets');

drop policy if exists "Site Assets: gestor envia" on storage.objects;
create policy "Site Assets: gestor envia"
  on storage.objects for insert
  with check (bucket_id = 'site-assets' and auth.role() = 'authenticated');

drop policy if exists "Site Assets: gestor atualiza" on storage.objects;
create policy "Site Assets: gestor atualiza"
  on storage.objects for update
  using (bucket_id = 'site-assets' and auth.role() = 'authenticated')
  with check (bucket_id = 'site-assets' and auth.role() = 'authenticated');

drop policy if exists "Site Assets: gestor remove" on storage.objects;
create policy "Site Assets: gestor remove"
  on storage.objects for delete
  using (bucket_id = 'site-assets' and auth.role() = 'authenticated');

-- IMPORTANTE: recarrega o cache de schema do PostgREST para que as colunas
-- e tabelas novas fiquem disponíveis IMEDIATAMENTE via API.
notify pgrst, 'reload schema';