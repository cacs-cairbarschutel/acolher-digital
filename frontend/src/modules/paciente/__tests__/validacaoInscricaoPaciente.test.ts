import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../shared/api/httpClient';
import {
  converterContatoEmergenciaParaPessoa,
  extrairContatoEmergencia,
  formatarContatoEmergencia,
} from '../utils/contatoEmergencia';
import {
  criarEstadoInicialInscricaoPaciente,
  exigeResponsavelLegal,
  mapearErroInscricaoPacienteRfc7807,
  montarPayloadInscricaoPaciente,
  validarEtapaAcolhimentoPaciente,
  validarEtapaDadosPessoaisPaciente,
  validarEtapaDisponibilidadeLgpdPaciente,
  validarEtapaEnderecoPaciente,
} from '../utils/validacaoInscricaoPaciente';

function formatarDataParaIdade(anos: number): string {
  const hoje = new Date();
  const ano = hoje.getFullYear() - anos;
  return `01/01/${ano}`;
}

describe('validacaoInscricaoPaciente — menoridade (<= 15), programa social, RN-13 e RFC 7807', () => {
  it('identifica corretamente a faixa de menoridade (<= 15 anos) e exige responsável legal', () => {
    expect(exigeResponsavelLegal(15)).toBe(true);
    expect(exigeResponsavelLegal(8)).toBe(true);
    expect(exigeResponsavelLegal(16)).toBe(false);
    expect(exigeResponsavelLegal(null)).toBe(false);

    const form = {
      ...criarEstadoInicialInscricaoPaciente(),
      nomeCompleto: 'Lucas Oliveira',
      cpf: '529.982.247-25',
      dataNascimento: formatarDataParaIdade(14),
      sexo: 'Masculino',
      telefone: '(16) 99123-4567',
      email: 'responsavel.lucas@exemplo.com.br',
      nomeParentescoContatoEmergencia: 'Ana Oliveira — Mãe',
      telefoneContatoEmergencia: '(16) 99123-4567',
    };

    const errosSemResponsavel = validarEtapaDadosPessoaisPaciente(form);
    expect(errosSemResponsavel.nomeResponsavelLegal).toBeTruthy();
    expect(errosSemResponsavel.cpfResponsavelLegal).toBeTruthy();
    expect(errosSemResponsavel.contatoResponsavelLegal).toBeTruthy();
    expect(errosSemResponsavel.documentoResponsavelLegal).toBeTruthy();

    const pdfResponsavel = new File(['%PDF-1.7 rg responsavel'], 'RG_Responsavel.pdf', {
      type: 'application/pdf',
    });

    const errosComResponsavel = validarEtapaDadosPessoaisPaciente({
      ...form,
      nomeResponsavelLegal: 'Ana Paula Oliveira',
      cpfResponsavelLegal: '390.533.447-05',
      contatoResponsavelLegal: '(16) 99876-5432',
      documentoResponsavelLegal: pdfResponsavel,
    });
    expect(errosComResponsavel).toEqual({});
  });

  it('torna email, sexo e os dois campos do contato de emergência estritamente obrigatórios', () => {
    const errosIncompletos = validarEtapaDadosPessoaisPaciente({
      ...criarEstadoInicialInscricaoPaciente(),
      nomeCompleto: 'Beatriz Alves',
      cpf: '529.982.247-25',
      dataNascimento: formatarDataParaIdade(24),
      telefone: '(16) 99123-4567',
      sexo: '',
      email: '',
      nomeParentescoContatoEmergencia: '',
      telefoneContatoEmergencia: '',
    });

    expect(errosIncompletos.sexo).toBeTruthy();
    expect(errosIncompletos.email).toBeTruthy();
    expect(errosIncompletos.nomeParentescoContatoEmergencia).toBeTruthy();
    expect(errosIncompletos.telefoneContatoEmergencia).toBeTruthy();

    // Formatação padronizada e parsing reverso do contato de emergência
    const concatenado = formatarContatoEmergencia('Maria Silva — Mãe', '(16) 99888-7766');
    expect(concatenado).toBe('Maria Silva — Mãe - (16) 99888-7766');
    expect(extrairContatoEmergencia(concatenado)).toEqual({
      nomeParentesco: 'Maria Silva — Mãe',
      telefone: '(16) 99888-7766',
    });
    expect(converterContatoEmergenciaParaPessoa('Maria Silva — Mãe', '(16) 99888-7766')).toEqual({
      nome: 'Maria Silva',
      vinculo: 'Mãe',
      telefone: '(16) 99888-7766',
    });
  });

  it('torna qualProgramaSocial obrigatório apenas quando participaProgramaSocial for verdadeiro', () => {
    const base = {
      ...criarEstadoInicialInscricaoPaciente(),
      nomeCompleto: 'Juliana Costa',
      cpf: '529.982.247-25',
      dataNascimento: formatarDataParaIdade(28),
      sexo: 'Feminino',
      telefone: '(16) 99123-4567',
      email: 'juliana.costa@exemplo.com.br',
      nomeParentescoContatoEmergencia: 'Carlos Costa — Irmão',
      telefoneContatoEmergencia: '(16) 99999-1111',
    };

    expect(
      validarEtapaDadosPessoaisPaciente({
        ...base,
        participaProgramaSocial: false,
        qualProgramaSocial: '',
      }),
    ).toEqual({});

    expect(
      validarEtapaDadosPessoaisPaciente({
        ...base,
        participaProgramaSocial: true,
        qualProgramaSocial: '',
      }).qualProgramaSocial,
    ).toBeTruthy();
  });

  it('impõe modalidade PRESENCIAL e disponibilidadeOnline=false para <= 15 anos (RN-13)', () => {
    const formMenor = {
      ...criarEstadoInicialInscricaoPaciente(),
      nomeCompleto: 'Pedro Henrique',
      cpf: '529.982.247-25',
      dataNascimento: formatarDataParaIdade(12),
      sexo: 'Masculino',
      telefone: '(16) 99123-4567',
      email: 'marcia.henrique@exemplo.com.br',
      nomeParentescoContatoEmergencia: 'Márcia Henrique — Mãe',
      telefoneContatoEmergencia: '(16) 99123-4567',
      nomeResponsavelLegal: 'Márcia Henrique',
      cpfResponsavelLegal: '390.533.447-05',
      contatoResponsavelLegal: '(16) 99123-4567',
      cep: '14801-000',
      rua: 'Rua Central',
      numero: 'S/N',
      bairro: 'Centro',
      cidade: 'Araraquara',
      estado: 'SP',
      pais: 'Brasil',
      motivoTerapia: 'Dificuldades escolares e ansiedade',
      maioresQueixas: 'Medo de falar em sala de aula e irritabilidade',
      preferenciaModalidade: 'ONLINE' as const,
      disponibilidadeOnline: true,
      disponibilidades: [
        {
          id: 'h1',
          diaSemana: 'TERCA' as const,
          horaInicio: '14:00',
          horaFim: '15:00',
          modalidade: 'ONLINE' as const,
        },
      ],
      autorizacaoLgpd: true,
    };

    const errosEtapa4 = validarEtapaDisponibilidadeLgpdPaciente(formMenor);
    expect(errosEtapa4.preferenciaModalidade).toContain('exclusivamente na modalidade presencial');
    expect(errosEtapa4.disponibilidades).toContain('presencial');

    const payload = montarPayloadInscricaoPaciente(formMenor);
    expect(payload.sexo).toBe('Masculino');
    expect(payload.email).toBe('marcia.henrique@exemplo.com.br');
    expect(payload.contatoEmergencia).toBe('Márcia Henrique — Mãe - (16) 99123-4567');
    expect(payload.triagem.preferenciaModalidade).toBe('PRESENCIAL');
    expect(payload.triagem.disponibilidadeOnline).toBe(false);
    expect(payload.disponibilidades[0]?.modalidade).toBe('PRESENCIAL');
    expect(payload.nomeResponsavelLegal).toBe('Márcia Henrique');
  });

  it('valida endereço (aceitando S/N), acolhimento e mapeia violações RFC 7807 para a etapa correta', () => {
    const base = criarEstadoInicialInscricaoPaciente();

    expect(
      validarEtapaEnderecoPaciente({
        ...base,
        cep: '14801-000',
        rua: 'Av. Brasil',
        numero: 'S/N',
        bairro: 'Centro',
        cidade: 'Araraquara',
        estado: 'SP',
        pais: 'Brasil',
      }),
    ).toEqual({});

    expect(
      validarEtapaAcolhimentoPaciente({
        ...base,
        motivoTerapia: 'Busca de apoio emocional',
        maioresQueixas: 'Insônia e cansaço frequente',
      }),
    ).toEqual({});

    const erro422 = new ApiError('Dados inválidos', 422, 'VALIDATION_ERROR', {
      status: 422,
      detail: 'Confira o endereço informado.',
      violacoes: [
        { campo: 'endereco.cep', mensagem: 'CEP não encontrado.' },
        { campo: 'triagem.motivoTerapia', mensagem: 'Descreva um pouco mais o motivo.' },
      ],
    });

    const mapeado = mapearErroInscricaoPacienteRfc7807(erro422);
    expect(mapeado.errosCampo).toEqual({
      cep: 'CEP não encontrado.',
      motivoTerapia: 'Descreva um pouco mais o motivo.',
    });
    expect(mapeado.etapaDestino).toBe(2);
  });
});
