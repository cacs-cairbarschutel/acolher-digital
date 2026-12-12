import { describe, expect, it } from 'vitest';
import { ROLES } from '../../../shared/types/auth';
import { COLABORADORES_DEV_INICIAIS } from '../mocks/colaboradoresDev';
import {
  TAMANHO_MAXIMO_PDF_BYTES,
  agruparDisponibilidadePorDia,
  filtrarColaboradores,
  normalizarModalidadeAtendimento,
  normalizarStatusColaborador,
  obterPermissoesColaborador,
  validarArquivoPdfColaborador,
} from '../utils/colaboradores';

describe('Domínio Colaboradores — filtros, normalização, PDF (10 MB / %PDF-) e RBAC', () => {
  it('normaliza enums do DATA_MODEL (PENDENTE_VALIDACAO / AMBAS) para o contrato de UI', () => {
    expect(normalizarStatusColaborador('PENDENTE_VALIDACAO')).toBe('PENDENTE_APROVACAO');
    expect(normalizarStatusColaborador('PENDENTE_APROVACAO')).toBe('PENDENTE_APROVACAO');
    expect(normalizarStatusColaborador('ATIVO')).toBe('ATIVO');
    expect(normalizarStatusColaborador('INATIVO')).toBe('INATIVO');

    expect(normalizarModalidadeAtendimento('AMBAS')).toBe('HIBRIDO');
    expect(normalizarModalidadeAtendimento('HIBRIDO')).toBe('HIBRIDO');
    expect(normalizarModalidadeAtendimento('PRESENCIAL')).toBe('PRESENCIAL');
    expect(normalizarModalidadeAtendimento('ONLINE')).toBe('ONLINE');
  });

  it('filtra psicólogos por nome/CRP, status, especialidade e modalidade combinados', () => {
    const porCrp = filtrarColaboradores(COLABORADORES_DEV_INICIAIS, {
      busca: '179340',
      status: 'TODOS',
      especialidade: 'TODAS',
      modalidade: 'TODAS',
    });
    expect(porCrp).toHaveLength(1);
    expect(porCrp[0]?.statusColaborador).toBe('PENDENTE_APROVACAO');

    const ativosOnline = filtrarColaboradores(COLABORADORES_DEV_INICIAIS, {
      busca: '',
      status: 'ATIVO',
      especialidade: 'TODAS',
      modalidade: 'ONLINE',
    });
    expect(ativosOnline).toHaveLength(1);
    expect(ativosOnline[0]?.modalidadeAtendimento).toBe('ONLINE');
  });

  it('agrupa grade de disponibilidade semanal na ordem canônica de Segunda a Sábado', () => {
    const primeiro = COLABORADORES_DEV_INICIAIS[0]!;
    const grupos = agruparDisponibilidadePorDia(primeiro.disponibilidades);

    expect(grupos.map((g) => g.diaSemana)).toEqual(['TERCA', 'QUINTA']);
    expect(grupos[0]?.horarios).toHaveLength(2);
  });

  it('valida estritamente arquivos PDF (extensão, limite 10 MB e assinatura %PDF-)', async () => {
    const pdfValido = new File(['%PDF-1.7 conteudo simulado'], 'Carteira_CRP.pdf', {
      type: 'application/pdf',
    });
    expect(await validarArquivoPdfColaborador(pdfValido)).toBeNull();

    const executavelRenomeado = new File(['MZ\x90\x00executavel'], 'falso.pdf', {
      type: 'application/pdf',
    });
    expect(await validarArquivoPdfColaborador(executavelRenomeado)).toContain('%PDF-');

    const imagemNaoPdf = new File(['png'], 'foto.png', { type: 'image/png' });
    expect(await validarArquivoPdfColaborador(imagemNaoPdf)).toContain('formato PDF');

    const arquivoGrande = new File(['%PDF-1.7'], 'grande.pdf', { type: 'application/pdf' });
    Object.defineProperty(arquivoGrande, 'size', { value: TAMANHO_MAXIMO_PDF_BYTES + 1 });
    expect(await validarArquivoPdfColaborador(arquivoGrande)).toContain('10 MB');
  });

  it('aplica a Matriz RBAC documental (Coordenações, próprio Psicólogo e bloqueio ao ADMIN_TI)', () => {
    const voluntario = { id: 'col-1', email: 'psi@cacs.org.br' };

    expect(
      obterPermissoesColaborador(ROLES.COORDENACAO_ADMINISTRATIVA, { id: 'adm-1' }, voluntario),
    ).toEqual({
      podeGerenciarStatus: true,
      podeValidarDocumentos: true,
      podeEnviarDocumentos: true,
      podeBaixarDocumentos: true,
    });

    expect(
      obterPermissoesColaborador(ROLES.COORDENACAO_TECNICA, { id: 'tec-1' }, voluntario),
    ).toEqual({
      podeGerenciarStatus: true,
      podeValidarDocumentos: true,
      podeEnviarDocumentos: false,
      podeBaixarDocumentos: true,
    });

    // Próprio psicólogo pode enviar e baixar seus documentos, mas nunca aprovar ou alterar status
    expect(
      obterPermissoesColaborador(
        ROLES.PSICOLOGO_VOLUNTARIO,
        { id: 'col-1', email: 'psi@cacs.org.br' },
        voluntario,
      ),
    ).toEqual({
      podeGerenciarStatus: false,
      podeValidarDocumentos: false,
      podeEnviarDocumentos: true,
      podeBaixarDocumentos: true,
    });

    // Outro psicólogo (BOLA/IDOR) e ADMIN_TI são totalmente bloqueados
    expect(
      obterPermissoesColaborador(
        ROLES.PSICOLOGO_VOLUNTARIO,
        { id: 'col-999', email: 'outro@cacs.org.br' },
        voluntario,
      ),
    ).toEqual({
      podeGerenciarStatus: false,
      podeValidarDocumentos: false,
      podeEnviarDocumentos: false,
      podeBaixarDocumentos: false,
    });

    expect(obterPermissoesColaborador(ROLES.ADMIN_TI, { id: 'ti-1' }, voluntario)).toEqual({
      podeGerenciarStatus: false,
      podeValidarDocumentos: false,
      podeEnviarDocumentos: false,
      podeBaixarDocumentos: false,
    });
  });
});
