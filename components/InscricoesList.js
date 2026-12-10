'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { formatDate, formatMoney, friendlyError, normalize, today } from '@/lib/format';
import Modal from './Modal';
import InscricaoForm from './InscricaoForm';
import useOptions from './useOptions';
import { EditIcon, TrashIcon } from './Icons';
import Paginacao, { usePaginacao } from './Paginacao';
import { usePerfil } from './Perfil';

// Lista de inscrições. Com cursoId, mostra só as daquele curso (usado na tela do curso).
export default function InscricoesList({ cursoId, onChange }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null fechado, {} nova, row edição
  const [search, setSearch] = useState('');
  const [filtroCurso, setFiltroCurso] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [filtroVendedor, setFiltroVendedor] = useState('');
  const vendedores = useOptions('edu_vendedores');
  const { pode } = usePerfil();
  const podeEditar = pode('inscricoes', 'editar');
  const cursos = useOptions(cursoId ? null : 'edu_cursos');

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('edu_inscricoes')
      .select(
        '*, aluno:edu_alunos(nome, telefone, empresa, email, profissao), curso:edu_cursos(nome), forma:edu_formas_pagamento(nome), vendedor:edu_vendedores(nome)'
      )
      .order('data_inscricao', { ascending: false })
      .order('id', { ascending: false });
    const c = cursoId || filtroCurso;
    if (c) q = q.eq('curso_id', c);
    if (filtroStatus) q = q.eq('status', filtroStatus);
    if (filtroVendedor) q = q.eq('vendedor_id', filtroVendedor);
    const { data, error } = await q;
    setLoading(false);
    if (error) setError(friendlyError(error));
    else {
      setError(null);
      setRows(data || []);
    }
  }, [cursoId, filtroCurso, filtroStatus, filtroVendedor]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const t = normalize(search.trim());
    if (!t) return rows;
    return rows.filter((r) => normalize(r.aluno?.nome).includes(t) || normalize(r.aluno?.empresa).includes(t));
  }, [rows, search]);

  async function afterChange() {
    setEditing(null);
    await load();
    onChange && onChange();
  }

  async function toggleStatus(row) {
    const status = row.status === 'pago' ? 'pendente' : 'pago';
    const data_pagamento = status === 'pago' ? today() : null;
    const { error } = await supabase.from('edu_inscricoes').update({ status, data_pagamento }).eq('id', row.id);
    if (error) return setError(friendlyError(error));
    await afterChange();
  }

  async function remove(row) {
    if (!window.confirm(`Excluir a inscrição de ${row.aluno?.nome}?`)) return;
    const { error } = await supabase.from('edu_inscricoes').delete().eq('id', row.id);
    if (error) return setError(friendlyError(error));
    await afterChange();
  }

  const total = filtered.reduce((s, r) => s + Number(r.valor), 0);
  const { visiveis, controle } = usePaginacao(filtered, [search, filtroCurso, filtroStatus, filtroVendedor].join('|'));
  const Heading = cursoId ? 'h2' : 'h1';

  return (
    <div>
      <div className="page-header">
        <Heading style={cursoId ? { margin: 0 } : undefined}>Inscrições</Heading>
        {podeEditar && (
          <button type="button" onClick={() => setEditing({})}>
            + Nova inscrição
          </button>
        )}
      </div>

      <div className="toolbar">
        <input type="search" placeholder="Buscar aluno…" value={search} onChange={(e) => setSearch(e.target.value)} />
        {!cursoId && (
          <select value={filtroCurso} onChange={(e) => setFiltroCurso(e.target.value)}>
            <option value="">Curso: todos</option>
            {cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        )}
        <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} style={{ minWidth: 160 }}>
          <option value="">Pagamento: todos</option>
          <option value="pendente">Pendente</option>
          <option value="pago">Pago</option>
        </select>
        <select value={filtroVendedor} onChange={(e) => setFiltroVendedor(e.target.value)} style={{ minWidth: 160 }}>
          <option value="">Vendedor: todos</option>
          {vendedores.map((v) => (
            <option key={v.id} value={v.id}>
              {v.nome}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert">{error}</div>}

      {loading ? (
        <p className="empty">Carregando…</p>
      ) : filtered.length === 0 ? (
        <p className="empty">Nenhuma inscrição encontrada.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Aluno</th>
                {!cursoId && <th>Curso</th>}
                <th>Forma</th>
                <th>Vendedor</th>
                <th>Data</th>
                <th>Pagamento</th>
                <th className="num">Valor</th>
                {podeEditar && <th style={{ width: 90 }}></th>}
              </tr>
            </thead>
            <tbody>
              {visiveis.map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.aluno?.nome}
                    {r.aluno?.empresa && <div className="subtitle" style={{ margin: 0, fontSize: 12 }}>{r.aluno.empresa}</div>}
                  </td>
                  {!cursoId && (
                    <td>
                      <Link className="cell-link" href={`/cursos/${r.curso_id}`}>
                        {r.curso?.nome}
                      </Link>
                    </td>
                  )}
                  <td>{r.forma?.nome}</td>
                  <td>{r.vendedor?.nome || <span className="subtitle" style={{ margin: 0 }}>—</span>}</td>
                  <td>{formatDate(r.data_inscricao)}</td>
                  <td>
                    <button
                      type="button"
                      className={'badge ' + (r.status === 'pago' ? 'badge-green' : 'badge-amber')}
                      style={{ border: 'none', cursor: podeEditar ? 'pointer' : 'default' }}
                      title={podeEditar ? 'Clique para alternar' : undefined}
                      disabled={!podeEditar}
                      onClick={() => toggleStatus(r)}
                    >
                      {r.status === 'pago' ? 'Pago' : 'Pendente'}
                    </button>
                  </td>
                  <td className="num">{formatMoney(r.valor)}</td>
                  {podeEditar && (
                    <td>
                      <div className="icon-actions">
                        <button className="icon-btn" title="Editar" onClick={() => setEditing(r)}>
                          <EditIcon />
                        </button>
                        <button className="icon-btn icon-btn-danger" title="Excluir" onClick={() => remove(r)}>
                          <TrashIcon />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={cursoId ? 5 : 6}>
                  {filtered.length} inscrição(ões)
                </td>
                <td className="num">{formatMoney(total)}</td>
                {podeEditar && <td></td>}
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {!loading && <Paginacao {...controle} />}

      {editing && (
        <Modal title={editing.id ? 'Editar inscrição' : 'Nova inscrição'} onClose={() => setEditing(null)}>
          <InscricaoForm
            inscricao={editing.id ? editing : null}
            cursoId={cursoId}
            onSaved={afterChange}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </div>
  );
}
