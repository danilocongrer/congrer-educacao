'use client';
import Relatorio, { Stat, Barra, BotaoCsv, Vazio } from '@/components/relatorios/Relatorio';
import { agrupar, cursoNoFiltro, descontoDe, pct, soma, exportarCsv } from '@/lib/relatorios';
import { formatDate, formatMoney } from '@/lib/format';

function resumir(lista) {
  const cheio = lista.reduce((s, i) => s + Number(i.curso?.valor || 0), 0);
  const desconto = lista.reduce((s, i) => s + descontoDe(i), 0);
  const comDesconto = lista.filter((i) => descontoDe(i) > 0).length;
  return { qtd: lista.length, comDesconto, cheio, cobrado: soma(lista), desconto };
}

function Tabela({ titulo, linhas, total, maximo }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{titulo}</th>
            <th className="num">Inscrições</th>
            <th className="num">Com desconto</th>
            <th className="num">Valor cheio</th>
            <th className="num">Cobrado</th>
            <th className="num">Desconto</th>
            <th className="num">% de desconto</th>
            <th style={{ width: '14%' }}></th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={l.nome}>
              <td>
                {l.nome}
                {l.data && <div className="subtitle" style={{ margin: 0, fontSize: 12 }}>{formatDate(l.data)}</div>}
              </td>
              <td className="num">{l.qtd}</td>
              <td className="num">{l.comDesconto}</td>
              <td className="num">{formatMoney(l.cheio)}</td>
              <td className="num">{formatMoney(l.cobrado)}</td>
              <td className="num">{formatMoney(l.desconto)}</td>
              <td className="num">{pct(l.desconto, l.cheio)}</td>
              <td>
                <Barra valor={l.desconto} maximo={maximo} cor="var(--coral)" />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Total</td>
            <td className="num">{total.qtd}</td>
            <td className="num">{total.comDesconto}</td>
            <td className="num">{formatMoney(total.cheio)}</td>
            <td className="num">{formatMoney(total.cobrado)}</td>
            <td className="num">{formatMoney(total.desconto)}</td>
            <td className="num">{pct(total.desconto, total.cheio)}</td>
            <td></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export default function DescontosPage() {
  return (
    <Relatorio
      titulo="Descontos concedidos"
      descricao="Diferença entre o valor cheio do curso e o valor cobrado em cada inscrição."
      filtros={['periodo', 'tipoCurso', 'curso']}
      rotuloPeriodo="Início do curso"
    >
      {(base, f) => {
        const insc = base.inscricoes.filter((i) => cursoNoFiltro(i.curso, f));
        if (!insc.length) return <Vazio />;
        const total = resumir(insc);

        const porCurso = [...agrupar(insc, (i) => i.curso_id)]
          .map(([, lista]) => ({ nome: lista[0].curso?.nome, data: lista[0].curso?.data_inicio, ...resumir(lista) }))
          .sort((a, b) => b.desconto - a.desconto);
        const porForma = [...agrupar(insc, (i) => i.forma?.nome || 'Não informada')]
          .map(([nome, lista]) => ({ nome, ...resumir(lista) }))
          .sort((a, b) => b.desconto - a.desconto);

        return (
          <>
            <div className="stat-grid">
              <Stat label="Total de descontos" value={formatMoney(total.desconto)} className="negative" />
              <Stat label="% sobre o valor cheio" value={pct(total.desconto, total.cheio)} />
              <Stat label="Inscrições com desconto" value={`${total.comDesconto} de ${total.qtd}`} />
              <Stat
                label="Desconto médio (quem teve)"
                value={total.comDesconto ? formatMoney(total.desconto / total.comDesconto) : '—'}
              />
            </div>

            <h2>Por curso</h2>
            <BotaoCsv
              onClick={() =>
                exportarCsv(
                  'descontos-por-curso.csv',
                  ['Curso', 'Inscrições', 'Com desconto', 'Valor cheio', 'Cobrado', 'Desconto'],
                  porCurso.map((l) => [l.nome, l.qtd, l.comDesconto, l.cheio, l.cobrado, l.desconto])
                )
              }
            />
            <Tabela titulo="Curso" linhas={porCurso} total={total} maximo={porCurso[0]?.desconto || 0} />

            <h2>Por forma de pagamento</h2>
            <Tabela titulo="Forma de pagamento" linhas={porForma} total={total} maximo={porForma[0]?.desconto || 0} />
          </>
        );
      }}
    </Relatorio>
  );
}
