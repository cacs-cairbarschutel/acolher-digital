import type { TriagePriority } from '../types/triagem';

/**
 * Opções canônicas de classificação de prioridade exclusivas do domínio `triagem`.
 * Mantidas no próprio módulo para evitar que `src/config/` dependa de `src/modules/`.
 */
export const TRIAGE_PRIORITY_OPTIONS: ReadonlyArray<{ value: TriagePriority; label: string }> = [
  {
    value: 'Muito Alta',
    label: 'Muito Alta — Urgência, risco agudo ou vulnerabilidade extrema',
  },
  {
    value: 'Alta',
    label: 'Alta — Sofrimento severo ou demanda prioritária',
  },
  {
    value: 'Média',
    label: 'Média — Sofrimento moderado (padrão de fila)',
  },
  {
    value: 'Baixa',
    label: 'Baixa — Acolhimento preventivo ou baixa vulnerabilidade',
  },
];
