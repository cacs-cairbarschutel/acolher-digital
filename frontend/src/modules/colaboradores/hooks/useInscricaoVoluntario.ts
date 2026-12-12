import { useCallback, useState, type FormEvent } from 'react';
import type { DadosEnderecoFormulario } from '../../../shared/components/ui/CamposEnderecoCep';
import { enviarInscricaoPublicaVoluntario } from '../services/colaboradorServico';
import type {
  CampoErroInscricaoVoluntario,
  ErrosInscricaoVoluntario,
  EtapaInscricaoVoluntario,
  FeedbackColaboradores,
  FormularioInscricaoVoluntario,
  RespostaInscricaoVoluntarioDTO,
} from '../types/colaborador';
import {
  criarEstadoInicialInscricaoVoluntario,
  mapearErroInscricaoRfc7807,
  montarPayloadInscricaoVoluntario,
  possuiErrosInscricao,
  validarEtapaDisponibilidadeLgpd,
  validarEtapaEndereco,
  validarEtapaIdentificacao,
  validarEtapaPerfilProfissional,
} from '../utils/validacaoInscricaoVoluntario';

export function useInscricaoVoluntario() {
  const [etapa, definirEtapa] = useState<EtapaInscricaoVoluntario>(1);
  const [formulario, definirFormulario] = useState<FormularioInscricaoVoluntario>(() =>
    criarEstadoInicialInscricaoVoluntario(),
  );
  const [erros, definirErros] = useState<ErrosInscricaoVoluntario>({});
  const [alertaErro, definirAlertaErro] = useState<FeedbackColaboradores | null>(null);
  const [enviando, definirEnviando] = useState(false);
  const [inscricaoConcluida, definirInscricaoConcluida] =
    useState<RespostaInscricaoVoluntarioDTO | null>(null);
  const [nomeConfirmado, definirNomeConfirmado] = useState('');

  const alterarCampo = useCallback(
    <K extends keyof FormularioInscricaoVoluntario>(
      campo: K,
      valor: FormularioInscricaoVoluntario[K],
    ) => {
      definirFormulario((anterior) => ({ ...anterior, [campo]: valor }));
      definirErros((anterior) => {
        const chaveErro = campo as CampoErroInscricaoVoluntario;
        if (!anterior[chaveErro]) return anterior;
        return { ...anterior, [chaveErro]: undefined };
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
    (numeroEtapa: EtapaInscricaoVoluntario): boolean => {
      const errosEncontrados =
        numeroEtapa === 1
          ? validarEtapaIdentificacao(formulario)
          : numeroEtapa === 2
            ? validarEtapaEndereco(formulario)
            : numeroEtapa === 3
              ? validarEtapaPerfilProfissional(formulario)
              : validarEtapaDisponibilidadeLgpd(formulario);

      definirErros(errosEncontrados);
      if (possuiErrosInscricao(errosEncontrados)) {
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
    definirEtapa((anterior) => (anterior < 4 ? ((anterior + 1) as EtapaInscricaoVoluntario) : 4));
  }, [enviando, etapa, validarEtapaAtual]);

  const voltarEtapa = useCallback(() => {
    if (enviando) return;
    definirErros({});
    definirAlertaErro(null);
    definirEtapa((anterior) => (anterior > 1 ? ((anterior - 1) as EtapaInscricaoVoluntario) : 1));
  }, [enviando]);

  const irParaEtapaAnterior = useCallback(
    (destino: EtapaInscricaoVoluntario) => {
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

      const errosEtapa1 = validarEtapaIdentificacao(formulario);
      if (possuiErrosInscricao(errosEtapa1)) {
        definirErros(errosEtapa1);
        definirEtapa(1);
        return;
      }

      const errosEtapa2 = validarEtapaEndereco(formulario);
      if (possuiErrosInscricao(errosEtapa2)) {
        definirErros(errosEtapa2);
        definirEtapa(2);
        return;
      }

      const errosEtapa3 = validarEtapaPerfilProfissional(formulario);
      if (possuiErrosInscricao(errosEtapa3)) {
        definirErros(errosEtapa3);
        definirEtapa(3);
        return;
      }

      const errosEtapa4 = validarEtapaDisponibilidadeLgpd(formulario);
      if (possuiErrosInscricao(errosEtapa4)) {
        definirErros(errosEtapa4);
        definirEtapa(4);
        return;
      }

      definirEnviando(true);
      definirErros({});
      definirAlertaErro(null);

      try {
        const payload = montarPayloadInscricaoVoluntario(formulario);
        const resposta = await enviarInscricaoPublicaVoluntario(payload);
        definirNomeConfirmado(payload.nomeCompleto);
        definirInscricaoConcluida(resposta);
        definirFormulario(criarEstadoInicialInscricaoVoluntario());
      } catch (erro) {
        const mapeado = mapearErroInscricaoRfc7807(erro);
        definirAlertaErro(mapeado.alerta);
        definirErros(mapeado.errosCampo);
        if (mapeado.etapaDestino) {
          definirEtapa(mapeado.etapaDestino);
        }
      } finally {
        definirEnviando(false);
      }
    },
    [enviando, formulario],
  );

  const iniciarNovaInscricao = useCallback(() => {
    definirFormulario(criarEstadoInicialInscricaoVoluntario());
    definirErros({});
    definirAlertaErro(null);
    definirInscricaoConcluida(null);
    definirNomeConfirmado('');
    definirEtapa(1);
  }, []);

  return {
    etapa,
    formulario,
    erros,
    alertaErro,
    enviando,
    inscricaoConcluida,
    nomeConfirmado,
    alterarCampo,
    preencherEnderecoPorCep,
    avancarEtapa,
    voltarEtapa,
    irParaEtapaAnterior,
    submeterInscricao,
    iniciarNovaInscricao,
  };
}
