import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PatientEvolutionTab } from '../components/PatientEvolutionTab';
import { INITIAL_ACTIVE_PATIENTS } from '../mocks/pacientes';

describe('PatientEvolutionTab — sigilo clínico, bloqueio de ciclo finalizado e validação inline', () => {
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
});
