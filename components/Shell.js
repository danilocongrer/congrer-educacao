'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import Nav from './Nav';

export default function Shell({ children }) {
  const [session, setSession] = useState(undefined); // undefined = ainda carregando
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, sess) => {
      setSession(sess);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === null && pathname !== '/login') {
      router.replace('/login');
    }
    if (session && pathname === '/login') {
      router.replace('/');
    }
  }, [session, pathname, router]);

  if (session === undefined) {
    return <div className="loading-screen">Carregando…</div>;
  }

  if (pathname === '/login') {
    return children;
  }

  if (!session) {
    return <div className="loading-screen">Redirecionando para login…</div>;
  }

  return (
    <div className="app-shell">
      <Nav userEmail={session.user.email} />
      <main className="app-main">{children}</main>
    </div>
  );
}
