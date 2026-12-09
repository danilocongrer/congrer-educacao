-- Congrer Educação — estrutura inicial
-- Todas as tabelas usam o prefixo edu_ para não se misturar com outros sistemas
-- que compartilhem o mesmo projeto Supabase.

create table if not exists public.edu_tipos_curso (
  id bigint generated always as identity primary key,
  nome text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.edu_cursos (
  id bigint generated always as identity primary key,
  nome text not null,
  data_inicio date,
  data_fim date,
  local text,
  tipo_curso_id bigint references public.edu_tipos_curso(id) on delete restrict,
  valor numeric(12,2) not null default 0,          -- valor padrão da inscrição
  created_at timestamptz not null default now(),
  constraint edu_cursos_datas check (data_fim is null or data_inicio is null or data_fim >= data_inicio)
);

create table if not exists public.edu_tipos_custo (
  id bigint generated always as identity primary key,
  nome text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.edu_custos (
  id bigint generated always as identity primary key,
  curso_id bigint not null references public.edu_cursos(id) on delete cascade,
  tipo_custo_id bigint not null references public.edu_tipos_custo(id) on delete restrict,
  valor numeric(12,2) not null check (valor >= 0),
  data date,
  descricao text,
  created_at timestamptz not null default now()
);

create table if not exists public.edu_alunos (
  id bigint generated always as identity primary key,
  nome text not null,
  telefone text,
  profissao text,
  empresa text,
  email text,
  created_at timestamptz not null default now()
);

create table if not exists public.edu_formas_pagamento (
  id bigint generated always as identity primary key,
  nome text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.edu_inscricoes (
  id bigint generated always as identity primary key,
  curso_id bigint not null references public.edu_cursos(id) on delete cascade,
  aluno_id bigint not null references public.edu_alunos(id) on delete restrict,
  forma_pagamento_id bigint references public.edu_formas_pagamento(id) on delete restrict,
  valor numeric(12,2) not null check (valor >= 0),
  status text not null default 'pendente' check (status in ('pendente', 'pago')),
  data_inscricao date not null default current_date,
  created_at timestamptz not null default now(),
  constraint edu_inscricoes_unica unique (curso_id, aluno_id)
);

create index if not exists edu_custos_curso_idx on public.edu_custos(curso_id);
create index if not exists edu_custos_tipo_idx on public.edu_custos(tipo_custo_id);
create index if not exists edu_cursos_tipo_idx on public.edu_cursos(tipo_curso_id);
create index if not exists edu_inscricoes_forma_idx on public.edu_inscricoes(forma_pagamento_id);
create index if not exists edu_inscricoes_curso_idx on public.edu_inscricoes(curso_id);
create index if not exists edu_inscricoes_aluno_idx on public.edu_inscricoes(aluno_id);
create index if not exists edu_alunos_nome_idx on public.edu_alunos(lower(nome));

-- Segurança: só usuários logados acessam, e todos têm acesso total.
alter table public.edu_tipos_curso enable row level security;
alter table public.edu_cursos enable row level security;
alter table public.edu_tipos_custo enable row level security;
alter table public.edu_custos enable row level security;
alter table public.edu_alunos enable row level security;
alter table public.edu_formas_pagamento enable row level security;
alter table public.edu_inscricoes enable row level security;

create policy "acesso_autenticado" on public.edu_tipos_curso for all to authenticated using (true) with check (true);
create policy "acesso_autenticado" on public.edu_cursos for all to authenticated using (true) with check (true);
create policy "acesso_autenticado" on public.edu_tipos_custo for all to authenticated using (true) with check (true);
create policy "acesso_autenticado" on public.edu_custos for all to authenticated using (true) with check (true);
create policy "acesso_autenticado" on public.edu_alunos for all to authenticated using (true) with check (true);
create policy "acesso_autenticado" on public.edu_formas_pagamento for all to authenticated using (true) with check (true);
create policy "acesso_autenticado" on public.edu_inscricoes for all to authenticated using (true) with check (true);

-- Dados iniciais
insert into public.edu_tipos_curso (nome) values ('Avulso'), ('In company')
  on conflict (nome) do nothing;

insert into public.edu_tipos_custo (nome) values
  ('Aluguel do espaço'), ('Certificados'), ('Apostilas'), ('Crachás'),
  ('Coffee break'), ('Alimentação'), ('Deslocamento')
  on conflict (nome) do nothing;

insert into public.edu_formas_pagamento (nome) values ('Pix'), ('Boleto'), ('Kiwify')
  on conflict (nome) do nothing;
