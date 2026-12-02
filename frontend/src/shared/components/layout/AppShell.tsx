import { List } from '@phosphor-icons/react';
import { useState, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import logoSymbol from '../../../assets/brand/logo-cacs-symbol.png';
import { MainContent } from './MainContent';
import { Sidebar } from './Sidebar';

export interface AppShellProps {
  children?: ReactNode;
}

/**
 * Estrutura principal da aplicação (AppShell — DESIGN_v3.md Seção 6.1).
 * Combina SkipLink acessível, barra superior móvel (< 768px), Sidebar e MainContent.
 */
export function AppShell({ children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-dvh flex-col bg-surface-canvas md:flex-row">
      <a href="#conteudo-principal" className="skip-link">
        Pular para o conteúdo principal
      </a>

      {/* Cabeçalho móvel (< 768px) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border-default bg-surface-primary px-4 md:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menu de navegação"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-text-secondary transition-colors duration-[160ms] hover:bg-surface-tertiary hover:text-text-primary"
          >
            <List size={22} aria-hidden="true" />
          </button>

          <img
            src={logoSymbol}
            alt="Símbolo oficial do CACS"
            className="h-7 w-7 shrink-0 object-contain"
          />
          <span className="text-[15px] font-bold tracking-tight text-text-primary">
            AcolherDigital
          </span>
        </div>
      </header>

      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <MainContent>{children ?? <Outlet />}</MainContent>
    </div>
  );
}
