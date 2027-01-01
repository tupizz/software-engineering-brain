# FSA2 Capítulo 3: Modularidade

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 72–97 (PDF 72–97)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch03-modularity
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 17/26 extracted

> **Resumo direto:** Sistemas de software tendem naturalmente à entropia a menos que arquitetos invistam energia contínua em modularidade — o agrupamento lógico de código relacionado, distinto de separação física ou granularidade ('abrace a modularidade, mas tenha cuidado com a granularidade'). Três pilares independentes de linguagem transformam modularidade em engenharia mensurável: Coesão (escala de 7 níveis de Constantine e Yourdon mais LCOM/LCOM96b), Acoplamento e Métricas Derivadas (acoplamento Aferente/Eferente Ca/Ce, Abstração A, Instabilidade I e Distância da Sequência Principal D = |A + I − 1| de Robert C. Martin revelando as Zonas da Dor e de Inutilidade) e Conascência de Meilir Page-Jones (9 formas estáticas/dinâmicas regidas por Força, Localidade e Grau).

## §3.1 · Modularidade vs. Granularidade, Entropia de Software e Evolução dos Módulos (pp. 72–77)

> **Ideia simples:** Modularidade é como você agrupa logicamente código relacionado para resistir à entropia estrutural; granularidade é o tamanho em que você fatia essas peças. Fatiar sistemas de forma excessivamente fina (má granularidade) cria Grandes Bolas de Lama Distribuídas — portanto, abrace a modularidade lógica mantendo atenção rigorosa à granularidade e ao acoplamento.

Abrindo com a frase de 1978 de Glenford J. Myers ('95% das palavras escritas sobre arquitetura exaltam os benefícios da modularidade e pouco ou nada dizem sobre como alcançá-la'), Richards e Ford enquadram a modularidade via física: sistemas complexos tendem à **entropia (desordem)** a menos que arquitetos gastem energia contínua preservando a estrutura. Crucialmente, modularidade é uma **característica arquitetural implícita** — quase nenhum stakeholder pede explicitamente fronteiras modulares limpas, mas bases sustentáveis desmoronam sem elas.

A Seção 3.1 separa dois termos constantemente confundidos: **modularidade** significa organizar o sistema em partes lógicas bem delimitadas, enquanto **granularidade** diz respeito ao *tamanho* de cada peça ou serviço. Mark Richards sintetiza o alerta: *'Abrace a modularidade, mas tenha cuidado com a granularidade.'* Granularidade equivocada acopla serviços entre si e gera Arquitetura Espaguete, Monólitos Distribuídos e a Grande Bola de Lama Distribuída. A Seção 3.2 define modularidade como **agrupamento lógico de código relacionado** (classes em OO, funções em linguagens estruturadas/funcionais, `package` em Java, `namespace` em .NET) independente de separação física — pois particionamento lógico frouxo dentro de um monólito bloqueia qualquer refatoração arquitetural futura.

Dois quadros históricos explicam por que linguagens modernas misturam vários mecanismos de empacotamento (pp. 75–77): (1) **Reutilização Modular Antes das Classes** — após o artigo de Edsger Dijkstra (março de 1968, ACM) 'Go To Statement Considered Harmful' impulsionar a programação estruturada (Pascal, C), a breve era das linguagens modulares em meados dos anos 1980 (Modula de Niklaus Wirth, Ada) introduziu módulos antes das classes OO, e linguagens como Java mantiveram pacotes e classes juntos; e (2) **Uma Linguagem Sem Conflitos de Nomes: Java 1.0** — o Java 1.0 exigia correspondência exata entre `package` e diretórios do sistema operacional para impedir classes homônimas (ex.: `Order` de catálogo vs. `Order` de instalação), até o Java 1.2 introduzir arquivos `.jar` no classpath, quebrando a garantia e criando uma década de conflitos de classloader.

### Princípio: Abrace a Modularidade Lógica; Proteja a Granularidade Contra a Entropia
- **Regra:** Estabeleça fronteiras lógicas nítidas e namespaces no código antes de dividir implantações físicas, avaliando a granularidade pelo acoplamento entre módulos em vez de perseguir serviços minúsculos.
- **Por que vale:** Modularidade lógica combate a entropia com baixo custo dentro de uma única unidade de implantação, enquanto granularidade física hiperfragmentada prematura transforma chamadas locais em acoplamentos distribuídos frágeis.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Cita Glenford J. Myers (Composite/Structured Design, 1978) sobre elogios à modularidade sem ensinar como alcançá-la, comparando degradação de software à entropia física que exige energia contínua (pp. 72–73).
- Classifica modularidade como característica arquitetural implícita raramente pedida de forma explícita pelo negócio (p. 73).
- Distingue modularidade (dividir em partes lógicas) de granularidade (tamanho dessas partes) com a frase de Mark Richards 'Abrace a modularidade, mas tenha cuidado com a granularidade', citando Arquitetura Espaguete, Monólitos Distribuídos e Grande Bola de Lama Distribuída (p. 73).
- Define modularidade como agrupamento lógico independente de separação física (pp. 74, 76), com quadros históricos sobre o artigo GOTO de Dijkstra (1968) / Modula / Ada (pp. 75–76) e pacotes de diretórios do Java 1.0 vs. conflitos de JAR/classloader no Java 1.2 (p. 77).

**Inferência:**
- Uma equipe incapaz de manter modularidade lógica limpa em pacotes/namespaces num único repositório não ganhará modularidade magicamente subindo 15 containers Docker — apenas adicionará latência de rede ao mesmo grafo emaranhado.
- Disciplina explícita de namespaces (como `com.company.catalog.order` vs. `com.company.install.order`) evita deriva semântica entre contextos delimitados muito antes da separação em serviços.

*O blueprint de refatoração de fronteiras de pacotes abaixo é um exemplo criado ilustrando modularidade lógica sem separação física prematura.*

### Exemplo Prático (Criado): Corrigindo Granularidade e Colisões de Namespace Antes de Extrair Qualquer Microsserviço
- **Cenário:** Um monólito tem um `OrderService` misturando pedidos de catálogo e ordens de instalação em campo, e a liderança propõe quebrá-lo imediatamente em 8 microsserviços minúsculos.
- **Implementação:** Primeiro imponha modularidade lógica com namespaces de domínio distintos dentro do monólito e meça o acoplamento entre pacotes antes de definir a granularidade física.

```text
BEFORE (Entangled + Name Collision):
  com.acme.orders.Order          // mixes pricing, catalog SKU, & technician dispatch

AFTER (Logical Modularity First, Coarse Safe Granularity):
  com.acme.catalog.order         // CatalogOrder + internal repos (package-private)
  com.acme.installation.order    // InstallationOrder + internal dispatch (package-private)
  Boundary rule: only public facade DTOs cross between catalog and installation.
```

- **Resultado:** Zero chamadas distribuídas ruidosas de monólito distribuído, zero colisão semântica de `Order` e acoplamento entre módulos comprovadamente baixo antes mesmo de decidir se a extração física se justifica.

### Como Aplicar
1. Audite pacotes/namespaces de alto nível para verificar se o código está agrupado logicamente por domínio ou jogado em pastas genéricas.
2. Imponha regras de visibilidade e encapsulamento (package-private, módulos internos, exports públicos explícitos) para que fronteiras lógicas resistam à entropia.
3. Antes de extrair qualquer módulo para um serviço implantável separado, teste se essa granularidade cria chamadas síncronas excessivas com módulos vizinhos.
4. Reserve energia arquitetural contínua (refatorações programadas + regras de dependência no CI) para combater a entropia.
- **Onde usar:** Organização de monólitos, estrutura inicial de repositórios greenfield e avaliações prévias antes de migrar para arquiteturas distribuídas.
- **Quando NÃO usar:** Não confunda hierarquias profundas de pastas ou dezenas de pequenos pacotes com modularidade real se eles continuarem se importando em ciclos.
- **Verificação:** Cada módulo de domínio pode ser entendido e testado por sua fachada pública sem importar classes internas de módulos irmãos?

### Trade-Offs e Erros Comuns
- **Serviços de granularidade fina vs. módulos mais grossos e coesos?** Granularidade mais fina permite deploys menores independentes, mas eleva tráfego de rede, transações distribuídas e o risco de Monólito Distribuído sempre que lógica/dados coesos são partidos entre processos.
- [Erro comum] Equiparar modularidade a microsserviços físicos ignorando granularidade — produzindo uma Grande Bola de Lama Distribuída.
- [Erro comum] Supor que fronteiras modulares limpas se mantêm sozinhas sem investimento contínuo de energia contra a entropia de software.

### Links
- [extends] **arch-hard-parts/service-granularity**: Software Architecture: The Hard Parts expande o alerta de granularidade de Mark Richards em Desintegradores e Integradores explícitos de Granularidade de Serviços.
- [extends] **philosophy-design/modules-should-be-deep**: O princípio de módulos profundos de Ousterhout reforça por que módulos hiperfragmentados prejudicam a legibilidade e aumentam o acoplamento.

- **Termos de busca:** modularity versus granularity entropy Glenford Myers Mark Richards beware granularity spaghetti architecture distributed monolith big ball of mud package namespace Modula Ada Dijkstra GOTO Java 1.0 JAR classloader

---

## §3.2 · Medindo Coesão: Os Sete Níveis de Constantine e LCOM / LCOM96b (pp. 78–84)

> **Ideia simples:** Coesão mede o quanto as partes dentro de um módulo pertencem juntas — variando da melhor (Funcional) até a pior (Coincidental). Como dividir um módulo realmente coeso apenas aumenta o acoplamento, arquitetos combinam julgamento de domínio com a métrica estrutural LCOM (Lack of Cohesion in Methods) para flagrar classes inchadas cujos métodos operam em grupos independentes de campos.

Coesão mede o grau em que as partes de um módulo devem permanecer juntas — ancorada no alerta de Larry Constantine (*Structured Design*): *'Tentar dividir um módulo coeso resultaria apenas em maior acoplamento e menor legibilidade.'* A ciência da computação ordena a coesão em **sete níveis do melhor para o pior** (pp. 78–79): (1) **Funcional** (todas as partes são essenciais para um único propósito), (2) **Sequencial** (saída de uma parte alimenta a entrada da seguinte), (3) **Comunicacional** (partes operam sobre a mesma informação/registro em cadeia, ex.: gravar no banco e enviar e-mail), (4) **Procedural** (precisam executar em uma ordem específica), (5) **Temporal** (agrupadas apenas por rodarem no mesmo momento, ex.: inicialização no startup), (6) **Lógica** (relacionadas por categoria lógica, não funcional — exemplo clássico: `StringUtils` em Java) e (7) **Coincidental** (elementos sem relação jogados no mesmo arquivo — o pior nível).

Como coesão exige julgamento arquitetural, Richards e Ford analisam o caso `Customer Maintenance` (`add/update/get/notify customer` + `get/cancel customer orders`) vs. separar `Order Maintenance` (pp. 79–81): a escolha depende de três perguntas de trade-off: (a) Essas são as únicas duas operações de pedido? (b) `Customer Maintenance` deve crescer muito? (c) Separar `Order Maintenance` exigiria forte acoplamento de volta aos dados do cliente? Para medir *falta de coesão estrutural*, Chidamber e Kemerer criaram **LCOM** (Eq. 3-1: $|P|-|Q|$ se $|P|>|Q|$, senão $0$) e **LCOM96b** (Eq. 3-2), definida de forma clara como *'a soma dos conjuntos de métodos não compartilhados por meio do compartilhamento de campos'*. A Figura 3-1 contrasta três classes: **Classe X** (LCOM baixo — boa coesão estrutural), **Classe Y** (LCOM alto — três pares isolados campo/método que podem virar três classes) e **Classe Z** (mista — `C`/`m3()` pode ser extraído). Ecoando a Segunda Lei ('porquê' acima do 'como'), o LCOM detecta apenas falta de coesão *estrutural*, nunca se peças fazem sentido *logicamente* juntas (p. 84).

### Princípio: Busque Coesão Funcional; Use LCOM como Sinal Estrutural, Não Oráculo Cego
- **Regra:** Mantenha operações juntas quando dividi-las criar acoplamento entre módulos (regra de Constantine) e use pontuações altas de LCOM para sinalizar classes 'deus/utilitárias' incidentalmente acopladas para extração guiada pelo domínio.
- **Por que vale:** LCOM alto flagra com confiabilidade agrupamentos estruturais incidentais (como as Classes Y e Z da Fig. 3-1), mas o julgamento humano continua indispensável porque o LCOM não avalia coesão lógica do domínio.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Cita Larry Constantine (Structured Design): dividir um módulo coeso aumenta o acoplamento e reduz a legibilidade (p. 78).
- Define a escala de 7 níveis de coesão do melhor ao pior: Funcional, Sequencial, Comunicacional, Procedural, Temporal, Lógica (citando `StringUtils` em Java) e Coincidental (pp. 78–79).
- Analisa o trade-off de divisão entre `Customer Maintenance` e `Order Maintenance` via 3 perguntas diagnósticas (pp. 79–81).
- Apresenta LCOM v1 (Eq. 3-1) e LCOM96b (Eq. 3-2) de Chidamber e Kemerer, definindo LCOM como 'a soma dos conjuntos de métodos não compartilhados via compartilhamento de campos' e ilustrando Classes X, Y e Z na Figura 3-1 (pp. 81–83).
- Alerta que LCOM encontra apenas falta de coesão estrutural e não determina se as peças se encaixam logicamente — conectando-se à Segunda Lei (p. 84).

**Inferência:**
- Rodar análise de LCOM em classes legadas durante a descoberta pré-migração destaca instantaneamente classes 'helper' ou 'manager' que unem silenciosamente dois domínios distintos.
- Não saia dividindo cegamente utilitários de coesão `Lógica` como `StringUtils` em microarquivos a menos que gerem acoplamento de deploy entre domínios — aplique pensamento de trade-off à escala de 7 níveis.

*O diagnóstico LCOM e a refatoração de `CustomerAccountManager` abaixo são um exemplo criado demonstrando como o padrão da Classe Z da Fig. 3-1 aparece em produção.*

### Exemplo Prático (Criado): Usando LCOM para Dividir uma Classe Manager Legada Incidentalmente Acoplada (Padrão Classe Z)
- **Cenário:** Durante uma refatoração para monólito modular, a análise estática sinaliza `CustomerAccountManager` com LCOM elevado.
- **Implementação:** Inspecione as arestas de acesso campo→método exatamente como na Figura 3-1 para separar clusters coesos de apêndices isolados.

```text
Field-Method Graph in CustomerAccountManager (matches Fig. 3-1 Class Z):
  Fields: [customerRepo (A), auditLog (B), smtpClient (C)]
  Edges:
    updateProfile() -> uses A, B
    deactivate()    -> uses A, B
    sendPromoEmail()-> uses C ONLY   <-- Disjoint component (elevates LCOM)

Refactor:
  1. Keep CustomerProfileService (fields A, B; methods updateProfile, deactivate -> cohesive, low LCOM)
  2. Extract MarketingMailer (field C; method sendPromoEmail -> independent module)
```

- **Resultado:** Mudanças em templates de e-mail promocional deixam de acionar testes de regressão ou deploys na lógica crítica de contas de clientes.

### Como Aplicar
1. Classifique módulos suspeitos na escala de 7 níveis de Constantine (mire Funcional/Sequencial/Comunicacional; sinalize Coincidental e depósitos Lógicos inchados).
2. Execute análise estática de LCOM/LCOM96b para detectar classes com ilhas desconexas de campos/métodos (Classes Y e Z da Fig. 3-1).
3. Antes de dividir qualquer módulo, faça as três perguntas de trade-off Customer/Order (número de operações, crescimento esperado, custo de acoplamento cruzado).
4. Extraia apenas sub-responsabilidades genuinamente disjuntas para reduzir acoplamento sem violar o alerta de Constantine.
- **Onde usar:** Compreensão de bases legadas, refatoração para monólito modular e desacoplamento de classes utilitárias compartilhadas antes de extrair serviços.
- **Quando NÃO usar:** Não aplique LCOM mecanicamente a módulos funcionais sem estado ou DTOs/records puros onde métricas de compartilhamento de campos geram ruído sem sentido.
- **Verificação:** Após refatorar uma classe com LCOM alto, verifique se o LCOM caiu próximo de 0 E se o acoplamento entre classes não disparou.

### Trade-Offs e Erros Comuns
- **Manter operações de `Order` em `Customer Maintenance` vs. separar em `Order Maintenance`?** Mantê-las juntas evita acoplamento entre módulos se o comportamento de pedidos for pequeno e dependente de dados do cliente; separar compensa assim que qualquer um dos domínios crescer de forma independente.
- [Erro comum] Fragmentar excessivamente um módulo funcionalmente coeso apenas para cumprir um limite arbitrário de linhas, aumentando acoplamento e reduzindo legibilidade.
- [Erro comum] Tratar LCOM como prova absoluta de design lógico ruim sem investigar o *porquê* de o código ter sido estruturado assim.

### Links
- [extends] **legacy-code/this-class-is-too-big-and-i-dont-want-it-to-get-any-bigger**: A heurística de agrupamento de responsabilidades de Feathers em Working Effectively with Legacy Code espelha diretamente o agrupamento campo-método do LCOM para quebrar classes monstruosas.
- [prerequisite] **fundamentos-arq/component-based-thinking**: A análise de coesão embasa diretamente a descoberta iterativa de componentes e o refinamento de responsabilidades no Capítulo 8.

- **Termos de busca:** cohesion Larry Constantine functional sequential communicational procedural temporal logical StringUtils coincidental Customer Maintenance Order Maintenance Chidamber Kemerer LCOM LCOM96b Fig 3-1 coesao

---

## §3.3 · Acoplamento (Ca/Ce), Abstração (A), Instabilidade (I) e Distância da Sequência Principal (D) (pp. 84–89)

> **Ideia simples:** Grafos de chamadas tornam o acoplamento matematicamente mensurável: conte dependências de entrada (Aferente, Ca) e de saída (Eferente, Ce), combine com a proporção de abstrações (A) e a volatilidade (I), e plote a Distância da Sequência Principal D = |A + I − 1| para detectar se um módulo caiu na Zona da Dor (código concreto rígido de que todos dependem) ou na Zona de Inutilidade (código abstraído demais que ninguém usa).

Com base em teoria dos grafos e em *Structured Design* (1979) de Yourdon e Constantine, Richards e Ford definem as duas contagens centrais de acoplamento (pp. 84–85): **Acoplamento aferente ($C^a$)** = número de conexões de *entrada* para um artefato de código, e **Acoplamento eferente ($C^e$)** = número de conexões de *saída* para outros artefatos. Um quadro dedicado (p. 85) explica a semelhança confusa dos nomes (herdados da simetria matemática) e dá dois mnemônicos: **a** vem antes de **e** assim como *entrada (incoming)* vem antes de *saída (outgoing)*, e **e** de *eferente* lembra **e** de *exit* (saída).

Sobre $C^a$ e $C^e$, as métricas derivadas de Robert C. Martin quantificam o equilíbrio estrutural (pp. 85–89): (1) **Abstração** (Eq. 3-3): $A = \frac{\sum m^a}{\sum m^c + \sum m^a}$, proporção de artefatos abstratos (interfaces, classes abstratas) sobre o total — contrastando um `main()` único de 5.000 linhas ($A \approx 0$) com labirintos como `AbstractSingletonProxyFactoryBean` ($A \approx 1$); (2) **Instabilidade** (Eq. 3-4): $I = \frac{C^e}{C^e + C^a}$, medindo volatilidade — um módulo com muitas chamadas de saída ($I \to 1$) quebra facilmente quando dependências mudam; e (3) **Distância da Sequência Principal** (Eq. 3-5): $D = |A + I - 1|$ (Figuras 3-2, 3-3 e 3-4). Plotar $A$ (eixo y) vs. $I$ (eixo x) traça a diagonal ideal **Sequência Principal** ($D = 0$). Módulos no canto superior direito ($A \approx 1, I \approx 1$) entram na **Zona de Inutilidade** (abstração excessiva, difícil de usar); módulos no canto inferior esquerdo ($A \approx 0, I \approx 0$) entram na **Zona da Dor** (código concreto rígido de que muitos dependem, frágil e caro para manter). Por fim, o quadro **Limitações das Métricas** (p. 89) alerta que métricas estruturais exigem interpretação humana: assim como a Complexidade Ciclomática não distingue complexidade *essencial* de *acidental*, $D$ é linha de base e gatilho de função de aptidão, não dogma cego.

No quadro *As Limitações das Métricas* (p. 89), Richards e Ford observam que métricas de análise de software são muito mais **'brandas/suaves'** que as de outras engenharias e exigem sempre interpretação humana. Usando a **Complexidade Ciclomática** como exemplo, distinguem explicitamente **complexidade essencial** (*o código é complexo porque o problema subjacente é complexo*) de **complexidade acidental** (*o código é mais complexo do que precisa ser*) — distinção que nenhuma métrica calcula sozinha, embora baselines continuem vitais.

### Princípio: Equilibre Abstração e Instabilidade ao Longo da Sequência Principal
- **Regra:** Mantenha módulos estáveis muito referenciados (I baixo) suficientemente abstratos (A alto) para evitar a Zona da Dor, mantenha implementações concretas nas folhas voláteis (I alto, A baixo) e interprete baselines de D junto ao contexto de domínio.
- **Por que vale:** Módulos concretos com alto acoplamento aferente resistem dolorosamente a mudanças porque cada edição propaga impacto a dezenas de chamadores, enquanto módulos muito abstratos sem chamadores cobram custo de indireção sem valor.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define acoplamento Aferente ($C^a$, entrada) e Eferente ($C^e$, saída) a partir de Yourdon e Constantine (1979) com o quadro de mnemônicos a-antes-de-e / e=exit (pp. 84–85).
- Apresenta Abstração (Eq. 3-3, contrastando um `main()` de 5.000 linhas vs. `AbstractSingletonProxyFactoryBean`), Instabilidade (Eq. 3-4) e Distância da Sequência Principal $D = |A + I - 1|$ (Eq. 3-5) de Robert C. Martin (pp. 85–87).
- Ilustra a Sequência Principal (Fig. 3-2), o cálculo normalizado da Distância $D$ para uma classe candidata (Fig. 3-3) e as Zonas de Inutilidade (superior direito) e da Dor (inferior esquerdo) (Fig. 3-4, pp. 87–89).
- Inclui o quadro 'Limitações das Métricas' explicando que métricas exigem interpretação humana — ex.: Complexidade Ciclomática não distingue complexidade essencial de acidental — recomendando baselines e funções de aptidão (p. 89).
- No quadro 'As Limitações das Métricas' (p. 89), observa que métricas de software são mais brandas que em outras engenharias e define explicitamente complexidade essencial (o código é complexo porque o problema subjacente é complexo) vs. complexidade acidental (o código é mais complexo do que precisa ser).

**Inferência:**
- Note uma exceção prática onde a Zona da Dor é aceitável: tipos utilitários ultrastáveis (como `String` ou value objects `Money`) que quase nunca mudam — exatamente o motivo pelo qual o quadro 'Limitações das Métricas' alerta contra regras numéricas cegas sem contexto.
- Acompanhar a tendência de $D$ por pacote no CI (como no Exemplo 6-3 do Cap. 6) detecta deriva arquitetural cedo quando um pacote central acumula chamadores concretos sem interfaces de costura.

*O cálculo numérico para três módulos (`PaymentCore`, `TaxRuleEngine`, `OverEngineeredFactory`) abaixo é um exemplo criado aplicando as Equações 3-3, 3-4 e 3-5.*

### Exemplo Prático (Criado): Calculando A, I e D para Diagnosticar Três Pacotes Reais
- **Cenário:** Antes de reescrever o módulo de cobrança, um arquiteto audita três pacotes com métricas estáticas de dependência para priorizar refatorações.
- **Implementação:** Aplique as contagens de elementos abstratos/concretos e arestas de entrada/saída nas Equações 3-3, 3-4 e 3-5.

```text
1. PaymentCore:  m_a=1, m_c=19 -> A = 1/20 = 0.05 | Ca=28, Ce=2 -> I = 2/30 = 0.07
   D = |0.05 + 0.07 - 1| = 0.88  ==> ZONE OF PAIN (rigid concrete core depended on by 28 callers!)

2. TaxRuleEngine: m_a=4, m_c=6 -> A = 4/10 = 0.40 | Ca=6, Ce=9  -> I = 9/15 = 0.60
   D = |0.40 + 0.60 - 1| = 0.00  ==> ON MAIN SEQUENCE (healthy balance)

3. LegacyAdapterSPI: m_a=9, m_c=1 -> A = 0.90 | Ca=1, Ce=9 -> I = 0.90
   D = |0.90 + 0.90 - 1| = 0.80  ==> ZONE OF USELESSNESS (over-abstracted boilerplate)
```

- **Resultado:** O arquiteto prioriza introduzir interfaces estáveis em `PaymentCore` (tirando-o da Zona da Dor) e remover abstrações mortas em `LegacyAdapterSPI`, deixando `TaxRuleEngine` intacto.

### Como Aplicar
1. Execute um analisador estático (JDepend, ArchUnit, NDepend ou ferramenta de grafo da linguagem) para extrair $C^a$, $C^e$, $A$, $I$ e $D$ por pacote/módulo.
2. Sinalize módulos com $D > 0.5$ e identifique o quadrante: inferior esquerdo (Zona da Dor) vs. superior direito (Zona de Inutilidade).
3. Filtre pacotes utilitários intencionalmente estáveis (verificação essencial vs. acidental) antes de agendar refatorações.
4. Traga módulos da Zona da Dor para a Sequência Principal introduzindo interfaces limpas ou dividindo responsabilidades; simplifique módulos da Zona de Inutilidade removendo camadas ociosas.
5. Registre baselines de $D$ como funções de aptidão automatizadas no CI (Cap. 6) para detectar regressões cedo.
- **Onde usar:** Avaliações de dívida técnica, auditorias de bases antes de migrações e pipelines de governança arquitetural automatizada.
- **Quando NÃO usar:** Não imponha um corte rígido `D < 0.2` cegamente em todo pacote — primitivos de domínio estáveis e DTOs ficam legitimamente próximos de `(A=0, I=0)`.
- **Verificação:** Seus pacotes de negócio mutáveis centrais mantêm $D$ próximo da Sequência Principal (ex.: $\le 0.4$) com exceções documentadas para pacotes estáveis de value objects?

### Trade-Offs e Erros Comuns
- **Adicionar interfaces para reduzir rigidez na Zona da Dor vs. arriscar indireção na Zona de Inutilidade?** Introduzir abstrações onde muitos chamadores dependem de comportamento volátil protege contra efeitos cascata, enquanto criar interfaces especulativas de implementação única em toda parte infla a navegação sem retorno.
- [Erro comum] Confundir acoplamento Aferente ($C^a$, entrada) com Eferente ($C^e$, saída) e inverter o cálculo de Instabilidade.
- [Erro comum] Usar Complexidade Ciclomática ou Distância $D$ como KPI punitivo sem separar complexidade essencial do domínio da complexidade acidental.

### Links
- [extends] **fundamentos-arq/measuring-and-governing-architecture-characteristics**: O Capítulo 6 transforma a Distância da Sequência Principal diretamente em código de função de aptidão no CI (Exemplo 6-3).
- [extends] **philosophy-design/shallow-modules**: Os wrappers pass-through rasos de Ousterhout espelham a Zona de Inutilidade de Robert C. Martin — abstração excessiva que adiciona complexidade sem ocultá-la.

- **Termos de busca:** afferent efferent coupling Ca Ce Yourdon Constantine Robert C Martin abstractness instability distance main sequence D=|A+I-1| zone of pain zone of uselessness AbstractSingletonProxyFactoryBean limitations of metrics essential accidental complexity Fig 3-2 Fig 3-3 Fig 3-4

---

## §3.4 · Conascência (Estática vs. Dinâmica, Força, Localidade, Grau) e Ponte para Componentes (pp. 90–97)

> **Ideia simples:** Conascência oferece aos arquitetos um vocabulário preciso para acoplamento (como Padrões de Projeto fazem para estrutura): dois componentes são conascentes se alterar um exigir alterar o outro para manter o sistema correto. Prefira formas estáticas fracas (Nome, Tipo) a formas dinâmicas fortes em tempo de execução (Execução, Tempo, Valor, Identidade) e use formas mais fracas quanto maior for a distância entre fronteiras de módulos.

Criada por Meilir Page-Jones (*What Every Programmer Should Know about Object-Oriented Design*, 1996) e repopularizada por Jim Weirich ('Connascence Examined', 2012), a **conascência** não é uma métrica numérica como $C^a$/$C^e$ — é um vocabulário preciso que classifica nove tipos de acoplamento em duas famílias (pp. 90–93). **Conascência estática** é detectável no código-fonte: (1) **Nome (CoN)** — concordar com o nome de uma entidade (mais fraca, trivial de refatorar em IDEs); (2) **Tipo (CoT)** — concordar com o tipo (linguagens tipadas ou especificações seletivas como Clojure Spec); (3) **Significado / Convenção (CoM)** — concordar com valores mágicos (ex.: `TRUE = 1`, `FALSE = 0`); (4) **Posição (CoP)** — concordar com a ordem de parâmetros (ex.: `updateSeat("14D", "Ford, N")` trocando nome e assento mesmo com tipos `String` válidos); e (5) **Algoritmo (CoA)** — concordar com o mesmo algoritmo (ex.: hash de autenticação cliente/servidor). **Conascência dinâmica** ocorre em tempo de execução e é muito mais difícil de rastrear: (6) **Execução (CoE)** — a ordem das chamadas importa (trecho da p. 92: chamar `email.send()` antes de `email.setSubject("whoops")`); (7) **Tempo (CoT)** — o momento de execução importa (race conditions entre threads); (8) **Valor (CoV)** — múltiplos valores precisam mudar juntos atomicamente (quatro cantos de um retângulo ou transações distribuídas em múltiplos bancos); e (9) **Identidade (CoI)** — múltiplos componentes precisam referenciar exatamente a mesma instância (ex.: uma fila distribuída compartilhada).

A conascência torna-se acionável por meio de **três propriedades** (pp. 93–96): (1) **Força** (Fig. 3-5) — ordenada da mais fraca no topo (`Name → Type → Meaning → Algorithm → Position`) até as dinâmicas mais fortes (`Execution → Timing → Value → Identity`), com seta orientando *'Refatore nesta direção'* (ex.: trocar strings mágicas de CoM por constantes nomeadas = CoN); (2) **Localidade** — proximidade no código (formas mais fortes dentro do *mesmo* módulo encapsulado são toleráveis, mas perigosas atravessando fronteiras — antecipando o conceito de **Bounded Context** do DDD); e (3) **Grau** — quantos componentes são impactados. Juntas, fundamentam as **três diretrizes de Page-Jones** (minimizar conascência global encapsulando, minimizar a que cruza fronteiras e maximizar a interna) e as **duas regras de Jim Weirich** (**Regra do Grau**: converter formas fortes em fracas; **Regra da Localidade**: quanto maior a distância, mais fraca deve ser a conascência). A Seção 3.4 (p. 97) faz a ponte de módulos para **componentes**, aprofundados no Capítulo 8 após as características arquiteturais (Caps. 4–7).

### Princípio: Regras de Grau e Localidade de Weirich (Refatore Subindo a Escada da Conascência)
- **Regra:** Mantenha conascência forte/dinâmica estritamente dentro de fronteiras encapsuladas (alta localidade); sempre que o acoplamento cruzar fronteiras de módulos ou serviços, refatore subindo para formas estáticas fracas (Nome e Tipo).
- **Por que vale:** Conascência estática é visível a compiladores e IDEs e barata de evoluir, enquanto conascência dinâmica atravessando módulos remotos causa falhas silenciosas em produção, race conditions e fragilidade em transações distribuídas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Credita a Meilir Page-Jones (1996) a definição de conascência como vocabulário preciso de acoplamento: dois componentes são conascentes se mudar um exigir mudar o outro para manter a correção (p. 90).
- Cataloga 5 tipos Estáticos — Nome, Tipo (citando Clojure Spec), Significado/Convenção (`TRUE=1`), Posição (`updateSeat("14D", "Ford, N")`), Algoritmo (hash de segurança cliente/servidor) — e 4 Dinâmicos — Execução (trecho `email.send()` antes de `email.setSubject("whoops")` na p. 92), Tempo (race conditions), Valor (cantos de um retângulo e transações distribuídas) e Identidade (fila distribuída compartilhada) (pp. 90–93).
- Apresenta Força (Fig. 3-5, ordenando Name→Type→Meaning→Algorithm→Position→Execution→Timing→Value→Identity com 'Refactor this direction'), Localidade (ligando explicitamente ao Bounded Context do DDD) e Grau (pp. 93–96).
- Cita as 3 regras de modularidade de Page-Jones e as 2 regras de Jim Weirich ('Connascence Examined', 2012): Regra do Grau e Regra da Localidade, destacando o ganho de vocabulário em code reviews ('refatore CoM para CoN') (pp. 96–97).
- Faz a ponte de módulos para componentes na Seção 3.4 (p. 97).

**Inferência:**
- Conascência de Posição em arrays CSV/JSON ou construtores com várias strings é um dos bugs mais baratos de eliminar: migrar para objetos de parâmetros nomeados ou value objects tipados promove CoP diretamente para CoN + CoT.
- Em sistemas distribuídos, Conascência de Valor entre bancos de dois microsserviços é exatamente a raiz da complexidade de Sagas explorada em Software Architecture: The Hard Parts.

*A refatoração com builder de Email abaixo parte diretamente do trecho de Conascência de Execução da p. 92 (`email.send()` antes de `email.setSubject`) para demonstrar a migração de CoE dinâmica para CoN/CoT estática.*

### Exemplo Prático (Criado): Refatorando Conascência Dinâmica de Execução (Trecho Email da p. 92) para CoN/CoT Estática
- **Cenário:** Chamadores em 4 módulos usam a API mutável `Email` da p. 92, chamando ocasionalmente `send()` antes de `setSubject()` ou trocando argumentos posicionais.
- **Implementação:** Substitua ordem mutável de setters (CoE) e strings posicionais (CoP) por um objeto de comando imutável e tipado (`EmailMessage`) exigindo campos nomeados antes de `mailer.send(msg)`.

```text
// BEFORE (Book p. 92 — Dynamic Connascence of Execution!):
email = new Email();
email.setRecipient("foo@example.com");
email.setSender("me@me.com");
email.send();
email.setSubject("whoops"); // Silently ignored at runtime!

// AFTER (Static Connascence of Name & Type — compiler enforces completeness):
const msg = new EmailMessage({
  recipient: EmailAddress.parse("foo@example.com"),
  sender:    EmailAddress.parse("me@me.com"),
  subject:   "Order Confirmed",
});
mailer.send(msg); // Impossible to send before subject is set
```

- **Resultado:** Um bug sutil de ordem em runtime (CoE dinâmica) vira garantia de compilação/construção (CoN + CoT estática), derrubando drasticamente a força do acoplamento entre módulos.

### Como Aplicar
1. Adote o vocabulário de conascência em PRs e revisões arquiteturais ('há CoM entre módulos — extraia uma constante/enum para virar CoN').
2. Audite cada interface entre módulos e serviços buscando conascência dinâmica (CoE, CoT, CoV, CoI) e formas estáticas fortes (CoP, CoA).
3. Aplique a Regra da Localidade de Weirich: permita conascência mais forte apenas dentro de um mesmo módulo/bounded context.
4. Aplique a Regra do Grau de Weirich: sempre que um elemento acoplado tiver alto grau (muitos chamadores), refatore subindo a Figura 3-5 rumo a Nome e Tipo.
- **Onde usar:** Design de APIs/contratos, code reviews, validação de fronteiras de bounded contexts e eliminação de race conditions ou APIs dependentes de ordem de chamada.
- **Quando NÃO usar:** Não super-refatore código privado de baixo grau dentro de uma única classe pequena onde a alta localidade torna CoP ou CoM inofensivas.
- **Verificação:** Inspecione APIs públicas que cruzam fronteiras de módulos ou serviços: números mágicos (CoM), listas posicionais (CoP) e ordens obrigatórias de chamada (CoE) foram eliminados em favor de contratos nomeados e tipados?

### Trade-Offs e Erros Comuns
- **Enfraquecer conascência em toda parte vs. concentrar refatoração em fronteiras de baixa localidade e alto grau?** Eliminar conascência estática menor dentro de uma classe privada de 50 linhas desperdiça esforço, enquanto eliminar conascência dinâmica entre 12 serviços previne quedas em produção e custos exponenciais de mudança.
- [Erro comum] Exportar Conascência de Valor ou Execução através de fronteiras de microsserviços remotos, forçando travas distribuídas frágeis ou sequências ocultas de chamada.
- [Erro comum] Usar parâmetros primitivos posicionais (`updateSeat(String, String)`) em APIs públicas onde tipos estáticos não detectam argumentos invertidos.

### Links
- [prerequisite] **fundamentos-arq/scope-of-architecture-characteristics**: A Localidade da Conascência fundamenta diretamente o Bounded Context do DDD e as fronteiras de acoplamento do Quantum Arquitetural no Capítulo 7.
- [extends] **pragmatic-programmer/decoupling**: A conascência fornece uma taxonomia formal para a Lei de Deméter, acoplamento temporal e riscos de estado compartilhado ensinados em O Programador Pragmático.

- **Termos de busca:** connascence Meilir Page-Jones Jim Weirich static dynamic name type meaning convention position updateSeat algorithm execution email setSubject send timing race condition value identity strength locality degree bounded context DDD Fig 3-5 conascencia

---

## Todas as 5 Figuras Inspecionadas (Redesenhos Originais)

### Figure 3-1 (p. 83, PDF 83) — A Métrica LCOM (Campos como Octógonos, Métodos como Caixas)
- **O que mostra:** Três classes lado a lado (Classe X, Classe Y, Classe Z), cada uma com campos A, B, C (octógonos) e métodos m1(), m2(), m3() (caixas). A Classe X é bem interligada (LCOM baixo, coesa); a Classe Y possui três pares completamente isolados (LCOM alto, sem coesão); a Classe Z liga A/B a m1()/m2() deixando C–m3() isolado (coesão mista).
- **Como ler:** Conte o número de ilhas bipartidas desconexas dentro de cada classe tracejada: 1 ilha = forte coesão estrutural (Classe X); várias ilhas = candidatas a refatoração (Classes Y e Z).
- **Insight:** O LCOM expõe visualmente acoplamentos estruturais incidentais em classes utilitárias ou classes-deus, mostrando exatamente quais ilhas campo-método extrair.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-3-1.svg

```text
  Class X (Low LCOM)     Class Y (High LCOM)     Class Z (Mixed)
  (A)---+   [m1()]       (A)--------[m1()]       (A)---+--[m1()]
        X  /                                          X  /
  (B)--+-+-[m2()]        (B)--------[m2()]       (B)--+  [m2()]
       |  \
  (C)--+   [m3()]        (C)--------[m3()]       (C)------[m3()] <- extract!
```

### Figure 3-2 (p. 87, PDF 87) — A Sequência Principal (Abstração vs. Instabilidade)
- **O que mostra:** Um gráfico unitário com Abstração (A, 0..1) no eixo vertical, Instabilidade (I, 0..1) no eixo horizontal e a diagonal ideal ligando (I=0, A=1) a (I=1, A=0) rotulada Sequência Principal (D = 0).
- **Como ler:** Leia a diagonal como curva ideal de equilíbrio: módulos estáveis (I baixo) devem ser abstratos (A alto), enquanto módulos concretos (A baixo) devem ser folhas instáveis (I alto).
- **Insight:** Nem abstração nem estabilidade são boas isoladamente — uma arquitetura saudável equilibra ambas ao longo de A + I = 1.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-3-2.svg

```text
  A
  1 |\
    | \  Main Sequence (D = |A + I - 1| = 0)
    |  \
    |   \
  0 +----+---> I
         1
```

### Figure 3-3 (p. 88, PDF 88) — Distância Normalizada da Sequência Principal (D) para uma Classe
- **O que mostra:** Plota uma classe/módulo candidato nas coordenadas (I, A) fora da Sequência Principal e destaca o segmento tracejado perpendicular D medindo sua distância até a diagonal ideal.
- **Como ler:** Localize A no eixo y e I no eixo x; um segmento vermelho D menor indica equilíbrio saudável, enquanto D maior sinaliza excesso de abstração ou rigidez concreta.
- **Insight:** A Distância D condensa quatro contagens estruturais (classes abstratas/concretas e arestas de entrada/saída) em uma única pontuação rastreável de governança.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-3-3.svg

```text
  A
  1 |\
    | \    * (I, A)
    |  \  / D = |A + I - 1|
    |   \/
  0 +----+---> I
         1
```

### Figure 3-4 (p. 89, PDF 89) — As Zonas de Inutilidade e da Dor
- **O que mostra:** Divide o quadrado Abstração vs. Instabilidade em três faixas: o Corredor Equilibrado verde ao redor da Sequência Principal, o triângulo superior direito azul (Zona de Inutilidade — abstração excessiva) e o triângulo inferior esquerdo vermelho (Zona da Dor — concreto e rígido).
- **Como ler:** Verifique em qual triângulo cai um módulo de D alto: canto superior direito pede simplificação de abstrações ociosas; canto inferior esquerdo pede interfaces estáveis ou quebra de dependências concretas.
- **Insight:** Ambos os extremos prejudicam a manutenibilidade — pouca abstração muito compartilhada cria dor e fragilidade, enquanto abstração excessiva cria cerimônia inútil.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-3-4.svg

```text
  A
  1 |\  Zone of
    | \ Uselessness (A≈1, I≈1)
    |  \--------
    |Pain\  OK  \
  0 +-----+------+> I
                 1
```

### Figure 3-5 (p. 94, PDF 94) — A Força da Conascência como Guia de Refatoração
- **O que mostra:** Ordena todas as nove formas de conascência diagonalmente das formas Estáticas mais fracas no topo (`Name`, `Type`, `Meaning`, `Algorithm`, `Position`) até as Dinâmicas mais fortes na base (`Execution`, `Timing`, `Value`, `Identity`), acompanhadas por uma seta vermelha-para-verde apontando para cima ('Refactor this direction') e colchetes Static/Dynamic à direita.
- **Como ler:** Localize o tipo de acoplamento presente em uma fronteira e siga a seta ascendente para escolher uma forma mais fraca — idealmente estática — como alvo da refatoração.
- **Insight:** A força da conascência converte reclamações vagas sobre 'alto acoplamento' em uma escada ordenada e precisa de refatoração.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-3-5.svg

```text
     ^    o Name        ]
     |    o Type        ]
  Refactor o Meaning    ] STATIC (prefer across boundaries)
    this   o Algorithm  ]
  direction o Position  ]
     |      o Execution ]
     |      o Timing    ] DYNAMIC (keep strictly local)
     |      o Value     ]
     |      o Identity  ]
```
