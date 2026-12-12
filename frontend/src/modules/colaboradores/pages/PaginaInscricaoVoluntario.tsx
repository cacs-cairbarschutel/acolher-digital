import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle,
  HandHeart,
} from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import { LayoutPaginaPublica } from '../../../shared/components/layout/LayoutPaginaPublica';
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
import { IndicadorEtapas } from '../../../shared/components/ui/IndicadorEtapas';
import {
  EtapaDisponibilidadeLgpdVoluntario,
  EtapaEnderecoVoluntario,
  EtapaIdentificacaoVoluntario,
  EtapaPerfilProfissionalVoluntario,
} from '../components/EtapasInscricaoVoluntario';
import { useInscricaoVoluntario } from '../hooks/useInscricaoVoluntario';
import type { EtapaInscricaoVoluntario } from '../types/colaborador';
import { possuiErrosInscricao } from '../utils/validacaoInscricaoVoluntario';

const ETAPAS_INSCRICAO: ReadonlyArray<{
  numero: EtapaInscricaoVoluntario;
  titulo: string;
  subtitulo: string;
}> = [
  { numero: 1, titulo: 'Identificação', subtitulo: 'Dados e contato' },
  { numero: 2, titulo: 'Endereço', subtitulo: 'Localização' },
  { numero: 3, titulo: 'Perfil clínico', subtitulo: 'CRP e atuação' },
  { numero: 4, titulo: 'Horários e LGPD', subtitulo: 'Agenda e aceite' },
];

export function PaginaInscricaoVoluntario() {
  const {
    etapa,
    formulario,
    erros,
    alertaErro,
    enviando,
    inscricaoConcluida,
    nomeConfirmado,
    alterarCampo,
    preencherEnderecoPorCep,
    avancarEtapa,
    voltarEtapa,
    irParaEtapaAnterior,
    submeterInscricao,
    iniciarNovaInscricao,
  } = useInscricaoVoluntario();

  const possuiErrosNaEtapa = possuiErrosInscricao(erros);

  return (
    <LayoutPaginaPublica
      rotuloAreaPrincipal="Formulário público de inscrição de psicólogos voluntários"
      titulo="Inscrição de Psicólogo Voluntário"
      subtitulo="AcolherDigital • Complexo Assistencial Cairbar Schutel (CACS)"
      larguraMaxima="xl"
      linksRodape={[
        { destino: '/inscricao-acolhimento', rotulo: 'Inscrição de acolhimento (paciente)' },
        { destino: '/login', rotulo: 'Acesso da equipe' },
      ]}
    >
      <Card>
            <CardHeader>
              <div>
                <CardTitle>
                  {inscricaoConcluida
                    ? 'Inscrição recebida com sucesso'
                    : 'Cadastro de voluntariado clínico'}
                </CardTitle>
                <CardDescription>
                  {inscricaoConcluida
                    ? 'Agradecemos a sua disponibilidade em contribuir com o acolhimento psicológico voluntário no CACS.'
                    : 'Preencha as 4 etapas abaixo para enviar sua candidatura à Coordenação do programa de psicoterapia breve.'}
                </CardDescription>
              </div>
              {inscricaoConcluida ? (
                <Badge variant="success" icon={<CheckCircle size={14} weight="fill" />}>
                  Inscrição enviada
                </Badge>
              ) : (
                <Badge variant="institutional" icon={<HandHeart size={14} />}>
                  Etapa {etapa} de 4
                </Badge>
              )}
            </CardHeader>

            <CardContent>
              {inscricaoConcluida ? (
                <div className="space-y-5">
                  <Alert variant="success" title="Cadastro registrado para análise">
                    <p>
                      {inscricaoConcluida.mensagem ??
                        `Olá, ${nomeConfirmado || 'profissional'}. Sua inscrição como psicólogo(a) voluntário(a) foi recebida e encaminhada para avaliação da Coordenação do CACS.`}
                    </p>
                    {inscricaoConcluida.protocolo && (
                      <p className="mt-2 text-xs font-semibold tabular-nums">
                        Protocolo de referência: {inscricaoConcluida.protocolo}
                      </p>
                    )}
                  </Alert>

                  <section
                    aria-label="Próximos passos da análise pela Coordenação"
                    className="space-y-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4"
                  >
                    <h2 className="text-sm font-semibold text-text-primary">
                      Próximos passos da análise pela Coordenação
                    </h2>
                    <ol className="space-y-2.5 text-sm text-text-secondary">
                      <li className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-blue-interactive text-xs font-semibold text-text-on-brand tabular-nums">
                          1
                        </span>
                        <span>
                          <strong className="text-text-primary">Análise cadastral e de horários:</strong>{' '}
                          A Coordenação Administrativa e a Coordenação Técnica revisarão seu perfil
                          profissional, especialidade e grade de disponibilidade semanal.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-blue-interactive text-xs font-semibold text-text-on-brand tabular-nums">
                          2
                        </span>
                        <span>
                          <strong className="text-text-primary">Conferência documental:</strong>{' '}
                          Nossa equipe entrará em contato pelo e-mail ou WhatsApp informado para
                          orientar o envio da Carteira do CRP e do Termo de Adesão ao voluntariado.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-blue-interactive text-xs font-semibold text-text-on-brand tabular-nums">
                          3
                        </span>
                        <span>
                          <strong className="text-text-primary">Aprovação e liberação de acesso:</strong>{' '}
                          Após a validação, seu cadastro será ativado e você receberá as instruções
                          para definir sua senha de acesso ao AcolherDigital.
                        </span>
                      </li>
                    </ol>
                  </section>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <Button type="button" variant="secondary" onClick={iniciarNovaInscricao}>
                      Realizar nova inscrição
                    </Button>

                    <Link to="/login" className={getButtonClasses({ variant: 'primary' })}>
                      <span>Ir para o acesso da equipe</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={submeterInscricao} className="space-y-5" noValidate>
                  <IndicadorEtapas
                    etapas={ETAPAS_INSCRICAO}
                    etapaAtual={etapa}
                    ariaLabel="Etapas da inscrição de voluntário"
                    desabilitado={enviando}
                    aoSelecionarEtapaAnterior={irParaEtapaAnterior}
                  />

                  {alertaErro && (
                    <Alert variant={alertaErro.variante} title={alertaErro.titulo}>
                      {alertaErro.mensagem}
                    </Alert>
                  )}

                  {possuiErrosNaEtapa && !alertaErro && (
                    <Alert variant="danger" title="Revise os campos destacados">
                      Corrija as informações pendentes nesta etapa antes de avançar.
                    </Alert>
                  )}

                  {etapa === 1 && (
                    <EtapaIdentificacaoVoluntario
                      formulario={formulario}
                      erros={erros}
                      desabilitado={enviando}
                      aoAlterarCampo={alterarCampo}
                    />
                  )}

                  {etapa === 2 && (
                    <EtapaEnderecoVoluntario
                      formulario={formulario}
                      erros={erros}
                      desabilitado={enviando}
                      aoAlterarCampo={alterarCampo}
                      aoPreencherEnderecoPorCep={preencherEnderecoPorCep}
                    />
                  )}

                  {etapa === 3 && (
                    <EtapaPerfilProfissionalVoluntario
                      formulario={formulario}
                      erros={erros}
                      desabilitado={enviando}
                      aoAlterarCampo={alterarCampo}
                    />
                  )}

                  {etapa === 4 && (
                    <EtapaDisponibilidadeLgpdVoluntario
                      formulario={formulario}
                      erros={erros}
                      desabilitado={enviando}
                      aoAlterarCampo={alterarCampo}
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default pt-4">
                    <div>
                      {etapa > 1 ? (
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={enviando}
                          leftIcon={<ArrowLeft size={16} />}
                          onClick={voltarEtapa}
                        >
                          Etapa anterior
                        </Button>
                      ) : (
                        <Link to="/login" className={getButtonClasses({ variant: 'ghost' })}>
                          <ArrowLeft size={16} aria-hidden="true" />
                          <span>Voltar ao login</span>
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {etapa < 4 ? (
                        <Button
                          type="button"
                          variant="primary"
                          rightIcon={<ArrowRight size={16} />}
                          onClick={avancarEtapa}
                        >
                          Próxima etapa
                        </Button>
                      ) : (
                        <Button
                          type="submit"
                          variant="primary"
                          loading={enviando}
                          loadingLabel="Enviando inscrição..."
                          leftIcon={<Check size={16} />}
                        >
                          Enviar inscrição
                        </Button>
                      )}
                    </div>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
    </LayoutPaginaPublica>
  );
}
