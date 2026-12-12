import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApiClientState } from '../../../shared/api/httpClient';
import { PaginaInscricaoVoluntario } from '../pages/PaginaInscricaoVoluntario';

function renderizarInscricaoVoluntario() {
  return render(
    <MemoryRouter initialEntries={['/inscricao-voluntario']}>
      <Routes>
        <Route path="/inscricao-voluntario" element={<PaginaInscricaoVoluntario />} />
        <Route path="/login" element={<h1>Tela de Login</h1>} />
        <Route path="/inscricao-acolhimento" element={<h1>Inscrição Paciente</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

function preencherEtapas1a3() {
  // Etapa 1 — Identificação
  fireEvent.change(screen.getByLabelText(/Nome completo/i), {
    target: { value: 'Dra. Fernanda Ribeiro' },
  });
  fireEvent.change(screen.getByLabelText(/^CPF/i), {
    target: { value: '52998224725' },
  });
  fireEvent.change(screen.getByLabelText(/Data de nascimento/i), {
    target: { value: '12081989' },
  });
  fireEvent.change(screen.getByLabelText(/Telefone \/ WhatsApp/i), {
    target: { value: '16991234567' },
  });
  fireEvent.change(screen.getByLabelText(/^E-mail/i), {
    target: { value: 'fernanda.ribeiro@exemplo.org.br' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Próxima etapa/i }));

  // Etapa 2 — Endereço
  fireEvent.change(screen.getByLabelText(/^CEP/i), {
    target: { value: '14801000' },
  });
  fireEvent.change(screen.getByLabelText(/Rua \/ Logradouro/i), {
    target: { value: 'Avenida Paulista' },
  });
  fireEvent.change(screen.getByLabelText(/^Número/i), {
    target: { value: 'S/N' },
  });
  fireEvent.change(screen.getByLabelText(/^Bairro/i), {
    target: { value: 'Centro' },
  });
  fireEvent.change(screen.getByLabelText(/^Cidade/i), {
    target: { value: 'Araraquara' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Próxima etapa/i }));

  // Etapa 3 — Perfil Profissional
  fireEvent.change(screen.getByLabelText(/Registro CRP/i), {
    target: { value: 'CRP 06/164210' },
  });
  fireEvent.change(screen.getByLabelText(/Especialidade \/ Abordagem/i), {
    target: { value: 'Terapia Cognitivo-Comportamental' },
  });
  fireEvent.change(screen.getByLabelText(/Público-alvo preferencial/i), {
    target: { value: 'Adultos e jovens' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Próxima etapa/i }));
}

describe('PaginaInscricaoVoluntario — formulário público em 4 etapas, disponibilidade, LGPD e RFC 7807', () => {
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

  it('bloqueia CPF com dígitos inválidos, permite preencher 4 etapas, exige horário + LGPD e envia POST público', async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('viacep.com.br')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              cep: '14801-000',
              logradouro: 'Avenida Paulista',
              bairro: 'Centro',
              localidade: 'Araraquara',
              uf: 'SP',
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            protocolo: 'VOL-2026-0042',
          }),
          { status: 201, headers: { 'content-type': 'application/json' } },
        ),
      );
    });
    globalThis.fetch = fetchMock;

    renderizarInscricaoVoluntario();

    // Tenta avançar com CPF inválido (sequência repetida)
    fireEvent.change(screen.getByLabelText(/Nome completo/i), {
      target: { value: 'Dra. Fernanda Ribeiro' },
    });
    fireEvent.change(screen.getByLabelText(/^CPF/i), {
      target: { value: '11111111111' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Próxima etapa/i }));
    expect(screen.getByText(/CPF inválido/i)).toBeInTheDocument();

    preencherEtapas1a3();

    // Etapa 4 — tenta enviar sem horário e sem LGPD (sem campo de upload de diploma/comprovante)
    fireEvent.click(screen.getByRole('button', { name: /Enviar inscrição/i }));
    expect(
      screen.getByText(/Adicione ao menos uma faixa de horário disponível/i),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/Comprovação profissional/i)).not.toBeInTheDocument();
    expect(screen.getByText(/obrigatório declarar ciência e concordância/i)).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.filter(([chamadaUrl]) =>
        String(chamadaUrl).includes('/api/v1/publico/inscricoes/voluntarios'),
      ),
    ).toHaveLength(0);

    // Adiciona 1 bloco de disponibilidade
    fireEvent.click(screen.getByRole('button', { name: /Adicionar/i }));
    const listaHorarios = screen.getByRole('list', { name: /Horários semanais adicionados/i });
    expect(within(listaHorarios).getByText('Terça-feira')).toBeInTheDocument();
    expect(within(listaHorarios).getByText(/18:00 – 19:00/i)).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Termo de Consentimento para Tratamento de Dados/i));
    fireEvent.click(screen.getByRole('button', { name: /Enviar inscrição/i }));

    // Tela final de confirmação
    expect(await screen.findByText(/Inscrição recebida com sucesso/i)).toBeInTheDocument();
    expect(screen.getByText(/VOL-2026-0042/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Próximos passos da análise pela Coordenação/i),
    ).toBeInTheDocument();

    const chamadasInscricao = fetchMock.mock.calls.filter(([chamadaUrl]) =>
      String(chamadaUrl).includes('/api/v1/publico/inscricoes/voluntarios'),
    );
    await waitFor(() => {
      expect(chamadasInscricao).toHaveLength(1);
    });

    const [url, opcoes] = chamadasInscricao[0] as [string, RequestInit];
    expect(url).toContain('/api/v1/publico/inscricoes/voluntarios');
    expect((opcoes.headers as Headers).get('Authorization')).toBeNull();

    const corpo = JSON.parse(String(opcoes.body));
    expect(corpo.cpf).toBe('529.982.247-25');
    expect(corpo.dataNascimento).toBe('1989-08-12');
    expect(corpo.endereco).toMatchObject({
      cep: '14801-000',
      numero: 'S/N',
      cidade: 'Araraquara',
      estado: 'SP',
      pais: 'Brasil',
    });
    expect(corpo.disponibilidades).toHaveLength(1);
    expect(corpo.consentimentoLgpd).toBe(true);
  });

  it('preserva 100% dos dados digitados em erro RFC 7807 (422) e navega para a etapa do campo com erro', async () => {
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('viacep.com.br')) {
        return Promise.resolve(
          new Response(JSON.stringify({ erro: true }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            title: 'Dados inválidos',
            status: 422,
            detail: 'CPF já possui solicitação em análise.',
            violacoes: [{ campo: 'cpf', mensagem: 'Este CPF já está cadastrado.' }],
          }),
          { status: 422, headers: { 'content-type': 'application/problem+json' } },
        ),
      );
    });

    renderizarInscricaoVoluntario();
    preencherEtapas1a3();

    fireEvent.click(screen.getByRole('button', { name: /Adicionar/i }));
    fireEvent.click(screen.getByLabelText(/Termo de Consentimento para Tratamento de Dados/i));
    fireEvent.click(screen.getByRole('button', { name: /Enviar inscrição/i }));

    // Volta para etapa 1 exibindo o erro do servidor e mantendo todos os dados preenchidos
    expect(await screen.findByText('Este CPF já está cadastrado.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Nome completo/i)).toHaveValue('Dra. Fernanda Ribeiro');
    expect(screen.getByLabelText(/^CPF/i)).toHaveValue('529.982.247-25');
    expect(screen.getByLabelText(/^E-mail/i)).toHaveValue('fernanda.ribeiro@exemplo.org.br');
  });
});
