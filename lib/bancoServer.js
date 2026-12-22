import { NeonPostgrestClient, fetchWithToken } from '@neon/postgrest-js';
import { auth } from './authServer';

// Banco no servidor, com as mesmas permissões (RLS) de quem está logado na requisição.
export async function bancoDoUsuario() {
  const { data } = await auth.token();
  const token = data?.token;
  if (!token) return { banco: null, ehAdmin: false };
  const banco = new NeonPostgrestClient({
    dataApiUrl: process.env.NEXT_PUBLIC_NEON_DATA_API_URL,
    options: { global: { fetch: fetchWithToken(async () => token) } },
  });
  const { data: ehAdmin } = await banco.rpc('edu_eh_admin');
  return { banco, ehAdmin: ehAdmin === true };
}
