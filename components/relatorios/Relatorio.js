'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { carregarBase } from '@/lib/relatorios';
import { friendlyError } from '@/lib/format';
import useOptions from '@/components/useOptions';

/**
 * Estrutura comum dos relatórios: título, filtros, carregamento dos dados e impressão.
 *
 * filtros: quais filtros mostrar — 'periodo', 'tipoCurso', 'curso'
 * rotuloPeriodo: explica a que data o período se refere
 * extras: filtros próprios do relatório (elementos React)
 * children(base, filtros): função que desenha o conteúdo com os dados carregados
 */
export default function Relatorio({ titulo, descricao, filtros = [], rotuloPeriodo, extras, children }) {
  const [base, setBase] = useState(null);
  const [error, setError] = useState(null);
  const [f, setF] = useState({ de: '', ate: '', tipoCurso: '', curso: '' });
  const tipos = useOptions(filtros.includes('tipoCurso') ? 'edu_tipos_curso' : null);
  const cursos = useOptions(filtros.includes('curso') ? 'edu_cursos' : null);

  useEffect(() => {
    carregarBase()
      .then(setBase)
      .catch((e) => setError(friendlyError(e)));
  }, []);

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const temFiltro = f.de || f.ate || f.tipoCurso || f.curso;

  return (
    <div>
      <Link href="/relatorios" className="link-button no-print" style={{ textDecoration: 'none' }}>
        ← Relatórios
      </Link>
      <div className="page-header">
        <h1>{titulo}</h1>
        {base && (
          <button type="button" className="btn-secondary no-print" onClick={() => window.print()}>
            Imprimir
          </button>
        )}
      </div>
      {descricao && <p className="subtitle">{descricao}</p>}

      <div className="toolbar report-filters">
        {filtros.includes('periodo') && (
          <>
            <label>
              <span>{rotuloPeriodo || 'Período'}: de</span>
              <input type="date" value={f.de} onChange={set('de')} />
            </label>
            <label>
              <span>até</span>
              <input type="date" value={f.ate} onChange={set('ate')} />
            </label>
          </>
        )}
        {filtros.includes('tipoCurso') && (
          <select value={f.tipoCurso} onChange={set('tipoCurso')}>
            <option value="">Tipo de curso: todos</option>
            {tipos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>
        )}
        {filtros.includes('curso') && (
          <select value={f.curso} onChange={set('curso')}>
            <option value="">Curso: todos</option>
            {cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        )}
        {extras}
        {temFiltro && (
          <button
            type="button"
            className="row-action no-print"
            onClick={() => setF({ de: '', ate: '', tipoCurso: '', curso: '' })}
          >
            Limpar filtros
          </button>
        )}
      </div>

      {error && <div className="alert">{error}</div>}
      {!base && !error && <p className="empty">Carregando…</p>}
      {base && children(base, f)}
    </div>
  );
}

export function Stat({ label, value, className = '' }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={'stat-value ' + className}>{value}</div>
    </div>
  );
}

// Barra horizontal proporcional, para dar noção visual dentro das tabelas.
export function Barra({ valor, maximo, cor }) {
  const largura = maximo > 0 ? Math.max((valor / maximo) * 100, valor > 0 ? 2 : 0) : 0;
  return (
    <div className="bar-track" aria-hidden="true">
      <div className="bar-fill" style={{ width: `${largura}%`, background: cor }} />
    </div>
  );
}

export function BotaoCsv({ onClick }) {
  return (
    <button type="button" className="row-action no-print" onClick={onClick} style={{ marginBottom: 8 }}>
      Exportar planilha (CSV)
    </button>
  );
}

export function Vazio({ children = 'Nenhum dado encontrado com esses filtros.' }) {
  return <p className="empty">{children}</p>;
}
