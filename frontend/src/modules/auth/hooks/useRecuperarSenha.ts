import { useCallback, useState, type FormEvent } from 'react';
import { solicitarRecuperacaoSenha } from '../services/autenticacaoServico';
import type {
  AlertaAutenticacao,
  ErrosFormularioRecuperacao,
} from '../types/autenticacao';
import {
  mapearErroRecuperacaoSenhaRfc7807,
  validarEmailRecuperacao,
} from '../utils/validacaoSenha';

export function useRecuperarSenha() {
  const [email, definirEmail] = useState('');
  const [carregando, definirCarregando] = useState(false);
  const [solicitacaoEnviada, definirSolicitacaoEnviada] = useState(false);
  const [errosCampo, definirErrosCampo] = useState<ErrosFormularioRecuperacao>({});
  const [alertaErro, definirAlertaErro] = useState<AlertaAutenticacao | null>(null);

  const alterarEmail = useCallback((valor: string) => {
    definirEmail(valor);
    definirErrosCampo((anterior) =>
      anterior.email ? { ...anterior, email: undefined } : anterior,
    );
  }, []);

  const submeterSolicitacao = useCallback(
    async (evento: FormEvent<HTMLFormElement>) => {
      evento.preventDefault();
      if (carregando) return;

      const errosValidacao = validarEmailRecuperacao(email);
      if (errosValidacao.email) {
        definirErrosCampo(errosValidacao);
        definirAlertaErro(null);
        return;
      }

      definirCarregando(true);
      definirErrosCampo({});
      definirAlertaErro(null);

      try {
        await solicitarRecuperacaoSenha({ email });
        definirSolicitacaoEnviada(true);
      } catch (erro) {
        const mapeado = mapearErroRecuperacaoSenhaRfc7807(erro);
        if (mapeado === null) {
          // Resposta neutra obrigatória para evitar enumeração de contas
          definirSolicitacaoEnviada(true);
          return;
        }
        definirAlertaErro(mapeado.alerta);
        definirErrosCampo(mapeado.errosCampo);
      } finally {
        definirCarregando(false);
      }
    },
    [carregando, email],
  );

  const reiniciarSolicitacao = useCallback(() => {
    if (carregando) return;
    definirSolicitacaoEnviada(false);
    definirErrosCampo({});
    definirAlertaErro(null);
  }, [carregando]);

  return {
    email,
    carregando,
    solicitacaoEnviada,
    errosCampo,
    alertaErro,
    alterarEmail,
    submeterSolicitacao,
    reiniciarSolicitacao,
  };
}
