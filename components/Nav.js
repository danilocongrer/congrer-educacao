'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

const links = [
  { href: '/', label: 'Painel' },
  { href: '/cursos', label: 'Cursos' },
  { href: '/inscricoes', label: 'Inscrições' },
  { href: '/alunos', label: 'Alunos' },
  { href: '/custos', label: 'Custos' },
  { href: '/relatorios', label: 'Relatórios' },
];

const cadastros = [
  { href: '/tipos-curso', label: 'Tipos de curso' },
  { href: '/tipos-custo', label: 'Tipos de custo' },
  { href: '/formas-pagamento', label: 'Formas de pagamento' },
];

function isActive(pathname, href) {
  return pathname === href || (href !== '/' && pathname.startsWith(href + '/'));
}

export default function Nav({ userEmail }) {
  const pathname = usePathname();
  const cadastroAtivo = cadastros.some((c) => isActive(pathname, c.href));
  const [open, setOpen] = useState(cadastroAtivo);
  const usuario = (userEmail || '').split('@')[0];

  useEffect(() => {
    if (cadastroAtivo) setOpen(true);
  }, [cadastroAtivo]);

  return (
    <nav className="sidebar">
      <Link href="/" className="sidebar-brand" aria-label="Congrer Educação — início">
        <img src="/brand/logo-vertical-branca.png" alt="Congrer Educação" className="sidebar-logo" />
        <img src="/brand/logo-icone-clara.png" alt="Congrer Educação" className="sidebar-logo-mobile" />
      </Link>
      <ul>
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className={isActive(pathname, l.href) ? 'active' : ''}>
              {l.label}
            </Link>
          </li>
        ))}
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
              {cadastros.map((l) => (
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
      </ul>
      <div className="sidebar-footer">
        <span>{usuario}</span>
        <button onClick={() => supabase.auth.signOut()}>Sair</button>
      </div>
    </nav>
  );
}
