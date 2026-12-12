import type { AlertVariant } from '../../../shared/components/ui/Alert';
import type { StatusDocumento } from '../../../shared/types/documento';

export type StatusColaborador = 'PENDENTE_APROVACAO' | 'ATIVO' | 'INATIVO';

export type FiltroStatusColaborador = 'TODOS' | StatusColaborador;

export type ModalidadeAtendimento = 'PRESENCIAL' | 'ONLINE' | 'HIBRIDO';

export type FiltroModalidadeColaborador = 'TODAS' | ModalidadeAtendimento;

export type DiaSemanaDisponibilidade =
  | 'SEGUNDA'
  | 'TERCA'
  | 'QUARTA'
  | 'QUINTA'
  | 'SEXTA'
  | 'SABADO';

export type ModalidadeHorario = 'PRESENCIAL' | 'ONLINE';

export type TipoDocumentoColaborador = 'CARTEIRA_CRP' | 'TERMO_ADESAO';

export type CampoOrdenacaoColaborador =
  | 'nomeCompleto'
  | 'statusColaborador'
  | 'especialidade'
  | 'modalidadeAtendimento'
  | 'vagasOcupadas';

export type DirecaoOrdenacaoColaborador = 'asc' | 'desc';

export type AcaoAlteracaoStatusColaborador = 'APROVAR' | 'ATIVAR' | 'INATIVAR';

export interface DisponibilidadeHorarioDTO {
  id: string;
  diaSemana: DiaSemanaDisponibilidade;
  horaInicio: string;
  horaFim: string;
  modalidade: ModalidadeHorario;
  ativo: boolean;
}

export interface ArquivoColaboradorDTO {
  id: string;
  tituloArquivo: string;
  tipoArquivo: TipoDocumentoColaborador;
  statusDocumento: StatusDocumento;
  dataUpload: string;
  enviadoPor?: string;
  validado: boolean;
  validadoPor?: string | null;
  validadoEm?: string | null;
  tamanhoBytes?: number;
  ativo: boolean;
}

export interface EnderecoColaboradorDTO {
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
}

export interface ColaboradorDTO {
  id: string;
  dataCadastro: string;
  nomeCompleto: string;
  cpf: string;
  rg?: string;
  dataNascimento: string;
  telefone: string;
  email: string;
  redeSocial?: string;
  numCrp: string;
  modalidadeAtendimento: ModalidadeAtendimento;
  especialidade: string;
  publicoAlvoPreferencial: string;
  experienciaAnterior?: string;
  propostaAtendimento?: string;
  limiteSessoesSemana: number;
  vagasOcupadas: number;
  statusColaborador: StatusColaborador;
  ativo: boolean;
  endereco?: EnderecoColaboradorDTO;
  disponibilidades: readonly DisponibilidadeHorarioDTO[];
  documentos: readonly ArquivoColaboradorDTO[];
}

export interface FiltrosColaboradores {
  busca: string;
  status: FiltroStatusColaborador;
  especialidade: string;
  modalidade: FiltroModalidadeColaborador;
}

export interface FeedbackColaboradores {
  variante: AlertVariant;
  titulo: string;
  mensagem: string;
}

export interface PermissoesColaboradorUI {
  podeGerenciarStatus: boolean;
  podeValidarDocumentos: boolean;
  podeEnviarDocumentos: boolean;
  podeBaixarDocumentos: boolean;
}

export interface AlteracaoStatusRequisicaoDTO {
  acao: AcaoAlteracaoStatusColaborador;
  motivo?: string;
}

export interface UploadDocumentoColaboradorDTO {
  tipoArquivo: TipoDocumentoColaborador;
  statusDocumento?: 'ASSINADO' | 'VIGENTE';
  arquivo: File;
}

export type EtapaInscricaoVoluntario = 1 | 2 | 3 | 4;

export interface BlocoDisponibilidadeFormulario {
  id: string;
  diaSemana: DiaSemanaDisponibilidade;
  horaInicio: string;
  horaFim: string;
  modalidade: ModalidadeHorario;
}

export interface FormularioInscricaoVoluntario {
  nomeCompleto: string;
  cpf: string;
  rg: string;
  dataNascimento: string;
  telefone: string;
  email: string;
  redeSocial: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  pais: string;
  numCrp: string;
  modalidadeAtendimento: ModalidadeAtendimento;
  especialidade: string;
  publicoAlvoPreferencial: string;
  limiteSessoesSemana: string;
  experienciaAnterior: string;
  propostaAtendimento: string;
  disponibilidades: readonly BlocoDisponibilidadeFormulario[];
  consentimentoLgpd: boolean;
}

export type CampoErroInscricaoVoluntario =
  | 'nomeCompleto'
  | 'cpf'
  | 'dataNascimento'
  | 'telefone'
  | 'email'
  | 'cep'
  | 'rua'
  | 'numero'
  | 'bairro'
  | 'cidade'
  | 'estado'
  | 'pais'
  | 'numCrp'
  | 'modalidadeAtendimento'
  | 'especialidade'
  | 'publicoAlvoPreferencial'
  | 'limiteSessoesSemana'
  | 'disponibilidades'
  | 'consentimentoLgpd';

export type ErrosInscricaoVoluntario = Partial<Record<CampoErroInscricaoVoluntario, string>>;

export interface InscricaoVoluntarioRequisicaoDTO {
  nomeCompleto: string;
  cpf: string;
  rg?: string;
  dataNascimento: string;
  telefone: string;
  email: string;
  redeSocial?: string;
  endereco: {
    cep: string;
    rua: string;
    numero: string;
    complemento?: string;
    bairro: string;
    cidade: string;
    estado: string;
    pais: string;
  };
  numCrp: string;
  modalidadeAtendimento: ModalidadeAtendimento;
  especialidade: string;
  publicoAlvoPreferencial: string;
  limiteSessoesSemana: number;
  experienciaAnterior?: string;
  propostaAtendimento?: string;
  disponibilidades: ReadonlyArray<{
    diaSemana: DiaSemanaDisponibilidade;
    horaInicio: string;
    horaFim: string;
    modalidade: ModalidadeHorario;
  }>;
  consentimentoLgpd: boolean;
}

export interface RespostaInscricaoVoluntarioDTO {
  protocolo?: string;
  mensagem?: string;
}
