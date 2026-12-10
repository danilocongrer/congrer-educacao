'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { usePerfil } from './Perfil';
import AlterarSenha from './AlterarSenha';

const links = [
  { href: '/', label: 'Painel', tela: 'painel' },
  { href: '/cursos', label: 'Cursos', tela: 'cursos' },
  { href: '/inscricoes', label: 'Inscrições', tela: 'inscricoes' },
  { href: '/alunos', label: 'Alunos', tela: 'alunos' },
  { href: '/custos', label: 'Custos', tela: 'custos' },
  { href: '/relatorios', label: 'Relatórios', tela: 'relatorios' },
];

const cadastros = [
  { href: '/tipos-curso', label: 'Tipos de curso', tela: 'configuracoes' },
  { href: '/tipos-custo', label: 'Tipos de custo', tela: 'configuracoes' },
  { href: '/formas-pagamento', label: 'Formas de pagamento', tela: 'configuracoes' },
  { href: '/vendedores', label: 'Vendedores', tela: 'configuracoes' },
  { href: '/usuarios', label: 'Usuários', admin: true },
  { href: '/log', label: 'Log do sistema', admin: true },
];

function isActive(pathname, href) {
  return pathname === href || (href !== '/' && pathname.startsWith(href + '/'));
}

export default function Nav() {
  const pathname = usePathname();
  const { perfil, pode, ehAdmin } = usePerfil();
  const permitido = (l) => (l.admin ? ehAdmin : pode(l.tela, 'ver'));
  const menu = links.filter(permitido);
  const config = cadastros.filter(permitido);
  const cadastroAtivo = config.some((c) => isActive(pathname, c.href));
  const [open, setOpen] = useState(cadastroAtivo);
  const [trocarSenha, setTrocarSenha] = useState(false);

  useEffect(() => {
    if (cadastroAtivo) setOpen(true);
  }, [cadastroAtivo]);

  return (
    <>
    <nav className="sidebar">
      <Link href="/" className="sidebar-brand" aria-label="Congrer Educação — início">
        <img src="/brand/logo-vertical-branca.png" alt="Congrer Educação" className="sidebar-logo" />
        <img src="/brand/logo-icone-clara.png" alt="Congrer Educação" className="sidebar-logo-mobile" />
      </Link>
      <ul>
        {menu.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={isActive(pathname, l.href) ? 'active' : ''}>
              {l.label}
            </Link>
          </li>
        ))}
        {config.length > 0 && (
          <li className="nav-group">
            <button
              type="button"
              className={'nav-group-toggle' + (cadastroAtivo ? ' active' : '')}
              onClick={() => setOpen((o) => !o)}
            >
              Configurações <span className={'nav-group-arrow' + (open ? ' open' : '')}>▾</span>
            </button>
            {open && (
              <ul className="nav-submenu">
                {config.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className={isActive(pathname, l.href) ? 'active' : ''}
                      onClick={() => window.innerWidth <= 860 && setOpen(false)}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )}
      </ul>
      <div className="sidebar-footer">
        <span>
          {perfil?.nome}
          <br />
          <small style={{ opacity: 0.75 }}>{ehAdmin ? 'Administrador' : 'Vendedor'}</small>
        </span>
        <button onClick={() => setTrocarSenha(true)}>Alterar senha</button>
        <button onClick={() => supabase.auth.signOut()}>Sair</button>
      </div>
    </nav>
    {trocarSenha && <AlterarSenha onClose={() => setTrocarSenha(false)} />}
    </>
  );
}
