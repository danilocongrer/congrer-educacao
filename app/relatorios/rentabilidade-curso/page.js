'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { formatDate, formatMoney, friendlyError, taxaDe } from '@/lib/format';
import useOptions from '@/components/useOptions';

function pct(parte, todo) {
  if (!todo) return '—';
  return (parte / todo).toLocaleString('pt-BR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export default function RentabilidadeCursoPage() {
  const cursos = useOptions('edu_cursos');
  const [cursoId, setCursoId] = useState('');
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setDados(null);
    setError(null);
    if (!cursoId) return;
    setLoading(true);
    (async () => {
      const [c, i, k] = await Promise.all([
        supabase.from('edu_cursos').select('*, tipo:edu_tipos_curso(nome)').eq('id', cursoId).single(),
        supabase.from('edu_inscricoes').select('valor, status, forma:edu_formas_pagamento(nome, taxa_percentual, taxa_fixa)').eq('curso_id', cursoId),
        supabase.from('edu_custos').select('valor, tipo:edu_tipos_custo(nome)').eq('curso_id', cursoId),
      ]);
      setLoading(false);
      const err = c.error || i.error || k.error;
      if (err) return setError(friendlyError(err));

      const insc = i.data || [];
      const soma = (arr) => arr.reduce((s, x) => s + Number(x.valor), 0);
      const pagas = insc.filter((x) => x.status === 'pago');
      const pendentes = insc.filter((x) => x.status !== 'pago');

      // Inscrições por forma de pagamento
      const formas = {};
      for (const x of insc) {
        const nome = x.forma?.nome || 'Não informada';
        formas[nome] ||= { nome, qtd: 0, recebido: 0, aReceber: 0, taxas: 0 };
        formas[nome].qtd += 1;
        formas[nome].taxas += taxaDe(x.valor, x.forma);
        if (x.status === 'pago') formas[nome].recebido += Number(x.valor);
        else formas[nome].aReceber += Number(x.valor);
      }

      // Custos por tipo
      const tipos = {};
      for (const x of k.data || []) {
        const nome = x.tipo?.nome || 'Sem tipo';
        tipos[nome] = (tipos[nome] || 0) + Number(x.valor);
      }

      const receita = soma(insc);
      const taxas = insc.reduce((s, x) => s + taxaDe(x.valor, x.forma), 0);
      const taxasPagas = pagas.reduce((s, x) => s + taxaDe(x.valor, x.forma), 0);
      const custos = soma(k.data || []);
      const valorCheio = Number(c.data.valor || 0) * insc.length;

      setDados({
        curso: c.data,
        qtd: insc.length,
        qtdPagas: pagas.length,
        recebido: soma(pagas),
        aReceber: soma(pendentes),
        receita,
        taxas,
        taxasPagas,
        descontos: Math.max(valorCheio - receita, 0),
        formas: Object.values(formas).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
        tipos: Object.entries(tipos)
          .map(([nome, valor]) => ({ nome, valor }))
          .sort((a, b) => b.valor - a.valor),
        custos,
      });
    })();
  }, [cursoId]);

  const resultado = dados ? dados.receita - dados.taxas - dados.custos : 0;
  const resultadoRealizado = dados ? dados.recebido - dados.taxasPagas - dados.custos : 0;

  return (
    <div>
      <Link href="/relatorios" className="link-button no-print" style={{ textDecoration: 'none' }}>
        ← Relatórios
      </Link>
      <div className="page-header">
        <h1>Rentabilidade do curso</h1>
        {dados && (
          <button type="button" className="btn-secondary no-print" onClick={() => window.print()}>
            Imprimir
          </button>
        )}
      </div>

      <div className="toolbar no-print">
        <select value={cursoId} onChange={(e) => setCursoId(e.target.value)} style={{ minWidth: 320 }}>
          <option value="">Escolha o curso…</option>
          {cursos.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert">{error}</div>}
      {loading && <p className="empty">Carregando…</p>}
      {!cursoId && <p className="empty">Escolha um curso para ver o relatório.</p>}

      {dados && (
        <>
          <div className="card">
            <h2 style={{ marginTop: 0 }}>{dados.curso.nome}</h2>
            <p className="subtitle" style={{ marginBottom: 0 }}>
              {[
                dados.curso.tipo?.nome,
                dados.curso.data_inicio && `${formatDate(dados.curso.data_inicio)} a ${formatDate(dados.curso.data_fim)}`,
                dados.curso.local,
                `Valor da inscrição: ${formatMoney(dados.curso.valor)}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <h2>Inscrições</h2>
          <div className="stat-grid">
            <Stat label="Inscritos" value={dados.qtd} />
            <Stat label={`Recebido (${dados.qtdPagas})`} value={formatMoney(dados.recebido)} className="positive" />
            <Stat label={`A receber (${dados.qtd - dados.qtdPagas})`} value={formatMoney(dados.aReceber)} />
            <Stat label="Total das inscrições" value={formatMoney(dados.receita)} />
          </div>
          {dados.descontos > 0 && (
            <p className="subtitle">
              Descontos concedidos: {formatMoney(dados.descontos)} em relação ao valor cheio do curso.
            </p>
          )}

          {dados.formas.length > 0 && (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Forma de pagamento</th>
                    <th className="num">Inscrições</th>
                    <th className="num">Recebido</th>
                    <th className="num">A receber</th>
                    <th className="num">Total</th>
                    <th className="num">Taxas</th>
                    <th className="num">Líquido</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.formas.map((f) => (
                    <tr key={f.nome}>
                      <td>{f.nome}</td>
                      <td className="num">{f.qtd}</td>
                      <td className="num">{formatMoney(f.recebido)}</td>
                      <td className="num">{formatMoney(f.aReceber)}</td>
                      <td className="num">{formatMoney(f.recebido + f.aReceber)}</td>
                      <td className="num">{formatMoney(f.taxas)}</td>
                      <td className="num">{formatMoney(f.recebido + f.aReceber - f.taxas)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td className="num">{dados.qtd}</td>
                    <td className="num">{formatMoney(dados.recebido)}</td>
                    <td className="num">{formatMoney(dados.aReceber)}</td>
                    <td className="num">{formatMoney(dados.receita)}</td>
                    <td className="num">{formatMoney(dados.taxas)}</td>
                    <td className="num">{formatMoney(dados.receita - dados.taxas)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          <h2>Custos por tipo</h2>
          {dados.tipos.length === 0 ? (
            <p className="empty">Nenhum custo lançado para este curso.</p>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Tipo do custo</th>
                    <th className="num">Valor</th>
                    <th className="num">% dos custos</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.tipos.map((t) => (
                    <tr key={t.nome}>
                      <td>{t.nome}</td>
                      <td className="num">{formatMoney(t.valor)}</td>
                      <td className="num">{pct(t.valor, dados.custos)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total de custos</td>
                    <td className="num">{formatMoney(dados.custos)}</td>
                    <td className="num">{dados.custos ? '100%' : '—'}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          <h2>Rentabilidade</h2>
          <div className="table-scroll">
            <table>
              <tbody>
                <tr>
                  <td>Total das inscrições</td>
                  <td className="num">{formatMoney(dados.receita)}</td>
                </tr>
                <tr>
                  <td>(−) Taxas das formas de pagamento</td>
                  <td className="num">{formatMoney(dados.taxas)}</td>
                </tr>
                <tr>
                  <td>(−) Total de custos</td>
                  <td className="num">{formatMoney(dados.custos)}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td>Resultado do curso</td>
                  <td className="num" style={{ color: resultado >= 0 ? 'var(--green)' : 'var(--red)' }}>
                    {formatMoney(resultado)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="stat-grid">
            <Stat
              label="Resultado do curso"
              value={formatMoney(resultado)}
              className={resultado >= 0 ? 'positive' : 'negative'}
            />
            <Stat label="Margem (resultado ÷ inscrições)" value={pct(resultado, dados.receita)} />
            <Stat label="Retorno sobre os custos" value={pct(resultado, dados.custos)} />
            <Stat
              label="Resultado já realizado (recebido − taxas − custos)"
              value={formatMoney(resultadoRealizado)}
              className={resultadoRealizado >= 0 ? 'positive' : 'negative'}
            />
          </div>
        </>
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
