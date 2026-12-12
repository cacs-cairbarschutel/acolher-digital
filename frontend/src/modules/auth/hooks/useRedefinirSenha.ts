import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { redefinirSenhaComToken } from '../services/autenticacaoServico';
import type {
  AlertaAutenticacao,
  ErrosFormularioRedefinicao,
} from '../types/autenticacao';
import {
  avaliarRequisitosSenha,
  mapearErroRedefinicaoSenhaRfc7807,
  possuiErrosRedefinicao,
  validarFormularioRedefinicao,
} from '../utils/validacaoSenha';

export function useRedefinirSenha() {
  const [parametrosUrl] = useSearchParams();
  const token = (parametrosUrl.get('token') ?? '').trim();
  const tokenAusente = token.length === 0;

  const [novaSenha, definirNovaSenha] = useState('');
  const [confirmarNovaSenha, definirConfirmarNovaSenha] = useState('');
  const [mostrarNovaSenha, definirMostrarNovaSenha] = useState(false);
  const [mostrarConfirmacao, definirMostrarConfirmacao] = useState(false);
  const [carregando, definirCarregando] = useState(false);
  const [senhaRedefinida, definirSenhaRedefinida] = useState(false);
  const [tokenInvalidoOuExpirado, definirTokenInvalidoOuExpirado] = useState(false);
  const [errosCampo, definirErrosCampo] = useState<ErrosFormularioRedefinicao>({});
  const [alertaErro, definirAlertaErro] = useState<AlertaAutenticacao | null>(null);

  const avaliacaoSenha = useMemo(() => avaliarRequisitosSenha(novaSenha), [novaSenha]);

  const alterarNovaSenha = useCallback((valor: string) => {
    definirNovaSenha(valor);
    definirErrosCampo((anterior) =>
      anterior.novaSenha || anterior.confirmarNovaSenha
        ? { ...anterior, novaSenha: undefined, confirmarNovaSenha: undefined }
        : anterior,
    );
  }, []);

  const alterarConfirmarNovaSenha = useCallback((valor: string) => {
    definirConfirmarNovaSenha(valor);
    definirErrosCampo((anterior) =>
      anterior.confirmarNovaSenha ? { ...anterior, confirmarNovaSenha: undefined } : anterior,
    );
  }, []);

  const alternarVisibilidadeNovaSenha = useCallback(() => {
    definirMostrarNovaSenha((anterior) => !anterior);
  }, []);

  const alternarVisibilidadeConfirmacao = useCallback(() => {
    definirMostrarConfirmacao((anterior) => !anterior);
  }, []);

  const submeterRedefinicao = useCallback(
    async (evento: FormEvent<HTMLFormElement>) => {
      evento.preventDefault();
      if (carregando || tokenAusente) return;

      const errosValidacao = validarFormularioRedefinicao(novaSenha, confirmarNovaSenha);
      if (possuiErrosRedefinicao(errosValidacao)) {
        definirErrosCampo(errosValidacao);
        definirAlertaErro(null);
        return;
      }

      definirCarregando(true);
      definirErrosCampo({});
      definirAlertaErro(null);

      try {
        await redefinirSenhaComToken({
          token,
          novaSenha,
          confirmarNovaSenha,
        });

        definirNovaSenha('');
        definirConfirmarNovaSenha('');
        definirMostrarNovaSenha(false);
        definirMostrarConfirmacao(false);
        definirSenhaRedefinida(true);
      } catch (erro) {
        const mapeado = mapearErroRedefinicaoSenhaRfc7807(erro);
        definirAlertaErro(mapeado.alerta);
        definirErrosCampo(mapeado.errosCampo);

        if (mapeado.tokenInvalidoOuExpirado) {
          definirTokenInvalidoOuExpirado(true);
          definirNovaSenha('');
          definirConfirmarNovaSenha('');
          definirMostrarNovaSenha(false);
          definirMostrarConfirmacao(false);
        }
      } finally {
        definirCarregando(false);
      }
    },
    [carregando, confirmarNovaSenha, novaSenha, token, tokenAusente],
  );

  return {
    tokenAusente,
    tokenInvalidoOuExpirado,
    senhaRedefinida,
    novaSenha,
    confirmarNovaSenha,
    mostrarNovaSenha,
    mostrarConfirmacao,
    avaliacaoSenha,
    carregando,
    errosCampo,
    alertaErro,
    alterarNovaSenha,
    alterarConfirmarNovaSenha,
    alternarVisibilidadeNovaSenha,
    alternarVisibilidadeConfirmacao,
    submeterRedefinicao,
  };
}
