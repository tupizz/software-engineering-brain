# FSA2 Capítulo 6: Medição e Governança das Características Arquiteturais

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 144–162 (PDF 144–162)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch06-measuring-and-governing-architecture-characteristics
- **Verificação:** 10/10 (2027-01-01) · Ledger 0/0 extracted

> **Resumo direto:** Características arquiteturais permanecem ambíguas até que as equipes decomponham termos compostos em uma linguagem onipresente de medidas objetivas operacionais (latência de cauda, modelos estatísticos, First Contentful Paint, orçamentos de K-weight), estruturais (Complexidade Ciclomática, Distância da Sequência Principal, ausência de ciclos) e de processo (testabilidade, implantabilidade). Como a saúde estrutural é importante mas raramente urgente sob pressão de prazos, arquitetos automatizam a governança por meio de funções de aptidão arquiteturais — reutilizando métricas, monitores, testes estruturais (JDepend, ArchUnit, NetArchTest) e engenharia do caos em produção (Simian Army da Netflix) como checklists leves no estilo de Atul Gawande embutidos na própria arquitetura.

## §6.1 · Medindo Características Arquiteturais: Medidas Operacionais e de Processo (pp. 144–147, 152–153)

> **Ideia simples:** Palavras vagas como 'rápido' ou 'ágil' falham porque não são físicas, têm significados diferentes entre departamentos e escondem metas compostas. Defina métricas concretas e compartilhadas — medindo extremos de cauda e modelos estatísticos em produção, K-weight e First Contentful Paint no frontend, e taxa/duração de deploys com asserções reais para a saúde do processo.

Richards e Ford abrem o Capítulo 6 nomeando **três razões principais** pelas quais arquitetos têm dificuldade em definir características arquiteturais (pp. 144–145): (1) **Não são físicas** — termos como *agilidade*, *implantabilidade* ou *desempenho extremo* não possuem unidade física; (2) **Definições muito diferentes** — mesmo na mesma empresa, desenvolvedores, arquitetos e operações discordam sobre o que é 'desempenho'; e (3) **Compostas demais** — termos guarda-chuva como *agilidade* agrupam traços menores (*modularidade, implantabilidade, testabilidade*). Decompor compostos em definições padronizadas cria uma **linguagem onipresente** em torno da arquitetura para que todos debatam metas mensuráveis em vez de adjetivos vagos.

Em **Medidas Operacionais** (pp. 145–147), até métricas aparentemente óbvias escondem armadilhas. Medir apenas o tempo *médio* de resposta oculta casos de borda em que 1% das requisições demora 10× mais; sites com alto tráfego precisam monitorar também **tempos máximos / de cauda**. Equipes maduras vão além de limites fixos e adotam **análise estatística e modelos preditivos** (ex.: um serviço de streaming de vídeo modelando a escala ao longo do tempo e disparando alertas quando a telemetria real foge do previsto — revelando modelo descalibrado ou incidente real). O quadro *Os Vários Sabores do Desempenho* (p. 147) destaca orçamentos modernos guiados por limites físicos: **First Contentful Paint (FCP)** (primeiro sinal visual de progresso no navegador, idealmente fração de segundo), **First CPU Idle** e **orçamentos de K-weight** que limitam o máximo de bytes de bibliotecas baixados em redes móveis lentas.

Em **Medidas de Processo** (pp. 152–153), qualidades do fluxo de entrega cruzam diretamente com a estrutura arquitetural. **Testabilidade** usa ferramentas de cobertura de código, mas cobertura isolada nunca substitui intenção — 100% de cobertura com asserções fracas cria falsa segurança. **Implantabilidade** é medida objetivamente por *percentual de deploys bem-sucedidos, tempo de deploy e bugs introduzidos por deploy*. Mais importante: prioridades de processo moldam a arquitetura — quando implantabilidade e testabilidade são topo de prioridade, arquitetos reforçam modularidade e isolamento estrutural.

### Princípio: Substitua Adjetivos Vagos por Métricas Onipresentes e Multidimensionais
- **Regra:** Estabeleça definições compartilhadas para cada característica direcionadora, meça comportamento de cauda e baselines estatísticos em vez de apenas médias, e conecte métricas de processo a decisões estruturais de modularidade.
- **Por que vale:** Equipes não conseguem governar o que definem de modo inconsistente, médias escondem as piores experiências dos usuários e cobertura cosmética oculta lógica sem verificação real.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Lista três razões que dificultam definir características arquiteturais: não são físicas, definições variam entre departamentos e são compostas demais (pp. 144–145).
- Explica que decompor características compostas em definições padrão cria uma linguagem onipresente em torno da arquitetura (p. 145).
- Alerta que tempo médio esconde 1% de extremos 10× mais lentos, recomenda tempos máximos e modelos estatísticos (exemplo de streaming de vídeo) e cita FCP, First CPU Idle e orçamentos de K-weight em bytes para redes móveis de baixa largura de banda (pp. 145–147).
- Define medidas de processo para testabilidade (cobertura vs. asserções pobres) e implantabilidade (taxa de sucesso, duração, bugs gerados), mostrando como prioridades de processo impulsionam modularidade e isolamento estrutural (pp. 152–153).

**Inferência:**
- Métricas DORA modernas (frequência de deploy, lead time, taxa de falha de mudança, MTTR) alinham-se diretamente às medidas de implantabilidade do capítulo e combinam bem com SLOs de latência p95/p99.
- Aplicar um orçamento de K-weight no CI (ex.: falhar PRs que adicionem >15 KB gzip) transforma uma intenção de desempenho frontend em verificação operacional automatizada.

*A especificação de SLA de checkout e orçamento de bundle abaixo é um exemplo criado aplicando as regras de medidas operacionais e de processo do capítulo.*

### Exemplo Prático (Criado): Convertendo 'Checkout Rápido e Ágil' em Orçamentos Operacionais e de Processo Objetivos
- **Cenário:** Produto pede um checkout móvel 'rápido e ágil'. O backend comemora latência média de 140 ms enquanto compradores no 3G abandonam carrinhos e deploys de sexta falham 18% das vezes.
- **Implementação:** Substitua os dois adjetivos vagos por um contrato compartilhado de medição cobrindo cauda do backend, orçamentos móveis de K-weight/FCP e portões de implantabilidade/testabilidade.

```text
Operational Measures (Performance):
  - API checkout latency: p95 <= 250 ms, max/p99.9 <= 1200 ms (no mean-only reporting)
  - Anomaly alert: real-time latency > 2.5 sigma above seasonal statistical baseline
  - Mobile FCP: <= 900 ms on simulated 3G; First CPU Idle <= 2.0 s
  - K-weight budget: initial JS+CSS payload <= 170 KB gzipped (CI-enforced)

Process Measures (Agility = Deployability + Testability + Modularity):
  - Deployability: >= 98% successful deploys, pipeline duration <= 12 min, <= 1% rollback rate
  - Testability: >= 85% branch coverage on pricing rules + mandatory assertions check
```

- **Resultado:** Em duas sprints, remover um SDK de analytics não utilizado de 240 KB reduz o FCP móvel em 1,4 s, e o monitoramento de p99 revela uma contenção de lock invisível na média de 140 ms.

### Como Aplicar
1. Audite cada característica direcionadora da planilha Top 3 e sinalize qualquer rótulo composto ou apenas adjetivo.
2. Reúna dev, arquitetura e operações para escrever uma definição compartilhada por característica (linguagem onipresente).
3. Para traços operacionais, defina percentis de cauda/máximos e baselines estatísticos além de orçamentos como FCP ou K-weight.
4. Para traços de processo (implantabilidade, testabilidade), instrumente taxa de sucesso de CI/CD, duração, vazamento de bugs e qualidade de asserções.
5. Revise as métricas trimestralmente conforme dispositivos, perfis de tráfego e ferramentas evoluem.
- **Onde usar:** Durante definição inicial de SLO/SLA, revisões de prontidão de release, ajustes de desempenho e sempre que áreas discutirem se o sistema está 'rápido' ou 'ágil o suficiente'.
- **Quando NÃO usar:** Evite congelar limiares estáticos arbitrários para sempre sem reavaliar se o baseline estatístico ou o objetivo de negócio mudou.
- **Verificação:** Um desenvolvedor, um arquiteto e um SRE conseguem ler sua especificação de característica de forma independente e rodar a mesma consulta ou verificação de CI para decidir aprovado/reprovado?

### Trade-Offs e Erros Comuns
- **Limiares estáticos fixos vs. baselines estatísticos preditivos** Limiares estáticos são simples no início, mas geram fadiga de alertas em crescimentos sazonais legítimos; modelos estatísticos acompanham tendências e captam anomalias sutis, ao custo de maior maturidade de observabilidade e manutenção do modelo.
- **Orçamentos rígidos de K-weight / FCP vs. montagem rápida com bibliotecas pesadas de terceiros** Limitar bytes do bundle protege usuários móveis em redes restritas e melhora conversão, mas exige mais critério da equipe quando cada dependência precisa justificar seu peso ou ser substituída por código nativo mais leve.
- [Erro comum] Relatório de SLA apenas por média: comemorar latência média baixa enquanto 1% dos usuários sofre respostas 10× mais lentas.
- [Erro comum] Deriva de vocabulário entre áreas: Operações mede CPU, Dev mede API local e Produto mede carregamento de página, chamando tudo de 'desempenho'.
- [Erro comum] Teatro de cobertura: exigir 100% de cobertura de código sem verificar se os testes fazem asserções significativas.

### Links
- [prerequisite] **identifying-architecture-characteristics/sec-5-1-domain-concerns-and-composites**: O Capítulo 5 introduz características compostas como agilidade; a Seção 6.1 transforma essas partes decompostas em métricas operacionais e de processo concretas.
- [extends] **architecture-characteristics-defined/sec-4-2-three-categories-and-implicit**: O Capítulo 4 classifica características operacionais, estruturais e transversais; o Capítulo 6 define como medir cada categoria objetivamente.

- **Termos de busca:** operational measures process measures ubiquitous language architecture first contentful paint first cpu idle k-weight budget tail latency outliers deployability metrics testability code coverage medidas operacionais medidas de processo linguagem onipresente arquitetura first contentful paint orçamento de desempenho latência de cauda métricas de implantabilidade testabilidade cobertura de código

---

## §6.2 · Medidas Estruturais e Complexidade Ciclomática (CC de McCabe) (pp. 147–152)

> **Ideia simples:** Nenhuma métrica única mede toda a qualidade arquitetural, então arquitetos combinam sondas estruturais específicas — começando pela Complexidade Ciclomática (CC = E - N + 2), que conta caminhos independentes de execução no código. Mantenha métodos abaixo de CC 5 (bem abaixo do teto de mercado <10), lembre-se de que CC não separa complexidade essencial do domínio de mau design acidental, e vigie código gerado por IA porque LLMs frequentemente usam força bruta com alta complexidade acidental.

Diferente da latência em tempo de execução, **características estruturais** como boa modularidade são responsabilidades implícitas sem uma única nota abrangente (pp. 147–148). Arquitetos combinam métricas focadas de código e pacotes, começando pela **Complexidade Ciclomática (CC)**, concebida por **Thomas McCabe Sr. em 1976** (p. 149). A CC aplica teoria dos grafos aos pontos de decisão: uma função linear sem desvios tem `CC = 1`; uma única condicional `if` gera `CC = 2`. Para uma única função ou método, a fórmula simplificada é `CC = E - N + 2` (`N` = nós / blocos de código, `E` = arestas / caminhos possíveis); ao incluir chamadas fan-out para `P` componentes conectados, a fórmula geral é `CC = E - N + 2P` (p. 150). No **Exemplo 6-1** e na **Figura 6-1** (pp. 149–150), a função `decision(int c1, int c2)` com cadeia `if` / `else if` / `else` resulta em `CC = 3 - 2 + 2 = 3`.

Código excessivamente complexo é um **code smell** universal que degrada modularidade, testabilidade e implantabilidade de uma só vez (p. 150). Ainda assim, a CC ilustra a limitação das métricas estruturais: ela mede complexidade de ramificação sem conseguir separar **complexidade essencial** (um problema algorítmico ou regra de domínio naturalmente intrincada) de **complexidade acidental** (mau design ou aninhamento excessivo). Em uma observação importante da **2ª Edição** (p. 150), Richards e Ford destacam que métricas como a CC são extremamente úteis também para avaliar código escrito por **IA generativa**, pois a IA tende a resolver problemas por força bruta e introduz complexidade acidental com frequência.

No quadro *O Que É Um Bom Valor Para A Complexidade Ciclomática?* (pp. 151–152), a resposta segue a regra clássica: *depende* do domínio — e de saber se um método grande poderia ser quebrado em partes menores e mais coesas. O mercado costuma aceitar **CC < 10**, mas os autores consideram esse limite alto demais e **preferem CC < 5**. A ferramenta Java **Crap4J** combina CC e cobertura de testes: quando **CC ultrapassa 50**, nenhuma cobertura de testes salva o método. Neal Ford relata o artefato profissional mais assustador que já encontrou: uma única função em C com **mais de 4.000 linhas e CC > 800**, repleta de `GOTO` para escapar de loops aninhados. Por fim, práticas como **TDD (Desenvolvimento Orientado a Testes)** reduzem naturalmente a CC média ao incentivar métodos pequenos, coesos e focados em comportamentos discretos.

### Princípio: Limite a Complexidade de Métodos Cedo e Audite Complexidade Essencial vs. Acidental
- **Regra:** Monitore a Complexidade Ciclomática continuamente em código humano e gerado por IA (visando CC < 5 quando viável e investigando qualquer método >= 10), refatorando ramificações acidentais antes que se acumulem.
- **Por que vale:** Cada caminho extra de decisão multiplica o esforço de teste e a carga cognitiva; quando a CC passa de ~50 (segundo o Crap4J), nem alta cobertura de testes consegue restaurar a manutenibilidade.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Observa que não existe uma métrica única abrangente para qualidade arquitetural, introduzindo a Complexidade Ciclomática de Thomas McCabe Sr. (1976) (CC = E - N + 2, geral CC = E - N + 2P) com Exemplo 6-1 e Figura 6-1 resultando em CC = 3 (pp. 147–150).
- Distingue complexidade essencial (problema complicado) de complexidade acidental (mau design), acrescentando na 2ª edição que a CC é muito útil para auditar código de IA generativa que usa força bruta e gera complexidade acidental (p. 150).
- Contrasta o limiar de mercado CC < 10 com a preferência dos autores por CC < 5, cita o limite >50 do Crap4J, relata a função C de 4.000+ linhas e CC > 800 com GOTOs encontrada por Neal e destaca que TDD produz métodos menores e com menor CC (pp. 151–152).

**Inferência:**
- Adicionar regra de linter de complexidade (`complexity: ['error', 10]` no ESLint ou alertas no PMD/SonarQube a partir de CC >= 6) captura atalhos humanos e condicionais aninhados verbosos gerados por IA já no PR.
- Quando um algoritmo de domínio realmente exige CC > 10 (ex.: faixas tributárias ou máquinas de estado), trocar árvores de `if/else` por tabelas de despacho ou padrão Strategy separa regras essenciais do ruído de controle de fluxo.

*A refatoração de elegibilidade de desconto abaixo é um exemplo criado demonstrando redução de complexidade acidental de CC=9 para CC<=3.*

### Exemplo Prático (Criado): Domando um Avaliador de Descontos Gerado por IA de CC = 9 para CC <= 3
- **Cenário:** Um LLM gerou um único método `calculateDiscount()` de 85 linhas com ramos `if/else` aninhados para status VIP, cupons, impostos regionais e promoções de fim de semana (CC = 9, sinalizado pelo SonarQube).
- **Implementação:** Decomponha a árvore monolítica de decisão em predicados de regras de desconto pequenos e coesos (cada um com CC <= 3) compostos em um pipeline ordenado.

```text
// Before: single brute-force function (CC = 9, hard to test combinations)
// After: cohesive rule functions (each CC = 2..3)
const discountRules = [
  (ctx) => (ctx.isVip && ctx.subtotal > 200 ? 0.15 : 0),       // CC = 3
  (ctx) => (ctx.couponValid ? ctx.couponRate : 0),              // CC = 2
  (ctx) => (ctx.isWeekendPromo && !ctx.excludedSku ? 0.05 : 0), // CC = 3
];

export function calculateDiscount(ctx) {                        // CC = 2
  const best = Math.max(...discountRules.map((rule) => rule(ctx)));
  return Math.min(best, 0.25);
}
```

- **Resultado:** A CC máxima cai de 9 para 3, cada regra é testada isoladamente com duas asserções claras e adicionar uma nova promoção nunca eleva a complexidade das funções existentes.

### Como Aplicar
1. Ative o relatório automático de CC no analisador estático (PMD, Checkstyle, SonarQube, ESLint `complexity`, Radon em Python).
2. Configure alerta em CC >= 6 (alvo preferido dos autores <5) e bloqueio de revisão no CI em CC >= 10.
3. Inspecione métodos sinalizados para classificar se a ramificação é lógica essencial do domínio ou aninhamento/duplicação acidental.
4. Refatore complexidade acidental usando cláusulas de guarda, tabelas de consulta ou métodos auxiliares coesos guiados por TDD.
5. Aplique exatamente o mesmo portão de CC a pull requests gerados por IA.
- **Onde usar:** Em módulos centrais de regras de negócio, pontos críticos de código legado antes de refatorar e portões de CI auditando código humano e gerado por LLM.
- **Quando NÃO usar:** Evite fragmentar cegamente um `switch` plano e limpo de 12 casos (ramificação essencial) em indireções artificiais apenas para perseguir um número rígido de CC.
- **Verificação:** Seu relatório de CI mostra zero métodos novos acima de CC 10 e tendência de queda nos pontos críticos acima de CC 5?

### Trade-Offs e Erros Comuns
- **Limiar rigoroso CC < 5 vs. teto pragmático CC < 10** Mirar <5 mantém métodos altamente coesos e fáceis de testar, mas impor isso como quebra rígida de build em todo arquivo pode gerar microfragmentação artificial em domínios algorítmicos; alertar em 6 e bloquear em 10 equilibra disciplina e pragmatismo.
- [Erro comum] Ignorar o crescimento gradual de complexidade até que uma função atinja a zona irrecuperável >50 do Crap4J (ou o monstro de 4.000 linhas / CC>800 relatado por Neal).
- [Erro comum] Aceitar condicionais aninhados verbosos gerados por IA sem rodar verificações de complexidade estrutural.
- [Erro comum] Tratar a CC como veredito absoluto sem perguntar se a complexidade é essencial ou acidental.

### Links
- [complements] **modularity/sec-3-2-cohesion-coupling-connascence**: O Capítulo 3 define métricas de acoplamento e coesão em pacotes (Ca, Ce, I, A, D); a Seção 6.2 acrescenta a Complexidade Ciclomática no nível de método como sonda estrutural complementar.
- [related] **legacy-code/ch01**: Métodos legados com CC alta (>50) são exatamente os pontos críticos difíceis de testar que Michael Feathers aborda com seams e testes de caracterização antes de refatorar.

- **Termos de busca:** cyclomatic complexity thomas mccabe E - N + 2 essential vs accidental complexity crap4j generative ai accidental complexity tdd lowers cyclomatic complexity structural measures complexidade ciclomática thomas mccabe complexidade essencial e acidental crap4j complexidade acidental ia generativa tdd complexidade ciclomática medidas estruturais

---

## §6.3 · Governança Arquitetural e Funções de Aptidão (Ciclos e Distância da Sequência Principal) (pp. 153–158)

> **Ideia simples:** Governança (do grego kubernan, 'conduzir/dirigir') protege qualidades importantes mas não urgentes como modularidade quando a pressão de prazo aperta. Adaptada de algoritmos genéticos pela Dra. Rebecca Parsons, uma função de aptidão arquitetural é qualquer mecanismo automatizado — métrica, monitor, teste unitário ou caos — que verifica objetivamente uma característica no CI, bloqueando ciclos de importação automática do IDE (JDepend CycleTest) e desvios na Distância da Sequência Principal antes mesmo da revisão de código.

Depois de priorizar características arquiteturais, a pressão de cronograma empurra rotineiramente as equipes para entregas urgentes em detrimento de traços **importantes mas não urgentes**, como modularidade (p. 153). **Governança** — do grego *kubernan* ('dirigir/conduzir') — é a responsabilidade do arquiteto de orientar qualquer aspecto do processo que afete a saúde arquitetural. Seguindo a cadeia de automação de Extreme Programming → Integração Contínua (CI) → DevOps, Neal Ford et al. (*Building Evolutionary Architectures*, O'Reilly, 2022) estendem a automação à governança arquitetural via **funções de aptidão arquiteturais** (pp. 153–154).

O termo *evolutiva* vem da **computação evolutiva**, não da biologia (p. 154): a Dra. Rebecca Parsons adaptou a **função de aptidão** dos algoritmos genéticos — uma função objetiva que avalia quão próxima uma solução candidata (como uma rota no Problema do Caixeiro-Viajante minimizando distância, custo e tempo fora) está do objetivo. Na arquitetura de software, uma **função de aptidão arquitetural** é definida como **qualquer mecanismo que forneça uma avaliação objetiva da integridade de uma característica arquitetural ou de uma combinação delas** (p. 154). Elas não são um novo framework único para baixar; como mostra a **Figura 6-2** (p. 155), são uma perspectiva que se sobrepõe a mecanismos existentes — *Métricas, Monitores, Testes unitários, Engenharia do caos e outros*.

Duas funções de aptidão estruturais clássicas mostram essa automação na prática (pp. 155–158). Primeiro, **Dependências Cíclicas** (**Figura 6-3**, p. 156): IDEs modernos Java/.NET exibem diálogos de auto-importação que desenvolvedores aceitam por reflexo, entrelaçando componentes mutuamente, inviabilizando reuso isolado e empurrando o sistema para uma **Grande Bola de Lama**. Revisões de código chegam tarde demais — após uma semana de imports livres. O **Exemplo 6-2** (pp. 156–157) conecta o **JDepend** a um `@Test` JUnit (`assertEquals("Cycles exist", false, jdepend.containsCycles())`) no CI para falhar o build na hora de qualquer ciclo. Segundo, **Distância da Sequência Principal** (**Exemplo 6-3**, p. 157) usa `p.distance()` do JDepend contra `ideal = 0.0` com `tolerance = 0.5` dependente do projeto. Os autores fecham com uma **Dica** vital de colaboração (p. 158): nunca imponha regras esotéricas de torre de marfim — *garanta sempre que os desenvolvedores entendam o propósito de uma função de aptidão antes de aplicá-la*.

### Princípio: Automatize Guardrails Estruturais Importantes-mas-Não-Urgentes no CI
- **Regra:** Codifique invariantes críticos de modularidade (pacotes acíclicos, limites de distância) como funções de aptidão rápidas e automatizadas na integração contínua, explicando seu propósito aos desenvolvedores antes de ativar o bloqueio.
- **Por que vale:** Revisões humanas ocorrem tarde demais e perdem para a urgência de prazos; funções de aptidão rápidas no CI capturam acidentes de auto-importação do IDE em segundos, no momento mais barato para corrigir.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Deriva governança do grego kubernan ('dirigir') e traça o arco de automação de XP → CI → DevOps → Building Evolutionary Architectures (Neal Ford et al., O'Reilly 2022) (p. 153).
- Credita a origem na computação evolutiva à Dra. Rebecca Parsons (algoritmos genéticos, Caixeiro-Viajante) e define função de aptidão arquitetural como 'qualquer mecanismo que forneça uma avaliação objetiva da integridade de uma característica arquitetural ou combinação delas' (p. 154, Figura 6-2 p. 155).
- Explica como o reflexo de auto-importação dos IDEs causa Dependências Cíclicas (Figura 6-3, p. 156) levando à Grande Bola de Lama, e fornece funções de aptidão JDepend para detecção de ciclos (Exemplo 6-2, pp. 156–157) e Distância da Sequência Principal com tolerância 0.5 (Exemplo 6-3, p. 157).
- Inclui Dica explícita: arquitetos devem garantir que desenvolvedores compreendam o objetivo de uma função de aptidão antes de impô-la, evitando governança de torre de marfim (p. 158).

**Inferência:**
- Em repositórios TypeScript/JavaScript, `dependency-cruiser` ou `eslint-plugin-import/no-cycle` cumprem exatamente o papel do `CycleTest` em JDepend (Exemplo 6-2) em segundos por PR.
- Ativar uma nova função de aptidão em modo 'aviso' por uma sprint enquanto educa a equipe honra a Dica de colaboração da p. 158 antes de ativar o bloqueio rígido no CI.

*A regra `dependency-cruiser` em TypeScript abaixo é um exemplo criado traduzindo o teste de ciclos em JDepend (Exemplo 6-2) para um pipeline moderno Node/TS.*

### Exemplo Prático (Criado): Bloqueando Ciclos de Componentes em um Monólito TypeScript com `dependency-cruiser`
- **Cenário:** Desenvolvedores aceitam auto-imports do VS Code entre `billing/`, `orders/` e `inventory/`, criando um ciclo triplo que quebra testes isolados de módulo.
- **Implementação:** Adicione uma função de aptidão rápida no CI que falha qualquer dependência circular entre módulos de domínio, com mensagem clara de remediação.

```text
// .dependency-cruiser.cjs (CI fitness function mirroring JDepend Ex. 6-2)
module.exports = {
  forbidden: [
    {
      name: 'no-circular-components',
      comment: 'Breaks modularity and prevents isolated reuse (FSA2 Ch. 6). Extract shared interface or publish an event.',
      severity: 'error',
      from: { path: '^src/modules/' },
      to: { circular: true }
    }
  ]
};
// CI step: npx depcruise src/modules --config .dependency-cruiser.cjs
```

- **Resultado:** Cada PR executa a verificação do grafo em <2 segundos, bloqueando ciclos acidentais de auto-importação imediatamente com explicação acionável antes da revisão humana.

### Como Aplicar
1. Escolha um invariante estrutural de alto impacto sofrendo erosão sob pressão de prazo (comece por ciclos entre pacotes/módulos).
2. Explique o 'porquê' arquitetural aos desenvolvedores em breve sessão ou ADR antes de ligar o bloqueio.
3. Implemente a função de aptidão na ferramenta nativa do ecossistema (JDepend/ArchUnit em Java, NetArchTest em .NET, dependency-cruiser em JS/TS, import-linter em Python).
4. Conecte no CI para que violações falhem rapidamente em cada pull request em vez de esperar revisões semanais.
5. Calibre tolerâncias (como a tolerância de Distância da Sequência Principal) com a equipe com base na linha de base real do código.
- **Onde usar:** Qualquer base de código em crescimento com vários desenvolvedores onde auto-imports do IDE ou sprints apertadas corroem fronteiras de pacotes.
- **Quando NÃO usar:** Evite implantar funções de aptidão opacas sem comunicação vindas de torre de marfim — desenvolvedores que não entendem o motivo da falha desativam ou contornam a verificação.
- **Verificação:** Se você introduzir intencionalmente um import circular entre dois componentes localmente, o teste no CI falha em menos de 10 segundos com uma mensagem explicando como corrigir?

### Trade-Offs e Erros Comuns
- **Funções de aptidão automatizadas no CI vs. comitês manuais de revisão arquitetural** Funções de aptidão automatizadas oferecem feedback contínuo, instantâneo e de baixo atrito para invariantes objetivos, enquanto revisões humanas captam trade-offs contextuais que não cabem em código — automatize regras repetíveis e reserve humanos para decisões inéditas.
- [Erro comum] Governança de torre de marfim: impor verificações esotéricas de Distância da Sequência Principal sem explicar o significado aos desenvolvedores.
- [Erro comum] Confiar apenas em revisões semanais de código para conter ciclos causados diariamente por auto-imports do IDE.
- [Erro comum] Tratar 'funções de aptidão' como uma ferramenta única de fornecedor em vez de combinar métricas, monitores, testes unitários e engenharia do caos.

### Links
- [applies] **modularity/sec-3-2-cohesion-coupling-connascence**: O Exemplo 6-3 automatiza diretamente a métrica Distância da Sequência Principal (D = |A + I - 1|) do Capítulo 3 como função de aptidão contínua no JDepend.
- [prevents] **architecture-styles-foundations/sec-9-1-styles-and-fundamental-patterns**: Dependências cíclicas sem controle (Figura 6-3) aceleram diretamente a degradação para o antipadrão Grande Bola de Lama visualizado no Capítulo 9.

- **Termos de busca:** architectural governance kubernan fitness function rebecca parsons evolutionary architecture cyclic dependencies jdepend distance from main sequence fitness ide auto-import cycle governança arquitetural kubernan função de aptidão rebecca parsons arquitetura evolutiva dependências cíclicas jdepend distância da sequência principal

---

## §6.4 · Governança de Camadas (ArchUnit e NetArchTest), Burla de Métricas, Engenharia do Caos e Checklists (pp. 158–162)

> **Ideia simples:** Bibliotecas dedicadas como ArchUnit (Java) e NetArchTest (.NET) garantem fronteiras de camadas e até barram burlas de métricas como testes unitários sem asserções. Em produção, o Exército Simiano da Netflix (Chaos, Latency, Conformity, Security e Janitor Monkeys, além do Chaos Kong) atua como funções de aptidão contínuas — tudo encarnando o Checklist Manifesto de Atul Gawande: lembretes leves e automatizados que impedem profissionais ocupados de esquecer detalhes críticos.

Frameworks dedicados de testes arquiteturais elevaram o patamar da governança estrutural automatizada (pp. 158–160). Em Java, o **ArchUnit** apoia-se no JUnit para expressar regras de dependência como testes unitários legíveis. Diante de um monólito em camadas (**Figura 6-4**, p. 159: *Presentation → Controller → Service → Persistence → Database*), desenvolvedores sob pressão podem adotar a postura *'melhor pedir perdão do que permissão'* e furar camadas por ganho local — corroendo a saúde de longo prazo. O **Exemplo 6-4** (p. 159) protege a topologia declarativamente: `layeredArchitecture()` define `Controller`, `Service` e `Persistence` e garante que `Controller` não seja acessado por nenhuma camada, `Service` apenas por `Controller` e `Persistence` apenas por `Service`. Em .NET, o **NetArchTest** (**Exemplo 6-5**, p. 160) oferece o equivalente em C# (`Types.InCurrentDomain().That().ResideInNamespace("NetArchTest.SampleLibrary.Presentation").ShouldNot().HaveDependencyOn("NetArchTest.SampleLibrary.Data")`).

Toda métrica carrega o risco de **burlar o sistema** (p. 160): ao descobrir como a conformidade é medida, surgem atalhos — como escrever testes unitários que 'tocam' o código para inflar cobertura **sem nenhuma asserção**. Funções de aptidão também mitigam lapsos acidentais: arquitetos podem escrever uma regra ArchUnit exigindo ao menos uma asserção em cada teste unitário (violadores dedicados sempre acharão brechas, mas a automação barra descuidos cotidianos).

Estendendo funções de aptidão à produção, os autores analisam o **Chaos Monkey e o Exército Simiano da Netflix** (pp. 160–161; citando *Chaos Engineering* de Casey Rosenthal e Nora Jones, O'Reilly 2020). Ao migrar para a AWS e perder controle direto de hardware, a Netflix criou a **engenharia do caos** — assumindo que falhas não são *se*, mas *quando*: **Chaos Monkey** injeta falhas gerais; **Latency Monkey** simula latência alta em instâncias AWS; **Chaos Kong** simula queda completa de um datacenter/região; **Conformity Monkey** valida regras arquiteturais em produção; **Security Monkey** caça portas indevidas e erros de configuração; e **Janitor Monkey** desliga serviços órfãos sem rotas ativas para eliminar desperdício de custo na nuvem.

O capítulo fecha com ***The Checklist Manifesto* de Atul Gawande** (2009) (pp. 161–162): pilotos e cirurgiões usam checklists não por desconhecerem seu ofício, mas porque trabalho detalhado sob dezenas de prioridades concorrentes faz detalhes escaparem. Essa é a mentalidade correta para **funções de aptidão** — não governança burocrática pesada, mas verificações sucintas e automatizadas incorporadas ao substrato da arquitetura.

### Princípio: Incorpore Checklists Automatizados Leves do Tempo de Build à Produção
- **Regra:** Combine testes arquiteturais estáticos (ArchUnit/NetArchTest) no build com verificação contínua em produção (conformidade, segurança, limpeza de custos e sondas de caos), tratando-os como checklists protetores e não burocracia punitiva.
- **Por que vale:** Engenheiros experientes ainda deixam escapar invariantes não urgentes quando lidam com dezenas de prioridades; checklists automatizados no build e em produção preservam a intenção arquitetural continuamente sem travar o dia a dia.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Demonstra governança de monólito em camadas (Figura 6-4, p. 159) via ArchUnit em Java (Exemplo 6-4, p. 159) e NetArchTest em C#/.NET (Exemplo 6-5, p. 160) para frear a erosão do tipo 'pedir perdão depois'.
- Alerta sobre burla de métricas — citando testes unitários sem asserções inflando cobertura — e mostra como o ArchUnit pode exigir ao menos uma asserção por teste (p. 160).
- Apresenta o Exército Simiano da Netflix como funções de aptidão em produção: Chaos Monkey, Latency Monkey, Chaos Kong (queda completa de datacenter AWS), Conformity Monkey, Security Monkey e Janitor Monkey (removendo serviços órfãos na nuvem), citando Chaos Engineering (2020) de Rosenthal e Jones (pp. 160–161).
- Enquadra funções de aptidão pelo livro The Checklist Manifesto (2009) de Atul Gawande: lembretes sucintos e automatizados embutidos no substrato arquitetural, e não governança pesada (pp. 161–162).

**Inferência:**
- Você não precisa ter a escala da Netflix para adotar o padrão Simian Army: um GitHub Action agendado limpando ambientes de staging ociosos (mini Janitor Monkey), varredura de postura em nuvem (Security Monkey) e simulados trimestrais de failover já capturam grande parte do benefício.
- Combinar a verificação de 'pelo menos uma asserção' com testes de mutação em módulos financeiros/críticos fecha a brecha da burla de cobertura.

*A regra ArchUnit contra testes sem asserção e o checklist leve de caos abaixo são exemplos criados estendendo os Exemplos 6-4/6-5 e pp. 160–162.*

### Exemplo Prático (Criado): Suíte de Fronteiras de Camadas + Anti-Burla + Checklist de Produção
- **Cenário:** Um monólito bancário em Java impõe camadas Presentation → Controller → Service → Persistence, quer barrar testes sem asserção inflando cobertura e quer uma checagem leve de higiene na nuvem em staging.
- **Implementação:** Combine um teste de arquitetura em camadas no ArchUnit (tempo de build), uma regra ArchUnit verificando asserções em testes (anti-burla) e uma verificação agendada de conformidade/órfãos em staging.

```text
// 1. Build-time Layer Governance (ArchUnit, Java)
@ArchTest
static final ArchRule layersRespected = layeredArchitecture()
    .consideringAllDependencies()
    .layer("Presentation").definedBy("..presentation..")
    .layer("Controller").definedBy("..controller..")
    .layer("Service").definedBy("..service..")
    .layer("Persistence").definedBy("..persistence..")
    .whereLayer("Presentation").mayNotBeAccessedByAnyLayer()
    .whereLayer("Controller").mayOnlyBeAccessedByLayers("Presentation")
    .whereLayer("Service").mayOnlyBeAccessedByLayers("Controller")
    .whereLayer("Persistence").mayOnlyBeAccessedByLayers("Service");

// 2. Anti-Gaming Guard: every @Test method must invoke an assertion library
// 3. Staging Checklist (Nightly): verify TLS/port policy (Security), 0 orphan ECS tasks >14d (Janitor), 1 injected 500ms latency probe (Latency)
```

- **Resultado:** Chamadas diretas de persistência a partir de controllers são bloqueadas em segundos no build local, testes sem asserção param de entrar em PRs e serviços órfãos em staging são encerrados automaticamente toda semana.

### Como Aplicar
1. Codifique suas fronteiras lógicas/físicas de camadas no ArchUnit (Java), NetArchTest (.NET) ou biblioteca equivalente.
2. Identifique a métrica mais vulnerável a burla (ex.: cobertura sem asserções) e adicione uma verificação complementar de qualidade.
3. Comece verificações em produção com auditorias somente leitura de baixo impacto (regras de Conformidade/Segurança/Zelador) antes de injetar falhas reais.
4. Evolua para injeção controlada de falhas (experimentos de Latência/Caos) primeiro em staging e depois em janelas delimitadas de produção.
5. Mantenha o checklist enxuto e de alto sinal — seguindo o princípio de Gawande de que checklists inchados acabam ignorados.
- **Onde usar:** Monólitos em camadas, monólitos modulares e sistemas distribuídos em nuvem onde deriva estrutural, falhas de configuração de segurança ou modos de falha não testados geram risco operacional.
- **Quando NÃO usar:** Nunca libere injeção de caos em produção (Chaos Monkey / Chaos Kong) antes de ter observabilidade básica, rollback automatizado e failover redundante — caos sem observabilidade apenas cria indisponibilidades cegas.
- **Verificação:** Tanto suas regras estruturais de build (camadas/ciclos) quanto suas verificações de resiliência/higiene em produção são automatizadas, rápidas e encaradas como checklists úteis nos quais os desenvolvedores confiam?

### Trade-Offs e Erros Comuns
- **Engenharia do caos em produção vs. testes de resiliência apenas em staging** Staging raramente reproduz o mix real de tráfego, vizinhos ruidosos na nuvem ou dependências ocultas de estado, então caos em produção revela falhas reais — mas exige maior maturidade em monitoramento, contenção de raio de impacto e patrocínio executivo.
- **Aplicação rígida de camadas vs. exceções pragmáticas documentadas** A aplicação rígida impede erosão silenciosa ('pedir perdão depois'), enquanto exceções explícitas e com prazo dentro do teste ArchUnit tornam desvios intencionais de desempenho visíveis e auditáveis em vez de dívida técnica oculta.
- [Erro comum] Burlar métricas com testes unitários sem asserções apenas para bater uma meta arbitrária de cobertura de código.
- [Erro comum] Checklists de governança pesados que atrasam todo PR com burocracia de baixo valor em vez de automatizar invariantes de alto sinal.
- [Erro comum] Executar Chaos Monkey em produção sem alertas automatizados, circuit breakers ou botão claro de aborto de incidente.

### Links
- [reused-in] **layered-architecture/sec-10-4-governance-teams-ratings**: O Capítulo 10 reutiliza diretamente a função de aptidão ArchUnit do Exemplo 6-4 (como Exemplo 10-1) para governar camadas de isolamento fechadas e abertas.
- [related] **pragmatic-programmer/ch01**: Funções de aptidão automatizadas operacionalizam o princípio das Janelas Quebradas do Programador Pragmático ao bloquear a degradação estrutural antes que maus padrões se espalhem.

- **Termos de busca:** archunit netarchtest layered architecture fitness function gaming metrics zero assertion unit tests chaos monkey simian army latency monkey chaos kong conformity monkey security monkey janitor monkey checklist manifesto atul gawande archunit netarchtest função de aptidão camadas burlar métricas testes sem asserções chaos monkey exército simiano engenharia do caos checklist manifesto atul gawande

---

## Todas as 4 Figuras Inspecionadas (Redesenhos Originais)

### Figure 6-1 (p. 150, PDF 150) — Gráfico de Complexidade Ciclomática para a Função `decision`
- **O que mostra:** Um grafo de fluxo de controle da função `decision(c1, c2)` do Exemplo 6-1 mapeando blocos de código como Nós (`if (c1 < 100) return 0;`, `else if (c1 + c2 > 500)`, `return -1;`, `else return 1;`) e transições de decisão como Arestas, calculando `CC = E - N + 2 = 3 - 2 + 2 = 3`.
- **Como ler:** Siga as setas de cima para baixo da primeira condicional pela segunda ramificação até os blocos de retorno; cada ramificação adiciona uma aresta e aumenta o número mínimo de caminhos independentes de teste.
- **Insight:** A Complexidade Ciclomática transforma estrutura de ramificações em contagem objetiva de teoria dos grafos (`CC = E - N + 2`, ou `E - N + 2P` com fan-out), expondo tanto crescimento humano quanto complexidade acidental gerada por IA.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-6-1.svg

```text
  [ if (c1 < 100) / return 0; ] <--- Nodes
         |
         +------> [ else if (c1 + c2 > 500) ]   (CC = E - N + 2 = 3)
                        |             |
         Edges --->     v             v
                  [ return -1; ]  [ else / return 1; ]
```

### Figure 6-2 (p. 155, PDF 155) — Os Mecanismos das Funções de Aptidão Arquiteturais
- **O que mostra:** Um círculo central rotulado 'Funções de aptidão' sobreposto por cinco círculos ao redor — Métricas, Monitores, Testes unitários, Engenharia do caos e '...' — mostrando como funções de aptidão reaproveitam mecanismos variados de verificação.
- **Como ler:** Leia do centro para fora: qualquer ferramenta nos anéis sobrepostos qualifica-se como função de aptidão no momento em que verifica objetivamente uma característica arquitetural.
- **Insight:** Funções de aptidão são uma perspectiva de governança — não um framework único — unindo testes de build, métricas estáticas, monitores de produção e engenharia do caos sob um mesmo guarda-chuva objetivo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-6-2.svg

```text
           ( Metrics )        ( ... )
                 \              /
            [==== Fitness functions ====]
                 /       |        \
          ( Monitors ) (Unit) (Chaos eng.)
```

### Figure 6-3 (p. 156, PDF 156) — Dependências Cíclicas entre Componentes
- **O que mostra:** Três componentes de código em 3D dispostos em triângulo com setas bidirecionais ligando cada par, ilustrando uma rede fechada de referências mútuas.
- **Como ler:** Siga qualquer seta saindo de um componente: todo caminho retorna pelos outros dois, significando que nenhum dos três pode ser extraído, testado ou reutilizado isoladamente.
- **Insight:** Auto-imports reflexivos do IDE criam rapidamente teias cíclicas que puxam sistemas para a Grande Bola de Lama; verificações automáticas de ciclos no CI (como JDepend Exemplo 6-2) barram isso muito antes das revisões semanais.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-6-3.svg

```text
                 [  code  ]
                  ^      ^
                 /        \
                v          v
          [ code ] <====> [ code ]   (Dependency Cycle)
```

### Figure 6-4 (p. 159, PDF 159) — Arquitetura em Camadas Governada por ArchUnit / NetArchTest
- **O que mostra:** Um bloco monolítico contendo quatro camadas empilhadas — Presentation, Controller, Service e Persistence — conectado bidirecionalmente na base a um cilindro Database, pareado com regras automáticas de dependência de camadas.
- **Como ler:** Leia de cima para baixo como fluxo estrito de acesso permitido: requisições entram em Presentation/Controller, chamam Service, chegam a Persistence e acessam Database — sem pular camadas por atalhos.
- **Insight:** Regras declarativas no ArchUnit (Exemplo 6-4) e no NetArchTest (Exemplo 6-5) transformam diagramas de camadas de quadros passivos na parede em testes executáveis no CI.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-6-4.svg

```text
  +-----------------------------+
  |        Presentation         |
  |         Controller          |
  |           Service           |
  |         Persistence         |
  +-----------------------------+
                 |
                 v
            ( Database )   <-- Governed by ArchUnit / NetArchTest
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] ArchUnit 1.4.0 (Fev 2025): Ganhos de Desempenho em Dependências Transitivas e Suporte a Bytecode Java 24 (2025-02-10)
- **Fonte primária:** https://github.com/TNG/ArchUnit/releases/tag/v1.4.0 (TNG Technology Consulting / ArchUnit Maintainers · ArchUnit Official GitHub Release v1.4.0)
- **O que mudou:** O ArchUnit 1.4.0 entregou suporte oficial ao bytecode Java 24 (versão de arquivo de classe 68) junto de acelerações relevantes na avaliação de regras de dependências transitivas e detecção de ciclos, mantendo funções de aptidão estruturais rápidas mesmo em grandes repositórios corporativos.
- **Relação com o Cap. 5:** Confirma e atualiza o ferramental ArchUnit do Capítulo 6 ao reduzir o tempo de execução no CI de regras transitivas e ciclos nas versões atuais da JVM.
- **Ação prática:** Atualize suítes de testes arquiteturais em Java para o ArchUnit 1.4+ para rodar checagens transitivas e de ciclos em todo pull request sem atrasar o feedback do time.
