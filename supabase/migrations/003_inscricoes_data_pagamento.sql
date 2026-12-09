-- Data em que a inscrição foi paga (usada no relatório de faturamento por mês).
alter table public.edu_inscricoes add column if not exists data_pagamento date;
update public.edu_inscricoes set data_pagamento = data_inscricao where status = 'pago' and data_pagamento is null;
