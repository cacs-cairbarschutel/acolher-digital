import { CheckCircle, Desktop, Moon, Sun } from '@phosphor-icons/react';
import { useId, type ReactNode } from 'react';
import { Badge } from '../../../shared/components/ui/Badge';
import { useTheme } from '../../../shared/hooks/useTheme';
import type { ThemePreference } from '../../../shared/types/theme';
import { cn } from '../../../shared/utils/cn';

interface ThemeOption {
  value: ThemePreference;
  label: string;
  description: string;
  icon: ReactNode;
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    value: 'light',
    label: 'Claro',
    description: 'Mantém o tema claro independentemente da configuração do dispositivo.',
    icon: <Sun size={20} aria-hidden="true" />,
  },
  {
    value: 'dark',
    label: 'Escuro',
    description: 'Mantém o tema escuro em tons de ardósia para uso prolongado.',
    icon: <Moon size={20} aria-hidden="true" />,
  },
  {
    value: 'system',
    label: 'Sistema',
    description: 'Acompanha automaticamente a preferência do sistema operacional.',
    icon: <Desktop size={20} aria-hidden="true" />,
  },
];

/**
 * Controle discreto de preferência de aparência (Claro / Escuro / Sistema).
 * Uso exclusivo em `Meu Perfil → Preferências de Interface` (DESIGN_v3.md v3.1 Seção 9.6.1).
 */
export function ThemePreferenceSelector() {
  const { preference, resolvedTheme, setPreference } = useTheme();
  const groupName = useId();
  const legendId = useId();

  return (
    <fieldset className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend id={legendId} className="text-sm font-semibold text-text-primary">
          Aparência da interface
        </legend>
        <Badge variant="neutral">
          Tema ativo: {resolvedTheme === 'dark' ? 'Escuro' : 'Claro'}
        </Badge>
      </div>

      <p className="text-sm leading-[1.55] text-text-secondary">
        A alteração é aplicada imediatamente sem recarregar a página nem perder informações em
        preenchimento. A escolha fica salva apenas neste navegador.
      </p>

      <div
        role="radiogroup"
        aria-labelledby={legendId}
        className="grid gap-3 sm:grid-cols-3"
      >
        {THEME_OPTIONS.map((option) => {
          const isSelected = preference === option.value;
          const optionId = `${groupName}-${option.value}`;

          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={cn(
                'theme-control relative flex cursor-pointer flex-col gap-2 rounded-[var(--radius-card)] border p-4',
                'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring',
                isSelected
                  ? 'border-brand-blue-interactive bg-brand-blue-soft/60'
                  : 'border-border-strong bg-surface-primary hover:bg-surface-tertiary',
              )}
            >
              <input
                id={optionId}
                type="radio"
                name={groupName}
                value={option.value}
                checked={isSelected}
                onChange={() => setPreference(option.value)}
                className="sr-only"
              />

              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    'inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border',
                    isSelected
                      ? 'border-info-border bg-surface-primary text-brand-blue-interactive'
                      : 'border-border-default bg-surface-secondary text-text-secondary',
                  )}
                >
                  {option.icon}
                </span>

                {isSelected && (
                  <CheckCircle
                    size={18}
                    weight="fill"
                    aria-hidden="true"
                    className="text-brand-blue-interactive"
                  />
                )}
              </div>

              <div>
                <p className="text-sm font-semibold text-text-primary">
                  {option.label}
                  {option.value === 'system' && (
                    <span className="ml-1.5 text-xs font-normal text-text-muted">(padrão)</span>
                  )}
                </p>
                <p className="mt-1 text-xs leading-[1.45] text-text-secondary">
                  {option.description}
                </p>
              </div>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
