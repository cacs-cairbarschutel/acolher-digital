import { Check, X } from '@phosphor-icons/react';
import { useState } from 'react';
import {
  ESCOLARIDADE_OPTIONS,
  ESTADO_CIVIL_OPTIONS,
  MODALITY_OPTIONS,
  ORIGIN_OPTIONS,
  PREFERENCE_OPTIONS,
  SEXO_OPTIONS,
  SOCIAL_PROGRAM_OPTIONS,
  TRABALHANDO_OPTIONS,
} from '../../../config/cadastros';
import { Alert } from '../../../shared/components/ui/Alert';
import { AvailabilitySlotsEditor } from '../../../shared/components/ui/AvailabilitySlotsEditor';
import { Button } from '../../../shared/components/ui/Button';
import { Input } from '../../../shared/components/ui/Input';
import { SectionHeading } from '../../../shared/components/ui/SectionHeading';
import { Select } from '../../../shared/components/ui/Select';
import { Textarea } from '../../../shared/components/ui/Textarea';
import type { AvailabilitySlot } from '../../../shared/types/schedule';
import { calculateAgeFromBirthDate, formatBirthDateMask } from '../../../shared/utils/date';
import { formatCpfMask, formatPhoneMask } from '../../../shared/utils/document';
import type {
  PatientModality,
  PatientRegistrationData,
  PatientRegistrationUpdate,
  SocialProgramAnswer,
} from '../types/paciente';
import {
  converterContatoEmergenciaParaPessoa,
  extrairContatoEmergencia,
} from '../utils/contatoEmergencia';
import {
  validatePatientIdentification,
  validatePatientSocioeconomic,
  type PatientFieldErrors,
} from '../utils/pacienteValidation';
import { ContactPersonFieldset } from './ContactPersonFieldset';

export interface PatientRegistrationEditFormProps {
  patient: PatientRegistrationData;
  hasClinicalAccess: boolean;
  onCancel: () => void;
  onSave: (patientId: string, updates: PatientRegistrationUpdate) => void;
}

interface EditFormState {
  nome: string;
  cpf: string;
  rg: string;
  dataNascimento: string;
  sexo: string;
  estadoCivil: string;
  escolaridade: string;
  profissao: string;
  trabalhandoAtualmente: string;
  telefone: string;
  email: string;
  endereco: string;
  guardianNome: string;
  guardianCpf: string;
  guardianVinculo: string;
  guardianTelefone: string;
  emergencyNomeParentesco: string;
  emergencyTelefone: string;
  origem: string;
  limitacao: string;
  participaProgramaSocial: SocialProgramAnswer;
  qualProgramaSocial: string;
  motivoTerapia: string;
  maioresQueixas: string;
  acompanhamentoAnterior: string;
  diagnosticoSaudeMental: string;
  observacoesPaciente: string;
  preferenciaAtendimento: string;
  modalidade: PatientModality;
  acessoInternetOnline: string;
  disponibilidades: AvailabilitySlot[];
}

function createInitialFormState(patient: PatientRegistrationData): EditFormState {
  const contatoEmergencia = extrairContatoEmergencia(patient.contatoEmergencia);

  return {
    nome: patient.nome,
    cpf: patient.cpf,
    rg: patient.rg ?? '',
    dataNascimento: patient.dataNascimento,
    sexo: patient.sexo ?? '',
    estadoCivil: patient.estadoCivil ?? '',
    escolaridade: patient.escolaridade ?? '',
    profissao: patient.profissao ?? '',
    trabalhandoAtualmente: patient.trabalhandoAtualmente ?? '',
    telefone: patient.telefone,
    email: patient.email ?? '',
    endereco: patient.endereco ?? '',
    guardianNome: patient.responsavelLegal?.nome ?? '',
    guardianCpf: patient.responsavelLegal?.cpf ?? '',
    guardianVinculo: patient.responsavelLegal?.vinculo ?? '',
    guardianTelefone: patient.responsavelLegal?.telefone ?? '',
    emergencyNomeParentesco: contatoEmergencia.nomeParentesco,
    emergencyTelefone: contatoEmergencia.telefone,
    origem: patient.origem,
    limitacao: patient.limitacao ?? '',
    participaProgramaSocial: patient.participaProgramaSocial,
    qualProgramaSocial: patient.qualProgramaSocial ?? '',
    motivoTerapia: patient.motivoTerapia,
    maioresQueixas: patient.maioresQueixas,
    acompanhamentoAnterior: patient.acompanhamentoAnterior ?? '',
    diagnosticoSaudeMental: patient.diagnosticoSaudeMental ?? '',
    observacoesPaciente: patient.observacoesPaciente ?? '',
    preferenciaAtendimento: patient.preferenciaAtendimento,
    modalidade: patient.modalidade,
    acessoInternetOnline: patient.acessoInternetOnline ?? '',
    disponibilidades: [...patient.disponibilidades],
  };
}

/**
 * Formulário modular de edição dos dados cadastrais do paciente.
 * Utiliza estado unificado, validadores puros de `paciente` e componentes compartilhados.
 */
export function PatientRegistrationEditForm({
  patient,
  hasClinicalAccess,
  onCancel,
  onSave,
}: PatientRegistrationEditFormProps) {
  const [form, setForm] = useState<EditFormState>(() => createInitialFormState(patient));
  const [fieldErrors, setFieldErrors] = useState<PatientFieldErrors>({});

  const idadeCalculada = calculateAgeFromBirthDate(form.dataNascimento);
  const isMinor = idadeCalculada !== null && idadeCalculada <= 15;

  function updateField<K extends keyof EditFormState>(field: K, value: EditFormState[K]) {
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

  function handleSave() {
    const idCheck = validatePatientIdentification({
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
      modalidade: form.modalidade,
    });
    const socioCheck = validatePatientSocioeconomic({
      participaProgramaSocial: form.participaProgramaSocial,
      qualProgramaSocial: form.qualProgramaSocial,
    });

    const mergedErrors: PatientFieldErrors = {
      ...idCheck.fieldErrors,
      ...socioCheck.fieldErrors,
    };

    if (Object.keys(mergedErrors).length > 0 || idCheck.idade === null) {
      setFieldErrors(mergedErrors);
      return;
    }

    setFieldErrors({});

    const updates: PatientRegistrationUpdate = {
      nome: form.nome.trim(),
      cpf: form.cpf.trim(),
      rg: form.rg.trim() || undefined,
      dataNascimento: form.dataNascimento.trim(),
      idade: idCheck.idade,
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
      origem: form.origem,
      limitacao: form.limitacao.trim() || 'Nenhuma',
      participaProgramaSocial: form.participaProgramaSocial,
      qualProgramaSocial:
        form.participaProgramaSocial === 'Sim' ? form.qualProgramaSocial.trim() : undefined,
      preferenciaAtendimento: form.preferenciaAtendimento,
      modalidade: form.modalidade,
      acessoInternetOnline: form.acessoInternetOnline.trim() || undefined,
      disponibilidades: form.disponibilidades,
      ...(hasClinicalAccess
        ? {
            motivoTerapia: form.motivoTerapia.trim() || patient.motivoTerapia,
            maioresQueixas: form.maioresQueixas.trim() || patient.maioresQueixas,
            acompanhamentoAnterior: form.acompanhamentoAnterior.trim() || undefined,
            diagnosticoSaudeMental: form.diagnosticoSaudeMental.trim() || undefined,
            observacoesPaciente: form.observacoesPaciente.trim() || undefined,
          }
        : {}),
    };

    onSave(patient.id, updates);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">Editar dados cadastrais</h3>
          <p className="text-xs text-text-muted">
            Corrija os campos preenchidos incorretamente na inscrição e salve as alterações.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" leftIcon={<X size={15} />} onClick={onCancel}>
            Cancelar
          </Button>
          <Button variant="primary" size="sm" leftIcon={<Check size={15} />} onClick={handleSave}>
            Salvar dados
          </Button>
        </div>
      </div>

      {Object.values(fieldErrors).some(Boolean) && (
        <Alert variant="danger">
          Corrija os campos destacados abaixo antes de salvar os dados cadastrais.
        </Alert>
      )}

      <section className="space-y-3.5">
        <SectionHeading as="h4">Identificação e Contato</SectionHeading>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Nome completo"
            required
            value={form.nome}
            error={fieldErrors.nome}
            onChange={(event) => updateField('nome', event.target.value)}
            containerClassName="sm:col-span-2"
          />
          <Input
            label="CPF"
            required
            inputMode="numeric"
            value={form.cpf}
            error={fieldErrors.cpf}
            onChange={(event) => updateField('cpf', formatCpfMask(event.target.value))}
            className="tabular-nums"
          />
          <Input
            label="RG"
            value={form.rg}
            onChange={(event) => updateField('rg', event.target.value)}
            className="tabular-nums"
          />
          <Input
            label="Data de nascimento"
            required
            inputMode="numeric"
            value={form.dataNascimento}
            error={fieldErrors.dataNascimento}
            onChange={(event) =>
              updateField('dataNascimento', formatBirthDateMask(event.target.value))
            }
            className="tabular-nums"
          />
          <Select
            label="Sexo"
            required
            placeholder="Selecione..."
            options={SEXO_OPTIONS}
            value={form.sexo}
            error={fieldErrors.sexo}
            onChange={(event) => updateField('sexo', event.target.value)}
          />
          <Select
            label="Estado civil"
            placeholder="Selecione..."
            options={ESTADO_CIVIL_OPTIONS}
            value={form.estadoCivil}
            onChange={(event) => updateField('estadoCivil', event.target.value)}
          />
          <Select
            label="Escolaridade"
            placeholder="Selecione..."
            options={ESCOLARIDADE_OPTIONS}
            value={form.escolaridade}
            onChange={(event) => updateField('escolaridade', event.target.value)}
          />
          <Input
            label="Profissão"
            value={form.profissao}
            onChange={(event) => updateField('profissao', event.target.value)}
          />
          <Select
            label="Trabalhando no momento"
            placeholder="Selecione..."
            options={TRABALHANDO_OPTIONS}
            value={form.trabalhandoAtualmente}
            onChange={(event) => updateField('trabalhandoAtualmente', event.target.value)}
          />
          <Input
            label="Telefone / WhatsApp"
            required
            inputMode="numeric"
            value={form.telefone}
            error={fieldErrors.telefone}
            onChange={(event) => updateField('telefone', formatPhoneMask(event.target.value))}
            className="tabular-nums"
          />
          <Input
            label="E-mail"
            type="email"
            required
            placeholder="nome@dominio.com.br"
            helperText="Utilizado para notificações de agendamento e envio de documentos para assinatura."
            value={form.email}
            error={fieldErrors.email}
            onChange={(event) => updateField('email', event.target.value)}
          />
          <Input
            label="Endereço (bairro, cidade e CEP)"
            value={form.endereco}
            onChange={(event) => updateField('endereco', event.target.value)}
            containerClassName="sm:col-span-2"
          />
        </div>

        {isMinor && (
          <Alert variant="warning" title="Menor de até 15 anos — Regras obrigatórias (RN-06 / RN-13)">
            Informe nome, CPF e telefone válidos do responsável legal. A modalidade de atendimento
            fica restrita a <strong>Presencial</strong>.
          </Alert>
        )}

        <ContactPersonFieldset
          legend={isMinor ? 'Responsável legal (obrigatório até 15 anos)' : 'Responsável legal (se houver)'}
          showCpf
          required={isMinor}
          nome={form.guardianNome}
          cpf={form.guardianCpf}
          vinculo={form.guardianVinculo}
          telefone={form.guardianTelefone}
          nomeError={fieldErrors.responsavelNome}
          cpfError={fieldErrors.responsavelCpf}
          telefoneError={fieldErrors.responsavelTelefone}
          onNomeChange={(value) => updateField('guardianNome', value)}
          onCpfChange={(value) => updateField('guardianCpf', value)}
          onVinculoChange={(value) => updateField('guardianVinculo', value)}
          onTelefoneChange={(value) => updateField('guardianTelefone', value)}
        />

        <fieldset className="space-y-2.5 border-t border-border-default pt-3.5">
          <legend className="text-xs font-semibold text-text-secondary">
            Contato de emergência
          </legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Input
              label="Nome e parentesco"
              required
              placeholder="Ex.: Maria Silva — Mãe"
              value={form.emergencyNomeParentesco}
              error={fieldErrors.emergenciaNomeParentesco}
              onChange={(event) => updateField('emergencyNomeParentesco', event.target.value)}
            />
            <Input
              label="Telefone do contato de emergência"
              required
              type="tel"
              inputMode="numeric"
              placeholder="(16) 99888-7766"
              value={form.emergencyTelefone}
              error={fieldErrors.emergenciaTelefone}
              onChange={(event) =>
                updateField('emergencyTelefone', formatPhoneMask(event.target.value))
              }
              className="tabular-nums"
            />
          </div>
        </fieldset>
      </section>

      <section className="space-y-3.5 border-t border-border-default pt-4">
        <SectionHeading as="h4">Situação Socioeconômica e Acessibilidade</SectionHeading>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Origem"
            options={ORIGIN_OPTIONS}
            value={form.origem}
            onChange={(event) => updateField('origem', event.target.value)}
          />
          <Input
            label="Limitação / acessibilidade"
            value={form.limitacao}
            onChange={(event) => updateField('limitacao', event.target.value)}
          />
          <Select
            label="Participa de programa social?"
            options={SOCIAL_PROGRAM_OPTIONS}
            value={form.participaProgramaSocial}
            onChange={(event) =>
              updateField('participaProgramaSocial', event.target.value as SocialProgramAnswer)
            }
          />
          {form.participaProgramaSocial === 'Sim' && (
            <Input
              label="Qual programa social?"
              required
              value={form.qualProgramaSocial}
              error={fieldErrors.qualProgramaSocial}
              onChange={(event) => updateField('qualProgramaSocial', event.target.value)}
            />
          )}
        </div>
      </section>

      {hasClinicalAccess && (
        <section className="space-y-3.5 border-t border-border-default pt-4">
          <SectionHeading as="h4">Informações Clínicas da Inscrição</SectionHeading>
          <div className="space-y-3">
            <Textarea
              label="Principal motivo para procurar terapia hoje"
              rows={2}
              value={form.motivoTerapia}
              onChange={(event) => updateField('motivoTerapia', event.target.value)}
            />
            <Textarea
              label="Maiores queixas neste momento"
              rows={2}
              value={form.maioresQueixas}
              onChange={(event) => updateField('maioresQueixas', event.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Acompanhamento psicológico anterior"
                value={form.acompanhamentoAnterior}
                onChange={(event) => updateField('acompanhamentoAnterior', event.target.value)}
              />
              <Input
                label="Diagnóstico de transtorno ou saúde mental"
                value={form.diagnosticoSaudeMental}
                onChange={(event) => updateField('diagnosticoSaudeMental', event.target.value)}
              />
            </div>
            <Textarea
              label="Algo importante compartilhado pelo paciente"
              rows={2}
              value={form.observacoesPaciente}
              onChange={(event) => updateField('observacoesPaciente', event.target.value)}
            />
          </div>
        </section>
      )}

      <section className="space-y-3.5 border-t border-border-default pt-4">
        <SectionHeading as="h4">Preferências de Atendimento</SectionHeading>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Preferência de atendimento"
            options={PREFERENCE_OPTIONS}
            value={form.preferenciaAtendimento}
            onChange={(event) => updateField('preferenciaAtendimento', event.target.value)}
          />
          <Select
            label="Modalidade recomendada"
            options={
              isMinor
                ? MODALITY_OPTIONS.filter((opt) => opt.value === 'Presencial')
                : MODALITY_OPTIONS
            }
            value={isMinor ? 'Presencial' : form.modalidade}
            error={fieldErrors.modalidade}
            helperText={
              isMinor ? 'Atendimento exclusivamente presencial para menores de até 15 anos (RN-13).' : undefined
            }
            onChange={(event) => updateField('modalidade', event.target.value as PatientModality)}
          />
          <Input
            label="Acesso à internet / atendimento online"
            value={form.acessoInternetOnline}
            onChange={(event) => updateField('acessoInternetOnline', event.target.value)}
            containerClassName="sm:col-span-2"
          />
        </div>

        <AvailabilitySlotsEditor
          title="Disponibilidade de dias e horários"
          slots={form.disponibilidades}
          onChange={(nextSlots) => updateField('disponibilidades', nextSlots)}
        />
      </section>

      <div className="flex items-center justify-end gap-2 border-t border-border-default pt-4">
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button variant="primary" leftIcon={<Check size={16} />} onClick={handleSave}>
          Salvar dados cadastrais
        </Button>
      </div>
    </div>
  );
}
