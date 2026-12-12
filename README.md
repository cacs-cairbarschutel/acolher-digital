# AcolherDigital — CACS

Plataforma de gestão institucional e clínica desenvolvida para apoiar o atendimento psicológico voluntário (psicoterapia breve) do **Complexo Assistencial Cairbar Schutel (CACS)**, em conformidade com as diretrizes de sigilo profissional do **CFP** e da **LGPD**.

Este repositório reúne:
- **`frontend/`**: aplicação web definitiva em **React + Vite + TypeScript** (etapa atualmente em desenvolvimento avançado).
- **`backend/`**: diretório reservado para a API REST em **Java 23 + Spring Boot 3.x + MySQL 8.x** (próxima etapa de implementação e integração).
- **`prototipo/`**: protótipo interativo original (HTML/CSS/JS) preservado como referência histórica.

> **Guia técnico detalhado do front-end:** consulte [`frontend/README.md`](./frontend/README.md) para detalhes da arquitetura modular, contratos de API, variáveis de ambiente e roadmap completo.

---

## Etapa Atual do Projeto

O projeto encontra-se na **etapa de consolidação do front-end e preparação para integração com a API REST Spring Boot (`/api/v1`)**:

- **Concluído no front-end:**
  - Design System oficial (`DESIGN.md`) com suporte completo a **Modo Claro, Escuro e Sistema** (contraste WCAG 2.1 AA).
  - Infraestrutura de roteamento com *code-splitting* (`React.lazy`), cliente HTTP centralizado (`Bearer JWT`, RFC 7807 `ProblemDetail`, streaming autenticado de `Blob` PDF) e controle de acesso RBAC (`RoleGuard` e `<Can>`).
  - **Autenticação completa:** Login (`/login`) com suporte a **MFA de dupla custódia para `ADMIN_TI`**, solicitação de recuperação (`/recuperar-senha`) e redefinição de senha via token (`/redefinir-senha`).
  - **Formulários públicos de inscrição:**
    - **Inscrição de Pacientes** (`/inscricao-acolhimento` e `/inscricao-paciente`): 4 etapas com `email`, `sexo` e contato de emergência desmembrado obrigatórios, consulta automática de CEP editável (ViaCEP/BrasilAPI), regra dinâmica de menoridade (`<= 15 anos` com responsável legal, upload obrigatório em PDF e trava presencial `RN-13`) e aceite LGPD.
    - **Inscrição de Psicólogos Voluntários** (`/inscricao-voluntario`): 4 etapas com identificação, endereço com consulta automática de CEP editável, perfil profissional/CRP, grade semanal de disponibilidade e aceite LGPD.
  - **Módulos operacionais autenticados:**
    - **Fila de Triagem (`/fila-triagem`)**: listagem, filtros, ordenação, exportação Excel (`.xlsx`), cadastro interno e Drawers de Triagem (com ciclo de vida documental e Ficha Cadastral em PDF), Vincular Psicólogo e Desfecho.
    - **Pacientes (`/pacientes`)**: prontuário/ficha cadastral com sigilo CFP/LGPD, ciclo de 12 sessões (trava sequencial `RN-02`, retificação `RN-08`), gestão documental, remanejamento, desfecho e exportação Excel (`.xlsx`) / Ficha e Breve Relato em PDF.
    - **Psicólogos Voluntários (`/psicologos-voluntarios`)**: listagem, filtros, aprovação/ativação/desligamento, grade de disponibilidade e gestão documental (`PENDENTE_ASSINATURA`, `ASSINADO`, `VIGENTE` com download autenticado de minutas/PDFs e upload validado até 10 MB).
    - **Painel Inicial (`/inicio`)** e **Meu Perfil (`/meu-perfil`)** (com gestão de documentos do voluntário e preferências de tema).
  - **Qualidade:** suíte com **18 arquivos e 88 testes automatizados** (`Vitest` + `React Testing Library`), `ESLint`, `TypeScript` e `Vite build` passando sem erros.
- **Próximas etapas:**
  - Implementação das telas restantes no front-end (`Agenda`, `Perfis`, `Gestão de Acessos`, `Modelos de Documentos`, `Configurações` e `Dashboard` com indicadores reais).
  - Desenvolvimento da API REST no diretório `backend/` (Spring Boot + Spring Security + MySQL + Flyway + Google Drive) e substituição das fixtures de desenvolvimento pelas chamadas reais.

---

## Pré-requisitos

- **Node.js** `20+` (validado em `v24.18.0`)
- **npm** `10+` (validado em `v11.16.0`)

---

## Como Executar o Projeto

### 1. Clonar o repositório

```bash
git clone https://github.com/cacs-cairbarschutel/acolher-digital.git
cd acolher-digital
```

### 2. Instalar dependências e iniciar o front-end

```bash
cd frontend
npm install
npm run dev
```

Após iniciar, a aplicação ficará acessível em **`http://localhost:5173`**.

- **Variável de ambiente (opcional em desenvolvimento):** para apontar o front-end para uma API Spring Boot rodando localmente, crie `frontend/.env.local` com:
  ```env
  VITE_API_BASE_URL=http://localhost:8080
  ```
- **Acesso rápido em ambiente `DEV`:** na tela `/login`, há um seletor de perfis simulados (exclusivo de desenvolvimento e removido automaticamente no build de produção) para explorar a interface como `ADMIN_TI`, `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA` ou `PSICOLOGO_VOLUNTARIO`.

### 3. Principais rotas disponíveis

| Tipo | Rota | Tela |
|---|---|---|
| Pública | `/login` | Login da equipe (e etapa MFA para `ADMIN_TI`) |
| Pública | `/recuperar-senha` · `/redefinir-senha` | Fluxo completo de redefinição de senha |
| Pública | `/inscricao-acolhimento` | Inscrição pública de pacientes/assistidos |
| Pública | `/inscricao-voluntario` | Inscrição pública de psicólogos voluntários |
| Autenticada | `/inicio` | Painel inicial por perfil |
| Autenticada | `/fila-triagem` | Fila de Triagem e vinculação |
| Autenticada | `/pacientes` | Gestão de Pacientes e Prontuário/Ciclo |
| Autenticada | `/psicologos-voluntarios` | Gestão e homologação de Psicólogos Voluntários |
| Autenticada | `/meu-perfil` | Meu Perfil, Documentos e Tema (Claro/Escuro) |

### 4. Comandos disponíveis (`frontend/`)

| Comando | Finalidade |
|---|---|
| `npm run dev` | Inicia o servidor de desenvolvimento Vite (`http://localhost:5173`) |
| `npm run lint` | Executa o ESLint em `src/` |
| `npm run typecheck` | Executa a verificação de tipos TypeScript (`tsc -b`) |
| `npm run test` | Executa toda a suíte de testes automatizados (`vitest run`) |
| `npm run test:watch` | Executa o Vitest em modo interativo (*watch*) |
| `npm run build` | Valida tipos TypeScript e gera o bundle de produção em `frontend/dist/` |
| `npm run preview` | Serve localmente o build de produção gerado em `frontend/dist/` |

---

## Tecnologias Utilizadas (Front-end)

- **React 19** + **TypeScript 5**
- **Vite 8** (com *code-splitting* por rota)
- **React Router DOM 7**
- **Tailwind CSS 4** (`@tailwindcss/vite`) integrado aos tokens CSS (Light e Dark Mode)
- **Phosphor Icons** (`@phosphor-icons/react`)
- **jsPDF** (`jspdf`) e **write-excel-file** (`write-excel-file`) para exportação de fichas/relatos em PDF e planilhas operacionais `.xlsx`
- **ESLint 10** + **Vitest 5** + **React Testing Library** (`jsdom`)
- **Fetch API** centralizada em `frontend/src/shared/api/` (JWT, RFC 7807, streaming `Blob` PDF e consulta de CEP via ViaCEP/BrasilAPI)

---

## Estrutura Geral do Repositório

```text
acolher-digital/
├── backend/                  # Diretório reservado para a API Spring Boot (próxima etapa)
├── docs/                     # Documentação oficial de engenharia (SRS, DATA_MODEL, ARCHITECTURE, API_CONTRACTS, DESIGN, SKILLS)
├── prototipo/                # Protótipo interativo original (HTML/CSS/JS)
├── frontend/                 # Aplicação front-end definitiva (React + Vite + TypeScript)
│   ├── README.md             # Guia técnico completo do front-end e roadmap
│   ├── public/               # Favicon oficial do CACS e theme-init.js (anti-FOUC)
│   └── src/
│       ├── app/              # App.tsx, providers.tsx, AppRoutes.tsx e RoleGuard.tsx
│       ├── assets/brand/     # Símbolo e assinaturas oficiais do CACS
│       ├── config/           # env.ts, roles.ts, permissions.ts, navigation.ts e cadastros.ts
│       ├── modules/          # Domínios funcionais (auth, colaboradores, dashboard, paciente, triagem, usuario)
│       ├── shared/           # API (HTTP/Documentos/CEP), UI, layout, RBAC, contextos, hooks, tipos e utilitários
│       ├── styles/           # design-tokens.css, themes.css e global.css
│       └── test/             # Setup global do Vitest + Testing Library
└── README.md
```

---

## Segurança, RBAC e Sigilo Clínico

- **Separação DEV vs. Produção:** o seletor de perfis simulados e as fixtures sintéticas existem apenas sob `import.meta.env.DEV` e são eliminados por *tree-shaking* no `npm run build`.
- **LGPD no navegador:** nenhum dado clínico, senha, CPF ou token JWT é persistido em `localStorage`/`sessionStorage`; apenas preferências de interface (tema e estado da Sidebar) são salvas.
- **Defesa em profundidade:** o RBAC no front-end (`RoleGuard` e `<Can>`) organiza a experiência e oculta dados clínicos de perfis administrativos e TI, mas a autorização definitiva será aplicada pelo Spring Security no back-end.

---

## Acesso ao Protótipo Original

O protótipo original segue preservado em `prototipo/` (não requer instalação de dependências):

```bash
cd prototipo
python3 -m http.server 8080
```

Depois, abra **`http://localhost:8080/prototipo.html`** no navegador.
