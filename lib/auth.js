// Login no navegador: tudo passa por /api/auth (Neon Auth).
let token = null; // { valor, expira } — usado nas consultas ao banco
let tokenEmAndamento = null;
const ouvintes = new Set();
const canal = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('congrer-sessao');

async function chamar(caminho, corpo) {
  try {
    const res = await fetch(`/api/auth/${caminho}`, {
      method: corpo ? 'POST' : 'GET',
      headers: corpo ? { 'Content-Type': 'application/json' } : undefined,
      body: corpo ? JSON.stringify(corpo) : undefined,
      cache: 'no-store',
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { data: null, error: { status: res.status, code: data?.code, message: data?.message } };
    return { data, error: null };
  } catch {
    return { data: null, error: { status: 0, message: 'Sem conexão com o servidor.' } };
  }
}

function avisar(sessao, outrasAbas = true) {
  token = null;
  ouvintes.forEach((f) => f(sessao));
  if (outrasAbas) canal?.postMessage('mudou');
}

canal?.addEventListener('message', async () => {
  const { sessao, error } = await obterSessao();
  if (!error) avisar(sessao, false);
});

// Sessão atual: { user, session } ou null. `error` só vem preenchido em falha de comunicação.
export async function obterSessao() {
  const { data, error } = await chamar('get-session');
  return { sessao: data?.user ? data : null, error: error?.status === 401 ? null : error };
}

// Avisa quando alguém entra ou sai, nesta aba ou em outra. Devolve a função que cancela o aviso.
export function aoMudarSessao(f) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}

export async function entrar(email, senha) {
  const { error } = await chamar('sign-in/email', { email, password: senha });
  if (error) return { error };
  const { sessao, error: erroSessao } = await obterSessao();
  if (sessao) avisar(sessao);
  return { error: sessao ? null : erroSessao || { message: 'Não foi possível abrir a sessão.' } };
}

export async function sair() {
  const { error } = await chamar('sign-out', {});
  if (!error) avisar(null);
  return { error };
}

export function alterarSenha(atual, nova) {
  return chamar('change-password', { currentPassword: atual, newPassword: nova, revokeOtherSessions: true });
}

// Envia por e-mail o link para criar uma nova senha.
export function pedirLinkDeSenha(email) {
  return chamar('request-password-reset', { email, redirectTo: `${window.location.origin}/nova-senha` });
}

export function criarSenhaPeloLink(tokenDoLink, senha) {
  return chamar('reset-password', { token: tokenDoLink, newPassword: senha });
}

function expiracao(jwt) {
  const corpo = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(corpo)).exp * 1000;
}

// Token de curta duração que identifica o usuário nas consultas ao banco.
export async function obterToken() {
  if (token && token.expira - Date.now() > 30_000) return token.valor;
  tokenEmAndamento ??= chamar('token').finally(() => {
    tokenEmAndamento = null;
  });
  const { data, error } = await tokenEmAndamento;
  if (data?.token) {
    token = { valor: data.token, expira: expiracao(data.token) };
    return token.valor;
  }
  if (error?.status === 401) {
    avisar(null, false); // sessão expirou: volta para o login
    return null;
  }
  throw new Error(error?.message || 'Sem conexão com o servidor.');
}
