# AcolherDigital — CACS

Plataforma de gestão institucional e clínica desenvolvida para apoiar o atendimento psicológico voluntário (psicoterapia breve) do **Complexo Assistencial Cairbar Schutel (CACS)**, em conformidade com as diretrizes de sigilo profissional do **CFP** e da **LGPD**.

Este repositório reúne o protótipo interativo original em `prototipo/` e a aplicação front-end em **React + Vite + TypeScript** no diretório `frontend/`.

> **Documentação detalhada do front-end:** para detalhes de arquitetura, variáveis de ambiente, estado dos módulos e roadmap técnico, consulte [`frontend/README.md`](./frontend/README.md).

---

## Tecnologias Utilizadas (Front-end)

- **React 19** + **TypeScript 5** (modo estrito)
- **Vite 8** (com *code-splitting* por rota)
- **React Router DOM 7**
- **Tailwind CSS 4** (`@tailwindcss/vite`) integrado aos tokens CSS (Light e Dark Mode)
- **Phosphor Icons** (`@phosphor-icons/react`)
- **ESLint 10** + **Vitest 5** + **React Testing Library** (`jsdom`)
- **Fetch API** centralizada em `frontend/src/shared/api/httpClient.ts` (pronta para integração com o backend Spring Boot)

---

## Pré-requisitos

- **Node.js** `20+` (validado em `v24.18.0`)
- **npm** `10+` (validado em `v11.16.0`)

---

## Como Baixar o Repositório

```bash
git clone https://github.com/Yokoyamayy/acolher-digital.git
cd acolher-digital
```

---

## Instalação e Execução (Front-end)

```bash
cd frontend
npm install
npm run dev
```

### Comandos disponíveis (`frontend/`)

| Comando | Finalidade |
|---|---|
| `npm run dev` | Inicia o servidor de desenvolvimento Vite (padrão em `http://localhost:5173`) |
| `npm run lint` | Executa o ESLint em `src/` |
| `npm run typecheck` | Executa a checagem estrita de tipos TypeScript (`tsc -b`) |
| `npm run test` | Executa a suíte de testes unitários e de componentes com Vitest (`vitest run`) |
| `npm run test:watch` | Executa o Vitest em modo interativo (*watch*) |
| `npm run build` | Valida tipos TypeScript e gera o bundle de produção em `frontend/dist/` |
| `npm run preview` | Serve localmente o build de produção gerado em `frontend/dist/` |

---

## Estrutura Geral do Repositório

```text
acolher-digital/
├── backend/                  # Diretório reservado para a futura API Spring Boot
├── docs/                     # Documentação de referência (arquivos locais ignorados no Git)
├── prototipo/                # Protótipo interativo original (HTML/CSS/JS)
│   ├── prototipo.html        # Aplicação principal do protótipo
│   └── src/
│       ├── assets/images/    # Logotipos e ativos visuais do protótipo
│       └── config/roles.js   # Definição de perfis e regras RBAC do protótipo
├── frontend/                 # Aplicação front-end definitiva (React + Vite + TypeScript)
│   ├── .gitignore            # Regras de arquivos ignorados do front-end
│   ├── README.md             # Guia técnico detalhado e roadmap do front-end
│   ├── public/               # Favicon oficial do CACS e theme-init.js (anti-FOUC)
│   └── src/
│       ├── app/              # App.tsx, providers.tsx, AppRoutes.tsx e RoleGuard.tsx
│       ├── assets/brand/     # Símbolo e assinaturas oficiais do CACS
│       ├── config/           # env.ts, roles.ts, permissions.ts, navigation.ts e cadastros.ts
│       ├── modules/          # Domínios funcionais (auth, dashboard, usuario, paciente, triagem)
│       ├── shared/           # API, componentes UI/layout/RBAC, contextos, hooks, mocks DEV, tipos e utilitários
│       ├── styles/           # design-tokens.css, themes.css e global.css
│       └── test/             # Setup global do Vitest + Testing Library
└── README.md
```

---

## Observações sobre Autenticação Simulada e RBAC

- **Exclusivo de desenvolvimento (`import.meta.env.DEV`):** a seleção dos perfis oficiais (`ADMIN_TI`, `PSICOLOGO_VOLUNTARIO`, `COORDENACAO_TECNICA` e `COORDENACAO_ADMINISTRATIVA`) utiliza fixtures 100% sintéticas e existe somente em ambiente de desenvolvimento.
- **Eliminação em produção:** nos builds de produção (`npm run build`), o seletor de perfis simulados e as fixtures de desenvolvimento são removidos por *tree-shaking*.
- **Persistência restrita:** em ambiente DEV, apenas o identificador do perfil simulado (`acolher_dev_role`) e preferências de interface (tema e recolhimento da Sidebar) são gravados no `localStorage`. Nenhum dado clínico, dado real de paciente ou token JWT fictício é armazenado.
- **Segurança e sigilo clínico:** o RBAC no front-end (`RoleGuard` e `<Can>`) organiza a navegação e a interface seguindo o princípio de menor privilégio (vedando `prontuario.*` a perfis administrativos e TI), mas **não substitui** a autenticação e a autorização definitivas no backend Spring Boot.

---

## Acesso ao Protótipo Original

O protótipo original está preservado em `prototipo/` e não requer instalação de dependências (basta conexão à internet para os CDNs):

1. Abra diretamente `prototipo/prototipo.html` no navegador (duplo clique), ou
2. Opcionalmente, sirva localmente com:

```bash
cd prototipo
python3 -m http.server 8080
```

Depois, acesse **`http://localhost:8080/prototipo.html`**.
