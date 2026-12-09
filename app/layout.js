import './globals.css';
import Shell from '@/components/Shell';

export const metadata = {
  title: 'Congrer Educação — Gestão de Turmas',
  description: 'Cursos, inscrições, alunos e custos da Congrer',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0c2f47',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
