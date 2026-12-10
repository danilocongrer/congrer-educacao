'use client';
import { useEffect, useState } from 'react';

export const TAMANHOS = [10, 20, 50, 100];

/**
 * Paginação no navegador para listas já carregadas.
 * resetKey: quando muda (busca, filtros), volta para a página 1.
 */
export function usePaginacao(itens, resetKey) {
  const [pagina, setPagina] = useState(1);
  const [tamanho, setTamanho] = useState(10);
  const totalPaginas = Math.max(1, Math.ceil(itens.length / tamanho));

  useEffect(() => setPagina(1), [resetKey, tamanho]);
  useEffect(() => {
    if (pagina > totalPaginas) setPagina(totalPaginas);
  }, [pagina, totalPaginas]);

  const inicio = (pagina - 1) * tamanho;
  return {
    visiveis: itens.slice(inicio, inicio + tamanho),
    controle: { pagina, setPagina, tamanho, setTamanho, totalPaginas, total: itens.length, inicio },
  };
}

export default function Paginacao({ pagina, setPagina, tamanho, setTamanho, totalPaginas, total, inicio }) {
  if (total === 0) return null;
  const fim = Math.min(inicio + tamanho, total);
  return (
    <div className="pagination no-print">
      <span className="pagination-info">
        {inicio + 1}–{fim} de {total}
      </span>
      <label className="pagination-size">
        Por página
        <select value={tamanho} onChange={(e) => setTamanho(Number(e.target.value))}>
          {TAMANHOS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <div className="pagination-nav">
        <button type="button" className="icon-btn" title="Primeira página" disabled={pagina <= 1} onClick={() => setPagina(1)}>
          «
        </button>
        <button type="button" className="icon-btn" title="Página anterior" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}>
          ‹
        </button>
        <span className="pagination-page">
          Página {pagina} de {totalPaginas}
        </span>
        <button
          type="button"
          className="icon-btn"
          title="Próxima página"
          disabled={pagina >= totalPaginas}
          onClick={() => setPagina(pagina + 1)}
        >
          ›
        </button>
        <button
          type="button"
          className="icon-btn"
          title="Última página"
          disabled={pagina >= totalPaginas}
          onClick={() => setPagina(totalPaginas)}
        >
          »
        </button>
      </div>
    </div>
  );
}
