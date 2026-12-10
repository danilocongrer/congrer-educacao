-- Taxas cobradas por forma de pagamento: percentual sobre o valor e/ou valor fixo por inscrição.
alter table public.edu_formas_pagamento
  add column if not exists taxa_percentual numeric(6,3) not null default 0 check (taxa_percentual >= 0 and taxa_percentual <= 100),
  add column if not exists taxa_fixa numeric(12,2) not null default 0 check (taxa_fixa >= 0);
