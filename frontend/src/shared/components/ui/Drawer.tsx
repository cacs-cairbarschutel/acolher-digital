import { X } from '@phosphor-icons/react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../utils/cn';

export type DrawerSize = 'sm' | 'md' | 'lg';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  size?: DrawerSize;
  modal?: boolean;
  closeOnEsc?: boolean;
  closeOnBackdropClick?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

const SIZE_CLASSES: Record<DrawerSize, string> = {
  sm: 'sm:max-w-[480px]',
  md: 'sm:max-w-[560px]',
  lg: 'sm:max-w-[640px]',
};

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Drawer genérico e acessível alinhado à Seção 9.2 do Design System v3.0.
 * Gerencia foco na abertura, confinamento por teclado (Tab/Shift+Tab),
 * fechamento por Escape (quando seguro) e restauração do foco ao fechar.
 */
export function Drawer({
  open,
  onClose,
  title,
  description,
  size = 'md',
  modal = true,
  closeOnEsc = true,
  closeOnBackdropClick = true,
  footer,
  children,
}: DrawerProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    triggerElementRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const previousOverflow = document.body.style.overflow;
    if (modal) {
      document.body.style.overflow = 'hidden';
    }

    const frameId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && closeOnEsc) {
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key === 'Tab' && modal && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frameId);
      document.removeEventListener('keydown', handleKeyDown);
      if (modal) {
        document.body.style.overflow = previousOverflow;
      }
      triggerElementRef.current?.focus();
    };
  }, [open, modal, closeOnEsc, onClose]);

  if (!open) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      {modal && (
        <div
          aria-hidden="true"
          onClick={closeOnBackdropClick ? onClose : undefined}
          className="fixed inset-0 bg-[var(--color-overlay-backdrop)] transition-opacity duration-[200ms]"
        />
      )}

      <div
        ref={panelRef}
        role="dialog"
        aria-modal={modal ? true : undefined}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          'relative z-10 flex h-full w-full flex-col border-l border-border-default',
          'bg-surface-primary text-text-primary shadow-[var(--shadow-level-3)]',
          SIZE_CLASSES[size],
        )}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border-default px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold leading-[1.35] text-text-primary">
              {title}
            </h2>
            {description && (
              <div id={descriptionId} className="mt-1 text-sm text-text-secondary">
                {description}
              </div>
            )}
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-text-secondary transition-colors duration-[160ms] hover:bg-surface-tertiary hover:text-text-primary"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="custom-scrollbar flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

        {footer && (
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border-default bg-surface-secondary px-5 py-4 sm:px-6">
            {footer}
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}
