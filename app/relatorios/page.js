'use client';
import Link from 'next/link';

const relatorios = [
  {
    href: '/relatorios/rentabilidade-curso',
    titulo: 'Rentabilidade do curso',
    descricao: 'Recebido e a receber das inscrições, custos por tipo e o resultado de um curso.',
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
    href: '/relatorios/descontos',
    titulo: 'Descontos concedidos',
    descricao: 'Quanto se deixou de receber em relação ao valor cheio, por curso e por forma de pagamento.',
  },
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
    href: '/relatorios/formas-pagamento',
    titulo: 'Formas de pagamento',
    descricao: 'Participação de Pix, boleto, Kiwify e outras formas na receita.',
  },
  {
    href: '/relatorios/ausencias',
    titulo: 'Ausência nos cursos',
    descricao: 'Alunos inscritos que não realizaram o curso, a partir da confirmação de realização.',
  },
  {
    href: '/relatorios/ponto-equilibrio',
    titulo: 'Ponto de equilíbrio',
    descricao: 'Quantos inscritos cada curso precisa para cobrir os custos.',
  },
];

export default function RelatoriosPage() {
  return (
    <div>
      <div className="page-header">
        <h1>Relatórios</h1>
      </div>
      <div className="report-grid">
        {relatorios.map((r) => (
          <Link key={r.href} href={r.href} className="report-card">
            <h3>{r.titulo}</h3>
            <p>{r.descricao}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
