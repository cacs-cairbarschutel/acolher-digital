# AcolherDigital — Arquitetura de Software Definitiva

> **Status:** Contrato técnico definitivo, 100% sincronizado com `SRS.md`, `DATA_MODEL.md` e `SKILLS-frontend.md`. Toda implementação gerada por Agentes de IA ou engenheiros deve seguir estritamente as convenções, fronteiras e padrões estabelecidos neste documento.

---

## 1. Visão Geral e Topologia de Infraestrutura

O **AcolherDigital** é uma aplicação web modularizada para gestão de psicoterapia breve voluntária do Complexo Assistencial Cairbar Schutel (CACS), com front-end e back-end totalmente desacoplados via API RESTful JSON (`/api/v1/...`).

### 1.1 Stack Tecnológica Oficial

| Camada | Tecnologia / Versão Oficial | Responsabilidade |
|---|---|---|
| **Frontend** | React 18+ / Vite / TypeScript / Tailwind CSS | SPA responsiva hospedada na **Vercel** (HTTPS/TLS automático). |
| **Backend** | **Java 23 + Spring Boot 3.x** (Spring Web, Spring Security, Spring Data JPA, Spring Validation, Spring AOP) | API RESTful stateless, regras de negócio, RBAC, criptografia aplicacional e orquestração de integrações. |
| **Geração de PDF** | **Spring Boot Thymeleaf + `io.github.openhtmltopdf:openhtmltopdf-pdfbox`** | Renderização leve em memória (sem LibreOffice/Chromium) de minutas A4 pré-preenchidas (Termo CAEX e TCLE) e relatórios clínicos. |
| **Banco de Dados (Prod)** | **MySQL 8.x Externo** (servidor dedicado/gerenciado fora da VPS) | Fonte primária da verdade relacional, acessado via JDBC sobre **SSL/TLS obrigatório**. |
| **Banco de Dados (Dev)** | **MySQL 8.x** via `docker-compose.dev.yml` + **Flyway** | Paridade total de dialeto SQL e migrações versionadas (`V1__...sql`). |
| **Containerização VPS** | **Docker + Docker Compose** na **VPS HostGator (4 GB RAM / 100 GB SSD)** | Execução isolada dos contêineres `backend` (JVM) e `reverse-proxy` (Caddy/Nginx com TLS automático). |
| **Armazenamento PDF** | **Google Drive API v3** (Service Account `@cairbarschutel.org`) | Custódia física de arquivos PDF (máx. 10 MB), sem links públicos. |
| **Agenda e Sala Online** | **Google Calendar API v3 + Google Meet** | Eventos na agenda institucional do CACS com sala Meet automática (sem *attendee* externo). |
| **Mensageria** | **SMTP Institucional** (JavaMailSender) | Envio de tokens OTP MFA (`ADMIN_TI`), recuperação de senha e lembretes neutros. |

### 1.2 Topologia de Produção (Vercel + Docker VPS HostGator + MySQL Externo)

```text
[Navegador / Cliente]
        │
        ├──(HTTPS TLS 1.3)──▶ [Vercel CDN] (React + Vite SPA)
        │
        └──(HTTPS TLS 1.3 /api/v1/*)──▶ [VPS HostGator — 4 GB RAM / 100 GB SSD]
                                              │
                                              ▼ (Docker Network Interna)
                                       ┌─────────────────────────────┐
                                       │  Contêiner: reverse-proxy   │ (Caddy / Nginx + Let's Encrypt)
                                       └──────────────┬──────────────┘
                                                      │ HTTP :8080
                                                      ▼
                                       ┌─────────────────────────────┐
                                       │  Contêiner: backend         │ (Java 23 + Spring Boot 3.x)
                                       │  Heap: -Xms512m -Xmx2048m   │ (.env montado chmod 600)
                                       └──────┬───────────────┬──────┘
                                              │               │
                 ┌────────────────────────────┘               └────────────────────────────┐
                 ▼ (JDBC over SSL/TLS — IP VPS liberado no Firewall)                        ▼ (HTTPS Outbound)
      [Servidor MySQL 8.x Externo]                                            [Google APIs: Drive v3 & Calendar/Meet]
```

---

## 2. Princípios Arquiteturais Inegociáveis

1. **Padronização do Código em Português (Manutenibilidade):** Todo o código de domínio e aplicação (classes, entidades, serviços, controladores, métodos, variáveis, atributos, DTOs e endpoints REST) deve ser escrito **obrigatoriamente em Português sem acentos e sem cedilha** (`Paciente`, `EvolucaoSessao`, `registrarEvolucao()`, `codigoProntuario`, `/api/v1/pacientes`), mantendo em inglês apenas palavras-chave da linguagem/framework (`class`, `Optional`, `ResponseEntity`, `status`, `id`).
2. **Fronteiras Modulares Estritas:** Módulos de negócio nunca acessam diretamente os `Repositories` de outros módulos; toda comunicação intermodular ocorre via interfaces/serviços da camada `application/service`.
3. **Autorização Defense-in-Depth:** Guards no React (`GuardaPerfil`) são apenas UX. Toda rota de API aplica `@PreAuthorize` + verificação programática de *ownership* (vínculo psicólogo-paciente ou titularidade do próprio voluntário) no Spring Security.
4. **Criptografia na Camada Aplicacional (`AES-256-GCM`):** Campos clínicos sensíveis nunca chegam em claro ao driver JDBC nem ao MySQL externo.
5. **Imutabilidade e Rastreabilidade:** Nunca executar `DELETE` físico em entidades de negócio ou `UPDATE` destrutivo em `EVOLUCAO_SESSAO`. Toda ação sensível e todo acesso negado (`HTTP 403`) alimentam `LOG_AUDITORIA`.
6. **Zero Dados Clínicos em Logs ou Serviços Externos:** Logs técnicos (Logback), exceções HTTP (`ProblemDetail`), e-mails e eventos do Google Calendar são sanitizados contra qualquer termo clínico ou diagnóstico.

---

## 3. Arquitetura do Backend (`Java 23 + Spring Boot 3.x`)

### 3.1 Convenção de Idioma no Back-end (Regra Obrigatória para Agentes de IA)

Para garantir legibilidade e facilidade de manutenção futura pela equipe do CACS/IFSP, adote estritamente:
- **Classes, Entidades, Serviços, Controladores e DTOs (`PascalCase` em Português):** `Paciente.java`, `PacienteController.java`, `PacienteService.java`, `PacienteRequisicaoDTO.java`, `PacienteRespostaDTO.java`, `EvolucaoSessaoService.java`, `GeradorMinutaPdfService.java`.
- **Métodos e Variáveis (`camelCase` em Português):** `buscarPorProntuario()`, `registrarEvolucao()`, `gerarMinutaTermoCaex()`, `gerarMinutaTcle()`, `validarMenoridade()`, `codigoProntuario`, `dataNascimento`.
- **Rotas REST (`kebab-case` em Português):** `/api/v1/autenticacao/login`, `/api/v1/pacientes`, `/api/v1/colaboradores`, `/api/v1/sessoes`, `/api/v1/evolucoes-sessao`, `/api/v1/documentos`, `/api/v1/publico/inscricoes/voluntarios`, `/api/v1/publico/inscricoes/pacientes`.
- **Higiene de Identificadores:** Nunca utilize acentos, til ou cedilha em nomes de arquivos, classes, métodos, variáveis ou URLs (use `evolucao`, `sessao`, `triagem`, `usuario`, `endereco`, `disponibilidade`, `inscricao`).

### 3.2 Estrutura de Pacotes Oficial

```text
acolher-digital-backend/
├── Dockerfile
├── docker-compose.yml              # Produção VPS (backend + reverse-proxy)
├── docker-compose.dev.yml          # Desenvolvimento local (backend + mysql-dev)
├── .env.example                    # Template sem segredos
└── src/
    ├── main/
    │   ├── java/br/com/acolherdigital/
    │   │   ├── AcolherDigitalApplication.java
    │   │   ├── config/             # CorsConfig, SegurancaConfig, AssincronoConfig, OpenApiConfig, FusoHorarioConfig
    │   │   ├── seguranca/          # ProvedorTokenJwt, FiltroAutenticacaoJwt, UsuarioAutenticado, DesafioMfaService, FiltroLimiteTaxa
    │   │   ├── criptografia/       # AesGcmCriptografiaService, ConversorAtributoCriptografado, Sha256IntegridadeUtil
    │   │   ├── excecoes/           # TratadorGlobalExcecoes (RFC 7807), RegraNegocioException, AuditoriaAcessoNegadoListener
    │   │   ├── infraestrutura/     # GoogleDriveAdapter, GoogleCalendarMeetAdapter, SmtpEmailAdapter, RenderizadorHtmlPdfAdapter
    │   │   ├── compartilhado/      # PaginaRespostaDTO<T>, Auditavel (@Auditavel + AuditoriaAspect)
    │   │   └── modulos/
    │   │       ├── autenticacao/   # api/{controller,dto}, application/service
    │   │       ├── usuario/        # api/{controller,dto}, application/service, domain/{entity,repository,enums}
    │   │       ├── paciente/       # api/{controller,dto}, application/service, domain/{entity,repository,enums}
    │   │       ├── agenda/         # api/{controller,dto}, application/service, domain/{entity,repository,enums}
    │   │       ├── clinica/        # api/{controller,dto}, application/service, domain/{entity,repository,enums}
    │   │       ├── documento/      # api/{controller,dto}, application/service, domain/{entity,repository,enums}
    │   │       └── auditoria/      # api/{controller,dto}, application/service, domain/{entity,repository,enums}
    │   └── resources/
    │       ├── application.yml
    │       ├── templates/
    │       │   └── documentos/     # termo-voluntariado-caex.html, tcle-paciente.html (XHTML Thymeleaf A4)
    │       └── db/migration/       # V1__create_schema.sql, V2__seed_perfis_permissoes.sql
    └── test/
        └── java/br/com/acolherdigital/
            ├── unitario/           # JUnit 5 + Mockito (regras de negócio, trava sequencial, menoridade, crypto, PDF)
            └── integracao/         # SpringBootTest + Testcontainers (MySQL 8) + matriz negativa RBAC (HTTP 403)
```

### 3.3 Padrão Interno dos Módulos e Regras de Dependência

Todo módulo funcional (`autenticacao`, `usuario`, `paciente`, `agenda`, `clinica`, `documento`, `auditoria`) deve conter estritamente 3 subcamadas internas:

1. **`api/` (`controller` e `dto`):**
   * Recebe e retorna exclusivamente Java `record` DTOs imutáveis em português validados com Jakarta Validation (`@Valid`, `@NotBlank`, `@Size`, etc.).
   * **Proibido** expor entidades `@Entity` JPA diretamente nos controllers.
2. **`application/service/`:**
   * Orquestra casos de uso, transações (`@Transactional`), regras de domínio, verificação de *ownership* e chamadas aos adaptadores de `infraestrutura/`.
3. **`domain/` (`entity`, `repository`, `enums`):**
   * Entidades JPA mapeadas para as tabelas do `DATA_MODEL.md` e interfaces `JpaRepository`.

**Regra de Fronteira entre `agenda` e `clinica` (`DA-001`):**
* A entidade `Sessao` reside em `agenda/domain/entity/Sessao.java` (gerenciando agendamento, reagendamento, `statusSessao` e sincronização Google Calendar/Meet).
* A entidade `EvolucaoSessao` reside em `clinica/domain/entity/EvolucaoSessao.java` (gerenciando o histórico imutável de evoluções clínicas e retificações).
* Para registrar ou ler a evolução de uma sessão, `EvolucaoSessaoService` consulta `ConsultaSessaoAgendaService` (nunca `SessaoRepository` diretamente) para validar trava sequencial ($N-1 \rightarrow N$), vínculo do psicólogo e marcar a sessão como `REALIZADA`.

---

## 4. Segurança, Autenticação JWT, MFA e Criptografia

### 4.1 Ciclo de Sessão JWT e Revogação Instantânea (`RF-01`, `RN-05`)

1. **Expiração por Inatividade:**
   * O `Access Token` JWT (assinado com `HMAC-SHA256`, chave `JWT_SECRET` de $\ge 256$ bits) possui expiração fixa de **30 minutos** (`exp`). Não há emissão automática silenciosa de longos *refresh tokens* após expiração: expirado o prazo de inatividade, o sistema exige novo login completo.
2. **Revogação Instantânea (`token_version`):**
   * Cada JWT inclui os claims `sub` (e-mail), `uid` (`id_colaborador`), `role` (`PERFIL.nome_perfil`) e `tv` (`LOGIN.token_version`).
   * O `FiltroAutenticacaoJwt` consulta o `token_version` atual do usuário (com cache local **Caffeine** de TTL curto de **10 segundos** para evitar sobrecarga no MySQL externo, invalidado explicitamente no mesmo instante em que um colaborador é desativado). Se `token.tv != login.tokenVersion` ou `login.ativo == false`, a requisição é rejeitada imediatamente com `HTTP 401 Unauthorized`.
3. **Rate Limiting e Bloqueio de Força Bruta:**
   * Filtro Bucket4j / Caffeine nos endpoints `/api/v1/autenticacao/login`, `/api/v1/autenticacao/mfa/verificar`, `/api/v1/autenticacao/redefinir-senha` e rotas públicas `/api/v1/publico/inscricoes/*`: máximo de **5 requisições/minuto por IP**, além do bloqueio na tabela `LOGIN` após **3 tentativas falhas** (`tentativas_falhas >= 3` $\rightarrow$ `bloqueado_ate = now + 15 min`, retornando `HTTP 423 Locked`).

### 4.2 Fluxo de Login MFA Duplo para `ADMIN_TI` (`RF-02`)

1. `POST /api/v1/autenticacao/login`: Ao autenticar e-mail e senha BCrypt de um usuário com perfil `ADMIN_TI`, o backend **não** emite o JWT de sessão. Em vez disso:
   * Busca 2 coordenadores ativos (`COORDENACAO_TECNICA` ou `COORDENACAO_ADMINISTRATIVA`).
   * Gera dois códigos OTP numéricos aleatórios de 6 dígitos (`token1` e `token2`), envia um por e-mail para cada coordenador e retorna `HTTP 202 Accepted` com um `tokenDesafioMfa` (JWT temporário de 5 minutos contendo `jti` único e os hashes SHA-256 de `token1` e `token2`).
   * *(Fallback de setup inicial: se houver apenas 1 coordenador ativo no banco, envia `token1` a ele e valida `token2` contra `LOGIN.mfa_totp_secret` do `ADMIN_TI`.)*
2. `POST /api/v1/autenticacao/mfa/verificar`: Recebe `{ tokenDesafioMfa, token1, token2 }`. Valida assinatura, expiração, unicidade do `jti` em `LOG_AUDITORIA.jti_mfa_utilizado` e os hashes dos OTPs; registra o evento `MFA_ADMIN_APROVADO` na `LOG_AUDITORIA` e retorna o `Access Token` JWT final.

### 4.3 Implementação da Criptografia `AES-256-GCM` (`RNF-02`)

* **Chave Mestra:** Carregada exclusivamente via variável de ambiente `APP_CLINICAL_ENCRYPTION_KEY` (32 bytes / 256 bits codificados em Base64), armazenada no arquivo `/opt/acolherdigital/.env` na VPS (`chmod 600`, fora do Git).
* **Algoritmo (`ConversorAtributoCriptografado`):**
  * Para cada gravação, gera um **IV/Nonce criptograficamente seguro de 12 bytes** (`SecureRandom`).
  * Executa `Cipher.getInstance("AES/GCM/NoPadding")` com `GCMParameterSpec(128, iv)`.
  * Concatena `byte[] payload = [IV (12 bytes) || Ciphertext || AuthTag (16 bytes)]` e persiste como `Base64` no MySQL.
  * A cada leitura no JPA, extrai os primeiros 12 bytes como IV e decifra em memória. Qualquer adulteração no banco falha a verificação da *AuthTag* (`AEADBadTagException`).

### 4.4 Trilha de Auditoria Sanitizada (`LOG_AUDITORIA` / `RNF-14`)

* Anotação customizada `@Auditavel(acao = "...", entidade = "...")` interceptada por `AuditoriaAspect` (Spring AOP) gravando `fk_colaborador`, `perfil_momento`, `acao`, `entidade_afetada`, `id_entidade`, `resultado` (`SUCESSO`, `NEGADO_403`, `FALHA_AUTENTICACAO`), `ip_origem` (extraído de `X-Forwarded-For` confiável do proxy reverso) e `data_hora_utc`.
* Um `ApplicationListener<AuthorizationDeniedEvent>` intercepta automaticamente qualquer tentativa bloqueada pelo Spring Security e grava `resultado = NEGADO_403` na `LOG_AUDITORIA`.

---

## 5. Contratos de API REST, Geração de Minutas PDF e Upload/Download

### 5.1 Convenções RESTful

* **Base Path:** `/api/v1`
* **Paginação Padrão:** `GET /api/v1/pacientes?page=0&size=20&sort=dataCadastro,asc` retornando envelope padronizado:
  ```json
  {
    "conteudo": [],
    "pagina": 0,
    "tamanho": 20,
    "totalElementos": 25,
    "totalPaginas": 2
  }
  ```
* **Padronização de Erros (RFC 7807 — `ProblemDetail`):**
  Todas as exceções são tratadas por `TratadorGlobalExcecoes` retornando `application/problem+json` (sem *stacktraces* ou dados clínicos):
  * `400 Bad Request`: Falha de validação de DTO (`@Valid`) com lista de campos inválidos.
  * `401 Unauthorized`: JWT ausente, expirado por inatividade ou revogado (`token_version`).
  * `403 Forbidden`: Violação de perfil RBAC ou tentativa de acesso a paciente/documento não vinculado (BOLA/IDOR).
  * `404 Not Found`: Recurso inexistente ou logicamente inativo (`ativo = false`).
  * `422 Unprocessable Entity`: Violação de regra de negócio (ex.: tentativa de preencher sessão $N$ sem sessão $N-1$; vínculo de menor $\le 15$ anos com modalidade `ONLINE`; retificação após 60 dias).
  * `423 Locked`: Conta temporariamente bloqueada após 3 falhas de autenticação.

### 5.2 Geração Automática de Minutas PDF (Termo CAEX e TCLE) e Upload/Download (`DA-002`)

* **Motor de Renderização (`RenderizadorHtmlPdfAdapter`):**
  * Utiliza `SpringTemplateEngine` (**Thymeleaf**) + `PdfRendererBuilder` (**`io.github.openhtmltopdf:openhtmltopdf-pdfbox`**) para processar templates XHTML A4 versionados em `src/main/resources/templates/documentos/` (`termo-voluntariado-caex.html` e `tcle-paciente.html`) diretamente em memória (`ByteArrayOutputStream`), sem dependências nativas do sistema operacional.
  * **Regras de CSS dos Templates XHTML:** Utilizar CSS 2.1 compatível com `OpenHTMLtoPDF` (`@page { size: A4; margin: 20mm 18mm; }`, tabelas para alinhamento de colunas e campos de assinatura lado a lado; evitar `display: flex` ou `display: grid`).
* **Fluxo de Inscrição Pública $\rightarrow$ Minuta $\rightarrow$ Documento Assinado (Opção B):**
  1. Ao concluir `POST /api/v1/publico/inscricoes/voluntarios`, o `ColaboradorService` aciona `DocumentoService.gerarMinutaTermoCaex(colaborador)`, envia o PDF gerado ao Google Drive e cria o registro em `ARQUIVO` com `tipo_arquivo = TERMO_ADESAO` e `status_documento = PENDENTE_ASSINATURA`.
  2. Ao concluir `POST /api/v1/publico/inscricoes/pacientes`, o `PacienteService` aciona `DocumentoService.gerarMinutaTcle(paciente)` (incluindo o bloco condicional `th:if="${menorDeQuinzeAnos}"` com os dados do responsável legal), envia o PDF ao Google Drive e cria o registro em `ARQUIVO` com `tipo_arquivo = TCLE` e `status_documento = PENDENTE_ASSINATURA`.
  3. Na aba **Documentos** do Drawer (Paciente ou Voluntário), a Coordenação baixa a minuta via `GET /api/v1/documentos/{idArquivo}/download` e, após colher a assinatura externa, envia o PDF assinado via `POST /api/v1/documentos/upload` informando `tipoArquivo` (`TERMO_ADESAO` ou `TCLE`) e `statusDocumento = ASSINADO`.
* **Limite e Segurança de Upload:** Máximo de **10 MB** por arquivo PDF (`spring.servlet.multipart.max-file-size=10MB`, `max-request-size=10MB`, espelhado no proxy reverso) e validação de *Magic Bytes* (`%PDF-`).
* **Endpoint de Download:** `GET /api/v1/documentos/{idArquivo}/download`
  * Verifica JWT $\rightarrow$ verifica permissão do perfil na Matriz RBAC $\rightarrow$ verifica *ownership* (`fk_paciente` vinculado ao psicólogo ou `fk_colaborador == usuarioLogado`) $\rightarrow$ grava auditoria $\rightarrow$ realiza *streaming* binário direto da Google Drive API v3 para o `StreamingResponseBody` com `Content-Disposition: attachment; filename="..."` e `Access-Control-Expose-Headers: Content-Disposition`.

---

## 6. Resiliência nas Integrações Externas

| Integração | Estratégia de Consistência, Falha e Idempotência |
|---|---|
| **Google Drive API v3** | **Upload Compensatório:** 1) Envia PDF (gerado em memória ou recebido via upload) para o Drive e calcula SHA-256; 2) Persiste metadados na tabela `ARQUIVO` no MySQL. Se o `COMMIT` no MySQL falhar, o bloco `catch` dispara `driveService.files().delete(driveFileId)` para evitar arquivos órfãos no Drive. |
| **Google Calendar API v3 + Meet** | **Tolerância a Falhas + Reconciliação:** Ao agendar/reagendar uma `SESSAO`, o registro é salvo primeiro no MySQL com `calendar_sincronizado = false`. Em seguida, o adaptador tenta criar/atualizar o evento na agenda institucional do CACS (sem *attendee* externo e com título neutro) e obter o `google_meet_link` (timeout de 5s, até 2 retentativas via `@Retryable`). Se a API do Google estiver indisponível, o agendamento **não é bloqueado**: um job `@Scheduled` a cada 10 minutos reprocessa todas as sessões futuras com `calendar_sincronizado = false`. |
| **SMTP (E-mail)** | **Síncrono para MFA / Assíncrono para Notificações:** Disparo dos tokens OTP (`token1` e `token2`) no login do `ADMIN_TI` ocorre de forma síncrona (falhando com `503 Service Unavailable` se o SMTP recusar o envio, para nunca deixar o admin preso sem token). Lembretes de sessão (`RF-21`) e cobranças (`RF-22`) operam via `@Async` com pool dedicado. |

---

## 7. Arquitetura do Frontend (`React + Vite + TypeScript`)

A estrutura detalhada e as regras de apresentação estão documentadas no `SKILLS-frontend.md`, seguindo a mesma padronização de identificadores em Português:

```text
src/
├── app/
│   ├── RotasAplicacao.tsx          # Rotas e GuardaPerfil (UX, não segurança)
│   └── layouts/                    # Layouts autenticados e públicos
├── config/
│   ├── ambiente.ts                 # VITE_API_BASE_URL (domínio HTTPS da VPS)
│   └── perfis.ts                   # Espelho tipado da Matriz RBAC do SRS
├── compartilhado/
│   ├── api/clienteHttp.ts          # Cliente HTTP único (Bearer JWT, RFC 7807, Blob PDF)
│   ├── components/                 # UI atômica (Botao, CampoTexto, Badge, Drawer, Toast, <PodeAcessar />)
│   ├── contextos/AutenticacaoContexto.tsx
│   ├── hooks/                      # Hooks genéricos reutilizáveis
│   └── utils/                      # Formatação de data/hora, máscaras, sanitização
└── modulos/
    ├── autenticacao/               # Login, MFA duplo ADMIN_TI (token1 + token2) e reset de senha
    ├── colaboradores/              # Cadastro/homologação de voluntários, inscrição pública, disponibilidade e documentos (minuta/assinado/CRP)
    ├── pacientes/                  # Cadastro PRONT-XXXX, inscrição pública, fila de espera, triagem, match e documentos (minuta/assinado TCLE)
    ├── agenda/                     # Sessões, reagendamento e links Google Meet
    ├── clinica/                    # Anamnese, 12 Breves Relatos, trava sequencial, retificação e download PDF
    ├── documentos/                 # Repositório central de Modelos Institucionais em branco
    ├── auditoria/                  # Painel de logs de auditoria
    └── painel/                     # Dashboards específicos por perfil
```

---

## 8. Deploy Docker na VPS HostGator e Rotina de Backup (`RNF-07`, `RNF-08`)

### 8.1 `docker-compose.yml` de Produção (VPS HostGator — 4 GB RAM / 100 GB SSD)

```yaml
version: "3.9"

services:
  reverse-proxy:
    image: caddy:2.8-alpine
    container_name: acolher-proxy
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    depends_on:
      - backend
    networks:
      - acolher_net

  backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: acolher-backend
    restart: unless-stopped
    env_file:
      - .env
    environment:
      - JAVA_TOOL_OPTIONS=-Xms512m -Xmx2048m -XX:+UseG1GC -Duser.timezone=America/Sao_Paulo
      - SPRING_PROFILES_ACTIVE=prod
    volumes:
      - ./secrets/google-service-account.json:/app/secrets/google-service-account.json:ro
    deploy:
      resources:
        limits:
          memory: 2560M
    networks:
      - acolher_net

volumes:
  caddy_data:
  caddy_config:

networks:
  acolher_net:
    driver: bridge
```

### 8.2 Hardening e Backup Remoto (`RNF-01`, `RNF-08`)

1. **Conexão JDBC Externa Segura:** `SPRING_DATASOURCE_URL=jdbc:mysql://${DB_HOST}:3306/${DB_NAME}?useSSL=true&requireSSL=true&serverTimezone=America/Sao_Paulo` com IP da VPS liberado exclusivamente no firewall do servidor MySQL externo.
2. **Proteção de Segredos na VPS:** `/opt/acolherdigital/.env` e `/opt/acolherdigital/secrets/google-service-account.json` pertencem ao usuário de deploy com permissão `chmod 600`.
3. **Backup Diário Cifrado (`Cron Job` às `03:00`):**
   * Script `/opt/acolherdigital/scripts/backup_mysql.sh` executa `mysqldump --single-transaction --routines --triggers --ssl-mode=REQUIRED -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASS" "$DB_NAME" | gzip | openssl enc -aes-256-cbc -salt -pbkdf2 -pass env:BACKUP_ENCRYPTION_KEY > /tmp/backup_$(date +%F).sql.gz.enc`, envia o artefato cifrado para a pasta restrita de backup no Google Drive via CLI/Service Account e remove o arquivo temporário `/tmp/backup_*.enc` imediatamente após confirmação do upload.

---

## 9. Estratégia de Testes Automatizados e Evidências para Agentes de IA

Nenhum requisito funcional ou regra de negócio será considerado concluído pelos agentes de IA sem evidência de execução verde na suíte de testes (`mvn test` / `mvn verify`):

1. **Testes Unitários (`JUnit 5 + Mockito`):**
   * Validação da cifra e decifra `AES-256-GCM` com IV aleatório (`ConversorAtributoCriptografado`).
   * Geração em memória dos PDFs A4 via `RenderizadorHtmlPdfAdapter` (`Thymeleaf + OpenHTMLtoPDF`) para Termo CAEX e TCLE (verificando cabeçalho `%PDF-` e inclusão condicional do bloco de Responsável Legal para $\le 15$ anos).
   * Cálculo de menoridade ($\le 15$ anos) bloqueando modalidade `ONLINE` e exigindo responsável legal (`RN-13`).
   * Trava sequencial de sessões ($N-1 \rightarrow N$), contagem apenas de `REALIZADA` (`RN-15`), alerta de 2 faltas consecutivas (`RN-03`) e janela de retificação de 60 dias (`RN-08`).
2. **Testes de Integração e Matriz Negativa RBAC (`@SpringBootTest + Testcontainers MySQL 8 + MockMvc`):**
   * Execução automática das migrations **Flyway** contra um contêiner real **MySQL 8.x** via Testcontainers.
   * **Testes Negativos Obrigatórios (`HTTP 403 Forbidden`):**
     * `ADMIN_TI` tentando acessar fila de espera, ficha cadastral, anamnese, evoluções ou documentos de voluntários $\rightarrow$ `403`.
     * `COORDENACAO_ADMINISTRATIVA` tentando acessar/baixar anamnese, breves relatos ou alterar `nivel_prioridade` na triagem $\rightarrow$ `403`.
     * `PSICOLOGO_VOLUNTARIO` tentando acessar/baixar documentos de paciente não vinculado a ele ou documentos de outro voluntário $\rightarrow$ `403`.
   * Teste completo do fluxo de login MFA duplo (`senha + token1 + token2`) e bloqueio de reuso do mesmo `jti` (`replay attack`).