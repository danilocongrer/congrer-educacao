'use client';
import Relatorio, { Stat, Barra, BotaoCsv, Vazio } from '@/components/relatorios/Relatorio';
import { cursoNoFiltro, dataNoPeriodo, nomeMes, soma, exportarCsv } from '@/lib/relatorios';
import { formatMoney } from '@/lib/format';

// Recebido: pelo mês da data de pagamento.
// A receber: pelo mês de início do curso (quando se espera receber).
function calcular(base, f) {
  const semPeriodo = { ...f, de: '', ate: '' };
  const insc = base.inscricoes.filter((i) => cursoNoFiltro(i.curso, semPeriodo));
  const meses = {};
  const linha = (k) => (meses[k] ||= { mes: k, recebido: 0, aReceber: 0, qtdPagas: 0, qtdPendentes: 0 });

  for (const i of insc) {
    if (i.status === 'pago') {
      const data = i.data_pagamento || i.data_inscricao;
      if (!dataNoPeriodo(data, f)) continue;
      const l = linha(data.slice(0, 7));
      l.recebido += Number(i.valor);
      l.qtdPagas += 1;
    } else {
      const data = i.curso?.data_inicio || i.data_inscricao;
      if (!dataNoPeriodo(data, f)) continue;
      const l = linha(data.slice(0, 7));
      l.aReceber += Number(i.valor);
      l.qtdPendentes += 1;
    }
  }
  return Object.values(meses).sort((a, b) => a.mes.localeCompare(b.mes));
}

export default function FaturamentoMensalPage() {
  return (
    <Relatorio
      titulo="Faturamento por mês"
      descricao="Recebido conta no mês da data de pagamento. A receber conta no mês de início do curso."
      filtros={['periodo', 'tipoCurso', 'curso']}
    >
      {(base, f) => {
        const linhas = calcular(base, f);
        if (!linhas.length) return <Vazio />;
        const recebido = soma(linhas, 'recebido');
        const aReceber = soma(linhas, 'aReceber');
        const maximo = Math.max(...linhas.map((l) => l.recebido + l.aReceber));
        return (
          <>
            <div className="stat-grid">
              <Stat label="Recebido" value={formatMoney(recebido)} className="positive" />
              <Stat label="A receber" value={formatMoney(aReceber)} />
              <Stat label="Total" value={formatMoney(recebido + aReceber)} />
              <Stat label="Média recebida por mês" value={formatMoney(recebido / linhas.length)} />
            </div>
            <BotaoCsv
              onClick={() =>
                exportarCsv(
                  'faturamento-por-mes.csv',
                  ['Mês', 'Recebido', 'Inscrições pagas', 'A receber', 'Inscrições pendentes', 'Total'],
                  linhas.map((l) => [nomeMes(l.mes), l.recebido, l.qtdPagas, l.aReceber, l.qtdPendentes, l.recebido + l.aReceber])
                )
              }
            />
            <div className="legend">
              <span><i style={{ background: 'var(--brand-teal)' }} />Recebido</span>
              <span><i style={{ background: 'var(--coral)' }} />A receber</span>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Mês</th>
                    <th className="num">Recebido</th>
                    <th className="num">A receber</th>
                    <th className="num">Total</th>
                    <th style={{ width: '30%' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => (
                    <tr key={l.mes}>
                      <td>{nomeMes(l.mes)}</td>
                      <td className="num">
                        {formatMoney(l.recebido)} <small className="subtitle">({l.qtdPagas})</small>
                      </td>
                      <td className="num">
                        {formatMoney(l.aReceber)} <small className="subtitle">({l.qtdPendentes})</small>
                      </td>
                      <td className="num">{formatMoney(l.recebido + l.aReceber)}</td>
                      <td>
                        <Barra valor={l.recebido} maximo={maximo} />
                        <div style={{ height: 3 }} />
                        <Barra valor={l.aReceber} maximo={maximo} cor="var(--coral)" />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td className="num">{formatMoney(recebido)}</td>
                    <td className="num">{formatMoney(aReceber)}</td>
                    <td className="num">{formatMoney(recebido + aReceber)}</td>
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
