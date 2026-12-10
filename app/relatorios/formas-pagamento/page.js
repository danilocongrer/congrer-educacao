'use client';
import { useState } from 'react';
import Relatorio, { Stat, Barra, BotaoCsv, Vazio } from '@/components/relatorios/Relatorio';
import { agrupar, cursoNoFiltro, pct, soma, exportarCsv } from '@/lib/relatorios';
import { descreverTaxa, formatMoney, taxaDe } from '@/lib/format';

const CORES = ['var(--brand-teal)', 'var(--accent)', 'var(--coral)', '#7a8fa3', '#c9a227', '#9b6bb3'];

export default function FormasPagamentoPage() {
  const [situacao, setSituacao] = useState('');
  return (
    <Relatorio
      titulo="Formas de pagamento"
      descricao="Participação de cada forma de pagamento na receita das inscrições."
      filtros={['periodo', 'tipoCurso', 'curso']}
      rotuloPeriodo="Início do curso"
      extras={
        <select value={situacao} onChange={(e) => setSituacao(e.target.value)} style={{ minWidth: 180 }}>
          <option value="">Pagas e pendentes</option>
          <option value="pago">Só pagas</option>
          <option value="pendente">Só pendentes</option>
        </select>
      }
    >
      {(base, f) => {
        const insc = base.inscricoes.filter(
          (i) => cursoNoFiltro(i.curso, f) && (!situacao || i.status === situacao)
        );
        if (!insc.length) return <Vazio />;
        const receita = soma(insc);
        const linhas = [...agrupar(insc, (i) => i.forma?.nome || 'Não informada')]
          .map(([nome, lista]) => ({
            nome,
            qtd: lista.length,
            receita: soma(lista),
            recebido: soma(lista.filter((i) => i.status === 'pago')),
            taxas: lista.reduce((s, i) => s + taxaDe(i.valor, i.forma), 0),
            regra: lista[0].forma ? descreverTaxa(lista[0].forma) : '—',
          }))
          .sort((a, b) => b.receita - a.receita);

        const taxas = soma(linhas, 'taxas');
        return (
          <>
            <div className="stat-grid">
              <Stat label="Receita" value={formatMoney(receita)} />
              <Stat label="Taxas" value={formatMoney(taxas)} className="negative" />
              <Stat label="Receita líquida" value={formatMoney(receita - taxas)} className="positive" />
              <Stat label="Inscrições" value={insc.length} />
              <Stat label="Ticket médio" value={formatMoney(receita / insc.length)} />
              <Stat label="Forma mais usada" value={linhas[0].nome} />
            </div>

            {/* Barra empilhada com a participação de cada forma */}
            <div className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', height: 22, borderRadius: 6, overflow: 'hidden', marginBottom: 10 }}>
                {linhas.map((l, idx) => (
                  <div
                    key={l.nome}
                    title={`${l.nome}: ${pct(l.receita, receita)}`}
                    style={{ width: `${receita ? (l.receita / receita) * 100 : 0}%`, background: CORES[idx % CORES.length] }}
                  />
                ))}
              </div>
              <div className="legend" style={{ flexWrap: 'wrap', marginBottom: 0 }}>
                {linhas.map((l, idx) => (
                  <span key={l.nome}>
                    <i style={{ background: CORES[idx % CORES.length] }} />
                    {l.nome} · {pct(l.receita, receita)}
                  </span>
                ))}
              </div>
            </div>

            <BotaoCsv
              onClick={() =>
                exportarCsv(
                  'formas-de-pagamento.csv',
                  ['Forma', 'Inscrições', 'Receita', '% da receita', 'Ticket médio', 'Recebido', 'Regra da taxa', 'Taxas', 'Líquido'],
                  linhas.map((l) => [l.nome, l.qtd, l.receita, pct(l.receita, receita), l.receita / l.qtd, l.recebido, l.regra, l.taxas, l.receita - l.taxas])
                )
              }
            />
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Forma de pagamento</th>
                    <th className="num">Inscrições</th>
                    <th className="num">Receita</th>
                    <th className="num">% da receita</th>
                    <th className="num">Ticket médio</th>
                    <th className="num">Já recebido</th>
                    <th className="num">Taxas</th>
                    <th className="num">Líquido</th>
                    <th style={{ width: '18%' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l, idx) => (
                    <tr key={l.nome}>
                      <td>{l.nome}</td>
                      <td className="num">{l.qtd}</td>
                      <td className="num">{formatMoney(l.receita)}</td>
                      <td className="num">{pct(l.receita, receita)}</td>
                      <td className="num">{formatMoney(l.receita / l.qtd)}</td>
                      <td className="num">{formatMoney(l.recebido)}</td>
                      <td className="num" title={l.regra}>{formatMoney(l.taxas)}</td>
                      <td className="num">{formatMoney(l.receita - l.taxas)}</td>
                      <td>
                        <Barra valor={l.receita} maximo={linhas[0].receita} cor={CORES[idx % CORES.length]} />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td className="num">{insc.length}</td>
                    <td className="num">{formatMoney(receita)}</td>
                    <td className="num">100%</td>
                    <td className="num">{formatMoney(receita / insc.length)}</td>
                    <td className="num">{formatMoney(soma(linhas, 'recebido'))}</td>
                    <td className="num">{formatMoney(taxas)}</td>
                    <td className="num">{formatMoney(receita - taxas)}</td>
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
