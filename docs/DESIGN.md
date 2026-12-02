# Design System — AcolherDigital

**Complexo Assistencial Cairbar Schutel (CACS)**  
**Versão:** 3.1  
**Idioma:** pt-BR  
**Escopo:** identidade visual, fundamentos, temas claro e escuro, componentes, padrões de interação, experiência clínica, acessibilidade WCAG 2.2 AA, privacidade visual e diretrizes de implementação.

> Documento de referência para desenvolvimento e evolução das interfaces digitais do AcolherDigital. A interface deve combinar a identidade institucional do CACS com uma experiência clínica acolhedora, clara, previsível, acessível e segura nos temas claro e escuro.

---

## Histórico de versões

### Versão 3.1 (atual)

A versão 3.1 audita, refina e consolida integralmente as especificações de **Dark Mode** e acessibilidade cromática da versão 3.0, sem alterar regras clínicas ou funcionais:

- **Auditoria da paleta escura:** validação dos degraus de superfície em ardósia (`#0B131E` → `#131F2E` → `#1A293B` → `#223449`), preservação da identidade institucional do dourado `#F2B705` (substituindo `#FACC15`) e remoção da sobrescrita conflituosa de `color.brand.navy` no tema escuro.
- **Refinamento de contraste (WCAG 2.2 AA):** correção na origem dos tokens de borda de controle (`color.border.strong` ajustado para `#78889A` no Light Mode e `#698099` no Dark Mode) para atingir `>= 3:1` em componentes interativos (SC 1.4.11), com matriz de contraste calculada programaticamente para Light Mode e Dark Mode.
- **Consolidação dos tokens semânticos e interativos:** inclusão de tokens independentes de ícone (`-icon`), texto sobre marca/dourado (`--color-text-on-brand`, `--color-text-on-gold`), estados `active` e `disabled`, ações destrutivas sólidas, `backdrop`, `tooltip`, `skeleton` e sombras adaptadas ao tema escuro.
- **Preferência de tema e controle do usuário:** definição das opções **Claro**, **Escuro** e **Sistema** (padrão), localização exclusiva em `Meu Perfil → Preferências de Interface` e proibição de controles flutuantes ou ícones na Sidebar.
- **Implementação técnica, persistência e preservação de estado:** especificação da chave `acolherdigital.theme-preference` em `localStorage`, alternância da classe `.dark` em `document.documentElement`, inicialização sem flash visual (FOUC), monitoramento de `prefers-color-scheme`, transições discretas com `prefers-reduced-motion` e garantia de preservação integral dos estados da aplicação sem reload ou remontagem.
- **Cobertura completa de componentes e critérios de validação:** especificação Light/Dark para todos os 15 componentes fundamentais e atualização do bloco CSS de referência.

### Versão 3.0

A versão 3.0 evoluiu a versão 2.1 a partir dos seguintes objetivos:

- Manter a identidade institucional e reduzir o uso decorativo das cores da marca.
- Tratar a regra 60-30-10 apenas como referência de composição, não como proporção obrigatória por tela.
- Separar prioridade clínica, situação do atendimento, documentação e estados técnicos.
- Completar os estados dos componentes e os temas claro e escuro.
- Melhorar legibilidade, responsividade, navegação por teclado e suporte a tecnologias assistivas.
- Definir quando usar elementos inline, drawers ou páginas dedicadas.
- Incluir padrões de interface próprios do contexto clínico sem criar regras assistenciais ou fluxos de negócio.
- Tornar a privacidade visual uma preocupação contínua da experiência.

## 1. Filosofia e princípios de experiência

O AcolherDigital é uma aplicação de apoio às atividades institucionais e clínicas do CACS. Sua interface deve permitir que os profissionais encontrem, compreendam e registrem informações com segurança, sem acrescentar ruído visual ou exigir esforço desnecessário.

### 1.1 Princípios obrigatórios

1. **Acolhimento sem infantilização:** utilizar uma linguagem visual serena, respeitosa e profissional. Evitar ilustrações, cores ou elementos decorativos que banalizem o contexto clínico.
2. **Clareza antes da decoração:** cada destaque visual deve cumprir uma função. Não utilizar cor, sombra, borda ou animação apenas para preencher espaço.
3. **Legibilidade para uso prolongado:** priorizar contraste, tamanhos confortáveis, espaçamento consistente e leitura de textos extensos.
4. **Previsibilidade operacional:** componentes equivalentes devem apresentar aparência e comportamento equivalentes em todos os módulos.
5. **Prevenção de erros:** comunicar consequências antes de ações relevantes, identificar estados de salvamento e evitar perda acidental de informações.
6. **Privacidade por padrão:** apresentar apenas os dados necessários ao contexto e ao perfil autorizado. A interface não deve expor informações clínicas em elementos ou notificações desnecessárias.
7. **Acessibilidade incorporada:** teclado, leitores de tela, ampliação, contraste e redução de movimento devem ser considerados desde a construção dos componentes.
8. **Responsividade funcional:** adaptar a composição sem ocultar ações essenciais ou prejudicar a leitura.
9. **Consistência institucional:** preservar a identidade visual do Complexo Assistencial Cairbar Schutel.

### 1.2 Direção estética

A direção visual recomendada é **minimalismo clínico contemporâneo**:

- Superfícies predominantemente neutras e claras no tema padrão.
- Azul institucional aplicado principalmente à navegação, às ações e aos elementos de identidade.
- Dourado reservado a destaques institucionais pontuais.
- Cores semânticas próprias para estados do sistema e informações operacionais.
- Bordas discretas, sombras moderadas e raios consistentes.
- Tipografia legível e hierarquia visual explícita.
- Densidade de informação ajustada à tarefa, e não maximizada indiscriminadamente.

O aspecto premium deve resultar da consistência, do cuidado com os detalhes, da clareza e da confiabilidade — não do excesso de efeitos visuais.

---

## 2. Identidade institucional e marca

- **Instituição:** Complexo Assistencial Cairbar Schutel (CACS).
- **Sistema:** AcolherDigital.
- **Símbolo oficial:** mão acolhedora em azul institucional (`#1976B2` / `#122538`) amparando a estrela dourada (`#F2B705`).

### 2.1 Aplicação da marca

- **Sidebar — cabeçalho:** utilizar o símbolo oficial acompanhado de “AcolherDigital” e de uma identificação institucional discreta, como “CACS • Cairbar Schutel”.
- **Sidebar — rodapé:** apresentar avatar ou iniciais, nome do usuário e perfil operacional ativo, respeitando o espaço disponível e as regras de privacidade.
- **Login:** apresentar a assinatura institucional completa em composição clara e sem elementos concorrentes.
- **Ícone reduzido:** quando o espaço for limitado, utilizar somente o símbolo oficial, preservando suas proporções.

### 2.2 Regras de uso

- Preservar proporções, área de respiro e integridade gráfica do símbolo oficial.
- Não aplicar filtros que alterem as cores originais nem inverter o símbolo automaticamente no tema escuro.
- Garantir legibilidade e contraste do símbolo em fundos claros (`#FFFFFF` / `#F4F7FA`) e escuros (`#131F2E` / `#0B131E`).
- Preservar o azul-marinho `#122538` exclusivamente como referência institucional e para combinações compatíveis com fundos claros; **nunca utilizá-lo como cor de texto sobre superfícies escuras** (onde o contraste cai para `1,07:1` sobre `#131F2E`).
- Não recriar ou modificar o símbolo oficial por meio de CSS, filtros ou deformações.

### 2.3 Separação obrigatória entre cores institucionais e semânticas

O dourado `#F2B705` pertence exclusivamente à identidade visual do CACS. Não atribuir automaticamente ao dourado significado de prioridade clínica, erro, pendência ou alerta:

| Categoria | Significado | Regra de uso |
|---|---|---|
| Dourado institucional (`#F2B705`) | Identidade e destaque pontual da marca CACS | Símbolo oficial e destaques institucionais não críticos; nunca como CTA operacional recorrente ou indicador de alerta |
| Atenção semântica (`warning`) | Pendências e situações que demandam atenção | Utilizar exclusivamente os tokens `--color-warning-*` |
| Prioridade clínica | Classificação assistencial definida pelos requisitos | Aplicar apenas mapeamento validado pela coordenação clínica, sempre com rótulo textual explícito |
| Erro (`danger`) | Problemas de validação ou falha operacional | Utilizar exclusivamente os tokens `--color-danger-*` |
| Sucesso (`success`) | Confirmações e operações concluídas | Utilizar exclusivamente os tokens `--color-success-*` |

---

## 3. Fundamentos e design tokens

Os tokens são a fonte central de valores visuais. Componentes não devem declarar cores, raios, sombras ou espaçamentos arbitrários quando existir um token adequado.

### 3.1 Estratégia de cores

A regra 60-30-10 permanece apenas como **referência de equilíbrio estético**, e **não como proporção matemática obrigatória** — tanto no Light Mode quanto no Dark Mode. A presença de cada cor é determinada pela finalidade do componente e pela hierarquia visual da tela.

A organização cromática segue uma hierarquia funcional em três camadas:

- **Superfícies neutras:** estruturam o fundo principal, cards, drawers, containers, campos de formulário e áreas de conteúdo, garantindo conforto visual em uso clínico prolongado.
- **Cores institucionais:** azul institucional para identidade, navegação, links e elementos interativos (com variante adaptada no tema escuro para preservar contraste) e dourado institucional `#F2B705` para destaques pontuais da marca.
- **Cores semânticas:** comunicam sucesso, atenção, erro, informação e neutralidade de maneira independente da paleta institucional, com combinações próprias e dessaturadas em cada tema.

Não utilizar uma cor semântica para comunicar significados diferentes dentro do mesmo contexto. A cor nunca deve ser o único meio de transmitir uma informação.

### 3.2 Tokens de cor — tema claro

| Token | CSS | Valor | Uso |
|---|---|---|---|
| `color.surface.canvas` | `--color-surface-canvas` | `#F4F7FA` | Fundo geral da aplicação |
| `color.surface.primary` | `--color-surface-primary` | `#FFFFFF` | Cards, formulários, tabelas, sidebar e drawers |
| `color.surface.secondary` | `--color-surface-secondary` | `#F8FAFC` | Superfícies secundárias, cabeçalhos de tabela e áreas internas |
| `color.surface.tertiary` | `--color-surface-tertiary` | `#EEF2F6` | Áreas agrupadas e hover discreto em controles neutros |
| `color.surface.disabled` | `--color-surface-disabled` | `#F1F5F9` | Fundo de controles e campos desabilitados |
| `color.border.default` | `--color-border-default` | `#D8E1EA` | Bordas estruturais sutis de cards, divisores e linhas de tabela |
| `color.border.strong` | `--color-border-strong` | `#78889A` | Bordas de controles interativos (inputs, selects, checkboxes, radios e botões secundários) — ajustado de `#AAB8C7` para atender WCAG 2.2 AA (`>= 3:1`) |
| `color.text.primary` | `--color-text-primary` | `#122538` | Títulos e conteúdo prioritário |
| `color.text.secondary` | `--color-text-secondary` | `#334155` | Texto de leitura e labels |
| `color.text.muted` | `--color-text-muted` | `#526274` | Metadados, placeholders e textos auxiliares (`>= 4,5:1` sobre todas as superfícies claras) |
| `color.text.disabled` | `--color-text-disabled` | `#64748B` | Rótulos e valores em estado desabilitado (redução de ênfase comunicada também por `disabled`/cursor) |
| `color.text.onBrand` | `--color-text-on-brand` | `#FFFFFF` | Texto e ícones sobre `color.brand.blue.interactive`, `hover` e `active` |
| `color.text.onGold` | `--color-text-on-gold` | `#122538` | Texto e ícones sobre `color.brand.gold` (`8,57:1`) |
| `color.brand.blue` | `--color-brand-blue` | `#1976B2` | Identidade CACS, ícones ilustrativos e elementos gráficos de marca |
| `color.brand.blue.interactive` | `--color-brand-blue-interactive` | `#145E8F` | Links, texto interativo, abas ativas e botões primários |
| `color.brand.blue.hover` | `--color-brand-blue-hover` | `#104B73` | Hover de ações primárias e links |
| `color.brand.blue.active` | `--color-brand-blue-active` | `#0C3B5C` | Estado pressionado (`active`) de ações primárias |
| `color.brand.blue.soft` | `--color-brand-blue-soft` | `#EAF3F9` | Seleção de linha, item ativo da Sidebar e realce discreto |
| `color.brand.navy` | `--color-brand-navy` | `#122538` | Constante de identidade institucional (uso restrito a marca e fundos claros) |
| `color.brand.gold` | `--color-brand-gold` | `#F2B705` | Detalhes institucionais da marca e destaque pontual não crítico |
| `color.brand.gold.soft` | `--color-brand-gold-soft` | `#FEF9C3` | Superfície institucional dourada suave; nunca representa alerta clínico |
| `color.focus.ring` | `--color-focus-ring` | `#145E8F` | Anel de foco visível (`:focus-visible`) sobre superfícies claras |
| `color.overlay.backdrop` | `--color-overlay-backdrop` | `rgba(18, 37, 56, 0.45)` | Backdrop de drawers e diálogos modais |
| `color.tooltip.bg` | `--color-tooltip-bg` | `#122538` | Fundo de tooltips |
| `color.tooltip.fg` | `--color-tooltip-fg` | `#FFFFFF` | Texto de tooltips (`15,58:1`) |
| `color.tooltip.border` | `--color-tooltip-border` | `#122538` | Borda de tooltips |
| `color.skeleton.base` | `--color-skeleton-base` | `#E2E8F0` | Superfície base de placeholders de carregamento |
| `color.skeleton.highlight` | `--color-skeleton-highlight` | `#F1F5F9` | Pulso discreto de skeleton |

**Regra para ações primárias:** em tema claro, utilizar `color.brand.blue.interactive` (`#145E8F`) com `color.text.onBrand` (`#FFFFFF`, `6,94:1`). O azul institucional original `#1976B2` permanece restrito a elementos de marca e ícones — sobre `#F1F5F9` ele atinge apenas `4,48:1`, reprovando para texto pequeno.

**Regra para dourado:** quando houver texto sobre `#F2B705`, utilizar `color.text.onGold` (`#122538`, `8,57:1`). Nunca utilizar texto branco sobre fundo dourado (`1,82:1`).

### 3.3 Cores semânticas — tema claro

Os estados abaixo são semânticas de interface. Cada estado possui tokens independentes para fundo (`bg`), texto (`fg`), borda (`border`) e ícone (`icon`). A aplicação a um status específico depende do significado real desse status no produto.

| Domínio semântico | Fundo (`-bg`) | Texto (`-fg`) | Borda (`-border`) | Ícone (`-icon`) | Uso geral |
|---|---|---|---|---|---|
| `danger` | `#FEF2F2` | `#991B1B` | `#FECACA` | `#B91C1C` | Erros, falhas e situações que exigem atenção imediata |
| `warning` | `#FFFBEB` | `#713F12` | `#FDE68A` | `#B45309` | Atenção, pendências e avisos não críticos |
| `info` | `#EFF6FF` | `#1E40AF` | `#BFDBFE` | `#1D4ED8` | Informações e estados em acompanhamento |
| `success` | `#ECFDF5` | `#065F46` | `#A7F3D0` | `#047857` | Confirmações e operações concluídas |
| `neutral` | `#F1F5F9` | `#334155` | `#CBD5E1` | `#475569` | Estados neutros, rascunhos e situações sem alerta |

**Ações destrutivas e bordas de validação (tema claro):**

- Botão destrutivo sólido: `--color-danger-solid-bg: #B91C1C`, `--color-danger-solid-hover: #991B1B`, `--color-danger-solid-fg: #FFFFFF` (`6,47:1` / `8,31:1`).
- Borda de campo em erro: `--color-border-error: #DC2626` (`4,83:1` sobre `#FFFFFF`).
- Borda de campo validado com sucesso: `--color-border-success: #059669` (`3,77:1` sobre `#FFFFFF`).

A nomenclatura semântica acima não determina prioridade assistencial. Não atribuir automaticamente “crítico”, “alto”, “médio” ou “baixo” a uma cor sem validação dos responsáveis clínicos e sem correspondência com as regras funcionais do sistema.

### 3.4 Separação dos domínios de status

Não agrupar conceitos diferentes apenas porque parecem visualmente semelhantes. Os componentes e as telas devem preservar a distinção entre:

| Domínio | Exemplos de natureza | Regra de representação |
|---|---|---|
| Prioridade clínica | Níveis definidos pelo protocolo institucional | Utilizar mapeamento aprovado pela coordenação clínica; manter rótulo textual explícito |
| Atendimento e agenda | Agendado, em andamento, concluído ou cancelado, quando existentes no produto | Comunicar a situação do compromisso/atendimento, sem inferir gravidade clínica |
| Documentação | Pendente, em análise, aprovada ou recusada, quando existentes | Comunicar o ciclo do documento |
| Sistema | Erro, alerta, informação ou sucesso | Comunicar o resultado técnico ou operacional |
| Persistência de dados | Rascunho, salvando, salvo, falha ao salvar ou alterações não salvas | Comunicar claramente se os dados foram ou não persistidos |
| Acesso | Sem permissão, somente leitura, sessão expirada ou acesso autorizado, quando aplicável | Comunicar a condição de acesso sem revelar dados protegidos |

Os exemplos não criam novos estados de negócio. A implementação deve utilizar somente estados previstos nos requisitos e nas regras existentes do AcolherDigital.

### 3.5 Tokens de cor — tema escuro

O tema escuro é uma experiência visual completa construída sobre tons de ardósia e azul acinzentado — **evitando preto puro (`#000000`)** para reduzir fadiga ocular em jornadas clínicas prolongadas. A hierarquia de profundidade resulta da progressão controlada de superfícies (`#0B131E` → `#131F2E` → `#1A293B` → `#223449`) combinada com bordas estruturais (`#34465A`) e bordas de controle com alto contraste (`#698099`).

| Token | CSS | Valor | Status v3.1 | Uso |
|---|---|---|---|---|
| `color.surface.canvas` | `--color-surface-canvas` | `#0B131E` | Mantido | Fundo geral da aplicação |
| `color.surface.primary` | `--color-surface-primary` | `#131F2E` | Mantido | Cards, sidebar, tabelas e drawers |
| `color.surface.secondary` | `--color-surface-secondary` | `#1A293B` | Mantido | Inputs, cabeçalhos de tabela e áreas internas |
| `color.surface.tertiary` | `--color-surface-tertiary` | `#223449` | Mantido | Superfícies agrupadas e hover discreto |
| `color.surface.disabled` | `--color-surface-disabled` | `#162232` | Novo | Fundo de controles e campos desabilitados |
| `color.border.default` | `--color-border-default` | `#34465A` | Mantido | Bordas estruturais sutis de cards, divisores e linhas de tabela |
| `color.border.strong` | `--color-border-strong` | `#698099` | Alterado (`#52677E` → `#698099`) | Bordas de controles interativos (inputs, selects, checkboxes, radios e botões secundários) — corrige falha de `2,53:1` sobre `#1A293B` para `3,61:1` (`4,08:1` sobre `#131F2E`) |
| `color.text.primary` | `--color-text-primary` | `#F8FAFC` | Mantido | Títulos e texto principal (`15,89:1` sobre `#131F2E`) |
| `color.text.secondary` | `--color-text-secondary` | `#D7E0EA` | Mantido | Texto de leitura e labels (`12,46:1` sobre `#131F2E`) |
| `color.text.muted` | `--color-text-muted` | `#AAB8C8` | Mantido | Metadados, placeholders e textos auxiliares (`8,23:1` sobre `#131F2E`, `7,30:1` sobre `#1A293B`) |
| `color.text.disabled` | `--color-text-disabled` | `#74869A` | Novo | Rótulos e valores em estado desabilitado |
| `color.text.onBrand` | `--color-text-on-brand` | `#092033` | Formalizado como token | Texto e ícones sobre botões primários (`7,51:1` sobre `#66B7E8`) |
| `color.text.onGold` | `--color-text-on-gold` | `#092033` | Novo | Texto e ícones sobre dourado institucional (`9,12:1` sobre `#F2B705`) |
| `color.brand.blue` | `--color-brand-blue` | `#66B7E8` | Mantido | Variante institucional adaptada para ícones e identidade no tema escuro |
| `color.brand.blue.interactive` | `--color-brand-blue-interactive` | `#66B7E8` | Formalizado na tabela | Links, texto interativo, abas ativas e fundo de botões primários (`7,52:1` sobre `#131F2E`) |
| `color.brand.blue.hover` | `--color-brand-blue-hover` | `#83C7EF` | Mantido | Hover de ações primárias e links (`9,01:1` sobre `#131F2E`) |
| `color.brand.blue.active` | `--color-brand-blue-active` | `#4FA3D9` | Novo | Estado pressionado (`active`) de ações primárias (`5,98:1` com `#092033`) |
| `color.brand.blue.soft` | `--color-brand-blue-soft` | `#172F43` | Mantido | Seleção de linha, item ativo da Sidebar e realce discreto |
| `color.brand.navy` | `--color-brand-navy` | `#122538` | Corrigido (sem sobrescrita) | Constante institucional — **nunca utilizar como texto sobre superfícies escuras**; usar `color.text.primary` |
| `color.brand.gold` | `--color-brand-gold` | `#F2B705` | Alterado (`#FACC15` → `#F2B705`) | Dourado institucional oficial CACS preservado (`9,14:1` sobre `#131F2E`, `10,26:1` sobre `#0B131E`, `7,19:1` sobre `#3A3008`), mantendo fidelidade à marca e separação do amarelo de atenção |
| `color.brand.gold.soft` | `--color-brand-gold-soft` | `#3A3008` | Mantido | Superfície dourada institucional discreta; não representa alerta clínico |
| `color.focus.ring` | `--color-focus-ring` | `#83C7EF` | Mantido | Anel de foco visível (`9,01:1` sobre `#131F2E`, `7,99:1` sobre `#1A293B`) |
| `color.overlay.backdrop` | `--color-overlay-backdrop` | `rgba(4, 9, 16, 0.72)` | Novo | Backdrop de drawers e diálogos modais sobre superfícies escuras |
| `color.tooltip.bg` | `--color-tooltip-bg` | `#223449` | Novo | Fundo elevado de tooltips no tema escuro |
| `color.tooltip.fg` | `--color-tooltip-fg` | `#F8FAFC` | Novo | Texto de tooltips (`12,12:1`) |
| `color.tooltip.border` | `--color-tooltip-border` | `#698099` | Novo | Contorno visível para separar o tooltip das superfícies subjacentes (`4,08:1` sobre `#131F2E`) |
| `color.skeleton.base` | `--color-skeleton-base` | `#1A293B` | Novo | Superfície base de carregamento no tema escuro |
| `color.skeleton.highlight` | `--color-skeleton-highlight` | `#263950` | Novo | Pulso discreto de skeleton sem brilho excessivo |

**Justificativa de auditoria dos tokens alterados no Dark Mode:**

1. **`color.border.strong` (`#52677E` → `#698099`):** na v3.0, `#52677E` atingia apenas `2,85:1` sobre `#131F2E` e `2,53:1` sobre `#1A293B` (fundo de inputs), reprovando no critério WCAG 2.2 AA 1.4.11 (`3:1` para limites de controles interativos). A elevação mínima para `#698099` preserva a matiz azul-ardósia e assegura `4,57:1` sobre `#0B131E`, `4,08:1` sobre `#131F2E`, `3,61:1` sobre `#1A293B` e `3,11:1` sobre `#223449`.
2. **`color.brand.navy` (removida a sobrescrita para `#F8FAFC`):** na v3.0, `--color-brand-navy` era sobrescrito para `#F8FAFC` no bloco `.dark`, duplicando `--color-text-primary` e criando ambiguidade semântica. Na v3.1, `--color-brand-navy` permanece constante (`#122538`, identidade da marca) e títulos/textos utilizam exclusivamente `--color-text-primary`, `--color-text-secondary` e `--color-text-muted`.
3. **`color.brand.gold` (`#FACC15` → `#F2B705`):** na v3.0, o tema escuro substituía o dourado oficial `#F2B705` por `#FACC15`, afastando-se da cor de marca e aproximando-se visualmente do amarelo de atenção (`#FDE68A`). A validação programática demonstrou que `#F2B705` já atinge nível **AAA** sobre todas as superfícies escuras (`10,26:1` sobre `#0B131E`, `9,14:1` sobre `#131F2E`, `8,11:1` sobre `#1A293B` e `8,05:1` sobre `#1E293B`), permitindo preservar a cor oficial CACS sem perda de acessibilidade.
4. **Azul institucional interativo (`#66B7E8` mantido e formalizado):** o azul original `#1976B2` (`3,38:1` sobre `#131F2E`) e o interativo claro `#145E8F` (`2,40:1` sobre `#131F2E`) reprovam para texto normal sobre superfícies escuras. `#66B7E8` entrega `7,52:1` (AAA) sobre `#131F2E`, `6,67:1` (AA) sobre `#1A293B` e `6,24:1` (AA) sobre `#172F43`, enquanto `#092033` sobre `#66B7E8` atinge `7,51:1` (AAA) em botões primários (ao contrário de texto branco, que falha com `2,21:1`).

### 3.6 Cores semânticas — tema escuro

Os fundos semânticos no tema escuro permanecem suaves e dessaturados, evitando blocos de alta luminosidade que causem ofuscamento. Todos os 5 domínios declaram tokens independentes de fundo, texto, borda e ícone:

| Domínio semântico | Fundo (`-bg`) | Texto (`-fg`) | Borda (`-border`) | Ícone (`-icon`) | Contraste `fg / bg` |
|---|---|---|---|---|---|
| `danger` | `#421D24` | `#FDA4AF` | `#73313B` | `#F87171` | `7,75:1` (AAA) |
| `warning` | `#3D2F0A` | `#FDE68A` | `#70551A` | `#FBBF24` | `10,48:1` (AAA) |
| `info` | `#122D45` | `#93C5FD` | `#24527A` | `#60A5FA` | `7,83:1` (AAA) |
| `success` | `#12352B` | `#86EFAC` | `#22634C` | `#4ADE80` | `9,53:1` (AAA) |
| `neutral` | `#273547` | `#CBD5E1` | `#41536A` | `#94A3B8` | `8,39:1` (AAA) |

**Ações destrutivas e bordas de validação (tema escuro):**

- Botão destrutivo sólido: `--color-danger-solid-bg: #F87171`, `--color-danger-solid-hover: #FCA5A5`, `--color-danger-solid-fg: #092033` (`6,00:1` / `8,74:1`).
- Borda de campo em erro: `--color-border-error: #F87171` (`5,33:1` sobre `#1A293B`).
- Borda de campo validado com sucesso: `--color-border-success: #4ADE80` (`8,46:1` sobre `#1A293B`).

Os pares de cor devem ser verificados sobre o fundo real do componente. A aprovação de um par isolado não garante a aprovação de todos os usos, especialmente quando há transparência, opacidade, imagens ou sobreposição de superfícies.

### 3.7 Regras de contraste e matriz de validação (WCAG 2.2)

Adotar **WCAG 2.2 nível AA** como requisito obrigatório para Light Mode e Dark Mode. O nível **AAA** é tratado como objetivo adicional desejável sempre que não comprometer a identidade institucional ou o equilíbrio visual.

| Elemento | WCAG 2.2 AA (obrigatório) | WCAG 2.2 AAA (objetivo adicional) |
|---|---:|---:|
| Texto normal (`< 18pt` ou `< 14pt` bold) | `4,5:1` | `7,0:1` |
| Texto grande (`>= 18pt` / `24px` regular ou `>= 14pt` / `18,66px` bold) | `3,0:1` | `4,5:1` |
| Componentes de interface, bordas interativas, foco e gráficos essenciais (SC 1.4.11) | `3,0:1` | Sem requisito geral equivalente |

**Diretrizes operacionais de contraste:**

- Validar todos os estados relevantes (`default`, `hover`, `focus`, `active`, `selected`, `error`, `success`, `loading` e `disabled`), garantindo que textos não percam contraste durante hover, foco ou seleção.
- Bordas estruturais puramente decorativas (`--color-border-default`) não precisam atingir `3:1`, mas qualquer borda necessária para identificar a área ou o estado de um controle interativo (`--color-border-strong`, `--color-border-error`, `--color-border-success`) deve atingir `>= 3,0:1`.
- **Protocolo de correção na origem:** quando uma combinação reprovar, corrigir o token global responsável (com o menor ajuste necessário que preserve a semântica), recalcular o contraste e atualizar as referências CSS — nunca aplicar correções pontuais isoladas que quebrem a consistência do sistema.

#### Matriz de contraste — Light Mode (calculada via luminância relativa WCAG 2.2)

| Componente / Estado | Foreground | Background | Contraste | Critério | Resultado |
|---|---|---|---:|---|---|
| Título principal (`H1`–`H3`) | `--color-text-primary` (`#122538`) | `--color-surface-primary` (`#FFFFFF`) | `15,58:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Título sobre canvas | `--color-text-primary` (`#122538`) | `--color-surface-canvas` (`#F4F7FA`) | `14,50:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Texto secundário e labels | `--color-text-secondary` (`#334155`) | `--color-surface-primary` (`#FFFFFF`) | `10,35:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Texto auxiliar / placeholder | `--color-text-muted` (`#526274`) | `--color-surface-primary` (`#FFFFFF`) | `6,25:1` | AA (`>= 4,5:1`) | Aprovado (AA) |
| Texto auxiliar sobre canvas | `--color-text-muted` (`#526274`) | `--color-surface-canvas` (`#F4F7FA`) | `5,82:1` | AA (`>= 4,5:1`) | Aprovado (AA) |
| Botão primário (default) | `--color-text-on-brand` (`#FFFFFF`) | `--color-brand-blue-interactive` (`#145E8F`) | `6,94:1` | AA (`>= 4,5:1`) | Aprovado (AA) |
| Botão primário (hover) | `--color-text-on-brand` (`#FFFFFF`) | `--color-brand-blue-hover` (`#104B73`) | `9,23:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Botão primário (active) | `--color-text-on-brand` (`#FFFFFF`) | `--color-brand-blue-active` (`#0C3B5C`) | `11,69:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Botão secundário (hover) | `--color-text-primary` (`#122538`) | `--color-surface-tertiary` (`#EEF2F6`) | `13,85:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Botão destrutivo sólido | `--color-danger-solid-fg` (`#FFFFFF`) | `--color-danger-solid-bg` (`#B91C1C`) | `6,47:1` | AA (`>= 4,5:1`) | Aprovado (AA) |
| Link / aba ativa | `--color-brand-blue-interactive` (`#145E8F`) | `--color-surface-primary` (`#FFFFFF`) | `6,94:1` | AA (`>= 4,5:1`) | Aprovado (AA) |
| Sidebar — item selecionado | `--color-brand-blue-interactive` (`#145E8F`) | `--color-brand-blue-soft` (`#EAF3F9`) | `6,17:1` | AA (`>= 4,5:1`) | Aprovado (AA) |
| Badge de erro (`danger`) | `--color-danger-fg` (`#991B1B`) | `--color-danger-bg` (`#FEF2F2`) | `7,60:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Badge de atenção (`warning`) | `--color-warning-fg` (`#713F12`) | `--color-warning-bg` (`#FFFBEB`) | `8,36:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Badge informativo (`info`) | `--color-info-fg` (`#1E40AF`) | `--color-info-bg` (`#EFF6FF`) | `8,01:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Badge de sucesso (`success`) | `--color-success-fg` (`#065F46`) | `--color-success-bg` (`#ECFDF5`) | `7,29:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Badge neutro (`neutral`) | `--color-neutral-fg` (`#334155`) | `--color-neutral-bg` (`#F1F5F9`) | `9,45:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Destaque dourado institucional | `--color-text-on-gold` (`#122538`) | `--color-brand-gold` (`#F2B705`) | `8,57:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Tooltip | `--color-tooltip-fg` (`#FFFFFF`) | `--color-tooltip-bg` (`#122538`) | `15,58:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Indicador de foco | `--color-focus-ring` (`#145E8F`) | `--color-surface-primary` (`#FFFFFF`) | `6,94:1` | Não textual (`>= 3:1`) | Aprovado |
| Campo interativo (borda) | `--color-border-strong` (`#78889A`) | `--color-surface-primary` (`#FFFFFF`) | `3,63:1` | Não textual (`>= 3:1`) | Aprovado |
| Campo interativo em erro | `--color-border-error` (`#DC2626`) | `--color-surface-primary` (`#FFFFFF`) | `4,83:1` | Não textual (`>= 3:1`) | Aprovado |

#### Matriz de contraste — Dark Mode (calculada via luminância relativa WCAG 2.2)

| Componente / Estado | Foreground | Background | Contraste | Critério | Resultado |
|---|---|---|---:|---|---|
| Título principal (`H1`–`H3`) | `--color-text-primary` (`#F8FAFC`) | `--color-surface-primary` (`#131F2E`) | `15,89:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Título sobre canvas | `--color-text-primary` (`#F8FAFC`) | `--color-surface-canvas` (`#0B131E`) | `17,82:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Texto secundário e labels | `--color-text-secondary` (`#D7E0EA`) | `--color-surface-primary` (`#131F2E`) | `12,46:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Texto auxiliar / metadados | `--color-text-muted` (`#AAB8C8`) | `--color-surface-primary` (`#131F2E`) | `8,23:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Placeholder em input escuro | `--color-text-muted` (`#AAB8C8`) | `--color-surface-secondary` (`#1A293B`) | `7,30:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Botão primário (default) | `--color-text-on-brand` (`#092033`) | `--color-brand-blue-interactive` (`#66B7E8`) | `7,51:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Botão primário (hover) | `--color-text-on-brand` (`#092033`) | `--color-brand-blue-hover` (`#83C7EF`) | `8,99:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Botão primário (active) | `--color-text-on-brand` (`#092033`) | `--color-brand-blue-active` (`#4FA3D9`) | `5,98:1` | AA (`>= 4,5:1`) | Aprovado (AA) |
| Botão secundário (hover) | `--color-text-primary` (`#F8FAFC`) | `--color-surface-tertiary` (`#223449`) | `12,12:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Botão destrutivo sólido | `--color-danger-solid-fg` (`#092033`) | `--color-danger-solid-bg` (`#F87171`) | `6,00:1` | AA (`>= 4,5:1`) | Aprovado (AA) |
| Link / aba ativa | `--color-brand-blue-interactive` (`#66B7E8`) | `--color-surface-primary` (`#131F2E`) | `7,52:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Link (hover) | `--color-brand-blue-hover` (`#83C7EF`) | `--color-surface-primary` (`#131F2E`) | `9,01:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Sidebar — item selecionado | `--color-brand-blue-interactive` (`#66B7E8`) | `--color-brand-blue-soft` (`#172F43`) | `6,24:1` | AA (`>= 4,5:1`) | Aprovado (AA) |
| Linha selecionada em tabela | `--color-text-primary` (`#F8FAFC`) | `--color-brand-blue-soft` (`#172F43`) | `13,17:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Badge de erro (`danger`) | `--color-danger-fg` (`#FDA4AF`) | `--color-danger-bg` (`#421D24`) | `7,75:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Badge de atenção (`warning`) | `--color-warning-fg` (`#FDE68A`) | `--color-warning-bg` (`#3D2F0A`) | `10,48:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Badge informativo (`info`) | `--color-info-fg` (`#93C5FD`) | `--color-info-bg` (`#122D45`) | `7,83:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Badge de sucesso (`success`) | `--color-success-fg` (`#86EFAC`) | `--color-success-bg` (`#12352B`) | `9,53:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Badge neutro (`neutral`) | `--color-neutral-fg` (`#CBD5E1`) | `--color-neutral-bg` (`#273547`) | `8,39:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Ícone de atenção (`warning`) | `--color-warning-icon` (`#FBBF24`) | `--color-warning-bg` (`#3D2F0A`) | `7,82:1` | Não textual (`>= 3:1`) | Aprovado |
| Dourado institucional sobre card | `--color-brand-gold` (`#F2B705`) | `--color-surface-primary` (`#131F2E`) | `9,14:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Dourado institucional (botão raro) | `--color-text-on-gold` (`#092033`) | `--color-brand-gold` (`#F2B705`) | `9,12:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Tooltip | `--color-tooltip-fg` (`#F8FAFC`) | `--color-tooltip-bg` (`#223449`) | `12,12:1` | AA (`>= 4,5:1`) / AAA | Aprovado (AAA) |
| Indicador de foco (card) | `--color-focus-ring` (`#83C7EF`) | `--color-surface-primary` (`#131F2E`) | `9,01:1` | Não textual (`>= 3:1`) | Aprovado |
| Indicador de foco (input) | `--color-focus-ring` (`#83C7EF`) | `--color-surface-secondary` (`#1A293B`) | `7,99:1` | Não textual (`>= 3:1`) | Aprovado |
| Indicador de foco (seleção) | `--color-focus-ring` (`#83C7EF`) | `--color-brand-blue-soft` (`#172F43`) | `7,47:1` | Não textual (`>= 3:1`) | Aprovado |
| Campo interativo (borda) | `--color-border-strong` (`#698099`) | `--color-surface-secondary` (`#1A293B`) | `3,61:1` | Não textual (`>= 3:1`) | Aprovado |
| Campo interativo em erro | `--color-border-error` (`#F87171`) | `--color-surface-secondary` (`#1A293B`) | `5,33:1` | Não textual (`>= 3:1`) | Aprovado |

**Combinações expressamente proibidas (reprovadas na auditoria):**

- Texto branco (`#FFFFFF`) sobre dourado (`#F2B705`): `1,82:1` — **Reprovado**.
- Texto branco (`#FFFFFF`) sobre azul interativo escuro (`#66B7E8`): `2,21:1` — **Reprovado** (usar `--color-text-on-brand: #092033`).
- Azul-marinho (`#122538`) sobre superfícies escuras (`#131F2E` / `#0B131E`): `1,07:1` / `1,20:1` — **Reprovado**.
- Azul `#1976B2` em texto pequeno sobre `#F1F5F9` (`4,48:1`) ou sobre `#131F2E` (`3,38:1`) — **Reprovado** para texto normal.
- Bordas estruturais (`#D8E1EA` Light / `#34465A` Dark) como único contorno de campos interativos sem preenchimento contrastante (`1,32:1` / `1,52:1`) — **Reprovado** em SC 1.4.11 (usar `--color-border-strong`).

> **Nota de conformidade:** a aprovação integral desta matriz valida exclusivamente os critérios de contraste cromático da WCAG 2.2 AA. Conformidade completa com WCAG 2.2 AA exige validação adicional de semântica HTML, operação integral por teclado, gerenciamento de foco, ampliação/reflow e testes com leitores de tela na aplicação implementada.

---

## 4. Tipografia

### 4.1 Família tipográfica

Família padrão: `Roboto, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.

Roboto permanece como padrão de compatibilidade com a versão anterior. Inter ou Source Sans 3 podem ser avaliadas em protótipos, mas a aplicação deve escolher uma família principal por implementação e validar a leitura em tabelas, formulários e textos clínicos. Não misturar fontes sem uma função tipográfica definida.

### 4.2 Pesos

- `400` — Regular: leitura contínua e textos longos.
- `500` — Medium: labels, navegação e controles.
- `600` — Semibold: títulos de seção e cabeçalhos de tabela, quando a família suportar esse peso.
- `700` — Bold: títulos e destaques pontuais.

Não declarar pesos na especificação que não estejam disponíveis na fonte carregada. Caso o peso 600 não esteja disponível, escolher 500 ou 700 conforme o contexto, sem simulação inconsistente.

### 4.3 Escala tipográfica

Valores de referência considerando raiz de 16px:

| Papel | Tamanho | Peso | Altura de linha |
|---|---:|---:|---:|
| H1 — título da página | `26–28px` | 700 | `1.2–1.3` |
| H2 — seção ou card | `18–20px` | 600–700 | `1.3–1.4` |
| H3 — agrupamento | `16px` | 500–600 | `1.4` |
| Texto principal | `15–16px` | 400 | `1.5–1.65` |
| Texto compacto | `14px` | 400 | `1.45–1.6` |
| Label de formulário | `14px` | 500 | `1.35–1.45` |
| Cabeçalho de tabela | `13–14px` | 600 | `1.3` |
| Metadados | `12–13px` | 500 | `1.3–1.4` |
| Botões | `14–15px` | 500–600 | `1.2` |

Tamanhos menores são permitidos apenas para informação auxiliar de baixa importância e após verificação de legibilidade. Não utilizar metadados pequenos para instruções, avisos, mensagens de erro ou informações necessárias à tomada de decisão.

### 4.4 Regras de leitura

- Utilizar sentence case em títulos, navegação e botões.
- Evitar parágrafos extensos em largura total de tela.
- Para textos clínicos, preferir largura de leitura confortável, próxima de 65–80 caracteres por linha quando o layout permitir.
- Utilizar `font-variant-numeric: tabular-nums` em horários, datas, identificadores, telefones, contadores e valores alinhados em coluna.
- Não utilizar itálico ou caixa alta como único meio de diferenciar informação importante.
- Permitir ampliação de texto sem corte ou sobreposição.

---

## 5. Espaçamento, geometria e elevação

### 5.1 Escala de espaçamento

Utilizar escala baseada em múltiplos de 4px. Os valores são referências, não limites rígidos para casos excepcionais.

| Token | Valor | Uso típico |
|---|---:|---|
| `space-1` | `4px` | Ajustes pequenos |
| `space-2` | `8px` | Ícone e texto; elementos próximos |
| `space-3` | `12px` | Agrupamentos compactos |
| `space-4` | `16px` | Padding interno padrão |
| `space-5` | `20px` | Separação entre grupos relacionados |
| `space-6` | `24px` | Cards e seções |
| `space-8` | `32px` | Separação entre blocos |
| `space-10` | `40px` | Separação ampla |
| `space-12` | `48px` | Grandes agrupamentos |

### 5.2 Raios de borda

| Token/elemento | Valor |
|---|---:|
| `radius-control` | `8px` |
| `radius-card` | `12px` |
| `radius-dialog` | `16px` |
| `radius-pill` | `9999px` |
| Drawer encostado à borda da viewport | `0px` no lado externo; cantos internos conforme plataforma |

Evitar combinar muitos raios diferentes na mesma tela.

### 5.3 Elevação e sombras

A elevação deve indicar relação entre camadas, não decorar componentes.

- **Nível 0 (`none`):** superfícies planas, sem sombra.
- **Nível 1 (`--shadow-level-1`):** cards e menus sobre o canvas, sombra muito sutil no tema claro; no tema escuro, priorizar a separação entre `--color-surface-canvas` (`#0B131E`) e `--color-surface-primary` (`#131F2E`) com borda `--color-border-default` (`#34465A`).
- **Nível 2 (`--shadow-level-2`):** popovers, menus suspensos e tooltips flutuantes.
- **Nível 3 (`--shadow-level-3`):** drawers e diálogos modais sobre `--color-overlay-backdrop`.

Bordas devem continuar distinguíveis sem depender exclusivamente de sombras. No tema escuro, sombras não substituem bordas nem degraus de superfície — manter sombras contidas apenas nas camadas flutuantes (níveis 2 e 3).

### 5.4 Movimento

- Utilizar transições curtas e discretas, normalmente entre `120ms` e `200ms`.
- Na alternância de tema, restringir transições apenas a `background-color`, `color`, `border-color`, `fill` e `stroke` nos containers e controles principais — **não aplicar `transition: all` nem transições globais indiscriminadas em `*`**, evitando arrasto visual e repaints excessivos.
- Evitar animações contínuas, flashes e efeitos de entrada excessivos.
- Respeitar `@media (prefers-reduced-motion: reduce)` desativando ou minimizando transições não essenciais, inclusive na troca de tema.
- Não utilizar movimento como única indicação de mudança de estado.

---

## 6. Layout e arquitetura da informação

### 6.1 AppShell

A estrutura principal deve oferecer orientação estável sem restringir o espaço de trabalho.

**Sidebar (Expandida e Modo `Rail` Recolhido)**

- **Estado expandido (padrão em desktop `>= 768px`):**
  - Largura fixa de `256px`.
  - Cabeçalho fixo com símbolo oficial, título **AcolherDigital**, subtítulo discreto do perfil ativo (ou identificação institucional) e botão discreto de recolher com ícone `SidebarSimple` (`20px`, `aria-expanded="true"`, `aria-label="Recolher menu lateral"`).
  - Rótulos de grupo em `11px` com `letter-spacing: 0.06em`.
  - Itens de navegação completos com ícone `20px` + rótulo em *Sentence case* e lista com rolagem vertical própria (`overflow-y: auto`, `overflow-x: hidden`) quando necessário.
  - Rodapé fixo com cartão completo do usuário conectado (avatar com iniciais de `36px`, nome e perfil operacional ativo).
- **Estado recolhido (`Rail` em desktop `>= 768px`):**
  - Largura fixa de `72px`.
  - Exibe apenas o símbolo oficial centralizado no topo acompanhado do botão acessível de expandir (`SidebarSimple` `20px`, `aria-expanded="false"`, `aria-label="Expandir menu lateral"`).
  - Substitui visualmente os rótulos de grupo por divisores horizontais sutis (`1px solid var(--color-border-default)`), preservando os títulos para leitores de tela (`sr-only`).
  - Centraliza os ícones de navegação (`20px`) sem quebra ou vazamento horizontal de texto (`overflow-x: hidden`).
  - Exibe apenas o avatar com iniciais (`36px`) centralizado no rodapé.
- **Tooltips obrigatórios no modo recolhido:**
  - Ao passar o mouse (`:hover`) ou focar via teclado (`:focus-visible`) em qualquer item de navegação, no botão **Sair**, no avatar do usuário ou no botão de alternância no modo recolhido, exibir um tooltip posicionado à direita com o nome completo da seção/usuário (e indicação do atalho `Ctrl + B` / `Cmd + B` no botão de alternância).
  - O tooltip deve ser renderizado em camada flutuante (`position: fixed` / portal) para não ser recortado pelo `overflow` da barra lateral.
- **Persistência, transição e atalho de teclado:**
  - Persistir a preferência do usuário em `localStorage` na chave `acolher_sidebar_collapsed`, iniciando expandida (`false`) por padrão.
  - Aplicar transição suave `width 200ms cubic-bezier(0.2, 0, 0, 1)`, respeitando `@media (prefers-reduced-motion: reduce)`.
  - Suportar o atalho global `Ctrl + B` (Windows/Linux) ou `Cmd + B` (macOS) para alternar entre expandido e recolhido, ignorando o evento quando o foco estiver em campos de entrada (`input`, `textarea`, `select` ou elementos editáveis).
- **Responsividade mobile (`< 768px`):**
  - O modo `Rail` (`72px`) atua exclusivamente em viewports `>= 768px`.
  - Abaixo de `768px`, utilizar navegação móvel em drawer sobreposto (sempre expandido), com fechamento via botão, clique no backdrop, seleção de rota ou tecla `Esc`.
- **Tema e limpeza de navegação:**
  - A Sidebar utiliza `--color-surface-primary` com borda direita `--color-border-default` nos dois temas; o item ativo combina fundo `--color-brand-blue-soft`, texto/ícone `--color-brand-blue-interactive` e marcador visual lateral (sem depender exclusivamente da cor).
  - **Não incluir botões, switches ou ícones de alternância de tema na Sidebar.** A preferência visual pertence exclusivamente a `Meu Perfil → Preferências de Interface` (ver Seção 9.6).
- Não exigir que todos os itens caibam em uma tela sem rolagem e não ocultar ações essenciais por causa de zoom ou aumento de fonte.

**Área principal**

- Fundo definido pelos tokens do tema.
- Padding de referência: `24px` em desktop e `16px` em telas menores.
- Largura máxima geral de referência: `1440px`.
- Conteúdo de leitura clínica extensa pode utilizar largura menor, definida pelo padrão da página.
- Evitar que tabelas ou formulários fiquem excessivamente largos quando isso prejudicar a leitura.

### 6.2 Breakpoints de referência

| Faixa | Largura CSS | Comportamento esperado |
|---|---:|---|
| Mobile | até `767px` | Navegação móvel, colunas empilhadas e ações adaptadas |
| Tablet | `768–1023px` | Layout híbrido e redução de colunas |
| Desktop | `1024–1279px` | Sidebar e conteúdo principal |
| Wide | a partir de `1280px` | Aproveitamento controlado do espaço adicional |

Os breakpoints devem ser ajustados quando o conteúdo real exigir. O comportamento deve responder à largura disponível, não apenas ao tipo de dispositivo presumido.

### 6.3 Navegação e nomenclatura

Manter a taxonomia definida para a versão 2.1, respeitando os módulos existentes:

| Seção | Rótulo | Ícone Phosphor | Escopo |
|---|---|---|---|
| ATENDIMENTO | Início | `House` | Painel geral e indicadores |
| ATENDIMENTO | Fila de Triagem | `ListNumbers` | Priorização e vinculação |
| ATENDIMENTO | Pacientes | `Users` | Base geral de pacientes ativos |
| ATENDIMENTO | Agenda | `CalendarBlank` | Grade de horários e sessões |
| EQUIPE | Psicólogos Voluntários | `HandHeart` | Gestão de profissionais e disponibilidade |
| EQUIPE | Perfis | `ShieldCheck` | Permissões e papéis de acesso |
| EQUIPE | Gestão de Acessos | `Key` | Credenciais, matriz granular de permissões e auditoria de acesso |
| SISTEMA | Modelos de Documentos | `Files` | Templates institucionais e termos |
| SISTEMA | Configurações | `Gear` | Parâmetros gerais da clínica |
| CONTA | Meu Perfil | `UserCircle` | Dados do usuário logado e `Preferências de Interface` (tema) |
| CONTA | Sair | `SignOut` | Encerramento de sessão |

Regras:

- Manter rótulos claros, curtos e consistentes.
- Utilizar texto junto ao ícone na navegação expandida.
- Em navegação recolhida, fornecer nome acessível e tooltip quando apropriado.
- Diferenciar item ativo por mais de um recurso visual, como fundo, indicador e estado semântico; não depender apenas da cor.
- Não alterar nomes, rotas ou permissões por decisão exclusivamente visual.

---

## 7. Iconografia

- **Biblioteca oficial:** `@phosphor-icons/react`.
- Tamanho de referência: `20px` na navegação e `18px` em botões e badges.
- Peso padrão: `regular`.
- Estado selecionado: `fill` ou `duotone` quando a forma do ícone continuar legível e consistente.
- Evitar misturar bibliotecas de ícones na mesma interface.
- Ícones decorativos devem ser ocultados de tecnologias assistivas; ícones que comunicam estado devem ter nome acessível ou rótulo textual próximo.

### 7.1 Mapeamento de referência

| Ação/contexto | Ícones sugeridos |
|---|---|
| Vincular profissional | `UserPlus` ou `LinkSimple` |
| Triagem / prontuário | `ClipboardText` |
| Dados cadastrais | `IdentificationCard` |
| Documentos do paciente | `FolderOpen` |
| Desfecho / encerramento | `SignOut` ou `Prohibit`, conforme significado da ação |
| Exportar / baixar PDF | `DownloadSimple` ou `Export` |

Não reutilizar o mesmo ícone para ações diferentes quando isso puder gerar ambiguidade.

---

## 8. Componentes fundamentais

Cada componente implementado deve documentar: finalidade, anatomia, propriedades, variantes, estados, comportamento responsivo, acessibilidade, conteúdo textual e exemplos de uso correto/incorreto.

### 8.1 Estados globais dos componentes

Quando aplicável, componentes interativos devem prever:

- `default`
- `hover`
- `focus-visible`
- `active` / `pressed`
- `selected`
- `disabled`
- `loading`
- `success`
- `error`
- `read-only`

Não é necessário implementar todos os estados em todos os componentes. A documentação deve indicar quais são aplicáveis e como são apresentados.

### 8.2 Botões

| Variante | Aparência por tokens (Light / Dark) e uso |
|---|---|
| Primary | Fundo `--color-brand-blue-interactive` (`#145E8F` / `#66B7E8`), hover `--color-brand-blue-hover` (`#104B73` / `#83C7EF`), active `--color-brand-blue-active` (`#0C3B5C` / `#4FA3D9`), texto `--color-text-on-brand` (`#FFFFFF` / `#092033`); ação principal da tela ou do fluxo |
| Secondary | Fundo `--color-surface-primary`, borda `--color-border-strong` (`>= 3:1`), hover `--color-surface-tertiary`, texto `--color-text-primary`; ação alternativa |
| Tertiary / Ghost | Fundo transparente, hover `--color-surface-tertiary`, texto `--color-text-secondary` (ou `--color-brand-blue-interactive` quando ação contextual); menor ênfase |
| Destructive | Variante suave (`--color-danger-bg` / `--color-danger-fg` / `--color-danger-border`) ou sólida (`--color-danger-solid-bg` / `--color-danger-solid-fg`) para ações realmente destrutivas |
| Institutional accent | Fundo `--color-brand-gold` (`#F2B705`) com texto `--color-text-on-gold` (`#122538` / `#092033`); uso raro e exclusivamente institucional, nunca como botão primário operacional recorrente |

Diretrizes:

- Altura padrão de referência: `40–44px`.
- Variante compacta: `36–40px`, somente em contextos de alta densidade quando permanecer utilizável.
- Texto em sentence case e verbo que descreva a ação.
- Usar largura suficiente para que o rótulo não fique truncado.
- Botões somente com ícone devem possuir nome acessível e área de interação adequada.
- Estados de loading devem impedir envios duplicados e explicar o processamento sem apagar o contexto.
- Não utilizar a variante destrutiva para ações apenas administrativas ou reversíveis sem necessidade.

### 8.3 Inputs e controles

- Altura padrão de referência: `40–44px`.
- Label sempre visível; placeholder não substitui label.
- Instruções devem ficar próximas ao campo.
- Erros devem apresentar texto explicativo e associação programática ao campo.
- Campos obrigatórios devem ser identificados textualmente.
- Diferenciar `disabled` de `read-only`.
- Preservar o valor digitado quando ocorrer erro de validação, sempre que possível.
- Agrupar campos relacionados com títulos e descrições claros.
- Utilizar máscara somente quando ajudar a entrada e não impedir colagem ou tecnologias assistivas.

### 8.4 Tabelas de dados

A tabela deve equilibrar leitura e densidade, com dois modos documentados:

- **Confortável (padrão):** linhas de referência entre `56px` e `64px`.
- **Compacto:** linhas de referência entre `44px` e `48px`, apenas quando o volume de registros justificar e a legibilidade for preservada.

Diretrizes:

- Cabeçalho com hierarquia suficiente e nomes objetivos.
- Alinhamento consistente de texto, datas e números.
- Ordenação indicada por ícone e estado acessível.
- Filtros e pesquisa posicionados de forma previsível.
- Paginação ou carregamento incremental conforme o comportamento real do módulo.
- Ações principais visíveis quando frequentes; ações secundárias em menu contextual.
- Ações destrutivas separadas visualmente e protegidas por confirmação proporcional ao risco.
- Em telas estreitas, adaptar colunas, permitir rolagem horizontal quando apropriado ou oferecer apresentação alternativa; não reduzir o texto até torná-lo ilegível.
- Não usar cor de linha como único indicador de prioridade ou seleção.

A meta de exibir uma quantidade fixa de registros por tela não deve prevalecer sobre legibilidade, ampliação de texto ou conteúdo real.

### 8.5 Cards e painéis

- Utilizar cards para agrupar informações relacionadas, não para envolver cada informação isoladamente.
- Título, descrição e ações devem ter hierarquia clara.
- Evitar sombras fortes e excesso de cartões aninhados.
- Estados de seleção e foco devem ser perceptíveis.
- Indicadores numéricos devem incluir contexto e unidade quando necessário.

### 8.6 Badges e indicadores

- Sempre que possível, apresentar rótulo textual.
- Utilizar cor semântica coerente com o domínio do estado.
- Não representar prioridade clínica sem mapeamento validado.
- Manter tamanho confortável e contraste suficiente.
- Evitar usar a mesma cor para estados que possam ser confundidos.

### 8.7 Feedback e mensagens

| Padrão | Finalidade |
|---|---|
| Toast | Confirmação breve de uma operação não crítica |
| Inline alert | Aviso ou erro relacionado a uma seção |
| Field error | Explicação de validação junto ao campo |
| Empty state | Explicar ausência de conteúdo e orientar o próximo passo permitido |
| Skeleton | Indicar carregamento quando a estrutura da página já é conhecida |
| Confirm dialog | Confirmar ação de impacto relevante ou irreversível |
| Unsaved changes | Informar que existem alterações ainda não persistidas |

Mensagens devem ser objetivas, respeitosas e orientadas à ação. Não apresentar informações clínicas ou dados pessoais desnecessários em notificações temporárias.

### 8.8 Especificação de temas (Light Mode × Dark Mode) por componente

O Dark Mode só é considerado completo quando todos os componentes fundamentais utilizam tokens semânticos validados nos dois temas, sem valores HEX hardcoded que quebrem contraste ou profundidade:

| Componente | Superfície / Fundo | Texto e ícones | Borda e elevação | Estados interativos e observações Dark Mode |
|---|---|---|---|---|
| **AppShell** | `--color-surface-canvas` (`#F4F7FA` / `#0B131E`) | `--color-text-primary` / `--color-text-secondary` | Divisão pela borda da Sidebar (`--color-border-default`) | Evita preto puro; mantém contraste suave para leitura clínica prolongada |
| **Sidebar** | `--color-surface-primary` (`#FFFFFF` / `#131F2E`) | Padrão `--color-text-secondary`; ativo `--color-brand-blue-interactive` | Direita `--color-border-default` (`#D8E1EA` / `#34465A`) | Ativo em `--color-brand-blue-soft` + indicador lateral; hover em `--color-surface-tertiary`; **sem botão de alternância de tema** |
| **Card** | `--color-surface-primary` (`#FFFFFF` / `#131F2E`) | Título `--color-text-primary`; corpo `--color-text-secondary`; auxiliar `--color-text-muted` | `--color-border-default` + `--shadow-level-1` | No Dark Mode, profundidade garantida pelo degrau `#0B131E → #131F2E` + borda `#34465A` (sem depender de sombra pesada) |
| **Drawer** | Painel `--color-surface-primary`; rodapé `--color-surface-secondary`; fundo `--color-overlay-backdrop` | Cabeçalho sempre na superfície do tema com `--color-text-primary` (sem barra azul sólida herdada do legado) | Borda lateral `--color-border-default` + `--shadow-level-3` | Backdrop mais denso no Dark (`rgba(4, 9, 16, 0.72)`) para destacar a camada sem escurecer o conteúdo do painel |
| **Modal / ConfirmDialog** | Corpo `--color-surface-primary`; rodapé `--color-surface-secondary`; fundo `--color-overlay-backdrop` | Título `--color-text-primary`; descrição `--color-text-secondary` | `--color-border-default` + `--shadow-level-3` | Ação primária usa `--color-brand-blue-interactive` + `--color-text-on-brand`; destrutiva usa `--color-danger-solid-*` ou `--color-danger-*` |
| **Button** | Primary: `--color-brand-blue-interactive`; Secondary: `--color-surface-primary`; Ghost: transparente | Primary: `--color-text-on-brand` (`#FFFFFF` / `#092033`); Secondary: `--color-text-primary` | Secondary usa `--color-border-strong` (`>= 3:1`) | Hover (`--color-brand-blue-hover` / `--color-surface-tertiary`), Active (`--color-brand-blue-active`), Disabled (`--color-surface-disabled` + `--color-text-disabled`), Focus (`--color-focus-ring`) |
| **Input / Textarea** | Light: `--color-surface-primary`; Dark: `--color-surface-secondary` (`#1A293B`) | Valor `--color-text-primary`; placeholder `--color-text-muted` (`>= 6,25:1` / `7,30:1`) | Default `--color-border-strong` (`>= 3:1`); erro `--color-border-error`; sucesso `--color-border-success` | Foco com `--color-focus-ring`; `disabled` usa `--color-surface-disabled` + `--color-text-disabled`; `read-only` mantém legibilidade integral |
| **Select / Checkbox / Radio** | Fundo de controle igual ao Input; opções em `--color-surface-primary` com hover `--color-surface-tertiary` | Rótulo `--color-text-primary`; selecionado `--color-brand-blue-interactive` + marca `--color-text-on-brand` | Contorno não marcado usa `--color-border-strong` (`>= 3:1`) | Preservar `color-scheme: light` / `dark` no root para controles nativos e scrollbars coerentes com o tema |
| **Tabs** | Barra transparente com divisor inferior `--color-border-default` | Inativa `--color-text-muted` (hover `--color-text-primary`); ativa `--color-brand-blue-interactive` | Indicador inferior `2px solid var(--color-brand-blue-interactive)` | Foco visível com `--color-focus-ring`; estado ativo nunca depende apenas de cor (peso tipográfico + borda inferior + `aria-selected`) |
| **Badge** | `--color-{status}-bg` | `--color-{status}-fg` + ícone `--color-{status}-icon` | `1px solid var(--color-{status}-border)` | Todos os 5 domínios (`danger`, `warning`, `info`, `success`, `neutral`) atingem `>= 7,29:1` (AAA) em ambos os temas |
| **DataTable** | Cabeçalho `--color-surface-secondary`; linhas `--color-surface-primary`; hover `--color-surface-tertiary` | Cabeçalho `--color-text-muted`; células `--color-text-primary` / `--color-text-secondary` | Linhas `--color-border-default`; contorno externo `--color-border-default` | Linha selecionada usa `--color-brand-blue-soft` + texto `--color-text-primary` (`13,87:1` Light / `13,17:1` Dark) + indicador não cromático (checkbox/borda) |
| **Alert (Inline / Banner)** | `--color-{status}-bg` | Título e corpo `--color-{status}-fg`; ícone `--color-{status}-icon` | `1px solid var(--color-{status}-border)` | Fundos dessaturados no Dark Mode evitam brilho agressivo mantendo leitura AAA (`7,75:1` a `10,48:1`) |
| **EmptyState** | Container `--color-surface-primary`; medalhão do ícone `--color-surface-tertiary` | Ícone `--color-text-muted`; título `--color-text-primary`; descrição `--color-text-secondary` | Contorno do medalhão `--color-border-default` | Ação de recuperação segue padrão Primary ou Secondary conforme contexto |
| **Skeleton** | `--color-skeleton-base` (`#E2E8F0` / `#1A293B`) | Sem texto visível (`aria-busy="true"` no container) | Sem borda ou `--color-border-default` sutil | Pulso entre `--color-skeleton-base` e `--color-skeleton-highlight` (`#F1F5F9` / `#263950`), estático sob `prefers-reduced-motion: reduce` |
| **Tooltip** | `--color-tooltip-bg` (`#122538` / `#223449`) | `--color-tooltip-fg` (`#FFFFFF` / `#F8FAFC`) | `1px solid var(--color-tooltip-border)` + `--shadow-level-2` | Contraste `15,58:1` (Light) e `12,12:1` (Dark); borda `#698099` no Dark evita fusão visual com cards `#131F2E` |

---

## 9. Padrões de interação

### 9.1 Escolha do padrão de apresentação

A apresentação deve ser definida pela complexidade da tarefa e pela necessidade de manter o contexto.

| Padrão | Utilizar quando | Evitar quando |
|---|---|---|
| Inline | Alteração simples, curta e contextual | A tarefa exige vários campos ou revisão extensa |
| Drawer | Consulta contextual ou edição de complexidade moderada | O conteúdo exige leitura longa, múltiplas seções extensas ou concentração contínua |
| Página dedicada | Registro extenso, fluxo complexo ou conteúdo que exige espaço e foco | A tarefa é uma alteração simples e pontual |
| Dialog / Modal | Confirmação crítica ou decisão curta | Formulários longos ou navegação entre muitas etapas |

### 9.2 Drawers

Os drawers são um recurso de apoio, não a solução universal para todas as operações.

- Largura de referência: `480–640px`, conforme conteúdo e viewport.
- Em mobile, ocupar a largura disponível e preservar navegação e fechamento acessíveis.
- Cabeçalho com título contextual e botão de fechar identificável.
- Identificadores de paciente devem ser exibidos apenas quando necessários ao contexto e autorizados.
- O corpo pode rolar independentemente do cabeçalho e rodapé.
- O rodapé fixo deve reservar espaço para ações primárias e secundárias sem encobrir conteúdo.
- Não impor limite universal de três seções nem duas colunas obrigatórias; a organização deve seguir a tarefa.
- Ao abrir, gerenciar o foco; ao fechar, devolver o foco ao elemento que abriu o drawer.
- `Esc` deve fechar quando seguro; se houver alterações não salvas, aplicar o padrão de proteção contra perda.
- Utilizar `dialog`/`aria-modal` apenas quando o comportamento realmente for modal. Drawer não modal deve ser anunciado e operado adequadamente.

### 9.3 Modais e confirmações

- Reservar diálogos para decisões curtas e relevantes.
- Descrever claramente o efeito da ação.
- Utilizar rótulos específicos, como “Excluir documento”, em vez de “Sim”.
- Diferenciar cancelar de confirmar por texto, posição e aparência.
- Não utilizar a cor vermelha para ações que não sejam destrutivas.
- Para operações irreversíveis, exigir confirmação explícita conforme requisito funcional.

### 9.4 Salvamento e persistência

Qualquer formulário que manipule informações importantes deve comunicar seu estado de persistência.

Estados de referência:

- **Não salvo:** há alterações locais que ainda não foram persistidas.
- **Salvando:** operação em andamento.
- **Salvo:** confirmação explícita de persistência concluída.
- **Falha ao salvar:** informar que os dados não foram confirmados como persistidos e orientar a ação possível.
- **Conflito ou atualização externa:** quando aplicável, explicar que o conteúdo precisa ser revisado antes de continuar.

Não afirmar que um registro foi salvo antes da confirmação do mecanismo de persistência. Não apagar o conteúdo do formulário em caso de falha, sempre que tecnicamente possível.

### 9.5 Busca, filtros e seleção

- Indicar claramente o escopo da busca.
- Mostrar filtros ativos e permitir removê-los individualmente.
- Informar quando não houver resultados e diferenciar ausência de registros de falha de carregamento.
- Preservar filtros e contexto ao abrir e fechar uma visualização contextual, quando tecnicamente possível.
- Não apresentar dados sensíveis em sugestões ou resultados além do necessário ao perfil autorizado.

### 9.6 Preferência de tema, persistência técnica e preservação de estado

A alternância entre tema claro e escuro é uma preferência individual de conforto visual e deve operar de forma silenciosa, previsível e desacoplada dos fluxos clínicos.

#### 9.6.1 Opções de preferência e localização

A aplicação disponibiliza exatamente três opções de tema:

| Opção | Valor técnico | Comportamento |
|---|---|---|
| **Claro** | `light` | Mantém o Light Mode independentemente do sistema operacional |
| **Escuro** | `dark` | Mantém o Dark Mode independentemente do sistema operacional |
| **Sistema** *(padrão)* | `system` | Acompanha dinamicamente a preferência do sistema operacional (`prefers-color-scheme`) |

**Localização obrigatória:**

- O controle de tema deve residir exclusivamente em **`Meu Perfil → Preferências de Interface`**.
- Caso a implementação atual de `Meu Perfil` ainda não possua essa seção, sua criação deve ser tratada como evolução dedicada de aparência da interface — **sempre separada** das seções de senha, autenticação (2FA) e segurança da conta.
- **Proibição de controles flutuantes ou duplicados:** não adicionar botões flutuantes de tema, ícones de sol/lua na Sidebar, atalhos visuais permanentes no cabeçalho nem controles repetidos em outras telas. Manter as telas clínicas limpas e previsíveis.

#### 9.6.2 Regras de precedência

1. **Preferência manual:** quando o usuário escolhe `Claro` (`light`) ou `Escuro` (`dark`), essa escolha prevalece integralmente sobre o sistema operacional.
2. **Preferência automática (`Sistema`):** quando não existe preferência salva ou quando o usuário seleciona `Sistema` (`system`), a aplicação consulta `window.matchMedia('(prefers-color-scheme: dark)')`.
3. **Reatividade a mudanças do sistema operacional:** enquanto a preferência ativa for `system`, alterações futuras no tema do sistema operacional devem ser refletidas automaticamente na aplicação. Alterações do sistema operacional **nunca** devem sobrescrever uma preferência manual (`light` ou `dark`).
4. **Persistência entre sessões:** a escolha do usuário permanece salva entre sessões no navegador.
5. **Aplicação imediata:** ao selecionar uma nova opção, o tema deve ser atualizado instantaneamente, sem exigir recarregamento da página.

#### 9.6.3 Persistência, aplicação da classe `.dark` e inicialização sem flash (FOUC)

- **Chave e escopo de armazenamento:** persistir exclusivamente a preferência visual em `localStorage` sob a chave `acolherdigital.theme-preference`, aceitando apenas `'light' | 'dark' | 'system'` (qualquer valor inválido deve recair em `'system'`). Essa chave **nunca** deve armazenar dados clínicos, pessoais ou credenciais. Uma sincronização futura com o perfil no backend depende de requisito funcional aprovado.
- **Aplicação centralizada no elemento raiz:** alternar exclusivamente a classe `.dark` em `document.documentElement`:

```javascript
document.documentElement.classList.toggle('dark', isDarkMode);
```

- **Inicialização sem flash visual (antes da montagem do React):** para evitar flash do Light Mode antes da aplicação do Dark Mode em aplicações Vite/React, resolver o tema inicial antes do primeiro paint (via script mínimo síncrono no `<head>` do `index.html`, compatível com a política CSP do projeto — por exemplo, via arquivo estático dedicado ou hash/nonce CSP, evitando inline bloqueado quando CSP estrita estiver ativa):
  1. Ler `acolherdigital.theme-preference` do `localStorage` (com `try/catch` para ambientes com armazenamento restrito).
  2. Validar se há escolha manual (`light` ou `dark`).
  3. Caso contrário (ausente ou `system`), consultar `window.matchMedia('(prefers-color-scheme: dark)').matches`.
  4. Determinar `isDarkMode` e aplicar `document.documentElement.classList.toggle('dark', isDarkMode)`.
  5. Só então montar a árvore React.
- **Monitoramento único de `matchMedia`:** concentrar a lógica em um único ponto (ex.: `ThemeProvider` / hook `useTheme`), registrando um único listener em `mediaQuery.addEventListener('change', handler)` quando a preferência for `system` e removendo-o no cleanup (`removeEventListener`) para evitar listeners duplicados ou vazamento de memória.

#### 9.6.4 Preservação integral do estado da aplicação

A alternância de tema altera **exclusivamente** a apresentação visual via variáveis CSS e nunca deve provocar:

- Reload da página (`window.location.reload()`).
- Remontagem da árvore React (não utilizar alterações de `key` no root ou em rotas para trocar de tema).
- Reset de formulários ou perda de dados digitados ainda não salvos.
- Fechamento de Drawers ou modais abertos.
- Alteração da aba selecionada ou reset de filtros e busca.
- Perda da posição de rolagem (`scroll`).
- Recarregamento desnecessário de requisições ou dados clínicos.

O estado visual do tema deve permanecer totalmente independente dos estados operacionais dos módulos.

---

## 10. Componentes e padrões clínicos

Esta seção orienta a apresentação visual de informações próprias do contexto do AcolherDigital. Ela **não define protocolos clínicos, critérios de triagem, regras de encaminhamento ou novos requisitos funcionais**. Esses aspectos devem vir dos responsáveis e documentos de negócio apropriados.

### 10.1 Identificação do paciente — `PatientHeader`

Quando o componente existir na tela, poderá organizar:

- Identificação necessária ao contexto.
- Informações administrativas essenciais.
- Contexto do atendimento atual, quando disponível.
- Ações permitidas ao perfil conectado.

Regras:

- Evitar repetir dados pessoais em vários locais da mesma tela.
- Não apresentar dados clínicos sensíveis em cabeçalhos genéricos.
- Diferenciar dados cadastrais de informações do atendimento.
- Garantir que a identificação não dependa apenas de avatar, cor ou posição.

### 10.2 Resumo de triagem — `TriageSummary`

- Apresentar somente campos e estados definidos nos requisitos.
- Manter rótulos textuais explícitos.
- Separar classificação/prioridade clínica de situação operacional do registro.
- Não criar ou inferir níveis de risco a partir da aparência.
- Aplicar as cores de prioridade somente após validação do mapeamento pela coordenação clínica.

### 10.3 Agenda e atendimento — `AppointmentSummary`

- Distinguir horário, profissional, paciente e situação do compromisso.
- Utilizar `tabular-nums` para horários.
- Oferecer indicação textual para estados importantes.
- Não utilizar apenas cor para diferenciar compromissos.
- Garantir navegação por teclado em grades e controles interativos.
- Em telas pequenas, priorizar uma apresentação em lista quando a grade não for legível.

### 10.4 Registro clínico — `ClinicalRecord`

- Fornecer largura adequada para leitura e escrita de textos extensos.
- Evitar layouts de duas colunas para campos narrativos longos.
- Identificar claramente o estado de salvamento.
- Diferenciar visualmente conteúdo editável e somente leitura.
- Apresentar autoria, data e horário quando esses dados fizerem parte do registro disponível.
- Evitar perda de conteúdo durante navegação, validação ou falha de rede.
- Não modificar conteúdo clínico automaticamente por razões puramente visuais.

### 10.5 Histórico e auditoria — `AuditTimeline`

Quando houver dados de auditoria disponíveis:

- Organizar eventos cronologicamente.
- Apresentar data, horário, autoria e tipo de evento conforme o dado existente.
- Diferenciar visualmente eventos sem alterar sua importância ou significado.
- Não ocultar informações necessárias à rastreabilidade.
- Proteger dados pessoais e clínicos de acordo com o perfil de acesso.

### 10.6 Documentos — `DocumentStatus`

- Apresentar nome, situação e informações auxiliares necessárias.
- Diferenciar situação do documento de situação do atendimento.
- Não inferir aprovação ou validade por cor ou ícone.
- Indicar erros de envio, carregamento ou validação com mensagens compreensíveis.

---

## 11. Privacidade e segurança visual

A interface deve apoiar a proteção de informações pessoais e clínicas, sem substituir controles técnicos, políticas institucionais, gestão de identidade ou avaliação jurídica.

### 11.1 Minimização de exposição

- Exibir somente os dados necessários à tarefa atual.
- Evitar nomes completos, documentos e detalhes clínicos em notificações, títulos genéricos ou áreas compartilhadas quando não forem necessários.
- Utilizar mascaramento quando a visualização integral não for necessária.
- Não inserir dados reais de pacientes em exemplos, documentação, screenshots de demonstração ou ambientes de desenvolvimento sem autorização e proteção apropriadas.

### 11.2 Estados de acesso

Quando previstos na implementação, distinguir visualmente:

- Conteúdo editável.
- Conteúdo somente leitura.
- Ação indisponível por permissão.
- Sessão expirada ou necessidade de autenticação.

Não revelar, em mensagens de erro, conteúdo protegido ou detalhes internos que facilitem acesso indevido.

### 11.3 Sessão e notificações

- Mensagens de sessão expirada devem explicar o que aconteceu e o caminho permitido para continuar.
- Notificações não devem conter detalhes clínicos desnecessários.
- Mensagens de confirmação devem evitar expor dados pessoais no ambiente de trabalho compartilhado.
- A interface deve refletir o resultado real da operação de segurança; não simular bloqueios ou permissões apenas visualmente.

---

## 12. Acessibilidade e qualidade

Adotar **WCAG 2.2 nível AA** como referência de projeto e validação. A conformidade depende da implementação e de testes reais; a presença destas diretrizes no documento não equivale a uma certificação.

### 12.1 Teclado e foco

- Todos os controles interativos devem ser operáveis por teclado.
- Utilizar ordem de foco lógica e previsível.
- Tornar o foco visível em todos os temas.
- O foco não pode ficar encoberto por cabeçalhos, rodapés, drawers ou overlays.
- Em diálogos modais, gerenciar o foco de entrada, confinamento quando aplicável e restauração após fechamento.
- Não remover outline sem oferecer um indicador de foco equivalente.

Padrão de referência:

```css
:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
```

A cor e o offset devem ser testados sobre os fundos reais; o anel precisa permanecer perceptível.

### 12.2 Tecnologias assistivas

- Utilizar elementos HTML semânticos.
- Associar labels, instruções e erros aos campos.
- Comunicar atualizações dinâmicas relevantes sem anúncios excessivos.
- Identificar cabeçalhos e relações em tabelas.
- Fornecer nome acessível a botões somente com ícone.
- Esconder ícones puramente decorativos das tecnologias assistivas.
- Anunciar estados de carregamento, sucesso e erro quando forem relevantes à tarefa.

### 12.3 Tamanho de alvos e ampliação

- Alvos interativos devem atender ao critério WCAG 2.2 AA aplicável de tamanho mínimo de `24 × 24 CSS px`, respeitadas as exceções previstas na norma.
- Como padrão de usabilidade do produto, priorizar alvos de `40–44px` de altura/largura quando o tipo de controle permitir.
- Validar zoom e ampliação de texto sem perda de conteúdo ou funcionalidade.
- Testar reflow em larguras reduzidas, evitando rolagem horizontal desnecessária para conteúdo que pode ser reorganizado.

### 12.4 Movimento e percepção

- Respeitar `prefers-reduced-motion`.
- Não utilizar apenas cor, forma, som ou animação para comunicar estados.
- Evitar flashes e animações que possam causar desconforto.
- Permitir tempo suficiente para leitura e interação.

### 12.5 Testes mínimos

Antes de considerar um componente pronto, verificar:

- Contraste de texto e elementos gráficos frente à matriz WCAG 2.2 AA da Seção 3.7 (incluindo bordas interativas `>= 3:1` e anéis de foco).
- Uso integral por teclado e ordem lógica de foco.
- Visibilidade do foco nos estados default, hover, active e selected, tanto no Light Mode quanto no Dark Mode.
- Leitura com tecnologia assistiva.
- Ampliação e reflow sem corte ou sobreposição.
- Estados de erro, sucesso, vazio, carregamento (`Skeleton`) e desabilitado.
- Troca de tema entre Claro, Escuro e Sistema sem perda de estado, sem flash inicial e respeitando `prefers-reduced-motion`.
- Uso em larguras desktop, tablet e mobile.

---

## 13. Responsividade

A responsividade deve preservar a tarefa principal e a compreensão do conteúdo.

- Em mobile, empilhar grupos de campos e ações quando isso melhorar a leitura.
- Não reduzir fontes indiscriminadamente para fazer caber conteúdo.
- Em tabelas extensas, priorizar colunas essenciais ou apresentação alternativa; informar quando houver conteúdo adicional.
- Não esconder ações essenciais exclusivamente em hover.
- Em drawers, garantir que o cabeçalho, conteúdo, ações e fechamento permaneçam acessíveis.
- Em navegação compacta, manter rótulos acessíveis.
- Considerar orientação, ampliação e diferentes densidades de tela.

---

## 14. Tokens CSS e referência técnica de tema

O trecho abaixo consolida os tokens aprovados na versão 3.1 para Light Mode (`:root`) e Dark Mode (`.dark`). Os nomes podem ser adaptados à convenção do projeto, desde que a semântica e os contrastes validados permaneçam preservados.

### 14.1 Tokens CSS (`:root` e `.dark`)

```css
:root {
  color-scheme: light;

  /* Surfaces — Light */
  --color-surface-canvas: #f4f7fa;
  --color-surface-primary: #ffffff;
  --color-surface-secondary: #f8fafc;
  --color-surface-tertiary: #eef2f6;
  --color-surface-disabled: #f1f5f9;

  /* Borders — Light */
  --color-border-default: #d8e1ea; /* Estrutural / divisores */
  --color-border-strong: #78889a;  /* Controles interativos (>= 3:1) */
  --color-border-error: #dc2626;
  --color-border-success: #059669;

  /* Text — Light */
  --color-text-primary: #122538;
  --color-text-secondary: #334155;
  --color-text-muted: #526274;
  --color-text-disabled: #64748b;
  --color-text-on-brand: #ffffff;
  --color-text-on-gold: #122538;

  /* Brand — Light */
  --color-brand-blue: #1976b2;
  --color-brand-blue-interactive: #145e8f;
  --color-brand-blue-hover: #104b73;
  --color-brand-blue-active: #0c3b5c;
  --color-brand-blue-soft: #eaf3f9;
  --color-brand-navy: #122538; /* Constante institucional (nunca usar como texto no Dark Mode) */
  --color-brand-gold: #f2b705;
  --color-brand-gold-soft: #fef9c3;

  /* Semantic status — Light */
  --color-danger-bg: #fef2f2;
  --color-danger-fg: #991b1b;
  --color-danger-border: #fecaca;
  --color-danger-icon: #b91c1c;
  --color-danger-solid-bg: #b91c1c;
  --color-danger-solid-hover: #991b1b;
  --color-danger-solid-fg: #ffffff;

  --color-warning-bg: #fffbeb;
  --color-warning-fg: #713f12;
  --color-warning-border: #fde68a;
  --color-warning-icon: #b45309;

  --color-info-bg: #eff6ff;
  --color-info-fg: #1e40af;
  --color-info-border: #bfdbfe;
  --color-info-icon: #1d4ed8;

  --color-success-bg: #ecfdf5;
  --color-success-fg: #065f46;
  --color-success-border: #a7f3d0;
  --color-success-icon: #047857;

  --color-neutral-bg: #f1f5f9;
  --color-neutral-fg: #334155;
  --color-neutral-border: #cbd5e1;
  --color-neutral-icon: #475569;

  /* Interaction, Overlays & Feedback — Light */
  --color-focus-ring: #145e8f;
  --color-overlay-backdrop: rgba(18, 37, 56, 0.45);
  --color-tooltip-bg: #122538;
  --color-tooltip-fg: #ffffff;
  --color-tooltip-border: #122538;
  --color-skeleton-base: #e2e8f0;
  --color-skeleton-highlight: #f1f5f9;

  /* Elevation — Light */
  --shadow-level-1: 0 1px 2px rgba(18, 37, 56, 0.05);
  --shadow-level-2: 0 6px 16px rgba(18, 37, 56, 0.12);
  --shadow-level-3: 0 16px 36px rgba(18, 37, 56, 0.18);

  /* Typography */
  --font-family-base: Roboto, Inter, -apple-system, BlinkMacSystemFont,
    "Segoe UI", sans-serif;
  --font-size-body: 1rem;
  --line-height-body: 1.6;

  /* Spacing */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;
  --space-12: 3rem;

  /* Geometry */
  --radius-control: 8px;
  --radius-card: 12px;
  --radius-dialog: 16px;
  --radius-pill: 9999px;

  /* Motion */
  --transition-fast: 150ms ease;
  --transition-standard: 200ms ease;
}

.dark {
  color-scheme: dark;

  /* Surfaces — Dark (ardósia, sem preto puro) */
  --color-surface-canvas: #0b131e;
  --color-surface-primary: #131f2e;
  --color-surface-secondary: #1a293b;
  --color-surface-tertiary: #223449;
  --color-surface-disabled: #162232;

  /* Borders — Dark */
  --color-border-default: #34465a; /* Estrutural / divisores */
  --color-border-strong: #698099;  /* Controles interativos (>= 3:1 sobre #131F2E, #1A293B e #223449) */
  --color-border-error: #f87171;
  --color-border-success: #4ade80;

  /* Text — Dark */
  --color-text-primary: #f8fafc;
  --color-text-secondary: #d7e0ea;
  --color-text-muted: #aab8c8;
  --color-text-disabled: #74869a;
  --color-text-on-brand: #092033;
  --color-text-on-gold: #092033;

  /* Brand — Dark */
  --color-brand-blue: #66b7e8;
  --color-brand-blue-interactive: #66b7e8;
  --color-brand-blue-hover: #83c7ef;
  --color-brand-blue-active: #4fa3d9;
  --color-brand-blue-soft: #172f43;
  /* --color-brand-navy permanece #122538 (não sobrescrever no Dark Mode) */
  --color-brand-gold: #f2b705;
  --color-brand-gold-soft: #3a3008;

  /* Semantic status — Dark */
  --color-danger-bg: #421d24;
  --color-danger-fg: #fda4af;
  --color-danger-border: #73313b;
  --color-danger-icon: #f87171;
  --color-danger-solid-bg: #f87171;
  --color-danger-solid-hover: #fca5a5;
  --color-danger-solid-fg: #092033;

  --color-warning-bg: #3d2f0a;
  --color-warning-fg: #fde68a;
  --color-warning-border: #70551a;
  --color-warning-icon: #fbbf24;

  --color-info-bg: #122d45;
  --color-info-fg: #93c5fd;
  --color-info-border: #24527a;
  --color-info-icon: #60a5fa;

  --color-success-bg: #12352b;
  --color-success-fg: #86efac;
  --color-success-border: #22634c;
  --color-success-icon: #4ade80;

  --color-neutral-bg: #273547;
  --color-neutral-fg: #cbd5e1;
  --color-neutral-border: #41536a;
  --color-neutral-icon: #94a3b8;

  /* Interaction, Overlays & Feedback — Dark */
  --color-focus-ring: #83c7ef;
  --color-overlay-backdrop: rgba(4, 9, 16, 0.72);
  --color-tooltip-bg: #223449;
  --color-tooltip-fg: #f8fafc;
  --color-tooltip-border: #698099;
  --color-skeleton-base: #1a293b;
  --color-skeleton-highlight: #263950;

  /* Elevation — Dark (contida; profundidade apoiada em superfície + borda) */
  --shadow-level-1: none;
  --shadow-level-2: 0 8px 20px rgba(4, 9, 16, 0.45);
  --shadow-level-3: 0 20px 44px rgba(4, 9, 16, 0.62);
}

/* Transição seletiva apenas em propriedades cromáticas dos containers/controles */
.theme-surface,
.theme-control {
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast);
}

:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### 14.2 Referência de inicialização sem flash e gerenciamento em React

**1. Inicialização anterior ao primeiro paint (`index.html` / script estático compatível com CSP):**

```javascript
(function initThemePreference() {
  const STORAGE_KEY = 'acolherdigital.theme-preference';
  let pref = 'system';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      pref = saved;
    }
  } catch (_) {}

  const systemDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDarkMode = pref === 'dark' || (pref === 'system' && systemDark);
  document.documentElement.classList.toggle('dark', isDarkMode);
})();
```

**2. Sincronização reativa em React (sem reload, sem remontagem e com cleanup de listener):**

```javascript
const STORAGE_KEY = 'acolherdigital.theme-preference';

function resolveIsDark(preference) {
  if (preference === 'dark') return true;
  if (preference === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

// Dentro do ThemeProvider (montado uma única vez no topo da aplicação):
// - Ao alterar `preference` ('light' | 'dark' | 'system'):
//   1. Persistir em localStorage.setItem(STORAGE_KEY, preference)
//   2. Executar document.documentElement.classList.toggle('dark', resolveIsDark(preference))
// - Quando `preference === 'system'`:
//   const mq = window.matchMedia('(prefers-color-scheme: dark)');
//   const onChange = (e) => document.documentElement.classList.toggle('dark', e.matches);
//   mq.addEventListener('change', onChange);
//   return () => mq.removeEventListener('change', onChange);
```

**Nota de implementação:** nunca declarar cores fixas em componentes quando existir token semântico correspondente. Botões primários devem sempre consumir `--color-brand-blue-interactive` + `--color-text-on-brand`, e botões institucionais dourados (raros) `--color-brand-gold` + `--color-text-on-gold`, garantindo contraste validado automaticamente nos dois temas.

---

## 15. Diretrizes de conteúdo e microcopy

A linguagem da interface deve ser clara, respeitosa e objetiva.

- Preferir verbos específicos: “Salvar alterações”, “Vincular profissional”, “Baixar documento”.
- Evitar mensagens vagas como “Ocorreu um erro” sem explicar o que falhou e o que pode ser feito.
- Não utilizar linguagem alarmista para falhas recuperáveis.
- Não utilizar diminutivos ou expressões infantilizadas.
- Diferenciar “não existem registros” de “não foi possível carregar os registros”.
- Evitar siglas não explicadas quando o público usuário puder não conhecê-las.
- Não afirmar que uma ação foi concluída antes da confirmação técnica.

---

## 16. Critérios de qualidade e aceite

Uma tela ou componente pode ser considerado alinhado ao Design System quando:

1. Utiliza tokens de cor, tipografia, espaçamento e geometria existentes.
2. Mantém a hierarquia visual e a identidade institucional.
3. Possui estados aplicáveis documentados e implementados.
4. Apresenta contraste adequado nos temas suportados.
5. É operável por teclado e possui foco visível.
6. Possui nomes, rótulos e mensagens acessíveis.
7. Continua utilizável com ampliação e em larguras menores.
8. Comunica corretamente carregamento, sucesso, erro e persistência, quando aplicável.
9. Não expõe dados pessoais ou clínicos além do necessário ao contexto.
10. Não altera regras de negócio, critérios clínicos, permissões ou fluxos funcionais por decisão exclusivamente visual.

### 16.1 Revisão antes da publicação

Antes de publicar uma mudança visual relevante:

- Conferir tema claro e escuro (incluindo alternância entre **Claro**, **Escuro** e **Sistema** sem flash inicial e sem perda de estado de formulários, filtros, abas, scroll ou drawers).
- Validar a matriz de contraste WCAG 2.2 AA para textos, estados interativos (hover, focus, active, selected, error, success), bordas de controle (`>= 3:1`) e ícones funcionais.
- Testar desktop, tablet e mobile.
- Testar teclado e tecnologia assistiva.
- Revisar textos, rótulos e mensagens.
- Validar os estados vazios, de erro, carregamento (`Skeleton`) e desabilitado.
- Confirmar que não foram introduzidos controles flutuantes de tema fora de `Meu Perfil → Preferências de Interface`.
- Confirmar que registros e dados do usuário não são perdidos em fluxos com formulário.
- Solicitar validação dos responsáveis clínicos para qualquer representação visual que possa ser interpretada como prioridade, gravidade ou classificação assistencial.

---

## 17. Limites do Design System

Este documento define padrões de apresentação e interação. Ele não substitui:

- Requisitos funcionais e regras de negócio.
- Protocolos clínicos ou critérios de classificação de risco.
- Definições da coordenação clínica e administrativa.
- Políticas institucionais de acesso, retenção e segurança da informação.
- Análise jurídica ou avaliação formal de conformidade com a LGPD.
- Testes de segurança, privacidade ou acessibilidade da aplicação implementada.

Quando houver conflito entre uma orientação visual e uma regra clínica, administrativa, legal ou de segurança aprovada, a regra competente deve prevalecer. O Design System deverá ser atualizado para documentar a decisão.

---

**Fim do documento — Design System AcolherDigital v3.1.**
