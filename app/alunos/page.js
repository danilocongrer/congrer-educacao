'use client';
import CrudPage from '@/components/CrudPage';
import { alunoFields } from '@/lib/alunoFields';

export default function AlunosPage() {
  return (
    <CrudPage
      tela="alunos"
      title="Alunos"
      singular="aluno"
      table="edu_alunos"
      fields={alunoFields}
      columns={[
        { label: 'Nome', field: 'nome' },
        { label: 'Telefone', field: 'telefone' },
        { label: 'E-mail', field: 'email' },
        { label: 'Profissão', field: 'profissao' },
        { label: 'Empresa', field: 'empresa' },
      ]}
      searchKeys={['nome', 'empresa', 'telefone', 'email']}
    />
  );
}
