import { ArrowRight } from '@phosphor-icons/react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Input } from '../../../shared/components/ui/Input';
import type { AlertaAutenticacao, ErrosFormularioLogin } from '../types/autenticacao';
import { CampoSenhaComVisibilidade } from './CampoSenhaComVisibilidade';

export interface FormularioCredenciaisProps {
  email: string;
  senha: string;
  mostrarSenha: boolean;
  carregando: boolean;
  errosCampo: ErrosFormularioLogin;
  alertaErro: AlertaAutenticacao | null;
  aoAlterarEmail: (valor: string) => void;
  aoAlterarSenha: (valor: string) => void;
  aoAlternarVisibilidadeSenha: () => void;
  aoSubmeter: (evento: FormEvent<HTMLFormElement>) => void;
}

export function FormularioCredenciais({
  email,
  senha,
  mostrarSenha,
  carregando,
  errosCampo,
  alertaErro,
  aoAlterarEmail,
  aoAlterarSenha,
  aoAlternarVisibilidadeSenha,
  aoSubmeter,
}: FormularioCredenciaisProps) {
  return (
    <form onSubmit={aoSubmeter} className="space-y-4" noValidate>
      {alertaErro && (
        <Alert variant={alertaErro.variante} title={alertaErro.titulo}>
          {alertaErro.mensagem}
        </Alert>
      )}

      <Input
        id="login-email"
        label="E-mail institucional"
        type="email"
        name="email"
        autoComplete="username"
        placeholder="nome@cacs.org.br"
        value={email}
        onChange={(evento) => aoAlterarEmail(evento.target.value)}
        error={errosCampo.email}
        disabled={carregando}
        required
      />

      <CampoSenhaComVisibilidade
        id="login-senha"
        nome="senha"
        rotulo="Senha"
        valor={senha}
        mostrarSenha={mostrarSenha}
        desabilitado={carregando}
        obrigatorio
        autoCompletar="current-password"
        placeholder="Digite sua senha"
        erro={errosCampo.senha}
        aoAlterar={aoAlterarSenha}
        aoAlternarVisibilidade={aoAlternarVisibilidadeSenha}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <Link
          to="/recuperar-senha"
          className="rounded-[var(--radius-control)] text-sm font-medium text-brand-blue-interactive underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
        >
          Recuperar acesso
        </Link>

        <Button
          type="submit"
          loading={carregando}
          loadingLabel="Entrando..."
          rightIcon={<ArrowRight size={18} />}
        >
          Entrar
        </Button>
      </div>
    </form>
  );
}
