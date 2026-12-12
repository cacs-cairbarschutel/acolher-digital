import { ArrowLeft, EnvelopeSimple, ShieldCheck } from '@phosphor-icons/react';
import { useEffect, useRef, type FormEvent } from 'react';
import { Alert } from '../../../shared/components/ui/Alert';
import { Button } from '../../../shared/components/ui/Button';
import { Input } from '../../../shared/components/ui/Input';
import type {
  AlertaAutenticacao,
  DesafioMfaDTO,
  ErrosFormularioLogin,
} from '../types/autenticacao';

export interface FormularioVerificacaoMfaProps {
  emailConta: string;
  desafioMfa: DesafioMfaDTO;
  token1: string;
  token2: string;
  carregando: boolean;
  errosCampo: ErrosFormularioLogin;
  alertaErro: AlertaAutenticacao | null;
  aoAlterarToken1: (valor: string) => void;
  aoAlterarToken2: (valor: string) => void;
  aoVoltar: () => void;
  aoSubmeter: (evento: FormEvent<HTMLFormElement>) => void;
}

export function FormularioVerificacaoMfa({
  emailConta,
  desafioMfa,
  token1,
  token2,
  carregando,
  errosCampo,
  alertaErro,
  aoAlterarToken1,
  aoAlterarToken2,
  aoVoltar,
  aoSubmeter,
}: FormularioVerificacaoMfaProps) {
  const primeiroCodigoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    primeiroCodigoRef.current?.focus();
  }, []);

  const minutosValidade = desafioMfa.expiraEmSegundos
    ? Math.max(1, Math.round(desafioMfa.expiraEmSegundos / 60))
    : 5;

  return (
    <form onSubmit={aoSubmeter} className="space-y-4" noValidate>
      <Alert variant="info" title="Verificação de Dupla Custódia (ADMIN_TI)">
        <p>
          {desafioMfa.mensagem ??
            'Dois códigos de verificação de 6 dígitos foram enviados por e-mail aos coordenadores ativos. Informe ambos os códigos abaixo para concluir o acesso administrativo.'}
        </p>

        {desafioMfa.destinatariosMascarados && desafioMfa.destinatariosMascarados.length > 0 && (
          <ul className="mt-2 space-y-1 text-xs">
            {desafioMfa.destinatariosMascarados.map((destinatario) => (
              <li key={destinatario} className="inline-flex items-center gap-1.5 pr-3">
                <EnvelopeSimple size={14} aria-hidden="true" />
                <span className="font-medium">{destinatario}</span>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-2 text-xs opacity-90">
          Validade do desafio: {minutosValidade} minutos. Em contingência com apenas um coordenador
          ativo, o segundo código corresponde ao autenticador (TOTP).
        </p>
      </Alert>

      {emailConta.trim() && (
        <p className="text-xs text-text-secondary">
          Conta em verificação:{' '}
          <span className="font-medium text-text-primary">{emailConta.trim()}</span>
        </p>
      )}

      {alertaErro && (
        <Alert variant={alertaErro.variante} title={alertaErro.titulo}>
          {alertaErro.mensagem}
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          ref={primeiroCodigoRef}
          id="mfa-token-1"
          label="Primeiro código (Coordenador 1)"
          type="text"
          name="token1"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          helperText="6 dígitos numéricos"
          value={token1}
          onChange={(evento) => aoAlterarToken1(evento.target.value)}
          error={errosCampo.token1}
          disabled={carregando}
          className="font-medium tracking-[0.22em] tabular-nums"
          required
        />

        <Input
          id="mfa-token-2"
          label="Segundo código (Coordenador 2)"
          type="text"
          name="token2"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          helperText="6 dígitos numéricos"
          value={token2}
          onChange={(evento) => aoAlterarToken2(evento.target.value)}
          error={errosCampo.token2}
          disabled={carregando}
          className="font-medium tracking-[0.22em] tabular-nums"
          required
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <Button
          type="button"
          variant="secondary"
          leftIcon={<ArrowLeft size={16} />}
          onClick={aoVoltar}
          disabled={carregando}
        >
          Voltar
        </Button>

        <Button
          type="submit"
          loading={carregando}
          loadingLabel="Verificando códigos..."
          rightIcon={<ShieldCheck size={18} />}
        >
          Verificar códigos
        </Button>
      </div>
    </form>
  );
}
