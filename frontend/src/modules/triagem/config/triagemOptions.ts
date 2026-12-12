import type { TriagePriority } from '../types/triagem';

/**
 * Opções canônicas de classificação de prioridade exclusivas do domínio `triagem`
 * alinhadas ao `DATA_MODEL.md` (`ALTA`, `MEDIA`, `BAIXA`).
 * A sinalização de urgência/sofrimento agudo é feita por flag manual explícita (`RN-16`).
 */
export const TRIAGE_PRIORITY_OPTIONS: ReadonlyArray<{ value: TriagePriority; label: string }> = [
  {
    value: 'Alta',
    label: 'Alta — Sofrimento severo, vulnerabilidade elevada ou demanda prioritária',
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
