# SAHP Capítulo 1: O Que Acontece Quando Não Existem "Boas Práticas"?

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 1–22 (PDF 19–40)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch01-no-best-practices
- **Cobertura do Ledger:** 15 extracted, 12 merged, 0 skipped (27/27 accounted; pending Step 4 blind exam)

> **Resumo direto:** Todo problema relevante de arquitetura distribuída é um 'floco de neve' único, sem balas de prata ou boas práticas universais — arquitetos têm sucesso ao buscar a combinação menos pior de trade-offs. Como microsserviços trazem o banco de dados para dentro de contextos delimitados de DDD, dados operacionais (OLTP) e analíticos (OLAP) se tornam preocupações arquiteturais de primeira classe. Registrar decisões em ADRs enxutos, governar invariantes estruturais e de segurança continuamente via fitness functions automatizadas (JDepend, ArchUnit, NetArchTest), adotar definições simples e ancorar a análise no monólito brownfield Sysops Squad (18 componentes, 24 tabelas) formam a base de todo o livro.

## §1.1 · Sem Boas Práticas, Por Que "As Partes Difíceis" e Conselhos Atemporais (pp. 1–3)

> **Ideia simples:** Desenvolvedores conseguem pesquisar no Google erros recorrentes de frameworks, mas arquitetos enfrentam problemas únicos ('flocos de neve') organizacionais e técnicos em que toda escolha traz trade-offs complicados. Em vez de perseguir boas práticas míticas ou frameworks passageiros, arquitetos buscam a combinação menos pior de trade-offs — focando as partes estruturais fundamentais ('hard') que custam caro para mudar depois.

Os autores abrem contrastando a resolução de problemas de desenvolvimento com a tomada de decisão arquitetural. Enquanto desenvolvedores encontram problemas comuns de configuração e APIs resolvidos no Stack Overflow, arquitetos lidam com cenários inéditos entrelaçados à história da empresa, topologia de times, conformidade e sistemas legados — muitas vezes únicos no mundo. Citando o ensaio 'No Silver Bullet' (1986) de Fred Brooks (nenhuma tecnologia ou técnica de gestão isolada promete ganho de uma ordem de grandeza em produtividade, confiabilidade ou simplicidade em uma década), o livro define sua máxima central: não procure o 'melhor' design, pois maximizar uma característica quase sempre degrada outra; busque a combinação menos pior de trade-offs.

A palavra 'hard' no título carrega duplo sentido intencional: (1) difícil — escolhas tecnológicas inéditas e de alto impacto sobrepostas à política interpessoal e organizacional; e (2) sólido/estrutural — as fundações que mudam raramente e são caras de alterar depois (distinguindo arquitetura de design mais mutável). Para oferecer conselhos atemporais apesar da rápida substituição do ecossistema, os autores mostram como, dez anos antes, SOA orientada a orquestração dominava grandes empresas porque fusões exigiam integração e restrições comerciais bloqueavam código aberto — incentivando recursos compartilhados e ESBs centrais. Quando o Linux open source se tornou comercialmente gratuito e ferramentas como Puppet e Chef o tornaram operacionalmente gratuito via provisionamento automatizado, surgiram microsserviços, contêineres e Kubernetes. Como o ecossistema se substitui peça por peça, livros atemporais ensinam a analisar trade-offs e decidir, não a sintaxe de ferramentas passageiras.

### Princípio: Busque a Combinação Menos Pior de Trade-Offs
- **Regra:** Substitua argumentos de 'boa prática' pela análise explícita das forças arquiteturais concorrentes e das restrições reais do seu ecossistema e organização.
- **Por que vale:** Toda escolha arquitetural não trivial otimiza alguns atributos de qualidade à custa de outros, e mudanças de ecossistema invalidam constantemente soluções padrão do passado.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Todo problema arquitetural relevante é um 'floco de neve' que combina circunstâncias únicas da organização, explicando por que existem muito menos livros de arquitetura do que de frameworks (p. 1).
- Cita Fred Brooks ('No Silver Bullet', 1986) e estabelece o lema: 'Não tente encontrar o melhor design em arquitetura de software; em vez disso, busque a combinação menos pior de trade-offs' (p. 2).
- Explica o duplo sentido de 'hard': difícil (novidade técnica + política) e sólido (fundação difícil de mudar depois) (pp. 2–3).
- Traça a transição de SOA orquestrada para microsserviços via Linux tornando-se comercialmente gratuito e depois operacionalmente gratuito com Puppet, Chef, contêineres e Kubernetes (p. 3).

**Inferência:**
- Uma recomendação arquitetural que lista apenas benefícios sem desvantagens explícitas é uma análise incompleta — indica que o arquiteto ainda não descobriu os trade-offs ocultos.
- Estilos históricos (como SOA com banco compartilhado) eram racionais sob restrições passadas de licenciamento e operação; nuvem gerenciada, serverless e ferramentas de IA deslocam de modo semelhante as curvas econômicas de trade-offs.

*O exemplo de revisão arquitetural em startup abaixo é um cenário criado originalmente para ilustrar como reestruturar um discurso de 'boa prática' em avaliação de trade-offs menos piores.*

### Exemplo Prático (Criado): Reenquadrando um Discurso de 'Boa Prática de Microsserviços' em Trade-Offs Contextuais
- **Cenário:** Um time fintech de 12 engenheiros propõe dividir seu novo produto de crédito em 18 microsserviços no Kubernetes no dia um porque 'microsserviços são boa prática de mercado'.
- **Implementação:** Substitua a alegação de boa prática por uma comparação de restrições e trade-offs envolvendo custo operacional, consistência transacional, carga cognitiva do time e escalabilidade independente.

```text
Context: 12 engineers, 1 DevOps generalist, strict ACID loan ledger, 90-day launch target.
Option A (18 Microservices): +independent scaling, -distributed transactions, -18 CI/CD pipelines.
Option B (Modular Monolith + 1 isolated Underwriting worker): +ACID ledger, +fast deploys, -shared runtime for core modules.
Least-Worst Choice: Option B now, preserving clean component boundaries for future extraction.
```

- **Resultado:** O time entrega no prazo sem bugs de transações distribuídas e mantém uma fronteira limpa para extrair módulos de alta carga depois, quando o tráfego justificar o custo operacional.

### Como Aplicar
1. Sinalize qualquer justificativa de design baseada em 'boa prática' ou 'como a Empresa X faz'.
2. Liste as restrições concretas organizacionais, econômicas e operacionais vigentes.
3. Identifique ao menos duas opções arquiteturais viáveis e enumere explicitamente o que cada opção sacrifica.
4. Escolha a combinação menos pior de trade-offs para o contexto atual e planeje reavaliação se as restrições do ecossistema mudarem.
- **Onde usar:** Revisões de design arquitetural, RFCs, avaliações tecnológicas e inícios de modernização brownfield.
- **Quando NÃO usar:** Escolhas rotineiras de sintaxe em nível de código ou higiene de segurança consolidada (como consultas SQL parametrizadas) onde padrões objetivos já se aplicam.
- **Verificação:** Toda proposta arquitetural nomeia explicitamente as desvantagens aceitas na opção escolhida em vez de apresentar uma bala de prata.

### Trade-Offs e Erros Comuns
- **Otimizar uma única característica arquitetural vs. equilibrar características concorrentes?** Maximizar uma única '-ilidade' (como desacoplamento extremo ou performance bruta) inevitavelmente prejudica qualidades concorrentes como simplicidade, consistência ou custo; o sucesso vem do equilíbrio do conjunto menos pior.
- [Erro comum] Adotar 'boas práticas' de palestras por imitação sem verificar se sua organização compartilha as mesmas restrições.
- [Erro comum] Escrever diretrizes arquiteturais presas exclusivamente à sintaxe de frameworks passageiros em vez de critérios duradouros de decisão.

### Links
- [extends] **fundamentos-arq/laws-of-software-architecture-revisited**: Operacionaliza a Primeira Lei do FSA2 ('tudo é um trade-off') em sistemas distribuídos complexos onde nenhum padrão de manual entrega vitória limpa.
- [prerequisite] **arch-hard-parts/build-your-own-trade-off-analysis**: O Capítulo 15 formaliza esta mentalidade de trade-offs menos piores em uma metodologia MECE replicável para problemas arquiteturais inéditos.

- **Termos de busca:** no best practices least worst trade-offs snowflake Fred Brooks no silver bullet hard parts timeless advice SOA microservices Linux Puppet Chef Kubernetes

---

## §1.2 · Dados como Preocupação Arquitetural de Primeira Classe (OLTP vs. OLAP) e ADRs Enxutos (pp. 4–5)

> **Ideia simples:** Os dados sobrevivem a qualquer aplicação ou arquitetura. Como microsserviços trazem a persistência para dentro de contextos delimitados de DDD, posse de dados e transacionalidade tornam-se trade-offs arquiteturais centrais divididos entre necessidades operacionais (OLTP) e analíticas (OLAP) — e toda decisão relevante precisa ser registrada em um ADR conciso de 1–2 páginas (Título, Contexto, Decisão, Consequências).

Citando Tim Berners-Lee ('Dados são algo precioso e duram mais do que os próprios sistemas'), os autores explicam por que decisões em microsserviços modernos são muito mais difíceis do que em arquiteturas distribuídas antigas. Há décadas, serviços distribuídos ainda gravavam em um único banco relacional compartilhado que cuidava silenciosamente de integridade referencial, joins e transações ACID. Microsserviços modernos adotam o contexto delimitado do Domain-Driven Design para isolar detalhes de implementação — trazendo os bancos para dentro das fronteiras dos serviços e elevando estrutura de dados, propriedade de esquemas e transacionalidade a partes difíceis da arquitetura. Toda empresa opera sobre dados; logo, a arquitetura existe para manter os dados confiáveis e utilizáveis durante e após mudanças estruturais.

O capítulo estabelece uma distinção fundamental usada ao longo das Partes I e II: Dados Operacionais (OLTP — Online Transactional Processing para vendas, estoque, inserções, atualizações e exclusões; se interrompidos, o negócio para rapidamente) versus Dados Analíticos (não transacionais, frequentemente não relacionais como grafos ou snapshots usados por cientistas de dados e analistas para previsões, tendências e BI; não paralisam o minuto a minuto, mas guiam a estratégia de longo prazo). Para preservar o racional de decisões de aplicação e dados, o livro adota os Registros de Decisão Arquitetural (ADRs) de Michael Nygard (marcados como 'Adopt' no Thoughtworks Technology Radar): arquivos curtos de 1–2 páginas em Markdown/AsciiDoc/wiki com quatro blocos (Título em frase nominal curta, Contexto com problema em 1–2 frases + alternativas, Decisão + justificativa detalhada e Consequências + trade-offs considerados).

### Princípio: Co-Projete Fronteiras de Dados e Preserve o Racional em ADRs
- **Regra:** Separe preocupações de dados operacionais (OLTP) e analíticos (OLAP) desde o início, trate fronteiras de banco de dados como decisões arquiteturais centrais e registre toda decisão aprovada em um ADR de 1–2 páginas (Contexto/Decisão/Consequências).
- **Por que vale:** Os dados sobrevivem ao código da aplicação; sem fronteiras explícitas de propriedade e registro dos trade-offs, migrações rompem a continuidade do negócio e futuros times repetem erros já descartados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Cita Tim Berners-Lee sobre dados sobreviverem aos sistemas e explica que contextos delimitados de DDD em microsserviços transformaram dados e transacionalidade em preocupações arquiteturais em vez de detalhe de um único banco compartilhado (p. 4).
- Define Dados Operacionais (OLTP: vendas, transações, estoque; o negócio para se interrompidos) vs. Dados Analíticos (previsões, tendências, BI; frequentemente snapshots ou grafos não transacionais/não relacionais; direção estratégica) (pp. 4–5).
- Cita Michael Nygard e o Thoughtworks Technology Radar ('adopt') para ADRs de 1–2 páginas em AsciiDoc, Markdown ou wiki (p. 5).
- Define o template exato de ADR usado no livro (ADR-01): Título (frase nominal curta), Contexto (problema em 1–2 frases + alternativas), Decisão (escolha + justificativa detalhada) e Consequências (efeitos + trade-offs considerados) (p. 5).

**Inferência:**
- Manter ADRs versionados no repositório junto ao código (e conectados a fitness functions automatizadas) transforma intenção arquitetural em histórico auditável que humanos e agentes de código podem ler antes de alterar fronteiras.
- Misturar esquemas OLTP de escrita com consultas pesadas de relatórios OLAP é uma das formas mais rápidas de causar travamentos monolíticos e acoplamento entre domínios — exatamente o que ocorre na Sysops Squad com suas views de Reporting.

*O template de ADR abaixo reproduz a estrutura exata em 4 seções definida no livro (p. 5 impressa, PDF p. 23), acompanhada de um checklist concreto de separação OLTP/OLAP.*

### Exemplo Prático (Criado): Template Padrão de ADR do Livro (ADR-01, p. 5)
- **Cenário:** Um time de arquitetura precisa de um formato leve e consistente para documentar cada decisão estrutural e de dados relevante ao longo de uma migração de monólito.
- **Implementação:** Armazene cada decisão aprovada como um arquivo Markdown ou AsciiDoc de 1–2 páginas contendo quatro seções obrigatórias: Título em frase nominal curta, Contexto (problema + alternativas), Decisão (escolha + justificativa detalhada) e Consequências (efeitos + trade-offs considerados).

```text
# ADR: A short noun phrase containing the architecture decision

## Context
Short one- or two-sentence description of the problem,
plus the explicit list of alternative solutions considered.

## Decision
State the architecture decision clearly and provide a
detailed justification explaining WHY this option was selected.

## Consequences
Describe the aftermath once the decision is applied,
and explicitly document the trade-offs that were considered and accepted.
```

- **Resultado:** Cria uma trilha auditável de 1–2 páginas por decisão (14 ADRs ao longo da Sysops Squad Saga) que preserva o 'porquê' muito após a saída dos arquitetos originais.

### Como Aplicar
1. Classifique cada conjunto de dados afetado como Operacional (OLTP) ou Analítico (OLAP) antes de desenhar limites de serviço.
2. Inclua arquitetos de dados e DBAs desde o primeiro dia das decisões de decomposição estrutural.
3. Escreva um ADR de 1–2 páginas em Markdown/AsciiDoc para cada escolha estruturalmente relevante, listando alternativas descartadas em Contexto.
4. Documente explicitamente as desvantagens aceitas em Consequências em vez de ocultá-las.
5. Conecte cada ADR às fitness functions automatizadas que garantirão seu cumprimento no CI/CD.
- **Onde usar:** Toda decisão arquitetural envolvendo decomposição de serviços, propriedade de dados, tecnologia de persistência, contratos ou coordenação de workflows.
- **Quando NÃO usar:** Refatorações locais triviais ou escolhas reversíveis de implementação dentro de um único componente sem trade-offs entre fronteiras.
- **Verificação:** Um novo engenheiro consegue ler o ADR em menos de 3 minutos e enunciar imediatamente o problema, as alternativas rejeitadas, a opção escolhida e os trade-offs aceitos?

### Trade-Offs e Erros Comuns
- **ADRs enxutos de 1–2 páginas vs. especificações arquiteturais pesadas antecipadas?** Especificações pesadas ficam obsoletas imediatamente e ninguém as lê; ADRs de 1–2 páginas permanecem legíveis e versionáveis junto ao código, trocando prosa exaustiva por alta adesão e racional cristalino.
- [Erro comum] Deixar o design do banco de dados como detalhe posterior ao desenhar microsserviços, gerando acoplamento oculto de esquema.
- [Erro comum] Escrever ADRs que omitem alternativas descartadas ou escondem Consequências negativas, reduzindo-os a carimbos burocráticos.

### Links
- [extends] **fundamentos-arq/architecture-decisions**: Aplica a disciplina de ADRs do FSA2 (formato de Michael Nygard) especificamente como espinha dorsal de registro dos 14 trade-offs distribuídos da Sysops Squad.
- [prerequisite] **arch-hard-parts/pulling-apart-operational-data**: O Capítulo 6 apoia-se diretamente nesta base OLTP para decompor bancos operacionais monolíticos em 5 etapas e 8 famílias de bancos.

- **Termos de busca:** importance of data Tim Berners-Lee bounded context DDD operational data OLTP analytical data OLAP ADR Michael Nygard Thoughtworks Technology Radar Context Decision Consequences

---

## §1.3 · Fitness Functions Arquiteturais e Governança Contínua Automatizada (pp. 6–13)

> **Ideia simples:** Diagramas e revisões manuais não impedem auto-imports de IDE, pressão de prazo ou vulnerabilidades zero-day de corroer a arquitetura. Fitness functions — qualquer mecanismo que realiza uma avaliação objetiva de integridade de uma ou mais características arquiteturais — transformam regras arquiteturais em checklists automatizados e intransponíveis no CI/CD (como JDepend, ArchUnit, NetArchTest e slots de segurança no pipeline).

Traçando a história da automação em engenharia — da integração contínua da eXtreme Programming (XP) com Kent Beck no projeto C3 no início dos anos 1990 à onda DevOps no início dos anos 2000 — os autores mostram que automatizar verificações repetitivas com feedback rápido é o que permite avançar com segurança. A governança arquitetural segue o mesmo caminho: code reviews manuais e comitês de arquitetura chegam tarde demais e deixam passar erosão estrutural. Adotando a definição de Building Evolutionary Architectures (Ford, Parsons, Kua, 2017), uma fitness function arquitetural é 'qualquer mecanismo que realiza uma avaliação objetiva de integridade de alguma característica arquitetural ou combinação de características'. Cada trecho importa: 'qualquer mecanismo' inclui bibliotecas de teste (ArchUnit/NetArchTest/JDepend), ferramentas de higiene (SonarQube), monitores e engenharia do caos; 'avaliação objetiva' exige decompor características compostas vagas como 'agilidade' em propriedades mensuráveis (implantabilidade, testabilidade, tempo de ciclo); e o escopo divide-se em Atômico (uma característica isolada, como ausência de ciclos) versus Holístico (características interdependentes, como segurança afetando performance ou escalabilidade vs. elasticidade).

Uma heurística clara separa fitness functions de testes tradicionais: pergunte 'É necessário conhecimento de domínio para executar este teste?' Se sim (ex.: validar um endereço postal), escreva um teste unitário/funcional/de aceitação; se não (ex.: elasticidade sob pico, zero ciclos de pacotes, acesso estrito entre camadas), escreva uma fitness function. Objetivo não significa estático: fitness functions estáticas retornam valores sem contexto (verdadeiro/falso ou limiar fixo), enquanto dinâmicas avaliam resultados dependentes de contexto (ex.: latência degradando suavemente conforme usuários simultâneos sobem). Embora a maioria rode de forma automática e contínua no CI/CD, algumas são necessariamente manuais (como revisões jurídicas no pipeline). O vazamento da Equifax (7 de setembro de 2017) ilustra por que continuidade supera varreduras manuais: a falha CVE-2017-5638 do Apache Struts recebeu correção em 7 de março de 2017, o DHS alertou em 8 de março, varreduras manuais em 15 de março não alcançaram sistemas antigos e o patch só chegou em 29 de julho após a invasão. Um slot contínuo de fitness functions de segurança em cada pipeline teria falhado os builds automaticamente. Citando O Checklist (The Checklist Manifesto) de Atul Gawande, os autores alertam para não exagerar de uma torre de marfim: use fitness functions como checklist executável para proteger princípios 'importantes, porém não urgentes' contra pressão de prazo, mantendo o arquiteto próximo ao código.

### Princípio: Checklists Executáveis para Invariantes Arquiteturais Importantes e Não Urgentes
- **Regra:** Decomponha metas compostas em propriedades objetivamente mensuráveis e imponha invariantes estruturais, operacionais e de segurança via fitness functions automatizadas contínuas no CI/CD, em vez de revisões manuais tardias.
- **Por que vale:** Auto-imports de IDEs e pressão de prazo corroem silenciosamente a modularidade até uma Big Ball of Mud; verificações automatizadas impedem omissões acidentais tal como checklists cirúrgicos e de aviação.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Traça XP (Kent Beck, projeto C3, início dos anos 1990) e DevOps (início dos anos 2000) como marcos de automação que precedem a governança arquitetural automatizada (p. 6).
- Define fitness function segundo Building Evolutionary Architectures (Ford, Parsons, Kua, 2017), decompõe termos compostos como 'agilidade' em implantabilidade/testabilidade/tempo de ciclo e diferencia escopo Atômico vs. Holístico (pp. 7–8).
- Apresenta o teste decisivo do conhecimento de domínio separando testes unitários ('sim') de fitness functions ('não') (p. 8).
- Ilustra erosão por ciclos (Figura 1-1) com JDepend CycleTest (Exemplo 1-1, p. 9), arquitetura em camadas estrita (Figura 1-2) com ArchUnit (Exemplo 1-2, p. 10) e NetArchTest em .NET (Exemplo 1-3, p. 11).
- Diferencia fitness functions estáticas vs. dinâmicas e gates automatizados vs. manuais (ex.: revisão jurídica) (p. 11).
- Relata o vazamento da Equifax em 2017 no Apache Struts (CVE-2017-5638: patch 7 mar, alerta DHS 8 mar, varredura incompleta 15 mar, patch tardio 29 jul, anúncio 7 set) para motivar slots contínuos de segurança nos pipelines (p. 12).
- Cita The Checklist Manifesto de Atul Gawande e alerta contra o excesso de fitness functions vindas de uma torre de marfim (p. 13).

**Inferência:**
- Em fluxos de código assistidos por IA, fitness functions estruturais automatizadas são ainda mais essenciais porque agentes de código facilmente adicionam imports entre camadas para fazer um teste unitário passar, salvo se o CI bloquear violações estruturais na hora.
- Todo ADR crítico deve mapear diretamente para ao menos uma checagem automatizada (ou justificar explicitamente por que a verificação permanece manual).

*O bloco de código abaixo reproduz os três exemplos do livro em sua estrutura fiel: Exemplo 1-1 (JDepend CycleTest, p. 9), Exemplo 1-2 (ArchUnit layeredArchitecture, p. 10) e Exemplo 1-3 (regra de camadas em NetArchTest C#, p. 11).*

### Exemplo Prático (Criado): Listagens do Livro: JDepend (Ex. 1-1), ArchUnit (Ex. 1-2) e NetArchTest (Ex. 1-3)
- **Cenário:** Desenvolvedores introduzem acidentalmente imports cíclicos via auto-import da IDE e pulam a camada de Serviço a partir de Apresentação/Controller em atalhos de CRUD.
- **Implementação:** Conecte três fitness functions estáticas atômicas no pipeline de CI: JDepend para rejeitar ciclos de pacotes (Ex. 1-1), ArchUnit para impor acesso estrito Controller -> Service -> Persistence em Java (Ex. 1-2) e NetArchTest para proibir referências Presentation -> Data em .NET (Ex. 1-3).

```text
// Example 1-1 (p. 9): JDepend fitness function to detect component cycles
public class CycleTest {
  private JDepend jdepend;
  @BeforeEach
  void init() {
    jdepend = new JDepend();
    jdepend.addDirectory("/path/to/project/persistence/classes");
    jdepend.addDirectory("/path/to/project/web/classes");
    jdepend.addDirectory("/path/to/project/thirdpartyjars");
  }
  @Test
  void testAllPackages() {
    Collection packages = jdepend.analyze();
    assertEquals("Cycles exist", false, jdepend.containsCycles());
  }
}

// Example 1-2 (p. 10): ArchUnit fitness function to govern layers (Java)
layeredArchitecture()
  .layer("Controller").definedBy("..controller..")
  .layer("Service").definedBy("..service..")
  .layer("Persistence").definedBy("..persistence..")
  .whereLayer("Controller").mayNotBeAccessedByAnyLayer()
  .whereLayer("Service").mayOnlyBeAccessedByLayers("Controller")
  .whereLayer("Persistence").mayOnlyBeAccessedByLayers("Service");

// Example 1-3 (p. 11): NetArchTest for layer dependencies (C# / .NET)
// Classes in the presentation should not directly reference repositories
var result = Types.InCurrentDomain()
  .That()
  .ResideInNamespace("NetArchTest.SampleLibrary.Presentation")
  .ShouldNot()
  .HaveDependencyOn("NetArchTest.SampleLibrary.Data")
  .GetResult()
  .IsSuccessful;
```

- **Resultado:** Todo pull request valida modularidade acíclica e limites estritos de camadas em segundos — transformando diagramas arquiteturais em uma especificação executável que desenvolvedores não conseguem pular por descuido.

### Como Aplicar
1. Decomponha características compostas vagas (ex.: 'agilidade') em métricas objetivamente mensuráveis (implantabilidade, testabilidade, tempo de ciclo).
2. Aplique o teste do conhecimento de domínio: direcione regras de negócio a testes unitários/aceitação e invariantes estruturais/operacionais a fitness functions.
3. Classifique cada verificação por escopo (atômico vs. holístico), avaliação (estática vs. dinâmica) e cadência (CI/CD contínuo vs. sob demanda vs. gate manual jurídico).
4. Comece com regras estruturais de alta alavancagem (zero ciclos, fronteiras estritas de camadas/domínios, slots de CVEs de segurança) direto no pipeline.
5. Colabore com desenvolvedores para que as verificações atuem como checklists úteis e não burocracia de torre de marfim.
- **Onde usar:** Qualquer base de código longeva, modernização de monólito, pipeline corporativo regulado (slots contra zero-days) ou repositório multi-time.
- **Quando NÃO usar:** Não construa uma teia rígida de dezenas de regras frágeis a partir de uma torre de marfim para protótipos descartáveis ou utilitários triviais.
- **Verificação:** Introduza propositalmente um import proibido Presentation->Persistence ou um ciclo de pacotes em uma branch de teste: o pipeline de CI falha automaticamente em minutos?

### Trade-Offs e Erros Comuns
- **Fitness functions contínuas automatizadas vs. revisões arquiteturais manuais periódicas?** Revisões manuais não exigem código inicial, mas detectam erosão estrutural ou CVEs zero-day tarde demais (como na Equifax em 2017). Fitness functions automatizadas exigem esforço inicial de escrita e manutenção, mas oferecem proteção contínua e intransponível a custo marginal quase zero.
- **Fitness functions Atômicas vs. Holísticas?** Checagens atômicas rodam rápido e isolam regressões pontuais (ex.: ciclos de pacotes), enquanto checagens holísticas são mais lentas e complexas (ex.: carga + segurança), mas são a única forma de detectar interações destrutivas entre '-ilidades' concorrentes.
- [Erro comum] Confiar em code reviews manuais semanais para pegar ciclos causados por auto-imports da IDE depois que o estrago estrutural já foi integrado.
- [Erro comum] Isolar-se em uma torre de marfim impondo um labirinto rígido de fitness functions que trava entregas sem proteger direcionadores reais.
- [Erro comum] Tratar slogans compostos vagos como 'alta performance' ou 'agilidade' como requisitos testáveis sem decompô-los em métricas objetivas.

### Links
- [extends] **fundamentos-arq/measuring-and-governing-architecture-characteristics**: Estende a taxonomia de funções de aptidão do Cap. 6 do FSA2 para governança concreta de decomposição brownfield e pipelines corporativos contra zero-days.
- [prerequisite] **arch-hard-parts/component-based-decomposition-patterns**: O Capítulo 5 embute 11 fitness functions em pseudocódigo e ArchUnit diretamente em seus 6 padrões de decomposição baseada em componentes.

- **Termos de busca:** architecture fitness function objective integrity assessment composite agility atomic holistic static dynamic manual JDepend ArchUnit NetArchTest SonarQube Equifax CVE-2017-5638 Checklist Manifesto Atul Gawande cyclic dependencies

---

## §1.4 · Arquitetura Versus Design e Nove Definições Simples Fundamentais (pp. 13–15)

> **Ideia simples:** Para manter o foco em trade-offs arquiteturais atemporais ('porquê' antes de 'como') sem se afogar em variações de implementação, o livro fixa nove definições compartilhadas deliberadamente simples — Serviço, Acoplamento, Componente, Síncrono, Assíncrono, Orquestrado, Coreografado, Atomicidade e Contrato.

Invocando a Segunda Lei da Arquitetura de Software de Fundamentos da Arquitetura de Software ('o porquê é mais importante que o como'), os autores explicam três motivos para o livro permanecer firmemente no lado arquitetural do espectro arquitetura vs. design: (1) arquitetos precisam compreender por que uma escolha estrutural supera outra antes de adicionar detalhes de framework; (2) separar conceitos de implementações evita prender a análise a um único broker, protocolo ou provedor de nuvem; e (3) cobrir todas as permutações de implementação tornaria o livro interminável.

Para eliminar ambiguidades semânticas nas Partes I e II, as páginas 14–15 definem nove termos basilares com simplicidade deliberada: (1) Serviço — coleção coesa de funcionalidades implantada como executável independente (refinada via quanta arquiteturais no Cap. 2); (2) Acoplamento — dois artefatos estão acoplados se uma mudança em um puder exigir mudança no outro para manter o funcionamento correto; (3) Componente — bloco construtivo arquitetural que executa uma função de negócio ou infraestrutura, manifestado por pacote Java, namespace C# ou agrupamento de diretórios (ex.: app.business.order.history); (4) Comunicação síncrona — o chamador precisa aguardar a resposta antes de prosseguir; (5) Comunicação assíncrona — o chamador não aguarda a resposta e pode opcionalmente ser notificado depois por canal separado; (6) Coordenação orquestrada — o workflow possui um serviço dedicado cuja responsabilidade principal é coordenar o fluxo; (7) Coordenação coreografada — o workflow não tem orquestrador e os serviços participantes compartilham a coordenação; (8) Atomicidade — todas as partes do workflow mantêm estado consistente o tempo todo (oposto: espectro de consistência eventual); e (9) Contrato — de forma ampla, a interface em qualquer ponto onde duas peças de software se conectam (chamadas de método, APIs remotas, dependências).

### Princípio: Estabeleça Vocabulário Conceitual Comum Antes de Debater Implementação
- **Regra:** Alinhe os times em definições precisas e agnósticas a ferramentas para serviço, acoplamento, componente, síncrono/assíncrono, orquestração/coreografia, atomicidade e contrato antes de escolher protocolos ou ferramentas.
- **Por que vale:** A maioria dos debates acalorados de arquitetura nasce de pessoas usando as mesmas palavras ('serviço', 'assíncrono', 'contrato') com sentidos incompatíveis — ou discutindo Kafka vs. RabbitMQ antes de decidir se assincronismo faz sentido.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Invoca a Segunda Lei da Arquitetura de Software ('o porquê é mais importante que o como') e apresenta os 3 motivos para manter o foco no lado de arquitetura vs. design (pp. 13–14).
- Fornece definições concisas exatas para todos os 9 termos: Serviço, Acoplamento, Componente (com exemplo app.business.order.history), Comunicação síncrona, Comunicação assíncrona, Coordenação orquestrada, Coordenação coreografada, Atomicidade e Contrato (pp. 14–15).

**Inferência:**
- Os 3 pares binários apresentados aqui — Síncrono/Assíncrono, Atômico/Eventual e Orquestrado/Coreografado — são intencionalmente introduzidos cedo porque formam exatamente os três eixos do espaço 3D de acoplamento dinâmico do Cap. 2 e dos 8 padrões de sagas transacionais do Cap. 12.

*O bloco de referência abaixo consolida todas as 9 definições canônicas das páginas 14–15 para consulta rápida por times e LLMs.*

### Exemplo Prático (Criado): As Nove Definições Arquiteturais Compartilhadas (pp. 14–15)
- **Cenário:** Durante um workshop de arquitetura, engenheiros de backend, frontend e dados discordam sobre o que define um 'componente', 'serviço', 'contrato' ou 'acoplamento'.
- **Implementação:** Fixe as 9 definições minimalistas do livro no topo do template de ADR e do guia de revisão de RFCs do time.

```text
1. Service       -> Cohesive functionality deployed as an independent executable.
2. Coupling      -> Change in artifact A might require change in B to keep working.
3. Component     -> Building block (Java package, C# namespace, directory: app.business.order.history).
4. Synchronous   -> Caller must wait for response before proceeding.
5. Asynchronous  -> Caller does not wait; optional notification via separate channel.
6. Orchestrated  -> Dedicated service's primary responsibility is coordinating workflow.
7. Choreographed -> No orchestrator; services share workflow coordination.
8. Atomicity     -> All parts of workflow maintain consistent state at all times (vs. eventual).
9. Contract      -> Interface anywhere two software parts join (methods, remote APIs, deps).
```

- **Resultado:** Elimina ruído terminológico e permite ao time debater o 'porquê' (acoplamento, consistência, coordenação) com clareza antes de escolher tecnologias.

### Como Aplicar
1. Separe o 'porquê' arquitetural (acoplamento, síncrono/assíncrono, atomicidade) do 'como' de design (REST vs. gRPC, Kafka vs. SQS) nas rodadas iniciais de RFC.
2. Teste acoplamento objetivamente: pergunte se uma mudança no artefato A pode forçar mudança no artefato B.
3. Diferencie Componentes lógicos (pacotes/namespaces) de Serviços implantados fisicamente para não confundir modularidade monolítica com distribuição.
4. Use os 3 pares dinâmicos (síncrono/assíncrono, atômico/eventual, orquestrado/coreografado) para classificar todo workflow entre serviços.
- **Onde usar:** Comitês de revisão arquitetural, templates de RFC, reuniões de alinhamento entre times e prompts de sistema de LLMs para revisão de arquitetura.
- **Quando NÃO usar:** Não trate essas definições minimalistas como substitutas de especificações detalhadas de protocolo quando o time entrar na implementação de baixo nível.
- **Verificação:** Quando dois engenheiros discutem um workflow proposto, ambos descrevem comunicação (síncrona/assíncrona), consistência (atômica/eventual) e coordenação (orquestrada/coreografada) com os mesmos significados?

### Trade-Offs e Erros Comuns
- **Foco arquitetural conceitual ('porquê') vs. blueprints presos a implementação ('como')?** Blueprints presos a ferramentas parecem acionáveis hoje, mas envelhecem rápido; o raciocínio conceitual exige traduzir princípios para a sua stack, porém permanece válido entre linguagens, nuvens e décadas.
- [Erro comum] Confundir 'componente' (agrupamento lógico de código/namespace) com 'serviço' (executável implantado de forma independente).
- [Erro comum] Saltar direto para comparações de ferramentas (ex.: Kafka vs. RabbitMQ) antes de decidir se o workflow sequer precisa de semântica assíncrona ou coreografada.

### Links
- [prerequisite] **arch-hard-parts/discerning-coupling**: O Capítulo 2 refina essas definições simples de serviço, acoplamento, síncrono/assíncrono, atomicidade e coordenação no Quantum Arquitetural e no cubo 3D de acoplamento dinâmico.
- [prerequisite] **arch-hard-parts/contracts**: O Capítulo 13 expande esta definição ampla de 'contrato' ao longo do espectro estrito-flexível, contratos guiados pelo consumidor e stamp coupling.

- **Termos de busca:** architecture versus design second law why over how service coupling component package namespace synchronous asynchronous orchestrated choreographed atomicity contract

---

## §1.5 · Introduzindo a Sysops Squad Saga: Linha de Base Monolítica (18 Componentes, 24 Tabelas) (pp. 15–21)

> **Ideia simples:** Como a maior parte do trabalho real de arquitetura ocorre em sistemas brownfield problemáticos e não em brinquedos greenfield, o livro inteiro acompanha uma história concreta de resgate: o monólito de chamados Sysops Squad da Penultimate Electronics — 4 papéis de usuário, fluxos não-chamado e fluxo de chamados em 8 etapas, congelamentos de 5 minutos a 2 horas ameaçando encerrar a linha de negócio, 18 componentes ss.* e 24 tabelas 3FN em um único esquema.

Para ancorar trade-offs abstratos em restrições reais de sistemas brownfield, o livro apresenta o negócio de contratos de suporte Sysops Squad da Penultimate Electronics: clientes de lojas de eletrônicos (computadores, TVs, aparelhos de som) contratam planos de suporte e especialistas de campo visitam residências ou escritórios para realizar reparos. Quatro papéis principais usam o sistema: (1) Administrador (mantém usuários internos, habilidades/localização/disponibilidade dos especialistas, cobrança de clientes e dados estáticos de referência); (2) Cliente (cadastra-se, mantém perfil/contratos/faturamento, abre chamados e responde pesquisas pós-atendimento); (3) Especialista Sysops Squad (recebe chamados atribuídos no app móvel dedicado, pesquisa e atualiza a base de conhecimento, conclui reparos); e (4) Gerente (acompanha operações e recebe relatórios operacionais e analíticos financeiros, de desempenho dos especialistas e de chamados).

Os fluxos se dividem em Não-Chamados (4 fluxos: gestão de especialistas, cadastro de clientes/planos multiproduto, cobrança mensal automática no cartão e extratos, relatórios gerenciais operacionais/analíticos) e Fluxo de Chamados (8 etapas ponta a ponta: cliente abre chamado no site -> sistema escolhe melhor especialista por habilidades, localização, área de atendimento e disponibilidade -> chamado sobe para o app móvel do especialista + SMS -> cliente é notificado por SMS/e-mail conforme preferência -> especialista consulta chamado/localização e pesquisa a KB -> especialista conclui reparo, marca chamado completo e atualiza a KB -> sistema envia link da pesquisa por e-mail -> cliente responde e sistema grava a pesquisa). O negócio corre risco existencial ('Um Cenário Ruim'): chamados perdidos fazem especialistas não aparecerem, especialistas errados chegam sem a habilidade necessária, a abertura de chamados cai com frequência, toda alteração demora demais e quebra outra área, e travamentos derrubam TODA a aplicação de 5 minutos a 2 horas até o reinício — ameaçando encerrar a lucrativa linha de suporte e demitir todos, inclusive os arquitetos.

Estruturalmente, o monólito atual reúne uma única Interface de Usuário com 18 componentes arquiteturais em namespaces ss.* (Figura 1-3 e Tabela 1-1) — destacando-se subcomponentes aninhados em Ticket (Ticket assign, Ticket notify, Ticket route) e Survey (Survey templates, Survey notify), além de um grande componente Reporting — apoiados por um único esquema relacional com 24 tabelas em terceira forma normal (3FN) (Figura 1-4 e Tabela 1-2), com poucas stored procedures ou triggers, mas várias views SQL entre domínios usadas intensamente pelo Reporting. Cada capítulo do Cap. 2 ao Cap. 15 evolui exatamente esta linha de base.

### Princípio: Inventarie Componentes, Fluxos e Dados da Linha de Base Antes de Propor Migração
- **Regra:** Antes de defender qualquer decomposição de monólito, inventarie cada papel de usuário, fluxo crítico, dor operacional, namespace de componente lógico e tabela/view do banco no sistema brownfield atual.
- **Por que vale:** Decisões arquiteturais desconectadas da topologia inicial (componentes aninhados, views compartilhadas, FKs entre domínios, sintomas reais de indisponibilidade) ignoram armadilhas ocultas de acoplamento que fazem migrações fracassarem.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Apresenta o estudo de caso brownfield do monólito Sysops Squad da Penultimate Electronics, seus 4 papéis de usuário (Administrador, Cliente, Especialista Sysops Squad, Gerente), 4 fluxos não-chamado e o fluxo de chamados em 8 etapas (pp. 15–17).
- Detalha 'Um Cenário Ruim': chamados perdidos, especialista errado enviado, indisponibilidade para abrir chamados, mudanças lentas/arriscadas quebrando outras áreas e travamentos derrubando tudo por 5 minutos a 2 horas com risco de fechamento da linha de negócio (pp. 17–18).
- Mapeia todos os 18 componentes ss.* espacialmente na Figura 1-3 (p. 18) e exaustivamente na Tabela 1-1 (p. 19).
- Mapeia todas as 24 tabelas 3FN em esquema único e relacionamentos entre domínios na Figura 1-4 (p. 20) e Tabela 1-2 (pp. 20–21), observando poucas stored procedures/triggers mas várias views usadas pelo Reporting (p. 21).

**Inferência:**
- Mesmo antes de aplicar as métricas do Capítulo 5, as Figuras 1-3 e 1-4 já expõem visualmente três alertas clássicos de sistemas brownfield: componentes aninhados pai/filho (Ticket e Survey), um Reporting superdimensionado lendo todos os domínios via views SQL e um diagrama ER densamente interligado em esquema único.

*O resumo da linha de base abaixo consolida exatamente o inventário da Sysops Squad das pp. 15–21; as reproduções integrais linha a linha da Tabela 1-1 (todos os 18 componentes) e Tabela 1-2 (todas as 24 tabelas) constam nas tabelas completas do capítulo abaixo.*

### Exemplo Prático (Criado): Resumo Diagnóstico da Linha de Base Monolítica da Sysops Squad (pp. 15–21)
- **Cenário:** Os arquitetos da Penultimate Electronics precisam de uma linha de base exata de usuários, fluxos, sintomas de falha, componentes e tabelas antes de avaliar trade-offs distribuídos nos Capítulos 2–15.
- **Implementação:** Documente as 4 personas, 4 fluxos não-chamado + 8 etapas do fluxo de chamados, 18 namespaces de componentes ss.* (Tabela 1-1) e 24 tabelas 3FN em esquema único + views de Reporting (Tabela 1-2).

```text
Users (4): Administrator | Customer | Sysops Squad Expert | Manager
Pain Symptoms: Lost tickets | Wrong expert dispatched | Ticket-entry downtime |
               Slow/risky releases | Full-app freezes (5 min to 2 hr)
Components (18 in ss.*): Login, Billing payment/history, Customer profile/notification,
               Expert profile, KB maint/search, Reporting, Ticket (+assign/notify/route),
               Support contract, Survey (+notify/templates), User maintenance
Database (24 3NF tables, 1 schema): 5 KB + 6 Customer/Billing + 5 Users/Experts +
               3 Ticket + 5 Survey | Few procs/triggers | Many Reporting views
```

- **Resultado:** Estabelece a âncora brownfield compartilhada que permite avaliar cada matriz de trade-offs, ADR e etapa de decomposição dos capítulos seguintes em contexto concreto.

### Como Aplicar
1. Mapeie cada persona de usuário e separe fluxos operacionais centrais (ex.: Chamados) de fluxos administrativos/relatórios (Não-Chamados).
2. Quantifique sintomas concretos de falha de negócio (ex.: travamentos totais de 5 min a 2 h, perda de chamados, releases quebrando áreas) em vez de queixas vagas.
3. Inventarie cada namespace de componente lógico e sinalize estruturas aninhadas pai/filho visualmente (como na Fig. 1-3 e Tabela 1-1).
4. Inventarie cada tabela de banco, agrupamento de chaves estrangeiras, stored procedure, trigger e view SQL entre domínios (como na Fig. 1-4 e Tabela 1-2).
- **Onde usar:** Fase de descoberta de qualquer diagnóstico ou roadmap de modernização de monólito brownfield.
- **Quando NÃO usar:** Não gaste meses imprimindo colunas de centenas de tabelas mortas antes de delimitar fluxos ativos de negócio; omita colunas/views quando o acoplamento de alto nível bastar (como a Figura 1-4 faz intencionalmente).
- **Verificação:** O time consegue rastrear cada fluxo de negócio ponta a ponta diretamente no inventário de componentes e no inventário de tabelas sem pontos cegos?

### Trade-Offs e Erros Comuns
- **Raciocínio baseado em estudo de caso brownfield vs. exemplos greenfield limpos de manual?** Exemplos greenfield parecem bonitos em slides, mas escondem restrições reais como namespaces aninhados, esquemas únicos em 3FN e views de Reporting entre domínios. Linhas de base brownfield aumentam a complexidade inicial, mas geram trade-offs que sobrevivem à produção.
- [Erro comum] Iniciar uma reescrita de monólito ou divisão em microsserviços sem antes inventariar namespaces de componentes, pacotes aninhados e views SQL entre domínios.
- [Erro comum] Ignorar views de relatórios/analytics em um banco de esquema único até tarde na decomposição, quando separar tabelas quebra relatórios gerenciais de surpresa.

### Links
- [prerequisite] **arch-hard-parts/discerning-coupling**: O Capítulo 2 aplica imediatamente a análise de Quantum Arquitetural exatamente sobre esta linha de base monolítica da Sysops Squad.
- [extends] **legacy-code/working-with-legacy-code**: Complementa as táticas de resgate legado em nível de classe de Feathers elevando a modernização brownfield ao nível arquitetural de componentes, esquemas e fluxos.

- **Termos de busca:** Sysops Squad Saga Penultimate Electronics brownfield monolith Administrator Customer Expert Manager nonticketing workflow ticketing workflow bad scenario 18 components 24 tables 3NF Reporting views

---

## Todas as 4 Figuras Inspecionadas (Redesenhos Originais)

### Figure 1-1 (p. 9, PDF 27) — Dependências Cíclicas entre Componentes
- **O que mostra:** Três componentes dispostos em triângulo — Componente A (topo), Componente B (inferior direito) e Componente C (inferior esquerdo) — ligados por um ciclo dirigido de dependências: Componente A → Componente B → Componente C → Componente A, acompanhado pela fitness function JDepend em CI (Exemplo 1-1) que o impede.
- **Como ler:** Siga as setas vermelhas dirigidas ao redor do triângulo: como A depende de B, B depende de C e C volta para A, nenhum componente pode ser extraído ou reutilizado sem arrastar os outros dois junto.
- **Insight:** Auto-imports de IDEs tornam ciclos acidentais triviais; sem uma fitness function contínua automatizada (como containsCycles() == false no JDepend), o grafo de dependências degenera silenciosamente em uma Big Ball of Mud.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-1-1.svg

```text
              +-------------+
              | Component A |
              +-------------+
                ^         \
        imports/           \imports
              /   CYCLE!    v
  +-------------+       +-------------+
  | Component C |<------| Component B |
  +-------------+imports+-------------+
  CI Fitness Function (Ex. 1-1): assertFalse(jdepend.containsCycles())
```

### Figure 1-2 (p. 10, PDF 28) — Arquitetura Tradicional em Camadas
- **O que mostra:** Uma aplicação monolítica empilhada em quatro camadas — Presentation, Controller, Service e Persistence — comunicando-se bidirecionalmente com um cilindro Database abaixo, acompanhada pelas regras de governança em ArchUnit (Exemplo 1-2) e NetArchTest (Exemplo 1-3).
- **Como ler:** Leia de cima para baixo pelas quatro camadas horizontais dentro do monólito implantável e confira no cartão à direita quais chamadas entre camadas o CI permite (Controller → Service → Persistence) e quais atalhos ele bloqueia (Presentation → Data/Persistence).
- **Insight:** A separação macroestrutural de responsabilidades só sobrevive à pressão de prazos quando codificada fora de diagramas estáticos como regras executáveis de ArchUnit ou NetArchTest no CI.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-1-2.svg

```text
+-------------------------------+   ArchUnit (Ex. 1-2) & NetArchTest (Ex. 1-3)
|        Presentation           |   - Controller: accessed by no layer
|-------------------------------|   - Service: only by Controller
|          Controller           |   - Persistence: only by Service
|-------------------------------|   - Presentation !-> Data/Persistence
|            Service            |
|-------------------------------|
|          Persistence          |
+---------------+---------------+
                ^
                | (bidirectional)
                v
          [  Database  ]
```

### Figure 1-3 (p. 18, PDF 36) — Componentes Dentro da Aplicação Sysops Squad Existente
- **O que mostra:** O monólito implantável da Sysops Squad contendo a User Interface no topo e todos os 18 componentes ss.* abaixo — visualizando explicitamente subcomponentes aninhados dentro de Ticket (Ticket notify, Ticket assign, Ticket route) e Survey (Survey templates, Survey notify), além do bloco superdimensionado de Reporting à direita.
- **Como ler:** Percorra o interior da fronteira única de implantação de cima para baixo: UI compartilhada no topo, componentes de login/faturamento/cliente/especialista/KB nas linhas superiores, contêineres aninhados Ticket e Survey + Support contract e User maintenance embaixo à esquerda, e o grande bloco Reporting ocupando a parte inferior direita.
- **Insight:** Tudo reside dentro de um único monólito com namespaces aninhados e um bloco Reporting superdimensionado — explicando por que um único erro congela o negócio inteiro e estabelecendo o estado inicial exato para os 6 padrões de decomposição do Capítulo 5.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-1-3.svg

```text
+------------------------------------------------------------------+
|                        User Interface                            |
+---------+---------------+---------------+------------------------+
|  Login  |Billing payment|Billing history| Customer notification  |
+---------+---------------+-------+-------+-----------+------------+
|     Customer profile    |Expert |   KB maint        | KB search  |
|                         |profile|                   |            |
+-------------------------+-------+-------------------+------------+
| Ticket [notify | assign | route]          |                      |
+-------------------------------------------+      Reporting       |
| Survey [templates | notify]               |    (ss.reporting)    |
+-------------------------------------------+   (Experts, Tickets, |
| Support contract (ss.supportcontract)     |      Financial)      |
+-------------------------------------------+                      |
| User maintenance (ss.users)               |                      |
+-------------------------------------------+----------------------+
```

### Figure 1-4 (p. 20, PDF 38) — Modelo de Dados Dentro da Aplicação Sysops Squad Existente
- **O que mostra:** Todas as 24 tabelas em terceira forma normal (3FN) hospedadas em um único esquema de banco de dados da Sysops Squad (colunas e views de Reporting omitidas por brevidade), agrupadas em 5 clusters visuais de entidades (Base de Conhecimento, Cliente e Faturamento, Usuários e Especialistas, Chamados, Pesquisas) ligados por linhas de chave estrangeira entre domínios.
- **Como ler:** Inspecione os 5 clusters tracejados de entidades (5 KB, 6 Cliente/Faturamento, 5 Usuários/Especialistas, 3 Chamados, 5 Pesquisas = 24 tabelas) e rastreie as linhas vermelhas entre clusters (Article → Ticket/Sysops_User, Customer → Ticket/Survey_Administered, Sysops_User → Ticket/Ticket_History/Survey) que amarram os dados do monólito.
- **Insight:** Como todas as 24 tabelas vivem em um único esquema 3FN com chaves estrangeiras entre domínios e views de Reporting, separar apenas componentes de código não gera desacoplamento real até que os dados operacionais sejam decompostos no Capítulo 6.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-1-4.svg

```text
[KB (5): Tag, Keyword, Article, Article_Keyword, Article_Tag]
      | (FKs to Sysops_User & Ticket)
      v
[Users/Experts (5): Location, Sysops_User, Expert_Profile, Profile, Expertise]
      | (FKs to Ticket, Ticket_History, Survey)
      v
[Tickets (3): Ticket, Ticket_History, Ticket_Type] <-- [Customer/Billing (6): Customer,
      |                                                  Customer_Notification, Contract,
      v                                                  Billing, Payment, Payment_Method]
[Surveys (5): Question, Survey, Survey_Question, Survey_Administered, Survey_Response]
(Single 3NF schema · 24 tables · Few procs/triggers · Many Reporting views)
```
