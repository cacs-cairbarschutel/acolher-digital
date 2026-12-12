import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type {
  DocumentoCicloVidaItem,
  OpcaoTipoDocumentoUpload,
} from '../../types/documento';
import { PainelGestaoDocumentos } from '../ui/PainelGestaoDocumentos';

const OPCOES_MOCK: readonly OpcaoTipoDocumentoUpload[] = [
  {
    valor: 'termo_responsabilidade',
    rotulo: 'Termo de Consentimento Livre e Esclarecido (TCLE)',
    tipoArquivo: 'TCLE',
    statusPadrao: 'ASSINADO',
  },
  {
    valor: 'documento_identidade',
    rotulo: 'Documento de Identidade (RG/CNH)',
    tipoArquivo: 'FICHA_CADASTRAL',
    statusPadrao: 'VIGENTE',
  },
];

const DOCUMENTOS_MOCK: readonly DocumentoCicloVidaItem[] = [
  {
    id: 'doc-tcle-minuta',
    chaveTipo: 'termo_responsabilidade',
    titulo: 'Termo de Consentimento Livre e Esclarecido (TCLE)',
    nomeArquivo: 'Minuta_TCLE_PRONT-0015.pdf',
    tipoArquivo: 'TCLE',
    statusDocumento: 'PENDENTE_ASSINATURA',
    validado: false,
    enviadoPor: 'Sistema AcolherDigital',
    enviadoEm: '11/12/2026 às 10:00',
  },
  {
    id: 'doc-tcle-assinado',
    chaveTipo: 'termo_responsabilidade',
    titulo: 'TCLE Assinado Anterior',
    nomeArquivo: 'TCLE_Assinado_PRONT-0015.pdf',
    tipoArquivo: 'TCLE',
    statusDocumento: 'ASSINADO',
    validado: true,
  },
  {
    id: 'doc-rg',
    chaveTipo: 'documento_identidade',
    titulo: 'Documento de Identidade do Responsável Legal',
    nomeArquivo: 'RG_Responsavel.pdf',
    tipoArquivo: 'FICHA_CADASTRAL',
    statusDocumento: 'VIGENTE',
    validado: false,
  },
];

describe('PainelGestaoDocumentos — ciclo de vida documental e RBAC', () => {
  it('exibe badges acessíveis e ações corretas para PENDENTE_ASSINATURA, ASSINADO e VIGENTE', () => {
    const aoBaixar = vi.fn();

    render(
      <PainelGestaoDocumentos
        chaveContexto="pac-15"
        subtitulo="Documentos do paciente"
        mensagemVazio="Sem documentos"
        documentos={DOCUMENTOS_MOCK}
        opcoesTipoUpload={OPCOES_MOCK}
        permissoes={{ podeEnviar: true, podeBaixar: true, podeValidar: true }}
        aoEnviarDocumento={vi.fn()}
        aoBaixarDocumento={aoBaixar}
        aoAlterarValidacao={vi.fn()}
      />,
    );

    expect(screen.getByText('Aguardando assinatura')).toBeInTheDocument();
    expect(screen.getByText('Assinado')).toBeInTheDocument();
    expect(screen.getByText('Vigente / Anexado')).toBeInTheDocument();

    const btnMinuta = screen.getByRole('button', { name: /Baixar Minuta \(PDF\)/i });
    expect(btnMinuta).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Anexar Versão Assinada \(PDF\)/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Baixar PDF$/i })).toHaveLength(2);

    fireEvent.click(btnMinuta);
    expect(aoBaixar).toHaveBeenCalledWith('doc-tcle-minuta', 'Minuta_TCLE_PRONT-0015.pdf');
  });

  it('oculta controles de upload e substituição quando perfil não possui permissão de envio (RBAC)', () => {
    render(
      <PainelGestaoDocumentos
        chaveContexto="pac-15"
        subtitulo="Documentos do paciente"
        mensagemVazio="Sem documentos"
        documentos={DOCUMENTOS_MOCK}
        opcoesTipoUpload={OPCOES_MOCK}
        permissoes={{ podeEnviar: false, podeBaixar: true, podeValidar: true }}
        aoEnviarDocumento={vi.fn()}
        aoBaixarDocumento={vi.fn()}
        aoAlterarValidacao={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: /Enviar documento PDF/i })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Anexar Versão Assinada \(PDF\)/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Substituir/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Baixar Minuta \(PDF\)/i })).toBeInTheDocument();
  });
});
