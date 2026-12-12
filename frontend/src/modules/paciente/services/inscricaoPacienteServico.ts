import { apiClient } from '../../../shared/api/httpClient';
import type {
  InscricaoPacienteRequisicaoDTO,
  RespostaInscricaoPacienteDTO,
} from '../types/inscricaoPaciente';

export const ROTA_INSCRICAO_PUBLICA_PACIENTE = '/api/v1/publico/inscricoes/pacientes';

function extrairTexto(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.trim().length > 0 ? valor.trim() : undefined;
}

/**
 * Envia a inscrição pública de paciente/assistido para `POST /api/v1/publico/inscricoes/pacientes`.
 * Quando há documento de identificação do responsável legal (menor <= 15 anos), envia em `multipart/form-data`
 * (`dados` em JSON + `documentoResponsavelLegal` em PDF); caso contrário envia JSON direto.
 * Rota pública: não envia cabeçalho Authorization (`skipAuth: true`).
 */
export async function enviarInscricaoPublicaPaciente(
  requisicao: InscricaoPacienteRequisicaoDTO,
  documentoResponsavelLegal?: File | null,
): Promise<RespostaInscricaoPacienteDTO> {
  let corpo: FormData | InscricaoPacienteRequisicaoDTO = requisicao;

  if (documentoResponsavelLegal) {
    const dadosFormulario = new FormData();
    dadosFormulario.append(
      'dados',
      new Blob([JSON.stringify(requisicao)], { type: 'application/json' }),
    );
    dadosFormulario.append('documentoResponsavelLegal', documentoResponsavelLegal);
    corpo = dadosFormulario;
  }

  const respostaBruta = await apiClient.post<unknown>(ROTA_INSCRICAO_PUBLICA_PACIENTE, corpo, {
    skipAuth: true,
    skipAuthRefresh: true,
  });

  if (typeof respostaBruta !== 'object' || respostaBruta === null || Array.isArray(respostaBruta)) {
    return {};
  }

  const registro = respostaBruta as Record<string, unknown>;
  return {
    protocolo: extrairTexto(registro.protocolo ?? registro.id ?? registro.idPaciente),
    codigoProntuario: extrairTexto(registro.codigoProntuario ?? registro.codigo_prontuario),
    mensagem: extrairTexto(registro.mensagem ?? registro.message),
  };
}
