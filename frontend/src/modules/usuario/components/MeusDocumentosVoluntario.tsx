import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../../../shared/api/httpClient';
import { Alert } from '../../../shared/components/ui/Alert';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../shared/components/ui/Card';
import { useAuth } from '../../../shared/hooks/useAuth';
import { formatBrDateTime } from '../../../shared/utils/date';
import { downloadBlobFile } from '../../../shared/utils/download';
import {
  SecaoDocumentosColaborador,
  baixarDocumentoColaboradorApi,
  enviarDocumentoColaboradorApi,
  listarColaboradores,
  obterPermissoesColaborador,
  type ArquivoColaboradorDTO,
  type TipoDocumentoColaborador,
} from '../../colaboradores';

const DOCUMENTOS_SIMULADOS_VOLUNTARIO: readonly ArquivoColaboradorDTO[] = [
  {
    id: 'arq-proprio-crp',
    tituloArquivo: 'Carteira_CRP_Voluntario_Simulado.pdf',
    tipoArquivo: 'CARTEIRA_CRP',
    statusDocumento: 'VIGENTE',
    dataUpload: '10/09/2026 às 14:20',
    enviadoPor: 'Profissional Simulado — Psicologia',
    validado: true,
    validadoPor: 'Coordenação Administrativa (Simulado)',
    validadoEm: '11/09/2026 às 09:30',
    tamanhoBytes: 342_000,
    ativo: true,
  },
  {
    id: 'arq-proprio-termo-minuta',
    tituloArquivo: 'Minuta_Termo_CAEX_Voluntario_Simulado.pdf',
    tipoArquivo: 'TERMO_ADESAO',
    statusDocumento: 'PENDENTE_ASSINATURA',
    dataUpload: '10/09/2026 às 14:15',
    enviadoPor: 'Sistema AcolherDigital (Minuta automática)',
    validado: false,
    validadoPor: null,
    validadoEm: null,
    tamanhoBytes: 175_400,
    ativo: true,
  },
];

/**
 * Gestão dos próprios documentos obrigatórios (Carteira do CRP e Termo de Adesão)
 * para o perfil `PSICOLOGO_VOLUNTARIO` (`RF-07`, `RF-08` e Matriz RBAC do `SRS.md`).
 * Permite envio de PDF (<= 10 MB) e download autenticado via Blob, sem permissão de aprovação.
 */
export function MeusDocumentosVoluntario() {
  const { user, role, session } = useAuth();
  const isSimulatedDev = import.meta.env.DEV && Boolean(session?.isSimulated);

  const [colaboradorId, setColaboradorId] = useState<string>(user?.id ?? '');
  const [documentos, setDocumentos] = useState<ArquivoColaboradorDTO[]>(() =>
    isSimulatedDev ? [...DOCUMENTOS_SIMULADOS_VOLUNTARIO] : [],
  );
  const [carregando, setCarregando] = useState(!isSimulatedDev);
  const [enviandoDocumento, setEnviandoDocumento] = useState(false);
  const [baixandoDocumentoId, setBaixandoDocumentoId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger' | 'info';
    titulo: string;
    mensagem: string;
  } | null>(null);

  const carregarPropriosDocumentos = useCallback(async () => {
    if (isSimulatedDev || !user) return;
    setCarregando(true);
    try {
      const lista = await listarColaboradores();
      const proprio = lista.find(
        (item) =>
          item.id === user.id || item.email.toLowerCase() === user.email.trim().toLowerCase(),
      );
      if (proprio) {
        setColaboradorId(proprio.id);
        setDocumentos([...proprio.documentos]);
      } else {
        setDocumentos([]);
      }
    } catch (erro) {
      const mensagem =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível carregar seus documentos no momento.';
      setFeedback({
        variant: 'danger',
        titulo: 'Falha ao carregar documentos',
        mensagem,
      });
    } finally {
      setCarregando(false);
    }
  }, [isSimulatedDev, user]);

  useEffect(() => {
    if (!isSimulatedDev) {
      void carregarPropriosDocumentos();
    }
  }, [carregarPropriosDocumentos, isSimulatedDev]);

  const permissoes = obterPermissoesColaborador(role, user, {
    id: colaboradorId || user?.id || '',
    email: user?.email ?? '',
  });

  async function lidarEnvioDocumento(
    tipoArquivo: TipoDocumentoColaborador,
    arquivo: File,
    statusDocumento?: 'ASSINADO' | 'VIGENTE',
  ): Promise<boolean> {
    if (!user) return false;
    setEnviandoDocumento(true);
    setFeedback(null);

    const statusResolvido: 'ASSINADO' | 'VIGENTE' =
      statusDocumento ?? (tipoArquivo === 'TERMO_ADESAO' ? 'ASSINADO' : 'VIGENTE');

    try {
      if (isSimulatedDev) {
        const novoDoc: ArquivoColaboradorDTO = {
          id: `arq-proprio-${Date.now()}`,
          tituloArquivo: arquivo.name,
          tipoArquivo,
          statusDocumento: statusResolvido,
          dataUpload: formatBrDateTime(),
          enviadoPor: user.nome,
          validado: false,
          validadoPor: null,
          validadoEm: null,
          tamanhoBytes: arquivo.size,
          ativo: true,
        };
        setDocumentos((prev) => [
          ...prev.filter((doc) => doc.tipoArquivo !== tipoArquivo),
          novoDoc,
        ]);
        setFeedback({
          variant: 'success',
          titulo:
            statusResolvido === 'ASSINADO'
              ? 'Versão assinada enviada (DEV)'
              : 'Documento enviado (DEV)',
          mensagem: `${arquivo.name} anexado para validação da Coordenação.`,
        });
        return true;
      }

      const salvo = await enviarDocumentoColaboradorApi(colaboradorId || user.id, {
        tipoArquivo,
        statusDocumento: statusResolvido,
        arquivo,
      });
      if (salvo) {
        setDocumentos((prev) => [...prev.filter((doc) => doc.tipoArquivo !== tipoArquivo), salvo]);
      } else {
        await carregarPropriosDocumentos();
      }
      setFeedback({
        variant: 'success',
        titulo: 'Documento enviado',
        mensagem: `${arquivo.name} foi enviado com sucesso e aguarda validação da Coordenação.`,
      });
      return true;
    } catch (erro) {
      const mensagem =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível enviar o documento PDF. Tente novamente.';
      setFeedback({
        variant: 'danger',
        titulo: 'Erro no envio do documento',
        mensagem,
      });
      return false;
    } finally {
      setEnviandoDocumento(false);
    }
  }

  async function lidarDownloadDocumento(idArquivo: string, tituloArquivo: string): Promise<void> {
    setBaixandoDocumentoId(idArquivo);
    setFeedback(null);
    try {
      if (isSimulatedDev) {
        const conteudoSimulado = new Blob(
          [`%PDF-1.4\n% Documento simulado em DEV: ${tituloArquivo}\n%%EOF\n`],
          { type: 'application/pdf' },
        );
        downloadBlobFile(conteudoSimulado, tituloArquivo || 'documento.pdf');
        setFeedback({
          variant: 'info',
          titulo: 'Download simulado (DEV)',
          mensagem: `O arquivo ${tituloArquivo} foi gerado localmente para pré-visualização.`,
        });
        return;
      }

      const nomeFinal = await baixarDocumentoColaboradorApi(idArquivo, tituloArquivo);
      setFeedback({
        variant: 'success',
        titulo: 'Download concluído',
        mensagem: `O arquivo ${nomeFinal} foi baixado via conexão autenticada.`,
      });
    } catch (erro) {
      const mensagem =
        erro instanceof ApiError
          ? erro.message
          : 'Não foi possível baixar o documento selecionado.';
      setFeedback({
        variant: 'danger',
        titulo: 'Falha no download',
        mensagem,
      });
    } finally {
      setBaixandoDocumentoId(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Meus Documentos Obrigatórios</CardTitle>
          <CardDescription>
            Envie ou atualize sua Carteira do CRP e o Termo de Adesão ao Voluntariado em formato PDF
            (até 10 MB). A validação documental é realizada pela Coordenação.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {feedback && (
          <Alert variant={feedback.variant} title={feedback.titulo}>
            {feedback.mensagem}
          </Alert>
        )}

        {carregando ? (
          <p className="text-sm text-text-muted">Carregando seus documentos...</p>
        ) : (
          <SecaoDocumentosColaborador
            chaveContexto={user?.id ?? 'voluntario'}
            documentos={documentos}
            permissoes={permissoes}
            enviandoDocumento={enviandoDocumento}
            baixandoDocumentoId={baixandoDocumentoId}
            validandoDocumentoId={null}
            aoEnviarDocumento={lidarEnvioDocumento}
            aoBaixarDocumento={lidarDownloadDocumento}
            aoAlterarValidacao={async () => {}}
          />
        )}
      </CardContent>
    </Card>
  );
}
