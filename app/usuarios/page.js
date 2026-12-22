'use client';
import { useCallback, useEffect, useState } from 'react';
import { banco } from '@/lib/banco';
import { friendlyError } from '@/lib/format';
import { mensagemDeSenha, SENHA_MINIMA } from '@/lib/senha';
import { NIVEIS, PERMISSOES_VENDEDOR, TELAS } from '@/lib/permissoes';
import Modal from '@/components/Modal';
import { EditIcon } from '@/components/Icons';
import { usePerfil } from '@/components/Perfil';

// Ações que mexem no login passam pelo servidor do sistema.
async function enviar(rota, corpo) {
  try {
    const res = await fetch(rota, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    if (res.ok) return { error: null };
    const { erro } = await res.json().catch(() => ({}));
    return { error: { message: erro } };
  } catch {
    return { error: { message: 'Sem conexão com o servidor.' } };
  }
}

export default function UsuariosPage() {
  const { perfil } = usePerfil();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null fechado, {} novo, row edição
  const [senhaDe, setSenhaDe] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await banco.from('edu_usuarios').select('*').order('nome');
    setLoading(false);
    if (error) return setError(friendlyError(error));
    setError(null);
    setRows(data || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function resumo(u) {
    if (u.tipo === 'administrador') return 'Acesso total';
    const partes = TELAS.map((t) => {
      const p = u.permissoes?.[t.key] || 'nenhum';
      if (p === 'nenhum') return null;
      return `${t.label}${p === 'editar' ? ' (edita)' : ' (vê)'}`;
    }).filter(Boolean);
    return partes.length ? partes.join(', ') : 'Nenhuma tela liberada';
  }

  return (
    <div>
      <div className="page-header">
        <h1>Usuários</h1>
        <button type="button" onClick={() => setEditing({})}>
          + Novo usuário
        </button>
      </div>
      <p className="subtitle">
        Administradores têm acesso a tudo. Para vendedores, escolha o que cada um pode ver ou editar.
      </p>
      {error && <div className="alert">{error}</div>}
      {loading ? (
        <p className="empty">Carregando…</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Tipo</th>
                <th>Acesso</th>
                <th>Situação</th>
                <th style={{ width: 150 }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>{u.nome}</td>
                  <td>{u.email}</td>
                  <td>{u.tipo === 'administrador' ? 'Administrador' : 'Vendedor'}</td>
                  <td style={{ fontSize: 13 }}>{resumo(u)}</td>
                  <td>
                    {u.ativo ? (
                      <span className="badge badge-green">Ativo</span>
                    ) : (
                      <span className="badge badge-red">Desativado</span>
                    )}
                  </td>
                  <td>
                    <div className="icon-actions">
                      <button type="button" className="link-button" style={{ padding: 0 }} onClick={() => setSenhaDe(u)}>
                        Definir senha
                      </button>
                      <button className="icon-btn" title="Editar" onClick={() => setEditing(u)}>
                        <EditIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? 'Editar usuário' : 'Novo usuário'} onClose={() => setEditing(null)}>
          <UsuarioForm
            usuario={editing.id ? editing : null}
            ehVoce={editing.id === perfil?.id}
            onCancel={() => setEditing(null)}
            onSaved={async () => {
              setEditing(null);
              await load();
            }}
          />
        </Modal>
      )}
      {senhaDe && <DefinirSenha usuario={senhaDe} onClose={() => setSenhaDe(null)} />}
    </div>
  );
}

function UsuarioForm({ usuario, ehVoce, onSaved, onCancel }) {
  const [nome, setNome] = useState(usuario?.nome ?? '');
  const [email, setEmail] = useState(usuario?.email ?? '');
  const [senha, setSenha] = useState('');
  const [tipo, setTipo] = useState(usuario?.tipo ?? 'vendedor');
  const [ativo, setAtivo] = useState(usuario?.ativo ?? true);
  const [permissoes, setPermissoes] = useState({ ...PERMISSOES_VENDEDOR, ...(usuario?.permissoes || {}) });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function save(e) {
    e.preventDefault();
    setError(null);
    if (!nome.trim()) return setError('Informe o nome.');
    setSaving(true);
    let res;
    if (usuario) {
      res = await banco
        .from('edu_usuarios')
        .update({ nome: nome.trim(), tipo, ativo, permissoes })
        .eq('id', usuario.id);
    } else {
      if (senha.length < SENHA_MINIMA) {
        setSaving(false);
        return setError(mensagemDeSenha);
      }
      res = await enviar('/api/usuarios', { nome, email, senha, tipo, permissoes });
    }
    setSaving(false);
    if (res.error) return setError(friendlyError(res.error));
    onSaved();
  }

  return (
    <form className="form" onSubmit={save}>
      <div className="form-row">
        <div>
          <label htmlFor="u-nome">Nome *</label>
          <input id="u-nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div>
          <label htmlFor="u-email">E-mail (login) *</label>
          <input
            id="u-email"
            type="email"
            required
            disabled={!!usuario}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>
      <div className="form-row">
        {!usuario && (
          <div>
            <label htmlFor="u-senha">Senha inicial *</label>
            <input
              id="u-senha"
              type="password"
              autoComplete="new-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </div>
        )}
        <div>
          <label htmlFor="u-tipo">Tipo</label>
          <select id="u-tipo" value={tipo} disabled={ehVoce} onChange={(e) => setTipo(e.target.value)}>
            <option value="administrador">Administrador</option>
            <option value="vendedor">Vendedor</option>
          </select>
        </div>
        {usuario && (
          <div>
            <label htmlFor="u-ativo">Situação</label>
            <select
              id="u-ativo"
              value={ativo ? '1' : '0'}
              disabled={ehVoce}
              onChange={(e) => setAtivo(e.target.value === '1')}
            >
              <option value="1">Ativo</option>
              <option value="0">Desativado (não consegue entrar)</option>
            </select>
          </div>
        )}
      </div>
      {ehVoce && <p className="subtitle">Você não pode mudar o seu próprio tipo nem se desativar.</p>}

      {tipo === 'vendedor' ? (
        <>
          <h3>Controle de acesso</h3>
          <table className="permissoes-tabela">
            <tbody>
              {TELAS.map((t) => (
                <tr key={t.key}>
                  <td>
                    {t.label}
                    {t.dica && <div className="subtitle" style={{ margin: 0, fontSize: 12 }}>{t.dica}</div>}
                  </td>
                  <td>
                    <select
                      value={permissoes[t.key] || 'nenhum'}
                      onChange={(e) => setPermissoes((p) => ({ ...p, [t.key]: e.target.value }))}
                    >
                      {NIVEIS.filter((n) => !(t.soVer && n.value === 'editar')).map((n) => (
                        <option key={n.value} value={n.value}>
                          {n.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!usuario && (
            <p className="subtitle">O usuário vendedor já entra no cadastro de vendedores automaticamente.</p>
          )}
        </>
      ) : (
        <p className="subtitle">Administradores acessam tudo, incluindo usuários e o log do sistema.</p>
      )}

      {error && <p className="error">{error}</p>}
      <div className="form-actions">
        <button type="submit" disabled={saving}>
          {saving ? 'Salvando…' : 'Salvar'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function DefinirSenha({ usuario, onClose }) {
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState(null);
  const [ok, setOk] = useState(false);
  const [salvando, setSalvando] = useState(false);

  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    if (senha.length < SENHA_MINIMA) return setErro(mensagemDeSenha);
    setSalvando(true);
    const { error } = await enviar('/api/usuarios/senha', { id: usuario.id, senha });
    setSalvando(false);
    if (error) return setErro(friendlyError(error));
    setOk(true);
  }

  return (
    <Modal title={`Definir senha de ${usuario.nome}`} onClose={onClose}>
      {ok ? (
        <>
          <p>Senha definida. Passe a nova senha para {usuario.nome}.</p>
          <div className="form-actions">
            <button type="button" onClick={onClose}>Fechar</button>
          </div>
        </>
      ) : (
        <form className="form" onSubmit={salvar}>
          <label htmlFor="d-senha">Nova senha</label>
          <input id="d-senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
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
