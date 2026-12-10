'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { friendlyError, normalize } from '@/lib/format';
import Modal from './Modal';
import Field, { toDb } from './Field';
import { EditIcon, TrashIcon } from './Icons';
import useOptions from './useOptions';
import Paginacao, { usePaginacao } from './Paginacao';
import { usePerfil } from './Perfil';

/**
 * Tela de cadastro genérica (listar, criar, editar, excluir).
 *
 * props:
 *  - title, singular: textos da tela ("Alunos", "aluno")
 *  - table: tabela do Supabase
 *  - select: colunas/joins do select (padrão '*')
 *  - orderBy: { column, ascending }
 *  - fields: campos do formulário (ver Field.js)
 *  - columns: [{ label, render(row), className }]
 *  - searchKeys: campos usados na busca por texto (ex.: ['nome', 'empresa'])
 *  - fixed: valores fixos gravados em todo registro e usados como filtro (ex.: { curso_id: 3 })
 *  - embedded: usa título menor, para aparecer dentro de outra tela
 *  - onChange: chamado depois de criar/editar/excluir
 *  - filters: [{ name, label, options: { table, labelField } }] filtros por select
 *  - footer(rows): rodapé opcional da tabela (ex.: totais)
 *  - newDefaults: valores iniciais de um novo registro
 *  - headerActions: botões extras no cabeçalho, ao lado de "Novo"
 *  - rowActions(row, recarregar): botões extras em cada linha, antes de editar/excluir
 *  - tela: tela de permissão (ex.: 'cursos'); sem permissão de editar, some Novo/Editar/Excluir
 *  - FormComponent: formulário próprio ({ row, onSaved, onCancel }) no lugar do genérico
 */
export default function CrudPage({
  title,
  singular,
  table,
  select = '*',
  orderBy = { column: 'nome', ascending: true },
  fields,
  columns,
  searchKeys = [],
  fixed = null,
  embedded = false,
  onChange,
  filters = [],
  footer,
  newDefaults = {},
  FormComponent = null,
  headerActions = null,
  rowActions = null,
  tela = null,
}) {
  const { pode } = usePerfil();
  const podeEditar = tela ? pode(tela, 'editar') : true;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null = fechado; {} = novo; row = edição
  const [values, setValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [search, setSearch] = useState('');
  const [filterValues, setFilterValues] = useState({});

  const fixedKey = JSON.stringify(fixed || {});

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase.from(table).select(select).order(orderBy.column, { ascending: orderBy.ascending ?? true });
    for (const [k, v] of Object.entries(JSON.parse(fixedKey))) q = q.eq(k, v);
    for (const [k, v] of Object.entries(filterValues)) if (v) q = q.eq(k, v);
    const { data, error } = await q;
    setLoading(false);
    if (error) setError(friendlyError(error));
    else {
      setError(null);
      setRows(data || []);
    }
  }, [table, select, orderBy.column, orderBy.ascending, fixedKey, filterValues]);

  useEffect(() => {
    load();
  }, [load]);

  const visibleFields = fields.filter((f) => !(fixed && f.name in fixed));

  function openNew() {
    const v = {};
    for (const f of visibleFields) v[f.name] = newDefaults[f.name] ?? '';
    setValues(v);
    setFormError(null);
    setEditing({});
  }

  function openEdit(row) {
    const v = {};
    for (const f of visibleFields) v[f.name] = row[f.name] ?? '';
    setValues(v);
    setFormError(null);
    setEditing(row);
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    const payload = { ...toDb(visibleFields, values), ...(fixed || {}) };
    const res = editing.id
      ? await supabase.from(table).update(payload).eq('id', editing.id)
      : await supabase.from(table).insert(payload);
    setSaving(false);
    if (res.error) return setFormError(friendlyError(res.error));
    setEditing(null);
    await load();
    onChange && onChange();
  }

  async function remove(row) {
    if (!window.confirm(`Excluir este ${singular}?`)) return;
    const { error } = await supabase.from(table).delete().eq('id', row.id);
    if (error) return setError(friendlyError(error));
    await load();
    onChange && onChange();
  }

  const filtered = useMemo(() => {
    const term = normalize(search.trim());
    if (!term) return rows;
    return rows.filter((r) => searchKeys.some((k) => normalize(k.split('.').reduce((o, p) => o?.[p], r)).includes(term)));
  }, [rows, search, searchKeys]);

  const { visiveis, controle } = usePaginacao(filtered, JSON.stringify([search, filterValues]));

  const Heading = embedded ? 'h2' : 'h1';

  return (
    <div>
      <div className="page-header">
        <Heading style={embedded ? { margin: 0 } : undefined}>{title}</Heading>
        <div className="form-actions">
          {headerActions}
          {podeEditar && (
            <button type="button" onClick={openNew}>
              + Novo {singular}
            </button>
          )}
        </div>
      </div>

      {(searchKeys.length > 0 || filters.length > 0) && (
        <div className="toolbar">
          {searchKeys.length > 0 && (
            <input type="search" placeholder="Buscar…" value={search} onChange={(e) => setSearch(e.target.value)} />
          )}
          {filters.map((f) => (
            <FilterSelect
              key={f.name}
              filter={f}
              value={filterValues[f.name] || ''}
              onChange={(v) => setFilterValues((s) => ({ ...s, [f.name]: v }))}
            />
          ))}
        </div>
      )}

      {error && <div className="alert">{error}</div>}

      {loading ? (
        <p className="empty">Carregando…</p>
      ) : filtered.length === 0 ? (
        <p className="empty">Nenhum registro encontrado.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.label} className={c.className}>
                    {c.label}
                  </th>
                ))}
                {(podeEditar || rowActions) && <th style={{ width: rowActions ? 130 : 90 }}></th>}
              </tr>
            </thead>
            <tbody>
              {visiveis.map((row) => (
                <tr key={row.id}>
                  {columns.map((c) => (
                    <td key={c.label} className={c.className}>
                      {c.render ? c.render(row) : row[c.field]}
                    </td>
                  ))}
                  {(podeEditar || rowActions) && (
                    <td>
                      <div className="icon-actions">
                        {rowActions && rowActions(row, load)}
                        {podeEditar && (
                          <>
                            <button className="icon-btn" title="Editar" onClick={() => openEdit(row)}>
                              <EditIcon />
                            </button>
                            <button className="icon-btn icon-btn-danger" title="Excluir" onClick={() => remove(row)}>
                              <TrashIcon />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            {footer && footer(filtered)}
          </table>
        </div>
      )}
      {!loading && <Paginacao {...controle} />}

      {editing && FormComponent && (
        <Modal title={(editing.id ? 'Editar ' : 'Novo ') + singular} onClose={() => setEditing(null)}>
          <FormComponent
            row={editing.id ? editing : null}
            onCancel={() => setEditing(null)}
            onSaved={async () => {
              setEditing(null);
              await load();
              onChange && onChange();
            }}
          />
        </Modal>
      )}

      {editing && !FormComponent && (
        <Modal title={(editing.id ? 'Editar ' : 'Novo ') + singular} onClose={() => setEditing(null)}>
          <form className="form" onSubmit={save}>
            <div className="form-row">
              {visibleFields.map((f) => (
                <div key={f.name} style={f.wide ? { flexBasis: '100%' } : undefined}>
                  <Field field={f} value={values[f.name]} onChange={(n, v) => setValues((s) => ({ ...s, [n]: v }))} />
                </div>
              ))}
            </div>
            {formError && <p className="error">{formError}</p>}
            <div className="form-actions">
              <button type="submit" disabled={saving}>
                {saving ? 'Salvando…' : 'Salvar'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>
                Cancelar
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function FilterSelect({ filter, value, onChange }) {
  const opts = useOptions(filter.options.table, filter.options.labelField || 'nome');
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{filter.label}: todos</option>
      {opts.map((o) => (
        <option key={o.id} value={o.id}>
          {o[filter.options.labelField || 'nome']}
        </option>
      ))}
    </select>
  );
}
