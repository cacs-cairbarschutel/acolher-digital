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
  EtapaAcolhimentoPaciente,
  EtapaDadosPessoaisPaciente,
  EtapaDisponibilidadeLgpdPaciente,
  EtapaEnderecoPaciente,
} from '../components/EtapasInscricaoPaciente';
import { useInscricaoPaciente } from '../hooks/useInscricaoPaciente';
import type { EtapaInscricaoPaciente } from '../types/inscricaoPaciente';
import { possuiErrosInscricaoPaciente } from '../utils/validacaoInscricaoPaciente';

const ETAPAS_PACIENTE: ReadonlyArray<{
  numero: EtapaInscricaoPaciente;
  titulo: string;
  subtitulo: string;
}> = [
  { numero: 1, titulo: 'Dados pessoais', subtitulo: 'Identificação e contato' },
  { numero: 2, titulo: 'Endereço', subtitulo: 'Onde você mora' },
  { numero: 3, titulo: 'Acolhimento', subtitulo: 'O que você sente' },
  { numero: 4, titulo: 'Horários e aceite', subtitulo: 'Agenda e LGPD' },
];

export function PaginaInscricaoPaciente() {
  const {
    etapa,
    formulario,
    erros,
    alertaErro,
    enviando,
    idadeCalculada,
    ehMenorDeIdade,
    inscricaoConcluida,
    resumoConfirmacao,
    alterarCampo,
    preencherEnderecoPorCep,
    avancarEtapa,
    voltarEtapa,
    irParaEtapaAnterior,
    submeterInscricao,
    iniciarNovaInscricao,
  } = useInscricaoPaciente();

  const possuiErrosNaEtapa = possuiErrosInscricaoPaciente(erros);

  return (
    <LayoutPaginaPublica
      rotuloAreaPrincipal="Formulário público de inscrição para acolhimento psicológico"
      titulo="Inscrição para Acolhimento Psicológico"
      subtitulo="AcolherDigital • Complexo Assistencial Cairbar Schutel (CACS)"
      larguraMaxima="xl"
      linksRodape={[
        { destino: '/inscricao-voluntario', rotulo: 'Quero ser psicólogo voluntário' },
        { destino: '/login', rotulo: 'Acesso da equipe' },
      ]}
    >
      <Card>
            <CardHeader>
              <div>
                <CardTitle>
                  {inscricaoConcluida
                    ? 'Inscrição recebida com carinho'
                    : 'Solicitação de acolhimento gratuito'}
                </CardTitle>
                <CardDescription>
                  {inscricaoConcluida
                    ? 'Seu pedido já está registrado na nossa fila de acolhimento psicológico.'
                    : 'Preencha as 4 etapas abaixo com calma. Suas informações são tratadas com cuidado e sigilo profissional.'}
                </CardDescription>
              </div>
              {inscricaoConcluida ? (
                <Badge variant="success" icon={<CheckCircle size={14} weight="fill" />}>
                  Inscrição concluída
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
                  <Alert variant="success" title="Recebemos sua inscrição com sucesso">
                    <p>
                      {inscricaoConcluida.mensagem ??
                        `Obrigado por confiar no CACS, ${resumoConfirmacao?.nome || 'você'}. Sua inscrição para acolhimento psicológico voluntário foi registrada em nossa fila de espera.`}
                    </p>
                    {(inscricaoConcluida.protocolo || inscricaoConcluida.codigoProntuario) && (
                      <p className="mt-2 text-xs font-semibold tabular-nums">
                        Número de acompanhamento:{' '}
                        {inscricaoConcluida.protocolo ?? inscricaoConcluida.codigoProntuario}
                      </p>
                    )}
                  </Alert>

                  <section
                    aria-label="Como funcionam os próximos passos"
                    className="space-y-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary p-4"
                  >
                    <h2 className="text-sm font-semibold text-text-primary">
                      O que acontece a partir de agora
                    </h2>
                    <ol className="space-y-2.5 text-sm text-text-secondary">
                      <li className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-blue-interactive text-xs font-semibold text-text-on-brand tabular-nums">
                          1
                        </span>
                        <span>
                          <strong className="text-text-primary">Avaliação pela equipe do CACS:</strong>{' '}
                          Nossa coordenação de acolhimento analisará sua solicitação e cruzará seus
                          horários com a disponibilidade dos psicólogos voluntários.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-blue-interactive text-xs font-semibold text-text-on-brand tabular-nums">
                          2
                        </span>
                        <span>
                          <strong className="text-text-primary">Contato pelo WhatsApp ou telefone:</strong>{' '}
                          Assim que surgir uma vaga compatível, entraremos em contato pelo número
                          informado para confirmar o dia e horário das sessões.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-blue-interactive text-xs font-semibold text-text-on-brand tabular-nums">
                          3
                        </span>
                        <span>
                          <strong className="text-text-primary">Termo de Consentimento e início do ciclo:</strong>{' '}
                          {resumoConfirmacao?.menorDeIdade
                            ? 'Antes da primeira sessão presencial, o responsável legal assinará o Termo de Consentimento para iniciar o acompanhamento de até 12 sessões.'
                            : 'Antes do início das sessões, nossa equipe orientará a assinatura do Termo de Consentimento para começar o ciclo de psicoterapia breve (12 sessões).'}
                        </span>
                      </li>
                    </ol>
                  </section>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <Button type="button" variant="secondary" onClick={iniciarNovaInscricao}>
                      Fazer outra inscrição
                    </Button>

                    <Link to="/login" className={getButtonClasses({ variant: 'primary' })}>
                      <span>Acesso da equipe CACS</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={submeterInscricao} className="space-y-5" noValidate>
                  <IndicadorEtapas
                    etapas={ETAPAS_PACIENTE}
                    etapaAtual={etapa}
                    ariaLabel="Etapas da inscrição para acolhimento"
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
                      Verifique as informações marcadas abaixo antes de seguir para a próxima
                      etapa.
                    </Alert>
                  )}

                  {etapa === 1 && (
                    <EtapaDadosPessoaisPaciente
                      formulario={formulario}
                      erros={erros}
                      idadeCalculada={idadeCalculada}
                      ehMenorDeIdade={ehMenorDeIdade}
                      desabilitado={enviando}
                      aoAlterarCampo={alterarCampo}
                    />
                  )}

                  {etapa === 2 && (
                    <EtapaEnderecoPaciente
                      formulario={formulario}
                      erros={erros}
                      idadeCalculada={idadeCalculada}
                      ehMenorDeIdade={ehMenorDeIdade}
                      desabilitado={enviando}
                      aoAlterarCampo={alterarCampo}
                      aoPreencherEnderecoPorCep={preencherEnderecoPorCep}
                    />
                  )}

                  {etapa === 3 && (
                    <EtapaAcolhimentoPaciente
                      formulario={formulario}
                      erros={erros}
                      idadeCalculada={idadeCalculada}
                      ehMenorDeIdade={ehMenorDeIdade}
                      desabilitado={enviando}
                      aoAlterarCampo={alterarCampo}
                    />
                  )}

                  {etapa === 4 && (
                    <EtapaDisponibilidadeLgpdPaciente
                      formulario={formulario}
                      erros={erros}
                      idadeCalculada={idadeCalculada}
                      ehMenorDeIdade={ehMenorDeIdade}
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
                          <span>Acesso da equipe</span>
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
