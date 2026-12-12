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
  ErrosInscricaoVoluntario,
  FormularioInscricaoVoluntario,
  ModalidadeAtendimento,
} from '../types/colaborador';

export interface PropriedadesEtapaInscricao {
  formulario: FormularioInscricaoVoluntario;
  erros: ErrosInscricaoVoluntario;
  desabilitado: boolean;
  aoAlterarCampo: <K extends keyof FormularioInscricaoVoluntario>(
    campo: K,
    valor: FormularioInscricaoVoluntario[K],
  ) => void;
  aoPreencherEnderecoPorCep?: (parcial: Partial<DadosEnderecoFormulario>) => void;
}

const OPCOES_MODALIDADE_PERFIL = [
  { value: 'PRESENCIAL', label: 'Presencial — Polo CACS' },
  { value: 'ONLINE', label: 'Online — Teleatendimento (Google Meet)' },
  { value: 'HIBRIDO', label: 'Híbrido — Presencial e Online' },
] as const;

export function EtapaIdentificacaoVoluntario({
  formulario,
  erros,
  desabilitado,
  aoAlterarCampo,
}: PropriedadesEtapaInscricao) {
  return (
    <div className="space-y-4">
      <SectionHeading>Identificação civil e contato</SectionHeading>

      <Input
        id="inscricao-nome-completo"
        label="Nome completo"
        name="nomeCompleto"
        autoComplete="name"
        placeholder="Seu nome completo conforme documento"
        value={formulario.nomeCompleto}
        error={erros.nomeCompleto}
        disabled={desabilitado}
        required
        onChange={(evento) => aoAlterarCampo('nomeCompleto', evento.target.value)}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="inscricao-cpf"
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
          id="inscricao-rg"
          label="RG"
          name="rg"
          placeholder="00.000.000-0 (opcional)"
          value={formulario.rg}
          disabled={desabilitado}
          className="tabular-nums"
          onChange={(evento) => aoAlterarCampo('rg', evento.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="inscricao-data-nascimento"
          label="Data de nascimento"
          name="dataNascimento"
          inputMode="numeric"
          placeholder="DD/MM/AAAA"
          value={formulario.dataNascimento}
          error={erros.dataNascimento}
          disabled={desabilitado}
          className="tabular-nums"
          required
          onChange={(evento) =>
            aoAlterarCampo('dataNascimento', formatBirthDateMask(evento.target.value))
          }
        />

        <Input
          id="inscricao-telefone"
          label="Telefone / WhatsApp"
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
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="inscricao-email"
          label="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nome@dominio.com.br"
          helperText="Utilizado para contato da coordenação e acesso futuro ao sistema."
          value={formulario.email}
          error={erros.email}
          disabled={desabilitado}
          required
          onChange={(evento) => aoAlterarCampo('email', evento.target.value)}
        />

        <Input
          id="inscricao-rede-social"
          label="Rede social ou perfil profissional"
          name="redeSocial"
          placeholder="Ex.: linkedin.com/in/seu-perfil (opcional)"
          value={formulario.redeSocial}
          disabled={desabilitado}
          onChange={(evento) => aoAlterarCampo('redeSocial', evento.target.value)}
        />
      </div>
    </div>
  );
}

export function EtapaEnderecoVoluntario({
  formulario,
  erros,
  desabilitado,
  aoAlterarCampo,
  aoPreencherEnderecoPorCep,
}: PropriedadesEtapaInscricao) {
  return (
    <CamposEnderecoCep
      prefixoId="inscricao"
      tituloSecao="Endereço residencial ou profissional"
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
      placeholderNumero="Ex.: 420 ou S/N"
      textoAjudaNumero='Aceita "S/N" ou complemento numérico.'
      placeholderComplemento="Apto, bloco, sala (opcional)"
      placeholderBairro="Ex.: Centro"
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

export function EtapaPerfilProfissionalVoluntario({
  formulario,
  erros,
  desabilitado,
  aoAlterarCampo,
}: PropriedadesEtapaInscricao) {
  return (
    <div className="space-y-4">
      <SectionHeading>Registro profissional e atuação clínica</SectionHeading>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id="inscricao-crp"
          label="Registro CRP"
          name="numCrp"
          placeholder="Ex.: CRP 06/123456"
          helperText="A Carteira do CRP e o Termo de Adesão serão conferidos na etapa de análise."
          value={formulario.numCrp}
          error={erros.numCrp}
          disabled={desabilitado}
          className="tabular-nums"
          required
          onChange={(evento) => aoAlterarCampo('numCrp', evento.target.value)}
        />

        <Select
          id="inscricao-modalidade"
          label="Modalidade de atendimento"
          name="modalidadeAtendimento"
          options={OPCOES_MODALIDADE_PERFIL}
          value={formulario.modalidadeAtendimento}
          error={erros.modalidadeAtendimento}
          disabled={desabilitado}
          required
          onChange={(evento) =>
            aoAlterarCampo(
              'modalidadeAtendimento',
              evento.target.value as ModalidadeAtendimento,
            )
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          id="inscricao-especialidade"
          label="Especialidade / Abordagem"
          name="especialidade"
          placeholder="Ex.: Terapia Cognitivo-Comportamental"
          value={formulario.especialidade}
          error={erros.especialidade}
          disabled={desabilitado}
          containerClassName="sm:col-span-2"
          required
          onChange={(evento) => aoAlterarCampo('especialidade', evento.target.value)}
        />

        <Input
          id="inscricao-limite-sessoes"
          label="Sessões por semana"
          name="limiteSessoesSemana"
          type="number"
          min={1}
          max={30}
          inputMode="numeric"
          helperText="Capacidade semanal de atendimentos."
          value={formulario.limiteSessoesSemana}
          error={erros.limiteSessoesSemana}
          disabled={desabilitado}
          className="tabular-nums"
          required
          onChange={(evento) => aoAlterarCampo('limiteSessoesSemana', evento.target.value)}
        />
      </div>

      <Input
        id="inscricao-publico-alvo"
        label="Público-alvo preferencial"
        name="publicoAlvoPreferencial"
        placeholder="Ex.: Crianças, adolescentes, adultos, idosos"
        helperText="Observação institucional: menores de até 15 anos são atendidos exclusivamente na modalidade presencial."
        value={formulario.publicoAlvoPreferencial}
        error={erros.publicoAlvoPreferencial}
        disabled={desabilitado}
        required
        onChange={(evento) => aoAlterarCampo('publicoAlvoPreferencial', evento.target.value)}
      />

      <Textarea
        id="inscricao-experiencia"
        label="Experiência anterior (opcional)"
        name="experienciaAnterior"
        rows={3}
        placeholder="Descreva brevemente suas experiências em psicologia clínica, estágios ou voluntariado..."
        value={formulario.experienciaAnterior}
        disabled={desabilitado}
        onChange={(evento) => aoAlterarCampo('experienciaAnterior', evento.target.value)}
      />

      <Textarea
        id="inscricao-proposta"
        label="Proposta de atendimento (opcional)"
        name="propostaAtendimento"
        rows={3}
        placeholder="Compartilhe sua abordagem terapêutica, expectativas ou foco dentro do ciclo de psicoterapia breve (12 sessões)..."
        value={formulario.propostaAtendimento}
        disabled={desabilitado}
        onChange={(evento) => aoAlterarCampo('propostaAtendimento', evento.target.value)}
      />
    </div>
  );
}

export function EtapaDisponibilidadeLgpdVoluntario({
  formulario,
  erros,
  desabilitado,
  aoAlterarCampo,
}: PropriedadesEtapaInscricao) {
  const idErroLgpd = 'inscricao-erro-lgpd';

  return (
    <div className="space-y-5">
      <SectionHeading>Disponibilidade semanal e consentimento LGPD</SectionHeading>

      <EditorDisponibilidadeSemanal
        titulo="Grade semanal de disponibilidade (06h às 22h)"
        descricao="Adicione pelo menos um bloco de dia, horário e modalidade compatível com o seu perfil profissional."
        horaInicioPadrao="18:00"
        horaFimPadrao="19:00"
        modalidadePermitida={
          formulario.modalidadeAtendimento === 'HIBRIDO'
            ? 'AMBAS'
            : formulario.modalidadeAtendimento
        }
        blocos={formulario.disponibilidades}
        desabilitado={desabilitado}
        erro={erros.disponibilidades}
        aoAlterar={(proximos) => aoAlterarCampo('disponibilidades', proximos)}
      />

      <div
        className={cn(
          'rounded-[var(--radius-card)] border p-4',
          erros.consentimentoLgpd
            ? 'border-danger-border bg-danger-bg/50'
            : 'border-border-default bg-surface-secondary',
        )}
      >
        <label
          htmlFor="inscricao-consentimento-lgpd"
          className="flex cursor-pointer items-start gap-3"
        >
          <input
            id="inscricao-consentimento-lgpd"
            name="consentimentoLgpd"
            type="checkbox"
            checked={formulario.consentimentoLgpd}
            disabled={desabilitado}
            aria-invalid={erros.consentimentoLgpd ? true : undefined}
            aria-describedby={erros.consentimentoLgpd ? idErroLgpd : undefined}
            onChange={(evento) => aoAlterarCampo('consentimentoLgpd', evento.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-border-strong accent-brand-blue-interactive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
          />
          <span className="space-y-1 text-xs leading-[1.55] text-text-primary">
            <span className="block text-sm font-semibold">
              Termo de Consentimento para Tratamento de Dados (LGPD){' '}
              <span className="text-danger-fg" aria-hidden="true">
                *
              </span>
            </span>
            <span className="block text-text-secondary">
              Declaro estar ciente e autorizo o Complexo Assistencial Cairbar Schutel (CACS) a
              coletar e tratar os dados cadastrais, profissionais e de disponibilidade informados
              neste formulário exclusivamente para análise de ingresso, gestão de escalas e
              comunicação institucional do programa de psicoterapia breve voluntária, em
              conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018) e o Código de
              Ética do CFP.
            </span>
          </span>
        </label>

        {erros.consentimentoLgpd && (
          <p
            id={idErroLgpd}
            role="alert"
            className="mt-2 pl-8 text-xs font-medium text-danger-fg"
          >
            {erros.consentimentoLgpd}
          </p>
        )}
      </div>
    </div>
  );
}
