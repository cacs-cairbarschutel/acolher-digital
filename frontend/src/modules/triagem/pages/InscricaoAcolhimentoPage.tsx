import { ArrowLeft, HandHeart } from '@phosphor-icons/react';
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

export function InscricaoAcolhimentoPage() {
  return (
    <div className="flex min-h-dvh flex-col justify-center bg-surface-canvas px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <header className="flex flex-col items-center text-center">
          <img
            src={logoSymbol}
            alt="Símbolo oficial do Complexo Assistencial Cairbar Schutel"
            className="h-14 w-14 object-contain"
          />
          <h1 className="mt-3 text-2xl font-bold text-text-primary">Inscrição de acolhimento</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Complexo Assistencial Cairbar Schutel (CACS)
          </p>
        </header>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <HandHeart size={22} className="text-brand-blue-interactive" aria-hidden="true" />
              <div>
                <CardTitle>Formulário público previsto</CardTitle>
                <CardDescription>
                  Rota pública reservada na arquitetura de navegação do AcolherDigital.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <Alert variant="info" title="Aguardando migração incremental">
              O formulário público de inscrição para acolhimento psicológico será migrado após a
              validação desta entrega de infraestrutura base.
            </Alert>

            <div className="pt-1">
              <Link to="/login" className={getButtonClasses({ variant: 'secondary' })}>
                <ArrowLeft size={18} aria-hidden="true" />
                <span>Ir para acesso da equipe</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
