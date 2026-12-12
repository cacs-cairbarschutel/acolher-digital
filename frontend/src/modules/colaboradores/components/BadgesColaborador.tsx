import {
  ArrowsLeftRight,
  Buildings,
  CheckCircle,
  Clock,
  Prohibit,
  VideoCamera,
} from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Badge, type BadgeVariant } from '../../../shared/components/ui/Badge';
import type {
  ModalidadeAtendimento,
  ModalidadeHorario,
  StatusColaborador,
} from '../types/colaborador';
import {
  ROTULO_MODALIDADE_ATENDIMENTO,
  ROTULO_STATUS_COLABORADOR,
} from '../utils/colaboradores';

const CONFIG_STATUS: Record<
  StatusColaborador,
  { variante: BadgeVariant; icone: ReactNode }
> = {
  PENDENTE_APROVACAO: {
    variante: 'warning',
    icone: <Clock size={13} aria-hidden="true" />,
  },
  ATIVO: {
    variante: 'success',
    icone: <CheckCircle size={13} weight="fill" aria-hidden="true" />,
  },
  INATIVO: {
    variante: 'danger',
    icone: <Prohibit size={13} aria-hidden="true" />,
  },
};

export function BadgeStatusColaborador({ status }: { status: StatusColaborador }) {
  const config = CONFIG_STATUS[status];
  return (
    <Badge variant={config.variante} icon={config.icone}>
      {ROTULO_STATUS_COLABORADOR[status]}
    </Badge>
  );
}

const CONFIG_MODALIDADE: Record<
  ModalidadeAtendimento,
  { variante: BadgeVariant; icone: ReactNode }
> = {
  PRESENCIAL: {
    variante: 'brand',
    icone: <Buildings size={13} aria-hidden="true" />,
  },
  ONLINE: {
    variante: 'info',
    icone: <VideoCamera size={13} aria-hidden="true" />,
  },
  HIBRIDO: {
    variante: 'neutral',
    icone: <ArrowsLeftRight size={13} aria-hidden="true" />,
  },
};

export function BadgeModalidadeAtendimento({
  modalidade,
}: {
  modalidade: ModalidadeAtendimento;
}) {
  const config = CONFIG_MODALIDADE[modalidade];
  return (
    <Badge variant={config.variante} icon={config.icone}>
      {ROTULO_MODALIDADE_ATENDIMENTO[modalidade]}
    </Badge>
  );
}

export function BadgeModalidadeHorario({ modalidade }: { modalidade: ModalidadeHorario }) {
  if (modalidade === 'ONLINE') {
    return (
      <Badge variant="info" icon={<VideoCamera size={12} aria-hidden="true" />}>
        Online
      </Badge>
    );
  }
  return (
    <Badge variant="brand" icon={<Buildings size={12} aria-hidden="true" />}>
      Presencial
    </Badge>
  );
}
