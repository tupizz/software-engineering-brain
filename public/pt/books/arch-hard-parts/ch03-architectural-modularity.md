# SAHP Capítulo 3: Modularidade Arquitetural

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 45–62 (PDF 63–80)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch03-architectural-modularity
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 14/18 extracted

> **Resumo direto:** Nunca desmonte um monólito apenas porque 'nada mais funcionou' — construa um caso de negócio baseado em evidências ligando falhas concretas do sistema aos cinco direcionadores de modularidade arquitetural: Manutenibilidade, Testabilidade e Implantabilidade (que impulsionam Agilidade e Speed-to-Market), mais Escalabilidade/Elasticidade e Disponibilidade/Tolerância a Falhas (que juntos entregam Vantagem Competitiva). Crucialmente, modularidade nem sempre exige distribuição (Monólito Modular e Microkernel já entregam forte manutenibilidade/testabilidade/implantabilidade), e excesso de chamadas síncronas entre serviços corrói todos os ganhos em uma 'grande bola de lama distribuída'.

## §3.1 · Por Que Modularidade Arquitetural Importa e a Hierarquia dos Direcionadores (pp. 45–50)

> **Ideia simples:** Ao contrário de um arranha-céu cuja estrutura fica fixa por décadas, a arquitetura de software precisa absorver continuamente mudanças de negócio (fusões/aquisições, concorrência, IA/ML, demanda) e técnicas (nuvem, contêineres, DevOps). Explicar a capacidade do monólito com a analogia dos copos d'água (um copo cheio vs. dois meios-cheios) e mapear cinco direcionadores técnicos (Manutenibilidade, Testabilidade, Implantabilidade, Escalabilidade e Disponibilidade/Tolerância a Falhas) diretamente para Agilidade, Speed-to-Market e Vantagem Competitiva transforma refatoração em um caso de negócio financiável.

O Capítulo 3 abre após uma reunião tensa em que os patrocinadores da Penultimate Electronics ameaçam encerrar a linha de negócios Sysops Squad. Quando Austen defende desmontar o monólito 'porque nada mais funcionou', o arquiteto líder Logan rejeita a ideia na hora: executivos jamais aprovarão uma migração cara sem um caso de negócio ligando os benefícios da modularidade aos problemas reais do sistema e documentando os trade-offs. Empresas enfrentam mudanças constantes — fusões e aquisições (multiplicando clientes de repente), concorrência, IA/ML — somadas a evoluções técnicas (contêineres, nuvem, DevOps, pipelines de entrega contínua). Diferente de um prédio físico, a arquitetura de software precisa evoluir sempre.

Para explicar limites de capacidade monolítica a executivos C-level, os autores apresentam a Analogia do Copo d'Água (Figuras 3-1 e 3-2): o copo representa o servidor/VM (CPU, memória, threads) e a água representa o monólito. Quando o monólito enche o copo, clonar outro copo apenas replica o mesmo nível cheio — já dividir a aplicação em duas partes coloca metade em um copo vazio, liberando 50% de folga para crescimento. Citando a Forbes (jan. 2020, David Benjamin e David Komlos) sobre correções rápidas de rumo separarem vencedores de perdedores, a Figura 3-3 organiza os direcionadores em árvore de valor: Manutenibilidade, Testabilidade e Implantabilidade compõem Agilidade -> Speed-to-Market; unir Speed-to-Market com Escalabilidade e Disponibilidade/Tolerância a Falhas entrega Vantagem Competitiva. Crucialmente, os autores destacam que modularidade NÃO exige distribuição automaticamente: Monólito Modular (particionado por domínio) ou Microkernel (plugins) já entregam forte manutenibilidade, testabilidade e implantabilidade em uma única unidade de implantação.

### Princípio: Justifique Toda Decomposição com Direcionadores Explícitos de Negócio para Técnica
- **Regra:** Nunca proponha desmontar um monólito sem mapear dores concretas de negócio nos 5 direcionadores de modularidade (Fig. 3-3) e verificar se modularidade monolítica (Monólito Modular / Microkernel) já resolve antes de pagar custos distribuídos.
- **Por que vale:** Stakeholders financiam resultados mensuráveis de speed-to-market, disponibilidade e crescimento — não slogans de refatoração — e a modularidade monolítica evita complexidade distribuída quando escala e isolamento de falhas não são o gargalo.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Logan alerta Addison e Austen que 'nada mais funcionou' não justifica investimento; é preciso mapear benefícios de modularidade aos problemas atuais e documentar trade-offs (p. 46).
- Apresenta a Analogia do Copo d'Água (Figs. 3-1 e 3-2) para explicar a executivos C-level o teto de capacidade do monólito vs. 50% de folga modular (pp. 47–48).
- Cita Forbes (jan. 2020, David Benjamin e David Komlos) sobre correções rápidas de rumo e mapeia os direcionadores na Figura 3-3: Disponibilidade + Speed-to-Market (Agilidade <- Implantabilidade, Testabilidade, Manutenibilidade) + Escalabilidade -> Vantagem Competitiva (pp. 49–50).
- Enfatiza explicitamente que modularidade não exige distribuição: Monólito Modular (particionado por domínio) e Microkernel (plugins) entregam manutenibilidade, testabilidade e implantabilidade sem distribuir (p. 50).

**Inferência:**
- A Figura 3-3 funciona como filtro de decisão entre Monólito Modular e Arquitetura Distribuída: se as dores estão apenas em Agilidade (Manutenibilidade, Testabilidade, Implantabilidade), um Monólito Modular costuma vencer; se Disponibilidade/Tolerância a Falhas ou Escalabilidade/Elasticidade independentes falham, unidades distribuídas se justificam.

*A matriz de decisão direcionador-para-estilo abaixo sintetiza a Figura 3-3 e a distinção monolítico vs. distribuído da p. 50.*

### Exemplo Prático (Criado): Filtrando Propostas de Refatoração com a Árvore de Direcionadores da Figura 3-3
- **Cenário:** Dois times internos pedem orçamento de 9 meses para migrar seus sistemas para microsserviços.
- **Implementação:** Mapeie os sintomas reais de cada time nos cinco direcionadores da Figura 3-3 antes de aprovar infraestrutura distribuída.

```text
Team A (Internal HR App): Pain = slow changes & messy tests. Zero scale/uptime crisis.
  -> Drivers hit: Maintainability + Testability only -> Refactor to Modular Monolith (avoid distributed tax).

Team B (Customer Ticketing): Pain = reporting crashes freeze customer ticket entry + >25 user load stalls.
  -> Drivers hit: Availability/Fault Tolerance + Scalability + Agility -> Distributed architecture justified.
```

- **Resultado:** Direciona o investimento de engenharia apenas onde a modularidade distribuída resolve gargalos reais de negócio.

### Como Aplicar
1. Comece pelas falhas observadas de negócio (cancelamentos, quedas, entregas lentas), nunca por um jargão arquitetural.
2. Mapeie cada falha nos direcionadores técnicos exatos da Figura 3-3 (Manutenibilidade, Testabilidade, Implantabilidade, Escalabilidade, Disponibilidade/Tolerância a Falhas).
3. Verifique se apenas direcionadores de Agilidade se aplicam — se sim, avalie Monólito Modular ou Microkernel primeiro.
4. Use a Analogia do Copo d'Água e a hierarquia da Figura 3-3 para apresentar retorno e consequências aos patrocinadores.
- **Onde usar:** Propostas de financiamento executivo, inícios de modernização de monólitos e gates de revisão arquitetural.
- **Quando NÃO usar:** Aplicações pequenas e estáveis com baixa taxa de mudança e folga confortável de servidor vertical.
- **Verificação:** Toda decomposição proposta liga-se diretamente a ao menos uma falha mensurável nos cinco direcionadores da Figura 3-3 E avalia explicitamente modularidade monolítica antes?

### Trade-Offs e Erros Comuns
- **Modularidade monolítica (Monólito Modular / Microkernel) vs. modularidade distribuída (SBA / Microsserviços)?** A modularidade monolítica melhora manutenibilidade, testabilidade e organização lógica sem latência de rede, transações distribuídas ou operação multi-serviço; a modularidade distribuída libera escalabilidade, elasticidade e isolamento de falhas independentes ao custo de complexidade operacional distribuída.
- [Erro comum] Propor uma reescrita cara de monólito a executivos dizendo que 'nada mais funcionou', sem direcionadores baseados em evidências.
- [Erro comum] Equiparar 'modularidade arquitetural' exclusivamente a microsserviços ignorando Monólito Modular e Microkernel.

### Links
- [extends] **fundamentos-arq/modular-monolith-architecture**: Conecta-se diretamente ao capítulo de Monólito Modular do FSA2 mostrando como monólitos particionados por domínio entregam agilidade antes da distribuição.

- **Termos de busca:** architectural modularity water glass analogy capacity headroom competitive advantage speed-to-market agility maintainability testability deployability scalability availability fault tolerance modular monolith microkernel Forbes

---

## §3.2 · Direcionadores de Agilidade: Manutenibilidade, Testabilidade e Implantabilidade (e a Armadilha da Lama Distribuída) (pp. 50–56)

> **Ideia simples:** A modularidade impulsiona a Agilidade por três alavancas: reduzir o escopo de mudança do nível de aplicação (Camadas) para domínio (Baseada em Serviços) e função (Microsserviços) na Manutenibilidade; encurtar o escopo de regressão e elevar a completude na Testabilidade; e reduzir cerimônia, risco e intervalo entre releases na Implantabilidade. Alerta: se serviços pequenos conversarem demais entre si, o escopo de testes e o risco de deploy retornam — criando uma 'grande bola de lama distribuída'.

Manutenibilidade mede a facilidade de adicionar, alterar ou remover funcionalidades e aplicar patches ou atualizações de framework. Como características compostas são difíceis de quantificar, os autores citam Alexander von Zitzewitz (fundador da hello2morrow) e sua forma inicial de Nível de Manutenibilidade ML = 100 * soma(ci) (0% a 100% sobre k componentes lógicos, destacando que maior acoplamento de entrada reduz a manutenibilidade geral), junto a cinco métricas práticas de componentes: acoplamento, coesão, complexidade ciclomática, tamanho do componente (instruções agregadas) e particionamento técnico vs. por domínio. Acompanhar uma mudança concreta — adicionar data de expiração à lista de desejos (wish list) do cliente — mostra o escopo de mudança encolhendo nitidamente: nível de Aplicação no Monólito em Camadas (Figura 3-4, coordenando 3 times: UI, backend e banco), nível de Domínio na Arquitetura Baseada em Serviços (Figura 3-5, isolando 1 de 4 serviços de domínio) e nível de Função em Microsserviços (Figura 3-6, tocando 1 de 6 serviços e seu banco privado).

Testabilidade une facilidade de testar e completude dos testes. Monólitos gigantes obrigam desenvolvedores a rodar centenas ou milhares de testes de regressão para uma mudança mínima e investigar falhas sem relação. Dividir em unidades independentes reduz o escopo e eleva a completude — EXCETO quando os serviços conversam demais entre si: a Figura 3-7 mostra que, enquanto alterar o Serviço A isolado testa só o Serviço A, conectar A -> B -> C -> A expande o escopo de teste de volta aos três serviços. Implantabilidade engloba igualmente três fatores — facilidade, frequência e risco (equilibrados à capacidade do cliente absorver mudanças). Monólitos sofrem com cerimônia mensal/quinzenal (code freezes, deploys simulados, lotes arriscados). Porém serviços pequenos e acoplados também arruínam a implantabilidade; citando Matt Stine: 'Se seus microsserviços precisam ser implantados como conjunto completo em ordem específica, coloque-os de volta em um monólito e poupe-se dessa dor' — a infame 'grande bola de lama distribuída'.

Definições exatas das métricas de manutenibilidade por componente no Capítulo 3 (p. 51 / PDF p. 69): (1) Acoplamento de componentes (Component coupling) — 'O grau e a maneira como os componentes conhecem uns aos outros'; (2) Coesão de componentes (Component cohesion) — 'O grau e a maneira como as operações de um componente se inter-relacionam'; (3) Complexidade ciclomática (Cyclomatic complexity) — 'O nível geral de indireção e aninhamento dentro de um componente'; (4) Tamanho do componente (Component size) — 'O número de instruções de código agregadas dentro de um componente'; e (5) Particionamento técnico versus de domínio — componentes alinhados por uso técnico ou propósito de domínio. No exemplo de data de expiração da Wishlist (p. 52 / PDF p. 70), a mudança em camadas coordena ao menos três times: UI adiciona o campo na tela; Backend adiciona regras de negócio e altera contratos; Banco de dados altera o schema da tabela Wishlist para incluir a coluna de expiração.

### Princípio: Ganhos de Modularidade Exigem Baixo Acoplamento Entre Serviços (Evite o Monólito Distribuído)
- **Regra:** Acompanhe juntos o escopo de mudança (aplicação -> domínio -> função), escopo de testes de regressão e implantabilidade independente; se serviços exigirem testes em bloco ou deploy ordenado conjunto, pare de fatiar e revise o acoplamento.
- **Por que vale:** Serviços verbosos recriam a dor de testes e deploy do monólito sobre a rede — gerando uma 'grande bola de lama distribuída' com custo operacional maior que o monólito original.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Cita a fórmula de nível de manutenibilidade de Alexander von Zitzewitz (hello2morrow) ML = 100 * soma(ci) e lista 5 métricas relativas: acoplamento, coesão, complexidade ciclomática, tamanho de componente e particionamento técnico vs. por domínio (pp. 50–51).
- Acompanha a adição de data de expiração à wish list em Camadas (Fig. 3-4, 3 times: UI/backend/banco), Baseada em Serviços (Fig. 3-5, nível de domínio) e Microsserviços (Fig. 3-6, nível de função) (pp. 51–53).
- Define Testabilidade (facilidade + completude) e ilustra na Figura 3-7 como chamadas entre serviços (A->B->C->A) expandem o escopo de testes de volta aos 3 serviços (pp. 54–55).
- Define Implantabilidade (facilidade + frequência + risco, equilibrados à absorção do usuário) e cita Matt Stine alertando contra deploys ordenados da 'grande bola de lama distribuída' (pp. 55–56).
- Define explicitamente as cinco métricas de manutenibilidade por componente na p. 51 (PDF p. 69): Acoplamento de componentes, Coesão de componentes, Complexidade ciclomática, Tamanho do componente e Particionamento técnico vs. domínio, além do exemplo dos três times na p. 52.

**Inferência:**
- O exemplo da data de expiração na wish list expõe a Lei de Conway na prática: particionamento em camadas técnicas força handoffs entre 3 times para uma única feature, enquanto particionamento por domínio permite entrega ponta a ponta por um único time.

*O comparativo abaixo captura a progressão exata de escopo de mudança da wish list nas Figuras 3-4, 3-5 e 3-6 (pp. 51–56).*

### Exemplo Prático (Criado): Escopo de Mudança da Data de Expiração na Wishlist em Três Estilos Arquiteturais (pp. 51–53)
- **Cenário:** O time de produto exige adicionar um campo de data de expiração aos itens da lista de desejos do cliente.
- **Implementação:** Compare handoffs entre times, raio de impacto da implantação e escopo de testes de regressão em Monólito em Camadas, Arquitetura Baseada em Serviços e Microsserviços.

```text
1. Monolithic Layered (Fig. 3-4): Application-level change scope
   -> 3 teams (UI + Backend + DBA) | Full app regression | Entire monolith redeployed
2. Service-Based Arch (Fig. 3-5): Domain-level change scope
   -> 1 of 4 domain services + UI + shared DB | Domain-scoped tests | 1 domain service deployed
3. Microservices (Fig. 3-6):      Function-level change scope
   -> 1 Wishlist service + private DB + UI | Function-scoped tests | 1 tiny service deployed
   (Warning: only holds if Wishlist is NOT tightly chained via sync calls as in Fig. 3-7!)
```

- **Resultado:** Demonstra claramente como o particionamento por domínio reduz o custo de coordenação — lembrando que conversas excessivas entre serviços corroem o ganho.

### Como Aplicar
1. Meça a manutenibilidade atual usando acoplamento de componentes, coesão, complexidade ciclomática, tamanho e estilo de particionamento.
2. Meça testabilidade verificando TANTO facilidade/tempo de execução QUANTO percentual de testes obsoletos/comentados (completude).
3. Meça implantabilidade considerando facilidade, frequência de release, cerimônia (code freezes/deploys simulados) e risco de falha.
4. Audite grafos de chamada após dividir: aplique a regra de Matt Stine se serviços exigirem deploy ordenado em conjunto.
- **Onde usar:** Diagnóstico de pipelines lentos, suítes de regressão monolíticas instáveis e avaliação de sintomas de monólito distribuído.
- **Quando NÃO usar:** Não acelere a frequência de deploy além da capacidade dos usuários finais ou clientes corporativos absorverem mudanças de UI e fluxo.
- **Verificação:** Uma mudança de funcionalidade consegue ser testada na suíte de um único serviço e implantada de forma independente sem coordenar ordem de deploy com serviços vizinhos?

### Trade-Offs e Erros Comuns
- **Unidades menores de implantação vs. sobrecarga de comunicação entre serviços?** Encolher serviços reduz o escopo local de mudança e teste, mas fatiar demais aumenta dependências entre serviços (Fig. 3-7), revertendo os ganhos de testabilidade e implantabilidade em um monólito distribuído.
- [Erro comum] Confundir 'ter muitos testes unitários' com alta testabilidade quando 30%+ estão comentados/obsoletos e toda a suíte precisa rodar para qualquer edição mínima.
- [Erro comum] Implantar microsserviços em ordem sequencial obrigatória ('grande bola de lama distribuída').

### Links
- [prerequisite] **arch-hard-parts/service-granularity**: O Capítulo 7 formaliza como equilibrar desintegradores e integradores de granularidade para evitar a armadilha da lama distribuída de Matt Stine.

- **Termos de busca:** maintainability Alexander von Zitzewitz hello2morrow ML formula component coupling cohesion cyclomatic complexity wish list expiration testability ease completeness deployability Matt Stine big ball of distributed mud

---

## §3.3 · Escalabilidade vs. Elasticidade (Notas de Estrelas e MTTS) e Disponibilidade / Tolerância a Falhas (pp. 56–59)

> **Ideia simples:** Escalabilidade lida com crescimento gradual de longo prazo (função principalmente de modularidade), enquanto Elasticidade lida com picos repentinos e erráticos como venda de ingressos saltando de 20 para 3.000 usuários em segundos (função principalmente de granularidade e baixo Mean Time To Startup / MTTS). Tolerância a falhas mantém partes não afetadas operando quando uma área sofre erro fatal — algo que clonar um monólito não garante contra bugs de código e que dependências síncronas entre serviços destroem imediatamente.

Os autores traçam uma linha nítida entre Escalabilidade (manter responsividade conforme a carga cresce gradualmente ao longo do tempo) e Elasticidade (manter responsividade durante picos instantâneos e erráticos — Figura 3-8). Um sistema de venda de ingressos de shows ilustra bem a elasticidade: saltar de 20 para 3.000 usuários simultâneos em segundos exige um Mean Time To Startup (MTTS) baixíssimo, obtido arquiteturalmente por serviços pequenos e no design por runtimes leves. Logo, escalabilidade é principalmente função de modularidade (unidades separadas), enquanto elasticidade é principalmente função de granularidade (tamanho reduzido / MTTS rápido). A Figura 3-9 quantifica essa evolução com notas exatas: Arquitetura Monolítica recebe 1/5 em Escalabilidade e 1/5 em Elasticidade (escala no nível da aplicação, cara na nuvem, MTTS ruim); Baseada em Serviços sobe para 3/5 em Escalabilidade mas apenas 2/5 em Elasticidade (serviços de domínio maiores têm MTTS razoável/lento); Microsserviços maximizam ambas em 5/5 e 5/5 (escala por função, excelente MTTS). Novamente, excesso de chamadas síncronas entre serviços degrada ambas.

Disponibilidade/Tolerância a Falhas, no contexto de modularidade, significa partes do sistema continuarem responsivas e disponíveis quando outra parte sofre falha catastrófica (ex.: um erro de falta de memória no processamento de pagamentos não deve impedir clientes de buscar produtos e fazer pedidos). Balancear carga entre várias réplicas idênticas de um monólito é caro e ineficaz contra bugs de programação, pois o mesmo bug existe em todas as cópias e pode derrubar todas. Dividir o sistema em múltiplas unidades isola falhas catastróficas no nível de domínio ou função — com uma ressalva vital: se o Serviço A depender sincronamente do Serviço B que falhou, a tolerância a falhas se perde. Comunicação assíncrona é, portanto, essencial para manter tolerância a falhas distribuída.

### Princípio: Alinhe Granularidade às Necessidades de MTTS/Elasticidade e Isole Falhas Assincronamente
- **Regra:** Use unidades de implantação separadas para escalabilidade e isolamento de falhas, reserve serviços granulares de baixo MTTS para onde elasticidade de pico exigir e remova cadeias síncronas entre fronteiras de falha.
- **Por que vale:** Serviços de domínio escalam bem gradualmente (3/5), mas iniciam devagar demais para picos súbitos (2/5), enquanto chamadas síncronas propagam a queda de um serviço diretamente para seus chamadores.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Define Escalabilidade (crescimento gradual) vs. Elasticidade (picos instantâneos erráticos), ilustrados pela Figura 3-8 e pelo exemplo de venda de ingressos saltando de 20 para 3.000 usuários simultâneos em segundos, guiado por Mean Time To Startup (MTTS) (pp. 56–57).
- Distingue elasticidade como função de granularidade vs. escalabilidade como função de modularidade, apresentando notas exatas na Figura 3-9: Monolítica (1★/1★), Baseada em Serviços (3★/2★), Microsserviços (5★/5★) (pp. 57–58).
- Define Tolerância a Falhas com o exemplo de crash OOM no pagamento de varejo, explica por que réplicas balanceadas de monólito falham contra bugs compartilhados e alerta que dependências síncronas anulam o isolamento de falhas (pp. 58–59).

**Inferência:**
- Como a cobrança em nuvem incide por réplica provisionada, escalar um monólito inteiro apenas para atender um endpoint quente multiplica o gasto — tornando a extração seletiva de subsistemas pesados ou instáveis (como Reporting ou Ticketing) muito mais econômica.

*O bloco comparativo abaixo resume as notas exatas de estrelas e perfis de MTTS da Figura 3-9 (pp. 57–58).*

### Exemplo Prático (Criado): Perfil de Escalabilidade, Elasticidade e Isolamento de Falhas por Estilo (Fig. 3-9, pp. 57–59)
- **Cenário:** Um arquiteto precisa decidir se Arquitetura Baseada em Serviços basta ou se Microsserviços são necessários para um sistema com picos súbitos de 150x e isolamento estrito de falhas.
- **Implementação:** Avalie escalabilidade, elasticidade/MTTS e propagação síncrona de falhas nos três estilos.

```text
Monolithic Layered: Scalability 1/5 | Elasticity 1/5 | Poor MTTS | App-level fault blast radius
Service-Based Arch: Scalability 3/5 | Elasticity 2/5 | Fair MTTS | Domain-level fault isolation
Microservices:      Scalability 5/5 | Elasticity 5/5 | Excellent MTTS | Function-level isolation
(Critical rule: minimize synchronous inter-service calls so bursts & crashes do not cascade!)
```

- **Resultado:** Esclarece por que cargas de venda relâmpago/ingressos exigem microsserviços granulares de baixo MTTS com desacoplamento assíncrono, enquanto domínios corporativos de crescimento gradual prosperam em Arquitetura Baseada em Serviços.

### Como Aplicar
1. Classifique os padrões de tráfego: crescimento gradual (Escalabilidade) vs. picos abruptos (Elasticidade).
2. Meça o Mean Time To Startup (MTTS) das unidades candidatas frente ao tempo de subida dos picos.
3. Identifique subsistemas instáveis ou pesados (ex.: relatórios, pagamentos) que nunca podem derrubar fluxos centrais.
4. Quebre dependências síncronas em fronteiras de isolamento de falhas usando filas assíncronas ou degradação graciosa.
- **Onde usar:** Planejamento de capacidade, otimização de custos em nuvem, design de alta disponibilidade e pós-mortems de incidentes.
- **Quando NÃO usar:** Não persiga micro-elasticidade 5/5 (pagando seu imposto operacional) para cargas internas previsíveis onde a escalabilidade 3/5 da Arquitetura Baseada em Serviços já supera projeções de 5 anos.
- **Verificação:** Simule uma queda por falta de memória em um subsistema secundário (como Reporting ou Surveys): a funcionalidade central do cliente permanece 100% responsiva sem timeouts em cascata?

### Trade-Offs e Erros Comuns
- **Serviços de domínio maiores (SBA: 3★ escala / 2★ elasticidade) vs. microsserviços granulares (5★ / 5★)?** Serviços de domínio maiores são muito mais simples de construir e operar, mas sobem devagar demais (MTTS médio) para picos súbitos de 150x; microsserviços granulares atingem MTTS rápido e contenção de falhas por função ao preço de workflows distribuídos, latência de rede e maior complexidade operacional.
- [Erro comum] Assumir que balancear múltiplas réplicas do monólito garante tolerância a falhas contra bugs de código que derrubam todas as réplicas igualmente.
- [Erro comum] Dividir serviços buscando tolerância a falhas mantendo chamadas síncronas entre eles, fazendo a falha de um ainda derrubar o chamador.

### Links
- [extends] **fundamentos-arq/microservices-architecture**: Alinha-se diretamente às matrizes padronizadas de estrelas do FSA2 entre Camadas, Baseada em Serviços e Microsserviços.

- **Termos de busca:** scalability elasticity MTTS mean time to startup concert ticketing 20 3000 concurrent users star ratings 1 3 5 fault tolerance availability OOM payment crash asynchronous

---

## §3.4 · Sysops Squad Saga: Mapeando Métricas Reais aos Direcionadores e ADR-02 (pp. 59–62)

> **Ideia simples:** Addison e Austen transformam a crise da Sysops Squad em um caso de negócio aprovado sustentando cada direcionador de modularidade com evidências concretas de produção — mais de 30% dos testes unitários comentados/obsoletos, releases mensais arriscadas impostas por Parker com deploys simulados e code freezes, pesquisas/relatórios derrubando chamados centrais e a descoberta de Sydney de que o monólito trava sempre que >25 clientes abrem chamados simultaneamente OU relatórios operacionais rodam de dia — codificado no ADR-02 com 6 objetivos explícitos e 4 consequências honestas.

Percorrendo sistematicamente as queixas dos patrocinadores, Addison e Austen vinculam cada sintoma a métricas concretas e aos cinco direcionadores da Figura 3-3: (1) Manutenibilidade — desenvolvedores reclamam que o monólito é grande demais para localizar mudanças com segurança sem quebrar áreas não relacionadas; (2) Testabilidade — Austen inicialmente acha que os testes unitários cobrem isso até Addison mostrar que mais de 30% dos casos estão comentados ou obsoletos, fluxos críticos não têm cobertura e rodar toda a suíte monolítica gera falhas sem relação; (3) Implantabilidade — por causa do alto risco, Parker impõe releases mensais com code freezes e deploys simulados, empilhando mudanças combinadas sem teste conjunto; Addison esclarece que implantabilidade é TANTO uma questão de pipeline QUANTO de escopo arquitetural.

Em seguida, diagnosticam os cancelamentos de clientes usando telemetria real: (4) Disponibilidade/Tolerância a Falhas — métricas recentes revelam que não é o núcleo de chamados que derruba o sistema, mas sim Customer Surveys e Reporting, logo isolá-los mantém o atendimento de pé; e (5) Escalabilidade + Carga de Banco — a análise da desenvolvedora Sydney identifica dois gatilhos exatos de congelamento: mais de 25 clientes criando chamados ao mesmo tempo E a execução de relatórios operacionais durante o dia enquanto clientes abrem chamados. Separar tanto a aplicação QUANTO o banco monolítico isola a carga de relatórios e escala os chamados. Addison registra todos os 6 ganhos e 4 consequências honestas (atraso em novas features, custo a estimar, engenheiros de release gerindo múltiplas unidades até atualizar o pipeline e necessidade de decompor o banco) no ADR-02 ('Migrate Sysops Squad Application to a Distributed Architecture', pp. 61–62), obtendo aprovação imediata dos patrocinadores.

### Princípio: Ancore Casos de Negócio Arquiteturais em Telemetria e Consequências Honestas
- **Regra:** Associe cada direcionador de modularidade no ADR de migração a telemetria real de produção (% de testes obsoletos, culpados por quedas, limiares de travamento) e declare com transparência atrasos de features, custos, pipeline e decomposição de banco.
- **Por que vale:** Métricas honestas conquistam confiança executiva e protegem o time contra surpresas no meio do projeto (como descobrir tardiamente que o banco e o pipeline de CI/CD também precisam mudar).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Documenta evidências diagnósticas exatas da Sysops Squad: >30% de testes unitários comentados/obsoletos (p. 59); releases mensais de Parker com deploys simulados e code freezes (p. 60); Customer Survey e Reporting derrubando chamados centrais (p. 60); análise de Sydney mostrando travamentos acima de 25 clientes simultâneos abrindo chamados OU relatórios operacionais rodando de dia (p. 61).
- Apresenta integralmente o ADR-02 ('ADR: Migrate Sysops Squad Application to a Distributed Architecture') com Contexto, 6 objetivos na Decisão e 4 Consequências explícitas (atraso em novas features, custo adicional a estimar, engenheiros de release gerindo múltiplas unidades até atualizar o pipeline e quebra do banco monolítico) (pp. 61–62).

**Inferência:**
- Note como a análise objetiva de Sydney ('>25 usuários simultâneos OU relatórios diurnos travam o app') fez mais para liberar orçamento executivo do que semanas de debate arquitetural abstrato.

*O bloco de ADR abaixo preserva integralmente a estrutura, todos os 6 pontos da Decisão e todas as 4 Consequências do ADR-02 das pp. 61–62 impressas (PDF pp. 79–80).*

### Exemplo Prático (Criado): ADR-02: Migrar a Aplicação Sysops Squad para uma Arquitetura Distribuída (pp. 61–62)
- **Cenário:** Os patrocinadores da Penultimate Electronics precisam decidir entre financiar uma grande migração arquitetural ou encerrar a linha de contratos de suporte Sysops Squad.
- **Implementação:** Apresente o ADR-02 mapeando todos os 5 direcionadores de modularidade e a telemetria diretamente a 6 resultados concretos e 4 consequências transparentes.

```text
ADR: Migrate Sysops Squad Application to a Distributed Architecture (pp. 61–62)
Context: Monolithic problem-ticket app (registration, ticketing, reporting, billing, admin)
         suffering from scalability (>25 concurrent users), daytime reporting freezes,
         availability crashes (surveys/reporting), >30% obsolete tests, monthly risky releases.
Decision (6 goals):
  1. Isolate core ticketing for higher availability & fault tolerance.
  2. Scale ticket creation & customer growth to eliminate freezes.
  3. Separate reporting functionality and DB load to stop daytime freezes.
  4. Implement features & bug fixes faster (overall agility/maintainability).
  5. Reduce regression bugs via scoped test suites (testability).
  6. Deploy weekly or daily with lower ceremony (deployability).
Consequences (4 trade-offs accepted):
  1. Delays to new features while developers execute the migration.
  2. Additional migration cost (estimates TBD).
  3. Release engineers must manage/monitor multiple deployables until pipeline is upgraded.
  4. Requires breaking apart the monolithic database.
```

- **Resultado:** Os patrocinadores aprovam a migração imediatamente porque benefícios, telemetria e custos são apresentados com clareza e sem esconder trade-offs.

### Como Aplicar
1. Audite a saúde real dos testes (% ativos vs. comentados/obsoletos), cadência/cerimônia de release, origem das quedas e limiares de travamento por concorrência/carga de banco.
2. Mapeie cada métrica verificada no direcionador correspondente da Figura 3-3.
3. Redija um ADR conciso (Contexto/Decisão/Consequências) expondo atrasos de features, impacto de custo, ajustes de pipeline e divisão do banco.
4. Apresente o caso de negócio aos patrocinadores e garanta alinhamento explícito sobre os trade-offs antes de iniciar a decomposição.
- **Onde usar:** Conquistar patrocínio executivo e orçamento para qualquer modernização brownfield de vários trimestres.
- **Quando NÃO usar:** Não invente telemetria nem omita consequências de banco, pipeline ou pausa de features para conseguir aprovação rápida — custos ocultos destroem a confiança no meio da migração.
- **Verificação:** Os patrocinadores aprovaram explicitamente TANTO os benefícios-alvo QUANTO a seção de Consequências (desaceleração de features, custo, mudanças de pipeline e divisão do banco)?

### Trade-Offs e Erros Comuns
- **Pausar novas features para migração estrutural vs. continuar remendando o monólito em colapso?** Remendar preserva entregas de curto prazo no papel, mas acumula regressões, travamentos e perda de clientes; migrar pausa features temporariamente e adiciona complexidade operacional, mas resgata disponibilidade, escalabilidade e agilidade de longo prazo.
- [Erro comum] Presumir que a testabilidade está boa apenas pela contagem total de testes sem auditar testes comentados/obsoletos e lacunas de fluxo.
- [Erro comum] Tratar implantabilidade apenas como problema de pipeline de CI/CD ignorando o raio de impacto arquitetural do monólito.

### Links
- [prerequisite] **arch-hard-parts/architectural-decomposition**: Com o ADR-02 aprovado pelos patrocinadores, o Capítulo 4 pergunta imediatamente como avaliar a decomponibilidade do código e escolher entre Decomposição Baseada em Componentes e Tactical Forking.

- **Termos de busca:** Sysops Squad business case ADR-02 30 percent obsolete tests Parker monthly releases Sydney 25 concurrent customers reporting freeze distributed architecture consequences

---

## Todas as 9 Figuras Inspecionadas (Redesenhos Originais)

### Figure 3-1 (p. 48, PDF 66) — Um Copo Cheio Representando uma Grande Aplicação Monolítica Próxima do Limite
- **O que mostra:** Um único copo d'água cheio até ~85% da capacidade, onde o copo representa recursos do servidor/VM (CPU, memória, threads) e a água representa o monólito em crescimento, explicando por que clonar outro copo não aumenta a folga por unidade.
- **Como ler:** Compare o nível da água próximo à borda com os ~15% restantes de folga: cada nova feature ou pico de fusão/aquisição empurra o monólito contra o teto da máquina.
- **Insight:** Clonar um monólito cheio em outra VM apenas cria dois copos quase cheios em vez de aliviar a pressão interna de recursos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-1.svg

```text
  \~~~~~~~~~~~~~/  <-- 85% FULL (CPU / Memory / Threads)
   \   WATER   /       Glass = Server/VM | Water = Monolith
    \ (APP)   /        Cloning adds another equally full glass!
     \_______/
```

### Figure 3-2 (p. 48, PDF 66) — Dois Copos Meios-Cheios Representando uma Aplicação Modular com Capacidade de Crescimento
- **O que mostra:** Dois copos separados cheios a ~44% cada (Unidade A e Unidade B), ilustrando como dividir o monólito transfere metade da carga para outro contêiner e libera 50%+ de folga de capacidade em cada um.
- **Como ler:** Contraste a metade superior vazia de ambos os copos com a Figura 3-1: cada unidade de implantação independente agora pode escalar e evoluir por conta própria.
- **Insight:** A metáfora dos copos d'água traduz modularidade arquitetural técnica em economia intuitiva de capacidade para executivos C-level.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-2.svg

```text
  \           /      \           /
   \~~~~~~~~~/        \~~~~~~~~~/    50%+ headroom in each glass!
    \ Unit A/          \ Unit B/     Independent scaling & growth
     \_____/            \_____/
```

### Figure 3-3 (p. 50, PDF 68) — Os Direcionadores da Modularidade e Suas Relações
- **O que mostra:** Uma árvore hierárquica ligando Vantagem Competitiva (topo) a Disponibilidade, Speed-to-Market e Escalabilidade; Speed-to-Market a Agilidade; e Agilidade a Implantabilidade, Testabilidade e Manutenibilidade.
- **Como ler:** Leia de cima para baixo dos resultados executivos (Vantagem Competitiva, Speed-to-Market, Agilidade em destaque) até os 5 direcionadores técnicos mensuráveis (Disponibilidade, Escalabilidade, Implantabilidade, Testabilidade, Manutenibilidade).
- **Insight:** Toda iniciativa legítima de modularidade mapeia-se nesses 5 direcionadores técnicos; se apenas os 3 inferiores (Agilidade) importam, um Monólito Modular pode bastar sem distribuir.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-3.svg

```text
                [ Competitive Advantage ]
               /            |            \
      Availability   [ Speed-to-Market ]  Scalability
                            |
                       [ Agility ]
                     /      |      \
           Deployability Testability Maintainability
```

### Figure 3-4 (p. 52, PDF 70) — Em Arquiteturas Monolíticas em Camadas, a Mudança É no Nível da Aplicação
- **O que mostra:** Uma arquitetura monolítica em camadas (Apresentação, Negócio, Persistência + Banco de Dados) com triângulos vermelhos de mudança em todas as camadas, ilustrando o escopo de mudança no nível da aplicação ao adicionar data de expiração à wish list.
- **Como ler:** Conte os 4 triângulos vermelhos nas 3 camadas técnicas e no banco: uma única feature de domínio toca a aplicação inteira e costuma exigir coordenação dos times de UI, backend e DBA.
- **Insight:** O particionamento técnico espalha cada domínio por todas as camadas, maximizando coordenação de mudanças e raio de regressão.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-4.svg

```text
+-------------------------------+
| [▲] Presentation Layer        |
| [▲] Business Layer            |  Application-level change scope
| [▲] Persistence Layer         |  (3 teams: UI + Backend + DBA)
+---------------+---------------+
                v
        [▲] ( Database )
```

### Figure 3-5 (p. 53, PDF 71) — Em Arquiteturas Baseadas em Serviços, a Mudança É no Nível de Domínio
- **O que mostra:** Uma Arquitetura Baseada em Serviços com duas UIs, quatro serviços de domínio (cada um com dois componentes) e um Banco compartilhado, com triângulos vermelhos isolados em 1 UI, 1 componente dentro do primeiro serviço de domínio e o banco compartilhado.
- **Como ler:** Compare com a Figura 3-4: 3 dos 4 serviços de domínio permanecem completamente intocados pela mudança na wish list.
- **Insight:** O particionamento por domínio na Arquitetura Baseada em Serviços encolhe drasticamente o escopo de mudança e deploy sem ainda assumir complexidade de bancos distribuídos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-5.svg

```text
  [[▲] User Interface ]        [ User Interface ]
       |        |                  |        |
  +-[Domain 1]+ +-[Domain 2]+ +-[Domain 3]+ +-[Domain 4]+
  | [Comp]    | | [Comp]    | | [Comp]    | | [Comp]    |
  | [[▲]Comp] | | [Comp]    | | [Comp]    | | [Comp]    |
  +-----+-----+ +-----+-----+ +-----+-----+ +-----+-----+
        \              \           /              /
         +------------> [▲] ( Shared DB ) <------+
```

### Figure 3-6 (p. 53, PDF 71) — Em Arquiteturas de Microsserviços, a Mudança É no Nível de Função
- **O que mostra:** Uma Arquitetura de Microsserviços com duas UIs e seis serviços granulares (cada um com 1 componente e 1 banco dedicado), com triângulos vermelhos confinados estritamente ao Serviço 1, seu banco privado e a UI esquerda.
- **Como ler:** Observe que 5 dos 6 serviços E seus 5 bancos privados permanecem completamente isolados da mudança.
- **Insight:** A modularidade no nível de função maximiza o isolamento de manutenibilidade, desde que o acoplamento entre serviços permaneça mínimo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-6.svg

```text
  [[▲] UI 1 ]                  [ UI 2 ]
   |     |     |               |     |     |
 [S1▲] [S2]  [S3]            [S4]  [S5]  [S6]
 (D1▲) (D2)  (D3)            (D4)  (D5)  (D6)   Function-level change scope
```

### Figure 3-7 (p. 55, PDF 73) — O Escopo de Testes Aumenta Conforme os Serviços Se Comunicam
- **O que mostra:** Topo: três serviços desacoplados (A, B, C) onde uma mudança (triângulo vermelho) no Serviço A mantém o Escopo de Testes verde restrito apenas ao Serviço A. Base: conectar A → B → C → A expande o Escopo de Testes vermelho para todos os três serviços.
- **Como ler:** Compare a largura das caixas tracejadas de Escopo de Testes em cima vs. embaixo: comunicação entre serviços multiplica imediatamente o escopo de regressão.
- **Insight:** Dividir código em serviços menores só melhora a testabilidade se eles permanecerem fracamente acoplados — caso contrário, o escopo de testes volta a proporções monolíticas pela rede.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-7.svg

```text
TOP (Uncoupled):   +--Testing Scope--+   +---------+   +---------+
                   | Service A [▲]   |   | Serv B  |   | Serv C  |
                   +-----------------+   +---------+   +---------+

BOTTOM (Coupled):  +---------------- Expanded Testing Scope ----------------+
                   | [Service A ▲] ---> [Service B] ---> [Service C]        |
                   |      ^                                   |             |
                   |      +-----------------------------------+             |
                   +--------------------------------------------------------+
```

### Figure 3-8 (p. 56, PDF 74) — Escalabilidade É Diferente de Elasticidade
- **O que mostra:** Dois gráficos lado a lado de Usuários vs. Tempo: Escalabilidade (esquerda) mostrando subida linear gradual e Elasticidade (direita) mostrando picos e quedas abruptos e erráticos.
- **Como ler:** Contraste a inclinação suave e previsível à esquerda (crescimento normal do negócio) com os picos bruscos de venda de ingressos à direita (exigindo baixíssimo Mean Time To Startup / MTTS).
- **Insight:** Escalabilidade é guiada principalmente por modularidade (unidades separadas), enquanto elasticidade é guiada principalmente por granularidade (unidades pequenas com MTTS rápido).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-8.svg

```text
  SCALABILITY (Gradual)             ELASTICITY (Erratic Spikes)
  Users ^                           Users ^        /\   /\
        |          /                      |   /\  /  \ /  \
        |       /                         |  /  \/    V    \
        |    /                            | /               \
        +-----------> Time                +-------------------> Time
```

### Figure 3-9 (p. 58, PDF 76) — Escalabilidade e Elasticidade Melhoram com a Modularidade
- **O que mostra:** Comparativo exato de 5 estrelas entre três estilos: Arquitetura Monolítica (Escalabilidade 1/5, Elasticidade 1/5 — nível de aplicação), Baseada em Serviços (Escalabilidade 3/5, Elasticidade 2/5 — nível de domínio) e Microsserviços (Escalabilidade 5/5, Elasticidade 5/5 — nível de função).
- **Como ler:** Note o salto assimétrico na Arquitetura Baseada em Serviços: Escalabilidade sobe para 3 estrelas enquanto Elasticidade fica em 2 porque serviços de domínio maiores ainda têm MTTS mais lento.
- **Insight:** A Arquitetura Baseada em Serviços entrega boa escalabilidade por domínio sem o custo de microsserviços, mas elasticidade extrema de pico (5/5) exige microsserviços granulares.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-9.svg

```text
Monolithic Architecture:    Scalability ★☆☆☆☆ (1/5) | Elasticity ★☆☆☆☆ (1/5) [Application-level]
Service-Based Architecture: Scalability ★★★☆☆ (3/5) | Elasticity ★★☆☆☆ (2/5) [Domain-level]
Microservices Architecture: Scalability ★★★★★ (5/5) | Elasticity ★★★★★ (5/5) [Function-level]
```
