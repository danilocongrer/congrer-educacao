# Congrer Educação — Gestão de Turmas

Sistema para gerenciar cursos, inscrições, alunos e custos da Congrer.

- **Front-end:** Next.js (app router), hospedado na Vercel (projeto `congrer-educacao`).
- **Banco e login:** Supabase (projeto `congrer-educacao`, região São Paulo).
- **Estrutura do banco:** `supabase/migrations/001_estrutura_inicial.sql` (tabelas com prefixo `edu_`, RLS liberando acesso total a usuários logados).

## Telas

| Tela | O que faz |
| --- | --- |
| Painel | Próximos cursos com inscritos, receita, custos e resultado |
| Cursos | Cadastro de cursos; clique no nome para ver inscrições, custos e resultado do curso |
| Inscrições | Busca o aluno pelo nome ou cadastra um novo no mesmo formulário; valor sugerido do curso e editável para descontos; status pendente/pago |
| Alunos | Cadastro de alunos |
| Custos | Custos por curso e tipo |
| Configurações | Tipos de curso, tipos de custo e formas de pagamento |

## Rodar localmente

```bash
npm install
npm run dev
```

Novos usuários são criados no painel do Supabase em Authentication → Users.
