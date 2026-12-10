'use client';
import CrudPage from '@/components/CrudPage';

export default function VendedoresPage() {
  return (
    <CrudPage
      tela="configuracoes"
      title="Vendedores"
      singular="vendedor"
      table="edu_vendedores"
      select="*, usuario:edu_usuarios(email)"
      fields={[
        { name: 'nome', label: 'Nome', required: true, wide: true },
        { name: 'email', label: 'E-mail', type: 'email' },
        { name: 'telefone', label: 'Telefone', type: 'tel' },
        { name: 'ativo', label: 'Ativo (aparece nas novas inscrições)', type: 'checkbox' },
      ]}
      columns={[
        { label: 'Nome', field: 'nome' },
        { label: 'E-mail', field: 'email' },
        { label: 'Telefone', field: 'telefone' },
        {
          label: 'Usuário do sistema',
          render: (r) => (r.usuario_id ? <span className="badge badge-green">Tem acesso</span> : '—'),
        },
        {
          label: 'Situação',
          render: (r) =>
            r.ativo ? <span className="badge badge-green">Ativo</span> : <span className="badge badge-red">Inativo</span>,
        },
      ]}
      newDefaults={{ ativo: true }}
      searchKeys={['nome', 'email', 'telefone']}
    />
  );
}
