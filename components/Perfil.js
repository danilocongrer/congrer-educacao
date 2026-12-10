'use client';
import { createContext, useContext } from 'react';
import { criarPode } from '@/lib/permissoes';

// Perfil do usuário logado: { id, nome, email, tipo, ativo, permissoes, vendedorId }
export const PerfilContext = createContext(null);

export function usePerfil() {
  const perfil = useContext(PerfilContext);
  return {
    perfil,
    ehAdmin: perfil?.tipo === 'administrador' && perfil?.ativo,
    pode: criarPode(perfil),
  };
}
