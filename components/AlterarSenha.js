'use client';
import { useState } from 'react';
import { alterarSenha } from '@/lib/auth';
import { mensagemDeSenha, SENHA_MINIMA } from '@/lib/senha';
import Modal from './Modal';

export default function AlterarSenha({ onClose }) {
  const [atual, setAtual] = useState('');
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
    setSalvando(true);
    const { error } = await alterarSenha(atual, senha);
    setSalvando(false);
    if (error) {
      return setErro(
        error.code === 'INVALID_PASSWORD' ? 'A senha atual está incorreta.' : 'Não foi possível alterar a senha. Tente novamente.'
      );
    }
    setOk(true);
  }

  return (
    <Modal title="Alterar minha senha" onClose={onClose}>
      {ok ? (
        <>
          <p>Senha alterada com sucesso.</p>
          <div className="form-actions">
            <button type="button" onClick={onClose}>Fechar</button>
          </div>
        </>
      ) : (
        <form className="form" onSubmit={salvar}>
          <label htmlFor="s-atual">Senha atual</label>
          <input id="s-atual" type="password" autoComplete="current-password" required value={atual} onChange={(e) => setAtual(e.target.value)} />
          <label htmlFor="s-nova">Nova senha</label>
          <input id="s-nova" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          <label htmlFor="s-conf">Repita a nova senha</label>
          <input id="s-conf" type="password" autoComplete="new-password" value={confirma} onChange={(e) => setConfirma(e.target.value)} />
          {erro && <p className="error">{erro}</p>}
          <div className="form-actions">
            <button type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
