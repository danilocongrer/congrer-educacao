import { auth } from '@/lib/authServer';
import { bancoDoUsuario } from '@/lib/bancoServer';
import { mensagemDeSenha, SENHA_MINIMA } from '@/lib/senha';

// Administrador define a senha de outro usuário; a troca fica registrada no log do sistema.
export async function POST(request) {
  const { id, senha } = await request.json().catch(() => ({}));
  if (!id) return falha('Informe o usuário.', 400);
  if (String(senha || '').length < SENHA_MINIMA) return falha(mensagemDeSenha, 400);

  const { banco, ehAdmin } = await bancoDoUsuario();
  if (!ehAdmin) return falha('Apenas administradores podem definir senhas.', 403);

  const { error } = await auth.admin.setUserPassword({ userId: id, newPassword: senha });
  if (error) {
    console.error('Falha ao definir senha', error.code, error.message);
    return falha('Não foi possível definir a senha.', 502);
  }
  const registro = await banco.rpc('edu_registrar_senha', { p_id: id });
  if (registro.error) console.error('Senha definida, mas sem registro no log', registro.error.message);
  return Response.json({ ok: true });
}

function falha(erro, status) {
  return Response.json({ erro }, { status });
}
