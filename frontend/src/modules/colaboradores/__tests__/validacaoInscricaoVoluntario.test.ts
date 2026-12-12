import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/httpClient';
import { formatCepMask, isValidCpfDigits } from '../../../shared/utils/document';
import {
  converterDataBrParaIso,
  criarEstadoInicialInscricaoVoluntario,
  mapearErroInscricaoRfc7807,
  montarPayloadInscricaoVoluntario,
  validarBlocoDisponibilidade,
  validarEtapaDisponibilidadeLgpd,
  validarEtapaEndereco,
  validarEtapaIdentificacao,
  validarEtapaPerfilProfissional,
} from '../utils/validacaoInscricaoVoluntario';

describe('validacaoInscricaoVoluntario — CPF, CEP, etapas, disponibilidade e RFC 7807', () => {
  it('valida dígitos verificadores de CPF e aplica máscara de CEP', () => {
    expect(isValidCpfDigits('529.982.247-25')).toBe(true);
    expect(isValidCpfDigits('529.982.247-26')).toBe(false);
    expect(isValidCpfDigits('111.111.111-11')).toBe(false);
    expect(isValidCpfDigits('000.000.000-00')).toBe(false);

    expect(formatCepMask('14801000')).toBe('14801-000');
  });

  it('converte data civil DD/MM/AAAA para ISO YYYY-MM-DD rejeitando datas inexistentes', () => {
    expect(converterDataBrParaIso('15/04/1990')).toBe('1990-04-15');
    expect(converterDataBrParaIso('31/02/1990')).toBeNull();
    expect(converterDataBrParaIso('99/99/1990')).toBeNull();
  });

  it('aceita S/N no campo numero de ENDERECO e valida etapas 1 a 4', () => {
    const form = criarEstadoInicialInscricaoVoluntario();

    const erros1 = validarEtapaIdentificacao({
      ...form,
      nomeCompleto: 'Dra. Carla Mendes',
      cpf: '529.982.247-25',
      dataNascimento: '10/05/1990',
      telefone: '(16) 99123-4567',
      email: 'carla.mendes@exemplo.org.br',
    });
    expect(erros1).toEqual({});

    const erros2 = validarEtapaEndereco({
      ...form,
      cep: '14801-000',
      rua: 'Rua dos Voluntários',
      numero: 'S/N',
      bairro: 'Centro',
      cidade: 'Araraquara',
      estado: 'SP',
      pais: 'Brasil',
    });
    expect(erros2).toEqual({});

    const erros3 = validarEtapaPerfilProfissional({
      ...form,
      numCrp: 'CRP 06/145820',
      especialidade: 'Terapia Cognitivo-Comportamental',
      publicoAlvoPreferencial: 'Adultos',
      limiteSessoesSemana: '3',
    });
    expect(erros3).toEqual({});

    const erros4SemSlot = validarEtapaDisponibilidadeLgpd(form);
    expect(erros4SemSlot.disponibilidades).toBeTruthy();
    expect(erros4SemSlot.consentimentoLgpd).toBeTruthy();
  });

  it('bloqueia faixa de horário invertida ou sobreposta no mesmo dia da semana', () => {
    const existentes = [
      {
        id: '1',
        diaSemana: 'TERCA' as const,
        horaInicio: '18:00',
        horaFim: '20:00',
        modalidade: 'PRESENCIAL' as const,
      },
    ];

    expect(
      validarBlocoDisponibilidade(
        { diaSemana: 'TERCA', horaInicio: '19:00', horaFim: '18:00', modalidade: 'PRESENCIAL' },
        existentes,
      ),
    ).toContain('posterior');

    expect(
      validarBlocoDisponibilidade(
        { diaSemana: 'TERCA', horaInicio: '19:00', horaFim: '21:00', modalidade: 'ONLINE' },
        existentes,
      ),
    ).toContain('sobrepõe');

    expect(
      validarBlocoDisponibilidade(
        { diaSemana: 'TERCA', horaInicio: '20:00', horaFim: '21:00', modalidade: 'ONLINE' },
        existentes,
      ),
    ).toBeNull();
  });

  it('monta payload estruturado (COLABORADOR + ENDERECO + DISPONIBILIDADE_HORARIO) e mapeia erros RFC 7807', () => {
    const payload = montarPayloadInscricaoVoluntario({
      ...criarEstadoInicialInscricaoVoluntario(),
      nomeCompleto: 'Dra. Carla Mendes',
      cpf: '529.982.247-25',
      dataNascimento: '10/05/1990',
      telefone: '(16) 99123-4567',
      email: 'carla.mendes@exemplo.org.br',
      cep: '14801-000',
      rua: 'Rua Voluntários',
      numero: 'S/N',
      bairro: 'Centro',
      cidade: 'Araraquara',
      estado: 'SP',
      pais: 'Brasil',
      numCrp: 'CRP 06/145820',
      modalidadeAtendimento: 'HIBRIDO',
      especialidade: 'TCC',
      publicoAlvoPreferencial: 'Adultos',
      limiteSessoesSemana: '4',
      disponibilidades: [
        {
          id: 'b1',
          diaSemana: 'QUINTA',
          horaInicio: '18:00',
          horaFim: '20:00',
          modalidade: 'ONLINE',
        },
      ],
      consentimentoLgpd: true,
    });

    expect(payload.dataNascimento).toBe('1990-05-10');
    expect(payload.endereco.numero).toBe('S/N');
    expect(payload.disponibilidades).toEqual([
      { diaSemana: 'QUINTA', horaInicio: '18:00', horaFim: '20:00', modalidade: 'ONLINE' },
    ]);

    const erro422 = new ApiError('Dados inválidos', 422, 'VALIDATION_ERROR', {
      status: 422,
      detail: 'Confira os dados enviados.',
      violacoes: [
        { campo: 'endereco.cep', mensagem: 'CEP não reconhecido.' },
        { campo: 'numCrp', mensagem: 'Formato de CRP inválido.' },
      ],
    });
    const mapeado = mapearErroInscricaoRfc7807(erro422);
    expect(mapeado.errosCampo).toEqual({
      cep: 'CEP não reconhecido.',
      numCrp: 'Formato de CRP inválido.',
    });
    expect(mapeado.etapaDestino).toBe(2);
  });
});
