'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { cursoFields } from '@/lib/cursoFields';
import { friendlyError } from '@/lib/format';
import Field, { toDb } from './Field';
import CustosTabela, { carregarLinhas, salvarLinhas } from './CustosTabela';

/**
 * Formulário do curso com a tabela de custos para preencher junto.
 * row: curso existente (edição) ou null (novo)
 */
export default function CursoForm({ row, onSaved, onCancel }) {
  const [values, setValues] = useState(() => {
    const v = {};
    for (const f of cursoFields) v[f.name] = row?.[f.name] ?? '';
    return v;
  });
  const [linhas, setLinhas] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    carregarLinhas(row?.id).then(({ linhas, error }) => (error ? setError(friendlyError(error)) : setLinhas(linhas)));
  }, [row?.id]);

  async function save(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    let cursoId = row?.id;
    const payload = toDb(cursoFields, values);
    const res = cursoId
      ? await supabase.from('edu_cursos').update(payload).eq('id', cursoId)
      : await supabase.from('edu_cursos').insert(payload).select('id').single();
    if (res.error) return fail(res.error);
    if (!cursoId) cursoId = res.data.id;

    const { error } = await salvarLinhas(cursoId, linhas);
    if (error) return fail(error);

    setSaving(false);
    onSaved(cursoId);
  }

  function fail(error) {
    setSaving(false);
    setError(friendlyError(error));
  }

  return (
    <form className="form" onSubmit={save}>
      <div className="form-row">
        {cursoFields.map((f) => (
          <div key={f.name} style={f.wide ? { flexBasis: '100%' } : undefined}>
            <Field field={f} value={values[f.name]} onChange={(n, v) => setValues((s) => ({ ...s, [n]: v }))} />
          </div>
        ))}
      </div>

      <h3>Custos do curso</h3>
      <CustosTabela linhas={linhas} onChange={setLinhas} />

      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button type="submit" disabled={saving || !linhas}>
          {saving ? 'Salvando…' : 'Salvar'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
