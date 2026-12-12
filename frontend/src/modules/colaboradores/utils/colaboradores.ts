import { ApiError } from '../../../shared/api/httpClient';
import { ROLES, type Role } from '../../../shared/types/auth';
import type { ExcelTableExportSpec } from '../../../shared/utils/excelExport';
import {
  TAMANHO_MAXIMO_PDF_BYTES,
  formatarTamanhoArquivoPdf,
  validarArquivoPdf,
} from '../../../shared/utils/validacaoPdf';
import type {
  ArquivoColaboradorDTO,
  CampoOrdenacaoColaborador,
  ColaboradorDTO,
  DiaSemanaDisponibilidade,
  DirecaoOrdenacaoColaborador,
  DisponibilidadeHorarioDTO,
  FiltrosColaboradores,
  ModalidadeAtendimento,
  PermissoesColaboradorUI,
  StatusColaborador,
  TipoDocumentoColaborador,
} from '../types/colaborador';

export { TAMANHO_MAXIMO_PDF_BYTES };
export const formatarTamanhoArquivo = formatarTamanhoArquivoPdf;
export const validarArquivoPdfColaborador = validarArquivoPdf;

export const ORDEM_DIAS_SEMANA: readonly DiaSemanaDisponibilidade[] = [
  'SEGUNDA',
  'TERCA',
  'QUARTA',
  'QUINTA',
  'SEXTA',
  'SABADO',
];

export const ROTULO_DIA_SEMANA: Record<DiaSemanaDisponibilidade, string> = {
  SEGUNDA: 'Segunda-feira',
  TERCA: 'Terça-feira',
  QUARTA: 'Quarta-feira',
  QUINTA: 'Quinta-feira',
  SEXTA: 'Sexta-feira',
  SABADO: 'Sábado',
};

export const ROTULO_STATUS_COLABORADOR: Record<StatusColaborador, string> = {
  PENDENTE_APROVACAO: 'Pendente de aprovação',
  ATIVO: 'Ativo',
  INATIVO: 'Inativo',
};

export const ROTULO_MODALIDADE_ATENDIMENTO: Record<ModalidadeAtendimento, string> = {
  PRESENCIAL: 'Presencial',
  ONLINE: 'Online',
  HIBRIDO: 'Híbrido',
};

export const ROTULO_TIPO_DOCUMENTO: Record<TipoDocumentoColaborador, string> = {
  CARTEIRA_CRP: 'Carteira do CRP',
  TERMO_ADESAO: 'Termo de Adesão',
};

const PESO_STATUS: Record<StatusColaborador, number> = {
  PENDENTE_APROVACAO: 3,
  ATIVO: 2,
  INATIVO: 1,
};

export function normalizarStatusColaborador(valorBruto: unknown): StatusColaborador {
  const normalizado = typeof valorBruto === 'string' ? valorBruto.trim().toUpperCase() : '';
  if (normalizado === 'ATIVO') return 'ATIVO';
  if (normalizado === 'INATIVO') return 'INATIVO';
  // Compatibiliza PENDENTE_VALIDACAO (DATA_MODEL.md) e PENDENTE_APROVACAO (contrato UI)
  return 'PENDENTE_APROVACAO';
}

export function normalizarModalidadeAtendimento(valorBruto: unknown): ModalidadeAtendimento {
  const normalizado = typeof valorBruto === 'string' ? valorBruto.trim().toUpperCase() : '';
  if (normalizado === 'PRESENCIAL') return 'PRESENCIAL';
  if (normalizado === 'ONLINE') return 'ONLINE';
  // Compatibiliza AMBAS (DATA_MODEL.md) e HIBRIDO (contrato UI)
  return 'HIBRIDO';
}

function normalizarTextoBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function extrairEspecialidadesDisponiveis(
  colaboradores: readonly ColaboradorDTO[],
): readonly string[] {
  const conjunto = new Set<string>();
  for (const item of colaboradores) {
    const limpa = item.especialidade.trim();
    if (limpa) conjunto.add(limpa);
  }
  return Array.from(conjunto).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export function filtrarColaboradores(
  colaboradores: readonly ColaboradorDTO[],
  filtros: FiltrosColaboradores,
): ColaboradorDTO[] {
  const termo = normalizarTextoBusca(filtros.busca);
  const termoDigitos = filtros.busca.replace(/\D/g, '');

  return colaboradores.filter((item) => {
    if (filtros.status !== 'TODOS' && item.statusColaborador !== filtros.status) {
      return false;
    }

    if (
      filtros.modalidade !== 'TODAS' &&
      item.modalidadeAtendimento !== filtros.modalidade
    ) {
      return false;
    }

    if (
      filtros.especialidade !== 'TODAS' &&
      item.especialidade.trim() !== filtros.especialidade
    ) {
      return false;
    }

    if (!termo) {
      return true;
    }

    const textoAlvo = normalizarTextoBusca(
      [
        item.nomeCompleto,
        item.numCrp,
        item.especialidade,
        item.publicoAlvoPreferencial,
        item.email,
      ].join(' '),
    );

    if (textoAlvo.includes(termo)) {
      return true;
    }

    if (termoDigitos.length >= 2) {
      const crpDigitos = item.numCrp.replace(/\D/g, '');
      const cpfDigitos = item.cpf.replace(/\D/g, '');
      if (crpDigitos.includes(termoDigitos) || cpfDigitos.includes(termoDigitos)) {
        return true;
      }
    }

    return false;
  });
}

export function ordenarColaboradores(
  colaboradores: readonly ColaboradorDTO[],
  campo: CampoOrdenacaoColaborador,
  direcao: DirecaoOrdenacaoColaborador,
): ColaboradorDTO[] {
  const fator = direcao === 'asc' ? 1 : -1;

  return [...colaboradores].sort((a, b) => {
    let comparacao = 0;

    switch (campo) {
      case 'nomeCompleto':
        comparacao = a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR');
        break;
      case 'statusColaborador':
        comparacao = PESO_STATUS[a.statusColaborador] - PESO_STATUS[b.statusColaborador];
        break;
      case 'especialidade':
        comparacao = a.especialidade.localeCompare(b.especialidade, 'pt-BR');
        break;
      case 'modalidadeAtendimento':
        comparacao = ROTULO_MODALIDADE_ATENDIMENTO[a.modalidadeAtendimento].localeCompare(
          ROTULO_MODALIDADE_ATENDIMENTO[b.modalidadeAtendimento],
          'pt-BR',
        );
        break;
      case 'vagasOcupadas':
        comparacao = a.vagasOcupadas - b.vagasOcupadas;
        break;
    }

    if (comparacao !== 0) {
      return comparacao * fator;
    }

    return a.nomeCompleto.localeCompare(b.nomeCompleto, 'pt-BR');
  });
}

export interface GrupoDisponibilidadeDia {
  diaSemana: DiaSemanaDisponibilidade;
  rotuloDia: string;
  horarios: readonly DisponibilidadeHorarioDTO[];
}

export function agruparDisponibilidadePorDia(
  disponibilidades: readonly DisponibilidadeHorarioDTO[],
): readonly GrupoDisponibilidadeDia[] {
  const ativos = disponibilidades.filter((item) => item.ativo);
  const grupos: GrupoDisponibilidadeDia[] = [];

  for (const dia of ORDEM_DIAS_SEMANA) {
    const horariosDia = ativos
      .filter((item) => item.diaSemana === dia)
      .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));

    if (horariosDia.length > 0) {
      grupos.push({
        diaSemana: dia,
        rotuloDia: ROTULO_DIA_SEMANA[dia],
        horarios: horariosDia,
      });
    }
  }

  return grupos;
}

export function formatarHorarioCurto(hora: string): string {
  const limpa = hora.trim();
  return limpa.length >= 5 ? limpa.slice(0, 5) : limpa;
}

export function contarPendenciasDocumentais(
  documentos: readonly ArquivoColaboradorDTO[],
): { obrigatoriosValidados: number; totalObrigatorios: number; pendente: boolean } {
  const tiposObrigatorios: readonly TipoDocumentoColaborador[] = [
    'CARTEIRA_CRP',
    'TERMO_ADESAO',
  ];
  let validados = 0;

  for (const tipo of tiposObrigatorios) {
    const encontrado = documentos.find((doc) => doc.ativo && doc.tipoArquivo === tipo);
    const assinaturaEmDia =
      tipo === 'TERMO_ADESAO' ? encontrado?.statusDocumento === 'ASSINADO' : true;
    if (encontrado?.validado && assinaturaEmDia) {
      validados += 1;
    }
  }

  return {
    obrigatoriosValidados: validados,
    totalObrigatorios: tiposObrigatorios.length,
    pendente: validados < tiposObrigatorios.length,
  };
}

/**
 * Avalia permissões granulares na tela de Psicólogos Voluntários conforme Matriz RBAC do SRS:
 * - COORDENACAO_ADMINISTRATIVA e COORDENACAO_TECNICA: gestão completa e validação documental.
 * - PSICOLOGO_VOLUNTARIO: somente seus próprios documentos (ownership por id/e-mail), sem gestão de status.
 * - ADMIN_TI: acesso documental e cadastral estritamente bloqueado (HTTP 403 / RN-01).
 */
export function obterPermissoesColaborador(
  perfil: Role | null,
  usuarioAtual: { id?: string; email?: string } | null,
  colaborador: Pick<ColaboradorDTO, 'id' | 'email'> | null,
): PermissoesColaboradorUI {
  if (perfil === ROLES.COORDENACAO_ADMINISTRATIVA) {
    return {
      podeGerenciarStatus: true,
      podeValidarDocumentos: true,
      podeEnviarDocumentos: true,
      podeBaixarDocumentos: true,
    };
  }

  if (perfil === ROLES.COORDENACAO_TECNICA) {
    // SRS Seção 2 (Matriz Granular): Coord. Técnica visualiza, baixa e valida CRP/Termo, mas Upload (U) é de Coord. Adm e do próprio voluntário
    return {
      podeGerenciarStatus: true,
      podeValidarDocumentos: true,
      podeEnviarDocumentos: false,
      podeBaixarDocumentos: true,
    };
  }

  if (perfil === ROLES.PSICOLOGO_VOLUNTARIO && usuarioAtual && colaborador) {
    const ehProprioVoluntario =
      (Boolean(usuarioAtual.id) && usuarioAtual.id === colaborador.id) ||
      (Boolean(usuarioAtual.email) &&
        usuarioAtual.email.trim().toLowerCase() === colaborador.email.trim().toLowerCase());

    if (ehProprioVoluntario) {
      return {
        podeGerenciarStatus: false,
        podeValidarDocumentos: false,
        podeEnviarDocumentos: true,
        podeBaixarDocumentos: true,
      };
    }
  }

  return {
    podeGerenciarStatus: false,
    podeValidarDocumentos: false,
    podeEnviarDocumentos: false,
    podeBaixarDocumentos: false,
  };
}

export function extrairMensagemErroRfc7807(erro: unknown, mensagemPadrao: string): string {
  if (erro instanceof ApiError) {
    if (erro.status === 403 || erro.code === 'FORBIDDEN') {
      return 'Seu perfil não possui permissão para executar esta operação ou acessar este documento.';
    }
    if (erro.status === 413) {
      return 'O arquivo enviado ultrapassa o limite máximo de 10 MB aceito pelo servidor.';
    }
    return erro.message || mensagemPadrao;
  }
  return mensagemPadrao;
}

export function montarPlanilhaColaboradores(
  colaboradores: readonly ColaboradorDTO[],
): ExcelTableExportSpec {
  return {
    sheetName: 'Psicologos Voluntarios',
    columns: [
      { header: 'Nome completo', width: 32 },
      { header: 'CRP', width: 18 },
      { header: 'Status', width: 22 },
      { header: 'Modalidade', width: 16 },
      { header: 'Especialidade', width: 28 },
      { header: 'Publico-alvo preferencial', width: 26 },
      { header: 'Vagas ocupadas', width: 16 },
      { header: 'Limite semanal', width: 16 },
      { header: 'Telefone', width: 18 },
      { header: 'E-mail', width: 28 },
    ],
    rows: colaboradores.map((item) => [
      item.nomeCompleto,
      item.numCrp || 'Aguardando CRP',
      ROTULO_STATUS_COLABORADOR[item.statusColaborador],
      ROTULO_MODALIDADE_ATENDIMENTO[item.modalidadeAtendimento],
      item.especialidade || '—',
      item.publicoAlvoPreferencial || '—',
      item.vagasOcupadas,
      item.limiteSessoesSemana,
      item.telefone || '—',
      item.email,
    ]),
  };
}
