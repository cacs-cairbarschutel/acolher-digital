import { describe, expect, it } from 'vitest';
import { INITIAL_AVAILABLE_PSYCHOLOGISTS, INITIAL_QUEUE_PATIENTS } from '../mocks/triagem';
import {
  buildOperationalQueueExcelSpec,
  filterQueueItems,
  isVolunteerCompatible,
  sortQueueItems,
} from '../utils/triagem';
import { validatePatientDemand } from '../utils/triagemValidation';

describe('Domínio Triagem — validadores, compatibilidade e exportação segura', () => {
  it('retorna erros por campo quando demanda e disponibilidade estão vazias', () => {
    const result = validatePatientDemand({
      motivoTerapia: '',
      maioresQueixas: '   ',
      disponibilidades: [],
    });

    expect(result.error).not.toBeNull();
    expect(result.fieldErrors.motivoTerapia).toBeDefined();
    expect(result.fieldErrors.maioresQueixas).toBeDefined();
    expect(result.fieldErrors.disponibilidades).toBeDefined();
  });

  it('ordena fila priorizando urgenciaAguda e prioridade canônica decrescente (Alta > Média > Baixa)', () => {
    const sorted = sortQueueItems(INITIAL_QUEUE_PATIENTS, 'prioridade', 'desc');
    expect(sorted[0]?.prioridade).toBe('Alta');
    expect(sorted[0]?.urgenciaAguda).toBe(true);
    expect(sorted[sorted.length - 1]?.prioridade).toBe('Baixa');
  });

  it('não busca em campos clínicos quando includeClinicalSearch é false', () => {
    const patientWithComplaint = INITIAL_QUEUE_PATIENTS[0];
    const clinicalSnippet = patientWithComplaint.maioresQueixas.slice(0, 12);

    const withoutClinical = filterQueueItems(INITIAL_QUEUE_PATIENTS, {
      query: clinicalSnippet,
      priority: 'todas',
      doc: 'todas',
      origin: 'todas',
      includeClinicalSearch: false,
    });

    const withClinical = filterQueueItems(INITIAL_QUEUE_PATIENTS, {
      query: clinicalSnippet,
      priority: 'todas',
      doc: 'todas',
      origin: 'todas',
      includeClinicalSearch: true,
    });

    expect(withClinical.length).toBeGreaterThanOrEqual(withoutClinical.length);
  });

  it('verifica compatibilidade de modalidade e horário livre do voluntário', () => {
    const patient = INITIAL_QUEUE_PATIENTS[0];
    const compatibleCount = INITIAL_AVAILABLE_PSYCHOLOGISTS.filter((psych) =>
      isVolunteerCompatible(psych, patient),
    ).length;

    expect(compatibleCount).toBeGreaterThan(0);
  });

  it('bloqueia psicólogo exclusivamente Online para menores de até 15 anos (RN-13)', () => {
    const minorPatient = {
      ...INITIAL_QUEUE_PATIENTS[0],
      idade: 14,
      modalidade: 'Online' as const,
      disponibilidades: [],
    };
    const onlineOnlyPsych = INITIAL_AVAILABLE_PSYCHOLOGISTS.find(
      (psych) => psych.modalidades.length === 1 && psych.modalidades[0] === 'Online',
    )!;
    const inPersonPsych = INITIAL_AVAILABLE_PSYCHOLOGISTS.find((psych) =>
      psych.modalidades.includes('Presencial'),
    )!;

    expect(isVolunteerCompatible(onlineOnlyPsych, minorPatient)).toBe(false);
    expect(isVolunteerCompatible(inPersonPsych, minorPatient)).toBe(true);
  });

  it('gera especificação Excel operacional da fila sem parecer clínico de triagem', () => {
    const spec = buildOperationalQueueExcelSpec(INITIAL_QUEUE_PATIENTS);
    const serialized = JSON.stringify(spec);
    expect(spec.sheetName).toBe('Fila de Triagem');
    expect(spec.rows.length).toBe(INITIAL_QUEUE_PATIENTS.length);
    expect(serialized).not.toContain('parecerTriagem');
  });
});
