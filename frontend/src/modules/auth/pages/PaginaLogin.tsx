import { LockKey, ShieldCheck } from '@phosphor-icons/react';
import { Navigate } from 'react-router-dom';
import { ROLE_LIST } from '../../../config/roles';
import { Badge } from '../../../shared/components/ui/Badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../shared/components/ui/Card';
import { LayoutPaginaPublica } from '../../../shared/components/layout/LayoutPaginaPublica';
import { FormularioCredenciais } from '../components/FormularioCredenciais';
import { FormularioVerificacaoMfa } from '../components/FormularioVerificacaoMfa';
import { useLogin } from '../hooks/useLogin';

export function PaginaLogin() {
  const {
    autenticado,
    rotaAutenticado,
    simulacaoDevAtiva,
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
  } = useLogin();

  if (autenticado) {
    return <Navigate to={rotaAutenticado} replace />;
  }

  const emEtapaMfa = etapa === 'VERIFICACAO_MFA' && desafioMfa !== null;

  const seletorPerfisDev =
    import.meta.env.DEV && simulacaoDevAtiva ? (
      <Card
        elevation="flat"
        className="border-dashed border-border-strong bg-surface-secondary"
      >
        <CardHeader>
          <div>
            <CardTitle className="text-base">
              Simulação de perfis (exclusivo de desenvolvimento)
            </CardTitle>
            <CardDescription>
              Selecione um dos quatro perfis sintéticos para validar a navegação lateral, o
              controle RBAC e a proteção de rotas sem o servidor ativo.
            </CardDescription>
          </div>
          <Badge variant="institutional" icon={<ShieldCheck size={14} />}>
            Modo DEV
          </Badge>
        </CardHeader>

        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2">
            {ROLE_LIST.map((perfilMeta) => (
              <button
                key={perfilMeta.id}
                type="button"
                onClick={() => entrarComPerfilSimulado(perfilMeta.id)}
                className="flex flex-col items-start gap-2 rounded-[var(--radius-card)] border border-border-default bg-surface-primary p-4 text-left transition-colors duration-[160ms] hover:border-brand-blue-interactive hover:bg-brand-blue-soft/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-text-primary">
                    {perfilMeta.nome}
                  </span>
                  <Badge variant={perfilMeta.acessoClinico ? 'success' : 'neutral'}>
                    {perfilMeta.acessoClinico ? 'Clínico' : 'Sem PEP'}
                  </Badge>
                </div>
                <p className="text-xs leading-[1.45] text-text-secondary">
                  {perfilMeta.descricao}
                </p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    ) : null;

  return (
    <LayoutPaginaPublica
      rotuloAreaPrincipal="Autenticação no sistema"
      larguraMaxima="lg"
      conteudoAbaixo={seletorPerfisDev}
    >
      <Card>
        <CardHeader>
          <div>
            <CardTitle>
              {emEtapaMfa ? 'Verificação em dois fatores' : 'Acesso ao sistema'}
            </CardTitle>
            <CardDescription>
              {emEtapaMfa
                ? 'Valide os dois códigos enviados aos coordenadores ativos para liberar o acesso administrativo.'
                : 'Identifique-se com sua conta institucional para acessar os módulos autorizados ao seu perfil.'}
            </CardDescription>
          </div>
          {emEtapaMfa ? (
            <Badge variant="institutional" icon={<ShieldCheck size={14} />}>
              Etapa 2 de 2 • MFA
            </Badge>
          ) : (
            <Badge variant="neutral" icon={<LockKey size={14} />}>
              Ambiente restrito
            </Badge>
          )}
        </CardHeader>

        <CardContent>
          {emEtapaMfa ? (
            <FormularioVerificacaoMfa
              emailConta={email}
              desafioMfa={desafioMfa}
              token1={token1}
              token2={token2}
              carregando={carregando}
              errosCampo={errosCampo}
              alertaErro={alertaErro}
              aoAlterarToken1={alterarToken1}
              aoAlterarToken2={alterarToken2}
              aoVoltar={voltarParaCredenciais}
              aoSubmeter={submeterVerificacaoMfa}
            />
          ) : (
            <FormularioCredenciais
              email={email}
              senha={senha}
              mostrarSenha={mostrarSenha}
              carregando={carregando}
              errosCampo={errosCampo}
              alertaErro={alertaErro}
              aoAlterarEmail={alterarEmail}
              aoAlterarSenha={alterarSenha}
              aoAlternarVisibilidadeSenha={alternarVisibilidadeSenha}
              aoSubmeter={submeterCredenciais}
            />
          )}
        </CardContent>
      </Card>
    </LayoutPaginaPublica>
  );
}
