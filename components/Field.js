'use client';
import useOptions from './useOptions';
import useDistinct from './useDistinct';

// Um campo de formulário genérico. type: text | email | tel | date | money | select | textarea
export default function Field({ field, value, onChange }) {
  const { name, label, type = 'text', required, options, placeholder, suggest } = field;
  const id = `f-${name}`;
  const opts = useOptions(type === 'select' ? options.table : null, options?.labelField || 'nome');
  const sugestoes = useDistinct(suggest?.table, suggest?.column || name);
  const set = (v) => onChange(name, v);

  // Ao sair do campo, se o texto bate com uma sugestão (ignorando maiúsculas e espaços),
  // usa a grafia já cadastrada.
  function padronizar(v) {
    if (!suggest || !v) return;
    const alvo = String(v).trim().toLocaleLowerCase('pt-BR');
    const igual = sugestoes.find((s) => s.toLocaleLowerCase('pt-BR') === alvo);
    if (igual && igual !== v) set(igual);
  }

  let input;
  if (type === 'select') {
    input = (
      <select id={id} required={required} value={value ?? ''} onChange={(e) => set(e.target.value)}>
        <option value="">Selecione…</option>
        {opts.map((o) => (
          <option key={o.id} value={o.id}>
            {o[options.labelField || 'nome']}
          </option>
        ))}
      </select>
    );
  } else if (type === 'checkbox') {
    return (
      <div>
        <label htmlFor={id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--text)', margin: '22px 0 12px' }}>
          <input id={id} type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} />
          {label}
        </label>
      </div>
    );
  } else if (type === 'textarea') {
    input = <textarea id={id} rows={3} value={value ?? ''} onChange={(e) => set(e.target.value)} />;
  } else if (type === 'percent') {
    input = (
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min="0"
        max="100"
        step="0.01"
        required={required}
        value={value ?? ''}
        placeholder="0,00"
        onChange={(e) => set(e.target.value)}
      />
    );
  } else if (type === 'money') {
    input = (
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        required={required}
        value={value ?? ''}
        placeholder="0,00"
        onChange={(e) => set(e.target.value)}
      />
    );
  } else {
    input = (
      <input
        id={id}
        type={type}
        required={required}
        value={value ?? ''}
        placeholder={placeholder}
        list={suggest ? `${id}-sugestoes` : undefined}
        autoComplete={suggest ? 'off' : undefined}
        onChange={(e) => set(e.target.value)}
        onBlur={(e) => padronizar(e.target.value)}
      />
    );
  }

  return (
    <div>
      <label htmlFor={id}>
        {label}
        {required ? ' *' : ''}
      </label>
      {input}
      {suggest && (
        <datalist id={`${id}-sugestoes`}>
          {sugestoes.map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      )}
    </div>
  );
}

// Converte os valores do formulário para o formato do banco (vazio → null, números).
export function toDb(fields, values) {
  const out = {};
  for (const f of fields) {
    let v = values[f.name];
    if (f.type === 'checkbox') {
      out[f.name] = !!v;
      continue;
    }
    if (typeof v === 'string') v = v.trim();
    if (v === '' || v === undefined) v = f.zeroIfEmpty ? 0 : null;
    if (v !== null && (f.type === 'money' || f.type === 'percent' || f.type === 'select')) v = Number(v);
    out[f.name] = v;
  }
  return out;
}
