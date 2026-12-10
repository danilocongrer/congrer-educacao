'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { descreverTaxa, formatMoney, friendlyError, taxaDe, today } from '@/lib/format';
import { alunoFields } from '@/lib/alunoFields';
import { toDb } from './Field';
import AlunoPicker from './AlunoPicker';
import useOptions from './useOptions';
import { usePerfil } from './Perfil';

/**
 * Formulário de inscrição. Se o aluno ainda não existir, ele é cadastrado
 * junto, no mesmo clique de "Salvar".
 *
 * inscricao: registro existente (edição) ou null (nova)
 * cursoId: curso fixo (quando aberto a partir da tela do curso)
 */
export default function InscricaoForm({ inscricao, cursoId, onSaved, onCancel }) {
  const cursos = useOptions('edu_cursos', 'nome', 'valor');
  const formas = useOptions('edu_formas_pagamento', 'nome', 'taxa_percentual, taxa_fixa');
  const todosVendedores = useOptions('edu_vendedores', 'nome', 'ativo');
  const { perfil } = usePerfil();
  const [vendedor, setVendedor] = useState(inscricao ? inscricao.vendedor_id ?? '' : perfil?.vendedorId ?? '');
  // Vendedores inativos só aparecem se já estiverem nesta inscrição.
  const vendedores = todosVendedores.filter((v) => v.ativo || String(v.id) === String(vendedor));
  const [aluno, setAluno] = useState(inscricao?.aluno ? { id: inscricao.aluno_id, ...inscricao.aluno } : null);
  const [curso, setCurso] = useState(inscricao?.curso_id ?? cursoId ?? '');
  const [forma, setForma] = useState(inscricao?.forma_pagamento_id ?? '');
  const [valor, setValor] = useState(inscricao?.valor ?? '');
  const [valorTocado, setValorTocado] = useState(!!inscricao);
  const [status, setStatus] = useState(inscricao?.status ?? 'pendente');
  const [data, setData] = useState(inscricao?.data_inscricao ?? today());
  const [dataPagamento, setDataPagamento] = useState(inscricao?.data_pagamento ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Ao escolher o curso, sugere o valor padrão dele (o usuário pode mudar para dar desconto).
  useEffect(() => {
    if (valorTocado || !curso) return;
    const c = cursos.find((x) => String(x.id) === String(curso));
    if (c) setValor(c.valor);
  }, [curso, cursos, valorTocado]);

  const cursoSelecionado = cursos.find((x) => String(x.id) === String(curso));
  const desconto = cursoSelecionado && valor !== '' ? Number(cursoSelecionado.valor) - Number(valor) : 0;
  const formaSelecionada = formas.find((x) => String(x.id) === String(forma));
  const taxa = taxaDe(valor, formaSelecionada);

  async function save(e) {
    e.preventDefault();
    setError(null);
    if (!aluno) return setError('Escolha um aluno ou cadastre um novo.');
    if (!vendedor) return setError('Informe o vendedor da inscrição.');
    if (aluno.novo && !aluno.nome?.trim()) return setError('Informe o nome do novo aluno.');
    setSaving(true);

    let alunoId = aluno.id;
    if (aluno.novo) {
      const { data: novo, error: errAluno } = await supabase
        .from('edu_alunos')
        .insert(toDb(alunoFields, aluno))
        .select('id, nome, telefone, empresa, email, profissao')
        .single();
      if (errAluno) {
        setSaving(false);
        return setError(friendlyError(errAluno));
      }
      alunoId = novo.id;
      setAluno(novo); // se a inscrição falhar, não cria o aluno duas vezes
    }

    const payload = {
      aluno_id: alunoId,
      curso_id: Number(curso),
      forma_pagamento_id: forma ? Number(forma) : null,
      vendedor_id: Number(vendedor),
      valor: Number(valor || 0),
      status,
      data_inscricao: data || today(),
      data_pagamento: status === 'pago' ? dataPagamento || today() : null,
    };
    const res = inscricao?.id
      ? await supabase.from('edu_inscricoes').update(payload).eq('id', inscricao.id)
      : await supabase.from('edu_inscricoes').insert(payload);
    setSaving(false);
    if (res.error) {
      if (res.error.code === '23505') return setError('Este aluno já está inscrito neste curso.');
      return setError(friendlyError(res.error));
    }
    onSaved();
  }

  return (
    <form className="form" onSubmit={save}>
      {!cursoId && (
        <>
          <label htmlFor="f-curso">Curso *</label>
          <select id="f-curso" required value={curso} onChange={(e) => setCurso(e.target.value)}>
            <option value="">Selecione…</option>
            {cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </>
      )}

      <AlunoPicker value={aluno} onChange={setAluno} />

      <label htmlFor="f-vendedor">Vendedor *</label>
      <select id="f-vendedor" required value={vendedor} onChange={(e) => setVendedor(e.target.value)}>
        <option value="">Selecione…</option>
        {vendedores.map((v) => (
          <option key={v.id} value={v.id}>
            {v.nome}
          </option>
        ))}
      </select>

      <div className="form-row">
        <div>
          <label htmlFor="f-forma">Forma de pagamento</label>
          <select id="f-forma" value={forma} onChange={(e) => setForma(e.target.value)}>
            <option value="">Selecione…</option>
            {formas.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="f-valor">Valor (R$) *</label>
          <input
            id="f-valor"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            required
            value={valor}
            onChange={(e) => {
              setValor(e.target.value);
              setValorTocado(true);
            }}
          />
        </div>
      </div>
      {taxa > 0 && (
        <p className="subtitle" style={{ marginTop: -8 }}>
          Taxa {formaSelecionada.nome} ({descreverTaxa(formaSelecionada)}): {formatMoney(taxa)} · valor líquido{' '}
          {formatMoney(Number(valor || 0) - taxa)}
        </p>
      )}
      {desconto > 0 && (
        <p className="subtitle" style={{ marginTop: -8 }}>
          Desconto de {desconto.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} sobre o valor do curso.
        </p>
      )}

      <div className="form-row">
        <div>
          <label htmlFor="f-status">Pagamento</label>
          <select
            id="f-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              if (e.target.value === 'pago' && !dataPagamento) setDataPagamento(today());
            }}
          >
            <option value="pendente">Pendente</option>
            <option value="pago">Pago</option>
          </select>
        </div>
        <div>
          <label htmlFor="f-data">Data da inscrição</label>
          <input id="f-data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </div>
        {status === 'pago' && (
          <div>
            <label htmlFor="f-data-pagamento">Data do pagamento</label>
            <input
              id="f-data-pagamento"
              type="date"
              value={dataPagamento}
              onChange={(e) => setDataPagamento(e.target.value)}
            />
          </div>
        )}
      </div>

      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button type="submit" disabled={saving}>
          {saving ? 'Salvando…' : 'Salvar inscrição'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
