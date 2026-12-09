'use client';
import Relatorio, { Stat, Barra, BotaoCsv, Vazio } from '@/components/relatorios/Relatorio';
import { agrupar, cursoNoFiltro, pct, soma, exportarCsv } from '@/lib/relatorios';
import { formatDate, formatMoney } from '@/lib/format';

export default function CustosConsolidadosPage() {
  return (
    <Relatorio
      titulo="Custos consolidados"
      descricao="Gasto por tipo de custo e custo médio por aluno dos cursos no período (pela data de início do curso)."
      filtros={['periodo', 'tipoCurso', 'curso']}
      rotuloPeriodo="Início do curso"
    >
      {(base, f) => {
        const cursos = base.cursos.filter((c) => cursoNoFiltro(c, f));
        const ids = new Set(cursos.map((c) => c.id));
        const custos = base.custos.filter((k) => ids.has(k.curso_id));
        const insc = base.inscricoes.filter((i) => ids.has(i.curso_id));
        if (!custos.length) return <Vazio>Nenhum custo lançado nos cursos filtrados.</Vazio>;

        const total = soma(custos);
        const alunos = insc.length;
        const cursosComCusto = new Set(custos.map((k) => k.curso_id)).size;
        const porTipo = [...agrupar(custos, (k) => k.tipo?.nome || 'Sem tipo')]
          .map(([nome, lista]) => ({ nome, valor: soma(lista), cursos: new Set(lista.map((k) => k.curso_id)).size }))
          .sort((a, b) => b.valor - a.valor);
        const inscPorCurso = agrupar(insc, (i) => i.curso_id);
        const porCurso = [...agrupar(custos, (k) => k.curso_id)]
          .map(([id, lista]) => {
            const curso = lista[0].curso;
            const n = (inscPorCurso.get(id) || []).length;
            return { curso, valor: soma(lista), alunos: n, porAluno: n ? soma(lista) / n : null };
          })
          .sort((a, b) => (b.curso?.data_inicio || '').localeCompare(a.curso?.data_inicio || ''));
        const maximo = porTipo[0]?.valor || 0;

        return (
          <>
            <div className="stat-grid">
              <Stat label="Total de custos" value={formatMoney(total)} className="negative" />
              <Stat label={`Custo médio por curso (${cursosComCusto})`} value={formatMoney(total / cursosComCusto)} />
              <Stat label={`Custo médio por aluno (${alunos})`} value={alunos ? formatMoney(total / alunos) : '—'} />
            </div>

            <h2>Por tipo de custo</h2>
            <BotaoCsv
              onClick={() =>
                exportarCsv(
                  'custos-por-tipo.csv',
                  ['Tipo', 'Total', '% do total', 'Cursos', 'Média por curso', 'Por aluno'],
                  porTipo.map((t) => [t.nome, t.valor, pct(t.valor, total), t.cursos, t.valor / t.cursos, alunos ? t.valor / alunos : ''])
                )
              }
            />
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Tipo do custo</th>
                    <th className="num">Total</th>
                    <th className="num">% do total</th>
                    <th className="num">Média por curso</th>
                    <th className="num">Por aluno</th>
                    <th style={{ width: '22%' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {porTipo.map((t) => (
                    <tr key={t.nome}>
                      <td>{t.nome}</td>
                      <td className="num">{formatMoney(t.valor)}</td>
                      <td className="num">{pct(t.valor, total)}</td>
                      <td className="num" title={`Lançado em ${t.cursos} curso(s)`}>{formatMoney(t.valor / t.cursos)}</td>
                      <td className="num">{alunos ? formatMoney(t.valor / alunos) : '—'}</td>
                      <td>
                        <Barra valor={t.valor} maximo={maximo} cor="var(--red)" />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td className="num">{formatMoney(total)}</td>
                    <td className="num">100%</td>
                    <td className="num">{formatMoney(total / cursosComCusto)}</td>
                    <td className="num">{alunos ? formatMoney(total / alunos) : '—'}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <h2>Por curso</h2>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Curso</th>
                    <th>Início</th>
                    <th className="num">Custos</th>
                    <th className="num">Inscritos</th>
                    <th className="num">Custo por aluno</th>
                  </tr>
                </thead>
                <tbody>
                  {porCurso.map((c) => (
                    <tr key={c.curso?.id}>
                      <td>{c.curso?.nome}</td>
                      <td>{formatDate(c.curso?.data_inicio)}</td>
                      <td className="num">{formatMoney(c.valor)}</td>
                      <td className="num">{c.alunos}</td>
                      <td className="num">{c.porAluno === null ? '—' : formatMoney(c.porAluno)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        );
      }}
    </Relatorio>
  );
}
