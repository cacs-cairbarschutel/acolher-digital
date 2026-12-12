import { CircleNotch } from '@phosphor-icons/react';
import { useCallback } from 'react';
import { BRAZIL_UF_OPTIONS } from '../../../config/cadastros';
import type { EnderecoConsultaCep } from '../../api/cepServico';
import { useConsultaCep } from '../../hooks/useConsultaCep';
import { formatCepMask } from '../../utils/document';
import { Alert } from './Alert';
import { Input } from './Input';
import { SectionHeading } from './SectionHeading';
import { Select } from './Select';

export interface DadosEnderecoFormulario {
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  pais: string;
}

export type CampoEnderecoFormulario = keyof DadosEnderecoFormulario;

export type ErrosEnderecoFormulario = Partial<Record<CampoEnderecoFormulario, string>>;

export interface PropriedadesCamposEnderecoCep {
  prefixoId: string;
  tituloSecao: string;
  valores: DadosEnderecoFormulario;
  erros: ErrosEnderecoFormulario;
  desabilitado?: boolean;
  placeholderRua?: string;
  placeholderNumero?: string;
  textoAjudaNumero?: string;
  placeholderComplemento?: string;
  placeholderBairro?: string;
  aoAlterarCampo: (campo: CampoEnderecoFormulario, valor: string) => void;
  aoPreencherPorCep: (parcial: Partial<DadosEnderecoFormulario>) => void;
}

/**
 * Bloco reutilizável de endereço com preenchimento automático por CEP.
 * Todos os campos permanecem habilitados e totalmente editáveis após o preenchimento
 * (inclusive para ajustes manuais, número "S/N" ou indisponibilidade da consulta externa).
 */
export function CamposEnderecoCep({
  prefixoId,
  tituloSecao,
  valores,
  erros,
  desabilitado = false,
  placeholderRua = 'Ex.: Rua Voluntários da Pátria',
  placeholderNumero = 'Ex.: 120 ou S/N',
  textoAjudaNumero = 'Informe o número ou "S/N" caso não possua.',
  placeholderComplemento = 'Apto, casa, bloco (opcional)',
  placeholderBairro = 'Ex.: Centro',
  aoAlterarCampo,
  aoPreencherPorCep,
}: PropriedadesCamposEnderecoCep) {
  const aoEncontrarEndereco = useCallback(
    (endereco: EnderecoConsultaCep) => {
      const atualizacao: Partial<DadosEnderecoFormulario> = {};
      if (endereco.rua) atualizacao.rua = endereco.rua;
      if (endereco.bairro) atualizacao.bairro = endereco.bairro;
      if (endereco.cidade) atualizacao.cidade = endereco.cidade;
      if (endereco.estado) atualizacao.estado = endereco.estado;

      if (Object.keys(atualizacao).length > 0) {
        aoPreencherPorCep(atualizacao);
      }
    },
    [aoPreencherPorCep],
  );

  const { buscandoCep, avisoCep, cepConsultadoComSucesso } = useConsultaCep({
    cep: valores.cep,
    desabilitado,
    aoEncontrarEndereco,
  });

  const textoAjudaCep = buscandoCep
    ? 'Buscando endereço pelo CEP...'
    : cepConsultadoComSucesso
      ? 'Endereço preenchido automaticamente. Você pode editar qualquer campo se necessário.'
      : 'Digite os 8 dígitos para preencher automaticamente o endereço.';

  return (
    <div className="space-y-4">
      <SectionHeading>{tituloSecao}</SectionHeading>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          id={`${prefixoId}-cep`}
          label="CEP"
          name="cep"
          autoComplete="postal-code"
          inputMode="numeric"
          placeholder="00000-000"
          helperText={textoAjudaCep}
          value={valores.cep}
          error={erros.cep}
          disabled={desabilitado}
          className="tabular-nums"
          required
          rightAdornment={
            buscandoCep ? (
              <span
                role="status"
                aria-label="Buscando CEP"
                className="inline-flex items-center px-1 text-brand-blue-interactive"
              >
                <CircleNotch size={18} className="animate-spin" aria-hidden="true" />
              </span>
            ) : undefined
          }
          onChange={(evento) => aoAlterarCampo('cep', formatCepMask(evento.target.value))}
        />

        <Input
          id={`${prefixoId}-rua`}
          label="Rua / Logradouro"
          name="rua"
          autoComplete="street-address"
          placeholder={placeholderRua}
          value={valores.rua}
          error={erros.rua}
          disabled={desabilitado}
          containerClassName="sm:col-span-2"
          required
          onChange={(evento) => aoAlterarCampo('rua', evento.target.value)}
        />
      </div>

      {avisoCep && (
        <Alert variant="warning" title="Consulta automática de CEP">
          {avisoCep}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          id={`${prefixoId}-numero`}
          label="Número"
          name="numero"
          placeholder={placeholderNumero}
          helperText={textoAjudaNumero}
          value={valores.numero}
          error={erros.numero}
          disabled={desabilitado}
          required
          onChange={(evento) => aoAlterarCampo('numero', evento.target.value)}
        />

        <Input
          id={`${prefixoId}-complemento`}
          label="Complemento (opcional)"
          name="complemento"
          placeholder={placeholderComplemento}
          value={valores.complemento}
          disabled={desabilitado}
          onChange={(evento) => aoAlterarCampo('complemento', evento.target.value)}
        />

        <Input
          id={`${prefixoId}-bairro`}
          label="Bairro"
          name="bairro"
          placeholder={placeholderBairro}
          value={valores.bairro}
          error={erros.bairro}
          disabled={desabilitado}
          required
          onChange={(evento) => aoAlterarCampo('bairro', evento.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          id={`${prefixoId}-cidade`}
          label="Cidade"
          name="cidade"
          autoComplete="address-level2"
          placeholder="Ex.: Araraquara"
          value={valores.cidade}
          error={erros.cidade}
          disabled={desabilitado}
          required
          onChange={(evento) => aoAlterarCampo('cidade', evento.target.value)}
        />

        <Select
          id={`${prefixoId}-estado`}
          label="Estado (UF)"
          name="estado"
          options={BRAZIL_UF_OPTIONS}
          value={valores.estado}
          error={erros.estado}
          disabled={desabilitado}
          required
          onChange={(evento) => aoAlterarCampo('estado', evento.target.value)}
        />

        <Input
          id={`${prefixoId}-pais`}
          label="País"
          name="pais"
          autoComplete="country-name"
          placeholder="Brasil"
          value={valores.pais}
          error={erros.pais}
          disabled={desabilitado}
          required
          onChange={(evento) => aoAlterarCampo('pais', evento.target.value)}
        />
      </div>
    </div>
  );
}
