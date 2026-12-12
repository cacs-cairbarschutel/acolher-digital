import {
  CalendarBlank,
  CheckCircle,
  FolderOpen,
  IdentificationCard,
  Prohibit,
  UserCheck,
} from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { Button } from '../../../shared/components/ui/Button';
import { Drawer } from '../../../shared/components/ui/Drawer';
import { DetailField, SectionHeading } from '../../../shared/components/ui/SectionHeading';
import { Tabs, type TabItem } from '../../../shared/components/ui/Tabs';
import type {
  AcaoAlteracaoStatusColaborador,
  ColaboradorDTO,
  PermissoesColaboradorUI,
  TipoDocumentoColaborador,
} from '../types/colaborador';
import {
  ROTULO_MODALIDADE_ATENDIMENTO,
  contarPendenciasDocumentais,
} from '../utils/colaboradores';
import {
  BadgeModalidadeAtendimento,
  BadgeStatusColaborador,
} from './BadgesColaborador';
import { GradeDisponibilidadeSemanal } from './GradeDisponibilidadeSemanal';
import { SecaoDocumentosColaborador } from './SecaoDocumentosColaborador';

export interface DrawerDetalhesColaboradorProps {
  colaborador: ColaboradorDTO | null;
  permissoes: PermissoesColaboradorUI;
  enviandoDocumento: boolean;
  baixandoDocumentoId: string | null;
  validandoDocumentoId: string | null;
  aoFechar: () => void;
  aoSolicitarAlteracaoStatus: (acao: AcaoAlteracaoStatusColaborador) => void;
  aoEnviarDocumento: (
    idColaborador: string,
    tipoArquivo: TipoDocumentoColaborador,
    arquivo: File,
    statusDocumento?: 'ASSINADO' | 'VIGENTE',
  ) => Promise<boolean>;
  aoBaixarDocumento: (idArquivo: string, tituloArquivo: string) => Promise<void>;
  aoAlterarValidacaoDocumento: (
    idColaborador: string,
    idArquivo: string,
    validado: boolean,
  ) => Promise<void>;
}

function formatarEnderecoCompleto(colaborador: ColaboradorDTO): string {
  const end = colaborador.endereco;
  if (!end) return 'Não informado';
  const partes = [
    end.logradouro,
    end.numero ? `nº ${end.numero}` : '',
    end.complemento,
    end.bairro,
    end.cidade && end.estado ? `${end.cidade}/${end.estado}` : end.cidade,
    end.cep ? `CEP ${end.cep}` : '',
  ].filter(Boolean);
  return partes.length > 0 ? partes.join(', ') : 'Não informado';
}

export function DrawerDetalhesColaborador({
  colaborador,
  permissoes,
  enviandoDocumento,
  baixandoDocumentoId,
  validandoDocumentoId,
  aoFechar,
  aoSolicitarAlteracaoStatus,
  aoEnviarDocumento,
  aoBaixarDocumento,
  aoAlterarValidacaoDocumento,
}: DrawerDetalhesColaboradorProps) {
  const [abaAtiva, definirAbaAtiva] = useState<string>('dados');
  const idColaborador = colaborador?.id ?? null;

  useEffect(() => {
    if (!idColaborador) return;
    definirAbaAtiva('dados');
  }, [idColaborador]);

  if (!colaborador) {
    return null;
  }

  const pendenciasDocs = contarPendenciasDocumentais(colaborador.documentos);

  const abas: TabItem[] = [
    {
      id: 'dados',
      label: 'Dados cadastrais',
      icon: <IdentificationCard size={16} />,
      content: (
        <div className="space-y-5">
          <section className="space-y-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
            <SectionHeading>Identificação e contato</SectionHeading>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailField label="Nome completo" value={colaborador.nomeCompleto} fullWidth />
              <DetailField
                label="Registro CRP"
                value={colaborador.numCrp || 'Aguardando emissão'}
                tabular
              />
              <DetailField label="CPF" value={colaborador.cpf || '—'} tabular />
              <DetailField label="RG" value={colaborador.rg || 'Não informado'} tabular />
              <DetailField
                label="Data de nascimento"
                value={colaborador.dataNascimento || '—'}
                tabular
              />
              <DetailField label="Telefone (WhatsApp)" value={colaborador.telefone || '—'} tabular />
              <DetailField label="E-mail" value={colaborador.email || '—'} />
              <DetailField
                label="Data de inscrição"
                value={colaborador.dataCadastro || '—'}
                tabular
              />
              <DetailField
                label="Rede social / perfil profissional"
                value={colaborador.redeSocial || 'Não informado'}
              />
              <DetailField
                label="Endereço"
                value={formatarEnderecoCompleto(colaborador)}
                fullWidth
              />
            </dl>
          </section>

          <section className="space-y-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4">
            <SectionHeading>Perfil clínico e atuação voluntária</SectionHeading>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailField
                label="Modalidade de atendimento"
                value={ROTULO_MODALIDADE_ATENDIMENTO[colaborador.modalidadeAtendimento]}
              />
              <DetailField
                label="Limite de sessões por semana"
                value={`${colaborador.vagasOcupadas}/${colaborador.limiteSessoesSemana} vagas ocupadas`}
                tabular
              />
              <DetailField
                label="Especialidade"
                value={colaborador.especialidade || 'Não informada'}
                fullWidth
              />
              <DetailField
                label="Público-alvo preferencial"
                value={colaborador.publicoAlvoPreferencial || 'Não informado'}
                fullWidth
              />
              <DetailField
                label="Experiência anterior"
                value={colaborador.experienciaAnterior || 'Não informada'}
                fullWidth
              />
              <DetailField
                label="Proposta de atendimento"
                value={colaborador.propostaAtendimento || 'Não informada'}
                fullWidth
              />
            </dl>
          </section>
        </div>
      ),
    },
    {
      id: 'disponibilidade',
      label: 'Disponibilidade',
      icon: <CalendarBlank size={16} />,
      content: (
        <GradeDisponibilidadeSemanal
          disponibilidades={colaborador.disponibilidades}
          limiteSessoesSemana={colaborador.limiteSessoesSemana}
          vagasOcupadas={colaborador.vagasOcupadas}
        />
      ),
    },
    {
      id: 'documentos',
      label: pendenciasDocs.pendente
        ? `Documentos (${pendenciasDocs.obrigatoriosValidados}/${pendenciasDocs.totalObrigatorios})`
        : 'Documentos',
      icon: <FolderOpen size={16} />,
      content: (
        <SecaoDocumentosColaborador
          chaveContexto={colaborador.id}
          documentos={colaborador.documentos}
          permissoes={permissoes}
          enviandoDocumento={enviandoDocumento}
          baixandoDocumentoId={baixandoDocumentoId}
          validandoDocumentoId={validandoDocumentoId}
          aoEnviarDocumento={(tipoArquivo, arquivo, statusDocumento) =>
            aoEnviarDocumento(colaborador.id, tipoArquivo, arquivo, statusDocumento)
          }
          aoBaixarDocumento={aoBaixarDocumento}
          aoAlterarValidacao={(idArquivo, validado) =>
            aoAlterarValidacaoDocumento(colaborador.id, idArquivo, validado)
          }
        />
      ),
    },
  ];

  return (
    <Drawer
      open={Boolean(colaborador)}
      onClose={aoFechar}
      size="lg"
      title="Detalhes do psicólogo voluntário"
      description={
        <div className="flex flex-col gap-1 tabular-nums">
          <span className="font-semibold text-text-primary">{colaborador.nomeCompleto}</span>
          <span>
            {colaborador.numCrp || 'CRP em emissão'} • {colaborador.email}
          </span>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <BadgeStatusColaborador status={colaborador.statusColaborador} />
            <BadgeModalidadeAtendimento modalidade={colaborador.modalidadeAtendimento} />
          </div>
        </div>
      }
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {permissoes.podeGerenciarStatus &&
              colaborador.statusColaborador === 'PENDENTE_APROVACAO' && (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<CheckCircle size={16} />}
                    onClick={() => aoSolicitarAlteracaoStatus('APROVAR')}
                  >
                    Aprovar cadastro
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    leftIcon={<Prohibit size={16} />}
                    onClick={() => aoSolicitarAlteracaoStatus('INATIVAR')}
                  >
                    Inativar
                  </Button>
                </>
              )}

            {permissoes.podeGerenciarStatus && colaborador.statusColaborador === 'ATIVO' && (
              <Button
                variant="destructive"
                size="sm"
                leftIcon={<Prohibit size={16} />}
                onClick={() => aoSolicitarAlteracaoStatus('INATIVAR')}
              >
                Inativar / Desligar
              </Button>
            )}

            {permissoes.podeGerenciarStatus && colaborador.statusColaborador === 'INATIVO' && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<UserCheck size={16} />}
                onClick={() => aoSolicitarAlteracaoStatus('ATIVAR')}
              >
                Reativar voluntário
              </Button>
            )}
          </div>

          <Button variant="secondary" onClick={aoFechar}>
            Fechar
          </Button>
        </div>
      }
    >
      <Tabs
        ariaLabel="Seções de detalhes do psicólogo voluntário"
        value={abaAtiva}
        onChange={definirAbaAtiva}
        items={abas}
      />
    </Drawer>
  );
}
