'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { banco } from '@/lib/banco';
import { aoMudarSessao, obterSessao, sair } from '@/lib/auth';
import { TELAS, criarPode, telaDaRota } from '@/lib/permissoes';
import { PerfilContext } from './Perfil';
import Nav from './Nav';

const PUBLICAS = ['/login', '/nova-senha'];

export default function Shell({ children }) {
  const [session, setSession] = useState(undefined); // undefined = ainda carregando
  const [perfil, setPerfil] = useState(undefined); // undefined = carregando; null = sem perfil
  const [falha, setFalha] = useState(false); // sem comunicação com o servidor
  const router = useRouter();
  const pathname = usePathname();
  const userId = session?.user?.id;
  const publica = PUBLICAS.includes(pathname);

  useEffect(() => {
    obterSessao().then(({ sessao, error }) => (error ? setFalha(true) : setSession(sessao)));
    return aoMudarSessao(setSession);
  }, []);

  useEffect(() => {
    if (!userId) {
      setPerfil(undefined);
      return;
    }
    let cancelado = false;
    (async () => {
      const [{ data: u }, { data: v }] = await Promise.all([
        banco.from('edu_usuarios').select('*').eq('id', userId).maybeSingle(),
        banco.from('edu_vendedores').select('id').eq('usuario_id', userId).maybeSingle(),
      ]);
      if (!cancelado) setPerfil(u ? { ...u, vendedorId: v?.id ?? null } : null);
    })();
    return () => {
      cancelado = true;
    };
  }, [userId]);

  const pode = useMemo(() => criarPode(perfil), [perfil]);
  const ehAdmin = perfil?.tipo === 'administrador' && perfil?.ativo;
  const exigida = telaDaRota(pathname);
  const permitido = !exigida || (exigida.admin ? ehAdmin : pode(exigida.tela, 'ver'));
  const primeiraRota = TELAS.find((t) => pode(t.key, 'ver'))?.rota;

  useEffect(() => {
    if (session === null && !publica) router.replace('/login');
    if (session && pathname === '/login') router.replace('/');
  }, [session, publica, pathname, router]);

  // Tela sem permissão: leva para a primeira tela liberada.
  useEffect(() => {
    if (perfil && perfil.ativo && !permitido && primeiraRota && primeiraRota !== pathname) {
      router.replace(primeiraRota);
    }
  }, [perfil, permitido, primeiraRota, pathname, router]);

  if (publica && (session !== undefined || falha)) return children;
  if (falha && session === undefined) {
    return <div className="loading-screen">Sem conexão com o servidor. Recarregue a página para tentar de novo.</div>;
  }
  if (session === undefined) return <div className="loading-screen">Carregando…</div>;
  if (!session) return <div className="loading-screen">Redirecionando para login…</div>;
  if (perfil === undefined) return <div className="loading-screen">Carregando…</div>;

  if (!perfil || !perfil.ativo || !primeiraRota) {
    return (
      <div className="loading-screen" style={{ flexDirection: 'column', gap: 12 }}>
        <p>
          {!perfil || !perfil.ativo
            ? 'Seu acesso ao sistema não está ativo.'
            : 'Seu usuário ainda não tem acesso a nenhuma tela.'}{' '}
          Fale com um administrador.
        </p>
        <button onClick={sair}>Sair</button>
      </div>
    );
  }

  return (
    <PerfilContext.Provider value={perfil}>
      <div className="app-shell">
        <Nav />
        <main className="app-main">
          {permitido ? children : <p className="empty">Redirecionando…</p>}
        </main>
      </div>
    </PerfilContext.Provider>
  );
}
