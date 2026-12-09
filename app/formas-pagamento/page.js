'use client';
import CrudPage from '@/components/CrudPage';

export default function Page() {
  return (
    <CrudPage
      title="Formas de pagamento"
      singular="forma de pagamento"
      table="edu_formas_pagamento"
      fields={[{ name: 'nome', label: 'Nome', required: true }]}
      columns={[{ label: 'Nome', field: 'nome' }]}
      searchKeys={['nome']}
    />
  );
}
