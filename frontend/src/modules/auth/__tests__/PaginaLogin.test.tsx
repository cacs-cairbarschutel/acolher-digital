import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApiClientState } from '../../../shared/api/httpClient';
import { AuthProvider } from '../../../shared/contexts/AuthContext';
import { useAuth } from '../../../shared/hooks/useAuth';
import { ROLES } from '../../../shared/types/auth';
import { PaginaLogin } from '../pages/PaginaLogin';

function PainelDestinoTeste({ rotulo }: { rotulo: string }) {
  const { user, role } = useAuth();
  return (
    <div>
      <h1>{rotulo}</h1>
      <p data-testid="usuario-autenticado">{user?.email}</p>
      <p data-testid="perfil-autenticado">{role}</p>
    </div>
  );
}

function renderizarPaginaLogin(
  rotaInicial: string | { pathname: string; state?: { from?: string } } = '/login',
) {
  return render(
    <MemoryRouter initialEntries={[rotaInicial]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<PaginaLogin />} />
          <Route path="/inicio" element={<PainelDestinoTeste rotulo="Painel Inicial" />} />
          <Route
            path="/fila-triagem"
            element={<PainelDestinoTeste rotulo="Fila de Triagem" />}
          />
          <Route path="/pacientes" element={<PainelDestinoTeste rotulo="Pacientes" />} />
          <Route path="/recuperar-senha" element={<div>Recuperação de senha</div>} />
          <Route path="/inscricao-acolhimento" element={<div>Inscrição pública</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('PaginaLogin — Etapa 1 (Credenciais), RFC 7807 (401/423), Etapa 2 (MFA Dupla Custódia) e segurança', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetApiClientState();
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.restoreAllMocks();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('valida campos obrigatórios/formato e alterna visibilidade da senha com atributos acessíveis', () => {
    renderizarPaginaLogin();

    const botaoEntrar = screen.getByRole('button', { name: /Entrar/i });
    fireEvent.click(botaoEntrar);

    expect(screen.getByText(/Informe seu e-mail institucional/i)).toBeInTheDocument();
    expect(screen.getByText(/Informe sua senha de acesso/i)).toBeInTheDocument();

    const campoSenha = screen.getByLabelText(/^Senha/i);
    const botaoVisibilidade = screen.getByRole('button', { name: /Mostrar senha/i });

    expect(campoSenha).toHaveAttribute('type', 'password');
    expect(botaoVisibilidade).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(botaoVisibilidade);
    expect(campoSenha).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /Ocultar senha/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('exibe mensagens distintas para 401 (credenciais inválidas) e 423 Locked (conta bloqueada) preservando dados digitados', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            title: 'Unauthorized',
            status: 401,
            detail: 'E-mail ou senha informados não conferem.',
          }),
          { status: 401, headers: { 'content-type': 'application/problem+json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            title: 'Locked',
            status: 423,
            detail: 'Conta bloqueada por 15 minutos após 3 tentativas consecutivas.',
          }),
          { status: 423, headers: { 'content-type': 'application/problem+json' } },
        ),
      );

    globalThis.fetch = fetchMock;
    renderizarPaginaLogin();

    const campoEmail = screen.getByLabelText(/E-mail institucional/i);
    const campoSenha = screen.getByLabelText(/^Senha/i);

    fireEvent.change(campoEmail, { target: { value: 'psi@cacs.org.br' } });
    fireEvent.change(campoSenha, { target: { value: 'senha-errada' } });
    fireEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    expect(await screen.findByText('Credenciais inválidas')).toBeInTheDocument();
    expect(screen.getByText('E-mail ou senha informados não conferem.')).toBeInTheDocument();
    expect(campoEmail).toHaveValue('psi@cacs.org.br');
    expect(campoSenha).toHaveValue('senha-errada');

    fireEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    expect(await screen.findByText('Conta temporariamente bloqueada')).toBeInTheDocument();
    expect(
      screen.getByText('Conta bloqueada por 15 minutos após 3 tentativas consecutivas.'),
    ).toBeInTheDocument();
  });

  it('autentica perfil padrão, mantém JWT apenas em memória (sem localStorage) e redireciona para rota autorizada', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          tokenAcesso: 'jwt.valido.memoria',
          usuario: {
            id: 'usr-coord-1',
            nome: 'Dra. Helena Duarte',
            email: 'helena@cacs.org.br',
            perfil: ROLES.COORDENACAO_TECNICA,
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    globalThis.fetch = fetchMock;

    renderizarPaginaLogin({ pathname: '/login', state: { from: '/fila-triagem' } });

    fireEvent.change(screen.getByLabelText(/E-mail institucional/i), {
      target: { value: 'helena@cacs.org.br' },
    });
    fireEvent.change(screen.getByLabelText(/^Senha/i), {
      target: { value: 'SenhaSegura#2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    expect(await screen.findByRole('heading', { name: 'Fila de Triagem' })).toBeInTheDocument();
    expect(screen.getByTestId('usuario-autenticado')).toHaveTextContent('helena@cacs.org.br');
    expect(screen.getByTestId('perfil-autenticado')).toHaveTextContent(ROLES.COORDENACAO_TECNICA);

    // Segurança: nunca persistir JWT, senha ou dados clínicos em storage do navegador
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('transiciona para Etapa 2 (MFA de Dupla Custódia para ADMIN_TI), envia token1 e token2 e redireciona para rota permitida', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            tokenDesafioMfa: 'desafio-mfa-temporario-5m',
            destinatariosMascarados: ['c***1@cacs.org.br', 'c***2@cacs.org.br'],
            expiraEmSegundos: 300,
          }),
          { status: 202, headers: { 'content-type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            accessToken: 'jwt.admin.verificado',
            usuario: {
              id: 'usr-admin-1',
              nome: 'Carlos Admin TI',
              email: 'admin.ti@cacs.org.br',
              perfil: ROLES.ADMIN_TI,
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      );

    globalThis.fetch = fetchMock;

    // Origem /pacientes é proibida para ADMIN_TI; deve redirecionar para /inicio
    renderizarPaginaLogin({ pathname: '/login', state: { from: '/pacientes' } });

    fireEvent.change(screen.getByLabelText(/E-mail institucional/i), {
      target: { value: 'admin.ti@cacs.org.br' },
    });
    fireEvent.change(screen.getByLabelText(/^Senha/i), {
      target: { value: 'SenhaAdmin#2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    expect(await screen.findByText(/Verificação em dois fatores/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Dois códigos de verificação de 6 dígitos foram enviados por e-mail/i),
    ).toBeInTheDocument();
    expect(screen.getByText('c***1@cacs.org.br')).toBeInTheDocument();

    const campoToken1 = screen.getByLabelText(/Primeiro código/i);
    const campoToken2 = screen.getByLabelText(/Segundo código/i);

    fireEvent.change(campoToken1, { target: { value: '12a3456' } });
    fireEvent.change(campoToken2, { target: { value: '654321' } });
    expect(campoToken1).toHaveValue('123456');

    fireEvent.click(screen.getByRole('button', { name: /Verificar códigos/i }));

    expect(await screen.findByRole('heading', { name: 'Painel Inicial' })).toBeInTheDocument();
    expect(screen.getByTestId('perfil-autenticado')).toHaveTextContent(ROLES.ADMIN_TI);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    const [urlLogin, opcoesLogin] = fetchMock.mock.calls[0] as [string, RequestInit];
    const [urlMfa, opcoesMfa] = fetchMock.mock.calls[1] as [string, RequestInit];

    expect(urlLogin).toContain('/api/v1/autenticacao/login');
    expect(JSON.parse(String(opcoesLogin.body))).toEqual({
      email: 'admin.ti@cacs.org.br',
      senha: 'SenhaAdmin#2026',
    });

    expect(urlMfa).toContain('/api/v1/autenticacao/mfa/verificar');
    expect(JSON.parse(String(opcoesMfa.body))).toEqual({
      tokenDesafioMfa: 'desafio-mfa-temporario-5m',
      token1: '123456',
      token2: '654321',
    });

    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('permite voltar da Etapa 2 (MFA) para a Etapa 1 preservando o e-mail informado', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          tokenDesafioMfa: 'desafio-voltar-123',
        }),
        { status: 202, headers: { 'content-type': 'application/json' } },
      ),
    );

    renderizarPaginaLogin();

    fireEvent.change(screen.getByLabelText(/E-mail institucional/i), {
      target: { value: 'admin.ti@cacs.org.br' },
    });
    fireEvent.change(screen.getByLabelText(/^Senha/i), {
      target: { value: 'SenhaAdmin#2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Entrar/i }));

    expect(await screen.findByText(/Verificação em dois fatores/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Voltar/i }));

    expect(await screen.findByText('Acesso ao sistema')).toBeInTheDocument();
    expect(screen.getByLabelText(/E-mail institucional/i)).toHaveValue('admin.ti@cacs.org.br');
    expect(screen.getByLabelText(/^Senha/i)).toHaveValue('');
  });
});
