import { ArrowLeft, ArrowRight, Check } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Drawer } from '../../../shared/components/ui/Drawer';
import { cn } from '../../../shared/utils/cn';
import { validatePatientIdentification, validatePatientSocioeconomic } from '../../paciente';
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
  { number: 1, title: 'Identificação', subtitle: 'Dados e contato' },
  { number: 2, title: 'Socioeconômico', subtitle: 'Benefícios e acesso' },
  { number: 3, title: 'Disponibilidade', subtitle: 'Demanda e horários' },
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
    guardianVinculo: '',
    guardianTelefone: '',
    emergencyNome: '',
    emergencyVinculo: '',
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
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function validateStep1(): boolean {
    const result = validatePatientIdentification({
      nome: form.nome,
      cpf: form.cpf,
      dataNascimento: form.dataNascimento,
      telefone: form.telefone,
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
    setFieldErrors(result.fieldErrors);
    return result.error === null;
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
            vinculo: form.guardianVinculo.trim(),
            telefone: form.guardianTelefone.trim(),
          }
        : null,
      contatoEmergencia:
        form.emergencyNome.trim() || form.emergencyTelefone.trim()
          ? {
              nome: form.emergencyNome.trim(),
              vinculo: form.emergencyVinculo.trim(),
              telefone: form.emergencyTelefone.trim(),
            }
          : null,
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
        <ol className="grid grid-cols-3 gap-2" aria-label="Etapas do cadastro">
          {STEPS.map((item) => {
            const isCurrent = item.number === step;
            const isCompleted = item.number < step;
            return (
              <li
                key={item.number}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-2 rounded-[var(--radius-control)] border px-2.5 py-2 text-left',
                  isCurrent
                    ? 'border-brand-blue-interactive bg-brand-blue-soft/60'
                    : 'border-border-default bg-surface-secondary',
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                    isCurrent || isCompleted
                      ? 'bg-brand-blue-interactive text-text-on-brand'
                      : 'bg-surface-tertiary text-text-muted',
                  )}
                >
                  {item.number}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-text-primary">
                    {item.title}
                  </span>
                  <span className="hidden truncate text-[11px] text-text-muted sm:block">
                    {item.subtitle}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>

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
