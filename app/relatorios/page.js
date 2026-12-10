'use client';
import Link from 'next/link';

const areas = [
  {
    titulo: 'Financeiro',
    relatorios: [
      {
        href: '/relatorios/rentabilidade-curso',
        titulo: 'Rentabilidade do curso',
        descricao: 'Recebido e a receber das inscrições, taxas, custos por tipo e o resultado de um curso.',
      },
      {
        href: '/relatorios/ponto-equilibrio',
        titulo: 'Ponto de equilíbrio',
        descricao: 'Quantos inscritos cada curso precisa para cobrir os custos.',
      },
      {
        href: '/relatorios/faturamento-mensal',
        titulo: 'Faturamento por mês',
        descricao: 'O que foi recebido e o que falta receber, mês a mês.',
      },
      {
        href: '/relatorios/custos-consolidados',
        titulo: 'Custos consolidados',
        descricao: 'Gasto por tipo de custo no período e custo médio por aluno.',
      },
      {
        href: '/relatorios/formas-pagamento',
        titulo: 'Formas de pagamento',
        descricao: 'Participação de Pix, boleto, Kiwify e outras formas na receita, com taxas.',
      },
      {
        href: '/relatorios/descontos',
        titulo: 'Descontos concedidos',
        descricao: 'Quanto se deixou de receber em relação ao valor cheio, por curso e por forma de pagamento.',
      },
    ],
  },
  {
    titulo: 'Cursos/Alunos',
    relatorios: [
      {
        href: '/relatorios/perfil-alunos',
        titulo: 'Perfil dos alunos',
        descricao: 'Profissões e empresas que mais se inscrevem, para o marketing e para vender in company.',
      },
      {
        href: '/relatorios/alunos-recorrentes',
        titulo: 'Alunos recorrentes',
        descricao: 'Quem já fez mais de um curso, com contato, para oferecer novas turmas.',
      },
      {
        href: '/relatorios/vendas-vendedor',
        titulo: 'Vendas por vendedor',
        descricao: 'Inscrições, valor bruto, valor cobrado e descontos de cada vendedor no período.',
      },
      {
        href: '/relatorios/ausencias',
        titulo: 'Ausência nos cursos',
        descricao: 'Alunos inscritos que não realizaram o curso, a partir da confirmação de realização.',
      },
    ],
  },
];

export default function RelatoriosPage() {
  return (
    <div>
      <div className="page-header">
        <h1>Relatórios</h1>
      </div>
      {areas.map((area) => (
        <section key={area.titulo}>
          <h2>{area.titulo}</h2>
          <div className="report-grid">
            {area.relatorios.map((r) => (
              <Link key={r.href} href={r.href} className="report-card">
                <h3>{r.titulo}</h3>
                <p>{r.descricao}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
