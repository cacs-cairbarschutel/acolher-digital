# AcolherDigital — Front-end (`frontend/`)

Aplicação web do **AcolherDigital**, plataforma de gestão institucional e clínica desenvolvida para apoiar o atendimento psicológico voluntário (psicoterapia breve) do **Complexo Assistencial Cairbar Schutel (CACS)**, em conformidade com as diretrizes de sigilo profissional do **CFP** e da **LGPD**.

Este documento serve como guia técnico de *onboarding*, referência de comandos de execução e acompanhamento do estágio atual de desenvolvimento do front-end.

---

## 1. Visão Geral e Stack Tecnológica

O front-end adota uma arquitetura **modular orientada a domínios (DDD)** alinhada ao modelo de dados (`docs/DATA_MODEL.md`), aos contratos REST `/api/v1` (`docs/API_CONTRACTS.md`) e às diretrizes de engenharia (`docs/SKILLS-frontend.md`), com fronteiras claras entre camadas (`app` → `modules` → `shared`/`config`) e aderência total ao Design System (`docs/DESIGN.md`, Light e Dark Mode).

| Categoria | Tecnologia / Padrão | Versão no projeto |
|---|---|---|
| **UI & Linguagem** | React + TypeScript (zero `any`, identificadores em Português nos módulos novos) | React `19.3.1` · TypeScript `~5.9.3` |
| **Build & Dev Server** | Vite (com *code-splitting* por rota via `React.lazy`) | Vite `8.4.0` |
| **Estilização** | Tailwind CSS v4 (`@tailwindcss/vite`) + tokens CSS semânticos | Tailwind CSS `4.3.5` |
| **Ícones** | Phosphor Icons (`@phosphor-icons/react`) | `2.1.10` |
| **Roteamento & RBAC** | React Router DOM + `RoleGuard` + `<Can>` + matriz RBAC centralizada | React Router DOM `7.18.7` |
| **Exportação de Arquivos** | PDF real (`%PDF-`) via `jspdf` + planilhas Excel (`.xlsx`) via `write-excel-file` | `jspdf 4.2.1` · `write-excel-file 4.1.1` |
| **Tema (Light / Dark)** | Tokens WCAG 2.1 AA (`Claro`, `Escuro` e `Sistema`) + anti-FOUC compatível com CSP | `public/theme-init.js` |
| **Qualidade & Testes** | ESLint (flat config) + Vitest + React Testing Library (`jsdom`) | ESLint `10.16.0` · Vitest `5.1.2` |
| **Comunicação HTTP** | Fetch API encapsulada em `src/shared/api/` (JWT, RFC 7807, `Blob` PDF, ViaCEP/BrasilAPI) | Nativo |

---

## 2. Pré-requisitos e Configuração de Ambiente

### Pré-requisitos

- **Node.js** `20+` (validado em `v24.18.0`)
- **npm** `10+` (validado em `v11.16.0`)

### Variáveis de Ambiente

As variáveis de ambiente são centralizadas e validadas em [`src/config/env.ts`](./src/config/env.ts). Para apontar o front-end para uma API Spring Boot local ou remota, crie um arquivo `.env.local` (ou `.env`) na raiz de `frontend/`:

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

Execute os comandos dentro do diretório `frontend/`:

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

A aplicação ficará disponível em **`http://localhost:5173`**. Em ambiente `DEV` (`import.meta.env.DEV`), a tela `/login` exibe o **seletor de perfis simulados** (com fixtures 100% sintéticas) para testar os quatro perfis oficiais do RBAC (`ADMIN_TI`, `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA` e `PSICOLOGO_VOLUNTARIO`).

### Scripts de qualidade, testes e produção

| Comando | Descrição |
|---|---|
| `npm run lint` | Executa o ESLint em `src/` (`no-console: error`, `no-explicit-any: error`, regras de React Hooks) |
| `npm run typecheck` | Executa verificação de tipos TypeScript (`tsc -b`) |
| `npm run test` | Executa a suíte completa de testes unitários e de componentes com Vitest (`vitest run`) |
| `npm run test:watch` | Executa o Vitest em modo interativo (*watch*) |
| `npm run build` | Valida tipos (`tsc -b`) e gera o bundle de produção otimizado em `dist/` (com *tree-shaking* das fixtures de DEV) |
| `npm run preview` | Serve localmente o build gerado em `dist/` para pré-visualização |

---

## 4. Estrutura de Pastas (`src/`)

```text
frontend/
├── index.html                        # Documento base com fontes oficiais e script anti-FOUC
├── public/
│   ├── logo-cacs-symbol.png          # Favicon institucional do CACS
│   └── theme-init.js                 # Inicialização síncrona de tema (compatível com CSP estrita)
├── eslint.config.js                  # Configuração ESLint (TS + React Hooks + no-console)
├── vitest.config.ts                  # Configuração Vitest + jsdom
└── src/
    ├── main.tsx                      # Ponto de entrada React
    ├── app/                          # Bootstrap, providers globais, roteamento lazy e RoleGuard
    │   ├── App.tsx
    │   ├── AppRoutes.tsx             # Rotas públicas e protegidas com React.lazy + Suspense
    │   ├── RoleGuard.tsx             # Guarda de autenticação e RBAC (redireciona /login ou /403)
    │   └── providers.tsx             # Composição de ThemeProvider, BrowserRouter e AuthProvider
    ├── assets/brand/                 # Símbolo e assinaturas visuais oficiais do CACS
    ├── config/                       # Contratos estáticos (zero imports de modules/)
    │   ├── env.ts                    # Leitura e sanitização de VITE_API_BASE_URL
    │   ├── roles.ts                  # Metadados dos 4 perfis oficiais
    │   ├── permissions.ts            # Matriz RBAC centralizada (bloqueia prontuario.* para TI/Admin)
    │   ├── navigation.ts             # Itens oficiais da Sidebar e requisitos de acesso
    │   └── cadastros.ts              # Catálogos canônicos (UF, sexo, escolaridade, grade 06h–22h)
    ├── modules/                      # Domínios funcionais (DDD)
    │   ├── auth/                     # Login + MFA duplo ADMIN_TI (/login), Recuperar (/recuperar-senha) e Redefinir (/redefinir-senha)
    │   ├── colaboradores/            # Gestão de Psicólogos Voluntários (/psicologos-voluntarios) e Inscrição Pública (/inscricao-voluntario)
    │   ├── dashboard/                # Painel inicial (/inicio)
    │   ├── usuario/                  # Meu Perfil (/meu-perfil), Meus Documentos e Preferências de Tema
    │   ├── paciente/                 # Domínio base (fachada pública em index.ts; zero imports de triagem)
    │   │   ├── components/           # Tabela/cards, Prontuário/Ficha, Evolução, Documentos, Remanejar, Desfecho e EtapasInscricaoPaciente
    │   │   ├── hooks/                # usePacientes.ts e useInscricaoPaciente.ts
    │   │   ├── mocks/                # Fixtures sintéticas exclusivas de DEV (tree-shaken em dist/)
    │   │   ├── pages/                # PacientesPage.tsx (/pacientes) e PaginaInscricaoPaciente.tsx (/inscricao-acolhimento)
    │   │   ├── services/             # inscricaoPacienteServico.ts
    │   │   ├── types/                # paciente.ts e inscricaoPaciente.ts
    │   │   └── utils/                # contatoEmergencia, documentosPaciente, patientExports, pacienteValidation, validacaoInscricaoPaciente
    │   └── triagem/                  # Domínio de processo (importa de paciente somente via fachada index.ts)
    │       ├── components/           # Fila (tabela/cards), Triagem, Vincular psicólogo, Desfecho, Cadastro 3 etapas
    │       ├── config/               # Opções exclusivas de prioridade da triagem
    │       ├── hooks/                # useFilaTriagem.ts
    │       ├── mocks/                # Fixtures sintéticas exclusivas de DEV (tree-shaken em dist/)
    │       ├── pages/                # FilaTriagemPage.tsx (/fila-triagem)
    │       ├── services/             # Serviços de fila/triagem
    │       ├── types/                # QueuePatient extends PatientRegistrationData e tipos da fila
    │       └── utils/                # Compatibilidade de horários, ordenação, exportação Excel e validação
    ├── shared/                       # Camada transversal reutilizável (zero imports de modules/)
    │   ├── api/                      # httpClient.ts, problemaRfc7807.ts, documentosServico.ts, cepServico.ts
    │   ├── components/               # ui/ (PainelGestaoDocumentos, CampoUploadPdf, CamposEnderecoCep, EditorDisponibilidadeSemanal, BadgeStatusDocumento...), layout/, auth/, status/
    │   ├── contexts/                 # AuthContext.tsx e ThemeContext.tsx
    │   ├── hooks/                    # useAuth.ts, useRBAC.ts, useTheme.ts, useConsultaCep.ts
    │   ├── mocks/                    # users.ts (perfis sintéticos exclusivos de DEV)
    │   ├── types/                    # auth.ts, documento.ts, permissions.ts, schedule.ts, theme.ts, async.ts
    │   └── utils/                    # cn, date, document, download, excelExport, pdfExport, validacaoPdf, initials, navigation, schedule
    ├── styles/                       # design-tokens.css, themes.css e global.css
    └── test/                         # setup.ts para Vitest + @testing-library/jest-dom
```

---

## 5. Estado da Etapa Atual

### Já implementado e validado

- **Design System & Dark Mode:**
  - Tokens semânticos 100% centralizados (zero cores hardcoded fora de `design-tokens.css`), contraste WCAG 2.1 AA em Light e Dark Mode e seletor exclusivo de tema (`Claro`, `Escuro`, `Sistema`) em **Meu Perfil → Preferências de Interface**.
- **Infraestrutura, Navegação e RBAC:**
  - `AppShell` com `Sidebar` responsiva (expandida `256px`, Rail `72px` via `Ctrl+B`/`⌘B` e drawer mobile), `RoleGuard`, `<Can>`, páginas `/403` e `/404` e *code-splitting* por rota.
- **Módulo Autenticação (`modules/auth`):**
  - **Login (`/login`):** validação de credenciais, visualização acessível de senha, tratamento RFC 7807 (`401` vs. `423 Locked`), fluxo em duas etapas para **MFA de dupla custódia do `ADMIN_TI`** (`tokenDesafioMfa` + `token1` + `token2` → `POST /api/v1/autenticacao/mfa/verificar`) e proteção anti-Open Redirect.
  - **Recuperação e Redefinição de Senha (`/recuperar-senha` e `/redefinir-senha`):** confirmação neutra anti-enumeração, leitura de `token` da URL, indicador visual de requisitos mínimos de senha forte e recuperação amigável para token expirado/utilizado.
- **Formulários Públicos de Inscrição:**
  - **Inscrição de Pacientes (`/inscricao-acolhimento` e `/inscricao-paciente`):** wizard em 4 etapas com `email`, `sexo` e contato de emergência desmembrado (`Nome e parentesco` + `Telefone` concatenados para o contrato da API) obrigatórios; regra dinâmica de menoridade (`<= 15 anos`) exigindo dados e PDF do responsável legal e travando modalidade `PRESENCIAL` (`RN-13`); preenchimento automático de endereço via **CEP editável** (ViaCEP com *fallback* BrasilAPI); grade semanal de disponibilidade e consentimento LGPD (`POST /api/v1/publico/inscricoes/pacientes`).
  - **Inscrição de Psicólogos Voluntários (`/inscricao-voluntario`):** wizard em 4 etapas com identificação civil, endereço com **CEP editável** (`CamposEnderecoCep`), perfil clínico/CRP, grade semanal de disponibilidade e consentimento LGPD (`POST /api/v1/publico/inscricoes/voluntarios`).
- **Módulo Fila de Triagem (`/fila-triagem`):**
  - Listagem responsiva (tabela desktop + cards mobile), busca, filtros combináveis (`Prioridade`, `Documentação`, `Situação/Origem`), ordenação, paginação e exportação **Excel (`.xlsx`)** estritamente operacional.
  - Drawers completos: **Triagem** (`Dados cadastrais` com edição inline sincronizada, `Documentação` com ciclo de vida documental, `Parecer de triagem` e botão **Baixar ficha PDF**), **Vincular psicólogo**, **Registrar desfecho** e **Cadastrar paciente na fila** (wizard 3 etapas).
- **Módulo Pacientes (`/pacientes`):**
  - Escopo automático por perfil (`PSICOLOGO_VOLUNTARIO` vê apenas seus vinculados; `COORDENACAO_TECNICA` e `COORDENACAO_ADMINISTRATIVA` têm visão global; `ADMIN_TI` bloqueado em `/403`).
  - Tabela/cards com progresso do ciclo (`X/12`), busca, filtros, paginação e exportação **Excel (`.xlsx`)** sem dados clínicos.
  - Drawers completos: **Prontuário clínico / Ficha cadastral** (sigilo CFP/LGPD, trava sequencial `RN-02`, retificação versionada `RN-08`, gestão de sessões extras, ciclo de vida documental e botões **Baixar ficha** e **Baixar breve relato** em PDF), **Remanejar psicólogo e horário** e **Registrar desfecho**.
- **Módulo Psicólogos Voluntários (`/psicologos-voluntarios`):**
  - Listagem com busca por nome/CRP, filtros por status (`PENDENTE_VALIDACAO`, `ATIVO`, `INATIVO`), especialidade e modalidade (`PRESENCIAL`, `ONLINE`, `HIBRIDO`).
  - Drawer de detalhes com dados cadastrais, grade semanal de disponibilidade, ações de aprovação/ativação/desligamento (com modal de confirmação sobre revogação imediata de acesso `RN-05`) e gestão documental completa.
- **Gestão Unificada do Ciclo de Vida Documental (`src/shared/`):**
  - Componente compartilhado `PainelGestaoDocumentos` utilizado nos Drawers de **Pacientes**, **Triagem**, **Psicólogos Voluntários** e **Meu Perfil**:
    - Badges acessíveis (ícone + texto + cor): `PENDENTE_ASSINATURA` (*Aguardando assinatura*), `ASSINADO` (*Assinado*) e `VIGENTE` (*Vigente / Anexado*).
    - Ações por estado: **Baixar Minuta (PDF)** + **Anexar Versão Assinada (PDF)** para documentos pendentes; **Baixar PDF** autenticado (`Blob` via `GET /api/v1/documentos/{id}/download`, nunca URL pública do Drive) para assinados/vigentes; validação client-side de `.pdf`, MIME, *magic bytes* `%PDF-` e limite de **10 MB**.
- **Qualidade & Testes Automatizados:**
  - **18 arquivos de teste / 88 testes automatizados** passando (`Vitest` + `React Testing Library`), cobrindo autenticação/MFA, redefinição de senha, permissões RBAC, cliente HTTP, painel documental, consulta de CEP, validações e fluxos completos de inscrição, colaboradores, pacientes e triagem.
  - `npm run lint`, `npm run typecheck`, `npm run test` e `npm run build` passando com zero erros e **zero vazamento de fixtures DEV** no bundle `dist/`.

---

## 6. Roadmap / Checklist de Pendências (Próximos Passos)

### Telas e Módulos Operacionais
- [ ] Implementar a tela de **Agenda / Atendimentos** (`/agenda`) com grade semanal (`06h–22h`), visão diária mobile e links Google Meet.
- [ ] Implementar as telas administrativas restantes: **Perfis** (`/perfis`), **Gestão de Acessos** (`/gestao-acessos`), **Modelos de Documentos** (`/modelos-documentos`) e **Configurações / Logs de Auditoria** (`/configuracoes`).
- [ ] Evoluir o **Painel Inicial (`/inicio`)** com indicadores e alertas reais alimentados pela API (conforme o perfil autenticado).

### Integração com o Back-end Spring Boot (REST + Spring Security + JWT)
- [ ] Substituir os fallbacks/mocks de desenvolvimento em `useFilaTriagem.ts`, `usePacientes.ts` e `useColaboradores.ts` pelos endpoints definitivos quando a API Spring Boot estiver no ar.
- [ ] Validar ponta a ponta o fluxo JWT + MFA do `ADMIN_TI`, CORS (`Access-Control-Allow-Credentials`), cookies/CSRF e streaming real de PDFs do Google Drive via `GET /api/v1/documentos/{id}/download`.
- [ ] Sincronizar a planilha oficial [`docs/AcolherDigital_MatrizRastreabilidadeRBAC.xlsx`](../docs/AcolherDigital_MatrizRastreabilidadeRBAC.xlsx) com eventuais ajustes finais de permissão aprovados.

### Infraestrutura e Deploy em Produção
- [ ] Criar `frontend/.env.example` documentando `VITE_API_BASE_URL` e eventuais variáveis públicas definitivas.
- [ ] Configurar o deploy de produção do front-end na **Vercel** apontando `VITE_API_BASE_URL` para a API na **VPS via HTTPS** (com rewrites SPA para `index.html`).
- [ ] Configurar cabeçalhos HTTP de segurança na Vercel / proxy reverso (`Content-Security-Policy` sem `unsafe-inline`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` e `Referrer-Policy: no-referrer`).
