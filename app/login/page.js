'use client';
import { useState } from 'react';
import { entrar, pedirLinkDeSenha } from '@/lib/auth';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [pedindoLink, setPedindoLink] = useState(false); // primeiro acesso ou senha esquecida
  const [aviso, setAviso] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setAviso(null);
    setLoading(true);
    const endereco = email.trim().toLowerCase();
    const { error } = pedindoLink ? await pedirLinkDeSenha(endereco) : await entrar(endereco, senha);
    setLoading(false);
    if (pedindoLink) {
      if (error) return setError('Não foi possível enviar o link. Tente novamente.');
      return setAviso('Se este e-mail tiver cadastro, o link chega em alguns minutos. Confira também o spam.');
    }
    if (!error) return;
    setError(
      error.status === 401
        ? 'E-mail ou senha inválidos.'
        : error.status === 403
          ? 'Seu acesso está desativado. Fale com um administrador.'
          : 'Não foi possível entrar agora. Tente novamente.'
    );
  }

  function alternar() {
    setPedindoLink((v) => !v);
    setError(null);
    setAviso(null);
  }

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={handleSubmit}>
        <img src="/brand/logo-vertical.png" alt="Congrer Educação" className="login-logo" />
        <p className="login-subtitle">
          {pedindoLink ? 'Enviaremos um link para você criar sua senha' : 'Gestão de turmas'}
        </p>
        <label htmlFor="l-email">E-mail</label>
        <input
          id="l-email"
          type="email"
          required
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@email.com"
        />
        {!pedindoLink && (
          <>
            <label htmlFor="l-senha">Senha</label>
            <input
              id="l-senha"
              type="password"
              required
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
            />
          </>
        )}
        <button type="submit" disabled={loading}>
          {pedindoLink ? (loading ? 'Enviando…' : 'Enviar link') : loading ? 'Entrando…' : 'Entrar'}
        </button>
        {error && <p className="error">{error}</p>}
        {aviso && <p>{aviso}</p>}
        <a
          href="#"
          className="login-link"
          onClick={(e) => {
            e.preventDefault();
            alternar();
          }}
        >
          {pedindoLink ? 'Voltar para o login' : 'Primeiro acesso ou esqueci a senha'}
        </a>
      </form>
    </div>
  );
}
