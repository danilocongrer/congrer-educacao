const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatMoney(v) {
  return brl.format(Number(v || 0));
}

export function formatDate(d) {
  if (!d) return '';
  const [y, m, day] = String(d).slice(0, 10).split('-');
  return `${day}/${m}/${y}`;
}

export function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Taxa cobrada pela forma de pagamento sobre um valor: percentual + valor fixo.
export function taxaDe(valor, forma) {
  if (!forma || !Number(valor)) return 0;
  return (Number(valor) * Number(forma.taxa_percentual || 0)) / 100 + Number(forma.taxa_fixa || 0);
}

// Descrição da taxa, ex.: "4,99% + R$ 2,49"
export function descreverTaxa(forma) {
  const p = Number(forma?.taxa_percentual || 0);
  const f = Number(forma?.taxa_fixa || 0);
  const partes = [];
  if (p) partes.push(p.toLocaleString('pt-BR', { maximumFractionDigits: 3 }) + '%');
  if (f) partes.push(formatMoney(f));
  return partes.length ? partes.join(' + ') : 'Sem taxa';
}

// Traduz erros do banco para mensagens que o usuário entende.
export function friendlyError(error) {
  if (!error) return null;
  if (error.code === '23503') {
    return 'Não é possível excluir: este registro está sendo usado em outro cadastro.';
  }
  if (error.code === '23505') {
    return 'Já existe um registro com esses dados.';
  }
  if (error.code === '42501') {
    return 'Você não tem permissão para fazer esta alteração.';
  }
  if (error.code === '23514') {
    return 'Algum valor está fora do permitido (ex.: data de fim antes do início ou valor negativo).';
  }
  return error.message || 'Ocorreu um erro. Tente novamente.';
}

// Remove acentos para buscas que ignoram acentuação.
export function normalize(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}
