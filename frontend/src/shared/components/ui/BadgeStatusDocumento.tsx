import { CheckCircle, Clock, FilePdf, SealCheck } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { ROTULO_STATUS_DOCUMENTO, type StatusDocumento } from '../../types/documento';
import { Badge, type BadgeVariant } from './Badge';

const CONFIG_STATUS_DOCUMENTO: Record<
  StatusDocumento,
  { variante: BadgeVariant; icone: ReactNode }
> = {
  PENDENTE_ASSINATURA: {
    variante: 'warning',
    icone: <Clock size={13} weight="fill" aria-hidden="true" />,
  },
  ASSINADO: {
    variante: 'success',
    icone: <SealCheck size={13} weight="fill" aria-hidden="true" />,
  },
  VIGENTE: {
    variante: 'info',
    icone: <FilePdf size={13} weight="fill" aria-hidden="true" />,
  },
};

export interface BadgeStatusDocumentoProps {
  statusDocumento: StatusDocumento;
  possuiArquivo?: boolean;
  validado?: boolean;
}

/**
 * Badges acessíveis (ícone + texto explícito + cor — WCAG 2.1 AA) para o ciclo de vida documental
 * definido em `DATA_MODEL.md` (`PENDENTE_ASSINATURA`, `ASSINADO`, `VIGENTE`).
 */
export function BadgeStatusDocumento({
  statusDocumento,
  possuiArquivo = true,
  validado = false,
}: BadgeStatusDocumentoProps) {
  if (!possuiArquivo) {
    return (
      <Badge variant="warning" icon={<Clock size={13} aria-hidden="true" />}>
        Pendente de envio
      </Badge>
    );
  }

  const config = CONFIG_STATUS_DOCUMENTO[statusDocumento];

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge variant={config.variante} icon={config.icone}>
        {ROTULO_STATUS_DOCUMENTO[statusDocumento]}
      </Badge>
      {validado && (
        <Badge variant="success" icon={<CheckCircle size={13} weight="fill" aria-hidden="true" />}>
          Validado
        </Badge>
      )}
    </span>
  );
}
