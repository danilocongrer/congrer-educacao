'use client';
import { useState } from 'react';
import Link from 'next/link';
import { criarSenhaPeloLink } from '@/lib/auth';
import { mensagemDeSenha, SENHA_MINIMA } from '@/lib/senha';

// Aberta pelo link enviado por e-mail (primeiro acesso ou senha esquecida).
export default function NovaSenhaPage() {
  const [senha, setSenha] = useState('');
  const [confirma, setConfirma] = useState('');
  const [erro, setErro] = useState(null);
  const [ok, setOk] = useState(false);
  const [salvando, setSalvando] = useState(false);

  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    if (senha.length < SENHA_MINIMA) return setErro(mensagemDeSenha);
    if (senha !== confirma) return setErro('As senhas não conferem.');
    const token = new URLSearchParams(window.location.search).get('token');
    setSalvando(true);
    const { error } = token ? await criarSenhaPeloLink(token, senha) : { error: { status: 400 } };
    setSalvando(false);
    if (error) {
      return setErro(
        error.status === 400
          ? 'Este link não vale mais. Peça um novo na tela de login.'
          : 'Não foi possível salvar a senha. Tente novamente.'
      );
    }
    setOk(true);
  }

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={salvar}>
        <img src="/brand/logo-vertical.png" alt="Congrer Educação" className="login-logo" />
        <p className="login-subtitle">{ok ? 'Senha criada. Agora é só entrar.' : 'Crie sua nova senha'}</p>
        {!ok && (
          <>
            <label htmlFor="n-senha">Nova senha</label>
            <input id="n-senha" type="password" autoComplete="new-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
            <label htmlFor="n-conf">Repita a nova senha</label>
            <input id="n-conf" type="password" autoComplete="new-password" required value={confirma} onChange={(e) => setConfirma(e.target.value)} />
            <button type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar senha'}</button>
          </>
        )}
        {erro && <p className="error">{erro}</p>}
        <Link href="/login" className="login-link">Ir para o login</Link>
      </form>
    </div>
  );
}
