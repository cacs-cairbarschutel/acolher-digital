/**
 * Fachada pública explícita do domínio `colaboradores` (SKILLS-frontend.md §3).
 * Permite reutilização controlada (ex.: documentos próprios do voluntário em Meu Perfil)
 * sem importar caminhos internos entre módulos.
 */

export {
  SecaoDocumentosColaborador,
  type SecaoDocumentosColaboradorProps,
} from './components/SecaoDocumentosColaborador';

export {
  baixarDocumentoColaboradorApi,
  enviarDocumentoColaboradorApi,
  listarColaboradores,
} from './services/colaboradorServico';

export { obterPermissoesColaborador } from './utils/colaboradores';

export type {
  ArquivoColaboradorDTO,
  ColaboradorDTO,
  PermissoesColaboradorUI,
  TipoDocumentoColaborador,
} from './types/colaborador';
