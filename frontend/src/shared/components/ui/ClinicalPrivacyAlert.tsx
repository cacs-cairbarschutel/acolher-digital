import { ShieldSlash } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Alert } from './Alert';

export interface ClinicalPrivacyAlertProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

/**
 * Aviso padronizado de proteção de dados clínicos (CFP / LGPD)
 * para perfis sem permissão de visualização clínica.
 */
export function ClinicalPrivacyAlert({
  title = 'Sigilo clínico preservado (CFP / LGPD)',
  children,
  className,
}: ClinicalPrivacyAlertProps) {
  return (
    <Alert variant="warning" title={title} className={className}>
      <span className="inline-flex items-start gap-2">
        <ShieldSlash size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>{children}</span>
      </span>
    </Alert>
  );
}
