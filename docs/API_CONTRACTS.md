# AcolherDigital — Contrato de API RESTful (`api_contract.md`)

> **Status:** Contrato oficial e determinístico da API RESTful (`/api/v1`), 100% sincronizado com `SRS.md`, `DATA_MODEL.md`, `ARCHITECTURE.md` e `SKILLS-frontend.md`.
>
> **Diretrizes Obrigatórias para Agentes de IA:**
> - **Stack:** Java 23 + Spring Boot 3.x + Spring Security + SpringDoc OpenAPI 3 (Swagger UI).
> - **Padronização de Idioma:** Todas as rotas (`kebab-case`), parâmetros e propriedades JSON (`camelCase`) estão em **Português sem acentos e sem cedilha**.
> - **Zero Alucinação:** Não altere nomes de campos, status HTTP ou regras de autorização definidos abaixo.

---

## 1. Configuração Base, Swagger / OpenAPI 3 e Convenções Globais

### 1.1 Swagger UI e Especificação OpenAPI 3 (`springdoc-openapi`)
O back-end deve expor documentação interativa gerada automaticamente via `org.springdoc:springdoc-openapi-starter-webmvc-ui`:
- **Swagger UI:** `GET /swagger-ui/index.html` (configurado com esquema de segurança `BearerAuth` JWT global).
- **JSON OpenAPI 3:** `GET /v3/api-docs`
- **Política de Ambiente:** Habilitado por padrão em `dev` e `staging`. Em `prod`, protegido por autenticação ou habilitado via variável `SPRINGDOC_SWAGGER_UI_ENABLED` conforme governança de infraestrutura.
- **Anotações Obrigatórias nos Controllers:** Utilizar `@Tag`, `@Operation`, `@ApiResponses` e `@SecurityRequirement(name = "BearerAuth")` refletindo exatamente as matrizes RBAC e códigos de erro deste contrato.

### 1.2 Convenções de Transporte, Segurança e Paginação
- **Prefixo Global:** `/api/v1`
- **Content-Type:** `application/json;charset=UTF-8` (exceto uploads `multipart/form-data` e downloads `application/pdf`).
- **Autenticação:** Header `Authorization: Bearer <accessToken>` em todas as rotas não listadas em `/api/v1/publico/**` e `/api/v1/autenticacao/**`.
- **Fuso Horário e Formatos:**
  - Datas civis: `YYYY-MM-DD` (ex.: `1995-08-20`).
  - Horários: `HH:mm` (ex.: `14:00`).
  - Instantes UTC/ISO-8601: `YYYY-MM-DDTHH:mm:ssZ` (ex.: `2027-03-10T17:00:00Z`).
- **Envelope Padrão de Paginação (`PaginaRespostaDTO<T>`):**
  ```json
  {
    "conteudo": [ {} ],
    "pagina": 0,
    "tamanho": 20,
    "totalElementos": 42,
    "totalPaginas": 3
  }
  ```

### 1.3 Catálogo Padrão de Erros (RFC 7807 — `application/problem+json`)

Toda falha retorna `ProblemDetail` sem *stacktraces* ou dados clínicos:

```json
{
  "type": "https://acolherdigital.cairbarschutel.org/erros/regra-negocio",
  "title": "Violacao de regra de negocio",
  "status": 422,
  "detail": "A sessao 2 nao pode ser evoluida antes da conclusao da sessao 1.",
  "instance": "/api/v1/evolucoes-sessao",
  "timestamp": "2027-03-10T17:05:12Z",
  "errosCampos": [
    { "campo": "cpfResponsavelLegal", "mensagem": "Obrigatorio para pacientes com idade ate 15 anos." }
  ]
}
```

| Status HTTP | Significado Canônico no Sistema |
|---|---|
| `400 Bad Request` | Erro de validação sintática/estrutural de entrada (`@Valid`, JSON malformado, arquivo não-PDF). |
| `401 Unauthorized` | Token JWT ausente, expirado por inatividade (30 min), inválido ou revogado (`token_version`). |
| `403 Forbidden` | Perfil sem permissão na Matriz RBAC ou violação de *ownership* (BOLA/IDOR). Gera registro `NEGADO_403` em `LOG_AUDITORIA`. |
| `404 Not Found` | Recurso inexistente ou logicamente inativo (`ativo = false`). |
| `409 Conflict` | Conflito de unicidade (CPF ou e-mail já cadastrado) ou tentativa de reuso de `jti` MFA. |
| `413 Payload Too Large` | Arquivo PDF excede o limite rígido de **10 MB**. |
| `422 Unprocessable Entity` | Violação de invariante de negócio (menoridade $\le 15$ anos em modalidade `ONLINE`, trava sequencial $N-1 \rightarrow N$, janela de retificação $> 60$ dias, ausência de TCLE assinado). |
| `423 Locked` | Conta temporariamente bloqueada após 3 tentativas falhas consecutivas de login. |
| `429 Too Many Requests` | Limite de taxa excedido (*Rate Limit* de 5 req/min por IP em autenticação e inscrições públicas). |

---

## 2. Módulo: Inscrições Públicas (`/api/v1/publico/inscricoes`)

Rotas públicas (sem JWT, protegidas por Rate Limit por IP). Disparam automaticamente a geração da minuta PDF em memória via `Thymeleaf + OpenHTMLtoPDF`, upload no Google Drive e criação do registro em `ARQUIVO` com `statusDocumento = PENDENTE_ASSINATURA`.

### 2.1 Inscrição Pública de Paciente (`RF-04`, `DA-002`)
- **Endpoint:** `POST /api/v1/publico/inscricoes/pacientes`
- **Acesso:** Público (`permitAll`)
- **Request Body (`InscricaoPacienteRequisicaoDTO`):**
  ```json
  {
    "nomeCompleto": "Ana Clara Souza",
    "cpf": "123.456.789-00",
    "rg": "12.345.678-9",
    "dataNascimento": "2013-05-10",
    "sexo": "FEMININO",
    "estadoCivil": "SOLTEIRO",
    "profissao": "Estudante",
    "escolaridade": "Ensino Fundamental",
    "telefone": "(11) 99999-8888",
    "email": "responsavel@exemplo.com",
    "contatoEmergencia": "Maria Souza (Mae) - (11) 98888-7777",
    "limitacao": null,
    "participaProgramaSocial": true,
    "qualProgramaSocial": "CRAS",
    "autorizacaoLgpd": true,
    "nomeResponsavelLegal": "Maria Helena Souza",
    "cpfResponsavelLegal": "987.654.321-11",
    "contatoResponsavelLegal": "(11) 98888-7777",
    "endereco": {
      "rua": "Rua das Flores",
      "numero": "120-A",
      "complemento": "Casa 2",
      "bairro": "Centro",
      "cidade": "Sao Paulo",
      "estado": "SP",
      "pais": "Brasil",
      "cep": "01001-000"
    },
    "triagem": {
      "motivoTerapia": "Ansiedade escolar e dificuldade de concentracao.",
      "maioresQueixas": "Insonia e irritabilidade.",
      "fezAcompanhamentoAnterior": false,
      "diagnosticoSaudeMental": null,
      "trabalhandoAtualmente": false,
      "preferenciaModalidade": "INDIVIDUAL",
      "disponibilidadeOnline": false,
      "observacoesPaciente": null
    },
    "disponibilidades": [
      {
        "diaSemana": "TERCA",
        "horaInicio": "14:00",
        "horaFim": "16:00",
        "modalidade": "PRESENCIAL"
      }
    ]
  }
  ```
- **Regras de Validação:**
  - `autorizacaoLgpd` deve ser `true`.
  - Se `dataNascimento` resultar em idade $\le 15$ anos: `nomeResponsavelLegal`, `cpfResponsavelLegal` e `contatoResponsavelLegal` são obrigatórios (`400`/`422`), e nenhuma disponibilidade pode ter `modalidade = "ONLINE"` (`422`).
  - Gera `codigoProntuario` sequencial (`PRONT-XXXX`), cifra campos clínicos de `TRIAGEM` com `AES-256-GCM` e gera automaticamente a minuta PDF (`tipoArquivo = "TCLE"`, `statusDocumento = "PENDENTE_ASSINATURA"`).
- **Response `201 Created`:**
  ```json
  {
    "idPaciente": 15,
    "codigoProntuario": "PRONT-0015",
    "statusPaciente": "EM_ESPERA",
    "minutaTcleGerada": true,
    "mensagem": "Inscricao realizada com sucesso. A equipe do CACS entrara em contato."
  }
  ```

### 2.2 Inscrição Pública de Psicólogo Voluntário (`RF-07`, `DA-002`)
- **Endpoint:** `POST /api/v1/publico/inscricoes/voluntarios`
- **Acesso:** Público (`permitAll`)
- **Request Body (`InscricaoVoluntarioRequisicaoDTO`):**
  ```json
  {
    "nomeCompleto": "Dr. Carlos Eduardo Lima",
    "cpf": "111.222.333-44",
    "rg": "22.333.444-5",
    "dataNascimento": "1990-02-15",
    "telefone": "(11) 97777-6666",
    "email": "carlos.psi@exemplo.com",
    "redeSocial": "https://linkedin.com/in/carlospsi",
    "numCrp": "06/123456",
    "modalidadeAtendimento": "AMBAS",
    "especialidade": "Terapia Cognitivo-Comportamental",
    "publicoAlvoPreferencial": "Adolescentes e Adultos",
    "experienciaAnterior": "3 anos em clinica social.",
    "propostaAtendimento": "Psicoterapia breve focal em TCC (12 sessoes).",
    "limiteSessoesSemana": 3,
    "endereco": {
      "rua": "Av. Paulista",
      "numero": "1000",
      "complemento": "Sala 42",
      "bairro": "Bela Vista",
      "cidade": "Sao Paulo",
      "estado": "SP",
      "pais": "Brasil",
      "cep": "01310-100"
    },
    "disponibilidades": [
      {
        "diaSemana": "QUINTA",
        "horaInicio": "18:00",
        "horaFim": "21:00",
        "modalidade": "ONLINE"
      }
    ]
  }
  ```
- **Comportamento:** Cria `COLABORADOR` (`statusColaborador = "PENDENTE_VALIDACAO"`, `ativo = true`), `ENDERECO`, `DISPONIBILIDADE_HORARIO` e gera automaticamente a minuta PDF do Termo CAEX (`tipoArquivo = "TERMO_ADESAO"`, `statusDocumento = "PENDENTE_ASSINATURA"`).
- **Response `201 Created`:**
  ```json
  {
    "idColaborador": 8,
    "statusColaborador": "PENDENTE_VALIDACAO",
    "minutaTermoCaexGerada": true,
    "mensagem": "Cadastro de voluntario recebido. A Coordenacao analisara sua inscricao."
  }
  ```

---

## 3. Módulo: Autenticação e Segurança (`/api/v1/autenticacao`)

### 3.1 Login (Etapa 1 — Credenciais e Desafio MFA para `ADMIN_TI`) (`RF-01`, `RF-02`)
- **Endpoint:** `POST /api/v1/autenticacao/login`
- **Acesso:** Público (`permitAll`, Rate Limit 5 req/min)
- **Request Body (`LoginRequisicaoDTO`):**
  ```json
  {
    "email": "usuario@cairbarschutel.org",
    "senha": "SenhaForte@2027"
  }
  ```
- **Response `200 OK` (Perfis Operacionais: `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`, `PSICOLOGO_VOLUNTARIO`):**
  ```json
  {
    "mfaRequerido": false,
    "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
    "tipoToken": "Bearer",
    "expiraEmSegundos": 1800,
    "usuario": {
      "idColaborador": 3,
      "nomeCompleto": "Dra. Helena Martins",
      "email": "helena@cairbarschutel.org",
      "perfil": "COORDENACAO_TECNICA"
    }
  }
  ```
- **Response `202 Accepted` (Exclusivo para `ADMIN_TI` — MFA de Dupla Custódia):**
  ```json
  {
    "mfaRequerido": true,
    "tokenDesafioMfa": "eyJhbGciOiJIUzI1NiJ9...",
    "expiraEmSegundos": 300,
    "mensagem": "Dois codigos de verificacao foram enviados por e-mail aos coordenadores ativos."
  }
  ```

### 3.2 Verificação MFA de Dupla Custódia (`ADMIN_TI`) (`RF-02`)
- **Endpoint:** `POST /api/v1/autenticacao/mfa/verificar`
- **Acesso:** Público com `tokenDesafioMfa` válido
- **Request Body (`VerificacaoMfaRequisicaoDTO`):**
  ```json
  {
    "tokenDesafioMfa": "eyJhbGciOiJIUzI1NiJ9...",
    "token1": "482910",
    "token2": "937104"
  }
  ```
- **Response `200 OK`:** Mesmo payload de sessão autenticada da rota `3.1` (`mfaRequerido: false`, `accessToken`, `usuario`).
- **Erros:** `401` (OTP inválido/expirado), `409` (`jti` já utilizado), `423` (bloqueio após 3 falhas).

### 3.3 Solicitação de Redefinição de Senha (`RF-01`)
- **Endpoint:** `POST /api/v1/autenticacao/esqueci-senha`
- **Acesso:** Público (`permitAll`)
- **Request Body:** `{ "email": "voluntario@exemplo.com" }`
- **Response `200 OK` (Resposta neutra anti-enumeração):**
  ```json
  {
    "mensagem": "Se o e-mail estiver ativo na base, voce recebera instrucoes para redefinir sua senha."
  }
  ```

### 3.4 Confirmação de Nova Senha (`RF-01`)
- **Endpoint:** `POST /api/v1/autenticacao/redefinir-senha`
- **Acesso:** Público (`permitAll`)
- **Request Body (`RedefinirSenhaRequisicaoDTO`):**
  ```json
  {
    "token": "a1b2c3d4e5f6...",
    "novaSenha": "NovaSenhaSegura@2027",
    "confirmacaoNovaSenha": "NovaSenhaSegura@2027"
  }
  ```
- **Comportamento:** Valida política de senha forte, atualiza `hash_senha` (BCrypt), invalida `token_recuperacao_hash`, incrementa `token_version` (derrubando sessões antigas) e zera `tentativas_falhas`.
- **Response `200 OK`:** `{ "mensagem": "Senha redefinida com sucesso." }`

### 3.5 Perfil do Usuário Autenticado e Logout
- **`GET /api/v1/autenticacao/eu`**: Retorna `{ idColaborador, nomeCompleto, email, numCrp, perfil, statusColaborador }` (`200 OK`).
- **`POST /api/v1/autenticacao/logout`**: Incrementa `token_version` no banco e limpa o cache Caffeine, revogando o token atual imediatamente (`204 No Content`).

---

## 4. Módulo: Colaboradores / Voluntários (`/api/v1/colaboradores`)

### 4.1 Listar Colaboradores (`RF-07`)
- **Endpoint:** `GET /api/v1/colaboradores`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA` (`ADMIN_TI` recebe `403`)
- **Query Params:** `busca` (nome ou CRP), `status` (`PENDENTE_VALIDACAO`, `ATIVO`, `INATIVO`), `modalidade` (`PRESENCIAL`, `ONLINE`, `AMBAS`), `especialidade`, `page`, `size`.
- **Response `200 OK`:** `PaginaRespostaDTO<ColaboradorResumoDTO>` contendo `idColaborador`, `nomeCompleto`, `numCrp`, `modalidadeAtendimento`, `especialidade`, `limiteSessoesSemana`, `vagasOcupadas`, `statusColaborador`, `documentosPendentes` (boolean).

### 4.2 Detalhar Colaborador (`RF-07`)
- **Endpoint:** `GET /api/v1/colaboradores/{idColaborador}`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`, ou `PSICOLOGO_VOLUNTARIO` (apenas se `idColaborador == usuarioLogado.id`).
- **Response `200 OK`:** Dados cadastrais completos, `endereco`, lista de `disponibilidades` (`DISPONIBILIDADE_HORARIO`) e lista de metadados de `documentos` (`ARQUIVO` — incluindo minutas `PENDENTE_ASSINATURA`, termos `ASSINADO` e `CARTEIRA_CRP`).

### 4.3 Homologar Documentação e Ativar / Inativar Voluntário (`RF-07`, `RN-05`)
- **Endpoint:** `PATCH /api/v1/colaboradores/{idColaborador}/status`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`
- **Request Body (`AlterarStatusColaboradorDTO`):**
  ```json
  {
    "statusColaborador": "ATIVO",
    "motivo": "Termo CAEX assinado e CRP validados."
  }
  ```
- **Regras:**
  - Para alterar para `ATIVO`, exige que existam na tabela `ARQUIVO` um registro `TERMO_ADESAO` com `statusDocumento = "ASSINADO"` e um `CARTEIRA_CRP` válido (`422` caso contrário). Se o voluntário ainda não possuir `LOGIN`, cria a credencial e dispara e-mail de boas-vindas com link de definição de senha.
  - Ao alterar para `INATIVO`, seta `ativo = false` e **incrementa `LOGIN.token_version`** (`RN-05`), revogando o acesso instantaneamente.
- **Response `200 OK`:** `ColaboradorDetalheDTO`.

### 4.4 Atualizar Disponibilidade Horária Semanal (`RF-20`)
- **Endpoint:** `PUT /api/v1/colaboradores/{idColaborador}/disponibilidades`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`, ou próprio `PSICOLOGO_VOLUNTARIO`.
- **Request Body:** Lista de `{ diaSemana, horaInicio, horaFim, modalidade }`.
- **Response `200 OK`:** Lista atualizada de `DisponibilidadeHorarioDTO`.

---

## 5. Módulo: Pacientes e Triagem (`/api/v1/pacientes`)

### 5.1 Listar Pacientes / Fila de Espera (`RF-03`, `RF-08`)
- **Endpoint:** `GET /api/v1/pacientes`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`, `PSICOLOGO_VOLUNTARIO` (`ADMIN_TI` recebe `403`).
- **Isolamento de Escopo (`RF-08`):** Quando chamado por `PSICOLOGO_VOLUNTARIO`, o back-end filtra **obrigatoriamente** no SQL apenas os pacientes vinculados a sessões ativas desse psicólogo (`RN-01`/`RF-08`).
- **Query Params:** `busca` (nome ou `PRONT-XXXX`), `status` (`EM_ESPERA`, `EM_ATENDIMENTO`, `CONCLUIDO`, `INTERROMPIDO`, `CANCELADO`, `ARQUIVADO`), `prioridade` (`ALTA`, `MEDIA`, `BAIXA`), `menorDeQuinze` (boolean), `modalidade` (`PRESENCIAL`, `ONLINE`), `page`, `size`.
- **Response `200 OK`:** `PaginaRespostaDTO<PacienteResumoDTO>` (`idPaciente`, `codigoProntuario`, `nomeCompleto`, `idade`, `menorDeQuinze`, `statusPaciente`, `nivelPrioridade`, `urgenciaAguda`, `dataCadastro`, `sessoesRealizadas`, `sessoesPrevistas`, `tcleAssinado`).

### 5.2 Detalhar Prontuário Cadastral e Clínico (`RF-09`, `RN-01`)
- **Endpoint:** `GET /api/v1/pacientes/{idPaciente}`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`, `PSICOLOGO_VOLUNTARIO` (vinculado).
- **Segregação Deontológica na Resposta (`RN-01`):**
  - Se o solicitante for `COORDENACAO_ADMINISTRATIVA`, o objeto `triagemClinica` (campos cifrados de saúde: `motivoTerapia`, `maioresQueixas`, `diagnosticoSaudeMental`, `observacoesPaciente`) é retornado como **`null`**, expondo apenas dados civis, endereço, responsável legal, disponibilidades e metadados de `TCLE` / `FICHA_CADASTRAL`.
  - Se o solicitante for `COORDENACAO_TECNICA` ou `PSICOLOGO_VOLUNTARIO` vinculado, o back-end decifra os campos `AES-256-GCM` em memória e retorna os dados completos da triagem.
- **Response `200 OK`:** `PacienteDetalheDTO`.

### 5.3 Avaliar / Classificar Urgência na Triagem (`RF-03`, `RN-16`)
- **Endpoint:** `PATCH /api/v1/pacientes/{idPaciente}/triagem/classificacao`
- **Acesso:** **Exclusivo `COORDENACAO_TECNICA`** (`COORDENACAO_ADMINISTRATIVA`, `PSICOLOGO_VOLUNTARIO` e `ADMIN_TI` recebem `403 Forbidden`).
- **Request Body (`ClassificacaoTriagemRequisicaoDTO`):**
  ```json
  {
    "nivelPrioridade": "ALTA",
    "urgenciaAguda": true,
    "statusTriagem": "AVALIADA"
  }
  ```
- **Comportamento:** Grava `avaliado_por = idCoordenadorTecnico` e `avaliado_em = now(UTC)` com registro em `LOG_AUDITORIA`.
- **Response `200 OK`:** `TriagemRespostaDTO`.

### 5.4 Vincular Paciente a Psicólogo Voluntário — Match (`RF-05`, `RN-06`, `RN-13`)
- **Endpoint:** `POST /api/v1/pacientes/{idPaciente}/vincular`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`
- **Request Body (`VincularPacienteRequisicaoDTO`):**
  ```json
  {
    "idPsicologo": 8,
    "modalidade": "PRESENCIAL",
    "dataHoraPrimeiraSessao": "2027-03-18T14:00:00Z"
  }
  ```
- **Regras de Validação (`422 Unprocessable Entity` se violadas):**
  1. Paciente deve estar em `EM_ESPERA`.
  2. Voluntário deve estar `ATIVO` (documentação homologada) e ter vaga disponível (`limiteSessoesSemana`).
  3. Deve existir registro `ARQUIVO` com `tipoArquivo = "TCLE"` e `statusDocumento = "ASSINADO"` (`RN-06`).
  4. Se `idade <= 15` anos: `modalidade` **deve** ser `"PRESENCIAL"` e o psicólogo não pode atender exclusivamente `ONLINE` (`RN-13`).
- **Comportamento:** Altera `PACIENTE.statusPaciente = "EM_ATENDIMENTO"`, cria `CICLO` (`sessoesPrevistas = 12`, `estado = "EM_ANDAMENTO"`), cria a primeira `SESSAO` (`numeroSessao = 1`, `statusSessao = "AGENDADA"`) e sincroniza evento/sala Meet no Google Calendar (`RF-23`).
- **Response `201 Created`:** `CicloDetalheDTO`.

### 5.5 Remanejar Paciente para Novo Psicólogo (`RF-06`, `RN-07`)
- **Endpoint:** `POST /api/v1/pacientes/{idPaciente}/remanejar`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`
- **Request Body (`RemanejarPacienteRequisicaoDTO`):**
  ```json
  {
    "idNovoPsicologo": 12,
    "motivo": "Incompatibilidade de horario do voluntario anterior.",
    "dataHoraProximaSessao": "2027-04-01T15:00:00Z"
  }
  ```
- **Comportamento:** Mantém intactas as sessões e evoluções do psicólogo anterior (`fk_psicologo` nas sessões passadas permanece inalterado), atualiza eventuais sessões futuras `AGENDADA` para o novo psicólogo, revoga o acesso do terapeuta anterior ao prontuário e registra auditoria.
- **Response `200 OK`:** `CicloDetalheDTO`.

### 5.6 Encerrar ou Estender Ciclo Terapêutico (`RF-14`)
- **Endpoint:** `PATCH /api/v1/pacientes/{idPaciente}/ciclo-atual`
- **Acesso:** **Exclusivo `COORDENACAO_TECNICA`** (`403 Forbidden` para demais perfis).
- **Request Body (`GerenciarCicloRequisicaoDTO`):**
  ```json
  {
    "acao": "ESTENDER_CICLO",
    "novasSessoesPrevistas": 16,
    "justificativa": "Necessidade clinica de consolidacao do plano terapeutico."
  }
  ```
  *(Valores aceitos para `acao`: `ESTENDER_CICLO`, `CONCLUIR_ALTA`, `INTERROMPER`, `ARQUIVAR`.)*
- **Response `200 OK`:** `CicloDetalheDTO`.

---

## 6. Módulo: Agenda e Sessões (`/api/v1/sessoes`)

### 6.1 Listar Sessões (Agenda do Voluntário ou Ciclo do Paciente) (`RF-08`, `DA-001`)
- **Endpoint:** `GET /api/v1/sessoes`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`, `PSICOLOGO_VOLUNTARIO` (filtrado automaticamente para suas sessões).
- **Query Params:** `idPaciente`, `idCiclo`, `idPsicologo`, `statusSessao`, `dataInicio`, `dataFim`.
- **Response `200 OK`:** Lista de `SessaoRespostaDTO` (`idSessao`, `idCiclo`, `idPaciente`, `codigoProntuario`, `nomePaciente`, `numeroSessao`, `dataHora`, `modalidade`, `statusSessao`, `googleMeetLink`, `calendarSincronizado`, `possuiEvolucao`, `overrideSequencia`).

### 6.2 Agendar Próxima Sessão do Ciclo (`RF-20`, `RF-23`)
- **Endpoint:** `POST /api/v1/sessoes`
- **Acesso:** `PSICOLOGO_VOLUNTARIO` (do paciente), `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`.
- **Request Body (`CriarSessaoRequisicaoDTO`):**
  ```json
  {
    "idCiclo": 5,
    "dataHora": "2027-03-25T14:00:00Z",
    "modalidade": "ONLINE"
  }
  ```
- **Regras:** Calcula `numeroSessao` sequencial, bloqueia `ONLINE` se paciente $\le 15$ anos (`422`), salva no MySQL e cria evento institucional no Google Calendar com sala Google Meet (`googleMeetLink`).
- **Response `201 Created`:** `SessaoRespostaDTO`.

### 6.3 Reagendar Sessão (`RF-20`, `DA-001`)
- **Endpoint:** `PATCH /api/v1/sessoes/{idSessao}/reagendar`
- **Acesso:** `PSICOLOGO_VOLUNTARIO` (vinculado), `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`.
- **Request Body:** `{ "dataHora": "2027-03-26T16:00:00Z", "modalidade": "PRESENCIAL" }`
- **Comportamento:** Atualiza a mesma linha em `SESSAO` (apenas se `statusSessao == "AGENDADA"`) e atualiza o evento correspondente no Google Calendar.
- **Response `200 OK`:** `SessaoRespostaDTO`.

### 6.4 Registrar Falta ou Cancelamento (`RF-10`, `RN-03`, `RN-15`)
- **Endpoint:** `PATCH /api/v1/sessoes/{idSessao}/status`
- **Acesso:** `PSICOLOGO_VOLUNTARIO` (vinculado), `COORDENACAO_TECNICA`.
- **Request Body:** `{ "statusSessao": "FALTA_INJUSTIFICADA", "observacaoOperacional": "Paciente nao compareceu." }`
- **Regras:** Aceita `FALTA_JUSTIFICADA`, `FALTA_INJUSTIFICADA` ou `CANCELADA`. **Não** incrementa a contagem de sessões realizadas do ciclo (`RN-15`). Se houver 2 faltas consecutivas no ciclo, dispara alerta prioritário à `COORDENACAO_TECNICA` (`RN-03`).
- **Response `200 OK`:** `SessaoRespostaDTO`.

### 6.5 Conceder Override de Trava Sequencial (`RF-11`, `RN-02`)
- **Endpoint:** `POST /api/v1/sessoes/{idSessao}/override-sequencia`
- **Acesso:** **Exclusivo `COORDENACAO_TECNICA`** (`403 Forbidden` para demais perfis).
- **Request Body:** `{ "justificativaOverride": "Sessao anterior registrada em contingencia fisica validada pela supervisao." }`
- **Response `200 OK`:** `SessaoRespostaDTO` com `overrideSequencia: true`.

---

## 7. Módulo: Prontuário Clínico — Anamnese e Evoluções (`/api/v1/clinica`)

> **Segurança Estrita (`RN-01`):** Todos os endpoints deste módulo possuem `@PreAuthorize("hasAnyRole('COORDENACAO_TECNICA', 'PSICOLOGO_VOLUNTARIO')")` + verificação de vínculo. `ADMIN_TI` e `COORDENACAO_ADMINISTRATIVA` recebem compulsoriamente **`HTTP 403 Forbidden`**.

### 7.1 Registrar Ficha de Anamnese (`RF-09`, `RNF-02`)
- **Endpoint:** `POST /api/v1/clinica/pacientes/{idPaciente}/anamneses`
- **Acesso:** `PSICOLOGO_VOLUNTARIO` (vinculado), `COORDENACAO_TECNICA`.
- **Request Body (`CriarAnamneseRequisicaoDTO`):**
  ```json
  {
    "historicoFamiliar": "Relato estruturado...",
    "historicoClinico": "Historico medico e psicologico...",
    "demandaInicial": "Queixa principal formulada no acolhimento...",
    "observacoesClinicas": "Hipoteses iniciais em TCC..."
  }
  ```
- **Comportamento:** Cifra todos os campos textuais com `AES-256-GCM`, calcula `hashIntegridade` SHA-256, carimba `autorNome` e `autorCrp` e desativa eventual anamnese anterior (`ativa = false`).
- **Response `201 Created`:** `AnamneseRespostaDTO`.

### 7.2 Consultar Anamneses do Paciente (`RF-09`)
- **Endpoint:** `GET /api/v1/clinica/pacientes/{idPaciente}/anamneses`
- **Acesso:** `PSICOLOGO_VOLUNTARIO` (vinculado), `COORDENACAO_TECNICA`.
- **Response `200 OK`:** Lista de `AnamneseRespostaDTO` decifradas em memória.

### 7.3 Registrar Evolução Clínica da Sessão ("Breve Relato") (`RF-10`, `RF-11`, `RN-02`)
- **Endpoint:** `POST /api/v1/clinica/sessoes/{idSessao}/evolucoes`
- **Acesso:** `PSICOLOGO_VOLUNTARIO` (responsável pela sessão).
- **Request Body (`CriarEvolucaoRequisicaoDTO`):**
  ```json
  {
    "conteudo": "Sessao conduzida com reestruturacao cognitiva e registro de pensamentos automaticos..."
  }
  ```
- **Regras de Validação (`422 Unprocessable Entity`):**
  - Verifica trava sequencial: a sessão `numeroSessao - 1` deve estar `REALIZADA` com evolução registrada (ou `overrideSequencia == true`).
  - Cifra `conteudo` com `AES-256-GCM`, insere linha em `EVOLUCAO_SESSAO` (`versao = 1`, `ativa = true`), marca `SESSAO.statusSessao = "REALIZADA"` e incrementa o progresso do ciclo.
- **Response `201 Created`:** `EvolucaoSessaoRespostaDTO`.

### 7.4 Retificar Evolução Clínica (Imutabilidade Histórica — até 60 dias) (`RF-10`, `RN-08`)
- **Endpoint:** `POST /api/v1/clinica/sessoes/{idSessao}/evolucoes/retificar`
- **Acesso:** `PSICOLOGO_VOLUNTARIO` (autor da evolução).
- **Request Body (`RetificarEvolucaoRequisicaoDTO`):**
  ```json
  {
    "conteudoRetificado": "Texto atualizado com complementacao clinica...",
    "justificativaRetificacao": "Complementacao de observacao comportamental da sessao."
  }
  ```
- **Regras:**
  - Bloqueia com `422 Unprocessable Entity` se já se passaram mais de **60 dias** desde a `criadoEmUtc` da `versao = 1`.
  - Nunca altera o registro antigo: marca a versão vigente como `ativa = false` e insere nova linha com `versao = anterior + 1`, `ativa = true` e `justificativaRetificacao`.
- **Response `201 Created`:** `EvolucaoSessaoRespostaDTO`.

### 7.5 Listar Histórico Completo de Versões das Evoluções do Paciente (`RF-09`, `RN-08`)
- **Endpoint:** `GET /api/v1/clinica/pacientes/{idPaciente}/evolucoes`
- **Acesso:** `PSICOLOGO_VOLUNTARIO` (vinculado), `COORDENACAO_TECNICA`.
- **Response `200 OK`:** Lista ordenada por `numeroSessao` e `versao`, retornando todas as versões (vigentes e retificadas) decifradas para auditoria clínica.

---

## 8. Módulo: Documentos, Minutas e Downloads PDF (`/api/v1/documentos`)

> **Arquitetura Documental (`DA-002` — Opção B):**
> - `tipoArquivo`: `FICHA_CADASTRAL`, `TCLE`, `ANAMNESE_PDF`, `EVOLUCAO_PDF`, `CARTEIRA_CRP`, `TERMO_ADESAO`, `MODELO_TEMPLATE`.
> - `statusDocumento`: `PENDENTE_ASSINATURA` (minuta gerada pelo sistema), `ASSINADO` (upload da via assinada), `VIGENTE` (CRP ou templates base).

### 8.1 Listar Metadados de Documentos por Contexto (`RF-04`, `RF-07`, `RF-19`)
- **Endpoint:** `GET /api/v1/documentos`
- **Query Params:** `idPaciente`, `idColaborador`, `tipoArquivo`, `apenasModelos` (boolean).
- **Regras RBAC na Listagem:**
  - `ADMIN_TI`: Pode listar **apenas** `apenasModelos = true` (`MODELO_TEMPLATE`); qualquer filtro por paciente/colaborador retorna `403 Forbidden`.
  - `COORDENACAO_ADMINISTRATIVA`: Lista `MODELO_TEMPLATE`, documentos de colaboradores (`CARTEIRA_CRP`, `TERMO_ADESAO`) e apenas `FICHA_CADASTRAL` e `TCLE` de pacientes (nunca `ANAMNESE_PDF` ou `EVOLUCAO_PDF`).
  - `COORDENACAO_TECNICA`: Lista todos os documentos de pacientes, colaboradores e modelos.
  - `PSICOLOGO_VOLUNTARIO`: Lista modelos, seus próprios documentos (`idColaborador == eu`) e documentos apenas dos seus pacientes vinculados.
- **Response `200 OK`:** Lista de `ArquivoMetadadosDTO` (`idArquivo`, `tituloArquivo`, `tipoArquivo`, `statusDocumento`, `validado`, `dataUpload`, `hashSha256`).

### 8.2 Upload de Documento PDF (Assinado, CRP ou Modelo Institucional) (`RF-04`, `RF-07`, `RF-12`)
- **Endpoint:** `POST /api/v1/documentos/upload`
- **Consumes:** `multipart/form-data`
- **Campos Form-Data:**
  - `arquivo`: `MultipartFile` (obrigatório, `application/pdf`, *Magic Bytes* `%PDF-`, máximo **10 MB**).
  - `tituloArquivo`: `String`
  - `tipoArquivo`: `Enum` (`TCLE`, `TERMO_ADESAO`, `CARTEIRA_CRP`, `FICHA_CADASTRAL`, `MODELO_TEMPLATE`)
  - `statusDocumento`: `Enum` (`ASSINADO`, `VIGENTE`)
  - `idPaciente`: `Long` (opcional conforme tipo)
  - `idColaborador`: `Long` (opcional conforme tipo)
- **Comportamento:** Envia ao Google Drive via Service Account, calcula SHA-256, grava em `ARQUIVO` e, caso exista minuta anterior (`statusDocumento = "PENDENTE_ASSINATURA"`) do mesmo tipo/titular, marca-a como `ativo = false` para manter a linha do tempo limpa.
- **Response `201 Created`:** `ArquivoMetadadosDTO`.

### 8.3 Validar Documento Enviado (`RF-07`)
- **Endpoint:** `PATCH /api/v1/documentos/{idArquivo}/validar`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`
- **Comportamento:** Marca `validado = true`, `validadoPor = idOperador` e `validadoEm = now(UTC)`.
- **Response `200 OK`:** `ArquivoMetadadosDTO`.

### 8.4 Download Autenticado de Arquivo PDF (Streaming em Memória) (`RF-13`, `DA-002`)
- **Endpoint:** `GET /api/v1/documentos/{idArquivo}/download`
- **Produces:** `application/pdf`
- **Headers de Resposta:** `Content-Disposition: attachment; filename="TCLE_PRONT-0015.pdf"`
- **Regras RBAC & Ownership:** Valida token JWT + Matriz RBAC da Seção 2 do `SRS.md` + vínculo do paciente/voluntário. Qualquer violação grava `NEGADO_403` em `LOG_AUDITORIA` e retorna `HTTP 403 Forbidden`. Sucesso grava `SUCESSO` em `LOG_AUDITORIA` e transmite os bytes do Google Drive.

### 8.5 Exportação Dinâmica de PDFs Consolidados do Prontuário (`RF-09`, `RF-10`)
Endpoints dedicados que geram o PDF sob demanda em memória (`Thymeleaf + OpenHTMLtoPDF`) sem precisar de upload prévio:
1. **`GET /api/v1/documentos/pacientes/{idPaciente}/ficha-cadastral-pdf`**:
   - **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`, `PSICOLOGO_VOLUNTARIO` (vinculado).
   - **Conteúdo:** Apenas dados civis/operacionais (`PACIENTE`, `ENDERECO`, responsável legal, disponibilidades) — **zero** dados clínicos de `TRIAGEM`.
2. **`GET /api/v1/documentos/pacientes/{idPaciente}/anamnese-pdf`**:
   - **Acesso:** `COORDENACAO_TECNICA`, `PSICOLOGO_VOLUNTARIO` (vinculado). (`COORDENACAO_ADMINISTRATIVA` e `ADMIN_TI` recebem `403`).
3. **`GET /api/v1/documentos/pacientes/{idPaciente}/evolucoes-pdf`**:
   - **Acesso:** `COORDENACAO_TECNICA`, `PSICOLOGO_VOLUNTARIO` (vinculado). (`COORDENACAO_ADMINISTRATIVA` e `ADMIN_TI` recebem `403`).
   - **Conteúdo:** Todos os "Breves Relatos" vigentes (e indicação de retificações) do paciente com chancela do CRP.

---

## 9. Módulo: Painéis Operacionais e Auditoria (`/api/v1/painel` e `/api/v1/auditoria`)

### 9.1 Indicadores e Alertas da Coordenação (`RF-15`, `RF-16`, `RF-17`, `RN-03`)
- **Endpoint:** `GET /api/v1/painel/coordenacao`
- **Acesso:** `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`
- **Response `200 OK`:**
  ```json
  {
    "totalEmEspera": 11,
    "totalEmAtendimento": 14,
    "alertasDuasFaltasConsecutivas": [
      { "idPaciente": 4, "codigoProntuario": "PRONT-0004", "nomePaciente": "Joao Silva", "psicologoNome": "Dra. Ana" }
    ],
    "alertasEstagnacao14Dias": [
      { "idPaciente": 9, "codigoProntuario": "PRONT-0009", "diasSemSessao": 18 }
    ],
    "pendenciasVoluntarios": [
      { "idColaborador": 8, "nomeCompleto": "Dr. Carlos Lima", "tipoPendencia": "TERMO_ADESAO_PENDENTE_ASSINATURA" }
    ]
  }
  ```

### 9.2 Painel Operacional do Psicólogo Voluntário (`RF-08`, `RF-18`)
- **Endpoint:** `GET /api/v1/painel/psicologo`
- **Acesso:** `PSICOLOGO_VOLUNTARIO`
- **Response `200 OK`:** Lista exclusiva dos seus pacientes ativos (`codigoProntuario`, `nomePaciente`, `sessoesRealizadas`, `sessoesPrevistas`, `proximaSessaoDataHora`, `proximaSessaoModalidade`, `googleMeetLink`) + `avisosPendentes` (evoluções pendentes de preenchimento ou documentos próprios pendentes).

### 9.3 Consulta de Trilhas de Auditoria (`RNF-14`)
- **Endpoint:** `GET /api/v1/auditoria/logs`
- **Acesso:** `ADMIN_TI`, `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA` (leitura conforme matriz).
- **Query Params:** `acao`, `resultado` (`SUCESSO`, `NEGADO_403`, `FALHA_AUTENTICACAO`), `idColaborador`, `dataInicio`, `dataFim`, `page`, `size`.
- **Response `200 OK`:** `PaginaRespostaDTO<LogAuditoriaDTO>` (estritamente sanitizado, sem payloads clínicos).