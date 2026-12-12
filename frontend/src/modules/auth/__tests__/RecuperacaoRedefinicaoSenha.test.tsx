import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApiClientState } from '../../../shared/api/httpClient';
import { PaginaRecuperarSenha } from '../pages/PaginaRecuperarSenha';
import { PaginaRedefinirSenha } from '../pages/PaginaRedefinirSenha';

function renderizarFluxoRecuperacao(rotaInicial: string) {
  return render(
    <MemoryRouter initialEntries={[rotaInicial]}>
      <Routes>
        <Route path="/login" element={<h1>Tela de Login</h1>} />
        <Route path="/recuperar-senha" element={<PaginaRecuperarSenha />} />
        <Route path="/redefinir-senha" element={<PaginaRedefinirSenha />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Fluxo de Recuperação e Redefinição de Senha', () => {
  const fetchOriginal = globalThis.fetch;

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    resetApiClientState();
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.restoreAllMocks();
  });

  it('PaginaRecuperarSenha valida e-mail, chama POST /api/v1/autenticacao/esqueci-senha e exibe confirmação neutra', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 204 }));
    globalThis.fetch = fetchMock;

    renderizarFluxoRecuperacao('/recuperar-senha');

    fireEvent.click(screen.getByRole('button', { name: /Enviar instruções/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Informe seu e-mail institucional ou cadastrado.',
    );
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/E-mail institucional ou cadastrado/i), {
      target: { value: 'psicologa@cacs.org.br' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enviar instruções/i }));

    expect(await screen.findByText(/Instruções enviadas com segurança/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Caso o e-mail informado exista em nossa base ativa/i),
    ).toBeInTheDocument();

    const [url, opcoes] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/api/v1/autenticacao/esqueci-senha');
    expect(JSON.parse(String(opcoes.body))).toEqual({ email: 'psicologa@cacs.org.br' });
    expect(screen.getAllByRole('link', { name: /Voltar para o login/i }).length).toBeGreaterThan(0);
  });

  it('PaginaRecuperarSenha mantém confirmação neutra mesmo se a API responder 404 (prevenção de enumeração)', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ status: 404, detail: 'E-mail não localizado' }), {
        status: 404,
        headers: { 'content-type': 'application/problem+json' },
      }),
    );

    renderizarFluxoRecuperacao('/recuperar-senha');

    fireEvent.change(screen.getByLabelText(/E-mail institucional ou cadastrado/i), {
      target: { value: 'desconhecido@cacs.org.br' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enviar instruções/i }));

    expect(await screen.findByText(/Instruções enviadas com segurança/i)).toBeInTheDocument();
    expect(screen.queryByText(/E-mail não localizado/i)).not.toBeInTheDocument();
  });

  it('PaginaRedefinirSenha exibe estado claro quando token está ausente na URL com atalho para solicitar novo link', () => {
    renderizarFluxoRecuperacao('/redefinir-senha');

    expect(screen.getByText(/Link de redefinição inválido ou incompleto/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Solicitar novo link/i })).toHaveAttribute(
      'href',
      '/recuperar-senha',
    );
  });

  it('PaginaRedefinirSenha atualiza indicador de requisitos, valida igualdade e envia POST /api/v1/autenticacao/redefinir-senha', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 204 }));
    globalThis.fetch = fetchMock;

    renderizarFluxoRecuperacao('/redefinir-senha?token=tok-seguro-abc123');

    const campoNovaSenha = screen.getByLabelText(/^Nova senha/i);
    const campoConfirmar = screen.getByLabelText(/^Confirmar nova senha/i);

    expect(screen.getByText(/Não informada \(0\/5\)/i)).toBeInTheDocument();

    // Testa visibilidade acessível
    const botaoMostrarNova = screen.getByRole('button', { name: /Mostrar nova senha/i });
    fireEvent.click(botaoMostrarNova);
    expect(campoNovaSenha).toHaveAttribute('type', 'text');

    // Testa divergência antes do envio
    fireEvent.change(campoNovaSenha, { target: { value: 'Cacs@2026' } });
    expect(screen.getByText(/Forte \(atende todos os requisitos\) \(5\/5\)/i)).toBeInTheDocument();

    fireEvent.change(campoConfirmar, { target: { value: 'Outra@2026' } });
    fireEvent.click(screen.getByRole('button', { name: /Redefinir senha/i }));

    expect(screen.getByText(/As senhas informadas não coincidem/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    // Corrige confirmação e envia
    fireEvent.change(campoConfirmar, { target: { value: 'Cacs@2026' } });
    fireEvent.click(screen.getByRole('button', { name: /Redefinir senha/i }));

    expect(await screen.findByText(/Senha atualizada com sucesso/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ir para o login/i })).toHaveAttribute('href', '/login');

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    const [url, opcoes] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/api/v1/autenticacao/redefinir-senha');
    expect(JSON.parse(String(opcoes.body))).toEqual({
      token: 'tok-seguro-abc123',
      novaSenha: 'Cacs@2026',
      confirmarNovaSenha: 'Cacs@2026',
    });

    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it('PaginaRedefinirSenha trata token expirado/já utilizado (RFC 7807) permitindo solicitar novo link', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          type: 'https://acolherdigital.cacs.org.br/erros/token-expirado',
          title: 'Token expirado',
          status: 410,
          detail: 'Este link de recuperação expirou ou já foi utilizado.',
        }),
        { status: 410, headers: { 'content-type': 'application/problem+json' } },
      ),
    );

    renderizarFluxoRecuperacao('/redefinir-senha?token=tok-expirado');

    fireEvent.change(screen.getByLabelText(/^Nova senha/i), {
      target: { value: 'Cacs@2026' },
    });
    fireEvent.change(screen.getByLabelText(/^Confirmar nova senha/i), {
      target: { value: 'Cacs@2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Redefinir senha/i }));

    expect(
      await screen.findByText(/Link de redefinição expirado ou já utilizado/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Este link de recuperação expirou ou já foi utilizado\./i),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Solicitar novo link/i })).toHaveAttribute(
      'href',
      '/recuperar-senha',
    );
  });
});
