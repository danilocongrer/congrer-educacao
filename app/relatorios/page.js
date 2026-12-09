'use client';
import Link from 'next/link';

const relatorios = [
  {
    href: '/relatorios/rentabilidade-curso',
    titulo: 'Rentabilidade do curso',
    descricao: 'Recebido e a receber das inscrições, custos por tipo e o resultado de um curso.',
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
