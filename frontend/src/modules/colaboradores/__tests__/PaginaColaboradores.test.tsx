import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerApiHandlers, resetApiClientState } from '../../../shared/api/httpClient';
import { AuthContext, type AuthContextValue } from '../../../shared/contexts/AuthContext';
import { ROLES } from '../../../shared/types/auth';
import { getPermissionsForRole, roleHasPermission } from '../../../config/permissions';
import { PaginaColaboradores } from '../pages/PaginaColaboradores';

const VOLUNTARIOS_API_MOCK = [
  {
    id: 'col-10',
    dataCadastro: '01/11/2026',
    nomeCompleto: 'Dra. Beatriz Andrade',
    cpf: '123.456.789-00',
    dataNascimento: '1989-06-12',
    telefone: '(16) 99999-0001',
    email: 'beatriz@cacs.org.br',
    numCrp: 'CRP 06/150001',
    modalidadeAtendimento: 'AMBAS',
    especialidade: 'Terapia Cognitivo-Comportamental',
    publicoAlvoPreferencial: 'Adultos',
    limiteSessoesSemana: 4,
    vagasOcupadas: 2,
    statusColaborador: 'ATIVO',
    ativo: true,
    disponibilidades: [
      {
        id: 'disp-1',
        diaSemana: 'TERCA',
        horaInicio: '18:00',
        horaFim: '19:00',
        modalidade: 'PRESENCIAL',
        ativo: true,
      },
    ],
    documentos: [
      {
        id: 'arq-55',
        tituloArquivo: 'Carteira_CRP_Beatriz.pdf',
        tipoArquivo: 'CARTEIRA_CRP',
        statusDocumento: 'VIGENTE',
        dataUpload: '02/11/2026 às 10:00',
        enviadoPor: 'Dra. Beatriz Andrade',
        validado: true,
        validadoPor: 'Coordenação Administrativa',
        validadoEm: '03/11/2026 às 14:00',
        tamanhoBytes: 245_000,
        ativo: true,
      },
      {
        id: 'arq-56',
        tituloArquivo: 'Minuta_Termo_CAEX_Beatriz.pdf',
        tipoArquivo: 'TERMO_ADESAO',
        statusDocumento: 'PENDENTE_ASSINATURA',
        dataUpload: '02/11/2026 às 10:05',
        enviadoPor: 'Sistema AcolherDigital (Minuta automática)',
        validado: false,
        tamanhoBytes: 180_000,
        ativo: true,
      },
    ],
  },
  {
    id: 'col-11',
    dataCadastro: '04/12/2026',
    nomeCompleto: 'Dr. Lucas Freitas',
    cpf: '987.654.321-11',
    dataNascimento: '1992-02-20',
    telefone: '(16) 99999-0002',
    email: 'lucas@cacs.org.br',
    numCrp: 'CRP 06/188420',
    modalidadeAtendimento: 'PRESENCIAL',
    especialidade: 'Psicologia Infantojuvenil',
    publicoAlvoPreferencial: 'Crianças e adolescentes',
    limiteSessoesSemana: 3,
    vagasOcupadas: 0,
    statusColaborador: 'PENDENTE_VALIDACAO',
    ativo: true,
    disponibilidades: [],
    documentos: [],
  },
];

function criarContextoAuthTeste(): AuthContextValue {
  const perfil = ROLES.COORDENACAO_ADMINISTRATIVA;
  return {
    session: {
      user: {
        id: 'coord-adm-1',
        nome: 'Coordenação Administrativa',
        email: 'coord.adm@cacs.org.br',
        role: perfil,
      },
      role: perfil,
      isSimulated: false,
      startedAt: '2026-12-10T10:00:00.000Z',
    },
    user: {
      id: 'coord-adm-1',
      nome: 'Coordenação Administrativa',
      email: 'coord.adm@cacs.org.br',
      role: perfil,
    },
    role: perfil,
    isAuthenticated: true,
    isLoading: false,
    isDevSimulationEnabled: false,
    permissions: getPermissionsForRole(perfil),
    hasPermission: (permissao) => roleHasPermission(perfil, permissao),
    loginAsDevRole: vi.fn(),
    switchDevRole: vi.fn(),
    setAccessToken: vi.fn(),
    iniciarSessaoJwt: vi.fn(),
    logout: vi.fn(),
  };
}

function renderizarPaginaColaboradores() {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={criarContextoAuthTeste()}>
        <PaginaColaboradores />
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

describe('PaginaColaboradores — listagem, filtros, Drawer, desligamento e documentos PDF', () => {
  const fetchOriginal = globalThis.fetch;
  const createObjectUrlOriginal = URL.createObjectURL;
  const revokeObjectUrlOriginal = URL.revokeObjectURL;

  beforeEach(() => {
    resetApiClientState();
    registerApiHandlers({ getAccessToken: () => 'jwt-coord-adm' });
    URL.createObjectURL = vi.fn(() => 'blob:mock-pdf');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    URL.createObjectURL = createObjectUrlOriginal;
    URL.revokeObjectURL = revokeObjectUrlOriginal;
    vi.restoreAllMocks();
  });

  it('carrega voluntários da API, filtra por CRP/status/modalidade e exibe estado vazio útil', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ conteudo: VOLUNTARIOS_API_MOCK }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    renderizarPaginaColaboradores();

    expect(await screen.findAllByText('Dra. Beatriz Andrade')).not.toHaveLength(0);
    expect(screen.getAllByText('Dr. Lucas Freitas')).not.toHaveLength(0);

    // Filtra por status PENDENTE_APROVACAO (normalizado de PENDENTE_VALIDACAO)
    fireEvent.change(screen.getByLabelText(/Filtrar por status do voluntário/i), {
      target: { value: 'PENDENTE_APROVACAO' },
    });

    expect(screen.queryAllByText('Dra. Beatriz Andrade')).toHaveLength(0);
    expect(screen.getAllByText('Dr. Lucas Freitas')).not.toHaveLength(0);

    // Busca sem correspondência aciona EmptyState com ação de limpar filtros
    fireEvent.change(screen.getByLabelText(/Buscar psicólogos voluntários/i), {
      target: { value: 'CRP-INEXISTENTE' },
    });
    expect(screen.getByText(/Nenhum psicólogo voluntário encontrado/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Limpar filtros/i })[0]!);
    expect(screen.getAllByText('Dra. Beatriz Andrade')).not.toHaveLength(0);
  });

  it('abre Drawer com disponibilidade, executa download autenticado via Blob e confirma desligamento com aviso de revogação imediata', async () => {
    const fetchMock = vi
      .fn()
      // 1. GET /api/v1/colaboradores
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ conteudo: VOLUNTARIOS_API_MOCK }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )
      // 2. GET /api/v1/documentos/arq-55/download (Blob autenticado)
      .mockResolvedValueOnce(
        new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), {
          status: 200,
          headers: {
            'content-type': 'application/pdf',
            'content-disposition': 'attachment; filename="Carteira_CRP_Beatriz.pdf"',
          },
        }),
      )
      // 3. PATCH /api/v1/colaboradores/col-10/status (Desligamento)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ...VOLUNTARIOS_API_MOCK[0],
            statusColaborador: 'INATIVO',
            ativo: false,
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        ),
      );

    globalThis.fetch = fetchMock;
    renderizarPaginaColaboradores();

    const botaoBeatriz = await screen.findByRole('button', { name: 'Dra. Beatriz Andrade' });
    fireEvent.click(botaoBeatriz);

    expect(screen.getByText('Detalhes do psicólogo voluntário')).toBeInTheDocument();

    // Aba Disponibilidade
    fireEvent.click(screen.getByRole('tab', { name: /Disponibilidade/i }));
    expect(screen.getByText('Terça-feira')).toBeInTheDocument();
    expect(screen.getByText(/18:00 – 19:00/i)).toBeInTheDocument();

    // Aba Documentos + Ciclo de vida (Vigente / Aguardando assinatura) + Download autenticado via endpoint Blob
    fireEvent.click(screen.getByRole('tab', { name: /Documentos/i }));
    expect(screen.getByText('Carteira_CRP_Beatriz.pdf')).toBeInTheDocument();
    expect(screen.getByText('Vigente / Anexado')).toBeInTheDocument();
    expect(screen.getByText('Aguardando assinatura')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Baixar Minuta \(PDF\)/i })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Anexar Versão Assinada \(PDF\)/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Baixar PDF$/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    const [urlDownload, opcoesDownload] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(urlDownload).toContain('/api/v1/documentos/arq-55/download');
    expect((opcoesDownload.headers as Headers).get('Authorization')).toBe('Bearer jwt-coord-adm');

    // Modal de confirmação de desligamento com aviso explícito de revogação imediata
    fireEvent.click(screen.getByRole('button', { name: /Inativar \/ Desligar/i }));
    expect(
      screen.getByText(/O desligamento revoga o acesso imediatamente/i),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Motivo ou observação do desligamento/i), {
      target: { value: 'Encerramento do ciclo voluntário' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirmar desligamento/i }));

    expect(await screen.findByText(/Voluntário desligado e acesso revogado/i)).toBeInTheDocument();
    const [urlStatus, opcoesStatus] = fetchMock.mock.calls[2] as [string, RequestInit];
    expect(urlStatus).toContain('/api/v1/colaboradores/col-10/status');
    expect(JSON.parse(String(opcoesStatus.body))).toEqual({
      acao: 'INATIVAR',
      motivo: 'Encerramento do ciclo voluntário',
    });
  });

  it('valida upload de PDF (rejeita arquivo inválido e envia PDF válido via multipart)', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ conteudo: VOLUNTARIOS_API_MOCK }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            idArquivo: 'arq-99',
            tituloArquivo: 'Termo_Adesao_Beatriz.pdf',
            tipoArquivo: 'TERMO_ADESAO',
            statusDocumento: 'ASSINADO',
            dataUpload: '10/12/2026 às 11:55',
            enviadoPor: 'Coordenação Administrativa',
            validado: false,
            tamanhoBytes: 24,
            ativo: true,
          }),
          { status: 201, headers: { 'content-type': 'application/json' } },
        ),
      );

    globalThis.fetch = fetchMock;
    renderizarPaginaColaboradores();

    const botaoBeatriz = await screen.findByRole('button', { name: 'Dra. Beatriz Andrade' });
    fireEvent.click(botaoBeatriz);
    fireEvent.click(screen.getByRole('tab', { name: /Documentos/i }));
    fireEvent.click(screen.getByRole('button', { name: /Anexar Versão Assinada \(PDF\)/i }));

    const inputArquivo = screen.getByLabelText(/Arquivo PDF/i);

    // Arquivo não-PDF é rejeitado na UI antes da chamada à API
    const arquivoInvalido = new File(['texto comum'], 'nota.txt', { type: 'text/plain' });
    fireEvent.change(inputArquivo, { target: { files: [arquivoInvalido] } });
    expect(await screen.findByText(/Envie exclusivamente arquivos no formato PDF/i)).toBeInTheDocument();

    // PDF válido (%PDF-) passa e envia multipart para POST /api/v1/documentos/upload com status ASSINADO
    const pdfValido = new File(['%PDF-1.7 termo assinado'], 'Termo_Adesao_Beatriz.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(inputArquivo, { target: { files: [pdfValido] } });
    expect(await screen.findByText(/Termo_Adesao_Beatriz\.pdf/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Confirmar envio/i }));

    expect(await screen.findByText(/Versão assinada anexada com sucesso/i)).toBeInTheDocument();
    const [urlUpload, opcoesUpload] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(urlUpload).toContain('/api/v1/documentos/upload');
    expect(opcoesUpload.body).toBeInstanceOf(FormData);
    const corpoForm = opcoesUpload.body as FormData;
    expect(corpoForm.get('tipoArquivo')).toBe('TERMO_ADESAO');
    expect(corpoForm.get('statusDocumento')).toBe('ASSINADO');
    expect(corpoForm.get('idColaborador')).toBe('col-10');
  });
});
