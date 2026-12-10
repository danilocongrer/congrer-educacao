// Telas do sistema usadas no controle de acesso dos usuários não administradores.
export const TELAS = [
  { key: 'painel', label: 'Painel', rota: '/' },
  { key: 'cursos', label: 'Cursos', rota: '/cursos', dica: 'Editar inclui custos do curso e realização' },
  { key: 'inscricoes', label: 'Inscrições', rota: '/inscricoes', dica: 'Editar inclui cadastrar aluno na inscrição' },
  { key: 'alunos', label: 'Alunos', rota: '/alunos' },
  { key: 'custos', label: 'Custos', rota: '/custos' },
  { key: 'relatorios', label: 'Relatórios', rota: '/relatorios', soVer: true },
  { key: 'configuracoes', label: 'Configurações', rota: '/tipos-curso', dica: 'Tipos de curso, tipos de custo, formas de pagamento e vendedores' },
];

export const NIVEIS = [
  { value: 'nenhum', label: 'Sem acesso' },
  { value: 'ver', label: 'Ver' },
  { value: 'editar', label: 'Ver e editar' },
];

// Permissões sugeridas para um novo vendedor.
export const PERMISSOES_VENDEDOR = {
  painel: 'nenhum',
  cursos: 'ver',
  inscricoes: 'editar',
  alunos: 'editar',
  custos: 'nenhum',
  relatorios: 'nenhum',
  configuracoes: 'nenhum',
};

const ROTAS_CONFIG = ['/tipos-curso', '/tipos-custo', '/formas-pagamento', '/vendedores'];
const ROTAS_ADMIN = ['/usuarios', '/log'];

function comeca(pathname, rota) {
  return pathname === rota || pathname.startsWith(rota + '/');
}

// Qual permissão uma rota exige: { tela } ou { admin: true }.
export function telaDaRota(pathname) {
  if (ROTAS_ADMIN.some((r) => comeca(pathname, r))) return { admin: true };
  if (ROTAS_CONFIG.some((r) => comeca(pathname, r))) return { tela: 'configuracoes' };
  if (pathname === '/') return { tela: 'painel' };
  const t = TELAS.find((x) => x.rota !== '/' && comeca(pathname, x.rota));
  return t ? { tela: t.key } : null;
}

export function criarPode(perfil) {
  return function pode(tela, nivel = 'ver') {
    if (!perfil || !perfil.ativo) return false;
    if (perfil.tipo === 'administrador') return true;
    const p = perfil.permissoes?.[tela] || 'nenhum';
    return nivel === 'ver' ? p === 'ver' || p === 'editar' : p === 'editar';
  };
}
