import { Input } from '../../../shared/components/ui/Input';
import { cn } from '../../../shared/utils/cn';
import { formatPhoneMask } from '../../../shared/utils/document';

export interface ContactPersonFieldsetProps {
  legend: string;
  nome: string;
  vinculo: string;
  telefone: string;
  onNomeChange: (value: string) => void;
  onVinculoChange: (value: string) => void;
  onTelefoneChange: (value: string) => void;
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
  onNomeChange,
  onVinculoChange,
  onTelefoneChange,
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
      <div className="grid gap-2.5 sm:grid-cols-3">
        <Input
          label="Nome"
          placeholder={nomePlaceholder}
          value={nome}
          onChange={(event) => onNomeChange(event.target.value)}
        />
        <Input
          label={vinculoLabel}
          placeholder={vinculoPlaceholder}
          value={vinculo}
          onChange={(event) => onVinculoChange(event.target.value)}
        />
        <Input
          label="Telefone"
          inputMode="numeric"
          placeholder={telefonePlaceholder}
          value={telefone}
          onChange={(event) => onTelefoneChange(formatPhoneMask(event.target.value))}
          className="tabular-nums"
        />
      </div>
    </fieldset>
  );
}
