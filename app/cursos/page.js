'use client';
import { useState } from 'react';
import Link from 'next/link';
import CrudPage from '@/components/CrudPage';
import CursoForm from '@/components/CursoForm';
import Modal from '@/components/Modal';
import RealizacaoCurso from '@/components/RealizacaoCurso';
import { CheckIcon } from '@/components/Icons';
import { cursoFields } from '@/lib/cursoFields';
import { formatDate, formatMoney } from '@/lib/format';
import { usePerfil } from '@/components/Perfil';

export default function CursosPage() {
  const [realizacao, setRealizacao] = useState(null); // { curso, recarregar }
  const { pode } = usePerfil();
  const podeEditar = pode('cursos', 'editar');

  return (
    <>
      <CrudPage
        title="Cursos"
        singular="curso"
        table="edu_cursos"
        select="*, tipo:edu_tipos_curso(nome), inscricoes:edu_inscricoes(count)"
        orderBy={{ column: 'data_inicio', ascending: false }}
        fields={cursoFields}
        FormComponent={CursoForm}
        tela="cursos"
        rowActions={podeEditar ? (row, recarregar) => (
          <button
            className="icon-btn icon-btn-positive"
            title="Realização do curso: confirmar quem participou"
            onClick={() => setRealizacao({ curso: row, recarregar })}
          >
            <CheckIcon />
          </button>
        ) : null}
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
          {
            label: 'Realização',
            render: (r) =>
              r.realizacao_confirmada_em ? (
                <span
                  className="badge badge-green"
                  title={`Confirmada em ${new Date(r.realizacao_confirmada_em).toLocaleDateString('pt-BR')}`}
                >
                  Confirmada
                </span>
              ) : (
                <span className="subtitle" style={{ margin: 0 }}>—</span>
              ),
          },
        ]}
        searchKeys={['nome', 'local', 'tipo.nome']}
        filters={[{ name: 'tipo_curso_id', label: 'Tipo', options: { table: 'edu_tipos_curso' } }]}
      />

      {realizacao && (
        <Modal title="Realização do curso" onClose={() => setRealizacao(null)}>
          <RealizacaoCurso
            curso={realizacao.curso}
            onCancel={() => setRealizacao(null)}
            onSaved={() => {
              realizacao.recarregar();
              setRealizacao(null);
            }}
          />
        </Modal>
      )}
    </>
  );
}
