import { auth } from '@/lib/authServer';
import { bancoDoUsuario } from '@/lib/bancoServer';
import { mensagemDeSenha, SENHA_MINIMA } from '@/lib/senha';

// Cria um usuário: o login na Neon Auth e o perfil em edu_usuarios. As duas etapas usam a
// sessão de quem pediu, então só administradores conseguem concluir.
export async function POST(request) {
  const { nome, email, senha, tipo, permissoes } = await request.json().catch(() => ({}));
  const nomeLimpo = String(nome || '').trim();
  const emailLimpo = String(email || '').trim().toLowerCase();
  if (!nomeLimpo || !emailLimpo) return falha('Informe o nome e o e-mail.', 400);
  if (String(senha || '').length < SENHA_MINIMA) return falha(mensagemDeSenha, 400);

  const { banco, ehAdmin } = await bancoDoUsuario();
  if (!ehAdmin) return falha('Apenas administradores podem criar usuários.', 403);

  const { data, error } = await auth.admin.createUser({
    email: emailLimpo,
    password: senha,
    name: nomeLimpo,
    role: 'user', // o gatilho de edu_usuarios ajusta conforme o tipo
  });
  if (error || !data?.user?.id) {
    const repetido = /exist/i.test(`${error?.code} ${error?.message}`);
    if (!repetido) console.error('Falha ao criar login', error?.code, error?.message);
    return falha(repetido ? 'Já existe um usuário com este e-mail.' : 'Não foi possível criar o login.', repetido ? 409 : 502);
  }

  const id = data.user.id;
  const perfil = await banco
    .from('edu_usuarios')
    .insert({ id, nome: nomeLimpo, email: emailLimpo, tipo, permissoes: permissoes || {} });
  if (perfil.error) {
    // Sem perfil o login não serve para nada: desfaz para o e-mail poder ser usado de novo.
    const desfeito = await auth.admin.removeUser({ userId: id });
    if (desfeito.error) console.error('Login sem perfil ficou criado', id, desfeito.error.message);
    console.error('Falha ao criar perfil', perfil.error.code, perfil.error.message);
    return falha('Não foi possível salvar o usuário.', 502);
  }
  return Response.json({ id });
}

function falha(erro, status) {
  return Response.json({ erro }, { status });
}
