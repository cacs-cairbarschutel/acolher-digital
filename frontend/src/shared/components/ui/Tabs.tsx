import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface TabItem {
  id: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  content: ReactNode;
}

export interface TabsProps {
  items: readonly TabItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (tabId: string) => void;
  ariaLabel: string;
  className?: string;
}

/**
 * Componente de abas conforme WAI-ARIA Tabs Pattern e Design System v3.0.
 * Suporta navegação completa por teclado (Setas, Home e End).
 */
export function Tabs({
  items,
  value,
  defaultValue,
  onChange,
  ariaLabel,
  className,
}: TabsProps) {
  const baseId = useId();
  const firstEnabledId = items.find((item) => !item.disabled)?.id ?? items[0]?.id ?? '';
  const [internalActiveId, setInternalActiveId] = useState(defaultValue ?? firstEnabledId);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activeId = value ?? internalActiveId;
  const activeItem = items.find((item) => item.id === activeId) ?? items[0];

  function selectTab(nextId: string) {
    if (value === undefined) {
      setInternalActiveId(nextId);
    }
    onChange?.(nextId);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    const enabledIndices = items
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter((idx) => idx !== -1);

    if (enabledIndices.length === 0) return;

    const currentPos = enabledIndices.indexOf(currentIndex);
    let nextIndex: number | undefined;

    if (event.key === 'ArrowRight') {
      nextIndex = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (event.key === 'ArrowLeft') {
      nextIndex = enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === 'Home') {
      nextIndex = enabledIndices[0];
    } else if (event.key === 'End') {
      nextIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      const targetTab = items[nextIndex];
      selectTab(targetTab.id);
      tabRefs.current[targetTab.id]?.focus();
    }
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <div className={cn('w-full', className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="custom-scrollbar flex gap-1 overflow-x-auto border-b border-border-default pb-px"
      >
        {items.map((item, index) => {
          const isSelected = item.id === activeItem?.id;
          const tabId = `${baseId}-tab-${item.id}`;
          const panelId = `${baseId}-panel-${item.id}`;

          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[item.id] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              disabled={item.disabled}
              onClick={() => selectTab(item.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                'relative inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-t-[var(--radius-control)] px-4 text-sm transition-colors duration-[160ms]',
                isSelected
                  ? 'bg-brand-blue-soft/70 font-semibold text-brand-blue-interactive after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-brand-blue-interactive'
                  : 'font-medium text-text-secondary hover:bg-surface-tertiary hover:text-text-primary',
                item.disabled && 'opacity-50 cursor-not-allowed',
              )}
            >
              {item.icon && (
                <span className="inline-flex shrink-0 items-center" aria-hidden="true">
                  {item.icon}
                </span>
              )}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {activeItem && (
        <div
          id={`${baseId}-panel-${activeItem.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeItem.id}`}
          tabIndex={0}
          className="pt-4"
        >
          {activeItem.content}
        </div>
      )}
    </div>
  );
}
