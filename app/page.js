'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { formatDate, formatMoney, today } from '@/lib/format';

export default function PainelPage() {
  const [dados, setDados] = useState(null);

  useEffect(() => {
    (async () => {
      const [cursos, insc, custos] = await Promise.all([
        supabase.from('edu_cursos').select('id, nome, data_inicio, data_fim, local, valor').order('data_inicio'),
        supabase.from('edu_inscricoes').select('curso_id, valor, status'),
        supabase.from('edu_custos').select('curso_id, valor'),
      ]);
      const porCurso = {};
      for (const c of cursos.data || []) porCurso[c.id] = { ...c, inscritos: 0, receita: 0, custos: 0 };
      let pendente = 0;
      for (const i of insc.data || []) {
        const c = porCurso[i.curso_id];
        if (c) {
          c.inscritos += 1;
          c.receita += Number(i.valor);
        }
        if (i.status !== 'pago') pendente += Number(i.valor);
      }
      for (const k of custos.data || []) if (porCurso[k.curso_id]) porCurso[k.curso_id].custos += Number(k.valor);
      const hoje = today();
      const lista = Object.values(porCurso);
      setDados({
        proximos: lista.filter((c) => !c.data_fim || c.data_fim >= hoje),
        pendente,
        receita: lista.reduce((s, c) => s + c.receita, 0),
        custos: lista.reduce((s, c) => s + c.custos, 0),
      });
    })();
  }, []);

  if (!dados) return <p className="empty">Carregando…</p>;

  return (
    <div>
      <div className="page-header">
        <h1>Painel</h1>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Cursos em andamento ou futuros</div>
          <div className="stat-value">{dados.proximos.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total em inscrições</div>
          <div className="stat-value positive">{formatMoney(dados.receita)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">A receber</div>
          <div className="stat-value">{formatMoney(dados.pendente)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total de custos</div>
          <div className="stat-value negative">{formatMoney(dados.custos)}</div>
        </div>
      </div>

      <h2>Próximos cursos</h2>
      {dados.proximos.length === 0 ? (
        <p className="empty">
          Nenhum curso futuro. <Link className="cell-link" href="/cursos">Cadastre um curso</Link>.
        </p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Curso</th>
                <th>Início</th>
                <th>Local</th>
                <th className="num">Inscritos</th>
                <th className="num">Inscrições</th>
                <th className="num">Custos</th>
                <th className="num">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {dados.proximos.map((c) => {
                const res = c.receita - c.custos;
                return (
                  <tr key={c.id}>
                    <td>
                      <Link className="cell-link" href={`/cursos/${c.id}`}>{c.nome}</Link>
                    </td>
                    <td>{formatDate(c.data_inicio)}</td>
                    <td>{c.local}</td>
                    <td className="num">{c.inscritos}</td>
                    <td className="num">{formatMoney(c.receita)}</td>
                    <td className="num">{formatMoney(c.custos)}</td>
                    <td className="num" style={{ color: res >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>
                      {formatMoney(res)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
