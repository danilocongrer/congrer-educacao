'use client';
import Link from 'next/link';
import CrudPage from '@/components/CrudPage';
import CursoForm from '@/components/CursoForm';
import { cursoFields } from '@/lib/cursoFields';
import { formatDate, formatMoney } from '@/lib/format';

export default function CursosPage() {
  return (
    <CrudPage
      title="Cursos"
      singular="curso"
      table="edu_cursos"
      select="*, tipo:edu_tipos_curso(nome), inscricoes:edu_inscricoes(count)"
      orderBy={{ column: 'data_inicio', ascending: false }}
      fields={cursoFields}
      FormComponent={CursoForm}
      columns={[
        {
          label: 'Nome',
          render: (r) => (
            <Link className="cell-link" href={`/cursos/${r.id}`}>
              {r.nome}
            </Link>
          ),
        },
        { label: 'Tipo', render: (r) => r.tipo?.nome },
        { label: 'Início', render: (r) => formatDate(r.data_inicio) },
        { label: 'Fim', render: (r) => formatDate(r.data_fim) },
        { label: 'Local', field: 'local' },
        { label: 'Valor', className: 'num', render: (r) => formatMoney(r.valor) },
        { label: 'Inscritos', className: 'num', render: (r) => r.inscricoes?.[0]?.count ?? 0 },
      ]}
      searchKeys={['nome', 'local', 'tipo.nome']}
      filters={[{ name: 'tipo_curso_id', label: 'Tipo', options: { table: 'edu_tipos_curso' } }]}
    />
  );
}
