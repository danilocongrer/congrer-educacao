'use client';
import { useState } from 'react';
import Relatorio, { Stat, BotaoCsv, Vazio } from '@/components/relatorios/Relatorio';
import { agrupar, cursoNoFiltro, pct, soma, exportarCsv } from '@/lib/relatorios';
import { formatDate, formatMoney, normalize } from '@/lib/format';

export default function AlunosRecorrentesPage() {
  const [minimo, setMinimo] = useState(2);
  const [busca, setBusca] = useState('');
  return (
    <Relatorio
      titulo="Alunos recorrentes"
      descricao="Quem já fez mais de um curso. Bons contatos para oferecer novas turmas."
      filtros={['periodo', 'tipoCurso']}
      rotuloPeriodo="Início do curso"
      extras={
        <>
          <select value={minimo} onChange={(e) => setMinimo(Number(e.target.value))} style={{ minWidth: 160 }}>
            <option value={2}>2 cursos ou mais</option>
            <option value={3}>3 cursos ou mais</option>
            <option value={4}>4 cursos ou mais</option>
            <option value={5}>5 cursos ou mais</option>
          </select>
          <input
            type="search"
            placeholder="Buscar aluno ou empresa…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="no-print"
          />
        </>
      }
    >
      {(base, f) => {
        const insc = base.inscricoes.filter((i) => cursoNoFiltro(i.curso, f));
        const todosAlunos = new Set(insc.map((i) => i.aluno_id)).size;
        const termo = normalize(busca.trim());
        const linhas = [...agrupar(insc, (i) => i.aluno_id)]
          .map(([, lista]) => {
            const cursos = lista
              .map((i) => i.curso)
              .filter(Boolean)
              .sort((a, b) => (a.data_inicio || '').localeCompare(b.data_inicio || ''));
            return {
              aluno: lista[0].aluno || {},
              qtd: new Set(lista.map((i) => i.curso_id)).size,
              cursos,
              total: soma(lista),
              ultimo: cursos[cursos.length - 1]?.data_inicio,
            };
          })
          .filter((l) => l.qtd >= minimo)
          .filter((l) => !termo || normalize(l.aluno.nome).includes(termo) || normalize(l.aluno.empresa).includes(termo))
          .sort((a, b) => b.qtd - a.qtd || b.total - a.total);

        const recorrentesTotal = [...agrupar(insc, (i) => i.aluno_id).values()].filter(
          (lista) => new Set(lista.map((i) => i.curso_id)).size >= 2
        ).length;

        return (
          <>
            <div className="stat-grid">
              <Stat label="Alunos no período" value={todosAlunos} />
              <Stat label="Fizeram 2+ cursos" value={recorrentesTotal} />
              <Stat label="Taxa de recorrência" value={pct(recorrentesTotal, todosAlunos)} />
            </div>
            {!linhas.length ? (
              <Vazio>Nenhum aluno com {minimo} cursos ou mais com esses filtros.</Vazio>
            ) : (
              <>
                <BotaoCsv
                  onClick={() =>
                    exportarCsv(
                      'alunos-recorrentes.csv',
                      ['Aluno', 'Telefone', 'E-mail', 'Empresa', 'Profissão', 'Cursos', 'Nomes dos cursos', 'Total investido', 'Último curso'],
                      linhas.map((l) => [
                        l.aluno.nome,
                        l.aluno.telefone,
                        l.aluno.email,
                        l.aluno.empresa,
                        l.aluno.profissao,
                        l.qtd,
                        l.cursos.map((c) => c.nome).join(', '),
                        l.total,
                        formatDate(l.ultimo),
                      ])
                    )
                  }
                />
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Aluno</th>
                        <th>Contato</th>
                        <th>Empresa / profissão</th>
                        <th className="num">Cursos</th>
                        <th>Cursos feitos</th>
                        <th className="num">Total investido</th>
                        <th>Último curso</th>
                      </tr>
                    </thead>
                    <tbody>
                      {linhas.map((l, idx) => (
                        <tr key={idx}>
                          <td>{l.aluno.nome}</td>
                          <td style={{ fontSize: 13 }}>
                            {l.aluno.telefone}
                            {l.aluno.email && <div className="subtitle" style={{ margin: 0, fontSize: 12 }}>{l.aluno.email}</div>}
                          </td>
                          <td style={{ fontSize: 13 }}>
                            {l.aluno.empresa}
                            {l.aluno.profissao && (
                              <div className="subtitle" style={{ margin: 0, fontSize: 12 }}>{l.aluno.profissao}</div>
                            )}
                          </td>
                          <td className="num">{l.qtd}</td>
                          <td style={{ fontSize: 13 }}>{l.cursos.map((c) => c.nome).join(', ')}</td>
                          <td className="num">{formatMoney(l.total)}</td>
                          <td>{formatDate(l.ultimo)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        );
      }}
    </Relatorio>
  );
}
