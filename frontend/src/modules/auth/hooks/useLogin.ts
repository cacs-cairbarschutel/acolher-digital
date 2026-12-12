import { useCallback, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/hooks/useAuth';
import type { Role } from '../../../shared/types/auth';
import {
  autenticarComCredenciais,
  verificarCodigoMfa,
} from '../services/autenticacaoServico';
import type {
  AlertaAutenticacao,
  DesafioMfaDTO,
  ErrosFormularioLogin,
  EtapaLogin,
  RespostaAutenticacaoDTO,
} from '../types/autenticacao';
import {
  mapearErroAutenticacaoRfc7807,
  normalizarCodigoOtp,
  obterRotaInicialPorPerfil,
  possuiErrosFormulario,
  validarCredenciaisLogin,
  validarTokensMfa,
} from '../utils/validacaoLogin';

export function useLogin() {
  const {
    isAuthenticated,
    role,
    isDevSimulationEnabled,
    loginAsDevRole,
    iniciarSessaoJwt,
  } = useAuth();
  const navegar = useNavigate();
  const localizacao = useLocation();

  const [etapa, definirEtapa] = useState<EtapaLogin>('CREDENCIAIS');
  const [email, definirEmail] = useState('');
  const [senha, definirSenha] = useState('');
  const [mostrarSenha, definirMostrarSenha] = useState(false);
  const [desafioMfa, definirDesafioMfa] = useState<DesafioMfaDTO | null>(null);
  const [token1, definirToken1] = useState('');
  const [token2, definirToken2] = useState('');
  const [carregando, definirCarregando] = useState(false);
  const [errosCampo, definirErrosCampo] = useState<ErrosFormularioLogin>({});
  const [alertaErro, definirAlertaErro] = useState<AlertaAutenticacao | null>(null);

  const rotaOrigem =
    typeof localizacao.state === 'object' &&
    localizacao.state !== null &&
    'from' in localizacao.state
      ? (localizacao.state as { from?: unknown }).from
      : undefined;

  const rotaAutenticado = role ? obterRotaInicialPorPerfil(role, rotaOrigem) : '/inicio';

  const alterarEmail = useCallback((valor: string) => {
    definirEmail(valor);
    definirErrosCampo((anterior) =>
      anterior.email ? { ...anterior, email: undefined } : anterior,
    );
  }, []);

  const alterarSenha = useCallback((valor: string) => {
    definirSenha(valor);
    definirErrosCampo((anterior) =>
      anterior.senha ? { ...anterior, senha: undefined } : anterior,
    );
  }, []);

  const alterarToken1 = useCallback((valor: string) => {
    definirToken1(normalizarCodigoOtp(valor));
    definirErrosCampo((anterior) =>
      anterior.token1 ? { ...anterior, token1: undefined } : anterior,
    );
  }, []);

  const alterarToken2 = useCallback((valor: string) => {
    definirToken2(normalizarCodigoOtp(valor));
    definirErrosCampo((anterior) =>
      anterior.token2 ? { ...anterior, token2: undefined } : anterior,
    );
  }, []);

  const alternarVisibilidadeSenha = useCallback(() => {
    definirMostrarSenha((anterior) => !anterior);
  }, []);

  const concluirSessaoAutenticada = useCallback(
    (dados: RespostaAutenticacaoDTO) => {
      const perfilAutenticado = dados.usuario.perfil;

      iniciarSessaoJwt({
        accessToken: dados.tokenAcesso,
        perfil: perfilAutenticado,
        usuario: {
          id: dados.usuario.id,
          nome: dados.usuario.nome,
          email: dados.usuario.email,
          role: perfilAutenticado,
          identificadorProfissional: dados.usuario.identificadorProfissional,
          unidade: dados.usuario.unidade,
        },
      });

      definirSenha('');
      definirMostrarSenha(false);
      definirToken1('');
      definirToken2('');
      definirDesafioMfa(null);

      const destino = obterRotaInicialPorPerfil(perfilAutenticado, rotaOrigem);
      navegar(destino, { replace: true });
    },
    [iniciarSessaoJwt, navegar, rotaOrigem],
  );

  const submeterCredenciais = useCallback(
    async (evento: FormEvent<HTMLFormElement>) => {
      evento.preventDefault();
      if (carregando) return;

      const errosValidacao = validarCredenciaisLogin(email, senha);
      if (possuiErrosFormulario(errosValidacao)) {
        definirErrosCampo(errosValidacao);
        definirAlertaErro(null);
        return;
      }

      definirCarregando(true);
      definirErrosCampo({});
      definirAlertaErro(null);

      try {
        const resultado = await autenticarComCredenciais({ email, senha });

        if (resultado.tipo === 'DESAFIO_MFA') {
          definirDesafioMfa(resultado.desafio);
          definirSenha('');
          definirMostrarSenha(false);
          definirToken1('');
          definirToken2('');
          definirEtapa('VERIFICACAO_MFA');
          return;
        }

        concluirSessaoAutenticada(resultado.dados);
      } catch (erro) {
        const mapeado = mapearErroAutenticacaoRfc7807(erro, 'CREDENCIAIS');
        definirAlertaErro(mapeado.alerta);
        definirErrosCampo(mapeado.errosCampo);
      } finally {
        definirCarregando(false);
      }
    },
    [carregando, concluirSessaoAutenticada, email, senha],
  );

  const submeterVerificacaoMfa = useCallback(
    async (evento: FormEvent<HTMLFormElement>) => {
      evento.preventDefault();
      if (carregando) return;

      if (!desafioMfa) {
        definirEtapa('CREDENCIAIS');
        return;
      }

      const errosValidacao = validarTokensMfa(token1, token2);
      if (possuiErrosFormulario(errosValidacao)) {
        definirErrosCampo(errosValidacao);
        definirAlertaErro(null);
        return;
      }

      definirCarregando(true);
      definirErrosCampo({});
      definirAlertaErro(null);

      try {
        const resposta = await verificarCodigoMfa(
          {
            tokenDesafioMfa: desafioMfa.tokenDesafioMfa,
            token1: normalizarCodigoOtp(token1),
            token2: normalizarCodigoOtp(token2),
          },
          email.trim(),
        );

        concluirSessaoAutenticada(resposta);
      } catch (erro) {
        const mapeado = mapearErroAutenticacaoRfc7807(erro, 'VERIFICACAO_MFA');
        definirAlertaErro(mapeado.alerta);
        definirErrosCampo(mapeado.errosCampo);
      } finally {
        definirCarregando(false);
      }
    },
    [carregando, concluirSessaoAutenticada, desafioMfa, email, token1, token2],
  );

  const voltarParaCredenciais = useCallback(() => {
    if (carregando) return;
    definirEtapa('CREDENCIAIS');
    definirDesafioMfa(null);
    definirToken1('');
    definirToken2('');
    definirErrosCampo({});
    definirAlertaErro(null);
  }, [carregando]);

  const entrarComPerfilSimulado = useCallback(
    (perfil: Role) => {
      if (!import.meta.env.DEV || !isDevSimulationEnabled) return;
      loginAsDevRole(perfil);
      const destino = obterRotaInicialPorPerfil(perfil, rotaOrigem);
      navegar(destino, { replace: true });
    },
    [isDevSimulationEnabled, loginAsDevRole, navegar, rotaOrigem],
  );

  return {
    autenticado: isAuthenticated,
    rotaAutenticado,
    simulacaoDevAtiva: isDevSimulationEnabled,
    etapa,
    email,
    senha,
    mostrarSenha,
    desafioMfa,
    token1,
    token2,
    carregando,
    errosCampo,
    alertaErro,
    alterarEmail,
    alterarSenha,
    alterarToken1,
    alterarToken2,
    alternarVisibilidadeSenha,
    submeterCredenciais,
    submeterVerificacaoMfa,
    voltarParaCredenciais,
    entrarComPerfilSimulado,
  };
}
