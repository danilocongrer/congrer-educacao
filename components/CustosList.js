'use client';
import { useState } from 'react';
import Link from 'next/link';
import CrudPage from './CrudPage';
import Modal from './Modal';
import CustosLote from './CustosLote';
import { formatDate, formatMoney, today } from '@/lib/format';
import { usePerfil } from './Perfil';

const fields = [
  { name: 'curso_id', label: 'Curso', type: 'select', required: true, options: { table: 'edu_cursos' }, wide: true },
  { name: 'tipo_custo_id', label: 'Tipo do custo', type: 'select', required: true, options: { table: 'edu_tipos_custo' } },
  { name: 'valor', label: 'Valor (R$)', type: 'money', required: true },
  { name: 'data', label: 'Data', type: 'date' },
  { name: 'descricao', label: 'Descrição', wide: true },
];

// Lista de custos. Com cursoId, mostra só os custos daquele curso (usado na tela do curso).
export default function CustosList({ cursoId, onChange }) {
  const [lote, setLote] = useState(false);
  const { pode } = usePerfil();
  const tela = cursoId ? 'cursos' : 'custos';
  const podeEditar = pode(tela, 'editar');
  const [versao, setVersao] = useState(0); // recarrega a lista depois do lançamento em lote
  const columns = [
    ...(cursoId
      ? []
      : [
          {
            label: 'Curso',
            render: (r) => (
              <Link className="cell-link" href={`/cursos/${r.curso_id}`}>
                {r.curso?.nome}
              </Link>
            ),
          },
        ]),
    { label: 'Tipo', render: (r) => r.tipo?.nome },
    { label: 'Descrição', field: 'descricao' },
    { label: 'Data', render: (r) => formatDate(r.data) },
    { label: 'Valor', className: 'num', render: (r) => formatMoney(r.valor) },
  ];

  return (
    <>
      <CrudPage
        key={versao}
        tela={tela}
        headerActions={
          !cursoId && podeEditar && (
            <button type="button" className="btn-secondary" onClick={() => setLote(true)}>
              Adicionar custos totais
            </button>
          )
        }
        title="Custos"
        singular="custo"
        table="edu_custos"
        select="*, curso:edu_cursos(nome), tipo:edu_tipos_custo(nome)"
        orderBy={{ column: 'data', ascending: false }}
        fields={fields}
        columns={columns}
        fixed={cursoId ? { curso_id: Number(cursoId) } : null}
        embedded={!!cursoId}
        onChange={onChange}
        newDefaults={{ data: today() }}
        searchKeys={['descricao', 'tipo.nome', 'curso.nome']}
        filters={[
          ...(cursoId ? [] : [{ name: 'curso_id', label: 'Curso', options: { table: 'edu_cursos' } }]),
          { name: 'tipo_custo_id', label: 'Tipo', options: { table: 'edu_tipos_custo' } },
        ]}
        footer={(rows) => (
          <tfoot>
            <tr>
              <td colSpan={columns.length - 1}>Total</td>
              <td className="num">{formatMoney(rows.reduce((s, r) => s + Number(r.valor), 0))}</td>
              {podeEditar && <td></td>}
            </tr>
          </tfoot>
        )}
      />
      {lote && (
        <Modal title="Adicionar custos totais" onClose={() => setLote(false)}>
          <CustosLote
            onCancel={() => setLote(false)}
            onSaved={() => {
              setLote(false);
              setVersao((v) => v + 1);
              onChange && onChange();
            }}
          />
        </Modal>
      )}
    </>
  );
}
