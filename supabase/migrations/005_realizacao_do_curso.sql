-- Realização do curso: quem de fato participou de cada curso.
alter table public.edu_inscricoes add column if not exists compareceu boolean;
alter table public.edu_cursos add column if not exists realizacao_confirmada_em timestamptz;
comment on column public.edu_inscricoes.compareceu is 'Realizou o curso? null = ainda não confirmado';
