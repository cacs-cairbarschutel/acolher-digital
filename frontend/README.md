# AcolherDigital — Front-end (`frontend/`)

Aplicação web do **AcolherDigital**, plataforma de gestão institucional e clínica desenvolvida para apoiar o atendimento psicológico voluntário (psicoterapia breve) do **Complexo Assistencial Cairbar Schutel (CACS)**, em conformidade com as diretrizes de sigilo profissional do **CFP** e da **LGPD**.

Este documento serve como guia rápido de *onboarding* técnico, referência de comandos e acompanhamento do estágio atual de desenvolvimento do front-end.

---

## 1. Visão Geral e Stack Tecnológica

O front-end segue uma arquitetura **modular orientada a domínios (DDD)** espelhando os módulos do back-end Spring Boot, com dependência estritamente unidirecional entre camadas (`app` → `modules` → `shared`/`config`, sem acesso direto a arquivos internos entre domínios) e conformidade rigorosa com o Design System oficial ([`docs/DESIGN_v3.md`](../docs/DESIGN_v3.md), v3.1).

| Categoria | Tecnologia / Padrão | Versão no projeto |
|---|---|---|
| **UI & Linguagem** | React + TypeScript (modo estrito, zero `any`) | React `19.3.1` · TypeScript `~5.9.3` |
| **Build & Dev Server** | Vite (com code-splitting por rota via `React.lazy`) | Vite `8.4.0` |
| **Estilização** | Tailwind CSS v4 (`@tailwindcss/vite`) + tokens CSS semânticos | Tailwind CSS `4.3.5` |
| **Ícones** | Phosphor Icons (`@phosphor-icons/react`) | `2.1.10` |
| **Roteamento & RBAC** | React Router DOM + `RoleGuard` + `<Can>` + matriz RBAC centralizada | React Router DOM `7.18.7` |
| **Tema (Light / Dark)** | Tokens WCAG 2.2 AA (`Claro`, `Escuro` e `Sistema`) + anti-FOUC compatível com CSP | `public/theme-init.js` |
| **Qualidade & Testes** | ESLint (flat config) + Vitest + React Testing Library (`jsdom`) | ESLint `10.16.0` · Vitest `5.1.2` |
| **Comunicação HTTP** | Fetch API encapsulada em `src/shared/api/httpClient.ts` (pronta para Spring Security + JWT) | Nativo |

---

## 2. Pré-requisitos e Configuração de Ambiente

### Pré-requisitos

- **Node.js** `20+` (validado em `v24.18.0`)
- **npm** `10+` (validado em `v11.16.0`)

### Variáveis de Ambiente

As variáveis de ambiente são centralizadas e validadas em [`src/config/env.ts`](./src/config/env.ts). Atualmente **não há arquivo `.env.example` versionado**; para apontar o front-end para uma API Spring Boot local ou remota, crie um arquivo `.env.local` (ou `.env`) na raiz de `frontend/`:

```env
# URL base da API REST Spring Boot (sem barra final)
# Aceita caminho relativo (ex.: /api) ou URL http(s):// explícita.
VITE_API_BASE_URL=http://localhost:8080
```

| Variável | Obrigatória em DEV? | Finalidade |
|---|---|---|
| `VITE_API_BASE_URL` | Não (padrão `""`) | Prefixo base utilizado por `src/shared/api/httpClient.ts`. Em produção, deve apontar para a API via **HTTPS** ou caminho relativo sob proxy reverso. |

> **Regra de segurança (`VITE_*`):** nunca armazene segredos, senhas, chaves privadas ou tokens em variáveis com prefixo `VITE_`, pois elas são incorporadas ao bundle público do cliente.

---

## 3. Como Executar o Projeto

Todos os comandos abaixo devem ser executados dentro do diretório `frontend/`:

```bash
cd frontend
```

### Instalar dependências

```bash
npm install
```

### Rodar em ambiente de desenvolvimento

```bash
npm run dev
```

A aplicação ficará disponível por padrão em `http://localhost:5173`. Em ambiente `DEV` (`import.meta.env.DEV`), a tela `/login` exibe o **seletor de perfis simulados** (com fixtures 100% sintéticas) para validar os quatro perfis oficiais do RBAC.

### Scripts de qualidade, testes e produção

| Comando | Descrição |
|---|---|
| `npm run lint` | Executa o ESLint em `src/` (`no-console: error`, `no-explicit-any: error`, regras de React Hooks) |
| `npm run typecheck` | Executa verificação estrita de tipos TypeScript (`tsc -b`) |
| `npm run test` | Executa a suíte de testes unitários e de componentes com Vitest (`vitest run`) |
| `npm run test:watch` | Executa o Vitest em modo interativo (*watch*) |
| `npm run build` | Valida tipos (`tsc -b`) e gera o bundle de produção otimizado em `dist/` (com *tree-shaking* dos mocks de DEV) |
| `npm run preview` | Serve localmente o build gerado em `dist/` para pré-visualização |

---

## 4. Estrutura de Pastas (`src/`)

```text
frontend/
├── index.html                    # Documento base com fontes oficiais e script anti-FOUC
├── public/
│   ├── logo-cacs-symbol.png      # Favicon institucional do CACS
│   └── theme-init.js             # Inicialização síncrona de tema (compatível com CSP estrita)
├── eslint.config.js              # Configuração ESLint (TS + React Hooks + no-console)
├── vitest.config.ts              # Configuração Vitest + jsdom
└── src/
    ├── main.tsx                  # Ponto de entrada React
    ├── app/                      # Bootstrap, providers globais, roteamento lazy e RoleGuard
    │   ├── App.tsx
    │   ├── AppRoutes.tsx         # Rotas públicas e protegidas com React.lazy + Suspense
    │   ├── RoleGuard.tsx         # Guarda de autenticação e RBAC (redireciona /login ou /403)
    │   └── providers.tsx         # Composição de ThemeProvider, BrowserRouter e AuthProvider
    ├── assets/brand/             # Símbolo e assinaturas visuais oficiais do CACS
    ├── config/                   # Contratos estáticos (zero imports de modules/)
    │   ├── env.ts                # Leitura e sanitização de VITE_API_BASE_URL
    │   ├── roles.ts              # Metadados dos 4 perfis oficiais
    │   ├── permissions.ts        # Matriz RBAC centralizada (bloqueia prontuario.* para TI/Admin)
    │   ├── navigation.ts         # Itens oficiais da Sidebar e requisitos de acesso
    │   └── cadastros.ts          # Catálogos canônicos (escolaridade, grade 06h–22h, tipos de doc)
    ├── modules/                  # Domínios funcionais (DDD)
    │   ├── auth/                 # Login (/login) e recuperação de senha (/recuperar-senha)
    │   ├── dashboard/            # Painel inicial (/inicio)
    │   ├── usuario/              # Meu Perfil (/meu-perfil) e Preferências de Interface (Tema)
    │   ├── paciente/             # Domínio base (fachada pública em index.ts; zero imports de triagem)
    │   │   ├── components/       # Tabela/cards, Prontuário/Ficha, Evolução, Frequência, Remanejar, Desfecho
    │   │   ├── hooks/            # usePacientes.ts (estado, ciclo clínico e mutações)
    │   │   ├── mocks/            # Fixtures sintéticas exclusivas de DEV (tree-shaken em dist/)
    │   │   ├── pages/            # PacientesPage.tsx (/pacientes)
    │   │   ├── types/            # Contratos puros de cadastro e acompanhamento (paciente.ts)
    │   │   └── utils/            # Regras de filtro/conflito/CSV seguro e validações inline
    │   └── triagem/              # Domínio de processo (importa de paciente somente via fachada index.ts)
    │       ├── components/       # Fila (tabela/cards), Triagem, Vincular psicólogo, Desfecho, Cadastro 3 etapas
    │       ├── config/           # Opções exclusivas de prioridade da triagem
    │       ├── hooks/            # useFilaTriagem.ts
    │       ├── mocks/            # Fixtures sintéticas exclusivas de DEV (tree-shaken em dist/)
    │       ├── pages/            # FilaTriagemPage.tsx (/fila-triagem) e InscricaoAcolhimentoPage.tsx
    │       ├── types/            # QueuePatient extends PatientRegistrationData e tipos da fila
    │       └── utils/            # Compatibilidade de horários, ordenação, CSV seguro e validação
    ├── shared/                   # Camada transversal reutilizável (zero imports de modules/)
    │   ├── api/                  # httpClient.ts (Bearer em memória, mutex refresh, CSRF, 401/403, timeout)
    │   ├── components/           # ui/ (Design System), layout/ (AppShell, Sidebar), auth/ (<Can>), status/ (403/404)
    │   ├── contexts/             # AuthContext.tsx e ThemeContext.tsx
    │   ├── hooks/                # useAuth.ts, useRBAC.ts e useTheme.ts
    │   ├── mocks/                # users.ts (perfis sintéticos exclusivos de DEV)
    │   ├── types/                # auth.ts, permissions.ts, schedule.ts, theme.ts, async.ts
    │   └── utils/                # cn, date, document, download (CSV seguro), initials, navigation, schedule
    ├── styles/                   # design-tokens.css, themes.css e global.css (DESIGN_v3.md v3.1)
    └── test/                     # setup.ts para Vitest + @testing-library/jest-dom
```

---

## 5. Estado Atual do Desenvolvimento

### Já implementado e validado

- **Design System `DESIGN_v3.md` (v3.1) & Dark Mode:**
  - Tokens semânticos 100% centralizados (`0` cores hex hardcoded fora de `design-tokens.css`), contraste validado WCAG 2.2 AA em Light e Dark Mode e controle exclusivo de tema (`Claro`, `Escuro`, `Sistema`) em **Meu Perfil → Preferências de Interface**.
- **Infraestrutura, Navegação e RBAC:**
  - `AppShell` com `Sidebar` responsiva (expandida `256px`, Rail `72px` via `Ctrl+B`/`⌘B` e drawer mobile).
  - Proteção de rotas (`RoleGuard`), controle granular de UI (`<Can>`), páginas de status (`/403`, `/404`) e code-splitting por rota (`index.js` em ~367 kB).
- **Telas de Conta e Acesso:**
  - **Login (`/login`)** e **Recuperar Senha (`/recuperar-senha`)** com validação segura de redirecionamento pós-login (anti-Open Redirect) e seletor de perfis DEV eliminado do bundle de produção.
  - **Painel Inicial (`/inicio`)** e **Meu Perfil (`/meu-perfil`)**.
  - **Inscrição para Acolhimento (`/inscricao-acolhimento`)** com rota pública reservada (placeholder).
- **Módulo Triagem (`/fila-triagem`):**
  - Listagem responsiva (tabela desktop + cards mobile), busca e filtros combináveis (`Prioridade`, `Documentação`, `Situação/Origem`), chips de filtro ativos, ordenação, paginação e exportação CSV operacional com proteção contra CSV Formula Injection.
  - Drawers completos: **Triagem** (3 abas: `Dados cadastrais` com edição inline, `Documentação` com anexo categorizado por tipo e `Parecer de triagem`), **Vincular psicólogo** (compatibilidade de modalidade/horários), **Registrar desfecho** (confirmação em 2 etapas) e **Cadastrar paciente na fila** (wizard em 3 etapas com validação inline por campo).
- **Módulo Pacientes (`/pacientes`):**
  - Escopo automático por perfil (`PSICOLOGO_VOLUNTARIO` vê apenas seus vinculados; `COORDENACAO_TECNICA` e `COORDENACAO_ADMINISTRATIVA` têm visão global; `ADMIN_TI` bloqueado em `/403`).
  - Tabela/cards com progresso do ciclo (`X/12`), busca, filtros (`Status`, `Psicólogo`), paginação e exportação CSV sem dados clínicos.
  - Drawers completos: **Prontuário clínico / Ficha cadastral** (com sigilo CFP/LGPD ocultando anamnese/relatos para perfil administrativo, bloqueio de edição em ciclos `Concluído`/`Interrompido`, registro de evolução/anamnese e gestão/solicitação de `+1` sessão), **Remanejar psicólogo e horário** (verificação de vagas e choque de horário) e **Registrar desfecho** (diferenciado por perfil).
- **Hardening AppSec & Testes Automatizados:**
  - `httpClient.ts` preparado para `Authorization: Bearer` em memória, renovação *single-flight* (mutex) em `401`, envio automático de `X-XSRF-TOKEN`, tratamento de `409 Conflict`, timeout (`15s`) e `AbortSignal`; `AuthContext.tsx` conectado ao redirecionamento global `401` (`/login`) e `403` (`/403`).
  - **30 testes automatizados** em 6 arquivos (`httpClient`, `permissions`, `pacientes`, `PatientEvolutionTab`, `triagem`, `security`), com `lint`, `test`, `typecheck` e `build` passando com zero erros e **zero fixtures sintéticas no bundle `dist/`**.

---

## 6. Roadmap / Checklist de Pendências (Próximos Passos)

### Telas e Módulos Operacionais
- [ ] Migrar o formulário público completo de **Inscrição para Acolhimento** (`/inscricao-acolhimento`).
- [ ] Implementar a tela de **Agenda / Atendimentos** (`/agenda`) com grade semanal (`06h–22h`), visão diária mobile e lista.
- [ ] Implementar a gestão de **Psicólogos Voluntários** (`/psicologos-voluntarios`), onboarding e homologação.
- [ ] Implementar as telas administrativas restantes: **Perfis** (`/perfis`), **Gestão de Acessos** (`/gestao-acessos`), **Documentos** (`/modelos-documentos`) e **Configurações** (`/configuracoes`).
- [ ] Evoluir o **Painel Inicial (`/inicio`)** com indicadores e alertas reais alimentados pela API (conforme o perfil autenticado).

### Integração com o Back-end Spring Boot (REST + Spring Security + JWT)
- [ ] Criar os serviços de domínio (`authService.ts`, `triagemService.ts`, `pacienteService.ts`) alinhados ao contrato OpenAPI/Swagger do Spring Boot e substituir as fontes em memória dos hooks (`useFilaTriagem.ts`, `usePacientes.ts`).
- [ ] Conectar o fluxo real de autenticação no `AuthContext.tsx` e `LoginPage.tsx`: login com credenciais, hidratação de sessão no `F5` (`isLoading` → endpoint `/me` ou `/refresh`), armazenamento do *Access Token* exclusivamente em memória, renovação via `onRefreshToken` e revogação no `logout()`.
- [ ] Validar em conjunto com o back-end a política de CORS (`Access-Control-Allow-Credentials`), cookies `HttpOnly` (`Secure`, `SameSite`) e CSRF (`XSRF-TOKEN`).
- [ ] Sincronizar a planilha oficial [`docs/AcolherDigital_MatrizRastreabilidadeRBAC.xlsx`](../docs/AcolherDigital_MatrizRastreabilidadeRBAC.xlsx) com a permissão `fila_triagem.triar_vincular` aprovada para `COORDENACAO_ADMINISTRATIVA`.

### Infraestrutura e Deploy em Produção
- [ ] Criar `frontend/.env.example` documentando `VITE_API_BASE_URL` e eventuais variáveis públicas definitivas.
- [ ] Configurar o deploy de produção do front-end na **Vercel** apontando `VITE_API_BASE_URL` para a API na **VPS via HTTPS** (com rewrites SPA para `index.html`).
- [ ] Configurar cabeçalhos HTTP de segurança na Vercel / proxy reverso (`Content-Security-Policy` sem `unsafe-inline`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` e `Referrer-Policy: no-referrer`).
