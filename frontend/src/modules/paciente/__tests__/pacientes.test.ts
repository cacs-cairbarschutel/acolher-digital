import { describe, expect, it } from 'vitest';
import { buildExcelBlob } from '../../../shared/utils/excelExport';
import { buildPdfArrayBuffer } from '../../../shared/utils/pdfExport';
import { INITIAL_ACTIVE_PATIENTS } from '../mocks/pacientes';
import {
  buildOperationalPatientsExcelSpec,
  filterPatients,
  findScheduleConflict,
  getCycleProgressPercent,
} from '../utils/pacientes';
import {
  buildPatientBriefReportPdfSpec,
  buildPatientRegistrationPdfSpec,
} from '../utils/patientExports';
import {
  validatePatientIdentification,
  validatePatientSocioeconomic,
} from '../utils/pacienteValidation';

describe('Domínio Paciente — validadores e regras puras', () => {
  it('retorna erros granulares por campo para identificação inválida', () => {
    const result = validatePatientIdentification({
      nome: '   ',
      cpf: '123',
      dataNascimento: '99/99/9999',
      telefone: '11',
    });

    expect(result.error).not.toBeNull();
    expect(result.idade).toBeNull();
    expect(result.fieldErrors.nome).toBeDefined();
    expect(result.fieldErrors.cpf).toBeDefined();
    expect(result.fieldErrors.dataNascimento).toBeDefined();
    expect(result.fieldErrors.telefone).toBeDefined();
  });

  it('calcula idade corretamente quando identificação é válida', () => {
    const result = validatePatientIdentification({
      nome: 'Paciente Teste',
      cpf: '123.456.789-01',
      dataNascimento: '10/04/2000',
      telefone: '(11) 98765-4321',
    });

    expect(result.error).toBeNull();
    expect(result.fieldErrors).toEqual({});
    expect(result.idade).toBeGreaterThanOrEqual(25);
  });

  it('exige especificação de programa social apenas quando participa === Sim', () => {
    const invalid = validatePatientSocioeconomic({
      participaProgramaSocial: 'Sim',
      qualProgramaSocial: '   ',
    });
    expect(invalid.fieldErrors.qualProgramaSocial).toBeDefined();

    const valid = validatePatientSocioeconomic({
      participaProgramaSocial: 'Não',
      qualProgramaSocial: '',
    });
    expect(valid.error).toBeNull();
  });

  it('isola pacientes por psicólogo quando scopedPsychologistName é informado', () => {
    const scoped = filterPatients(INITIAL_ACTIVE_PATIENTS, {
      query: '',
      status: 'Todos',
      psychologist: 'todos',
      scopedPsychologistName: 'Profissional Simulado — Psicologia',
    });

    expect(scoped.length).toBeGreaterThan(0);
    expect(scoped.every((p) => p.psicologo === 'Profissional Simulado — Psicologia')).toBe(true);
  });

  it('detecta choque de horário para o mesmo psicólogo ativo e ignora o próprio paciente', () => {
    const conflict = findScheduleConflict(
      INITIAL_ACTIVE_PATIENTS,
      'Profissional Simulado — Psicologia',
      'Segunda',
      '14:00',
    );
    expect(conflict?.id).toBe('pac-sim-01');

    const ignoredSelf = findScheduleConflict(
      INITIAL_ACTIVE_PATIENTS,
      'Profissional Simulado — Psicologia',
      'Segunda',
      '14:00',
      'pac-sim-01',
    );
    expect(ignoredSelf).toBeNull();
  });

  it('calcula percentual de ciclo limitado a 100%', () => {
    expect(getCycleProgressPercent(6, 12)).toBe(50);
    expect(getCycleProgressPercent(15, 12)).toBe(100);
    expect(getCycleProgressPercent(0, 0)).toBe(0);
  });

  it('gera planilha Excel (.xlsx) estritamente operacional sem vazar anamnese ou relatos clínicos', async () => {
    const spec = buildOperationalPatientsExcelSpec(INITIAL_ACTIVE_PATIENTS);
    const serialized = JSON.stringify(spec);
    expect(spec.sheetName).toBe('Pacientes');
    expect(spec.rows.length).toBe(INITIAL_ACTIVE_PATIENTS.length);
    expect(serialized).not.toContain('Questionamento socrático');
    expect(serialized).not.toContain('Plano terapêutico breve');

    const blob = await buildExcelBlob(spec);
    expect(blob.size).toBeGreaterThan(0);
    const header = new Uint8Array(await blob.arrayBuffer()).slice(0, 2);
    // Assinatura ZIP/OOXML ("PK") válida de arquivo .xlsx
    expect(String.fromCharCode(header[0], header[1])).toBe('PK');
  });

  it('gera ficha cadastral e breve relato em PDF real (%PDF-) respeitando sigilo clínico', async () => {
    const patient = INITIAL_ACTIVE_PATIENTS[0];

    const restrictedSpec = buildPatientRegistrationPdfSpec(patient, { includeClinical: false });
    expect(JSON.stringify(restrictedSpec)).not.toContain(patient.motivoTerapia);

    const clinicalSpec = buildPatientRegistrationPdfSpec(patient, { includeClinical: true });
    expect(JSON.stringify(clinicalSpec)).toContain(patient.motivoTerapia);

    const briefSpec = buildPatientBriefReportPdfSpec(patient);
    expect(briefSpec.documentTitle).toBe('Breve Relato das Sessões');
    expect(JSON.stringify(briefSpec)).toContain('Questionamento socrático');

    const pdfBytes = new Uint8Array(await buildPdfArrayBuffer(briefSpec));
    expect(pdfBytes.byteLength).toBeGreaterThan(500);
    expect(String.fromCharCode(...pdfBytes.slice(0, 5))).toBe('%PDF-');
  });
});
