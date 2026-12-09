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

// Traduz erros do banco para mensagens que o usuário entende.
export function friendlyError(error) {
  if (!error) return null;
  if (error.code === '23503') {
    return 'Não é possível excluir: este registro está sendo usado em outro cadastro.';
  }
  if (error.code === '23505') {
    return 'Já existe um registro com esses dados.';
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
