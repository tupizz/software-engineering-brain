# FSA2 Capítulo 4: Definição das Características Arquiteturais

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 98–119 (PDF 98–119)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch04-architecture-characteristics-defined
- **Cobertura do Ledger:** 11 extracted, 6 merged, 0 skipped (17/17 accounted; pending Step 4 blind exam)

> **Resumo direto:** Uma solução de software combina comportamento de domínio (requisitos) com capacidades fora do domínio chamadas características arquiteturais — termo preferido ao autodepreciativo 'requisitos não funcionais'. Uma característica arquitetural verdadeira cumpre três critérios interligados (especifica uma consideração de design fora do domínio, influencia algum aspecto estrutural e é crítica/importante para o sucesso da aplicação), abrange quatro categorias práticas (Operacionais, Estruturais, de Nuvem e Transversais — além da ISO/IEC 25010) e interage sinergicamente como os controles de um helicóptero, obrigando arquitetos a iterar rumo à 'arquitetura menos pior' em vez de buscar uma arquitetura 'melhor' mítica.

## §4.1 · Os Três Critérios Diferenciadores, Explícitas vs. Implícitas e Por Que Evitar 'Requisitos Não Funcionais' (pp. 98–105)

> **Ideia simples:** Pare de chamá-las de 'requisitos não funcionais' — ninguém prioriza algo rotulado como 'não funcional'. Uma característica arquitetural legítima atua ao lado dos requisitos de domínio (Fig. 4-1) e passa em três testes que formam um ponto de apoio sob o design (Fig. 4-2): está fora do comportamento do domínio, influencia a estrutura do projeto e é crítica para o sucesso (seja explícita no escopo ou implícita ao domínio).

O design estrutural combina duas atividades paralelas: compreender o **domínio do problema** (o que a aplicação faz — seu comportamento) e descobrir as **características arquiteturais** (quais capacidades o sistema precisa suportar para ter sucesso — Fig. 4-1). No quadro *A Longevidade do Termo 'Requisitos Não Funcionais'* (pp. 100–101), Richards e Ford explicam por que rejeitam tanto 'requisitos não funcionais' (surgido no fim dos anos 1970 junto aos pontos não funcionais da Análise de Pontos de Função, com carga autodepreciativa) quanto 'atributos de qualidade' (que soa como avaliação posterior em vez de design intencional). Chamá-las de **características arquiteturais** — ou *capacidades do sistema* como em *Head First Software Architecture* (2024) — mantém sua prioridade. (Críticos também destacaram que a Análise de Pontos de Função apenas **fornecia um verniz de certeza** sobre estimativas altamente subjetivas, p. 100.)

A Figura 4-2 define uma característica arquitetural por **três critérios interligados** formando um triângulo-fulcro sob `Design` (pp. 101–105): (1) **Especifica uma consideração de design fora do domínio** — define *como* implementar e *por que* certas escolhas foram feitas, não regras funcionais; (2) **Influencia algum aspecto estrutural do projeto** — distingue higiene de código de impacto estrutural real (ex.: em um monólito, segurança muitas vezes é atendida com criptografia, hashing e salting no código, enquanto em microsserviços exige serviços protegidos e protocolos de acesso; já escalabilidade além de certo teto *não* se resolve com código esperto no monólito e força mudança estrutural distribuída); e (3) **Crítica ou importante para o sucesso da aplicação** — cada característica suportada adiciona complexidade, exigindo escolher o *menor* conjunto possível e distinguir características **explícitas** (escritas nos requisitos) das **implícitas** (raramente escritas mas obrigatórias, como disponibilidade, confiabilidade, segurança ou baixa latência em trading de alta frequência).

### Princípio: Filtro Estrutural dos Três Critérios
- **Regra:** Eleve uma preocupação ao status de característica arquitetural apenas quando ela for fora do domínio, exigir suporte estrutural além de higiene local de código e for genuinamente crítica para o sucesso (explícita ou implícita).
- **Por que vale:** Filtrar higiene rotineira de código e desejos de baixo impacto evita superengenharia arquitetural, garantindo que necessidades implícitas ocultas (como baixa latência ou auditabilidade) moldem a estrutura desde o início.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Ilustra requisitos de domínio ao lado de Auditabilidade, Desempenho, Segurança, Dados, Legalidade e Escalabilidade na Figura 4-1 (p. 99).
- Explica a origem de 'requisitos não funcionais' na Análise de Pontos de Função do fim dos anos 1970 e por que 'características arquiteturais' (ou 'capacidades do sistema' em Head First Software Architecture, 2024) evita conotação negativa (pp. 100–101).
- Define os três critérios na Figura 4-2 (consideração fora do domínio, influencia aspecto estrutural, crítica/importante ao sucesso) mais os modificadores Explícita vs. Implícita (pp. 101–105).
- Contrasta segurança (higiene de código — criptografia, hashing, salting — no monólito vs. serviços blindados em microsserviços) contra escalabilidade (forçando estrutura distribuída além do teto monolítico) e cita baixa latência em trading de alta frequência como característica implícita (pp. 103–105).

**Inferência:**
- O segundo critério ('influencia o design estrutural') é um ótimo freio contra documentos arquiteturais inflados: sanitização de entrada ou salting de senha pertence a padrões de código, enquanto isolamento de dados por tenant ou failover ativo-ativo pertence à arquitetura estrutural.
- Buscar explicitamente características *implícitas* antes do design evita reescritas catastróficas tardias quando expectativas óbvias do domínio (como trilhas PCI em fintech) nunca foram digitadas nos tickets.

*A auditoria pelos três critérios para um gateway de pagamentos abaixo é um exemplo criado distinguindo higiene de código de características arquiteturais estruturais.*

### Exemplo Prático (Criado): Aplicando o Filtro dos Três Critérios a um Gateway de Pagamentos Fintech
- **Cenário:** Uma especificação lista 15 itens misturados incluindo 'fazer hash de segredos de API', 'suportar picos de 50x na Black Friday', 'suportar estornos Pix' e 'isolamento de cofre PCI-DSS'.
- **Implementação:** Passe cada item pelos três critérios da Figura 4-2 para separar funcionalidades de domínio, higiene de código e características arquiteturais reais.

```text
1. 'Support Pix instant refunds' -> DOMAIN REQUIREMENT (functional behavior, not an '-ility')
2. 'Hash & salt API secrets'     -> CODING HYGIENE (design-level security, no macro-structure change)
3. '50x Black Friday bursts'     -> ARCHITECTURE CHARACTERISTIC (Explicit: Elasticity — shapes structure!)
4. 'PCI-DSS card vault isolation'-> ARCHITECTURE CHARACTERISTIC (Implicit/Explicit: Security — requires isolated network/service zone!)
```

- **Resultado:** A arquitetura concentra esforço estrutural em Elasticidade e Isolamento de Cofre em vez de soterrar a equipe sob uma lista de 15 desejos.

### Como Aplicar
1. Substitua 'requisitos não funcionais' por 'características arquiteturais' ou 'capacidades do sistema' em RFCs e templates de negócio.
2. Separe comportamento de domínio (o que usuários fazem) de capacidades fora do domínio (o que o sistema deve suportar).
3. Teste cada candidata contra o Critério 2: exige suporte estrutural especial ou apenas boa higiene de código?
4. Entreviste especialistas do domínio para revelar características *implícitas* (disponibilidade, segurança, auditabilidade, latência) ausentes dos requisitos escritos.
- **Onde usar:** Início de projetos, workshops de descoberta arquitetural e filtragem de planilhas infladas de RNFs.
- **Quando NÃO usar:** Não discuta de forma pedante com executivos que dizem 'RNF' em reuniões — traduza suas preocupações em características arquiteturais concretas enquanto constrói o vocabulário comum.
- **Verificação:** Para cada característica do seu brief arquitetural, você consegue declarar explicitamente qual decisão estrutural ela impõe e se é explícita ou implícita?

### Trade-Offs e Erros Comuns
- **Resolver uma preocupação via higiene local de design/código vs. isolamento estrutural dedicado?** Higiene no nível de design mantém a topologia simples e barata, enquanto isolamento estrutural (ex.: serviço blindado separado ou cluster distribuído) adiciona custo operacional que só se justifica quando a higiene de design atinge um teto.
- [Erro comum] Rotular capacidades vitais de sobrevivência como 'não funcionais' e deixar PMs despriorizá-las para depois do lançamento.
- [Erro comum] Supor que requisitos escritos listam todas as '-ilidades' necessárias ignorando características implícitas vitais do domínio.

### Links
- [prerequisite] **fundamentos-arq/identifying-architecture-characteristics**: O Capítulo 5 aplica a distinção explícita vs. implícita da Seção 4.1 diretamente a preocupações de domínio e ao kata Silicon Sandwiches.

- **Termos de busca:** architecture characteristics defined nonfunctional requirements function point analysis quality attributes system capabilities three criteria nondomain structural critical explicit implicit Fig 4-1 Fig 4-2 caracteristicas arquiteturais

---

## §4.2 · Taxonomia Parcial: Operacionais, Estruturais, de Nuvem (2ª ed.), Transversais e ISO 25010 (pp. 105–117)

> **Ideia simples:** Não existe catálogo universal exaustivo de características arquiteturais porque o software evolui sem parar (as características de Nuvem entraram na 2ª Edição!). Arquitetos as agrupam em quatro categorias práticas — Operacionais, Estruturais, de Nuvem e Transversais — cruzam com a ISO 25010 (excluindo Adequação Funcional) e estabelecem uma Linguagem Ubíqua interna para eliminar ambiguidades de termos.

Richards e Ford chamam deliberadamente a Seção 4.2 de '(Parcialmente) Listadas' porque qualquer catálogo fechado envelhece assim que surgem novos ecossistemas. Eles organizam características representativas em quatro tabelas: (1) **Operacionais** (Tabela 4-1, pp. 107–108, sobrepostas a Operações/DevOps): *Disponibilidade, Continuidade, Desempenho, Recuperabilidade, Confiabilidade/Segurança crítica* (um espectro, não binário), *Robustez, Escalabilidade*; (2) **Estruturais** (Tabela 4-2, pp. 109–110, qualidade interna do código): *Configurabilidade, Extensibilidade, Instalabilidade, Reutilização, Localização, Manutenibilidade, Portabilidade, Atualizabilidade*; (3) **Nuvem** (Tabela 4-3, p. 111 — novidade da 2ª Edição): *Escalabilidade sob demanda, Elasticidade sob demanda, Disponibilidade baseada em zona, Privacidade e segurança baseadas em região* (leis de residência de dados); e (4) **Transversais** (Tabela 4-4, pp. 112–113): *Acessibilidade, Arquivabilidade, Autenticação, Autorização, Legal* (GDPR, SOX), *Privacidade* (ocultar dados inclusive de DBAs e arquitetos internos), *Segurança, Suportabilidade, Usabilidade/Realizabilidade*.

As páginas 113–117 mostram como ambiguidades de vocabulário causam ruído: **Interoperabilidade** (APIs documentadas para integração) difere de **Compatibilidade** (aderência a normas do setor); **Learnability** pode significar facilidade de aprendizado humano ou auto-otimização por ML; e **Disponibilidade vs. Confiabilidade** diferem claramente — exemplificado pelo **protocolo IP** sob o TCP, que está *disponível*, mas não é *confiável* (pacotes chegam fora de ordem ou se perdem). Ao revisar a norma **ISO/IEC 25010** (Eficiência de Desempenho, Compatibilidade, Usabilidade, Confiabilidade, Segurança, Manutenibilidade, Portabilidade e Adequação Funcional), os autores excluem explicitamente Adequação Funcional por descrever requisitos funcionais do domínio. A solução prática (quadro *As Muitas Ambiguidades na Arquitetura de Software*, p. 117): adotar a **Linguagem Ubíqua** do DDD para que toda a organização compartilhe definições objetivas das '-ilidades'.

**Definições Completas Linha a Linha das Tabelas 4-1 a 4-4 (pp. 107–113):** **Tabela 4-1 (Operacionais, pp. 107–108):** *Disponibilidade* = quanto tempo o sistema precisa ficar no ar (se 24/7, requer medidas de rápida restauração em falha); *Continuidade* = capacidade de recuperação de desastres do sistema; *Desempenho* = medido por testes de estresse, análise de picos, frequência de funções e tempos de resposta; *Recuperabilidade* = requisitos de continuidade de negócio definindo quão rápido o sistema deve voltar após desastre, incluindo estratégias de backup e hardware duplicado; *Confiabilidade/segurança operacional (Reliability/safety)* = se o sistema precisa ser à prova de falhas ou de missão crítica afetando vidas ou gerando grandes prejuízos (espectro, não binário); *Robustez* = capacidade de lidar com erros e condições de borda durante a execução (ex.: queda de internet ou energia); *Escalabilidade* = capacidade de operar conforme usuários ou requisições crescem. **Tabela 4-2 (Estruturais, pp. 109–110):** *Configurabilidade* = facilidade de usuários finais ajustarem configurações por interfaces; *Extensibilidade* = facilidade com que a arquitetura acomoda ampliações da funcionalidade existente; *Instalabilidade* = facilidade de instalar o sistema em todas as plataformas necessárias; *Aproveitamento/reutilização* = grau em que componentes comuns podem ser aproveitados em vários produtos; *Localização* = suporte a múltiplos idiomas em telas de entrada/consulta e campos; *Manutenibilidade* = facilidade de aplicar mudanças e melhorias; *Portabilidade* = capacidade de rodar em mais de uma plataforma (ex.: Oracle e SAP DB); *Atualizabilidade (Upgradeability)* = facilidade e rapidez de atualizar para versão mais recente em servidores e clientes.

**Tabela 4-3 (Características de Provedor de Nuvem, p. 111):** *Escalabilidade sob demanda* = capacidade do provedor de aumentar recursos dinamicamente conforme a demanda; *Elasticidade sob demanda* = flexibilidade do provedor conforme cresce a demanda por recursos (semelhante à escalabilidade); *Disponibilidade baseada em zona* = capacidade de separar recursos em zonas de computação para maior resiliência; *Privacidade e segurança baseadas em região* = capacidade legal do provedor de armazenar dados por país/região cumprindo leis de residência de dados dos cidadãos. **Tabela 4-4 (Transversais, pp. 112–113):** *Acessibilidade* = facilidade de acesso a todos os usuários, incluindo pessoas com daltonismo ou perda auditiva; *Arquivabilidade* = restrições para arquivar ou excluir dados após determinado período; *Autenticação* = garantir que usuários são quem dizem ser; *Autorização* = garantir que usuários acessem apenas funções permitidas (por caso de uso, subsistema, página web, regra de negócio, nível de campo etc.); *Legal* = restrições legislativas como GDPR, Sarbanes-Oxley, regulamentos de construção/implantação e direitos de reserva exigidos pela empresa; *Privacidade* = criptografar e ocultar transações de funcionários internos, até de DBAs e arquitetos de rede; *Segurança* = regras para criptografia em banco, comunicação de rede interna, autenticação de acesso remoto e afins; *Suportabilidade* = nível de suporte técnico e logging/depuração necessários para diagnosticar erros; *Usabilidade/realizabilidade* = nível de treinamento necessário para usuários atingirem seus objetivos.

**Categorias e Subcaracterísticas Completas da ISO/IEC 25010 (pp. 114–117):** (1) *Eficiência de desempenho* — **comportamento temporal**, **utilização de recursos**, **capacidade**; (2) *Compatibilidade* — **coexistência**, **interoperabilidade**; (3) *Usabilidade* — **reconhecimento de adequação**, **capacidade de aprendizagem**, **proteção contra erros do usuário**, **acessibilidade**; (4) *Confiabilidade* — **maturidade**, **disponibilidade**, **tolerância a falhas**, **recuperabilidade**; (5) *Segurança* — **confidencialidade** (acesso apenas a autorizados), **integridade** (impedir acesso/modificação não autorizada), **não-repúdio** (provar que ações/eventos ocorreram), **responsabilização/rastreabilidade (accountability)** (rastrear ações de usuários), **autenticidade** (provar identidade); (6) *Manutenibilidade* — **modularidade**, **reutilização**, **analisabilidade**, **modificabilidade**, **testabilidade**; (7) *Portabilidade* — **adaptabilidade**, **instalabilidade**, **substituibilidade**; e (8) *Adequação funcional* (excluída pelos autores por descrever requisitos motivacionais) — **completude funcional**, **correção funcional** e **adequação funcional (appropriateness)**.

### Princípio: Estabeleça uma Linguagem Ubíqua Objetiva para '-ilidades'
- **Regra:** Defina cada característica operacional, estrutural, de nuvem e transversal escolhida em um glossário interno com significados mensuráveis para que times nunca confundam termos próximos como Disponibilidade vs. Confiabilidade ou Interoperabilidade vs. Compatibilidade.
- **Por que vale:** Como a indústria não possui vocabulário padrão rígido, equipes que pulam definições explícitas falam línguas diferentes e otimizam a propriedade errada do sistema.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Apresenta quatro tabelas taxonômicas: Tabela 4-1 Operacionais (7 itens, pp. 107–108), Tabela 4-2 Estruturais (8 itens, pp. 109–110), Tabela 4-3 Provedor de Nuvem (4 itens — novidade da 2ª ed., p. 111) e Tabela 4-4 Transversais (9 itens, pp. 112–113).
- Contrasta sobreposições sutis: Interoperabilidade (APIs publicadas) vs. Compatibilidade (padrões do setor), dois sentidos de Learnability (UX humano vs. auto-otimização por ML) e Disponibilidade vs. Confiabilidade usando o protocolo IP (disponível, porém não confiável) (pp. 113–114).
- Resume as categorias e subcaracterísticas da ISO/IEC 25010, excluindo explicitamente Adequação Funcional por descrever requisitos funcionais do domínio (pp. 114–117).
- Recomenda a Linguagem Ubíqua do DDD no quadro 'As Muitas Ambiguidades na Arquitetura de Software' para evitar confusão terminológica nas organizações (p. 117).
- Fornece definições linha a linha na Tabela 4-1 (7 operacionais, pp. 107–108), Tabela 4-2 (8 estruturais, pp. 109–110), Tabela 4-3 (4 de provedor de nuvem, p. 111) e Tabela 4-4 (9 transversais, pp. 112–113).
- Lista todas as subcaracterísticas ISO/IEC 25010 em Eficiência de desempenho (3), Compatibilidade (2), Usabilidade (4), Confiabilidade (4), Segurança (5: confidencialidade, integridade, não-repúdio, responsabilização, autenticidade), Manutenibilidade (5: modularidade, reutilização, analisabilidade, modificabilidade, testabilidade), Portabilidade (3) e Adequação funcional (3: completude, correção e adequação funcional — excluída por tratar de requisitos motivacionais) (pp. 114–117).

**Inferência:**
- A Tabela 4-3 (Características de Nuvem) destaca uma virada moderna vital: algumas '-ilidades' (como disponibilidade por zona ou residência regional de dados) passam a ser compartilhadas entre a topologia do código e as primitivas do provedor de nuvem.
- Distinguir Privacidade (Tabela 4-4: ocultar dados inclusive de DBAs/administradores internos via criptografia) de Segurança (criptografia de banco/rede + autenticação) evita surpresas em auditorias SOC 2 ou LGPD.

*O trecho de glossário de Linguagem Ubíqua em 4 categorias abaixo é um exemplo criado mostrando como uma organização converte termos ambíguos em especificações objetivas.*

### Exemplo Prático (Criado): Desambiguando '-ilidades' Sobrepostas em um Glossário Arquitetural Interno
- **Cenário:** Num postmortem, Produto diz 'a confiabilidade falhou', SRE diz 'disponibilidade foi 99,98%' e Jurídico aponta 'violação de privacidade' porque um DBA consultou CPFs em texto claro.
- **Implementação:** Publique uma tabela concisa de Linguagem Ubíqua baseada nas Tabelas 4-1 a 4-4 distinguindo cada termo com uma métrica objetiva.

```text
Term             | Category      | Internal Ubiquitous Definition & Metric
-----------------|---------------|---------------------------------------------------------------------
Availability     | Operational   | HTTP endpoint reachable & responding (e.g. 99.95% uptime; like IP)
Reliability      | Operational   | Correct, ordered, zero-loss execution under load (unlike raw IP)
Privacy          | Cross-Cutting | Field-level encryption hiding PII even from internal DBAs/engineers
Region Residency | Cloud (2e)    | EU/BR citizen rows pinned strictly to provider region (eu-west/sa-east)
```

- **Resultado:** Produto, SRE e Jurídico alinham-se imediatamente: o endpoint ficou Disponível (99,98%), a Confiabilidade caiu por perda de mensagens assíncronas e a Privacidade falhou por falta de criptografia em envelope.

### Como Aplicar
1. Percorra as quatro tabelas (Operacionais, Estruturais, Nuvem, Transversais) durante a descoberta para não esquecer nenhuma categoria (como residência regional na nuvem ou Privacidade/Arquivabilidade).
2. Escreva uma definição de Linguagem Ubíqua de 1 frase para cada característica selecionada.
3. Separe explicitamente Disponibilidade de Confiabilidade, Interoperabilidade de Compatibilidade e Segurança de Privacidade.
4. Exclua funcionalidades de domínio (Adequação Funcional da ISO) da lista de características arquiteturais.
- **Onde usar:** Checklists de descoberta, negociação de SLA/SLO, seleção de provedor de nuvem e postmortems multifuncionais.
- **Quando NÃO usar:** Não trate as Tabelas 4-1 a 4-4 como um checklist obrigatório de 28 itens que todo sistema deve maximizar simultaneamente.
- **Verificação:** Peça a dois engenheiros de squads distintas para definir 'Disponibilidade' vs. 'Confiabilidade' e 'Privacidade' vs. 'Segurança': as definições coincidem com o glossário interno?

### Trade-Offs e Erros Comuns
- **Adotar a ISO/IEC 25010 literalmente vs. adaptar uma Linguagem Ubíqua interna enxuta?** A ISO 25010 oferece boas categorias de referência, mas omite características modernas de nuvem e mistura Adequação Funcional; um glossário interno enxuto apoiado nas Tabelas 4-1..4-4 é mais claro e evolui mais fácil.
- [Erro comum] Equiparar Disponibilidade a Confiabilidade (esquecendo o exemplo IP vs. TCP: um endpoint pode retornar 200 OK enquanto descarta ou reordena dados silenciosamente).
- [Erro comum] Ignorar características de Nuvem (disponibilidade por zona, residência regional) até depois de escolher o estilo arquitetural.

### Links
- [extends] **fundamentos-arq/measuring-and-governing-architecture-characteristics**: O Capítulo 6 converte essas características operacionais, estruturais e de processo em métricas concretas e funções de aptidão automatizadas no CI.

- **Termos de busca:** operational structural cloud cross-cutting architecture characteristics Table 4-1 4-2 4-3 4-4 availability continuity performance recoverability reliability robustness scalability configurability extensibility maintainability portability on-demand elasticity zone region privacy ISO 25010 IP TCP ubiquitous language

---

## §4.3 · Trade-Offs Sinérgicos (Controles de Helicóptero) e a Arquitetura Menos Pior (pp. 118–119)

> **Ideia simples:** Nunca busque a 'melhor' arquitetura — busque a arquitetura menos pior. Como características arquiteturais não são gratuitas e puxam umas contra as outras sinergicamente como controles de um helicóptero (ex.: mais segurança reduz desempenho), tentar maximizar todas gera um design genérico pesado que falha; em vez disso, limite rigorosamente o conjunto e mantenha a arquitetura iterativa.

A Seção 4.3 explica quatro razões estruturais pelas quais nenhum sistema consegue suportar todas as características arquiteturais ao mesmo tempo (pp. 118–119): (1) **Custo não nulo** — cada característica exige esforço de design, implementação, manutenção e muitas vezes estrutura adicional; (2) **Interação sinérgica** — cada característica afeta as demais e o domínio. Assim como pilotos de avião têm dificuldade ao aprender a pilotar **helicópteros** (onde mexer em um controle de mão ou pé altera todos os outros eixos simultaneamente), fortalecer **segurança** (criptografia em tempo real, indireções para ocultar segredos) degrada diretamente o **desempenho**; (3) **Ambiguidade terminológica** — exige alinhamento contínuo; e (4) **Expansão operacional** — estilos modernos como microsserviços derrubaram a antiga 'caixa preta' de Operações, exigindo colaboração intensa entre arquitetura e toda a empresa.

Disso nasce uma das máximas mais famosas do livro (p. 119): **'Nunca busque a melhor arquitetura; procure obter a arquitetura menos pior.'** Tentar suportar características demais gera soluções genéricas e pesadas que tentam resolver tudo e raramente funcionam. Em vez disso, projete uma arquitetura **o mais iterativa possível**: a lição central do desenvolvimento Ágil — reduzir o custo da iteração — vale em todos os níveis, inclusive na arquitetura, eliminando a pressão de acertar tudo perfeitamente na primeira tentativa.

### Princípio: Busque a Arquitetura Menos Pior e Iterativa
- **Regra:** Mapeie explicitamente pares opostos de '-ilidades' (como Segurança vs. Desempenho), aceite fraquezas deliberadas em características não prioritárias e otimize para evolução iterativa em vez de perfeição especulativa.
- **Por que vale:** Como '-ilidades' são sinergicamente acopladas como controles de helicóptero, tentar otimizar todos os eixos ao mesmo tempo garante uma arquitetura inflada e frágil que falha na prática.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Lista quatro razões pelas quais sistemas suportam poucas características: custo não nulo de design/código/manutenção, interação sinérgica entre '-ilidades' e domínio, falta de definições padronizadas e expansão da complexidade operacional (pp. 118–119).
- Usa a analogia dos controles de helicóptero (mãos e pés afetando todos os eixos) e o trade-off Segurança vs. Desempenho (criptografia + indireção degradando latência) (p. 118).
- Destaca a dica canônica: 'Nunca busque a melhor arquitetura; procure obter a arquitetura menos pior', alertando contra soluções genéricas pesadas e defendendo arquitetura o mais iterativa possível (p. 119).

**Inferência:**
- Tornar uma arquitetura 'iterativa' exige habilitadores estruturais concretos — modularidade lógica limpa (Cap. 3), funções de aptidão automatizadas (Cap. 6) e evitar separações distribuídas prematuras e irreversíveis.
- Escrever explicitamente uma seção de 'Não-Objetivos / Fraquezas Aceitas' em todo brief arquitetural operacionaliza o pensamento da 'arquitetura menos pior' tornando os trade-offs visíveis.

*O registro de trade-offs de Controles de Helicóptero abaixo é um exemplo criado ilustrando como um arquiteto documenta concessões deliberadas em '-ilidades' secundárias.*

### Exemplo Prático (Criado): Documentando Trade-Offs Deliberados da 'Arquitetura Menos Pior' num MVP SaaS Multi-Tenant
- **Cenário:** Fundadores pedem 'criptografia zero-trust bancária, latência sub-10ms, elasticidade infinita, portabilidade multi-cloud e lançamento em 8 semanas com 5 engenheiros'.
- **Implementação:** Mostre os conflitos sinérgicos de controles de helicóptero explicitamente e feche uma arquitetura iterativa 'menos pior' focada.

```text
Synergistic Conflicts Surfaced:
  - Zero-trust per-hop encryption + KMS lookup  <-- pulls against --> sub-10ms latency
  - Multi-cloud portability                     <-- pulls against --> 8-week launch & managed elasticity

Chosen 'Least Worst' Architecture (Iteration 1):
  OPTIMIZE: Time-to-Market (Agility), Tenant Data Security, Maintainability (Modular Monolith on 1 Cloud)
  DELIBERATELY ACCEPT: Single-cloud lock-in (low Portability), p95 ~80ms latency (not <10ms)
  ITERATION SEAM: Repository & Auth adapters cleanly isolated so multi-region or DB sharding can evolve later.
```

- **Resultado:** A equipe de 5 engenheiros lança com segurança em 7 semanas em vez de travar por 9 meses construindo uma plataforma distribuída multi-cloud que ninguém ainda usa.

### Como Aplicar
1. Emparelhe cada '-ilidade' pedida com a '-ilidade' oposta que ela degrada (ex.: Segurança vs. Desempenho, Portabilidade vs. Elasticidade em Nuvem).
2. Leve os stakeholders a escolher qual lado de cada conflito importa mais na fase atual do negócio.
3. Escreva um bloco explícito de '-ilidades Deliberadamente Despriorizadas' para impedir superengenharia genérica.
4. Projete costuras lógicas limpas para que a arquitetura itere conforme gargalos reais surgirem em produção.
- **Onde usar:** Alinhamento de expectativas com stakeholders, escopo greenfield e contraposição a RFPs impossíveis do tipo 'maximize tudo'.
- **Quando NÃO usar:** Não use 'menos pior' como desculpa para desleixo nos fundamentos — baselines implícitas de sobrevivência (higiene básica de segurança, backups, fronteiras modulares) seguem inegociáveis.
- **Verificação:** Seu documento arquitetural declara explicitamente quais '-ilidades' você está *sacrificando* para atingir os direcionadores principais e como o design permite iteração segura?

### Trade-Offs e Erros Comuns
- **Arquitetura genérica 'resolve-tudo' de início vs. arquitetura iterativa focada 'menos pior'?** Arquiteturas genéricas iniciais colapsam sob o próprio peso e custo antes de entregar valor; arquiteturas iterativas focadas entregam rápido e evoluem com segurança quando o uso real esclarece novas restrições.
- [Erro comum] Prometer aos stakeholders desempenho máximo, segurança máxima, portabilidade máxima e custo mínimo simultaneamente.
- [Erro comum] Tratar arquitetura como um desenho congelado de tentativa única em vez de uma capacidade iterativa Ágil.

### Links
- [extends] **fundamentos-arq/identifying-architecture-characteristics**: O Capítulo 5 ilustra o custo catastrófico de ignorar a 'arquitetura menos pior' com o estudo de caso histórico do navio Vasa e o limite Top 3.
- [extends] **pragmatic-programmer/the-basic-tools**: Projetar uma arquitetura iterativa espelha diretamente o princípio ETC (Easier To Change) e a reversibilidade de O Programador Pragmático.

- **Termos de busca:** least worst architecture synergistic helicopter controls security versus performance iterative agile architecture trade-offs arquitetura menos pior helicoptero

---

## Todas as 2 Figuras Inspecionadas (Redesenhos Originais)

### Figure 4-1 (p. 99, PDF 99) — Solução de Software: Requisitos de Domínio Mais Características Arquiteturais
- **O que mostra:** Sete colunas verticais lado a lado compondo uma solução de software completa: Auditabilidade, Desempenho, Segurança, Requisitos (domínio central), Dados, Legalidade e Escalabilidade.
- **Como ler:** Observe que Requisitos funcionais ocupam apenas uma coluna cercada por seis características arquiteturais fora do domínio — provando visualmente que arquitetura vai muito além das histórias de usuário.
- **Insight:** O que diferencia arquitetura de software de simples codificação de features é projetar explicitamente as capacidades fora do domínio que sustentam os requisitos funcionais.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-4-1.svg

```text
  +---------+ +---------+ +--------+ +------------+ +----+ +--------+ +-----------+
  |Auditab. | |Perform. | |Security| |Requirements| |Data| |Legality| |Scalability|
  +---------+ +---------+ +--------+ +------------+ +----+ +--------+ +-----------+
   <------- Non-domain '-ilities' ----> [DOMAIN] <---- Data/Legal/Scale '-ilities' ->
```

### Figure 4-2 (p. 102, PDF 102) — Os Critérios Diferenciadores das Características Arquiteturais (Triângulo-Fulcro)
- **O que mostra:** Um triângulo-fulcro equilibrando uma barra horizontal `Design` em seu vértice superior. Seus três lados nomeiam os três critérios — 'Especifica uma consideração de design fora do domínio' (esquerda), 'Influencia algum aspecto estrutural do design' (direita) e 'Crítica ou importante para o sucesso da aplicação' (base) — com os modificadores `Explicit` e `Implicit` no interior.
- **Como ler:** Teste qualquer requisito candidato contra os três lados do triângulo; apenas itens que atendam aos três merecem o investimento estrutural de uma característica arquitetural.
- **Insight:** A geometria de fulcro ilustra deliberadamente que os três critérios se apoiam mutuamente e criam equilíbrios de trade-off em todo o design do sistema.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-4-2.svg

```text
               =========== Design ===========
                             /\
    Specifies nondomain     /  \     Influences structural
    design consideration   /    \    aspect of the design
                          /Exp Imp\
                         /_________\
              Critical or important to application success
```
