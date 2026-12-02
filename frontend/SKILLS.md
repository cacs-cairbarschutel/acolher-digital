# SKILLS.md --- Diretrizes de Desenvolvimento Front-end

## AcolherDigital \| CACS

**Stack do front-end:** React + Vite\
**Back-end:** Java + Spring Boot\
**Arquitetura de referência:** Domain-Driven Design (DDD), com
organização modular por domínio\
**Finalidade:** orientar agentes de desenvolvimento e pessoas da equipe
na implementação, evolução e manutenção do front-end do AcolherDigital.

------------------------------------------------------------------------

## 1. Objetivo e regras de utilização

Este documento estabelece padrões técnicos e de experiência do usuário
para o desenvolvimento do front-end do AcolherDigital.

O agente deve consultar estas diretrizes antes de criar ou modificar
funcionalidades. Elas devem ser aplicadas em conjunto com os requisitos
funcionais, os contratos da API e os documentos oficiais do projeto.

### 1.1. Ordem de prioridade

Em caso de conflito, respeite esta ordem:

1.  Requisitos funcionais e regras de negócio formalmente aprovados.
2.  Contratos e comportamento efetivamente implementados ou documentados
    no back-end Spring Boot.
3.  Documentação oficial do projeto, incluindo `DESIGN_v3.md` e este
    `SKILLS.md`.
4.  Padrões técnicos e boas práticas descritos neste documento.
5.  Decisões locais de implementação, desde que não contrariem os itens
    anteriores.

Não invente telas, rotas, permissões, campos, estados, regras clínicas
ou integrações. Quando faltar uma definição necessária, identifique a
lacuna e solicite esclarecimento ou registre a suposição explicitamente
antes de implementá-la.

### 1.2. Comportamento esperado do agente

-   Inspecione a estrutura e os padrões existentes antes de criar
    arquivos.
-   Reutilize componentes, hooks, serviços e convenções já adotados
    quando forem adequados.
-   Prefira alterações pequenas, rastreáveis e incrementais.
-   Não reescreva módulos funcionais sem necessidade e autorização.
-   Não introduza bibliotecas ou abstrações sem benefício concreto.
-   Não considere uma tarefa concluída apenas porque o código compila:
    valide comportamento, acessibilidade, estados de interface e
    integração.
-   Ao finalizar, informe arquivos alterados, decisões relevantes,
    validações executadas e pendências.

------------------------------------------------------------------------

## 2. Princípios de engenharia

### 2.1. SOLID aplicado ao front-end

Aplique os princípios SOLID de forma pragmática, sem transformar
componentes simples em estruturas excessivamente abstratas.

**S --- Single Responsibility Principle (Responsabilidade Única)**

Cada módulo deve ter uma responsabilidade principal.

-   Componentes devem se concentrar na apresentação e nas interações
    diretamente relacionadas à sua função.
-   Hooks devem encapsular lógica reutilizável de estado ou
    comportamento.
-   Serviços devem concentrar comunicação com a API e operações de
    integração.
-   Adaptadores e mapeadores devem transformar contratos externos em
    modelos utilizados pela interface.
-   Regras de domínio não devem ficar espalhadas em componentes de
    página.

Evite componentes que concentrem requisições HTTP, regras de negócio,
validações complexas, formatação e apresentação em um único arquivo.

**O --- Open/Closed Principle (Aberto/Fechado)**

Estruture componentes e módulos para permitir extensão sem exigir
alterações repetidas em funcionalidades estáveis.

Use composição, propriedades bem definidas e configurações explícitas
quando isso simplificar a evolução. Não crie sistemas genéricos de
plugins ou configurações dinâmicas sem necessidade real.

**L --- Liskov Substitution Principle (Substituição de Liskov)**

Quando houver componentes ou contratos intercambiáveis, suas
implementações devem respeitar o comportamento esperado.

Não crie variantes que aparentem ter a mesma interface, mas apresentem
regras incompatíveis ou efeitos colaterais inesperados.

**I --- Interface Segregation Principle (Segregação de Interfaces)**

Prefira propriedades, tipos e contratos pequenos e específicos.

Evite componentes que recebam dezenas de propriedades não relacionadas
ou interfaces genéricas que obriguem consumidores a conhecer
funcionalidades que não utilizam.

**D --- Dependency Inversion Principle (Inversão de Dependência)**

A lógica de domínio não deve depender diretamente de detalhes de
infraestrutura, como Axios, `fetch`, `localStorage` ou bibliotecas
visuais.

Quando houver benefício real, utilize interfaces e adaptadores para
isolar essas dependências. Não crie interfaces para toda função trivial:
aplique o princípio onde existir uma fronteira relevante ou uma
necessidade de substituição e teste.

### 2.2. Clean Code

Escreva código simples, legível e previsível.

-   Utilize nomes semânticos e específicos.
-   Prefira funções pequenas, com objetivo identificável.
-   Evite efeitos colaterais ocultos.
-   Evite duplicação de regras e lógica.
-   Reduza condicionais profundamente aninhadas.
-   Extraia constantes para valores com significado de domínio ou
    configuração.
-   Remova código morto, imports não utilizados e comentários
    desatualizados.
-   Comente o motivo de uma decisão não óbvia, não apenas o que o código
    já expressa.
-   Evite abreviações ambíguas.
-   Não utilize números ou strings mágicas quando representarem
    conceitos relevantes.
-   Trate erros de forma explícita; não esconda falhas com blocos
    `catch` vazios ou valores silenciosos.

Não otimize prematuramente. Priorize clareza, correção e facilidade de
manutenção.

### 2.3. Tipagem e linguagem

Se o projeto já utiliza TypeScript, mantenha-o como padrão e defina
tipos explícitos nas fronteiras relevantes: API, formulários, domínio e
componentes compartilhados.

-   Evite `any`; prefira tipos concretos, `unknown` com refinamento ou
    genéricos justificados.
-   Não duplique tipos de API em vários módulos.
-   Diferencie tipos de transporte (DTOs) de modelos de domínio quando
    suas responsabilidades forem distintas.
-   Modele estados possíveis com unions/enums ou estruturas
    discriminadas quando isso evitar combinações inválidas.
-   Valide dados externos em tempo de execução quando a confiabilidade
    do contrato exigir.

Se o projeto estiver em JavaScript, não migre arquivos ou módulos para
TypeScript sem autorização específica. Preserve a configuração e a
convenção existentes.

------------------------------------------------------------------------

## 3. Arquitetura do front-end orientada a domínio (DDD)

### 3.1. Princípio arquitetural

Organize a aplicação por domínios e capacidades do negócio, e não apenas
por tipos técnicos de arquivo.

O DDD no front-end deve refletir os limites funcionais do sistema e
manter a lógica de cada domínio coesa. Isso não significa reproduzir
integralmente a arquitetura do back-end nem criar entidades,
repositórios e casos de uso artificiais para toda operação.

A estrutura deve ser modular, compreensível e proporcional à
complexidade real do AcolherDigital.

### 3.2. Domínios e limites

Antes de criar ou alterar um módulo:

1.  Identifique a capacidade de negócio atendida.
2.  Identifique as telas e operações pertencentes a essa capacidade.
3.  Identifique os modelos e regras que são próprios do domínio.
4.  Identifique os serviços da API utilizados.
5.  Verifique quais componentes podem ser compartilhados sem acoplar
    domínios diferentes.

Os nomes dos domínios devem seguir a linguagem utilizada nos requisitos
e no projeto. Não crie novos domínios ou subdivisões sem justificativa
funcional.

### 3.3. Estrutura de diretórios de referência

A estrutura abaixo é uma referência, não uma obrigação de criar todos os
diretórios imediatamente. Adapte-a à organização já existente e evite
diretórios vazios ou camadas sem responsabilidade concreta.

``` text
src/
├── app/
│   ├── providers/             # Providers globais e composição da aplicação
│   ├── router/                # Configuração central de rotas
│   └── layouts/               # Layouts gerais e áreas autenticadas
│
├── modules/
│   ├── pacientes/
│   │   ├── components/        # Componentes exclusivos do domínio
│   │   ├── pages/             # Páginas e rotas do domínio
│   │   ├── hooks/             # Hooks específicos
│   │   ├── services/          # Integração com endpoints do domínio
│   │   ├── models/             # Tipos e modelos do domínio
│   │   ├── schemas/            # Validações de entrada, quando necessárias
│   │   └── utils/              # Funções específicas do domínio
│   │
│   ├── agenda/
│   ├── clinica/
│   ├── voluntarios/
│   └── [outros-dominios-aprovados]/
│
├── shared/
│   ├── components/
│   │   ├── ui/                 # Button, Input, Badge, Drawer etc.
│   │   └── feedback/           # Alertas, estados vazios, loading etc.
│   ├── hooks/                  # Hooks realmente compartilhados
│   ├── services/
│   │   ├── http/               # Cliente HTTP e configuração comum
│   │   └── [integracoes]/      # Integrações compartilhadas, se existirem
│   ├── types/                  # Tipos transversais
│   └── utils/                  # Funções puras e genéricas
│
├── assets/                     # Imagens, fontes e recursos estáticos
├── styles/                     # Tokens e estilos globais
└── main.tsx                    # Ponto de entrada
```

A estrutura pode variar conforme a organização real do repositório. Não
mova arquivos existentes apenas para fazer a árvore coincidir com este
exemplo.

### 3.4. Regras de dependência

Adote as seguintes diretrizes:

-   Um domínio pode utilizar recursos de `shared` que sejam genuinamente
    genéricos.
-   `shared` não deve importar componentes, serviços ou regras de um
    domínio específico.
-   Um domínio não deve acessar diretamente os arquivos internos de
    outro domínio.
-   Quando dois domínios precisarem compartilhar uma regra ou
    componente, avalie se ele é realmente transversal ou se a integração
    deve ocorrer por uma interface explícita.
-   `app` deve compor módulos e providers, sem absorver regras de
    negócio.
-   Componentes de interface não devem realizar chamadas HTTP
    diretamente.
-   Evite ciclos de dependência.

### 3.5. Responsabilidades por camada

**Pages**

-   Compor a tela e seus componentes.
-   Coordenar o estado de apresentação da página.
-   Acionar hooks ou operações do domínio.
-   Não concentrar regras complexas de negócio.

**Components**

-   Renderizar partes identificáveis da interface.
-   Receber dados e callbacks por propriedades.
-   Manter comportamento previsível e acessível.
-   Não conhecer detalhes desnecessários da API.

**Hooks**

-   Encapsular lógica de estado e comportamento reutilizável.
-   Coordenar consultas e mutações quando isso fizer sentido.
-   Expor estados claros, como carregamento, sucesso e erro.
-   Não se tornar um local genérico para toda a lógica da aplicação.

**Services**

-   Realizar comunicação com endpoints.
-   Centralizar serialização, parâmetros e tratamento técnico de
    respostas.
-   Não conter lógica de apresentação.
-   Não manipular diretamente componentes ou estados visuais.

**Models e types**

-   Definir contratos e conceitos utilizados pelo domínio.
-   Distinguir DTOs recebidos/enviados à API de modelos internos quando
    necessário.
-   Evitar tipos duplicados e definições excessivamente genéricas.

**Utils**

-   Conter funções puras e reutilizáveis.
-   Não acessar React, DOM, rede ou armazenamento global sem
    justificativa.
-   Manter funções específicas de domínio dentro do próprio domínio.

### 3.6. Quando criar abstrações

Crie uma abstração quando pelo menos uma destas condições existir:

-   A mesma lógica é utilizada em mais de um ponto.
-   Existe uma regra de domínio que precisa ser centralizada.
-   Uma integração externa precisa ser isolada.
-   A complexidade justifica separar responsabilidades.
-   A solução melhora significativamente a testabilidade ou a
    manutenção.

Não crie camadas como `useCase`, `repository`, `adapter`, `factory` ou
`manager` apenas para seguir um modelo arquitetural. Cada camada deve
possuir uma responsabilidade concreta e consumidores reais.

------------------------------------------------------------------------

## 4. Integração com o back-end Java + Spring Boot

### 4.1. Contrato como fonte de verdade

O back-end Spring Boot é a autoridade para regras de negócio,
persistência, autenticação e autorização.

Antes de implementar uma integração:

-   Consulte os endpoints e contratos disponíveis.
-   Verifique métodos HTTP, parâmetros, payloads e respostas.
-   Identifique códigos de sucesso e erro.
-   Verifique paginação, filtros e ordenação.
-   Confirme o formato de datas, horários e identificadores.
-   Não presuma nomes de endpoints ou campos.

Quando houver documentação OpenAPI/Swagger, utilize-a como referência,
respeitando também o comportamento efetivo do serviço.

Se o contrato estiver ausente ou contraditório, não invente uma resposta
de API. Registre a dúvida e solicite a definição necessária.

### 4.2. Cliente HTTP

Centralize a configuração de comunicação em um cliente HTTP
compartilhado.

A implementação deve considerar:

-   URL base configurável por ambiente.
-   Cabeçalhos comuns.
-   Autenticação conforme o mecanismo definido pelo back-end.
-   Tratamento padronizado de respostas e erros.
-   Timeout adequado.
-   Cancelamento de requisições quando aplicável.
-   Serialização e desserialização consistentes.
-   Observabilidade sem exposição de dados sensíveis.

Utilize Axios ou `fetch` conforme a dependência já adotada ou a decisão
técnica do projeto. Não introduza outro cliente HTTP sem justificativa.

### 4.3. Tratamento de erros

Diferencie, quando aplicável:

-   Erros de validação (ex.: HTTP 400 ou 422, conforme contrato).
-   Falta ou expiração de autenticação (401).
-   Falta de autorização (403).
-   Recurso inexistente (404).
-   Conflito de estado (409).
-   Indisponibilidade ou erro interno (5xx).
-   Falha de rede ou timeout.

As mensagens apresentadas ao usuário devem ser claras, respeitosas e
úteis, sem expor stack traces, detalhes internos do servidor ou
informações sensíveis.

Não transforme todo erro em uma mensagem genérica de sucesso ou em uma
lista vazia.

### 4.4. Autenticação e autorização

-   O front-end pode ocultar ou desabilitar ações conforme as permissões
    conhecidas, melhorando a experiência.
-   A autorização efetiva deve ser sempre validada pelo back-end.
-   Proteção de rotas e componentes no React é uma camada de
    experiência, não uma barreira de segurança.
-   Não confie em perfil, role, claim ou permissão armazenada apenas no
    cliente.
-   Não permita que a troca de perfil em ambiente de desenvolvimento
    seja confundida com autorização real.
-   Não armazene senhas, tokens sensíveis ou dados clínicos
    desnecessários em `localStorage`.
-   Siga o mecanismo de autenticação definido pela API; não presuma JWT
    ou armazenamento de token sem verificar a arquitetura.

### 4.5. Dados e consistência

-   Não simule persistência real com `localStorage` quando a
    funcionalidade depender do back-end.
-   Dados mockados devem ser claramente identificados e isolados.
-   Não misture dados fictícios com dados reais.
-   Após mutações, atualize a interface de acordo com a estratégia de
    consistência adotada.
-   Evite requisições duplicadas e atualizações fora de ordem.
-   Considere estados de carregamento, vazio, erro, sucesso e
    atualização.

### 4.6. Datas, horários e fuso

Datas e horários devem respeitar o contrato da API e o contexto local da
aplicação.

-   Não converta datas sem conhecer se representam data civil, horário
    local ou instante UTC.
-   Evite deslocamentos de dia causados por conversões indevidas.
-   Padronize formatação em utilitários.
-   Utilize `tabular-nums` em horários, datas e contadores quando
    previsto pelo Design System.
-   Considere explicitamente o fuso horário quando a operação envolver
    agenda e atendimentos.

------------------------------------------------------------------------

## 5. Design System e consistência visual

O arquivo `DESIGN_v3.md` é a referência visual oficial do projeto,
respeitando sua versão vigente.

Antes de criar ou alterar qualquer tela ou componente:

1.  Consulte os tokens de cor, tipografia, espaçamento, bordas e
    elevação.
2.  Verifique os padrões de componentes existentes.
3.  Consulte as diretrizes de Light Mode e Dark Mode.
4.  Respeite os estados interativos e semânticos documentados.
5.  Reutilize os componentes existentes quando forem adequados.

### 5.1. Não criar estilos concorrentes

-   Não invente cores fora dos tokens sem justificativa.
-   Não introduza fontes alternativas sem aprovação.
-   Não crie escalas paralelas de espaçamento.
-   Não varie arbitrariamente raios, sombras e alturas.
-   Não aplique estilos inline quando uma classe ou token existente
    resolver o problema.
-   Não replique componentes compartilhados com pequenas diferenças
    visuais sem necessidade.

Se o Design System não contemplar determinado caso, proponha a extensão
de forma consistente e documente a decisão.

### 5.2. Componentes compartilhados

Componentes como Button, Input, Select, Badge, Card, Drawer, Tabs, Alert
e Tooltip devem possuir comportamento consistente.

Quando aplicável, documente ou implemente:

-   Variantes.
-   Tamanhos.
-   Estados.
-   Propriedades acessíveis.
-   Comportamento responsivo.
-   Compatibilidade com Light e Dark Mode.

Não construa componentes genéricos complexos quando um componente
simples e específico atender melhor ao caso.

### 5.3. Identidade clínica

O visual deve transmitir:

-   Acolhimento.
-   Confiança.
-   Serenidade.
-   Clareza.
-   Profissionalismo.
-   Discrição.

Evite interfaces excessivamente coloridas, densas, competitivas ou com
aparência de painel financeiro/administrativo genérico.

A interface deve favorecer concentração, leitura e execução segura das
tarefas clínicas.

------------------------------------------------------------------------

## 6. UX e heurísticas de Nielsen

As dez heurísticas de usabilidade de Jakob Nielsen devem ser
consideradas durante a concepção, implementação e revisão de todas as
telas.

Não basta citar as heurísticas na documentação: o agente deve aplicá-las
às decisões concretas de interface.

### 6.1. Visibilidade do estado do sistema

O usuário deve compreender o que está acontecendo.

-   Apresente indicadores de carregamento quando necessário.
-   Mostre confirmação após operações concluídas.
-   Informe quando uma ação estiver em processamento.
-   Diferencie estados pendentes, concluídos, cancelados e com erro,
    conforme as regras do domínio.
-   Não deixe o usuário sem feedback após uma interação.
-   Evite indicadores de carregamento sem explicação em operações
    demoradas.

### 6.2. Correspondência entre o sistema e o mundo real

Utilize linguagem compreensível para os usuários da área clínica.

-   Prefira termos adotados nos processos reais do CACS.
-   Evite jargões técnicos desnecessários na interface.
-   Organize informações conforme o fluxo de trabalho dos profissionais.
-   Utilize formatos familiares para datas, horários, documentos e
    informações assistenciais.
-   Não substitua terminologias clínicas aprovadas por nomes genéricos
    inventados.

### 6.3. Controle e liberdade do usuário

O usuário deve conseguir corrigir ações e sair de situações indesejadas.

-   Disponibilize cancelar e voltar quando aplicável.
-   Permita fechar Drawers e outros painéis sem perda inesperada de
    dados.
-   Solicite confirmação antes de ações destrutivas ou irreversíveis.
-   Preserve dados digitados em caso de erro recuperável.
-   Evite fluxos que prendam o usuário em uma etapa sem saída.

### 6.4. Consistência e padrões

-   Mantenha posição e comportamento consistentes para ações
    equivalentes.
-   Utilize os mesmos padrões de botões, formulários, mensagens e
    navegação.
-   Não altere o significado de cores e ícones entre telas.
-   Preserve a nomenclatura dos módulos.
-   Siga o Design System em todos os domínios.

### 6.5. Prevenção de erros

Prevenir erros é preferível a apenas apresentar mensagens depois que
eles acontecem.

-   Valide campos antes do envio.
-   Indique campos obrigatórios.
-   Utilize máscaras quando forem úteis e compatíveis com o formato
    aceito.
-   Desabilite ações enquanto uma operação incompatível estiver em
    andamento.
-   Peça confirmação para exclusões e operações sensíveis.
-   Não permita estados impossíveis quando puderem ser evitados pela
    interface.
-   Apresente restrições e instruções antes da ação, não somente depois
    da falha.

A validação visual não substitui a validação do back-end.

### 6.6. Reconhecimento em vez de memorização

-   Exiba opções e informações relevantes no contexto da tarefa.
-   Evite exigir que o usuário memorize códigos ou identificadores.
-   Utilize rótulos claros e persistentes nos campos.
-   Mantenha ações frequentes visíveis.
-   Utilize valores anteriores ou padrões somente quando forem seguros e
    coerentes com os requisitos.
-   Preserve contexto entre lista, detalhe e edição.

### 6.7. Flexibilidade e eficiência de uso

-   Reduza etapas desnecessárias.
-   Facilite tarefas recorrentes.
-   Utilize filtros e busca quando o volume de dados justificar.
-   Ofereça atalhos apenas quando agregarem valor e não prejudicarem a
    acessibilidade.
-   Não sacrifique clareza em nome de velocidade.
-   Não crie automações que alterem informações clínicas sem confirmação
    adequada.

### 6.8. Estética e design minimalista

-   Priorize hierarquia visual.
-   Evite excesso de informações simultâneas.
-   Agrupe conteúdos relacionados.
-   Utilize espaços em branco para separar áreas.
-   Destaque somente ações e informações relevantes.
-   Evite excesso de badges, cores, bordas, ícones e elementos
    decorativos.
-   Mantenha densidade visual adequada ao trabalho clínico.

Minimalismo não significa esconder informações necessárias para uma
decisão segura.

### 6.9. Auxílio no reconhecimento, diagnóstico e recuperação de erros

As mensagens de erro devem explicar:

1.  O que aconteceu.
2.  Qual informação ou operação foi afetada.
3.  O que o usuário pode fazer para resolver.
4.  Se os dados digitados foram preservados.

Não apresente códigos técnicos sem contextualização.

Evite mensagens vagas como "Algo deu errado" quando houver uma
explicação segura e útil disponível.

### 6.10. Ajuda e documentação

-   Disponibilize instruções contextuais quando uma tarefa não for
    autoexplicativa.
-   Utilize textos de apoio objetivos.
-   Explique campos e operações complexas.
-   Não sobrecarregue a interface com instruções permanentes.
-   Quando houver documentação oficial, direcione o usuário para a
    referência adequada.

------------------------------------------------------------------------

## 7. UX específico para aplicações clínicas

O AcolherDigital é utilizado em um contexto assistencial. Portanto,
decisões de UX devem considerar a sensibilidade das informações e a
necessidade de reduzir erros operacionais.

### 7.1. Hierarquia da informação

-   Priorize informações necessárias para a tarefa atual.
-   Separe informações cadastrais, administrativas e clínicas.
-   Não misture dados de naturezas diferentes sem uma justificativa de
    fluxo.
-   Evite tabelas com excesso de colunas.
-   Utilize agrupamentos, seções e títulos objetivos.
-   Destaque alertas relevantes sem transformar toda a tela em uma área
    de alerta.

### 7.2. Segurança e sigilo visual

-   Exiba somente as informações necessárias ao contexto e à permissão
    do usuário.
-   Evite mostrar dados pessoais ou clínicos em notificações, títulos de
    navegador ou áreas de exposição desnecessária.
-   Não inclua dados sensíveis em logs do navegador.
-   Não utilize informações clínicas reais em screenshots, exemplos,
    fixtures ou dados mockados.
-   Utilize dados fictícios claramente identificados nos ambientes de
    desenvolvimento.
-   Considere o risco de exposição em telas compartilhadas e ambientes
    de atendimento.

### 7.3. Formulários clínicos

Formulários devem ser claros, previsíveis e organizados.

-   Agrupe campos por finalidade.
-   Utilize labels persistentes.
-   Explique campos complexos.
-   Diferencie campos obrigatórios e opcionais.
-   Apresente validação próxima ao campo correspondente.
-   Preserve o conteúdo em erros recuperáveis.
-   Evite limpar formulários automaticamente.
-   Solicite confirmação antes de descartar alterações não salvas.
-   Não transforme informações clínicas em campos obrigatórios sem
    respaldo nos requisitos.

### 7.4. Listagens e filas operacionais

-   Priorize informações relevantes para identificar e executar a
    próxima ação.
-   Utilize filtros com nomes compreensíveis.
-   Apresente estados vazios com orientação útil.
-   Permita identificar claramente carregamento, ausência de resultados
    e falhas.
-   Evite ações destrutivas diretamente em linhas de tabelas sem
    confirmação.
-   Não dependa exclusivamente de cores para identificar estados.

### 7.5. Registro e evolução clínica

Para telas que envolvam registros clínicos:

-   Preserve a integridade dos dados digitados.
-   Deixe claro quando um registro ainda não foi salvo.
-   Diferencie rascunho, salvamento, conclusão e falha conforme os
    requisitos.
-   Não simule salvamento concluído antes da confirmação da API.
-   Não permita alterações silenciosas em registros já finalizados.
-   Respeite as regras de sequência, edição e encerramento definidas
    pelo domínio e pelo back-end.
-   Não invente regras clínicas ou condutas assistenciais.

A interface deve facilitar a execução correta do processo, sem tomar
decisões clínicas pelo profissional.

### 7.6. Acessibilidade e ergonomia

-   Utilize contraste adequado.
-   Mantenha foco visível e ordem de navegação lógica.
-   Associe labels e mensagens aos campos.
-   Permita operação por teclado.
-   Utilize alvos interativos com dimensões adequadas.
-   Não dependa exclusivamente de cor, posição ou ícone para transmitir
    significado.
-   Utilize linguagem clara e respeitosa.
-   Considere sessões prolongadas de uso e fadiga visual.

------------------------------------------------------------------------

## 8. Componentes, formulários e interações

### 8.1. Componentes controlados

Utilize componentes controlados quando o estado do formulário precisar
ser coordenado, validado ou preservado.

Evite duplicar o mesmo estado em componentes diferentes sem necessidade.

### 8.2. Validação

-   Mantenha regras de validação reutilizáveis quando forem
    compartilhadas.
-   Diferencie validação de formato, obrigatoriedade e regra de negócio.
-   A validação do front-end melhora a experiência, mas o back-end
    continua sendo a autoridade.
-   Apresente mensagens próximas ao campo.
-   Não dependa apenas de mensagens globais para erros específicos.

### 8.3. Drawers, modais e painéis

Siga os padrões definidos no `DESIGN_v3.md`.

Ao utilizar um Drawer:

-   Preserve o contexto da tela de origem.
-   Defina claramente título e finalidade.
-   Organize o conteúdo em seções lógicas.
-   Mantenha ações principais e secundárias identificáveis.
-   Permita fechamento por teclado quando apropriado.
-   Gerencie foco e retorno do foco ao elemento de origem.
-   Evite Drawers excessivamente longos ou com excesso de campos.
-   Não utilize Drawer para substituir uma navegação completa quando
    isso prejudicar a compreensão.

A decisão entre Drawer, modal e página deve considerar a complexidade da
tarefa e o contexto de navegação.

### 8.4. Feedback das ações

Toda operação relevante deve possuir feedback adequado.

Considere estados como:

-   Idle.
-   Loading.
-   Success.
-   Error.
-   Disabled.

Não apresente sucesso antes da confirmação da operação correspondente.

Evite notificações excessivas ou mensagens que desapareçam antes de
poderem ser lidas.

------------------------------------------------------------------------

## 9. Responsividade e compatibilidade

O front-end deve funcionar de forma consistente nos tamanhos de tela
suportados pelo projeto.

-   Utilize layouts fluidos.
-   Evite larguras fixas desnecessárias.
-   Preserve hierarquia e legibilidade em telas menores.
-   Evite rolagem horizontal sem necessidade.
-   Adapte tabelas e formulários sem ocultar informações essenciais.
-   Não reduza excessivamente os alvos interativos.
-   Teste menus, Drawers, navegação e formulários em diferentes
    larguras.

Não presuma que todas as telas serão utilizadas exclusivamente em
desktop. Siga os dispositivos e breakpoints definidos nos requisitos e
no Design System.

------------------------------------------------------------------------

## 10. Segurança, privacidade e LGPD

O contexto clínico exige atenção especial à confidencialidade e ao
tratamento de dados pessoais.

-   Aplique o princípio do menor privilégio na apresentação das
    informações.
-   Não exponha dados clínicos em logs, mensagens de erro ou URLs.
-   Não armazene dados sensíveis em `localStorage` ou `sessionStorage`
    sem requisito e avaliação de segurança explícitos.
-   Não inclua credenciais ou segredos em código, variáveis versionadas
    ou arquivos públicos do Vite.
-   Não considere a ocultação de botões como controle de acesso
    suficiente.
-   Não implemente permissões divergentes da matriz aprovada.
-   Não utilize dados reais de pacientes em ambientes de teste.
-   Evite enviar informações sensíveis a ferramentas de analytics ou
    monitoramento sem aprovação.
-   Não presuma que o front-end, isoladamente, garante conformidade com
    a LGPD.

Qualquer decisão que envolva armazenamento, exposição, exportação ou
compartilhamento de dados clínicos deve respeitar os requisitos de
segurança e as definições do projeto.

------------------------------------------------------------------------

## 11. Desempenho e manutenção

-   Utilize divisão de código por rota ou módulo quando houver
    benefício.
-   Evite renderizações desnecessárias.
-   Não utilize `useMemo` e `useCallback` indiscriminadamente.
-   Otimize imagens e recursos estáticos.
-   Carregue dados conforme a necessidade da tela.
-   Evite requisições duplicadas.
-   Cancele requisições obsoletas quando aplicável.
-   Utilize paginação ou estratégias equivalentes para grandes volumes
    de dados, conforme o contrato da API.
-   Evite dependências pesadas para tarefas simples.
-   Mantenha as dependências atualizadas de forma controlada,
    respeitando a compatibilidade do projeto.

Não comprometa legibilidade ou arquitetura em busca de otimizações
prematuras.

------------------------------------------------------------------------

## 12. Testes e critérios de qualidade

Implemente testes proporcionais ao risco e à complexidade da
funcionalidade.

### 12.1. Testes unitários

Priorize:

-   Funções utilitárias.
-   Regras de domínio.
-   Validadores.
-   Mapeadores de DTO.
-   Hooks com lógica relevante.

### 12.2. Testes de componentes

Verifique:

-   Renderização.
-   Interações.
-   Estados de carregamento.
-   Estados vazios.
-   Mensagens de erro.
-   Acessibilidade básica.
-   Comportamento de formulários.

### 12.3. Testes de integração

Quando aplicável, valide:

-   Comunicação com serviços.
-   Tratamento de respostas da API.
-   Fluxos de autenticação.
-   Controle de permissões na interface.
-   Atualização de dados após mutações.
-   Navegação entre módulos.

### 12.4. Testes de UX

Antes de concluir uma tela, verifique:

-   O objetivo da tela está evidente?
-   A hierarquia visual está clara?
-   O usuário identifica a próxima ação?
-   Os estados do sistema estão visíveis?
-   Existem mensagens claras para erros?
-   O usuário consegue cancelar ou corrigir ações?
-   A tela evita erros previsíveis?
-   Os termos são compreensíveis para o público clínico?
-   Existe excesso de informação ou ruído visual?
-   O comportamento é consistente com telas equivalentes?

### 12.5. Validação técnica

Execute, conforme os scripts disponíveis no projeto:

-   Lint.
-   Type checking.
-   Testes automatizados.
-   Build de produção.

Não invente comandos. Consulte o `package.json` e a configuração real do
repositório.

Informe qualquer validação que não tenha sido executada e o motivo.

------------------------------------------------------------------------

## 13. Fluxo obrigatório de trabalho do agente

Para cada nova funcionalidade ou alteração, siga este fluxo:

**Etapa 1 --- Inspeção**

-   Leia os arquivos envolvidos.
-   Consulte requisitos e documentos de referência.
-   Identifique o domínio responsável.
-   Verifique componentes e serviços existentes.

**Etapa 2 --- Planejamento**

-   Defina quais módulos serão afetados.
-   Identifique contratos da API.
-   Identifique estados de interface.
-   Considere as heurísticas de Nielsen.
-   Verifique impactos de acessibilidade e privacidade.

**Etapa 3 --- Implementação**

-   Respeite os limites dos domínios.
-   Aplique SOLID e Clean Code de forma pragmática.
-   Reutilize componentes existentes.
-   Mantenha a integração com a API isolada.
-   Siga o Design System.

**Etapa 4 --- Validação**

-   Verifique o fluxo principal.
-   Verifique estados alternativos.
-   Verifique erros e recuperação.
-   Verifique responsividade.
-   Verifique acessibilidade.
-   Execute testes e build disponíveis.

**Etapa 5 --- Entrega**

Apresente um resumo com:

1.  O que foi implementado.
2.  Quais arquivos foram criados ou alterados.
3.  Quais decisões arquiteturais foram tomadas.
4.  Quais endpoints ou contratos foram utilizados.
5.  Quais testes e validações foram executados.
6.  Quais pendências ou limitações permanecem.

------------------------------------------------------------------------

## 14. Condutas proibidas

O agente não deve:

-   Inventar requisitos funcionais ou regras clínicas.
-   Criar endpoints sem consultar o contrato do back-end.
-   Tratar autorização no front-end como segurança efetiva.
-   Colocar regras de negócio complexas dentro de componentes visuais.
-   Criar abstrações sem necessidade concreta.
-   Duplicar tokens ou componentes existentes.
-   Introduzir bibliotecas sem avaliar a necessidade.
-   Utilizar dados reais de pacientes em exemplos ou testes.
-   Expor informações sensíveis em logs ou mensagens.
-   Apresentar sucesso antes da confirmação da API.
-   Apagar ou substituir funcionalidades existentes sem autorização.
-   Modificar o Design System de maneira incompatível com sua
    documentação.
-   Considerar uma tela concluída sem avaliar as heurísticas de Nielsen.
-   Criar interfaces visualmente atraentes que prejudiquem clareza,
    acessibilidade ou segurança operacional.

------------------------------------------------------------------------

## 15. Princípio final

O desenvolvimento do AcolherDigital deve equilibrar três dimensões:

1.  **Engenharia:** código modular, sustentável, testável e alinhado a
    SOLID, Clean Code e DDD.
2.  **Experiência:** interfaces claras, consistentes, acessíveis e
    orientadas às necessidades dos profissionais da área clínica.
3.  **Confiabilidade:** integração correta com o back-end Spring Boot,
    respeito às regras de negócio, proteção de dados e feedback honesto
    ao usuário.

Toda decisão técnica ou visual deve contribuir para uma aplicação
simples de compreender, segura de operar e sustentável de evoluir.

**Regra central:** não implemente apenas uma tela que funcione.
Implemente uma experiência coerente com o domínio, com os requisitos do
AcolherDigital e com o Design System oficial do CACS.
