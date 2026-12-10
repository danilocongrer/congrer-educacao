'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { formatDate, friendlyError } from '@/lib/format';

/**
 * Confirma quem de fato realizou o curso.
 * Todos começam marcados; desmarque quem faltou e confirme.
 * Se o curso já foi confirmado antes, mostra o que foi gravado.
 */
export default function RealizacaoCurso({ curso, onSaved, onCancel }) {
  const [inscricoes, setInscricoes] = useState(null);
  const [presentes, setPresentes] = useState(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    supabase
      .from('edu_inscricoes')
      .select('id, compareceu, status, aluno:edu_alunos(nome, empresa, telefone)')
      .eq('curso_id', curso.id)
      .then(({ data, error }) => {
        if (error) return setError(friendlyError(error));
        const lista = (data || []).sort((a, b) => (a.aluno?.nome || '').localeCompare(b.aluno?.nome || '', 'pt-BR'));
        setInscricoes(lista);
        setPresentes(new Set(lista.filter((i) => i.compareceu !== false).map((i) => i.id)));
      });
  }, [curso.id]);

  function alternar(id) {
    setPresentes((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  async function confirmar() {
    setSaving(true);
    setError(null);
    const sim = inscricoes.filter((i) => presentes.has(i.id)).map((i) => i.id);
    const nao = inscricoes.filter((i) => !presentes.has(i.id)).map((i) => i.id);
    const ops = [];
    if (sim.length) ops.push(supabase.from('edu_inscricoes').update({ compareceu: true }).in('id', sim));
    if (nao.length) ops.push(supabase.from('edu_inscricoes').update({ compareceu: false }).in('id', nao));
    ops.push(supabase.from('edu_cursos').update({ realizacao_confirmada_em: new Date().toISOString() }).eq('id', curso.id));
    const res = await Promise.all(ops);
    setSaving(false);
    const err = res.find((r) => r.error)?.error;
    if (err) return setError(friendlyError(err));
    onSaved();
  }

  if (error && !inscricoes) return <p className="error">{error}</p>;
  if (!inscricoes) return <p className="empty">Carregando inscritos…</p>;

  const total = inscricoes.length;
  const ausentes = total - presentes.size;

  return (
    <div>
      <p className="subtitle">
        {curso.nome}
        {curso.data_inicio && ` · ${formatDate(curso.data_inicio)}`}
        {curso.realizacao_confirmada_em && (
          <> · já confirmado em {new Date(curso.realizacao_confirmada_em).toLocaleDateString('pt-BR')}</>
        )}
      </p>

      {total === 0 ? (
        <p className="empty">Este curso não tem inscritos.</p>
      ) : (
        <>
          <div className="toolbar" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="subtitle" style={{ margin: 0 }}>
              {presentes.size} de {total} realizaram{ausentes > 0 && ` · ${ausentes} ausente(s)`}
            </span>
            <span className="form-actions">
              <button type="button" className="row-action" onClick={() => setPresentes(new Set(inscricoes.map((i) => i.id)))}>
                Marcar todos
              </button>
              <button type="button" className="row-action" onClick={() => setPresentes(new Set())}>
                Desmarcar todos
              </button>
            </span>
          </div>
          <div className="table-scroll" style={{ maxHeight: '55vh', overflowY: 'auto' }}>
            <table className="cost-grid">
              <thead>
                <tr>
                  <th>Aluno</th>
                  <th>Pagamento</th>
                  <th style={{ width: 150, textAlign: 'center' }}>Realizou o curso?</th>
                </tr>
              </thead>
              <tbody>
                {inscricoes.map((i) => (
                  <tr
                    key={i.id}
                    onClick={() => alternar(i.id)}
                    style={{ cursor: 'pointer', background: presentes.has(i.id) ? undefined : '#fdf2f0' }}
                  >
                    <td>
                      {i.aluno?.nome}
                      {i.aluno?.empresa && (
                        <div className="subtitle" style={{ margin: 0, fontSize: 12 }}>{i.aluno.empresa}</div>
                      )}
                    </td>
                    <td>
                      <span className={'badge ' + (i.status === 'pago' ? 'badge-green' : 'badge-amber')}>
                        {i.status === 'pago' ? 'Pago' : 'Pendente'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        aria-label={`${i.aluno?.nome} realizou o curso`}
                        checked={presentes.has(i.id)}
                        onChange={() => alternar(i.id)}
                        onClick={(e) => e.stopPropagation()}
                        style={{ width: 18, height: 18 }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button type="submit" onClick={confirmar} disabled={saving || total === 0}>
          {saving ? 'Confirmando…' : 'Confirmar realização'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
