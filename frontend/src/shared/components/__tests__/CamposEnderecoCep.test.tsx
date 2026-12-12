import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CamposEnderecoCep,
  type DadosEnderecoFormulario,
} from '../ui/CamposEnderecoCep';

function WrapperEnderecoControlado() {
  const [endereco, definirEndereco] = useState<DadosEnderecoFormulario>({
    cep: '',
    rua: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    estado: 'SP',
    pais: 'Brasil',
  });

  return (
    <CamposEnderecoCep
      prefixoId="teste"
      tituloSecao="Endereço residencial"
      valores={endereco}
      erros={{}}
      aoAlterarCampo={(campo, valor) =>
        definirEndereco((anterior) => ({ ...anterior, [campo]: valor }))
      }
      aoPreencherPorCep={(parcial) =>
        definirEndereco((anterior) => ({ ...anterior, ...parcial }))
      }
    />
  );
}

describe('CamposEnderecoCep — preenchimento automático editável via ViaCEP / BrasilAPI', () => {
  const fetchOriginal = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
    vi.restoreAllMocks();
  });

  it('preenche rua, bairro, cidade e UF ao digitar 8 dígitos e mantém todos os campos editáveis', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          cep: '14801-320',
          logradouro: 'Rua São Bento',
          bairro: 'Centro',
          localidade: 'Araraquara',
          uf: 'SP',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    render(<WrapperEnderecoControlado />);

    fireEvent.change(screen.getByLabelText(/^CEP/i), { target: { value: '14801320' } });

    await waitFor(() => {
      expect(screen.getByLabelText(/Rua \/ Logradouro/i)).toHaveValue('Rua São Bento');
    });
    expect(screen.getByLabelText(/^Bairro/i)).toHaveValue('Centro');
    expect(screen.getByLabelText(/^Cidade/i)).toHaveValue('Araraquara');
    expect(screen.getByLabelText(/Estado \(UF\)/i)).toHaveValue('SP');

    // Regra crítica de UX: todos os campos permanecem habilitados e editáveis após o preenchimento
    const campoRua = screen.getByLabelText(/Rua \/ Logradouro/i);
    const campoNumero = screen.getByLabelText(/^Número/i);
    expect(campoRua).not.toBeDisabled();
    expect(campoNumero).not.toBeDisabled();

    fireEvent.change(campoRua, { target: { value: 'Rua São Bento (trecho lateral)' } });
    fireEvent.change(campoNumero, { target: { value: 'S/N' } });
    expect(campoRua).toHaveValue('Rua São Bento (trecho lateral)');
    expect(campoNumero).toHaveValue('S/N');
  });

  it('utiliza fallback BrasilAPI quando ViaCEP falha e preenche os campos normalmente', async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Falha de rede ViaCEP'))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            cep: '01310100',
            street: 'Avenida Paulista',
            neighborhood: 'Bela Vista',
            city: 'São Paulo',
            state: 'SP',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      );

    render(<WrapperEnderecoControlado />);
    fireEvent.change(screen.getByLabelText(/^CEP/i), { target: { value: '01310100' } });

    await waitFor(() => {
      expect(screen.getByLabelText(/Rua \/ Logradouro/i)).toHaveValue('Avenida Paulista');
    });
    expect(screen.getByLabelText(/^Bairro/i)).toHaveValue('Bela Vista');
    expect(screen.getByLabelText(/^Cidade/i)).toHaveValue('São Paulo');
  });

  it('exibe aviso não bloqueante quando o CEP não existe e permite preenchimento manual', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ erro: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    render(<WrapperEnderecoControlado />);
    fireEvent.change(screen.getByLabelText(/^CEP/i), { target: { value: '99999999' } });

    expect(await screen.findByText(/CEP não encontrado/i)).toBeInTheDocument();

    const campoRua = screen.getByLabelText(/Rua \/ Logradouro/i);
    expect(campoRua).not.toBeDisabled();
    fireEvent.change(campoRua, { target: { value: 'Estrada Vicinal 4' } });
    expect(campoRua).toHaveValue('Estrada Vicinal 4');
  });
});
