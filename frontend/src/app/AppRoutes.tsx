import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { NAVIGATION_ITEMS } from '../config/navigation';
import { AppShell } from '../shared/components/layout/AppShell';
import { ForbiddenPage } from '../shared/components/status/ForbiddenPage';
import { ModulePlaceholderPage } from '../shared/components/status/ModulePlaceholderPage';
import { NotFoundPage } from '../shared/components/status/NotFoundPage';
import { Card } from '../shared/components/ui/Card';
import { Skeleton } from '../shared/components/ui/Skeleton';
import { useAuth } from '../shared/hooks/useAuth';
import { RoleGuard } from './RoleGuard';

const LoginPage = lazy(() =>
  import('../modules/auth/pages/LoginPage').then((mod) => ({ default: mod.LoginPage })),
);
const RecoverPasswordPage = lazy(() =>
  import('../modules/auth/pages/RecoverPasswordPage').then((mod) => ({
    default: mod.RecoverPasswordPage,
  })),
);
const DashboardPage = lazy(() =>
  import('../modules/dashboard/pages/DashboardPage').then((mod) => ({
    default: mod.DashboardPage,
  })),
);
const FilaTriagemPage = lazy(() =>
  import('../modules/triagem/pages/FilaTriagemPage').then((mod) => ({
    default: mod.FilaTriagemPage,
  })),
);
const InscricaoAcolhimentoPage = lazy(() =>
  import('../modules/triagem/pages/InscricaoAcolhimentoPage').then((mod) => ({
    default: mod.InscricaoAcolhimentoPage,
  })),
);
const PacientesPage = lazy(() =>
  import('../modules/paciente/pages/PacientesPage').then((mod) => ({
    default: mod.PacientesPage,
  })),
);
const MeuPerfilPage = lazy(() =>
  import('../modules/usuario/pages/MeuPerfilPage').then((mod) => ({
    default: mod.MeuPerfilPage,
  })),
);

function RouteLoadingFallback() {
  return (
    <div className="space-y-4 py-2" role="status" aria-label="Carregando página">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Card padding="md" className="space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-3/4" />
      </Card>
    </div>
  );
}

function RootRedirect() {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? '/inicio' : '/login'} replace />;
}

/**
 * Mapeamento centralizado de rotas com code-splitting por módulo (`React.lazy` + `Suspense`).
 * Todas as rotas autenticadas utilizam `RoleGuard` alimentado pela matriz RBAC.
 */
export function AppRoutes() {
  const inicioItem = NAVIGATION_ITEMS.find((item) => item.route === '/inicio');
  const filaTriagemItem = NAVIGATION_ITEMS.find((item) => item.route === '/fila-triagem');
  const pacientesItem = NAVIGATION_ITEMS.find((item) => item.route === '/pacientes');
  const meuPerfilItem = NAVIGATION_ITEMS.find((item) => item.route === '/meu-perfil');
  const futureModuleItems = NAVIGATION_ITEMS.filter(
    (item) =>
      item.route !== '/inicio' &&
      item.route !== '/fila-triagem' &&
      item.route !== '/pacientes' &&
      item.route !== '/meu-perfil',
  );

  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        {/* Rotas de autenticação e acesso público */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/recuperar-senha" element={<RecoverPasswordPage />} />
        <Route path="/inscricao-acolhimento" element={<InscricaoAcolhimentoPage />} />
        <Route path="/403" element={<ForbiddenPage />} />
        <Route path="/404" element={<NotFoundPage />} />

        {/* Rotas autenticadas no AppShell */}
        <Route
          element={
            <RoleGuard>
              <AppShell />
            </RoleGuard>
          }
        >
          <Route
            path="/inicio"
            element={
              <RoleGuard access={inicioItem?.access}>
                <DashboardPage />
              </RoleGuard>
            }
          />

          <Route
            path="/fila-triagem"
            element={
              <RoleGuard access={filaTriagemItem?.access}>
                <FilaTriagemPage />
              </RoleGuard>
            }
          />

          <Route
            path="/pacientes"
            element={
              <RoleGuard access={pacientesItem?.access}>
                <PacientesPage />
              </RoleGuard>
            }
          />

          <Route
            path="/meu-perfil"
            element={
              <RoleGuard access={meuPerfilItem?.access}>
                <MeuPerfilPage />
              </RoleGuard>
            }
          />

          {futureModuleItems.map((item) => (
            <Route
              key={item.id}
              path={item.route}
              element={
                <RoleGuard access={item.access}>
                  <ModulePlaceholderPage
                    title={item.label}
                    route={item.route}
                    description={item.description}
                  />
                </RoleGuard>
              }
            />
          ))}
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
