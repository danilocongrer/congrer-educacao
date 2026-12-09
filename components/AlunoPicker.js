'use client';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { alunoFields } from '@/lib/alunoFields';
import Field from './Field';

/**
 * Busca de aluno pelo nome com opção de cadastrar um novo na hora.
 *
 * value:
 *   - { id, nome, ... }          aluno existente selecionado
 *   - { novo: true, nome, ... }  aluno novo, que será criado ao salvar a inscrição
 *   - null                        nada selecionado
 */
export default function AlunoPicker({ value, onChange }) {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const boxRef = useRef(null);

  useEffect(() => {
    const t = term.trim();
    if (t.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const like = `%${t.replace(/[%_]/g, '')}%`;
      const { data } = await supabase
        .from('edu_alunos')
        .select('id, nome, telefone, empresa, email, profissao')
        .or(`nome.ilike.${like},email.ilike.${like},telefone.ilike.${like}`)
        .order('nome')
        .limit(10);
      setResults(data || []);
      setHighlight(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [term]);

  useEffect(() => {
    const onDoc = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const options = [...results, { novoItem: true }];

  function choose(opt) {
    if (opt.novoItem) {
      onChange({ novo: true, nome: term.trim(), telefone: '', email: '', profissao: '', empresa: '' });
    } else {
      onChange(opt);
    }
    setOpen(false);
    setTerm('');
  }

  function onKeyDown(e) {
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(options[highlight]);
    }
  }

  if (value && !value.novo) {
    return (
      <div>
        <label>Aluno *</label>
        <div className="selected-chip">
          <span>
            <strong>{value.nome}</strong>
            {[value.telefone, value.empresa].filter(Boolean).length > 0 && (
              <span className="subtitle"> · {[value.telefone, value.empresa].filter(Boolean).join(' · ')}</span>
            )}
          </span>
          <button type="button" className="row-action" onClick={() => onChange(null)}>
            Trocar
          </button>
        </div>
      </div>
    );
  }

  if (value && value.novo) {
    return (
      <div className="inline-box">
        <h3>Novo aluno</h3>
        <div className="form-row">
          {alunoFields.map((f) => (
            <div key={f.name}>
              <Field field={f} value={value[f.name]} onChange={(n, v) => onChange({ ...value, [n]: v })} />
            </div>
          ))}
        </div>
        <button type="button" className="link-button" onClick={() => onChange(null)}>
          ← Voltar e buscar aluno já cadastrado
        </button>
      </div>
    );
  }

  return (
    <div className="autocomplete" ref={boxRef}>
      <label htmlFor="busca-aluno">Aluno *</label>
      <input
        id="busca-aluno"
        type="search"
        autoComplete="off"
        placeholder="Digite o nome do aluno para buscar…"
        value={term}
        onChange={(e) => {
          setTerm(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {open && term.trim().length >= 2 && (
        <ul className="autocomplete-list">
          {results.map((a, i) => (
            <li key={a.id} className={i === highlight ? 'hl' : ''} onMouseDown={() => choose(a)}>
              {a.nome}
              <small>{[a.telefone, a.email, a.empresa].filter(Boolean).join(' · ') || 'sem contato'}</small>
            </li>
          ))}
          {results.length === 0 && <li style={{ cursor: 'default' }}><small>Nenhum aluno encontrado com esse nome.</small></li>}
          <li
            className={'new' + (highlight === options.length - 1 ? ' hl' : '')}
            onMouseDown={() => choose({ novoItem: true })}
          >
            + Cadastrar novo aluno “{term.trim()}”
          </li>
        </ul>
      )}
    </div>
  );
}
