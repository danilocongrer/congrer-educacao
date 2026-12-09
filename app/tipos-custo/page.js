'use client';
import CrudPage from '@/components/CrudPage';

export default function Page() {
  return (
    <CrudPage
      title="Tipos de custo"
      singular="tipo de custo"
      table="edu_tipos_custo"
      fields={[{ name: 'nome', label: 'Nome', required: true }]}
      columns={[{ label: 'Nome', field: 'nome' }]}
      searchKeys={['nome']}
    />
  );
}
