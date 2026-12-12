import { ArrowLeft, CheckCircle, Key, PaperPlaneTilt } from '@phosphor-icons/react';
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
import { Input } from '../../../shared/components/ui/Input';
import { useRecuperarSenha } from '../hooks/useRecuperarSenha';

export function PaginaRecuperarSenha() {
  const {
    email,
    carregando,
    solicitacaoEnviada,
    errosCampo,
    alertaErro,
    alterarEmail,
    submeterSolicitacao,
    reiniciarSolicitacao,
  } = useRecuperarSenha();

  return (
    <LayoutPaginaPublica
      rotuloAreaPrincipal="Recuperação de senha"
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
              {solicitacaoEnviada ? 'Verifique seu e-mail' : 'Recuperar acesso'}
            </CardTitle>
            <CardDescription>
              {solicitacaoEnviada
                ? 'Sua solicitação de redefinição de senha foi registrada com segurança.'
                : 'Informe seu e-mail institucional ou cadastrado para receber as instruções de redefinição de senha.'}
            </CardDescription>
          </div>
          {solicitacaoEnviada ? (
            <Badge variant="success" icon={<CheckCircle size={14} />}>
              Solicitação enviada
            </Badge>
          ) : (
            <Badge variant="neutral" icon={<Key size={14} />}>
              Recuperação
            </Badge>
          )}
        </CardHeader>

        <CardContent>
          {solicitacaoEnviada ? (
            <div className="space-y-4">
              <Alert variant="success" title="Instruções enviadas com segurança">
                <p>
                  Caso o e-mail informado exista em nossa base ativa, enviaremos em instantes um
                  link temporário para criação de uma nova senha.
                </p>
                <p className="mt-2 text-xs opacity-90">
                  Verifique também a caixa de spam ou lixo eletrônico. Por segurança, o link possui
                  validade limitada e uso único.
                </p>
              </Alert>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Button type="button" variant="secondary" onClick={reiniciarSolicitacao}>
                  Informar outro e-mail
                </Button>

                <Link to="/login" className={getButtonClasses({ variant: 'primary' })}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Voltar para o login</span>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submeterSolicitacao} className="space-y-4" noValidate>
              {alertaErro && (
                <Alert variant={alertaErro.variante} title={alertaErro.titulo}>
                  {alertaErro.mensagem}
                </Alert>
              )}

              <Input
                id="recuperar-email"
                label="E-mail institucional ou cadastrado"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="nome@cacs.org.br"
                helperText="Utilize o mesmo endereço cadastrado no seu perfil do AcolherDigital."
                value={email}
                onChange={(evento) => alterarEmail(evento.target.value)}
                error={errosCampo.email}
                disabled={carregando}
                required
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Link
                  to="/login"
                  className={getButtonClasses({ variant: 'secondary' })}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Voltar para o login</span>
                </Link>

                <Button
                  type="submit"
                  loading={carregando}
                  loadingLabel="Enviando instruções..."
                  rightIcon={<PaperPlaneTilt size={18} />}
                >
                  Enviar instruções
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </LayoutPaginaPublica>
  );
}
