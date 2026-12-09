-- Marca quais tipos de custo aparecem na tabela de custos do formulário do curso.
alter table public.edu_tipos_custo add column if not exists exibir_no_curso boolean not null default false;
update public.edu_tipos_custo set exibir_no_curso = true
 where lower(nome) in ('aluguel do espaço','apostilas','caixa de bombom','certificados','coffee break','descartáveis','equipe de apoio','tráfego pago');
