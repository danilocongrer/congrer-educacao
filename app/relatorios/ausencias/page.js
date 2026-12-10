'use client';
import Link from 'next/link';
import Relatorio, { Stat, BotaoCsv, Vazio } from '@/components/relatorios/Relatorio';
import { agrupar, cursoNoFiltro, pct, soma, exportarCsv } from '@/lib/relatorios';
import { formatDate, formatMoney } from '@/lib/format';

export default function AusenciasPage() {
  return (
    <Relatorio
      titulo="Ausência nos cursos"
      descricao="Inscritos que não realizaram o curso. Considera só os cursos com a realização já confirmada (botão ✓ na lista de cursos)."
      filtros={['periodo', 'tipoCurso', 'curso']}
      rotuloPeriodo="Início do curso"
    >
      {(base, f) => {
        const confirmados = base.cursos.filter((c) => c.realizacao_confirmada_em && cursoNoFiltro(c, f));
        const ids = new Set(confirmados.map((c) => c.id));
        const insc = base.inscricoes.filter((i) => ids.has(i.curso_id));
        const ausentes = insc
          .filter((i) => i.compareceu === false)
          .sort(
            (a, b) =>
              (b.curso?.data_inicio || '').localeCompare(a.curso?.data_inicio || '') ||
              (a.aluno?.nome || '').localeCompare(b.aluno?.nome || '', 'pt-BR')
          );
        const pendentesConfirmacao = base.cursos.filter(
          (c) => !c.realizacao_confirmada_em && cursoNoFiltro(c, f) && c.data_fim && c.data_fim < new Date().toISOString().slice(0, 10)
        );

        const porCurso = confirmados
          .map((c) => {
            const lista = insc.filter((i) => i.curso_id === c.id);
            const aus = lista.filter((i) => i.compareceu === false).length;
            return { curso: c, inscritos: lista.length, ausentes: aus };
          })
          .filter((l) => l.inscritos > 0)
          .sort((a, b) => (b.curso.data_inicio || '').localeCompare(a.curso.data_inicio || ''));

        // Alunos que faltaram mais de uma vez
        const reincidentes = [...agrupar(ausentes, (i) => i.aluno_id).values()].filter((l) => l.length > 1).length;

        return (
          <>
            <div className="stat-grid">
              <Stat label="Ausências" value={ausentes.length} className={ausentes.length ? 'negative' : ''} />
              <Stat label="Taxa de ausência" value={pct(ausentes.length, insc.length)} />
              <Stat label="Valor das inscrições ausentes" value={formatMoney(soma(ausentes))} />
              <Stat label="Faltaram mais de uma vez" value={reincidentes} />
            </div>

            {pendentesConfirmacao.length > 0 && (
              <div className="alert" style={{ background: 'var(--coral-light)', borderColor: '#f3d9a8', color: '#8a5a12' }}>
                {pendentesConfirmacao.length} curso(s) já terminaram e ainda não tiveram a realização confirmada:{' '}
                {pendentesConfirmacao.map((c) => c.nome).join(', ')}.
              </div>
            )}

            {!confirmados.length ? (
              <Vazio>Nenhum curso com realização confirmada nesses filtros.</Vazio>
            ) : (
              <>
                <h2>Alunos ausentes</h2>
                {!ausentes.length ? (
                  <Vazio>Nenhuma ausência nos cursos confirmados.</Vazio>
                ) : (
                  <>
                    <BotaoCsv
                      onClick={() =>
                        exportarCsv(
                          'ausencias-nos-cursos.csv',
                          ['Aluno', 'Telefone', 'E-mail', 'Empresa', 'Curso', 'Data do curso', 'Valor', 'Pagamento', 'Forma'],
                          ausentes.map((i) => [
                            i.aluno?.nome,
                            i.aluno?.telefone,
                            i.aluno?.email,
                            i.aluno?.empresa,
                            i.curso?.nome,
                            formatDate(i.curso?.data_inicio),
                            Number(i.valor),
                            i.status === 'pago' ? 'Pago' : 'Pendente',
                            i.forma?.nome,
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
                            <th>Curso</th>
                            <th>Data</th>
                            <th>Pagamento</th>
                            <th className="num">Valor</th>
                          </tr>
                        </thead>
                        <tbody>
                          {ausentes.map((i) => (
                            <tr key={i.id}>
                              <td>
                                {i.aluno?.nome}
                                {i.aluno?.empresa && (
                                  <div className="subtitle" style={{ margin: 0, fontSize: 12 }}>{i.aluno.empresa}</div>
                                )}
                              </td>
                              <td style={{ fontSize: 13 }}>
                                {i.aluno?.telefone}
                                {i.aluno?.email && (
                                  <div className="subtitle" style={{ margin: 0, fontSize: 12 }}>{i.aluno.email}</div>
                                )}
                              </td>
                              <td>
                                <Link className="cell-link" href={`/cursos/${i.curso_id}`}>
                                  {i.curso?.nome}
                                </Link>
                              </td>
                              <td>{formatDate(i.curso?.data_inicio)}</td>
                              <td>
                                <span className={'badge ' + (i.status === 'pago' ? 'badge-green' : 'badge-amber')}>
                                  {i.status === 'pago' ? 'Pago' : 'Pendente'}
                                </span>
                                {i.forma?.nome && (
                                  <div className="subtitle" style={{ margin: '4px 0 0', fontSize: 12 }}>{i.forma.nome}</div>
                                )}
                              </td>
                              <td className="num">{formatMoney(i.valor)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                <h2>Por curso</h2>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Curso</th>
                        <th>Data</th>
                        <th className="num">Inscritos</th>
                        <th className="num">Realizaram</th>
                        <th className="num">Ausentes</th>
                        <th className="num">Taxa de ausência</th>
                      </tr>
                    </thead>
                    <tbody>
                      {porCurso.map((l) => (
                        <tr key={l.curso.id}>
                          <td>{l.curso.nome}</td>
                          <td>{formatDate(l.curso.data_inicio)}</td>
                          <td className="num">{l.inscritos}</td>
                          <td className="num">{l.inscritos - l.ausentes}</td>
                          <td className="num">{l.ausentes}</td>
                          <td className="num">{pct(l.ausentes, l.inscritos)}</td>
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
