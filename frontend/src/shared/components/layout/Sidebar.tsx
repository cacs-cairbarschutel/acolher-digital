import {
  CalendarBlank,
  Files,
  Gear,
  HandHeart,
  House,
  Key,
  ListNumbers,
  ShieldCheck,
  SidebarSimple,
  SignOut,
  UserCircle,
  Users,
  X,
  type IconWeight,
} from '@phosphor-icons/react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useNavigate } from 'react-router-dom';
import logoSymbol from '../../../assets/brand/logo-cacs-symbol.png';
import {
  LOGOUT_NAVIGATION_ITEM,
  NAVIGATION_ITEMS,
  NAVIGATION_SECTIONS,
  type NavIconName,
} from '../../../config/navigation';
import { useAuth } from '../../hooks/useAuth';
import { useRBAC } from '../../hooks/useRBAC';
import { cn } from '../../utils/cn';
import { getInitials } from '../../utils/initials';

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'acolher_sidebar_collapsed';

interface RailTooltipState {
  label: string;
  shortcut?: string;
  top: number;
  left: number;
}

export interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function renderNavIcon(name: NavIconName, isActive: boolean): ReactNode {
  const weight: IconWeight = isActive ? 'duotone' : 'regular';
  const props = { size: 20, weight, 'aria-hidden': true as const, className: 'shrink-0' };

  switch (name) {
    case 'House':
      return <House {...props} />;
    case 'ListNumbers':
      return <ListNumbers {...props} />;
    case 'Users':
      return <Users {...props} />;
    case 'CalendarBlank':
      return <CalendarBlank {...props} />;
    case 'HandHeart':
      return <HandHeart {...props} />;
    case 'ShieldCheck':
      return <ShieldCheck {...props} />;
    case 'Key':
      return <Key {...props} />;
    case 'Files':
      return <Files {...props} />;
    case 'Gear':
      return <Gear {...props} />;
    case 'UserCircle':
      return <UserCircle {...props} />;
    case 'SignOut':
      return <SignOut {...props} />;
  }
}

function readStoredCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName.toLowerCase();
  return (
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select' ||
    target.isContentEditable
  );
}

/**
 * Navegação lateral oficial conforme DESIGN_v3.md Seção 6.1 e Requisitos de Navegação.
 * - Desktop (>= 768px): alterna entre expandida (256px) e Rail recolhido (72px) com Ctrl/Cmd+B.
 * - Mobile (< 768px): drawer sobreposto sempre expandido.
 * - Itens filtrados exclusivamente pela matriz RBAC centralizada.
 */
export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { user, logout } = useAuth();
  const { canAccess, roleMetadata } = useRBAC();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState<boolean>(() => readStoredCollapsed());
  const [tooltip, setTooltip] = useState<RailTooltipState | null>(null);

  const isMac = useMemo(
    () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform),
    [],
  );
  const toggleShortcutLabel = isMac ? '⌘B' : 'Ctrl+B';

  const toggleCollapsed = useCallback(() => {
    setCollapsed((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
      } catch {
        // Ignora indisponibilidade de storage
      }
      return next;
    });
    setTooltip(null);
  }, []);

  // Atalho global Ctrl+B / Cmd+B (DESIGN_v3 Seção 6.1)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        if (isEditableElement(event.target)) return;
        if (window.innerWidth < 768) return;
        event.preventDefault();
        toggleCollapsed();
      } else if (event.key === 'Escape' && mobileOpen) {
        onCloseMobile();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleCollapsed, mobileOpen, onCloseMobile]);

  const sectionsWithItems = useMemo(() => {
    return NAVIGATION_SECTIONS.map((section) => {
      const items = NAVIGATION_ITEMS.filter(
        (item) => item.section === section.key && canAccess(item.access),
      );
      return {
        ...section,
        items,
        hasLogout: section.key === 'conta',
      };
    }).filter((section) => section.items.length > 0 || section.hasLogout);
  }, [canAccess]);

  const handleLogout = useCallback(() => {
    setTooltip(null);
    onCloseMobile();
    logout();
    navigate('/login', { replace: true });
  }, [logout, navigate, onCloseMobile]);

  const showRailTooltip = useCallback(
    (
      event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>,
      label: string,
      shortcut?: string,
    ) => {
      if (!collapsed || mobileOpen) return;
      const rect = event.currentTarget.getBoundingClientRect();
      setTooltip({
        label,
        shortcut,
        top: rect.top + rect.height / 2,
        left: rect.right + 10,
      });
    },
    [collapsed, mobileOpen],
  );

  const hideRailTooltip = useCallback(() => {
    setTooltip(null);
  }, []);

  const userName = user?.nome ?? 'Usuário';
  const roleLabel = roleMetadata?.nome ?? 'Perfil não identificado';
  const initials = getInitials(userName);

  function renderSidebarContent(isRailMode: boolean, isMobileDrawer: boolean) {
    return (
      <div className="flex h-full flex-col bg-surface-primary text-text-primary">
        {/* Cabeçalho fixo com marca oficial CACS */}
        <div
          className={cn(
            'flex shrink-0 border-b border-border-default',
            isRailMode
              ? 'flex-col items-center gap-2 px-2 py-3.5'
              : 'items-center justify-between gap-2.5 px-4 py-3.5',
          )}
        >
          <div className={cn('flex min-w-0 items-center', isRailMode ? 'justify-center' : 'gap-2.5')}>
            <img
              src={logoSymbol}
              alt="Símbolo oficial do Complexo Assistencial Cairbar Schutel"
              className="h-9 w-9 shrink-0 object-contain"
            />

            {!isRailMode && (
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[15px] font-bold tracking-tight text-text-primary">
                  AcolherDigital
                </p>
                <p className="truncate text-xs font-medium text-text-muted">
                  CACS • Cairbar Schutel
                </p>
              </div>
            )}
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fechar menu de navegação"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-text-secondary transition-colors duration-[160ms] hover:bg-surface-tertiary hover:text-text-primary"
            >
              <X size={20} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-expanded={!collapsed}
              aria-controls="sidebar-primary-nav"
              aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
              onMouseEnter={(e) =>
                showRailTooltip(e, 'Expandir menu lateral', toggleShortcutLabel)
              }
              onMouseLeave={hideRailTooltip}
              onFocus={(e) => showRailTooltip(e, 'Expandir menu lateral', toggleShortcutLabel)}
              onBlur={hideRailTooltip}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-text-secondary transition-colors duration-[160ms] hover:bg-surface-tertiary hover:text-text-primary"
            >
              <SidebarSimple size={20} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Lista de navegação com rolagem independente */}
        <nav
          id={isMobileDrawer ? 'sidebar-mobile-nav' : 'sidebar-primary-nav'}
          aria-label="Navegação principal"
          className={cn(
            'custom-scrollbar flex-1 overflow-y-auto overflow-x-hidden py-3',
            isRailMode ? 'px-2' : 'px-3',
          )}
        >
          {sectionsWithItems.map((section, sectionIndex) => (
            <div key={section.key} className={cn(sectionIndex > 0 && 'mt-4')}>
              {isRailMode ? (
                <>
                  <span className="sr-only">{section.label}</span>
                  {sectionIndex > 0 && (
                    <hr
                      aria-hidden="true"
                      className="mx-2 mb-3 border-t border-border-default"
                    />
                  )}
                </>
              ) : (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                  {section.label}
                </p>
              )}

              <ul className="space-y-1">
                {section.items.map((item) => (
                  <li key={item.id}>
                    <NavLink
                      to={item.route}
                      onClick={() => {
                        if (isMobileDrawer) onCloseMobile();
                      }}
                      aria-label={isRailMode ? item.label : undefined}
                      onMouseEnter={(e) => showRailTooltip(e, item.label)}
                      onMouseLeave={hideRailTooltip}
                      onFocus={(e) => showRailTooltip(e, item.label)}
                      onBlur={hideRailTooltip}
                      className={({ isActive }) =>
                        cn(
                          'relative flex min-h-10 items-center rounded-[var(--radius-control)] text-sm transition-colors duration-[160ms]',
                          isRailMode ? 'justify-center px-0' : 'gap-3 px-3 py-2',
                          isActive
                            ? 'bg-brand-blue-soft font-semibold text-brand-blue-interactive before:absolute before:bottom-1.5 before:left-0 before:top-1.5 before:w-1 before:rounded-r-full before:bg-brand-blue-interactive'
                            : 'font-medium text-text-secondary hover:bg-surface-tertiary hover:text-text-primary',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {renderNavIcon(item.icon, isActive)}
                          {!isRailMode && <span className="truncate">{item.label}</span>}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}

                {/* Ação Sair posicionada imediatamente após Meu Perfil (Seção 9.1 / 9.2) */}
                {section.hasLogout && (
                  <li>
                    <button
                      type="button"
                      onClick={handleLogout}
                      aria-label={isRailMode ? LOGOUT_NAVIGATION_ITEM.label : undefined}
                      onMouseEnter={(e) => showRailTooltip(e, LOGOUT_NAVIGATION_ITEM.label)}
                      onMouseLeave={hideRailTooltip}
                      onFocus={(e) => showRailTooltip(e, LOGOUT_NAVIGATION_ITEM.label)}
                      onBlur={hideRailTooltip}
                      className={cn(
                        'flex min-h-10 w-full items-center rounded-[var(--radius-control)] text-sm font-medium text-text-secondary transition-colors duration-[160ms]',
                        'hover:bg-danger-bg hover:text-danger-fg',
                        isRailMode ? 'justify-center px-0' : 'gap-3 px-3 py-2 text-left',
                      )}
                    >
                      {renderNavIcon(LOGOUT_NAVIGATION_ITEM.icon, false)}
                      {!isRailMode && (
                        <span className="truncate">{LOGOUT_NAVIGATION_ITEM.label}</span>
                      )}
                    </button>
                  </li>
                )}
              </ul>
            </div>
          ))}
        </nav>

        {/* Rodapé fixo — identificação estática do usuário ativo (sem dropdown nem troca de perfil) */}
        <div
          className={cn(
            'shrink-0 border-t border-border-default bg-surface-primary',
            isRailMode ? 'flex justify-center p-2.5' : 'p-3',
          )}
        >
          <div
            tabIndex={isRailMode ? 0 : undefined}
            aria-label={isRailMode ? `${userName} — ${roleLabel}` : undefined}
            onMouseEnter={(e) => showRailTooltip(e, `${userName} (${roleLabel})`)}
            onMouseLeave={hideRailTooltip}
            onFocus={(e) => showRailTooltip(e, `${userName} (${roleLabel})`)}
            onBlur={hideRailTooltip}
            className={cn(
              'flex items-center rounded-[var(--radius-card)] border border-border-default bg-surface-secondary select-none',
              isRailMode ? 'h-11 w-11 justify-center p-0' : 'w-full gap-3 px-3 py-2.5',
            )}
          >
            <div
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-info-border bg-brand-blue-soft text-xs font-semibold text-brand-blue-interactive"
            >
              {initials}
            </div>

            {!isRailMode && (
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-semibold text-text-primary">{userName}</p>
                <p className="mt-0.5 truncate text-xs text-text-muted">{roleLabel}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Sidebar Desktop/Tablet (>= 768px) com suporte a modo Rail recolhido */}
      <aside
        aria-label="Barra lateral de navegação"
        data-collapsed={collapsed}
        style={{
          width: collapsed
            ? 'var(--sidebar-width-collapsed)'
            : 'var(--sidebar-width-expanded)',
          transition: 'width var(--transition-sidebar)',
        }}
        className="sticky top-0 hidden h-dvh shrink-0 border-r border-border-default md:block"
      >
        {renderSidebarContent(collapsed, false)}
      </aside>

      {/* Drawer Mobile (< 768px) sempre expandido */}
      {mobileOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex md:hidden">
            <div
              aria-hidden="true"
              onClick={onCloseMobile}
              className="fixed inset-0 bg-[var(--color-overlay-backdrop)]"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menu de navegação"
              className="relative z-10 h-full w-[min(85vw,288px)] border-r border-border-default shadow-[var(--shadow-level-3)]"
            >
              {renderSidebarContent(false, true)}
            </div>
          </div>,
          document.body,
        )}

      {/* Tooltip flutuante em portal para o modo Rail recolhido (DESIGN_v3 Seção 6.1) */}
      {tooltip &&
        collapsed &&
        !mobileOpen &&
        createPortal(
          <div
            role="tooltip"
            style={{
              top: `${tooltip.top}px`,
              left: `${tooltip.left}px`,
            }}
            className="pointer-events-none fixed z-[70] flex -translate-y-1/2 items-center gap-2 rounded-[var(--radius-control)] border border-tooltip-border bg-tooltip-bg px-2.5 py-1.5 text-xs font-medium text-tooltip-fg shadow-[var(--shadow-level-2)]"
          >
            <span className="whitespace-nowrap">{tooltip.label}</span>
            {tooltip.shortcut && (
              <kbd className="rounded border border-tooltip-border bg-tooltip-fg/10 px-1.5 py-0.5 font-mono text-[11px] tabular-nums">
                {tooltip.shortcut}
              </kbd>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
