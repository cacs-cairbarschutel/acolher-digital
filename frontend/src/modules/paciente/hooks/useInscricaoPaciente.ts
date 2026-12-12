import { useCallback, useMemo, useState, type FormEvent } from 'react';
import type { DadosEnderecoFormulario } from '../../../shared/components/ui/CamposEnderecoCep';
import { enviarInscricaoPublicaPaciente } from '../services/inscricaoPacienteServico';
import type {
  AlertaInscricaoPaciente,
  CampoErroInscricaoPaciente,
  ErrosInscricaoPaciente,
  EtapaInscricaoPaciente,
  FormularioInscricaoPaciente,
  RespostaInscricaoPacienteDTO,
} from '../types/inscricaoPaciente';
import {
  calcularIdadePaciente,
  criarEstadoInicialInscricaoPaciente,
  exigeResponsavelLegal,
  mapearErroInscricaoPacienteRfc7807,
  montarPayloadInscricaoPaciente,
  possuiErrosInscricaoPaciente,
  validarEtapaAcolhimentoPaciente,
  validarEtapaDadosPessoaisPaciente,
  validarEtapaDisponibilidadeLgpdPaciente,
  validarEtapaEnderecoPaciente,
} from '../utils/validacaoInscricaoPaciente';

export function useInscricaoPaciente() {
  const [etapa, definirEtapa] = useState<EtapaInscricaoPaciente>(1);
  const [formulario, definirFormulario] = useState<FormularioInscricaoPaciente>(() =>
    criarEstadoInicialInscricaoPaciente(),
  );
  const [erros, definirErros] = useState<ErrosInscricaoPaciente>({});
  const [alertaErro, definirAlertaErro] = useState<AlertaInscricaoPaciente | null>(null);
  const [enviando, definirEnviando] = useState(false);
  const [inscricaoConcluida, definirInscricaoConcluida] =
    useState<RespostaInscricaoPacienteDTO | null>(null);
  const [resumoConfirmacao, definirResumoConfirmacao] = useState<{
    nome: string;
    menorDeIdade: boolean;
  } | null>(null);

  const idadeCalculada = useMemo(
    () => calcularIdadePaciente(formulario.dataNascimento),
    [formulario.dataNascimento],
  );
  const ehMenorDeIdade = useMemo(
    () => exigeResponsavelLegal(idadeCalculada),
    [idadeCalculada],
  );

  const alterarCampo = useCallback(
    <K extends keyof FormularioInscricaoPaciente>(
      campo: K,
      valor: FormularioInscricaoPaciente[K],
    ) => {
      definirFormulario((anterior) => {
        const proximo: FormularioInscricaoPaciente = { ...anterior, [campo]: valor };

        // Garante invariante RN-13 assim que a data de nascimento indicar <= 15 anos
        // e limpa o documento do responsável legal se alterada para maior de 15 anos
        if (campo === 'dataNascimento' && typeof valor === 'string') {
          const novaIdade = calcularIdadePaciente(valor);
          if (exigeResponsavelLegal(novaIdade)) {
            proximo.preferenciaModalidade = 'PRESENCIAL';
            proximo.disponibilidadeOnline = false;
            proximo.disponibilidades = anterior.disponibilidades.map((bloco) => ({
              ...bloco,
              modalidade: 'PRESENCIAL',
            }));
          } else {
            proximo.documentoResponsavelLegal = null;
          }
        }

        return proximo;
      });

      definirErros((anterior) => {
        const chaveErro = campo as CampoErroInscricaoPaciente;
        const precisaLimparDocResponsavel =
          campo === 'dataNascimento' &&
          typeof valor === 'string' &&
          !exigeResponsavelLegal(calcularIdadePaciente(valor)) &&
          Boolean(anterior.documentoResponsavelLegal);

        if (!anterior[chaveErro] && !precisaLimparDocResponsavel) return anterior;
        return {
          ...anterior,
          [chaveErro]: undefined,
          ...(precisaLimparDocResponsavel ? { documentoResponsavelLegal: undefined } : {}),
        };
      });
    },
    [],
  );

  const preencherEnderecoPorCep = useCallback((parcial: Partial<DadosEnderecoFormulario>) => {
    definirFormulario((anterior) => ({
      ...anterior,
      ...(parcial.rua !== undefined ? { rua: parcial.rua } : {}),
      ...(parcial.bairro !== undefined ? { bairro: parcial.bairro } : {}),
      ...(parcial.cidade !== undefined ? { cidade: parcial.cidade } : {}),
      ...(parcial.estado !== undefined ? { estado: parcial.estado } : {}),
    }));

    definirErros((anterior) => ({
      ...anterior,
      ...(parcial.rua ? { rua: undefined } : {}),
      ...(parcial.bairro ? { bairro: undefined } : {}),
      ...(parcial.cidade ? { cidade: undefined } : {}),
      ...(parcial.estado ? { estado: undefined } : {}),
    }));
  }, []);

  const validarEtapaAtual = useCallback(
    (numeroEtapa: EtapaInscricaoPaciente): boolean => {
      const encontrados =
        numeroEtapa === 1
          ? validarEtapaDadosPessoaisPaciente(formulario)
          : numeroEtapa === 2
            ? validarEtapaEnderecoPaciente(formulario)
            : numeroEtapa === 3
              ? validarEtapaAcolhimentoPaciente(formulario)
              : validarEtapaDisponibilidadeLgpdPaciente(formulario);

      definirErros(encontrados);
      if (possuiErrosInscricaoPaciente(encontrados)) {
        return false;
      }
      definirAlertaErro(null);
      return true;
    },
    [formulario],
  );

  const avancarEtapa = useCallback(() => {
    if (enviando) return;
    if (!validarEtapaAtual(etapa)) return;
    definirEtapa((anterior) => (anterior < 4 ? ((anterior + 1) as EtapaInscricaoPaciente) : 4));
  }, [enviando, etapa, validarEtapaAtual]);

  const voltarEtapa = useCallback(() => {
    if (enviando) return;
    definirErros({});
    definirAlertaErro(null);
    definirEtapa((anterior) => (anterior > 1 ? ((anterior - 1) as EtapaInscricaoPaciente) : 1));
  }, [enviando]);

  const irParaEtapaAnterior = useCallback(
    (destino: EtapaInscricaoPaciente) => {
      if (enviando || destino >= etapa) return;
      definirErros({});
      definirAlertaErro(null);
      definirEtapa(destino);
    },
    [enviando, etapa],
  );

  const submeterInscricao = useCallback(
    async (evento: FormEvent<HTMLFormElement>) => {
      evento.preventDefault();
      if (enviando) return;

      const erros1 = validarEtapaDadosPessoaisPaciente(formulario);
      if (possuiErrosInscricaoPaciente(erros1)) {
        definirErros(erros1);
        definirEtapa(1);
        return;
      }

      const erros2 = validarEtapaEnderecoPaciente(formulario);
      if (possuiErrosInscricaoPaciente(erros2)) {
        definirErros(erros2);
        definirEtapa(2);
        return;
      }

      const erros3 = validarEtapaAcolhimentoPaciente(formulario);
      if (possuiErrosInscricaoPaciente(erros3)) {
        definirErros(erros3);
        definirEtapa(3);
        return;
      }

      const erros4 = validarEtapaDisponibilidadeLgpdPaciente(formulario);
      if (possuiErrosInscricaoPaciente(erros4)) {
        definirErros(erros4);
        definirEtapa(4);
        return;
      }

      definirEnviando(true);
      definirErros({});
      definirAlertaErro(null);

      try {
        const payload = montarPayloadInscricaoPaciente(formulario);
        const documentoResponsavel = ehMenorDeIdade ? formulario.documentoResponsavelLegal : null;
        const resposta = await enviarInscricaoPublicaPaciente(payload, documentoResponsavel);
        definirResumoConfirmacao({
          nome: payload.nomeCompleto,
          menorDeIdade: ehMenorDeIdade,
        });
        definirInscricaoConcluida(resposta);
        // Limpa dados pessoais e clínicos sensíveis da memória após envio concluído
        definirFormulario(criarEstadoInicialInscricaoPaciente());
      } catch (erro) {
        const mapeado = mapearErroInscricaoPacienteRfc7807(erro);
        definirAlertaErro(mapeado.alerta);
        definirErros(mapeado.errosCampo);
        if (mapeado.etapaDestino) {
          definirEtapa(mapeado.etapaDestino);
        }
      } finally {
        definirEnviando(false);
      }
    },
    [ehMenorDeIdade, enviando, formulario],
  );

  const iniciarNovaInscricao = useCallback(() => {
    definirFormulario(criarEstadoInicialInscricaoPaciente());
    definirErros({});
    definirAlertaErro(null);
    definirInscricaoConcluida(null);
    definirResumoConfirmacao(null);
    definirEtapa(1);
  }, []);

  return {
    etapa,
    formulario,
    erros,
    alertaErro,
    enviando,
    idadeCalculada,
    ehMenorDeIdade,
    inscricaoConcluida,
    resumoConfirmacao,
    alterarCampo,
    preencherEnderecoPorCep,
    avancarEtapa,
    voltarEtapa,
    irParaEtapaAnterior,
    submeterInscricao,
    iniciarNovaInscricao,
  };
}
