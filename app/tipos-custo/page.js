'use client';
import CrudPage from '@/components/CrudPage';

export default function Page() {
  return (
    <CrudPage
      tela="configuracoes"
      title="Tipos de custo"
      singular="tipo de custo"
      table="edu_tipos_custo"
      fields={[
        { name: 'nome', label: 'Nome', required: true },
        { name: 'exibir_no_curso', label: 'Aparece na tabela de custos do curso', type: 'checkbox' },
      ]}
      columns={[
        { label: 'Nome', field: 'nome' },
        { label: 'Na tabela do curso', render: (r) => (r.exibir_no_curso ? 'Sim' : '—') },
      ]}
      newDefaults={{ exibir_no_curso: true }}
      searchKeys={['nome']}
    />
  );
}
