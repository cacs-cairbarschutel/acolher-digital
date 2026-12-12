/**
 * Fachada pública explícita do domínio `paciente` (skills.md §3.4).
 * Outros domínios (ex.: `triagem`) devem consumir somente os contratos exportados aqui,
 * sem importar arquivos internos diretamente.
 */

export {
  ContactPersonFieldset,
  type ContactPersonFieldsetProps,
} from './components/ContactPersonFieldset';
export {
  PatientRegistrationDetails,
  type PatientRegistrationDetailsProps,
} from './components/PatientRegistrationDetails';

export type {
  ContactPerson,
  PatientModality,
  PatientRegistrationData,
  PatientRegistrationUpdate,
  SocialProgramAnswer,
} from './types/paciente';

export {
  buildPatientRegistrationPdfSpec,
  type PatientSheetExportOptions,
} from './utils/patientExports';

export {
  converterContatoEmergenciaParaPessoa,
  extrairContatoEmergencia,
  formatarContatoEmergencia,
  type ContatoEmergenciaDesmembrado,
} from './utils/contatoEmergencia';

export {
  validatePatientIdentification,
  validatePatientSocioeconomic,
  type IdentificationValidationInput,
  type PatientFieldErrors,
  type SocioeconomicValidationInput,
} from './utils/pacienteValidation';

export {
  OPCOES_UPLOAD_DOCUMENTO_PACIENTE,
  mapearDocumentosPacienteParaCicloVida,
  type DocumentoPacienteBase,
} from './utils/documentosPaciente';

export type {
  EnderecoInscricaoPacienteDTO,
  InscricaoPacienteRequisicaoDTO,
  PreferenciaModalidadePaciente,
  RespostaInscricaoPacienteDTO,
} from './types/inscricaoPaciente';
