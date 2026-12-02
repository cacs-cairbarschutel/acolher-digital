import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface MainContentProps {
  children: ReactNode;
  className?: string;
}

/**
 * Área principal de conteúdo alinhada à Seção 6.1 do Design System v3.0:
 * - Padding de referência: 16px em telas menores e 24px em desktop.
 * - Largura máxima de referência: 1440px.
 */
export function MainContent({ children, className }: MainContentProps) {
  return (
    <main
      id="conteudo-principal"
      tabIndex={-1}
      className={cn(
        'flex-1 overflow-x-hidden bg-surface-canvas px-4 py-5 md:px-6 md:py-6',
        'focus:outline-none',
        className,
      )}
    >
      <div className="mx-auto w-full max-w-[var(--content-max-width)]">{children}</div>
    </main>
  );
}
