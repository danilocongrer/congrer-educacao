'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { formatDate, formatMoney, friendlyError } from '@/lib/format';
import { NIVEIS, TELAS } from '@/lib/permissoes';
import Paginacao from '@/components/Paginacao';

const TABELAS = [
  { value: 'edu_inscricoes', label: 'Inscrições' },
  { value: 'edu_cursos', label: 'Cursos' },
  { value: 'edu_alunos', label: 'Alunos' },
  { value: 'edu_custos', label: 'Custos' },
  { value: 'edu_vendedores', label: 'Vendedores' },
  { value: 'edu_usuarios', label: 'Usuários' },
  { value: 'edu_tipos_curso', label: 'Tipos de curso' },
  { value: 'edu_tipos_custo', label: 'Tipos de custo' },
  { value: 'edu_formas_pagamento', label: 'Formas de pagamento' },
];

const VERBOS = { cadastro: 'cadastrou', alteracao: 'alterou', exclusao: 'excluiu' };

// Nome de cada campo nas frases do log.
const CAMPOS = {
  nome: 'nome',
  email: 'e-mail',
  telefone: 'telefone',
  profissao: 'profissão',
  empresa: 'empresa',
  data_inicio: 'início',
  data_fim: 'fim',
  local: 'local',
  tipo_curso_id: 'tipo de curso',
  valor: 'valor',
  realizacao_confirmada_em: 'realização confirmada em',
  curso_id: 'curso',
  tipo_custo_id: 'tipo do custo',
  data: 'data',
  descricao: 'descrição',
  aluno_id: 'aluno',
  forma_pagamento_id: 'forma de pagamento',
  vendedor_id: 'vendedor',
  status: 'pagamento',
  data_inscricao: 'data da inscrição',
  data_pagamento: 'data do pagamento',
  compareceu: 'realizou o curso',
  taxa_percentual: 'taxa (%)',
  taxa_fixa: 'taxa fixa',
  exibir_no_curso: 'aparece na tabela do curso',
  tipo: 'tipo',
  ativo: 'situação',
  permissoes: 'acesso',
};
const IGNORAR = new Set(['id', 'created_at']);
const REFERENCIAS = {
  curso_id: 'edu_cursos',
  aluno_id: 'edu_alunos',
  forma_pagamento_id: 'edu_formas_pagamento',
  vendedor_id: 'edu_vendedores',
  tipo_curso_id: 'edu_tipos_curso',
  tipo_custo_id: 'edu_tipos_custo',
};

function dataHora(iso) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  );
}

function valorLegivel(campo, v, nomes) {
  if (v === null || v === undefined || v === '') {
    return campo === 'compareceu' ? 'não confirmado' : 'vazio';
  }
  if (REFERENCIAS[campo]) return nomes[REFERENCIAS[campo]]?.[v] || `#${v}`;
  if (campo === 'valor' || campo === 'taxa_fixa') return formatMoney(v);
  if (campo === 'taxa_percentual') return Number(v).toLocaleString('pt-BR') + '%';
  if (campo === 'realizacao_confirmada_em') return dataHora(v);
  if (campo === 'data' || campo.startsWith('data_')) return formatDate(v);
  if (campo === 'status') return v === 'pago' ? 'Pago' : 'Pendente';
  if (campo === 'ativo') return v ? 'ativo' : 'inativo';
  if (campo === 'tipo') return v === 'administrador' ? 'Administrador' : 'Vendedor';
  if (typeof v === 'boolean') return v ? 'sim' : 'não';
  return String(v);
}

function nivel(v) {
  return (NIVEIS.find((n) => n.value === (v || 'nenhum')) || NIVEIS[0]).label.toLowerCase();
}

// Lista do que mudou numa alteração, em frases curtas.
function mudancas(item, nomes) {
  if (item.acao !== 'alteracao' || !item.antes || !item.depois) return [];
  const linhas = [];
  for (const campo of Object.keys(item.depois)) {
    if (IGNORAR.has(campo)) continue;
    const a = item.antes[campo];
    const d = item.depois[campo];
    if (JSON.stringify(a) === JSON.stringify(d)) continue;
    if (campo === 'permissoes') {
      for (const t of TELAS) {
        if ((a?.[t.key] || 'nenhum') !== (d?.[t.key] || 'nenhum')) {
          linhas.push({ campo: `acesso a ${t.label}`, de: nivel(a?.[t.key]), para: nivel(d?.[t.key]) });
        }
      }
      continue;
    }
    linhas.push({
      campo: CAMPOS[campo] || campo,
      de: valorLegivel(campo, a, nomes),
      para: valorLegivel(campo, d, nomes),
    });
  }
  return linhas;
}

export default function LogPage() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [usuarios, setUsuarios] = useState([]);
  const [nomes, setNomes] = useState({});
  const [filtro, setFiltro] = useState({ usuario: '', tabela: '', acao: '', de: '', ate: '' });
  const [pagina, setPagina] = useState(1);
  const [tamanho, setTamanho] = useState(20);

  // Nomes para traduzir ids (curso, aluno, vendedor...) nas alterações.
  useEffect(() => {
    supabase
      .from('edu_usuarios')
      .select('id, nome')
      .order('nome')
      .then(({ data }) => setUsuarios(data || []));
    (async () => {
      const mapa = {};
      await Promise.all(
        Object.values(REFERENCIAS).map(async (t) => {
          const m = {};
          for (let de = 0; ; de += 1000) {
            const { data } = await supabase.from(t).select('id, nome').range(de, de + 999);
            (data || []).forEach((r) => (m[r.id] = r.nome));
            if (!data || data.length < 1000) break;
          }
          mapa[t] = m;
        })
      );
      setNomes(mapa);
    })();
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('edu_log')
      .select('*', { count: 'exact' })
      .order('criado_em', { ascending: false })
      .order('id', { ascending: false });
    if (filtro.usuario) q = q.eq('usuario_id', filtro.usuario);
    if (filtro.tabela) q = q.eq('tabela', filtro.tabela);
    if (filtro.acao) q = q.eq('acao', filtro.acao);
    if (filtro.de) q = q.gte('criado_em', new Date(filtro.de + 'T00:00:00').toISOString());
    if (filtro.ate) {
      const fim = new Date(filtro.ate + 'T00:00:00');
      fim.setDate(fim.getDate() + 1);
      q = q.lt('criado_em', fim.toISOString());
    }
    const inicio = (pagina - 1) * tamanho;
    const { data, count, error } = await q.range(inicio, inicio + tamanho - 1);
    setLoading(false);
    if (error) return setError(friendlyError(error));
    setError(null);
    setRows(data || []);
    setTotal(count || 0);
  }, [filtro, pagina, tamanho]);

  useEffect(() => {
    load();
  }, [load]);

  function mudarFiltro(campo, valor) {
    setPagina(1);
    setFiltro((f) => ({ ...f, [campo]: valor }));
  }

  const totalPaginas = Math.max(1, Math.ceil(total / tamanho));

  return (
    <div>
      <div className="page-header">
        <h1>Log do sistema</h1>
      </div>
      <p className="subtitle">Quem cadastrou, alterou ou excluiu o quê, do mais recente para o mais antigo.</p>

      <div className="toolbar">
        <select value={filtro.usuario} onChange={(e) => mudarFiltro('usuario', e.target.value)}>
          <option value="">Usuário: todos</option>
          {usuarios.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nome}
            </option>
          ))}
        </select>
        <select value={filtro.tabela} onChange={(e) => mudarFiltro('tabela', e.target.value)}>
          <option value="">Cadastro: todos</option>
          {TABELAS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <select value={filtro.acao} onChange={(e) => mudarFiltro('acao', e.target.value)}>
          <option value="">Ação: todas</option>
          <option value="cadastro">Cadastros</option>
          <option value="alteracao">Alterações</option>
          <option value="exclusao">Exclusões</option>
        </select>
        <label className="pagination-size">
          De
          <input type="date" value={filtro.de} onChange={(e) => mudarFiltro('de', e.target.value)} />
        </label>
        <label className="pagination-size">
          Até
          <input type="date" value={filtro.ate} onChange={(e) => mudarFiltro('ate', e.target.value)} />
        </label>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="card">
        {loading ? (
          <p className="empty">Carregando…</p>
        ) : rows.length === 0 ? (
          <p className="empty">Nenhum registro no log para esses filtros.</p>
        ) : (
          <ul className="log-lista">
            {rows.map((item) => {
              const lista = mudancas(item, nomes);
              return (
                <li key={item.id} className="log-item">
                  <div className="log-quando">{dataHora(item.criado_em)}</div>
                  <div>
                    <div className="log-frase">
                      <b>{item.usuario_nome}</b> {VERBOS[item.acao]} {item.objeto}
                      {lista.length === 0 ? '.' : ':'}
                    </div>
                    {lista.length > 0 && (
                      <ul className="log-mudancas">
                        {lista.map((m, i) => (
                          <li key={i}>
                            {m.campo}: de {m.de} para <b>{m.para}</b>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {!loading && (
        <Paginacao
          pagina={pagina}
          setPagina={setPagina}
          tamanho={tamanho}
          setTamanho={(t) => {
            setTamanho(t);
            setPagina(1);
          }}
          totalPaginas={totalPaginas}
          total={total}
          inicio={(pagina - 1) * tamanho}
        />
      )}
    </div>
  );
}
