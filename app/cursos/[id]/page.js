'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { formatDate, formatMoney, friendlyError } from '@/lib/format';
import { cursoFields } from '@/lib/cursoFields';
import Field, { toDb } from '@/components/Field';
import Modal from '@/components/Modal';
import InscricoesList from '@/components/InscricoesList';
import CustosList from '@/components/CustosList';

export default function CursoPage() {
  const { id } = useParams();
  const [curso, setCurso] = useState(null);
  const [totais, setTotais] = useState(null);
  const [error, setError] = useState(null);
  const [editando, setEditando] = useState(false);
  const [values, setValues] = useState({});
  const [formError, setFormError] = useState(null);

  const load = useCallback(async () => {
    const [c, i, k] = await Promise.all([
      supabase.from('edu_cursos').select('*, tipo:edu_tipos_curso(nome)').eq('id', id).maybeSingle(),
      supabase.from('edu_inscricoes').select('valor, status').eq('curso_id', id),
      supabase.from('edu_custos').select('valor').eq('curso_id', id),
    ]);
    const err = c.error || i.error || k.error;
    if (err) return setError(friendlyError(err));
    if (!c.data) return setError('Curso não encontrado.');
    setCurso(c.data);
    const insc = i.data || [];
    const pago = insc.filter((x) => x.status === 'pago').reduce((s, x) => s + Number(x.valor), 0);
    const pendente = insc.filter((x) => x.status !== 'pago').reduce((s, x) => s + Number(x.valor), 0);
    const custos = (k.data || []).reduce((s, x) => s + Number(x.valor), 0);
    setTotais({ inscritos: insc.length, pago, pendente, custos, resultado: pago + pendente - custos });
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  function abrirEdicao() {
    const v = {};
    for (const f of cursoFields) v[f.name] = curso[f.name] ?? '';
    setValues(v);
    setFormError(null);
    setEditando(true);
  }

  async function salvar(e) {
    e.preventDefault();
    const { error } = await supabase.from('edu_cursos').update(toDb(cursoFields, values)).eq('id', id);
    if (error) return setFormError(friendlyError(error));
    setEditando(false);
    load();
  }

  if (error) {
    return (
      <div>
        <Link href="/cursos" className="link-button">← Cursos</Link>
        <div className="alert">{error}</div>
      </div>
    );
  }
  if (!curso || !totais) return <p className="empty">Carregando…</p>;

  return (
    <div>
      <Link href="/cursos" className="link-button" style={{ textDecoration: 'none' }}>
        ← Cursos
      </Link>
      <div className="page-header">
        <h1>{curso.nome}</h1>
        <button type="button" className="btn-secondary" onClick={abrirEdicao}>
          Editar curso
        </button>
      </div>
      <p className="subtitle">
        {[
          curso.tipo?.nome,
          curso.data_inicio && `${formatDate(curso.data_inicio)} a ${formatDate(curso.data_fim)}`,
          curso.local,
          `Valor: ${formatMoney(curso.valor)}`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>

      <div className="stat-grid">
        <Stat label="Inscritos" value={totais.inscritos} />
        <Stat label="Recebido" value={formatMoney(totais.pago)} className="positive" />
        <Stat label="A receber" value={formatMoney(totais.pendente)} />
        <Stat label="Custos" value={formatMoney(totais.custos)} className="negative" />
        <Stat
          label="Resultado previsto"
          value={formatMoney(totais.resultado)}
          className={totais.resultado >= 0 ? 'positive' : 'negative'}
        />
      </div>

      <div className="card">
        <InscricoesList cursoId={id} onChange={load} />
      </div>
      <div className="card">
        <CustosList cursoId={id} onChange={load} />
      </div>

      {editando && (
        <Modal title="Editar curso" onClose={() => setEditando(false)}>
          <form className="form" onSubmit={salvar}>
            <div className="form-row">
              {cursoFields.map((f) => (
                <div key={f.name} style={f.wide ? { flexBasis: '100%' } : undefined}>
                  <Field field={f} value={values[f.name]} onChange={(n, v) => setValues((s) => ({ ...s, [n]: v }))} />
                </div>
              ))}
            </div>
            {formError && <p className="error">{formError}</p>}
            <div className="form-actions">
              <button type="submit">Salvar</button>
              <button type="button" className="btn-secondary" onClick={() => setEditando(false)}>
                Cancelar
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Stat({ label, value, className = '' }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={'stat-value ' + className}>{value}</div>
    </div>
  );
}
