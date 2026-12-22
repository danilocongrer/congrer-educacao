import { NeonPostgrestClient, fetchWithToken } from '@neon/postgrest-js';
import { obterToken } from './auth';

// Banco na Neon, acessado pela Data API. O endereço é público por natureza: quem protege
// os dados são as políticas RLS de cada tabela, que identificam o usuário pelo token.
export const banco = new NeonPostgrestClient({
  dataApiUrl: process.env.NEXT_PUBLIC_NEON_DATA_API_URL,
  options: { global: { fetch: fetchWithToken(obterToken) } },
});
