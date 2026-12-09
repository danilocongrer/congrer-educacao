export const alunoFields = [
  { name: 'nome', label: 'Nome', required: true },
  { name: 'telefone', label: 'Telefone', type: 'tel', placeholder: '(00) 00000-0000' },
  { name: 'email', label: 'E-mail', type: 'email' },
  { name: 'profissao', label: 'Profissão', suggest: { table: 'edu_alunos' } },
  { name: 'empresa', label: 'Empresa', suggest: { table: 'edu_alunos' } },
];
