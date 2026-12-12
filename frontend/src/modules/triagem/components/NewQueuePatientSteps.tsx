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
import { Input } from '../../../shared/components/ui/Input';
import { Select } from '../../../shared/components/ui/Select';
import { Textarea } from '../../../shared/components/ui/Textarea';
import type { AvailabilitySlot } from '../../../shared/types/schedule';
import { calculateAgeFromBirthDate, formatBirthDateMask } from '../../../shared/utils/date';
import { formatCpfMask, formatPhoneMask } from '../../../shared/utils/document';
import {
  ContactPersonFieldset,
  type PatientFieldErrors,
  type PatientModality,
  type SocialProgramAnswer,
} from '../../paciente';
import { TRIAGE_PRIORITY_OPTIONS } from '../config/triagemOptions';
import type { TriagePriority } from '../types/triagem';
import type { DemandFieldErrors } from '../utils/triagemValidation';

export interface NewQueueWizardFormState {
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
  limitacao: string;
  participaProgramaSocial: SocialProgramAnswer;
  qualProgramaSocial: string;
  origem: string;
  motivoTerapia: string;
  maioresQueixas: string;
  acompanhamentoAnterior: string;
  diagnosticoSaudeMental: string;
  preferenciaAtendimento: string;
  modalidade: PatientModality;
  acessoInternetOnline: string;
  observacoesPaciente: string;
  prioridade: TriagePriority;
  disponibilidades: AvailabilitySlot[];
}

export type WizardFieldErrors = PatientFieldErrors & DemandFieldErrors;

export interface WizardStepProps {
  form: NewQueueWizardFormState;
  fieldErrors: WizardFieldErrors;
  onFieldChange: <K extends keyof NewQueueWizardFormState>(
    field: K,
    value: NewQueueWizardFormState[K],
  ) => void;
}

export function IdentificationStep({
  nextProntuario,
  form,
  fieldErrors,
  onFieldChange,
}: WizardStepProps & { nextProntuario: string }) {
  const idadeCalculada = calculateAgeFromBirthDate(form.dataNascimento);
  const isMinor = idadeCalculada !== null && idadeCalculada <= 15;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Input label="Nº do prontuário" value={nextProntuario} readOnly />
        <Input
          label="Nome completo"
          required
          placeholder="Nome completo do paciente"
          value={form.nome}
          error={fieldErrors.nome}
          onChange={(event) => onFieldChange('nome', event.target.value)}
          containerClassName="sm:col-span-2"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="CPF"
          required
          inputMode="numeric"
          placeholder="000.000.000-00"
          value={form.cpf}
          error={fieldErrors.cpf}
          onChange={(event) => onFieldChange('cpf', formatCpfMask(event.target.value))}
          className="tabular-nums"
        />
        <Input
          label="RG"
          placeholder="00.000.000-0"
          value={form.rg}
          onChange={(event) => onFieldChange('rg', event.target.value)}
          className="tabular-nums"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Data de nascimento"
          required
          inputMode="numeric"
          placeholder="DD/MM/AAAA"
          value={form.dataNascimento}
          error={fieldErrors.dataNascimento}
          onChange={(event) =>
            onFieldChange('dataNascimento', formatBirthDateMask(event.target.value))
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
          onChange={(event) => onFieldChange('sexo', event.target.value)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Estado civil"
          placeholder="Selecione..."
          options={ESTADO_CIVIL_OPTIONS}
          value={form.estadoCivil}
          onChange={(event) => onFieldChange('estadoCivil', event.target.value)}
        />
        <Select
          label="Escolaridade"
          placeholder="Selecione..."
          options={ESCOLARIDADE_OPTIONS}
          value={form.escolaridade}
          onChange={(event) => onFieldChange('escolaridade', event.target.value)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Profissão"
          placeholder="Ex.: Auxiliar administrativo"
          value={form.profissao}
          onChange={(event) => onFieldChange('profissao', event.target.value)}
        />
        <Select
          label="Está trabalhando no momento?"
          placeholder="Selecione..."
          options={TRABALHANDO_OPTIONS}
          value={form.trabalhandoAtualmente}
          onChange={(event) => onFieldChange('trabalhandoAtualmente', event.target.value)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Telefone / WhatsApp"
          required
          inputMode="numeric"
          placeholder="(11) 90000-0000"
          value={form.telefone}
          error={fieldErrors.telefone}
          onChange={(event) => onFieldChange('telefone', formatPhoneMask(event.target.value))}
          className="tabular-nums"
        />
        <Input
          label="E-mail"
          type="email"
          required
          placeholder="paciente@exemplo.com"
          helperText="Utilizado para notificações de agendamento e envio de documentos para assinatura."
          value={form.email}
          error={fieldErrors.email}
          onChange={(event) => onFieldChange('email', event.target.value)}
        />
      </div>

      <Input
        label="Endereço completo (bairro, cidade e CEP)"
        placeholder="Logradouro, número, bairro, cidade e CEP"
        value={form.endereco}
        onChange={(event) => onFieldChange('endereco', event.target.value)}
      />

      {isMinor && (
        <Alert variant="warning" title="Menor de até 15 anos — Regras obrigatórias (RN-06 / RN-13)">
          Informe nome, CPF e telefone válidos do responsável legal. A modalidade de atendimento será
          definida como <strong>Presencial</strong>.
        </Alert>
      )}

      <ContactPersonFieldset
        legend={isMinor ? 'Responsável legal (obrigatório até 15 anos)' : 'Responsável legal (se houver)'}
        legendClassName="text-sm text-text-primary"
        showCpf
        required={isMinor}
        vinculoLabel="Vínculo / parentesco"
        nomePlaceholder="Nome do responsável"
        vinculoPlaceholder="Ex.: Mãe, pai, tutor"
        telefonePlaceholder="(11) 90000-0000"
        nome={form.guardianNome}
        cpf={form.guardianCpf}
        vinculo={form.guardianVinculo}
        telefone={form.guardianTelefone}
        nomeError={fieldErrors.responsavelNome}
        cpfError={fieldErrors.responsavelCpf}
        telefoneError={fieldErrors.responsavelTelefone}
        onNomeChange={(value) => onFieldChange('guardianNome', value)}
        onCpfChange={(value) => onFieldChange('guardianCpf', value)}
        onVinculoChange={(value) => onFieldChange('guardianVinculo', value)}
        onTelefoneChange={(value) => onFieldChange('guardianTelefone', value)}
      />

      <fieldset className="space-y-2.5 border-t border-border-default pt-3.5">
        <legend className="text-sm font-semibold text-text-primary">Contato de emergência</legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Input
            label="Nome e parentesco"
            required
            placeholder="Ex.: Maria Silva — Mãe"
            value={form.emergencyNomeParentesco}
            error={fieldErrors.emergenciaNomeParentesco}
            onChange={(event) => onFieldChange('emergencyNomeParentesco', event.target.value)}
          />
          <Input
            label="Telefone do contato de emergência"
            required
            type="tel"
            inputMode="numeric"
            placeholder="(11) 90000-0000"
            value={form.emergencyTelefone}
            error={fieldErrors.emergenciaTelefone}
            onChange={(event) =>
              onFieldChange('emergencyTelefone', formatPhoneMask(event.target.value))
            }
            className="tabular-nums"
          />
        </div>
      </fieldset>
    </div>
  );
}

export function SocioeconomicStep({ form, fieldErrors, onFieldChange }: WizardStepProps) {
  return (
    <div className="space-y-4">
      <Select
        label="Origem do encaminhamento"
        options={ORIGIN_OPTIONS}
        value={form.origem}
        onChange={(event) => onFieldChange('origem', event.target.value)}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Limitação ou necessidade de acessibilidade"
          placeholder="Ex.: Nenhuma, mobilidade reduzida..."
          value={form.limitacao}
          onChange={(event) => onFieldChange('limitacao', event.target.value)}
        />
        <Select
          label="Participa de programa social? (COMPP / CREAS)"
          options={SOCIAL_PROGRAM_OPTIONS}
          value={form.participaProgramaSocial}
          onChange={(event) =>
            onFieldChange('participaProgramaSocial', event.target.value as SocialProgramAnswer)
          }
        />
      </div>

      {form.participaProgramaSocial === 'Sim' && (
        <Input
          label="Qual programa social?"
          required
          placeholder="Ex.: CRAS / CadÚnico, CREAS..."
          value={form.qualProgramaSocial}
          error={fieldErrors.qualProgramaSocial}
          onChange={(event) => onFieldChange('qualProgramaSocial', event.target.value)}
        />
      )}

      <Alert variant="info">
        Estas informações apoiam a coordenação no planejamento de acessibilidade e na escolha
        adequada entre teleatendimento ou atendimento presencial no Polo CACS.
      </Alert>
    </div>
  );
}

export function DemandAvailabilityStep({
  canAssignPriority,
  form,
  fieldErrors,
  onFieldChange,
}: WizardStepProps & { canAssignPriority: boolean }) {
  const idadeCalculada = calculateAgeFromBirthDate(form.dataNascimento);
  const isMinor = idadeCalculada !== null && idadeCalculada <= 15;

  return (
    <div className="space-y-4">
      <Textarea
        label="Principal motivo da busca por terapia"
        required
        rows={2}
        value={form.motivoTerapia}
        error={fieldErrors.motivoTerapia}
        onChange={(event) => onFieldChange('motivoTerapia', event.target.value)}
        placeholder="Descreva objetivamente o motivo principal da inscrição..."
      />

      <Textarea
        label="Maiores queixas neste momento"
        required
        rows={2}
        value={form.maioresQueixas}
        error={fieldErrors.maioresQueixas}
        onChange={(event) => onFieldChange('maioresQueixas', event.target.value)}
        placeholder="Descreva as principais queixas informadas na inscrição..."
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Acompanhamento psicológico anterior"
          placeholder="Ex.: Não, primeira busca"
          value={form.acompanhamentoAnterior}
          onChange={(event) => onFieldChange('acompanhamentoAnterior', event.target.value)}
        />
        <Input
          label="Diagnóstico de saúde mental (se houver)"
          placeholder="Ex.: Não possui diagnóstico formal"
          value={form.diagnosticoSaudeMental}
          onChange={(event) => onFieldChange('diagnosticoSaudeMental', event.target.value)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Modalidade preferencial"
          options={
            isMinor
              ? MODALITY_OPTIONS.filter((opt) => opt.value === 'Presencial')
              : MODALITY_OPTIONS
          }
          value={isMinor ? 'Presencial' : form.modalidade}
          error={fieldErrors.modalidade}
          helperText={
            isMinor
              ? 'Atendimento exclusivamente presencial para menores de até 15 anos (RN-13).'
              : undefined
          }
          onChange={(event) => onFieldChange('modalidade', event.target.value as PatientModality)}
        />
        <Select
          label="Preferência de atendimento"
          options={PREFERENCE_OPTIONS}
          value={form.preferenciaAtendimento}
          onChange={(event) => onFieldChange('preferenciaAtendimento', event.target.value)}
        />
      </div>

      <Input
        label="Acesso à internet / ambiente para teleatendimento"
        placeholder="Ex.: Possui Wi-Fi e ambiente reservado"
        value={form.acessoInternetOnline}
        onChange={(event) => onFieldChange('acessoInternetOnline', event.target.value)}
      />

      <Textarea
        label="Observações adicionais do paciente"
        rows={2}
        value={form.observacoesPaciente}
        onChange={(event) => onFieldChange('observacoesPaciente', event.target.value)}
        placeholder="Algo importante compartilhado pelo paciente na inscrição..."
      />

      {canAssignPriority && (
        <Select
          label="Prioridade inicial na fila"
          options={TRIAGE_PRIORITY_OPTIONS}
          value={form.prioridade}
          onChange={(event) => onFieldChange('prioridade', event.target.value as TriagePriority)}
          helperText="A atribuição definitiva pode ser revisada no parecer técnico de triagem."
        />
      )}

      <div className="space-y-1.5">
        <AvailabilitySlotsEditor
          slots={form.disponibilidades}
          onChange={(nextSlots) => onFieldChange('disponibilidades', nextSlots)}
        />
        {fieldErrors.disponibilidades && (
          <p role="alert" className="text-xs font-medium text-danger-fg">
            {fieldErrors.disponibilidades}
          </p>
        )}
      </div>
    </div>
  );
}
