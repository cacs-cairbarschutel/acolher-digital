import { ArrowLeft, Key } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';
import logoSymbol from '../../../assets/brand/logo-cacs-symbol.png';
import { Alert } from '../../../shared/components/ui/Alert';
import { getButtonClasses } from '../../../shared/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../shared/components/ui/Card';

export function RecoverPasswordPage() {
  return (
    <div className="flex min-h-dvh flex-col justify-center bg-surface-canvas px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-lg space-y-6">
        <header className="flex flex-col items-center text-center">
          <img
            src={logoSymbol}
            alt="Símbolo oficial do Complexo Assistencial Cairbar Schutel"
            className="h-14 w-14 object-contain"
          />
          <h1 className="mt-3 text-2xl font-bold text-text-primary">Recuperação de senha</h1>
          <p className="mt-1 text-sm text-text-secondary">AcolherDigital — CACS</p>
        </header>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Key size={22} className="text-brand-blue-interactive" aria-hidden="true" />
              <div>
                <CardTitle>Fluxo aguardando integração</CardTitle>
                <CardDescription>Rota estrutural prevista na arquitetura inicial.</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <Alert variant="info" title="Módulo ainda não migrado">
              A recuperação de senha será implementada em etapa posterior, integrada ao fluxo real
              de identidade e disparo de redefinição do backend Spring Boot.
            </Alert>

            <div className="pt-1">
              <Link to="/login" className={getButtonClasses({ variant: 'secondary' })}>
                <ArrowLeft size={18} aria-hidden="true" />
                <span>Voltar para o login</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
