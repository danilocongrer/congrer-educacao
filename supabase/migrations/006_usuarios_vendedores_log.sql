-- 006: perfis de usuário (administrador/vendedor), permissões por tela,
-- vendedores nas inscrições e log do sistema.

-- ---------- Tabelas ----------
create table if not exists public.edu_usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text not null,
  tipo text not null default 'vendedor' check (tipo in ('administrador','vendedor')),
  ativo boolean not null default true,
  permissoes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.edu_vendedores (
  id bigint generated always as identity primary key,
  nome text not null,
  email text,
  telefone text,
  ativo boolean not null default true,
  usuario_id uuid unique references public.edu_usuarios(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.edu_inscricoes
  add column if not exists vendedor_id bigint references public.edu_vendedores(id) on delete restrict;
create index if not exists edu_inscricoes_vendedor_idx on public.edu_inscricoes(vendedor_id);

create table if not exists public.edu_log (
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
create index if not exists edu_log_criado_idx on public.edu_log(criado_em desc);

alter table public.edu_usuarios enable row level security;
alter table public.edu_vendedores enable row level security;
alter table public.edu_log enable row level security;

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

-- ---------- RLS: a política antiga deixa de valer; entram políticas por permissão ----------
alter policy acesso_autenticado on public.edu_tipos_curso using (false) with check (false);
alter policy acesso_autenticado on public.edu_tipos_custo using (false) with check (false);
alter policy acesso_autenticado on public.edu_formas_pagamento using (false) with check (false);
alter policy acesso_autenticado on public.edu_cursos using (false) with check (false);
alter policy acesso_autenticado on public.edu_alunos using (false) with check (false);
alter policy acesso_autenticado on public.edu_custos using (false) with check (false);
alter policy acesso_autenticado on public.edu_inscricoes using (false) with check (false);

-- Leitura: qualquer usuário ativo (as telas controlam o que aparece)
create policy ler on public.edu_tipos_curso for select to authenticated using (edu_ativo());
create policy ler on public.edu_tipos_custo for select to authenticated using (edu_ativo());
create policy ler on public.edu_formas_pagamento for select to authenticated using (edu_ativo());
create policy ler on public.edu_cursos for select to authenticated using (edu_ativo());
create policy ler on public.edu_alunos for select to authenticated using (edu_ativo());
create policy ler on public.edu_custos for select to authenticated using (edu_ativo());
create policy ler on public.edu_inscricoes for select to authenticated using (edu_ativo());
create policy ler on public.edu_vendedores for select to authenticated using (edu_ativo());

-- Configurações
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

-- Cursos
create policy inserir on public.edu_cursos for insert to authenticated with check (edu_pode('cursos','editar'));
create policy alterar on public.edu_cursos for update to authenticated using (edu_pode('cursos','editar')) with check (edu_pode('cursos','editar'));
create policy excluir on public.edu_cursos for delete to authenticated using (edu_pode('cursos','editar'));

-- Alunos (quem lança inscrição também pode cadastrar/ajustar aluno)
create policy inserir on public.edu_alunos for insert to authenticated with check (edu_pode('alunos','editar') or edu_pode('inscricoes','editar'));
create policy alterar on public.edu_alunos for update to authenticated using (edu_pode('alunos','editar') or edu_pode('inscricoes','editar')) with check (edu_pode('alunos','editar') or edu_pode('inscricoes','editar'));
create policy excluir on public.edu_alunos for delete to authenticated using (edu_pode('alunos','editar'));

-- Custos (também editáveis pela tela do curso)
create policy inserir on public.edu_custos for insert to authenticated with check (edu_pode('custos','editar') or edu_pode('cursos','editar'));
create policy alterar on public.edu_custos for update to authenticated using (edu_pode('custos','editar') or edu_pode('cursos','editar')) with check (edu_pode('custos','editar') or edu_pode('cursos','editar'));
create policy excluir on public.edu_custos for delete to authenticated using (edu_pode('custos','editar') or edu_pode('cursos','editar'));

-- Inscrições (a realização do curso, feita na tela de cursos, altera inscrições)
create policy inserir on public.edu_inscricoes for insert to authenticated with check (edu_pode('inscricoes','editar'));
create policy alterar on public.edu_inscricoes for update to authenticated using (edu_pode('inscricoes','editar') or edu_pode('cursos','editar')) with check (edu_pode('inscricoes','editar') or edu_pode('cursos','editar'));
create policy excluir on public.edu_inscricoes for delete to authenticated using (edu_pode('inscricoes','editar'));

-- Usuários: cada um lê o próprio perfil; administradores fazem tudo
create policy ler on public.edu_usuarios for select to authenticated using (id = auth.uid() or edu_eh_admin());
create policy inserir on public.edu_usuarios for insert to authenticated with check (edu_eh_admin());
create policy alterar on public.edu_usuarios for update to authenticated using (edu_eh_admin()) with check (edu_eh_admin());

-- Log: só administradores leem; gravação só pelo gatilho
create policy ler on public.edu_log for select to authenticated using (edu_eh_admin());

-- ---------- Usuário desativado não consegue entrar ----------
create or replace function public.edu_sync_bloqueio() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  update auth.users set banned_until = case when new.ativo then null else 'infinity'::timestamptz end
  where id = new.id;
  return new;
end $$;
create trigger edu_usuarios_bloqueio after insert or update of ativo on public.edu_usuarios
  for each row execute function public.edu_sync_bloqueio();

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

-- ---------- RPCs de administração ----------
create or replace function public.edu_criar_usuario(p_email text, p_senha text, p_nome text, p_tipo text, p_permissoes jsonb)
returns uuid language plpgsql security definer set search_path = public, extensions, auth as $$
declare uid uuid := gen_random_uuid(); v_email text := lower(trim(p_email));
begin
  if not edu_eh_admin() then raise exception 'Apenas administradores podem criar usuários.'; end if;
  if coalesce(length(p_senha),0) < 6 then raise exception 'A senha precisa ter pelo menos 6 caracteres.'; end if;
  if p_tipo not in ('administrador','vendedor') then raise exception 'Tipo de usuário inválido.'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then raise exception 'Já existe um usuário com este e-mail.'; end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', v_email,
    crypt(p_senha, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('nome', p_nome), now(), now(),
    '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text,
    jsonb_build_object('sub', uid::text, 'email', v_email, 'email_verified', true), 'email', now(), now(), now());

  insert into edu_usuarios (id, nome, email, tipo, permissoes)
  values (uid, trim(p_nome), v_email, p_tipo, coalesce(p_permissoes, '{}'::jsonb));
  return uid;
end $$;

create or replace function public.edu_definir_senha(p_id uuid, p_senha text)
returns void language plpgsql security definer set search_path = public, extensions, auth as $$
begin
  if not edu_eh_admin() then raise exception 'Apenas administradores podem definir senhas.'; end if;
  if coalesce(length(p_senha),0) < 6 then raise exception 'A senha precisa ter pelo menos 6 caracteres.'; end if;
  update auth.users set encrypted_password = crypt(p_senha, gen_salt('bf')), updated_at = now() where id = p_id;
  insert into edu_log (usuario_id, usuario_nome, acao, tabela, registro_id, objeto)
  select auth.uid(), coalesce((select nome from edu_usuarios where id = auth.uid()), 'Sistema'),
         'alteracao', 'edu_usuarios_senha', p_id::text,
         'a senha do usuário "' || nome || '"' from edu_usuarios where id = p_id;
end $$;

revoke execute on function public.edu_criar_usuario(text,text,text,text,jsonb) from public, anon;
revoke execute on function public.edu_definir_senha(uuid,text) from public, anon;
grant execute on function public.edu_criar_usuario(text,text,text,text,jsonb) to authenticated;
grant execute on function public.edu_definir_senha(uuid,text) to authenticated;
revoke execute on function public.edu_sync_bloqueio() from public, anon, authenticated;
revoke execute on function public.edu_criar_vendedor_do_usuario() from public, anon, authenticated;

-- ---------- Perfis iniciais ----------
insert into public.edu_usuarios (id, nome, email, tipo, permissoes)
select id, 'Danilo', email, 'administrador', '{}'::jsonb from auth.users where email = 'danilo.congrer@gmail.com'
on conflict (id) do nothing;
insert into public.edu_usuarios (id, nome, email, tipo, permissoes)
select id, 'Wesley', email, 'vendedor',
  '{"painel":"nenhum","cursos":"ver","inscricoes":"editar","alunos":"editar","custos":"nenhum","relatorios":"nenhum","configuracoes":"nenhum"}'::jsonb
from auth.users where email = 'wesley.congrer@gmail.com'
on conflict (id) do nothing;
insert into public.edu_vendedores (nome, email, usuario_id)
select 'Danilo', email, id from public.edu_usuarios where email = 'danilo.congrer@gmail.com'
  and not exists (select 1 from public.edu_vendedores v where v.usuario_id = edu_usuarios.id);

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
revoke execute on function public.edu_registrar_log() from public, anon, authenticated;

create trigger edu_log_tipos_curso after insert or update or delete on public.edu_tipos_curso for each row execute function public.edu_registrar_log();
create trigger edu_log_tipos_custo after insert or update or delete on public.edu_tipos_custo for each row execute function public.edu_registrar_log();
create trigger edu_log_formas_pagamento after insert or update or delete on public.edu_formas_pagamento for each row execute function public.edu_registrar_log();
create trigger edu_log_cursos after insert or update or delete on public.edu_cursos for each row execute function public.edu_registrar_log();
create trigger edu_log_alunos after insert or update or delete on public.edu_alunos for each row execute function public.edu_registrar_log();
create trigger edu_log_custos after insert or update or delete on public.edu_custos for each row execute function public.edu_registrar_log();
create trigger edu_log_inscricoes after insert or update or delete on public.edu_inscricoes for each row execute function public.edu_registrar_log();
create trigger edu_log_vendedores after insert or update or delete on public.edu_vendedores for each row execute function public.edu_registrar_log();
create trigger edu_log_usuarios after insert or update or delete on public.edu_usuarios for each row execute function public.edu_registrar_log();

-- Funções de permissão: só para usuários logados (usadas nas políticas RLS)
revoke execute on function public.edu_eh_admin() from public, anon;
revoke execute on function public.edu_ativo() from public, anon;
revoke execute on function public.edu_pode(text, text) from public, anon;
grant execute on function public.edu_eh_admin() to authenticated;
grant execute on function public.edu_ativo() to authenticated;
grant execute on function public.edu_pode(text, text) to authenticated;
