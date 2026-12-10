'use client';
import CrudPage from '@/components/CrudPage';

export default function Page() {
  return (
    <CrudPage
      tela="configuracoes"
      title="Tipos de curso"
      singular="tipo de curso"
      table="edu_tipos_curso"
      fields={[{ name: 'nome', label: 'Nome', required: true }]}
      columns={[{ label: 'Nome', field: 'nome' }]}
      searchKeys={['nome']}
    />
  );
}
