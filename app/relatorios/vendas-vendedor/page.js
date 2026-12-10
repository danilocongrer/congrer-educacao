'use client';
import Relatorio, { Stat, Barra, BotaoCsv, Vazio } from '@/components/relatorios/Relatorio';
import { agrupar, cursoNoFiltro, descontoDe, pct, soma, exportarCsv } from '@/lib/relatorios';
import { formatMoney } from '@/lib/format';

function resumir(lista) {
  const bruto = lista.reduce((s, i) => s + Number(i.curso?.valor || 0), 0);
  const desconto = lista.reduce((s, i) => s + descontoDe(i), 0);
  return { qtd: lista.length, bruto, cobrado: soma(lista), desconto };
}

export default function VendasVendedorPage() {
  return (
    <Relatorio
      titulo="Vendas por vendedor"
      descricao="Inscrições vendidas por cada vendedor. Valor bruto é o valor cheio do curso; valor cobrado é o valor da inscrição."
      filtros={['periodo', 'tipoCurso', 'curso']}
      rotuloPeriodo="Início do curso"
    >
      {(base, f) => {
        const insc = base.inscricoes.filter((i) => cursoNoFiltro(i.curso, f));
        if (!insc.length) return <Vazio />;
        const total = resumir(insc);
        const linhas = [...agrupar(insc, (i) => i.vendedor_id || 0)]
          .map(([id, lista]) => ({ id, nome: lista[0].vendedor?.nome || 'Sem vendedor', ...resumir(lista) }))
          .sort((a, b) => b.cobrado - a.cobrado);
        const maximo = linhas[0]?.cobrado || 0;
        const comVendedor = linhas.filter((l) => l.id);

        return (
          <>
            <div className="stat-grid">
              <Stat label="Inscrições" value={total.qtd} />
              <Stat label="Valor bruto" value={formatMoney(total.bruto)} />
              <Stat label="Valor cobrado" value={formatMoney(total.cobrado)} className="positive" />
              <Stat label="Descontos" value={formatMoney(total.desconto)} className="negative" />
              <Stat label="Vendedores com vendas" value={comVendedor.length} />
            </div>

            <BotaoCsv
              onClick={() =>
                exportarCsv(
                  'vendas-por-vendedor.csv',
                  ['Vendedor', 'Inscrições', 'Valor bruto', 'Valor cobrado', 'Descontos', '% de desconto'],
                  linhas.map((l) => [l.nome, l.qtd, l.bruto, l.cobrado, l.desconto, pct(l.desconto, l.bruto)])
                )
              }
            />
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Vendedor</th>
                    <th className="num">Inscrições</th>
                    <th className="num">Valor bruto</th>
                    <th className="num">Valor cobrado</th>
                    <th className="num">Descontos</th>
                    <th className="num">% de desconto</th>
                    <th className="num">% das vendas</th>
                    <th style={{ width: '14%' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => (
                    <tr key={l.id}>
                      <td>{l.id ? l.nome : <span className="subtitle" style={{ margin: 0 }}>{l.nome}</span>}</td>
                      <td className="num">{l.qtd}</td>
                      <td className="num">{formatMoney(l.bruto)}</td>
                      <td className="num">{formatMoney(l.cobrado)}</td>
                      <td className="num">{formatMoney(l.desconto)}</td>
                      <td className="num">{pct(l.desconto, l.bruto)}</td>
                      <td className="num">{pct(l.cobrado, total.cobrado)}</td>
                      <td>
                        <Barra valor={l.cobrado} maximo={maximo} />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td className="num">{total.qtd}</td>
                    <td className="num">{formatMoney(total.bruto)}</td>
                    <td className="num">{formatMoney(total.cobrado)}</td>
                    <td className="num">{formatMoney(total.desconto)}</td>
                    <td className="num">{pct(total.desconto, total.bruto)}</td>
                    <td className="num">{total.cobrado ? '100,0%' : '—'}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        );
      }}
    </Relatorio>
  );
}
