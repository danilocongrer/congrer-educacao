'use client';
import { useState } from 'react';
import Link from 'next/link';
import Relatorio, { Stat, BotaoCsv, Vazio } from '@/components/relatorios/Relatorio';
import { agrupar, cursoNoFiltro, soma, exportarCsv } from '@/lib/relatorios';
import { formatDate, formatMoney, taxaDe, today } from '@/lib/format';

/**
 * Ponto de equilíbrio = custos do curso ÷ valor médio por inscrição.
 * O valor médio usa o que de fato foi cobrado (com descontos) quando o curso já tem inscrições;
 * sem inscrições, usa o valor cheio do curso.
 */
export default function PontoEquilibrioPage() {
  const [situacao, setSituacao] = useState('futuros');
  return (
    <Relatorio
      titulo="Ponto de equilíbrio"
      descricao="Quantos inscritos cada curso precisa para cobrir os custos lançados."
      filtros={['periodo', 'tipoCurso']}
      rotuloPeriodo="Início do curso"
      extras={
        <select value={situacao} onChange={(e) => setSituacao(e.target.value)} style={{ minWidth: 200 }}>
          <option value="futuros">Cursos em andamento e futuros</option>
          <option value="">Todos os cursos</option>
          <option value="pendentes">Só os que ainda não atingiram</option>
        </select>
      }
    >
      {(base, f) => {
        const hoje = today();
        const inscPorCurso = agrupar(base.inscricoes, (i) => i.curso_id);
        const custosPorCurso = agrupar(base.custos, (k) => k.curso_id);
        let linhas = base.cursos
          .filter((c) => cursoNoFiltro(c, f))
          .filter((c) => situacao !== 'futuros' || !c.data_fim || c.data_fim >= hoje)
          .map((c) => {
            const insc = inscPorCurso.get(c.id) || [];
            const custos = soma(custosPorCurso.get(c.id) || []);
            const receita = soma(insc);
            const taxas = insc.reduce((s, i) => s + taxaDe(i.valor, i.forma), 0);
            const ticket = insc.length ? (receita - taxas) / insc.length : Number(c.valor || 0);
            const necessarios = custos === 0 ? 0 : ticket > 0 ? Math.ceil(custos / ticket) : null;
            const faltam = necessarios === null ? null : Math.max(necessarios - insc.length, 0);
            return { curso: c, inscritos: insc.length, custos, receita: receita - taxas, ticket, necessarios, faltam };
          });
        if (situacao === 'pendentes') linhas = linhas.filter((l) => l.faltam === null || l.faltam > 0);
        linhas.sort((a, b) => (a.curso.data_inicio || '').localeCompare(b.curso.data_inicio || ''));
        if (!linhas.length) return <Vazio />;

        const atingidos = linhas.filter((l) => l.faltam === 0 && l.custos > 0).length;
        const semCustos = linhas.filter((l) => l.custos === 0).length;

        return (
          <>
            <div className="stat-grid">
              <Stat label="Cursos" value={linhas.length} />
              <Stat label="Já cobrem os custos" value={atingidos} className="positive" />
              <Stat label="Ainda não cobrem" value={linhas.filter((l) => l.faltam === null || l.faltam > 0).length} className="negative" />
              <Stat label="Sem custos lançados" value={semCustos} />
            </div>
            <BotaoCsv
              onClick={() =>
                exportarCsv(
                  'ponto-de-equilibrio.csv',
                  ['Curso', 'Início', 'Custos', 'Valor médio por inscrição', 'Inscritos', 'Necessários', 'Faltam', 'Resultado atual'],
                  linhas.map((l) => [
                    l.curso.nome,
                    formatDate(l.curso.data_inicio),
                    l.custos,
                    l.ticket,
                    l.inscritos,
                    l.necessarios ?? '',
                    l.faltam ?? '',
                    l.receita - l.custos,
                  ])
                )
              }
            />
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Curso</th>
                    <th className="num">Custos</th>
                    <th className="num">Valor líquido médio / inscrição</th>
                    <th className="num">Inscritos</th>
                    <th className="num">Necessários</th>
                    <th>Situação</th>
                    <th className="num">Resultado atual</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => {
                    const resultado = l.receita - l.custos;
                    const progresso = l.necessarios ? Math.min(l.inscritos / l.necessarios, 1) : 1;
                    return (
                      <tr key={l.curso.id}>
                        <td>
                          <Link className="cell-link" href={`/cursos/${l.curso.id}`}>
                            {l.curso.nome}
                          </Link>
                          <div className="subtitle" style={{ margin: 0, fontSize: 12 }}>
                            {formatDate(l.curso.data_inicio)}
                          </div>
                        </td>
                        <td className="num">{formatMoney(l.custos)}</td>
                        <td className="num">
                          {formatMoney(l.ticket)}
                          {!l.inscritos && <div className="subtitle" style={{ margin: 0, fontSize: 11 }}>valor cheio</div>}
                        </td>
                        <td className="num">{l.inscritos}</td>
                        <td className="num">{l.necessarios ?? '—'}</td>
                        <td style={{ minWidth: 150 }}>
                          {l.custos === 0 ? (
                            <span className="badge badge-amber">Sem custos lançados</span>
                          ) : l.faltam === null ? (
                            <span className="badge badge-red">Sem valor de inscrição</span>
                          ) : l.faltam === 0 ? (
                            <span className="badge badge-green">Atingido</span>
                          ) : (
                            <span className="badge badge-red">Faltam {l.faltam}</span>
                          )}
                          {l.custos > 0 && l.necessarios !== null && (
                            <div className="bar-track" style={{ marginTop: 6 }}>
                              <div
                                className="bar-fill"
                                style={{
                                  width: `${progresso * 100}%`,
                                  background: progresso >= 1 ? 'var(--green)' : 'var(--coral)',
                                }}
                              />
                            </div>
                          )}
                        </td>
                        <td className="num" style={{ color: resultado >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>
                          {formatMoney(resultado)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="subtitle">
              Necessários = custos ÷ valor médio por inscrição, arredondado para cima. O valor médio é líquido: considera os
              descontos e as taxas das formas de pagamento. Em cursos sem inscrições, usa o valor cheio.
            </p>
          </>
        );
      }}
    </Relatorio>
  );
}
