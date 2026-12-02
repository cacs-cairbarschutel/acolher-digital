import { Badge } from '../../../shared/components/ui/Badge';
import { ClinicalPrivacyAlert } from '../../../shared/components/ui/ClinicalPrivacyAlert';
import type { ActivePatient } from '../types/paciente';
import { SessionPresenceBadge } from './PatientStatusBadge';

export interface PatientFrequencyTableProps {
  patient: ActivePatient;
}

/**
 * Visão somente leitura de frequência e situação de preenchimento do breve relato
 * para perfis sem permissão de acesso clínico (CFP nº 001/2009 e LGPD).
 */
export function PatientFrequencyTable({ patient }: PatientFrequencyTableProps) {
  return (
    <div className="space-y-5">
      <ClinicalPrivacyAlert title="Sigilo profissional garantido (Resolução CFP nº 001/2009 e LGPD)">
        O conteúdo textual das anotações clínicas e anamnese permanece sigiloso. Este perfil
        visualiza apenas a frequência das sessões e o status de preenchimento do breve relato.
      </ClinicalPrivacyAlert>

      <div className="space-y-3">
        <div className="flex items-center justify-between border-b border-border-default pb-2">
          <h3 className="text-sm font-semibold text-text-primary">
            Frequência e situação do breve relato
          </h3>
          <span className="text-xs font-medium text-text-muted tabular-nums">
            {patient.sessoesConcluidas} de {patient.totalSessoes} sessões
          </span>
        </div>

        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border-default">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border-default bg-surface-secondary font-medium text-text-muted">
                <th className="px-3 py-2.5">Sessão</th>
                <th className="px-3 py-2.5">Data / horário</th>
                <th className="px-3 py-2.5">Psicólogo(a)</th>
                <th className="px-3 py-2.5">Presença</th>
                <th className="px-3 py-2.5 text-right">Breve relato</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default">
              {Array.from({ length: patient.totalSessoes }, (_, idx) => {
                const num = idx + 1;
                const rec = patient.historicoSessoes.find((h) => h.numero === num);
                const isNext = !rec && num === patient.sessoesConcluidas + 1;

                return (
                  <tr key={num} className="hover:bg-surface-secondary">
                    <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-text-primary tabular-nums">
                      Sessão {num}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-text-secondary tabular-nums">
                      {rec
                        ? rec.data
                        : isNext
                          ? patient.status === 'Ativo'
                            ? patient.diaHorario
                            : '—'
                          : 'Programada'}
                    </td>
                    <td className="px-3 py-2.5 text-text-secondary">{patient.psicologo}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {rec ? (
                        <SessionPresenceBadge presence={rec.presenca} />
                      ) : isNext && patient.status === 'Ativo' ? (
                        <Badge variant="info">Próxima agendada</Badge>
                      ) : (
                        <Badge variant="neutral">Aguardando ciclo</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      {rec ? (
                        rec.relato.trim() ? (
                          <Badge variant="success">Preenchido</Badge>
                        ) : (
                          <Badge variant="warning">Pendente</Badge>
                        )
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
