import { PencilSimple } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Button } from '../../../shared/components/ui/Button';
import { ClinicalPrivacyAlert } from '../../../shared/components/ui/ClinicalPrivacyAlert';
import { DetailField, SectionHeading } from '../../../shared/components/ui/SectionHeading';
import { groupAvailabilityByWeekday } from '../../../shared/utils/schedule';
import type {
  ContactPerson,
  PatientRegistrationData,
  PatientRegistrationUpdate,
} from '../types/paciente';
import { extrairContatoEmergencia } from '../utils/contatoEmergencia';
import { PatientRegistrationEditForm } from './PatientRegistrationEditForm';

export interface PatientRegistrationDetailsProps {
  patient: PatientRegistrationData;
  hasClinicalAccess: boolean;
  canEdit?: boolean;
  onSaveRegistration?: (patientId: string, updates: PatientRegistrationUpdate) => void;
  onEditingChange?: (isEditing: boolean) => void;
}

function renderContactValue(contact: ContactPerson | null | undefined, emptyFallback: string) {
  if (!contact || (!contact.nome && !contact.telefone)) {
    return emptyFallback;
  }
  return (
    <div className="space-y-0.5">
      <p>
        {contact.nome || 'Sem nome'}
        {contact.vinculo ? ` (${contact.vinculo})` : ''}
      </p>
      <p className="text-xs font-normal text-text-secondary tabular-nums">
        {contact.telefone || 'Sem telefone'}
        {contact.cpf ? ` • CPF ${contact.cpf}` : ''}
      </p>
    </div>
  );
}

function renderEmergencyContactValue(
  contact: ContactPerson | string | null | undefined,
  emptyFallback: string,
) {
  const { nomeParentesco, telefone } = extrairContatoEmergencia(contact);
  if (!nomeParentesco && !telefone) {
    return emptyFallback;
  }
  return (
    <div className="space-y-0.5">
      <p>{nomeParentesco || 'Sem identificação'}</p>
      <p className="text-xs font-normal text-text-secondary tabular-nums">
        {telefone || 'Sem telefone'}
      </p>
    </div>
  );
}

/**
 * Exibição estruturada dos Dados Cadastrais do paciente em 4 seções.
 * Delega o modo de edição inline ao componente dedicado `PatientRegistrationEditForm`.
 * Pertence exclusivamente ao domínio `paciente` (sem acoplamento com `triagem`).
 */
export function PatientRegistrationDetails({
  patient,
  hasClinicalAccess,
  canEdit = true,
  onSaveRegistration,
  onEditingChange,
}: PatientRegistrationDetailsProps) {
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setIsEditing(false);
    onEditingChange?.(false);
  }, [patient.id, onEditingChange]);

  if (isEditing && onSaveRegistration) {
    return (
      <PatientRegistrationEditForm
        patient={patient}
        hasClinicalAccess={hasClinicalAccess}
        onCancel={() => {
          setIsEditing(false);
          onEditingChange?.(false);
        }}
        onSave={(patientId, updates) => {
          onSaveRegistration(patientId, updates);
          setIsEditing(false);
          onEditingChange?.(false);
        }}
      />
    );
  }

  const carimboDisplay = patient.carimboDataHora || `${patient.dataInscricao} às 09:00`;
  const qualProgramaDisplay =
    patient.participaProgramaSocial === 'Sim'
      ? patient.qualProgramaSocial || 'Não especificado'
      : 'Não se aplica';
  const groupedAvailability = groupAvailabilityByWeekday(patient.disponibilidades);
  const autorizacaoDisplay =
    patient.autorizacaoInscricao ||
    'Autorizado na inscrição (ciência de triagem e contato institucional)';

  return (
    <div className="divide-y divide-border-default">
      {canEdit && onSaveRegistration && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <p className="text-xs text-text-muted">
            Informações completas preenchidas na inscrição do paciente.
          </p>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<PencilSimple size={16} />}
            onClick={() => {
              setIsEditing(true);
              onEditingChange?.(true);
            }}
          >
            Editar dados cadastrais
          </Button>
        </div>
      )}

      {/* Seção 1: Identificação e Contato */}
      <section className="space-y-4 py-5 first:pt-0">
        <SectionHeading>Identificação e Contato</SectionHeading>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <DetailField label="Data/Hora de inscrição" value={carimboDisplay} tabular />
          <DetailField label="Nome completo" value={patient.nome} />
          <DetailField label="CPF" value={patient.cpf || 'Não informado'} tabular />
          <DetailField label="RG" value={patient.rg || 'Não informado'} tabular />
          <DetailField
            label="Data de nascimento (idade)"
            value={`${patient.dataNascimento || 'Não informada'} (${patient.idade} anos)`}
            tabular
          />
          <DetailField label="Sexo" value={patient.sexo || 'Não informado'} />
          <DetailField label="Estado civil" value={patient.estadoCivil || 'Não informado'} />
          <DetailField label="Escolaridade" value={patient.escolaridade || 'Não informada'} />
          <DetailField label="Profissão" value={patient.profissao || 'Não informada'} />
          <DetailField
            label="Trabalhando no momento"
            value={patient.trabalhandoAtualmente || 'Não informado'}
          />
          <DetailField
            label="Telefone / WhatsApp"
            value={patient.telefone || 'Não informado'}
            tabular
          />
          <DetailField label="E-mail" value={patient.email || 'Não informado'} />
          <DetailField
            label="Endereço (bairro, cidade e CEP)"
            value={patient.endereco || 'Não informado'}
            fullWidth
          />
        </dl>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-3.5 border-t border-border-default pt-4 sm:grid-cols-2">
          <DetailField
            label="Responsável legal"
            value={renderContactValue(patient.responsavelLegal, 'Não possui')}
          />
          <DetailField
            label="Contato de emergência"
            value={renderEmergencyContactValue(patient.contatoEmergencia, 'Não informado')}
          />
        </dl>
      </section>

      {/* Seção 2: Situação Socioeconômica e Acessibilidade */}
      <section className="space-y-4 py-5">
        <SectionHeading>Situação Socioeconômica e Acessibilidade</SectionHeading>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <DetailField label="Origem" value={patient.origem || 'Não informada'} />
          <DetailField label="Limitação / acessibilidade" value={patient.limitacao || 'Nenhuma'} />
          <DetailField
            label="Participa de programa social? (COMPP / CREAS)"
            value={patient.participaProgramaSocial}
          />
          <DetailField label="Se sim, qual?" value={qualProgramaDisplay} />
        </dl>
      </section>

      {/* Seção 3: Informações Clínicas da Inscrição */}
      <section className="space-y-4 py-5">
        <SectionHeading>Informações Clínicas da Inscrição</SectionHeading>

        {hasClinicalAccess ? (
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
            <DetailField
              label="Principal motivo para procurar terapia hoje"
              value={patient.motivoTerapia || 'Não informado'}
              fullWidth
            />
            <DetailField
              label="Maiores queixas neste momento"
              value={patient.maioresQueixas || 'Não informadas'}
              fullWidth
            />
            <DetailField
              label="Já fez acompanhamento psicológico antes?"
              value={patient.acompanhamentoAnterior || 'Não informado'}
            />
            <DetailField
              label="Diagnóstico de transtorno ou saúde mental"
              value={patient.diagnosticoSaudeMental || 'Não informado'}
            />
            <DetailField
              label="Algo importante compartilhado pelo paciente"
              value={patient.observacoesPaciente || 'Nenhuma observação adicional informada.'}
              fullWidth
            />
          </dl>
        ) : (
          <ClinicalPrivacyAlert>
            Os campos clínicos da inscrição (motivo, queixas, histórico psicológico e diagnóstico)
            são restritos aos perfis clínicos autorizados.
          </ClinicalPrivacyAlert>
        )}
      </section>

      {/* Seção 4: Preferências de Atendimento e Autorização */}
      <section className="space-y-4 pt-5">
        <SectionHeading>Preferências de Atendimento e Autorização</SectionHeading>

        <dl className="grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
          <DetailField
            label="Disponibilidade de dias e horários"
            fullWidth
            tabular
            value={
              <div className="mt-0.5 space-y-1">
                {groupedAvailability.length > 0 ? (
                  groupedAvailability.map((group) => (
                    <p key={group.dia}>
                      {group.diaLabel} às {group.horarios.join(', ')}
                    </p>
                  ))
                ) : (
                  <p>Não informada</p>
                )}
              </div>
            }
          />
          <DetailField
            label="Preferência de atendimento"
            value={patient.preferenciaAtendimento || 'Individual'}
          />
          <DetailField label="Modalidade recomendada na triagem" value={patient.modalidade} />
          <DetailField
            label="Acesso à internet / atendimento online"
            value={patient.acessoInternetOnline || patient.modalidade}
            fullWidth
          />
          <DetailField label="Autorização na inscrição" value={autorizacaoDisplay} fullWidth />
        </dl>
      </section>
    </div>
  );
}
