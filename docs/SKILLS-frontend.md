# SKILLS.md — Diretrizes de Engenharia e UX Front-end (AcolherDigital)

> **Propósito:** Guia técnico e operacional enxuto, determinístico e sem redundâncias para agentes de IA e desenvolvedores do front-end do **AcolherDigital (CACS)**.
> **Stack:** React 18+ · Vite · TypeScript · Tailwind CSS (hospedado na **Vercel**).
> **Back-end:** Java 23 · Spring Boot 3.x · API RESTful `/api/v1` · JWT · RFC 7807 (`ProblemDetail`).

## 1. Hierarquia de Decisão e Governança

Em caso de dúvida ou conflito, siga rigorosamente esta ordem de autoridade:

1. **`SRS.md` e Regras de Negócio (`RN-01`..`RN-16`)**: Fonte canônica de requisitos, perfis RBAC e invariantes clínicas.
2. **`ARCHITECTURE.md` e Contratos da API (`/api/v1`)**: Fonte da verdade para endpoints, payloads, erros RFC 7807 e fluxos de segurança.
3. **`DESIGN_v3.md`**: Referência visual oficial (tokens de cor, tipografia, espaçamento, componentes e temas).
4. **Este `SKILLS-frontend.md`**: Padrões de arquitetura de apresentação, interação, acessibilidade e qualidade de código.

> **Regra de Ouro (Zero Alucinação):** Nunca invente endpoints, campos, perfis, fluxos clínicos ou bibliotecas. Se faltar definição no contrato da API, registre a lacuna explicitamente antes de implementar.

## 2. Padronização de Idioma no Código (Português)

Para maximizar a legibilidade e facilitar a manutenção futura por toda a equipe técnica e acadêmica, **todo o código de domínio e apresentação deve ser escrito em Português (sem acentos e sem cedilha em identificadores)**:

* **Componentes e Páginas (`PascalCase` em Português):** `FormularioPaciente.tsx`, `ListaSessoes.tsx`, `PainelCoordenacao.tsx`, `ModalRetificacaoEvolucao.tsx`.
* **Hooks (`camelCase` iniciando com `usar`):** `usarFormularioPaciente.ts`, `usarDownloadDocumento.ts`, `usarAutenticacao.ts`.
* **Serviços, Funções, Variáveis e Tipos (`camelCase` / `PascalCase` em Português):** `pacienteService.ts`, `buscarPacientesNaFila()`, `baixarArquivoPdf()`, `carregando`, `mensagemErro`, `dadosTriagem`, `PacienteRespostaDTO`.
* **Pastas de Domínio:** `autenticacao`, `colaboradores`, `pacientes`, `agenda`, `clinica`, `documentos`, `auditoria`, `painel` (evitando acentos/cedilha em nomes de diretórios e arquivos).
* **Exceções Naturais da Linguagem/Framework:** Mantenha em inglês apenas as primitivas do React/TypeScript/HTTP (`useState`, `useEffect`, `Props`, `async/await`, `id`, `status`).

## 3. Arquitetura da Camada de Apresentação e SOLID

Organize o código por **domínios de negócio** alinhados ao `DATA_MODEL.md` e `ARCHITECTURE.md`, aplicando SOLID de forma pragmática (sem *over-engineering* de camadas artificiais como `useCase` ou `repository` no front-end).

### 3.1 Estrutura de Diretórios Canônica

```text
src/
├── app/
│   ├── RotasAplicacao.tsx          # Rotas e GuardaPerfil (UX, não segurança)
│   └── layouts/                    # Shells autenticados por contexto
├── config/
│   ├── ambiente.ts                 # VITE_API_BASE_URL
│   └── perfis.ts                   # Espelho tipado da Matriz RBAC do SRS
├── compartilhado/
│   ├── api/clienteHttp.ts          # Cliente HTTP único (Bearer JWT, RFC 7807, Blob PDF)
│   ├── components/                 # UI atômica (Botao, CampoTexto, Badge, Drawer, Toast, <PodeAcessar />)
│   ├── contextos/AutenticacaoContexto.tsx
│   ├── hooks/                      # Hooks genéricos reutilizáveis
│   └── utils/                      # Formatação de data/hora, máscaras, sanitização
└── modulos/
    ├── autenticacao/               # Login, MFA duplo ADMIN_TI (token1 + token2) e reset de senha
    ├── colaboradores/              # Cadastro, homologação CRP/Termo e disponibilidade
    ├── pacientes/                  # Prontuário PRONT-XXXX, fila, triagem e match
    ├── agenda/                     # Sessões, reagendamento e links Google Meet
    ├── clinica/                    # Anamnese, 12 Breves Relatos, trava sequencial e retificação
    ├── documentos/                 # Ficha Cadastral, TCLE e Modelos em branco
    ├── auditoria/                  # Consulta de logs de auditoria
    └── painel/                     # Painéis operacionais por perfil
```

### 3.2 Regras de Dependência e SOLID na Prática

* **S — Responsabilidade Única (Separação de Camadas):**
  * `pages/`: Composição da tela e coordenação de fluxo; **zero** chamadas HTTP diretas ou regras de negócio complexas.
  * `components/`: Renderização pura, estados visuais e acessibilidade; recebem dados e callbacks via `props` tipadas.
  * `hooks/`: Orquestração de estado assíncrono (`carregando`, `dados`, `erro`) e comportamento reutilizável.
  * `services/`: Comunicação isolada com `/api/v1/...` e mapeamento DTO $\leftrightarrow$ Modelo de UI.
* **O — Aberto/Fechado:** Estenda componentes base (`Botao`, `Badge`, `Drawer`, `Tabela`) via composição e variantes explícitas do `DESIGN_v3.md`, sem duplicar componentes com pequenas variações visuais.
* **L — Substituição de Liskov:** Variantes de um mesmo componente (ex.: `CampoTexto`, `CampoSelecao`, `CampoData`) devem preservar contratos previsíveis de `valor`, `aoAlterar`, `erro` e `desabilitado`.
* **I — Segregação de Interfaces:** Defina `props` e tipos TypeScript enxutos e específicos para cada componente; proibido `any` e proibido passar objetos gigantes quando o componente usa apenas 2 campos.
* **D — Inversão de Dependência & Fronteiras:** Componentes e hooks não importam `axios`/`fetch` diretamente — dependem exclusivamente de `services/` e `compartilhado/api/clienteHttp.ts`. Um domínio em `modulos/` nunca importa arquivos internos de outro domínio; código transversal reside em `compartilhado/`.

## 4. Contratos de Integração com o Back-end (`/api/v1`)

O back-end Spring Boot é a **única autoridade** de segurança, validação e persistência. Ocultar botões ou proteger rotas no React é apenas ergonomia (UX).

1. **Autenticação JWT & Expiração por Inatividade:**
   * Envie `Authorization: Bearer <token>` via interceptor único em `clienteHttp.ts`.
   * Ao receber `HTTP 401 Unauthorized` (sessão expirada por inatividade ou revogada por `token_version`), limpe o estado em memória e redirecione imediatamente para `/login` com aviso claro.
   * Nunca armazene dados clínicos, senhas ou mocks em `localStorage`/`sessionStorage`.
2. **Fluxo MFA Duplo para `ADMIN_TI` (`RF-02`):**
   * Quando `POST /api/v1/autenticacao/login` retornar `HTTP 202 Accepted` com `tokenDesafioMfa`, transicione a UI para a etapa de verificação exigindo `token1` e `token2` (enviados por e-mail a dois coordenadores) e submeta para `POST /api/v1/autenticacao/mfa/verificar`.
3. **Tratamento Padronizado de Erros (RFC 7807 `ProblemDetail`):**
   * Consuma `title`, `detail` e violações de campo retornadas em `application/problem+json`:
     * `400` / `422`: Exiba mensagens próximas aos campos afetados ou explique a regra de negócio violada (ex.: trava sequencial $N-1 \rightarrow N$, janela de 60 dias expirada).
     * `403 Forbidden`: Informe ausência de permissão sem expor detalhes internos.
     * `423 Locked`: Informe bloqueio temporário por tentativas falhas de login.
4. **Download Autenticado de PDFs (`DA-002`):**
   * Nunca renderize links diretos do Google Drive. Baixe documentos via `GET /api/v1/documentos/{idArquivo}/download` como `Blob` autenticado, extraindo o nome do arquivo do header `Content-Disposition`.
5. **Datas, Horários e Fuso (`America/Sao_Paulo`):**
   * Diferencie explicitamente data civil (`YYYY-MM-DD`, sem conversão de fuso que desloque o dia) de instantes agendados (`ISO-8601`). Aplique `tabular-nums` em horários, contadores de sessão e datas em tabelas.

## 5. Invariantes Clínicas e Operacionais na Interface

* **Menoridade ($\le 15$ anos — `RN-06`, `RN-13`):** Ao preencher `dataNascimento` resultando em idade $\le 15$ anos, torne obrigatórios na UI os campos `nomeResponsavelLegal`, `cpfResponsavelLegal` e `contatoResponsavelLegal`, e bloqueie a seleção da modalidade `ONLINE` no agendamento/match.
* **Trava Sequencial & *Override* (`RF-11`, `RN-02`):** Bloqueie visualmente a abertura da evolução da sessão $N$ enquanto a sessão $N-1$ não estiver concluída. Para o perfil `COORDENACAO_TECNICA`, disponibilize a ação explícita de *Override* exigindo justificativa obrigatória.
* **Imutabilidade e Retificação Clínica (`RN-08`):** Evoluções ("Breves Relatos") já salvas são somente leitura. Dentro do prazo de 60 dias, exiba apenas a ação **"Retificar Evolução"** (exigindo justificativa obrigatória e preservando a visualização do histórico de versões).
* **Faltas vs. Progresso do Ciclo (`RN-03`, `RN-15`):** Apenas sessões com status `REALIZADA` avançam o indicador `X de 12 sessões`. Destaque visualmente pacientes com 2 faltas consecutivas no painel da `COORDENACAO_TECNICA`.
* **Sigilo Visual e Zero IA (`RN-14`):** Nunca envie texto clínico para APIs externas, logs de console (`console.log`) ou ferramentas de analytics. Use exclusivamente dados fictícios anonimizados em desenvolvimento.

## 6. Design System, Interação (Heurísticas de Nielsen) e WCAG

Toda interface deve respeitar `DESIGN_v3.md` (identidade acolhedora, serena e clínica, sem estilos inline ou cores fora dos tokens) e aplicar rigorosamente os critérios abaixo em cada tela:

### 6.1 Acessibilidade e Contraste (WCAG 2.1 AA)

* **Contraste de Cor:** Garanta razão de contraste mínima de **`4.5:1`** para textos normais e **`3:1`** para textos grandes ($\ge 18\text{pt}$ ou $14\text{pt}$ negrito), ícones funcionais e bordas de campos de formulário — tanto em **Light Mode** quanto em **Dark Mode**.
* **Semântica e Teclado:** Todo controle interativo deve ser navegável via teclado (`Tab`, `Enter`, `Esc`), possuir `:focus-visible` nítido, `<label>` explicitamente associado ao `input` e atributos ARIA (`aria-invalid`, `aria-describedby`, `role="alert"`) em mensagens de erro.
* **Independência de Cor:** Nunca comunique status clínicos ou de fila (ex.: prioridade `ALTA`, `MEDIA`, `BAIXA` ou status da sessão) apenas por cor — combine sempre **cor + texto explícito + ícone/forma**.
* **Alvos e Responsividade:** Alvos clicáveis com área mínima de `44x44px` em dispositivos móveis (prioridade para o painel do `PSICOLOGO_VOLUNTARIO` em smartphones/tablets).

### 6.2 Checklist de Interação (Heurísticas de Nielsen Aplicadas)

1. **Visibilidade do Estado do Sistema:** Exiba *skeletons* ou indicadores claros de carregamento; diferencie visualmente *rascunho não salvo*, *salvando*, *salvo* e *falha*; desabilite botões durante mutações (*anti-double submit* — `RNF-16`).
2. **Linguagem do Mundo Real:** Use a terminologia oficial do CACS (*Prontuário*, *Triagem*, *Breve Relato*, *Ciclo de 12 Sessões*, *TCLE*), evitando jargões técnicos ou códigos internos na UI.
3. **Controle e Liberdade do Usuário:** Permita cancelar ações e fechar `Drawers`/modais com `Esc` ou botão explícito, solicitando confirmação antes de descartar formulários clínicos com alterações não salvas.
4. **Consistência e Padrões:** Mantenha posição fixa de ações primárias/secundárias, padrões únicos de feedback (`Toast` para sucesso transitório, `Alert` inline para erros bloqueantes) e comportamento uniforme em todas as telas.
5. **Prevenção de Erros:** Aplique máscaras (CPF, CEP, telefone), validação imediata antes do envio e bloqueie estados impossíveis na UI antes mesmo da chamada à API.
6. **Reconhecimento em vez de Memorização:** Exiba contexto permanente do paciente (`PRONT-XXXX`, nome, sessão atual `N/12`, modalidade) no cabeçalho dos formulários clínicos para evitar troca acidental de prontuário.
7. **Flexibilidade e Eficiência:** Ofereça filtros combinados e busca rápida nas filas da coordenação sem sacrificar a clareza visual.
8. **Estética e Minimalismo:** Agrupe campos por finalidade com respiro visual adequado; evite poluição de badges e tabelas com excesso de colunas.
9. **Diagnóstico e Recuperação de Erros:** Toda mensagem de erro deve informar *o que falhou*, *o motivo* e *como corrigir*, preservando 100% dos dados digitados pelo usuário no formulário.
10. **Ajuda Contextual:** Inclua textos de apoio curtos e objetivos junto a regras específicas (ex.: prazo de 60 dias para retificação, obrigatoriedade de responsável legal para $\le 15$ anos).

## 7. Fluxo de Execução e Critérios de Aceite do Agente

Antes de encerrar qualquer tarefa no front-end, execute obrigatoriamente:

1. **Inspeção & Planejamento:** Leia os componentes e serviços existentes do módulo afetado e valide o contrato correspondente no `ARCHITECTURE.md` / `SRS.md`.
2. **Implementação Limpa:** Escreva código TypeScript estrito em Português (sem acentos/cedilha em identificadores), modular, sem código morto, sem `console.log` de dados sensíveis e sem dependências extras não justificadas.
3. **Validação Técnica (`package.json`):** Execute lint, *type-check* (`tsc --noEmit`), testes unitários/componentes (Vitest / React Testing Library cobrindo validações de formulário, estados de erro/carregamento e regras de menoridade/sequência) e *build* de produção (`npm run build`).
4. **Entrega Rastreada:** Liste no resumo final os arquivos criados/alterados, contratos `/api/v1` consumidos, validações WCAG/Nielsen aplicadas e resultados dos testes executados.