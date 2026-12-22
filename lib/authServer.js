import { createNeonAuth } from '@neon/auth/next/server';

// Login (Neon Auth) no servidor. O navegador fala com /api/auth, no mesmo endereço do
// sistema, para que o cookie de sessão não seja bloqueado como cookie de terceiros.
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET },
});
