import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getPermissionsForRole, roleHasPermission } from '../../config/permissions';
import { isValidRole } from '../../config/roles';
import { registerApiHandlers, resetApiClientState } from '../api/httpClient';
import { getDevMockUser } from '../mocks/users';
import type { AuthState, Role, Session } from '../types/auth';
import type { Permission } from '../types/permissions';

const DEV_ROLE_STORAGE_KEY = 'acolher_dev_role';

export interface DadosSessaoJwt {
  accessToken: string;
  usuario: Session['user'];
  perfil: Role;
}

export interface AuthContextValue extends AuthState {
  permissions: readonly Permission[];
  hasPermission: (permission: Permission) => boolean;
  /** Disponível exclusivamente em ambiente DEV (`import.meta.env.DEV`) */
  loginAsDevRole: (role: Role) => void;
  /** Disponível exclusivamente em ambiente DEV (`import.meta.env.DEV`) */
  switchDevRole: (role: Role) => void;
  /** Armazena access token JWT exclusivamente em memória (nunca em localStorage). */
  setAccessToken: (token: string | null) => void;
  /** Inicia sessão autenticada com JWT em memória (sem persistir credenciais em storage). */
  iniciarSessaoJwt: (dados: DadosSessaoJwt) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function createSimulatedSession(role: Role): Session | null {
  if (!import.meta.env.DEV) {
    return null;
  }

  return {
    user: getDevMockUser(role),
    role,
    isSimulated: true,
    startedAt: new Date().toISOString(),
  };
}

function readInitialSession(): Session | null {
  if (!import.meta.env.DEV) {
    return null;
  }

  try {
    const storedRole = window.localStorage.getItem(DEV_ROLE_STORAGE_KEY);
    if (isValidRole(storedRole)) {
      return createSimulatedSession(storedRole);
    }
  } catch {
    return null;
  }

  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<Session | null>(() => readInitialSession());
  const [isLoading] = useState(false);

  // Access token JWT mantido exclusivamente em memória (proteção contra roubo via XSS em localStorage)
  const accessTokenRef = useRef<string | null>(null);
  const currentPathRef = useRef<string>(location.pathname);

  useEffect(() => {
    currentPathRef.current = location.pathname;
  }, [location.pathname]);

  const setAccessToken = useCallback((token: string | null) => {
    accessTokenRef.current = token;
  }, []);

  const persistDevRole = useCallback((role: Role | null) => {
    if (!import.meta.env.DEV) return;

    try {
      if (role) {
        window.localStorage.setItem(DEV_ROLE_STORAGE_KEY, role);
      } else {
        window.localStorage.removeItem(DEV_ROLE_STORAGE_KEY);
      }
    } catch {
      // Ignora indisponibilidade de storage sem comprometer a sessão em memória
    }
  }, []);

  const loginAsDevRole = useCallback(
    (role: Role) => {
      if (!import.meta.env.DEV) {
        return;
      }
      persistDevRole(role);
      setSession(createSimulatedSession(role));
    },
    [persistDevRole],
  );

  const switchDevRole = useCallback(
    (role: Role) => {
      if (!import.meta.env.DEV) {
        return;
      }
      persistDevRole(role);
      setSession(createSimulatedSession(role));
    },
    [persistDevRole],
  );

  const iniciarSessaoJwt = useCallback(
    (dados: DadosSessaoJwt) => {
      accessTokenRef.current = dados.accessToken;
      persistDevRole(null);
      setSession({
        user: dados.usuario,
        role: dados.perfil,
        isSimulated: false,
        startedAt: new Date().toISOString(),
      });
    },
    [persistDevRole],
  );

  const logout = useCallback(() => {
    accessTokenRef.current = null;
    resetApiClientState();
    persistDevRole(null);
    setSession(null);
  }, [persistDevRole]);

  // Conecta cliente HTTP: Bearer em memória, 401 encerra sessão e 403 redireciona para /403 preservando sessão
  useEffect(() => {
    registerApiHandlers({
      getAccessToken: () => accessTokenRef.current,
      onUnauthorized: () => {
        logout();
        if (currentPathRef.current !== '/login') {
          navigate('/login', { replace: true, state: { from: currentPathRef.current } });
        }
      },
      onForbidden: () => {
        if (currentPathRef.current !== '/403') {
          navigate('/403', { replace: true, state: { attemptedPath: currentPathRef.current } });
        }
      },
    });
  }, [logout, navigate]);

  const role = session?.role ?? null;
  const user = session?.user ?? null;

  const permissions = useMemo<readonly Permission[]>(
    () => (role ? getPermissionsForRole(role) : []),
    [role],
  );

  const hasPermission = useCallback(
    (permission: Permission) => roleHasPermission(role, permission),
    [role],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      role,
      isAuthenticated: Boolean(session),
      isLoading,
      isDevSimulationEnabled: import.meta.env.DEV,
      permissions,
      hasPermission,
      loginAsDevRole,
      switchDevRole,
      setAccessToken,
      iniciarSessaoJwt,
      logout,
    }),
    [
      session,
      user,
      role,
      isLoading,
      permissions,
      hasPermission,
      loginAsDevRole,
      switchDevRole,
      setAccessToken,
      iniciarSessaoJwt,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
