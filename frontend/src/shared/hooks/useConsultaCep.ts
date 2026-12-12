import { useEffect, useRef, useState } from 'react';
import { consultarEnderecoPorCep, type EnderecoConsultaCep } from '../api/cepServico';
import { isValidCepLength } from '../utils/document';

export interface OpcoesUseConsultaCep {
  cep: string;
  desabilitado?: boolean;
  aoEncontrarEndereco: (endereco: EnderecoConsultaCep) => void;
}

export interface EstadoUseConsultaCep {
  buscandoCep: boolean;
  avisoCep: string | null;
  cepConsultadoComSucesso: boolean;
}

/**
 * Dispara consulta automática de CEP assim que o campo atingir 8 dígitos válidos.
 * Cancela consultas em andamento caso o CEP seja alterado e nunca bloqueia a edição manual.
 */
export function useConsultaCep({
  cep,
  desabilitado = false,
  aoEncontrarEndereco,
}: OpcoesUseConsultaCep): EstadoUseConsultaCep {
  const [buscandoCep, definirBuscandoCep] = useState(false);
  const [avisoCep, definirAvisoCep] = useState<string | null>(null);
  const [cepConsultadoComSucesso, definirCepConsultadoComSucesso] = useState(false);

  const ultimoCepConsultadoRef = useRef<string>('');
  const aoEncontrarRef = useRef(aoEncontrarEndereco);
  aoEncontrarRef.current = aoEncontrarEndereco;

  useEffect(() => {
    const cepDigitos = cep.replace(/\D/g, '');

    if (desabilitado || !isValidCepLength(cepDigitos)) {
      if (cepDigitos.length < 8) {
        ultimoCepConsultadoRef.current = '';
        definirAvisoCep(null);
        definirCepConsultadoComSucesso(false);
      }
      definirBuscandoCep(false);
      return;
    }

    if (ultimoCepConsultadoRef.current === cepDigitos) {
      return;
    }

    ultimoCepConsultadoRef.current = cepDigitos;
    const controlador = new AbortController();
    definirBuscandoCep(true);
    definirAvisoCep(null);
    definirCepConsultadoComSucesso(false);

    void consultarEnderecoPorCep(cepDigitos, controlador.signal).then((resultado) => {
      if (controlador.signal.aborted) {
        return;
      }

      definirBuscandoCep(false);

      if ('endereco' in resultado) {
        definirCepConsultadoComSucesso(true);
        definirAvisoCep(null);
        aoEncontrarRef.current(resultado.endereco);
      } else {
        definirCepConsultadoComSucesso(false);
        if (resultado.motivo === 'NAO_ENCONTRADO') {
          definirAvisoCep(
            'CEP não encontrado. Você pode preencher os campos de endereço manualmente abaixo.',
          );
        } else {
          definirAvisoCep(
            'Não foi possível consultar o CEP automaticamente agora. Preencha o endereço manualmente normalmente.',
          );
        }
      }
    });

    return () => {
      controlador.abort();
    };
  }, [cep, desabilitado]);

  return {
    buscandoCep,
    avisoCep,
    cepConsultadoComSucesso,
  };
}
