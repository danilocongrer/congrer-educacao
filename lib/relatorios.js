import { supabase } from '@/lib/supabaseClient';

// O Supabase devolve no máximo 1000 linhas por consulta: busca em páginas até acabar.
async function buscarTudo(montarConsulta) {
  const pagina = 1000;
  let de = 0;
  const todos = [];
  for (;;) {
    const { data, error } = await montarConsulta().range(de, de + pagina - 1);
    if (error) throw error;
    todos.push(...(data || []));
    if (!data || data.length < pagina) return todos;
    de += pagina;
  }
}

// Carrega tudo o que os relatórios usam, já com os nomes relacionados.
export async function carregarBase() {
  const [cursos, inscricoes, custos] = await Promise.all([
    buscarTudo(() =>
      supabase.from('edu_cursos').select('id, nome, data_inicio, data_fim, valor, tipo_curso_id, realizacao_confirmada_em, tipo:edu_tipos_curso(nome)').order('id')
    ),
    buscarTudo(() =>
      supabase
        .from('edu_inscricoes')
        .select(
          'id, curso_id, aluno_id, valor, status, compareceu, data_inscricao, data_pagamento, forma_pagamento_id, vendedor_id, vendedor:edu_vendedores(nome), forma:edu_formas_pagamento(nome, taxa_percentual, taxa_fixa), aluno:edu_alunos(nome, telefone, email, empresa, profissao)'
        )
        .order('id')
    ),
    buscarTudo(() =>
      supabase.from('edu_custos').select('id, curso_id, valor, data, tipo_custo_id, tipo:edu_tipos_custo(nome)').order('id')
    ),
  ]);
  const cursoPorId = Object.fromEntries(cursos.map((c) => [c.id, c]));
  for (const i of inscricoes) i.curso = cursoPorId[i.curso_id];
  for (const k of custos) k.curso = cursoPorId[k.curso_id];
  return { cursos, inscricoes, custos };
}

// Data de referência do curso para os filtros de período: a data de início.
export function cursoNoFiltro(curso, f) {
  if (!curso) return false;
  if (f.curso && String(curso.id) !== String(f.curso)) return false;
  if (f.tipoCurso && String(curso.tipo_curso_id) !== String(f.tipoCurso)) return false;
  if (f.de && (!curso.data_inicio || curso.data_inicio < f.de)) return false;
  if (f.ate && (!curso.data_inicio || curso.data_inicio > f.ate)) return false;
  return true;
}

export function dataNoPeriodo(data, f) {
  if (!data) return false;
  if (f.de && data < f.de) return false;
  if (f.ate && data > f.ate) return false;
  return true;
}

export const soma = (lista, campo = 'valor') => lista.reduce((s, x) => s + Number(x[campo] || 0), 0);

// Desconto de uma inscrição em relação ao valor cheio do curso (nunca negativo).
export const descontoDe = (i) => Math.max(Number(i.curso?.valor || 0) - Number(i.valor || 0), 0);

export function agrupar(lista, chave) {
  const grupos = new Map();
  for (const item of lista) {
    const k = chave(item);
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(item);
  }
  return grupos;
}

export function pct(parte, todo) {
  if (!todo) return '—';
  return (parte / todo).toLocaleString('pt-BR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function nomeMes(chave) {
  // chave no formato AAAA-MM
  const [a, m] = chave.split('-');
  return `${MESES[Number(m) - 1]}/${a}`;
}

// Texto "Não informado" para agrupar campos vazios, com grafia padronizada.
export function rotulo(valor, vazio = 'Não informado') {
  const v = String(valor || '').trim();
  return v || vazio;
}

// Exporta linhas para CSV (abre no Excel com acentos corretos).
export function exportarCsv(nomeArquivo, cabecalho, linhas) {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : typeof v === 'number' ? String(v).replace('.', ',') : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [cabecalho, ...linhas].map((l) => l.map(esc).join(';')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  URL.revokeObjectURL(url);
}
