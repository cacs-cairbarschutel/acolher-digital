import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PatientEvolutionTab } from '../components/PatientEvolutionTab';
import { INITIAL_ACTIVE_PATIENTS } from '../mocks/pacientes';

describe('PatientEvolutionTab — sigilo clínico, trava sequencial (RN-02) e retificação versionada (RN-08)', () => {
  const activePatient = INITIAL_ACTIVE_PATIENTS[0];
  const concludedPatient = INITIAL_ACTIVE_PATIENTS.find((p) => p.status === 'Concluído')!;

  it('oculta anamnese e relatos clínicos para perfis sem acesso clínico (CFP / LGPD)', () => {
    render(
      <PatientEvolutionTab
        patient={activePatient}
        hasClinicalAccess={false}
        canManageCycles={false}
        extraRequests={[]}
        onSaveSession={vi.fn()}
        onAddExtraSessionDirect={vi.fn()}
        onRequestExtraSession={vi.fn()}
      />,
    );

    expect(screen.getByText(/Sigilo profissional garantido/i)).toBeInTheDocument();
    expect(screen.getByText(/Frequência e situação do breve relato/i)).toBeInTheDocument();
    expect(screen.queryByText(/Questionamento socrático/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Plano terapêutico breve/i)).not.toBeInTheDocument();
  });

  it('bloqueia edição silenciosa quando paciente já possui ciclo Concluído (skills.md §7.5)', () => {
    render(
      <PatientEvolutionTab
        patient={concludedPatient}
        hasClinicalAccess={true}
        canManageCycles={true}
        extraRequests={[]}
        onSaveSession={vi.fn()}
        onAddExtraSessionDirect={vi.fn()}
        onRequestExtraSession={vi.fn()}
      />,
    );

    expect(screen.getByText(/Prontuário em modo somente leitura/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Salvar Sessão/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Adicionar sessão/i })).not.toBeInTheDocument();
  });

  it('exibe validação inline no campo Breve relato ao tentar salvar sessão em branco', () => {
    const onSaveSession = vi.fn();

    render(
      <PatientEvolutionTab
        patient={activePatient}
        hasClinicalAccess={true}
        canManageCycles={false}
        extraRequests={[]}
        onSaveSession={onSaveSession}
        onAddExtraSessionDirect={vi.fn()}
        onRequestExtraSession={vi.fn()}
      />,
    );

    const saveBtn = screen.getByRole('button', { name: /Salvar Sessão 5/i });
    fireEvent.click(saveBtn);

    expect(onSaveSession).not.toHaveBeenCalled();
    expect(screen.getByText(/Preencha o breve relato da sessão antes de salvar/i)).toBeInTheDocument();
  });

  it('aplica trava sequencial (RN-02) na Sessão 6 e permite Override apenas à Coordenação Técnica com justificativa', () => {
    const onSaveSession = vi.fn();

    // Psicólogo voluntário (canManageCycles = false) fica bloqueado na Sessão 6
    const { unmount } = render(
      <PatientEvolutionTab
        patient={activePatient}
        hasClinicalAccess={true}
        canManageCycles={false}
        extraRequests={[]}
        onSaveSession={onSaveSession}
        onAddExtraSessionDirect={vi.fn()}
        onRequestExtraSession={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Sessão 6/i }));
    expect(screen.getByText(/Trava sequencial ativa — Sessão 6 bloqueada/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Salvar Sessão 6/i })).not.toBeInTheDocument();
    unmount();

    // Coordenação Técnica (canManageCycles = true) pode ativar Override mediante justificativa
    render(
      <PatientEvolutionTab
        patient={activePatient}
        hasClinicalAccess={true}
        canManageCycles={true}
        extraRequests={[]}
        onSaveSession={onSaveSession}
        onAddExtraSessionDirect={vi.fn()}
        onRequestExtraSession={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Sessão 6/i }));
    fireEvent.change(screen.getByLabelText(/Justificativa formal do override/i), {
      target: { value: 'Sessão registrada em contingência técnica autorizada.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Liberar Sessão 6 com override/i }));

    fireEvent.change(screen.getByLabelText(/Breve relato/i), {
      target: { value: 'Paciente evoluiu bem no enfrentamento dos gatilhos.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Salvar Sessão 6/i }));

    expect(onSaveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        numero: 6,
        justificativaOverride: 'Sessão registrada em contingência técnica autorizada.',
      }),
    );
  });

  it('mantém evolução salva em modo somente leitura e exige justificativa para Retificação (RN-08)', () => {
    const onSaveSession = vi.fn();
    const todayBr = (() => {
      const now = new Date();
      return `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    })();

    const recentPatient = {
      ...activePatient,
      historicoSessoes: activePatient.historicoSessoes.map((item) =>
        item.numero === 4 ? { ...item, data: todayBr } : item,
      ),
    };

    render(
      <PatientEvolutionTab
        patient={recentPatient}
        hasClinicalAccess={true}
        canManageCycles={false}
        extraRequests={[]}
        onSaveSession={onSaveSession}
        onAddExtraSessionDirect={vi.fn()}
        onRequestExtraSession={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /^Sessão 4$/ }));
    expect(screen.getByText(/Sessão 4 \(somente leitura\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Retificar evolução/i }));
    fireEvent.change(screen.getByLabelText(/Justificativa clínica da retificação/i), {
      target: { value: 'Complementação clínica de observação sobre rotina do sono.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Salvar retificação \(v2\)/i }));

    expect(onSaveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        numero: 4,
        justificativaRetificacao: 'Complementação clínica de observação sobre rotina do sono.',
      }),
    );
  });
});
