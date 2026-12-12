import type { AlertVariant } from '../../../shared/components/ui/Alert';
import type {
  BlocoHorarioGrade,
  DiaSemanaGrade,
  ModalidadeGrade,
} from '../../../shared/components/ui/EditorDisponibilidadeSemanal';

export type EtapaInscricaoPaciente = 1 | 2 | 3 | 4;

export type PreferenciaModalidadePaciente = 'PRESENCIAL' | 'ONLINE' | 'INDIFERENTE';

export interface EnderecoInscricaoPacienteDTO {
  cep: string;
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
  pais: string;
}

export interface FormularioInscricaoPaciente {
  nomeCompleto: string;
  cpf: string;
  rg: string;
  dataNascimento: string;
  sexo: string;
  estadoCivil: string;
  profissao: string;
  escolaridade: string;
  telefone: string;
  email: string;
  nomeParentescoContatoEmergencia: string;
  telefoneContatoEmergencia: string;
  limitacao: string;
  participaProgramaSocial: boolean;
  qualProgramaSocial: string;
  nomeResponsavelLegal: string;
  cpfResponsavelLegal: string;
  contatoResponsavelLegal: string;
  documentoResponsavelLegal: File | null;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  pais: string;
  motivoTerapia: string;
  maioresQueixas: string;
  fezAcompanhamentoAnterior: boolean;
  diagnosticoSaudeMental: string;
  trabalhandoAtualmente: boolean;
  observacoesPaciente: string;
  preferenciaModalidade: PreferenciaModalidadePaciente;
  disponibilidadeOnline: boolean;
  disponibilidades: readonly BlocoHorarioGrade[];
  autorizacaoLgpd: boolean;
}

export type CampoErroInscricaoPaciente =
  | 'nomeCompleto'
  | 'cpf'
  | 'dataNascimento'
  | 'sexo'
  | 'telefone'
  | 'email'
  | 'nomeParentescoContatoEmergencia'
  | 'telefoneContatoEmergencia'
  | 'qualProgramaSocial'
  | 'nomeResponsavelLegal'
  | 'cpfResponsavelLegal'
  | 'contatoResponsavelLegal'
  | 'documentoResponsavelLegal'
  | 'cep'
  | 'rua'
  | 'numero'
  | 'bairro'
  | 'cidade'
  | 'estado'
  | 'pais'
  | 'motivoTerapia'
  | 'maioresQueixas'
  | 'preferenciaModalidade'
  | 'disponibilidades'
  | 'autorizacaoLgpd';

export type ErrosInscricaoPaciente = Partial<Record<CampoErroInscricaoPaciente, string>>;

export interface AlertaInscricaoPaciente {
  variante: AlertVariant;
  titulo: string;
  mensagem: string;
}

export interface InscricaoPacienteRequisicaoDTO {
  nomeCompleto: string;
  cpf: string;
  rg?: string;
  dataNascimento: string;
  sexo: string;
  estadoCivil?: string;
  profissao?: string;
  escolaridade?: string;
  telefone: string;
  email: string;
  contatoEmergencia: string;
  limitacao?: string;
  participaProgramaSocial: boolean;
  qualProgramaSocial?: string;
  nomeResponsavelLegal?: string;
  cpfResponsavelLegal?: string;
  contatoResponsavelLegal?: string;
  endereco: EnderecoInscricaoPacienteDTO;
  triagem: {
    motivoTerapia: string;
    maioresQueixas: string;
    fezAcompanhamentoAnterior: boolean;
    diagnosticoSaudeMental?: string;
    trabalhandoAtualmente: boolean;
    preferenciaModalidade: PreferenciaModalidadePaciente;
    disponibilidadeOnline: boolean;
    observacoesPaciente?: string;
  };
  disponibilidades: ReadonlyArray<{
    diaSemana: DiaSemanaGrade;
    horaInicio: string;
    horaFim: string;
    modalidade: ModalidadeGrade;
  }>;
  autorizacaoLgpd: boolean;
}

export interface RespostaInscricaoPacienteDTO {
  protocolo?: string;
  codigoProntuario?: string;
  mensagem?: string;
}
