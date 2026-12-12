import { Eye, EyeSlash } from '@phosphor-icons/react';
import { forwardRef } from 'react';
import { Input } from '../../../shared/components/ui/Input';

export interface CampoSenhaComVisibilidadeProps {
  id: string;
  nome: string;
  rotulo: string;
  valor: string;
  mostrarSenha: boolean;
  desabilitado?: boolean;
  obrigatorio?: boolean;
  autoCompletar?: 'current-password' | 'new-password';
  placeholder?: string;
  textoApoio?: string;
  erro?: string;
  rotuloMostrar?: string;
  rotuloOcultar?: string;
  aoAlterar: (valor: string) => void;
  aoAlternarVisibilidade: () => void;
}

export const CampoSenhaComVisibilidade = forwardRef<
  HTMLInputElement,
  CampoSenhaComVisibilidadeProps
>(
  (
    {
      id,
      nome,
      rotulo,
      valor,
      mostrarSenha,
      desabilitado = false,
      obrigatorio = false,
      autoCompletar = 'current-password',
      placeholder = 'Digite sua senha',
      textoApoio,
      erro,
      rotuloMostrar = 'Mostrar senha',
      rotuloOcultar = 'Ocultar senha',
      aoAlterar,
      aoAlternarVisibilidade,
    },
    ref,
  ) => {
    return (
      <Input
        ref={ref}
        id={id}
        label={rotulo}
        type={mostrarSenha ? 'text' : 'password'}
        name={nome}
        autoComplete={autoCompletar}
        placeholder={placeholder}
        helperText={textoApoio}
        value={valor}
        onChange={(evento) => aoAlterar(evento.target.value)}
        error={erro}
        disabled={desabilitado}
        required={obrigatorio}
        rightAdornment={
          <button
            type="button"
            onClick={aoAlternarVisibilidade}
            disabled={desabilitado}
            aria-label={mostrarSenha ? rotuloOcultar : rotuloMostrar}
            aria-pressed={mostrarSenha}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-text-secondary transition-colors duration-[150ms] hover:bg-surface-tertiary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus disabled:cursor-not-allowed disabled:opacity-50"
          >
            {mostrarSenha ? (
              <EyeSlash size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        }
      />
    );
  },
);

CampoSenhaComVisibilidade.displayName = 'CampoSenhaComVisibilidade';
