import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApiClientState } from '../../../shared/api/httpClient';
import { PaginaInscricaoPaciente } from '../pages/PaginaInscricaoPaciente';

function dataNascimentoParaIdade(anos: number): string {
  const hoje = new Date();
  const ano = hoje.getFullYear() - anos;
  return `0101${ano}`;
}

function renderizarInscricaoPaciente() {
  return render(
    <MemoryRouter initialEntries={['/inscricao-acolhimento']}>
      <Routes>
        <Route path="/inscricao-acolhimento" element={<PaginaInscricaoPaciente />} />
        <Route path="/inscricao-voluntario" element={<h1>Inscrição Voluntário</h1>} />
        <Route path="/login" element={<h1>Login</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PaginaInscricaoPaciente — menoridade (<= 15 anos), programa social, RN-13 e envio público', () => {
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

  it('exibe dinamicamente responsável legal para <= 15 anos, trava modalidade presencial (RN-13) e envia POST público', async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('viacep.com.br')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              cep: '14801-000',
              logradouro: 'Rua das Flores',
              bairro: 'Vila Xavier',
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
            protocolo: 'ACOLH-2026-0199',
          }),
          { status: 201, headers: { 'content-type': 'application/json' } },
        ),
      );
    });
    globalThis.fetch = fetchMock;

    renderizarInscricaoPaciente();

    // Etapa 1 — Menor de 14 anos + programa social
    fireEvent.change(screen.getByLabelText(/^Nome completo/i), {
      target: { value: 'Mateus Santos' },
    });
    fireEvent.change(screen.getByLabelText(/^CPF/i), {
      target: { value: '52998224725' },
    });
    fireEvent.change(screen.getByLabelText(/Data de nascimento/i), {
      target: { value: dataNascimentoParaIdade(14) },
    });

    // Bloco do responsável legal aparece dinamicamente
    expect(
      screen.getByText(/Identificação do responsável legal necessária/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Idade calculada: 14 anos/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Nome completo do responsável legal/i), {
      target: { value: 'Patrícia Santos' },
    });
    fireEvent.change(screen.getByLabelText(/CPF do responsável legal/i), {
      target: { value: '39053344705' },
    });
    fireEvent.change(screen.getByLabelText(/Telefone \/ WhatsApp do responsável legal/i), {
      target: { value: '16998765432' },
    });

    const pdfResponsavel = new File(['%PDF-1.7 rg responsavel'], 'RG_Responsavel_Patricia.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(screen.getByLabelText(/Documento de Identificação do Representante Legal/i), {
      target: { files: [pdfResponsavel] },
    });
    expect(await screen.findByText('RG_Responsavel_Patricia.pdf')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Sexo/i), {
      target: { value: 'Masculino' },
    });
    fireEvent.change(screen.getByLabelText(/Telefone \/ WhatsApp para contato/i), {
      target: { value: '16998765432' },
    });
    fireEvent.change(screen.getByLabelText(/^E-mail/i), {
      target: { value: 'patricia.santos@exemplo.com.br' },
    });
    fireEvent.change(screen.getByLabelText(/Nome e parentesco/i), {
      target: { value: 'Patrícia Santos — Mãe' },
    });
    fireEvent.change(screen.getByLabelText(/Telefone do contato de emergência/i), {
      target: { value: '16998765432' },
    });

    // Programa social condicional
    fireEvent.change(screen.getByLabelText(/Participa de algum programa social/i), {
      target: { value: 'true' },
    });
    const campoPrograma = screen.getByLabelText(/Qual programa social/i);
    expect(campoPrograma).toBeInTheDocument();
    fireEvent.change(campoPrograma, { target: { value: 'CRAS Araraquara' } });

    fireEvent.click(screen.getByRole('button', { name: /Próxima etapa/i }));

    // Etapa 2 — Endereço com preenchimento automático via CEP (editável)
    fireEvent.change(screen.getByLabelText(/^CEP/i), { target: { value: '14801000' } });
    await waitFor(() => {
      expect(screen.getByLabelText(/Rua \/ Logradouro/i)).toHaveValue('Rua das Flores');
    });
    expect(screen.getByLabelText(/^Bairro/i)).toHaveValue('Vila Xavier');
    expect(screen.getByLabelText(/^Cidade/i)).toHaveValue('Araraquara');
    // Permite editar o logradouro e informar S/N no número
    fireEvent.change(screen.getByLabelText(/^Número/i), { target: { value: 'S/N' } });
    fireEvent.click(screen.getByRole('button', { name: /Próxima etapa/i }));

    // Etapa 3 — Acolhimento
    fireEvent.change(screen.getByLabelText(/principal motivo/i), {
      target: { value: 'Ansiedade escolar e dificuldade de concentração' },
    });
    fireEvent.change(screen.getByLabelText(/maiores dificuldades/i), {
      target: { value: 'Agitação antes das provas e noites mal dormidas' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Próxima etapa/i }));

    // Etapa 4 — Modalidade travada em PRESENCIAL por RN-13
    expect(
      screen.getByText(/Atendimento presencial para crianças e adolescentes/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Como você prefere ser atendido/i)).toBeDisabled();
    expect(screen.getByLabelText(/participar de sessões online/i)).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Adicionar/i }));
    const lista = screen.getByRole('list', { name: /Horários semanais adicionados/i });
    expect(within(lista).getByText('Presencial')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Autorização e proteção de dados pessoais/i));
    fireEvent.click(screen.getByRole('button', { name: /Enviar inscrição/i }));

    // Confirmação acolhedora
    expect(await screen.findByText(/Inscrição recebida com carinho/i)).toBeInTheDocument();
    expect(screen.getByText(/ACOLH-2026-0199/i)).toBeInTheDocument();

    const chamadasInscricao = fetchMock.mock.calls.filter(([chamadaUrl]) =>
      String(chamadaUrl).includes('/api/v1/publico/inscricoes/pacientes'),
    );
    await waitFor(() => {
      expect(chamadasInscricao).toHaveLength(1);
    });

    const [url, opcoes] = chamadasInscricao[0] as [string, RequestInit];
    expect(url).toContain('/api/v1/publico/inscricoes/pacientes');
    expect((opcoes.headers as Headers).get('Authorization')).toBeNull();
    expect(opcoes.body).toBeInstanceOf(FormData);

    const formData = opcoes.body as FormData;
    const arquivoEnviado = formData.get('documentoResponsavelLegal');
    expect(arquivoEnviado).toBeInstanceOf(File);
    expect((arquivoEnviado as File).name).toBe('RG_Responsavel_Patricia.pdf');

    const dadosBlob = formData.get('dados') as Blob;
    const corpo = JSON.parse(await dadosBlob.text());
    expect(corpo.sexo).toBe('Masculino');
    expect(corpo.email).toBe('patricia.santos@exemplo.com.br');
    expect(corpo.contatoEmergencia).toBe('Patrícia Santos — Mãe - (16) 99876-5432');
    expect(corpo.nomeResponsavelLegal).toBe('Patrícia Santos');
    expect(corpo.cpfResponsavelLegal).toBe('390.533.447-05');
    expect(corpo.participaProgramaSocial).toBe(true);
    expect(corpo.qualProgramaSocial).toBe('CRAS Araraquara');
    expect(corpo.triagem.preferenciaModalidade).toBe('PRESENCIAL');
    expect(corpo.triagem.disponibilidadeOnline).toBe(false);
    expect(corpo.disponibilidades[0]?.modalidade).toBe('PRESENCIAL');
    expect(corpo.autorizacaoLgpd).toBe(true);
  });

  it('preserva todas as respostas digitadas em erro RFC 7807 (409/422) retornando à etapa afetada', async () => {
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
            title: 'Conflito',
            status: 409,
            detail: 'Já existe uma inscrição ativa para este CPF.',
            violacoes: [{ campo: 'cpf', mensagem: 'CPF já registrado na fila.' }],
          }),
          { status: 409, headers: { 'content-type': 'application/problem+json' } },
        ),
      );
    });

    renderizarInscricaoPaciente();

    // Etapa 1 — Adulto (não exibe bloco de responsável legal)
    fireEvent.change(screen.getByLabelText(/^Nome completo/i), {
      target: { value: 'Mariana Souza' },
    });
    fireEvent.change(screen.getByLabelText(/^CPF/i), {
      target: { value: '52998224725' },
    });
    fireEvent.change(screen.getByLabelText(/Data de nascimento/i), {
      target: { value: dataNascimentoParaIdade(29) },
    });
    expect(
      screen.queryByText(/Identificação do responsável legal necessária/i),
    ).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Sexo/i), {
      target: { value: 'Feminino' },
    });
    fireEvent.change(screen.getByLabelText(/Telefone \/ WhatsApp para contato/i), {
      target: { value: '16991112222' },
    });
    fireEvent.change(screen.getByLabelText(/^E-mail/i), {
      target: { value: 'mariana.souza@exemplo.com.br' },
    });
    fireEvent.change(screen.getByLabelText(/Nome e parentesco/i), {
      target: { value: 'João Souza — Irmão' },
    });
    fireEvent.change(screen.getByLabelText(/Telefone do contato de emergência/i), {
      target: { value: '16991113333' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Próxima etapa/i }));

    // Etapa 2
    fireEvent.change(screen.getByLabelText(/^CEP/i), { target: { value: '14801000' } });
    fireEvent.change(screen.getByLabelText(/Rua \/ Logradouro/i), {
      target: { value: 'Rua Nove de Julho' },
    });
    fireEvent.change(screen.getByLabelText(/^Número/i), { target: { value: '450' } });
    fireEvent.change(screen.getByLabelText(/^Bairro/i), { target: { value: 'Centro' } });
    fireEvent.change(screen.getByLabelText(/^Cidade/i), { target: { value: 'Araraquara' } });
    fireEvent.click(screen.getByRole('button', { name: /Próxima etapa/i }));

    // Etapa 3
    fireEvent.change(screen.getByLabelText(/principal motivo/i), {
      target: { value: 'Sobrecarga emocional no trabalho' },
    });
    fireEvent.change(screen.getByLabelText(/maiores dificuldades/i), {
      target: { value: 'Crises de ansiedade e dificuldade para descansar' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Próxima etapa/i }));

    // Etapa 4
    fireEvent.click(screen.getByRole('button', { name: /Adicionar/i }));
    fireEvent.click(screen.getByLabelText(/Autorização e proteção de dados pessoais/i));
    fireEvent.click(screen.getByRole('button', { name: /Enviar inscrição/i }));

    expect(await screen.findByText('CPF já registrado na fila.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Nome completo/i)).toHaveValue('Mariana Souza');
    expect(screen.getByLabelText(/^CPF/i)).toHaveValue('529.982.247-25');
  });

  it('oculta e limpa o documento PDF do responsável legal quando a data de nascimento muda para > 15 anos', async () => {
    renderizarInscricaoPaciente();

    // Informa idade <= 15 e anexa PDF do responsável
    fireEvent.change(screen.getByLabelText(/Data de nascimento/i), {
      target: { value: dataNascimentoParaIdade(13) },
    });
    const pdfResponsavel = new File(['%PDF-1.7 guarda'], 'Termo_Guarda.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(screen.getByLabelText(/Documento de Identificação do Representante Legal/i), {
      target: { files: [pdfResponsavel] },
    });
    expect(await screen.findByText('Termo_Guarda.pdf')).toBeInTheDocument();

    // Altera idade para 22 anos -> oculta o campo
    fireEvent.change(screen.getByLabelText(/Data de nascimento/i), {
      target: { value: dataNascimentoParaIdade(22) },
    });
    expect(
      screen.queryByLabelText(/Documento de Identificação do Representante Legal/i),
    ).not.toBeInTheDocument();

    // Ao voltar para 13 anos, o estado do arquivo anterior foi limpo
    fireEvent.change(screen.getByLabelText(/Data de nascimento/i), {
      target: { value: dataNascimentoParaIdade(13) },
    });
    expect(screen.queryByText('Termo_Guarda.pdf')).not.toBeInTheDocument();
  });
});
