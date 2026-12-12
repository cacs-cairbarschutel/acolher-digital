import { Input } from '../../../shared/components/ui/Input';
import { cn } from '../../../shared/utils/cn';
import { formatCpfMask, formatPhoneMask } from '../../../shared/utils/document';

export interface ContactPersonFieldsetProps {
  legend: string;
  nome: string;
  vinculo: string;
  telefone: string;
  cpf?: string;
  showCpf?: boolean;
  required?: boolean;
  nomeError?: string;
  cpfError?: string;
  telefoneError?: string;
  onNomeChange: (value: string) => void;
  onVinculoChange: (value: string) => void;
  onTelefoneChange: (value: string) => void;
  onCpfChange?: (value: string) => void;
  vinculoLabel?: string;
  nomePlaceholder?: string;
  vinculoPlaceholder?: string;
  telefonePlaceholder?: string;
  legendClassName?: string;
}

/**
 * Conjunto reutilizável de campos para Responsável Legal e Contato de Emergência.
 */
export function ContactPersonFieldset({
  legend,
  nome,
  vinculo,
  telefone,
  cpf = '',
  showCpf = false,
  required = false,
  nomeError,
  cpfError,
  telefoneError,
  onNomeChange,
  onVinculoChange,
  onTelefoneChange,
  onCpfChange,
  vinculoLabel = 'Vínculo',
  nomePlaceholder,
  vinculoPlaceholder,
  telefonePlaceholder,
  legendClassName,
}: ContactPersonFieldsetProps) {
  return (
    <fieldset className="space-y-2.5 border-t border-border-default pt-3.5">
      <legend className={cn('text-xs font-semibold text-text-secondary', legendClassName)}>
        {legend}
      </legend>
      <div className={cn('grid gap-2.5', showCpf ? 'sm:grid-cols-2' : 'sm:grid-cols-3')}>
        <Input
          label="Nome"
          required={required}
          placeholder={nomePlaceholder}
          value={nome}
          error={nomeError}
          onChange={(event) => onNomeChange(event.target.value)}
        />
        {showCpf && onCpfChange && (
          <Input
            label="CPF do responsável"
            required={required}
            inputMode="numeric"
            placeholder="000.000.000-00"
            value={cpf}
            error={cpfError}
            onChange={(event) => onCpfChange(formatCpfMask(event.target.value))}
            className="tabular-nums"
          />
        )}
        <Input
          label={vinculoLabel}
          placeholder={vinculoPlaceholder}
          value={vinculo}
          onChange={(event) => onVinculoChange(event.target.value)}
        />
        <Input
          label="Telefone"
          required={required}
          inputMode="numeric"
          placeholder={telefonePlaceholder}
          value={telefone}
          error={telefoneError}
          onChange={(event) => onTelefoneChange(formatPhoneMask(event.target.value))}
          className="tabular-nums"
        />
      </div>
    </fieldset>
  );
}
