import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  LockKey,
  WarningCircle,
} from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { Alert } from '../../../shared/components/ui/Alert';
import { Badge } from '../../../shared/components/ui/Badge';
import { Button, getButtonClasses } from '../../../shared/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../shared/components/ui/Card';
import { LayoutPaginaPublica } from '../../../shared/components/layout/LayoutPaginaPublica';
import { CampoSenhaComVisibilidade } from '../components/CampoSenhaComVisibilidade';
import { IndicadorRequisitosSenha } from '../components/IndicadorRequisitosSenha';
import { useRedefinirSenha } from '../hooks/useRedefinirSenha';

export function PaginaRedefinirSenha() {
  const {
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
  } = useRedefinirSenha();

  const exibirEstadoTokenInvalido = !senhaRedefinida && (tokenAusente || tokenInvalidoOuExpirado);

  return (
    <LayoutPaginaPublica
      rotuloAreaPrincipal="Redefinição de senha"
      larguraMaxima="md"
      linksRodape={[
        {
          destino: '/login',
          rotulo: 'Voltar para o login',
        },
      ]}
    >
      <Card>
        <CardHeader>
          <div>
            <CardTitle>
              {senhaRedefinida
                ? 'Senha redefinida'
                : exibirEstadoTokenInvalido
                  ? 'Link indisponível'
                  : 'Definir nova senha'}
            </CardTitle>
            <CardDescription>
              {senhaRedefinida
                ? 'Sua nova credencial já está ativa para acesso ao sistema.'
                : exibirEstadoTokenInvalido
                  ? 'Não é possível utilizar este link de redefinição de senha.'
                  : 'Escolha uma senha forte que atenda a todos os requisitos mínimos de segurança abaixo.'}
            </CardDescription>
          </div>
          {senhaRedefinida ? (
            <Badge variant="success" icon={<CheckCircle size={14} />}>
              Concluído
            </Badge>
          ) : exibirEstadoTokenInvalido ? (
            <Badge variant="warning" icon={<WarningCircle size={14} />}>
              Link expirado
            </Badge>
          ) : (
            <Badge variant="neutral" icon={<LockKey size={14} />}>
              Nova senha
            </Badge>
          )}
        </CardHeader>

        <CardContent>
          {senhaRedefinida ? (
            <div className="space-y-4">
              <Alert variant="success" title="Senha atualizada com sucesso">
                <p>
                  Sua nova senha foi cadastrada e eventuais sessões anteriores foram encerradas por
                  segurança.
                </p>
                <p className="mt-2 text-xs opacity-90">
                  Você já pode retornar à tela de acesso e entrar com seu e-mail e a nova senha.
                </p>
              </Alert>

              <div className="flex justify-end pt-1">
                <Link to="/login" className={getButtonClasses({ variant: 'primary' })}>
                  <span>Ir para o login</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : exibirEstadoTokenInvalido ? (
            <div className="space-y-4">
              <Alert
                variant="warning"
                title={
                  tokenAusente
                    ? 'Link de redefinição inválido ou incompleto'
                    : (alertaErro?.titulo ?? 'Link de redefinição expirado ou já utilizado')
                }
              >
                <p>
                  {tokenAusente
                    ? 'O endereço acessado não contém um token de segurança válido para redefinição de senha. Solicite um novo link de recuperação abaixo.'
                    : (alertaErro?.mensagem ??
                      'Este link de redefinição não é mais válido, pois expirou ou já foi utilizado anteriormente. Solicite um novo link para definir sua senha.')}
                </p>
              </Alert>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Link to="/login" className={getButtonClasses({ variant: 'secondary' })}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Voltar para o login</span>
                </Link>

                <Link to="/recuperar-senha" className={getButtonClasses({ variant: 'primary' })}>
                  <span>Solicitar novo link</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submeterRedefinicao} className="space-y-4" noValidate>
              {alertaErro && (
                <Alert variant={alertaErro.variante} title={alertaErro.titulo}>
                  {alertaErro.mensagem}
                </Alert>
              )}

              <CampoSenhaComVisibilidade
                id="redefinir-nova-senha"
                nome="novaSenha"
                rotulo="Nova senha"
                valor={novaSenha}
                mostrarSenha={mostrarNovaSenha}
                desabilitado={carregando}
                obrigatorio
                autoCompletar="new-password"
                placeholder="Digite sua nova senha"
                erro={errosCampo.novaSenha}
                rotuloMostrar="Mostrar nova senha"
                rotuloOcultar="Ocultar nova senha"
                aoAlterar={alterarNovaSenha}
                aoAlternarVisibilidade={alternarVisibilidadeNovaSenha}
              />

              <IndicadorRequisitosSenha avaliacao={avaliacaoSenha} />

              <CampoSenhaComVisibilidade
                id="redefinir-confirmar-senha"
                nome="confirmarNovaSenha"
                rotulo="Confirmar nova senha"
                valor={confirmarNovaSenha}
                mostrarSenha={mostrarConfirmacao}
                desabilitado={carregando}
                obrigatorio
                autoCompletar="new-password"
                placeholder="Digite novamente a nova senha"
                erro={errosCampo.confirmarNovaSenha}
                rotuloMostrar="Mostrar confirmação da senha"
                rotuloOcultar="Ocultar confirmação da senha"
                aoAlterar={alterarConfirmarNovaSenha}
                aoAlternarVisibilidade={alternarVisibilidadeConfirmacao}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Link
                  to="/recuperar-senha"
                  className="rounded-[var(--radius-control)] text-sm font-medium text-brand-blue-interactive underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
                >
                  Solicitar novo link
                </Link>

                <Button
                  type="submit"
                  loading={carregando}
                  loadingLabel="Redefinindo senha..."
                  rightIcon={<ArrowRight size={18} />}
                >
                  Redefinir senha
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </LayoutPaginaPublica>
  );
}
