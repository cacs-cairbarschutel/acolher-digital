import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import logoSimbolo from '../../../assets/brand/logo-cacs-symbol.png';
import { cn } from '../../utils/cn';

export interface LinkRodapePublico {
  destino: string;
  rotulo: string;
}

export interface LayoutPaginaPublicaProps {
  rotuloAreaPrincipal: string;
  titulo?: string;
  subtitulo?: string;
  larguraMaxima?: 'md' | 'lg' | 'xl';
  linksRodape?: readonly LinkRodapePublico[];
  conteudoAbaixo?: ReactNode;
  children: ReactNode;
}

const CLASSES_LARGURA: Record<'md' | 'lg' | 'xl', string> = {
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
};

const LINKS_RODAPE_PADRAO: readonly LinkRodapePublico[] = [
  {
    destino: '/inscricao-acolhimento',
    rotulo: 'Inscrição de acolhimento (público)',
  },
];

/**
 * Shell compartilhado para todas as páginas públicas (Login, Recuperação/Redefinição de Senha
 * e Formulários Públicos de Inscrição de Pacientes e Voluntários) — `DESIGN.md` Seção 2.1.
 */
export function LayoutPaginaPublica({
  rotuloAreaPrincipal,
  titulo = 'AcolherDigital',
  subtitulo = 'Complexo Assistencial Cairbar Schutel (CACS)',
  larguraMaxima = 'lg',
  linksRodape = LINKS_RODAPE_PADRAO,
  conteudoAbaixo,
  children,
}: LayoutPaginaPublicaProps) {
  return (
    <div className="flex min-h-dvh flex-col justify-center bg-surface-canvas px-4 py-8 sm:px-6">
      <div className={cn('mx-auto w-full space-y-6', CLASSES_LARGURA[larguraMaxima])}>
        <header className="flex flex-col items-center text-center">
          <img
            src={logoSimbolo}
            alt="Símbolo oficial do Complexo Assistencial Cairbar Schutel"
            className="h-16 w-16 object-contain"
          />
          <h1 className="mt-3 text-[26px] font-bold leading-[1.25] tracking-tight text-text-primary sm:text-[28px]">
            {titulo}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">{subtitulo}</p>
        </header>

        <main aria-label={rotuloAreaPrincipal}>{children}</main>

        {conteudoAbaixo}

        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
          <span>Sigilo clínico e privacidade em conformidade com CFP e LGPD.</span>
          {linksRodape.length > 0 && (
            <div className="flex flex-wrap items-center gap-4">
              {linksRodape.map((link) => (
                <Link
                  key={`${link.destino}-${link.rotulo}`}
                  to={link.destino}
                  className="rounded-[var(--radius-control)] font-medium text-brand-blue-interactive underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
                >
                  {link.rotulo}
                </Link>
              ))}
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
