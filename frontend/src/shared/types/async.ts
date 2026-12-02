/**
 * Contrato padronizado de ciclo de vida assíncrono para hooks de domínio.
 * Prepara todas as listagens e mutações para integração transparente com Spring Boot.
 */
export type AsyncResourceStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface AsyncResourceState {
  status: AsyncResourceStatus;
  loadError: string | null;
  isLoading: boolean;
  isSubmitting: boolean;
}
