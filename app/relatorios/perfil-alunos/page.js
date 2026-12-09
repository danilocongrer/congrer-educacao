'use client';
import { useState } from 'react';
import Relatorio, { Stat, Barra, BotaoCsv, Vazio } from '@/components/relatorios/Relatorio';
import { agrupar, cursoNoFiltro, rotulo, soma, exportarCsv } from '@/lib/relatorios';
import { formatMoney } from '@/lib/format';

// Agrupa por profissão ou empresa ignorando maiúsculas e espaços extras.
function ranking(insc, campo) {
  const grupos = agrupar(insc, (i) => rotulo(i.aluno?.[campo]).toLocaleLowerCase('pt-BR'));
  return [...grupos.values()]
    .map((lista) => ({
      nome: rotulo(lista[0].aluno?.[campo]),
      alunos: new Set(lista.map((i) => i.aluno_id)).size,
      inscricoes: lista.length,
      receita: soma(lista),
    }))
    .sort((a, b) => b.inscricoes - a.inscricoes || b.receita - a.receita);
}

function Tabela({ titulo, linhas, limite }) {
  const visiveis = limite ? linhas.slice(0, limite) : linhas;
  const maximo = linhas[0]?.inscricoes || 0;
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{titulo}</th>
            <th className="num">Alunos</th>
            <th className="num">Inscrições</th>
            <th className="num">Receita</th>
            <th style={{ width: '25%' }}></th>
          </tr>
        </thead>
        <tbody>
          {visiveis.map((l) => (
            <tr key={l.nome}>
              <td>{l.nome}</td>
              <td className="num">{l.alunos}</td>
              <td className="num">{l.inscricoes}</td>
              <td className="num">{formatMoney(l.receita)}</td>
              <td>
                <Barra valor={l.inscricoes} maximo={maximo} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PerfilAlunosPage() {
  const [limite, setLimite] = useState(20);
  return (
    <Relatorio
      titulo="Perfil dos alunos"
      descricao="Profissões e empresas que mais se inscrevem. Útil para o marketing e para oferecer cursos in company."
      filtros={['periodo', 'tipoCurso', 'curso']}
      rotuloPeriodo="Início do curso"
      extras={
        <select value={limite} onChange={(e) => setLimite(Number(e.target.value))} style={{ minWidth: 140 }}>
          <option value={10}>Top 10</option>
          <option value={20}>Top 20</option>
          <option value={50}>Top 50</option>
          <option value={0}>Mostrar todos</option>
        </select>
      }
    >
      {(base, f) => {
        const insc = base.inscricoes.filter((i) => cursoNoFiltro(i.curso, f));
        if (!insc.length) return <Vazio />;
        const profissoes = ranking(insc, 'profissao');
        const empresas = ranking(insc, 'empresa');
        const alunos = new Set(insc.map((i) => i.aluno_id)).size;
        const semEmpresa = empresas.find((e) => e.nome === 'Não informado');
        const empresasInformadas = empresas.filter((e) => e.nome !== 'Não informado');
        const empresasComVarios = empresasInformadas.filter((e) => e.alunos >= 2).length;

        return (
          <>
            <div className="stat-grid">
              <Stat label="Alunos" value={alunos} />
              <Stat label="Profissões diferentes" value={profissoes.filter((p) => p.nome !== 'Não informado').length} />
              <Stat label="Empresas diferentes" value={empresasInformadas.length} />
              <Stat label="Empresas com 2+ alunos" value={empresasComVarios} />
            </div>
            {semEmpresa && (
              <p className="subtitle">
                {semEmpresa.alunos} aluno(s) sem empresa informada. Completar o cadastro melhora este relatório.
              </p>
            )}

            <h2>Profissões</h2>
            <BotaoCsv
              onClick={() =>
                exportarCsv(
                  'perfil-profissoes.csv',
                  ['Profissão', 'Alunos', 'Inscrições', 'Receita'],
                  profissoes.map((l) => [l.nome, l.alunos, l.inscricoes, l.receita])
                )
              }
            />
            <Tabela titulo="Profissão" linhas={profissoes} limite={limite} />

            <h2>Empresas</h2>
            <p className="subtitle">Empresas com vários alunos são boas candidatas a uma turma in company.</p>
            <BotaoCsv
              onClick={() =>
                exportarCsv(
                  'perfil-empresas.csv',
                  ['Empresa', 'Alunos', 'Inscrições', 'Receita'],
                  empresas.map((l) => [l.nome, l.alunos, l.inscricoes, l.receita])
                )
              }
            />
            <Tabela titulo="Empresa" linhas={empresas} limite={limite} />
          </>
        );
      }}
    </Relatorio>
  );
}
