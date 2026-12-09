'use client';
import { useEffect, useState } from 'react';
import { friendlyError } from '@/lib/format';
import useOptions from './useOptions';
import CustosTabela, { carregarLinhas, salvarLinhas } from './CustosTabela';

// Lançamento em lote: escolhe o curso e preenche o valor de todos os tipos de custo de uma vez.
export default function CustosLote({ onSaved, onCancel }) {
  const cursos = useOptions('edu_cursos');
  const [cursoId, setCursoId] = useState('');
  const [linhas, setLinhas] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLinhas(null);
    setError(null);
    if (!cursoId) return;
    carregarLinhas(cursoId, true).then(({ linhas, error }) =>
      error ? setError(friendlyError(error)) : setLinhas(linhas)
    );
  }, [cursoId]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const { error } = await salvarLinhas(cursoId, linhas);
    setSaving(false);
    if (error) return setError(friendlyError(error));
    onSaved();
  }

  return (
    <form className="form" onSubmit={save}>
      <label htmlFor="lote-curso">Curso *</label>
      <select id="lote-curso" required value={cursoId} onChange={(e) => setCursoId(e.target.value)}>
        <option value="">Selecione…</option>
        {cursos.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </select>

      {cursoId && (
        <>
          <p className="subtitle">
            Valores já lançados para o curso aparecem preenchidos. Deixe em branco o que não teve custo.
          </p>
          <CustosTabela linhas={linhas} onChange={setLinhas} />
        </>
      )}

      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button type="submit" disabled={saving || !linhas}>
          {saving ? 'Salvando…' : 'Gravar custos'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
