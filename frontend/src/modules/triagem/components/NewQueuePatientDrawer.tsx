import { ArrowLeft, ArrowRight, Check } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Drawer } from '../../../shared/components/ui/Drawer';
import { IndicadorEtapas } from '../../../shared/components/ui/IndicadorEtapas';
import { calculateAgeFromBirthDate } from '../../../shared/utils/date';
import {
  converterContatoEmergenciaParaPessoa,
  validatePatientIdentification,
  validatePatientSocioeconomic,
} from '../../paciente';
import type { NewQueuePatientInput } from '../types/triagem';
import { validatePatientDemand } from '../utils/triagemValidation';
import {
  DemandAvailabilityStep,
  IdentificationStep,
  SocioeconomicStep,
  type NewQueueWizardFormState,
  type WizardFieldErrors,
} from './NewQueuePatientSteps';

export interface NewQueuePatientDrawerProps {
  open: boolean;
  nextProntuario: string;
  canAssignPriority: boolean;
  onClose: () => void;
  onCreatePatient: (input: NewQueuePatientInput) => void;
}

const STEPS = [
  { numero: 1 as const, titulo: 'Identificação', subtitulo: 'Dados e contato' },
  { numero: 2 as const, titulo: 'Socioeconômico', subtitulo: 'Benefícios e acesso' },
  { numero: 3 as const, titulo: 'Disponibilidade', subtitulo: 'Demanda e horários' },
] as const;

function createEmptyWizardState(): NewQueueWizardFormState {
  return {
    nome: '',
    cpf: '',
    rg: '',
    dataNascimento: '',
    sexo: '',
    estadoCivil: '',
    escolaridade: '',
    profissao: '',
    trabalhandoAtualmente: '',
    telefone: '',
    email: '',
    endereco: '',
    guardianNome: '',
    guardianCpf: '',
    guardianVinculo: '',
    guardianTelefone: '',
    emergencyNomeParentesco: '',
    emergencyTelefone: '',
    limitacao: '',
    participaProgramaSocial: 'Não',
    qualProgramaSocial: '',
    origem: 'Inscrição Espontânea (Portal CACS)',
    motivoTerapia: '',
    maioresQueixas: '',
    acompanhamentoAnterior: '',
    diagnosticoSaudeMental: '',
    preferenciaAtendimento: 'Individual',
    modalidade: 'Online',
    acessoInternetOnline: '',
    observacoesPaciente: '',
    prioridade: 'Média',
    disponibilidades: [{ dia: 'Terça', hora: '14:00' }],
  };
}

export function NewQueuePatientDrawer({
  open,
  nextProntuario,
  canAssignPriority,
  onClose,
  onCreatePatient,
}: NewQueuePatientDrawerProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<NewQueueWizardFormState>(() => createEmptyWizardState());
  const [fieldErrors, setFieldErrors] = useState<WizardFieldErrors>({});

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setForm(createEmptyWizardState());
    setFieldErrors({});
  }, [open]);

  function updateField<K extends keyof NewQueueWizardFormState>(
    field: K,
    value: NewQueueWizardFormState[K],
  ) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'dataNascimento' && typeof value === 'string') {
        const nextAge = calculateAgeFromBirthDate(value);
        if (nextAge !== null && nextAge <= 15 && prev.modalidade !== 'Presencial') {
          next.modalidade = 'Presencial';
        }
      }
      return next;
    });
    if (field in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (field === 'guardianNome') {
      setFieldErrors((prev) => ({ ...prev, responsavelNome: undefined }));
    } else if (field === 'guardianCpf') {
      setFieldErrors((prev) => ({ ...prev, responsavelCpf: undefined }));
    } else if (field === 'guardianTelefone') {
      setFieldErrors((prev) => ({ ...prev, responsavelTelefone: undefined }));
    } else if (field === 'emergencyNomeParentesco') {
      setFieldErrors((prev) => ({ ...prev, emergenciaNomeParentesco: undefined }));
    } else if (field === 'emergencyTelefone') {
      setFieldErrors((prev) => ({ ...prev, emergenciaTelefone: undefined }));
    }
  }

  function validateStep1(): boolean {
    const result = validatePatientIdentification({
      nome: form.nome,
      cpf: form.cpf,
      dataNascimento: form.dataNascimento,
      sexo: form.sexo,
      telefone: form.telefone,
      email: form.email,
      contatoEmergencia: {
        nomeParentesco: form.emergencyNomeParentesco,
        telefone: form.emergencyTelefone,
      },
      responsavelLegal: {
        nome: form.guardianNome,
        cpf: form.guardianCpf,
        telefone: form.guardianTelefone,
      },
    });
    setFieldErrors(result.fieldErrors);
    return result.error === null;
  }

  function validateStep2(): boolean {
    const result = validatePatientSocioeconomic({
      participaProgramaSocial: form.participaProgramaSocial,
      qualProgramaSocial: form.qualProgramaSocial,
    });
    setFieldErrors(result.fieldErrors);
    return result.error === null;
  }

  function validateStep3(): boolean {
    const result = validatePatientDemand({
      motivoTerapia: form.motivoTerapia,
      maioresQueixas: form.maioresQueixas,
      disponibilidades: form.disponibilidades,
    });
    const idade = calculateAgeFromBirthDate(form.dataNascimento);
    const minorModalityError =
      idade !== null && idade <= 15 && form.modalidade !== 'Presencial'
        ? 'Pacientes com até 15 anos devem ser atendidos exclusivamente na modalidade Presencial (RN-13).'
        : undefined;

    const mergedErrors: WizardFieldErrors = {
      ...result.fieldErrors,
      ...(minorModalityError ? { modalidade: minorModalityError } : {}),
    };
    setFieldErrors(mergedErrors);
    return result.error === null && !minorModalityError;
  }

  function handleNext() {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  }

  function handleFinish() {
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!validateStep2()) {
      setStep(2);
      return;
    }
    if (!validateStep3()) {
      setStep(3);
      return;
    }

    onCreatePatient({
      nome: form.nome.trim(),
      cpf: form.cpf.trim(),
      rg: form.rg.trim() || undefined,
      dataNascimento: form.dataNascimento.trim(),
      sexo: form.sexo || undefined,
      estadoCivil: form.estadoCivil || undefined,
      escolaridade: form.escolaridade || undefined,
      profissao: form.profissao.trim() || undefined,
      trabalhandoAtualmente: form.trabalhandoAtualmente || undefined,
      telefone: form.telefone.trim(),
      email: form.email.trim() || undefined,
      endereco: form.endereco.trim() || undefined,
      responsavelLegal: form.guardianNome.trim()
        ? {
            nome: form.guardianNome.trim(),
            cpf: form.guardianCpf.trim() || undefined,
            vinculo: form.guardianVinculo.trim(),
            telefone: form.guardianTelefone.trim(),
          }
        : null,
      contatoEmergencia: converterContatoEmergenciaParaPessoa(
        form.emergencyNomeParentesco,
        form.emergencyTelefone,
      ),
      limitacao: form.limitacao.trim() || 'Nenhuma',
      participaProgramaSocial: form.participaProgramaSocial,
      qualProgramaSocial:
        form.participaProgramaSocial === 'Sim' ? form.qualProgramaSocial.trim() : undefined,
      origem: form.origem,
      prioridade: canAssignPriority ? form.prioridade : 'Média',
      motivoTerapia: form.motivoTerapia.trim(),
      maioresQueixas: form.maioresQueixas.trim(),
      acompanhamentoAnterior: form.acompanhamentoAnterior.trim() || undefined,
      diagnosticoSaudeMental: form.diagnosticoSaudeMental.trim() || undefined,
      preferenciaAtendimento: form.preferenciaAtendimento,
      modalidade: form.modalidade,
      acessoInternetOnline: form.acessoInternetOnline.trim() || undefined,
      observacoesPaciente: form.observacoesPaciente.trim() || undefined,
      disponibilidades: form.disponibilidades,
    });
    onClose();
  }

  const hasStepErrors = Object.values(fieldErrors).some(Boolean);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title="Cadastrar paciente na fila"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div>
            {step > 1 && (
              <Button
                variant="secondary"
                leftIcon={<ArrowLeft size={16} />}
                onClick={() => {
                  setFieldErrors({});
                  setStep((prev) => (prev === 3 ? 2 : 1));
                }}
              >
                Etapa anterior
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            {step < 3 ? (
              <Button variant="primary" rightIcon={<ArrowRight size={16} />} onClick={handleNext}>
                Próxima etapa
              </Button>
            ) : (
              <Button variant="primary" leftIcon={<Check size={16} />} onClick={handleFinish}>
                Cadastrar na fila
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <IndicadorEtapas
          etapas={STEPS}
          etapaAtual={step}
          ariaLabel="Etapas do cadastro"
          aoSelecionarEtapaAnterior={(etapaDestino) => {
            setFieldErrors({});
            setStep(etapaDestino);
          }}
        />

        {hasStepErrors && (
          <Alert variant="danger">
            Revise os campos destacados nesta etapa antes de continuar.
          </Alert>
        )}

        {step === 1 && (
          <IdentificationStep
            nextProntuario={nextProntuario}
            form={form}
            fieldErrors={fieldErrors}
            onFieldChange={updateField}
          />
        )}

        {step === 2 && (
          <SocioeconomicStep
            form={form}
            fieldErrors={fieldErrors}
            onFieldChange={updateField}
          />
        )}

        {step === 3 && (
          <DemandAvailabilityStep
            canAssignPriority={canAssignPriority}
            form={form}
            fieldErrors={fieldErrors}
            onFieldChange={updateField}
          />
        )}
      </div>
    </Drawer>
  );
}
