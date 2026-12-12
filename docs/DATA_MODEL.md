# AcolherDigital — Modelo de Dados Definitivo (MySQL 8.x)

> **Status:** Contrato físico e lógico definitivo, 100% alinhado ao `SRS.md` e ao `ARCHITECTURE.md`, pronto para geração de scripts de migração **Flyway** e entidades **JPA/Hibernate (Java 23 + Spring Boot 3.x)**.
>
> **Diretrizes Obrigatórias para Agentes de IA:**
> - **SGBD:** MySQL 8.x (`ENGINE=InnoDB`, `DEFAULT CHARSET=utf8mb4`, `COLLATE=utf8mb4_unicode_ci`) — hospedado em servidor externo gerenciado/dedicado em produção (acessado via JDBC sobre SSL/TLS) e em contêiner Docker no desenvolvimento local.
> - **Referência Conceitual OpenMRS:** Aplicada no versionamento imutável de evoluções clínicas (`EVOLUCAO_SESSAO`) e na segregação estrita entre dados civis/cadastrais (`PACIENTE`) e dados clínicos sensíveis (`TRIAGEM`, `ANAMNESE`, `EVOLUCAO_SESSAO`).
> - **Gestão Documental (Opção B — `DA-002`):** A tabela `ARQUIVO` separa explicitamente `tipo_arquivo` (`TERMO_ADESAO`, `TCLE`, `CARTEIRA_CRP`, `FICHA_CADASTRAL`, `ANAMNESE_PDF`, `EVOLUCAO_PDF`, `MODELO_TEMPLATE`) de `status_documento` (`PENDENTE_ASSINATURA`, `ASSINADO`, `VIGENTE`), suportando tanto minutas PDF geradas automaticamente na inscrição quanto versões assinadas enviadas posteriormente.
> - **Zero Exclusão Física (`RN-04`, `RNF-05`):** Nenhuma tabela operacional ou clínica sofre `DELETE` físico; utiliza-se marcação lógica (`ativo = FALSE`) e retenção mínima de 5 anos.
> - **Criptografia em Repouso (`RNF-02`):** Campos clínicos marcados como `[AES-256-GCM]` são cifrados na camada aplicacional (JPA `AttributeConverter`) antes da persistência no MySQL.

---

## 1. Diagrama Entidade-Relacionamento (Mermaid ERD Oficial)

```mermaid
erDiagram
    ENDERECO ||--o| PACIENTE : "1:1 exclusivo"
    ENDERECO ||--o| COLABORADOR : "1:1 exclusivo"

    PACIENTE ||--|{ TRIAGEM : "1:N (historico)"
    PACIENTE ||--o{ ANAMNESE : "1:N (historico)"
    PACIENTE ||--o{ CICLO : "1:N"
    PACIENTE ||--o{ ARQUIVO : "1:N"
    PACIENTE ||--o{ DISPONIBILIDADE_HORARIO : "1:N"

    CICLO ||--o{ SESSAO : "1:N"
    CICLO ||--o{ ARQUIVO : "1:N"

    SESSAO ||--o{ EVOLUCAO_SESSAO : "1:N (versoes imutaveis)"

    COLABORADOR ||--o{ SESSAO : "1:N (psicologo)"
    COLABORADOR ||--o| LOGIN : "1:1"
    COLABORADOR ||--o{ ARQUIVO : "1:N"
    COLABORADOR ||--o{ DISPONIBILIDADE_HORARIO : "1:N"
    COLABORADOR ||--o{ LOG_AUDITORIA : "1:N (ator)"

    PERFIL ||--o{ COLABORADOR : "1:N"
    PERFIL ||--o{ PERFIL_PERMISSAO : "1:N"
    PERMISSAO ||--o{ PERFIL_PERMISSAO : "1:N"

    ENDERECO {
        bigint id_endereco PK
        varchar rua
        varchar numero
        varchar complemento
        varchar bairro
        varchar cidade
        varchar estado
        varchar pais
        varchar cep
    }

    PACIENTE {
        bigint id_paciente PK
        varchar codigo_prontuario UK "PRONT-XXXX"
        datetime data_cadastro
        varchar nome_completo
        varchar cpf UK
        varchar rg
        date data_nascimento
        varchar sexo
        varchar estado_civil
        varchar profissao
        varchar escolaridade
        varchar telefone
        varchar email
        varchar contato_emergencia
        varchar limitacao
        boolean participa_programa_social
        varchar qual_programa_social
        boolean autorizacao_lgpd
        varchar nome_responsavel_legal "Obrigatorio <= 15 anos"
        varchar cpf_responsavel_legal "Obrigatorio <= 15 anos"
        varchar contato_responsavel_legal "Obrigatorio <= 15 anos"
        varchar status_paciente "ENUM"
        boolean ativo
        bigint fk_endereco FK,UK
    }

    TRIAGEM {
        bigint id_triagem PK
        datetime data_triagem
        text motivo_terapia_cifrado "AES-256-GCM"
        text maiores_queixas_cifrado "AES-256-GCM"
        boolean fez_acompanhamento_anterior
        text diagnostico_saude_mental_cifrado "AES-256-GCM"
        boolean trabalhando_atualmente
        varchar preferencia_modalidade "ENUM"
        boolean disponibilidade_online
        text observacoes_paciente_cifrado "AES-256-GCM"
        varchar status_triagem "ENUM"
        varchar nivel_prioridade "ALTA, MEDIA, BAIXA"
        boolean urgencia_aguda
        boolean ativa
        bigint avaliado_por FK "COORDENACAO_TECNICA"
        datetime avaliado_em
        bigint fk_paciente FK
    }

    ANAMNESE {
        bigint id_anamnese PK
        datetime data_anamnese
        text historico_familiar_cifrado "AES-256-GCM"
        text historico_clinico_cifrado "AES-256-GCM"
        text demanda_inicial_cifrado "AES-256-GCM"
        text observacoes_clinicas_cifrado "AES-256-GCM"
        varchar autor_nome
        varchar autor_crp
        varchar hash_integridade
        boolean ativa
        bigint fk_paciente FK
        bigint fk_psicologo FK
    }

    CICLO {
        bigint id_ciclo PK
        int sessoes_previstas "Default 12"
        varchar estado "EM_ANDAMENTO, CONCLUIDO, INTERROMPIDO"
        text motivo_extensao
        text motivo_encerramento
        datetime data_inicio
        datetime data_fim
        bigint autorizado_por FK "COORDENACAO_TECNICA"
        bigint fk_paciente FK
    }

    SESSAO {
        bigint id_sessao PK
        int numero_sessao "1..12+"
        datetime data_hora
        varchar modalidade "PRESENCIAL, ONLINE"
        varchar status_sessao "AGENDADA, REALIZADA, FALTA_JUSTIFICADA, FALTA_INJUSTIFICADA, CANCELADA"
        varchar google_calendar_event_id
        varchar google_meet_link
        boolean calendar_sincronizado
        boolean override_sequencia
        text justificativa_override
        bigint override_autorizado_por FK
        bigint fk_ciclo FK
        bigint fk_psicologo FK
    }

    EVOLUCAO_SESSAO {
        bigint id_evolucao PK
        int versao "1, 2, 3..."
        text conteudo_cifrado "AES-256-GCM"
        boolean ativa "Versao vigente = TRUE"
        text justificativa_retificacao
        varchar autor_nome
        varchar autor_crp
        datetime criado_em_utc
        varchar hash_integridade "SHA-256"
        bigint fk_sessao FK
        bigint fk_autor_colaborador FK
    }

    COLABORADOR {
        bigint id_colaborador PK
        datetime data_cadastro
        varchar nome_completo
        varchar cpf UK
        varchar rg
        date data_nascimento
        varchar telefone
        varchar email UK
        varchar rede_social
        varchar num_crp
        varchar modalidade_atendimento "PRESENCIAL, ONLINE, AMBAS"
        varchar especialidade
        varchar publico_alvo_preferencial
        text experiencia_anterior
        text proposta_atendimento
        int limite_sessoes_semana
        varchar status_colaborador "PENDENTE_VALIDACAO, ATIVO, INATIVO"
        boolean ativo
        bigint fk_endereco FK,UK
        bigint fk_perfil FK
    }

    LOGIN {
        bigint id_login PK
        varchar email UK
        varchar hash_senha "BCrypt"
        int tentativas_falhas
        datetime bloqueado_ate
        int token_version "Revogacao instantanea JWT"
        varchar mfa_totp_secret "Fallback ADMIN_TI"
        varchar token_recuperacao_hash
        datetime token_recuperacao_expira_em
        boolean ativo
        bigint fk_colaborador FK,UK
    }

    DISPONIBILIDADE_HORARIO {
        bigint id_disponibilidade PK
        varchar dia_semana "SEGUNDA..SABADO"
        time hora_inicio
        time hora_fim
        varchar modalidade "PRESENCIAL, ONLINE"
        boolean ativo
        bigint fk_paciente FK "NULLABLE"
        bigint fk_colaborador FK "NULLABLE"
    }

    ARQUIVO {
        bigint id_arquivo PK
        varchar titulo_arquivo
        varchar referencia_docs "Google Drive File ID"
        varchar hash_sha256
        datetime data_upload
        varchar tipo_arquivo "TERMO_ADESAO, TCLE, CARTEIRA_CRP, FICHA_CADASTRAL, ANAMNESE_PDF, EVOLUCAO_PDF, MODELO_TEMPLATE"
        varchar status_documento "PENDENTE_ASSINATURA, ASSINADO, VIGENTE"
        boolean validado
        bigint validado_por FK
        datetime validado_em
        boolean ativo
        bigint fk_paciente FK "NULLABLE"
        bigint fk_colaborador FK "NULLABLE"
        bigint fk_ciclo FK "NULLABLE"
    }

    PERFIL {
        bigint id_perfil PK
        varchar nome_perfil UK "ADMIN_TI, COORDENACAO_TECNICA, COORDENACAO_ADMINISTRATIVA, PSICOLOGO_VOLUNTARIO"
    }

    PERMISSAO {
        bigint id_permissao PK
        varchar codigo UK
        varchar descricao
    }

    PERFIL_PERMISSAO {
        bigint fk_perfil PK,FK
        bigint fk_permissao PK,FK
    }

    LOG_AUDITORIA {
        bigint id_log PK
        varchar acao
        varchar perfil_momento
        varchar entidade_afetada
        bigint id_entidade
        varchar resultado "SUCESSO, NEGADO_403, FALHA"
        varchar ip_origem
        varchar jti_mfa_utilizado UK "Uso unico MFA ADMIN_TI"
        varchar detalhes_sanitizados "Sem dados clinicos"
        datetime data_hora_utc
        bigint fk_colaborador FK "NULLABLE"
    }
```

---

## 2. Dicionário de Dados, Domínios (Enums) e Regras de Criptografia

### 2.1 Catálogo Fechado de Enums (`VARCHAR` validado via `CHECK` e `@Enumerated(EnumType.STRING)`)

| Tabela.Coluna | Valores Permitidos | Regra de Negócio Associada |
|---|---|---|
| `PERFIL.nome_perfil` | `ADMIN_TI`, `COORDENACAO_TECNICA`, `COORDENACAO_ADMINISTRATIVA`, `PSICOLOGO_VOLUNTARIO` | `RF-01`, `RF-02` |
| `PACIENTE.status_paciente` | `EM_ESPERA`, `EM_ATENDIMENTO`, `CONCLUIDO`, `INTERROMPIDO`, `CANCELADO`, `ARQUIVADO` | `RF-14`, `RN-04` |
| `TRIAGEM.preferencia_modalidade` | `INDIVIDUAL`, `GRUPO` | Estrutura Cadastral (Coluna X) |
| `TRIAGEM.status_triagem` | `AGUARDANDO_AVALIACAO`, `AVALIADA`, `ENCAMINHADA_MATCH`, `ENCERRADA` | `RF-03` |
| `TRIAGEM.nivel_prioridade` | `ALTA`, `MEDIA`, `BAIXA` | Exclusivo `COORDENACAO_TECNICA` (`RF-03`, `RN-16`) |
| `CICLO.estado` | `EM_ANDAMENTO`, `CONCLUIDO`, `INTERROMPIDO` | `RF-14` |
| `SESSAO.modalidade` | `PRESENCIAL`, `ONLINE` | Menores $\le 15$ anos somente `PRESENCIAL` (`RN-13`) |
| `SESSAO.status_sessao` | `AGENDADA`, `REALIZADA`, `FALTA_JUSTIFICADA`, `FALTA_INJUSTIFICADA`, `CANCELADA` | `DA-001`, `RN-15` |
| `COLABORADOR.modalidade_atendimento` | `PRESENCIAL`, `ONLINE`, `AMBAS` | `RF-05`, `RF-07`, `RN-13` |
| `COLABORADOR.status_colaborador` | `PENDENTE_VALIDACAO`, `ATIVO`, `INATIVO` | `RF-07`, `RN-05` |
| `DISPONIBILIDADE_HORARIO.dia_semana` | `SEGUNDA`, `TERCA`, `QUARTA`, `QUINTA`, `SEXTA`, `SABADO` | `RF-20` |
| `ARQUIVO.tipo_arquivo` | `FICHA_CADASTRAL`, `TCLE`, `ANAMNESE_PDF`, `EVOLUCAO_PDF`, `CARTEIRA_CRP`, `TERMO_ADESAO`, `MODELO_TEMPLATE` | Matriz RBAC e `DA-002` |
| `ARQUIVO.status_documento` | `PENDENTE_ASSINATURA`, `ASSINADO`, `VIGENTE` | Ciclo de minuta gerada automaticamente (`PENDENTE_ASSINATURA`) vs. documento assinado (`ASSINADO`) vs. documentos que não exigem assinatura como CRP (`VIGENTE`) (`DA-002`) |
| `LOG_AUDITORIA.resultado` | `SUCESSO`, `NEGADO_403`, `FALHA_AUTENTICACAO` | `RF-02`, `RNF-14` |

### 2.2 Campos com Criptografia Aplicacional (`AES-256-GCM`)

Todos os campos abaixo devem usar `@Convert(converter = ConversorAtributoCriptografado.class)` no JPA, armazenando `Base64(IV_12_bytes || Ciphertext || AuthTag_16_bytes)` em colunas `TEXT`:

1. `TRIAGEM.motivo_terapia_cifrado`
2. `TRIAGEM.maiores_queixas_cifrado`
3. `TRIAGEM.diagnostico_saude_mental_cifrado`
4. `TRIAGEM.observacoes_paciente_cifrado`
5. `ANAMNESE.historico_familiar_cifrado`
6. `ANAMNESE.historico_clinico_cifrado`
7. `ANAMNESE.demanda_inicial_cifrado`
8. `ANAMNESE.observacoes_clinicas_cifrado`
9. `EVOLUCAO_SESSAO.conteudo_cifrado`

---

## 3. DDL Oficial MySQL 8.x (Base para Migration `V1__create_schema.sql`)

```sql
-- ============================================================================
-- AcolherDigital — Schema Oficial MySQL 8.x
-- Compatível com Flyway, JPA/Hibernate e regras LGPD / CFP
-- ============================================================================

CREATE TABLE endereco (
    id_endereco BIGINT AUTO_INCREMENT PRIMARY KEY,
    rua VARCHAR(180) NOT NULL,
    numero VARCHAR(20) NOT NULL,
    complemento VARCHAR(100) NULL,
    bairro VARCHAR(100) NOT NULL,
    cidade VARCHAR(100) NOT NULL,
    estado VARCHAR(50) NOT NULL,
    pais VARCHAR(60) NOT NULL DEFAULT 'Brasil',
    cep VARCHAR(12) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE perfil (
    id_perfil BIGINT AUTO_INCREMENT PRIMARY KEY,
    nome_perfil VARCHAR(40) NOT NULL UNIQUE,
    CONSTRAINT chk_perfil_nome CHECK (nome_perfil IN (
        'ADMIN_TI', 'COORDENACAO_TECNICA', 'COORDENACAO_ADMINISTRATIVA', 'PSICOLOGO_VOLUNTARIO'
    ))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE permissao (
    id_permissao BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(80) NOT NULL UNIQUE,
    descricao VARCHAR(200) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE perfil_permissao (
    fk_perfil BIGINT NOT NULL,
    fk_permissao BIGINT NOT NULL,
    PRIMARY KEY (fk_perfil, fk_permissao),
    CONSTRAINT fk_pp_perfil FOREIGN KEY (fk_perfil) REFERENCES perfil(id_perfil),
    CONSTRAINT fk_pp_permissao FOREIGN KEY (fk_permissao) REFERENCES permissao(id_permissao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE colaborador (
    id_colaborador BIGINT AUTO_INCREMENT PRIMARY KEY,
    data_cadastro DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    nome_completo VARCHAR(180) NOT NULL,
    cpf VARCHAR(14) NOT NULL UNIQUE,
    rg VARCHAR(25) NULL,
    data_nascimento DATE NOT NULL,
    telefone VARCHAR(30) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    rede_social VARCHAR(255) NULL,
    num_crp VARCHAR(30) NULL,
    modalidade_atendimento VARCHAR(20) NOT NULL,
    especialidade VARCHAR(150) NULL,
    publico_alvo_preferencial VARCHAR(150) NULL,
    experiencia_anterior TEXT NULL,
    proposta_atendimento TEXT NULL,
    limite_sessoes_semana INT NOT NULL DEFAULT 1,
    status_colaborador VARCHAR(30) NOT NULL DEFAULT 'PENDENTE_VALIDACAO',
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    fk_endereco BIGINT NOT NULL UNIQUE,
    fk_perfil BIGINT NOT NULL,
    CONSTRAINT fk_colab_endereco FOREIGN KEY (fk_endereco) REFERENCES endereco(id_endereco),
    CONSTRAINT fk_colab_perfil FOREIGN KEY (fk_perfil) REFERENCES perfil(id_perfil),
    CONSTRAINT chk_colab_modalidade CHECK (modalidade_atendimento IN ('PRESENCIAL', 'ONLINE', 'AMBAS')),
    CONSTRAINT chk_colab_status CHECK (status_colaborador IN ('PENDENTE_VALIDACAO', 'ATIVO', 'INATIVO'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE login (
    id_login BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(180) NOT NULL UNIQUE,
    hash_senha VARCHAR(255) NOT NULL,
    tentativas_falhas INT NOT NULL DEFAULT 0,
    bloqueado_ate DATETIME(6) NULL,
    token_version INT NOT NULL DEFAULT 1,
    mfa_totp_secret VARCHAR(128) NULL,
    token_recuperacao_hash VARCHAR(255) NULL,
    token_recuperacao_expira_em DATETIME(6) NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    fk_colaborador BIGINT NOT NULL UNIQUE,
    CONSTRAINT fk_login_colaborador FOREIGN KEY (fk_colaborador) REFERENCES colaborador(id_colaborador)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE paciente (
    id_paciente BIGINT AUTO_INCREMENT PRIMARY KEY,
    codigo_prontuario VARCHAR(20) NOT NULL UNIQUE,
    data_cadastro DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    nome_completo VARCHAR(180) NOT NULL,
    cpf VARCHAR(14) NOT NULL UNIQUE,
    rg VARCHAR(25) NULL,
    data_nascimento DATE NOT NULL,
    sexo VARCHAR(30) NULL,
    estado_civil VARCHAR(30) NULL,
    profissao VARCHAR(100) NULL,
    escolaridade VARCHAR(80) NULL,
    telefone VARCHAR(30) NOT NULL,
    email VARCHAR(180) NULL,
    contato_emergencia VARCHAR(255) NOT NULL,
    limitacao VARCHAR(255) NULL,
    participa_programa_social BOOLEAN NOT NULL DEFAULT FALSE,
    qual_programa_social VARCHAR(120) NULL,
    autorizacao_lgpd BOOLEAN NOT NULL DEFAULT FALSE,
    nome_responsavel_legal VARCHAR(180) NULL,
    cpf_responsavel_legal VARCHAR(14) NULL,
    contato_responsavel_legal VARCHAR(120) NULL,
    status_paciente VARCHAR(30) NOT NULL DEFAULT 'EM_ESPERA',
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    fk_endereco BIGINT NOT NULL UNIQUE,
    CONSTRAINT fk_paciente_endereco FOREIGN KEY (fk_endereco) REFERENCES endereco(id_endereco),
    CONSTRAINT chk_paciente_status CHECK (status_paciente IN (
        'EM_ESPERA', 'EM_ATENDIMENTO', 'CONCLUIDO', 'INTERROMPIDO', 'CANCELADO', 'ARQUIVADO'
    ))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE triagem (
    id_triagem BIGINT AUTO_INCREMENT PRIMARY KEY,
    data_triagem DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    motivo_terapia_cifrado TEXT NOT NULL,
    maiores_queixas_cifrado TEXT NOT NULL,
    fez_acompanhamento_anterior BOOLEAN NOT NULL DEFAULT FALSE,
    diagnostico_saude_mental_cifrado TEXT NULL,
    trabalhando_atualmente BOOLEAN NOT NULL DEFAULT FALSE,
    preferencia_modalidade VARCHAR(20) NOT NULL DEFAULT 'INDIVIDUAL',
    disponibilidade_online BOOLEAN NOT NULL DEFAULT FALSE,
    observacoes_paciente_cifrado TEXT NULL,
    status_triagem VARCHAR(30) NOT NULL DEFAULT 'AGUARDANDO_AVALIACAO',
    nivel_prioridade VARCHAR(15) NOT NULL DEFAULT 'MEDIA',
    urgencia_aguda BOOLEAN NOT NULL DEFAULT FALSE,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    avaliado_por BIGINT NULL,
    avaliado_em DATETIME(6) NULL,
    fk_paciente BIGINT NOT NULL,
    CONSTRAINT fk_triagem_paciente FOREIGN KEY (fk_paciente) REFERENCES paciente(id_paciente),
    CONSTRAINT fk_triagem_avaliador FOREIGN KEY (avaliado_por) REFERENCES colaborador(id_colaborador),
    CONSTRAINT chk_triagem_prioridade CHECK (nivel_prioridade IN ('ALTA', 'MEDIA', 'BAIXA')),
    CONSTRAINT chk_triagem_status CHECK (status_triagem IN (
        'AGUARDANDO_AVALIACAO', 'AVALIADA', 'ENCAMINHADA_MATCH', 'ENCERRADA'
    ))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE anamnese (
    id_anamnese BIGINT AUTO_INCREMENT PRIMARY KEY,
    data_anamnese DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    historico_familiar_cifrado TEXT NULL,
    historico_clinico_cifrado TEXT NULL,
    demanda_inicial_cifrado TEXT NOT NULL,
    observacoes_clinicas_cifrado TEXT NULL,
    autor_nome VARCHAR(180) NOT NULL,
    autor_crp VARCHAR(30) NOT NULL,
    hash_integridade VARCHAR(64) NOT NULL,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    fk_paciente BIGINT NOT NULL,
    fk_psicologo BIGINT NOT NULL,
    CONSTRAINT fk_anamnese_paciente FOREIGN KEY (fk_paciente) REFERENCES paciente(id_paciente),
    CONSTRAINT fk_anamnese_psicologo FOREIGN KEY (fk_psicologo) REFERENCES colaborador(id_colaborador)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ciclo (
    id_ciclo BIGINT AUTO_INCREMENT PRIMARY KEY,
    sessoes_previstas INT NOT NULL DEFAULT 12,
    estado VARCHAR(25) NOT NULL DEFAULT 'EM_ANDAMENTO',
    motivo_extensao TEXT NULL,
    motivo_encerramento TEXT NULL,
    data_inicio DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    data_fim DATETIME(6) NULL,
    autorizado_por BIGINT NULL,
    fk_paciente BIGINT NOT NULL,
    CONSTRAINT fk_ciclo_paciente FOREIGN KEY (fk_paciente) REFERENCES paciente(id_paciente),
    CONSTRAINT fk_ciclo_autorizador FOREIGN KEY (autorizado_por) REFERENCES colaborador(id_colaborador),
    CONSTRAINT chk_ciclo_estado CHECK (estado IN ('EM_ANDAMENTO', 'CONCLUIDO', 'INTERROMPIDO'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE sessao (
    id_sessao BIGINT AUTO_INCREMENT PRIMARY KEY,
    numero_sessao INT NOT NULL,
    data_hora DATETIME(6) NOT NULL,
    modalidade VARCHAR(20) NOT NULL,
    status_sessao VARCHAR(30) NOT NULL DEFAULT 'AGENDADA',
    google_calendar_event_id VARCHAR(150) NULL,
    google_meet_link VARCHAR(255) NULL,
    calendar_sincronizado BOOLEAN NOT NULL DEFAULT FALSE,
    override_sequencia BOOLEAN NOT NULL DEFAULT FALSE,
    justificativa_override TEXT NULL,
    override_autorizado_por BIGINT NULL,
    fk_ciclo BIGINT NOT NULL,
    fk_psicologo BIGINT NOT NULL,
    CONSTRAINT fk_sessao_ciclo FOREIGN KEY (fk_ciclo) REFERENCES ciclo(id_ciclo),
    CONSTRAINT fk_sessao_psicologo FOREIGN KEY (fk_psicologo) REFERENCES colaborador(id_colaborador),
    CONSTRAINT fk_sessao_override_autor FOREIGN KEY (override_autorizado_por) REFERENCES colaborador(id_colaborador),
    CONSTRAINT chk_sessao_modalidade CHECK (modalidade IN ('PRESENCIAL', 'ONLINE')),
    CONSTRAINT chk_sessao_status CHECK (status_sessao IN (
        'AGENDADA', 'REALIZADA', 'FALTA_JUSTIFICADA', 'FALTA_INJUSTIFICADA', 'CANCELADA'
    )),
    INDEX idx_sessao_ciclo_num (fk_ciclo, numero_sessao),
    INDEX idx_sessao_psicologo_data (fk_psicologo, data_hora),
    INDEX idx_sessao_calendar_sync (calendar_sincronizado, status_sessao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE evolucao_sessao (
    id_evolucao BIGINT AUTO_INCREMENT PRIMARY KEY,
    versao INT NOT NULL DEFAULT 1,
    conteudo_cifrado TEXT NOT NULL,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    justificativa_retificacao TEXT NULL,
    autor_nome VARCHAR(180) NOT NULL,
    autor_crp VARCHAR(30) NOT NULL,
    criado_em_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    hash_integridade VARCHAR(64) NOT NULL,
    fk_sessao BIGINT NOT NULL,
    fk_autor_colaborador BIGINT NOT NULL,
    CONSTRAINT fk_evolucao_sessao FOREIGN KEY (fk_sessao) REFERENCES sessao(id_sessao),
    CONSTRAINT fk_evolucao_autor FOREIGN KEY (fk_autor_colaborador) REFERENCES colaborador(id_colaborador),
    UNIQUE KEY uk_evolucao_sessao_versao (fk_sessao, versao)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE disponibilidade_horario (
    id_disponibilidade BIGINT AUTO_INCREMENT PRIMARY KEY,
    dia_semana VARCHAR(15) NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fim TIME NOT NULL,
    modalidade VARCHAR(20) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    fk_paciente BIGINT NULL,
    fk_colaborador BIGINT NULL,
    CONSTRAINT fk_disp_paciente FOREIGN KEY (fk_paciente) REFERENCES paciente(id_paciente),
    CONSTRAINT fk_disp_colaborador FOREIGN KEY (fk_colaborador) REFERENCES colaborador(id_colaborador),
    CONSTRAINT chk_disp_dia CHECK (dia_semana IN ('SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO')),
    CONSTRAINT chk_disp_modalidade CHECK (modalidade IN ('PRESENCIAL', 'ONLINE')),
    CONSTRAINT chk_disp_titular CHECK (
        (fk_paciente IS NOT NULL AND fk_colaborador IS NULL) OR
        (fk_paciente IS NULL AND fk_colaborador IS NOT NULL)
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE arquivo (
    id_arquivo BIGINT AUTO_INCREMENT PRIMARY KEY,
    titulo_arquivo VARCHAR(200) NOT NULL,
    referencia_docs VARCHAR(180) NOT NULL,
    hash_sha256 VARCHAR(64) NOT NULL,
    data_upload DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    tipo_arquivo VARCHAR(35) NOT NULL,
    status_documento VARCHAR(30) NOT NULL DEFAULT 'VIGENTE',
    validado BOOLEAN NOT NULL DEFAULT FALSE,
    validado_por BIGINT NULL,
    validado_em DATETIME(6) NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    fk_paciente BIGINT NULL,
    fk_colaborador BIGINT NULL,
    fk_ciclo BIGINT NULL,
    CONSTRAINT fk_arquivo_paciente FOREIGN KEY (fk_paciente) REFERENCES paciente(id_paciente),
    CONSTRAINT fk_arquivo_colaborador FOREIGN KEY (fk_colaborador) REFERENCES colaborador(id_colaborador),
    CONSTRAINT fk_arquivo_ciclo FOREIGN KEY (fk_ciclo) REFERENCES ciclo(id_ciclo),
    CONSTRAINT fk_arquivo_validador FOREIGN KEY (validado_por) REFERENCES colaborador(id_colaborador),
    CONSTRAINT chk_arquivo_tipo CHECK (tipo_arquivo IN (
        'FICHA_CADASTRAL', 'TCLE', 'ANAMNESE_PDF', 'EVOLUCAO_PDF',
        'CARTEIRA_CRP', 'TERMO_ADESAO', 'MODELO_TEMPLATE'
    )),
    CONSTRAINT chk_arquivo_status CHECK (status_documento IN (
        'PENDENTE_ASSINATURA', 'ASSINADO', 'VIGENTE'
    )),
    CONSTRAINT chk_arquivo_vinculo CHECK (
        tipo_arquivo = 'MODELO_TEMPLATE' OR
        fk_paciente IS NOT NULL OR
        fk_colaborador IS NOT NULL OR
        fk_ciclo IS NOT NULL
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE log_auditoria (
    id_log BIGINT AUTO_INCREMENT PRIMARY KEY,
    acao VARCHAR(100) NOT NULL,
    perfil_momento VARCHAR(40) NULL,
    entidade_afetada VARCHAR(60) NULL,
    id_entidade BIGINT NULL,
    resultado VARCHAR(30) NOT NULL,
    ip_origem VARCHAR(45) NULL,
    jti_mfa_utilizado VARCHAR(64) NULL UNIQUE,
    detalhes_sanitizados VARCHAR(500) NULL,
    data_hora_utc DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    fk_colaborador BIGINT NULL,
    CONSTRAINT fk_auditoria_colaborador FOREIGN KEY (fk_colaborador) REFERENCES colaborador(id_colaborador),
    CONSTRAINT chk_auditoria_resultado CHECK (resultado IN ('SUCESSO', 'NEGADO_403', 'FALHA_AUTENTICACAO')),
    INDEX idx_auditoria_data (data_hora_utc),
    INDEX idx_auditoria_colab (fk_colaborador, data_hora_utc)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Regras de Integridade e Validação na Camada de Aplicação

1. **Geração Sequencial de `codigo_prontuario` (`RN-10`):** Após o `INSERT` em `PACIENTE`, formatar `String.format("PRONT-%04d", paciente.getIdPaciente())` dentro da mesma transação para garantir unicidade sem condição de corrida (*race condition*).
2. **Ciclo de Vida de Minutas e Documentos Assinados (`DA-002` — Opção B):**
   - Na inscrição pública de `COLABORADOR`: gera automaticamente o PDF do Termo de Adesão CAEX (`tipo_arquivo = 'TERMO_ADESAO'`, `status_documento = 'PENDENTE_ASSINATURA'`, `validado = FALSE`). Quando o administrativo faz o upload da versão assinada (`tipo_arquivo = 'TERMO_ADESAO'`, `status_documento = 'ASSINADO'`), a minuta anterior pode ser marcada como `ativo = FALSE` (ou mantida como histórico auditável) e o voluntário torna-se apto à homologação documental (`validado = TRUE`).
   - Na inscrição pública de `PACIENTE`: gera automaticamente o PDF do TCLE (`tipo_arquivo = 'TCLE'`, `status_documento = 'PENDENTE_ASSINATURA'`, `validado = FALSE`), incluindo o bloco de assinatura do responsável legal quando idade $\le 15$ anos. O início do ciclo clínico exige o registro de um `TCLE` com `status_documento = 'ASSINADO'` (`RN-06`).
3. **Validação de Menoridade ($\le 15$ anos) (`RF-04`, `RN-06`, `RN-13`):**
   - Ao cadastrar ou atualizar `PACIENTE`, se `Period.between(dataNascimento, LocalDate.now()).getYears() <= 15`: exigir `nome_responsavel_legal`, `cpf_responsavel_legal` e `contato_responsavel_legal` não nulos, além de impedir `modalidade = 'ONLINE'` em `SESSAO` e `DISPONIBILIDADE_HORARIO`.
4. **Imutabilidade de `EVOLUCAO_SESSAO` (`RN-08`):**
   - Nunca executar `UPDATE` em `conteudo_cifrado`, `autor_nome`, `autor_crp`, `criado_em_utc` ou `hash_integridade`.
   - Na retificação (dentro de 60 dias da criação da `versao = 1`): atualizar apenas `ativa = FALSE` no registro vigente e inserir novo registro com `versao = anterior.versao + 1`, `ativa = TRUE` e `justificativa_retificacao` obrigatória.
5. **Revogação Instantânea de JWT (`RN-05`):**
   - Todo token JWT emitido carrega o claim `tv` (`LOGIN.token_version`). Ao inativar um `COLABORADOR` (`ativo = FALSE`) ou `LOGIN`, incrementar `token_version = token_version + 1`. O filtro Spring Security rejeita qualquer token cujo `tv` difira do valor atual no MySQL.
6. **MFA Duplo no Login de `ADMIN_TI` (`RF-02`):**
   - Ao validar `email + hash_senha` de um usuário com `PERFIL = ADMIN_TI`, gerar um `mfa_challenge_token` (JWT de 5 minutos com claim `jti` único e hashes SHA-256 de `token1` e `token2`) e enviar os dois OTPs por e-mail a dois coordenadores ativos. Na confirmação, validar os OTPs, verificar se `jti` ainda não existe em `LOG_AUDITORIA.jti_mfa_utilizado` (prevenindo *replay attack*) e gravar o registro de auditoria.