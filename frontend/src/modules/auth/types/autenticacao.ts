import type { Role } from '../../../shared/types/auth';

export type EtapaLogin = 'CREDENCIAIS' | 'VERIFICACAO_MFA';

export interface CredenciaisLoginDTO {
  email: string;
  senha: string;
}

export interface VerificacaoMfaDTO {
  tokenDesafioMfa: string;
  token1: string;
  token2: string;
}

export interface SolicitarRecuperacaoSenhaDTO {
  email: string;
}

export interface RedefinirSenhaDTO {
  token: string;
  novaSenha: string;
  confirmarNovaSenha: string;
}

export interface RequisitoSenhaAvaliado {
  id: 'comprimentoMinimo' | 'letraMaiuscula' | 'letraMinuscula' | 'numero' | 'caractereEspecial';
  rotulo: string;
  atendido: boolean;
}

export interface AvaliacaoForcaSenha {
  requisitos: readonly RequisitoSenhaAvaliado[];
  quantidadeAtendida: number;
  totalRequisitos: number;
  valida: boolean;
  nivel: 'VAZIA' | 'FRACA' | 'MEDIA' | 'FORTE';
  rotuloNivel: string;
}

export interface ErrosFormularioRecuperacao {
  email?: string;
}

export interface ErrosFormularioRedefinicao {
  novaSenha?: string;
  confirmarNovaSenha?: string;
}

export interface ErroRedefinicaoMapeado {
  alerta: AlertaAutenticacao;
  errosCampo: ErrosFormularioRedefinicao;
  tokenInvalidoOuExpirado: boolean;
}

export interface UsuarioAutenticadoDTO {
  id: string;
  nome: string;
  email: string;
  perfil: Role;
  identificadorProfissional?: string;
  unidade?: string;
}

export interface RespostaAutenticacaoDTO {
  tokenAcesso: string;
  tipoToken?: string;
  expiraEm?: string;
  usuario: UsuarioAutenticadoDTO;
}

export interface DesafioMfaDTO {
  tokenDesafioMfa: string;
  mensagem?: string;
  destinatariosMascarados?: readonly string[];
  expiraEmSegundos?: number;
}

export type ResultadoAutenticacao =
  | {
      tipo: 'SUCESSO';
      dados: RespostaAutenticacaoDTO;
    }
  | {
      tipo: 'DESAFIO_MFA';
      desafio: DesafioMfaDTO;
    };

export interface ViolacaoCampoRfc7807 {
  campo?: string;
  field?: string;
  mensagem?: string;
  message?: string;
}

export interface DetalheProblemaRfc7807 {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  violacoes?: Record<string, string> | readonly ViolacaoCampoRfc7807[];
  erros?: Record<string, string> | readonly ViolacaoCampoRfc7807[];
  errors?: Record<string, string> | readonly ViolacaoCampoRfc7807[];
}

export interface ErrosFormularioLogin {
  email?: string;
  senha?: string;
  token1?: string;
  token2?: string;
}

export interface AlertaAutenticacao {
  variante: 'danger' | 'warning';
  titulo: string;
  mensagem: string;
}

export interface ErroAutenticacaoMapeado {
  alerta: AlertaAutenticacao;
  errosCampo: ErrosFormularioLogin;
}
