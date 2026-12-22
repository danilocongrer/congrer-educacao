# Congrer Educação — Gestão de Turmas

Sistema para gerenciar cursos, inscrições, alunos e custos da Congrer.

- **Front-end:** Next.js (app router), hospedado na Vercel (projeto `congrer-educacao`).
- **Banco e login:** Neon (projeto `congrer`, região São Paulo), com Neon Auth para o login e Data API para as consultas.
- **Estrutura do banco:** `neon/migrations/001_estrutura.sql` (tabelas com prefixo `edu_`, acesso controlado por RLS conforme as permissões de cada usuário). A pasta `supabase/` guarda o histórico de antes da mudança para a Neon.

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

Copie `.env.example` para `.env.local`, preencha com os endereços do projeto na Neon e rode:

```bash
npm install
npm run dev
```

Novos usuários são criados na tela Configurações → Usuários. Para usar o sistema em outro endereço, inclua-o nos domínios confiáveis da Neon Auth.
