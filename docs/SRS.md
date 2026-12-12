# AcolherDigital — Software Requirements Specification (SRS / ERS)

> **Propósito deste documento:** Fonte canônica, fechada e otimizada para consumo determinístico por **Agentes de IA** (desenvolvimento backend Spring Boot, frontend React/TypeScript, QA, AppSec e revisão de PRs) e pela equipe de engenharia do projeto **AcolherDigital — CACS (Complexo Assistencial Cairbar Schutel)**.
>
> **Fontes primárias consolidadas:**
> - `docs/AcolherDigital_MatrizRastreabilidadeRBAC.xlsx` (abas: `Perfis de Acessos`, `Permissões`, `Requisitos`, `Marcos Entregáveis`, `Sprints`, `Cronograma`)
> - `docs/EstruturaCadastral.xlsx` (abas: `Pacientes`, `Voluntários`)
> - Modelo Entidade-Relacionamento oficial (`DATA_MODEL.md`) e Arquitetura de Software (`ARCHITECTURE.md`)

---

## 0. Metadados e Invariantes Críticos para Agentes de IA

```yaml
project: AcolherDigital
organization: Complexo Assistencial Cairbar Schutel (CACS)
domain: Gestão de Psicoterapia Breve Voluntária (Terceiro Setor)
compliance:
  - LGPD (Lei nº 13.709/2018 — inclusive Art. 14 para crianças e adolescentes)
  - Resolução CFP nº 001/2009 (guarda de prontuários por mínimo de 5 anos)
  - Código de Ética Profissional do Psicólogo (sigilo deontológico)
stack:
  backend: Java 23 + Spring Boot 3.x (API RESTful JSON, Spring Security, JWT HMAC-SHA256, JPA/Hibernate, Thymeleaf + OpenHTMLtoPDF)
  frontend: React.js + Vite (TypeScript / Tailwind CSS)
  database_prod: MySQL 8.x externo (servidor gerenciado/remoto dedicado — fonte primária da verdade, conectado via JDBC sobre TLS/SSL)
  database_dev: MySQL 8.x via Docker Compose (paridade total de dialeto e migrações Flyway com produção)
  data_model_reference: DER Relacional Oficial (PACIENTE, TRIAGEM, ANAMNESE, CICLO, SESSAO, EVOLUCAO_SESSAO, COLABORADOR, LOGIN, DISPONIBILIDADE_HORARIO, ARQUIVO, ENDERECO, PERFIL, PERMISSAO, PERFIL_PERMISSAO, LOG_AUDITORIA) usando OpenMRS apenas como referência conceitual (versionamento imutável e segregação clínico-cadastral)
  file_storage: Google Drive corporativo (@cairbarschutel.org) via Google Drive API v3 (Service Account)
  pdf_generation: Thymeleaf + io.github.openhtmltopdf:openhtmltopdf-pdfbox (geração automática de minutas A4 do Termo CAEX e TCLE na inscrição)
  calendar_integration: Google Calendar API v3 + Google Meet (criação na agenda institucional sem adicionar paciente como attendee externo)
  hosting_frontend: Vercel (HTTPS/TLS automático)
  hosting_backend: Servidor VPS na HostGator (4 GB RAM / 100 GB SSD, Docker Compose com contêineres backend Java 23 e reverse-proxy TLS)
counts:
  roles: 4
  functional_requirements: 23   # RF-01..RF-23
  out_of_scope: 4               # FORA-01..FORA-04
  business_rules: 16            # RN-01..RN-16
  non_functional_requirements: 16 # RNF-01..RNF-16
  patient_registration_fields: 27
  volunteer_registration_fields: 15
  milestones: 14                # M1..M14
  sprints: 26                   # Sprint 01..Sprint 26 (+ 2 recessos)
```

### Regras de Ouro (Invariantes Inegociáveis — NUNCA Violar)

Antes de propor arquitetura, endpoints, queries, telas ou testes, todo agente de IA deve validar obrigatoriamente estas 10 restrições:

1. **Zero IA em Dados Clínicos (`RN-14`):** É terminantemente proibido usar LLMs, APIs de IA ou serviços terceiros de processamento de texto para classificar, resumir, inferir urgência ou processar evoluções, anamneses ou dados clínicos identificáveis. Dados clínicos reais nunca entram em ambientes de teste ou logs.
2. **Sigilo Deontológico com HTTP 403 Compulsório (`RN-01`, `RF-02`):** `ADMIN_TI` e `COORDENACAO_ADMINISTRATIVA` **nunca** leem ou baixam evoluções clínicas ("Breves Relatos") ou fichas de anamnese. Toda tentativa na API deve retornar `HTTP 403 Forbidden`. *(Exceção documental delimitada: `COORDENACAO_ADMINISTRATIVA` pode visualizar e baixar o PDF da **Ficha Cadastral do Paciente** e o **TCLE**, pois contêm apenas dados civis/operacionais.)*
3. **Isolamento Total entre Voluntários (`RF-08`, BOLA/IDOR):** `PSICOLOGO_VOLUNTARIO` só acessa e baixa documentos dos pacientes formalmente atribuídos a ele e os seus próprios documentos cadastrais. Nunca visualiza fila geral, carteira de terceiros ou métricas globais.
4. **Menores de até 15 Anos = Somente Presencial + Responsável Legal (`RF-04`, `RF-05`, `RN-13`):** Pacientes com idade $\le 15$ anos **não podem** ser vinculados a psicólogos exclusivamente `Online` e exigem obrigatoriamente dados do responsável legal + TCLE assinado pelo responsável.
5. **Trava Sequencial Estrita & Override Exclusivo (`RF-11`, `RN-02`):** A sessão $N$ só abre após gravação formal da sessão $N-1$. Quebra da sequência (`override`), definição de prioridade/urgência clínica na triagem e extensão além das 12 sessões (`RF-14`) são prerrogativas exclusivas da `COORDENACAO_TECNICA`, sempre com justificativa formal e auditoria.
6. **Faltas Não Avançam o Ciclo de 12 Sessões (`RF-15`, `RN-15`):** Faltas (`FALTA_JUSTIFICADA` ou `FALTA_INJUSTIFICADA`) e cancelamentos (`CANCELADA`) são registrados mas **não** incrementam a contagem de sessões realizadas; **2 faltas consecutivas** disparam alerta prioritário de risco/evasão à `COORDENACAO_TECNICA` (`RN-03`).
7. **Sem Exclusão Física e Sem Sobrescrita Destrutiva (`RN-04`, `RN-08`, `RNF-05`):** Nunca executar `DELETE` físico em pacientes, ciclos, sessões, evoluções clínicas ou colaboradores (usar *soft delete* e guarda mínima de 5 anos). Retificações clínicas (até 60 dias, parametrizável) criam nova versão em `EVOLUCAO_SESSAO` preservando integralmente a versão original + autor + carimbo UTC + justificativa.
8. **Zero Links Públicos do Drive e Zero Binários no Banco (`RF-12`, `RF-13`, `RNF-04`, `RNF-06`):** PDFs (máx. 10 MB por arquivo) ficam no Google Drive corporativo via Service Account; o MySQL guarda apenas `drive_file_id` (`referencia_docs`), hash SHA-256, `tipo_arquivo`, `status_documento` (`PENDENTE_ASSINATURA`, `ASSINADO`, `VIGENTE`) e metadados. Todo download de PDF ocorre exclusivamente por endpoints autenticados da API (via *streaming* em memória com verificação de JWT, papel RBAC, ownership e registro em `LOG_AUDITORIA`), sem links públicos do Google Drive.
9. **Criptografia em Trânsito e em Repouso + Sanitização de Logs (`RNF-01`, `RNF-02`, `RNF-14`):** TLS 1.2+ em trânsito (incluindo conexão JDBC sobre SSL/TLS com o MySQL externo), BCrypt para senhas, `AES-256-GCM` na camada aplicacional para textos clínicos (`EVOLUCAO_SESSAO`, `ANAMNESE` e campos clínicos de `TRIAGEM`) no MySQL com chave isolada em `.env` (`chmod 600` na VPS), e proibição absoluta de gravar conteúdo clínico ou dados sensíveis identificáveis em logs, telemetria ou eventos do Google Calendar.
10. **Zero Segredos no Git (`RNF-12`):** Repositório público no GitHub sob governança do CACS (`cacs-cairbarschutel`); nunca versionar credenciais, tokens, `.env`, Service Account `.json` ou dados reais.

---

## 1. Perfis de Acesso (RBAC)

Referência: aba `Perfis de Acessos` (consolidada).

| Código Canônico | Perfil / Papel | Descrição do Papel | O que PODE Fazer (Permissões) | O que NÃO PODE Fazer (Restrições) |
|---|---|---|---|---|
| `ADMIN_TI` | **Administrador de TI** | Suporte técnico, governança de infraestrutura (VPS HostGator / Vercel / MySQL externo) e gestão de contas. | Gerenciar credenciais de acesso (suspender ou disparar links de reset); configurar variáveis de ambiente e chaves institucionais de API; auditar logs de erros técnicos do servidor e de infraestrutura; baixar modelos em branco; operar sob **autenticação multifator por dupla aprovação via e-mail (`senha + token1 + token2` enviados a dois coordenadores)** no login. | **Acesso clínico e documental estritamente proibido na aplicação:** não visualiza a fila de espera, não acessa pastas de pacientes ou voluntários; não pode ler ou baixar fichas cadastrais, anamneses, evoluções clínicas ou documentos de voluntários (`HTTP 403 Forbidden`). *(Segregação de infraestrutura reforçada por `RNF-13`.)* |
| `COORDENACAO_TECNICA` | **Coordenação Técnica** | Supervisão clínica do acolhimento, triagem técnica e dos ciclos de psicoterapia breve. | Acesso integral às pastas institucionais de prontuários, Fichas do Paciente, Anamneses e histórico de evolução clínica (visualização e download autenticado); **visualização e download dos documentos de cadastro de psicólogos voluntários** (CRP e Termo de Adesão CAEX); **definição exclusiva do nível de urgência/prioridade clínica** na triagem (`ALTA`, `MEDIA`, `BAIXA`); atribuição (*match*) e remanejamento de psicólogos; validação documental de pacientes e voluntários; concessão exclusiva de exceções clínicas (*override*), extensão de ciclo além das 12 sessões, alta terapêutica e interrupção. | Não realiza atendimento clínico individual, não possui carteira de pacientes próprios (`RN-12`) e não acessa painéis de infraestrutura de TI (variáveis de ambiente da VPS e chaves de API). |
| `COORDENACAO_ADMINISTRATIVA` | **Coordenação Administrativa** | Gestão de voluntários, validação documental e fluxos operacionais do acolhimento. | Processamento de onboarding, download de minutas geradas automaticamente e **upload/validação documental** das versões assinadas de voluntários (CRP e Termo de Adesão CAEX) e de pacientes (Ficha Cadastral e TCLE); visualização operacional da fila de espera (sem alterar nível de urgência clínica); **atribuição (*match*) e remanejamento de psicólogos**; visualização e **download do PDF da Ficha Cadastral do Paciente**, **TCLE** e **documentos de cadastro de voluntários**; acompanhamento de métricas operacionais agregadas e alertas de pendências. | **Sigilo ético estritamente proibido:** não lê nem baixa o conteúdo das evoluções clínicas ("Breves Relatos") ou fichas de anamnese (`HTTP 403 Forbidden`). Não define urgência clínica na triagem e não possui permissão de *override* ou extensão de ciclos clínicos (exclusivos da Coordenação Técnica). |
| `PSICOLOGO_VOLUNTARIO` | **Psicólogo Voluntário** | Atendimento clínico na ponta do serviço de psicoterapia breve. | Visualização isolada e restrita exclusivamente aos seus pacientes atribuídos; leitura e **download autenticado** da Ficha Cadastral, TCLE, Anamnese e **todos os Breves Relatos (Evoluções)** dos seus assistidos vinculados; **upload, visualização e download dos seus próprios documentos cadastrais** (Carteira do CRP e Termo de Adesão CAEX); download de modelos em branco; registro de presenças/faltas e preenchimento/retificação (até 60 dias) da Evolução do Paciente; parametrização de horário semanal e modalidade; solicitação fundamentada de extensão do ciclo de 12 sessões. | Não visualiza nem baixa documentos de pacientes ou voluntários terceiros (`HTTP 403 Forbidden`); não acessa a fila geral da ONG; não pode saltar sessões (trava sequencial ativa); não visualiza métricas globais da entidade. |

---

## 2. Matriz Granular de Permissões por Documento e Log

Referência: aba `Permissões` (consolidada).
Legenda das ações: **U** = Preencher/Upload · **V** = Visualizar · **E** = Editar · **D** = Download (`✅` = Permitido `1` | `—` = Negado `0`).

| Documento / Artefato | Admin de TI (U / V / E / D) | Coord. Técnica (U / V / E / D) | Coord. Administrativa (U / V / E / D) | Psicólogo Voluntário (U / V / E / D) |
|---|---|---|---|---|
| **Ficha Cadastral do Paciente (Dados Civis/Triagem)** | `—` / `—` / `—` / `—` | `✅` / `✅` / `✅` / `✅` | `✅` / `✅` / `✅` / `✅` | `—` / `✅¹` / `—` / `✅¹` |
| **Termo de Consentimento (TCLE — Minuta e Assinado)** | `—` / `—` / `—` / `—` | `✅` / `✅` / `—` / `✅` | `✅` / `✅` / `—` / `✅` | `—` / `✅¹` / `—` / `✅¹` |
| **Ficha de Anamnese (Conteúdo Clínico)** | `—` / `—` / `—` / `—` | `✅` / `✅` / `✅` / `✅` | `—` / `—` / `—` / `—` | `✅¹` / `✅¹` / `—` / `✅¹` |
| **Evolução do Paciente ("Breves Relatos")** | `—` / `—` / `—` / `—` | `—` / `✅` / `—` / `✅` | `—` / `—` / `—` / `—` | `✅¹` / `✅¹` / `✅²` / `✅¹` |
| **Carteira do CRP (Registro do Voluntário)** | `—` / `—` / `—` / `—` | `—` / `✅` / `—` / `✅` | `✅` / `✅` / `—` / `✅` | `✅³` / `✅³` / `—` / `✅³` |
| **Termo de Adesão CAEX (Minuta e Assinado)** | `—` / `—` / `—` / `—` | `—` / `✅` / `—` / `✅` | `✅` / `✅` / `—` / `✅` | `✅³` / `✅³` / `—` / `✅³` |
| **Modelos em Branco (Templates)** | `—` / `✅` / `—` / `✅` | `✅` / `✅` / `✅` / `✅` | `✅` / `✅` / `✅` / `✅` | `—` / `✅` / `—` / `✅` |
| **Logs Técnicos de Sistema** | `✅` / `✅` / `—` / `✅` | `—` / `—` / `—` / `—` | `—` / `—` / `—` / `—` | `—` / `—` / `—` / `—` |
| **Logs de Auditoria de Acesso e Negócio** | `—` / `✅` / `—` / `✅` | `—` / `✅` / `—` / `✅` | `—` / `✅` / `—` / `—` | `—` / `—` / `—` / `—` |

> **Notas de Escopo da Matriz (`RBAC + Ownership`):**
> * **`1` (Escopo de Carteira do Voluntário):** O `PSICOLOGO_VOLUNTARIO` só pode preencher, visualizar e baixar documentos referentes aos **pacientes formalmente vinculados a ele**. Qualquer tentativa de acesso a outro paciente retorna `HTTP 403 Forbidden`.
> * **`2` (Retificação Imutável):** A permissão `Editar` do `PSICOLOGO_VOLUNTARIO` sobre **Evolução do Paciente ("Breves Relatos")** refere-se exclusivamente a **Retificar (até 60 dias)**, criando uma nova versão em `EVOLUCAO_SESSAO` e preservando integralmente a versão original, histórico e justificativa (`RF-10`, `RN-08`).
> * **`3` (Escopo Próprio do Voluntário):** O `PSICOLOGO_VOLUNTARIO` pode fazer **upload, visualização e download** apenas dos **seus próprios documentos** (Carteira do CRP e Termo de Adesão CAEX). Tentativas de acessar documentos de outros voluntários retornam `HTTP 403 Forbidden`.

---

## 3. Modelo de Dados Relacional e Referência Conceitual OpenMRS

A persistência transacional utiliza o **Modelo Entidade-Relacionamento relacional oficial** definido em `DATA_MODEL.md` (`ENDERECO`, `PACIENTE`, `TRIAGEM`, `ANAMNESE`, `CICLO`, `SESSAO`, `EVOLUCAO_SESSAO`, `COLABORADOR`, `LOGIN`, `DISPONIBILIDADE_HORARIO`, `ARQUIVO`, `PERFIL`, `PERMISSAO`, `PERFIL_PERMISSAO`, `LOG_AUDITORIA`), adotando o **OpenMRS apenas como referência conceitual** para duas decisões de design:

1. **Segregação entre Identidade Civil e Dados Clínicos:** Os dados cadastrais civis do assistido (`PACIENTE`) são isolados dos registros clínicos sensíveis (`TRIAGEM`, `ANAMNESE` e `EVOLUCAO_SESSAO`), permitindo que a `COORDENACAO_ADMINISTRATIVA` exporte a Ficha Cadastral em PDF sem jamais tocar nos dados clínicos.
2. **Versionamento Imutável das Observações Clínicas (`EVOLUCAO_SESSAO`):** Assim como as `Obs` no OpenMRS nunca são sobrescritas, cada sessão (`SESSAO`) possui um histórico `1:N` de registros em `EVOLUCAO_SESSAO`. Uma retificação (até 60 dias) insere uma nova linha (`versao + 1`, `ativa = true`) e marca a versão anterior como `ativa = false` com `justificativa_retificacao`, `autor_crp`, `criado_em_utc` e `hash_integridade`, mantendo o texto cifrado com `AES-256-GCM`.

---

## 4. Requisitos Funcionais (`RF-01` a `RF-23`)

Referência: aba `Requisitos` (consolidada).

### 4.1 RBAC / Segurança

#### `RF-01` — Autenticação e Gestão Segura de Credenciais
- **Prioridade:** `Must Have` | **Módulo:** RBAC / Segurança
- **Atores:** Administrador de TI, Coordenação Técnica, Coordenação Administrativa, Psicólogo Voluntário
- **Descrição:** O sistema deve autenticar os usuários mediante login (e-mail institucional ou pessoal pré-cadastrado no caso de voluntários) e senha segura. A redefinição de senhas deve operar obrigatoriamente por meio de tokens temporários enviados ao e-mail cadastrado. O acesso à conta de **Administrador de TI (`ADMIN_TI`)** deve exigir compulsoriamente autenticação multifator por dupla aprovação via e-mail (`RF-02`).
- **Critérios de Aceitação:** Emissão de credencial de sessão *stateless* no padrão JSON Web Token (JWT) assinado com `HMAC-SHA256`, expiração por inatividade (exigindo novo login após expiração) e controle de versão (`token_version`) para revogação instantânea (`RN-05`); bloqueio de conta após número parametrizável de tentativas falhadas consecutivas (padrão inicial: 3 tentativas); exigência obrigatória de segundo fator duplo no login de `ADMIN_TI`.

#### `RF-02` — Controle de Acesso Baseado em Perfis e Dupla Custódia no Login do Admin de TI
- **Prioridade:** `Must Have` | **Módulo:** RBAC / Segurança
- **Atores:** Todos os perfis operacionais (dupla custódia exclusiva para login de `ADMIN_TI`)
- **Descrição:** A plataforma deve impor o princípio do menor privilégio, restringindo e segregando a navegação entre telas, consultas a dados, downloads e ações transacionais conforme a matriz de perfis. Para realizar o **login com o usuário `ADMIN_TI`**, o sistema deve disparar automaticamente dois tokens OTP temporários por e-mail para dois coordenadores ativos (`COORDENACAO_TECNICA` ou `COORDENACAO_ADMINISTRATIVA`), exigindo que o acesso seja concluído informando **`senha + token1 + token2`**. *(Regra de contingência: caso exista apenas 1 coordenador ativo cadastrado no momento do setup inicial, exige-se o `token1` desse coordenador + código TOTP pré-configurado do próprio `ADMIN_TI`.)*
- **Critérios de Aceitação:** Supressão dinâmica de botões e telas não autorizadas no frontend; intercepção compulsória na API com retorno `HTTP 403 Forbidden` para chamadas não autorizadas; validação de expiração (5 minutos) e uso único (`jti`) dos tokens `token1` e `token2` no login do `ADMIN_TI`, com registro em `LOG_AUDITORIA`.

---

### 4.2 Módulo A (Coordenação)

#### `RF-03` — Visualização e Triagem Clínica da Fila de Espera
- **Prioridade:** `Must Have` | **Módulo:** Módulo A (Coordenação)
- **Atores:** Coordenação Técnica (classificação de urgência), Coordenação Administrativa (visualização operacional)
- **Descrição:** O sistema deve listar as pessoas inscritas que aguardam acolhimento, exibindo dados cadastrais básicos de triagem e ordenação multicritério em três níveis de urgência/prioridade: **Alta (`ALTA`)**, **Média (`MEDIA`)** e **Baixa (`BAIXA`)**. A definição ou alteração do nível de urgência clínica e do sinalizador de urgência aguda é atribuição **exclusiva da Coordenação Técnica**. A interface deve permitir filtrar a fila por faixa etária (identificando menores de até 15 anos) e pela modalidade de acolhimento requerida (**Presencial** ou **Online**).
- **Critérios de Aceitação:** Bloqueio na API (`HTTP 403 Forbidden`) caso qualquer perfil diferente de `COORDENACAO_TECNICA` tente alterar o nível de urgência clínica; vedação de inferência automática por IA; exibição destacada de marcadores de risco e encaminhamentos protetivos oficiais (CRAS).

#### `RF-04` — Criação da Pasta Digital, Geração de Minuta TCLE e Governança do Prontuário
- **Prioridade:** `Must Have` | **Módulo:** Módulo A (Coordenação)
- **Atores:** Coordenação Técnica, Coordenação Administrativa, Sistema (Automático na inscrição pública)
- **Descrição:** A interface e o fluxo de inscrição pública formalizam a criação do registro único do paciente com numeração contínua e sequencial (`PRONT-XXXX`), vinculando o identificador à respectiva pasta digital no Google Drive institucional. Na inscrição pública do paciente, o backend deve gerar automaticamente a minuta pré-preenchida em PDF do **Termo de Consentimento Livre e Esclarecido (`TCLE` com `status_documento = PENDENTE_ASSINATURA`)** a partir do template oficial HTML/Thymeleaf do CAEX/CACS, deixando-a disponível na aba **Documentos** do Drawer do paciente para download pela equipe administrativa, envio para assinatura e posterior upload da versão assinada (`TCLE` com `status_documento = ASSINADO`). Para pacientes com idade até 15 anos, o sistema deve exigir obrigatoriamente os dados do responsável legal (incluídos automaticamente na minuta do TCLE) e o TCLE assinado pelo responsável.
- **Critérios de Aceitação:** Geração automática da minuta PDF do TCLE na inscrição; validação mandatória de formato PDF (máximo 10 MB) no upload da versão assinada, envio seguro ao Google Drive via Service Account e armazenamento da chave de referência (`referencia_docs` / `drive_file_id`), `hash_sha256` e `status_documento` no MySQL; bloqueio de cadastro de menores de 15 anos sem responsável legal; download autenticado do PDF cadastral e TCLE habilitado para `COORDENACAO_ADMINISTRATIVA` e `COORDENACAO_TECNICA`.

#### `RF-05` — Vinculação Assistida (Match) com Validação de Elegibilidade
- **Prioridade:** `Must Have` | **Módulo:** Módulo A (Coordenação)
- **Atores:** Coordenação Técnica, Coordenação Administrativa
- **Descrição:** Fornecer interface para que tanto a **Coordenação Técnica** quanto a **Coordenação Administrativa** possam associar (*match*) um paciente da fila de espera a um psicólogo voluntário homologado que disponha de vaga aberta na agenda (cruzando `DISPONIBILIDADE_HORARIO`). O mecanismo de *match* deve validar automaticamente as regras de elegibilidade por modalidade: pacientes de até 15 anos só podem ser alocados para voluntários cadastrados para atendimento **Presencial**.
- **Critérios de Aceitação:** Bloqueio automático na API e UI contra *match* entre assistidos de até 15 anos e voluntários exclusivamente `Online`; a vinculação altera o estado do paciente para `EM_ATENDIMENTO`, inicializa o `CICLO` clínico de 12 sessões previstas e permite o agendamento da `SESSAO` com geração de sala Meet (`RF-23`).

#### `RF-06` — Remanejamento de Pacientes
- **Prioridade:** `Must Have` | **Módulo:** Módulo A (Coordenação)
- **Atores:** Coordenação Técnica, Coordenação Administrativa
- **Descrição:** Permitir que tanto a **Coordenação Técnica** quanto a **Coordenação Administrativa** realizem a transferência de um assistido em atendimento para um novo psicólogo voluntário (por desistência, incompatibilidade de agenda ou decisão operacional/clínica), mantendo o histórico de sessões (`SESSAO`) e evoluções (`EVOLUCAO_SESSAO`) inalterado no MySQL.
- **Critérios de Aceitação:** O novo profissional vinculado passa a acessar e baixar os registros retrospectivos pertinentes do ciclo; o terapeuta desvinculado perde imediatamente o acesso ao prontuário; os metadados de autoria original das sessões anteriores são preservados intactos; atualização dos eventos futuros no Google Calendar/Meet.

#### `RF-07` — Onboarding, Geração de Termo CAEX e Validação Documental de Voluntários
- **Prioridade:** `Must Have` | **Módulo:** Módulo A (Coordenação)
- **Atores:** Coordenação Técnica, Coordenação Administrativa, Psicólogo Voluntário (próprios documentos), Sistema (Automático na inscrição pública)
- **Descrição:** Ao receber uma inscrição pública de psicólogo voluntário, o backend deve gerar automaticamente a minuta pré-preenchida em PDF do **Termo de Adesão ao Serviço Voluntário CAEX (`TERMO_ADESAO` com `status_documento = PENDENTE_ASSINATURA`)** a partir do template oficial HTML/Thymeleaf do CAEX e vinculá-la ao registro do voluntário. Na tela de **Psicólogos Voluntários (Drawer $\rightarrow$ Aba Documentos)**, a **Coordenação Administrativa** e a **Coordenação Técnica** podem baixar a minuta gerada para encaminhar ao candidato, realizar o upload da versão assinada (`TERMO_ADESAO` com `status_documento = ASSINADO`) e da cópia da Carteira do CRP (`CARTEIRA_CRP` com `status_documento = VIGENTE`), homologar os documentos e ativar o voluntário. O próprio **Psicólogo Voluntário** pode realizar upload, visualização e **download dos seus próprios documentos cadastrais**.
- **Critérios de Aceitação:** Geração automática da minuta PDF do Termo CAEX na inscrição; a habilitação do voluntário para recepção de casos na fila depende da homologação documental prévia (`TERMO_ADESAO` assinado e `CARTEIRA_CRP` validada) por parte de uma das coordenações, com registro do operador (`validado_por`) e carimbo de data/hora (`validado_em`).

#### `RF-14` — Gestão de Estados do Paciente, Desfechos e Extensão do Ciclo
- **Prioridade:** `Must Have` | **Módulo:** Módulo A (Coordenação)
- **Atores:** Coordenação Técnica (execução), Coordenação Administrativa (leitura)
- **Descrição:** O sistema deve gerenciar formalmente o ciclo de vida do assistido através dos seguintes estados operacionais: `EM_ESPERA`, `EM_ATENDIMENTO`, `CONCLUIDO`, `INTERROMPIDO`, `CANCELADO` e `ARQUIVADO`. As operações de encerramento clínico (Alta Clínica), descontinuidade (Interrupção por evasão/desistência) e extensão além das 12 sessões são prerrogativas exclusivas da **Coordenação Técnica**, registradas com data, justificativa e profissional responsável.
- **Critérios de Aceitação:** Bloqueio (`HTTP 403`) para outros perfis na extensão de ciclo ou encerramento clínico; somente pacientes nos estados `CONCLUIDO`, `INTERROMPIDO` ou `CANCELADO` podem ser movidos para a custódia legal de `ARQUIVADO`.

##### Máquina de Estados do Paciente (`RF-05`, `RF-14`, `RN-04`)

```text
[EM_ESPERA] ──(Match validado: RF-05)──▶ [EM_ATENDIMENTO]
     │                                        ├──(Alta clínica)──────────▶ [CONCLUIDO] ────┐
     │                                        ├──(Evasão/desistência)────▶ [INTERROMPIDO] ─┼──(Custódia ≥ 5 anos)──▶ [ARQUIVADO]
     └──(Desfecho sem atendimento)──────────▶ [CANCELADO] ────────────────────────────────┘
```

---

### 4.3 Módulo B (Psicólogo Voluntário)

#### `RF-08` — Painel Operacional do Psicólogo
- **Prioridade:** `Must Have` | **Módulo:** Módulo B (Psicólogo)
- **Atores:** Psicólogo Voluntário
- **Descrição:** Área de trabalho inicial do voluntário exibindo exclusivamente a relação de pacientes sob sua responsabilidade direta ativa, o progresso quantitativo de cada ciclo clínico, os horários acordados, o link direto da sala do Google Meet para sessões online e atalho para gestão/download dos seus próprios documentos de cadastro.
- **Critérios de Aceitação:** Isolamento visual e de API absoluto em relação a dados, pacientes e agendas pertencentes a outros voluntários.

#### `RF-09` — Consulta e Download Autenticado da Ficha do Paciente e Prontuário
- **Prioridade:** `Must Have` | **Módulo:** Módulo B (Psicólogo)
- **Atores:** Psicólogo Voluntário, Coordenação Técnica
- **Descrição:** Consulta em tela e **download autenticado em PDF** da Ficha Cadastral do Paciente, TCLE, Ficha de Anamnese e histórico consolidado de evoluções ("Breves Relatos") do assistido vinculado.
- **Critérios de Aceitação:** Entrega de arquivos exclusivamente via endpoints autenticados da API (via *streaming* em memória a partir do Google Drive ou geração sob demanda), validando token JWT, perfil RBAC e vínculo ativo do psicólogo com o paciente, sem links públicos do Google Drive e com registro em `LOG_AUDITORIA`.

#### `RF-10` — Registro, Retificação e Exportação PDF da Sessão (Evolução do Paciente)
- **Prioridade:** `Must Have` | **Módulo:** Módulo B (Psicólogo)
- **Atores:** Psicólogo Voluntário, Coordenação Técnica (leitura/download)
- **Descrição:** Formulário estruturado para documentação de cada `SESSAO`: Data/hora da realização, Estado da Sessão (`AGENDADA`, `REALIZADA`, `FALTA_JUSTIFICADA`, `FALTA_INJUSTIFICADA`, `CANCELADA`) e texto clínico da evolução baseada em TCC armazenado em `EVOLUCAO_SESSAO` (cifrado com `AES-256-GCM`). O sistema deve permitir ao psicólogo responsável e à Coordenação Técnica fazer o **download em PDF de todos os Breves Relatos (evoluções)** do paciente.
- **Critérios de Aceitação:** Persistência transacional com identificação unívoca de autoria (nome e CRP do psicólogo); suporte a retificações em até 60 dias (prazo parametrizável), inserindo nova versão em `EVOLUCAO_SESSAO` e preservando integralmente a versão anterior (`ativa = false`) com justificativa da alteração.

#### `RF-11` — Trava Sequencial de Atendimentos e Controle de Override
- **Prioridade:** `Must Have` | **Módulo:** Módulo B (Psicólogo)
- **Atores:** Psicólogo Voluntário, Coordenação Técnica
- **Descrição:** Aplicação compulsória de encadeamento sequencial: a sessão $N$ só se torna disponível para registro clínico após a gravação formal da sessão $N-1$. A quebra da sequência linear (*override*) é prerrogativa técnica exclusiva da Coordenação Técnica.
- **Critérios de Aceitação:** Bloqueio de submissão fora de ordem no frontend e backend; o *override* exige preenchimento prévio de justificativa clínica, autenticação com privilégios de Coordenação Técnica e registro na trilha de auditoria; faltas e cancelamentos não contam como sessão realizada.

#### `RF-18` — Central Interna de Avisos do Voluntário
- **Prioridade:** `Should Have` | **Módulo:** Módulo B (Psicólogo)
- **Atores:** Psicólogo Voluntário
- **Descrição:** Painel de avisos na área individual de trabalho do profissional contendo notificações ativas sobre pendências de envio de evoluções ou necessidade de confirmação de horários.
- **Critérios de Aceitação:** Atualização automática ao carregar o dashboard do profissional.

#### `RF-19` — Repositório de Modelos e Matrizes Documentais
- **Prioridade:** `Should Have` | **Módulo:** Módulo B (Psicólogo)
- **Atores:** Psicólogo Voluntário, Coordenação Técnica, Coordenação Administrativa, Administrador de TI
- **Descrição:** Área centralizada (**Documentos Institucionais / Modelos**) para visualização, download e gestão das matrizes e formulários em branco padronizados pelo CACS/CAEX (como modelos em branco de TCLE, Anamnese, Breve Relato e Termo de Adesão CAEX).
- **Critérios de Aceitação:** Disponibilização de arquivos oficiais com download autenticado e possibilidade de atualização pela Coordenação.

#### `RF-20` — Parametrização e Reagendamento da Agenda da Sessão
- **Prioridade:** `Should Have` | **Módulo:** Módulo B (Psicólogo)
- **Atores:** Psicólogo Voluntário, Coordenação Técnica, Coordenação Administrativa
- **Descrição:** Definição ou reagendamento do dia, modalidade (`Presencial` ou `Online`) e horário da `SESSAO` (`DA-001`), acionando automaticamente a criação ou atualização do evento na agenda institucional do Google Calendar e geração do link Google Meet (`RF-23`).
- **Critérios de Aceitação:** Gravação estruturada na mesma entidade `SESSAO` no MySQL e sincronização com a agenda institucional.

---

### 4.4 Módulo A / B (Monitoramento e Pendências)

#### `RF-15` — Monitorização Visual do Ciclo Terapêutico
- **Prioridade:** `Should Have` | **Módulo:** Módulo A / B
- **Atores:** Coordenação Técnica, Coordenação Administrativa
- **Descrição:** Disponibilizar no painel de gestão indicadores e barras de evolução que informem quantitativamente o avanço das sessões realizadas do ciclo (ex.: `Sessão 5 de 12`). Apenas sessões com status `REALIZADA` incrementam a contagem.
- **Critérios de Aceitação:** Exibição gráfica intuitiva atualizada a cada submissão formal de sessão realizada.

#### `RF-16` — Indicadores Visuais de Estagnação de Atendimentos
- **Prioridade:** `Should Have` | **Módulo:** Módulo A / B
- **Atores:** Coordenação Técnica, Coordenação Administrativa
- **Descrição:** Disparar alertas visuais no painel para assinalar pacientes vinculados cujo registro da última sessão esteja estagnado por período superior ao parâmetro configurado (padrão inicial: 14 dias), apontando risco de abandono ou omissão de preenchimento.
- **Critérios de Aceitação:** Exibição destacada no painel com contadores de dias de inatividade.

#### `RF-17` — Painel Consolidado de Pendências Operacionais da Equipe
- **Prioridade:** `Should Have` | **Módulo:** Módulo A / B
- **Atores:** Coordenação Técnica, Coordenação Administrativa
- **Descrição:** Apresentação de listagem analítica consolidada de voluntários que possuam pendências cadastrais/documentais de entrada (ex.: Termo CAEX ou CRP pendente de assinatura/validação) ou evoluções com atraso em relação à meta operacional de preenchimento (parâmetro configurável, referência inicial: 48 horas).
- **Critérios de Aceitação:** Listagem agregada para cobrança operacional, sem exibição pública de diagnósticos ou anotações clínicas.

---

### 4.5 Módulo C (Integrações e Mensageria)

#### `RF-12` — Geração Automática de Minutas PDF e Custódia via Google Drive API
- **Prioridade:** `Must Have` | **Módulo:** Módulo C (Integrações)
- **Atores:** Sistema (Automático), Coordenação Técnica, Coordenação Administrativa, Psicólogo
- **Descrição:** O backend deve gerar automaticamente as minutas em PDF A4 pré-preenchidas (Termo de Adesão CAEX e TCLE) via **Thymeleaf + OpenHTMLtoPDF (`openhtmltopdf-pdfbox`)** no momento das inscrições públicas, bem como orquestrar a recepção de arquivos PDF enviados manualmente (limite máximo de 10 MB por arquivo), transmitindo-os via Conta de Serviço (*Service Account*) institucional diretamente para o repositório Google Drive corporativo (`@cairbarschutel.org`).
- **Critérios de Aceitação:** Persistência no MySQL (`ARQUIVO`) restrita aos identificadores externos (`referencia_docs` / `drive_file_id`), `hash_sha256`, `tipo_arquivo`, `status_documento` (`PENDENTE_ASSINATURA`, `ASSINADO`, `VIGENTE`) e metadados, sem injeção de binários no banco de dados transacional; deleção compensatória no Drive caso a transação no MySQL falhe.

#### `RF-13` — Download Controlado e Autenticado de Documentos via Fluxo em Memória
- **Prioridade:** `Must Have` | **Módulo:** Módulo C (Integrações)
- **Atores:** Sistema (Automático)
- **Descrição:** Na solicitação de download de qualquer documento PDF (Minutas pré-preenchidas, Termos Assinados, Ficha Cadastral, Anamnese, Breves Relatos, CRP ou Modelos), o backend deve validar o token JWT, o perfil RBAC e o vínculo (*ownership*), requisitar o arquivo à API do Google Drive via Service Account (ou gerar o PDF consolidado em memória) e transmiti-lo ao cliente web com cabeçalho `Content-Disposition: attachment`, sem gerar URLs públicas do Google Drive e registrando o evento em `LOG_AUDITORIA`.
- **Critérios de Aceitação:** Tentativas de download desprovidas de token JWT válido, com perfil inadequado ou de paciente/voluntário não vinculado bloqueiam imediatamente a transmissão, retornando código `HTTP 403 Forbidden`.

#### `RF-23` — Integração Automática com Google Calendar e Geração de Sala Google Meet
- **Prioridade:** `Must Have` | **Módulo:** Módulo C (Integrações)
- **Atores:** Sistema (Automático), Psicólogo Voluntário, Coordenação Técnica, Coordenação Administrativa
- **Descrição:** Sempre que for agendada ou reagendada uma `SESSAO` (`RF-05`, `RF-20`), o backend deve criar ou atualizar automaticamente um evento na **agenda institucional do Google Calendar do CACS** via Google Calendar API v3 (Service Account), solicitando a criação automática de uma sala de videoconferência no **Google Meet** (`conferenceDataVersion=1`, `createRequest` com `hangoutsMeet`) e persistindo `google_calendar_event_id` e `google_meet_link` na tabela `SESSAO`. **Para proteção de privacidade e sigilo (`RN-14`), o sistema NÃO adiciona o e-mail pessoal do paciente como convidado (*attendee*) no evento do Google Calendar**, enviando o link da sala Meet diretamente ao assistido pelos canais transacionais próprios (`RF-21`).
- **Critérios de Aceitação:**
  1. Geração automática e determinística do link único do Google Meet (`https://meet.google.com/xxx-xxxx-xxx`) ao agendar a sessão (com resiliência e retentativa automática caso a API externa oscile);
  2. Exibição do link da sala Meet no painel do psicólogo (`RF-08`) e nas notificações de lembrete ao paciente (`RF-21`);
  3. **Sanitização e isolamento de privacidade:** O evento no Google Calendar institucional contém apenas identificação neutra (`Atendimento AcolherDigital — Sessão XX | Prontuário PRONT-XXXX`), sem e-mail externo do paciente como *attendee* e sem diagnósticos ou queixas clínicas.

#### `RF-21` — Lembretes Automáticos Pré-Sessão para Pacientes
- **Prioridade:** `Could Have` | **Módulo:** Módulo C (Mensageria)
- **Atores:** Sistema (Automático)
- **Descrição:** Rotina programada para verificação diária das agendas e despacho de lembretes automáticos transacionais via e-mail institucional ou WhatsApp aos assistidos, informando dia, horário, modalidade da consulta e, quando `ONLINE`, o link da sala do Google Meet gerado em `RF-23`.
- **Critérios de Aceitação:** O conteúdo das mensagens deve restringir-se a modelos padronizados e neutros aprovados pela coordenação, sendo terminantemente proibida a inclusão de diagnósticos, queixas clínicas ou anotações de prontuário; deve conter mecanismo de opção de descadastramento do canal (*opt-out*); ativação do WhatsApp dependente de chave lógica (*feature toggle*) e orçamento institucional aprovado.

#### `RF-22` — Cobrança Automatizada de Prazos aos Voluntários
- **Prioridade:** `Could Have` | **Módulo:** Módulo C (Mensageria)
- **Atores:** Sistema (Automático)
- **Descrição:** Envio automatizado de notificações transacionais para o e-mail cadastrado ou WhatsApp dos voluntários com pendências na entrega de documentos ou relatórios com atraso.
- **Critérios de Aceitação:** As mensagens devem utilizar modelos pré-aprovados pela coordenação, limitando-se a informar a quantidade numérica de pendências, sem citar nomes de assistidos ou expor dados clínicos confidenciais.

---

## 5. Itens Fora de Escopo — Fase 1 (`FORA-01` a `FORA-04`)

Referência: aba `Requisitos` (Prioridade `Won't Have` — não implementar no MVP).

| ID | Categoria | Título | Motivo / Delimitação | Fluxo Alternativo na Fase 1 |
|---|---|---|---|---|
| `FORA-01` | Integrações | Assinatura Eletrônica Integrada via API Paga (ex.: Clicksign) | Postergada por restrições de custos recorrentes de bilhetagem. | Geração automática de minutas PDF (Termo CAEX e TCLE) com download administrativo e upload manual da versão assinada via GOV.BR ou assinatura física. |
| `FORA-02` | Módulo de Avaliação | Módulo de Pesquisas de Satisfação e Feedback Pós-Alta | Coleta pós-12 sessões permanece externa ao sistema para priorizar o núcleo documental do MVP. | Efetuada manualmente pela coordenação por meio de formulários externos. |
| `FORA-03` | Dashboards / BI | Painéis Analíticos Complexos de BI e Séries Temporais | Dashboards estatísticos preditivos de evasão e correlação temporal complexa não entram na Fase 1. | Tabelas e contadores absolutos de atendimentos. |
| `FORA-04` | Treinamento | Módulo com Ambiente Virtual de Aprendizagem (AVA/EAD) | O sistema não hospedará trilhas de capacitação ou videoaulas para alinhamento em TCC. | Capacitação coordenada presencial ou virtualmente pela Coordenação Técnica fora do sistema. |

---

## 6. Regras de Negócio (`RN-01` a `RN-16`)

Referência: aba `Requisitos` (todas `Must Have`, consolidadas).

| ID | Categoria | Título | Atores | Regra Detalhada | Critério / Fundamento |
|---|---|---|---|---|---|
| `RN-01` | Regras Clínicas | Segregação Deontológica de Prontuários (Sigilo Ético Profissional) | Coord. Administrativa, Admin TI | Membros da Coordenação Administrativa e Administradores de TI estão tecnicamente impedidos de ler ou baixar evoluções clínicas ("Breves Relatos") e fichas de anamnese (`HTTP 403 Forbidden`). A Coordenação Administrativa possui acesso e permissão de download/upload exclusivamente para a **Ficha Cadastral do Paciente**, **TCLE** e **documentos cadastrais de voluntários**. | Código de Ética do CFP e LGPD; barreira aplicacional respaldada por `RNF-13`. |
| `RN-02` | Regras Clínicas | Trava Sequencial de Progressão Clínica | Psicólogos Voluntários, Coord. Técnica | O registro da sessão clínica $N$ exige a validação e armazenamento prévio da sessão $N-1$. A quebra da ordem cronológica sequencial só é permitida mediante autorização explícita de *override* concedida exclusivamente pela Coordenação Técnica. | Integridade sequencial do tratamento breve; *override* exclusivo da Coord. Técnica com justificativa formal registrada. |
| `RN-03` | Regras Clínicas | Sinalizador de Risco e Evasão por Faltas Consecutivas | Sistema, Coord. Técnica | O registro consecutivo de **2 faltas** (`FALTA_JUSTIFICADA` ou `FALTA_INJUSTIFICADA`) para o mesmo paciente dispara compulsoriamente um alerta prioritário no painel da Coordenação Técnica para avaliação psicossocial de suporte e intervenção imediata. | Intervenção ágil e prevenção de abandono ou agravamento clínico. |
| `RN-04` | Regras Clínicas | Retenção Documental Obrigatória pelo Prazo Mínimo de 5 Anos | Sistema | Prontuários, fichas e termos de pacientes em estados `CONCLUIDO`, `INTERROMPIDO` ou `CANCELADO` devem ser retidos sob custódia arquivística segura por no mínimo **5 (cinco) anos** antes de qualquer protocolo de eliminação definitiva. | Resolução CFP nº 001/2009 e LGPD. |
| `RN-05` | Regras de Acesso | Revogação Instantânea de Credenciais por Desligamento | Sistema, Coordenação | A inativação cadastral ou desligamento de um colaborador revoga instantaneamente a validade de todos os seus tokens de acesso ativos (JWT) via incremento de `token_version` no banco, bloqueando imediatamente qualquer requisição subsequente. | Bloqueio imediato de acesso a dados históricos e operacionais. |
| `RN-06` | Regras Clínicas | Consentimento Prévio Obrigatório e Responsabilidade Legal | Sistema, Coordenação | Nenhum atendimento clínico pode ser iniciado sem que o TCLE assinado (`tipo_arquivo = TCLE` e `status_documento = ASSINADO`) esteja formalmente homologado na pasta do assistido. Para pacientes com idade **até 15 anos**, o consentimento deve ser firmado pelo responsável legal devidamente identificado. | Conformidade ética CFP e Art. 14 da LGPD. |
| `RN-07` | Regras Clínicas | Preservação da Historicidade no Remanejamento | Sistema | Ao transferir o assistido para um novo terapeuta (ação permitida à Coordenação Técnica e à Coordenação Administrativa), as sessões (`SESSAO`) e evoluções (`EVOLUCAO_SESSAO`) preenchidas pelo profissional anterior permanecem inalteráveis no MySQL, garantindo a autoria original nos metadados de auditoria e transferindo apenas o direito de leitura/download para continuidade do cuidado clínico. | Autoria original nos metadados e continuidade terapêutica segura. |
| `RN-08` | Regras Clínicas | Retificação de Registro Clínico e Imutabilidade Histórica | Psicólogos Voluntários, Coord. Técnica | Registros clínicos em `EVOLUCAO_SESSAO` não podem ser sobrescritos ou excluídos de forma destrutiva. É assegurado o direito de retificação dentro do prazo parametrizável de **até 60 dias** (valor de referência definido pelo CACS). | Toda retificação insere nova versão (`versao + 1`) em `EVOLUCAO_SESSAO` marcando a anterior como `ativa = false` e registra autor, data/hora UTC e justificativa clínica. |
| `RN-09` | Regras Clínicas | Identificação e Chancela Deontológica dos Registros | Sistema | Todo registro clínico persistido deve registrar compulsoriamente: identificador do paciente, data do atendimento, numeração da sessão, nome completo e registro no CRP do psicólogo responsável, carimbo temporal UTC e chave hash SHA-256 para comprovação de integridade. | Identificação formal da autoria e chancela deontológica do ato profissional. |
| `RN-10` | Regras Clínicas | Identificação Contínua e Unívoca do Prontuário | Sistema | A identificação do prontuário deve seguir padrão sequencial contínuo e único (`PRONT-XXXX`), sendo replicada na Ficha do Paciente e na identificação da pasta digital mantida na nuvem institucional. | Padroniza a governança documental e impede duplicidade. |
| `RN-11` | Comunicação | Utilização de E-mail Pessoal pelos Voluntários | Voluntários, Sistema | É admitido o uso de endereços de e-mail pessoais previamente validados para autenticação e comunicação operacional com os voluntários, tornando obrigatório o uso de senhas fortes e mecanismos de proteção de acesso. | Canal ágil sem exigir provisionamento corporativo prévio. |
| `RN-12` | Regras de Acesso | Atuação Exclusiva da Coordenação Técnica na Supervisão | Coord. Técnica | A Coordenação Técnica exerce atribuições de supervisão clínica e triagem, estando expressamente impedida de manter carteira de pacientes para atendimentos clínicos individuais no sistema. | Impede alocação de pacientes próprios à Coord. Técnica, preservando segregação RBAC. |
| `RN-13` | Regras Clínicas | Elegibilidade por Faixa Etária e Modalidade de Atendimento | Coord. Técnica, Coord. Administrativa, Sistema | Crianças e adolescentes com idade de **até 15 anos completos** só são elegíveis para acolhimento na modalidade **Presencial** nas dependências físicas do CACS. O sistema deve impedir alocação para vagas exclusivamente remotas e exigir cadastro do responsável legal na criação do prontuário. | Bloqueio impeditivo no *match* entre menores de 15 anos e voluntários remotos; responsável legal e TCLE obrigatórios. |
| `RN-14` | Segurança / LGPD | Vedação ao Processamento Automatizado e Uso de IA em Dados Clínicos | Sistema, Equipe de TI | O sistema, integrações (incluindo eventos do Google Calendar/Meet, que não devem incluir e-mail externo do paciente como convidado) e serviços periféricos estão terminantemente proibidos de utilizar ferramentas de IA, LLMs ou serviços terceiros de processamento de texto para classificar, resumir, inferir ou processar relatos de sessão, anamneses ou dados clínicos identificáveis. Conteúdos clínicos reais não podem ser injetados em testes, logs ou compartilhados com terceiros. | Cumprimento da **Regra de Ouro do CACS**. |
| `RN-15` | Regras Clínicas | Tratamento das Faltas e Cancelamentos na Contabilização do Ciclo | Sistema, Psicólogos Voluntários | Apenas sessões com status `REALIZADA` e evolução preenchida são contabilizadas para fins de progressão do ciclo de 12 atendimentos previstos. Sessões com status `FALTA_JUSTIFICADA`, `FALTA_INJUSTIFICADA` ou `CANCELADA` **não** consomem vaga do ciclo. | Garante 12 atendimentos clínicos efetivos ao assistido. |
| `RN-16` | Regras Clínicas | Governança de Priorização e Sinalizadores de Urgência | Coord. Técnica | A atribuição e alteração da escala de urgência/prioridade clínica da fila (**Alta**, **Média**, **Baixa**) é competência **exclusiva da Coordenação Técnica**, apoiada em critérios objetivos validados pela supervisão clínica. A marcação de sofrimento agudo ou urgência é ato **exclusivamente manual**, registrando autor e data/hora, vedada inferência automática sobre texto livre. | Registro obrigatório de autor e data na sinalização; proibida categorização automática por IA e vedada edição pela Coord. Administrativa. |

---

## 7. Requisitos Não Funcionais (`RNF-01` a `RNF-16`)

Referência: aba `Requisitos` (atualizada para **MySQL 8.x externo**, **Java 23 + Spring Boot 3.x**, **Thymeleaf + OpenHTMLtoPDF**, **Docker na VPS HostGator** e **Vercel**).

| ID | Prioridade | Categoria | Título | Atores | Especificação | Critérios / Observações |
|---|---|---|---|---|---|---|
| `RNF-01` | `Must Have` | Segurança / LGPD | Cifra de Dados em Trânsito | Sistema | Toda comunicação externa entre o front-end na Vercel, navegadores clientes, o backend Spring Boot na VPS HostGator e o servidor remoto **MySQL 8.x** deve ocorrer obrigatoriamente sob TLS 1.2 ou superior (HTTPS no proxy reverso da VPS + `?useSSL=true&requireSSL=true` na conexão JDBC com o banco externo). | Certificados SSL/TLS gerenciados automaticamente pelo proxy reverso Docker (Caddy/Nginx) na VPS e pela Vercel no front-end. |
| `RNF-02` | `Must Have` | Segurança / LGPD | Cifra e Hashing de Dados Sensíveis e Clínicos | Sistema | Senhas gravadas exclusivamente com hash **BCrypt** (fator de custo adequado). Campos textuais de evoluções clínicas (`EVOLUCAO_SESSAO.conteudo_cifrado`), anamnese (`ANAMNESE`) e dados sensíveis de saúde em `TRIAGEM` no **MySQL** cifrados na camada aplicacional (JPA `AttributeConverter`) com **AES-256-GCM** antes da persistência, utilizando chave mestra (`APP_CLINICAL_ENCRYPTION_KEY`) carregada de arquivo `.env` restrito (`chmod 600`) na VPS. | Proteção *at-rest* e em trânsito até o banco externo; backup da chave mantido em custódia segura pela Coordenação. |
| `RNF-03` | `Must Have` | Segurança / LGPD | Autenticação JWT com Revogação e MFA Duplo no Admin de TI | Sistema | Sessões com tokens **JWT** assinados com **HMAC-SHA256**, expiração por inatividade (exigindo novo login após expirar) e validação de `token_version` para revogação instantânea (`RN-05`), associados à obrigatoriedade de **MFA por dupla aprovação via e-mail (`senha + token1 + token2` enviados a dois coordenadores)** no login do perfil **`ADMIN_TI`**. | Mitiga sequestro de sessão e acesso unilateral à administração técnica. |
| `RNF-04` | `Must Have` | Segurança / LGPD | Isolamento de Arquivos no Drive e Download Autenticado | Sistema | Terminantemente proibida a geração/exposição de links públicos abertos (`drive.google.com/sharing`). Recuperação e entrega de PDFs (máx. 10 MB) operadas exclusivamente por endpoints autenticados do backend via Service Account em *streaming* de memória, validando JWT, papel RBAC e *ownership*, com registro obrigatório em `LOG_AUDITORIA`. | Garante rastreabilidade total de quem baixou cada documento e bloqueia acessos indevidos com `HTTP 403`. |
| `RNF-05` | `Must Have` | Segurança / LGPD | Exclusão Lógica e Rastreabilidade | Sistema | Proibidos comandos de exclusão física permanente (`DELETE`) em tabelas relacionais de pacientes, ciclos, sessões (`SESSAO`), evoluções clínicas (`EVOLUCAO_SESSAO`) ou colaboradores. Usar marcação lógica (*soft delete* / `ativo = false`). | Mantém integridade referencial para auditorias LGPD/CFP. |
| `RNF-06` | `Must Have` | Armazenamento | Arquitetura de Armazenamento Híbrido e Fonte da Verdade | Sistema | Persistência transacional estruturada e clínica centralizada no **MySQL 8.x externo** (atuando como fonte primária da verdade). Custódia física de binários PDF no Google Drive corporativo do CACS via Service Account. | Aproveita cota filantrópica do Google Workspace e desacopla o banco de dados da VPS da aplicação. |
| `RNF-07` | `Must Have` | Infraestrutura | Implantação Híbrida Containerizada (Vercel + VPS HostGator + MySQL Externo) | Sistema | Front-end React/Vite hospedado na **Vercel** (deploy contínuo via GitHub); Back-end **Java 23 / Spring Boot 3.x** e **proxy reverso TLS** executados via **Docker Compose** em **VPS HostGator (4 GB RAM / 100 GB SSD)**; e **MySQL 8.x** hospedado em servidor externo gerenciado/dedicado com firewall restrito ao IP da VPS e conexão JDBC sobre SSL/TLS. | Facilita reprodutibilidade de deploy, isola recursos da JVM e mantém o banco desacoplado da VPS. |
| `RNF-08` | `Must Have` | Continuidade | Cópias de Segurança Cifradas Fora do Servidor de Banco | Sistema | Rotina diária programada (*Cron Job* na VPS HostGator) extrai dump lógico compactado remoto (`mysqldump --single-transaction --routines --triggers --ssl-mode=REQUIRED -h $DB_HOST ...`) do **MySQL**, aplica cifragem forte (`AES-256`) e envia para pasta protegida de contingência no Google Drive corporativo do CACS. | Mitiga riscos catastróficos (*Disaster Recovery*) no provedor do banco externo. |
| `RNF-09` | `Must Have` | Custos | Previsibilidade e Limite de Custos Operacionais | Sistema | Arquitetura otimizada para os 4 GB de RAM da VPS HostGator (ajuste explícito de heap JVM `-Xms512m -Xmx2048m` no contêiner Docker, geração leve de PDF em memória via `OpenHTMLtoPDF` sem LibreOffice/Chromium) e plano gratuito/institucional na Vercel, mantendo custos dentro dos limites orçamentários do Terceiro Setor. | Sustentabilidade econômico-financeira da ONG. |
| `RNF-10` | `Must Have` | Manutenibilidade | Pilha Tecnológica Padronizada e Código em Português | Sistema | Estritamente **Java 23 + Spring Boot 3.x** (`Thymeleaf + OpenHTMLtoPDF`) no backend, **MySQL 8.x** no banco de dados e **React.js + Vite** no frontend, empacotados via **Docker** no backend, com identificadores de domínio escritos em **Português sem acentos/cedilha**. | Estabilidade de ecossistema e facilidade de manutenção futura. |
| `RNF-11` | `Must Have` | Arquitetura | Desacoplamento Arquitetural (API RESTful) | Sistema | Frontend (Vercel) e Backend (VPS HostGator) totalmente desacoplados, comunicando-se exclusivamente via API RESTful (`/api/v1/...`) com payloads JSON e verbos HTTP semânticos. | Manutenibilidade modular e isolamento de falhas. |
| `RNF-12` | `Must Have` | Governança | Governança Institucional do Código-Fonte | Equipe de TI, CACS | Código-fonte mantido em repositório público no GitHub sob governança institucional do CACS (`cacs-cairbarschutel`) pelo caráter acadêmico/extensão. Vedação absoluta ao versionamento de credenciais, tokens, chaves de API, Service Account `.json`, arquivos `.env` ou dados clínicos reais. CI com *secret scanning* ativo e `.env` mantido apenas localmente na VPS (`chmod 600`) e variáveis de ambiente na Vercel. | Transferência de titularidade ao CACS no encerramento; zero segredos no Git. |
| `RNF-13` | `Must Have` | Segurança / LGPD | Defesa em Profundidade e Segregação da Infraestrutura | Sistema, Equipe de TI, CACS | RBAC é controle aplicacional e não única barreira contra administradores de infraestrutura. Proteção reforçada por contas institucionais da VPS HostGator, provedor MySQL e Google Workspace do CACS, backup da chave mestra `AES-256-GCM` sob custódia da coordenação, arquivo `.env` restrito (`chmod 600`) e auditoria de acessos administrativos com MFA duplo (`token1 + token2`) para `ADMIN_TI`. | Garante governança compartilhada e trilha completa de acessos técnicos. |
| `RNF-14` | `Must Have` | Segurança / LGPD | Sanitização de Logs, Telemetria e Eventos de Calendário | Sistema | Sanitização ativa de trilhas de auditoria, métricas de desempenho, logs de erro do servidor e eventos do Google Calendar/Meet; terminantemente proibido registrar conteúdos de evoluções clínicas, anamneses, diagnósticos ou dados pessoais sensíveis identificáveis em logs, telemetria ou convites de agenda (que também não incluem o e-mail externo do paciente). | Previne vazamentos acidentais em ferramentas de observabilidade e calendários externos. |
| `RNF-15` | `Should Have` | Usabilidade | Responsividade e Acessibilidade Multiplataforma | Sistema | Interface da Área do Psicólogo (Módulo B) fluida e responsiva para smartphones e tablets; painéis da coordenação otimizados para desktop. | Permite registro de relatos clínicos fora de computadores fixos. |
| `RNF-16` | `Should Have` | Usabilidade | Feedback Visual e Prevenção de Submissões Duplicadas | Sistema | Operações transacionais críticas exibem confirmação imediata via alertas contextuais (*toasts*) e desabilitam botões durante o processamento (*anti-double submit*). | Previne duplicidade e melhora previsibilidade ergonômica. |

---

## 8. Estrutura Cadastral Canônica (`EstruturaCadastral.xlsx` + Mapeamento DER)

Referência: `docs/EstruturaCadastral.xlsx` (campos exatos coletados nos formulários de inscrição do CACS, mapeados diretamente para o DER oficial em `DATA_MODEL.md`).

### 8.1 Cadastro de Pacientes / Assistidos (27 Campos)

| # | Coluna | Campo Canônico | Tabela / Coluna DER | Classificação / Observações Técnicas |
|---:|---|---|---|---|
| 1 | `A` | Carimbo de data/hora | `PACIENTE.data_cadastro` | Metadado de inscrição (base para tempo de espera na fila) |
| 2 | `B` | Nome completo | `PACIENTE.nome_completo` | Identificação civil (PII) — exportável no PDF cadastral e minuta TCLE |
| 3 | `C` | CPF | `PACIENTE.cpf` | Identificação civil (PII) — validação de unicidade e minuta TCLE |
| 4 | `D` | RG | `PACIENTE.rg` | Identificação civil (PII) — minuta TCLE |
| 5 | `E` | Data de nascimento | `PACIENTE.data_nascimento` | Cálculo da regra de menoridade ($\le 15$ anos $\rightarrow$ `RF-04`, `RF-05`, `RN-13`) |
| 6 | `F` | Idade | Derivado (`data_nascimento`) | Derivável dinamicamente da data de nascimento |
| 7 | `G` | Sexo | `PACIENTE.sexo` | Dado demográfico |
| 8 | `H` | Estado Civil | `PACIENTE.estado_civil` | Dado demográfico |
| 9 | `I` | Profissão | `PACIENTE.profissao` | Dado socioeconômico |
| 10 | `J` | Escolaridade | `PACIENTE.escolaridade` | Dado socioeconômico |
| 11 | `K` | Telefone/WhatsApp para contato | `PACIENTE.telefone` | Contato operacional (`RF-21`) |
| 12 | `L` | Endereço (com o bairro, cidade e CEP) | `ENDERECO` (`PACIENTE.fk_endereco`) | Endereço completo (PII) em relacionamento 1:1 exclusivo e minuta TCLE |
| 13 | `M` | E-mail | `PACIENTE.email` | Contato operacional e envio de lembretes/link Meet (`RF-21`, `RF-23`) |
| 14 | `N` | Contato de emergência (nome, grau de parentesco, telefone/WhatsApp) | `PACIENTE.contato_emergencia` | Segurança do assistido; atenção redobrada para menores (`RF-04`) |
| 15 | `O` | Limitação | `PACIENTE.limitacao` | Acessibilidade / condições relevantes ao atendimento |
| 16 | `P` | Participa de algum programa social? (Ex: COMPP/CREAS) | `PACIENTE.participa_programa_social` | Indicador socioassistencial / encaminhamento protetivo (`RF-03`) |
| 17 | `Q` | Se sim, qual? | `PACIENTE.qual_programa_social` | Condicional ao campo 16 |
| 18 | `R` | Qual é o principal motivo que o faz procurar terapia hoje? | `TRIAGEM.motivo_terapia_cifrado` | **Dado sensível de saúde** — cifra `AES-256-GCM` (`RNF-02`), restrito a clínica (`RN-01`) |
| 19 | `S` | Quais são as suas maiores queixas neste momento? | `TRIAGEM.maiores_queixas_cifrado` | **Dado sensível de saúde** — cifra `AES-256-GCM` (`RNF-02`), restrito a clínica (`RN-01`) |
| 20 | `T` | Você já fez acompanhamento psicológico antes? | `TRIAGEM.fez_acompanhamento_anterior` | **Dado sensível de saúde** — histórico clínico (`TRIAGEM`) |
| 21 | `U` | Tem algum diagnóstico de transtorno ou saúde mental? | `TRIAGEM.diagnostico_saude_mental_cifrado` | **Dado sensível de saúde** — cifra `AES-256-GCM` (`RNF-02`), nunca expor em PDF cadastral/logs |
| 22 | `V` | Você está trabalhando no momento? | `TRIAGEM.trabalhando_atualmente` | Dado socioeconômico |
| 23 | `W` | Quais dias e horários você tem disponibilidade para o atendimento? | `DISPONIBILIDADE_HORARIO` (`fk_paciente`) | Grade estruturada para cruzamento no *match* (`RF-05`, `RF-20`) |
| 24 | `X` | Você prefere atendimento individual ou em grupo? | `TRIAGEM.preferencia_modalidade` | Preferência de atendimento |
| 25 | `Y` | Você tem acesso à internet e poderia participar de atendimentos online, caso necessário? | `TRIAGEM.disponibilidade_online` | Elegibilidade de modalidade (bloqueado para `Online` se idade $\le 15$ conforme `RN-13`) |
| 26 | `Z` | Gostaria de compartilhar algo importante sobre você ou sua situação? | `TRIAGEM.observacoes_paciente_cifrado` | **Dado sensível / texto livre** — cifra `AES-256-GCM`, vedada inferência automática (`RN-14`, `RN-16`) |
| 27 | `AA` | Autorização | `PACIENTE.autorizacao_lgpd` | Aceite inicial de inscrição (complementado pelo TCLE assinado em `RF-04` / `RN-06`) |

> **Campos adicionais obrigatórios para menores ($\le 15$ anos) por `RF-04` e `RN-13`:** `nome_responsavel_legal`, `cpf_responsavel_legal`, `contato_responsavel_legal` em `PACIENTE` + bloco condicional na minuta do TCLE e TCLE assinado pelo responsável legal em `ARQUIVO`.
>
> **Delimitação do PDF da Ficha Cadastral (`COORDENACAO_ADMINISTRATIVA`):** O PDF cadastral gerado/baixado pela Coordenação Administrativa exporta exclusivamente os dados civis e operacionais (`PACIENTE`, `ENDERECO`, disponibilidade/preferência e responsável legal). Os campos clínicos de `TRIAGEM` (`motivo_terapia_cifrado`, `maiores_queixas_cifrado`, `fez_acompanhamento_anterior`, `diagnostico_saude_mental_cifrado`, `observacoes_paciente_cifrado`) **nunca** são incluídos no PDF acessível à Coordenação Administrativa.

---

### 8.2 Cadastro de Psicólogos Voluntários (15 Campos)

| # | Coluna | Campo Canônico | Tabela / Coluna DER | Observações Técnicas |
|---:|---|---|---|
| 1 | `A` | Carimbo de data/hora | `COLABORADOR.data_cadastro` | Metadado de inscrição |
| 2 | `B` | Endereço de e-mail | `COLABORADOR.email` | E-mail do formulário |
| 3 | `C` | Nome Completo | `COLABORADOR.nome_completo` | Identificação civil, chancela deontológica (`RN-09`) e minuta Termo CAEX |
| 4 | `D` | Telefone para contato (WhatsApp) | `COLABORADOR.telefone` | Principal meio de comunicação oficial do CACS |
| 5 | `E` | E-mail | `LOGIN.email` / `COLABORADOR.email` | E-mail de contato e login (`RN-11`) |
| 6 | `F` | CPF | `COLABORADOR.cpf` | Identificação civil (validação de unicidade) e minuta Termo CAEX |
| 7 | `G` | CRP Ativo / Situação do registro | `COLABORADOR.num_crp` | Aceita registro CRP ativo ou indicação de graduação concluída aguardando emissão do CRP; chancela obrigatória em `RN-09`, minuta Termo CAEX e conferência documental em `RF-07` |
| 8 | `H` | Perfil de rede social (LinkedIn ou profissional — opcional) | `COLABORADOR.rede_social` | Referência profissional complementar |
| 9 | `I` | Modalidade de Atendimento | `COLABORADOR.modalidade_atendimento` | `PRESENCIAL`, `ONLINE` ou `AMBAS` (usado na trava de elegibilidade `RN-13`) |
| 10 | `J` | Especialidade | `COLABORADOR.especialidade` | Ex.: psicoterapia individual, terapia de grupo, atendimento infantil |
| 11 | `K` | Público-Alvo Preferencial | `COLABORADOR.publico_alvo_preferencial` | Ex.: crianças, adolescentes, adultos, idosos |
| 12 | `L` | Experiência Anterior | `COLABORADOR.experiencia_anterior` | Breve descrição das experiências em psicologia ou voluntariado |
| 13 | `M` | Proposta de Atendimento | `COLABORADOR.proposta_atendimento` | Ex.: abordagem teórica, número de sessões, objetivos |
| 14 | `N` | Quantidade de sessões por semana | `COLABORADOR.limite_sessoes_semana` | Limite semanal de vagas para *match* (`RF-05`) |
| 15 | `O` | Horários Disponíveis | `DISPONIBILIDADE_HORARIO` (`fk_colaborador`) | Grade horária semanal estruturada para cruzamento com pacientes |

---

## 9. Marcos Entregáveis (`M1` a `M14`) e Rastreabilidade de Sprints

Referência: abas `Marcos Entregáveis`, `Sprints` e `Cronograma` (datas dos Marcos sincronizadas com o encerramento das respectivas Sprints).

### 9.1 Marcos (`M1`–`M14`)

| ID | Marco | Data de Entrega | Entregáveis Técnicos | Foco RBAC / Conformidade |
|---|---|---|---|---|
| `M1` | Diagramas & Planejamento | 28/10/2026 | ERS definitivo, DER relacional, Arquitetura e Matriz de Rastreabilidade bidirecional. | Alinhamento com CFP e ANPD/LGPD. |
| `M2` | Protótipo de Alta Fidelidade | 25/11/2026 | Fluxos e componentes (triagem, dashboard do voluntário e gestão documental). | Homologação de usabilidade com o CACS. |
| `M3` | Fundação da Arquitetura & Setup | 09/12/2026 | Projetos desacoplados (**Java 23 + Spring Boot 3.x** + React/Vite), **MySQL 8.x** via Docker Compose (dev), migrações Flyway e entidades JPA do DER oficial. | Modelagem dos 4 perfis (`ADMIN_TI`, `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`, `PSICOLOGO_VOLUNTARIO`). |
| `M4` | Autenticação & Autorização RBAC | 23/12/2026 | Spring Security stateless JWT com `token_version`, expiração por inatividade, MFA duplo por e-mail (`senha + token1 + token2`) para `ADMIN_TI` e AuthContext no React. | Bloqueio de rotas/APIs com `HTTP 403 Forbidden`. |
| `M5` | Documentos, Geração PDF, Google Drive & Calendar/Meet | 20/01/2027 | Endpoints REST integrados à Google Drive API v3 (Service Account, download autenticado em memória, máx. 10 MB), motor **Thymeleaf + OpenHTMLtoPDF** para minutas do Termo CAEX e TCLE, e Google Calendar API v3 com geração automática de links **Google Meet** na agenda institucional. | Custódia isolada sem links públicos do Drive e eventos Calendar sem e-mail externo do paciente. |
| `M6` | Onboarding de Voluntários & TCLE | 03/02/2027 | Geração automática das minutas (Termo CAEX e TCLE), download administrativo, upload das versões assinadas (`status_documento = ASSINADO`), validação documental de Carteira do CRP e cadastro `PRONT-XXXX`. | Validação documental compartilhada entre Coord. Técnica e Coord. Administrativa; download próprio pelo voluntário. |
| `M7` | Triagem, Fila e Vinculação (Match) | 17/02/2027 | Cadastro `PRONT-XXXX`, fila com urgência definida exclusivamente pela Coord. Técnica, *match* cruzando `DISPONIBILIDADE_HORARIO` e remanejamento por ambas as coordenações preservando histórico. | Segregação entre classificação de urgência clínica (Coord. Técnica) e gestão de vagas/remanejamento (ambas coordenações). |
| `M8` | Prontuário Clínico & Anamnese | 03/03/2027 | Ficha de Acolhimento e Anamnese (`ANAMNESE`) com criptografia em repouso (`AES-256-GCM`) no MySQL via `.env` (`chmod 600`). | Bloqueio estrito (`HTTP 403`) de anamnese para `COORDENACAO_ADMINISTRATIVA` e `ADMIN_TI`. |
| `M9` | Evoluções (12 Relatos) & Trava | 17/03/2027 | 12 "Breves Relatos" em TCC (`SESSAO` + `EVOLUCAO_SESSAO`), trava sequencial ($N$ exige $N-1$), retificação imutável, exportação PDF e *override* supervisor. | Textos clínicos restritos ao terapeuta responsável e à Coord. Técnica. |
| `M10` | PEP Unificado & Testes de Sigilo | 31/03/2027 | Visão unificada do PEP e testes automatizados de penetração/autorização (Spring Security Test + Testcontainers) contra BOLA e IDOR. | Blindagem total contra vazamento clínico para `ADMIN_TI` e `COORDENACAO_ADMINISTRATIVA`. |
| `M11` | Observabilidade & Logs de Auditoria | 14/04/2027 | Logs técnicos (Logback/Spring AOP) e trilha de auditoria imutável (`LOG_AUDITORIA`) de acessos, downloads e negócio. | `ADMIN_TI` exclusivo em logs técnicos; coordenações em auditorias de acesso. |
| `M12` | Auditoria & Provisionamento Docker VPS HostGator | 28/04/2027 | Dashboard de auditoria, deploy containerizado (**Docker Compose**: `backend` + `reverse-proxy` TLS) na **VPS HostGator (4 GB RAM / 100 GB SSD)** conectado via SSL/TLS ao **MySQL 8.x externo** e deploy front-end na **Vercel**. | Firewall do MySQL externo restrito ao IP da VPS e conexão JDBC sobre SSL/TLS. |
| `M13` | Migração Legada (ETL) & Homologação | 26/05/2027 | Scripts ETL da base ativa (14 pacientes em atendimento + 11 na fila) para o MySQL e UAT com o CACS. | Integridade referencial dos prontuários migrados validada com o CACS. |
| `M14` | Go-Live, Treinamento & Handover | 30/09/2027 | Produção na VPS HostGator + MySQL externo + Vercel, treinamento, manuais, apresentação final e transferência de titularidade (*Ownership*) no GitHub ao CACS. | Governança institucional autônoma e conformidade plena à LGPD. |

### 9.2 Mapeamento de Sprints (`S01`–`S26`)

| Sprint | Período | Marco | Escopo Principal |
|---|---|---|---|
| `S01` | 03/09/2026 – 16/09/2026 | `M1` | Proposta institucional, definição de stack (Java 23/Spring Boot 3.x, React/Vite, MySQL 8), fronteiras do MVP |
| `S02` | 17/09/2026 – 30/09/2026 | `M1` | Alinhamento IFSP/CACS, definição de infraestrutura híbrida (Docker VPS HostGator + MySQL externo + Vercel), levantamento LGPD/CFP |
| `S03` | 01/10/2026 – 14/10/2026 | `M1` | ERS v1.0, diagramas arquiteturais, DER relacional, Notion e matriz RBAC |
| `S04` | 15/10/2026 – 28/10/2026 | `M1` | Homologação ERS, DATA_MODEL e ARCHITECTURE definitivos com CACS, casos de uso e Design System |
| `S05` | 29/10/2026 – 11/11/2026 | `M2` | Wireframes, triagem por prioridade e painel do voluntário / Breve Relato |
| `S06` | 12/11/2026 – 25/11/2026 | `M2` | Protótipo navegável alta fidelidade, fluxos de download PDF e homologação de usabilidade |
| `S07` | 26/11/2026 – 09/12/2026 | `M3` | Setup repositórios, Spring Boot 3.x (Java 23) + React/Vite, Docker MySQL 8, Flyway e entidades JPA do DER |
| `S08` | 10/12/2026 – 23/12/2026 | `M4` | Spring Security JWT com `token_version`, expiração por inatividade, MFA duplo (`senha + token1 + token2`) para `ADMIN_TI`, AuthContext React e HTTP 403 |
| `REC` | 24/12/2026 – 06/01/2027 | `—` | Recesso de fim de ano IFSP |
| `S09` | 07/01/2027 – 20/01/2027 | `M5` | Google Drive API v3 (Service Account, download autenticado em memória, máx. 10 MB), Thymeleaf + OpenHTMLtoPDF para minutas CAEX/TCLE, Google Calendar API v3 + Google Meet |
| `S10` | 21/01/2027 – 03/02/2027 | `M6` | Onboarding, fluxo completo de minutas geradas e upload de versões assinadas (`PENDENTE_ASSINATURA` $\rightarrow$ `ASSINADO`), upload/download próprio do voluntário, download cadastral PDF e cadastro `PRONT-XXXX` |
| `S11` | 04/02/2027 – 17/02/2027 | `M7` | Fila de triagem, urgência clínica (Coord. Técnica), Match (`DISPONIBILIDADE_HORARIO`) e remanejamento (ambas coordenações) preservando histórico |
| `S12` | 18/02/2027 – 03/03/2027 | `M8` | Ficha de Acolhimento/Anamnese (`ANAMNESE`), criptografia `AES-256-GCM` via `.env` e download autenticado da Anamnese |
| `S13` | 04/03/2027 – 17/03/2027 | `M9` | 12 Breves Relatos TCC (`SESSAO` + `EVOLUCAO_SESSAO`), trava sequencial, retificação imutável, exportação PDF, *override* supervisor e alerta de 2 faltas consecutivas |
| `S14` | 18/03/2027 – 31/03/2027 | `M10` | PEP integrado, testes BOLA/IDOR e sigilo LGPD (Spring Security Test + Testcontainers) |
| `S15` | 01/04/2027 – 14/04/2027 | `M11` | Logs técnicos, trilha de auditoria imutável (`LOG_AUDITORIA`) para acessos e downloads e dashboard de auditoria |
| `S16` | 15/04/2027 – 28/04/2027 | `M12` | Deploy Docker Compose (`backend` + `reverse-proxy` TLS) na **VPS HostGator (4 GB RAM)**, conexão SSL/TLS ao **MySQL 8 externo**, deploy front-end na **Vercel** e Cron diário de backup (`mysqldump` cifrado para Drive) |
| `S17` | 29/04/2027 – 12/05/2027 | `M13` | Scripts e carga ETL (14 pacientes ativos + 11 na fila), staging e homologação UAT com CACS |
| `S18` | 13/05/2027 – 26/05/2027 | `M13` | Refatoração pós-UAT, otimização SQL/JPA no MySQL e polimento mobile para voluntários |
| `S19` | 27/05/2027 – 09/06/2027 | `M14` | Configuração final de produção, Manual do Usuário e Guia de Manutenção Docker/VPS |
| `S20` | 10/06/2027 – 23/06/2027 | `M14` | Treinamento da equipe CACS e Go-Live assistido (desligamento de fluxos legados) |
| `REC` | 24/06/2027 – 07/07/2027 | `—` | Recesso intermediário IFSP |
| `S21` | 08/07/2027 – 21/07/2027 | `M14` | Operação assistida, monitoramento VPS HostGator/MySQL externo/Vercel/Drive e verificação de backups off-site |
| `S22` | 22/07/2027 – 04/08/2027 | `M14` | Estabilidade pós-ciclos, desligamento definitivo das planilhas legadas e ajustes finos |
| `S23` | 05/08/2027 – 18/08/2027 | `M14` | Handover: transferência da organização GitHub e credenciais mestre/VPS/MySQL/Service Account ao CACS |
| `S24` | 19/08/2027 – 01/09/2027 | `M14` | Relatório Final de Extensão, Termo de Aceite do CACS e métricas socioassistenciais |
| `S25` | 02/09/2027 – 15/09/2027 | `M14` | Preparação da apresentação e banca IFSP Câmpus São Paulo |
| `S26` | 16/09/2027 – 30/09/2027 | `M14` | Apresentação pública de encerramento e transição para operação autônoma |

---

## 10. Decisões Arquiteturais Consolidadas (`DA-001` a `DA-004`)

### `DA-001` — A entidade `SESSAO` representa agendamento e atendimento (Fechada)
- **Status:** Aprovada e fechada.
- **Definição:** A entidade `SESSAO` representa o compromisso agendado e, posteriormente, o atendimento realizado, sem criar tabela separada de `AGENDAMENTO`.
- **Catálogo fechado de estados (`status_sessao`):** `AGENDADA`, `REALIZADA`, `FALTA_JUSTIFICADA`, `FALTA_INJUSTIFICADA`, `CANCELADA`.
- **Regras operacionais fechadas:**
  1. **Reagendamento:** Atualiza `data_hora` e `modalidade` na mesma linha de `SESSAO` (e sincroniza o evento no Google Calendar) enquanto `status_sessao = AGENDADA`, sem criar nova sessão.
  2. **Contagem do ciclo de 12 sessões:** Apenas sessões com `status_sessao = REALIZADA` e registro clínico em `EVOLUCAO_SESSAO` avançam a contagem (`1..12`). Sessões `CANCELADA`, `FALTA_JUSTIFICADA` ou `FALTA_INJUSTIFICADA` não consomem vaga do ciclo.
  3. **Imutabilidade clínica:** O texto clínico não fica em coluna mutável de `SESSAO`, mas na tabela filha `EVOLUCAO_SESSAO` (`1:N`), versionada e cifrada com `AES-256-GCM`.

### `DA-002` — Política de Entrega, Minutas Automáticas e Download de Documentos PDF (Fechada)
- **Status:** Aprovada e fechada.
- **Definição:** O sistema gera automaticamente minutas pré-preenchidas em PDF A4 (Termo de Adesão CAEX e TCLE) via **Thymeleaf + OpenHTMLtoPDF (`openhtmltopdf-pdfbox`)** no momento das inscrições públicas, disponibiliza **download autenticado de PDFs** (limite máximo de upload de 10 MB por arquivo) conforme a Matriz RBAC da Seção 2 e separa formalmente `tipo_arquivo` de `status_documento` (`PENDENTE_ASSINATURA`, `ASSINADO`, `VIGENTE`) na tabela `ARQUIVO`.
- **Regras operacionais fechadas:**
  1. Nenhum arquivo possui link público de compartilhamento do Google Drive.
  2. Todo download passa por endpoint REST autenticado no Spring Boot (via Service Account em *streaming* de memória), validando JWT, perfil RBAC, *ownership* (vínculo do paciente ou titularidade do próprio voluntário) e gravando trilha em `LOG_AUDITORIA`.
  3. **Ciclo de Assinatura (Minuta $\rightarrow$ Assinado):** Na inscrição pública do voluntário ou paciente, o sistema gera a minuta (`status_documento = PENDENTE_ASSINATURA`) na aba **Documentos** do respectivo Drawer. A Coordenação Administrativa baixa o PDF, encaminha para assinatura externa e faz o upload da versão assinada (`status_documento = ASSINADO`). Os templates base institucionais em branco ficam centralizados na tela **Documentos Institucionais / Modelos**.
  4. `COORDENACAO_ADMINISTRATIVA` baixa apenas Ficha Cadastral do Paciente, TCLE (minuta e assinado), documentos de voluntários (Termo CAEX minuta/assinado e CRP) e modelos em branco (`HTTP 403` em Anamnese e Breves Relatos).
  5. `COORDENACAO_TECNICA` baixa documentos clínicos e cadastrais de pacientes, documentos de cadastro de voluntários e modelos em branco.
  6. `PSICOLOGO_VOLUNTARIO` baixa Ficha Cadastral, TCLE, Anamnese e todos os Breves Relatos dos seus pacientes vinculados, além dos seus próprios documentos cadastrais e modelos em branco.

### `DA-003` — Infraestrutura Containerizada na VPS com MySQL Externo (Fechada)
- **Status:** Aprovada e fechada.
- **Definição:** A VPS HostGator (4 GB RAM / 100 GB SSD) executa via **Docker Compose** exclusivamente o `backend` (Java 23 + Spring Boot 3.x) e o `reverse-proxy` (TLS automático), conectando-se via JDBC sobre SSL/TLS ao servidor **MySQL 8.x externo**.

### `DA-004` — Padronização de Idioma do Código em Português (Fechada)
- **Status:** Aprovada e fechada.
- **Definição:** Todo identificador de domínio e aplicação (classes, entidades, componentes, hooks, serviços, métodos, variáveis, DTOs e endpoints REST) deve ser escrito **obrigatoriamente em Português sem acentos e sem cedilha** (`Paciente`, `EvolucaoSessao`, `registrarEvolucao()`, `codigoProntuario`, `/api/v1/pacientes`), mantendo em inglês apenas palavras-chave e primitivas nativas das linguagens/frameworks.

---

## 11. Checklist Rápido de Verificação para Agentes de IA (Antes de Entregar Código)

- [ ] **Stack, Idioma e Banco:** Código escrito em **Português sem acentos/cedilha** para **Java 23 + Spring Boot 3.x** (`Thymeleaf + OpenHTMLtoPDF`), **React + Vite + TypeScript** e dialeto **MySQL 8.x** (via Flyway), alinhado ao DER relacional oficial (`PACIENTE`, `TRIAGEM`, `ANAMNESE`, `CICLO`, `SESSAO`, `EVOLUCAO_SESSAO`, `COLABORADOR`, `LOGIN`, `DISPONIBILIDADE_HORARIO`, `ARQUIVO`, `ENDERECO`, `PERFIL`, `PERMISSAO`, `PERFIL_PERMISSAO`, `LOG_AUDITORIA`).
- [ ] **Geração Automática de Minutas e Status Documental (`DA-002`):** Inscrições públicas geram automaticamente o PDF pré-preenchido (`TERMO_ADESAO` e `TCLE` com `status_documento = PENDENTE_ASSINATURA`) via `Thymeleaf + OpenHTMLtoPDF`, permitindo download da minuta e posterior upload da versão assinada (`status_documento = ASSINADO`) nos Drawers de detalhes.
- [ ] **Criptografia e Imutabilidade:** Textos clínicos em `EVOLUCAO_SESSAO`, `ANAMNESE` e campos clínicos de `TRIAGEM` cifrados com `AES-256-GCM` (chave via `.env`), sem `DELETE` físico e preservando versões anteriores em `EVOLUCAO_SESSAO` nas retificações (`ativa = false` + nova linha).
- [ ] **RBAC, MFA e Downloads (`HTTP 403`):**
  - Login de `ADMIN_TI` exige `senha + token1 + token2` enviados por e-mail a dois coordenadores ativos (com fallback TOTP documentado se houver apenas 1 coordenador) e bloqueia acesso/download a qualquer documento de paciente ou voluntário.
  - `COORDENACAO_ADMINISTRATIVA` pode validar documentos, baixar minutas e subir versões assinadas, fazer *match*/remanejamento e baixar PDF da Ficha Cadastral, TCLE e documentos de voluntários, mas recebe `HTTP 403 Forbidden` em Anamnese, Breves Relatos e alteração de urgência clínica.
  - `COORDENACAO_TECNICA` detém exclusividade sobre nível de urgência clínica na triagem, *override* de sequência, extensão de ciclo e desfechos clínicos, além de baixar documentos de pacientes e voluntários.
  - `PSICOLOGO_VOLUNTARIO` acessa e baixa documentos apenas de seus pacientes vinculados e seus próprios documentos cadastrais.
- [ ] **Menores de $\le 15$ anos:** Validação bloqueante de responsável legal + bloco condicional no TCLE (`RF-04`, `RN-06`) e impedimento de vínculo com voluntários exclusivamente `Online` (`RF-05`, `RN-13`).
- [ ] **Google Calendar & Meet (`RF-23`):** Agendamento/reagendamento de `SESSAO` cria/atualiza evento na agenda institucional do CACS com sala do Google Meet (`conferenceDataVersion=1`), **sem** adicionar o e-mail pessoal do paciente como convidado e sem dados clínicos.
- [ ] **Trava Sequencial e Faltas:** Evoluções clínicas validam sequência $N-1 \rightarrow N$ (exceto *override* autenticado da `COORDENACAO_TECNICA`); apenas `REALIZADA` conta no ciclo de 12 sessões; 2 faltas consecutivas emitem alerta à `COORDENACAO_TECNICA`.
- [ ] **Testes e Evidências:** Toda entrega inclui testes automatizados com **JUnit 5 + Mockito**, **Spring Security Test** (matriz negativa RBAC `HTTP 403`) e **Testcontainers (MySQL 8)**.