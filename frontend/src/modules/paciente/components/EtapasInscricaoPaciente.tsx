import { ShieldCheck } from '@phosphor-icons/react';
import {
  ESCOLARIDADE_OPTIONS,
  ESTADO_CIVIL_OPTIONS,
  SEXO_OPTIONS,
} from '../../../config/cadastros';
import { Alert } from '../../../shared/components/ui/Alert';
import { CampoUploadPdf } from '../../../shared/components/ui/CampoUploadPdf';
import {
  CamposEnderecoCep,
  type DadosEnderecoFormulario,
} from '../../../shared/components/ui/CamposEnderecoCep';
import { EditorDisponibilidadeSemanal } from '../../../shared/components/ui/EditorDisponibilidadeSemanal';
import { Input } from '../../../shared/components/ui/Input';
import { SectionHeading } from '../../../shared/components/ui/SectionHeading';
import { Select } from '../../../shared/components/ui/Select';
import { Textarea } from '../../../shared/components/ui/Textarea';
import { cn } from '../../../shared/utils/cn';
import { formatBirthDateMask } from '../../../shared/utils/date';
import { formatCpfMask, formatPhoneMask } from '../../../shared/utils/document';
import type {
  ErrosInscricaoPaciente,
  FormularioInscricaoPaciente,
  PreferenciaModalidadePaciente,
} from '../types/inscricaoPaciente';

export interface PropriedadesEtapaPaciente {
  formulario: FormularioInscricaoPaciente;
  erros: ErrosInscricaoPaciente;
  idadeCalculada: number | null;
  ehMenorDeIdade: boolean;
  desabilitado: boolean;
  aoAlterarCampo: <K extends keyof FormularioInscricaoPaciente>(
    campo: K,
    valor: FormularioInscricaoPaciente[K],
  ) => void;
  aoPreencherEnderecoPorCep?: (parcial: Partial<DadosEnderecoFormulario>) => void;
}

const OPCOES_SIM_NAO = [
  { value: 'false', label: 'Não' },
  { value: 'true', label: 'Sim' },
] as const;

const OPCOES_PREFERENCIA_MODALIDADE = [
  { value: 'PRESENCIAL', label: 'Presencial — no espaço do CACS' },
  { value: 'ONLINE', label: 'Online — por chamada de vídeo' },
  { value: 'INDIFERENTE', label: 'Indiferente — presencial ou online' },
] as const;

export function EtapaDadosPessoaisPaciente({
  formulario,
  erros,
  idadeCalculada,
  ehMenorDeIdade,
  desabilitado,
  aoAlterarCampo,
}: PropriedadesEtapaPaciente) {
  const textoIdade =
    idadeCalculada !== null
      ? `Idade calculada: ${idadeCalculada} ${idadeCalculada === 1 ? 'ano' : 'anos'}.`
      : 'Formato: DD/MM/AAAA.';

  return (
    <div className="space-y-4">
      <SectionHeading>Seus dados pessoais e contato</SectionHeading>

      <Input
        id="paciente-nome-completo"
        label="Nome completo"
        name="nomeCompleto"
        autoComplete="name"
        placeholder="Digite seu nome completo"
        value={formulario.nomeCompleto}
        error={erros.nomeCompleto}
        disabled={desabilitado}
        required
        onChange={(evento) => aoAlterarCampo('nomeCompleto', evento.target.value)}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          id="paciente-cpf"
          label="CPF"
          name="cpf"
          inputMode="numeric"
          placeholder="000.000.000-00"
          value={formulario.cpf}
          error={erros.cpf}
          disabled={desabilitado}
          className="tabular-nums"
          required
          onChange={(evento) => aoAlterarCampo('cpf', formatCpfMask(evento.target.value))}
        />

        <Input
          id="paciente-rg"
          label="RG"
          name="rg"
          placeholder="00.000.000-0 (opcional)"
          value={formulario.rg}
          disabled={desabilitado}
          className="tabular-nums"
          onChange={(evento) => aoAlterarCampo('rg', evento.target.value)}
        />

        <Input
          id="paciente-data-nascimento"
          label="Data de nascimento"
          name="dataNascimento"
          inputMode="numeric"
          placeholder="DD/MM/AAAA"
          helperText={textoIdade}
          value={formulario.dataNascimento}
          error={erros.dataNascimento}
          disabled={desabilitado}
          className="tabular-nums"
          required
          onChange={(evento) =>
            aoAlterarCampo('dataNascimento', formatBirthDateMask(evento.target.value))
          }
        />
      </div>

      {/* Regra crítica de menoridade (<= 15 anos — RF-04 / RN-06 / RN-13) */}
      {ehMenorDeIdade && (
        <section
          aria-label="Dados do responsável legal"
          className="space-y-3.5 rounded-[var(--radius-card)] border border-info-border bg-info-bg/35 p-4"
        >
          <Alert variant="info" title="Identificação do responsável legal necessária">
            Para crianças e adolescentes com até 15 anos, precisamos dos dados de um responsável
            legal para o contato da nossa equipe e assinatura do termo de consentimento. O
            acolhimento para essa faixa etária acontece presencialmente no CACS.
          </Alert>

          <Input
            id="paciente-responsavel-nome"
            label="Nome completo do responsável legal"
            name="nomeResponsavelLegal"
            placeholder="Nome completo de quem responde legalmente"
            value={formulario.nomeResponsavelLegal}
            error={erros.nomeResponsavelLegal}
            disabled={desabilitado}
            required
            onChange={(evento) => aoAlterarCampo('nomeResponsavelLegal', evento.target.value)}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="paciente-responsavel-cpf"
              label="CPF do responsável legal"
              name="cpfResponsavelLegal"
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={formulario.cpfResponsavelLegal}
              error={erros.cpfResponsavelLegal}
              disabled={desabilitado}
              className="tabular-nums"
              required
              onChange={(evento) =>
                aoAlterarCampo('cpfResponsavelLegal', formatCpfMask(evento.target.value))
              }
            />

            <Input
              id="paciente-responsavel-contato"
              label="Telefone / WhatsApp do responsável legal"
              name="contatoResponsavelLegal"
              type="tel"
              inputMode="numeric"
              placeholder="(16) 99999-0000"
              value={formulario.contatoResponsavelLegal}
              error={erros.contatoResponsavelLegal}
              disabled={desabilitado}
              className="tabular-nums"
              required
              onChange={(evento) =>
                aoAlterarCampo('contatoResponsavelLegal', formatPhoneMask(evento.target.value))
              }
            />
          </div>

          <CampoUploadPdf
            id="paciente-responsavel-documento"
            rotulo="Documento de Identificação do Representante Legal (PDF)"
            descricaoAjuda="Anexe em PDF o RG/CNH do responsável legal ou o termo de guarda/tutela (máx. 10 MB)."
            arquivo={formulario.documentoResponsavelLegal}
            erro={erros.documentoResponsavelLegal}
            obrigatorio
            desabilitado={desabilitado}
            aoAlterarArquivo={(arquivo) => aoAlterarCampo('documentoResponsavelLegal', arquivo)}
          />
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          id="paciente-sexo"
          label="Sexo"
          name="sexo"
          placeholder="Selecione..."
          options={SEXO_OPTIONS}
          value={formulario.sexo}
          error={erros.sexo}
          disabled={desabilitado}
          required
          onChange={(evento) => aoAlterarCampo('sexo', evento.target.value)}
        />

        <Select
          id="paciente-estado-civil"
          label="Estado civil"
          name="estadoCivil"
          placeholder="Selecione (opcional)"
          options={ESTADO_CIVIL_OPTIONS}
          value={formulario.estadoCivil}
          disabled={desabilitado}
          onChange={(evento) => aoAlterarCampo('estadoCivil', evento.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="paciente-profissao"
          label="Profissão ou ocupação"
          name="profissao"
          placeholder="Ex.: Estudante, auxiliar administrativo (opcional)"
          value={formulario.profissao}
          disabled={desabilitado}
          onChange={(evento) => aoAlterarCampo('profissao', evento.target.value)}
        />

        <Select
          id="paciente-escolaridade"
          label="Escolaridade"
          name="escolaridade"
          placeholder="Selecione (opcional)"
          options={ESCOLARIDADE_OPTIONS}
          value={formulario.escolaridade}
          disabled={desabilitado}
          onChange={(evento) => aoAlterarCampo('escolaridade', evento.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="paciente-telefone"
          label="Telefone / WhatsApp para contato"
          name="telefone"
          type="tel"
          autoComplete="tel"
          inputMode="numeric"
          placeholder="(16) 99999-0000"
          value={formulario.telefone}
          error={erros.telefone}
          disabled={desabilitado}
          className="tabular-nums"
          required
          onChange={(evento) => aoAlterarCampo('telefone', formatPhoneMask(evento.target.value))}
        />

        <Input
          id="paciente-email"
          label="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nome@dominio.com.br"
          helperText="Utilizado para notificações de agendamento e envio de documentos para assinatura."
          value={formulario.email}
          error={erros.email}
          disabled={desabilitado}
          required
          onChange={(evento) => aoAlterarCampo('email', evento.target.value)}
        />
      </div>

      <fieldset className="space-y-3 rounded-[var(--radius-card)] border border-border-default bg-surface-secondary/50 p-4">
        <legend className="px-1 text-sm font-semibold text-text-primary">
          Contato de emergência
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="paciente-contato-emergencia-nome"
            label="Nome e parentesco"
            name="nomeParentescoContatoEmergencia"
            placeholder="Ex.: Maria Silva — Mãe"
            helperText="Informe o nome completo da pessoa de referência e o grau de parentesco."
            value={formulario.nomeParentescoContatoEmergencia}
            error={erros.nomeParentescoContatoEmergencia}
            disabled={desabilitado}
            required
            onChange={(evento) =>
              aoAlterarCampo('nomeParentescoContatoEmergencia', evento.target.value)
            }
          />

          <Input
            id="paciente-contato-emergencia-telefone"
            label="Telefone do contato de emergência"
            name="telefoneContatoEmergencia"
            type="tel"
            inputMode="numeric"
            placeholder="(16) 99888-7766"
            helperText="Telefone ou WhatsApp com DDD da pessoa de confiança."
            value={formulario.telefoneContatoEmergencia}
            error={erros.telefoneContatoEmergencia}
            disabled={desabilitado}
            className="tabular-nums"
            required
            onChange={(evento) =>
              aoAlterarCampo('telefoneContatoEmergencia', formatPhoneMask(evento.target.value))
            }
          />
        </div>
      </fieldset>

      <Input
        id="paciente-limitacao"
        label="Possui alguma limitação ou necessidade de acessibilidade? (opcional)"
        name="limitacao"
        placeholder="Ex.: Mobilidade reduzida, deficiência auditiva ou visual, nenhuma"
        value={formulario.limitacao}
        disabled={desabilitado}
        onChange={(evento) => aoAlterarCampo('limitacao', evento.target.value)}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          id="paciente-programa-social"
          label="Participa de algum programa social? (Ex.: CRAS, CREAS, Bolsa Família)"
          name="participaProgramaSocial"
          options={OPCOES_SIM_NAO}
          value={String(formulario.participaProgramaSocial)}
          disabled={desabilitado}
          onChange={(evento) => {
            const participa = evento.target.value === 'true';
            aoAlterarCampo('participaProgramaSocial', participa);
            if (!participa) {
              aoAlterarCampo('qualProgramaSocial', '');
            }
          }}
        />

        {formulario.participaProgramaSocial && (
          <Input
            id="paciente-qual-programa-social"
            label="Qual programa social?"
            name="qualProgramaSocial"
            placeholder="Ex.: Bolsa Família, CRAS, CREAS, BPC"
            value={formulario.qualProgramaSocial}
            error={erros.qualProgramaSocial}
            disabled={desabilitado}
            required
            onChange={(evento) => aoAlterarCampo('qualProgramaSocial', evento.target.value)}
          />
        )}
      </div>
    </div>
  );
}

export function EtapaEnderecoPaciente({
  formulario,
  erros,
  desabilitado,
  aoAlterarCampo,
  aoPreencherEnderecoPorCep,
}: PropriedadesEtapaPaciente) {
  return (
    <CamposEnderecoCep
      prefixoId="paciente"
      tituloSecao="Endereço residencial"
      valores={{
        cep: formulario.cep,
        rua: formulario.rua,
        numero: formulario.numero,
        complemento: formulario.complemento,
        bairro: formulario.bairro,
        cidade: formulario.cidade,
        estado: formulario.estado,
        pais: formulario.pais,
      }}
      erros={{
        cep: erros.cep,
        rua: erros.rua,
        numero: erros.numero,
        bairro: erros.bairro,
        cidade: erros.cidade,
        estado: erros.estado,
        pais: erros.pais,
      }}
      desabilitado={desabilitado}
      placeholderBairro="Ex.: Vila Xavier"
      aoAlterarCampo={(campo, valor) => aoAlterarCampo(campo, valor)}
      aoPreencherPorCep={(parcial) => {
        if (aoPreencherEnderecoPorCep) {
          aoPreencherEnderecoPorCep(parcial);
          return;
        }
        if (parcial.rua !== undefined) aoAlterarCampo('rua', parcial.rua);
        if (parcial.bairro !== undefined) aoAlterarCampo('bairro', parcial.bairro);
        if (parcial.cidade !== undefined) aoAlterarCampo('cidade', parcial.cidade);
        if (parcial.estado !== undefined) aoAlterarCampo('estado', parcial.estado);
      }}
    />
  );
}

export function EtapaAcolhimentoPaciente({
  formulario,
  erros,
  desabilitado,
  aoAlterarCampo,
}: PropriedadesEtapaPaciente) {
  return (
    <div className="space-y-4">
      <SectionHeading>Sobre o momento que você está vivendo</SectionHeading>

      <Alert variant="info" title="Espaço seguro e sigiloso">
        Fique à vontade para responder com suas próprias palavras. Suas respostas são protegidas
        por sigilo profissional e ajudam nossa equipe de psicologia a compreender melhor como
        acolher você.
      </Alert>

      <Textarea
        id="paciente-motivo-terapia"
        label="Qual é o principal motivo que faz você procurar atendimento psicológico hoje?"
        name="motivoTerapia"
        rows={3}
        placeholder="Conte um pouco sobre o que motivou sua busca por apoio neste momento..."
        value={formulario.motivoTerapia}
        error={erros.motivoTerapia}
        disabled={desabilitado}
        required
        onChange={(evento) => aoAlterarCampo('motivoTerapia', evento.target.value)}
      />

      <Textarea
        id="paciente-maiores-queixas"
        label="Quais são suas maiores dificuldades ou preocupações neste momento?"
        name="maioresQueixas"
        rows={3}
        placeholder="Ex.: ansiedade, dificuldades no sono, conflitos familiares, tristeza, luto..."
        value={formulario.maioresQueixas}
        error={erros.maioresQueixas}
        disabled={desabilitado}
        required
        onChange={(evento) => aoAlterarCampo('maioresQueixas', evento.target.value)}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          id="paciente-acompanhamento-anterior"
          label="Você já fez acompanhamento psicológico antes?"
          name="fezAcompanhamentoAnterior"
          options={OPCOES_SIM_NAO}
          value={String(formulario.fezAcompanhamentoAnterior)}
          disabled={desabilitado}
          onChange={(evento) =>
            aoAlterarCampo('fezAcompanhamentoAnterior', evento.target.value === 'true')
          }
        />

        <Select
          id="paciente-trabalhando-atualmente"
          label="Você está trabalhando no momento?"
          name="trabalhandoAtualmente"
          options={OPCOES_SIM_NAO}
          value={String(formulario.trabalhandoAtualmente)}
          disabled={desabilitado}
          onChange={(evento) =>
            aoAlterarCampo('trabalhandoAtualmente', evento.target.value === 'true')
          }
        />
      </div>

      <Textarea
        id="paciente-diagnostico-saude-mental"
        label="Possui algum diagnóstico ou acompanhamento em saúde mental? (opcional)"
        name="diagnosticoSaudeMental"
        rows={2}
        placeholder="Caso possua algum diagnóstico médico ou faça uso de acompanhamento psiquiátrico, você pode compartilhar aqui..."
        value={formulario.diagnosticoSaudeMental}
        disabled={desabilitado}
        onChange={(evento) => aoAlterarCampo('diagnosticoSaudeMental', evento.target.value)}
      />

      <Textarea
        id="paciente-observacoes"
        label="Gostaria de compartilhar mais alguma informação importante sobre você? (opcional)"
        name="observacoesPaciente"
        rows={2}
        placeholder="Qualquer detalhe adicional que considere importante para a nossa equipe..."
        value={formulario.observacoesPaciente}
        disabled={desabilitado}
        onChange={(evento) => aoAlterarCampo('observacoesPaciente', evento.target.value)}
      />
    </div>
  );
}

export function EtapaDisponibilidadeLgpdPaciente({
  formulario,
  erros,
  ehMenorDeIdade,
  desabilitado,
  aoAlterarCampo,
}: PropriedadesEtapaPaciente) {
  const idErroLgpd = 'paciente-erro-autorizacao-lgpd';

  const modalidadePermitidaGrade = ehMenorDeIdade
    ? 'PRESENCIAL'
    : formulario.preferenciaModalidade === 'PRESENCIAL'
      ? 'PRESENCIAL'
      : formulario.preferenciaModalidade === 'ONLINE'
        ? 'ONLINE'
        : 'AMBAS';

  const opcoesModalidadeDisponiveis = ehMenorDeIdade
    ? [{ value: 'PRESENCIAL', label: 'Presencial — no espaço do CACS' }]
    : OPCOES_PREFERENCIA_MODALIDADE;

  return (
    <div className="space-y-5">
      <SectionHeading>Preferência de atendimento, horários e autorização</SectionHeading>

      {ehMenorDeIdade && (
        <Alert variant="info" title="Atendimento presencial para crianças e adolescentes">
          Para pessoas com até 15 anos, o acolhimento psicológico é realizado exclusivamente na
          modalidade presencial nas dependências do CACS. Por isso, a opção online permanece
          desabilitada.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          id="paciente-preferencia-modalidade"
          label="Como você prefere ser atendido(a)?"
          name="preferenciaModalidade"
          options={opcoesModalidadeDisponiveis}
          value={ehMenorDeIdade ? 'PRESENCIAL' : formulario.preferenciaModalidade}
          error={erros.preferenciaModalidade}
          disabled={desabilitado || ehMenorDeIdade}
          required
          onChange={(evento) => {
            const proxima = evento.target.value as PreferenciaModalidadePaciente;
            aoAlterarCampo('preferenciaModalidade', proxima);
            if (proxima === 'ONLINE') {
              aoAlterarCampo('disponibilidadeOnline', true);
            }
          }}
        />

        <Select
          id="paciente-disponibilidade-online"
          label="Você tem acesso à internet e poderia participar de sessões online, se necessário?"
          name="disponibilidadeOnline"
          options={OPCOES_SIM_NAO}
          value={String(ehMenorDeIdade ? false : formulario.disponibilidadeOnline)}
          disabled={desabilitado || ehMenorDeIdade}
          onChange={(evento) =>
            aoAlterarCampo('disponibilidadeOnline', evento.target.value === 'true')
          }
        />
      </div>

      <EditorDisponibilidadeSemanal
        titulo="Quais dias e horários você tem disponibilidade para o atendimento?"
        descricao="Adicione pelo menos um dia e faixa de horário. Nossa equipe buscará um(a) psicólogo(a) voluntário(a) compatível com a sua agenda."
        modalidadePermitida={modalidadePermitidaGrade}
        blocos={formulario.disponibilidades}
        desabilitado={desabilitado}
        erro={erros.disponibilidades}
        aoAlterar={(proximos) => aoAlterarCampo('disponibilidades', proximos)}
      />

      <div
        className={cn(
          'rounded-[var(--radius-card)] border p-4',
          erros.autorizacaoLgpd
            ? 'border-danger-border bg-danger-bg/50'
            : 'border-border-default bg-surface-secondary',
        )}
      >
        <label
          htmlFor="paciente-autorizacao-lgpd"
          className="flex cursor-pointer items-start gap-3"
        >
          <input
            id="paciente-autorizacao-lgpd"
            name="autorizacaoLgpd"
            type="checkbox"
            checked={formulario.autorizacaoLgpd}
            disabled={desabilitado}
            aria-invalid={erros.autorizacaoLgpd ? true : undefined}
            aria-describedby={erros.autorizacaoLgpd ? idErroLgpd : undefined}
            onChange={(evento) => aoAlterarCampo('autorizacaoLgpd', evento.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-border-strong accent-brand-blue-interactive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
          />
          <span className="space-y-1 text-xs leading-[1.55] text-text-primary">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <ShieldCheck
                size={16}
                className="text-brand-blue-interactive"
                aria-hidden="true"
              />
              <span>
                Autorização e proteção de dados pessoais (LGPD){' '}
                <span className="text-danger-fg" aria-hidden="true">
                  *
                </span>
              </span>
            </span>
            <span className="block text-text-secondary">
              Autorizo o Complexo Assistencial Cairbar Schutel (CACS) a registrar e utilizar as
              informações informadas nesta inscrição exclusivamente para organizar a fila de
              acolhimento e o atendimento psicológico voluntário, sob sigilo ético profissional
              (Conselho Federal de Psicologia) e em conformidade com a Lei Geral de Proteção de
              Dados (Lei nº 13.709/2018).
            </span>
          </span>
        </label>

        {erros.autorizacaoLgpd && (
          <p
            id={idErroLgpd}
            role="alert"
            className="mt-2 pl-8 text-xs font-medium text-danger-fg"
          >
            {erros.autorizacaoLgpd}
          </p>
        )}
      </div>
    </div>
  );
}
