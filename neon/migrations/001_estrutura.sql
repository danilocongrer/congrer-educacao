-- Congrer Educação na Neon: estrutura completa (equivale às migrações 001 a 006 do Supabase).
-- Pré-requisitos: Neon Auth e Data API ativados na branch (criam os schemas neon_auth e auth
-- e o papel "authenticated").

-- ---------- Tabelas ----------
create table public.edu_tipos_curso (
  id bigint generated always as identity primary key,
  nome text not null unique,
  created_at timestamptz not null default now()
);

create table public.edu_tipos_custo (
  id bigint generated always as identity primary key,
  nome text not null unique,
  created_at timestamptz not null default now(),
  exibir_no_curso boolean not null default false
);

create table public.edu_formas_pagamento (
  id bigint generated always as identity primary key,
  nome text not null unique,
  created_at timestamptz not null default now(),
  taxa_percentual numeric(6,3) not null default 0 check (taxa_percentual >= 0 and taxa_percentual <= 100),
  taxa_fixa numeric(12,2) not null default 0 check (taxa_fixa >= 0)
);

-- O login fica em neon_auth."user"; aqui ficam o perfil e as permissões.
create table public.edu_usuarios (
  id uuid primary key references neon_auth."user"(id) on delete cascade,
  nome text not null,
  email text not null,
  tipo text not null default 'vendedor' check (tipo in ('administrador','vendedor')),
  ativo boolean not null default true,
  permissoes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.edu_vendedores (
  id bigint generated always as identity primary key,
  nome text not null,
  email text,
  telefone text,
  ativo boolean not null default true,
  usuario_id uuid unique references public.edu_usuarios(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.edu_cursos (
  id bigint generated always as identity primary key,
  nome text not null,
  data_inicio date,
  data_fim date,
  local text,
  tipo_curso_id bigint references public.edu_tipos_curso(id) on delete restrict,
  valor numeric(12,2) not null default 0,          -- valor padrão da inscrição
  created_at timestamptz not null default now(),
  realizacao_confirmada_em timestamptz,
  constraint edu_cursos_datas check (data_fim is null or data_inicio is null or data_fim >= data_inicio)
);

create table public.edu_alunos (
  id bigint generated always as identity primary key,
  nome text not null,
  telefone text,
  profissao text,
  empresa text,
  email text,
  created_at timestamptz not null default now()
);

create table public.edu_custos (
  id bigint generated always as identity primary key,
  curso_id bigint not null references public.edu_cursos(id) on delete cascade,
  tipo_custo_id bigint not null references public.edu_tipos_custo(id) on delete restrict,
  valor numeric(12,2) not null check (valor >= 0),
  data date,
  descricao text,
  created_at timestamptz not null default now()
);

create table public.edu_inscricoes (
  id bigint generated always as identity primary key,
  curso_id bigint not null references public.edu_cursos(id) on delete cascade,
  aluno_id bigint not null references public.edu_alunos(id) on delete restrict,
  forma_pagamento_id bigint references public.edu_formas_pagamento(id) on delete restrict,
  valor numeric(12,2) not null check (valor >= 0),
  status text not null default 'pendente' check (status in ('pendente', 'pago')),
  data_inscricao date not null default current_date,
  created_at timestamptz not null default now(),
  data_pagamento date,
  compareceu boolean,
  vendedor_id bigint references public.edu_vendedores(id) on delete restrict,
  constraint edu_inscricoes_unica unique (curso_id, aluno_id)
);
comment on column public.edu_inscricoes.compareceu is 'Realizou o curso? null = ainda não confirmado';

create table public.edu_log (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  usuario_id uuid,
  usuario_nome text not null,
  acao text not null check (acao in ('cadastro','alteracao','exclusao')),
  tabela text not null,
  registro_id text,
  objeto text,
  antes jsonb,
  depois jsonb
);

create index edu_custos_curso_idx on public.edu_custos(curso_id);
create index edu_custos_tipo_idx on public.edu_custos(tipo_custo_id);
create index edu_cursos_tipo_idx on public.edu_cursos(tipo_curso_id);
create index edu_inscricoes_forma_idx on public.edu_inscricoes(forma_pagamento_id);
create index edu_inscricoes_curso_idx on public.edu_inscricoes(curso_id);
create index edu_inscricoes_aluno_idx on public.edu_inscricoes(aluno_id);
create index edu_inscricoes_vendedor_idx on public.edu_inscricoes(vendedor_id);
create index edu_alunos_nome_idx on public.edu_alunos(lower(nome));
create index edu_log_criado_idx on public.edu_log(criado_em desc);

-- ---------- Funções de permissão ----------
create or replace function public.edu_eh_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from edu_usuarios where id = auth.uid() and tipo = 'administrador' and ativo);
$$;

create or replace function public.edu_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from edu_usuarios where id = auth.uid() and ativo);
$$;

-- nivel: 'ver' ou 'editar'. Permissões gravadas: 'nenhum' | 'ver' | 'editar'.
create or replace function public.edu_pode(tela text, nivel text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case
      when u.tipo = 'administrador' then true
      when nivel = 'ver' then coalesce(u.permissoes->>tela, 'nenhum') in ('ver','editar')
      else coalesce(u.permissoes->>tela, 'nenhum') = 'editar'
    end
    from edu_usuarios u where u.id = auth.uid() and u.ativo
  ), false);
$$;

-- ---------- RLS ----------
alter table public.edu_tipos_curso enable row level security;
alter table public.edu_tipos_custo enable row level security;
alter table public.edu_formas_pagamento enable row level security;
alter table public.edu_cursos enable row level security;
alter table public.edu_alunos enable row level security;
alter table public.edu_custos enable row level security;
alter table public.edu_inscricoes enable row level security;
alter table public.edu_vendedores enable row level security;
alter table public.edu_usuarios enable row level security;
alter table public.edu_log enable row level security;

-- Leitura: qualquer usuário ativo (as telas controlam o que aparece). Escrita: conforme a permissão.
create policy ler on public.edu_tipos_curso for select to authenticated using (edu_ativo());
create policy ler on public.edu_tipos_custo for select to authenticated using (edu_ativo());
create policy ler on public.edu_formas_pagamento for select to authenticated using (edu_ativo());
create policy ler on public.edu_cursos for select to authenticated using (edu_ativo());
create policy ler on public.edu_alunos for select to authenticated using (edu_ativo());
create policy ler on public.edu_custos for select to authenticated using (edu_ativo());
create policy ler on public.edu_inscricoes for select to authenticated using (edu_ativo());
create policy ler on public.edu_vendedores for select to authenticated using (edu_ativo());
create policy inserir on public.edu_tipos_curso for insert to authenticated with check (edu_pode('configuracoes','editar'));
create policy alterar on public.edu_tipos_curso for update to authenticated using (edu_pode('configuracoes','editar')) with check (edu_pode('configuracoes','editar'));
create policy excluir on public.edu_tipos_curso for delete to authenticated using (edu_pode('configuracoes','editar'));
create policy inserir on public.edu_tipos_custo for insert to authenticated with check (edu_pode('configuracoes','editar'));
create policy alterar on public.edu_tipos_custo for update to authenticated using (edu_pode('configuracoes','editar')) with check (edu_pode('configuracoes','editar'));
create policy excluir on public.edu_tipos_custo for delete to authenticated using (edu_pode('configuracoes','editar'));
create policy inserir on public.edu_formas_pagamento for insert to authenticated with check (edu_pode('configuracoes','editar'));
create policy alterar on public.edu_formas_pagamento for update to authenticated using (edu_pode('configuracoes','editar')) with check (edu_pode('configuracoes','editar'));
create policy excluir on public.edu_formas_pagamento for delete to authenticated using (edu_pode('configuracoes','editar'));
create policy inserir on public.edu_vendedores for insert to authenticated with check (edu_pode('configuracoes','editar'));
create policy alterar on public.edu_vendedores for update to authenticated using (edu_pode('configuracoes','editar')) with check (edu_pode('configuracoes','editar'));
create policy excluir on public.edu_vendedores for delete to authenticated using (edu_pode('configuracoes','editar'));
create policy inserir on public.edu_cursos for insert to authenticated with check (edu_pode('cursos','editar'));
create policy alterar on public.edu_cursos for update to authenticated using (edu_pode('cursos','editar')) with check (edu_pode('cursos','editar'));
create policy excluir on public.edu_cursos for delete to authenticated using (edu_pode('cursos','editar'));
create policy inserir on public.edu_alunos for insert to authenticated with check (edu_pode('alunos','editar') or edu_pode('inscricoes','editar'));
create policy alterar on public.edu_alunos for update to authenticated using (edu_pode('alunos','editar') or edu_pode('inscricoes','editar')) with check (edu_pode('alunos','editar') or edu_pode('inscricoes','editar'));
create policy excluir on public.edu_alunos for delete to authenticated using (edu_pode('alunos','editar'));
create policy inserir on public.edu_custos for insert to authenticated with check (edu_pode('custos','editar') or edu_pode('cursos','editar'));
create policy alterar on public.edu_custos for update to authenticated using (edu_pode('custos','editar') or edu_pode('cursos','editar')) with check (edu_pode('custos','editar') or edu_pode('cursos','editar'));
create policy excluir on public.edu_custos for delete to authenticated using (edu_pode('custos','editar') or edu_pode('cursos','editar'));
create policy inserir on public.edu_inscricoes for insert to authenticated with check (edu_pode('inscricoes','editar'));
create policy alterar on public.edu_inscricoes for update to authenticated using (edu_pode('inscricoes','editar') or edu_pode('cursos','editar')) with check (edu_pode('inscricoes','editar') or edu_pode('cursos','editar'));
create policy excluir on public.edu_inscricoes for delete to authenticated using (edu_pode('inscricoes','editar'));
create policy ler on public.edu_usuarios for select to authenticated using (id = auth.uid() or edu_eh_admin());
create policy inserir on public.edu_usuarios for insert to authenticated with check (edu_eh_admin());
create policy alterar on public.edu_usuarios for update to authenticated using (edu_eh_admin()) with check (edu_eh_admin());
create policy ler on public.edu_log for select to authenticated using (edu_eh_admin());

-- ---------- Acesso da Data API ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.edu_tipos_curso, public.edu_tipos_custo, public.edu_formas_pagamento, public.edu_cursos, public.edu_alunos, public.edu_custos, public.edu_inscricoes, public.edu_vendedores
  to authenticated;
grant select, insert, update on public.edu_usuarios to authenticated;
grant select on public.edu_log to authenticated;

-- ---------- Usuário vendedor ganha cadastro de vendedor ----------
create or replace function public.edu_criar_vendedor_do_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.tipo = 'vendedor' and not exists (select 1 from edu_vendedores where usuario_id = new.id) then
    insert into edu_vendedores (nome, email, usuario_id) values (new.nome, new.email, new.id);
  end if;
  return new;
end $$;
create trigger edu_usuarios_vendedor after insert or update of tipo on public.edu_usuarios
  for each row execute function public.edu_criar_vendedor_do_usuario();

-- ---------- O login acompanha o perfil: tipo vira papel, e desativado não entra ----------
create or replace function public.edu_sync_login() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update neon_auth."user"
     set role = case when new.tipo = 'administrador' and new.ativo then 'admin' else 'user' end,
         banned = not new.ativo,
         "banReason" = null,
         "banExpires" = null,
         "updatedAt" = now()
   where id = new.id;
  if not new.ativo then
    delete from neon_auth.session where "userId" = new.id;
  end if;
  return new;
end $$;
create trigger edu_usuarios_login after insert or update of ativo, tipo on public.edu_usuarios
  for each row execute function public.edu_sync_login();

-- ---------- Log do sistema ----------
create or replace function public.edu_registrar_log() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r jsonb; v_acao text; v_obj text; v_nome text;
begin
  if tg_op = 'UPDATE' and to_jsonb(new) = to_jsonb(old) then return new; end if;
  r := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_acao := case tg_op when 'INSERT' then 'cadastro' when 'UPDATE' then 'alteracao' else 'exclusao' end;

  v_obj := case tg_table_name
    when 'edu_cursos' then 'o curso "' || (r->>'nome') || '"'
    when 'edu_alunos' then 'o aluno "' || (r->>'nome') || '"'
    when 'edu_tipos_curso' then 'o tipo de curso "' || (r->>'nome') || '"'
    when 'edu_tipos_custo' then 'o tipo de custo "' || (r->>'nome') || '"'
    when 'edu_formas_pagamento' then 'a forma de pagamento "' || (r->>'nome') || '"'
    when 'edu_vendedores' then 'o vendedor "' || (r->>'nome') || '"'
    when 'edu_usuarios' then 'o usuário "' || (r->>'nome') || '" (' || (r->>'email') || ')'
    when 'edu_inscricoes' then 'a inscrição de "' ||
        coalesce((select nome from edu_alunos where id = (r->>'aluno_id')::bigint), 'aluno #' || (r->>'aluno_id')) ||
        '" no curso "' ||
        coalesce((select nome from edu_cursos where id = (r->>'curso_id')::bigint), '#' || (r->>'curso_id')) || '"'
    when 'edu_custos' then 'o custo "' ||
        coalesce((select nome from edu_tipos_custo where id = (r->>'tipo_custo_id')::bigint), 'tipo #' || (r->>'tipo_custo_id')) ||
        '" de R$ ' || replace(to_char((r->>'valor')::numeric, 'FM999999990.00'), '.', ',') ||
        ' do curso "' ||
        coalesce((select nome from edu_cursos where id = (r->>'curso_id')::bigint), '#' || (r->>'curso_id')) || '"'
    else tg_table_name || ' #' || (r->>'id')
  end;

  v_nome := coalesce((select nome from edu_usuarios where id = auth.uid()),
                     nullif(auth.jwt()->>'email', ''), 'Sistema');

  insert into edu_log (usuario_id, usuario_nome, acao, tabela, registro_id, objeto, antes, depois)
  values (auth.uid(), v_nome, v_acao, tg_table_name, r->>'id', v_obj,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return case when tg_op = 'DELETE' then old else new end;
end $$;

create trigger edu_log_tipos_curso after insert or update or delete on public.edu_tipos_curso for each row execute function public.edu_registrar_log();
create trigger edu_log_tipos_custo after insert or update or delete on public.edu_tipos_custo for each row execute function public.edu_registrar_log();
create trigger edu_log_formas_pagamento after insert or update or delete on public.edu_formas_pagamento for each row execute function public.edu_registrar_log();
create trigger edu_log_cursos after insert or update or delete on public.edu_cursos for each row execute function public.edu_registrar_log();
create trigger edu_log_alunos after insert or update or delete on public.edu_alunos for each row execute function public.edu_registrar_log();
create trigger edu_log_custos after insert or update or delete on public.edu_custos for each row execute function public.edu_registrar_log();
create trigger edu_log_inscricoes after insert or update or delete on public.edu_inscricoes for each row execute function public.edu_registrar_log();
create trigger edu_log_vendedores after insert or update or delete on public.edu_vendedores for each row execute function public.edu_registrar_log();
create trigger edu_log_usuarios after insert or update or delete on public.edu_usuarios for each row execute function public.edu_registrar_log();

-- A senha é trocada pelo serviço de login, fora do banco: o sistema registra a troca por aqui.
create or replace function public.edu_registrar_senha(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not edu_eh_admin() then raise exception 'Apenas administradores podem definir senhas.'; end if;
  insert into edu_log (usuario_id, usuario_nome, acao, tabela, registro_id, objeto)
  select auth.uid(), coalesce((select nome from edu_usuarios where id = auth.uid()), 'Sistema'),
         'alteracao', 'edu_usuarios_senha', p_id::text,
         'a senha do usuário "' || nome || '"' from edu_usuarios where id = p_id;
end $$;

-- ---------- Quem pode executar as funções ----------
revoke execute on all functions in schema public from public;
grant execute on function public.edu_eh_admin(), public.edu_ativo(), public.edu_pode(text, text),
  public.edu_registrar_senha(uuid) to authenticated;
