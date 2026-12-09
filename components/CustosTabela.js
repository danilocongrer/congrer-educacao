'use client';
import { supabase } from '@/lib/supabaseClient';
import { formatMoney, today } from '@/lib/format';

/**
 * Tabela de preenchimento de custos de um curso (um valor por tipo de custo).
 * Usada no formulário do curso e no lançamento em lote da tela de custos.
 */

// Monta as linhas da tabela.
// todos=false: só tipos marcados "aparece na tabela do curso" + tipos já lançados no curso.
// todos=true: todos os tipos de custo cadastrados.
export async function carregarLinhas(cursoId, todos = false) {
  const [tipos, custos] = await Promise.all([
    supabase.from('edu_tipos_custo').select('id, nome, exibir_no_curso').order('nome'),
    cursoId
      ? supabase.from('edu_custos').select('id, tipo_custo_id, valor').eq('curso_id', cursoId)
      : Promise.resolve({ data: [] }),
  ]);
  const error = tipos.error || custos.error;
  if (error) return { error };
  const porTipo = {};
  for (const c of custos.data || []) (porTipo[c.tipo_custo_id] ||= []).push(c);
  const linhas = (tipos.data || [])
    .filter((t) => todos || t.exibir_no_curso || porTipo[t.id])
    .map((t) => {
      const lanc = porTipo[t.id] || [];
      return { tipo: t, lancamentos: lanc, valor: lanc.length === 1 ? String(lanc[0].valor) : '' };
    });
  return { linhas };
}

// Grava as linhas: cria, altera ou remove o lançamento único de cada tipo.
// Tipos com mais de um lançamento não são alterados aqui.
export async function salvarLinhas(cursoId, linhas) {
  const inserir = [];
  for (const l of linhas || []) {
    if (l.lancamentos.length > 1) continue;
    const novo = l.valor === '' ? 0 : Number(l.valor);
    const atual = l.lancamentos[0];
    if (atual) {
      if (!novo) {
        const { error } = await supabase.from('edu_custos').delete().eq('id', atual.id);
        if (error) return { error };
      } else if (novo !== Number(atual.valor)) {
        const { error } = await supabase.from('edu_custos').update({ valor: novo }).eq('id', atual.id);
        if (error) return { error };
      }
    } else if (novo) {
      inserir.push({ curso_id: Number(cursoId), tipo_custo_id: l.tipo.id, valor: novo, data: today() });
    }
  }
  if (inserir.length) {
    const { error } = await supabase.from('edu_custos').insert(inserir);
    if (error) return { error };
  }
  return {};
}

function totalLinha(l) {
  return l.lancamentos.length > 1 ? l.lancamentos.reduce((a, c) => a + Number(c.valor), 0) : Number(l.valor || 0);
}

export default function CustosTabela({ linhas, onChange }) {
  if (!linhas) return <p className="empty">Carregando custos…</p>;

  const setValor = (tipoId, valor) => onChange(linhas.map((l) => (l.tipo.id === tipoId ? { ...l, valor } : l)));
  const total = linhas.reduce((s, l) => s + totalLinha(l), 0);

  return (
    <table className="cost-grid">
      <thead>
        <tr>
          <th>Tipo do custo</th>
          <th className="num" style={{ width: 170 }}>Valor (R$)</th>
        </tr>
      </thead>
      <tbody>
        {linhas.map((l) => (
          <tr key={l.tipo.id}>
            <td>{l.tipo.nome}</td>
            <td className="num">
              {l.lancamentos.length > 1 ? (
                <span title="Este tipo tem mais de um lançamento. Edite na lista de custos.">
                  {formatMoney(totalLinha(l))} <small className="subtitle">({l.lancamentos.length} lançamentos)</small>
                </span>
              ) : (
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  placeholder="0,00"
                  aria-label={`Valor de ${l.tipo.nome}`}
                  value={l.valor}
                  onChange={(e) => setValor(l.tipo.id, e.target.value)}
                />
              )}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td>Total de custos</td>
          <td className="num">{formatMoney(total)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
