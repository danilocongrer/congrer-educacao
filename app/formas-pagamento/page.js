'use client';
import CrudPage from '@/components/CrudPage';
import { descreverTaxa, formatMoney, taxaDe } from '@/lib/format';

export default function Page() {
  return (
    <CrudPage
      tela="configuracoes"
      title="Formas de pagamento"
      singular="forma de pagamento"
      table="edu_formas_pagamento"
      fields={[
        { name: 'nome', label: 'Nome', required: true, wide: true },
        { name: 'taxa_percentual', label: 'Taxa em percentual (%)', type: 'percent', zeroIfEmpty: true },
        { name: 'taxa_fixa', label: 'Taxa em valor por inscrição (R$)', type: 'money', zeroIfEmpty: true },
      ]}
      newDefaults={{ taxa_percentual: 0, taxa_fixa: 0 }}
      columns={[
        { label: 'Nome', field: 'nome' },
        { label: 'Taxa', render: (r) => descreverTaxa(r) },
        { label: 'Taxa numa venda de R$ 100', className: 'num', render: (r) => formatMoney(taxaDe(100, r)) },
      ]}
      searchKeys={['nome']}
    />
  );
}
